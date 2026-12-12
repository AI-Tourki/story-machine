"use client";

import { useEffect, useRef, useState } from "react";
import { parseReply, type StoryReply } from "@/lib/story/reply";
import { isFinalScene, type StoryLanguage, type Turn } from "@/lib/story/request";
import { parseSavedStory, savedStoryKey, serializeStory } from "@/lib/story/saved";

export type StoryStatus = "idle" | "writing" | "choosing" | "ended" | "error" | "limited";

// Holds one story: the spark, the scenes already chosen through (turns), and the scene being written now.
// Reads localStorage while rendering, so it must only run in the browser, after hydration.
export function useStory(language: StoryLanguage) {
  const [saved] = useState(() => parseSavedStory(readStorage(savedStoryKey(language)), language));
  const [spark, setSpark] = useState<string | null>(saved?.spark ?? null);
  const [turns, setTurns] = useState<Turn[]>(saved?.turns ?? []);
  const [current, setCurrent] = useState<StoryReply | null>(saved?.current ?? null);
  const [status, setStatus] = useState<StoryStatus>(saved ? "choosing" : "idle");
  const inFlight = useRef<AbortController | null>(null);
  const storageKey = savedStoryKey(language);

  // Leaving the page cancels the scene being written, so OpenRouter stops generating it.
  // pagehide covers reload and closing the tab, where React never unmounts: the cut-off stream is then ignored, not reported.
  useEffect(() => {
    const cancel = () => inFlight.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, []);

  // Never rejects: every failure ends in the "error" status, so callers can fire it without awaiting.
  async function write(storySpark: string, storyTurns: Turn[]) {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    // Keep the last mood until the new scene's tag arrives, so the atmosphere doesn't flash back to calm.
    setCurrent((previous) => ({ mood: previous?.mood ?? "calm", scene: "", choices: [] }));
    setStatus("writing");

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, spark: storySpark, turns: storyTurns }),
        signal: controller.signal,
      });
      if (response.status === 429) {
        setStatus("limited"); // expected, not a failure: nothing to log
        return;
      }
      if (!response.ok || !response.body) throw new Error(`Story request failed with ${response.status}`);

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += value;
        const partial = parseReply(text);
        setCurrent((previous) => (partial.scene ? partial : { ...partial, mood: previous?.mood ?? partial.mood }));
      }

      const reply = parseReply(text);
      if (isFinalScene(storyTurns.length)) {
        // shortcut: the ending isn't saved, so a reload returns to the last choice and writes the ending again.
        setCurrent({ ...reply, choices: [] }); // any choices the model wrote anyway would lead to a rejected request
        setStatus("ended");
        return;
      }
      if (reply.choices.length === 0) throw new Error("The model's reply had no choices");
      setCurrent(reply);
      setStatus("choosing");
      // Saved only at a choice point: a refresh mid-scene returns here instead of re-requesting (and re-paying for) it.
      writeStorage(storageKey, serializeStory({ spark: storySpark, turns: storyTurns, current: reply }));
    } catch (error) {
      if (controller.signal.aborted) return; // replaced by a newer request or the reader left
      console.error(error);
      setStatus("error");
    }
  }

  function start(newSpark: string) {
    writeStorage(storageKey, null);
    setSpark(newSpark);
    setTurns([]);
    void write(newSpark, []);
  }

  function choose(choice: string) {
    if (!spark || !current) return;
    const nextTurns = [...turns, { ...current, picked: choice }];
    setTurns(nextTurns);
    void write(spark, nextTurns);
  }

  function retry() {
    if (spark) void write(spark, turns);
  }

  function reset() {
    inFlight.current?.abort();
    writeStorage(storageKey, null);
    setSpark(null);
    setTurns([]);
    setCurrent(null);
    setStatus("idle");
  }

  return { spark, turns, current, status, start, choose, retry, reset };
}

// Storage is best-effort: it throws when full, disabled or blocked, and the story must keep working without it.
function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    console.error(error);
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch (error) {
    console.error(error);
  }
}
