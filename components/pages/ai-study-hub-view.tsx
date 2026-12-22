"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  NotebookPen,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { isImageFile, uploadFileToLocalStore } from "@/lib/storage/client-upload";
import type {
  AiStatusResponse,
  ExtractedDocument,
  GeneratedQuiz,
  QuizAttempt,
} from "@/types/knowledge";

const DOCS_STORAGE_KEY = "studentos_phase6_extracted_docs";
const QUIZ_HISTORY_KEY = "studentos_phase6_quiz_attempts";
let hubSeq = 0;
function makeHubId(prefix: string): string {
  hubSeq += 1;
  return `${prefix}-${hubSeq}`;
}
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

export function AiStudyHubView() {
  const { addNote, addFlashcardDeck, showToast } = useWorkspace();

  const [activeTab, setActiveTab] = useState<"pdf" | "chat" | "quiz" | "flashcards">("pdf");
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);

  // Uploaded & extracted document library
  const [docs, setDocs] = useState<ExtractedDocument[]>(() =>
    readStorage<ExtractedDocument[]>(DOCS_STORAGE_KEY, [])
  );
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // PDF Assistant generation state
  const [genMode, setGenMode] = useState<
    "summary" | "topics" | "explain" | "exam_notes" | "revision_sheet"
  >("summary");
  const [customTopic, setCustomTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedMarkdown, setGeneratedMarkdown] = useState("");
  const [genError, setGenError] = useState<string | null>(null);

  // Quick RAG Chat state
  const [chatInput, setChatInput] = useState("");
  const [chatStreaming, setChatStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<
    { id: string; role: "user" | "assistant"; content: string; sources?: string[] }[]
  >([]);

  // Quiz Generator & Timed Player
  const [quizDifficulty, setQuizDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [quizCount, setQuizCount] = useState("5");
  const [quizMinutes, setQuizMinutes] = useState("5");
  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(() =>
    readStorage<QuizAttempt[]>(QUIZ_HISTORY_KEY, [])
  );

  // Flashcard Generator
  const [cardCount, setCardCount] = useState("6");
  const [generatedCards, setGeneratedCards] = useState<{
    deckTitle: string;
    cards: { front: string; back: string }[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((data: AiStatusResponse) => setAiStatus(data))
      .catch(() => setAiStatus(null));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    }
  }, [docs]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(quizAttempts));
    }
  }, [quizAttempts]);

  // Countdown timer for active quiz
  useEffect(() => {
    if (!activeQuiz || quizSubmitted || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeQuiz, quizSubmitted, timeLeft]);

  const selectedDoc = useMemo(
    () => docs.find((d) => d.id === selectedDocId) ?? docs[0] ?? null,
    [docs, selectedDocId]
  );

  const activeSourceText = customTopic.trim() || selectedDoc?.extractedText || "";
  const activeSourceTitle = selectedDoc?.name ?? (customTopic.trim().slice(0, 60) || "Study Material");

  const handleUploadExtract = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtractError(null);
    setUploading(true);

    try {
      const savedFile = await uploadFileToLocalStore(file).catch(() => null);
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/ai/extract", { method: "POST", body: form });
      const body = (await res.json()) as {
        error?: string;
        filename?: string;
        mimeType?: string;
        sizeBytes?: number;
        wordCount?: number;
        chunkCount?: number;
        extractedText?: string;
        chunks?: { content: string }[];
      };

      if (!res.ok) {
        setExtractError(body.error ?? "Failed to extract text from document.");
        return;
      }

      const newDoc: ExtractedDocument = {
        id: `doc-${Date.now()}`,
        name: body.filename ?? file.name,
        mimeType: savedFile?.mimeType ?? body.mimeType ?? file.type,
        sizeBytes: body.sizeBytes ?? file.size,
        wordCount: body.wordCount ?? 0,
        chunkCount: body.chunkCount ?? 0,
        extractedText: body.extractedText ?? "",
        chunks: (body.chunks ?? []).map((c) => c.content),
        folder: "Notes PDF",
        subject: "General",
        previewUrl: savedFile?.url,
        uploadedAt: new Date().toLocaleDateString(),
        lastViewedAt: new Date().toISOString(),
      };
      setDocs((prev) => [newDoc, ...prev]);
      setSelectedDocId(newDoc.id);
      showToast(
        "Document extracted",
        `${newDoc.name} · ${newDoc.wordCount} words split into ${newDoc.chunkCount} RAG chunks.`
      );
    } catch {
      setExtractError("Network error while uploading and extracting file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleGenerateStudyDoc = async () => {
    setGenError(null);
    if (!activeSourceText || activeSourceText.length < 10) {
      setGenError("Upload a document or paste at least 10 characters of topic text first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: genMode,
          title: activeSourceTitle,
          sourceText: activeSourceText,
        }),
      });
      const data = (await res.json()) as { markdown?: string; error?: string };
      if (!res.ok) {
        setGenError(data.error ?? "AI generation failed.");
        return;
      }
      setGeneratedMarkdown(data.markdown ?? "");
    } catch {
      setGenError("Unable to reach AI generation endpoint.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveOutputAsNote = async () => {
    if (!generatedMarkdown) return;
    await addNote({
      title: `${activeSourceTitle} — ${genMode.replace("_", " ")}`,
      category: "AI Study Notes",
      excerpt: generatedMarkdown,
    });
    showToast(
      "Saved to My Notes",
      "Your generated study material was saved to your notebook."
    );
  };

  const sendRagChat = async (overridePrompt?: string) => {
    const prompt = (overridePrompt ?? chatInput).trim();
    if (!prompt || chatStreaming) return;
    setChatError(null);

    const nextMessages = [
      ...chatMessages,
      { id: makeHubId("u"), role: "user" as const, content: prompt },
    ];
    setChatMessages(nextMessages);
    if (!overridePrompt) setChatInput("");
    setChatStreaming(true);

    const assistantId = makeHubId("a");
    setChatMessages((prev) => [
      ...prev,
      { id: assistantId, role: "assistant", content: "", sources: [] },
    ]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          documentContexts: docs.map((d) => ({
            id: d.id,
            name: d.name,
            chunks: d.chunks,
            text: d.extractedText.slice(0, 4000),
          })),
        }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setChatError(errBody.error ?? "AI chat request failed.");
        setChatMessages((prev) => prev.filter((m) => m.id !== assistantId));
        return;
      }

      const rawSources = res.headers.get("X-StudentOS-Sources");
      const parsedSources: string[] = rawSources
        ? (JSON.parse(decodeURIComponent(rawSources)) as string[])
        : [];

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          const delta = decoder.decode(value, { stream: true });
          if (!delta) continue;
          setChatMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: m.content + delta, sources: parsedSources }
                : m
            )
          );
        }
      }
    } catch {
      setChatError("Streaming connection failed.");
      setChatMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setChatStreaming(false);
    }
  };

  const handleGenerateQuiz = async () => {
    setGenError(null);
    if (!activeSourceText || activeSourceText.length < 10) {
      setGenError("Upload a document or paste a topic before generating a quiz.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "quiz",
          title: activeSourceTitle,
          sourceText: activeSourceText,
          difficulty: quizDifficulty,
          count: Math.max(1, Math.min(15, Number(quizCount) || 5)),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        quiz?: { title?: string; questions?: GeneratedQuiz["questions"] };
      };
      if (!res.ok || !data.quiz?.questions?.length) {
        setGenError(data.error ?? "Quiz generation failed.");
        return;
      }
      const limitSec = Math.max(60, (Number(quizMinutes) || 5) * 60);
      setActiveQuiz({
        id: `quiz-${Date.now()}`,
        title: data.quiz.title ?? `${activeSourceTitle} Quiz`,
        subject: activeSourceTitle,
        difficulty: quizDifficulty,
        timeLimitSeconds: limitSec,
        sourceDocName: selectedDoc?.name,
        questions: data.quiz.questions,
        createdAt: new Date().toISOString(),
      });
      setQuizAnswers({});
      setQuizSubmitted(false);
      setTimeLeft(limitSec);
    } catch {
      setGenError("Unable to reach quiz generator endpoint.");
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;
    let score = 0;
    for (const q of activeQuiz.questions) {
      const userAns = (quizAnswers[q.id] ?? "").trim().toLowerCase();
      const target = q.answer.trim().toLowerCase();
      if (userAns && (userAns === target || target.includes(userAns) || userAns.includes(target))) {
        score += 1;
      }
    }
    const pct = Math.round((score / Math.max(1, activeQuiz.questions.length)) * 100);
    const attempt: QuizAttempt = {
      id: `att-${Date.now()}`,
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      score,
      totalQuestions: activeQuiz.questions.length,
      percentage: pct,
      durationSeconds: Math.max(1, activeQuiz.timeLimitSeconds - timeLeft),
      completedAt: new Date().toLocaleString(),
    };
    setQuizAttempts((prev) => [attempt, ...prev]);
    setQuizSubmitted(true);
  };

  const handleGenerateFlashcards = async () => {
    setGenError(null);
    if (!activeSourceText || activeSourceText.length < 10) {
      setGenError("Upload a document or paste a topic before generating flashcards.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "flashcards",
          title: activeSourceTitle,
          sourceText: activeSourceText,
          count: Math.max(2, Math.min(20, Number(cardCount) || 6)),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        flashcards?: { deckTitle?: string; cards?: { front: string; back: string }[] };
      };
      if (!res.ok || !data.flashcards?.cards?.length) {
        setGenError(data.error ?? "Flashcard generation failed.");
        return;
      }
      setGeneratedCards({
        deckTitle: data.flashcards.deckTitle ?? `${activeSourceTitle} Deck`,
        cards: data.flashcards.cards,
      });
    } catch {
      setGenError("Unable to reach flashcard generator endpoint.");
    } finally {
      setGenerating(false);
    }
  };

  const saveGeneratedDeck = () => {
    if (!generatedCards || generatedCards.cards.length === 0) return;
    generatedCards.cards.forEach((c) => {
      addFlashcardDeck({
        title: generatedCards.deckTitle,
        subject: activeSourceTitle,
        front: c.front,
        back: c.back,
      });
    });
    showToast(
      "Flashcards saved",
      `Added ${generatedCards.cards.length} cards to "${generatedCards.deckTitle}".`
    );
  };

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Study Hub"
        description="Upload PDFs, images (PNG/JPG/WEBP), DOCX, or PPTX files for OCR/text extraction, RAG chat, summaries, exam notes, timed quizzes, and flashcards."
        badge={
          <Badge variant={aiStatus?.configured ? "success" : "warning"}>
            {aiStatus?.configured
              ? `${aiStatus.provider.toUpperCase()} Live (${aiStatus.chatModel})`
              : "AI Key Not Configured"}
          </Badge>
        }
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif"
              className="hidden"
              onChange={(e) => void handleUploadExtract(e)}
            />
            <Button
              variant="primary"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? "Extracting..." : "Upload PDF / Image / Doc"}
            </Button>
          </>
        }
      />

      {aiStatus && !aiStatus.configured ? (
        <div className="flex items-start gap-2.5 rounded-[var(--sos-radius-md)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] p-3.5 text-xs text-[#F5C97B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>Real AI backend requires an API key.</strong> Document upload & text extraction
            work right now; to enable live summaries, streaming RAG chat, quiz generation, and
            flashcard generation, add <code className="font-mono">GEMINI_API_KEY</code> or{" "}
            <code className="font-mono">OPENAI_API_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> and restart the server. No fake AI
            responses are shown.
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Extracted Documents"
          value={docs.length}
          hint="PDF, Images, DOCX, PPTX"
          icon={<FileText className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="RAG Text Chunks"
          value={docs.reduce((acc, d) => acc + d.chunkCount, 0)}
          hint="Indexed for retrieval"
          icon={<BookOpen className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Quizzes Completed"
          value={quizAttempts.length}
          hint="Saved attempt history"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
        <StatCard
          label="Avg Quiz Score"
          value={
            quizAttempts.length > 0
              ? `${Math.round(
                  quizAttempts.reduce((acc, a) => acc + a.percentage, 0) / quizAttempts.length
                )}%`
              : "—"
          }
          hint="Across timed attempts"
          icon={<Brain className="h-4 w-4" />}
          accent="warning"
        />
      </div>

      {extractError ? (
        <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
          {extractError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: UPLOADED DOCUMENT LIBRARY */}
        <Card className="space-y-3 p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Document Library ({docs.length})
            </h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              Add
            </Button>
          </div>

          {docs.length > 0 ? (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {docs.map((doc) => {
                const active = selectedDoc?.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`rounded-[var(--sos-radius-sm)] border p-3 transition-colors ${
                      active
                        ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/25"
                        : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDocId(doc.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                          {doc.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--sos-text-muted)]">
                          {doc.wordCount.toLocaleString()} words · {doc.chunkCount} chunks
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDocs((prev) => prev.filter((item) => item.id !== doc.id))
                        }
                        aria-label={`Remove ${doc.name}`}
                        className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] p-5 text-center text-xs text-[var(--sos-text-muted)]">
              Upload a PDF, Image (PNG/JPG/WEBP), DOCX, PPTX, TXT, or MD file to extract text and
              enable RAG study tools.
            </div>
          )}

          <div className="space-y-1.5 border-t border-[var(--sos-border)] pt-3">
            <label className="text-[11px] font-medium text-[var(--sos-text-secondary)]">
              Or paste topic / chapter text directly
            </label>
            <textarea
              rows={4}
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="Paste lecture notes, syllabus text, or a concept to summarize / quiz..."
              className={INPUT_CLASS}
            />
          </div>
        </Card>

        {/* RIGHT: WORKSPACE TABS */}
        <div className="space-y-4 lg:col-span-8">
          <Tabs
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { id: "pdf", label: "PDF Assistant" },
              { id: "chat", label: "RAG Chat" },
              { id: "quiz", label: "Quiz Generator" },
              { id: "flashcards", label: "Flashcards AI" },
            ]}
          />

          {genError ? (
            <div className="rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3.5 py-2.5 text-xs text-[#F79AA1]">
              {genError}
            </div>
          ) : null}

          {/* TAB 1: PDF ASSISTANT */}
          {activeTab === "pdf" ? (
            <Card className="space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "summary", label: "Summary" },
                      { id: "topics", label: "Topics & Formulas" },
                      { id: "explain", label: "Explain Simply" },
                      { id: "exam_notes", label: "Exam Notes" },
                      { id: "revision_sheet", label: "Revision Sheet" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGenMode(m.id)}
                      className={`rounded-[var(--sos-radius-sm)] border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                        genMode === m.id
                          ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                          : "border-[var(--sos-border)] text-[var(--sos-text-secondary)]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  disabled={generating}
                  onClick={() => void handleGenerateStudyDoc()}
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate
                </Button>
              </div>

              {generatedMarkdown ? (
                <div className="space-y-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-4">
                  <div className="flex items-center justify-end gap-2 border-b border-[var(--sos-border)] pb-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        void navigator.clipboard.writeText(generatedMarkdown);
                        showToast("Copied Markdown");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => void handleSaveOutputAsNote()}>
                      <NotebookPen className="h-3.5 w-3.5" />
                      Save to My Notes
                    </Button>
                  </div>
                  <MarkdownRenderer content={generatedMarkdown} />
                </div>
              ) : selectedDoc ? (
                <div className="space-y-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                      Extracted Text Preview — {selectedDoc.name}
                    </p>
                    <div className="flex items-center gap-2">
                      {selectedDoc.previewUrl ? (
                        <a
                          href={selectedDoc.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[var(--sos-border)] px-2 py-0.5 text-[11px] text-[var(--sos-accent-cyan)] hover:bg-white/[0.05]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Open File
                        </a>
                      ) : null}
                      <Badge variant="cyan">{selectedDoc.wordCount} words</Badge>
                    </div>
                  </div>
                  {selectedDoc.previewUrl &&
                  isImageFile(selectedDoc.mimeType || selectedDoc.name) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedDoc.previewUrl}
                      alt={selectedDoc.name}
                      className="max-h-56 w-full rounded border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] object-contain"
                    />
                  ) : null}
                  <pre className="max-h-60 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--sos-text-secondary)]">
                    {selectedDoc.extractedText.slice(0, 3500)}
                    {selectedDoc.extractedText.length > 3500 ? "\n\n... (truncated preview)" : ""}
                  </pre>
                </div>
              ) : (
                <EmptyState
                  icon={<FileText className="h-5 w-5" />}
                  title="Upload a study document, image, or paste text"
                  description="Supported formats: PDF, PNG, JPG, WEBP, DOCX, PPTX, TXT, and MD (up to 15 MB)."
                />
              )}
            </Card>
          ) : null}

          {/* TAB 2: STREAMING RAG CHAT */}
          {activeTab === "chat" ? (
            <Card className="flex flex-col overflow-hidden">
              <div className="max-h-96 min-h-[260px] space-y-3 overflow-y-auto p-5">
                {chatMessages.length > 0 ? (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-[var(--sos-radius-md)] px-4 py-2.5 text-sm ${
                          msg.role === "user"
                            ? "bg-[var(--sos-accent-purple)] font-medium text-[#090B10]"
                            : "border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-[var(--sos-text-secondary)]"
                        }`}
                      >
                        {msg.role === "assistant" ? (
                          <MarkdownRenderer content={msg.content || "..."} />
                        ) : (
                          msg.content
                        )}
                      </div>
                      {msg.role === "assistant" && msg.sources && msg.sources.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {msg.sources.map((src) => (
                            <Badge key={src} variant="outline">
                              Source: {src}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                      {msg.role === "assistant" ? (
                        <div className="mt-1 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(msg.content);
                              showToast("Copied response");
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" /> Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const prevUser = [...chatMessages]
                                .reverse()
                                .find((m) => m.role === "user");
                              if (prevUser) void sendRagChat(prevUser.content);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)] cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" /> Regenerate
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <p className="py-12 text-center text-xs text-[var(--sos-text-muted)]">
                    Ask a question across your {docs.length} uploaded document(s) or any academic
                    topic.
                  </p>
                )}
              </div>

              {chatError ? (
                <div className="mx-4 mb-2 rounded border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
                  {chatError}
                </div>
              ) : null}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendRagChat();
                }}
                className="flex gap-2 border-t border-[var(--sos-border)] p-3.5"
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question grounded in your documents..."
                  className={INPUT_CLASS}
                />
                <Button type="submit" size="sm" variant="primary" disabled={chatStreaming}>
                  {chatStreaming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Ask
                </Button>
              </form>
            </Card>
          ) : null}

          {/* TAB 3: QUIZ GENERATOR & TIMED PLAYER */}
          {activeTab === "quiz" ? (
            <Card className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <select
                  value={quizDifficulty}
                  onChange={(e) =>
                    setQuizDifficulty(e.target.value as "Easy" | "Medium" | "Hard")
                  }
                  className={INPUT_CLASS}
                >
                  <option value="Easy">Difficulty: Easy</option>
                  <option value="Medium">Difficulty: Medium</option>
                  <option value="Hard">Difficulty: Hard</option>
                </select>
                <input
                  type="number"
                  min={2}
                  max={15}
                  value={quizCount}
                  onChange={(e) => setQuizCount(e.target.value)}
                  placeholder="Questions"
                  className={INPUT_CLASS}
                />
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={quizMinutes}
                  onChange={(e) => setQuizMinutes(e.target.value)}
                  placeholder="Minutes"
                  className={INPUT_CLASS}
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={generating}
                  onClick={() => void handleGenerateQuiz()}
                >
                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Generate Quiz
                </Button>
              </div>

              {activeQuiz ? (
                <div className="space-y-4 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                        {activeQuiz.title}
                      </h3>
                      <p className="text-xs text-[var(--sos-text-muted)]">
                        {activeQuiz.difficulty} · {activeQuiz.questions.length} questions
                      </p>
                    </div>
                    <Badge variant={timeLeft < 60 && !quizSubmitted ? "danger" : "cyan"}>
                      <Clock className="mr-1 h-3 w-3" />
                      {formatTimer(timeLeft)}
                    </Badge>
                  </div>

                  <ProgressBar
                    value={
                      (Object.keys(quizAnswers).length /
                        Math.max(1, activeQuiz.questions.length)) *
                      100
                    }
                    accent="purple"
                  />

                  <div className="space-y-3">
                    {activeQuiz.questions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="space-y-2 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[var(--sos-text-primary)]">
                            {idx + 1}. {q.question}
                          </p>
                          <Badge variant="outline">{q.type}</Badge>
                        </div>

                        {q.options && q.options.length > 0 ? (
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {q.options.map((opt) => {
                              const picked = quizAnswers[q.id] === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                  }
                                  className={`rounded border px-3 py-1.5 text-left text-xs cursor-pointer ${
                                    picked
                                      ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                                      : "border-[var(--sos-border)] text-[var(--sos-text-secondary)]"
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <input
                            disabled={quizSubmitted}
                            value={quizAnswers[q.id] ?? ""}
                            onChange={(e) =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            placeholder="Type your answer..."
                            className={INPUT_CLASS}
                          />
                        )}

                        {quizSubmitted ? (
                          <div className="rounded bg-white/[0.04] p-2 text-xs text-[var(--sos-text-secondary)]">
                            <span className="font-semibold text-[var(--sos-accent-cyan)]">
                              Answer: {q.answer}
                            </span>{" "}
                            — {q.explanation}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  {!quizSubmitted ? (
                    <Button variant="primary" size="sm" onClick={handleSubmitQuiz}>
                      Submit & Score Quiz
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {quizAttempts.length > 0 ? (
                <div className="space-y-2 border-t border-[var(--sos-border)] pt-4">
                  <h4 className="text-xs font-semibold text-[var(--sos-text-primary)]">
                    Quiz Attempt History
                  </h4>
                  {quizAttempts.slice(0, 6).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[var(--sos-text-primary)]">{att.quizTitle}</p>
                        <p className="text-[11px] text-[var(--sos-text-muted)]">
                          {att.completedAt} · {att.durationSeconds}s
                        </p>
                      </div>
                      <Badge variant={att.percentage >= 75 ? "success" : "warning"}>
                        {att.score}/{att.totalQuestions} ({att.percentage}%)
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}

          {/* TAB 4: FLASHCARD GENERATOR */}
          {activeTab === "flashcards" ? (
            <Card className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={cardCount}
                  onChange={(e) => setCardCount(e.target.value)}
                  className={`${INPUT_CLASS} w-28`}
                />
                <span className="text-xs text-[var(--sos-text-secondary)]">cards to generate</span>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={generating}
                  onClick={() => void handleGenerateFlashcards()}
                >
                  {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Layers className="h-3.5 w-3.5" />}
                  Generate Flashcards
                </Button>
                {generatedCards ? (
                  <Button variant="secondary" size="sm" onClick={saveGeneratedDeck}>
                    Save Deck ({generatedCards.cards.length})
                  </Button>
                ) : null}
              </div>

              {generatedCards ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {generatedCards.cards.map((c, idx) => (
                    <div
                      key={`${c.front}-${idx}`}
                      className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3.5 text-xs"
                    >
                      <p className="font-semibold text-[var(--sos-text-primary)]">{c.front}</p>
                      <p className="mt-1.5 text-[var(--sos-text-secondary)]">{c.back}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Layers className="h-5 w-5" />}
                  title="Generate active-recall flashcards"
                  description="Select an extracted document or paste text on the left to build spaced-repetition cards."
                />
              )}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
