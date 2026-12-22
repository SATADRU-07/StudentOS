import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { RoadmapsView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "Skill Roadmaps" };

export default function RoadmapsPage() {
  return (
    <AppShell>
      <RoadmapsView />
    </AppShell>
  );
}
