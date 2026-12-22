import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { AssignmentsView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "Assignments" };

export default function AssignmentsPage() {
  return (
    <AppShell>
      <AssignmentsView />
    </AppShell>
  );
}
