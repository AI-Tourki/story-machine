import type { Mood } from "./reply.ts";

// The music is a bed under the story: well below full volume, and lower still while the voice reads.
export const MUSIC_LEVEL = 0.35;
export const DUCKED_LEVEL = MUSIC_LEVEL * 0.2;
// How long one mood's track takes to hand over to the next.
export const FADE_SECONDS = 2.5;

export const trackUrl = (mood: Mood) => `/music/${mood}.mp3`;

// The generated tracks came out between -40 and -12 LUFS. Each is scaled to one loudness as it loads,
// so a crossfade never jumps or drops out, and a regenerated track needs no new numbers here.
export const TARGET_RMS = 0.1;
const MAX_BOOST = 12; // a near-silent track stays quiet instead of turning its noise up
const MAX_PEAK = 0.98;

export function trackGain(channels: ArrayLike<number>[]): number {
  let sumOfSquares = 0;
  let count = 0;
  let peak = 0;
  for (const samples of channels) {
    for (let i = 0; i < samples.length; i++) {
      const sample = samples[i];
      sumOfSquares += sample * sample;
      peak = Math.max(peak, Math.abs(sample));
    }
    count += samples.length;
  }
  if (peak === 0) return 1;
  const rms = Math.sqrt(sumOfSquares / count);
  return Math.min(TARGET_RMS / rms, MAX_PEAK / peak, MAX_BOOST);
}

export function musicLevel({ on, voicePlaying }: { on: boolean; voicePlaying: boolean }): number {
  if (!on) return 0;
  return voicePlaying ? DUCKED_LEVEL : MUSIC_LEVEL;
}
