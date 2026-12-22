import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { ExaminationsView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "Examinations" };

export default function ExaminationsPage() {
  return (
    <AppShell>
      <ExaminationsView />
    </AppShell>
  );
}
