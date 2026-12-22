import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-b from-[#a78eff] via-[#9275ff] to-[#6a56e8] text-[#060812] font-semibold border border-[#c0b1ff]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_26px_-6px_rgba(146,117,255,0.62)] hover:-translate-y-[1px] hover:from-[#b5a0ff] hover:to-[#7965f5] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.48),0_12px_30px_-6px_rgba(146,117,255,0.78)]",
  secondary:
    "bg-[rgba(17,24,42,0.76)] text-[var(--sos-text-primary)] border border-[var(--sos-border-strong)] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-[rgba(146,117,255,0.44)] hover:bg-[rgba(25,34,58,0.88)]",
  ghost:
    "bg-transparent text-[var(--sos-text-secondary)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-[var(--sos-radius-sm)]",
  md: "h-9 px-4 text-sm rounded-[var(--sos-radius-md)]",
};

export function Button({
  className,
  variant = "secondary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
}
