"use client";

import Link from "next/link";
import { FileText, NotebookPen } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { useWorkspace } from "@/context/workspace-context";

export function NotesWidget() {
  const { notes } = useWorkspace();

  return (
    <DashboardCard
      title="Recent Notes"
      icon={<NotebookPen className="h-4 w-4" />}
      href="/notes"
    >
      <div className="space-y-2.5">
        {notes.length > 0 ? (
          notes.slice(0, 3).map((note) => (
            <Link
              key={note.id}
              href="/notes"
              className="flex items-center justify-between gap-3 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3 transition-colors hover:border-[var(--sos-border-strong)] hover:bg-[var(--sos-bg-elevated)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(139,124,255,0.28)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-accent-purple)]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                    {note.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--sos-text-secondary)]">
                    {note.category} · {note.updatedAt}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-[var(--sos-text-muted)]">
                •••
              </span>
            </Link>
          ))
        ) : (
          <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-5 text-center text-xs text-[var(--sos-text-secondary)]">
            No notes yet. Use Quick Add to save your first study note.
          </div>
        )}
      </div>
    </DashboardCard>
  );
}
