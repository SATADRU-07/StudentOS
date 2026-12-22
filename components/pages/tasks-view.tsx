"use client";

import { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Kanban,
  List as ListIcon,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useWorkspace } from "@/context/workspace-context";
import { isDeadlineOverdue } from "@/lib/planning";
import type { RecurrencePattern, TaskBoardStatus, TaskItem } from "@/types";

const INPUT_CLASS =
  "w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border-strong)] bg-[var(--sos-bg-secondary)] px-3 py-2 text-sm text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none";

const PRIORITY_RANK: Record<TaskItem["priority"], number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

const BOARD_COLUMNS: {
  id: TaskBoardStatus;
  label: string;
  accent: string;
  badge: "default" | "cyan" | "success";
}[] = [
  { id: "todo", label: "To Do", accent: "border-[var(--sos-border-strong)]", badge: "default" },
  { id: "in_progress", label: "In Progress", accent: "border-[rgba(85,200,232,0.35)]", badge: "cyan" },
  { id: "completed", label: "Completed", accent: "border-[rgba(54,201,143,0.35)]", badge: "success" },
];

function formatDateLabelFromIso(iso: string): string {
  if (!iso) return "No deadline";
  const parsed = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function TasksView() {
  const {
    tasks,
    subjects,
    addTask,
    updateTask,
    moveTaskBoardStatus,
    toggleTaskStatus,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<"list" | "kanban" | "calendar">("list");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "in_progress" | "overdue" | "completed">("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskItem["priority"]>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"deadline" | "priority" | "estimate">("deadline");
  const [query, setQuery] = useState("");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [category, setCategory] = useState("Academic");
  const [dueDateIso, setDueDateIso] = useState("");
  const [dueLabel, setDueLabel] = useState("");
  const [priority, setPriority] = useState<TaskItem["priority"]>("Medium");
  const [estimatedMinutes, setEstimatedMinutes] = useState("30");
  const [recurrence, setRecurrence] = useState<RecurrencePattern>("none");

  // Drag & drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskBoardStatus | null>(null);

  // Calendar view month state
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedCalDate, setSelectedCalDate] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10);
  });

  const categories = useMemo(() => {
    const set = new Set<string>(["Academic", "Study", "Project", "Career", "Personal"]);
    tasks.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [tasks]);

  const enrichedTasks = useMemo(
    () =>
      tasks.map((t) => {
        const overdue = t.status !== "completed" && (t.status === "overdue" || isDeadlineOverdue(t.dueDateIso));
        return { ...t, isOverdue: overdue };
      }),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedTasks
      .filter((t) => {
        if (statusFilter === "pending") return t.boardStatus === "todo" && !t.isOverdue;
        if (statusFilter === "in_progress") return t.boardStatus === "in_progress";
        if (statusFilter === "overdue") return t.isOverdue;
        if (statusFilter === "completed") return t.boardStatus === "completed";
        return true;
      })
      .filter((t) => (priorityFilter === "all" ? true : t.priority === priorityFilter))
      .filter((t) => (categoryFilter === "all" ? true : t.category === categoryFilter))
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.course.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
        }
        if (sortBy === "estimate") {
          return (b.estimatedMinutes ?? 0) - (a.estimatedMinutes ?? 0);
        }
        const aDate = a.dueDateIso ?? "9999-12-31";
        const bDate = b.dueDateIso ?? "9999-12-31";
        return aDate.localeCompare(bDate);
      });
  }, [enrichedTasks, statusFilter, priorityFilter, categoryFilter, query, sortBy]);

  const counts = useMemo(() => {
    const pending = enrichedTasks.filter((t) => t.boardStatus !== "completed").length;
    const inProgress = enrichedTasks.filter((t) => t.boardStatus === "in_progress").length;
    const overdue = enrichedTasks.filter((t) => t.isOverdue).length;
    const completed = enrichedTasks.filter((t) => t.boardStatus === "completed").length;
    const remainingMinutes = enrichedTasks
      .filter((t) => t.boardStatus !== "completed")
      .reduce((acc, t) => acc + (t.estimatedMinutes || 0), 0);
    return { pending, inProgress, overdue, completed, remainingMinutes };
  }, [enrichedTasks]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle("");
    setCourse(subjects[0]?.name ?? "General");
    setCategory("Academic");
    setDueDateIso("");
    setDueLabel("");
    setPriority("Medium");
    setEstimatedMinutes("45");
    setRecurrence("none");
    setModalOpen(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setCourse(task.course);
    setCategory(task.category || "Academic");
    setDueDateIso(task.dueDateIso ?? "");
    setDueLabel(task.dueLabel);
    setPriority(task.priority);
    setEstimatedMinutes(String(task.estimatedMinutes ?? 30));
    setRecurrence(task.recurrence ?? "none");
    setModalOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const parsedMinutes = Math.max(5, Math.min(600, Number(estimatedMinutes) || 30));
    const computedLabel =
      dueLabel.trim() || (dueDateIso ? formatDateLabelFromIso(dueDateIso) : "Flexible");

    if (editingTask) {
      await updateTask(editingTask.id, {
        title: title.trim(),
        course: course.trim() || "General",
        category,
        dueDateIso: dueDateIso || null,
        dueLabel: computedLabel,
        priority,
        estimatedMinutes: parsedMinutes,
        recurrence,
      });
    } else {
      await addTask({
        title: title.trim(),
        course: course.trim() || "General",
        category,
        dueDateIso: dueDateIso || null,
        dueLabel: computedLabel,
        priority,
        estimatedMinutes: parsedMinutes,
        recurrence,
      });
    }
    setModalOpen(false);
  };

  const handleAddSubtask = async (taskId: string) => {
    const draft = (subtaskDrafts[taskId] ?? "").trim();
    if (!draft) return;
    setSubtaskDrafts((prev) => ({ ...prev, [taskId]: "" }));
    await addSubtask(taskId, draft);
  };

  // Calendar Grid Helpers
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const tasksByIso = useMemo(() => {
    const map = new Map<string, typeof filteredTasks>();
    filteredTasks.forEach((t) => {
      if (!t.dueDateIso) return;
      const list = map.get(t.dueDateIso) ?? [];
      list.push(t);
      map.set(t.dueDateIso, list);
    });
    return map;
  }, [filteredTasks]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Manager"
        description="Manage tasks with checklists, recurring schedules, time estimates, and Kanban drag-and-drop."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-0.5">
              {(
                [
                  { id: "list", label: "List", icon: ListIcon },
                  { id: "kanban", label: "Kanban", icon: Kanban },
                  { id: "calendar", label: "Calendar", icon: CalendarIcon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === id
                      ? "bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                      : "text-[var(--sos-text-secondary)] hover:text-[var(--sos-text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <Button variant="primary" size="sm" onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Task
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Open Tasks"
          value={counts.pending}
          hint={`${Math.round((counts.remainingMinutes / 60) * 10) / 10}h estimated`}
          icon={<CheckSquare className="h-4 w-4" />}
          accent="purple"
        />
        <StatCard
          label="In Progress"
          value={counts.inProgress}
          hint="Active Kanban column"
          icon={<Clock className="h-4 w-4" />}
          accent="cyan"
        />
        <StatCard
          label="Overdue"
          value={counts.overdue}
          hint={counts.overdue > 0 ? "Needs attention" : "On track"}
          icon={<Clock className="h-4 w-4" />}
          accent={counts.overdue > 0 ? "danger" : "success"}
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          hint="Finished tasks"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="success"
        />
      </div>

      {/* Filters & Sorting Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { id: "all", label: "All", count: enrichedTasks.length },
              { id: "pending", label: "To Do" },
              { id: "in_progress", label: "In Progress", count: counts.inProgress },
              { id: "overdue", label: "Overdue", count: counts.overdue },
              { id: "completed", label: "Completed", count: counts.completed },
            ]}
          />

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-48 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--sos-text-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-full rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--sos-text-primary)] placeholder:text-[var(--sos-text-muted)] focus:border-[var(--sos-accent-purple)] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--sos-text-primary)]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as "all" | TaskItem["priority"])}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--sos-text-primary)]"
            >
              <option value="all">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "deadline" | "priority" | "estimate")}
              className="rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2.5 py-1.5 text-xs text-[var(--sos-text-primary)]"
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
              <option value="estimate">Sort: Estimate</option>
            </select>
          </div>
        </div>
      </Card>

      {/* LIST VIEW */}
      {viewMode === "list" ? (
        filteredTasks.length > 0 ? (
          <Card className="divide-y divide-[var(--sos-border)]">
            {filteredTasks.map((task) => {
              const isExpanded = expandedTaskId === task.id;
              const doneSubs = task.subtasks.filter((s) => s.completed).length;

              return (
                <div key={task.id} className="p-4 transition-colors hover:bg-white/[0.015]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() => void toggleTaskStatus(task.id)}
                        aria-label={`Toggle ${task.title}`}
                        className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                          task.status === "completed"
                            ? "border-[var(--sos-status-success)] bg-[var(--sos-status-success-muted)] text-[var(--sos-status-success)]"
                            : "border-[var(--sos-border-strong)] hover:border-[var(--sos-accent-purple)]"
                        }`}
                      >
                        {task.status === "completed" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : null}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-medium ${
                              task.status === "completed"
                                ? "text-[var(--sos-text-muted)] line-through"
                                : "text-[var(--sos-text-primary)]"
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.boardStatus === "in_progress" ? (
                            <Badge variant="cyan">In Progress</Badge>
                          ) : null}
                          {task.isOverdue ? <Badge variant="danger">Overdue</Badge> : null}
                          {task.recurrence && task.recurrence !== "none" ? (
                            <Badge variant="purple">
                              <Repeat className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                              {task.recurrence}
                            </Badge>
                          ) : null}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--sos-text-secondary)]">
                          <span>{task.category}</span>
                          <span>·</span>
                          <span>{task.course}</span>
                          <span>·</span>
                          <span>Due {task.dueLabel}</span>
                          <span>·</span>
                          <span className="font-mono">{task.estimatedMinutes}m</span>
                          {task.subtasks.length > 0 ? (
                            <>
                              <span>·</span>
                              <span className="text-[var(--sos-accent-cyan)]">
                                {doneSubs}/{task.subtasks.length} subtasks
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Badge
                        variant={
                          task.priority === "High"
                            ? "warning"
                            : task.priority === "Medium"
                            ? "purple"
                            : "default"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <select
                        aria-label={`Change board status for ${task.title}`}
                        value={task.boardStatus}
                        onChange={(e) =>
                          void moveTaskBoardStatus(task.id, e.target.value as TaskBoardStatus)
                        }
                        className="rounded border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] px-2 py-1 text-xs text-[var(--sos-text-secondary)]"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedTaskId(isExpanded ? null : task.id)
                        }
                      >
                        Subtasks
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </Button>
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        aria-label={`Edit ${task.title}`}
                        className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTask(task.id)}
                        aria-label={`Delete ${task.title}`}
                        className="rounded p-1.5 text-[var(--sos-text-muted)] hover:bg-white/[0.06] hover:text-[var(--sos-status-danger)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="mt-3 ml-7 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/70 p-3">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--sos-text-muted)]">
                        Subtask Checklist ({doneSubs}/{task.subtasks.length})
                      </p>
                      <div className="space-y-1.5">
                        {task.subtasks.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 rounded px-2 py-1 hover:bg-white/[0.03]"
                          >
                            <button
                              type="button"
                              onClick={() => void toggleSubtask(task.id, sub.id)}
                              className="flex flex-1 items-center gap-2 text-left text-xs cursor-pointer"
                            >
                              <span
                                className={`flex h-3.5 w-3.5 items-center justify-center rounded border ${
                                  sub.completed
                                    ? "border-[var(--sos-status-success)] bg-[var(--sos-status-success-muted)] text-[var(--sos-status-success)]"
                                    : "border-[var(--sos-border-strong)]"
                                }`}
                              >
                                {sub.completed ? "✓" : ""}
                              </span>
                              <span
                                className={
                                  sub.completed
                                    ? "text-[var(--sos-text-muted)] line-through"
                                    : "text-[var(--sos-text-primary)]"
                                }
                              >
                                {sub.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteSubtask(task.id, sub.id)}
                              aria-label={`Remove subtask ${sub.title}`}
                              className="text-[var(--sos-text-muted)] hover:text-[var(--sos-status-danger)] cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleAddSubtask(task.id);
                        }}
                        className="mt-2.5 flex gap-2"
                      >
                        <input
                          value={subtaskDrafts[task.id] ?? ""}
                          onChange={(e) =>
                            setSubtaskDrafts((prev) => ({
                              ...prev,
                              [task.id]: e.target.value,
                            }))
                          }
                          placeholder="Add a subtask step..."
                          className="flex-1 rounded-[var(--sos-radius-sm)] border border-[var(--sos-border)] bg-[var(--sos-bg-primary)] px-2.5 py-1.5 text-xs text-[var(--sos-text-primary)]"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Add
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </Card>
        ) : (
          <EmptyState
            icon={<CheckSquare className="h-5 w-5" />}
            title="No tasks match your filters"
            description="Create a task or adjust your status, category, or search filters."
            action={
              <Button variant="primary" size="sm" onClick={openCreateModal}>
                <Plus className="h-3.5 w-3.5" />
                New Task
              </Button>
            }
          />
        )
      ) : null}

      {/* KANBAN VIEW */}
      {viewMode === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {BOARD_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.boardStatus === col.id);
            const isDropTarget = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData("text/plain") || draggingId;
                  setDragOverCol(null);
                  setDraggingId(null);
                  if (taskId) void moveTaskBoardStatus(taskId, col.id);
                }}
                className={`flex min-h-[380px] flex-col rounded-[var(--sos-radius-lg)] border bg-[var(--sos-bg-card)]/70 p-4 transition-colors ${
                  isDropTarget
                    ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/20"
                    : col.accent
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                      {col.label}
                    </h2>
                    <Badge variant={col.badge}>{colTasks.length}</Badge>
                  </div>
                  <span className="text-[11px] text-[var(--sos-text-muted)]">Drag cards here</span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.length > 0 ? (
                    colTasks.map((task) => {
                      const doneSubs = task.subtasks.filter((s) => s.completed).length;
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", task.id);
                            setDraggingId(task.id);
                          }}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverCol(null);
                          }}
                          className={`cursor-grab rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3.5 transition-all hover:border-[var(--sos-border-strong)] active:cursor-grabbing ${
                            draggingId === task.id ? "opacity-50" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-[var(--sos-text-primary)]">
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              aria-label={`Edit ${task.title}`}
                              className="shrink-0 text-[var(--sos-text-muted)] hover:text-[var(--sos-text-primary)] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant={
                                task.priority === "High"
                                  ? "warning"
                                  : task.priority === "Medium"
                                  ? "purple"
                                  : "default"
                              }
                            >
                              {task.priority}
                            </Badge>
                            <Badge variant="outline">{task.category}</Badge>
                            {task.isOverdue ? <Badge variant="danger">Overdue</Badge> : null}
                            {task.recurrence !== "none" ? (
                              <Badge variant="cyan">{task.recurrence}</Badge>
                            ) : null}
                          </div>

                          <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--sos-text-secondary)]">
                            <span>
                              {task.course} · {task.dueLabel}
                            </span>
                            <span className="font-mono">
                              {task.subtasks.length > 0
                                ? `${doneSubs}/${task.subtasks.length} · `
                                : ""}
                              {task.estimatedMinutes}m
                            </span>
                          </div>

                          {/* Touch/Keyboard fallback move buttons */}
                          <div className="mt-2.5 flex flex-wrap gap-1 border-t border-[var(--sos-border)] pt-2">
                            {BOARD_COLUMNS.filter((c) => c.id !== col.id).map((target) => (
                              <button
                                key={target.id}
                                type="button"
                                onClick={() => void moveTaskBoardStatus(task.id, target.id)}
                                className="rounded bg-white/[0.04] px-2 py-0.5 text-[10px] text-[var(--sos-text-secondary)] hover:bg-white/[0.08] hover:text-[var(--sos-text-primary)] cursor-pointer"
                              >
                                Move → {target.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] text-xs text-[var(--sos-text-muted)]">
                      No tasks in {col.label}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* CALENDAR VIEW */}
      {viewMode === "calendar" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--sos-text-primary)]">
                {calendarCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCalendarCursor(new Date(year, month - 1, 1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCalendarCursor(new Date(year, month + 1, 1))}
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[var(--sos-text-muted)]">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOffset }).map((_, i) => (
                <div key={`pad-${i}`} className="h-20 rounded-[var(--sos-radius-sm)] bg-transparent" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                const dayTasks = tasksByIso.get(iso) ?? [];
                const isSelected = selectedCalDate === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedCalDate(iso)}
                    className={`flex h-20 flex-col items-start justify-between rounded-[var(--sos-radius-sm)] border p-1.5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "border-[var(--sos-accent-purple)] bg-[var(--sos-accent-purple-muted)]/40"
                        : "border-[var(--sos-border)] bg-[var(--sos-bg-secondary)]/50 hover:border-[var(--sos-border-strong)]"
                    }`}
                  >
                    <span className="text-xs font-medium text-[var(--sos-text-primary)]">{day}</span>
                    <div className="w-full space-y-0.5 overflow-hidden">
                      {dayTasks.slice(0, 2).map((t) => (
                        <div
                          key={t.id}
                          className={`truncate rounded px-1 py-0.5 text-[10px] ${
                            t.status === "completed"
                              ? "bg-[var(--sos-status-success-muted)] text-[var(--sos-status-success)]"
                              : t.isOverdue
                              ? "bg-[var(--sos-status-danger-muted)] text-[var(--sos-status-danger)]"
                              : "bg-[var(--sos-accent-purple-muted)] text-[var(--sos-text-primary)]"
                          }`}
                        >
                          {t.title}
                        </div>
                      ))}
                      {dayTasks.length > 2 ? (
                        <div className="text-[10px] text-[var(--sos-text-muted)]">
                          +{dayTasks.length - 2} more
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-4">
            <h3 className="text-sm font-semibold text-[var(--sos-text-primary)]">
              Tasks for {formatDateLabelFromIso(selectedCalDate)}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--sos-text-muted)]">
              Tasks with exact deadlines on this date
            </p>
            <div className="mt-4 space-y-2.5">
              {(tasksByIso.get(selectedCalDate) ?? []).length > 0 ? (
                (tasksByIso.get(selectedCalDate) ?? []).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-[var(--sos-radius-md)] border border-[var(--sos-border)] bg-[var(--sos-bg-secondary)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-[var(--sos-text-primary)]">{t.title}</p>
                      <Badge variant={t.priority === "High" ? "warning" : "purple"}>
                        {t.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--sos-text-secondary)]">
                      {t.category} · {t.course} · {t.estimatedMinutes}m
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-[var(--sos-radius-md)] border border-dashed border-[var(--sos-border)] p-5 text-center text-xs text-[var(--sos-text-muted)]">
                  No dated tasks scheduled for this day.
                </div>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* CREATE / EDIT TASK MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? "Edit Task" : "Create New Task"}
        description="Add category, deadline, time estimate, and recurrence cadence."
      >
        <form onSubmit={handleSaveTask} className="space-y-3.5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
              Task Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Revise B+ Tree deletion cases"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Subject / Tag
              </label>
              <input
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g., DBMS"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Deadline Date
              </label>
              <input
                type="date"
                value={dueDateIso}
                onChange={(e) => {
                  setDueDateIso(e.target.value);
                  if (e.target.value) setDueLabel(formatDateLabelFromIso(e.target.value));
                }}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskItem["priority"])}
                className={INPUT_CLASS}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Estimated Time (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={600}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--sos-text-secondary)]">
                Recurrence
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrencePattern)}
                className={INPUT_CLASS}
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--sos-border)] pt-4">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {editingTask ? "Save Changes" : "Create Task"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
