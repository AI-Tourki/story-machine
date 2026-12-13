"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary, Locale } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { useStory } from "@/hooks/use-story";
import { SkyBackdrop } from "./sky-backdrop";
import { SparkForm } from "./spark-form";
import { StoryView } from "./story-view";

type StoryMachineProps = { language: Locale; strings: Dictionary["story"] };

const noSubscribe = () => () => {};

// The server can't see a saved story, so it (and hydration) render the empty form; the session mounts after.
export function StoryMachine({ language, strings }: StoryMachineProps) {
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!hydrated) return <SparkForm strings={strings} onStart={() => {}} />;
  // key: switching language must load that language's story, not keep this one.
  return <StorySession key={language} language={language} strings={strings} />;
}

function StorySession({ language, strings }: StoryMachineProps) {
  const story = useStory(language);

  // The sky belongs to the home screen; an open story is read on the maroon, lit by its mood.
  if (story.spark) return <StoryBody story={story} strings={strings} />;
  return (
    <>
      <SkyBackdrop />
      <SparkForm strings={strings} onStart={story.start} />
    </>
  );
}

function StoryBody({ story, strings }: { story: ReturnType<typeof useStory>; strings: StoryMachineProps["strings"] }) {
  // The story is saved, so one stray tap would otherwise throw it away for good.
  function startOver() {
    if (story.status === "ended" || window.confirm(strings.confirmNewStory)) story.reset();
  }

  return (
    // data-page-mood: globals.css reads it to light the whole page, header included, for the scene being read.
    <div data-page-mood={story.current?.mood ?? "calm"} className="flex flex-col gap-10">
      <blockquote className="rounded-2xl border border-border border-s-2 border-s-mood bg-foreground/5 p-5 font-serif text-xl leading-relaxed font-light text-foreground/85">
        {story.spark}
      </blockquote>
      <StoryView
        strings={strings}
        turns={story.turns}
        current={story.current}
        status={story.status}
        onChoose={story.choose}
        onRetry={story.retry}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 print:hidden">
        {/* Offered at every choice point, not only the end: a story ends only at the scene limit, which few reach. */}
        {story.status !== "writing" && (
          <Button
            variant="ghost"
            className="h-12 rounded-[50%] border border-foreground/50 px-8 text-sm font-medium text-foreground transition-all duration-300 hover:scale-[1.03] hover:border-foreground hover:bg-foreground/10 hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] motion-reduce:hover:scale-100 ltr:uppercase ltr:tracking-[0.25em]"
            title={strings.keepHint}
            onClick={() => window.print()}
          >
            {strings.keep}
          </Button>
        )}
        <Button variant="ghost" className="h-11 rounded-full px-5 text-sm text-foreground/75 hover:bg-transparent hover:text-foreground ltr:uppercase ltr:tracking-[0.2em]" onClick={startOver}>
          {strings.newStory}
        </Button>
      </div>
    </div>
  );
}
