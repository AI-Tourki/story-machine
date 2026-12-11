"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary, Locale } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { useStory } from "@/hooks/use-story";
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

  if (!story.spark) return <SparkForm strings={strings} onStart={story.start} />;

  return (
    <div className="flex flex-col gap-10">
      <blockquote className="border-s-2 border-primary ps-4 text-muted-foreground">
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
      <Button variant="ghost" className="h-11 self-start" onClick={story.reset}>
        {strings.newStory}
      </Button>
    </div>
  );
}
