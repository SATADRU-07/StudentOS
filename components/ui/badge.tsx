import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "purple"
  | "cyan"
  | "success"
  | "warning"
  | "danger"
  | "outline";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  default:
    "bg-white/[0.05] text-[var(--sos-text-secondary)] border-[var(--sos-border)]",
  purple:
    "bg-[var(--sos-accent-purple-muted)] text-[#C2B9FF] border-[rgba(139,124,255,0.3)]",
  cyan:
    "bg-[var(--sos-accent-cyan-muted)] text-[#8EE0F6] border-[rgba(85,200,232,0.3)]",
  success:
    "bg-[var(--sos-status-success-muted)] text-[#6CE4B4] border-[rgba(54,201,143,0.3)]",
  warning:
    "bg-[var(--sos-status-warning-muted)] text-[#F8CD82] border-[rgba(245,184,92,0.3)]",
  danger:
    "bg-[var(--sos-status-danger-muted)] text-[#F79AA1] border-[rgba(241,111,121,0.3)]",
  outline:
    "bg-transparent text-[var(--sos-text-secondary)] border-[var(--sos-border-strong)]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
        variantStyles[variant],
        className
      )}
      {...props}
    />
  );
}
