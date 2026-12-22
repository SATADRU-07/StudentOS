import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AnalyticsView } from "@/components/pages/productivity-views";

export const metadata: Metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <AppShell>
      <AnalyticsView />
    </AppShell>
  );
}
