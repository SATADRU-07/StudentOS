import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { FlashcardsView } from "@/components/pages/study-views";

export const metadata: Metadata = { title: "Flashcards" };

export default function FlashcardsPage() {
  return (
    <AppShell>
      <FlashcardsView />
    </AppShell>
  );
}
