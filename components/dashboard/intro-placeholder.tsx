"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Briefcase,
  CalendarClock,
  FolderPlus,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { PreviewState, WorkspaceModuleDescriptor } from "@/types";

export interface IntroPlaceholderProps {
  modules: readonly WorkspaceModuleDescriptor[];
  tagline: string;
}

const MODULE_ICONS: Record<string, typeof BookOpen> = {
  academics: BookOpen,
  assignments: CalendarClock,
  "ai-study": Sparkles,
  career: Briefcase,
};

const STATE_OPTIONS: { id: PreviewState; label: string }[] = [
  { id: "ready", label: "Overview" },
  { id: "empty", label: "Empty state" },
  { id: "loading", label: "Loading state" },
];

export function IntroPlaceholder({ modules, tagline }: IntroPlaceholderProps) {
  const [previewState, setPreviewState] = useState<PreviewState>("ready");
  const prefersReducedMotion = useReducedMotion();

  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="flex flex-1 flex-col gap-8">
      <SectionHeader
        badge={
          <Badge variant="cyan">
            <Layers className="h-3 w-3" aria-hidden="true" />
            Workspace Initialized
          </Badge>
        }
        title={tagline}
        description="StudentOS unifies your academics, attendance, assignments, exam prep, AI study workflows, projects, and internships in one focused dark workspace."
        actions={
          <div
            role="group"
            aria-label="Workspace state preview"
            className="inline-flex items-center rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-1"
          >
            {STATE_OPTIONS.map((option) => {
              const active = previewState === option.id;
              return (
                <Button
                  key={option.id}
                  size="sm"
                  variant={active ? "secondary" : "ghost"}
                  aria-pressed={active}
                  onClick={() => setPreviewState(option.id)}
                  className={cn(
                    "rounded-[6px] px-3",
                    active && "border-[var(--sos-border-strong)] text-[var(--sos-text-primary)]"
                  )}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>
        }
      />

      <AnimatePresence mode="wait">
        {previewState === "ready" && (
          <motion.section
            key="ready"
            aria-label="Initial workspace modules"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
            className="space-y-6"
          >
            <Card elevated className="overflow-hidden">
              <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-[var(--sos-accent-purple)]">
                      Dashboard Placeholder
                    </span>
                    <Badge variant="outline">Phase 1</Badge>
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight text-[var(--sos-text-primary)]">
                    Core architecture ready for Phase 2 modules
                  </h2>
                  <p className="text-sm text-[var(--sos-text-secondary)]">
                    Design tokens, layout shell, and module boundaries are active. Live semester metrics and navigation arrive in Phase 2.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-3.5 py-2 text-xs text-[var(--sos-text-secondary)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[var(--sos-accent-cyan)]"
                  />
                  <span>No live data connected yet</span>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {modules.map((mod) => {
                const Icon = MODULE_ICONS[mod.id] ?? Layers;
                const isPurple = mod.accent === "purple";

                return (
                  <Card key={mod.id} interactive className="flex flex-col justify-between">
                    <CardHeader>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-[var(--sos-radius-sm)] border",
                            isPurple
                              ? "border-[rgba(139,124,255,0.28)] bg-[var(--sos-accent-purple-muted)] text-[var(--sos-accent-purple)]"
                              : "border-[rgba(85,200,232,0.28)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]"
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <Badge variant={isPurple ? "purple" : "cyan"}>
                          Slot Ready
                        </Badge>
                      </div>
                      <CardTitle>{mod.title}</CardTitle>
                      <CardDescription>{mod.summary}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="rounded-[var(--sos-radius-sm)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/75 px-3.5 py-3">
                        <p className="text-xs font-medium text-[var(--sos-text-primary)]">
                          {mod.emptyTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--sos-text-muted)]">
                          {mod.emptyDescription}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </motion.section>
        )}

        {previewState === "empty" && (
          <motion.section
            key="empty"
            aria-label="Empty workspace state"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
          >
            <EmptyState
              icon={<FolderPlus className="h-5 w-5" aria-hidden="true" />}
              title="Your StudentOS workspace is empty"
              description="Once semester setup and module dashboards are built in Phase 2, your courses, assignments, attendance thresholds, and study spaces will appear here."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreviewState("ready")}
                >
                  Return to workspace overview
                </Button>
              }
            />
          </motion.section>
        )}

        {previewState === "loading" && (
          <motion.section
            key="loading"
            aria-label="Loading workspace state"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={transition}
            className="space-y-4"
          >
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--sos-text-secondary)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--sos-accent-purple)]" aria-hidden="true" />
              <span>Loading workspace state preview...</span>
            </div>
            <Card>
              <div className="space-y-3 p-6">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-72 max-w-full" />
                <Skeleton className="h-4 w-full max-w-xl" />
              </div>
            </Card>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index}>
                  <div className="space-y-3 p-6">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-9 w-9" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </div>
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                </Card>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
