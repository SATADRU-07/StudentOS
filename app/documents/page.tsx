import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { DocumentsView } from "@/components/pages/study-views";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <AppShell>
      <DocumentsView />
    </AppShell>
  );
}
