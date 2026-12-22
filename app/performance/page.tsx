import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { PerformanceView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "Academic Performance" };

export default function PerformancePage() {
  return (
    <AppShell>
      <PerformanceView />
    </AppShell>
  );
}
