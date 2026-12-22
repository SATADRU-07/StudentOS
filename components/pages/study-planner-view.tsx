"use client";

import { useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useWorkspace } from "@/context/workspace-context";
import { generateRevisionSchedule, type StudyPlannerTopicInput } from "@/lib/planning";
import type { StudyPlanBlock, TopicDifficulty, TopicStatus } from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

const PRIORITY_BADGE: Record<StudyPlanBlock["priority"], "danger" | "warning" | "cyan"> = {
  High: "danger",
  Medium: "warning",
  Low: "cyan",
};

export function StudyPlannerView({ embedded = false }: { embedded?: boolean }) {
  const {
    exams,
    subjects,
    syllabusTopics,
    studySchedules,
    saveStudySchedule,
    updateStudyScheduleBlocks,
    deleteStudySchedule,
    addEvent,
  } = useWorkspace();

  const defaultExamDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().slice(0, 10);
  }, []);

  const [selectedExamId, setSelectedExamId] = useState<string>("");
  const [planTitle, setPlanTitle] = useState("Mid-Sem Revision Sprint");
  const [examDate, setExamDate] = useState(defaultExamDate);
  const [dailyHours, setDailyHours] = useState("3");

  // Topic selection & custom topic rows
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [customTopics, setCustomTopics] = useState<StudyPlannerTopicInput[]>([]);
  const [customSubName, setCustomSubName] = useState("");
  const [customTopicTitle, setCustomTopicTitle] = useState("");
  const [customDiff, setCustomDiff] = useState<TopicDifficulty>("Medium");
  const [customStatus, setCustomStatus] = useState<TopicStatus>("Not Started");
  const [customWeak, setCustomWeak] = useState(false);

  const [draftBlocks, setDraftBlocks] = useState<StudyPlanBlock[]>([]);
  const [saving, setSaving] = useState(false);

  const handleSelectExam = (examId: string) => {
    setSelectedExamId(examId);
    const exam = exams.find((e) => e.id === examId);
    if (!exam) return;
    setPlanTitle(`${exam.subject} Revision Plan`);
    if (exam.examDateIso) setExamDate(exam.examDateIso);
    if (exam.subjectId) {
      setSelectedSubjectIds([exam.subjectId]);
    } else {
      const matched = subjects.find(
        (s) => s.name.toLowerCase() === exam.subject.toLowerCase()
      );
      if (matched) setSelectedSubjectIds([matched.id]);
    }
  };

  const toggleSubjectSelection = (id: string) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTopicTitle.trim()) return;
    setCustomTopics((prev) => [
      ...prev,
      {
        subjectName: customSubName.trim() || "General",
        topicTitle: customTopicTitle.trim(),
        difficulty: customDiff,
        status: customStatus,
        isWeak: customWeak,
      },
    ]);
    setCustomTopicTitle("");
    setCustomWeak(false);
  };

  const gatheredTopics = useMemo(() => {
    const list: StudyPlannerTopicInput[] = [];
    const activeSubjectIds =
      selectedSubjectIds.length > 0
        ? new Set(selectedSubjectIds)
        : new Set(subjects.map((s) => s.id));

    syllabusTopics.forEach((topic) => {
      if (!activeSubjectIds.has(topic.subjectId)) return;
      const subj = subjects.find((s) => s.id === topic.subjectId);
      list.push({
        subjectName: subj?.name ?? "Subject",
        topicTitle: topic.title,
        difficulty: topic.difficulty,
        status: topic.topicStatus,
        isWeak: topic.isWeak,
      });
    });

    // If user selected subjects that have no syllabus chapters yet, add a general revision entry per subject
    if (list.length === 0 && selectedSubjectIds.length > 0) {
      selectedSubjectIds.forEach((sid) => {
        const subj = subjects.find((s) => s.id === sid);
        if (subj) {
          list.push({
            subjectName: subj.name,
            topicTitle: `${subj.name} Core Units`,
            difficulty: "Medium",
            status: "Learning",
            isWeak: false,
          });
        }
      });
    }

    return [...list, ...customTopics];
  }, [selectedSubjectIds, subjects, syllabusTopics, customTopics]);

  const handleGenerate = () => {
    if (!examDate) return;
    const hours = Math.max(0.5, Math.min(14, Number(dailyHours) || 3));
    const blocks = generateRevisionSchedule({
      examDate,
      dailyHours: hours,
      topics: gatheredTopics,
    });
    setDraftBlocks(blocks);
  };

  const updateDraftBlock = (blockId: string, patch: Partial<StudyPlanBlock>) => {
    setDraftBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...patch } : b))
    );
  };

  const removeDraftBlock = (blockId: string) => {
    setDraftBlocks((prev) => prev.filter((b) => b.id !== blockId));
  };

  const handleSaveSchedule = async () => {
    if (draftBlocks.length === 0) return;
    setSaving(true);
    try {
      await saveStudySchedule({
        title: planTitle.trim() || "Revision Schedule",
        examId: selectedExamId || undefined,
        examDate,
        dailyHours: Math.max(0.5, Number(dailyHours) || 3),
        blocks: draftBlocks,
      });
      setDraftBlocks([]);
    } finally {
      setSaving(false);
    }
  };

  const toggleSavedBlockDone = async (scheduleId: string, blockId: string) => {
    const sched = studySchedules.find((s) => s.id === scheduleId);
    if (!sched) return;
    const nextBlocks = sched.blocks.map((b) =>
      b.id === blockId ? { ...b, completed: !b.completed } : b
    );
    await updateStudyScheduleBlocks(scheduleId, nextBlocks);
  };

  const pushBlockToCalendar = async (block: StudyPlanBlock) => {
    await addEvent({
      title: `Study: ${block.topicTitle}`,
      date: block.date,
      startTime: "18:00",
      endTime: "19:00",
      time: `${block.durationMinutes}m revision`,
      category: "Study Session",
      location: block.subjectName,
      notes: `Priority: ${block.priority}`,
    });
  };

  const totalSavedBlocks = studySchedules.reduce((acc, s) => acc + s.blocks.length, 0);
  const completedSavedBlocks = studySchedules.reduce(
    (acc, s) => acc + s.blocks.filter((b) => b.completed).length,
    0
  );

  return (
    <div className="space-y-6">
      {!embedded ? (
        <PageHeader
          title="Smart Study Planner"
          description="Generate realistic daily revision schedules weighted by topic difficulty, preparation progress, and weak chapters."
        />
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Saved Schedules"
          value={studySchedules.length}
          hint="Persisted study plans"
          icon={<Layers className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Topic Pool"
          value={gatheredTopics.length}
          hint="Syllabus + custom topics"
          icon={<Sparkles className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Weak Topics"
          value={gatheredTopics.filter((t) => t.isWeak).length}
          hint="Prioritized 1.35x weight"
          icon={<Clock className="h-4 w-4" />}
          accent="warning"
        />
        <StatCard
          label="Blocks Completed"
          value={`${completedSavedBlocks}/${totalSavedBlocks}`}
          hint="Across saved schedules"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CONFIGURATION PANEL */}
        <Card className="space-y-5 p-5 lg:col-span-5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Planner Configuration
            </h2>
            <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
              Choose an examination, syllabus subjects, and available daily study hours.
            </p>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Link Examination (Optional)
              </label>
              <select
                value={selectedExamId}
                onChange={(e) => handleSelectExam(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Custom Study Plan</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.subject} ({ex.dateLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Schedule Title
              </label>
              <input
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Exam / Target Date
                </label>
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Daily Hours
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={14}
                  step={0.5}
                  value={dailyHours}
                  onChange={(e) => setDailyHours(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {subjects.length > 0 ? (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Include Subjects ({selectedSubjectIds.length || "All"})
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {subjects.map((sub) => {
                    const active = selectedSubjectIds.includes(sub.id);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => toggleSubjectSelection(sub.id)}
                        className={`rounded-[var(--sos-radius-sm)] border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                          active
                            ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                            : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)]"
                        }`}
                      >
                        {sub.code} · {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Add custom topic */}
          <form
            onSubmit={handleAddCustomTopic}
            className="space-y-2.5 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3.5"
          >
            <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
              Add Custom Topic / Chapter
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={customSubName}
                onChange={(e) => setCustomSubName(e.target.value)}
                placeholder="Subject (e.g., DBMS)"
                className={INPUT_CLASS}
              />
              <input
                value={customTopicTitle}
                onChange={(e) => setCustomTopicTitle(e.target.value)}
                placeholder="Topic (e.g., B+ Trees)"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={customDiff}
                onChange={(e) => setCustomDiff(e.target.value as TopicDifficulty)}
                className={INPUT_CLASS}
              >
                <option value="Easy">Difficulty: Easy</option>
                <option value="Medium">Difficulty: Medium</option>
                <option value="Hard">Difficulty: Hard</option>
              </select>
              <select
                value={customStatus}
                onChange={(e) => setCustomStatus(e.target.value as TopicStatus)}
                className={INPUT_CLASS}
              >
                <option value="Not Started">Not Started</option>
                <option value="Learning">Learning</option>
                <option value="Revised">Revised</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-[var(--sos-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={customWeak}
                  onChange={(e) => setCustomWeak(e.target.checked)}
                />
                Mark as weak topic
              </label>
              <Button type="submit" size="sm" variant="secondary">
                <Plus className="h-3.5 w-3.5" />
                Add Topic
              </Button>
            </div>
          </form>

          {customTopics.length > 0 ? (
            <div className="space-y-1.5">
              {customTopics.map((ct, idx) => (
                <div
                  key={`${ct.topicTitle}-${idx}`}
                  className="flex items-center justify-between rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-1.5 text-xs"
                >
                  <span className="truncate text-[var(--sos-text-primary)]">
                    {ct.subjectName}: {ct.topicTitle} ({ct.difficulty})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomTopics((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <Button variant="primary" size="md" className="w-full" onClick={handleGenerate}>
            <Sparkles className="h-4 w-4" />
            Generate Revision Schedule
          </Button>
        </Card>

        {/* GENERATED DRAFT & EDITING */}
        <Card className="flex flex-col p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                Generated Draft Schedule
              </h2>
              <p className="text-xs text-[var(--sos-text-secondary)]">
                Edit durations, dates, or priorities before saving to your workspace.
              </p>
            </div>
            {draftBlocks.length > 0 ? (
              <Button
                variant="primary"
                size="sm"
                disabled={saving}
                onClick={() => void handleSaveSchedule()}
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : `Save Schedule (${draftBlocks.length})`}
              </Button>
            ) : null}
          </div>

          {draftBlocks.length > 0 ? (
            <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {draftBlocks.map((block) => (
                <div
                  key={block.id}
                  className="grid grid-cols-1 gap-2 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-3">
                    <input
                      type="date"
                      value={block.date}
                      onChange={(e) => updateDraftBlock(block.id, { date: e.target.value })}
                      className="w-full rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <input
                      value={block.topicTitle}
                      onChange={(e) =>
                        updateDraftBlock(block.id, { topicTitle: e.target.value })
                      }
                      className="w-full rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2 py-1 text-xs font-medium text-[var(--sos-text-primary)]"
                    />
                    <p className="mt-0.5 text-[10px] text-[var(--sos-text-muted)]">
                      {block.subjectName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 sm:col-span-3">
                    <input
                      type="number"
                      min={15}
                      max={360}
                      step={15}
                      value={block.durationMinutes}
                      onChange={(e) =>
                        updateDraftBlock(block.id, {
                          durationMinutes: Math.max(15, Number(e.target.value) || 45),
                        })
                      }
                      className="w-16 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                    />
                    <span className="text-[11px] text-[var(--sos-text-muted)]">m</span>
                    <select
                      value={block.priority}
                      onChange={(e) =>
                        updateDraftBlock(block.id, {
                          priority: e.target.value as StudyPlanBlock["priority"],
                        })
                      }
                      className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-1.5 py-1 text-[11px] text-[var(--sos-text-primary)]"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeDraftBlock(block.id)}
                      aria-label="Remove block"
                      className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="Ready to build your study schedule"
              description="Configure your exam date, daily study hours, and syllabus topics on the left, then click Generate."
            />
          )}
        </Card>
      </div>

      {/* SAVED STUDY SCHEDULES */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
          Saved Study Schedules ({studySchedules.length})
        </h2>

        {studySchedules.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {studySchedules.map((sched) => {
              const done = sched.blocks.filter((b) => b.completed).length;
              return (
                <Card key={sched.id} className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                        {sched.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
                        Target: {sched.examDate} · {sched.dailyHours}h/day · {done}/
                        {sched.blocks.length} completed
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteStudySchedule(sched.id)}
                      aria-label={`Delete ${sched.title}`}
                      className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {sched.blocks.map((block) => (
                      <div
                        key={block.id}
                        className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => void toggleSavedBlockDone(sched.id, block.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                              block.completed
                                ? "border-[var(--sos-status-success)] bg-[var(--sos-status-success-muted)] text-[var(--sos-status-success)]"
                                : "border-[var(--sos-border-strong)]"
                            }`}
                          >
                            {block.completed ? "✓" : ""}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-medium ${
                                block.completed
                                  ? "text-[var(--sos-text-muted)] line-through"
                                  : "text-[var(--sos-text-primary)]"
                              }`}
                            >
                              {block.topicTitle}
                            </p>
                            <p className="text-[10px] text-[var(--sos-text-muted)]">
                              {block.date} · {block.subjectName} · {block.durationMinutes}m
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Badge variant={PRIORITY_BADGE[block.priority]}>
                            {block.priority}
                          </Badge>
                          <button
                            type="button"
                            title="Add to Unified Calendar"
                            onClick={() => void pushBlockToCalendar(block)}
                            className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-accent-cyan)] cursor-pointer"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-6 text-center text-xs text-[var(--sos-text-muted)]">
            No saved study schedules yet. Generate a revision plan above to save it.
          </Card>
        )}
      </div>
    </div>
  );
}
