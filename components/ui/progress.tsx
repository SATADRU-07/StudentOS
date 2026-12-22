"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value: number;
  accent?: "purple" | "cyan" | "success" | "warning" | "danger";
  heightClass?: string;
  className?: string;
  label?: string;
}

const ACCENT_GRADIENTS: Record<NonNullable<ProgressBarProps["accent"]>, string> = {
  purple: "from-[#8B7CFF] to-[#6E5FFF]",
  cyan: "from-[#55C8E8] to-[#39A9CC]",
  success: "from-[#36C98F] to-[#26A673]",
  warning: "from-[#F5B85C] to-[#D99B3D]",
  danger: "from-[#F16F79] to-[#D64F5B]",
};

export function ProgressBar({
  value,
  accent = "purple",
  heightClass = "h-1.5",
  className,
  label,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn(
        "w-full overflow-hidden rounded-full bg-white/[0.07]",
        heightClass,
        className
      )}
    >
      <motion.div
        initial={prefersReducedMotion ? false : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className={cn("h-full rounded-full bg-gradient-to-r", ACCENT_GRADIENTS[accent])}
      />
    </div>
  );
}

export interface CircularProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}

export function CircularProgress({
  value,
  size = 116,
  strokeWidth = 10,
  label,
  sublabel,
}: CircularProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sos-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8B7CFF" />
            <stop offset="100%" stopColor="#55C8E8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#sos-ring-grad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReducedMotion ? false : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tracking-tight text-[var(--sos-text-primary)]">
          {label ?? `${clamped}%`}
        </span>
        {sublabel ? (
          <span className="text-[11px] font-medium text-[var(--sos-text-secondary)]">
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
