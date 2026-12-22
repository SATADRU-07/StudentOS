"use client";

import { GraduationCap } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";

export function ExamWidget() {
  const { exams } = useWorkspace();

  return (
    <DashboardCard
      title="Upcoming Examinations"
      icon={<GraduationCap className="h-4 w-4" />}
      href="/examinations"
    >
      <div className="space-y-3.5">
        {exams.length > 0 ? (
          exams.map((exam) => (
            <div
              key={exam.id}
              className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                    {exam.subject}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sos-text-muted)]">
                    {exam.code} · {exam.room}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={exam.accent === "purple" ? "purple" : "cyan"}>
                    {exam.dateLabel}
                  </Badge>
                  <span className="font-mono text-xs font-semibold text-[var(--sos-text-primary)]">
                    {exam.progress}%
                  </span>
                </div>
              </div>
              <div className="mt-2.5">
                <ProgressBar
                  value={exam.progress}
                  accent={exam.accent}
                  label={`${exam.subject} preparation`}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-5 text-center text-xs text-[var(--sos-text-secondary)]">
            No upcoming examinations recorded yet.
          </div>
        )}
      </div>
    </DashboardCard>
  );
}
