"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  Coffee,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";

const SESSION_LOG_KEY = "studentos_phase7_focus_sessions";

interface StudySessionRecord {
  id: string;
  subject: string;
  durationMinutes: number;
  notes: string;
  loggedAt: string;
}

let sessionSeq = 0;
function nextSessionId(): string {
  sessionSeq += 1;
  return `fs-${sessionSeq}`;
}

function playGentleChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio context block when user hasn't interacted
  }
}

export function FocusModeView() {
  const { subjects, focusSessionsCompleted, logFocusSession, showToast } = useWorkspace();

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [selectedSubject, setSelectedSubject] = useState(subjects[0]?.name ?? "Deep Study");
  const [sessionNotes, setSessionNotes] = useState("");
  const [manualMinutes, setManualMinutes] = useState("45");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const [sessionLogs, setSessionLogs] = useState<StudySessionRecord[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(SESSION_LOG_KEY);
      return raw ? (JSON.parse(raw) as StudySessionRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(SESSION_LOG_KEY, JSON.stringify(sessionLogs));
    }
  }, [sessionLogs]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (soundEnabled) playGentleChime();

          if (phase === "focus") {
            logFocusSession(focusMinutes);
            setSessionLogs((logs) => [
              {
                id: nextSessionId(),
                subject: selectedSubject,
                durationMinutes: focusMinutes,
                notes: sessionNotes.trim() || "Completed Pomodoro focus block",
                loggedAt: new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              },
              ...logs,
            ]);
            showToast(
              "Focus block complete — Break time!",
              `Take a ${breakMinutes}-minute break to recharge.`
            );
            setPhase("break");
            return breakMinutes * 60;
          } else {
            showToast("Break finished", "Ready for your next focus session.");
            setPhase("focus");
            return focusMinutes * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    running,
    phase,
    focusMinutes,
    breakMinutes,
    soundEnabled,
    selectedSubject,
    sessionNotes,
    logFocusSession,
    showToast,
  ]);

  const applyFocusPreset = (mins: number) => {
    setRunning(false);
    setPhase("focus");
    setFocusMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const applyBreakPreset = (mins: number) => {
    setBreakMinutes(mins);
    if (phase === "break") {
      setRunning(false);
      setSecondsLeft(mins * 60);
    }
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(480, Number(manualMinutes) || 30));
    logFocusSession(mins);
    setSessionLogs((prev) => [
      {
        id: nextSessionId(),
        subject: selectedSubject,
        durationMinutes: mins,
        notes: sessionNotes.trim() || "Manual study session",
        loggedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    setSessionNotes("");
    showToast("Study session logged", `${mins}m added for ${selectedSubject}.`);
  };

  const totalDuration = (phase === "focus" ? focusMinutes : breakMinutes) * 60;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const pct = Math.round(((totalDuration - secondsLeft) / Math.max(1, totalDuration)) * 100);
  const totalLoggedMinutes = sessionLogs.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Focus Mode"
        description="Customizable Pomodoro timer with automatic break reminders and subject-tagged study logging."
        actions={
          <Button
            size="sm"
            variant={soundEnabled ? "secondary" : "ghost"}
            onClick={() => setSoundEnabled((v) => !v)}
          >
            <Bell className="h-3.5 w-3.5" />
            {soundEnabled ? "Break Chime: On" : "Break Chime: Muted"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Focus Sessions"
          value={focusSessionsCompleted}
          hint="Synced with analytics"
          icon={<Timer className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Session Time Logged"
          value={`${Math.round((totalLoggedMinutes / 60) * 10) / 10} h`}
          hint={`${totalLoggedMinutes} minutes recorded`}
          icon={<BookOpen className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Current Mode"
          value={phase === "focus" ? `${focusMinutes}m Focus` : `${breakMinutes}m Break`}
          hint={running ? "Timer active" : "Paused / Ready"}
          icon={<Coffee className="h-4 w-4" />}
          accent={phase === "focus" ? "purple" : "success"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* POMODORO TIMER CARD */}
        <Card elevated className="p-6 text-center sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant={phase === "focus" ? "purple" : "success"}>
              {phase === "focus" ? "Focus Block" : "Break Reminder"}
            </Badge>
            {[15, 25, 45, 50].map((m) => (
              <Button
                key={m}
                size="sm"
                variant={focusMinutes === m && phase === "focus" ? "primary" : "secondary"}
                onClick={() => applyFocusPreset(m)}
              >
                {m}m
              </Button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--sos-text-secondary)]">
            <span>Break length:</span>
            {[5, 10, 15].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => applyBreakPreset(b)}
                className={`rounded px-2 py-0.5 cursor-pointer ${
                  breakMinutes === b
                    ? "bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]"
                    : "hover:bg-white/[0.06]"
                }`}
              >
                {b}m
              </button>
            ))}
          </div>

          <div className="my-8">
            <p className="font-mono text-6xl font-bold tracking-tight text-[var(--sos-text-primary)] sm:text-7xl">
              {mins}:{secs}
            </p>
            <p className="mt-2 text-xs text-[var(--sos-text-secondary)]">
              {running
                ? phase === "focus"
                  ? `Focusing on ${selectedSubject}...`
                  : "Break in progress — step away from screen"
                : "Ready when you are"}
            </p>
          </div>

          <ProgressBar
            value={pct}
            accent={phase === "focus" ? "purple" : "cyan"}
            className="mb-6"
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" onClick={() => setRunning((r) => !r)}>
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Start {phase === "focus" ? "Focus" : "Break"}
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(
                  (phase === "focus" ? focusMinutes : breakMinutes) * 60
                );
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setRunning(false);
                const nextPhase = phase === "focus" ? "break" : "focus";
                setPhase(nextPhase);
                setSecondsLeft(
                  (nextPhase === "focus" ? focusMinutes : breakMinutes) * 60
                );
              }}
            >
              Switch to {phase === "focus" ? "Break" : "Focus"}
            </Button>
          </div>
        </Card>

        {/* STUDY SESSION LOGGER */}
        <Card className="space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Study Session Logger
            </h2>
            {sessionLogs.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmClearOpen(true)}
                className="inline-flex items-center gap-1 text-xs text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            ) : null}
          </div>

          <form onSubmit={handleManualLog} className="space-y-2.5">
            <select
              aria-label="Study subject"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
            >
              <option value="Deep Study">Deep Study (General)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <input
                type="number"
                min={5}
                max={480}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                placeholder="Minutes"
                className="w-24 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
              />
              <input
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="What did you cover?"
                className="flex-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
              />
            </div>

            <Button type="submit" size="sm" variant="secondary" className="w-full">
              <Plus className="h-3.5 w-3.5" />
              Log Study Session
            </Button>
          </form>

          <div className="max-h-60 space-y-2 overflow-y-auto border-t border-[var(--sos-border)] pt-3">
            {sessionLogs.length > 0 ? (
              sessionLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--sos-text-primary)]">
                      {log.subject}
                    </p>
                    <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                      {log.notes} · {log.loggedAt}
                    </p>
                  </div>
                  <Badge variant="cyan">{log.durationMinutes}m</Badge>
                </div>
              ))
            ) : (
              <div className="py-4 text-center text-xs text-[var(--sos-text-muted)]">
                <Sparkles className="mx-auto mb-1 h-4 w-4 text-[var(--sos-accent-purple)]" />
                Complete a Pomodoro or log a study block to track your daily focus log.
              </div>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => setSessionLogs([])}
        title="Clear study session log?"
        description="This removes all locally recorded study session entries from your Focus Mode log. Analytics totals remain intact."
        confirmLabel="Clear Log"
      />
    </div>
  );
}
