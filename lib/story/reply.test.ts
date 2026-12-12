import { test } from "node:test";
import assert from "node:assert/strict";
import { CHOICES_MARKER, formatReply, parseReply } from "./reply.ts";

const TENSE = "[[MOOD: tense]]";

test("should split scene and numbered choices when the marker is present", () => {
  const text = `The door creaks open.\n\n${CHOICES_MARKER}\n1. Step inside\n2) Call out\n3 - Run`;
  assert.deepEqual(parseReply(text), {
    mood: "calm",
    scene: "The door creaks open.",
    choices: ["Step inside", "Call out", "Run"],
  });
});

test("should read Arabic-Indic numbers and bullet choices", () => {
  const text = `فُتح الباب.\n${CHOICES_MARKER}\n١. ادخل\n٢. نادِ\n- اهرب`;
  assert.deepEqual(parseReply(text).choices, ["ادخل", "نادِ", "اهرب"]);
});

test("should keep at most three choices when the model writes more", () => {
  const text = `Scene.\n${CHOICES_MARKER}\n1. a\n2. b\n3. c\n4. d`;
  assert.deepEqual(parseReply(text).choices, ["a", "b", "c"]);
});

test("should return the whole text as the scene when the marker is missing", () => {
  assert.deepEqual(parseReply("Just prose, no choices."), {
    mood: "calm",
    scene: "Just prose, no choices.",
    choices: [],
  });
});

test("should hide a half-streamed marker at the end of the text", () => {
  assert.equal(parseReply("The wind howls.\n\n[[CHO").scene, "The wind howls.");
});

test("should round-trip a reply through formatReply and parseReply", () => {
  const reply = { mood: "eerie" as const, scene: "A scene.", choices: ["Left", "Right"] };
  assert.deepEqual(parseReply(formatReply(reply)), reply);
});

test("should read the mood tag and keep it out of the scene", () => {
  assert.deepEqual(parseReply(`${TENSE}\nThe floor shakes.\n${CHOICES_MARKER}\n1. Hold on`), {
    mood: "tense",
    scene: "The floor shakes.",
    choices: ["Hold on"],
  });
});

test("should accept the mood tag in any case and without a line break after it", () => {
  assert.equal(parseReply("[[mood:WARM]] The fire crackles.").mood, "warm");
  assert.equal(parseReply("[[mood:WARM]] The fire crackles.").scene, "The fire crackles.");
});

test("should fall back to calm when the mood is unknown", () => {
  const reply = parseReply("[[MOOD: furious]]\nShe slams the door.");
  assert.deepEqual([reply.mood, reply.scene], ["calm", "She slams the door."]);
});

test("should show no scene text while the mood tag is still streaming", () => {
  for (const partial of ["[", "[[MO", "[[MOOD: te", "  [[MOOD: tense"]) {
    assert.equal(parseReply(partial).scene, "", partial);
  }
});

test("should keep a scene that merely starts with a bracket", () => {
  assert.equal(parseReply("[A note pinned to the door]").scene, "[A note pinned to the door]");
});
