"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  CheckSquare,
  Code,
  Download,
  Eye,
  FileText,
  Folder,
  Heading2,
  History,
  ImagePlus,
  Italic,
  Link2,
  NotebookPen,
  Paperclip,
  Pin,
  Plus,
  Search,
  Share2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { useWorkspace } from "@/context/workspace-context";
import { uploadFileToLocalStore } from "@/lib/storage/client-upload";
import type { ExtractedDocument, NoteMediaAttachment, RichNoteMeta } from "@/types/knowledge";

let noteMediaSeq = 0;
function nextMediaId(): string {
  noteMediaSeq += 1;
  return `nm-${noteMediaSeq}`;
}

async function fileToPreviewUrl(file: File): Promise<string> {
  try {
    const saved = await uploadFileToLocalStore(file);
    return saved.url;
  } catch {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : URL.createObjectURL(file));
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });
  }
}

const NOTES_META_KEY = "studentos_phase6_notes_meta";
const DOCS_STORAGE_KEY = "studentos_phase6_extracted_docs";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function NotesView() {
  const { notes, subjects, openQuickAdd, addNote, updateNote, deleteNote, showToast } = useWorkspace();

  const [selectedId, setSelectedId] = useState<string>(notes[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [folderFilter, setFolderFilter] = useState<string>("All");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [editorMode, setEditorMode] = useState<"split" | "edit" | "preview">("split");

  const [metaMap, setMetaMap] = useState<Record<string, RichNoteMeta>>(() =>
    readStorage<Record<string, RichNoteMeta>>(NOTES_META_KEY, {})
  );

  const [draftTitle, setDraftTitle] = useState(notes[0]?.title ?? "");
  const [draftBody, setDraftBody] = useState(notes[0]?.excerpt ?? "");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaSubject, setMediaSubject] = useState(subjects[0]?.name ?? "General");
  const [mediaTopic, setMediaTopic] = useState("");
  const [pendingMediaFiles, setPendingMediaFiles] = useState<NoteMediaAttachment[]>([]);
  const [previewMedia, setPreviewMedia] = useState<NoteMediaAttachment | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const inlineMediaInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const extractedDocs = useMemo(
    () => readStorage<ExtractedDocument[]>(DOCS_STORAGE_KEY, []),
    []
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(NOTES_META_KEY, JSON.stringify(metaMap));
    }
  }, [metaMap]);

  const folders = useMemo(() => {
    const set = new Set<string>(["General", "Revision", "Assignments"]);
    subjects.forEach((s) => set.add(s.name));
    Object.values(metaMap).forEach((m) => {
      if (m.folder) set.add(m.folder);
    });
    return Array.from(set);
  }, [subjects, metaMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        const meta = metaMap[n.id] ?? {};
        if (onlyFavorites && !meta.isFavorite) return false;
        if (folderFilter !== "All" && (meta.folder ?? n.category) !== folderFilter) {
          return false;
        }
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q) ||
          (meta.topic ?? "").toLowerCase().includes(q) ||
          n.excerpt.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        const aPin = metaMap[a.id]?.isPinned ? 1 : 0;
        const bPin = metaMap[b.id]?.isPinned ? 1 : 0;
        return bPin - aPin;
      });
  }, [notes, metaMap, onlyFavorites, folderFilter, search]);

  const activeNote = filtered.find((n) => n.id === selectedId) ?? filtered[0] ?? null;
  const activeMeta = activeNote ? metaMap[activeNote.id] ?? {} : {};

  const selectNote = (note: (typeof notes)[number]) => {
    setSelectedId(note.id);
    setDraftTitle(note.title);
    setDraftBody(note.excerpt);
    setSaveState("idle");
  };

  // Debounced autosave
  useEffect(() => {
    if (!activeNote) return;
    if (draftTitle === activeNote.title && draftBody === activeNote.excerpt) return;
    if (!draftTitle.trim()) return;

    const timer = setTimeout(() => {
      void updateNote(activeNote.id, {
        title: draftTitle.trim(),
        excerpt: draftBody,
      }).then(() => {
        setSaveState("saved");
      });
    }, 900);

    return () => clearTimeout(timer);
  }, [activeNote, draftTitle, draftBody, updateNote]);

  const updateMeta = (noteId: string, patch: Partial<RichNoteMeta>) => {
    setMetaMap((prev) => ({
      ...prev,
      [noteId]: { ...(prev[noteId] ?? {}), ...patch },
    }));
  };

  const saveVersionSnapshot = () => {
    if (!activeNote) return;
    const versions = activeMeta.versions ?? [];
    updateMeta(activeNote.id, {
      versions: [
        {
          id: `ver-${Date.now()}`,
          title: draftTitle || activeNote.title,
          body: draftBody || activeNote.excerpt,
          savedAt: new Date().toLocaleString(),
        },
        ...versions.slice(0, 14),
      ],
    });
    showToast("Version snapshot saved");
  };

  const insertSnippet = (before: string, after = "") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draftBody.slice(start, end);
    const next =
      draftBody.slice(0, start) + before + selected + after + draftBody.slice(end);
    setDraftBody(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    }, 0);
  };

  const handleExportPdf = () => {
    if (!activeNote) return;
    const win = window.open("", "_blank", "width=850,height=900");
    if (!win) return;
    const safeTitle = (draftTitle || activeNote.title).replace(/</g, "&lt;");
    const safeBody = (draftBody || activeNote.excerpt)
      .replace(/</g, "&lt;")
      .replace(/\n/g, "<br/>");
    win.document.write(`<!doctype html><html><head><title>${safeTitle}</title>
      <style>body{font-family:system-ui,sans-serif;max-width:740px;margin:40px auto;line-height:1.6;color:#111}h1{border-bottom:1px solid #ddd;padding-bottom:8px}.meta{color:#555;font-size:12px;margin-bottom:24px}</style>
      </head><body><h1>${safeTitle}</h1><div class="meta">${activeMeta.folder ?? activeNote.category} · Exported from StudentOS</div><div>${safeBody}</div></body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleGenerateShareLink = (permission: "private" | "view" | "edit") => {
    if (!activeNote) return;
    const token =
      permission === "private"
        ? undefined
        : activeMeta.shareToken ?? crypto.randomUUID().slice(0, 10);
    updateMeta(activeNote.id, {
      sharePermission: permission,
      shareToken: token,
    });
    if (token) {
      const shareUrl = `${window.location.origin}/notes?share=${token}`;
      void navigator.clipboard.writeText(shareUrl);
      toastCopyShare(permission);
    }
  };

  const toastCopyShare = (permission: "private" | "view" | "edit") => {
    showToast("Share link copied", `Permission: ${permission.toUpperCase()}`);
  };

  const handleStageMediaFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const subj = mediaSubject.trim() || "General";
    const topic = mediaTopic.trim() || "General Topic";
    const created: NoteMediaAttachment[] = [];

    for (const file of Array.from(files)) {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const dataUrl = await fileToPreviewUrl(file);
      created.push({
        id: nextMediaId(),
        name: file.name,
        kind: isPdf ? "pdf" : "image",
        mimeType: file.type || (isPdf ? "application/pdf" : "image/png"),
        dataUrl,
        subject: subj,
        topic,
        addedAt: new Date().toLocaleDateString(),
      });
    }
    setPendingMediaFiles((prev) => [...prev, ...created]);
  };

  const handleSaveMediaAsNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingMediaFiles.length === 0) return;
    const subj = mediaSubject.trim() || "General";
    const topic = mediaTopic.trim() || "Class Notes";

    // Create note or attach to matching existing note by subject+topic
    const noteTitle = `${topic} (${subj})`;
    await addNote({
      title: noteTitle,
      category: subj,
      excerpt: `Attached ${pendingMediaFiles.length} note file(s) for **${subj} — ${topic}**.`,
    });

    // Attach media to the newly created note or store in metaMap keyed by latest note on next render
    // Also attach to currently selected note if user prefers, or find by title
    const syntheticKey = `pending-${noteTitle}`;
    updateMeta(syntheticKey, {
      folder: subj,
      topic,
      mediaFiles: pendingMediaFiles,
    });

    showToast(
      "PDF & Photo notes saved",
      `Saved ${pendingMediaFiles.length} file(s) under ${subj} · ${topic}.`
    );
    setPendingMediaFiles([]);
    setMediaTopic("");
    setMediaModalOpen(false);
  };

  const handleAttachMediaToActiveNote = async (files: FileList | null) => {
    if (!activeNote || !files || files.length === 0) return;
    const subj = activeMeta.folder ?? activeNote.category;
    const topic = activeMeta.topic ?? activeNote.title;
    const added: NoteMediaAttachment[] = [];
    for (const file of Array.from(files)) {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const dataUrl = await fileToPreviewUrl(file);
      added.push({
        id: nextMediaId(),
        name: file.name,
        kind: isPdf ? "pdf" : "image",
        mimeType: file.type || (isPdf ? "application/pdf" : "image/png"),
        dataUrl,
        subject: subj,
        topic,
        addedAt: new Date().toLocaleDateString(),
      });
    }
    updateMeta(activeNote.id, {
      mediaFiles: [...(activeMeta.mediaFiles ?? []), ...added],
    });
    showToast("Media attached", `Added ${added.length} file(s) to ${activeNote.title}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Notes"
        description="Notion-inspired Markdown & rich-text workspace with autosave, folders, version history, PDF export, and sharing."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--sos-text-muted)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="h-9 w-44 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] pl-8 pr-3 text-xs text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setMediaSubject(subjects[0]?.name ?? "General");
                setMediaModalOpen(true);
              }}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add PDF / Photo Notes
            </Button>
            <Button variant="primary" size="sm" onClick={() => openQuickAdd("note")}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Note
            </Button>
          </div>
        }
      />

      {/* Filter Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <Folder className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" />
          <select
            aria-label="Filter by folder"
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1 text-xs text-[var(--sos-text-primary)]"
          >
            <option value="All">All Folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-[var(--sos-radius-sm)] border px-2.5 py-1 text-xs cursor-pointer ${
              onlyFavorites
                ? "border-[var(--sos-status-warning)] bg-[var(--sos-status-warning-muted)] text-[var(--sos-status-warning)]"
                : "border-[var(--sos-border)] text-[var(--sos-text-secondary)]"
            }`}
          >
            <Star className="h-3 w-3" />
            Favorites
          </button>
        </div>

        <div className="inline-flex rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-0.5">
          {(["split", "edit", "preview"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setEditorMode(m)}
              className={`rounded px-2.5 py-1 text-xs font-medium capitalize cursor-pointer ${
                editorMode === m
                  ? "bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                  : "text-[var(--sos-text-secondary)]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </Card>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* LEFT: NOTE LIST */}
          <div className="space-y-2.5 lg:col-span-4">
            {filtered.map((note) => {
              const selected = activeNote?.id === note.id;
              const meta = metaMap[note.id] ?? {};
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => selectNote(note)}
                  className={`w-full rounded-[var(--sos-radius-lg)] border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? "border-[var(--sos-border-accent)] bg-[var(--sos-bg-elevated)]"
                      : "border-[var(--sos-border)] bg-[var(--sos-bg-card)] hover:border-[var(--sos-border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="purple">{meta.folder ?? note.category}</Badge>
                      {meta.topic ? <Badge variant="cyan">{meta.topic}</Badge> : null}
                      {meta.isPinned ? <Pin className="h-3 w-3 text-[var(--sos-accent-cyan)]" /> : null}
                      {meta.isFavorite ? <Star className="h-3 w-3 text-[var(--sos-status-warning)]" /> : null}
                    </div>
                    <span className="text-[11px] text-[var(--sos-text-muted)]">{note.updatedAt}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--sos-text-primary)]">
                    {note.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--sos-text-secondary)]">
                    {note.excerpt}
                  </p>
                </button>
              );
            })}
          </div>

          {/* RIGHT: NOTION-STYLE EDITOR */}
          <Card elevated className="p-5 lg:col-span-8">
            {activeNote ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sos-border)] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Note folder"
                      value={activeMeta.folder ?? activeNote.category}
                      onChange={(e) => updateMeta(activeNote.id, { folder: e.target.value })}
                      className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2 py-1 text-xs text-[var(--sos-text-primary)]"
                    >
                      {folders.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Note topic"
                      value={activeMeta.topic ?? ""}
                      onChange={(e) => updateMeta(activeNote.id, { topic: e.target.value })}
                      placeholder="Topic (e.g., B+ Trees)"
                      className="w-36 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2 py-1 text-xs text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)]"
                    />
                    <span className="text-[11px] text-[var(--sos-text-muted)]">
                      {saveState === "saving"
                        ? "Autosaving..."
                        : saveState === "saved"
                        ? "Autosaved"
                        : activeNote.updatedAt}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      title="Pin note"
                      onClick={() =>
                        updateMeta(activeNote.id, { isPinned: !activeMeta.isPinned })
                      }
                      className={`rounded p-1.5 cursor-pointer ${
                        activeMeta.isPinned
                          ? "bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]"
                          : "text-[var(--sos-text-muted)] hover:bg-white/[0.06]"
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Favorite note"
                      onClick={() =>
                        updateMeta(activeNote.id, { isFavorite: !activeMeta.isFavorite })
                      }
                      className={`rounded p-1.5 cursor-pointer ${
                        activeMeta.isFavorite
                          ? "bg-[var(--sos-status-warning-muted)] text-[var(--sos-status-warning)]"
                          : "text-[var(--sos-text-muted)] hover:bg-white/[0.06]"
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    <input
                      ref={inlineMediaInputRef}
                      type="file"
                      multiple
                      accept=".pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleAttachMediaToActiveNote(e.target.files);
                        e.target.value = "";
                      }}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => inlineMediaInputRef.current?.click()}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Add PDF / Pic
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAttachOpen(true)}>
                      <Paperclip className="h-3.5 w-3.5" />
                      Attach ({activeMeta.attachmentNames?.length ?? 0})
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)}>
                      <History className="h-3.5 w-3.5" />
                      History
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setShareOpen(true)}>
                      <Share2 className="h-3.5 w-3.5" />
                      Share
                    </Button>
                    <Button size="sm" variant="secondary" onClick={handleExportPdf}>
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </Button>
                    <button
                      type="button"
                      onClick={() => void deleteNote(activeNote.id)}
                      aria-label="Delete note"
                      className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    setSaveState("saving");
                  }}
                  className="w-full bg-transparent text-xl font-semibold text-[var(--sos-text-primary)] focus:outline-none"
                  placeholder="Untitled Note"
                />

                {/* Formatting Toolbar */}
                {editorMode !== "preview" ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1.5">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertSnippet("## ")}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:bg-white/[0.06] cursor-pointer"
                        title="Heading"
                      >
                        <Heading2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet("**", "**")}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:bg-white/[0.06] cursor-pointer"
                        title="Bold"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet("*", "*")}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:bg-white/[0.06] cursor-pointer"
                        title="Italic"
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet("`", "`")}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:bg-white/[0.06] cursor-pointer"
                        title="Code"
                      >
                        <Code className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet("\n- [ ] ")}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:bg-white/[0.06] cursor-pointer"
                        title="Checklist"
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Button size="sm" variant="ghost" onClick={saveVersionSnapshot}>
                      Save Snapshot
                    </Button>
                  </div>
                ) : null}

                <div
                  className={`grid gap-4 ${
                    editorMode === "split" ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {editorMode !== "preview" ? (
                    <textarea
                      ref={textareaRef}
                      rows={13}
                      value={draftBody}
                      onChange={(e) => {
                        setDraftBody(e.target.value);
                        setSaveState("saving");
                      }}
                      placeholder="Write Markdown notes, formulas, code snippets, and checklists..."
                      className={`${INPUT_CLASS} font-mono text-xs leading-relaxed`}
                    />
                  ) : null}

                  {editorMode !== "edit" ? (
                    <div className="min-h-[260px] rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-4">
                      <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--sos-text-muted)]">
                        <Eye className="h-3 w-3" />
                        Live Markdown Preview
                      </div>
                      <MarkdownRenderer content={draftBody || "_Nothing written yet._"} />
                    </div>
                  ) : null}
                </div>

                {activeMeta.attachmentNames && activeMeta.attachmentNames.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-[var(--sos-border)] pt-3">
                    {activeMeta.attachmentNames.map((name) => (
                      <Badge key={name} variant="cyan">
                        <Paperclip className="mr-1 h-3 w-3" />
                        {name}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {(() => {
                  const directMedia = activeMeta.mediaFiles ?? [];
                  const pendingMedia = metaMap[`pending-${activeNote.title}`]?.mediaFiles ?? [];
                  const allMedia = [...directMedia, ...pendingMedia];
                  if (allMedia.length === 0) return null;

                  return (
                    <div className="space-y-2.5 border-t border-[var(--sos-border)] pt-3">
                      <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                        PDFs & Note Photos ({allMedia.length})
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {allMedia.map((m) => (
                          <div
                            key={m.id}
                            className="overflow-hidden rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]"
                          >
                            {m.kind === "image" ? (
                              <button
                                type="button"
                                onClick={() => setPreviewMedia(m)}
                                className="block w-full cursor-pointer"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={m.dataUrl}
                                  alt={m.name}
                                  className="h-36 w-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="flex h-20 items-center justify-center bg-[var(--sos-bg-primary)]/60">
                                <FileText className="h-8 w-8 text-[var(--sos-accent-purple)]" />
                              </div>
                            )}
                            <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                              <div className="min-w-0">
                                <p className="truncate font-medium text-[var(--sos-text-primary)]">
                                  {m.name}
                                </p>
                                <p className="truncate text-[10px] text-[var(--sos-text-muted)]">
                                  {m.subject} · {m.topic}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setPreviewMedia(m)}
                                >
                                  View
                                </Button>
                                <button
                                  type="button"
                                  aria-label={`Remove ${m.name}`}
                                  onClick={() => {
                                    updateMeta(activeNote.id, {
                                      mediaFiles: directMedia.filter((x) => x.id !== m.id),
                                    });
                                    if (pendingMedia.length > 0) {
                                      updateMeta(`pending-${activeNote.title}`, {
                                        mediaFiles: pendingMedia.filter((x) => x.id !== m.id),
                                      });
                                    }
                                  }}
                                  className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : null}
          </Card>
        </div>
      ) : (
        <EmptyState
          icon={<NotebookPen className="h-5 w-5" />}
          title="No notes match your search"
          description="Create a new study note or clear your folder/favorite filters."
          action={
            <Button variant="secondary" size="sm" onClick={() => openQuickAdd("note")}>
              Create Note
            </Button>
          }
        />
      )}

      {/* VERSION HISTORY MODAL */}
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Note Version History">
        <div className="space-y-3 p-6">
          {(activeMeta.versions ?? []).length > 0 ? (
            (activeMeta.versions ?? []).map((ver) => (
              <div
                key={ver.id}
                className="flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--sos-text-primary)]">
                    {ver.title}
                  </p>
                  <p className="text-[11px] text-[var(--sos-text-muted)]">{ver.savedAt}</p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setDraftTitle(ver.title);
                    setDraftBody(ver.body);
                    setHistoryOpen(false);
                  }}
                >
                  Restore
                </Button>
              </div>
            ))
          ) : (
            <p className="text-xs text-[var(--sos-text-muted)]">
              No saved snapshots yet. Click &ldquo;Save Snapshot&rdquo; in the toolbar to record a
              restore point.
            </p>
          )}
        </div>
      </Modal>

      {/* SHARE LINK MODAL */}
      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share Note & Permissions">
        <div className="space-y-4 p-6 text-xs">
          <p className="text-[var(--sos-text-secondary)]">
            Choose access permission for this note&apos;s share link:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {(["private", "view", "edit"] as const).map((perm) => (
              <Button
                key={perm}
                size="sm"
                variant={
                  (activeMeta.sharePermission ?? "private") === perm ? "primary" : "secondary"
                }
                onClick={() => handleGenerateShareLink(perm)}
              >
                {perm.toUpperCase()}
              </Button>
            ))}
          </div>
          {activeMeta.shareToken && activeMeta.sharePermission !== "private" ? (
            <div className="flex items-center gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-2.5">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-cyan)]" />
              <span className="truncate font-mono text-[11px] text-[var(--sos-text-primary)]">
                {`/notes?share=${activeMeta.shareToken}`}
              </span>
            </div>
          ) : null}
        </div>
      </Modal>

      {/* ATTACH DOCUMENT MODAL */}
      <Modal open={attachOpen} onClose={() => setAttachOpen(false)} title="Attach Document">
        <div className="space-y-3 p-6">
          {activeNote && extractedDocs.length > 0 ? (
            extractedDocs.map((doc) => {
              const attached = (activeMeta.attachmentNames ?? []).includes(doc.name);
              return (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 text-xs"
                >
                  <span className="truncate text-[var(--sos-text-primary)]">{doc.name}</span>
                  <Button
                    size="sm"
                    variant={attached ? "secondary" : "primary"}
                    onClick={() => {
                      const prev = activeMeta.attachmentNames ?? [];
                      updateMeta(activeNote.id, {
                        attachmentNames: attached
                          ? prev.filter((x) => x !== doc.name)
                          : [...prev, doc.name],
                      });
                    }}
                  >
                    {attached ? "Detach" : "Attach"}
                  </Button>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-[var(--sos-text-muted)]">
              Upload documents in AI Study Hub or Documents first to attach them to notes.
            </p>
          )}
        </div>
      </Modal>

      {/* ADD PDF / PHOTO NOTES BY SUBJECT & TOPIC MODAL */}
      <Modal
        open={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        title="Add PDF & Pictures of Notes"
        description="Save lecture PDFs or handwritten note photos organized by Subject and Topic."
      >
        <form onSubmit={handleSaveMediaAsNote} className="space-y-3.5 p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Subject
              </label>
              <select
                value={mediaSubject}
                onChange={(e) => setMediaSubject(e.target.value)}
                className={INPUT_CLASS}
              >
                {folders.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Topic
              </label>
              <input
                required
                value={mediaTopic}
                onChange={(e) => setMediaTopic(e.target.value)}
                placeholder="e.g., B+ Trees / CPU Scheduling"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <input
              ref={mediaInputRef}
              type="file"
              multiple
              accept=".pdf,image/*"
              className="hidden"
              onChange={(e) => {
                void handleStageMediaFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => mediaInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Select PDF(s) or Note Picture(s)
            </Button>
          </div>

          {pendingMediaFiles.length > 0 ? (
            <div className="max-h-40 space-y-1.5 overflow-y-auto rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-2.5 text-xs">
              {pendingMediaFiles.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[var(--sos-text-primary)]">
                    {f.kind.toUpperCase()} · {f.name}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingMediaFiles((prev) => prev.filter((x) => x.id !== f.id))
                    }
                    className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-3">
            <Button variant="ghost" size="sm" onClick={() => setMediaModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={pendingMediaFiles.length === 0}
            >
              Save to Notes ({pendingMediaFiles.length})
            </Button>
          </div>
        </form>
      </Modal>

      {/* PDF / IMAGE PREVIEW MODAL */}
      <Modal
        open={Boolean(previewMedia)}
        onClose={() => setPreviewMedia(null)}
        title={previewMedia?.name ?? "Note Attachment"}
        description={previewMedia ? `${previewMedia.subject} · ${previewMedia.topic}` : undefined}
        maxWidthClass="max-w-3xl"
      >
        <div className="p-6">
          {previewMedia?.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewMedia.dataUrl}
              alt={previewMedia.name}
              className="max-h-[520px] w-full rounded border border-[var(--sos-border)] object-contain"
            />
          ) : previewMedia?.kind === "pdf" ? (
            <iframe
              src={previewMedia.dataUrl}
              title={previewMedia.name}
              className="h-[500px] w-full rounded border border-[var(--sos-border)] bg-white"
            />
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
