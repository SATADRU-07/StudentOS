"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Search } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/navigation";
import { Modal } from "@/components/ui/modal";
import { useWorkspace } from "@/context/workspace-context";
import { cn } from "@/lib/utils";
import type { QuickAddKind } from "@/types";

interface CommandEntry {
  id: string;
  label: string;
  detail: string;
  section: string;
  action: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    openQuickAdd,
    subjects,
    tasks,
    notes,
    projects,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Global Ctrl/Cmd + K shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const closePalette = () => {
    setCommandPaletteOpen(false);
    setQuery("");
    setSelectedIndex(0);
  };

  const entries = useMemo<CommandEntry[]>(() => {
    const quickItems: { kind: QuickAddKind; label: string }[] = [
      { kind: "task", label: "Quick Add: New Task" },
      { kind: "assignment", label: "Quick Add: New Assignment" },
      { kind: "note", label: "Quick Add: New Note" },
      { kind: "event", label: "Quick Add: New Event" },
      { kind: "project", label: "Quick Add: New Project" },
    ];

    const all: CommandEntry[] = [
      ...quickItems.map((q) => ({
        id: `qa-${q.kind}`,
        label: q.label,
        detail: "Open Quick Add form",
        section: "Quick Actions",
        action: () => {
          closePalette();
          openQuickAdd(q.kind);
        },
      })),
      ...NAV_ITEMS.map((item) => ({
        id: `nav-${item.id}`,
        label: item.label,
        detail: item.group,
        section: "Navigation",
        action: () => {
          router.push(item.href);
          closePalette();
        },
      })),
      ...subjects.map((sub) => ({
        id: `sub-${sub.id}`,
        label: `${sub.code} — ${sub.name}`,
        detail: sub.faculty,
        section: "Subjects",
        action: () => {
          router.push("/subjects");
          closePalette();
        },
      })),
      ...tasks.slice(0, 8).map((t) => ({
        id: `task-${t.id}`,
        label: t.title,
        detail: `${t.course} · ${t.dueLabel}`,
        section: "Tasks",
        action: () => {
          router.push("/tasks");
          closePalette();
        },
      })),
      ...notes.map((n) => ({
        id: `note-${n.id}`,
        label: n.title,
        detail: n.category,
        section: "Notes",
        action: () => {
          router.push("/notes");
          closePalette();
        },
      })),
      ...projects.map((p) => ({
        id: `proj-${p.id}`,
        label: p.name,
        detail: p.description,
        section: "Projects",
        action: () => {
          router.push("/projects");
          closePalette();
        },
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (entry) =>
          entry.label.toLowerCase().includes(q) ||
          entry.detail.toLowerCase().includes(q) ||
          entry.section.toLowerCase().includes(q)
      )
      .slice(0, 14);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, subjects, tasks, notes, projects]);

  const clampedIndex = Math.min(selectedIndex, Math.max(0, entries.length - 1));

  return (
    <Modal
      open={commandPaletteOpen}
      onClose={closePalette}
      hideHeader
      ariaLabel="Command Palette"
      maxWidthClass="max-w-xl"
    >
      <div
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex((idx) => (entries.length ? (idx + 1) % entries.length : 0));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex((idx) =>
              entries.length ? (idx - 1 + entries.length) % entries.length : 0
            );
          } else if (e.key === "Enter" && entries[clampedIndex]) {
            e.preventDefault();
            entries[clampedIndex].action();
          }
        }}
      >
        <div className="flex items-center gap-3 border-b border-[var(--sos-border)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--sos-accent-purple)]" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a page, subject, task, note, project, or action..."
            aria-label="Command palette search"
            className="w-full bg-transparent text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--sos-text-muted)]">
            Esc
          </kbd>
        </div>

        <div className="sos-scroll max-h-80 overflow-y-auto p-2">
          {entries.length > 0 ? (
            <ul className="space-y-0.5">
              {entries.map((entry, idx) => {
                const selected = idx === clampedIndex;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={entry.action}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-[var(--sos-radius-sm)] px-3 py-2 text-left transition-colors cursor-pointer",
                        selected
                          ? "bg-[rgba(139,124,255,0.16)] text-[var(--sos-text-primary)]"
                          : "text-[var(--sos-text-secondary)] hover:bg-white/[0.04]"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {entry.section === "Quick Actions" ? (
                          <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--sos-accent-cyan)]" aria-hidden="true" />
                        ) : (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--sos-text-muted)]" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[var(--sos-text-primary)]">
                            {entry.label}
                          </p>
                          <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                            {entry.detail}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-[var(--sos-text-secondary)]">
                        {entry.section}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="py-10 text-center text-xs text-[var(--sos-text-secondary)]">
              No commands match &ldquo;{query}&rdquo;.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 px-4 py-2 text-[11px] text-[var(--sos-text-muted)]">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span>Ctrl / Cmd + K</span>
        </div>
      </div>
    </Modal>
  );
}
