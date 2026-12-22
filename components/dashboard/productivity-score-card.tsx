"use client";

import { BookOpen, CheckCircle2, Flame, Target, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useWorkspace } from "@/context/workspace-context";

export function ProductivityScoreCard() {
  const { tasks, weeklyProductivity, focusSessionsCompleted, subjects } = useWorkspace();

  const totalHoursNum = weeklyProductivity.reduce((sum, pt) => sum + pt.hours, 0);
  const totalHours = totalHoursNum.toFixed(1);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  // Starts at 0 and scales authentically as user logs hours, tasks, and focus blocks
  const computedScore = Math.min(
    100,
    Math.round(
      Math.min(40, totalHoursNum * 2) +
        Math.min(35, completedTasks * 3.5) +
        Math.min(25, focusSessionsCompleted * 5)
    )
  );

  const stats = [
    {
      label: "Study Hours",
      value: `${totalHours} h`,
      icon: BookOpen,
      color: "text-[var(--sos-accent-purple)]",
    },
    {
      label: "Tasks Completed",
      value: String(completedTasks),
      icon: CheckCircle2,
      color: "text-[var(--sos-status-success)]",
    },
    {
      label: "Focus Sessions",
      value: String(focusSessionsCompleted),
      icon: Target,
      color: "text-[var(--sos-accent-cyan)]",
    },
    {
      label: "Active Courses",
      value: String(subjects.length),
      icon: TrendingUp,
      color: "text-[var(--sos-accent-purple)]",
    },
  ];

  return (
    <Card
      elevated
      className="relative overflow-hidden border-[var(--sos-border-strong)] bg-gradient-to-r from-[var(--sos-bg-card)] via-[var(--sos-bg-card)] to-[rgba(139,124,255,0.1)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-[var(--sos-accent-purple)]" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight text-[var(--sos-text-primary)]">
              Productivity Score
            </h2>
          </div>
          <p className="text-xs text-[var(--sos-text-secondary)]">
            Computed from your logged study hours, completed tasks, and focus sessions.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-bold tracking-tight text-[var(--sos-text-primary)]">
                {computedScore}
              </span>
              <span className="text-sm font-medium text-[var(--sos-text-muted)]">
                /100
              </span>
            </div>
            <Badge variant={computedScore > 0 ? "success" : "outline"}>
              {computedScore > 0 ? "Active this week" : "Ready to track"}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="flex items-center gap-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-3.5 py-2.5"
              >
                <Icon className={`h-4 w-4 shrink-0 ${stat.color}`} aria-hidden="true" />
                <div>
                  <p className="font-mono text-base font-semibold text-[var(--sos-text-primary)]">
                    {stat.value}
                  </p>
                  <p className="text-[11px] text-[var(--sos-text-secondary)]">
                    {stat.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
