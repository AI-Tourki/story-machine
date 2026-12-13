import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FADE_SECONDS, musicLevel, trackGain, trackUrl } from "@/lib/story/music";
import type { Mood } from "@/lib/story/reply";

const STORAGE_KEY = "story-machine:music";

// The read-aloud voice reports here, so the music can step back while it speaks.
let voicePlaying = false;
const voiceListeners = new Set<() => void>();
export function setVoicePlaying(playing: boolean) {
  if (playing === voicePlaying) return;
  voicePlaying = playing;
  voiceListeners.forEach((listener) => listener());
}
function subscribeToVoice(listener: () => void) {
  voiceListeners.add(listener);
  return () => {
    voiceListeners.delete(listener);
  };
}

// Web Audio, not <audio>: iPhone ignores volume changes on audio elements, and buffers loop without a gap.
type Engine = { context: AudioContext; master: GainNode };
type Track = { mood: Mood; source: AudioBufferSourceNode; gain: GainNode };
type Loaded = { buffer: AudioBuffer; level: number };

function fadeOut(context: AudioContext, track: Track) {
  const now = context.currentTime;
  track.gain.gain.cancelScheduledValues(now);
  track.gain.gain.setValueAtTime(track.gain.gain.value, now);
  track.gain.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
  track.source.stop(now + FADE_SECONDS);
}

function fadeIn({ context, master }: Engine, mood: Mood, { buffer, level }: Loaded): Track {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, context.currentTime);
  gain.gain.linearRampToValueAtTime(level, context.currentTime + FADE_SECONDS);
  gain.connect(master);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  source.start();
  return { mood, source, gain };
}

/** Plays the track for `mood` (undefined: silence) while the reader has music on; off until they turn it on. */
export function useMoodMusic(mood: Mood | undefined) {
  // Only mounted after hydration (see StoryMachine), so localStorage is there.
  const [on, setOn] = useState(() => localStorage.getItem(STORAGE_KEY) === "on");
  const voice = useSyncExternalStore(subscribeToVoice, () => voicePlaying, () => false);
  const engineRef = useRef<Engine | null>(null);
  const [engine, setEngine] = useState<Engine | null>(null);
  const tracks = useRef(new Map<Mood, Promise<Loaded>>());
  const playing = useRef<Track | null>(null);

  // Browsers only allow sound after a tap, so the audio graph is made (or woken) from one.
  const unlock = useCallback(() => {
    let current = engineRef.current;
    if (!current) {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      current = { context, master };
      engineRef.current = current;
      setEngine(current);
    }
    current.context.resume().catch((error) => console.error("Music could not start:", error));
  }, []);

  const toggle = useCallback(() => {
    const next = !on;
    setOn(next);
    localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    if (next) unlock();
  }, [on, unlock]);

  // Music left on last visit starts at the reader's first tap or key press.
  useEffect(() => {
    if (!on || engine) return;
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [on, engine, unlock]);

  useEffect(() => {
    if (!engine) return;
    engine.master.gain.setTargetAtTime(musicLevel({ on, voicePlaying: voice }), engine.context.currentTime, 0.4);
  }, [engine, on, voice]);

  // A new mood hands over with a crossfade; off, or no story open, fades the track out.
  useEffect(() => {
    if (!engine) return;
    const wanted = on ? (mood ?? null) : null;
    if ((playing.current?.mood ?? null) === wanted) return;
    if (playing.current) fadeOut(engine.context, playing.current);
    playing.current = null;
    if (!wanted) return;

    let cancelled = false;
    let track = tracks.current.get(wanted);
    if (!track) {
      track = fetch(trackUrl(wanted))
        .then((response) => {
          if (!response.ok) throw new Error(`${trackUrl(wanted)} answered ${response.status}`);
          return response.arrayBuffer();
        })
        .then((bytes) => engine.context.decodeAudioData(bytes))
        .then((buffer) => {
          const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
          return { buffer, level: trackGain(channels) };
        });
      tracks.current.set(wanted, track);
    }
    track
      .then((loaded) => {
        if (!cancelled) playing.current = fadeIn(engine, wanted, loaded);
      })
      .catch((error) => {
        // A missing track means silence for that mood; the story itself is unaffected.
        tracks.current.delete(wanted);
        console.error("Music track failed to load:", error);
      });
    return () => {
      cancelled = true;
    };
  }, [engine, on, mood]);

  useEffect(
    () => () => {
      // close() only rejects when the context is already closed, which is the goal anyway.
      engineRef.current?.context.close().catch(() => {});
      engineRef.current = null;
    },
    [],
  );

  return { on, toggle };
}
