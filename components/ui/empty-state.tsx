import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--sos-radius-lg)] border border-dashed border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)]/70 px-6 py-12 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-elevated)] text-[var(--sos-accent-cyan)] shadow-[var(--sos-shadow-sm)]">
        {icon}
      </div>
      <h3 className="text-base font-semibold tracking-tight text-[var(--sos-text-primary)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--sos-text-secondary)]">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
