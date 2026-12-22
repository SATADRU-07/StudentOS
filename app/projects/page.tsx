import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ProjectsView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "My Projects" };

export default function ProjectsPage() {
  return (
    <AppShell>
      <ProjectsView />
    </AppShell>
  );
}
