"use client";

import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";
import { getCurrentDayShort } from "@/lib/academics";

export function AIBriefingCard() {
  const { subjects, timetable, tasks, exams } = useWorkspace();
  const mounted = useMounted();

  const today = mounted ? getCurrentDayShort() : null;
  const todaysClasses = today ? timetable.filter((item) => item.day === today).length : 0;
  const pendingTasks = tasks.filter((t) => t.status === "pending").length;
  const nextExam = exams[0];

  const bullets: string[] =
    subjects.length === 0 && pendingTasks === 0 && !nextExam
      ? [
          "Add your semester subjects to begin tracking attendance.",
          "Schedule your weekly timetable and upcoming examinations.",
          "Use Quick Add to capture tasks, assignments, notes, or projects.",
        ]
      : [
          `${todaysClasses} ${todaysClasses === 1 ? "class" : "classes"} scheduled ${today ? `for ${today}` : "today"}.`,
          `${pendingTasks} pending ${pendingTasks === 1 ? "task" : "tasks"} in your Task Manager.`,
          nextExam
            ? `Next exam: ${nextExam.subject} (${nextExam.dateLabel}) — ${nextExam.progress}% prepared.`
            : "No upcoming examinations scheduled yet.",
        ];

  return (
    <DashboardCard
      title="Daily Briefing"
      icon={<Sparkles className="h-4 w-4 text-[var(--sos-accent-purple)]" />}
      headerExtra={
        <Badge variant="purple" className="text-[10px]">
          Summary
        </Badge>
      }
      className="relative overflow-hidden"
    >
      <div className="relative overflow-hidden rounded-[var(--sos-radius-md)] border border-[rgba(139,124,255,0.28)] bg-gradient-to-br from-[rgba(139,124,255,0.16)] via-[rgba(17,23,34,0.9)] to-[rgba(85,200,232,0.08)] p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--sos-text-primary)]">
            Workspace Summary
          </h3>
          <Link
            href="/ai-assistant"
            className="text-[11px] font-medium text-[var(--sos-accent-cyan)] hover:underline"
          >
            AI Assistant →
          </Link>
        </div>

        <ul className="mt-3 space-y-2">
          {bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2 text-xs leading-relaxed text-[var(--sos-text-secondary)]"
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-purple)]"
                aria-hidden="true"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <p className="mt-3 border-t border-white/[0.08] pt-2 text-[10px] text-[var(--sos-text-muted)]">
          Generated from your current workspace records. AI copilot arrives in Phase 4.
        </p>
      </div>
    </DashboardCard>
  );
}
