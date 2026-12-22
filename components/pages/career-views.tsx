"use client";

import { useState } from "react";
import { CheckCircle2, Compass, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { ProgressBar } from "@/components/ui/progress";
import { useWorkspace } from "@/context/workspace-context";

export { ProjectsView, InternshipsView, HackathonsView } from "./career-tracker-views";
export { DsaTrackerView } from "./dsa-tracker-view";
export { ResumeView } from "./resume-view";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

export function RoadmapsView() {
  const { roadmaps, addRoadmap, toggleRoadmapMilestone } = useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [track, setTrack] = useState("");
  const [firstMilestone, setFirstMilestone] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addRoadmap({ title: title.trim(), track, firstMilestone });
    setTitle("");
    setTrack("");
    setFirstMilestone("");
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skill Roadmaps"
        description="Structured engineering and interview preparation milestones."
        actions={
          <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Roadmap
          </Button>
        }
      />

      {roadmaps.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {roadmaps.map((rm) => {
            const done = rm.milestones.filter((m) => m.done).length;
            const pct = Math.round((done / rm.milestones.length) * 100);

            return (
              <Card key={rm.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="cyan">{rm.track}</Badge>
                    <h3 className="mt-2 text-base font-semibold text-[var(--sos-text-primary)]">
                      {rm.title}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[var(--sos-accent-purple)]">
                    {pct}%
                  </span>
                </div>

                <div className="my-4">
                  <ProgressBar value={pct} accent="purple" />
                </div>

                <div className="space-y-2">
                  {rm.milestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleRoadmapMilestone(rm.id, m.id)}
                      className="flex w-full items-center gap-3 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/65 px-3 py-2.5 text-left transition-colors hover:border-[var(--sos-border-strong)] cursor-pointer"
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          m.done
                            ? "text-[var(--sos-status-success)]"
                            : "text-[var(--sos-text-muted)]"
                        }`}
                      />
                      <span
                        className={`text-xs ${
                          m.done
                            ? "text-[var(--sos-text-secondary)] line-through"
                            : "text-[var(--sos-text-primary)]"
                        }`}
                      >
                        {m.label}
                      </span>
                    </button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Compass className="h-5 w-5" />}
          title="No skill roadmaps yet"
          description="Create a personalized learning roadmap to track technical milestones."
          action={
            <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Create Roadmap
            </Button>
          }
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Skill Roadmap">
        <form onSubmit={handleAdd} className="space-y-3 p-6">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Roadmap Title" className={INPUT_CLASS} />
          <input value={track} onChange={(e) => setTrack(e.target.value)} placeholder="Track (e.g., Full-Stack, AI/ML)" className={INPUT_CLASS} />
          <input value={firstMilestone} onChange={(e) => setFirstMilestone(e.target.value)} placeholder="First Milestone" className={INPUT_CLASS} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
