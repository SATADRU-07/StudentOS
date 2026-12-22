"use client";

import { useEffect, useRef, useState } from "react";
import {
  Award,
  Bookmark,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  ImageIcon,
  Link2,
  Paperclip,
  Plus,
  Trash2,
  Trophy,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { uploadFileToLocalStore } from "@/lib/storage/client-upload";
import type { HackathonItem, InternshipItem, ProjectAttachment } from "@/types";

const CAREER_EXTRAS_KEY = "studentos_career_extras_v1";
const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

interface CareerAttachment {
  id: string;
  name: string;
  kind: "pdf" | "image" | "file";
  dataUrl: string;
  addedAt: string;
}

interface CareerLink {
  id: string;
  label: string;
  url: string;
}

interface CareerExtra {
  progress?: number;
  notes?: string;
  teamOrContact?: string;
  links?: CareerLink[];
  files?: CareerAttachment[];
}

let cSeq = 0;
function nextCareerId(prefix: string): string {
  cSeq += 1;
  return `${prefix}-${cSeq}`;
}

async function fileToDataOrObjectUrl(file: File): Promise<string> {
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

function useCareerExtras() {
  const [extras, setExtras] = useState<Record<string, CareerExtra>>(() => {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(CAREER_EXTRAS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, CareerExtra>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CAREER_EXTRAS_KEY, JSON.stringify(extras));
    }
  }, [extras]);

  const patchExtra = (id: string, patch: Partial<CareerExtra>) => {
    setExtras((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), ...patch },
    }));
  };

  return { extras, patchExtra };
}

