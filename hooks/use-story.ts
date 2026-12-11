"use client";

import { useEffect, useRef, useState } from "react";
import { parseReply, type StoryReply } from "@/lib/story/reply";
import type { StoryLanguage, Turn } from "@/lib/story/request";

export type StoryStatus = "idle" | "writing" | "choosing" | "error";

// Holds one story: the spark, the scenes already chosen through (turns), and the scene being written now.
export function useStory(language: StoryLanguage) {
  const [spark, setSpark] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [current, setCurrent] = useState<StoryReply | null>(null);
  const [status, setStatus] = useState<StoryStatus>("idle");
  const inFlight = useRef<AbortController | null>(null);

  // Leaving the page cancels the scene being written, so OpenRouter stops generating it.
  useEffect(() => () => inFlight.current?.abort(), []);

  // Never rejects: every failure ends in the "error" status, so callers can fire it without awaiting.
  async function write(storySpark: string, storyTurns: Turn[]) {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setCurrent({ scene: "", choices: [] });
    setStatus("writing");

    try {
      const response = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, spark: storySpark, turns: storyTurns }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error(`Story request failed with ${response.status}`);

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += value;
        setCurrent(parseReply(text));
      }

      const reply = parseReply(text);
      if (reply.choices.length === 0) throw new Error("The model's reply had no choices");
      setCurrent(reply);
      setStatus("choosing");
    } catch (error) {
      if (controller.signal.aborted) return; // replaced by a newer request or the reader left
      console.error(error);
      setStatus("error");
    }
  }

  function start(newSpark: string) {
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
    setSpark(null);
    setTurns([]);
    setCurrent(null);
    setStatus("idle");
  }

  return { spark, turns, current, status, start, choose, retry, reset };
}
