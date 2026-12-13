import { test } from "node:test";
import assert from "node:assert/strict";
import { isFinalScene, LIMITS, parseSpeakRequest, parseStoryRequest } from "./request.ts";
import { buildMessages } from "./prompt.ts";

const validTurn = { mood: "calm" as const, scene: "A scene.", choices: ["Left", "Right"], picked: "Left" };

test("should accept a first request with no turns and trim the spark", () => {
  const result = parseStoryRequest({ language: "ar", spark: "  بحّار عجوز  ", turns: [] });
  assert.deepEqual(result, { ok: true, value: { language: "ar", spark: "بحّار عجوز", turns: [] } });
});

test("should reject bodies that are not story requests", () => {
  const bad = [
    null,
    [],
    { language: "fr", spark: "x", turns: [] },
    { language: "en", spark: "   ", turns: [] },
    { language: "en", spark: "x".repeat(LIMITS.spark + 1), turns: [] },
    { language: "en", spark: "x", turns: "nope" },
    { language: "en", spark: "x", turns: Array(LIMITS.turns + 1).fill(validTurn) },
    { language: "en", spark: "x", turns: [{ ...validTurn, picked: undefined }] },
    { language: "en", spark: "x", turns: [{ ...validTurn, choices: ["a", "b", "c", "d"] }] },
    { language: "en", spark: "x", turns: [{ ...validTurn, choices: [42] }] },
    { language: "en", spark: "x", turns: [{ ...validTurn, mood: "furious" }] },
    { language: "en", spark: "x", turns: [{ ...validTurn, mood: undefined }] },
  ];
  for (const body of bad) {
    assert.equal(parseStoryRequest(body).ok, false, JSON.stringify(body));
  }
});

test("should build system, spark, then scene and pick for each turn", () => {
  const messages = buildMessages({ language: "en", spark: "A lighthouse", turns: [validTurn] });
  assert.deepEqual(
    messages.map((m) => m.role),
    ["system", "user", "assistant", "user"],
  );
  assert.match(messages[0].content, /English/);
  assert.match(messages[1].content, /A lighthouse/);
  assert.match(messages[2].content, /^\[\[MOOD: calm\]\]/); // past scenes replay the format the model must follow
  assert.match(messages[3].content, /Left/);
});

test("should ask for Arabic when the language is ar", () => {
  const [system] = buildMessages({ language: "ar", spark: "x", turns: [] });
  assert.match(system.content, /Arabic/);
});

test("should ask for an ending with no choices when the next scene is the last one allowed", () => {
  const turns = Array(LIMITS.turns).fill(validTurn);
  assert.equal(isFinalScene(turns.length), true);
  const last = buildMessages({ language: "en", spark: "x", turns }).at(-1);
  assert.match(last?.content ?? "", /final scene/i);
});

test("should not ask for an ending before the last scene", () => {
  const turns = Array(LIMITS.turns - 1).fill(validTurn);
  assert.equal(isFinalScene(turns.length), false);
  const last = buildMessages({ language: "en", spark: "x", turns }).at(-1);
  assert.doesNotMatch(last?.content ?? "", /final scene/i);
});

test("should accept text to read aloud and trim it", () => {
  assert.deepEqual(parseSpeakRequest({ text: "  The door creaks open.  " }), { ok: true, text: "The door creaks open." });
});

test("should reject speak bodies when the text is missing, blank or longer than a scene", () => {
  const bad = [null, [], {}, { text: 42 }, { text: "   " }, { text: "x".repeat(LIMITS.scene + 1) }];
  for (const body of bad) {
    assert.equal(parseSpeakRequest(body).ok, false, JSON.stringify(body)?.slice(0, 40));
  }
});
