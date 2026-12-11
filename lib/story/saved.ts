import { MAX_CHOICES, type StoryReply } from "./reply.ts";
import { isRecord, isText, LIMITS, parseStoryRequest, type StoryLanguage, type Turn } from "./request.ts";

// A story paused at a choice: everything needed to show it again after a refresh.
export type SavedStory = { spark: string; turns: Turn[]; current: StoryReply };

// v1: bump it when SavedStory changes shape, so old saves are ignored instead of misread.
export const savedStoryKey = (language: StoryLanguage) => `story-machine:v1:${language}`;

export function serializeStory(story: SavedStory): string {
  return JSON.stringify(story);
}

// localStorage is user-editable and may hold an older shape, so it is checked like any untrusted input.
export function parseSavedStory(raw: string | null, language: StoryLanguage): SavedStory | null {
  if (raw === null) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;

  const request = parseStoryRequest({ language, spark: data.spark, turns: data.turns });
  if (!request.ok) return null;

  const { current } = data;
  if (!isRecord(current) || !isText(current.scene, LIMITS.scene)) return null;
  const { choices } = current;
  if (!Array.isArray(choices) || choices.length === 0 || choices.length > MAX_CHOICES) return null;
  if (!choices.every((c) => isText(c, LIMITS.choice))) return null;

  return { spark: request.value.spark, turns: request.value.turns, current: { scene: current.scene, choices } };
}
