"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Code2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import type { DsaProblemItem } from "@/types";

const CHECKPOINTS_KEY = "studentos_dsa_ai_checkpoints_v1";
const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

interface DsaCheckpoint {
  id: string;
  title: string;
  topic: string;
  targetCount: number;
  keyProblems: string[];
  tip: string;
  done: boolean;
}

export function DsaTrackerView() {
  const { dsaProblems, addDsaProblem, toggleDsaSolved, showToast } = useWorkspace();
  const [difficulty, setDifficulty] = useState<"All" | "Easy" | "Medium" | "Hard">("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [probDiff, setProbDiff] = useState<DsaProblemItem["difficulty"]>("Medium");
  const [platform, setPlatform] = useState("LeetCode");

  // AI Checkpoints state
  const [goalInput, setGoalInput] = useState("Graphs, Trees, DP & Sliding Window");
  const [checkpointCount, setCheckpointCount] = useState("5");
  const [generating, setGenerating] = useState(false);
  const [cpError, setCpError] = useState<string | null>(null);
  const [checkpoints, setCheckpoints] = useState<DsaCheckpoint[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(CHECKPOINTS_KEY);
      return raw ? (JSON.parse(raw) as DsaCheckpoint[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CHECKPOINTS_KEY, JSON.stringify(checkpoints));
    }
  }, [checkpoints]);

  const solvedCount = dsaProblems.filter((p) => p.solved).length;
  const filtered =
    difficulty === "All"
      ? dsaProblems
      : dsaProblems.filter((p) => p.difficulty === difficulty);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addDsaProblem({ title: title.trim(), topic, difficulty: probDiff, platform });
    setTitle("");
    setTopic("");
    setModalOpen(false);
  };

  const handleGenerateCheckpoints = async () => {
    setCpError(null);
    setGenerating(true);
    const problemSummary =
      dsaProblems.length > 0
        ? dsaProblems
            .map((p) => `${p.title} [${p.topic}, ${p.difficulty}, ${p.solved ? "Solved" : "Unsolved"}]`)
            .join("; ")
        : "No problems logged yet — starting fresh.";

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "dsa_checkpoints",
          title: goalInput.trim() || "DSA Interview Preparation",
          count: Math.max(2, Math.min(10, Number(checkpointCount) || 5)),
          sourceText: `Focus Target: ${goalInput}\nCurrent Problems Logged (${dsaProblems.length}, Solved ${solvedCount}): ${problemSummary}`,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        checkpoints?: Omit<DsaCheckpoint, "done">[];
      };
      if (!res.ok || !Array.isArray(data.checkpoints)) {
        setCpError(data.error ?? "Failed to generate DSA checkpoints.");
        return;
      }
      const normalized: DsaCheckpoint[] = data.checkpoints.map((cp, idx) => ({
        id: cp.id || `cp-${idx + 1}`,
        title: cp.title,
        topic: cp.topic,
        targetCount: cp.targetCount ?? 5,
        keyProblems: Array.isArray(cp.keyProblems) ? cp.keyProblems : [],
        tip: cp.tip ?? "",
        done: false,
      }));
      setCheckpoints(normalized);
      showToast("AI Checkpoints ready", `Generated ${normalized.length} DSA milestones.`);
    } catch {
      setCpError("Network error while generating DSA checkpoints.");
    } finally {
      setGenerating(false);
    }
  };

  const completedCheckpoints = checkpoints.filter((c) => c.done).length;
  const checkpointPct =
    checkpoints.length > 0 ? Math.round((completedCheckpoints / checkpoints.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="DSA Tracker"
        description="Monitor algorithm problem-solving progress and generate AI-powered study checkpoints."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Log Problem
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Solved Problems"
          value={`${solvedCount} / ${dsaProblems.length}`}
          icon={<Code2 className="h-4 w-4" />}
        />
        <StatCard
          label="Completion Rate"
          value={
            dsaProblems.length > 0
              ? `${Math.round((solvedCount / dsaProblems.length) * 100)}%`
              : "0%"
          }
          accent="cyan"
          icon={<Trophy className="h-4 w-4" />}
        />
        <StatCard
          label="AI Checkpoints"
          value={`${completedCheckpoints} / ${checkpoints.length}`}
          hint={checkpoints.length > 0 ? `${checkpointPct}% complete` : "Generate below"}
          accent="purple"
          icon={<Briefcase className="h-4 w-4" />}
        />
      </div>

      {/* AI CHECKPOINTS BUILDER */}
      <Card elevated className="space-y-4 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--sos-accent-purple)]" />
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                AI DSA Checkpoints
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--sos-text-secondary)]">
              Generate tailored pattern milestones, recommended problems, and study tips using Gemini.
            </p>
          </div>
          {checkpoints.length > 0 ? (
            <Badge variant="cyan">{checkpointPct}% Checkpoints Done</Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder="Target topics or interview goal (e.g., FAANG 4-Week Prep)"
            className={`${INPUT_CLASS} flex-1`}
          />
          <input
            type="number"
            min={2}
            max={10}
            value={checkpointCount}
            onChange={(e) => setCheckpointCount(e.target.value)}
            className={`${INPUT_CLASS} sm:w-24`}
            aria-label="Number of checkpoints"
          />
          <Button
            variant="primary"
            size="sm"
            disabled={generating}
            onClick={() => void handleGenerateCheckpoints()}
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Generate Checkpoints
          </Button>
        </div>

        {cpError ? (
          <div className="rounded border border-[rgba(241,111,121,0.35)] bg-[var(--sos-status-danger-muted)] px-3 py-2 text-xs text-[#F79AA1]">
            {cpError}
          </div>
        ) : null}

        {checkpoints.length > 0 ? (
          <div className="space-y-2.5">
            <ProgressBar value={checkpointPct} accent="purple" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {checkpoints.map((cp) => (
                <div
                  key={cp.id}
                  className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/80 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCheckpoints((prev) =>
                          prev.map((x) => (x.id === cp.id ? { ...x, done: !x.done } : x))
                        )
                      }
                      className="flex items-start gap-2 text-left cursor-pointer"
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          cp.done
                            ? "text-[var(--sos-status-success)]"
                            : "text-[var(--sos-text-muted)]"
                        }`}
                      />
                      <div>
                        <p
                          className={`font-semibold ${
                            cp.done
                              ? "text-[var(--sos-text-muted)] line-through"
                              : "text-[var(--sos-text-primary)]"
                          }`}
                        >
                          {cp.title}
                        </p>
                        <p className="text-[11px] text-[var(--sos-accent-cyan)]">
                          {cp.topic} · Target {cp.targetCount} problems
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCheckpoints((prev) => prev.filter((x) => x.id !== cp.id))
                      }
                      aria-label={`Remove ${cp.title}`}
                      className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {cp.tip ? (
                    <p className="mt-2 text-[11px] text-[var(--sos-text-secondary)]">{cp.tip}</p>
                  ) : null}

                  {cp.keyProblems.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {cp.keyProblems.map((prob) => (
                        <button
                          key={prob}
                          type="button"
                          title="Click to log this problem in DSA Tracker"
                          onClick={() => {
                            addDsaProblem({
                              title: prob,
                              topic: cp.topic,
                              difficulty: "Medium",
                              platform: "LeetCode",
                            });
                            showToast("Added to DSA Tracker", prob);
                          }}
                          className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-card)] px-2 py-0.5 text-[10px] text-[var(--sos-text-primary)] hover:border-[var(--sos-accent-purple)] cursor-pointer"
                        >
                          + {prob}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <Tabs
        value={difficulty}
        onChange={setDifficulty}
        options={[
          { id: "All", label: "All", count: dsaProblems.length },
          { id: "Easy", label: "Easy" },
          { id: "Medium", label: "Medium" },
          { id: "Hard", label: "Hard" },
        ]}
      />

      {filtered.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] text-xs text-[var(--sos-text-secondary)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Problem</th>
                  <th className="px-5 py-3 font-medium">Topic</th>
                  <th className="px-5 py-3 font-medium">Difficulty</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sos-border)]">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-[var(--sos-text-primary)]">{p.title}</td>
                    <td className="px-5 py-3.5 text-xs text-[var(--sos-text-secondary)]">{p.topic}</td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          p.difficulty === "Hard"
                            ? "danger"
                            : p.difficulty === "Medium"
                            ? "warning"
                            : "success"
                        }
                      >
                        {p.difficulty}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Button
                        size="sm"
                        variant={p.solved ? "primary" : "secondary"}
                        onClick={() => toggleDsaSolved(p.id)}
                      >
                        {p.solved ? "Solved" : "Mark Solved"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={<Code2 className="h-5 w-5" />}
          title="No DSA problems logged yet"
          description="Add algorithm problems or click any problem tag in your AI Checkpoints above."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Log Problem
            </Button>
          }
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log DSA Problem">
        <form onSubmit={handleAdd} className="space-y-3 p-6">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Problem Name" className={INPUT_CLASS} />
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (e.g., Graphs, DP)" className={INPUT_CLASS} />
          <div className="grid grid-cols-2 gap-3">
            <select value={probDiff} onChange={(e) => setProbDiff(e.target.value as DsaProblemItem["difficulty"])} className={INPUT_CLASS}>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
            <input value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="Platform" className={INPUT_CLASS} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Save Problem</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