function CareerDetailModal({
  open,
  onClose,
  title,
  subtitle,
  extra,
  onPatch,
  showProgressSlider = true,
  progressValue = 0,
  onProgressChange,
  contactLabel = "Team / Contact / Repo",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  extra: CareerExtra;
  onPatch: (patch: Partial<CareerExtra>) => void;
  showProgressSlider?: boolean;
  progressValue?: number;
  onProgressChange?: (val: number) => void;
  contactLabel?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [previewFile, setPreviewFile] = useState<CareerAttachment | null>(null);

  const files = extra.files ?? [];
  const links = extra.links ?? [];

  const handleAttachFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: CareerAttachment[] = [];
    for (const f of Array.from(fileList)) {
      const lower = f.name.toLowerCase();
      const kind: CareerAttachment["kind"] =
        f.type === "application/pdf" || lower.endsWith(".pdf")
          ? "pdf"
          : f.type.startsWith("image/") || /\.(png|jpg|jpeg|webp)$/i.test(lower)
          ? "image"
          : "file";
      const dataUrl = await fileToDataOrObjectUrl(f);
      added.push({
        id: nextCareerId("cf"),
        name: f.name,
        kind,
        dataUrl,
        addedAt: new Date().toLocaleDateString(),
      });
    }
    onPatch({ files: [...files, ...added] });
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={title}
        description={subtitle}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 p-6 text-xs">
          {showProgressSlider && onProgressChange ? (
            <div className="space-y-1.5 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--sos-text-primary)]">
                  Progress & Completion
                </span>
                <span className="font-mono text-[var(--sos-accent-cyan)]">{progressValue}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={progressValue}
                onChange={(e) => onProgressChange(Number(e.target.value))}
                className="w-full cursor-pointer accent-[var(--sos-accent-purple)]"
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="font-medium text-[var(--sos-text-secondary)]">{contactLabel}</label>
            <input
              value={extra.teamOrContact ?? ""}
              onChange={(e) => onPatch({ teamOrContact: e.target.value })}
              placeholder="Names, GitHub handle, recruiter email, etc."
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-[var(--sos-text-secondary)]">
              Detailed Notes, Milestones & Information
            </label>
            <textarea
              rows={4}
              value={extra.notes ?? ""}
              onChange={(e) => onPatch({ notes: e.target.value })}
              placeholder="Track architecture notes, interview rounds, deliverables, submission rules..."
              className={INPUT_CLASS}
            />
          </div>

          {/* Links */}
          <div className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
            <p className="font-semibold text-[var(--sos-text-primary)]">Links & URLs ({links.length})</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              <input
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Label (Repo / Portal)"
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className={`${INPUT_CLASS} sm:col-span-2`}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (!linkUrl.trim()) return;
                  onPatch({
                    links: [
                      ...links,
                      {
                        id: nextCareerId("cl"),
                        label: linkLabel.trim() || linkUrl.trim(),
                        url: linkUrl.trim(),
                      },
                    ],
                  });
                  setLinkLabel("");
                  setLinkUrl("");
                }}
              >
                Add Link
              </Button>
            </div>
            {links.length > 0 ? (
              <div className="space-y-1 pt-1">
                {links.map((lnk) => (
                  <div key={lnk.id} className="flex items-center justify-between gap-2">
                    <a
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 truncate text-[var(--sos-accent-cyan)] hover:underline"
                    >
                      <Link2 className="h-3 w-3 shrink-0" />
                      {lnk.label}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onPatch({ links: links.filter((x) => x.id !== lnk.id) })}
                      className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Files */}
          <div className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[var(--sos-text-primary)]">
                Files & Attachments ({files.length})
              </p>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept=".pdf,.docx,.pptx,.txt,.md,.zip,image/*"
                className="hidden"
                onChange={(e) => {
                  void handleAttachFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <Button type="button" size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" />
                Attach File
              </Button>
            </div>

            {files.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                {files.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-purple)]" />
                      <span className="truncate text-[var(--sos-text-primary)]">{f.name}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {f.kind === "pdf" || f.kind === "image" ? (
                        <Button size="sm" variant="ghost" onClick={() => setPreviewFile(f)}>
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      ) : null}
                      <a
                        href={f.dataUrl}
                        download={f.name}
                        className="rounded p-1 text-[var(--sos-text-secondary)] hover:text-[var(--sos-accent-cyan)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onPatch({ files: files.filter((x) => x.id !== f.id) })}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[var(--sos-text-muted)]">
                Attach PDFs, pitch decks, screenshots, offer letters, or certificates.
              </p>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name ?? "Attachment Preview"}
        maxWidthClass="max-w-3xl"
      >
        <div className="p-6">
          {previewFile?.kind === "pdf" ? (
            <iframe
              src={previewFile.dataUrl}
              title={previewFile.name}
              className="h-[500px] w-full rounded border border-[var(--sos-border)] bg-white"
            />
          ) : previewFile?.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewFile.dataUrl}
              alt={previewFile.name}
              className="max-h-[500px] w-full rounded border border-[var(--sos-border)] object-contain"
            />
          ) : null}
        </div>
      </Modal>
    </>
  );
}

export function ProjectsView() {
  const { projects, addProject, updateProjectProgress, deleteProject } = useWorkspace();
  const { extras, patchExtra } = useCareerExtras();
  const [filter, setFilter] = useState<"All" | "Active" | "Completed">("All");
  const [activeId, setActiveId] = useState<string | null>(null);

  // Create Project Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projStack, setProjStack] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [projFiles, setProjFiles] = useState<ProjectAttachment[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const projFileInputRef = useRef<HTMLInputElement>(null);

  const filtered =
    filter === "All" ? projects : projects.filter((p) => p.status === filter);
  const activeProj = projects.find((p) => p.id === activeId) ?? null;

  const handleUploadScreenshots = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setUploadingMedia(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(list)) {
        const url = await fileToDataOrObjectUrl(f);
        urls.push(url);
      }
      setScreenshots((prev) => [...prev, ...urls]);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUploadProjFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setUploadingMedia(true);
    try {
      const added: ProjectAttachment[] = [];
      for (const f of Array.from(list)) {
        const lower = f.name.toLowerCase();
        const kind: ProjectAttachment["kind"] =
          f.type === "application/pdf" || lower.endsWith(".pdf")
            ? "pdf"
            : f.type.startsWith("image/") || /\.(png|jpg|jpeg|webp)$/i.test(lower)
            ? "image"
            : "file";
        const dataUrl = await fileToDataOrObjectUrl(f);
        added.push({
          id: nextCareerId("pf"),
          name: f.name,
          kind,
          dataUrl,
          addedAt: new Date().toLocaleDateString(),
        });
      }
      setProjFiles((prev) => [...prev, ...added]);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    const stack = projStack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    await addProject({
      name: projName.trim(),
      description: projDesc.trim() || "Student build project",
      stack,
      websiteUrl: websiteUrl.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      coverImageUrl: screenshots[0],
      screenshots,
      files: projFiles,
    });

    setProjName("");
    setProjDesc("");
    setProjStack("");
    setWebsiteUrl("");
    setGithubUrl("");
    setScreenshots([]);
    setProjFiles([]);
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Projects"
        description="Showcase builds with project meta images, screenshots, live website & GitHub links, descriptions, and related files."
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Project
          </Button>
        }
      />

      <Tabs
        value={filter}
        onChange={setFilter}
        options={[
          { id: "All", label: "All", count: projects.length },
          { id: "Active", label: "Active", count: projects.filter((p) => p.status === "Active").length },
          { id: "Completed", label: "Completed", count: projects.filter((p) => p.status === "Completed").length },
        ]}
      />

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => {
            const ex = extras[proj.id] ?? {};
            const cover = proj.coverImageUrl || proj.screenshots?.[0];
            const totalFiles = (proj.files?.length ?? 0) + (ex.files?.length ?? 0);
            return (
              <Card key={proj.id} interactive className="flex flex-col justify-between overflow-hidden p-5">
                <div>
                  {cover ? (
                    <div className="-mx-5 -mt-5 mb-4 overflow-hidden border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cover}
                        alt={`${proj.name} preview`}
                        className="h-36 w-full object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={proj.status === "Completed" ? "success" : "purple"}>
                      {proj.status}
                    </Badge>
                    <span className="font-mono text-xs text-[var(--sos-text-primary)]">
                      {proj.progress}%
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[var(--sos-text-primary)]">
                    {proj.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                    {proj.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {proj.stack.map((tech) => (
                      <Badge key={tech} variant="outline">
                        {tech}
                      </Badge>
                    ))}
                    {(proj.screenshots?.length ?? 0) > 0 ? (
                      <Badge variant="cyan">
                        <ImageIcon className="mr-1 h-3 w-3" />
                        {proj.screenshots?.length} image(s)
                      </Badge>
                    ) : null}
                    {totalFiles > 0 ? (
                      <Badge variant="cyan">
                        <Paperclip className="mr-1 h-3 w-3" />
                        {totalFiles} file(s)
                      </Badge>
                    ) : null}
                  </div>

                  {proj.websiteUrl || proj.githubUrl ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {proj.websiteUrl ? (
                        <a
                          href={proj.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1 text-[11px] font-medium text-[var(--sos-accent-cyan)] hover:border-[var(--sos-accent-cyan)]"
                        >
                          <Globe className="h-3 w-3" />
                          Live Site
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : null}
                      {proj.githubUrl ? (
                        <a
                          href={proj.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1 text-[11px] font-medium text-[var(--sos-text-primary)] hover:border-[var(--sos-accent-purple)]"
                        >
                          <Code2 className="h-3 w-3" />
                          GitHub
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 space-y-3 border-t border-[var(--sos-border)] pt-3.5">
                  <ProgressBar
                    value={proj.progress}
                    accent={proj.status === "Completed" ? "success" : "cyan"}
                  />
                  <div className="flex flex-wrap justify-between gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setActiveId(proj.id)}>
                      Files & Details
                    </Button>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void updateProjectProgress(proj.id, proj.progress + 10)}
                        disabled={proj.progress >= 100}
                      >
                        +10%
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void deleteProject(proj.id)}
                        aria-label={`Delete ${proj.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[var(--sos-status-danger)]" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects yet"
          description="Add your first personal or academic build with screenshots, website & GitHub links, description, and files."
          action={
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New Project
            </Button>
          }
        />
      )}

      {/* New Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Project"
        description="Add project name, meta images/screenshots, website & GitHub links, description, and related files."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateProject} className="space-y-4 p-6 text-xs">
          <div className="space-y-1.5">
            <label className="font-medium text-[var(--sos-text-secondary)]">Project Name</label>
            <input
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="e.g., Project One — Campus AI Navigator"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-[var(--sos-text-secondary)]">Description</label>
            <textarea
              rows={3}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="What does this project do, architecture, and key outcomes..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--sos-text-secondary)]">Website / Live URL</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://myproject.vercel.app"
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-medium text-[var(--sos-text-secondary)]">GitHub Link</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-[var(--sos-text-secondary)]">Tech Stack (comma-separated)</label>
            <input
              value={projStack}
              onChange={(e) => setProjStack(e.target.value)}
              placeholder="Next.js, TypeScript, Tailwind CSS, Supabase"
              className={INPUT_CLASS}
            />
          </div>

          {/* Meta Images & Screenshots */}
          <div className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--sos-text-primary)]">
                Meta Images & Screenshots ({screenshots.length})
              </span>
              <input
                ref={screenshotInputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadScreenshots(e.target.files);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={uploadingMedia}
                onClick={() => screenshotInputRef.current?.click()}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Add Screenshots
              </Button>
            </div>
            {screenshots.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {screenshots.map((url, idx) => (
                  <div key={`${url}-${idx}`} className="group relative overflow-hidden rounded border border-[var(--sos-border)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Screenshot ${idx + 1}`} className="h-20 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setScreenshots((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 rounded bg-black/70 p-1 text-white hover:text-[var(--sos-status-danger)] cursor-pointer"
                      aria-label="Remove screenshot"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[var(--sos-text-muted)]">Upload website cover image or UI screenshots (PNG, JPG, WEBP).</p>
            )}
          </div>

          {/* Related Files */}
          <div className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[var(--sos-text-primary)]">
                Related Files ({projFiles.length})
              </span>
              <input
                ref={projFileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.pptx,.txt,.md,.zip,image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadProjFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={uploadingMedia}
                onClick={() => projFileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                Attach Files
              </Button>
            </div>
            {projFiles.length > 0 ? (
              <div className="space-y-1">
                {projFiles.map((f) => (
                  <div key={f.id} className="flex items-center justify-between rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-2.5 py-1.5">
                    <span className="truncate text-[var(--sos-text-primary)]">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setProjFiles((prev) => prev.filter((x) => x.id !== f.id))}
                      className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[var(--sos-text-muted)]">Attach documentation PDFs, architecture diagrams, or source archives.</p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-3">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={uploadingMedia}>
              Save Project
            </Button>
          </div>
        </form>
      </Modal>

      {activeProj ? (
        <CareerDetailModal
          open={Boolean(activeProj)}
          onClose={() => setActiveId(null)}
          title={activeProj.name}
          subtitle={activeProj.stack.join(" · ") || activeProj.status}
          extra={{
            ...(extras[activeProj.id] ?? {}),
            links: [
              ...(activeProj.websiteUrl
                ? [{ id: "proj-web", label: "Live Website", url: activeProj.websiteUrl }]
                : []),
              ...(activeProj.githubUrl
                ? [{ id: "proj-gh", label: "GitHub Repository", url: activeProj.githubUrl }]
                : []),
              ...(extras[activeProj.id]?.links ?? []),
            ],
            files: [...(activeProj.files ?? []), ...(extras[activeProj.id]?.files ?? [])],
          }}
          onPatch={(p) => patchExtra(activeProj.id, p)}
          progressValue={activeProj.progress}
          onProgressChange={(val) => void updateProjectProgress(activeProj.id, val)}
          contactLabel="Team Members / Repository"
        />
      ) : null}
    </div>
  );
}

export function InternshipsView() {
  const { internships, addInternship, updateInternshipStatus, deleteInternship } = useWorkspace();
  const { extras, patchExtra } = useCareerExtras();
  const [tab, setTab] = useState<"All" | InternshipItem["status"]>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [stipend, setStipend] = useState("");
  const [deadline, setDeadline] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const filtered =
    tab === "All" ? internships : internships.filter((i) => i.status === tab);
  const activeIntern = internships.find((i) => i.id === activeId) ?? null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim() || !company.trim()) return;
    await addInternship({ role: role.trim(), company: company.trim(), location, stipend, deadline });
    setRole("");
    setCompany("");
    setLocation("");
    setStipend("");
    setDeadline("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Internships"
        description="Manage roles, application progress, interview notes, and offer/resume files."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Role
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { id: "All", label: "All", count: internships.length },
          { id: "Saved", label: "Saved", count: internships.filter((i) => i.status === "Saved").length },
          { id: "Applied", label: "Applied", count: internships.filter((i) => i.status === "Applied").length },
          { id: "Interviewing", label: "Interviewing", count: internships.filter((i) => i.status === "Interviewing").length },
        ]}
      />

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const ex = extras[item.id] ?? {};
            const progress =
              ex.progress ??
              (item.status === "Interviewing" ? 75 : item.status === "Applied" ? 40 : 15);
            return (
              <Card key={item.id} interactive className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(245,184,92,0.3)] bg-[var(--sos-status-warning-muted)] font-semibold text-[var(--sos-status-warning)]">
                      {item.logoMark}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                        {item.role}
                      </h3>
                      <p className="text-xs text-[var(--sos-text-secondary)]">
                        {item.company} · {item.location} · {item.stipend}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={
                        item.status === "Interviewing"
                          ? "success"
                          : item.status === "Applied"
                          ? "cyan"
                          : "purple"
                      }
                    >
                      {item.status}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => void deleteInternship(item.id)}
                      aria-label={`Delete ${item.role}`}
                      className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--sos-text-muted)]">
                    <span>Application Progress</span>
                    <span className="font-mono text-[var(--sos-text-primary)]">{progress}%</span>
                  </div>
                  <ProgressBar value={progress} accent="cyan" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sos-border)] pt-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--sos-text-muted)]">{item.deadline}</span>
                    {(ex.files?.length ?? 0) > 0 ? (
                      <Badge variant="outline">{ex.files?.length} file(s)</Badge>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setActiveId(item.id)}>
                      Files & Notes
                    </Button>
                    {(["Saved", "Applied", "Interviewing"] as const).map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={item.status === status ? "primary" : "ghost"}
                        onClick={() => void updateInternshipStatus(item.id, status)}
                      >
                        {status}
                      </Button>
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No internships tracked yet"
          description="Save an internship role to track progress, deadlines, files, and interview rounds."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Internship
            </Button>
          }
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Internship Role">
        <form onSubmit={handleAdd} className="space-y-3 p-6">
          <input required value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role Title (e.g., SDE Intern)" className={INPUT_CLASS} />
          <input required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" className={INPUT_CLASS} />
          <div className="grid grid-cols-2 gap-3">
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={INPUT_CLASS} />
            <input value={stipend} onChange={(e) => setStipend(e.target.value)} placeholder="Compensation (Optional)" className={INPUT_CLASS} />
          </div>
          <input value={deadline} onChange={(e) => setDeadline(e.target.value)} placeholder="Deadline (e.g., Feb 15)" className={INPUT_CLASS} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Save Role</Button>
          </div>
        </form>
      </Modal>

      {activeIntern ? (
        <CareerDetailModal
          open={Boolean(activeIntern)}
          onClose={() => setActiveId(null)}
          title={`${activeIntern.role} — ${activeIntern.company}`}
          subtitle={`${activeIntern.location} · ${activeIntern.stipend} · Due ${activeIntern.deadline}`}
          extra={extras[activeIntern.id] ?? {}}
          onPatch={(p) => patchExtra(activeIntern.id, p)}
          progressValue={
            extras[activeIntern.id]?.progress ??
            (activeIntern.status === "Interviewing"
              ? 75
              : activeIntern.status === "Applied"
              ? 40
              : 15)
          }
          onProgressChange={(val) => patchExtra(activeIntern.id, { progress: val })}
          contactLabel="Recruiter / Referral Contact"
        />
      ) : null}
    </div>
  );
}

export function HackathonsView() {
  const { hackathons, addHackathon, toggleHackathonSaved } = useWorkspace();
  const { extras, patchExtra } = useCareerExtras();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [mode, setMode] = useState<HackathonItem["mode"]>("Hybrid");
  const [deadline, setDeadline] = useState("");
  const [prizePool, setPrizePool] = useState("");
  const [description, setDescription] = useState("");
  const [certificateType, setCertificateType] =
    useState<NonNullable<HackathonItem["certificateType"]>>("Participation");
  const [certificateUrl, setCertificateUrl] = useState("");
  const [certificateName, setCertificateName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingHackMedia, setUploadingHackMedia] = useState(false);
  const certInputRef = useRef<HTMLInputElement>(null);
  const hackImageInputRef = useRef<HTMLInputElement>(null);
  const [previewCert, setPreviewCert] = useState<{ title: string; url: string; name?: string } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const activeHack = hackathons.find((h) => h.id === activeId) ?? null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addHackathon({
      name: name.trim(),
      organizer,
      mode,
      deadline,
      prizePool,
      description: description.trim() || undefined,
      certificateType,
      certificateUrl: certificateUrl || undefined,
      certificateName: certificateName || undefined,
      imageUrl: imageUrl || undefined,
    });
    setName("");
    setOrganizer("");
    setDeadline("");
    setPrizePool("");
    setDescription("");
    setCertificateType("Participation");
    setCertificateUrl("");
    setCertificateName("");
    setImageUrl("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hackathons"
        description="Log hackathons, participation or winner certificates, event images, and project descriptions."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Hackathon
          </Button>
        }
      />

      {hackathons.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {hackathons.map((hack) => {
            const ex = extras[hack.id] ?? {};
            const progress = ex.progress ?? 0;
            return (
              <Card key={hack.id} interactive className="flex flex-col justify-between overflow-hidden p-5">
                <div>
                  {hack.imageUrl ? (
                    <div className="-mx-5 -mt-5 mb-4 overflow-hidden border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={hack.imageUrl}
                        alt={hack.name}
                        className="h-36 w-full object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="cyan">{hack.mode}</Badge>
                      {hack.certificateType && hack.certificateType !== "None" ? (
                        <Badge variant={hack.certificateType === "Winner" ? "success" : "purple"}>
                          <Award className="mr-1 h-3 w-3" />
                          {hack.certificateType}
                        </Badge>
                      ) : null}
                    </div>
                    <Badge variant="outline">{hack.prizePool}</Badge>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[var(--sos-text-primary)]">
                    {hack.name}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                    Hosted by {hack.organizer}
                  </p>
                  {hack.description ? (
                    <p className="mt-2 text-xs text-[var(--sos-text-secondary)]">
                      {hack.description}
                    </p>
                  ) : null}
                  {ex.teamOrContact ? (
                    <p className="mt-1 text-[11px] text-[var(--sos-accent-cyan)]">
                      Team: {ex.teamOrContact}
                    </p>
                  ) : null}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-[var(--sos-text-muted)]">
                      <span>Build Progress</span>
                      <span className="font-mono text-[var(--sos-text-primary)]">{progress}%</span>
                    </div>
                    <ProgressBar value={progress} accent="purple" />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sos-border)] pt-3.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[var(--sos-accent-purple)]">
                      {hack.deadline}
                    </span>
                    {(ex.files?.length ?? 0) > 0 ? (
                      <Badge variant="outline">{ex.files?.length} file(s)</Badge>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {hack.certificateUrl ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setPreviewCert({
                            title: `${hack.name} — ${hack.certificateType ?? "Certificate"}`,
                            url: hack.certificateUrl!,
                            name: hack.certificateName,
                          })
                        }
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Certificate
                      </Button>
                    ) : null}
                    <Button size="sm" variant="secondary" onClick={() => setActiveId(hack.id)}>
                      Files & Details
                    </Button>
                    <Button
                      size="sm"
                      variant={hack.saved ? "primary" : "ghost"}
                      onClick={() => void toggleHackathonSaved(hack.id)}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      {hack.saved ? "Saved" : "Save"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No hackathons saved yet"
          description="Add hackathons with your participation or winner certificate, event image, and description."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Hackathon
            </Button>
          }
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Hackathon"
        description="Save hackathon details, participation or winner certificate, event image, and description."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleAdd} className="space-y-3 p-6 text-xs">
          <div className="space-y-1">
            <label className="font-medium text-[var(--sos-text-secondary)]">Hackathon Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Smart India Hackathon 2026" className={INPUT_CLASS} />
          </div>
          <div className="space-y-1">
            <label className="font-medium text-[var(--sos-text-secondary)]">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What you built, problem statement, outcome, or experience..."
              className={INPUT_CLASS}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Organizer" className={INPUT_CLASS} />
            <select
              value={certificateType}
              onChange={(e) =>
                setCertificateType(e.target.value as NonNullable<HackathonItem["certificateType"]>)
              }
              className={INPUT_CLASS}
            >
              <option value="Participation">Participation Certificate</option>
              <option value="Winner">Winner Certificate</option>
              <option value="Finalist">Finalist Certificate</option>
              <option value="None">No Certificate Yet</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select value={mode} onChange={(e) => setMode(e.target.value as HackathonItem["mode"])} className={INPUT_CLASS}>
              <option value="Hybrid">Hybrid</option>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </select>
            <input value={prizePool} onChange={(e) => setPrizePool(e.target.value)} placeholder="Prize / Rank (Optional)" className={INPUT_CLASS} />
            <input value={deadline} onChange={(e) => setDeadline(e.target.value)} placeholder="Date / Deadline" className={INPUT_CLASS} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
              <p className="font-semibold text-[var(--sos-text-primary)]">Certificate (PDF / Image)</p>
              <input
                ref={certInputRef}
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingHackMedia(true);
                  try {
                    const url = await fileToDataOrObjectUrl(file);
                    setCertificateUrl(url);
                    setCertificateName(file.name);
                  } finally {
                    setUploadingHackMedia(false);
                    e.target.value = "";
                  }
                }}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-[var(--sos-text-muted)]">
                  {certificateName || "No certificate uploaded"}
                </span>
                <Button type="button" size="sm" variant="secondary" disabled={uploadingHackMedia} onClick={() => certInputRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" />
                  Upload
                </Button>
              </div>
            </div>

            <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3">
              <p className="font-semibold text-[var(--sos-text-primary)]">Hackathon Image / Photo</p>
              <input
                ref={hackImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingHackMedia(true);
                  try {
                    const url = await fileToDataOrObjectUrl(file);
                    setImageUrl(url);
                  } finally {
                    setUploadingHackMedia(false);
                    e.target.value = "";
                  }
                }}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-[var(--sos-text-muted)]">
                  {imageUrl ? "Image attached" : "No image uploaded"}
                </span>
                <Button type="button" size="sm" variant="secondary" disabled={uploadingHackMedia} onClick={() => hackImageInputRef.current?.click()}>
                  <ImageIcon className="h-3.5 w-3.5" />
                  Upload
                </Button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm" disabled={uploadingHackMedia}>Save Hackathon</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title={previewCert?.title ?? "Certificate Preview"}
        maxWidthClass="max-w-3xl"
      >
        <div className="p-6">
          {previewCert ? (
            previewCert.name?.toLowerCase().endsWith(".pdf") ||
            previewCert.url.toLowerCase().includes(".pdf") ? (
              <iframe
                src={previewCert.url}
                title={previewCert.title}
                className="h-[520px] w-full rounded border border-[var(--sos-border)] bg-white"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewCert.url}
                alt={previewCert.title}
                className="max-h-[520px] w-full rounded border border-[var(--sos-border)] object-contain"
              />
            )
          ) : null}
        </div>
      </Modal>

      {activeHack ? (
        <CareerDetailModal
          open={Boolean(activeHack)}
          onClose={() => setActiveId(null)}
          title={activeHack.name}
          subtitle={`${activeHack.organizer} · ${activeHack.mode} · ${activeHack.prizePool}`}
          extra={{
            ...(extras[activeHack.id] ?? {}),
            notes: extras[activeHack.id]?.notes ?? activeHack.description,
          }}
          onPatch={(p) => patchExtra(activeHack.id, p)}
          progressValue={extras[activeHack.id]?.progress ?? 0}
          onProgressChange={(val) => patchExtra(activeHack.id, { progress: val })}
          contactLabel="Team Members / Track"
        />
      ) : null}
    </div>
  );
}
