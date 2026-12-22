import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { CalendarView } from "@/components/pages/overview-views";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <AppShell>
      <CalendarView />
    </AppShell>
  );
}
