import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { NotesView } from "@/components/pages/study-views";

export const metadata: Metadata = { title: "My Notes" };

export default function NotesPage() {
  return (
    <AppShell>
      <NotesView />
    </AppShell>
  );
}
