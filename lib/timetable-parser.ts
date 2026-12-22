import type { TimetableSession } from "@/types";

export interface ExtractedSubjectCandidate {
  code: string;
  name: string;
  subjectType: "Theory" | "Practical";
}

export interface ExtractedSlotCandidate {
  id: string;
  day: TimetableSession["day"];
  subjectName: string;
  code: string;
  startTime24: string;
  endTime24: string;
  room: string;
  faculty: string;
  type: TimetableSession["type"];
}

export interface ExtractedDatedEventCandidate {
  id: string;
  title: string;
  dateIso: string;
  startTime24: string;
  endTime24: string;
  category: "Class" | "Exam" | "Assignment";
  location: string;
}

export interface TimetableExtractionResult {
  subjects: ExtractedSubjectCandidate[];
  slots: ExtractedSlotCandidate[];
  datedEvents: ExtractedDatedEventCandidate[];
  extractionMode: "ai" | "parser";
  rawTextPreview: string;
}

const DAY_MAP: Record<string, TimetableSession["day"]> = {
  mon: "Mon",
  monday: "Mon",
  tue: "Tue",
  tues: "Tue",
  tuesday: "Tue",
  wed: "Wed",
  wednesday: "Wed",
  thu: "Thu",
  thur: "Thu",
  thurs: "Thu",
  thursday: "Thu",
  fri: "Fri",
  friday: "Fri",
  sat: "Sat",
  saturday: "Sat",
};

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

function to24h(timeStr: string): string | null {
  const m = timeStr
    .trim()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return null;
  let hour = Number(m[1]);
  const min = Number(m[2] ?? "0");
  const meridiem = m[3]?.toLowerCase();
  if (Number.isNaN(hour) || Number.isNaN(min) || min > 59 || hour > 23) {
    return null;
  }
  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function detectIsoDate(line: string): string | null {
  const isoMatch = line.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) return isoMatch[1];

  const slashMatch = line.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/);
  if (slashMatch) {
    const d = slashMatch[1].padStart(2, "0");
    const m = slashMatch[2].padStart(2, "0");
    return `${slashMatch[3]}-${m}-${d}`;
  }

  const dMonY = line.match(
    /\b(\d{1,2})\s+(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)(?:\s*,?\s*(20\d{2}))?\b/i
  );
  if (dMonY) {
    const day = dMonY[1].padStart(2, "0");
    const mon = MONTH_MAP[dMonY[2].toLowerCase()] ?? "01";
    const year = dMonY[3] ?? String(new Date().getFullYear());
    return `${year}-${mon}-${day}`;
  }

  return null;
}

export function parseTimetableFromText(rawText: string): TimetableExtractionResult {
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  const slots: ExtractedSlotCandidate[] = [];
  const datedEvents: ExtractedDatedEventCandidate[] = [];
  const subjectMap = new Map<string, ExtractedSubjectCandidate>();

  let currentDay: TimetableSession["day"] | null = null;
  let slotSeq = 0;
  let eventSeq = 0;

  for (const line of lines) {
    // Check if line sets a standalone day header like "Monday" or "Tuesday:"
    const headerDayMatch = line.match(
      /^(monday|tuesday|wednesday|thursday|friday|saturday|mon|tue|tues|wed|thu|thur|thurs|fri|sat)\s*:?\s*$/i
    );
    if (headerDayMatch) {
      currentDay = DAY_MAP[headerDayMatch[1].toLowerCase()] ?? currentDay;
      continue;
    }

    const dayMatch = line.match(
      /\b(monday|tuesday|wednesday|thursday|friday|saturday|mon|tue|tues|wed|thu|thur|thurs|fri|sat)\b/i
    );
    const detectedDay = dayMatch
      ? DAY_MAP[dayMatch[1].toLowerCase()] ?? currentDay
      : currentDay;

    const timeRangeMatch = line.match(
      /(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:-|–|—|to)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
    );

    const detectedDateIso = detectIsoDate(line);

    const startTime24 = timeRangeMatch ? to24h(timeRangeMatch[1]) ?? "09:00" : "09:00";
    const endTime24 = timeRangeMatch ? to24h(timeRangeMatch[2]) ?? "10:00" : "10:00";

    const codeMatch = line.match(/\b([A-Z]{2,5}[-\s]?\d{2,4}[A-Z]?)\b/);
    const code = codeMatch ? codeMatch[1].replace(/\s+/g, "") : "COURSE";

    const type: TimetableSession["type"] = /\blab\b|\bpractical\b/i.test(line)
      ? "Lab"
      : /\btutorial\b|\btut\b/i.test(line)
      ? "Tutorial"
      : "Lecture";

    const roomMatch = line.match(
      /\b(?:room|hall|lab|block)\s*[:#-]?\s*([A-Z0-9-]{1,12})\b/i
    );
    const room = roomMatch ? roomMatch[0].trim() : "Room TBA";

    // Derive clean subject name by stripping day, date, time range, code, room, and delimiters
    let cleaned = line;
    if (dayMatch) cleaned = cleaned.replace(dayMatch[0], " ");
    if (timeRangeMatch) cleaned = cleaned.replace(timeRangeMatch[0], " ");
    if (codeMatch) cleaned = cleaned.replace(codeMatch[0], " ");
    if (roomMatch) cleaned = cleaned.replace(roomMatch[0], " ");
    if (detectedDateIso) cleaned = cleaned.replace(detectedDateIso, " ");
    cleaned = cleaned
      .replace(/\b(lecture|lab|tutorial|practical)\b/gi, " ")
      .replace(/[,|;\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (!cleaned || cleaned.length < 2) {
      cleaned = code !== "COURSE" ? code : "Academic Session";
    }

    // Skip CSV header rows
    if (/^(day|date|time|subject|course)\b/i.test(line) && !timeRangeMatch && !detectedDateIso) {
      continue;
    }

    if (detectedDateIso) {
      eventSeq += 1;
      const isExam = /\b(exam|mid-?sem|end-?sem|quiz|test)\b/i.test(line);
      datedEvents.push({
        id: `ev-ext-${eventSeq}`,
        title: cleaned,
        dateIso: detectedDateIso,
        startTime24,
        endTime24,
        category: isExam ? "Exam" : "Class",
        location: room,
      });
    }

    if (detectedDay && timeRangeMatch) {
      slotSeq += 1;
      slots.push({
        id: `slot-ext-${slotSeq}`,
        day: detectedDay,
        subjectName: cleaned,
        code,
        startTime24,
        endTime24,
        room,
        faculty: "Faculty TBA",
        type,
      });
    }

    if ((detectedDay && timeRangeMatch) || detectedDateIso) {
      const key = `${code.toLowerCase()}::${cleaned.toLowerCase()}`;
      if (!subjectMap.has(key)) {
        subjectMap.set(key, {
          code,
          name: cleaned,
          subjectType: type === "Lab" ? "Practical" : "Theory",
        });
      }
    }
  }

  return {
    subjects: Array.from(subjectMap.values()),
    slots,
    datedEvents,
    extractionMode: "parser",
    rawTextPreview: rawText.slice(0, 2000),
  };
}
