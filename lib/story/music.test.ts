import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DUCKED_LEVEL, MUSIC_LEVEL, TARGET_RMS, musicLevel, trackGain, trackUrl } from "./music.ts";
import { MOODS } from "./reply.ts";

test("should be silent when the music is off, even while the voice reads", () => {
  assert.equal(musicLevel({ on: false, voicePlaying: false }), 0);
  assert.equal(musicLevel({ on: false, voicePlaying: true }), 0);
});

test("should drop under the voice when the voice is reading", () => {
  assert.equal(musicLevel({ on: true, voicePlaying: false }), MUSIC_LEVEL);
  assert.equal(musicLevel({ on: true, voicePlaying: true }), DUCKED_LEVEL);
  assert.ok(DUCKED_LEVEL < MUSIC_LEVEL);
});

const sine = (amplitude: number) => Float32Array.from({ length: 44100 }, (_, i) => amplitude * Math.sin(i / 7));
const rmsOf = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);

test("should bring a quiet track and a loud track to the same loudness", () => {
  for (const amplitude of [0.03, 0.6]) {
    const track = sine(amplitude);
    assert.ok(Math.abs(rmsOf(track) * trackGain([track, track]) - TARGET_RMS) < 1e-6, `amplitude ${amplitude}`);
  }
});

test("should never push a track's peak past full scale when it boosts it", () => {
  const spiky = new Float32Array(44100).fill(0.001);
  spiky[100] = 0.9;
  assert.ok(0.9 * trackGain([spiky]) <= 1);
});

test("should leave a silent track alone", () => {
  assert.equal(trackGain([new Float32Array(100)]), 1);
});

// A mood added without its track would play silence; scripts/generate-music.ts makes the missing one.
test("should have a track in public/music for every mood", () => {
  for (const mood of MOODS) assert.ok(existsSync(`public${trackUrl(mood)}`), `missing public${trackUrl(mood)}`);
});
