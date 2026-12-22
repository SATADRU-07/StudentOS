import type {
  GradingScale,
  MarkItem,
  SemesterGrade,
  TimetableSession,
} from "@/types";

export function calculateAttendancePercentage(attended: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((attended / total) * 100);
}

/**
 * Minimum consecutive attended classes needed to reach `targetPercent`.
 */
export function classesNeededForTarget(
  attended: number,
  total: number,
  targetPercent: number
): number {
  if (targetPercent <= 0) return 0;
  if (total <= 0) return 1;
  const currentPct = (attended / total) * 100;
  if (currentPct >= targetPercent) return 0;
  if (targetPercent >= 100) return Infinity;

  const needed = Math.ceil(
    (targetPercent * total - 100 * attended) / (100 - targetPercent)
  );
  return Math.max(0, needed);
}

/**
 * Maximum consecutive classes a student can miss while staying >= `targetPercent`.
 */
export function classesCanMissSafely(
  attended: number,
  total: number,
  targetPercent: number
): number {
  if (total <= 0 || targetPercent <= 0) return 0;
  const currentPct = (attended / total) * 100;
  if (currentPct < targetPercent) return 0;

  const safeMisses = Math.floor(
    (100 * attended - targetPercent * total) / targetPercent
  );
  return Math.max(0, safeMisses);
}

/**
 * Converts "09:00", "14:30", or "9:00 AM" / "2:30 PM" to minutes since midnight.
 */
export function parseTimeToMinutes(raw: string): number | null {
  const cleaned = raw.trim().toUpperCase();
  const ampmMatch = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let hours = Number(ampmMatch[1]);
    const minutes = Number(ampmMatch[2]);
    const meridiem = ampmMatch[3];
    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;
    if (meridiem === "AM" && hours === 12) hours = 0;
    if (meridiem === "PM" && hours !== 12) hours += 12;
    return hours * 60 + minutes;
  }

  const h24Match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const hours = Number(h24Match[1]);
    const minutes = Number(h24Match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return hours * 60 + minutes;
  }

  return null;
}

export function formatMinutesToDisplay(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const meridiem = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${meridiem}`;
}

export function formatMinutesTo24h(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function findTimetableConflicts(
  entries: readonly TimetableSession[],
  candidate: { day: TimetableSession["day"]; startTime: string; endTime: string },
  excludeId?: string
): TimetableSession[] {
  const candStart = parseTimeToMinutes(candidate.startTime);
  const candEnd = parseTimeToMinutes(candidate.endTime);
  if (candStart === null || candEnd === null || candEnd <= candStart) {
    return [];
  }

  return entries.filter((entry) => {
    if (excludeId && entry.id === excludeId) return false;
    if (entry.day !== candidate.day) return false;
    const eStart = parseTimeToMinutes(entry.startTime);
    const eEnd = parseTimeToMinutes(entry.endTime);
    if (eStart === null || eEnd === null) return false;
    return candStart < eEnd && eStart < candEnd;
  });
}

export function getCurrentDayShort(date = new Date()): TimetableSession["day"] | null {
  const map: Record<number, TimetableSession["day"] | null> = {
    0: null,
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
  };
  return map[date.getDay()] ?? null;
}

export function isSessionHappeningNow(
  session: TimetableSession,
  now = new Date()
): boolean {
  const today = getCurrentDayShort(now);
  if (!today || session.day !== today) return false;
  const start = parseTimeToMinutes(session.startTime);
  const end = parseTimeToMinutes(session.endTime);
  if (start === null || end === null) return false;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  return currentMins >= start && currentMins < end;
}

export function calculateMarksPercentage(marks: readonly MarkItem[]): number {
  if (marks.length === 0) return 0;
  const totalWeight = marks.reduce((s, m) => s + (m.weight > 0 ? m.weight : 0), 0);

  if (totalWeight > 0) {
    const weightedPct = marks.reduce((sum, m) => {
      const pct = m.maxScore > 0 ? (m.score / m.maxScore) * 100 : 0;
      const w = m.weight > 0 ? m.weight : 0;
      return sum + pct * (w / totalWeight);
    }, 0);
    return Number(weightedPct.toFixed(1));
  }

  const totalScore = marks.reduce((s, m) => s + m.score, 0);
  const totalMax = marks.reduce((s, m) => s + m.maxScore, 0);
  if (totalMax <= 0) return 0;
  return Number(((totalScore / totalMax) * 100).toFixed(1));
}

export function percentageToGrade(
  pct: number,
  scale: GradingScale,
  passingPct: number
): { letter: string; points: number } {
  if (pct < passingPct) {
    return { letter: "F", points: 0 };
  }

  if (scale === "percentage") {
    return { letter: `${pct.toFixed(0)}%`, points: Number(pct.toFixed(1)) };
  }

  if (scale === "4-point") {
    if (pct >= 90) return { letter: "A", points: 4.0 };
    if (pct >= 85) return { letter: "A-", points: 3.7 };
    if (pct >= 80) return { letter: "B+", points: 3.3 };
    if (pct >= 75) return { letter: "B", points: 3.0 };
    if (pct >= 70) return { letter: "B-", points: 2.7 };
    if (pct >= 60) return { letter: "C+", points: 2.3 };
    if (pct >= 50) return { letter: "C", points: 2.0 };
    return { letter: "D", points: 1.0 };
  }

  // Default: 10-point university rubric
  if (pct >= 90) return { letter: "O", points: 10 };
  if (pct >= 80) return { letter: "A+", points: 9 };
  if (pct >= 70) return { letter: "A", points: 8 };
  if (pct >= 60) return { letter: "B+", points: 7 };
  if (pct >= 50) return { letter: "B", points: 6 };
  return { letter: "C", points: 5 };
}

export function calculateCgpa(semesters: readonly SemesterGrade[]): number {
  if (semesters.length === 0) return 0;
  const totalCredits = semesters.reduce((s, row) => s + row.credits, 0);
  if (totalCredits > 0) {
    const weighted = semesters.reduce((s, row) => s + row.sgpa * row.credits, 0);
    return Number((weighted / totalCredits).toFixed(2));
  }
  const avg = semesters.reduce((s, row) => s + row.sgpa, 0) / semesters.length;
  return Number(avg.toFixed(2));
}
