import * as THREE from "three";
import type { Mood } from "@/lib/story/reply";

// How each mood looks: light colour (matches --mood in globals.css), rise speed, opacity, size, and side-to-side sway.
type Look = { color: string; speed: number; opacity: number; size: number; sway: number };

const LOOKS: Record<Mood, Look> = {
  calm: { color: "#5aa2ff", speed: 0.15, opacity: 0.5, size: 0.09, sway: 0.15 },
  tense: { color: "#ff5a4d", speed: 0.7, opacity: 0.6, size: 0.07, sway: 0.05 },
  eerie: { color: "#3fd6a4", speed: 0.08, opacity: 0.5, size: 0.1, sway: 0.5 },
  warm: { color: "#ffb347", speed: 0.3, opacity: 0.6, size: 0.1, sway: 0.2 },
  wondrous: { color: "#b57bff", speed: 0.25, opacity: 0.65, size: 0.12, sway: 0.3 },
};

const COUNT = 400;
const HALF_WIDTH = 9;
const HALF_HEIGHT = 6;
const EASE_SECONDS = 0.7; // ~95% of the way to a new mood after 2 seconds

export type AtmosphereScene = { setMood: (mood: Mood) => void; dispose: () => void };

// Returns null when the device has no WebGL2: the page simply has no atmosphere.
export function createAtmosphere(canvas: HTMLCanvasElement, mood: Mood): AtmosphereScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, powerPreference: "low-power" });
  } catch (error) {
    console.warn("Atmosphere disabled:", error);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // more costs battery and looks the same
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 50);
  camera.position.z = 5;
  const scene = new THREE.Scene();

  const positions = new Float32Array(COUNT * 3);
  const baseX = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  const rise = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    baseX[i] = (Math.random() * 2 - 1) * HALF_WIDTH;
    positions[i * 3 + 1] = (Math.random() * 2 - 1) * HALF_HEIGHT;
    positions[i * 3 + 2] = Math.random() * -8 + 2;
    phase[i] = Math.random() * Math.PI * 2;
    rise[i] = 0.5 + Math.random();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const texture = softDotTexture();
  const material = new THREE.PointsMaterial({ map: texture, transparent: true, depthWrite: false });
  scene.add(new THREE.Points(geometry, material));

  let target = LOOKS[mood];
  const look = { ...target };
  const targetColor = new THREE.Color(target.color);
  material.color.copy(targetColor);
  // Start at the mood's look; three.js defaults (size 1, opacity 1) would open the page with huge blobs that shrink.
  material.size = target.size;
  material.opacity = target.opacity;

  function step(seconds: number, time: number) {
    const k = still ? 1 : 1 - Math.exp(-seconds / EASE_SECONDS);
    material.color.lerp(targetColor, k);
    look.speed += (target.speed - look.speed) * k;
    look.sway += (target.sway - look.sway) * k;
    material.opacity += (target.opacity - material.opacity) * k;
    material.size += (target.size - material.size) * k;

    for (let i = 0; i < COUNT; i++) {
      let y = positions[i * 3 + 1] + rise[i] * look.speed * seconds;
      if (y > HALF_HEIGHT) y = -HALF_HEIGHT;
      positions[i * 3 + 1] = y;
      positions[i * 3] = baseX[i] + Math.sin(time * 0.6 + phase[i]) * look.sway;
    }
    geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  let last = 0;
  const start = () =>
    renderer.setAnimationLoop((ms) => {
      const seconds = last ? Math.min((ms - last) / 1000, 0.1) : 0; // no jump after a pause
      last = ms;
      step(seconds, ms / 1000);
    });
  const stop = () => {
    renderer.setAnimationLoop(null);
    last = 0;
  };

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    if (still) step(0, 0);
  }
  // A hidden tab draws nothing, so the GPU and battery rest.
  const onVisibility = () => (document.hidden || still ? stop() : start());

  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibility);
  resize();
  onVisibility();

  return {
    setMood(next) {
      target = LOOKS[next];
      targetColor.set(target.color);
      if (still) step(0, 0);
    },
    dispose() {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
    },
  };
}

// Points are squares by default; a radial gradient makes them soft round dots.
function softDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const dot = document.createElement("canvas");
  dot.width = dot.height = size;
  const context = dot.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(dot);
}
