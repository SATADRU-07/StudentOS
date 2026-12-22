import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
}

export function Card({
  className,
  elevated = false,
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "relative rounded-[var(--sos-radius-lg)] border border-[var(--sos-border)] backdrop-blur-xl transition-all duration-200",
        "before:pointer-events-none before:absolute before:inset-x-5 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent",
        elevated
          ? "bg-[linear-gradient(180deg,rgba(22,31,54,0.82)_0%,rgba(12,17,32,0.86)_100%)] shadow-[var(--sos-shadow-elevated)]"
          : "bg-[linear-gradient(180deg,rgba(17,24,42,0.72)_0%,rgba(10,14,26,0.78)_100%)] shadow-[var(--sos-shadow-card)]",
        interactive &&
          "hover:-translate-y-[2.5px] hover:border-[rgba(146,117,255,0.42)] hover:bg-[linear-gradient(180deg,rgba(24,33,58,0.84)_0%,rgba(13,18,34,0.88)_100%)] hover:shadow-[0_22px_48px_-16px_rgba(0,0,0,0.9),0_0_28px_-10px_rgba(146,117,255,0.36)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-1.5 p-6 pb-3", className)} {...props} />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "text-base font-semibold tracking-tight text-[var(--sos-text-primary)]",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-sm leading-relaxed text-[var(--sos-text-secondary)]",
        className
      )}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6 pt-2", className)} {...props} />;
}
