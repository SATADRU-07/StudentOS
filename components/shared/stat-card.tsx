"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: "purple" | "cyan" | "success" | "warning" | "danger";
  className?: string;
}

function AnimatedStatValue({ value }: { value: string | number }) {
  const prefersReducedMotion = useReducedMotion();
  const isPureNumber = typeof value === "number" && Number.isFinite(value);
  const [displayNum, setDisplayNum] = useState(isPureNumber ? value : 0);

  useEffect(() => {
    if (!isPureNumber || prefersReducedMotion) return;
    const target = value;
    const start = 0;
    const duration = 360;
    const startTs = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, isPureNumber, prefersReducedMotion]);

  if (!isPureNumber || prefersReducedMotion) {
    return <>{value}</>;
  }
  return <>{displayNum}</>;
}

const ICON_BG: Record<NonNullable<StatCardProps["accent"]>, string> = {
  purple: "bg-[var(--sos-accent-purple-muted)] text-[var(--sos-accent-purple)] border-[rgba(139,124,255,0.28)]",
  cyan: "bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)] border-[rgba(85,200,232,0.28)]",
  success: "bg-[var(--sos-status-success-muted)] text-[var(--sos-status-success)] border-[rgba(54,201,143,0.28)]",
  warning: "bg-[var(--sos-status-warning-muted)] text-[var(--sos-status-warning)] border-[rgba(245,184,92,0.28)]",
  danger: "bg-[var(--sos-status-danger-muted)] text-[var(--sos-status-danger)] border-[rgba(241,111,121,0.28)]",
};

const TOP_GLOW: Record<NonNullable<StatCardProps["accent"]>, string> = {
  purple: "via-[#8b7cff]/60",
  cyan: "via-[#4cd3f5]/60",
  success: "via-[#34d399]/60",
  warning: "via-[#fbbf24]/60",
  danger: "via-[#fb7185]/60",
};

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "purple",
  className,
}: StatCardProps) {
  return (
    <Card interactive className={cn("group overflow-hidden p-4 sm:p-5", className)}>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-100",
          TOP_GLOW[accent]
        )}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--sos-text-secondary)]">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--sos-text-primary)]">
            <AnimatedStatValue value={value} />
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-[var(--sos-text-muted)]">{hint}</p>
          ) : null}
        </div>
        {icon ? (
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform duration-200 group-hover:scale-105",
              ICON_BG[accent]
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
