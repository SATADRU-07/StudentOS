import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { GoalsHabitsView } from "@/components/pages/productivity-views";

export const metadata: Metadata = { title: "Goals & Habits" };

export default function GoalsPage() {
  return (
    <AppShell>
      <GoalsHabitsView />
    </AppShell>
  );
}
