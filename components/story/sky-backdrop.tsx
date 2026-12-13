"use client";

import { useEffect, useRef } from "react";

// shortcut: hotlinked from the Stillframe design's CDN, as the design ships it; move it to our own storage if that link breaks.
const SKY_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260611_130946_e6793cc7-6b6f-4035-9852-44290b781ae6.mp4";

// Decoration behind the home screen: Stillframe's sky of doves, dimmed with maroon so white text stays readable on it.
export function SkyBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Started here, not with autoPlay, so reduced motion can keep the first frame: a still sky.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A browser that blocks it leaves the first frame showing, which is the reduced-motion look: nothing else to do.
    videoRef.current?.play().catch(() => {});
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 motion-safe:animate-[fade-in_1.2s_ease-out] print:hidden">
      <video ref={videoRef} src={SKY_VIDEO} muted loop playsInline preload="auto" className="size-full object-cover" />
      <div className="absolute inset-0 bg-background/40" />
    </div>
  );
}
