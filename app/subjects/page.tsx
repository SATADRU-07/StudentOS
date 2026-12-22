import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { SubjectsView } from "@/components/pages/academics-views";

export const metadata: Metadata = { title: "My Subjects" };

export default function SubjectsPage() {
  return (
    <AppShell>
      <SubjectsView />
    </AppShell>
  );
}
