"use client";

import { useEffect, useRef, useState } from "react";
import { Award, Download, Eye, FileText, Image as ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";
import { uploadFileToLocalStore } from "@/lib/storage/client-upload";

const RESUME_FILES_KEY = "studentos_resume_files_v1";
const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

interface StoredResumeFile {
  name: string;
  kind: "pdf" | "image";
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
}

function readResumeFiles(): Record<string, StoredResumeFile> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(RESUME_FILES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredResumeFile>) : {};
  } catch {
    return {};
  }
}

async function fileToUrl(file: File): Promise<string> {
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

export function ResumeView() {
  const { resumes, addResumeVersion, showToast } = useWorkspace();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [stagedFile, setStagedFile] = useState<StoredResumeFile | null>(null);

  const [filesMap, setFilesMap] = useState<Record<string, StoredResumeFile>>(readResumeFiles);
  const [previewFile, setPreviewFile] = useState<StoredResumeFile | null>(null);
  const modalFileRef = useRef<HTMLInputElement>(null);
  const cardFileRef = useRef<HTMLInputElement>(null);
  const [attachTargetKey, setAttachTargetKey] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(RESUME_FILES_KEY, JSON.stringify(filesMap));
    }
  }, [filesMap]);

  const toStoredFile = async (file: File): Promise<StoredResumeFile> => {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const dataUrl = await fileToUrl(file);
    return {
      name: file.name,
      kind: isPdf ? "pdf" : "image",
      mimeType: file.type || (isPdf ? "application/pdf" : "image/jpeg"),
      dataUrl,
      uploadedAt: new Date().toLocaleDateString(),
    };
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || stagedFile?.name || "";
    if (!finalName) return;

    addResumeVersion({
      name: finalName,
      targetRole: targetRole.trim() || "Software Engineering",
    });

    if (stagedFile) {
      setFilesMap((prev) => ({
        ...prev,
        [finalName]: stagedFile,
      }));
    }

    showToast("Resume saved", stagedFile ? `Attached ${stagedFile.name}` : finalName);
    setName("");
    setTargetRole("");
    setStagedFile(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Manager"
        description="Upload and manage role-specific resumes as PDF or JPG/PNG with inline preview."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Resume (PDF / JPG)
          </Button>
        }
      />

      <input
        ref={cardFileRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && attachTargetKey) {
            void toStoredFile(file).then((stored) => {
              setFilesMap((prev) => ({ ...prev, [attachTargetKey]: stored }));
              showToast("Resume file attached", stored.name);
            });
          }
          e.target.value = "";
        }}
      />

      {resumes.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {resumes.map((res) => {
            const attached = filesMap[res.id] ?? filesMap[res.name];
            return (
              <Card key={res.id} interactive className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-[var(--sos-accent-purple)]" aria-hidden="true" />
                      <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                        {res.name}
                      </h3>
                    </div>
                    <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                      Target: {res.targetRole} · Updated {res.updatedAt}
                    </p>
                  </div>
                  <Badge variant="outline">ATS {res.atsScore}/100</Badge>
                </div>

                <div className="mt-4">
                  <ProgressBar value={res.atsScore} accent="purple" />
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {res.sectionsComplete.map((sec) => (
                      <Badge key={sec} variant="outline">
                        {sec}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sos-border)] pt-3">
                  {attached ? (
                    <div className="flex items-center gap-2 text-xs text-[var(--sos-accent-cyan)]">
                      {attached.kind === "pdf" ? (
                        <FileText className="h-3.5 w-3.5" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5" />
                      )}
                      <span className="max-w-[160px] truncate">{attached.name}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-[var(--sos-text-muted)]">No PDF/JPG attached</span>
                  )}

                  <div className="flex items-center gap-1.5">
                    {attached ? (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => setPreviewFile(attached)}>
                          <Eye className="h-3.5 w-3.5" />
                          Preview
                        </Button>
                        <a
                          href={attached.dataUrl}
                          download={attached.name}
                          className="inline-flex h-8 items-center gap-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] px-2.5 text-xs text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)]"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          aria-label="Remove attached file"
                          onClick={() => {
                            setFilesMap((prev) => {
                              const copy = { ...prev };
                              delete copy[res.id];
                              delete copy[res.name];
                              return copy;
                            });
                          }}
                          className="rounded p-1.5 text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setAttachTargetKey(res.name);
                          cardFileRef.current?.click();
                        }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Attach PDF / JPG
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Award className="h-5 w-5" />}
          title="No resume versions yet"
          description="Upload your resume as a PDF or JPG/PNG to preview and organize targeted versions."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Resume (PDF / JPG)
            </Button>
          }
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Resume (PDF or JPG)">
        <form onSubmit={handleAdd} className="space-y-3.5 p-6">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Version Name (e.g., SDE_Intern_Resume)"
            className={INPUT_CLASS}
          />
          <input
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Target Role (e.g., Frontend / SDE Intern)"
            className={INPUT_CLASS}
          />

          <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3">
            <input
              ref={modalFileRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void toStoredFile(file).then((stored) => {
                    setStagedFile(stored);
                    if (!name.trim()) setName(file.name);
                  });
                }
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => modalFileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              {stagedFile ? `Selected: ${stagedFile.name}` : "Upload Resume File (PDF / JPG / PNG)"}
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Resume
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.name ?? "Resume Preview"}
        maxWidthClass="max-w-3xl"
      >
        <div className="p-6">
          {previewFile?.kind === "pdf" ? (
            <iframe
              src={previewFile.dataUrl}
              title={previewFile.name}
              className="h-[520px] w-full rounded border border-[var(--sos-border)] bg-white"
            />
          ) : previewFile ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewFile.dataUrl}
              alt={previewFile.name}
              className="max-h-[520px] w-full rounded border border-[var(--sos-border)] object-contain"
            />
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
