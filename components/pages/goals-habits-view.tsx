"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  Flame,
  Loader2,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import type { AiStatusResponse } from "@/types/knowledge";

const JOURNAL_KEY = "studentos_phase7_journal_entries";
const CADENCE_KEY = "studentos_phase7_habit_cadence";
const HIDDEN_HABITS_KEY = "studentos_phase7_hidden_habits";

interface JournalEntry {
  id: string;
  date: string;
  energy: number;
  highlights: string;
  blockers: string;
}

let jSeq = 0;
function nextJournalId(): string {
  jSeq += 1;
  return `jr-${jSeq}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function GoalsHabitsView() {
  const {
    goalsHabits,
    tasks,
    assignments,
    exams,
    addGoalHabit,
    toggleHabitToday,
    showToast,
  } = useWorkspace();

  const [tab, setTab] = useState<"habits" | "planner" | "journal">("habits");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"goal" | "habit">("habit");
  const [cadence, setCadence] = useState<"daily" | "weekly">("daily");
  const [targetLabel, setTargetLabel] = useState("");

  const [cadenceMap, setCadenceMap] = useState<Record<string, "daily" | "weekly">>(() =>
    readJson<Record<string, "daily" | "weekly">>(CADENCE_KEY, {})
  );
  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    readJson<string[]>(HIDDEN_HABITS_KEY, [])
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // AI Daily/Weekly Planner state
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [planScope, setPlanScope] = useState<"daily_plan" | "weekly_plan">("daily_plan");
  const [availableHours, setAvailableHours] = useState("4");
  const [planLoading, setPlanLoading] = useState(false);
  const [planMarkdown, setPlanMarkdown] = useState("");
  const [planError, setPlanError] = useState<string | null>(null);

  // Productivity Journal state
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    readJson<JournalEntry[]>(JOURNAL_KEY, [])
  );
  const [energy, setEnergy] = useState("4");
  const [highlights, setHighlights] = useState("");
  const [blockers, setBlockers] = useState("");

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d: AiStatusResponse) => setAiStatus(d))
      .catch(() => setAiStatus(null));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(journalEntries));
    }
  }, [journalEntries]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CADENCE_KEY, JSON.stringify(cadenceMap));
    }
  }, [cadenceMap]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(HIDDEN_HABITS_KEY, JSON.stringify(hiddenIds));
    }
  }, [hiddenIds]);

  const visibleItems = goalsHabits.filter((g) => !hiddenIds.includes(g.id));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoalHabit({
      title: title.trim(),
      kind,
      targetLabel: targetLabel.trim() || (cadence === "weekly" ? "Weekly target" : "Daily target"),
    });
    setCadenceMap((prev) => ({ ...prev, [title.trim()]: cadence }));
    setTitle("");
    setTargetLabel("");
    setModalOpen(false);
  };

  const handleGeneratePlan = async () => {
    setPlanError(null);
    setPlanLoading(true);
    const openTasks = tasks
      .filter((t) => t.status !== "completed")
      .slice(0, 12)
      .map((t) => `- Task: ${t.title} (${t.priority} priority, est ${t.estimatedMinutes}m, due ${t.dueLabel})`)
      .join("\n");
    const openAssignments = assignments
      .filter((a) => a.status !== "Completed")
      .map((a) => `- Assignment: ${a.title} [${a.subject}], priority ${a.priority}, due ${a.dueDate}`)
      .join("\n");
    const upcomingExams = exams
      .map((e) => `- Exam: ${e.subject} (${e.dateLabel}, ${e.progress}% prepared)`)
      .join("\n");

    const promptContext = [
      `Available study hours per day: ${availableHours} hours`,
      `Pending Tasks:\n${openTasks || "- None"}`,
      `Open Assignments:\n${openAssignments || "- None"}`,
      `Upcoming Exams:\n${upcomingExams || "- None"}`,
    ].join("\n\n");

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: planScope,
          title: planScope === "daily_plan" ? "Daily Study Plan" : "Weekly Study Plan",
          sourceText: promptContext,
        }),
      });
      const data = (await res.json()) as { markdown?: string; error?: string };
      if (!res.ok) {
        setPlanError(data.error ?? "Unable to generate AI plan.");
        return;
      }
      setPlanMarkdown(data.markdown ?? "");
    } catch {
      setPlanError("Network error while reaching AI planner.");
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!highlights.trim() && !blockers.trim()) return;
    const entry: JournalEntry = {
      id: nextJournalId(),
      date: new Date().toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      energy: Math.max(1, Math.min(5, Number(energy) || 4)),
      highlights: highlights.trim(),
      blockers: blockers.trim(),
    };
    setJournalEntries((prev) => [entry, ...prev]);
    setHighlights("");
    setBlockers("");
    showToast("Journal entry saved");
  };

  const avgStreak =
    visibleItems.length > 0
      ? Math.round(
          visibleItems.reduce((acc, i) => acc + i.streakDays, 0) / visibleItems.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals, Habits & Planner"
        description="Track daily/weekly streaks, generate AI study plans from your deadlines, and keep a productivity journal."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Goal / Habit
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Goals & Habits"
          value={visibleItems.length}
          hint={`${visibleItems.filter((i) => i.checkedToday).length} checked in today`}
          icon={<Target className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Average Streak"
          value={`${avgStreak}d`}
          hint="Consistency momentum"
          icon={<Flame className="h-4 w-4" />}
          accent="success"
        />
        <StatCard
          label="Journal Reflections"
          value={journalEntries.length}
          hint="Productivity check-ins"
          icon={<BookOpen className="h-4 w-4" />}
          accent="cyan"
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { id: "habits", label: "Goals & Habits", count: visibleItems.length },
          { id: "planner", label: "AI Daily / Weekly Planner" },
          { id: "journal", label: "Productivity Journal", count: journalEntries.length },
        ]}
      />

      {/* TAB 1: GOALS & HABITS */}
      {tab === "habits" ? (
        visibleItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleItems.map((item) => {
              const itemCadence = cadenceMap[item.title] ?? "daily";
              return (
                <Card key={item.id} interactive className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={item.kind === "goal" ? "purple" : "cyan"}>
                          {item.kind === "goal" ? "Semester Goal" : "Habit"} · {itemCadence}
                        </Badge>
                        <Badge variant="success">
                          <Flame className="h-3 w-3" />
                          {item.streakDays}d streak
                        </Badge>
                      </div>
                      <h3 className="mt-2.5 text-base font-semibold text-[var(--sos-text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
                        {item.targetLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant={item.checkedToday ? "primary" : "secondary"}
                        onClick={() => toggleHabitToday(item.id)}
                      >
                        {item.checkedToday ? "Done Today" : "Check In"}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <ProgressBar
                      value={item.progress}
                      accent={item.kind === "goal" ? "purple" : "cyan"}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={<Target className="h-5 w-5" />}
            title="No goals or habits yet"
            description="Set a semester milestone or daily/weekly study habit to track consistency."
            action={
              <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Goal / Habit
              </Button>
            }
          />
        )
      ) : null}

      {/* TAB 2: AI DAILY & WEEKLY PLANNER */}
      {tab === "planner" ? (
        <Card className="space-y-4 p-5">
          {aiStatus && !aiStatus.configured ? (
            <div className="flex items-start gap-2.5 rounded-[var(--sos-radius-sm)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] p-3 text-xs text-[#F5C97B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Add <code className="font-mono">GEMINI_API_KEY</code> or{" "}
                <code className="font-mono">OPENAI_API_KEY</code> in{" "}
                <code className="font-mono">.env.local</code> to generate live AI daily/weekly
                plans from your {tasks.filter((t) => t.status !== "completed").length} open tasks,{" "}
                {assignments.filter((a) => a.status !== "Completed").length} assignments, and{" "}
                {exams.length} exams.
              </span>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={planScope === "daily_plan" ? "primary" : "secondary"}
                onClick={() => setPlanScope("daily_plan")}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Daily Plan
              </Button>
              <Button
                size="sm"
                variant={planScope === "weekly_plan" ? "primary" : "secondary"}
                onClick={() => setPlanScope("weekly_plan")}
              >
                Weekly Plan
              </Button>
              <label className="ml-2 flex items-center gap-1.5 text-xs text-[var(--sos-text-secondary)]">
                Hours/day:
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={availableHours}
                  onChange={(e) => setAvailableHours(e.target.value)}
                  className="w-16 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                />
              </label>
            </div>

            <Button
              size="sm"
              variant="primary"
              disabled={planLoading}
              onClick={() => void handleGeneratePlan()}
            >
              {planLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Generate {planScope === "daily_plan" ? "Daily" : "Weekly"} Plan
            </Button>
          </div>

          {planError ? (
            <div className="rounded border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              {planError}
            </div>
          ) : null}

          {planMarkdown ? (
            <div className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-4">
              <MarkdownRenderer content={planMarkdown} />
            </div>
          ) : (
            <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] p-6 text-center text-xs text-[var(--sos-text-muted)]">
              Click Generate to build an AI schedule tailored to your tasks, deadlines, and exams.
            </div>
          )}
        </Card>
      ) : null}

      {/* TAB 3: PRODUCTIVITY JOURNAL */}
      {tab === "journal" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Daily Reflection Check-In
            </h2>
            <form onSubmit={handleSaveJournal} className="mt-3 space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">
                  Focus & Energy Level (1–5)
                </label>
                <select
                  value={energy}
                  onChange={(e) => setEnergy(e.target.value)}
                  className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
                >
                  <option value="5">5 — Peak Flow</option>
                  <option value="4">4 — Focused</option>
                  <option value="3">3 — Steady</option>
                  <option value="2">2 — Low Energy</option>
                  <option value="1">1 — Exhausted</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                placeholder="Today's wins & completed study goals..."
                className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
              />
              <textarea
                rows={2}
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Blockers or topics to revisit tomorrow..."
                className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs text-[var(--sos-text-primary)]"
              />
              <Button type="submit" size="sm" variant="primary" className="w-full">
                Save Journal Entry
              </Button>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-7">
            {journalEntries.length > 0 ? (
              journalEntries.map((entry) => (
                <Card key={entry.id} className="p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge variant="cyan">{entry.date}</Badge>
                    <div className="flex items-center gap-2">
                      <Badge variant="purple">Energy {entry.energy}/5</Badge>
                      <button
                        type="button"
                        onClick={() =>
                          setJournalEntries((prev) => prev.filter((x) => x.id !== entry.id))
                        }
                        aria-label="Delete journal entry"
                        className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {entry.highlights ? (
                    <p className="mt-2.5 text-[var(--sos-text-primary)]">{entry.highlights}</p>
                  ) : null}
                  {entry.blockers ? (
                    <p className="mt-1 text-[var(--sos-text-muted)]">
                      Next/Blocker: {entry.blockers}
                    </p>
                  ) : null}
                </Card>
              ))
            ) : (
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="No journal entries yet"
                description="Log your daily study highlights, energy, and blockers to spot weekly patterns."
              />
            )}
          </div>
        </div>
      ) : null}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Goal or Habit">
        <form onSubmit={handleAdd} className="space-y-3 p-6">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as "goal" | "habit")}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
            >
              <option value="habit">Habit</option>
              <option value="goal">Semester Goal</option>
            </select>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as "daily" | "weekly")}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., 45m evening study block"
            className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
          />
          <input
            value={targetLabel}
            onChange={(e) => setTargetLabel(e.target.value)}
            placeholder="Target note (optional)"
            className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            setHiddenIds((prev) => [...prev, confirmDeleteId]);
            showToast("Goal / habit removed");
          }
        }}
        title="Remove goal or habit?"
        description="This removes the selected goal or habit and its streak card from your active tracker."
        confirmLabel="Remove"
      />
    </div>
  );
}
