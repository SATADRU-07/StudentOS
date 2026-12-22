import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { NotificationsView } from "@/components/pages/overview-views";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <AppShell>
      <NotificationsView />
    </AppShell>
  );
}
