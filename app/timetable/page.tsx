import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { TimetableView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "Timetable" };

export default function TimetablePage() {
  return (
    <AppShell>
      <TimetableView />
    </AppShell>
  );
}
