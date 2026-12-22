"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { AuroraWebglShader } from "@/components/layout/aurora-webgl-shader";

/**
 * Multi-layered atmospheric background system:
 * 1. Deep midnight obsidian base (#070912)
 * 2. Live custom WebGL GLSL Aurora Ribbons shader
 * 3. Architectural low-opacity micro-grid with radial edge fade
 * 4. Subtle cursor-following ambient spotlight (zero React re-renders)
 * 5. Atmospheric depth vignette
 */
export function AmbientBackdrop() {
  const prefersReducedMotion = useReducedMotion();
  const spotlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const el = spotlightRef.current;
    if (!el) return;

    let rafId = 0;
    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        el.style.setProperty("--sos-spot-x", `${e.clientX}px`);
        el.style.setProperty("--sos-spot-y", `${e.clientY}px`);
      });
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Layer 1 & 2: Deep Midnight Base + Live WebGL Aurora Ribbon Shader */}
      <AuroraWebglShader />

      {/* Layer 3: Architectural micro-grid fading gently toward viewport edges */}
      <div
        className="absolute inset-0 opacity-[0.38]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255, 255, 255, 0.028) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.028) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
          maskImage:
            "radial-gradient(ellipse 78% 72% at 50% 42%, black 28%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 78% 72% at 50% 42%, black 28%, transparent 100%)",
        }}
      />

      {/* Layer 4: Subtle cursor-following radial ambient light */}
      {!prefersReducedMotion ? (
        <div
          ref={spotlightRef}
          className="hidden h-full w-full lg:block"
          style={{
            background:
              "radial-gradient(520px circle at var(--sos-spot-x, 50%) var(--sos-spot-y, 24%), rgba(146, 117, 255, 0.065), rgba(85, 214, 232, 0.022) 38%, transparent 72%)",
          }}
        />
      ) : null}

      {/* Layer 5: Subtle top/bottom atmospheric depth gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(7, 9, 18, 0.14) 0%, rgba(7, 9, 18, 0.0) 28%, rgba(7, 9, 18, 0.08) 76%, rgba(7, 9, 18, 0.42) 100%)",
        }}
      />
    </div>
  );
}
