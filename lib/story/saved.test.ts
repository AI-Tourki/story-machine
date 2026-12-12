import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSavedStory, serializeStory, type SavedStory } from "./saved.ts";

const story: SavedStory = {
  spark: "A lighthouse keeper finds a watch that runs backwards.",
  turns: [{ mood: "eerie", scene: "The lamp flickers.", choices: ["Climb up", "Wait"], picked: "Climb up" }],
  current: { mood: "tense", scene: "At the top, a stranger waits.", choices: ["Speak", "Hide"] },
};

test("should restore the same story when it was saved by serializeStory", () => {
  assert.deepEqual(parseSavedStory(serializeStory(story), "en"), story);
});

test("should return null when nothing was saved or the JSON is corrupt", () => {
  assert.equal(parseSavedStory(null, "en"), null);
  assert.equal(parseSavedStory("{not json", "en"), null);
  assert.equal(parseSavedStory('"just a string"', "en"), null);
});

test("should return null when the saved shape is invalid", () => {
  const bad: unknown[] = [
    { ...story, spark: "" },
    { ...story, turns: "nope" },
    { ...story, turns: [{ scene: "x", choices: [] }] }, // turn without picked
    { ...story, current: null },
    { ...story, current: { scene: "x", choices: [] } }, // nothing to choose from
    { ...story, current: { scene: "", choices: ["a"] } },
    { ...story, current: { scene: "x", choices: [1, 2] } },
    { ...story, current: { ...story.current, mood: "furious" } },
  ];
  for (const value of bad) assert.equal(parseSavedStory(JSON.stringify(value), "en"), null, JSON.stringify(value));
});
