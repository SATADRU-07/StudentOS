import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AiStudyHubView } from "@/components/pages/study-views";

export const metadata: Metadata = { title: "AI Study Hub" };

export default function AiStudyHubPage() {
  return (
    <AppShell>
      <AiStudyHubView />
    </AppShell>
  );
}
