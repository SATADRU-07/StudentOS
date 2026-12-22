"use client";

import { useEffect, useRef, useState } from "react";
import {
  CalendarPlus,
  CheckSquare,
  ChevronDown,
  FilePlus2,
  FolderPlus,
  NotebookPen,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useWorkspace } from "@/context/workspace-context";
import type { CalendarEvent, QuickAddKind, TaskItem } from "@/types";

const QUICK_ADD_OPTIONS: {
  kind: QuickAddKind;
  label: string;
  hint: string;
  icon: typeof CheckSquare;
}[] = [
  { kind: "task", label: "New Task", hint: "Add to Task Manager", icon: CheckSquare },
  { kind: "assignment", label: "New Assignment", hint: "Track coursework deadline", icon: FilePlus2 },
  { kind: "note", label: "New Note", hint: "Capture lecture insights", icon: NotebookPen },
  { kind: "event", label: "New Event", hint: "Schedule on Calendar", icon: CalendarPlus },
  { kind: "project", label: "New Project", hint: "Add to My Projects", icon: FolderPlus },
];

export function QuickAddMenu({ compact = false }: { compact?: boolean }) {
  const { openQuickAdd } = useWorkspace();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="primary"
        size="sm"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="h-9 bg-gradient-to-r from-[#8B7CFF] to-[#7264F5] px-3.5 text-xs font-semibold text-white shadow-[var(--sos-shadow-glow-purple)] hover:brightness-110"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{compact ? "Add" : "Quick Add"}</span>
        <ChevronDown className="h-3 w-3 opacity-85" aria-hidden="true" />
      </Button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-60 rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-elevated)] p-1.5 shadow-[var(--sos-shadow-elevated)]"
        >
          {QUICK_ADD_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.kind}
                role="menuitem"
                type="button"
                onClick={() => {
                  setOpen(false);
                  openQuickAdd(opt.kind);
                }}
                className="flex w-full items-center gap-2.5 rounded-[var(--sos-radius-sm)] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06] cursor-pointer"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--sos-border)] bg-[var(--sos-bg-card)] text-[var(--sos-accent-purple)]">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[var(--sos-text-primary)]">{opt.label}</p>
                  <p className="text-[11px] text-[var(--sos-text-muted)]">{opt.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

const MODAL_META: Record<QuickAddKind, { title: string; subtitle: string }> = {
  task: { title: "Create New Task", subtitle: "Adds directly to your Task Manager & dashboard counters." },
  assignment: { title: "Add New Assignment", subtitle: "Track coursework deliverables and due dates." },
  note: { title: "Create New Note", subtitle: "Save a structured study note to My Notes." },
  event: { title: "Schedule Calendar Event", subtitle: "Add an upcoming class, exam, or personal milestone." },
  project: { title: "Create New Project", subtitle: "Track a personal or academic build in My Projects." },
};

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export function QuickAddModal() {
  const {
    quickAddKind,
    closeQuickAdd,
    addTask,
    addAssignment,
    addNote,
    addEvent,
    addProject,
  } = useWorkspace();

  const [title, setTitle] = useState("");
  const [secondary, setSecondary] = useState("");
  const [tertiary, setTertiary] = useState("");
  const [priority, setPriority] = useState<TaskItem["priority"]>("Medium");
  const [eventCat, setEventCat] = useState<CalendarEvent["category"]>("Personal");

  if (!quickAddKind) return null;

  const meta = MODAL_META[quickAddKind];

  const resetAndClose = () => {
    setTitle("");
    setSecondary("");
    setTertiary("");
    setPriority("Medium");
    setEventCat("Personal");
    closeQuickAdd();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    if (quickAddKind === "task") {
      const dateStr = tertiary.trim();
      const isoMatch = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : undefined;
      addTask({
        title: cleanTitle,
        course: secondary.trim() || "General",
        dueLabel: dateStr || "This week",
        dueDateIso: isoMatch,
        priority,
      });
    } else if (quickAddKind === "assignment") {
      const dateStr = tertiary.trim();
      const defaultTomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const isoMatch = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : defaultTomorrow;
      addAssignment({
        title: cleanTitle,
        subject: secondary.trim() || "Database Management Systems",
        dueDate: dateStr || isoMatch,
        dueDateIso: isoMatch,
        weight: "10%",
      });
    } else if (quickAddKind === "note") {
      addNote({
        title: cleanTitle,
        category: secondary.trim() || "Computer Science",
        excerpt: tertiary.trim() || "Key takeaways captured in StudentOS.",
      });
    } else if (quickAddKind === "event") {
      const rawDate = secondary.trim();
      const todayIso = new Date().toISOString().slice(0, 10);
      addEvent({
        title: cleanTitle,
        date: /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : todayIso,
        time: tertiary.trim() || "5:00 PM",
        category: eventCat,
        location: "Campus",
      });
    } else if (quickAddKind === "project") {
      addProject({
        name: cleanTitle,
        description: secondary.trim() || "Student build project",
        stack: tertiary
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
    }

    resetAndClose();
  };

  return (
    <Modal
      open={Boolean(quickAddKind)}
      onClose={resetAndClose}
      title={meta.title}
      description={meta.subtitle}
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
            {quickAddKind === "project" ? "Project Name" : "Title"}
          </label>
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              quickAddKind === "task"
                ? "e.g., Complete lab worksheet"
                : quickAddKind === "assignment"
                ? "e.g., Lab Report 01"
                : quickAddKind === "note"
                ? "e.g., Lecture 01 Summary"
                : quickAddKind === "event"
                ? "e.g., Study Group"
                : "e.g., Portfolio Web App"
            }
            className={INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
            {quickAddKind === "task"
              ? "Subject / Tag"
              : quickAddKind === "assignment"
              ? "Subject"
              : quickAddKind === "note"
              ? "Category / Course"
              : quickAddKind === "event"
              ? "Date Label"
              : "Short Description"}
          </label>
          <input
            value={secondary}
            onChange={(e) => setSecondary(e.target.value)}
            placeholder={
              quickAddKind === "event"
                ? "e.g., Tomorrow, Feb 3"
                : quickAddKind === "project"
                ? "e.g., Collaborative lecture summaries"
                : "e.g., DBMS"
            }
            className={INPUT_CLASS}
          />
        </div>

        {quickAddKind === "note" ? (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Summary / Content
            </label>
            <textarea
              rows={3}
              value={tertiary}
              onChange={(e) => setTertiary(e.target.value)}
              placeholder="Write your note overview..."
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                {quickAddKind === "project"
                  ? "Tech Stack (comma separated)"
                  : quickAddKind === "event"
                  ? "Time"
                  : "Due Date"}
              </label>
              <input
                value={tertiary}
                onChange={(e) => setTertiary(e.target.value)}
                placeholder={
                  quickAddKind === "project"
                    ? "Next.js, TypeScript"
                    : quickAddKind === "event"
                    ? "5:00 PM"
                    : "Friday, 6:00 PM"
                }
                className={INPUT_CLASS}
              />
            </div>

            {quickAddKind === "task" ? (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskItem["priority"])}
                  className={INPUT_CLASS}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            ) : quickAddKind === "event" ? (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                  Category
                </label>
                <select
                  value={eventCat}
                  onChange={(e) => setEventCat(e.target.value as CalendarEvent["category"])}
                  className={INPUT_CLASS}
                >
                  <option value="Personal">Personal</option>
                  <option value="Class">Class</option>
                  <option value="Assignment">Assignment</option>
                  <option value="Study Session">Study Session</option>
                  <option value="Exam">Exam</option>
                </select>
              </div>
            ) : null}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--sos-border)] pt-4">
          <Button variant="ghost" size="sm" onClick={resetAndClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Save {quickAddKind}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
