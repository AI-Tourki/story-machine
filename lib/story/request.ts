import { isMood, MAX_CHOICES, type StoryReply } from "./reply.ts";

export type StoryLanguage = "en" | "ar";

// A scene the reader has already seen, with the choice they picked.
export type Turn = StoryReply & { picked: string };

export type StoryRequest = { language: StoryLanguage; spark: string; turns: Turn[] };

export const LIMITS = { spark: 500, scene: 4000, choice: 200, turns: 40 } as const;

// The server accepts at most LIMITS.turns past scenes, so the scene written after that many must end the story.
export const isFinalScene = (turnCount: number) => turnCount >= LIMITS.turns;

type ParseResult = { ok: true; value: StoryRequest } | { ok: false; error: string };

// The request body comes from the browser, so nothing in it is trusted until it passes here.
export function parseStoryRequest(body: unknown): ParseResult {
  if (!isRecord(body)) return fail("Body must be a JSON object.");
  const { language, spark, turns } = body;

  if (language !== "en" && language !== "ar") return fail('language must be "en" or "ar".');
  if (!isText(spark, LIMITS.spark)) return fail(`spark must be 1–${LIMITS.spark} characters.`);
  if (!Array.isArray(turns) || turns.length > LIMITS.turns) {
    return fail(`turns must be an array of at most ${LIMITS.turns} items.`);
  }

  const parsedTurns: Turn[] = [];
  for (const [i, turn] of turns.entries()) {
    if (!isRecord(turn)) return fail(`turns[${i}] must be an object.`);
    const { mood, scene, choices, picked } = turn;
    if (!isMood(mood)) return fail(`turns[${i}].mood must be a known mood.`);
    if (!isText(scene, LIMITS.scene)) return fail(`turns[${i}].scene must be 1–${LIMITS.scene} characters.`);
    if (!Array.isArray(choices) || choices.length > MAX_CHOICES || !choices.every((c) => isText(c, LIMITS.choice))) {
      return fail(`turns[${i}].choices must be up to ${MAX_CHOICES} short strings.`);
    }
    if (!isText(picked, LIMITS.choice)) return fail(`turns[${i}].picked must be 1–${LIMITS.choice} characters.`);
    parsedTurns.push({ mood, scene: scene.trim(), choices: choices.map((c: string) => c.trim()), picked: picked.trim() });
  }

  return { ok: true, value: { language, spark: spark.trim(), turns: parsedTurns } };
}

type SpeakResult = { ok: true; text: string } | { ok: false; error: string };

// /api/speak reads aloud whatever text it is sent, at ElevenLabs' cost per character: capping it at a scene's length
// keeps the route from becoming a free reader for any long text.
export function parseSpeakRequest(body: unknown): SpeakResult {
  if (!isRecord(body) || !isText(body.text, LIMITS.scene)) {
    return { ok: false, error: `text must be 1–${LIMITS.scene} characters.` };
  }
  return { ok: true, text: body.text.trim() };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function fail(error: string): ParseResult {
  return { ok: false, error };
}
