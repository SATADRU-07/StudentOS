import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { InternshipsView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "Internships" };

export default function InternshipsPage() {
  return (
    <AppShell>
      <InternshipsView />
    </AppShell>
  );
}
