"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  ExternalLink,
  FileUp,
  GraduationCap,
  HelpCircle,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from "lucide-react";
import { StudyPlannerView } from "@/components/pages/study-planner-view";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import type { TimetableExtractionResult } from "@/lib/timetable-parser";
import type { ExamItem, TopicDifficulty, TopicStatus } from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

const TOPIC_STATUS_WEIGHT: Record<TopicStatus, number> = {
  "Not Started": 0,
  Learning: 0.4,
  Revised: 0.75,
  Completed: 1,
};

export function ExaminationsView() {
  const {
    exams,
    subjects,
    syllabusTopics,
    addExam,
    updateExamProgress,
    updateExamMeta,
    uploadExamPaper,
    deleteExam,
    addSyllabusTopic,
    updateSyllabusTopicMeta,
    deleteSyllabusTopic,
    showToast,
  } = useWorkspace();

  const [activeMainTab, setActiveMainTab] = useState<"centre" | "planner">("centre");
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"syllabus" | "questions" | "papers" | "mocks">("syllabus");

  // Create / Edit Exam modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [subject, setSubject] = useState("");
  const [code, setCode] = useState("");
  const [examDate, setExamDate] = useState("");
  const [room, setRoom] = useState("");
  const [syllabusNotes, setSyllabusNotes] = useState("");

  // Syllabus unit add
  const [topicTitle, setTopicTitle] = useState("");
  const [unitNumber, setUnitNumber] = useState("1");
  const [topicDifficulty, setTopicDifficulty] = useState<TopicDifficulty>("Medium");

  // Important questions, revision dates, mock tests, PYQ upload
  const [newQuestion, setNewQuestion] = useState("");
  const [newRevisionDate, setNewRevisionDate] = useState("");
  const [mockTitle, setMockTitle] = useState("");
  const [mockScore, setMockScore] = useState("40");
  const [mockMaxScore, setMockMaxScore] = useState("50");
  const [mockDate, setMockDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paperYear, setPaperYear] = useState("2025 Mid-Sem");
  const pyqInputRef = useRef<HTMLInputElement>(null);

  // Upload Exam Timetable Modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pastedExamSchedule, setPastedExamSchedule] = useState("");
  const [extractingExams, setExtractingExams] = useState(false);
  const [extractExamError, setExtractExamError] = useState<string | null>(null);
  const [extractedExams, setExtractedExams] = useState<TimetableExtractionResult | null>(null);
  const [selectedExamEventIds, setSelectedExamEventIds] = useState<string[]>([]);
  const [importingExams, setImportingExams] = useState(false);
  const examFileInputRef = useRef<HTMLInputElement>(null);

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) ?? exams[0] ?? null,
    [exams, selectedExamId]
  );

  const selectedSubject = useMemo(() => {
    if (!selectedExam) return null;
    if (selectedExam.subjectId) {
      return subjects.find((s) => s.id === selectedExam.subjectId) ?? null;
    }
    return (
      subjects.find(
        (s) => s.name.toLowerCase() === selectedExam.subject.toLowerCase()
      ) ?? null
    );
  }, [selectedExam, subjects]);

  const linkedTopics = useMemo(() => {
    if (!selectedSubject) return [];
    return syllabusTopics
      .filter((t) => t.subjectId === selectedSubject.id)
      .sort((a, b) => a.unitNumber - b.unitNumber);
  }, [syllabusTopics, selectedSubject]);

  const computedPrepPercent = useMemo(() => {
    if (!selectedExam) return 0;
    if (linkedTopics.length === 0) return selectedExam.progress;
    const sum = linkedTopics.reduce(
      (acc, t) => acc + TOPIC_STATUS_WEIGHT[t.topicStatus],
      0
    );
    return Math.round((sum / linkedTopics.length) * 100);
  }, [selectedExam, linkedTopics]);

  const weakTopicCount = useMemo(
    () => syllabusTopics.filter((t) => t.isWeak).length,
    [syllabusTopics]
  );

  const avgPrep = useMemo(() => {
    if (exams.length === 0) return 0;
    return Math.round(exams.reduce((acc, e) => acc + e.progress, 0) / exams.length);
  }, [exams]);

  const openCreateModal = () => {
    setEditingExam(null);
    const first = subjects[0];
    setSubjectId(first?.id ?? "");
    setSubject(first?.name ?? "");
    setCode(first?.code ?? "");
    setExamDate("");
    setRoom("");
    setSyllabusNotes("");
    setModalOpen(true);
  };

  const openEditModal = (exam: ExamItem) => {
    setEditingExam(exam);
    setSubjectId(exam.subjectId ?? "");
    setSubject(exam.subject);
    setCode(exam.code);
    setExamDate(exam.examDateIso ?? "");
    setRoom(exam.room);
    setSyllabusNotes(exam.syllabusNotes ?? "");
    setModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !examDate) return;
    if (editingExam) {
      await updateExamMeta(editingExam.id, {
        subject: subject.trim(),
        code: code.trim() || "EXAM",
        examDateIso: examDate,
        room: room.trim() || "TBA",
        syllabusNotes: syllabusNotes.trim() || undefined,
      });
    } else {
      await addExam({
        subjectId: subjectId || undefined,
        subject: subject.trim(),
        code: code.trim() || "EXAM",
        examDate,
        room: room.trim() || "TBA",
        syllabusNotes: syllabusNotes.trim() || undefined,
      });
    }
    setModalOpen(false);
  };

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject || !topicTitle.trim()) return;
    await addSyllabusTopic({
      subjectId: selectedSubject.id,
      title: topicTitle.trim(),
      unitNumber: Math.max(1, Number(unitNumber) || 1),
      difficulty: topicDifficulty,
    });
    setTopicTitle("");
  };

  const handleSyncPrepFromTopics = async () => {
    if (!selectedExam || linkedTopics.length === 0) return;
    await updateExamProgress(selectedExam.id, computedPrepPercent);
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !newQuestion.trim()) return;
    await updateExamMeta(selectedExam.id, {
      importantQuestions: [...selectedExam.importantQuestions, newQuestion.trim()],
    });
    setNewQuestion("");
  };

  const handleAddRevisionDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !newRevisionDate) return;
    if (selectedExam.revisionDates.includes(newRevisionDate)) return;
    await updateExamMeta(selectedExam.id, {
      revisionDates: [...selectedExam.revisionDates, newRevisionDate].sort(),
    });
    setNewRevisionDate("");
  };

  const handleAddMockTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam || !mockTitle.trim()) return;
    const score = Math.max(0, Number(mockScore) || 0);
    const maxScore = Math.max(1, Number(mockMaxScore) || 100);
    await updateExamMeta(selectedExam.id, {
      mockTests: [
        ...selectedExam.mockTests,
        {
          id: `mock-${Date.now()}`,
          title: mockTitle.trim(),
          date: mockDate,
          score,
          maxScore,
        },
      ],
    });
    setMockTitle("");
  };

  const handleUploadPyq = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedExam) return;
    await uploadExamPaper(selectedExam.id, file, paperYear.trim() || "PYQ");
    e.target.value = "";
  };

  const runExamExtraction = async (file?: File) => {
    setExtractExamError(null);
    setExtractingExams(true);
    try {
      const fd = new FormData();
      if (file) {
        fd.append("file", file);
      } else if (pastedExamSchedule.trim()) {
        fd.append("text", pastedExamSchedule.trim());
      } else {
        setExtractExamError("Upload an exam timetable file or paste exam schedule text first.");
        return;
      }

      const res = await fetch("/api/timetable/extract", { method: "POST", body: fd });
      const data = (await res.json()) as TimetableExtractionResult & { error?: string };
      if (!res.ok) {
        setExtractExamError(data.error ?? "Failed to extract exam dates.");
        return;
      }
      setExtractedExams(data);
      setSelectedExamEventIds(data.datedEvents.map((ev) => ev.id));
    } catch {
      setExtractExamError("Network error while extracting exam timetable.");
    } finally {
      setExtractingExams(false);
    }
  };

  const handleImportExtractedExams = async () => {
    if (!extractedExams) return;
    setImportingExams(true);
    try {
      let added = 0;
      for (const ev of extractedExams.datedEvents) {
        if (!selectedExamEventIds.includes(ev.id)) continue;
        const matchedSub = subjects.find(
          (s) =>
            ev.title.toLowerCase().includes(s.name.toLowerCase()) ||
            (s.code !== "COURSE" && ev.title.toLowerCase().includes(s.code.toLowerCase()))
        );
        await addExam({
          subjectId: matchedSub?.id,
          subject: ev.title,
          code: matchedSub?.code ?? "EXAM",
          examDate: ev.dateIso,
          room: ev.location || "Hall TBA",
          syllabusNotes: `${ev.startTime24} – ${ev.endTime24}`,
        });
        added += 1;
      }
      showToast(
        "Exam timetable imported",
        `${added} exam(s) added. Automatic notifications start 1 week ahead of each exam.`,
        "success"
      );
      setUploadOpen(false);
      setExtractedExams(null);
      setPastedExamSchedule("");
    } finally {
      setImportingExams(false);
    }
  };

  const upcomingWeekExams = useMemo(
    () => exams.filter((e) => e.daysLeft >= 0 && e.daysLeft <= 7),
    [exams]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Centre"
        description="Track exam countdowns, chapter-level syllabus mastery, weak topics, PYQs, mock tests, and automatic 1-week alerts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setExtractExamError(null);
                setUploadOpen(true);
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Exam Timetable
            </Button>
            <Link href="/study-planner">
              <Button variant="secondary" size="sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Open Full Study Planner
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Schedule Exam
            </Button>
          </div>
        }
      />

      {upcomingWeekExams.length > 0 ? (
        <div className="flex items-start gap-3 rounded-[var(--sos-radius-lg)] border border-[rgba(139,124,255,0.35)] bg-[rgba(139,124,255,0.12)] px-4 py-3 text-xs text-[#DFD9FF]">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sos-accent-purple)]" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-[var(--sos-text-primary)]">
              1-Week Exam Notifications Active ({upcomingWeekExams.length})
            </p>
            <p className="text-[var(--sos-text-secondary)]">
              {upcomingWeekExams
                .map((ex) => `${ex.subject} (${ex.daysLeft === 0 ? "Today" : `${ex.daysLeft}d left`})`)
                .join(" · ")}
            </p>
          </div>
        </div>
      ) : null}

      <Tabs
        value={activeMainTab}
        onChange={setActiveMainTab}
        options={[
          { id: "centre", label: "Exam & Syllabus Centre", count: exams.length },
          { id: "planner", label: "Smart Study Planner" },
        ]}
      />

      {activeMainTab === "planner" ? (
        <StudyPlannerView embedded />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Scheduled Exams"
              value={exams.length}
              hint="Active semester timeline"
              icon={<GraduationCap className="h-4 w-4" />}
              accent="purple"
            />
            <StatCard
              label="Avg Preparation"
              value={`${avgPrep}%`}
              hint="Across scheduled exams"
              icon={<Target className="h-4 w-4" />}
              accent="cyan"
            />
            <StatCard
              label="Syllabus Chapters"
              value={syllabusTopics.length}
              hint="Units tracked"
              icon={<BookOpen className="h-4 w-4" />}
              accent="success"
            />
            <StatCard
              label="Weak Topics"
              value={weakTopicCount}
              hint={weakTopicCount > 0 ? "Needs targeted revision" : "No weak gaps flagged"}
              icon={<AlertTriangle className="h-4 w-4" />}
              accent={weakTopicCount > 0 ? "warning" : "success"}
            />
          </div>

          {exams.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* LEFT: EXAM LIST */}
              <div className="space-y-3 lg:col-span-5">
                {exams.map((exam) => {
                  const isSelected = selectedExam?.id === exam.id;
                  return (
                    <Card
                      key={exam.id}
                      interactive
                      className={`p-4 transition-colors ${
                        isSelected
                          ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/15"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedExamId(exam.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={exam.accent}>{exam.code}</Badge>
                            <Badge variant="outline">{exam.dateLabel}</Badge>
                          </div>
                          <h3 className="mt-2 text-sm font-semibold text-[var(--sos-text-primary)]">
                            {exam.subject}
                          </h3>
                          <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
                            Hall: {exam.room}
                            {exam.examDateIso ? ` · ${exam.examDateIso}` : ""}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(exam)}
                            aria-label={`Edit ${exam.subject}`}
                            className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteExam(exam.id)}
                            aria-label={`Delete ${exam.subject}`}
                            className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--sos-text-secondary)]">Preparation</span>
                          <span className="font-mono font-semibold text-[var(--sos-text-primary)]">
                            {exam.progress}%
                          </span>
                        </div>
                        <ProgressBar value={exam.progress} accent={exam.accent} />
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* RIGHT: SELECTED EXAM WORKBENCH */}
              {selectedExam ? (
                <Card className="space-y-5 p-5 lg:col-span-7">
                  <div className="flex flex-col gap-3 border-b border-[var(--sos-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={selectedExam.accent}>{selectedExam.code}</Badge>
                        <Badge variant="outline">{selectedExam.dateLabel}</Badge>
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-[var(--sos-text-primary)]">
                        {selectedExam.subject}
                      </h2>
                      {selectedExam.syllabusNotes ? (
                        <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                          {selectedExam.syllabusNotes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void updateExamProgress(selectedExam.id, selectedExam.progress - 10)
                        }
                      >
                        -10%
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          void updateExamProgress(selectedExam.id, selectedExam.progress + 10)
                        }
                      >
                        +10% Revised
                      </Button>
                    </div>
                  </div>

                  {/* Revision dates strip */}
                  <div className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-[var(--sos-text-primary)]">
                        <Calendar className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" />
                        Scheduled Revision Dates
                      </div>
                      <form onSubmit={handleAddRevisionDate} className="flex items-center gap-2">
                        <input
                          type="date"
                          value={newRevisionDate}
                          onChange={(e) => setNewRevisionDate(e.target.value)}
                          className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Schedule
                        </Button>
                      </form>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {selectedExam.revisionDates.length > 0 ? (
                        selectedExam.revisionDates.map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2.5 py-1 text-[11px] text-[var(--sos-text-secondary)]"
                          >
                            {d}
                            <button
                              type="button"
                              onClick={() =>
                                void updateExamMeta(selectedExam.id, {
                                  revisionDates: selectedExam.revisionDates.filter((x) => x !== d),
                                })
                              }
                              className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[var(--sos-text-muted)]">
                          No standalone revision dates pinned yet.
                        </span>
                      )}
                    </div>
                  </div>

                  <Tabs
                    value={detailTab}
                    onChange={setDetailTab}
                    options={[
                      { id: "syllabus", label: "Syllabus Units", count: linkedTopics.length },
                      {
                        id: "questions",
                        label: "Important Questions",
                        count: selectedExam.importantQuestions.length,
                      },
                      {
                        id: "papers",
                        label: "PYQ Papers",
                        count: selectedExam.previousPapers.length,
                      },
                      {
                        id: "mocks",
                        label: "Mock Tests",
                        count: selectedExam.mockTests.length,
                      },
                    ]}
                  />

                  {/* SUB-TAB: SYLLABUS */}
                  {detailTab === "syllabus" ? (
                    <div className="space-y-4">
                      {selectedSubject ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs">
                            <span>
                              Linked Subject: <strong>{selectedSubject.name}</strong> · Auto Prep:{" "}
                              <strong className="text-[var(--sos-accent-cyan)]">
                                {computedPrepPercent}%
                              </strong>
                            </span>
                            {linkedTopics.length > 0 ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => void handleSyncPrepFromTopics()}
                              >
                                Sync Exam % ({computedPrepPercent}%)
                              </Button>
                            ) : null}
                          </div>

                          <form onSubmit={handleAddTopic} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                            <input
                              type="number"
                              min={1}
                              max={20}
                              value={unitNumber}
                              onChange={(e) => setUnitNumber(e.target.value)}
                              placeholder="Unit"
                              className={`${INPUT_CLASS} sm:col-span-2`}
                            />
                            <input
                              value={topicTitle}
                              onChange={(e) => setTopicTitle(e.target.value)}
                              placeholder="Chapter / Topic title..."
                              className={`${INPUT_CLASS} sm:col-span-6`}
                            />
                            <select
                              value={topicDifficulty}
                              onChange={(e) => setTopicDifficulty(e.target.value as TopicDifficulty)}
                              className={`${INPUT_CLASS} sm:col-span-2`}
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>
                            <Button type="submit" size="sm" variant="primary" className="sm:col-span-2">
                              Add Unit
                            </Button>
                          </form>

                          <div className="space-y-2">
                            {linkedTopics.length > 0 ? (
                              linkedTopics.map((topic) => (
                                <div
                                  key={topic.id}
                                  className="flex flex-col gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <Badge variant="outline">Unit {topic.unitNumber}</Badge>
                                      <span className="text-xs font-semibold text-[var(--sos-text-primary)]">
                                        {topic.title}
                                      </span>
                                      <Badge
                                        variant={
                                          topic.difficulty === "Hard"
                                            ? "danger"
                                            : topic.difficulty === "Medium"
                                            ? "warning"
                                            : "cyan"
                                        }
                                      >
                                        {topic.difficulty}
                                      </Badge>
                                      {topic.isWeak ? <Badge variant="danger">Weak</Badge> : null}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <select
                                      aria-label={`Topic status for ${topic.title}`}
                                      value={topic.topicStatus}
                                      onChange={(e) =>
                                        void updateSyllabusTopicMeta(topic.id, {
                                          topicStatus: e.target.value as TopicStatus,
                                        })
                                      }
                                      className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                                    >
                                      <option value="Not Started">Not Started</option>
                                      <option value="Learning">Learning</option>
                                      <option value="Revised">Revised</option>
                                      <option value="Completed">Completed</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void updateSyllabusTopicMeta(topic.id, {
                                          isWeak: !topic.isWeak,
                                        })
                                      }
                                      className={`rounded border px-2 py-1 text-[11px] cursor-pointer ${
                                        topic.isWeak
                                          ? "border-[var(--sos-status-warning)] bg-[var(--sos-status-warning-muted)] text-[var(--sos-status-warning)]"
                                          : "border-[var(--sos-border)] text-[var(--sos-text-muted)]"
                                      }`}
                                    >
                                      {topic.isWeak ? "Weak Topic" : "Flag Weak"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void deleteSyllabusTopic(topic.id)}
                                      aria-label={`Delete ${topic.title}`}
                                      className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            ) : (
                              <p className="py-4 text-center text-xs text-[var(--sos-text-muted)]">
                                No syllabus chapters added for {selectedSubject.name} yet.
                              </p>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] p-5 text-center text-xs text-[var(--sos-text-muted)]">
                          Create or link a matching subject in{" "}
                          <Link href="/subjects" className="text-[var(--sos-accent-cyan)] underline">
                            My Subjects
                          </Link>{" "}
                          to unlock unit-by-unit syllabus tracking.
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* SUB-TAB: IMPORTANT QUESTIONS */}
                  {detailTab === "questions" ? (
                    <div className="space-y-3">
                      <form onSubmit={handleAddQuestion} className="flex gap-2">
                        <input
                          value={newQuestion}
                          onChange={(e) => setNewQuestion(e.target.value)}
                          placeholder="Add high-yield question or theorem..."
                          className={INPUT_CLASS}
                        />
                        <Button type="submit" size="sm" variant="primary">
                          Add
                        </Button>
                      </form>
                      <div className="space-y-2">
                        {selectedExam.importantQuestions.length > 0 ? (
                          selectedExam.importantQuestions.map((q, idx) => (
                            <div
                              key={`${q}-${idx}`}
                              className="flex items-start justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 text-xs text-[var(--sos-text-primary)]"
                            >
                              <div className="flex items-start gap-2">
                                <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-purple)]" />
                                <span>{q}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateExamMeta(selectedExam.id, {
                                    importantQuestions: selectedExam.importantQuestions.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })
                                }
                                className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))
                        ) : (
                          <p className="py-4 text-center text-xs text-[var(--sos-text-muted)]">
                            No important questions recorded yet.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* SUB-TAB: PYQ PAPERS */}
                  {detailTab === "papers" ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={paperYear}
                          onChange={(e) => setPaperYear(e.target.value)}
                          placeholder="Exam Paper Label (e.g., 2024 End-Sem)"
                          className="flex-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-1.5 text-xs text-[var(--sos-text-primary)]"
                        />
                        <input
                          ref={pyqInputRef}
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt"
                          className="hidden"
                          onChange={(e) => void handleUploadPyq(e)}
                        />
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => pyqInputRef.current?.click()}
                        >
                          <FileUp className="h-3.5 w-3.5" />
                          Upload PYQ
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {selectedExam.previousPapers.length > 0 ? (
                          selectedExam.previousPapers.map((paper) => (
                            <div
                              key={paper.id}
                              className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[var(--sos-text-primary)]">
                                  {paper.title}
                                </p>
                                <p className="text-[11px] text-[var(--sos-text-muted)]">
                                  {paper.year}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <a
                                  href={paper.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[var(--sos-accent-cyan)] hover:underline"
                                >
                                  Open
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateExamMeta(selectedExam.id, {
                                      previousPapers: selectedExam.previousPapers.filter(
                                        (p) => p.id !== paper.id
                                      ),
                                    })
                                  }
                                  className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="py-4 text-center text-xs text-[var(--sos-text-muted)]">
                            No previous-year question papers uploaded yet.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* SUB-TAB: MOCK TESTS */}
                  {detailTab === "mocks" ? (
                    <div className="space-y-3">
                      <form onSubmit={handleAddMockTest} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <input
                          value={mockTitle}
                          onChange={(e) => setMockTitle(e.target.value)}
                          placeholder="Mock Test Name"
                          className={`${INPUT_CLASS} sm:col-span-5`}
                        />
                        <input
                          type="date"
                          value={mockDate}
                          onChange={(e) => setMockDate(e.target.value)}
                          className={`${INPUT_CLASS} sm:col-span-3`}
                        />
                        <input
                          type="number"
                          min={0}
                          value={mockScore}
                          onChange={(e) => setMockScore(e.target.value)}
                          placeholder="Score"
                          className={`${INPUT_CLASS} sm:col-span-1`}
                        />
                        <input
                          type="number"
                          min={1}
                          value={mockMaxScore}
                          onChange={(e) => setMockMaxScore(e.target.value)}
                          placeholder="Max"
                          className={`${INPUT_CLASS} sm:col-span-1`}
                        />
                        <Button type="submit" size="sm" variant="primary" className="sm:col-span-2">
                          Log
                        </Button>
                      </form>

                      <div className="space-y-2">
                        {selectedExam.mockTests.length > 0 ? (
                          selectedExam.mockTests.map((mt) => {
                            const pct = Math.round((mt.score / Math.max(1, mt.maxScore)) * 100);
                            return (
                              <div
                                key={mt.id}
                                className="flex items-center justify-between rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 text-xs"
                              >
                                <div>
                                  <p className="font-medium text-[var(--sos-text-primary)]">
                                    {mt.title}
                                  </p>
                                  <p className="text-[11px] text-[var(--sos-text-muted)]">{mt.date}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant={pct >= 75 ? "success" : pct >= 50 ? "warning" : "danger"}>
                                    {mt.score}/{mt.maxScore} ({pct}%)
                                  </Badge>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateExamMeta(selectedExam.id, {
                                        mockTests: selectedExam.mockTests.filter(
                                          (x) => x.id !== mt.id
                                        ),
                                      })
                                    }
                                    className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <p className="py-4 text-center text-xs text-[var(--sos-text-muted)]">
                            No mock test attempts logged yet.
                          </p>
                        )}
                      </div>
                    </div>
                  ) : null}
                </Card>
              ) : null}
            </div>
          ) : (
            <EmptyState
              icon={<GraduationCap className="h-5 w-5" />}
              title="No examinations scheduled"
              description="Schedule your upcoming mid-sem or final exams to unlock syllabus tracking, mock tests, and PYQ storage."
              action={
                <Button variant="primary" size="sm" onClick={openCreateModal}>
                  <Plus className="h-3.5 w-3.5" />
                  Schedule Exam
                </Button>
              }
            />
          )}
        </>
      )}

      {/* CREATE / EDIT EXAM MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? "Edit Examination" : "Schedule Examination"}
        description="Link to a subject to enable chapter tracking and Smart Study Planner synchronization."
      >
        <form onSubmit={handleSaveExam} className="space-y-3.5 p-6">
          {!editingExam && subjects.length > 0 ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Select Subject (Optional)
              </label>
              <select
                value={subjectId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSubjectId(id);
                  const found = subjects.find((s) => s.id === id);
                  if (found) {
                    setSubject(found.name);
                    setCode(found.code);
                  }
                }}
                className={INPUT_CLASS}
              >
                <option value="">Custom Subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Subject Name
            </label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Database Management Systems"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Course Code
              </label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., CS208"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Exam Date
              </label>
              <input
                required
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Exam Hall / Room
            </label>
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g., Main Hall A"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Syllabus Scope / Notes
            </label>
            <textarea
              rows={2}
              value={syllabusNotes}
              onChange={(e) => setSyllabusNotes(e.target.value)}
              placeholder="Units 1–4, closed book..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-4">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingExam ? "Save Changes" : "Save Exam"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Upload Exam Timetable Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Examination Timetable"
        description="Upload your exam routine PDF, image, DOCX, or paste dates. Exam dates are extracted automatically and trigger notifications 1 week ahead."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 p-6 text-xs">
          <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)]/60 p-4">
            <input
              ref={examFileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.csv,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void runExamExtraction(file);
                e.target.value = "";
              }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-[var(--sos-text-primary)]">
                  Upload Exam Date Sheet (PDF / Image / DOCX)
                </p>
                <p className="mt-0.5 text-[var(--sos-text-muted)]">
                  Extracts subject names, exam dates, timings, and exam halls.
                </p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={extractingExams}
                onClick={() => examFileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                {extractingExams ? "Extracting..." : "Choose File"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-medium text-[var(--sos-text-secondary)]">
              Or paste exam schedule text
            </label>
            <textarea
              rows={3}
              value={pastedExamSchedule}
              onChange={(e) => setPastedExamSchedule(e.target.value)}
              placeholder="e.g., 2026-12-28 10:00-13:00 CS301 Data Structures End-Sem Exam Hall A"
              className={INPUT_CLASS}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={extractingExams || !pastedExamSchedule.trim()}
                onClick={() => void runExamExtraction()}
              >
                {extractingExams ? "Extracting..." : "Extract Exam Dates"}
              </Button>
            </div>
          </div>

          {extractExamError ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-[#FAD1D5]">
              {extractExamError}
            </div>
          ) : null}

          {extractedExams ? (
            <div className="space-y-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold text-[var(--sos-text-primary)]">
                  Detected Exam Dates ({extractedExams.datedEvents.length})
                </p>
                <Badge variant="purple">1-Week Alerts Enabled</Badge>
              </div>
              {extractedExams.datedEvents.length > 0 ? (
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {extractedExams.datedEvents.map((ev) => {
                    const checked = selectedExamEventIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedExamEventIds((prev) =>
                                e.target.checked
                                  ? [...prev, ev.id]
                                  : prev.filter((id) => id !== ev.id)
                              )
                            }
                          />
                          <div>
                            <p className="font-medium text-[var(--sos-text-primary)]">{ev.title}</p>
                            <p className="text-[11px] text-[var(--sos-text-muted)]">
                              {ev.dateIso} · {ev.startTime24}–{ev.endTime24} · {ev.location}
                            </p>
                          </div>
                        </div>
                        <Badge variant="cyan">{ev.category}</Badge>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[var(--sos-text-muted)]">
                  No specific dated exam entries were detected. Try pasting the exam dates directly (YYYY-MM-DD Subject).
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={() => setUploadOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={importingExams || selectedExamEventIds.length === 0}
                  onClick={() => void handleImportExtractedExams()}
                >
                  {importingExams
                    ? "Importing..."
                    : `Add ${selectedExamEventIds.length} Exam(s) & Enable Alerts`}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
