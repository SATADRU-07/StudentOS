import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { TasksView } from "@/components/pages/productivity-views";

export const metadata: Metadata = { title: "Task Manager" };

export default function TasksPage() {
  return (
    <AppShell>
      <TasksView />
    </AppShell>
  );
}
