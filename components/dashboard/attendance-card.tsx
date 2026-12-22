"use client";

import { CalendarCheck2 } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { CircularProgress } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";

export function AttendanceCard() {
  const { subjects, profile } = useWorkspace();

  const totals = subjects.reduce(
    (acc, s) => {
      acc.attended += s.attended;
      acc.total += s.total;
      return acc;
    },
    { attended: 0, total: 0 }
  );

  const percentage =
    totals.total > 0 ? Math.round((totals.attended / totals.total) * 100) : 0;

  return (
    <DashboardCard
      title="Attendance Overview"
      icon={<CalendarCheck2 className="h-4 w-4" />}
      href="/attendance"
      actionLabel="Details"
    >
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
        <CircularProgress
          value={percentage}
          size={112}
          strokeWidth={10}
          label={`${percentage}%`}
          sublabel="Attendance"
        />

        <div className="w-full flex-1 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs text-[var(--sos-text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--sos-status-success)]" />
              Classes Attended
            </span>
            <span className="font-mono text-sm font-semibold text-[var(--sos-text-primary)]">
              {totals.attended}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-xs text-[var(--sos-text-secondary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--sos-text-muted)]" />
              Total Classes
            </span>
            <span className="font-mono text-sm font-semibold text-[var(--sos-text-primary)]">
              {totals.total}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--sos-border)] pt-2.5">
            <span className="text-xs text-[var(--sos-text-secondary)]">
              Target (≥ {profile.attendanceTarget}%)
            </span>
            <span className="font-mono text-sm font-semibold text-[var(--sos-accent-cyan)]">
              {profile.attendanceTarget}%
            </span>
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}
