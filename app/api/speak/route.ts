import { rateLimitResponse } from "@/lib/story/rate-limit";
import { parseSpeakRequest } from "@/lib/story/request";

const ELEVENLABS_URL = "https://api.elevenlabs.io/v1/text-to-speech";
// George: a warm storyteller from ElevenLabs' premade voices, which every account has.
const VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";
// The real-time variant of ElevenLabs' newest model: eleven_v4 sounds a little richer, but took ~18 s for one scene.
// Both speak Arabic as well as English.
const MODEL_ID = "eleven_v4_turbo";

// POST { text } → the text read aloud, as MP3. The key stays here: the browser only ever talks to this route.
export async function POST(request: Request) {
  // First, before any work: every clip costs ElevenLabs credits. Shares the story's limit, so no new rule to set up.
  const limited = await rateLimitResponse(request);
  if (limited) return limited;

  const apiKey = process.env.ElevenLabs_API_KEY;
  if (!apiKey) {
    console.error("ElevenLabs_API_KEY is not set");
    return Response.json({ error: "The voice is not configured." }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const parsed = parseSpeakRequest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await fetch(`${ELEVENLABS_URL}/${VOICE_ID}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text: parsed.text, model_id: MODEL_ID }),
      // If the reader cancels or leaves, stop generating (and paying for) the clip.
      signal: request.signal,
    });
  } catch (error) {
    // A cancel ("Getting the voice ready…" pressed again) aborts this fetch too: not an outage, so not logged as one.
    if (!request.signal.aborted) console.error("Could not reach ElevenLabs", error);
    return Response.json({ error: "Could not reach the voice." }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    // The details can mention the account or its quota, so they go to the server log, not the browser.
    console.error("ElevenLabs error", upstream.status, await upstream.text().catch(() => ""));
    return Response.json({ error: "The voice failed. Please try again." }, { status: 502 });
  }

  // Passed straight through: the server never holds the whole clip in memory.
  return new Response(upstream.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}
