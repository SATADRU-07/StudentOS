"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, CheckSquare, ChevronRight, ListTodo } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { useWorkspace } from "@/context/workspace-context";
import { isDeadlineOverdue } from "@/lib/planning";

export function TaskWidget() {
  const { tasks, assignments } = useWorkspace();

  const pendingCount = tasks.filter((t) => t.status === "pending").length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const overdueTasks = tasks.filter(
    (t) =>
      t.status !== "completed" &&
      (t.status === "overdue" || isDeadlineOverdue(t.dueDateIso))
  ).length;
  const overdueAssignments = assignments.filter(
    (a) => a.status !== "Completed" && isDeadlineOverdue(a.dueDateIso)
  ).length;
  const overdueCount = overdueTasks + overdueAssignments;

  const upcomingCandidates = [
    ...tasks
      .filter((t) => t.status !== "completed")
      .map((t) => ({
        title: t.title,
        dueLabel: t.dueLabel,
        sortKey: t.dueDateIso ?? "9999-12-31",
        href: "/tasks",
      })),
    ...assignments
      .filter((a) => a.status !== "Completed")
      .map((a) => ({
        title: a.title,
        dueLabel: a.dueDate,
        sortKey: a.dueDateIso ?? "9999-12-31",
        href: "/assignments",
      })),
  ].sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const nextItem = upcomingCandidates[0] ?? null;

  return (
    <DashboardCard
      title="Task Overview"
      icon={<CheckSquare className="h-4 w-4" />}
      href="/tasks"
      actionLabel="Tasks"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[var(--sos-radius-md)] border border-[rgba(139,124,255,0.22)] bg-[var(--sos-bg-secondary)]/80 p-3">
            <ListTodo className="h-3.5 w-3.5 text-[var(--sos-accent-purple)]" aria-hidden="true" />
            <p className="mt-2 text-xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {pendingCount}
            </p>
            <p className="text-[11px] text-[var(--sos-text-secondary)]">Pending</p>
          </div>

          <div className="rounded-[var(--sos-radius-md)] border border-[rgba(54,201,143,0.22)] bg-[var(--sos-bg-secondary)]/80 p-3">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--sos-status-success)]" aria-hidden="true" />
            <p className="mt-2 text-xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {completedCount}
            </p>
            <p className="text-[11px] text-[var(--sos-text-secondary)]">Completed</p>
          </div>

          <div className="rounded-[var(--sos-radius-md)] border border-[rgba(241,111,121,0.24)] bg-[var(--sos-bg-secondary)]/80 p-3">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--sos-status-danger)]" aria-hidden="true" />
            <p className="mt-2 text-xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {overdueCount}
            </p>
            <p className="text-[11px] text-[var(--sos-text-secondary)]">Overdue</p>
          </div>
        </div>

        {nextItem ? (
          <Link
            href={nextItem.href}
            className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/65 px-3 py-2.5 transition-colors hover:border-[var(--sos-border-strong)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--sos-text-muted)]">
                Next Deadline
              </p>
              <p className="truncate text-xs font-medium text-[var(--sos-text-primary)]">
                {nextItem.title}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-[11px] text-[var(--sos-text-secondary)]">
              <span>{nextItem.dueLabel}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          </Link>
        ) : null}
      </div>
    </DashboardCard>
  );
}
