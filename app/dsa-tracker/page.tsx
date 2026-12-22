import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { DsaTrackerView } from "@/components/pages/career-views";

export const metadata: Metadata = { title: "DSA Tracker" };

export default function DsaTrackerPage() {
  return (
    <AppShell>
      <DsaTrackerView />
    </AppShell>
  );
}
