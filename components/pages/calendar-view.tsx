"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  Bell,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { formatMinutesToDisplay, parseTimeToMinutes } from "@/lib/academics";
import { getNextRecurrenceDate } from "@/lib/planning";
import type { TimetableExtractionResult } from "@/lib/timetable-parser";
import type {
  CalendarEvent,
  RecurrencePattern,
  UnifiedCalendarCategory,
} from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

interface UnifiedItem {
  id: string;
  sourceEventId?: string;
  title: string;
  dateIso: string;
  timeLabel: string;
  category: UnifiedCalendarCategory;
  location: string;
  sourceLabel: string;
  href?: string;
  recurrence?: RecurrencePattern;
  reminderMinutes?: number;
  notes?: string;
}

const CATEGORY_BADGE: Record<
  UnifiedCalendarCategory,
  "cyan" | "danger" | "purple" | "success" | "warning" | "default"
> = {
  Class: "cyan",
  Exam: "danger",
  Assignment: "purple",
  Task: "warning",
  "Study Session": "success",
  Project: "purple",
  Personal: "default",
};

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, delta: number): string {
  const base = new Date(`${iso}T12:00:00`);
  base.setDate(base.getDate() + delta);
  return toIsoDate(base);
}

function getMondayIso(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toIsoDate(d);
}

