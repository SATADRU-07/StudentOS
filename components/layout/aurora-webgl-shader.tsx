"use client";

import { useEffect, useRef, useState } from "react";

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_reduced;

// Fast 2D hash for noise & microscopic particles
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Smooth 2D value noise
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Layered FBM with gentle domain rotation
float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

// Single luminous aurora ribbon with Fresnel-like edge ridge and soft volumetric body
vec3 ribbon(
  vec2 p,
  float t,
  float freq,
  float speed,
  float yOffset,
  float thickness,
  float phase,
  vec3 colA,
  vec3 colB
) {
  // Domain-warped organic flow
  vec2 q = vec2(p.x * 0.55 + t * speed * 0.28, p.y * 0.65 - t * speed * 0.14);
  float warp = fbm(q + vec2(phase, -phase * 0.7)) * 0.55;
  float wave =
    sin(p.x * freq + t * speed + phase + warp * 2.6) * 0.28 +
    cos(p.x * (freq * 1.65) - t * (speed * 0.72) + phase * 1.3) * 0.12 +
    (warp - 0.275) * 0.42;

  float dist = abs(p.y - (yOffset + wave));

  // Volumetric soft ribbon body
  float body = exp(-dist * dist / (thickness * thickness * 3.8));
  // Crisp luminous Fresnel-like ribbon edge/crest
  float crest = exp(-dist * dist / (thickness * thickness * 0.16));
  // Subtle halo bloom
  float halo = exp(-dist * 2.1 / (thickness * 2.8 + 0.06)) * 0.42;

  float gradMix = smoothstep(-1.2, 1.2, p.x + sin(t * 0.3 + phase) * 0.5);
  vec3 col = mix(colA, colB, gradMix);

  // Brighten the inner ridge toward a soft icy-white lavender highlight
  vec3 ridgeCol = mix(col, vec3(0.92, 0.95, 1.0), 0.42);
  return col * (body * 0.52 + halo * 0.34) + ridgeCol * (crest * 0.78);
}

// Fine floating atmospheric light particles
float particles(vec2 uv, float t) {
  float stars = 0.0;
  for (int layer = 0; layer < 2; layer++) {
    float scale = (layer == 0) ? 26.0 : 44.0;
    vec2 g = uv * scale + vec2(t * (0.04 + float(layer) * 0.03), -t * 0.05);
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float rnd = hash(id + float(layer) * 19.31);
    vec2 offset = (vec2(rnd, fract(rnd * 17.7)) - 0.5) * 0.72;
    float d = length(f - offset);
    float twinkle = 0.55 + 0.45 * sin(t * 1.6 + rnd * 31.4);
    float dotGlow = smoothstep(0.11, 0.0, d) * step(0.84, rnd) * twinkle;
    stars += dotGlow * (layer == 0 ? 0.55 : 0.32);
  }
  return stars;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);

  // Normalized centered coordinates with aspect correction
  vec2 p = (uv - 0.5) * vec2(aspect * 1.65, 1.65);

  // Subtle pointer parallax & liquid light distortion
  vec2 ptr = (u_pointer - 0.5) * vec2(aspect * 1.65, 1.65);
  float ptrDist = length(p - ptr);
  vec2 ptrPull = normalize(p - ptr + vec2(0.0001)) * exp(-ptrDist * ptrDist * 2.4) * 0.095;
  float motionScale = (u_reduced > 0.5) ? 0.0 : 1.0;

  vec2 warpedP = p + ptrPull * motionScale - (u_pointer - 0.5) * 0.085 * motionScale;
  float t = u_time * 0.34;

  // Layer 1: Deep midnight obsidian base with subtle radial indigo depth
  vec3 baseDark = vec3(0.027, 0.035, 0.071); // #070912
  vec3 baseMid  = vec3(0.043, 0.063, 0.125); // #0B1020
  float radial = smoothstep(1.65, 0.15, length(p * vec2(0.75, 1.0)));
  vec3 color = mix(baseDark, baseMid, radial * 0.65);

  // Palette colors (refined, restrained, premium SaaS energy)
  vec3 electricViolet = vec3(0.573, 0.459, 1.0);   // #9275FF
  vec3 deepIndigo     = vec3(0.282, 0.247, 0.780); // rich indigo
  vec3 softBlue       = vec3(0.396, 0.545, 1.0);   // #658BFF
  vec3 auroraCyan     = vec3(0.333, 0.839, 0.910); // #55D6E8

  // Layer 2: Multi-layer flowing 3D-like aurora ribbons
  // Diagonal rotation so ribbons sweep gracefully across the viewport
  mat2 tiltA = mat2(0.95, -0.31, 0.31, 0.95);
  mat2 tiltB = mat2(0.97, 0.24, -0.24, 0.97);
  vec2 pA = tiltA * warpedP;
  vec2 pB = tiltB * warpedP;

  vec3 ribbons = vec3(0.0);
  // Wide back-layer atmospheric ribbon (top-left to bottom-right)
  ribbons += ribbon(pA, t, 1.15, 0.78,  0.46, 0.145, 0.4, electricViolet, softBlue) * 0.62;
  // Mid-layer vivid cyan-to-violet ribbon sweeping upper-right edge
  ribbons += ribbon(pB, t, 1.48, 0.62,  0.54, 0.095, 2.1, softBlue, auroraCyan) * 0.58;
  // Flowing lower-horizon violet-indigo ribbon
  ribbons += ribbon(pA, t, 1.25, -0.58, -0.52, 0.130, 3.8, deepIndigo, electricViolet) * 0.66;
  // Secondary thin crest ribbon curving through outer diagonal
  ribbons += ribbon(pB, t, 1.92, 0.95, -0.36, 0.068, 5.2, electricViolet, auroraCyan) * 0.48;
  // Faint ethereal high ribbon for depth
  ribbons += ribbon(pA * 1.12, t * 0.85, 0.95, -0.42, 0.12, 0.185, 1.5, deepIndigo, softBlue) * 0.24;

  // Composition: keep center slightly quieter for ultra-crisp card/text readability,
  // while letting luminous ribbons shine vibrantly around edges and top/bottom arcs.
  float edgeEmphasis = 0.48 + 0.52 * smoothstep(0.18, 1.05, length(p * vec2(0.72, 1.08)));
  color += ribbons * edgeEmphasis * 0.88;

  // Subtle interactive ambient glow following the cursor
  float cursorGlow = exp(-ptrDist * ptrDist * 3.1) * 0.11 * motionScale;
  color += mix(electricViolet, auroraCyan, 0.42) * cursorGlow;

  // Fine floating light particles
  float dust = particles(uv, t * 0.7) * edgeEmphasis;
  color += mix(vec3(0.75, 0.78, 1.0), auroraCyan, 0.35) * dust * 0.42;

  // Soft atmospheric vignette & tone control
  float vignette = smoothstep(1.9, 0.55, length(p * vec2(0.68, 0.95)));
  color = mix(baseDark, color, 0.62 + 0.38 * vignette);

  // Micro film grain in shader to eliminate color banding in dark gradients
  float dither = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.012;
  color += dither;

  // Gentle ACES-like shoulder compression so highlights stay silky
  color = color / (1.0 + color * 0.36);

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Full-viewport native WebGL GLSL Aurora Ribbons shader background.
 * Zero external 3D dependencies, zero React state updates per frame,
 * handles context loss, hidden tabs, mobile DPR caps, and reduced motion.
 */
