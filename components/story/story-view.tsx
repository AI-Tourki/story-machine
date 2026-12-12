"use client";

import { useEffect, useRef } from "react";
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
  const sceneRef = useRef<HTMLElement>(null);

  // The pressed button is gone, so focus would fall to <body>: focus the new scene and put its start at the top.
  // min-h-dvh lets an empty scene scroll that far; overflow-anchor:none stops streamed text scrolling the page.
  useEffect(() => {
    if (status !== "writing") return;
    sceneRef.current?.focus({ preventScroll: true });
    sceneRef.current?.scrollIntoView({ block: "start" });
  }, [status]);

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
        <section
          ref={sceneRef}
          tabIndex={-1}
          aria-busy={status === "writing"}
          className="flex scroll-mt-8 flex-col gap-6 min-h-dvh outline-none [overflow-anchor:none]"
        >
          <SceneText text={current.scene} />

          {status === "writing" && (
            <p role="status" className="text-sm text-muted-foreground motion-safe:animate-pulse">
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

          {status === "ended" && <p className="text-lg font-medium">{strings.theEnd}</p>}

          {(status === "error" || status === "limited") && (
            <div role="alert" className="flex flex-col items-start gap-3">
              <p className="text-destructive">{status === "limited" ? strings.slowDown : strings.error}</p>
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
