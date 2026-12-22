"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FolderKanban,
  GraduationCap,
  LogOut,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { AuroraOrb } from "@/components/shared/aurora-orb";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWorkspace } from "@/context/workspace-context";
import { calculateAttendancePercentage } from "@/lib/academics";

const PLATFORM_PILLARS = [
  {
    title: "My Subjects & Auto-Sync",
    description:
      "Add classes in Timetable or Calendar and watch them automatically register and stay linked in My Subjects.",
    href: "/subjects",
    icon: BookOpen,
    accent: "purple" as const,
  },
  {
    title: "Smart Attendance Tracker",
    description:
      "Mark Present, On Duty, or Absent once per subject per day with exact recovery and safe-miss margins.",
    href: "/attendance",
    icon: ClipboardCheck,
    accent: "cyan" as const,
  },
  {
    title: "Academic Performance",
    description:
      "Track IA Internal, IA 1, IA 2, custom exams like IA 3, End-Sem marks, SGPA trends, and live CGPA projections.",
    href: "/performance",
    icon: BarChart3,
    accent: "purple" as const,
  },
  {
    title: "Examination Centre",
    description:
      "Upload exam date sheets for automatic date extraction, syllabus mastery tracking, and 1-week-ahead alerts.",
    href: "/examinations",
    icon: GraduationCap,
    accent: "cyan" as const,
  },
  {
    title: "AI Study Hub & OCR",
    description:
      "Extract text from PDFs, scanned notes, and images using Gemini AI, then generate summaries and flashcards.",
    href: "/ai-study-hub",
    icon: Sparkles,
    accent: "purple" as const,
  },
  {
    title: "Projects & Hackathons",
    description:
      "Showcase builds with screenshots, GitHub & live links, files, and hackathon participation or winner certificates.",
    href: "/projects",
    icon: FolderKanban,
    accent: "cyan" as const,
  },
];

