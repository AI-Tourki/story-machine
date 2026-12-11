// The model writes the scene, then this marker on its own line, then numbered choices.
// Plain text (not JSON) so the scene can be shown while it streams.
export const CHOICES_MARKER = "[[CHOICES]]";
export const MAX_CHOICES = 3;

export type StoryReply = { scene: string; choices: string[] };

// "1. x", "2) x", "3 - x", "١. x" (Arabic-Indic digits), or a "- x" / "• x" bullet.
const CHOICE_LINE = /^\s*(?:[0-9٠-٩]+\s*[.)\-–]|[-*•])\s*(.+?)\s*$/;

export function parseReply(text: string): StoryReply {
  const at = text.indexOf(CHOICES_MARKER);
  if (at === -1) return { scene: withoutPartialMarker(text).trim(), choices: [] };

  const choices = text
    .slice(at + CHOICES_MARKER.length)
    .split("\n")
    .map((line) => CHOICE_LINE.exec(line)?.[1])
    .filter((choice): choice is string => Boolean(choice))
    .slice(0, MAX_CHOICES);

  return { scene: text.slice(0, at).trim(), choices };
}

export function formatReply({ scene, choices }: StoryReply): string {
  const list = choices.map((choice, i) => `${i + 1}. ${choice}`).join("\n");
  return `${scene}\n\n${CHOICES_MARKER}\n${list}`;
}

// While streaming, the text can end with the start of the marker ("[[CHO"); don't show that as story.
function withoutPartialMarker(text: string): string {
  for (let size = CHOICES_MARKER.length - 1; size > 0; size--) {
    if (text.endsWith(CHOICES_MARKER.slice(0, size))) return text.slice(0, -size);
  }
  return text;
}
