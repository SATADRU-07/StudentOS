import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface DashboardCardProps {
  title: string;
  icon: ReactNode;
  href?: string;
  actionLabel?: string;
  headerExtra?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DashboardCard({
  title,
  icon,
  href,
  actionLabel = "View All",
  headerExtra,
  children,
  className,
}: DashboardCardProps) {
  return (
    <Card interactive className={cn("group flex flex-col justify-between p-5", className)}>
      <div>
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-white/[0.04] text-[var(--sos-accent-purple)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-transform duration-200 group-hover:scale-105 group-hover:border-[rgba(146,117,255,0.34)]"
              aria-hidden="true"
            >
              {icon}
            </span>
            <h2 className="truncate text-sm font-semibold tracking-tight text-[var(--sos-text-primary)]">
              {title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerExtra}
            {href ? (
              <Link
                href={href}
                className="group/link inline-flex items-center gap-0.5 text-xs font-medium text-[var(--sos-text-secondary)] transition-colors hover:text-[var(--sos-text-primary)]"
              >
                <span>{actionLabel}</span>
                <ChevronRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ) : null}
          </div>
        </div>

        {children}
      </div>
    </Card>
  );
}
