"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, FileText, FolderOpen, LogIn, Sparkles, Timer } from "lucide-react";
import { AIBriefingCard } from "@/components/dashboard/ai-briefing-card";
import { AttendanceCard } from "@/components/dashboard/attendance-card";
import { CareerWidget } from "@/components/dashboard/career-widget";
import { ExamWidget } from "@/components/dashboard/exam-widget";
import { NotesWidget } from "@/components/dashboard/notes-widget";
import { ProjectWidget } from "@/components/dashboard/project-widget";
import { ScheduleWidget } from "@/components/dashboard/schedule-widget";
import { TaskWidget } from "@/components/dashboard/task-widget";
import { QuickAddMenu } from "@/components/layout/quick-add-menu";
import { AuroraOrb } from "@/components/shared/aurora-orb";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";

function getGreetingByHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardView() {
  const { profile, isAuthenticated } = useWorkspace();
  const mounted = useMounted();
  const prefersReducedMotion = useReducedMotion();

  const now = mounted ? new Date() : null;
  const greeting = now ? getGreetingByHour(now.getHours()) : "Welcome";
  const formattedDate = now
    ? now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Today";

  return (
    <div className="space-y-6">
      {/* Dashboard Hero Banner with 3D Aurora Orb */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[var(--sos-radius-xl)] border border-[rgba(146,117,255,0.28)] bg-[linear-gradient(135deg,rgba(17,24,46,0.72)_0%,rgba(10,14,28,0.76)_56%,rgba(12,24,42,0.72)_100%)] p-5 shadow-[var(--sos-shadow-elevated)] backdrop-blur-xl sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-12 h-64 w-64 rounded-full bg-[rgba(85,214,232,0.16)] blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-[rgba(146,117,255,0.14)] blur-[80px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(178,157,255,0.58)] to-transparent"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <AuroraOrb />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(146,117,255,0.34)] bg-[rgba(146,117,255,0.14)] px-2.5 py-0.5 text-[11px] font-medium text-[#D9D2FF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#55D6E8] shadow-[0_0_8px_#55D6E8]" />
                {profile.semester || "Active Workspace"}
              </div>
              <h1 className="sos-gradient-text text-2xl font-bold tracking-tight sm:text-[32px]">
                {isAuthenticated
                  ? `${greeting}, ${profile.firstName}`
                  : "Welcome to StudentOS"}
              </h1>
              <p className="max-w-xl text-sm text-[var(--sos-text-secondary)]">
                {isAuthenticated
                  ? "Here's your academic command center for today — stay ahead of classes, exams, documents, and builds."
                  : "Your college. One workspace. Sign in with Google to save your own subjects, tasks, and notes."}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href="/ai-study-hub"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(146,117,255,0.36)] bg-[rgba(146,117,255,0.14)] px-3 py-1 text-xs font-medium text-[#DDD6FF] transition-all hover:-translate-y-[1px] hover:bg-[rgba(146,117,255,0.24)]"
                >
                  <Sparkles className="h-3 w-3 text-[var(--sos-accent-purple)]" />
                  AI Study Hub
                </Link>
                <Link
                  href="/documents"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sos-border-strong)] bg-white/[0.04] px-3 py-1 text-xs font-medium text-[var(--sos-text-secondary)] transition-all hover:-translate-y-[1px] hover:border-[rgba(85,214,232,0.42)] hover:text-[var(--sos-text-primary)]"
                >
                  <FolderOpen className="h-3 w-3 text-[var(--sos-accent-cyan)]" />
                  Documents & OCR
                </Link>
                <Link
                  href="/timetable"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sos-border-strong)] bg-white/[0.04] px-3 py-1 text-xs font-medium text-[var(--sos-text-secondary)] transition-all hover:-translate-y-[1px] hover:border-[rgba(146,117,255,0.42)] hover:text-[var(--sos-text-primary)]"
                >
                  <FileText className="h-3 w-3 text-[var(--sos-accent-purple)]" />
                  Timetable
                </Link>
                <Link
                  href="/focus-mode"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sos-border-strong)] bg-white/[0.04] px-3 py-1 text-xs font-medium text-[var(--sos-text-secondary)] transition-all hover:-translate-y-[1px] hover:border-[rgba(52,211,153,0.42)] hover:text-[var(--sos-text-primary)]"
                >
                  <Timer className="h-3 w-3 text-[var(--sos-status-success)]" />
                  Focus Mode
                </Link>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isAuthenticated ? (
              <Link href="/login">
                <Button variant="secondary" size="sm" className="h-9">
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign in with Google
                </Button>
              </Link>
            ) : null}

            <div className="flex items-center gap-2.5 rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[rgba(9,13,24,0.68)] px-3.5 py-2 backdrop-blur-md">
              <CalendarDays className="h-4 w-4 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
              <div className="leading-tight">
                <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                  {formattedDate}
                </p>
                <p className="text-[11px] text-[var(--sos-text-muted)]">
                  {profile.semester}
                </p>
              </div>
            </div>
            <QuickAddMenu />
          </div>
        </div>
      </motion.div>

      {/* Row 1: Attendance, Today's Schedule, Task Overview */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        <AttendanceCard />
        <ScheduleWidget />
        <TaskWidget />
      </motion.div>

      {/* Row 2: Upcoming Examinations, Recent Notes, Daily Briefing */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        <ExamWidget />
        <NotesWidget />
        <AIBriefingCard />
      </motion.div>

      {/* Row 3: Active Projects, Career Opportunities */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 gap-4 md:grid-cols-2"
      >
        <ProjectWidget />
        <CareerWidget />
      </motion.div>
    </div>
  );
}
