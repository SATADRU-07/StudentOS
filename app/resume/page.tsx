import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ResumeView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "Resume Manager" };

export default function ResumePage() {
  return (
    <AppShell>
      <ResumeView />
    </AppShell>
  );
}
