"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary, Locale } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { useMoodMusic } from "@/hooks/use-mood-music";
import { useStory } from "@/hooks/use-story";
import { NavMenu } from "./nav-menu";
import { SkyBackdrop } from "./sky-backdrop";
import { SparkForm } from "./spark-form";
import { StoryView } from "./story-view";

type StoryMachineProps = {
  language: Locale;
  strings: Dictionary["story"];
  /** The other language's name, written in that language, for the menu's language switch. */
  switchLanguage: string;
};

const noSubscribe = () => () => {};

// The server can't see a saved story, so it (and hydration) render the empty form; the session mounts after.
export function StoryMachine({ language, strings, switchLanguage }: StoryMachineProps) {
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  if (!hydrated) {
    return (
      <>
        <NavMenu language={language} strings={strings} switchLanguage={switchLanguage} />
        <SparkForm strings={strings} onStart={() => {}} />
      </>
    );
  }
  // key: switching language must load that language's story, not keep this one.
  return <StorySession key={language} language={language} strings={strings} switchLanguage={switchLanguage} />;
}

function StorySession({ language, strings, switchLanguage }: StoryMachineProps) {
  const story = useStory(language);
  // The home screen stays quiet; an open story plays its current scene's mood.
  const music = useMoodMusic(story.spark ? story.current?.mood : undefined);

  // The story is saved, so one stray tap would otherwise throw it away for good.
  function startOver() {
    if (story.status === "ended" || window.confirm(strings.confirmNewStory)) story.reset();
  }
  // Offered at every choice point, not only the end: a story ends only at the scene limit, which few reach.
  const canKeep = Boolean(story.spark) && story.status !== "writing";
  const keep = () => window.print();

  // First in both layouts, so opening a story keeps the same menu instead of mounting a new one.
  const menu = (
    <NavMenu
      language={language}
      strings={strings}
      switchLanguage={switchLanguage}
      onNewStory={story.spark ? startOver : undefined}
      onKeep={canKeep ? keep : undefined}
      music={story.spark ? music : undefined}
    />
  );

  // The sky belongs to the home screen; an open story is read on the maroon, lit by its mood.
  if (story.spark) {
    return (
      <>
        {menu}
        <StoryBody story={story} strings={strings} canKeep={canKeep} onKeep={keep} onStartOver={startOver} />
      </>
    );
  }
  return (
    <>
      {menu}
      <SkyBackdrop />
      <SparkForm strings={strings} onStart={story.start} />
    </>
  );
}

type StoryBodyProps = {
  story: ReturnType<typeof useStory>;
  strings: Dictionary["story"];
  canKeep: boolean;
  onKeep: () => void;
  onStartOver: () => void;
};

function StoryBody({ story, strings, canKeep, onKeep, onStartOver }: StoryBodyProps) {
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
        {canKeep && (
          <Button
            variant="ghost"
            className="h-12 rounded-[50%] border border-foreground/50 px-8 text-sm font-medium text-foreground transition-all duration-300 hover:scale-[1.03] hover:border-foreground hover:bg-foreground/10 hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] motion-reduce:hover:scale-100 ltr:uppercase ltr:tracking-[0.25em]"
            title={strings.keepHint}
            onClick={onKeep}
          >
            {strings.keep}
          </Button>
        )}
        <Button variant="ghost" className="h-11 rounded-full px-5 text-sm text-foreground/75 hover:bg-transparent hover:text-foreground ltr:uppercase ltr:tracking-[0.2em]" onClick={onStartOver}>
          {strings.newStory}
        </Button>
      </div>
    </div>
  );
}
