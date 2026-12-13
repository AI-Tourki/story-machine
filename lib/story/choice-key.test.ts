import assert from "node:assert/strict";
import { test } from "node:test";
import { choiceIndexForKey } from "./choice-key.ts";

test("should return the choice's index when a number key within range is pressed", () => {
  assert.equal(choiceIndexForKey("1", 3), 0);
  assert.equal(choiceIndexForKey("3", 3), 2);
});

test("should accept Arabic-Indic digits when the keyboard is Arabic", () => {
  assert.equal(choiceIndexForKey("٢", 3), 1);
});

test("should return null when the key is past the last choice or not a choice key", () => {
  assert.equal(choiceIndexForKey("3", 2), null);
  assert.equal(choiceIndexForKey("0", 3), null);
  assert.equal(choiceIndexForKey("a", 3), null);
  assert.equal(choiceIndexForKey("", 3), null);
  assert.equal(choiceIndexForKey("12", 3), null);
});
