import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AttendanceView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "Attendance" };

export default function AttendancePage() {
  return (
    <AppShell>
      <AttendanceView />
    </AppShell>
  );
}
