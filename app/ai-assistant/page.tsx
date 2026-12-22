import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AiAssistantView } from "@/components/pages/personal-views";

export const metadata: Metadata = { title: "AI Assistant" };

export default function AiAssistantPage() {
  return (
    <AppShell>
      <AiAssistantView />
    </AppShell>
  );
}
