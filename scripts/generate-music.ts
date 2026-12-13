// One-time: makes a looping background track for each mood in public/music, with ElevenLabs sound generation.
// It spends ElevenLabs credits. Run from the project root:
//   node --env-file=.env.local scripts/generate-music.ts              every mood
//   node --env-file=.env.local scripts/generate-music.ts tense eerie  only these, to redo one you don't like
import { mkdir, writeFile } from "node:fs/promises";
import { MOODS, isMood, type Mood } from "../lib/story/reply.ts";

// "for reading", "no vocals" and "no drums" keep each track a quiet bed under the words, not a song.
const PROMPTS: Record<Mood, string> = {
  calm: "Calm ambient background music for reading: slow, sparse felt piano notes over a soft warm string pad, peaceful and gentle, no drums, no vocals.",
  tense: "Tense suspense background music for reading: a low pulsing cello ostinato, a quiet heartbeat-like drum, a thin high string tremolo, building unease, no melody, no vocals.",
  eerie: "Eerie ambient background music for reading: a cold, slightly detuned music box playing sparse notes over a low hollow drone and faint wind, unsettling and still, no vocals.",
  warm: "Warm cozy background music for reading: gentle fingerpicked acoustic guitar with a soft cello line, like a quiet evening by the fire, no drums, no vocals.",
  wondrous: "Wondrous magical background music for reading: shimmering celesta and harp arpeggios over an airy, glowing string pad, a feeling of discovery and awe, no drums, no vocals.",
};

const apiKey = process.env.ElevenLabs_API_KEY;
if (!apiKey) {
  console.error("ElevenLabs_API_KEY is not set. Run: node --env-file=.env.local scripts/generate-music.ts");
  process.exit(1);
}

const asked = process.argv.slice(2);
const unknown = asked.filter((mood) => !isMood(mood));
if (unknown.length) {
  console.error(`Unknown mood: ${unknown.join(", ")}. Moods: ${MOODS.join(", ")}`);
  process.exit(1);
}

await mkdir("public/music", { recursive: true });
for (const mood of asked.length ? asked.filter(isMood) : MOODS) {
  console.log(`${mood}: generating…`);
  const response = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: PROMPTS[mood],
      model_id: "eleven_text_to_sound_v3",
      duration_seconds: 30, // the longest ElevenLabs makes; a longer loop repeats less often
      loop: true,
      prompt_influence: 0.6,
    }),
  });
  if (!response.ok) {
    console.error(`${mood}: ElevenLabs answered ${response.status}: ${await response.text()}`);
    process.exitCode = 1;
    continue;
  }
  const file = `public/music/${mood}.mp3`;
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
  console.log(`${mood}: saved ${file}`);
}
