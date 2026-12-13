"use client";

import { useEffect, useRef } from "react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { ChapterMark } from "./chapter-mark";
import { ChoiceList } from "./choice-list";
import { ReadAloud } from "./read-aloud";
import type { StoryStatus } from "@/hooks/use-story";
import type { StoryReply } from "@/lib/story/reply";
import { LIMITS, type Turn } from "@/lib/story/request";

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
        <section key={i} data-mood={turn.mood} className="flex flex-col gap-6">
          <ChapterMark label={strings.scene} number={i + 1} />
          <SceneText text={turn.scene} />
          <p className="text-base text-foreground/65">
            {strings.youChose} {turn.picked}
          </p>
          {/* Fades out along the reading direction, in this scene's own mood. */}
          <div aria-hidden="true" className="mt-4 h-px bg-linear-to-r from-mood/70 to-transparent rtl:bg-linear-to-l print:hidden" />
        </section>
      ))}

      {current && (
        <section
          ref={sceneRef}
          tabIndex={-1}
          aria-busy={status === "writing"}
          data-mood={current.mood}
          className="flex scroll-mt-8 flex-col gap-6 min-h-dvh outline-none [overflow-anchor:none] print:min-h-0"
        >
          {/* The story has at most LIMITS.turns scenes with choices, then one that ends it. */}
          <ChapterMark label={strings.scene} number={turns.length + 1} progress={(turns.length + 1) / (LIMITS.turns + 1)} />
          {/* key: a new scene gets new paragraphs, so its text rises in again instead of reusing the last scene's.
              Only while writing: a saved scene the reader returns to is shown at once. */}
          <SceneText key={turns.length} text={current.scene} reveal={status === "writing"} />

          {/* Only once the scene is whole: reading half-streamed text would stop mid-sentence. */}
          {(status === "choosing" || status === "ended") && <ReadAloud text={current.scene} strings={strings} />}

          {status === "writing" && (
            <p role="status" className="print:hidden text-base text-foreground/70 motion-safe:animate-pulse">
              {strings.writing}
            </p>
          )}

          {status === "choosing" && (
            <ChoiceList heading={strings.choose} choices={current.choices} onChoose={onChoose} />
          )}

          {status === "ended" && (
            <p className="font-serif text-5xl font-light text-foreground [text-shadow:0_0_32px_var(--mood)] sm:text-6xl ltr:tracking-wide print:[text-shadow:none]">
              {strings.theEnd}
            </p>
          )}

          {(status === "error" || status === "limited") && (
            <div role="alert" className="flex flex-col items-start gap-3 print:hidden">
              <p className="text-destructive">{status === "limited" ? strings.slowDown : strings.error}</p>
              <Button variant="ghost" onClick={onRetry} className="liquid-glass h-11 rounded-full bg-foreground/10 px-6 text-sm font-medium text-foreground hover:bg-foreground/15 ltr:uppercase ltr:tracking-[0.2em]">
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
function SceneText({ text, reveal = false }: { text: string; reveal?: boolean }) {
  return (
    <div className="flex flex-col gap-5 text-lg leading-loose font-light text-foreground/90 sm:text-xl sm:leading-loose">
      {text.split(/\n\s*\n/).map((paragraph, i) => (
        <p key={i} className={reveal ? "motion-safe:animate-[scene-in_0.6s_ease-out_both]" : undefined}>
          {paragraph}
        </p>
      ))}
    </div>
  );
}
