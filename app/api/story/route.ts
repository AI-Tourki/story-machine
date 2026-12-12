import { buildMessages } from "@/lib/story/prompt";
import { rateLimitResponse } from "@/lib/story/rate-limit";
import { parseStoryRequest } from "@/lib/story/request";
import { sseToText } from "@/lib/story/sse";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "anthropic/claude-haiku-5.5";

// POST { language, spark, turns } → the next scene and its choices, streamed as plain text.
export async function POST(request: Request) {
  // First, before any work: every scene costs OpenRouter credits.
  const limited = await rateLimitResponse(request);
  if (limited) return limited;

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("OPENROUTER_API_KEY is not set");
    return Response.json({ error: "The story engine is not configured." }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body must be JSON." }, { status: 400 });
  }
  const parsed = parseStoryRequest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  let upstream: Response;
  try {
    upstream = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-OpenRouter-Title": "Story Machine",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        messages: buildMessages(parsed.value),
        stream: true,
        max_tokens: 800,
        temperature: 0.9,
        // Hidden reasoning counts against max_tokens and cut scenes off mid-sentence; a scene doesn't need it.
        reasoning: { enabled: false },
      }),
      // If the reader leaves mid-scene, stop generating (and paying for) it.
      signal: request.signal,
    });
  } catch (error) {
    console.error("Could not reach OpenRouter", error);
    return Response.json({ error: "Could not reach the story engine." }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    // The details can mention the key or account, so they go to the server log, not the browser.
    console.error("OpenRouter error", upstream.status, await upstream.text().catch(() => ""));
    return Response.json({ error: "The story engine failed. Please try again." }, { status: 502 });
  }

  const story = upstream.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(sseToText())
    .pipeThrough(new TextEncoderStream());

  return new Response(story, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
