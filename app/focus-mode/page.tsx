import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { FocusModeView } from "@/components/pages/study-views";

export const metadata: Metadata = { title: "Focus Mode" };

export default function FocusModePage() {
  return (
    <AppShell>
      <FocusModeView />
    </AppShell>
  );
}
