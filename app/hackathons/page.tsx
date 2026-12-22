import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { HackathonsView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "Hackathons" };

export default function HackathonsPage() {
  return (
    <AppShell>
      <HackathonsView />
    </AppShell>
  );
}
