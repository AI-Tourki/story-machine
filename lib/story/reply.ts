// The model writes a mood tag, the scene, then this marker on its own line, then numbered choices.
// Plain text (not JSON) so the scene can be shown while it streams.
export const CHOICES_MARKER = "[[CHOICES]]";
export const MAX_CHOICES = 3;

// The mood comes first so the atmosphere can change as soon as the scene starts streaming.
export const MOODS = ["calm", "tense", "eerie", "warm", "wondrous"] as const;
export type Mood = (typeof MOODS)[number];
const MOOD_OPEN = "[[MOOD:";
const MOOD_TAG = /^\[\[MOOD:\s*([a-z]*)\s*\]\]/i;

export const isMood = (value: unknown): value is Mood => MOODS.includes(value as Mood);

export type StoryReply = { mood: Mood; scene: string; choices: string[] };

// "1. x", "2) x", "3 - x", "١. x" (Arabic-Indic digits), or a "- x" / "• x" bullet.
const CHOICE_LINE = /^\s*(?:[0-9٠-٩]+\s*[.)\-–]|[-*•])\s*(.+?)\s*$/;

export function parseReply(fullText: string): StoryReply {
  const { mood, text } = splitMood(fullText);
  const at = text.indexOf(CHOICES_MARKER);
  if (at === -1) return { mood, scene: withoutPartialMarker(text).trim(), choices: [] };

  const choices = text
    .slice(at + CHOICES_MARKER.length)
    .split("\n")
    .map((line) => CHOICE_LINE.exec(line)?.[1])
    .filter((choice): choice is string => Boolean(choice))
    .slice(0, MAX_CHOICES);

  return { mood, scene: text.slice(0, at).trim(), choices };
}

export function formatReply({ mood, scene, choices }: StoryReply): string {
  const list = choices.map((choice, i) => `${i + 1}. ${choice}`).join("\n");
  return `${MOOD_OPEN} ${mood}]]\n${scene}\n\n${CHOICES_MARKER}\n${list}`;
}

// A missing or unknown mood is "calm": a wrong background must never cost the reader the scene.
function splitMood(fullText: string): { mood: Mood; text: string } {
  const head = fullText.trimStart();
  const tag = MOOD_TAG.exec(head);
  if (tag) {
    const mood = tag[1].toLowerCase();
    return { mood: isMood(mood) ? mood : "calm", text: head.slice(tag[0].length) };
  }
  // A tag still streaming in ("[[MOO", "[[MOOD: te") is hidden until it closes.
  const upper = head.toUpperCase();
  const streamingTag = MOOD_OPEN.startsWith(upper) || (upper.startsWith(MOOD_OPEN) && !head.includes("]]"));
  return { mood: "calm", text: streamingTag ? "" : fullText };
}

// While streaming, the text can end with the start of the marker ("[[CHO"); don't show that as story.
function withoutPartialMarker(text: string): string {
  for (let size = CHOICES_MARKER.length - 1; size > 0; size--) {
    if (text.endsWith(CHOICES_MARKER.slice(0, size))) return text.slice(0, -size);
  }
  return text;
}
