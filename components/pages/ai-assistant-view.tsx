"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bot,
  Copy,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/shared/markdown-renderer";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWorkspace } from "@/context/workspace-context";
import type {
  AiChatMessage,
  AiConversation,
  AiStatusResponse,
  ExtractedDocument,
} from "@/types/knowledge";

const CONV_STORAGE_KEY = "studentos_phase6_ai_conversations";
const DOCS_STORAGE_KEY = "studentos_phase6_extracted_docs";

let msgSeq = 0;
function makeId(prefix: string): string {
  msgSeq += 1;
  return `${prefix}-${msgSeq}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AiAssistantView() {
  const { subjects, exams, assignments, tasks, showToast } = useWorkspace();

  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [conversations, setConversations] = useState<AiConversation[]>(() => {
    const saved = readJson<AiConversation[]>(CONV_STORAGE_KEY, []);
    if (saved.length > 0) return saved;
    return [
      {
        id: `conv-${Date.now()}`,
        title: "Academic Copilot",
        documentIds: [],
        messages: [],
        updatedAt: new Date().toISOString(),
      },
    ];
  });
  const [activeConvId, setActiveConvId] = useState<string>(conversations[0]?.id ?? "");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d: AiStatusResponse) => setAiStatus(d))
      .catch(() => setAiStatus(null));
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CONV_STORAGE_KEY, JSON.stringify(conversations));
    }
  }, [conversations]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? conversations[0] ?? null,
    [conversations, activeConvId]
  );

  const createConversation = () => {
    const next: AiConversation = {
      id: `conv-${Date.now()}`,
      title: `Study Chat ${conversations.length + 1}`,
      documentIds: [],
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    setConversations((prev) => [next, ...prev]);
    setActiveConvId(next.id);
    setError(null);
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh: AiConversation = {
          id: `conv-${Date.now()}`,
          title: "Academic Copilot",
          documentIds: [],
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        setActiveConvId(fresh.id);
        return [fresh];
      }
      if (activeConvId === id) setActiveConvId(remaining[0].id);
      return remaining;
    });
  };

  const sendMessage = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || !activeConv || streaming) return;
    setError(null);

    const userMsg: AiChatMessage = {
      id: makeId("u"),
      role: "user",
      content: clean,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...activeConv.messages, userMsg];
    const nextTitle =
      activeConv.messages.length === 0 ? clean.slice(0, 36) : activeConv.title;

    const assistantId = makeId("a");
    const placeholderAssistant: AiChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      createdAt: new Date().toISOString(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              title: nextTitle,
              messages: [...nextMessages, placeholderAssistant],
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );
    setInput("");
    setStreaming(true);

    const academicSummary = [
      `Subjects (${subjects.length}): ${subjects.map((s) => `${s.code} ${s.name} (${s.attended}/${s.total} classes)`).join(", ") || "None"}`,
      `Upcoming Exams (${exams.length}): ${exams.map((e) => `${e.subject} (${e.dateLabel}, ${e.progress}% prep)`).join(", ") || "None"}`,
      `Open Assignments (${assignments.filter((a) => a.status !== "Completed").length}): ${assignments.filter((a) => a.status !== "Completed").map((a) => `${a.title} due ${a.dueDate}`).join(", ") || "None"}`,
      `Pending Tasks (${tasks.filter((t) => t.status !== "completed").length}): ${tasks.filter((t) => t.status !== "completed").slice(0, 6).map((t) => t.title).join(", ") || "None"}`,
    ].join("\n");

    const extractedDocs = readJson<ExtractedDocument[]>(DOCS_STORAGE_KEY, []);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m, idx) => ({
            role: m.role,
            content:
              idx === nextMessages.length - 1
                ? `${m.content}\n\n[Workspace Context]\n${academicSummary}`
                : m.content,
          })),
          documentContexts: extractedDocs.map((d) => ({
            id: d.id,
            name: d.name,
            chunks: d.chunks,
            text: d.extractedText.slice(0, 3500),
          })),
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "AI assistant request failed.");
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, messages: c.messages.filter((m) => m.id !== assistantId) }
              : c
          )
        );
        return;
      }

      const rawSources = res.headers.get("X-StudentOS-Sources");
      const sources: string[] = rawSources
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
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConv.id
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantId
                        ? { ...m, content: m.content + delta, sources }
                        : m
                    ),
                  }
                : c
            )
          );
        }
      }
    } catch {
      setError("Network error while streaming AI response.");
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, messages: c.messages.filter((m) => m.id !== assistantId) }
            : c
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        description="Context-aware academic copilot grounded in your subjects, deadlines, exams, and uploaded study documents."
        badge={
          <Badge variant={aiStatus?.configured ? "success" : "warning"}>
            {aiStatus?.configured
              ? `${aiStatus.provider.toUpperCase()} Streaming`
              : "API Key Required"}
          </Badge>
        }
        actions={
          <Button variant="primary" size="sm" onClick={createConversation}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        }
      />

      {aiStatus && !aiStatus.configured ? (
        <div className="flex items-start gap-2.5 rounded-[var(--sos-radius-md)] border border-[rgba(245,184,92,0.35)] bg-[var(--sos-status-warning-muted)] p-3.5 text-xs text-[#F5C97B]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            Add <code className="font-mono">GEMINI_API_KEY</code> or{" "}
            <code className="font-mono">OPENAI_API_KEY</code> to{" "}
            <code className="font-mono">.env.local</code> and restart the server to enable real
            streaming AI answers.
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation Sidebar */}
        <Card className="space-y-2 p-4 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--sos-text-muted)]">
            Chat History ({conversations.length})
          </p>
          <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
            {conversations.map((conv) => {
              const selected = activeConv?.id === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`flex items-center justify-between gap-2 rounded-[var(--sos-radius-sm)] border px-3 py-2 text-xs ${
                    selected
                      ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/25 text-[var(--sos-text-primary)]"
                      : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 text-[var(--sos-text-secondary)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveConvId(conv.id)}
                    className="min-w-0 flex-1 truncate text-left font-medium cursor-pointer"
                  >
                    {conv.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConversation(conv.id)}
                    aria-label={`Delete ${conv.title}`}
                    className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Streaming Chat Surface */}
        <Card elevated className="flex flex-col overflow-hidden lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-5 py-3">
            <Sparkles className="h-3.5 w-3.5 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
            <span className="text-xs text-[var(--sos-text-secondary)]">Quick prompts:</span>
            {[
              "Plan my revision week around my exams",
              "Check my attendance margin & priorities",
              "Summarize key points from my uploaded PDFs",
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="rounded-full border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-2.5 py-1 text-[11px] text-[var(--sos-text-secondary)] hover:border-[var(--sos-border-accent)] hover:text-[var(--sos-text-primary)] cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="sos-scroll max-h-[420px] min-h-[280px] space-y-4 overflow-y-auto p-5">
            {activeConv && activeConv.messages.length > 0 ? (
              activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div className="flex max-w-[92%] items-start gap-2.5">
                    {msg.role === "assistant" ? (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[rgba(139,124,255,0.3)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-accent-purple)]">
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    ) : null}
                    <div
                      className={`rounded-[var(--sos-radius-md)] px-4 py-2.5 text-sm leading-relaxed ${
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
                  </div>

                  {msg.role === "assistant" && msg.sources && msg.sources.length > 0 ? (
                    <div className="mt-1.5 ml-9 flex flex-wrap gap-1">
                      {msg.sources.map((src) => (
                        <Badge key={src} variant="outline">
                          Source: {src}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  {msg.role === "assistant" && msg.content ? (
                    <div className="mt-1 ml-9 flex gap-3">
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
                          const lastUser = [...activeConv.messages]
                            .reverse()
                            .find((m) => m.role === "user");
                          if (lastUser) void sendMessage(lastUser.content);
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
              <div className="py-16 text-center text-xs text-[var(--sos-text-muted)]">
                Start a conversation with StudentOS AI Copilot. Questions automatically include your
                academic context and uploaded documents.
              </div>
            )}
          </div>

          {error ? (
            <div className="mx-4 mb-2 rounded-[var(--sos-radius-sm)] border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
              {error}
            </div>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--sos-border)] p-3.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about your courses, exams, or uploaded PDFs..."
              aria-label="Ask AI assistant"
              className="flex-1 bg-transparent px-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:outline-none"
            />
            <Button type="submit" variant="primary" size="sm" disabled={streaming}>
              {streaming ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Send
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
