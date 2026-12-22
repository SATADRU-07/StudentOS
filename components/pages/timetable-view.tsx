"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import {
  findTimetableConflicts,
  formatMinutesTo24h,
  formatMinutesToDisplay,
  getCurrentDayShort,
  parseTimeToMinutes,
} from "@/lib/academics";
import type { TimetableExtractionResult } from "@/lib/timetable-parser";
import type { TimetableSession } from "@/types";

const DAYS: TimetableSession["day"][] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export function TimetableView() {
  const {
    subjects,
    timetable,
    addSubject,
    addTimetableEntry,
    updateTimetableEntry,
    deleteTimetableEntry,
    addEvent,
    showToast,
  } = useWorkspace();

  const todayShort = getCurrentDayShort() ?? "Mon";
  const [viewMode, setViewMode] = useState<"weekly" | TimetableSession["day"]>("weekly");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [newDay, setNewDay] = useState<TimetableSession["day"]>(todayShort);
  const [subjectName, setSubjectName] = useState("");
  const [code, setCode] = useState("");
  const [start24, setStart24] = useState("09:00");
  const [end24, setEnd24] = useState("10:00");
  const [room, setRoom] = useState("");
  const [faculty, setFaculty] = useState("");
  const [type, setType] = useState<TimetableSession["type"]>("Lecture");

  // College Timetable Upload & Auto-Sync state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pastedSchedule, setPastedSchedule] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<TimetableExtractionResult | null>(null);
  const [selectedSlotIds, setSelectedSlotIds] = useState<string[]>([]);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [syncNewSubjects, setSyncNewSubjects] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const visibleDays = viewMode === "weekly" ? DAYS : [viewMode];

  // Detect any existing conflicts in the schedule
  const existingConflictIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of timetable) {
      const overlaps = findTimetableConflicts(timetable, item, item.id);
      if (overlaps.length > 0) ids.add(item.id);
    }
    return ids;
  }, [timetable]);

  const startMins = parseTimeToMinutes(start24);
  const endMins = parseTimeToMinutes(end24);
  const invalidTimeOrder =
    startMins !== null && endMins !== null && endMins <= startMins;

  const liveConflicts = useMemo(() => {
    if (!modalOpen || startMins === null || endMins === null || endMins <= startMins) {
      return [];
    }
    return findTimetableConflicts(
      timetable,
      {
        day: newDay,
        startTime: formatMinutesToDisplay(startMins),
        endTime: formatMinutesToDisplay(endMins),
      },
      editingId ?? undefined
    );
  }, [editingId, endMins, modalOpen, newDay, startMins, timetable]);

  const openCreateModal = (defaultDay?: TimetableSession["day"]) => {
    setEditingId(null);
    setNewDay(defaultDay ?? todayShort);
    setSelectedSubjectId("");
    setSubjectName("");
    setCode("");
    setStart24("09:00");
    setEnd24("10:00");
    setRoom("");
    setFaculty("");
    setType("Lecture");
    setModalOpen(true);
  };

  const openEditModal = (slot: TimetableSession) => {
    const sMin = parseTimeToMinutes(slot.startTime);
    const eMin = parseTimeToMinutes(slot.endTime);
    setEditingId(slot.id);
    setNewDay(slot.day);
    setSelectedSubjectId(subjects.some((s) => s.id === slot.subjectId) ? slot.subjectId : "");
    setSubjectName(slot.subjectName);
    setCode(slot.code);
    setStart24(sMin !== null ? formatMinutesTo24h(sMin) : "09:00");
    setEnd24(eMin !== null ? formatMinutesTo24h(eMin) : "10:00");
    setRoom(slot.room === "Room TBA" ? "" : slot.room);
    setFaculty(slot.faculty === "Faculty TBA" ? "" : slot.faculty);
    setType(slot.type);
    setModalOpen(true);
  };

  const handleSelectSubject = (subId: string) => {
    setSelectedSubjectId(subId);
    const found = subjects.find((s) => s.id === subId);
    if (found) {
      setSubjectName(found.name);
      setCode(found.code);
      if (found.room && found.room !== "Room TBA") setRoom(found.room);
      if (found.faculty && found.faculty !== "Faculty TBA") setFaculty(found.faculty);
      if (found.subjectType === "Practical") setType("Lab");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim() || startMins === null || endMins === null || invalidTimeOrder) {
      return;
    }

    const cleanName = subjectName.trim();
    const cleanCode = code.trim() || "COURSE";

    // Every timetable subject must also exist in My Subjects.
    // Link an existing subject or create a new one, then link the slot to it.
    let resolvedSubjectId = selectedSubjectId || undefined;
    if (!resolvedSubjectId) {
      const existing = subjects.find(
        (s) =>
          s.name.trim().toLowerCase() === cleanName.toLowerCase() ||
          (cleanCode !== "COURSE" && s.code.trim().toLowerCase() === cleanCode.toLowerCase())
      );
      if (existing) {
        resolvedSubjectId = existing.id;
      } else {
        const created = await addSubject({
          code: cleanCode,
          name: cleanName,
          faculty: faculty.trim() || "Faculty TBA",
          credits: type === "Lab" ? 2 : 4,
          room: room.trim() || "Room TBA",
          subjectType: type === "Lab" ? "Practical" : "Theory",
        });
        if (created) resolvedSubjectId = created.id;
      }
    }

    const payload = {
      day: newDay,
      subjectId: resolvedSubjectId,
      subjectName: cleanName,
      code: cleanCode,
      startTime: formatMinutesToDisplay(startMins),
      endTime: formatMinutesToDisplay(endMins),
      room: room.trim(),
      faculty: faculty.trim(),
      type,
    };

    const ok = editingId
      ? await updateTimetableEntry(editingId, payload)
      : await addTimetableEntry(payload);

    if (ok) {
      setModalOpen(false);
    }
  };

  const runExtraction = async (file?: File) => {
    setExtractError(null);
    setExtracting(true);
    try {
      const fd = new FormData();
      if (file) {
        fd.append("file", file);
      } else if (pastedSchedule.trim()) {
        fd.append("text", pastedSchedule.trim());
      } else {
        setExtractError("Select a timetable file or paste schedule text first.");
        return;
      }

      const res = await fetch("/api/timetable/extract", { method: "POST", body: fd });
      const data = (await res.json()) as TimetableExtractionResult & { error?: string };
      if (!res.ok) {
        setExtractError(data.error ?? "Failed to extract timetable.");
        return;
      }
      setExtracted(data);
      setSelectedSlotIds(data.slots.map((s) => s.id));
      setSelectedEventIds(data.datedEvents.map((e) => e.id));
    } catch {
      setExtractError("Network error while parsing college timetable.");
    } finally {
      setExtracting(false);
    }
  };

  const handleAutoSync = async () => {
    if (!extracted) return;
    setSyncing(true);
    try {
      const GENERIC_CODES = new Set(["", "course", "sub", "subject", "exam", "tba", "tbd", "n/a", "na", "none", "null", "-", "--"]);
      const isRealCode = (c?: string) => Boolean(c && !GENERIC_CODES.has(c.trim().toLowerCase()));

      const subjectIdByKey = new Map<string, string>();
      subjects.forEach((s) => {
        subjectIdByKey.set(s.name.trim().toLowerCase(), s.id);
      });

      let addedSubjectsCount = 0;
      if (syncNewSubjects) {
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
            addedSubjectsCount += 1;
          }
        }
      }

      let addedSlotsCount = 0;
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
        if (ok) addedSlotsCount += 1;
      }

      let addedEventsCount = 0;
      for (const ev of extracted.datedEvents) {
        if (!selectedEventIds.includes(ev.id)) continue;
        await addEvent({
          title: ev.title,
          date: ev.dateIso,
          startTime: ev.startTime24,
          endTime: ev.endTime24,
          time: `${ev.startTime24} – ${ev.endTime24}`,
          category: ev.category,
          location: ev.location,
        });
        addedEventsCount += 1;
      }

      showToast(
        "College timetable synced",
        `${addedSubjectsCount} subject(s), ${addedSlotsCount} class slot(s), and ${addedEventsCount} dated event(s) added.`
      );
      setUploadOpen(false);
      setExtracted(null);
      setPastedSchedule("");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Timetable"
        description="Manage weekly lectures, labs, and tutorials with automatic time-slot conflict detection."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setExtractError(null);
                setUploadOpen(true);
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Upload College Timetable
            </Button>
            <Button variant="primary" size="sm" onClick={() => openCreateModal()}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Class Slot
            </Button>
          </div>
        }
      />

      {existingConflictIds.size > 0 ? (
        <div className="flex items-center gap-2.5 rounded-[var(--sos-radius-md)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] px-4 py-3 text-xs text-[#FCE0AE]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--sos-status-warning)]" />
          <span>
            Overlapping time slots detected in your timetable. Edit one of the highlighted sessions to resolve.
          </span>
        </div>
      ) : null}

      <Tabs
        value={viewMode}
        onChange={setViewMode}
        options={[
          { id: "weekly", label: "Weekly View", count: timetable.length },
          ...DAYS.map((d) => ({
            id: d,
            label: d === todayShort ? `${d} (Today)` : d,
            count: timetable.filter((t) => t.day === d).length,
          })),
        ]}
      />

      {timetable.length === 0 && viewMode === "weekly" ? (
        <EmptyState
          icon={<Clock className="h-5 w-5" />}
          title="Your timetable is empty"
          description="Add your weekly lectures and lab sessions to see Today's Schedule on the dashboard."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setUploadOpen(true)}>
                <Upload className="h-3.5 w-3.5" />
                Upload College Timetable
              </Button>
              <Button variant="primary" size="sm" onClick={() => openCreateModal()}>
                <Plus className="h-3.5 w-3.5" />
                Add First Class
              </Button>
            </div>
          }
        />
      ) : (
        <div className={`grid grid-cols-1 gap-4 ${viewMode === "weekly" ? "lg:grid-cols-2" : ""}`}>
          {visibleDays.map((d) => {
            const sessions = timetable
              .filter((item) => item.day === d)
              .sort(
                (a, b) =>
                  (parseTimeToMinutes(a.startTime) ?? 0) -
                  (parseTimeToMinutes(b.startTime) ?? 0)
              );

            return (
              <Card key={d} className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                      {d}day Schedule
                    </h2>
                    {d === todayShort ? <Badge variant="purple">Today</Badge> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{sessions.length} Sessions</Badge>
                    <Button size="sm" variant="ghost" onClick={() => openCreateModal(d)}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {sessions.length > 0 ? (
                  <div className="space-y-2.5">
                    {sessions.map((s) => {
                      const hasConflict = existingConflictIds.has(s.id);
                      return (
                        <div
                          key={s.id}
                          className={`flex items-center justify-between gap-3 rounded-[var(--sos-radius-md)] border p-3 ${
                            hasConflict
                              ? "border-[rgba(245,184,92,0.45)] bg-[var(--sos-status-warning-muted)]/40"
                              : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs text-[var(--sos-accent-cyan)]">
                                {s.code}
                              </span>
                              <Badge variant={s.type === "Lab" ? "purple" : "default"}>
                                {s.type}
                              </Badge>
                              {hasConflict ? <Badge variant="warning">Conflict</Badge> : null}
                            </div>
                            <p className="mt-1 truncate text-sm font-medium text-[var(--sos-text-primary)]">
                              {s.subjectName}
                            </p>
                            <p className="text-xs text-[var(--sos-text-secondary)]">
                              {s.room} · {s.faculty}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <div className="mr-1 text-right font-mono text-xs text-[var(--sos-text-secondary)]">
                              <Clock className="mr-1 inline h-3 w-3" />
                              {s.timeRange}
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              aria-label={`Edit ${s.subjectName}`}
                              className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteTimetableEntry(s.id)}
                              aria-label={`Remove ${s.subjectName}`}
                              className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--sos-text-muted)]">No scheduled classes.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Timetable Slot" : "Add Timetable Slot"}
        description="Overlapping class times on the same day are detected automatically."
      >
        <form onSubmit={handleSave} className="space-y-3.5 p-6">
          {subjects.length > 0 ? (
            <div className="space-y-1">
              <label className="text-xs text-[var(--sos-text-secondary)]">
                Link Existing Subject (Optional)
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => handleSelectSubject(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Custom / Select subject...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.code} — {sub.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <select
              value={newDay}
              onChange={(e) => setNewDay(e.target.value as TimetableSession["day"])}
              className={INPUT_CLASS}
            >
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {d}day
                </option>
              ))}
            </select>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TimetableSession["type"])}
              className={INPUT_CLASS}
            >
              <option value="Lecture">Lecture</option>
              <option value="Lab">Practical / Lab</option>
              <option value="Tutorial">Tutorial</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code"
              className={INPUT_CLASS}
            />
            <input
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Subject Name"
              className={`${INPUT_CLASS} sm:col-span-2`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--sos-text-secondary)]">Start Time</label>
              <input
                type="time"
                required
                value={start24}
                onChange={(e) => setStart24(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--sos-text-secondary)]">End Time</label>
              <input
                type="time"
                required
                value={end24}
                onChange={(e) => setEnd24(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Classroom / Lab"
              className={INPUT_CLASS}
            />
            <input
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              placeholder="Faculty"
              className={INPUT_CLASS}
            />
          </div>

          {invalidTimeOrder ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              End time must be after start time.
            </div>
          ) : null}

          {liveConflicts.length > 0 ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              Time conflict with <strong>{liveConflicts[0].subjectName}</strong> (
              {liveConflicts[0].timeRange}) on {newDay}.
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={invalidTimeOrder || liveConflicts.length > 0}
            >
              {editingId ? "Update Slot" : "Save Slot"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* COLLEGE TIMETABLE UPLOAD & AUTO-SYNC MODAL */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload & Auto-Sync College Timetable"
        description="Upload a PDF, image (PNG/JPG/WEBP), DOCX, CSV, or TXT timetable (or paste text) to automatically extract subjects, class slots, and dated events."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              accept=".pdf,.docx,.csv,.txt,.md,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void runExtraction(file);
                e.target.value = "";
              }}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={extracting}
              onClick={() => uploadInputRef.current?.click()}
            >
              {extracting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {extracting ? "Extracting..." : "Choose Timetable File (PDF / Image / DOCX / CSV / TXT)"}
            </Button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Or paste college timetable / exam schedule text
            </label>
            <textarea
              rows={4}
              value={pastedSchedule}
              onChange={(e) => setPastedSchedule(e.target.value)}
              placeholder={"Example:\nMon 09:00 AM - 10:00 AM CS208 DBMS Room A-204 Lecture\nTue 10:00 AM - 12:00 PM CS204L Algorithms Lab Block 1\n18 Dec 2026 10:00 AM - 12:00 PM CS208 DBMS Mid-Sem Exam Main Hall"}
              className={INPUT_CLASS}
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                disabled={extracting || !pastedSchedule.trim()}
                onClick={() => void runExtraction()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Extract from Text
              </Button>
            </div>
          </div>

          {extractError ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              {extractError}
            </div>
          ) : null}

          {extracted ? (
            <div className="space-y-4 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--sos-status-success)]" />
                  <span className="text-xs font-semibold text-[var(--sos-text-primary)]">
                    Extracted {extracted.subjects.length} subject(s), {extracted.slots.length} weekly slot(s), and {extracted.datedEvents.length} dated event(s)
                  </span>
                </div>
                <Badge variant={extracted.extractionMode === "ai" ? "purple" : "cyan"}>
                  {extracted.extractionMode === "ai" ? "AI Extraction" : "Smart Parser"}
                </Badge>
              </div>

              {extracted.subjects.length > 0 ? (
                <label className="flex items-center gap-2 text-xs text-[var(--sos-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncNewSubjects}
                    onChange={(e) => setSyncNewSubjects(e.target.checked)}
                  />
                  Auto-create missing subjects in My Subjects ({extracted.subjects.map((s) => s.code).join(", ")})
                </label>
              ) : null}

              {extracted.slots.length > 0 ? (
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sos-text-muted)]">
                    Weekly Class Slots
                  </p>
                  {extracted.slots.map((slot) => {
                    const checked = selectedSlotIds.includes(slot.id);
                    return (
                      <label
                        key={slot.id}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-2 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedSlotIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== slot.id)
                                  : [...prev, slot.id]
                              )
                            }
                          />
                          <span className="font-medium text-[var(--sos-text-primary)]">
                            {slot.day} · {slot.startTime24}–{slot.endTime24} · {slot.subjectName}
                          </span>
                        </div>
                        <Badge variant="outline">{slot.code} · {slot.type}</Badge>
                      </label>
                    );
                  })}
                </div>
              ) : null}

              {extracted.datedEvents.length > 0 ? (
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sos-text-muted)]">
                    Dated Classes / Exams (Syncs to Unified Calendar)
                  </p>
                  {extracted.datedEvents.map((ev) => {
                    const checked = selectedEventIds.includes(ev.id);
                    return (
                      <label
                        key={ev.id}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-3 py-2 text-xs cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedEventIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== ev.id)
                                  : [...prev, ev.id]
                              )
                            }
                          />
                          <span className="font-medium text-[var(--sos-text-primary)]">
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
                    syncing ||
                    (selectedSlotIds.length === 0 && selectedEventIds.length === 0)
                  }
                  onClick={() => void handleAutoSync()}
                >
                  {syncing ? "Syncing..." : "Auto-Sync Selected"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
