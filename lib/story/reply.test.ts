import { test } from "node:test";
import assert from "node:assert/strict";
import { CHOICES_MARKER, formatReply, parseReply } from "./reply.ts";

test("should split scene and numbered choices when the marker is present", () => {
  const text = `The door creaks open.\n\n${CHOICES_MARKER}\n1. Step inside\n2) Call out\n3 - Run`;
  assert.deepEqual(parseReply(text), {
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
    scene: "Just prose, no choices.",
    choices: [],
  });
});

test("should hide a half-streamed marker at the end of the text", () => {
  assert.equal(parseReply("The wind howls.\n\n[[CHO").scene, "The wind howls.");
});

test("should round-trip a reply through formatReply and parseReply", () => {
  const reply = { scene: "A scene.", choices: ["Left", "Right"] };
  assert.deepEqual(parseReply(formatReply(reply)), reply);
});
