"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Clock,
  ExternalLink,
  FileText,
  History,
  Link2,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { isDeadlineOverdue, isDeadlineUpcoming } from "@/lib/planning";
import { isImageFile, isPdfFile } from "@/lib/storage/client-upload";
import type {
  AssignmentAttachment,
  AssignmentItem,
  AssignmentPriority,
  AssignmentStatus,
} from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

const PRIORITY_BADGE: Record<AssignmentPriority, "default" | "cyan" | "warning" | "danger"> = {
  Low: "default",
  Medium: "cyan",
  High: "warning",
  Urgent: "danger",
};

const STATUS_BADGE: Record<AssignmentStatus, "outline" | "purple" | "success"> = {
  "Not Started": "outline",
  "In Progress": "purple",
  Completed: "success",
};

export function AssignmentsView() {
  const {
    subjects,
    assignments,
    addAssignment,
    updateAssignment,
    uploadAssignmentFile,
    deleteAssignment,
  } = useWorkspace();

  const [filter, setFilter] = useState<"all" | AssignmentStatus | "overdue">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<AssignmentItem | null>(null);

  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [dueDateIso, setDueDateIso] = useState("");
  const [weight, setWeight] = useState("10%");
  const [priority, setPriority] = useState<AssignmentPriority>("Medium");
  const [status, setStatus] = useState<AssignmentStatus>("Not Started");
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [draftLinks, setDraftLinks] = useState<AssignmentAttachment[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalPdfInputRef = useRef<HTMLInputElement>(null);
  const [uploadingForId, setUploadingForId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewPdf, setPreviewPdf] = useState<{ name: string; url: string } | null>(null);

  const overdueCount = assignments.filter((a) =>
    isDeadlineOverdue(a.dueDateIso, a.status === "Completed")
  ).length;
  const upcomingCount = assignments.filter((a) =>
    isDeadlineUpcoming(a.dueDateIso, 7, a.status === "Completed")
  ).length;
  const completedCount = assignments.filter((a) => a.status === "Completed").length;

  const filtered = assignments.filter((a) => {
    if (filter === "all") return true;
    if (filter === "overdue") return isDeadlineOverdue(a.dueDateIso, a.status === "Completed");
    return a.status === filter;
  });

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setSubjectId(subjects[0]?.id ?? "");
    setSubjectName(subjects[0]?.name ?? "");
    setDescription("");
    setInstructions("");
    setDueDateIso(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    setWeight("10%");
    setPriority("Medium");
    setStatus("Not Started");
    setDraftLinks([]);
    setModalOpen(true);
  };

  const openEditModal = (asg: AssignmentItem) => {
    setEditingId(asg.id);
    setTitle(asg.title);
    setSubjectId(asg.subjectId ?? "");
    setSubjectName(asg.subject);
    setDescription(asg.description);
    setInstructions(asg.instructions);
    setDueDateIso(asg.dueDateIso ?? "");
    setWeight(asg.weight);
    setPriority(asg.priority);
    setStatus(asg.status);
    setDraftLinks(asg.attachments);
    setModalOpen(true);
  };

  const handleSubjectSelect = (id: string) => {
    setSubjectId(id);
    const sub = subjects.find((s) => s.id === id);
    if (sub) setSubjectName(sub.name);
  };

  const addDraftLink = () => {
    if (!linkUrl.trim()) return;
    setDraftLinks((prev) => [
      ...prev,
      {
        id: `lnk-${Date.now()}`,
        name: linkTitle.trim() || linkUrl.trim(),
        url: linkUrl.trim(),
        kind: "link",
      },
    ]);
    setLinkTitle("");
    setLinkUrl("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const resolvedSubject = subjectName.trim() || "General";
    const resolvedDueIso =
      dueDateIso || new Date().toISOString().slice(0, 10);

    if (editingId) {
      await updateAssignment(editingId, {
        title: title.trim(),
        subject: resolvedSubject,
        subjectId: subjectId || null,
        description: description.trim(),
        instructions: instructions.trim(),
        dueDate: resolvedDueIso,
        dueDateIso: resolvedDueIso,
        weight: weight.trim() || "10%",
        priority,
        status,
        attachments: draftLinks,
      });
    } else {
      await addAssignment({
        title: title.trim(),
        subject: resolvedSubject,
        subjectId: subjectId || null,
        description: description.trim(),
        instructions: instructions.trim(),
        dueDate: resolvedDueIso,
        dueDateIso: resolvedDueIso,
        weight: weight.trim() || "10%",
        priority,
        status,
        attachments: draftLinks,
      });
    }
    setModalOpen(false);
  };

  const liveDetail = detailItem
    ? assignments.find((a) => a.id === detailItem.id) ?? null
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignment Manager"
        description="Track coursework instructions, priorities, deadlines, file attachments, and submission history."
        actions={
          <Button variant="primary" size="sm" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Assignment
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming (7d)" value={upcomingCount} accent="cyan" icon={<Clock className="h-4 w-4" />} />
        <StatCard label="Overdue" value={overdueCount} accent="danger" icon={<AlertTriangle className="h-4 w-4" />} />
        <StatCard label="Completed" value={completedCount} accent="success" icon={<FileText className="h-4 w-4" />} />
      </div>

      <Tabs
        value={filter}
        onChange={setFilter}
        options={[
          { id: "all", label: "All", count: assignments.length },
          { id: "Not Started", label: "Not Started", count: assignments.filter((a) => a.status === "Not Started").length },
          { id: "In Progress", label: "In Progress", count: assignments.filter((a) => a.status === "In Progress").length },
          { id: "Completed", label: "Completed", count: completedCount },
          { id: "overdue", label: "Overdue", count: overdueCount },
        ]}
      />

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && uploadingForId) {
            void uploadAssignmentFile(uploadingForId, f);
          }
          e.target.value = "";
        }}
      />

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((asg) => {
            const overdue = isDeadlineOverdue(asg.dueDateIso, asg.status === "Completed");
            const dueSoon = isDeadlineUpcoming(asg.dueDateIso, 3, asg.status === "Completed");

            return (
              <Card key={asg.id} interactive className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={PRIORITY_BADGE[asg.priority]}>{asg.priority}</Badge>
                      <Badge variant={STATUS_BADGE[asg.status]}>{asg.status}</Badge>
                      {overdue ? <Badge variant="danger">Overdue</Badge> : null}
                      {!overdue && dueSoon ? <Badge variant="warning">Due Soon</Badge> : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(asg)}
                        aria-label={`Edit ${asg.title}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(asg.id)}
                        aria-label={`Delete ${asg.title}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-[var(--sos-text-primary)]">
                    {asg.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--sos-accent-cyan)]">
                    {asg.subject} · Weight {asg.weight} · Due {asg.dueDate}
                  </p>
                  {asg.description ? (
                    <p className="mt-2 line-clamp-2 text-xs text-[var(--sos-text-secondary)]">
                      {asg.description}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sos-border)] pt-3.5">
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${asg.title}`}
                      value={asg.status}
                      onChange={(e) =>
                        void updateAssignment(asg.id, {
                          status: e.target.value as AssignmentStatus,
                        })
                      }
                      className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-2.5 py-1 text-xs text-[var(--sos-text-primary)]"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setUploadingForId(asg.id);
                        fileInputRef.current?.click();
                      }}
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                      Attach
                    </Button>
                  </div>

                  <Button size="sm" variant="secondary" onClick={() => setDetailItem(asg)}>
                    <History className="h-3.5 w-3.5" />
                    Details ({asg.attachments.length})
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No assignments here"
          description="Create an assignment with instructions, deadlines, and attachments."
          action={
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              New Assignment
            </Button>
          }
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Assignment" : "New Assignment"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5 p-6">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Assignment title"
            className={INPUT_CLASS}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subjects.length > 0 ? (
              <select
                value={subjectId}
                onChange={(e) => handleSubjectSelect(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="">Custom subject...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            ) : null}
            <input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="Subject name"
              className={`${INPUT_CLASS} ${subjects.length === 0 ? "sm:col-span-2" : ""}`}
            />
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className={INPUT_CLASS}
          />
          <textarea
            rows={2}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Submission instructions or rubric notes..."
            className={INPUT_CLASS}
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <input
              type="date"
              value={dueDateIso}
              onChange={(e) => setDueDateIso(e.target.value)}
              className={INPUT_CLASS}
            />
            <input
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Weight (10%)"
              className={INPUT_CLASS}
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as AssignmentPriority)}
              className={INPUT_CLASS}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
              className={INPUT_CLASS}
            >
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Assignment PDF / Files & Reference Links
              </p>
              <div>
                <input
                  ref={modalPdfInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const localUrl = URL.createObjectURL(file);
                      setDraftLinks((prev) => [
                        ...prev,
                        {
                          id: `pdf-${prev.length + 1}-${file.name}`,
                          name: file.name,
                          url: localUrl,
                          kind: "file",
                        },
                      ]);
                    }
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => modalPdfInputRef.current?.click()}
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  Attach PDF / File
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              <input
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Link label"
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <Button type="button" size="sm" variant="secondary" onClick={addDraftLink}>
                Add Link
              </Button>
            </div>
            {draftLinks.length > 0 ? (
              <ul className="space-y-1 pt-1">
                {draftLinks.map((lnk) => (
                  <li key={lnk.id} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 truncate text-[var(--sos-accent-cyan)]">
                      {lnk.kind === "file" ? (
                        <Paperclip className="h-3 w-3 shrink-0 text-[var(--sos-accent-purple)]" />
                      ) : (
                        <Link2 className="h-3 w-3 shrink-0" />
                      )}
                      <span className="truncate">{lnk.name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftLinks((prev) => prev.filter((item) => item.id !== lnk.id))
                      }
                      className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingId ? "Update Assignment" : "Save Assignment"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details & Submission History Modal */}
      <Modal
        open={Boolean(liveDetail)}
        onClose={() => setDetailItem(null)}
        title={liveDetail?.title ?? "Assignment Details"}
        description={liveDetail ? `${liveDetail.subject} · Due ${liveDetail.dueDate}` : undefined}
        maxWidthClass="max-w-xl"
      >
        {liveDetail ? (
          <div className="space-y-4 p-6 text-sm">
            {liveDetail.instructions ? (
              <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3.5">
                <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                  Instructions
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--sos-text-secondary)]">
                  {liveDetail.instructions}
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                Attachments & Reference Links ({liveDetail.attachments.length})
              </p>
              {liveDetail.attachments.length > 0 ? (
                <ul className="space-y-1.5">
                  {liveDetail.attachments.map((att) => (
                    <li
                      key={att.id}
                      className="flex items-center justify-between rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 truncate">
                        {att.kind === "file" ? (
                          <Paperclip className="h-3.5 w-3.5 text-[var(--sos-accent-purple)]" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" />
                        )}
                        <span className="truncate">{att.name}</span>
                      </span>
                      {att.url ? (
                        <div className="flex items-center gap-2">
                          {att.kind === "file" && (isPdfFile(att.name) || isImageFile(att.name)) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setPreviewPdf({ name: att.name, url: att.url })}
                            >
                              {isImageFile(att.name) ? "Preview Image" : "Preview PDF"}
                            </Button>
                          ) : null}
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[var(--sos-accent-cyan)] hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      ) : (
                        <Badge variant="outline">Stored</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--sos-text-muted)]">No files or links attached.</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                Submission History
              </p>
              {liveDetail.submissionHistory.length > 0 ? (
                <ul className="space-y-1.5">
                  {liveDetail.submissionHistory.map((h) => (
                    <li
                      key={h.id}
                      className="flex items-center justify-between rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] px-3 py-2 text-xs"
                    >
                      <span>
                        <Badge variant={STATUS_BADGE[h.status]} className="mr-2">
                          {h.status}
                        </Badge>
                        {h.note}
                      </span>
                      <span className="text-[11px] text-[var(--sos-text-muted)]">
                        {h.timestamp}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--sos-text-muted)]">No submission events yet.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
      {/* Inline PDF / Image Preview Modal */}
      <Modal
        open={Boolean(previewPdf)}
        onClose={() => setPreviewPdf(null)}
        title={previewPdf?.name ?? "Attachment Preview"}
        maxWidthClass="max-w-3xl"
      >
        <div className="p-6">
          {previewPdf && isImageFile(previewPdf.name) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewPdf.url}
              alt={previewPdf.name}
              className="max-h-[460px] w-full rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] object-contain"
            />
          ) : previewPdf ? (
            <iframe
              src={previewPdf.url}
              title={previewPdf.name}
              className="h-[460px] w-full rounded border border-[var(--sos-border)] bg-white"
            />
          ) : null}
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) void deleteAssignment(confirmDeleteId);
        }}
        title="Delete assignment?"
        description="This permanently removes the assignment, its attached files, and submission history."
      />
    </div>
  );
}
