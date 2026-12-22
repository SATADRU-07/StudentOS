"use client";

import { Clock } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";
import {
  getCurrentDayShort,
  isSessionHappeningNow,
  parseTimeToMinutes,
} from "@/lib/academics";
import { cn } from "@/lib/utils";

export function ScheduleWidget() {
  const { timetable } = useWorkspace();
  const mounted = useMounted();

  const today = mounted ? getCurrentDayShort() : null;
  const todaysClasses = (today ? timetable.filter((item) => item.day === today) : [])
    .slice()
    .sort(
      (a, b) =>
        (parseTimeToMinutes(a.startTime) ?? 0) -
        (parseTimeToMinutes(b.startTime) ?? 0)
    );

  return (
    <DashboardCard
      title="Today's Schedule"
      icon={<Clock className="h-4 w-4" />}
      href="/timetable"
      actionLabel="Timetable"
      headerExtra={
        <Badge variant="purple">
          {today ? `${today} · ` : ""}
          {todaysClasses.length} {todaysClasses.length === 1 ? "Class" : "Classes"}
        </Badge>
      }
    >
      {todaysClasses.length > 0 ? (
        <div className="relative space-y-2.5 pl-4">
          <div
            aria-hidden="true"
            className="absolute top-2 bottom-2 left-1.5 w-px bg-[var(--sos-border-strong)]"
          />

          {todaysClasses.map((cls) => {
            const isNow = mounted && isSessionHappeningNow(cls);
            return (
              <div
                key={cls.id}
                className={cn(
                  "relative rounded-[var(--sos-radius-md)] border px-3 py-2.5 transition-colors",
                  isNow
                    ? "border-[rgba(139,124,255,0.3)] bg-[rgba(139,124,255,0.1)]"
                    : "border-transparent bg-[var(--sos-bg-secondary)]/55 hover:border-[var(--sos-border)]"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-3.5 -left-[13px] h-2 w-2 rounded-full ring-4 ring-[var(--sos-bg-card)]",
                    isNow ? "bg-[var(--sos-accent-purple)]" : "bg-[var(--sos-text-muted)]"
                  )}
                />

                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                      {cls.subjectName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--sos-text-secondary)]">
                      {cls.timeRange} · {cls.room} · {cls.faculty}
                    </p>
                  </div>
                  {isNow ? (
                    <Badge variant="purple" className="shrink-0">
                      Now
                    </Badge>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-5 text-center text-xs text-[var(--sos-text-secondary)]">
          {today === null
            ? "No classes scheduled on Sunday."
            : `No classes scheduled for ${today} yet. Add sessions in your Timetable.`}
        </div>
      )}
    </DashboardCard>
  );
}
