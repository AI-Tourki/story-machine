"use client";

import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import type { StoryStatus } from "@/hooks/use-story";
import type { StoryReply } from "@/lib/story/reply";
import type { Turn } from "@/lib/story/request";

type StoryViewProps = {
  strings: Dictionary["story"];
  turns: Turn[];
  current: StoryReply | null;
  status: StoryStatus;
  onChoose: (choice: string) => void;
  onRetry: () => void;
};

export function StoryView({ strings, turns, current, status, onChoose, onRetry }: StoryViewProps) {
  return (
    <div className="flex flex-col gap-10">
      {turns.map((turn, i) => (
        <section key={i} className="flex flex-col gap-4">
          <SceneText text={turn.scene} />
          <p className="border-s-2 border-primary/40 ps-3 text-sm text-muted-foreground">
            {strings.youChose} {turn.picked}
          </p>
        </section>
      ))}

      {current && (
        <section aria-busy={status === "writing"} className="flex flex-col gap-6">
          <SceneText text={current.scene} />

          {status === "writing" && (
            <p role="status" className="animate-pulse text-sm text-muted-foreground">
              {strings.writing}
            </p>
          )}

          {status === "choosing" && (
            <div role="group" aria-labelledby="choose-heading" className="flex flex-col gap-3">
              <h2 id="choose-heading" className="text-sm font-medium text-muted-foreground">
                {strings.choose}
              </h2>
              {current.choices.map((choice, i) => (
                <Button
                  key={i}
                  variant="outline"
                  className="h-auto min-h-11 justify-start whitespace-normal px-4 py-3 text-start text-base"
                  onClick={() => onChoose(choice)}
                >
                  {choice}
                </Button>
              ))}
            </div>
          )}

          {status === "error" && (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p className="text-destructive">{strings.error}</p>
              <Button onClick={onRetry} className="h-11 px-6">
                {strings.retry}
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// The model separates paragraphs with a blank line.
function SceneText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-4 text-lg leading-loose">
      {text.split(/\n\s*\n/).map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
    </div>
  );
}
