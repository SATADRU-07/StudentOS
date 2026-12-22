"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Floating abstract 3D glass orb with luminous violet/cyan orbital rings.
 * Rendered purely with GPU-composited transforms and CSS radial lighting
 * for crisp retina output and zero WebGL overhead.
 */
export function AuroraOrb({ className = "" }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`sos-perspective relative hidden h-28 w-28 shrink-0 items-center justify-center sm:flex lg:h-32 lg:w-32 ${className}`}
    >
      {/* Ambient outer halo */}
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(146,117,255,0.34)_0%,rgba(85,214,232,0.16)_42%,transparent_72%)] blur-xl" />

      {/* Outer tilted orbital ring */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        className="absolute h-[112%] w-[112%] rounded-full border border-[rgba(146,117,255,0.32)]"
        style={{
          transform: "rotateX(68deg) rotateY(-18deg)",
          boxShadow: "0 0 18px rgba(146,117,255,0.22), inset 0 0 12px rgba(85,214,232,0.14)",
        }}
      >
        <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#55D6E8] shadow-[0_0_12px_#55D6E8]" />
      </motion.div>

      {/* Secondary counter-rotating orbital ring */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { rotate: -360 }}
        transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
        className="absolute h-[96%] w-[96%] rounded-full border border-[rgba(85,214,232,0.26)]"
        style={{
          transform: "rotateX(72deg) rotateY(32deg)",
        }}
      >
        <span className="absolute top-1/2 -right-1 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#B29DFF] shadow-[0_0_10px_#9275FF]" />
      </motion.div>

      {/* Core 3D glass sphere */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -5, 0], rotateZ: [0, 4, 0, -4, 0] }
        }
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="relative h-16 w-16 rounded-full border border-white/25 lg:h-[74px] lg:w-[74px]"
        style={{
          background:
            "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.85) 0%, rgba(178,157,255,0.52) 18%, rgba(101,139,255,0.34) 44%, rgba(14,20,42,0.92) 78%, rgba(85,214,232,0.28) 100%)",
          boxShadow:
            "inset -10px -12px 24px rgba(7,9,18,0.82), inset 4px 4px 14px rgba(255,255,255,0.35), 0 0 34px -4px rgba(146,117,255,0.52), 0 0 18px -4px rgba(85,214,232,0.38)",
        }}
      >
        {/* Specular lens highlight */}
        <div className="absolute top-2.5 left-3 h-3 w-5 -rotate-24 rounded-full bg-white/55 blur-[2px]" />
        {/* Inner luminous core */}
        <div className="absolute right-2 bottom-2.5 h-3.5 w-3.5 rounded-full bg-[#55D6E8]/45 blur-[4px]" />
      </motion.div>
    </div>
  );
}
