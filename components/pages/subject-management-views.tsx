"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Link2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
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
import {
  calculateAttendancePercentage,
  calculateMarksPercentage,
  classesCanMissSafely,
  classesNeededForTarget,
} from "@/lib/academics";
import type { SubjectItem, SubjectResource, SubjectType } from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export function SubjectsView() {
  const { subjects, academicDetails, addSubject, updateSubject, deleteSubject } =
    useWorkspace();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"All" | SubjectType>("All");
  const [semesterFilter, setSemesterFilter] = useState<string>("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [faculty, setFaculty] = useState("");
  const [room, setRoom] = useState("");
  const [credits, setCredits] = useState(4);
  const [subjectType, setSubjectType] = useState<SubjectType>("Theory");
  const [semesterName, setSemesterName] = useState(
    academicDetails.semesterName || "Semester 1"
  );

  const semesters = useMemo(() => {
    const set = new Set(subjects.map((s) => s.semesterName || "Semester 1"));
    return ["All", ...Array.from(set)];
  }, [subjects]);

  const filtered = subjects.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase()) ||
      s.faculty.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "All" || s.subjectType === typeFilter;
    const matchesSem =
      semesterFilter === "All" || (s.semesterName || "Semester 1") === semesterFilter;
    return matchesSearch && matchesType && matchesSem;
  });

  const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
  const avgCoverage =
    subjects.length > 0
      ? Math.round(subjects.reduce((a, b) => a + b.syllabusProgress, 0) / subjects.length)
      : 0;

  const openCreateModal = () => {
    setEditingId(null);
    setCode("");
    setName("");
    setFaculty("");
    setRoom("");
    setCredits(4);
    setSubjectType("Theory");
    setSemesterName(academicDetails.semesterName || "Semester 1");
    setModalOpen(true);
  };

  const openEditModal = (sub: SubjectItem) => {
    setEditingId(sub.id);
    setCode(sub.code);
    setName(sub.name);
    setFaculty(sub.faculty === "Faculty TBA" ? "" : sub.faculty);
    setRoom(sub.room === "Room TBA" ? "" : sub.room);
    setCredits(sub.credits);
    setSubjectType(sub.subjectType);
    setSemesterName(sub.semesterName || "Semester 1");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    if (editingId) {
      await updateSubject(editingId, {
        code,
        name,
        faculty,
        credits,
        room,
        subjectType,
        semesterName,
      });
    } else {
      await addSubject({
        code,
        name,
        faculty,
        credits,
        room,
        subjectType,
        semesterName,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Subjects"
        description="Organize semester courses by classification, credits, faculty, and dedicated subject resources."
        actions={
          <>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter subjects or faculty..."
              className="h-9 w-52 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 text-xs text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
            />
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Subject
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Enrolled Courses"
          value={subjects.length}
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          label="Total Credits"
          value={totalCredits}
          accent="cyan"
          icon={<Award className="h-4 w-4" />}
        />
        <StatCard
          label="Avg Syllabus Covered"
          value={`${avgCoverage}%`}
          accent="success"
          icon={<GraduationCap className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { id: "All", label: "All Types", count: subjects.length },
            {
              id: "Theory",
              label: "Theory",
              count: subjects.filter((s) => s.subjectType === "Theory").length,
            },
            {
              id: "Practical",
              label: "Practical",
              count: subjects.filter((s) => s.subjectType === "Practical").length,
            },
            {
              id: "Both",
              label: "Theory + Lab",
              count: subjects.filter((s) => s.subjectType === "Both").length,
            },
          ]}
        />

        {semesters.length > 2 ? (
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            aria-label="Filter by semester"
            className="h-9 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 text-xs text-[var(--sos-text-primary)]"
          >
            {semesters.map((sem) => (
              <option key={sem} value={sem}>
                {sem === "All" ? "All Semesters" : sem}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((sub) => {
            const pct = calculateAttendancePercentage(sub.attended, sub.total);
            return (
              <Card key={sub.id} interactive className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={sub.accent}>{sub.code}</Badge>
                      <Badge variant="outline">{sub.subjectType}</Badge>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(sub)}
                        aria-label={`Edit ${sub.name}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteSubject(sub.id)}
                        aria-label={`Delete ${sub.name}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <Link href={`/subjects/${sub.id}`} className="group mt-3 block">
                    <h3 className="flex items-center justify-between gap-2 text-base font-semibold text-[var(--sos-text-primary)] group-hover:text-[var(--sos-accent-purple)]">
                      <span className="truncate">{sub.name}</span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </h3>
                  </Link>
                  <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                    {sub.faculty} · {sub.room}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sos-text-muted)]">
                    {sub.semesterName} · {sub.credits} Credits · {sub.resources.length} resources
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-[var(--sos-border)] pt-3.5">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[var(--sos-text-secondary)]">Syllabus Coverage</span>
                      <span className="font-mono text-[var(--sos-text-primary)]">
                        {sub.syllabusProgress}%
                      </span>
                    </div>
                    <ProgressBar value={sub.syllabusProgress} accent={sub.accent} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--sos-text-secondary)]">Attendance</span>
                    <span className="font-mono font-medium text-[var(--sos-status-success)]">
                      {sub.attended}/{sub.total} ({pct}%)
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No subjects yet"
          description="Add your current semester courses to manage attendance, marks, timetable slots, and resources."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Add Subject
            </Button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Subject" : "Add New Subject"}
        description="Configure course classification, credits, faculty, and semester."
      >
        <form onSubmit={handleSave} className="space-y-3.5 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (CS204)"
              className={INPUT_CLASS}
            />
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Subject name"
              className={`${INPUT_CLASS} sm:col-span-2`}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={subjectType}
              onChange={(e) => setSubjectType(e.target.value as SubjectType)}
              className={INPUT_CLASS}
            >
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
              <option value="Both">Theory + Practical</option>
            </select>
            <input
              value={semesterName}
              onChange={(e) => setSemesterName(e.target.value)}
              placeholder="Semester (e.g., Sem 4)"
              className={INPUT_CLASS}
            />
            <input
              type="number"
              min={1}
              max={12}
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value) || 3)}
              placeholder="Credits"
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="Faculty name"
              className={INPUT_CLASS}
            />
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Classroom / Lab"
              className={INPUT_CLASS}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingId ? "Update Subject" : "Save Subject"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SubjectDetailView({ subjectId }: { subjectId: string }) {
  const {
    subjects,
    profile,
    syllabusTopics,
    addSyllabusTopic,
    toggleSyllabusTopic,
    deleteSyllabusTopic,
    addSubjectResource,
    deleteSubjectResource,
    recordAttendanceSession,
    timetable,
    marks,
    notes,
    documents,
  } = useWorkspace();

  const subject = subjects.find((s) => s.id === subjectId);

  const [topicTitle, setTopicTitle] = useState("");
  const [unitNumber, setUnitNumber] = useState(1);
  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resKind, setResKind] = useState<SubjectResource["kind"]>("Reference");

  if (!subject) {
    return (
      <div className="space-y-6">
        <Link href="/subjects">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Subjects
          </Button>
        </Link>
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Subject not found"
          description="This subject may have been removed or belongs to a different account."
        />
      </div>
    );
  }

  const pct = calculateAttendancePercentage(subject.attended, subject.total);
  const target = profile.attendanceTarget;
  const needed = classesNeededForTarget(subject.attended, subject.total, target);
  const safeMiss = classesCanMissSafely(subject.attended, subject.total, target);

  const subjectTopics = syllabusTopics.filter((t) => t.subjectId === subject.id);
  const subjectClasses = timetable.filter(
    (t) =>
      t.subjectId === subject.id ||
      t.code.toLowerCase() === subject.code.toLowerCase()
  );
  const subjectMarks = marks.filter((m) => m.subjectId === subject.id);
  const subjectAvg = calculateMarksPercentage(subjectMarks);
  const relatedNotes = notes.filter(
    (n) =>
      n.category.toLowerCase().includes(subject.name.toLowerCase()) ||
      n.category.toLowerCase().includes(subject.code.toLowerCase())
  );
  const relatedDocs = documents.filter(
    (d) =>
      d.subject.toLowerCase().includes(subject.name.toLowerCase()) ||
      d.subject.toLowerCase().includes(subject.code.toLowerCase())
  );

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicTitle.trim()) return;
    await addSyllabusTopic({
      subjectId: subject.id,
      title: topicTitle.trim(),
      unitNumber,
    });
    setTopicTitle("");
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim()) return;
    await addSubjectResource(subject.id, {
      title: resTitle.trim(),
      url: resUrl.trim() || "#",
      kind: resKind,
    });
    setResTitle("");
    setResUrl("");
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link href="/subjects">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            All Subjects
          </Button>
        </Link>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              void recordAttendanceSession({
                subjectId: subject.id,
                status: "present",
                sessionDate: todayIso,
              })
            }
          >
            Mark Present
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              void recordAttendanceSession({
                subjectId: subject.id,
                status: "on_duty",
                sessionDate: todayIso,
              })
            }
          >
            On Duty
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              void recordAttendanceSession({
                subjectId: subject.id,
                status: "absent",
                sessionDate: todayIso,
              })
            }
          >
            Mark Absent
          </Button>
        </div>
      </div>

      <PageHeader
        title={`${subject.code} · ${subject.name}`}
        description={`${subject.faculty} · ${subject.room} · ${subject.semesterName}`}
        badge={
          <div className="flex items-center gap-2">
            <Badge variant={subject.accent}>{subject.subjectType}</Badge>
            <Badge variant="outline">{subject.credits} Credits</Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Subject Attendance"
          value={`${pct}%`}
          hint={
            subject.total === 0
              ? "No classes logged yet"
              : pct >= target
              ? `Can safely miss ${safeMiss} ${safeMiss === 1 ? "class" : "classes"}`
              : `Attend ${needed === Infinity ? "all" : needed} more to reach ${target}%`
          }
          accent={pct >= target || subject.total === 0 ? "success" : "danger"}
        />
        <StatCard
          label="Syllabus Progress"
          value={`${subject.syllabusProgress}%`}
          hint={`${subjectTopics.filter((t) => t.completed).length}/${subjectTopics.length} topics completed`}
          accent="purple"
        />
        <StatCard
          label="Assessment Average"
          value={subjectMarks.length > 0 ? `${subjectAvg}%` : "—"}
          hint={`${subjectMarks.length} marks recorded`}
          accent="cyan"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Syllabus Topics */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Syllabus Topics
            </h2>
            <Badge variant="purple">{subject.syllabusProgress}% Complete</Badge>
          </div>

          <form onSubmit={handleAddTopic} className="flex gap-2">
            <input
              type="number"
              min={1}
              max={20}
              value={unitNumber}
              onChange={(e) => setUnitNumber(Number(e.target.value) || 1)}
              className={`${INPUT_CLASS} w-20`}
              aria-label="Unit number"
            />
            <input
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="Add syllabus topic..."
              className={INPUT_CLASS}
            />
            <Button type="submit" size="sm" variant="primary">
              Add
            </Button>
          </form>

          {subjectTopics.length > 0 ? (
            <ul className="space-y-2">
              {subjectTopics.map((topic) => (
                <li
                  key={topic.id}
                  className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => void toggleSyllabusTopic(topic.id)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        topic.completed
                          ? "text-[var(--sos-status-success)]"
                          : "text-[var(--sos-text-muted)]"
                      }`}
                    />
                    <span className="font-mono text-[11px] text-[var(--sos-accent-cyan)]">
                      U{topic.unitNumber}
                    </span>
                    <span
                      className={`truncate text-xs ${
                        topic.completed
                          ? "text-[var(--sos-text-muted)] line-through"
                          : "text-[var(--sos-text-primary)]"
                      }`}
                    >
                      {topic.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSyllabusTopic(topic.id)}
                    aria-label={`Delete ${topic.title}`}
                    className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--sos-text-muted)]">
              Add syllabus units to track coverage automatically.
            </p>
          )}
        </Card>

        {/* Subject-specific Resources */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Subject Resources
            </h2>
            <Badge variant="cyan">{subject.resources.length} Links</Badge>
          </div>

          <form onSubmit={handleAddResource} className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource title (e.g., Textbook PDF)"
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <select
                value={resKind}
                onChange={(e) => setResKind(e.target.value as SubjectResource["kind"])}
                className={INPUT_CLASS}
              >
                <option value="Reference">Reference</option>
                <option value="Textbook">Textbook</option>
                <option value="Slides">Slides</option>
                <option value="Lab">Lab</option>
                <option value="Video">Video</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="URL or drive link (https://...)"
                className={INPUT_CLASS}
              />
              <Button type="submit" size="sm" variant="primary">
                Add
              </Button>
            </div>
          </form>

          {subject.resources.length > 0 ? (
            <ul className="space-y-2">
              {subject.resources.map((res) => (
                <li
                  key={res.id}
                  className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-cyan)]" />
                    <Badge variant="outline">{res.kind}</Badge>
                    {res.url && res.url !== "#" ? (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 truncate text-xs font-medium text-[var(--sos-text-primary)] hover:underline"
                      >
                        {res.title}
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="truncate text-xs text-[var(--sos-text-primary)]">
                        {res.title}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteSubjectResource(subject.id, res.id)}
                    aria-label={`Remove ${res.title}`}
                    className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--sos-text-muted)]">
              Add syllabus links, lecture slides, or reference textbooks for this course.
            </p>
          )}

          {relatedNotes.length > 0 || relatedDocs.length > 0 ? (
            <div className="border-t border-[var(--sos-border)] pt-3 text-xs text-[var(--sos-text-secondary)]">
              Linked in workspace: {relatedNotes.length} notes · {relatedDocs.length} documents
            </div>
          ) : null}
        </Card>
      </div>

      {/* Scheduled Classes for this Subject */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
            Weekly Timetable Slots
          </h2>
          <Link href="/timetable" className="text-xs text-[var(--sos-accent-cyan)] hover:underline">
            Manage Timetable →
          </Link>
        </div>
        {subjectClasses.length > 0 ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {subjectClasses.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[var(--sos-text-primary)]">
                    {slot.day} · {slot.type}
                  </p>
                  <p className="text-[var(--sos-text-secondary)]">{slot.room}</p>
                </div>
                <span className="font-mono text-[var(--sos-accent-cyan)]">
                  <Clock className="mr-1 inline h-3 w-3" />
                  {slot.timeRange}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--sos-text-muted)]">
            No weekly lectures or labs scheduled for {subject.code} yet.
          </p>
        )}
      </Card>
    </div>
  );
}
