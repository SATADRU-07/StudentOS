"use client";

import { useState } from "react";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";

export { CalendarView } from "./calendar-view";

export function NotificationsView() {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
  } = useWorkspace();
  const [tab, setTab] = useState<"all" | "unread" | "Academic" | "Career">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered = notifications.filter((n) => {
    if (tab === "unread") return !n.read;
    if (tab === "Academic" || tab === "Career") return n.category === tab;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Stay on top of upcoming assignment deadlines, internship timelines, and workspace milestones."
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Alerts" value={notifications.length} icon={<Bell className="h-4 w-4" />} />
        <StatCard label="Unread" value={unreadCount} accent="cyan" icon={<Bell className="h-4 w-4" />} />
        <StatCard
          label="Academic Alerts"
          value={notifications.filter((n) => n.category === "Academic").length}
          accent="purple"
          icon={<Bell className="h-4 w-4" />}
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { id: "all", label: "All", count: notifications.length },
          { id: "unread", label: "Unread", count: unreadCount },
          { id: "Academic", label: "Academic" },
          { id: "Career", label: "Career" },
        ]}
      />

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item.id} interactive className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.read ? "bg-white/15" : "bg-[var(--sos-accent-purple)]"
                    }`}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                        {item.title}
                      </h3>
                      <Badge variant={item.category === "Career" ? "cyan" : "purple"}>
                        {item.category}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--sos-text-secondary)]">
                      {item.message}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[var(--sos-text-muted)]">
                      {item.timestamp}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!item.read ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void markNotificationRead(item.id)}
                    >
                      Mark read
                    </Button>
                  ) : (
                    <Badge variant="outline">Read</Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteNotification(item.id)}
                    aria-label="Delete notification"
                    className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="You're all caught up"
          description="No notifications match this filter right now."
        />
      )}
    </div>
  );
}
