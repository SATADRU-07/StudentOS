"use client";

import Link from "next/link";
import { Briefcase, Trophy } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/context/workspace-context";

export function CareerWidget() {
  const { internships, hackathons } = useWorkspace();

  const featuredInternship = internships[0];
  const featuredHackathon = hackathons.find((h) => h.saved) ?? hackathons[0];

  return (
    <DashboardCard
      title="Career Opportunities"
      icon={<Briefcase className="h-4 w-4" />}
      href="/internships"
    >
      <div className="space-y-3">
        {featuredInternship ? (
          <Link
            href="/internships"
            className="flex items-center justify-between gap-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/65 p-3.5 transition-colors hover:border-[var(--sos-border-strong)] hover:bg-[var(--sos-bg-elevated)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(245,184,92,0.3)] bg-[var(--sos-status-warning-muted)] font-semibold text-[var(--sos-status-warning)]">
                {featuredInternship.logoMark}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                  {featuredInternship.role}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--sos-text-secondary)]">
                  {featuredInternship.location} · {featuredInternship.stipend}
                </p>
              </div>
            </div>
            <Badge variant="purple" className="shrink-0">
              {featuredInternship.deadline}
            </Badge>
          </Link>
        ) : null}

        {featuredHackathon ? (
          <Link
            href="/hackathons"
            className="flex items-center justify-between gap-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/65 p-3.5 transition-colors hover:border-[var(--sos-border-strong)] hover:bg-[var(--sos-bg-elevated)]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(85,200,232,0.28)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                  {featuredHackathon.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--sos-text-secondary)]">
                  {featuredHackathon.organizer} · {featuredHackathon.mode}
                </p>
              </div>
            </div>
            <Badge variant="cyan" className="shrink-0">
              {featuredHackathon.deadline}
            </Badge>
          </Link>
        ) : null}
        {!featuredInternship && !featuredHackathon ? (
          <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-5 text-center text-xs text-[var(--sos-text-secondary)]">
            No saved internships or hackathons yet.
          </div>
        ) : null}
      </div>
    </DashboardCard>
  );
}
