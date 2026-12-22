import type {
  StudyPlanBlock,
  TopicDifficulty,
  TopicStatus,
} from "@/types";

export type RecurrenceRule = "none" | "daily" | "weekly" | "monthly";

export function isDeadlineOverdue(
  dueDateIso?: string | null,
  completed?: boolean,
  todayIso = new Date().toISOString().slice(0, 10)
): boolean {
  if (!dueDateIso || completed) return false;
  return dueDateIso < todayIso;
}

export function isDeadlineUpcoming(
  dueDateIso?: string | null,
  withinDays = 7,
  completed?: boolean,
  todayIso = new Date().toISOString().slice(0, 10)
): boolean {
  if (!dueDateIso || completed) return false;
  if (dueDateIso < todayIso) return false;
  const diffDays = Math.ceil(
    (new Date(dueDateIso).getTime() - new Date(todayIso).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  return diffDays >= 0 && diffDays <= withinDays;
}

export function getNextRecurrenceDate(
  isoDate: string,
  recurrence: RecurrenceRule
): string {
  const base = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  if (recurrence === "daily") {
    base.setDate(base.getDate() + 1);
  } else if (recurrence === "weekly") {
    base.setDate(base.getDate() + 7);
  } else if (recurrence === "monthly") {
    base.setMonth(base.getMonth() + 1);
  }
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, "0");
  const d = String(base.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface StudyPlannerTopicInput {
  subjectName: string;
  topicTitle: string;
  difficulty: TopicDifficulty;
  status: TopicStatus;
  isWeak: boolean;
}

const DIFFICULTY_WEIGHT: Record<TopicDifficulty, number> = {
  Hard: 1.6,
  Medium: 1.2,
  Easy: 0.8,
};

const STATUS_WEIGHT: Record<TopicStatus, number> = {
  "Not Started": 1.4,
  Learning: 1.15,
  Revised: 0.65,
  Completed: 0.25,
};

export function generateRevisionSchedule(input: {
  examDate: string;
  dailyHours: number;
  topics: StudyPlannerTopicInput[];
  startDate?: string;
}): StudyPlanBlock[] {
  const startIso = input.startDate ?? new Date().toISOString().slice(0, 10);
  const startMs = new Date(`${startIso}T00:00:00`).getTime();
  const endMs = new Date(`${input.examDate}T00:00:00`).getTime();

  const rawDays = Math.max(
    1,
    Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24))
  );
  const totalDays = Math.min(21, rawDays);
  const dailyMinutes = Math.max(30, Math.round(input.dailyHours * 60));

  const rankedTopics = (
    input.topics.length > 0
      ? input.topics
      : [
          {
            subjectName: "Core Subject",
            topicTitle: "Comprehensive Revision & Practice",
            difficulty: "Medium" as TopicDifficulty,
            status: "Not Started" as TopicStatus,
            isWeak: false,
          },
        ]
  )
    .map((t) => {
      const score =
        DIFFICULTY_WEIGHT[t.difficulty] *
        STATUS_WEIGHT[t.status] *
        (t.isWeak ? 1.35 : 1);
      const priority: StudyPlanBlock["priority"] =
        score >= 1.7 || t.isWeak ? "High" : score >= 1.0 ? "Medium" : "Low";
      return { ...t, score, priority };
    })
    .sort((a, b) => b.score - a.score);

  const blocks: StudyPlanBlock[] = [];
  let topicCursor = 0;

  for (let dayIdx = 0; dayIdx < totalDays; dayIdx++) {
    const dayDate = new Date(startMs);
    dayDate.setDate(dayDate.getDate() + dayIdx);
    const y = dayDate.getFullYear();
    const m = String(dayDate.getMonth() + 1).padStart(2, "0");
    const d = String(dayDate.getDate()).padStart(2, "0");
    const dateIso = `${y}-${m}-${d}`;

    let remainingMins = dailyMinutes;
    let slotNumber = 0;

    while (remainingMins >= 30 && slotNumber < 4) {
      const topic = rankedTopics[topicCursor % rankedTopics.length];
      topicCursor++;

      const blockMins = Math.min(
        remainingMins,
        topic.priority === "High" ? 90 : 60
      );
      remainingMins -= blockMins;
      slotNumber++;

      const isFinalDay = dayIdx === totalDays - 1;
      blocks.push({
        id: `sp-${dayIdx}-${slotNumber}-${topicCursor}`,
        date: dateIso,
        subjectName: topic.subjectName,
        topicTitle: isFinalDay
          ? `Final Mock & Quick Recall: ${topic.topicTitle}`
          : topic.topicTitle,
        durationMinutes: blockMins,
        priority: isFinalDay ? "High" : topic.priority,
        completed: false,
      });
    }
  }

  return blocks;
}
