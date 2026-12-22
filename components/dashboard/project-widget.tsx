"use client";

import Link from "next/link";
import { Code2, FolderKanban } from "lucide-react";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";

export function ProjectWidget() {
  const { projects } = useWorkspace();
  const activeProjects = projects.filter((p) => p.status !== "Completed").slice(0, 2);

  return (
    <DashboardCard
      title="Active Projects"
      icon={<FolderKanban className="h-4 w-4" />}
      href="/projects"
    >
      <div className="space-y-3">
        {activeProjects.length > 0 ? (
          activeProjects.map((project, idx) => (
            <Link
              key={project.id}
              href="/projects"
              className="block rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/60 p-3.5 transition-colors hover:border-[var(--sos-border-strong)] hover:bg-[var(--sos-bg-elevated)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--sos-radius-sm)] border border-[rgba(85,200,232,0.28)] bg-[var(--sos-accent-cyan-muted)] text-[var(--sos-accent-cyan)]">
                    <Code2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--sos-text-primary)]">
                      {project.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--sos-text-secondary)]">
                      {project.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {project.stack.map((tech) => (
                        <Badge key={tech} variant="default" className="px-2 py-0 text-[10px]">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-[var(--sos-text-primary)]">
                  {project.progress}%
                </span>
              </div>

              <div className="mt-3">
                <ProgressBar
                  value={project.progress}
                  accent={idx % 2 === 0 ? "purple" : "cyan"}
                  label={`${project.name} progress`}
                />
              </div>
            </Link>
          ))
        ) : (
          <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 p-5 text-center text-xs text-[var(--sos-text-secondary)]">
            No active projects yet. Add one with Quick Add.
          </div>
        )}
      </div>
    </DashboardCard>
  );
}
