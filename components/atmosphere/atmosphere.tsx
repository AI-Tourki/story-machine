"use client";

import { useEffect, useRef } from "react";
import type { Mood } from "@/lib/story/reply";
import type { AtmosphereScene } from "./atmosphere-scene";

// Decoration only: hidden from screen readers, ignores clicks, and loads three.js after the page is usable.
export function Atmosphere({ mood }: { mood: Mood }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<AtmosphereScene | null>(null);
  const moodRef = useRef(mood);

  useEffect(() => {
    moodRef.current = mood;
    sceneRef.current?.setMood(mood);
  }, [mood]);

  useEffect(() => {
    let cancelled = false;
    // The dynamic import puts three.js in its own chunk, fetched only once this effect runs.
    import("./atmosphere-scene")
      .then(({ createAtmosphere }) => {
        if (cancelled || !canvasRef.current) return;
        sceneRef.current = createAtmosphere(canvasRef.current, moodRef.current);
      })
      .catch((error) => console.error("Atmosphere failed to load:", error));
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full print:hidden" />;
}
