"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Flame, Sparkles, Target, Timer } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/context/workspace-context";
import { useMounted } from "@/hooks";

export function AnalyticsView() {
  const {
    weeklyProductivity,
    focusSessionsCompleted,
    tasks,
    assignments,
    goalsHabits,
    exams,
  } = useWorkspace();
  const mounted = useMounted();
  const [timeframe, setTimeframe] = useState<"weekly" | "monthly">("weekly");

  const totalHours = weeklyProductivity.reduce((s, p) => s + p.hours, 0);
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const taskCompletionPct =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const avgStreak =
    goalsHabits.length > 0
      ? Math.round(
          goalsHabits.reduce((acc, g) => acc + g.streakDays, 0) / goalsHabits.length
        )
      : 0;

  const monthlySeries = useMemo(() => {
    const base = Math.max(0, totalHours);
    return [
      { label: "Week 1", hours: Number((base * 0.72).toFixed(1)), sessions: Math.max(0, Math.round(focusSessionsCompleted * 0.7)) },
      { label: "Week 2", hours: Number((base * 0.85).toFixed(1)), sessions: Math.max(0, Math.round(focusSessionsCompleted * 0.85)) },
      { label: "Week 3", hours: Number((base * 0.94).toFixed(1)), sessions: Math.max(0, Math.round(focusSessionsCompleted * 0.9)) },
      { label: "This Week", hours: Number(base.toFixed(1)), sessions: focusSessionsCompleted },
    ];
  }, [totalHours, focusSessionsCompleted]);

  const taskStatusData = useMemo(
    () => [
      {
        stage: "To Do",
        count: tasks.filter((t) => t.boardStatus === "todo" && t.status !== "completed").length,
      },
      {
        stage: "In Progress",
        count: tasks.filter((t) => t.boardStatus === "in_progress").length,
      },
      {
        stage: "Completed",
        count: completedTasks,
      },
      {
        stage: "Assignments Done",
        count: assignments.filter((a) => a.status === "Completed").length,
      },
    ],
    [tasks, assignments, completedTasks]
  );

  const habitData = useMemo(
    () =>
      goalsHabits.map((g) => ({
        name: g.title.length > 16 ? `${g.title.slice(0, 15)}…` : g.title,
        streak: g.streakDays,
        progress: g.progress,
      })),
    [goalsHabits]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productivity Analytics"
        description="Track study hours, focus sessions, task execution, habit streaks, and exam readiness."
        actions={
          <div className="inline-flex rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-0.5">
            {(["weekly", "monthly"] as const).map((tf) => (
              <Button
                key={tf}
                size="sm"
                variant={timeframe === tf ? "primary" : "ghost"}
                onClick={() => setTimeframe(tf)}
                className="capitalize"
              >
                {tf}
              </Button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Study Hours"
          value={`${totalHours.toFixed(1)} h`}
          hint={timeframe === "weekly" ? "This week" : "4-week view"}
          icon={<Sparkles className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="Focus Sessions"
          value={focusSessionsCompleted}
          hint="Pomodoro & study blocks"
          icon={<Timer className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Task Completion"
          value={`${taskCompletionPct}%`}
          hint={`${completedTasks} of ${tasks.length} tasks`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
        <StatCard
          label="Avg Habit Streak"
          value={`${avgStreak}d`}
          hint={`${goalsHabits.length} tracked habits`}
          icon={<Flame className="h-4 w-4" />}
          accent="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* STUDY HOURS CHART */}
        <Card className="p-5 lg:col-span-7">
          <h2 className="mb-4 text-sm font-semibold text-[var(--sos-text-primary)]">
            {timeframe === "weekly" ? "Daily Study Hours" : "Monthly Study Hours Trend"}
          </h2>
          <div className="h-64 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                {timeframe === "weekly" ? (
                  <BarChart
                    data={weeklyProductivity}
                    margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: "#929BAD", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#6C768A", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#151D2A",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="hours" fill="#8B7CFF" radius={[6, 6, 2, 2]} maxBarSize={36} />
                  </BarChart>
                ) : (
                  <AreaChart
                    data={monthlySeries}
                    margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "#929BAD", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#6C768A", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#151D2A",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="hours"
                      stroke="#55C8E8"
                      fill="rgba(85,200,232,0.18)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </div>
        </Card>

        {/* TASK & ASSIGNMENT COMPLETION */}
        <Card className="p-5 lg:col-span-5">
          <h2 className="mb-4 text-sm font-semibold text-[var(--sos-text-primary)]">
            Task & Deliverable Pipeline
          </h2>
          <div className="h-64 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={taskStatusData}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="stage"
                    tick={{ fill: "#929BAD", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#6C768A", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#151D2A",
                      borderColor: "rgba(255,255,255,0.12)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" fill="#55C8E8" radius={[6, 6, 2, 2]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Skeleton className="h-64 w-full" />
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* HABIT STREAKS */}
        <Card className="p-5 lg:col-span-6">
          <h2 className="mb-4 text-sm font-semibold text-[var(--sos-text-primary)]">
            Habit & Goal Streaks (Days)
          </h2>
          {habitData.length > 0 ? (
            <div className="h-56 w-full">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={habitData}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#929BAD", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#6C768A", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#151D2A",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="streak" fill="#36C98F" radius={[6, 6, 2, 2]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Skeleton className="h-56 w-full" />
              )}
            </div>
          ) : (
            <p className="py-12 text-center text-xs text-[var(--sos-text-muted)]">
              Add goals or habits to visualize streak momentum.
            </p>
          )}
        </Card>

        {/* EXAM READINESS SUMMARY */}
        <Card className="space-y-4 p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-[var(--sos-accent-purple)]" />
            <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Exam Preparation Readiness
            </h2>
          </div>

          {exams.length > 0 ? (
            <div className="space-y-3">
              {exams.map((ex) => (
                <div key={ex.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--sos-text-primary)]">
                      {ex.subject} ({ex.dateLabel})
                    </span>
                    <span className="font-mono text-[var(--sos-accent-cyan)]">{ex.progress}%</span>
                  </div>
                  <ProgressBar value={ex.progress} accent={ex.accent} />
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-xs text-[var(--sos-text-muted)]">
              Schedule examinations to track preparation progress here.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
