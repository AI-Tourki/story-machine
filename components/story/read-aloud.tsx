"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Square, Volume2 } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { setVoicePlaying } from "@/hooks/use-mood-music";

type ReadAloudStatus = "idle" | "loading" | "playing" | "error" | "limited";

type ReadAloudProps = { text: string; strings: Dictionary["story"] };

// One button for one finished scene. It unmounts when the reader picks a choice, which silences it.
export function ReadAloud({ text, strings }: ReadAloudProps) {
  const [status, setStatus] = useState<ReadAloudStatus>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  // The old scene must never keep talking over the new one, or finish downloading after the reader has moved on.
  useEffect(() => {
    const release = () => {
      requestRef.current?.abort();
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      URL.revokeObjectURL(audio.src);
    };
    return release;
  }, []);

  // The mood music steps back while the voice reads, and comes back when it stops or this scene goes.
  useEffect(() => {
    setVoicePlaying(status === "playing");
    return () => setVoicePlaying(false);
  }, [status]);

  // Never rejects: every failure ends in a status the button can show.
  async function listen() {
    const controller = new AbortController();
    requestRef.current = controller;
    try {
      let audio = audioRef.current;
      // Fetched once per scene: a replay plays the same clip instead of paying ElevenLabs again.
      if (!audio) {
        setStatus("loading");
        const response = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        });
        if (response.status === 429) {
          setStatus("limited"); // expected, not a failure: nothing to log
          return;
        }
        if (!response.ok) throw new Error(`Speak request failed with ${response.status}`);
        audio = new Audio(URL.createObjectURL(await response.blob()));
        audio.onended = () => setStatus("idle");
        audioRef.current = audio;
        controller.signal.throwIfAborted(); // cancelled while the clip arrived: keep it for later, but stay quiet
      }
      await audio.play();
      setStatus("playing");
    } catch (error) {
      if (controller.signal.aborted) return; // the reader cancelled, or left the scene
      // After the wait, Safari may no longer count this as the reader's tap. The clip is ready, so the next tap plays it.
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setStatus("idle");
        return;
      }
      console.error(error);
      setStatus("error");
    }
  }

  function onPress() {
    if (status === "loading") {
      requestRef.current?.abort();
      setStatus("idle");
    } else if (status === "playing" && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setStatus("idle");
    } else {
      void listen();
    }
  }

  const Icon = status === "loading" ? LoaderCircle : status === "playing" ? Square : Volume2;
  const label = status === "loading" ? strings.readAloudLoading : status === "playing" ? strings.readAloudStop : strings.readAloud;

  return (
    <div className="flex flex-col items-start gap-2 print:hidden">
      <Button
        variant="ghost"
        aria-busy={status === "loading"}
        className="liquid-glass h-11 rounded-full bg-foreground/10 px-6 text-sm font-medium text-foreground hover:bg-foreground/15 ltr:uppercase ltr:tracking-[0.2em] gap-2 px-5"
        onClick={onPress}
      >
        <Icon aria-hidden="true" className={status === "loading" ? "motion-safe:animate-spin" : undefined} />
        {label}
      </Button>
      {/* A changed button label is not reliably announced, so the wait is announced here too. */}
      <span role="status" className="sr-only">
        {status === "loading" ? strings.readAloudLoading : ""}
      </span>
      {(status === "error" || status === "limited") && (
        <p role="alert" className="text-base text-destructive">
          {status === "limited" ? strings.slowDown : strings.readAloudError}
        </p>
      )}
    </div>
  );
}
