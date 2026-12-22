import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { StudyPlannerView } from "@/components/pages/study-planner-view";

export const metadata: Metadata = { title: "Smart Study Planner" };

export default function StudyPlannerPage() {
  return (
    <AppShell>
      <StudyPlannerView />
    </AppShell>
  );
}
