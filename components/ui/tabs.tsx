"use client";

import { cn } from "@/lib/utils";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[rgba(11,15,26,0.85)] p-1 backdrop-blur-sm",
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer",
              active
                ? "bg-gradient-to-b from-[rgba(139,124,255,0.22)] to-[rgba(139,124,255,0.1)] text-[var(--sos-text-primary)] shadow-[inset_0_0_0_1px_rgba(139,124,255,0.38),0_4px_12px_rgba(0,0,0,0.35)]"
                : "text-[var(--sos-text-secondary)] hover:bg-white/[0.04] hover:text-[var(--sos-text-primary)]"
            )}
          >
            <span>{opt.label}</span>
            {typeof opt.count === "number" ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 font-mono text-[10px]",
                  active
                    ? "bg-white/[0.08] text-[var(--sos-text-primary)]"
                    : "text-[var(--sos-text-muted)]"
                )}
              >
                {opt.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
