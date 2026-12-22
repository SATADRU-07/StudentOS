"use client";

import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardCard } from "@/components/dashboard/dashboard-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";

export function ProductivityChart() {
  const { weeklyProductivity } = useWorkspace();
  const mounted = useMounted();

  const totalHours = weeklyProductivity
    .reduce((sum, pt) => sum + pt.hours, 0)
    .toFixed(1);

  return (
    <DashboardCard
      title="Weekly Productivity"
      icon={<BarChart3 className="h-4 w-4" />}
      href="/analytics"
      actionLabel="Analytics"
      headerExtra={
        <div className="text-right">
          <p className="font-mono text-sm font-semibold text-[var(--sos-text-primary)]">
            {totalHours} h
          </p>
          <p className="text-[10px] font-medium text-[var(--sos-text-muted)]">
            This week
          </p>
        </div>
      }
    >
      <div className="h-44 w-full">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyProductivity}
              margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
            >
              <defs>
                <linearGradient id="sosBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B7CFF" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#55C8E8" stopOpacity={0.5} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#929BAD", fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6C768A", fontSize: 11 }}
                tickFormatter={(v) => `${v}h`}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as (typeof weeklyProductivity)[number];
                  return (
                    <div className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-elevated)] px-3 py-2 text-xs shadow-[var(--sos-shadow-elevated)]">
                      <p className="font-medium text-[var(--sos-text-primary)]">
                        {item.dateLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-[var(--sos-accent-cyan)]">
                        {item.hours} hours
                      </p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="hours" radius={[6, 6, 2, 2]} maxBarSize={30}>
                {weeklyProductivity.map((entry) => (
                  <Cell key={entry.day} fill="url(#sosBarGrad)" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton className="h-44 w-full" />
        )}
      </div>
    </DashboardCard>
  );
}