export function HomeView() {
  const {
    profile,
    academicDetails,
    subjects,
    exams,
    projects,
    hackathons,
    isAuthenticated,
    signOut,
  } = useWorkspace();
  const prefersReducedMotion = useReducedMotion();

  const totalAttended = subjects.reduce((s, x) => s + x.attended, 0);
  const totalClasses = subjects.reduce((s, x) => s + x.total, 0);
  const attendancePct =
    totalClasses > 0 ? calculateAttendancePercentage(totalAttended, totalClasses) : null;
  const studentProgram =
    profile.program ||
    [academicDetails.degree, academicDetails.academicYear].filter(Boolean).join(" · ") ||
    "Student Workspace";

  return (
    <div className="sos-surface-texture relative min-h-screen w-full overflow-x-clip text-[var(--sos-text-primary)]">
      {/* Grain + Full-viewport WebGL Aurora Ribbon Shader Backdrop */}
      <div className="sos-grain-overlay fixed inset-0 z-0" aria-hidden="true" />
      <AmbientBackdrop />

      {/* Minimal Floating Top Bar (No Left Sidebar) */}
      <header className="sticky top-0 z-30 border-b border-[var(--sos-border)] bg-[rgba(7,10,20,0.58)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/home" className="rounded-md focus-visible:outline-2">
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <div className="hidden items-center gap-2 rounded-full border border-[var(--sos-border-strong)] bg-white/[0.04] px-3 py-1.5 text-xs text-[var(--sos-text-secondary)] sm:flex">
                <User className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
                <span className="max-w-[160px] truncate font-medium text-[var(--sos-text-primary)]">
                  {profile.name}
                </span>
              </div>
            ) : null}

            {isAuthenticated ? (
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            ) : null}

            <Link href="/">
              <Button variant="primary" size="sm" className="group">
                <span>Go to Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-12 px-5 pt-12 pb-20 sm:px-8 sm:pt-16">
        {/* Hero Section */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[var(--sos-radius-xl)] border border-[rgba(146,117,255,0.28)] bg-[linear-gradient(135deg,rgba(17,24,46,0.72)_0%,rgba(9,13,26,0.76)_56%,rgba(12,24,42,0.7)_100%)] p-8 shadow-[var(--sos-shadow-elevated)] backdrop-blur-xl sm:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(178,157,255,0.6)] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-16 h-80 w-80 rounded-full bg-[rgba(85,214,232,0.16)] blur-[95px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-8 h-72 w-72 rounded-full bg-[rgba(146,117,255,0.16)] blur-[95px]"
          />

          <div className="relative flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="purple">
                  <Sparkles className="h-3 w-3" />
                  Welcome to StudentOS
                </Badge>
                {profile.semester ? (
                  <Badge variant="cyan">{profile.semester}</Badge>
                ) : null}
              </div>

              <h1 className="sos-gradient-text text-4xl font-bold tracking-tight sm:text-5xl sm:leading-[1.08]">
                {isAuthenticated
                  ? `Hello, ${profile.firstName}.`
                  : "Your College. One Unified Workspace."}
              </h1>

              <p className="text-base leading-relaxed text-[var(--sos-text-secondary)] sm:text-lg">
                StudentOS is your all-in-one academic operating system — built to unify your
                subjects, smart attendance, timetable, IA &amp; end-semester marks, exams,
                AI study assistant, projects, and hackathon achievements in one immersive place.
              </p>

              {/* Student Identity Strip */}
              <div className="flex flex-wrap items-center gap-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[rgba(7,10,20,0.6)] px-4 py-3 backdrop-blur-md">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(146,117,255,0.4)] bg-[var(--sos-accent-purple-muted)] text-xs font-bold text-[#DCD5FF]">
                  {profile.initials || "SO"}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--sos-text-primary)]">
                    {isAuthenticated ? profile.name : "Student Guest"}
                  </p>
                  <p className="truncate text-xs text-[var(--sos-text-secondary)]">
                    {studentProgram}
                    {profile.university ? ` · ${profile.university}` : ""}
                  </p>
                </div>
              </div>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/">
                  <Button
                    variant="primary"
                    size="md"
                    className="group h-11 px-6 text-sm"
                  >
                    <span>Enter Dashboard</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                  </Button>
                </Link>
                <Link href="/ai-study-hub">
                  <Button variant="secondary" size="md" className="h-11 px-5 text-sm">
                    <Sparkles className="h-4 w-4 text-[var(--sos-accent-cyan)]" />
                    <span>Open AI Study Hub</span>
                  </Button>
                </Link>
                <Link href="/calendar">
                  <Button variant="secondary" size="md" className="h-11 px-5 text-sm">
                    <CalendarDays className="h-4 w-4 text-[var(--sos-accent-purple)]" />
                    <span>View Calendar</span>
                  </Button>
                </Link>
              </div>
            </div>

            {/* 3D Floating Aurora Orb Showcase */}
            <div className="flex w-full items-center justify-center lg:w-auto lg:pr-6">
              <div className="relative flex flex-col items-center gap-4">
                <AuroraOrb className="flex h-44 w-44 sm:h-52 sm:w-52 lg:h-56 lg:w-56" />
                <div className="rounded-full border border-[var(--sos-border)] bg-[rgba(11,16,32,0.72)] px-3.5 py-1 text-[11px] font-medium text-[var(--sos-text-secondary)] backdrop-blur-md">
                  Academic Command · AI Enabled
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Live Student Snapshot */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <Card interactive className="p-5">
            <p className="text-xs font-medium text-[var(--sos-text-secondary)]">Enrolled Subjects</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {subjects.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sos-text-muted)]">Synced across modules</p>
          </Card>
          <Card interactive className="p-5">
            <p className="text-xs font-medium text-[var(--sos-text-secondary)]">Attendance Standing</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--sos-accent-cyan)]">
              {attendancePct !== null ? `${attendancePct}%` : "—"}
            </p>
            <p className="mt-1 text-xs text-[var(--sos-text-muted)]">
              Target ≥ {profile.attendanceTarget}%
            </p>
          </Card>
          <Card interactive className="p-5">
            <p className="text-xs font-medium text-[var(--sos-text-secondary)]">Scheduled Exams</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {exams.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sos-text-muted)]">1-week alerts active</p>
          </Card>
          <Card interactive className="p-5">
            <p className="text-xs font-medium text-[var(--sos-text-secondary)]">Builds &amp; Hackathons</p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[var(--sos-text-primary)]">
              {projects.length + hackathons.length}
            </p>
            <p className="mt-1 text-xs text-[var(--sos-text-muted)]">
              {projects.length} projects · {hackathons.length} hackathons
            </p>
          </Card>
        </motion.section>

        {/* What StudentOS Is All About */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-5"
        >
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[var(--sos-accent-purple)] uppercase">
                Inside Your Workspace
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sos-text-primary)]">
                Everything you need to run your semester
              </h2>
            </div>
            <Link
              href="/"
              className="group inline-flex items-center gap-1 text-xs font-medium text-[var(--sos-accent-cyan)] hover:underline"
            >
              <span>Explore full dashboard</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Link key={pillar.href} href={pillar.href} className="group block">
                  <Card interactive className="flex h-full flex-col justify-between p-6">
                    <div className="space-y-3">
                      <div
                        className={
                          pillar.accent === "cyan"
                            ? "flex h-10 w-10 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(85,214,232,0.3)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-transform duration-200 group-hover:scale-105"
                            : "flex h-10 w-10 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(146,117,255,0.32)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-accent-purple)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-transform duration-200 group-hover:scale-105"
                        }
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-semibold text-[var(--sos-text-primary)]">
                        {pillar.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--sos-text-secondary)]">
                        {pillar.description}
                      </p>
                    </div>
                    <div className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-[var(--sos-text-secondary)] transition-colors group-hover:text-[var(--sos-text-primary)]">
                      <span>Open module</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </motion.section>

        {/* Bottom CTA Card */}
        <motion.section
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <Card
            elevated
            className="flex flex-col items-start justify-between gap-6 border-[rgba(146,117,255,0.3)] p-7 sm:flex-row sm:items-center sm:p-9"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--sos-accent-cyan)]">
                <Trophy className="h-3.5 w-3.5" />
                <span>Ready to focus</span>
              </div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--sos-text-primary)] sm:text-2xl">
                Jump straight into your StudentOS Dashboard
              </h2>
              <p className="text-sm text-[var(--sos-text-secondary)]">
                All your subjects, schedules, marks, exams, notes, and builds are waiting for you.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/hackathons">
                <Button variant="secondary" size="md">
                  <Award className="h-4 w-4 text-[var(--sos-accent-purple)]" />
                  <span>Hackathons</span>
                </Button>
              </Link>
              <Link href="/">
                <Button variant="primary" size="md" className="group h-10 px-6">
                  <span>Go to Dashboard</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
            </div>
          </Card>
        </motion.section>
      </main>
    </div>
  );
}