export function AuroraWebglShader() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      const timer = window.setTimeout(() => setFallback(true), 0);
      return () => window.clearTimeout(timer);
    }

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vert || !frag) {
      const timer = window.setTimeout(() => setFallback(true), 0);
      return () => window.clearTimeout(timer);
    }

    const program = gl.createProgram();
    if (!program) {
      const timer = window.setTimeout(() => setFallback(true), 0);
      return () => window.clearTimeout(timer);
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      const timer = window.setTimeout(() => setFallback(true), 0);
      return () => window.clearTimeout(timer);
    }

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, "u_time");
    const uRes = gl.getUniformLocation(program, "u_resolution");
    const uPtr = gl.getUniformLocation(program, "u_pointer");
    const uReduced = gl.getUniformLocation(program, "u_reduced");

    let width = 1;
    let height = 1;
    const targetPtr = { x: 0.5, y: 0.5 };
    const currentPtr = { x: 0.5, y: 0.5 };
    let rafId = 0;
    let startTs = performance.now();
    let paused = document.hidden;
    let contextLost = false;

    const resize = () => {
      const isMobile = window.innerWidth < 768;
      const dprCap = isMobile ? 1.0 : 1.35;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      width = Math.max(1, Math.floor(window.innerWidth * dpr));
      height = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const drawFrame = (now: number) => {
      if (contextLost) return;
      // Smooth spring lerp for pointer coordinates
      currentPtr.x += (targetPtr.x - currentPtr.x) * 0.06;
      currentPtr.y += (targetPtr.y - currentPtr.y) * 0.06;

      const elapsed = reducedMotion ? 14.0 : (now - startTs) * 0.001;
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, width, height);
      gl.uniform2f(uPtr, currentPtr.x, currentPtr.y);
      gl.uniform1f(uReduced, reducedMotion ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const loop = (now: number) => {
      if (paused || contextLost) return;
      drawFrame(now);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reducedMotion || e.pointerType !== "mouse") return;
      targetPtr.x = Math.min(1, Math.max(0, e.clientX / Math.max(window.innerWidth, 1)));
      targetPtr.y = Math.min(1, Math.max(0, 1.0 - e.clientY / Math.max(window.innerHeight, 1)));
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (paused) {
        cancelAnimationFrame(rafId);
      } else if (!reducedMotion && !contextLost) {
        startTs = performance.now() - 1000;
        rafId = requestAnimationFrame(loop);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      cancelAnimationFrame(rafId);
      drawFrame(performance.now());
      if (!reducedMotion && !paused && !contextLost) {
        rafId = requestAnimationFrame(loop);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
      setFallback(true);
    };

    const handleContextRestored = () => {
      contextLost = false;
      setFallback(false);
      resize();
      drawFrame(performance.now());
      if (!paused && !reducedMotion) {
        rafId = requestAnimationFrame(loop);
      }
    };

    resize();
    drawFrame(performance.now());
    if (!paused && !reducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    motionQuery.addEventListener("change", handleMotionChange);
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibility);
      motionQuery.removeEventListener("change", handleMotionChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      gl.deleteBuffer(posBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(65% 55% at 15% 15%, rgba(146,117,255,0.22), transparent 65%), radial-gradient(55% 45% at 88% 20%, rgba(85,214,232,0.16), transparent 65%), radial-gradient(60% 50% at 55% 92%, rgba(101,139,255,0.16), transparent 70%), #070912",
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ display: "block" }}
    />
  );
}
