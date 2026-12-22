"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Clock, Download, ExternalLink, Eye, FileText, FolderOpen, Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { isImageFile, isPdfFile, uploadFileToLocalStore } from "@/lib/storage/client-upload";
import type { DocumentItem } from "@/types";
import type { ExtractedDocument } from "@/types/knowledge";

const DOCS_STORAGE_KEY = "studentos_phase6_extracted_docs";
const RECENT_IDS_KEY = "studentos_phase6_recent_doc_ids";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function DocumentsView() {
  const { documents, uploadDocument, deleteDocument, isAuthenticated, showToast } = useWorkspace();

  const [folder, setFolder] = useState<"All" | DocumentItem["folder"]>("All");
  const [extractedDocs, setExtractedDocs] = useState<ExtractedDocument[]>(() =>
    readStorage<ExtractedDocument[]>(DOCS_STORAGE_KEY, [])
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readStorage<string[]>(RECENT_IDS_KEY, [])
  );
  const [uploading, setUploading] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    name: string;
    url?: string;
    mimeType?: string;
    extractedText?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(extractedDocs));
    }
  }, [extractedDocs]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(RECENT_IDS_KEY, JSON.stringify(recentIds));
    }
  }, [recentIds]);

  const combinedDocs = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        folder: DocumentItem["folder"];
        subject: string;
        size: string;
        updatedAt: string;
        previewUrl?: string;
        mimeType?: string;
        extractedText?: string;
        isWorkspaceDoc: boolean;
      }
    >();

    documents.forEach((d) => {
      map.set(d.name, {
        ...d,
        isWorkspaceDoc: true,
      });
    });

    extractedDocs.forEach((ed) => {
      const existing = map.get(ed.name);
      if (existing) {
        existing.previewUrl = ed.previewUrl ?? existing.previewUrl;
        existing.mimeType = ed.mimeType ?? existing.mimeType;
        existing.extractedText = ed.extractedText || existing.extractedText;
      } else {
        map.set(ed.name, {
          id: ed.id,
          name: ed.name,
          folder: ed.folder,
          subject: ed.subject,
          size: `${Math.max(1, Math.round(ed.sizeBytes / 1024))} KB`,
          updatedAt: ed.uploadedAt,
          previewUrl: ed.previewUrl,
          mimeType: ed.mimeType,
          extractedText: ed.extractedText,
          isWorkspaceDoc: false,
        });
      }
    });

    const list = Array.from(map.values());
    return folder === "All" ? list : list.filter((d) => d.folder === folder);
  }, [documents, extractedDocs, folder]);

  const recentDocs = useMemo(
    () =>
      recentIds
        .map((id) => combinedDocs.find((d) => d.id === id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d))
        .slice(0, 4),
    [recentIds, combinedDocs]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const targetFolder = folder === "All" ? "Notes PDF" : folder;
    setUploading(true);

    try {
      const lower = file.name.toLowerCase();
      const canExtract =
        lower.endsWith(".pdf") ||
        lower.endsWith(".docx") ||
        lower.endsWith(".pptx") ||
        lower.endsWith(".txt") ||
        lower.endsWith(".md") ||
        lower.endsWith(".csv") ||
        isImageFile(file.type || file.name);

      const uploadPromise = isAuthenticated
        ? uploadDocument(file, targetFolder, "General").then(() => null)
        : uploadFileToLocalStore(file);

      const extractPromise = canExtract
        ? (async () => {
            try {
              const form = new FormData();
              form.append("file", file);
              const res = await fetch("/api/ai/extract", { method: "POST", body: form });
              const body = (await res.json()) as {
                error?: string;
                wordCount?: number;
                chunkCount?: number;
                extractedText?: string;
                chunks?: { content: string }[];
              };
              if (res.ok) {
                return {
                  wordCount: body.wordCount ?? 0,
                  chunkCount: body.chunkCount ?? 0,
                  extractedText: body.extractedText ?? "",
                  chunks: (body.chunks ?? []).map((c) => c.content),
                  error: null as string | null,
                };
              }
              return {
                wordCount: 0,
                chunkCount: 0,
                extractedText: "",
                chunks: [] as string[],
                error: body.error ?? null,
              };
            } catch {
              return {
                wordCount: 0,
                chunkCount: 0,
                extractedText: "",
                chunks: [] as string[],
                error: "Could not extract text from file.",
              };
            }
          })()
        : Promise.resolve({
            wordCount: 0,
            chunkCount: 0,
            extractedText: "",
            chunks: [] as string[],
            error: null as string | null,
          });

      const [savedLocal, extractRes] = await Promise.all([uploadPromise, extractPromise]);
      const saved =
        savedLocal ??
        (await uploadFileToLocalStore(file).catch(() => ({
          url: "",
          mimeType: file.type || "application/octet-stream",
        })));

      const wordCount = extractRes.wordCount;
      const chunkCount = extractRes.chunkCount;
      const extractedText = extractRes.extractedText;
      const chunks = extractRes.chunks;
      const extractErrMsg = extractRes.error;

      const item: ExtractedDocument = {
        id: `doc-${Date.now()}`,
        name: file.name,
        mimeType: saved.mimeType,
        sizeBytes: file.size,
        wordCount,
        chunkCount,
        extractedText,
        chunks,
        folder: targetFolder,
        subject: "General",
        previewUrl: saved.url,
        uploadedAt: new Date().toLocaleDateString(),
      };
      setExtractedDocs((prev) => [item, ...prev.filter((x) => x.name !== file.name)]);

      if (extractedText) {
        showToast(
          "Document uploaded & extracted",
          `${file.name} · ${wordCount} words indexed.`
        );
      } else if (extractErrMsg) {
        showToast("File saved (OCR note)", `${file.name} uploaded. ${extractErrMsg}`, "warning");
      } else {
        showToast("File uploaded", `${file.name} is ready to view.`);
      }
    } catch (err) {
      showToast(
        "Upload failed",
        err instanceof Error ? err.message : "Could not upload file.",
        "danger"
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const openPreview = (doc: (typeof combinedDocs)[number]) => {
    setRecentIds((prev) => [doc.id, ...prev.filter((id) => id !== doc.id)].slice(0, 6));
    setPreviewDoc({
      name: doc.name,
      url: doc.previewUrl,
      mimeType: doc.mimeType,
      extractedText: doc.extractedText,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        description="Centralized vault for syllabi, lab manuals, PDFs, images, DOCX, and PPTX slides with OCR text extraction & preview."
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif,.docx,.pptx"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {uploading ? "Uploading & Extracting..." : "Upload Document / Image"}
            </Button>
          </>
        }
      />

      {recentDocs.length > 0 ? (
        <Card className="p-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--sos-text-primary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" />
            Recently Viewed
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {recentDocs.map((doc) => (
              <button
                key={`recent-${doc.id}`}
                type="button"
                onClick={() => openPreview(doc)}
                className="flex items-center gap-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-left text-xs hover:border-[var(--sos-border-strong)] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-purple)]" />
                <span className="truncate text-[var(--sos-text-primary)]">{doc.name}</span>
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <Tabs
        value={folder}
        onChange={setFolder}
        options={[
          { id: "All", label: "All Files", count: combinedDocs.length },
          { id: "Syllabi", label: "Syllabi" },
          { id: "Lab Manuals", label: "Lab Manuals" },
          { id: "Notes PDF", label: "Notes PDF" },
          { id: "Certificates", label: "Certificates" },
        ]}
      />

      {combinedDocs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {combinedDocs.map((doc) => (
            <Card key={doc.id} interactive className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(85,200,232,0.28)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]">
                  {isImageFile(doc.mimeType || doc.name) ? (
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[var(--sos-text-primary)]">
                      {doc.name}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openPreview(doc)}
                        aria-label={`Preview ${doc.name}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-accent-cyan)] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (doc.isWorkspaceDoc) {
                            void deleteDocument(doc.id);
                          } else if (doc.previewUrl?.startsWith("/api/files/")) {
                            const stored = doc.previewUrl.split("/api/files/")[1]?.split("?")[0];
                            if (stored) {
                              void fetch(`/api/files/${stored}`, { method: "DELETE" }).catch(() => {});
                            }
                          }
                          setExtractedDocs((prev) => prev.filter((x) => x.name !== doc.name));
                        }}
                        aria-label={`Delete ${doc.name}`}
                        className="rounded p-1 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
                    {doc.subject} · {doc.size}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <Badge variant="outline">{doc.folder}</Badge>
                    <span className="text-[11px] text-[var(--sos-text-muted)]">
                      {doc.updatedAt}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title="No documents in this folder"
          description="Upload a PDF, DOCX, PPTX, or study sheet to preview and index it for AI Study Hub."
        />
      )}

      {/* PREVIEW MODAL */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name ?? "Document Preview"}
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-4 p-6">
          {previewDoc?.url ? (
            <div className="flex items-center justify-end gap-2">
              <a
                href={previewDoc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] px-3 py-1.5 text-xs text-[var(--sos-accent-cyan)] hover:bg-white/[0.05]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in New Tab
              </a>
              <a
                href={`${previewDoc.url}${previewDoc.url.includes("?") ? "&" : "?"}download=1`}
                download={previewDoc.name}
                className="inline-flex items-center gap-1.5 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] px-3 py-1.5 text-xs text-[var(--sos-text-secondary)] hover:bg-white/[0.05]"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>
          ) : null}
          {previewDoc?.url && isImageFile(previewDoc.mimeType || previewDoc.name) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewDoc.url}
              alt={previewDoc.name}
              className="max-h-[460px] w-full rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] object-contain"
            />
          ) : previewDoc?.url && isPdfFile(previewDoc.mimeType || previewDoc.name) ? (
            <iframe
              src={previewDoc.url}
              title={previewDoc.name}
              className="h-96 w-full rounded border border-[var(--sos-border)] bg-white"
            />
          ) : null}
          {previewDoc?.extractedText ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                Extracted Text
              </p>
              <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3 font-sans text-xs text-[var(--sos-text-secondary)]">
                {previewDoc.extractedText}
              </pre>
            </div>
          ) : !previewDoc?.url ? (
            <p className="text-xs text-[var(--sos-text-muted)]">
              Preview unavailable for this file without extracted text.
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
