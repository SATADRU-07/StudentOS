"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CircularProgress, ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";
import {
  calculateAttendancePercentage,
  classesCanMissSafely,
  classesNeededForTarget,
} from "@/lib/academics";
import type { AttendanceStatus } from "@/types";

const STATUS_BADGE: Record<AttendanceStatus, { label: string; variant: "success" | "cyan" | "danger" }> = {
  present: { label: "Present", variant: "success" },
  on_duty: { label: "On Duty", variant: "cyan" },
  absent: { label: "Absent", variant: "danger" },
};

export function AttendanceView() {
  const {
    subjects,
    profile,
    attendanceSessions,
    recordAttendanceSession,
    deleteAttendanceSession,
    updateAttendanceTarget,
  } = useWorkspace();

  const todayIso = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [lectureTopic, setLectureTopic] = useState("");
  const [targetInput, setTargetInput] = useState(profile.attendanceTarget);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [filterDate, setFilterDate] = useState<string | null>(null);

  const totalAttended = subjects.reduce((s, x) => s + x.attended, 0);
  const totalClasses = subjects.reduce((s, x) => s + x.total, 0);
  const overallPct = calculateAttendancePercentage(totalAttended, totalClasses);
  const target = profile.attendanceTarget;
  const overallNeeded = classesNeededForTarget(totalAttended, totalClasses, target);
  const overallSafeMiss = classesCanMissSafely(totalAttended, totalClasses, target);
  const belowTarget = totalClasses > 0 && overallPct < target;

  const belowTargetSubjects = subjects.filter(
    (s) => s.total > 0 && calculateAttendancePercentage(s.attended, s.total) < target
  );

  // Monthly calendar matrix
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, typeof attendanceSessions>();
    for (const s of attendanceSessions) {
      const list = map.get(s.sessionDate) ?? [];
      list.push(s);
      map.set(s.sessionDate, list);
    }
    return map;
  }, [attendanceSessions]);

  const visibleHistory = filterDate
    ? attendanceSessions.filter((s) => s.sessionDate === filterDate)
    : attendanceSessions;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Tracker"
        description="Log Present, Absent, or On Duty per lecture and monitor exact margins against your target."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-1.5 text-xs text-[var(--sos-text-secondary)]">
              <span>Target %</span>
              <input
                type="number"
                min={50}
                max={95}
                value={targetInput}
                onChange={(e) => setTargetInput(Number(e.target.value) || 75)}
                className="w-12 bg-transparent font-mono font-semibold text-[var(--sos-accent-cyan)] focus:outline-none"
              />
            </label>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void updateAttendanceTarget(targetInput)}
            >
              Save Target
            </Button>
          </div>
        }
      />

      {/* Warning Banner when Overall or Subject Attendance falls below target */}
      {belowTarget || belowTargetSubjects.length > 0 ? (
        <div className="flex items-start gap-3 rounded-[var(--sos-radius-lg)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] p-4 text-xs text-[#FAD1D5]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sos-status-danger)]" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold text-[var(--sos-text-primary)]">
              Attendance Warning — Below {target}% Target
            </p>
            <p>
              {belowTarget
                ? `Overall attendance is ${overallPct}%. Attend ${
                    overallNeeded === Infinity ? "remaining" : overallNeeded
                  } consecutive classes to recover to ${target}%. `
                : ""}
              {belowTargetSubjects.length > 0
                ? `${belowTargetSubjects.length} subject${belowTargetSubjects.length > 1 ? "s" : ""} below target: ${belowTargetSubjects
                    .map((s) => `${s.code} (${calculateAttendancePercentage(s.attended, s.total)}%)`)
                    .join(", ")}.`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      {/* Overall Summary Card */}
      <Card elevated className="p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <CircularProgress
              value={overallPct}
              size={112}
              label={`${overallPct}%`}
              sublabel="Overall"
            />
            <div className="space-y-1.5 text-center sm:text-left">
              <h2 className="text-lg font-semibold text-[var(--sos-text-primary)]">
                Semester Attendance Standing
              </h2>
              <p className="text-xs text-[var(--sos-text-secondary)]">
                {totalAttended} attended (Present + On Duty) out of {totalClasses} classes · Target ≥ {target}%
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
                {totalClasses === 0 ? (
                  <Badge variant="outline">No Sessions Recorded</Badge>
                ) : belowTarget ? (
                  <Badge variant="danger">
                    Need {overallNeeded === Infinity ? "all" : overallNeeded} classes for {target}%
                  </Badge>
                ) : (
                  <Badge variant="success">
                    Safe to miss {overallSafeMiss} {overallSafeMiss === 1 ? "class" : "classes"}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-64">
            <label className="text-[11px] font-medium text-[var(--sos-text-secondary)]">
              Session Date & Lecture Note (for new marks)
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-1.5 text-xs text-[var(--sos-text-primary)]"
            />
            <input
              type="text"
              value={lectureTopic}
              onChange={(e) => setLectureTopic(e.target.value)}
              placeholder="Optional lecture topic..."
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-1.5 text-xs text-[var(--sos-text-primary)]"
            />
          </div>
        </div>
      </Card>

      {/* Subject-wise Cards */}
      {subjects.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {subjects.map((sub) => {
            const pct = calculateAttendancePercentage(sub.attended, sub.total);
            const safe = sub.total === 0 || pct >= target;
            const needed = classesNeededForTarget(sub.attended, sub.total, target);
            const safeMiss = classesCanMissSafely(sub.attended, sub.total, target);
            const todayMark = attendanceSessions.find(
              (s) => s.subjectId === sub.id && s.sessionDate === selectedDate
            );

            return (
              <Card key={sub.id} interactive className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={sub.accent}>{sub.code}</Badge>
                      <Badge variant={safe ? "success" : "danger"}>{pct}%</Badge>
                      {!safe ? <Badge variant="danger">Below Target</Badge> : null}
                      {todayMark ? (
                        <Badge variant={STATUS_BADGE[todayMark.status].variant}>
                          {selectedDate}: {STATUS_BADGE[todayMark.status].label}
                        </Badge>
                      ) : null}
                    </div>
                    <Link href={`/subjects/${sub.id}`} className="mt-2 block hover:underline">
                      <h3 className="truncate text-sm font-semibold text-[var(--sos-text-primary)]">
                        {sub.name}
                      </h3>
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
                      {sub.attended} attended · {sub.total} total ·{" "}
                      {sub.total === 0
                        ? "Ready to track"
                        : safe
                        ? `Can miss ${safeMiss} safely`
                        : `Need ${needed === Infinity ? "all" : needed} to reach ${target}%`}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={todayMark?.status === "present" ? "primary" : "secondary"}
                      disabled={todayMark?.status === "present"}
                      onClick={() => {
                        void recordAttendanceSession({
                          subjectId: sub.id,
                          status: "present",
                          sessionDate: selectedDate,
                          lectureTopic,
                        });
                        setLectureTopic("");
                      }}
                    >
                      <Check className="h-3.5 w-3.5 text-[var(--sos-status-success)]" />
                      Present
                    </Button>
                    <Button
                      size="sm"
                      variant={todayMark?.status === "on_duty" ? "primary" : "ghost"}
                      disabled={todayMark?.status === "on_duty"}
                      onClick={() => {
                        void recordAttendanceSession({
                          subjectId: sub.id,
                          status: "on_duty",
                          sessionDate: selectedDate,
                          lectureTopic,
                        });
                        setLectureTopic("");
                      }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" />
                      On Duty
                    </Button>
                    <Button
                      size="sm"
                      variant={todayMark?.status === "absent" ? "secondary" : "ghost"}
                      className={
                        todayMark?.status === "absent"
                          ? "border-[rgba(241,111,121,0.5)] bg-[var(--sos-status-danger-muted)] text-[#FAD1D5]"
                          : undefined
                      }
                      disabled={todayMark?.status === "absent"}
                      onClick={() => {
                        void recordAttendanceSession({
                          subjectId: sub.id,
                          status: "absent",
                          sessionDate: selectedDate,
                          lectureTopic,
                        });
                        setLectureTopic("");
                      }}
                    >
                      <X className="h-3.5 w-3.5 text-[var(--sos-status-danger)]" />
                      Absent
                    </Button>
                  </div>
                </div>

                <div className="mt-4">
                  <ProgressBar
                    value={pct}
                    accent={safe ? "success" : "danger"}
                    label={`${sub.name} attendance`}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No subjects to track yet"
          description="Add your enrolled courses in My Subjects first to record Present, Absent, or On Duty attendance."
          action={
            <Link href="/subjects">
              <Button variant="primary" size="sm">
                Go to My Subjects
              </Button>
            </Link>
          }
        />
      )}

      {/* Monthly Attendance Calendar + Session History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--sos-text-primary)]">
              <CalendarIcon className="h-4 w-4 text-[var(--sos-accent-purple)]" />
              {calendarMonth.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                aria-label="Previous month"
                onClick={() =>
                  setCalendarMonth(new Date(year, month - 1, 1))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-label="Next month"
                onClick={() =>
                  setCalendarMonth(new Date(year, month + 1, 1))
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--sos-text-muted)]">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: startOffset }).map((_, idx) => (
              <div key={`pad-${idx}`} className="h-9" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((dayNum) => {
              const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const daySessions = sessionsByDate.get(iso) ?? [];
              const isSelected = filterDate === iso;
              const hasAbsent = daySessions.some((s) => s.status === "absent");
              const hasOd = daySessions.some((s) => s.status === "on_duty");
              const hasPresent = daySessions.some((s) => s.status === "present");

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setFilterDate(isSelected ? null : iso)}
                  className={`flex h-9 flex-col items-center justify-center rounded-[var(--sos-radius-sm)] border text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)] font-semibold text-[var(--sos-text-primary)]"
                      : "border-transparent bg-[var(--sos-bg-secondary)]/60 text-[var(--sos-text-secondary)] hover:border-[var(--sos-border-strong)]"
                  }`}
                >
                  <span>{dayNum}</span>
                  {daySessions.length > 0 ? (
                    <span className="mt-0.5 flex gap-0.5">
                      {hasPresent ? (
                        <span className="h-1 w-1 rounded-full bg-[var(--sos-status-success)]" />
                      ) : null}
                      {hasOd ? (
                        <span className="h-1 w-1 rounded-full bg-[var(--sos-accent-cyan)]" />
                      ) : null}
                      {hasAbsent ? (
                        <span className="h-1 w-1 rounded-full bg-[var(--sos-status-danger)]" />
                      ) : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-[var(--sos-text-muted)]">
            Click any date to filter session history. Green = Present · Cyan = On Duty · Red = Absent.
          </p>
        </Card>

        <Card className="p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Attendance History {filterDate ? `· ${filterDate}` : ""}
            </h2>
            {filterDate ? (
              <Button size="sm" variant="ghost" onClick={() => setFilterDate(null)}>
                Show all dates
              </Button>
            ) : (
              <Badge variant="outline">{visibleHistory.length} Sessions</Badge>
            )}
          </div>

          {visibleHistory.length > 0 ? (
            <div className="sos-scroll max-h-80 space-y-2 overflow-y-auto pr-1">
              {visibleHistory.map((sess) => {
                const badge = STATUS_BADGE[sess.status];
                return (
                  <div
                    key={sess.id}
                    className="flex items-center justify-between gap-3 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                        <span className="font-mono text-xs text-[var(--sos-accent-cyan)]">
                          {sess.subjectCode}
                        </span>
                        <span className="text-xs font-medium text-[var(--sos-text-primary)]">
                          {sess.subjectName}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--sos-text-muted)]">
                        {sess.sessionDate}
                        {sess.lectureTopic ? ` · ${sess.lectureTopic}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteAttendanceSession(sess.id)}
                      aria-label="Remove attendance record"
                      className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-8 text-center text-xs text-[var(--sos-text-secondary)]">
              No attendance sessions recorded{filterDate ? ` on ${filterDate}` : " yet"}.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
