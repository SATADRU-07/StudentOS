"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  GraduationCap,
  Pencil,
  Plus,
  Settings2,
  Trash2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";
import {
  calculateCgpa,
  calculateMarksPercentage,
  percentageToGrade,
} from "@/lib/academics";
import type { GradingScale, MarkCategory } from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

interface ExamColumnConfig {
  id: string;
  label: string;
  category: MarkCategory;
  defaultMax: string;
  weight: number;
}

const DEFAULT_EXAM_COLUMNS: ExamColumnConfig[] = [
  { id: "ia-internal", label: "IA Internal", category: "IA Internal", defaultMax: "20", weight: 15 },
  { id: "ia-1", label: "IA 1", category: "IA 1", defaultMax: "20", weight: 15 },
  { id: "ia-2", label: "IA 2", category: "IA 2", defaultMax: "20", weight: 15 },
  { id: "end-sem", label: "End Semester", category: "End Semester", defaultMax: "100", weight: 55 },
];

const EXAM_COLUMNS_STORAGE_KEY = "studentos_performance_exam_columns_v1";

export function PerformanceView() {
  const {
    subjects,
    marks,
    addMark,
    deleteMark,
    semesterGrades,
    addSemesterGrade,
    deleteSemesterGrade,
    gradingRules,
    updateGradingRules,
    academicDetails,
  } = useWorkspace();

  const mounted = useMounted();
  const [tab, setTab] = useState<"overview" | "marks" | "calculator" | "rules">(
    "overview"
  );
  const [categoryFilter, setCategoryFilter] = useState<"All" | MarkCategory>("All");

  // Semester Modal
  const [semModalOpen, setSemModalOpen] = useState(false);
  const [semName, setSemName] = useState("");
  const [sgpaInput, setSgpaInput] = useState("8.50");
  const [creditsInput, setCreditsInput] = useState("22");
  const [semStanding, setSemStanding] = useState("Completed");

  // Mark Modal
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [markSubjectId, setMarkSubjectId] = useState("");
  const [assessmentName, setAssessmentName] = useState("");
  const [markCategory, setMarkCategory] = useState<MarkCategory>("IA Internal");
  const [score, setScore] = useState("18");
  const [maxScore, setMaxScore] = useState("20");
  const [weight, setWeight] = useState("20");

  // Inline Subject IA & End-Sem draft scores keyed by `${subjectId}:${colId}`
  const [examColumns, setExamColumns] = useState<ExamColumnConfig[]>(() => {
    if (typeof window === "undefined") return DEFAULT_EXAM_COLUMNS;
    try {
      const raw = window.localStorage.getItem(EXAM_COLUMNS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ExamColumnConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore malformed storage
    }
    return DEFAULT_EXAM_COLUMNS;
  });
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(EXAM_COLUMNS_STORAGE_KEY, JSON.stringify(examColumns));
    }
  }, [examColumns]);

  const [editExamsOpen, setEditExamsOpen] = useState(false);
  const [newExamLabel, setNewExamLabel] = useState("");
  const [newExamMax, setNewExamMax] = useState("20");
  const [newExamWeight, setNewExamWeight] = useState("15");
  const [newExamCategory, setNewExamCategory] = useState<MarkCategory>("Internal Exam");

  const [iaDrafts, setIaDrafts] = useState<Record<string, { score: string; max: string }>>({});
  const [savingSubjectId, setSavingSubjectId] = useState<string | null>(null);

  // Grading Rules State
  const [scaleDraft, setScaleDraft] = useState<GradingScale>(gradingRules.scale);
  const [passingDraft, setPassingDraft] = useState(gradingRules.passingPercentage);

  // What-if SGPA/CGPA Calculator State
  const [simSgpa, setSimSgpa] = useState("9.00");
  const [simCredits, setSimCredits] = useState("22");

  const totalCredits = semesterGrades.reduce((s, r) => s + r.credits, 0);
  const cgpa = calculateCgpa(semesterGrades);

  // Compute subject-wise performance from marks
  const subjectPerformance = useMemo(() => {
    return subjects.map((sub) => {
      const subMarks = marks.filter((m) => m.subjectId === sub.id);
      const pct = calculateMarksPercentage(subMarks);
      const grade = percentageToGrade(
        pct,
        gradingRules.scale,
        gradingRules.passingPercentage
      );
      return {
        subjectId: sub.id,
        code: sub.code,
        name: sub.name,
        credits: sub.credits,
        entriesCount: subMarks.length,
        percentage: pct,
        letter: subMarks.length > 0 ? grade.letter : "—",
        points: subMarks.length > 0 ? grade.points : 0,
      };
    });
  }, [gradingRules.passingPercentage, gradingRules.scale, marks, subjects]);

  const gradedSubjects = subjectPerformance.filter((s) => s.entriesCount > 0);
  const estimatedCurrentSgpa = useMemo(() => {
    if (gradedSubjects.length === 0) return 0;
    const sumCredits = gradedSubjects.reduce((s, x) => s + x.credits, 0);
    if (sumCredits <= 0) return 0;
    const weighted = gradedSubjects.reduce((s, x) => s + x.points * x.credits, 0);
    return Number((weighted / sumCredits).toFixed(2));
  }, [gradedSubjects]);

  const projectedCgpa = useMemo(() => {
    const nextRow = {
      semester: "Projected",
      sgpa: Math.min(10, Math.max(0, Number(simSgpa) || 0)),
      credits: Math.max(0, Number(simCredits) || 0),
      standing: "Projected",
    };
    return calculateCgpa([...semesterGrades, nextRow]);
  }, [semesterGrades, simCredits, simSgpa]);

  const filteredMarks =
    categoryFilter === "All"
      ? marks
      : marks.filter((m) => m.category === categoryFilter);

  const handleAddSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!semName.trim()) return;
    await addSemesterGrade({
      semester: semName.trim(),
      sgpa: Math.min(10, Math.max(0, Number(sgpaInput) || 0)),
      credits: Math.max(0, Number(creditsInput) || 0),
      standing: semStanding,
    });
    setSemName("");
    setSemModalOpen(false);
  };

  const handleAddMark = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenId = markSubjectId || subjects[0]?.id;
    if (!chosenId || !assessmentName.trim()) return;
    const numScore = Math.max(0, Number(score) || 0);
    const numMax = Math.max(1, Number(maxScore) || 100);
    const numWeight = Math.min(100, Math.max(0, Number(weight) || 0));

    await addMark({
      subjectId: chosenId,
      assessmentName: assessmentName.trim(),
      category: markCategory,
      score: Math.min(numScore, numMax),
      maxScore: numMax,
      weight: numWeight,
      semesterName: academicDetails.semesterName || "Semester 1",
    });
    setAssessmentName("");
    setMarkModalOpen(false);
  };

  const findMarkForColumn = (subjectId: string, col: ExamColumnConfig) => {
    const labelKey = col.label.trim().toLowerCase();
    return (
      marks.find(
        (m) =>
          m.subjectId === subjectId &&
          m.assessmentName.trim().toLowerCase() === labelKey
      ) ??
      marks.find(
        (m) =>
          m.subjectId === subjectId &&
          m.category === col.category &&
          m.assessmentName.trim().toLowerCase() === col.category.toLowerCase()
      )
    );
  };

  const getSlotDraft = (subjectId: string, col: ExamColumnConfig) => {
    const key = `${subjectId}:${col.id}`;
    if (iaDrafts[key]) return iaDrafts[key];
    const existing = findMarkForColumn(subjectId, col);
    if (existing) {
      return { score: String(existing.score), max: String(existing.maxScore) };
    }
    return { score: "", max: col.defaultMax };
  };

  const setSlotDraft = (
    subjectId: string,
    col: ExamColumnConfig,
    field: "score" | "max",
    value: string
  ) => {
    const key = `${subjectId}:${col.id}`;
    const current = getSlotDraft(subjectId, col);
    setIaDrafts((prev) => ({
      ...prev,
      [key]: { ...current, [field]: value },
    }));
  };

  const handleSaveSubjectIaRow = async (subjectId: string) => {
    setSavingSubjectId(subjectId);
    try {
      for (const col of examColumns) {
        const draft = getSlotDraft(subjectId, col);
        const trimmed = draft.score.trim();
        if (trimmed === "") continue;
        const numScore = Math.max(0, Number(trimmed) || 0);
        const numMax = Math.max(1, Number(draft.max) || Number(col.defaultMax) || 20);
        const labelKey = col.label.trim().toLowerCase();
        const existing = marks.filter(
          (m) =>
            m.subjectId === subjectId &&
            (m.assessmentName.trim().toLowerCase() === labelKey ||
              (m.category === col.category &&
                m.assessmentName.trim().toLowerCase() === col.category.toLowerCase()))
        );
        for (const old of existing) {
          await deleteMark(old.id);
        }
        await addMark({
          subjectId,
          assessmentName: col.label.trim(),
          category: col.category,
          score: Math.min(numScore, numMax),
          maxScore: numMax,
          weight: col.weight,
          semesterName: academicDetails.semesterName || "Semester 1",
        });
      }
    } finally {
      setSavingSubjectId(null);
    }
  };

  const handleAddExamColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newExamLabel.trim();
    if (!clean) return;
    setExamColumns((prev) => [
      ...prev,
      {
        id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: clean,
        category: newExamCategory,
        defaultMax: String(Math.max(1, Number(newExamMax) || 20)),
        weight: Math.min(100, Math.max(0, Number(newExamWeight) || 15)),
      },
    ]);
    setNewExamLabel("");
    setNewExamMax("20");
    setNewExamWeight("15");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Performance"
        description="Track internal exams, assignment and practical marks, SGPA/CGPA calculations, and grading rules."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setMarkSubjectId(subjects[0]?.id ?? "");
                setMarkModalOpen(true);
              }}
              disabled={subjects.length === 0}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Marks
            </Button>
            <Button variant="primary" size="sm" onClick={() => setSemModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Semester GPA
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cumulative CGPA"
          value={semesterGrades.length > 0 ? cgpa.toFixed(2) : "—"}
          hint={`${semesterGrades.length} semesters recorded`}
          icon={<Award className="h-4 w-4" />}
        />
        <StatCard
          label={gradingRules.scale === "percentage" ? "Current Average" : "Estimated SGPA"}
          value={
            gradedSubjects.length > 0
              ? gradingRules.scale === "percentage"
                ? `${estimatedCurrentSgpa}%`
                : estimatedCurrentSgpa.toFixed(2)
              : "—"
          }
          hint={`From ${marks.length} assessment marks`}
          accent="cyan"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label="Total Credits Recorded"
          value={totalCredits}
          accent="purple"
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          label="Grading Scale"
          value={gradingRules.scale}
          hint={`Pass threshold ≥ ${gradingRules.passingPercentage}%`}
          accent="success"
          icon={<GraduationCap className="h-4 w-4" />}
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { id: "overview", label: "Overview & Charts" },
          { id: "marks", label: "Marks Ledger", count: marks.length },
          { id: "calculator", label: "SGPA / CGPA Calculator" },
          { id: "rules", label: "Grading Rules" },
        ]}
      />

      {tab === "overview" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Subject-wise Performance BarChart */}
            <Card className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-[var(--sos-text-primary)]">
                Subject-wise Marks Performance (%)
              </h2>
              {gradedSubjects.length > 0 ? (
                <div className="h-60 w-full">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={gradedSubjects}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke="rgba(255,255,255,0.06)"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="code"
                          tick={{ fill: "#929BAD", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: "#6C768A", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#151D2A",
                            borderColor: "rgba(255,255,255,0.12)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="percentage"
                          fill="#55C8E8"
                          radius={[6, 6, 2, 2]}
                          maxBarSize={36}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-60 w-full" />
                  )}
                </div>
              ) : (
                <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-10 text-center text-xs text-[var(--sos-text-secondary)]">
                  Record internal exams, assignments, or practical marks to visualize subject performance.
                </div>
              )}
            </Card>

            {/* Semester SGPA AreaChart */}
            <Card className="p-5">
              <h2 className="mb-4 text-sm font-semibold text-[var(--sos-text-primary)]">
                Semester SGPA Progression
              </h2>
              {semesterGrades.length > 0 ? (
                <div className="h-60 w-full">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={semesterGrades}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="sgpaFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#8B7CFF" stopOpacity={0.38} />
                            <stop offset="100%" stopColor="#55C8E8" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          stroke="rgba(255,255,255,0.06)"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="semester"
                          tick={{ fill: "#929BAD", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, gradingRules.scale === "4-point" ? 4 : 10]}
                          tick={{ fill: "#6C768A", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#151D2A",
                            borderColor: "rgba(255,255,255,0.12)",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="sgpa"
                          stroke="#8B7CFF"
                          strokeWidth={2.5}
                          fill="url(#sgpaFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-60 w-full" />
                  )}
                </div>
              ) : (
                <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-10 text-center text-xs text-[var(--sos-text-secondary)]">
                  Add semester results to plot your SGPA trend across terms.
                </div>
              )}
            </Card>
          </div>

          {/* Auto-Synced Subject IA & End-Sem Marks */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sos-border)] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                  Subject-wise Exam Marks (Auto-Synced)
                </h2>
                <p className="text-xs text-[var(--sos-text-secondary)]">
                  All subjects from My Subjects, Timetable, and Calendar appear here automatically. Click &ldquo;Edit Exams&rdquo; to add extra exams like IA 3 or rename/remove columns.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="cyan">{subjects.length} Synced Subjects</Badge>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditExamsOpen(true)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Exams
                </Button>
              </div>
            </div>

            {subjects.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-[var(--sos-text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Subject</th>
                      {examColumns.map((col) => (
                        <th key={col.id} className="px-3 py-3 font-medium">
                          {col.label}
                        </th>
                      ))}
                      <th className="px-3 py-3 font-medium">Grade</th>
                      <th className="px-4 py-3 text-right font-medium">Save</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sos-border)]">
                    {subjects.map((sub) => {
                      const perf = subjectPerformance.find((p) => p.subjectId === sub.id);
                      return (
                        <tr key={sub.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--sos-text-primary)]">{sub.name}</p>
                            <p className="font-mono text-[11px] text-[var(--sos-accent-cyan)]">
                              {sub.code} · {sub.credits} cr
                            </p>
                          </td>
                          {examColumns.map((col) => {
                            const draft = getSlotDraft(sub.id, col);
                            return (
                              <td key={col.id} className="px-3 py-3">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.5"
                                    placeholder="—"
                                    value={draft.score}
                                    onChange={(e) =>
                                      setSlotDraft(sub.id, col, "score", e.target.value)
                                    }
                                    aria-label={`${sub.name} ${col.label} score`}
                                    className="w-14 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-2 py-1 font-mono text-xs text-[var(--sos-text-primary)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
                                  />
                                  <span className="text-[var(--sos-text-muted)]">/</span>
                                  <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={draft.max}
                                    onChange={(e) =>
                                      setSlotDraft(sub.id, col, "max", e.target.value)
                                    }
                                    aria-label={`${sub.name} ${col.label} max`}
                                    className="w-12 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-1.5 py-1 font-mono text-[11px] text-[var(--sos-text-secondary)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
                                  />
                                </div>
                              </td>
                            );
                          })}
                          <td className="px-3 py-3">
                            {perf && perf.entriesCount > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <Badge variant="purple">{perf.letter}</Badge>
                                <span className="font-mono text-[11px] text-[var(--sos-text-secondary)]">
                                  {perf.percentage}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-[var(--sos-text-muted)]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={savingSubjectId === sub.id}
                              onClick={() => void handleSaveSubjectIaRow(sub.id)}
                            >
                              {savingSubjectId === sub.id ? "Saving..." : "Save"}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[var(--sos-text-secondary)]">
                Add subjects in My Subjects, Timetable, or Calendar — they will appear here automatically for IA Internal, IA 1, IA 2, and End-Semester marks.
              </div>
            )}
          </Card>

          {/* Subject-wise Summary Table */}
          {subjectPerformance.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="border-b border-[var(--sos-border)] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                  Subject-wise Academic Breakdown
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-xs text-[var(--sos-text-secondary)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Subject</th>
                      <th className="px-5 py-3 font-medium">Credits</th>
                      <th className="px-5 py-3 font-medium">Assessments</th>
                      <th className="px-5 py-3 font-medium">Score %</th>
                      <th className="px-5 py-3 font-medium">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sos-border)]">
                    {subjectPerformance.map((row) => (
                      <tr key={row.subjectId} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3 font-medium text-[var(--sos-text-primary)]">
                          <span className="mr-2 font-mono text-xs text-[var(--sos-accent-cyan)]">
                            {row.code}
                          </span>
                          {row.name}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--sos-text-secondary)]">
                          {row.credits}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--sos-text-secondary)]">
                          {row.entriesCount}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-[var(--sos-text-primary)]">
                          {row.entriesCount > 0 ? `${row.percentage}%` : "—"}
                        </td>
                        <td className="px-5 py-3">
                          <Badge
                            variant={
                              row.letter === "F"
                                ? "danger"
                                : row.entriesCount > 0
                                ? "purple"
                                : "outline"
                            }
                          >
                            {row.letter}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {/* Semester Results Table */}
          {semesterGrades.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="border-b border-[var(--sos-border)] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                  Semester Results
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-xs text-[var(--sos-text-secondary)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Semester</th>
                      <th className="px-5 py-3 font-medium">SGPA</th>
                      <th className="px-5 py-3 font-medium">Credits</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sos-border)]">
                    {semesterGrades.map((row, idx) => (
                      <tr key={row.id ?? `${row.semester}-${idx}`} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 font-medium text-[var(--sos-text-primary)]">
                          {row.semester}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[var(--sos-accent-cyan)]">
                          {row.sgpa.toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-[var(--sos-text-secondary)]">
                          {row.credits}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant="success">{row.standing}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void deleteSemesterGrade(idx, row.id)}
                            aria-label={`Remove ${row.semester}`}
                            className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {tab === "marks" ? (
        <div className="space-y-4">
          <Tabs
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { id: "All", label: "All Assessments", count: marks.length },
              {
                id: "IA Internal",
                label: "IA Internal",
                count: marks.filter((m) => m.category === "IA Internal").length,
              },
              {
                id: "IA 1",
                label: "IA 1",
                count: marks.filter((m) => m.category === "IA 1").length,
              },
              {
                id: "IA 2",
                label: "IA 2",
                count: marks.filter((m) => m.category === "IA 2").length,
              },
              {
                id: "End Semester",
                label: "End Semester",
                count: marks.filter((m) => m.category === "End Semester").length,
              },
              {
                id: "Internal Exam",
                label: "Internal Exams",
                count: marks.filter((m) => m.category === "Internal Exam").length,
              },
              {
                id: "Practical",
                label: "Practicals",
                count: marks.filter((m) => m.category === "Practical").length,
              },
            ]}
          />

          {filteredMarks.length > 0 ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-xs text-[var(--sos-text-secondary)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Assessment</th>
                      <th className="px-5 py-3 font-medium">Subject</th>
                      <th className="px-5 py-3 font-medium">Category</th>
                      <th className="px-5 py-3 font-medium">Score</th>
                      <th className="px-5 py-3 font-medium">Weight</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sos-border)]">
                    {filteredMarks.map((m) => (
                      <tr key={m.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5 font-medium text-[var(--sos-text-primary)]">
                          {m.assessmentName}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[var(--sos-text-secondary)]">
                          {m.subjectName}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={m.category === "Practical" ? "cyan" : "purple"}>
                            {m.category}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[var(--sos-text-primary)]">
                          {m.score} / {m.maxScore} (
                          {Math.round((m.score / m.maxScore) * 100)}%)
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[var(--sos-text-muted)]">
                          {m.weight}%
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void deleteMark(m.id)}
                            aria-label={`Delete ${m.assessmentName}`}
                            className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={<BarChart3 className="h-5 w-5" />}
              title="No marks recorded yet"
              description={
                subjects.length === 0
                  ? "Add a subject first, then record your internal exam, assignment, and practical marks."
                  : "Record your first internal test, assignment, or practical score."
              }
              action={
                subjects.length > 0 ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setMarkSubjectId(subjects[0]?.id ?? "");
                      setMarkModalOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Marks
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      ) : null}

      {tab === "calculator" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="space-y-4 p-6">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[var(--sos-accent-purple)]" />
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                What-If CGPA Projection
              </h2>
            </div>
            <p className="text-xs text-[var(--sos-text-secondary)]">
              Simulate your expected SGPA and credits for the current semester to preview your updated CGPA.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">
                  Target / Expected SGPA
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={gradingRules.scale === "4-point" ? "4" : "10"}
                  value={simSgpa}
                  onChange={(e) => setSimSgpa(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--sos-text-secondary)]">
                  Semester Credits
                </label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={simCredits}
                  onChange={(e) => setSimCredits(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="rounded-[var(--sos-radius-md)] border border-[rgba(139,124,255,0.28)] bg-[var(--sos-bg-secondary)]/80 p-4">
              <p className="text-xs text-[var(--sos-text-secondary)]">Projected Cumulative CGPA</p>
              <p className="mt-1 font-mono text-3xl font-bold text-[var(--sos-accent-cyan)]">
                {projectedCgpa.toFixed(2)}
              </p>
            </div>
          </Card>

          <Card className="space-y-3 p-6">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Live SGPA from Recorded Marks
            </h2>
            <p className="text-xs text-[var(--sos-text-secondary)]">
              Calculated automatically from {gradedSubjects.length} subjects with recorded marks using your{" "}
              <span className="text-[var(--sos-text-primary)]">{gradingRules.scale}</span> scale.
            </p>
            <div className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/80 p-4">
              <p className="text-xs text-[var(--sos-text-secondary)]">Current Estimated SGPA</p>
              <p className="mt-1 font-mono text-3xl font-bold text-[var(--sos-accent-purple)]">
                {gradedSubjects.length > 0 ? estimatedCurrentSgpa.toFixed(2) : "—"}
              </p>
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "rules" ? (
        <Card className="max-w-xl space-y-5 p-6">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-[var(--sos-accent-cyan)]" />
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Configurable Grading Rules
            </h2>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Grading Scale
            </label>
            <select
              value={scaleDraft}
              onChange={(e) => setScaleDraft(e.target.value as GradingScale)}
              className={INPUT_CLASS}
            >
              <option value="10-point">10-Point CGPA Scale (O=10, A+=9, A=8...)</option>
              <option value="4-point">4-Point GPA Scale (A=4.0, A-=3.7, B+=3.3...)</option>
              <option value="percentage">Percentage Scale (0–100%)</option>
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label className="text-[var(--sos-text-secondary)]">
                Passing Percentage Threshold
              </label>
              <span className="font-mono font-semibold text-[var(--sos-accent-cyan)]">
                {passingDraft}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={75}
              value={passingDraft}
              onChange={(e) => setPassingDraft(Number(e.target.value))}
              className="w-full accent-[var(--sos-accent-purple)]"
            />
          </div>

          <div className="flex justify-end">
            <Button
              size="sm"
              variant="primary"
              onClick={() => void updateGradingRules(scaleDraft, passingDraft)}
            >
              Save Grading Rules
            </Button>
          </div>
        </Card>
      ) : null}

      {/* Add Semester Modal */}
      <Modal open={semModalOpen} onClose={() => setSemModalOpen(false)} title="Record Semester Result">
        <form onSubmit={handleAddSemester} className="space-y-3 p-6">
          <input
            required
            value={semName}
            onChange={(e) => setSemName(e.target.value)}
            placeholder="e.g., Semester 3"
            className={INPUT_CLASS}
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={sgpaInput}
              onChange={(e) => setSgpaInput(e.target.value)}
              placeholder="SGPA"
              className={INPUT_CLASS}
            />
            <input
              type="number"
              min="1"
              max="40"
              value={creditsInput}
              onChange={(e) => setCreditsInput(e.target.value)}
              placeholder="Credits"
              className={INPUT_CLASS}
            />
            <select
              value={semStanding}
              onChange={(e) => setSemStanding(e.target.value)}
              className={INPUT_CLASS}
            >
              <option value="Completed">Completed</option>
              <option value="Current">Current</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setSemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Semester
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Marks Modal */}
      <Modal open={markModalOpen} onClose={() => setMarkModalOpen(false)} title="Record Assessment Marks">
        <form onSubmit={handleAddMark} className="space-y-3 p-6">
          <select
            required
            value={markSubjectId}
            onChange={(e) => setMarkSubjectId(e.target.value)}
            className={INPUT_CLASS}
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              value={assessmentName}
              onChange={(e) => setAssessmentName(e.target.value)}
              placeholder="Assessment (e.g., Mid-Sem 1)"
              className={INPUT_CLASS}
            />
            <select
              value={markCategory}
              onChange={(e) => setMarkCategory(e.target.value as MarkCategory)}
              className={INPUT_CLASS}
            >
              <option value="IA Internal">IA Internal</option>
              <option value="IA 1">IA 1</option>
              <option value="IA 2">IA 2</option>
              <option value="End Semester">End Semester</option>
              <option value="Internal Exam">Internal Exam</option>
              <option value="Assignment">Assignment</option>
              <option value="Practical">Practical</option>
              <option value="Final Exam">Final Exam</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-[var(--sos-text-muted)]">Score</label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[var(--sos-text-muted)]">Max Marks</label>
              <input
                type="number"
                step="0.5"
                min="1"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[var(--sos-text-muted)]">Weight %</label>
              <input
                type="number"
                min="0"
                max="100"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setMarkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Marks
            </Button>
          </div>
        </form>
      </Modal>

      {/* Customize Exam Columns Modal (Add IA 3, edit max marks, rename, or remove) */}
      <Modal
        open={editExamsOpen}
        onClose={() => setEditExamsOpen(false)}
        title="Edit Exam Columns"
        description="Add extra exams for this semester (such as IA 3 or Quiz), rename exams, adjust default max marks, or remove columns."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-5 p-6 text-xs">
          <div className="space-y-2">
            <p className="font-semibold text-[var(--sos-text-primary)]">
              Current Exams ({examColumns.length})
            </p>
            <div className="space-y-2">
              {examColumns.map((col) => (
                <div
                  key={col.id}
                  className="grid grid-cols-12 items-center gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-2.5"
                >
                  <input
                    value={col.label}
                    onChange={(e) =>
                      setExamColumns((prev) =>
                        prev.map((c) => (c.id === col.id ? { ...c, label: e.target.value } : c))
                      )
                    }
                    placeholder="Exam name"
                    className={`${INPUT_CLASS} col-span-5 py-1.5 text-xs`}
                  />
                  <div className="col-span-3 flex items-center gap-1">
                    <span className="text-[11px] text-[var(--sos-text-muted)]">Max</span>
                    <input
                      type="number"
                      min="1"
                      value={col.defaultMax}
                      onChange={(e) =>
                        setExamColumns((prev) =>
                          prev.map((c) =>
                            c.id === col.id ? { ...c, defaultMax: e.target.value } : c
                          )
                        )
                      }
                      className={`${INPUT_CLASS} py-1.5 font-mono text-xs`}
                    />
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    <span className="text-[11px] text-[var(--sos-text-muted)]">Wt%</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={col.weight}
                      onChange={(e) =>
                        setExamColumns((prev) =>
                          prev.map((c) =>
                            c.id === col.id
                              ? { ...c, weight: Math.min(100, Math.max(0, Number(e.target.value) || 0)) }
                              : c
                          )
                        )
                      }
                      className={`${INPUT_CLASS} py-1.5 font-mono text-xs`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={examColumns.length <= 1}
                    onClick={() =>
                      setExamColumns((prev) => prev.filter((c) => c.id !== col.id))
                    }
                    aria-label={`Remove ${col.label}`}
                    className="col-span-1 flex justify-center rounded p-1.5 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddExamColumn}
            className="space-y-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/40 p-4"
          >
            <p className="font-semibold text-[var(--sos-text-primary)]">
              Add Extra Exam (e.g., IA 3, Lab Test, Mid-Sem)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                required
                value={newExamLabel}
                onChange={(e) => setNewExamLabel(e.target.value)}
                placeholder="Name (e.g., IA 3)"
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <input
                type="number"
                min="1"
                value={newExamMax}
                onChange={(e) => setNewExamMax(e.target.value)}
                placeholder="Max (20)"
                className={INPUT_CLASS}
              />
              <input
                type="number"
                min="0"
                max="100"
                value={newExamWeight}
                onChange={(e) => setNewExamWeight(e.target.value)}
                placeholder="Weight % (15)"
                className={INPUT_CLASS}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={newExamCategory}
                onChange={(e) => setNewExamCategory(e.target.value as MarkCategory)}
                className={`${INPUT_CLASS} w-auto`}
              >
                <option value="Internal Exam">Internal Exam</option>
                <option value="Practical">Practical</option>
                <option value="Assignment">Assignment</option>
                <option value="Final Exam">Final Exam</option>
              </select>
              <Button type="submit" variant="primary" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Add Exam Column
              </Button>
            </div>
          </form>

          <div className="flex items-center justify-between border-t border-[var(--sos-border)] pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setExamColumns(DEFAULT_EXAM_COLUMNS)}
            >
              Reset to Defaults
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={() => setEditExamsOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
