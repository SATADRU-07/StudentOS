"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/navigation";
import { useWorkspace } from "@/context/workspace-context";

interface SearchHit {
  id: string;
  label: string;
  sublabel: string;
  kind: string;
  href: string;
}

export function GlobalSearch() {
  const router = useRouter();
  const { subjects, tasks, assignments, notes, projects, setCommandPaletteOpen } =
    useWorkspace();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<number | null>(null);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const pool: SearchHit[] = [
      ...NAV_ITEMS.map((item) => ({
        id: `nav-${item.id}`,
        label: item.label,
        sublabel: item.group,
        kind: "Page",
        href: item.href,
      })),
      ...subjects.map((sub) => ({
        id: `sub-${sub.id}`,
        label: `${sub.code} · ${sub.name}`,
        sublabel: `${sub.faculty} · ${sub.room}`,
        kind: "Subject",
        href: "/subjects",
      })),
      ...tasks.map((task) => ({
        id: `task-${task.id}`,
        label: task.title,
        sublabel: `${task.course} · ${task.dueLabel}`,
        kind: "Task",
        href: "/tasks",
      })),
      ...assignments.map((asg) => ({
        id: `asg-${asg.id}`,
        label: asg.title,
        sublabel: `${asg.subject} · ${asg.dueDate}`,
        kind: "Assignment",
        href: "/assignments",
      })),
      ...notes.map((note) => ({
        id: `note-${note.id}`,
        label: note.title,
        sublabel: `${note.category} · ${note.updatedAt}`,
        kind: "Note",
        href: "/notes",
      })),
      ...projects.map((proj) => ({
        id: `proj-${proj.id}`,
        label: proj.name,
        sublabel: proj.description,
        kind: "Project",
        href: "/projects",
      })),
    ];

    return pool
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.sublabel.toLowerCase().includes(q) ||
          item.kind.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, subjects, tasks, assignments, notes, projects]);

  const showDropdown = focused && query.trim().length > 0;

  return (
    <div className="relative w-full max-w-xs sm:max-w-sm">
      <div className="flex h-9 items-center gap-2 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-card)]/90 px-3 transition-colors focus-within:border-[var(--sos-border-accent)] focus-within:bg-[var(--sos-bg-elevated)]">
        <Search className="h-3.5 w-3.5 shrink-0 text-[var(--sos-text-muted)]" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (blurTimer.current) window.clearTimeout(blurTimer.current);
            setFocused(true);
          }}
          onBlur={() => {
            blurTimer.current = window.setTimeout(() => setFocused(false), 140);
          }}
          placeholder="Search anything..."
          aria-label="Global search across pages, subjects, tasks, notes, and projects"
          className="w-full bg-transparent text-xs text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="rounded p-0.5 text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)]"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden shrink-0 rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)] sm:inline-block cursor-pointer"
          >
            Ctrl K
          </button>
        )}
      </div>

      {showDropdown ? (
        <div className="absolute top-11 right-0 left-0 z-40 overflow-hidden rounded-[var(--sos-radius-md)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-elevated)] shadow-[var(--sos-shadow-elevated)]">
          {hits.length > 0 ? (
            <ul className="max-h-80 overflow-y-auto p-1.5">
              {hits.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      router.push(hit.href);
                      setQuery("");
                      setFocused(false);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-[var(--sos-radius-sm)] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[var(--sos-text-primary)]">
                        {hit.label}
                      </p>
                      <p className="truncate text-[11px] text-[var(--sos-text-muted)]">
                        {hit.sublabel}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-[var(--sos-text-secondary)]">
                      {hit.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 py-6 text-center text-xs text-[var(--sos-text-secondary)]">
              No matching pages, subjects, tasks, notes, or projects.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