export function CalendarView() {
  const {
    events,
    subjects,
    timetable,
    assignments,
    exams,
    tasks,
    studySchedules,
    projects,
    addSubject,
    addTimetableEntry,
    addExam,
    addEvent,
    updateEvent,
    deleteEvent,
    showToast,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("month");
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => toIsoDate(new Date()));
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [filterCat, setFilterCat] = useState<"All" | UnifiedCalendarCategory>("All");

  // Modal state for creating / editing custom events
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState("");
  const [dateIso, setDateIso] = useState(() => toIsoDate(new Date()));
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [category, setCategory] = useState<CalendarEvent["category"]>("Personal");
  const [location, setLocation] = useState("");
  const [recurrence, setRecurrence] = useState<RecurrencePattern>("none");
  const [reminderMinutes, setReminderMinutes] = useState("30");
  const [notes, setNotes] = useState("");

  // Routine / Timetable / Exam Upload & Auto-Sync Modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pastedRoutine, setPastedRoutine] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<TimetableExtractionResult | null>(null);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [syncingRoutine, setSyncingRoutine] = useState(false);
  const routineInputRef = useRef<HTMLInputElement>(null);

  // Compute the visible date window so timetable lectures & recurring events expand accurately
  const visibleDateWindow = useMemo(() => {
    if (viewMode === "day") {
      return [selectedDateIso];
    }
    if (viewMode === "week") {
      const monday = getMondayIso(selectedDateIso);
      return Array.from({ length: 7 }, (_, i) => addDaysIso(monday, i));
    }
    const y = monthCursor.getFullYear();
    const m = monthCursor.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) =>
      `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`
    );
  }, [viewMode, selectedDateIso, monthCursor]);

  const windowStart = visibleDateWindow[0] ?? selectedDateIso;
  const windowEnd = visibleDateWindow[visibleDateWindow.length - 1] ?? selectedDateIso;

  const unifiedItems = useMemo(() => {
    const items: UnifiedItem[] = [];

    // 1. Timetable Lectures expanded across visible dates
    visibleDateWindow.forEach((iso) => {
      const dayName = DAY_SHORT[new Date(`${iso}T12:00:00`).getDay()];
      timetable
        .filter((session) => session.day === dayName)
        .forEach((session) => {
          items.push({
            id: `tt-${session.id}-${iso}`,
            title: `${session.subjectName} (${session.type})`,
            dateIso: iso,
            timeLabel: session.timeRange,
            category: "Class",
            location: session.room,
            sourceLabel: "Timetable",
            href: "/timetable",
          });
        });
    });

    // 2. Assignments (auto-syncs any assignment with dueDateIso or parseable dueDate)
    assignments.forEach((a) => {
      let resolvedIso = a.dueDateIso;
      if (!resolvedIso && a.dueDate) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(a.dueDate.trim())) {
          resolvedIso = a.dueDate.trim();
        } else {
          const parsed = new Date(a.dueDate);
          if (!Number.isNaN(parsed.getTime())) {
            resolvedIso = toIsoDate(parsed);
          }
        }
      }
      if (!resolvedIso) return;
      items.push({
        id: `asg-${a.id}`,
        title: `Assignment: ${a.title}`,
        dateIso: resolvedIso,
        timeLabel: a.status === "Completed" ? "Completed · 11:59 PM" : `${a.priority} · 11:59 PM`,
        category: "Assignment",
        location: a.subject,
        sourceLabel: "Assignments",
        href: "/assignments",
      });
    });

    // 3. Examinations (+ revision dates)
    exams.forEach((ex) => {
      if (ex.examDateIso) {
        items.push({
          id: `exam-${ex.id}`,
          title: `Exam: ${ex.subject}`,
          dateIso: ex.examDateIso,
          timeLabel: ex.code,
          category: "Exam",
          location: ex.room,
          sourceLabel: "Examinations",
          href: "/examinations",
        });
      }
      ex.revisionDates.forEach((revDate, idx) => {
        items.push({
          id: `exam-rev-${ex.id}-${idx}`,
          title: `Revision: ${ex.subject}`,
          dateIso: revDate,
          timeLabel: "Revision Block",
          category: "Study Session",
          location: ex.code,
          sourceLabel: "Exam Revision",
          href: "/examinations",
        });
      });
    });

    // 4. Tasks
    tasks.forEach((t) => {
      if (!t.dueDateIso) return;
      items.push({
        id: `task-${t.id}`,
        title: t.title,
        dateIso: t.dueDateIso,
        timeLabel: `${t.estimatedMinutes}m est.`,
        category: "Task",
        location: `${t.category} · ${t.course}`,
        sourceLabel: "Task Manager",
        href: "/tasks",
        recurrence: t.recurrence,
      });
    });

    // 5. Smart Study Planner Sessions
    studySchedules.forEach((sched) => {
      sched.blocks.forEach((blk) => {
        items.push({
          id: `study-${sched.id}-${blk.id}`,
          title: `Study: ${blk.topicTitle}`,
          dateIso: blk.date,
          timeLabel: `${blk.durationMinutes}m · ${blk.priority}`,
          category: "Study Session",
          location: blk.subjectName,
          sourceLabel: "Study Planner",
          href: "/study-planner",
        });
      });
    });

    // 6. Active Projects summary note (project milestone deadlines can be added as Project events)
    void projects;

    // 7. Custom Events (with recurrence expansion inside visible window)
    events.forEach((ev) => {
      const baseIso = /^\d{4}-\d{2}-\d{2}$/.test(ev.date) ? ev.date : null;
      if (!baseIso) return;
      const occurrences: string[] = [baseIso];
      if (ev.recurrence && ev.recurrence !== "none") {
        let cursor = baseIso;
        for (let step = 0; step < 35; step += 1) {
          const next = getNextRecurrenceDate(cursor, ev.recurrence);
          if (!next || next > windowEnd) break;
          occurrences.push(next);
          cursor = next;
        }
      }
      occurrences
        .filter((occ) => occ >= windowStart && occ <= windowEnd)
        .forEach((occ, idx) => {
          items.push({
            id: `ev-${ev.id}-${idx}`,
            sourceEventId: ev.id,
            title: ev.title,
            dateIso: occ,
            timeLabel:
              ev.startTime && ev.endTime
                ? `${ev.startTime} – ${ev.endTime}`
                : ev.time || "All day",
            category: ev.category,
            location: ev.location || "Campus",
            sourceLabel: "Custom Event",
            recurrence: ev.recurrence,
            reminderMinutes: ev.reminderMinutes,
            notes: ev.notes,
          });
        });
    });

    return items
      .filter((item) => (filterCat === "All" ? true : item.category === filterCat))
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.timeLabel.localeCompare(b.timeLabel));
  }, [
    visibleDateWindow,
    timetable,
    assignments,
    exams,
    tasks,
    studySchedules,
    projects,
    events,
    windowStart,
    windowEnd,
    filterCat,
  ]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedItem[]>();
    unifiedItems.forEach((item) => {
      const list = map.get(item.dateIso) ?? [];
      list.push(item);
      map.set(item.dateIso, list);
    });
    return map;
  }, [unifiedItems]);

  const selectedDayItems = itemsByDate.get(selectedDateIso) ?? [];

  const openCreateModal = (presetDate?: string) => {
    setEditingEvent(null);
    setTitle("");
    setDateIso(presetDate ?? selectedDateIso);
    setStartTime("10:00");
    setEndTime("11:00");
    setCategory("Personal");
    setLocation("");
    setRecurrence("none");
    setReminderMinutes("30");
    setNotes("");
    setModalOpen(true);
  };

  const openEditModal = (eventId: string) => {
    const found = events.find((e) => e.id === eventId);
    if (!found) return;
    setEditingEvent(found);
    setTitle(found.title);
    setDateIso(/^\d{4}-\d{2}-\d{2}$/.test(found.date) ? found.date : selectedDateIso);
    setStartTime(found.startTime || "10:00");
    setEndTime(found.endTime || "11:00");
    setCategory(found.category);
    setLocation(found.location);
    setRecurrence(found.recurrence ?? "none");
    setReminderMinutes(found.reminderMinutes ? String(found.reminderMinutes) : "0");
    setNotes(found.notes ?? "");
    setModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateIso) return;
    const rem = Math.max(0, Number(reminderMinutes) || 0);
    const timeLabel = startTime && endTime ? `${startTime} – ${endTime}` : startTime || "All day";

    if (editingEvent) {
      await updateEvent(editingEvent.id, {
        title: title.trim(),
        date: dateIso,
        startTime,
        endTime,
        category,
        location: location.trim() || "Campus",
        recurrence,
        reminderMinutes: rem,
        notes: notes.trim() || undefined,
      });
    } else {
      if (category === "Class") {
        const cleanName = title.trim();
        const exists = subjects.some(
          (s) => s.name.trim().toLowerCase() === cleanName.toLowerCase()
        );
        if (!exists) {
          await addSubject({
            code: cleanName.slice(0, 6).toUpperCase().replace(/[^A-Z0-9]/g, "") || "COURSE",
            name: cleanName,
            faculty: "Faculty TBA",
            credits: 4,
            room: location.trim() || "Room TBA",
            subjectType: "Theory",
          });
        }
      }
      await addEvent({
        title: title.trim(),
        date: dateIso,
        startTime,
        endTime,
        time: timeLabel,
        category,
        location: location.trim() || "Campus",
        recurrence,
        reminderMinutes: rem,
        notes: notes.trim() || undefined,
      });
    }
    setModalOpen(false);
  };

  const navigatePeriod = (dir: -1 | 1) => {
    if (viewMode === "day") {
      setSelectedDateIso((prev) => addDaysIso(prev, dir));
    } else if (viewMode === "week") {
      setSelectedDateIso((prev) => addDaysIso(prev, dir * 7));
    } else {
      setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1));
    }
  };

  const runRoutineExtract = async (file?: File) => {
    setExtractError(null);
    setExtracting(true);
    try {
      const fd = new FormData();
      if (file) {
        fd.append("file", file);
      } else if (pastedRoutine.trim()) {
        fd.append("text", pastedRoutine.trim());
      } else {
        setExtractError("Choose a file or paste timetable / exam routine text first.");
        return;
      }
      const res = await fetch("/api/timetable/extract", { method: "POST", body: fd });
      const data = (await res.json()) as TimetableExtractionResult & { error?: string };
      if (!res.ok) {
        setExtractError(data.error ?? "Failed to extract schedule.");
        return;
      }
      setExtracted(data);
      setSelectedSlotIds(data.slots.map((s) => s.id));
      setSelectedEventIds(data.datedEvents.map((e) => e.id));
    } catch {
      setExtractError("Network error while extracting schedule.");
    } finally {
      setExtracting(false);
    }
  };

  const handleSyncRoutine = async () => {
    if (!extracted) return;
    setSyncingRoutine(true);
    try {
      const GENERIC_CODES = new Set(["", "course", "sub", "subject", "exam", "tba", "tbd", "n/a", "na", "none", "null", "-", "--"]);
      const isRealCode = (c?: string) => Boolean(c && !GENERIC_CODES.has(c.trim().toLowerCase()));

      const subjectIdByKey = new Map<string, string>();
      subjects.forEach((s) => {
        subjectIdByKey.set(s.name.trim().toLowerCase(), s.id);
      });

      const candidates = [...extracted.subjects];
      extracted.slots
        .filter((sl) => selectedSlotIds.includes(sl.id))
        .forEach((sl) => {
          if (
            !candidates.some(
              (c) => c.name.trim().toLowerCase() === sl.subjectName.trim().toLowerCase()
            )
          ) {
            candidates.push({
              code: sl.code,
              name: sl.subjectName,
              subjectType: sl.type === "Lab" ? "Practical" : "Theory",
            });
          }
        });

      let subjectsAdded = 0;
      for (const sub of candidates) {
        const nameKey = sub.name.trim().toLowerCase();
        if (!nameKey || subjectIdByKey.has(nameKey)) {
          continue;
        }
        const created = await addSubject({
          code: isRealCode(sub.code)
            ? sub.code.trim().toUpperCase()
            : sub.name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "COURSE",
          name: sub.name.trim(),
          faculty: "Faculty TBA",
          credits: sub.subjectType === "Practical" ? 2 : 4,
          room: "Room TBA",
          subjectType: sub.subjectType,
        });
        if (created) {
          subjectIdByKey.set(nameKey, created.id);
          subjectsAdded += 1;
        }
      }

      let slotsAdded = 0;
      for (const slot of extracted.slots) {
        if (!selectedSlotIds.includes(slot.id)) continue;
        const sMin = parseTimeToMinutes(slot.startTime24) ?? 540;
        const eMin = parseTimeToMinutes(slot.endTime24) ?? 600;
        const linkedSubjectId = subjectIdByKey.get(slot.subjectName.trim().toLowerCase());
        const ok = await addTimetableEntry({
          day: slot.day,
          subjectId: linkedSubjectId,
          subjectName: slot.subjectName,
          code: slot.code,
          startTime: formatMinutesToDisplay(sMin),
          endTime: formatMinutesToDisplay(eMin > sMin ? eMin : sMin + 60),
          room: slot.room,
          faculty: slot.faculty,
          type: slot.type,
        });
        if (ok) slotsAdded += 1;
      }

      let eventsAdded = 0;
      for (const ev of extracted.datedEvents) {
        if (!selectedEventIds.includes(ev.id)) continue;
        if (ev.category === "Exam") {
          await addExam({
            subject: ev.title,
            code: "EXAM",
            examDate: ev.dateIso,
            room: ev.location,
          });
        } else {
          await addEvent({
            title: ev.title,
            date: ev.dateIso,
            startTime: ev.startTime24,
            endTime: ev.endTime24,
            time: `${ev.startTime24} – ${ev.endTime24}`,
            category: ev.category,
            location: ev.location,
          });
        }
        eventsAdded += 1;
      }

      showToast(
        "Schedule synced to Calendar",
        `${subjectsAdded} subject(s), ${slotsAdded} timetable slot(s), and ${eventsAdded} dated exam/event(s) added.`
      );
      setUploadOpen(false);
      setExtracted(null);
      setPastedRoutine("");
    } finally {
      setSyncingRoutine(false);
    }
  };

  const mYear = monthCursor.getFullYear();
  const mMonth = monthCursor.getMonth();
  const firstDayOffset = (new Date(mYear, mMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(mYear, mMonth + 1, 0).getDate();
  const todayIso = toIsoDate(new Date());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unified Calendar"
        description="Lectures, assignments, exams, tasks, study sessions, and project deadlines in one schedule."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-0.5">
              {(["month", "week", "day"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    viewMode === mode
                      ? "bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                      : "text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setExtractError(null);
                setUploadOpen(true);
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Routine / Timetable
            </Button>
            <Button variant="primary" size="sm" onClick={() => openCreateModal()}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Event
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Events in View"
          value={unifiedItems.length}
          hint={`${viewMode} window`}
          icon={<CalendarIcon className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Lectures Synced"
          value={unifiedItems.filter((i) => i.category === "Class").length}
          hint="From weekly timetable"
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Exams & Deadlines"
          value={unifiedItems.filter((i) => i.category === "Exam" || i.category === "Assignment").length}
          hint="Tests & assignments"
          icon={<Bell className="h-4 w-4" />}
          accent="danger"
        />
        <StatCard
          label="Study & Tasks"
          value={unifiedItems.filter((i) => i.category === "Study Session" || i.category === "Task").length}
          hint="Revision & tasks"
          icon={<Repeat className="h-4 w-4" />}
          accent="success"
        />
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={filterCat}
            onChange={setFilterCat}
            options={[
              { id: "All", label: "All" },
              { id: "Class", label: "Lectures" },
              { id: "Assignment", label: "Assignments" },
              { id: "Exam", label: "Exams" },
              { id: "Task", label: "Tasks" },
              { id: "Study Session", label: "Study" },
              { id: "Project", label: "Projects" },
              { id: "Personal", label: "Personal" },
            ]}
          />

          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => navigatePeriod(-1)} aria-label="Previous">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const now = new Date();
                setSelectedDateIso(toIsoDate(now));
                setMonthCursor(new Date(now.getFullYear(), now.getMonth(), 1));
              }}
            >
              Today
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigatePeriod(1)} aria-label="Next">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* MONTHLY VIEW */}
      {viewMode === "month" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                {monthCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </h2>
              <Badge variant="purple">Monthly View</Badge>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--sos-text-muted)]">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`pad-${i}`} className="h-24 rounded-[var(--sos-radius-sm)]" />
              ))}
              {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map((day) => {
                const iso = `${mYear}-${String(mMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayItems = itemsByDate.get(iso) ?? [];
                const isSelected = selectedDateIso === iso;
                const isToday = iso === todayIso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedDateIso(iso)}
                    className={`flex h-24 flex-col items-start justify-between rounded-[var(--sos-radius-sm)] border p-1.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/35"
                        : isToday
                        ? "border-[var(--sos-accent-cyan)]/50 bg-[var(--sos-bg-secondary)]"
                        : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 hover:border-[var(--sos-border-strong)]"
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        isToday ? "text-[var(--sos-accent-cyan)]" : "text-[var(--sos-text-primary)]"
                      }`}
                    >
                      {day}
                    </span>
                    <div className="w-full space-y-0.5 overflow-hidden">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="truncate rounded bg-white/[0.06] px-1 py-0.5 text-[10px] text-[var(--sos-text-primary)]"
                        >
                          {item.title}
                        </div>
                      ))}
                      {dayItems.length > 2 ? (
                        <div className="text-[10px] text-[var(--sos-text-muted)]">
                          +{dayItems.length - 2} more
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                  {new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </h3>
                <p className="text-xs text-[var(--sos-text-muted)]">
                  {selectedDayItems.length} item(s) scheduled
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => openCreateModal(selectedDateIso)}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>

            <div className="mt-4 space-y-2.5">
              {selectedDayItems.length > 0 ? (
                selectedDayItems.map((item) => (
                  <AgendaRow
                    key={item.id}
                    item={item}
                    onEdit={openEditModal}
                    onDelete={(id) => void deleteEvent(id)}
                  />
                ))
              ) : (
                <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] p-5 text-center text-xs text-[var(--sos-text-muted)]">
                  Nothing scheduled for this day.
                </div>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* WEEKLY VIEW */}
      {viewMode === "week" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {visibleDateWindow.map((iso) => {
            const dayItems = itemsByDate.get(iso) ?? [];
            const d = new Date(`${iso}T12:00:00`);
            const isToday = iso === todayIso;
            return (
              <Card
                key={iso}
                className={`flex min-h-[280px] flex-col p-3 ${
                  isToday ? "border-[var(--sos-accent-cyan)]/60" : ""
                }`}
              >
                <div className="mb-3 flex items-center justify-between border-b border-[var(--sos-border)] pb-2">
                  <div>
                    <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                      {d.toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                    <p className="text-[11px] text-[var(--sos-text-muted)]">
                      {d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(iso)}
                    aria-label={`Add event on ${iso}`}
                    className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  {dayItems.length > 0 ? (
                    dayItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-2"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <Badge variant={CATEGORY_BADGE[item.category]}>{item.category}</Badge>
                          {item.sourceEventId ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(item.sourceEventId!)}
                              className="text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-[var(--sos-text-primary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[var(--sos-text-muted)]">
                          {item.timeLabel}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-center text-[11px] text-[var(--sos-text-muted)]">Clear</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {/* DAILY VIEW */}
      {viewMode === "day" ? (
        <Card className="p-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--sos-text-primary)]">
                {new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </h2>
              <p className="text-xs text-[var(--sos-text-secondary)]">
                Unified agenda across classes, deadlines, tasks, and revision sessions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDateIso}
                onChange={(e) => setSelectedDateIso(e.target.value)}
                className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--sos-text-primary)]"
              />
              <Button size="sm" variant="primary" onClick={() => openCreateModal(selectedDateIso)}>
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </Button>
            </div>
          </div>

          {selectedDayItems.length > 0 ? (
            <div className="space-y-3">
              {selectedDayItems.map((item) => (
                <AgendaRow
                  key={item.id}
                  item={item}
                  onEdit={openEditModal}
                  onDelete={(id) => void deleteEvent(id)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CalendarIcon className="h-5 w-5" />}
              title="Clear schedule today"
              description="No classes, deadlines, or events recorded for this date."
              action={
                <Button variant="secondary" size="sm" onClick={() => openCreateModal(selectedDateIso)}>
                  Schedule Event
                </Button>
              }
            />
          )}
        </Card>
      ) : null}

      {/* CREATE / EDIT CUSTOM EVENT MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? "Edit Calendar Event" : "Schedule Calendar Event"}
        description="Supports recurring schedules and deadline reminders."
      >
        <form onSubmit={handleSaveEvent} className="space-y-3.5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Event Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., DBMS Doubt Clearing Session"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">Date</label>
              <input
                required
                type="date"
                value={dateIso}
                onChange={(e) => setDateIso(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEvent["category"])}
                className={INPUT_CLASS}
              >
                <option value="Personal">Personal</option>
                <option value="Study Session">Study Session</option>
                <option value="Class">Class</option>
                <option value="Assignment">Assignment</option>
                <option value="Exam">Exam</option>
                <option value="Project">Project</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Location / Link
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Library Pod 3"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Recurrence
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrencePattern)}
                className={INPUT_CLASS}
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Reminder
              </label>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="0">None</option>
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
                <option value="1440">1 day before</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional agenda or preparation notes..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-4">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingEvent ? "Update Event" : "Save Event"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* UPLOAD TIMETABLE / EXAM ROUTINE MODAL */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Timetable, Exam Routine or Academic Schedule"
        description="Automatically extracts subjects, weekly classes, and dated exams/deadlines into your Unified Calendar."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={routineInputRef}
              type="file"
              accept=".pdf,.docx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void runRoutineExtract(f);
                e.target.value = "";
              }}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={extracting}
              onClick={() => routineInputRef.current?.click()}
            >
              {extracting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {extracting ? "Extracting..." : "Upload File (PDF / Image / DOCX / CSV / TXT)"}
            </Button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Or paste timetable / exam routine text
            </label>
            <textarea
              rows={4}
              value={pastedRoutine}
              onChange={(e) => setPastedRoutine(e.target.value)}
              placeholder={"Example:\nMon 09:00 AM - 10:00 AM CS208 DBMS Room A-204 Lecture\n18 Dec 2026 10:00 AM - 12:00 PM CS208 DBMS Mid-Sem Exam Main Hall"}
              className={INPUT_CLASS}
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                disabled={extracting || !pastedRoutine.trim()}
                onClick={() => void runRoutineExtract()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Extract Schedule
              </Button>
            </div>
          </div>

          {extractError ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              {extractError}
            </div>
          ) : null}

          {extracted ? (
            <div className="space-y-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--sos-status-success)]" />
                  <span className="text-xs font-semibold text-[var(--sos-text-primary)]">
                    Found {extracted.subjects.length} subject(s), {extracted.slots.length} weekly slot(s), {extracted.datedEvents.length} dated exam/event(s)
                  </span>
                </div>
                <Badge variant={extracted.extractionMode === "ai" ? "purple" : "cyan"}>
                  {extracted.extractionMode === "ai" ? "AI Extraction" : "Smart Parser"}
                </Badge>
              </div>

              {extracted.slots.length > 0 ? (
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {extracted.slots.map((slot) => {
                    const checked = selectedSlotIds.includes(slot.id);
                    return (
                      <label
                        key={slot.id}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-1.5 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedSlotIds((prev) =>
                                checked ? prev.filter((x) => x !== slot.id) : [...prev, slot.id]
                              )
                            }
                          />
                          <span>
                            {slot.day} · {slot.startTime24}–{slot.endTime24} · {slot.subjectName}
                          </span>
                        </div>
                        <Badge variant="outline">{slot.code}</Badge>
                      </label>
                    );
                  })}
                </div>
              ) : null}

              {extracted.datedEvents.length > 0 ? (
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {extracted.datedEvents.map((ev) => {
                    const checked = selectedEventIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-1.5 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedEventIds((prev) =>
                                checked ? prev.filter((x) => x !== ev.id) : [...prev, ev.id]
                              )
                            }
                          />
                          <span>
                            {ev.dateIso} · {ev.title}
                          </span>
                        </div>
                        <Badge variant={ev.category === "Exam" ? "danger" : "cyan"}>
                          {ev.category}
                        </Badge>
                      </label>
                    );
                  })}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-3">
                <Button variant="ghost" size="sm" onClick={() => setUploadOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={
                    syncingRoutine ||
                    (selectedSlotIds.length === 0 && selectedEventIds.length === 0)
                  }
                  onClick={() => void handleSyncRoutine()}
                >
                  {syncingRoutine ? "Syncing..." : "Auto-Sync to Calendar"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

function AgendaRow({
  item,
  onEdit,
  onDelete,
}: {
  item: UnifiedItem;
  onEdit: (eventId: string) => void;
  onDelete: (eventId: string) => void;
}) {
  return (
    <div className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={CATEGORY_BADGE[item.category]}>{item.category}</Badge>
            <Badge variant="outline">{item.sourceLabel}</Badge>
            {item.recurrence && item.recurrence !== "none" ? (
              <Badge variant="cyan">{item.recurrence}</Badge>
            ) : null}
            {item.reminderMinutes ? (
              <Badge variant="default">-{item.reminderMinutes}m alert</Badge>
            ) : null}
          </div>
          <p className="text-sm font-semibold text-[var(--sos-text-primary)]">{item.title}</p>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--sos-text-secondary)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {item.timeLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {item.location}
            </span>
          </div>
          {item.notes ? (
            <p className="text-xs text-[var(--sos-text-muted)]">{item.notes}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {item.sourceEventId ? (
            <>
              <button
                type="button"
                onClick={() => onEdit(item.sourceEventId!)}
                aria-label={`Edit ${item.title}`}
                className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.sourceEventId!)}
                aria-label={`Delete ${item.title}`}
                className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : item.href ? (
            <Link
              href={item.href}
              className="rounded border border-[var(--sos-border)] px-2 py-1 text-[11px] font-medium text-[var(--sos-text-secondary)] hover:border-[var(--sos-border-strong)] hover:text-[var(--sos-text-primary)]"
            >
              Open
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
