import { NextResponse } from "next/server";
import { getAiConfig } from "@/lib/ai/config";
import { extractDocumentText } from "@/lib/ai/extract-text";
import { extractTextWithVision, generateAiText, parseJsonResponse } from "@/lib/ai/provider";
import { inferMimeType } from "@/lib/storage/local-files";
import {
  parseTimetableFromText,
  type TimetableExtractionResult,
} from "@/lib/timetable-parser";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const maxDuration = 60;

const TIMETABLE_SYSTEM_PROMPT =
  "You extract college timetables and dated academic schedules into strict JSON only.";

const TIMETABLE_SCHEMA_PROMPT = `Return strictly JSON matching:
{
  "subjects": [
    { "code": "CS208", "name": "Database Management Systems", "subjectType": "Theory" | "Practical" }
  ],
  "slots": [
    {
      "id": "s1",
      "day": "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat",
      "subjectName": "Database Management Systems",
      "code": "CS208",
      "startTime24": "09:00",
      "endTime24": "10:00",
      "room": "Room A-204",
      "faculty": "Dr. Rao",
      "type": "Lecture" | "Lab" | "Tutorial"
    }
  ],
  "datedEvents": [
    {
      "id": "e1",
      "title": "DBMS Mid-Sem Exam",
      "dateIso": "2026-12-20",
      "startTime24": "10:00",
      "endTime24": "12:00",
      "category": "Class" | "Exam" | "Assignment",
      "location": "Main Hall"
    }
  ]
}
Use 24-hour HH:MM format for times and YYYY-MM-DD for dates.`;

const VALID_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
type ValidDay = (typeof VALID_DAYS)[number];

function normalizeDay(raw: unknown): ValidDay {
  const s = String(raw ?? "").trim().toLowerCase();
  if (s.startsWith("mon")) return "Mon";
  if (s.startsWith("tue")) return "Tue";
  if (s.startsWith("wed")) return "Wed";
  if (s.startsWith("thu")) return "Thu";
  if (s.startsWith("fri")) return "Fri";
  if (s.startsWith("sat")) return "Sat";
  return "Mon";
}

function normalizeSessionType(raw: unknown): "Lecture" | "Lab" | "Tutorial" {
  const s = String(raw ?? "").trim().toLowerCase();
  if (s.includes("lab") || s.includes("pract")) return "Lab";
  if (s.includes("tut")) return "Tutorial";
  return "Lecture";
}

function normalizeTime24(raw: unknown, fallback = "09:00"): string {
  const str = String(raw ?? "").trim().toUpperCase();
  const m = str.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/);
  if (!m) return fallback;
  let hh = Number(m[1]);
  const mm = Number(m[2] ?? "0");
  const mer = m[3];
  if (mer === "PM" && hh < 12) hh += 12;
  if (mer === "AM" && hh === 12) hh = 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

const GENERIC_CODES = new Set([
  "",
  "course",
  "sub",
  "subject",
  "exam",
  "tba",
  "tbd",
  "n/a",
  "na",
  "none",
  "null",
  "-",
  "--",
]);

function deriveSubjectCode(rawCode: unknown, subjectName: string): string {
  const cleaned = String(rawCode ?? "").trim().toUpperCase();
  if (!GENERIC_CODES.has(cleaned.toLowerCase())) {
    return cleaned;
  }
  const letters = subjectName
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);
  if (letters.length === 0) return "COURSE";
  if (letters.length === 1) return letters[0].slice(0, 6).toUpperCase();
  return letters
    .slice(0, 4)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function normalizeExtractionResult(
  parsed: Partial<TimetableExtractionResult>,
  rawTextPreview: string
): TimetableExtractionResult {
  const slots: TimetableExtractionResult["slots"] = (Array.isArray(parsed.slots) ? parsed.slots : [])
    .filter((s) => s && typeof s === "object" && (s.subjectName || s.code))
    .map((s, idx) => {
      const subjectName = String(s.subjectName || s.code || "Subject").trim();
      return {
        id: typeof s.id === "string" && s.id.trim() ? s.id : `slot-${idx + 1}`,
        day: normalizeDay(s.day),
        subjectName,
        code: deriveSubjectCode(s.code, subjectName),
        startTime24: normalizeTime24(s.startTime24, "09:00"),
        endTime24: normalizeTime24(s.endTime24, "10:00"),
        room: String(s.room || "Room TBA").trim(),
        faculty: String(s.faculty || "Faculty TBA").trim(),
        type: normalizeSessionType(s.type),
      };
    });

  const subjectMap = new Map<string, TimetableExtractionResult["subjects"][number]>();
  for (const sub of Array.isArray(parsed.subjects) ? parsed.subjects : []) {
    if (!sub || typeof sub !== "object" || (!sub.name && !sub.code)) continue;
    const name = String(sub.name || sub.code).trim();
    const code = deriveSubjectCode(sub.code, name);
    const key = name.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        code,
        name,
        subjectType: String(sub.subjectType ?? "").toLowerCase().includes("pract") ? "Practical" : "Theory",
      });
    }
  }
  for (const sl of slots) {
    const key = sl.subjectName.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, {
        code: sl.code,
        name: sl.subjectName,
        subjectType: sl.type === "Lab" ? "Practical" : "Theory",
      });
    }
  }

  const datedEvents: TimetableExtractionResult["datedEvents"] = (
    Array.isArray(parsed.datedEvents) ? parsed.datedEvents : []
  )
    .filter((e) => e && typeof e === "object" && e.title && e.dateIso)
    .map((e, idx) => ({
      id: typeof e.id === "string" && e.id.trim() ? e.id : `ev-${idx + 1}`,
      title: String(e.title).trim(),
      dateIso: String(e.dateIso).trim().slice(0, 10),
      startTime24: normalizeTime24(e.startTime24, "10:00"),
      endTime24: normalizeTime24(e.endTime24, "12:00"),
      category:
        e.category === "Exam" || e.category === "Assignment" ? e.category : "Class",
      location: String(e.location || "Campus").trim(),
    }));

  return {
    subjects: Array.from(subjectMap.values()),
    slots,
    datedEvents,
    extractionMode: "ai",
    rawTextPreview,
  };
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const pastedText = formData.get("text");

    let rawText = typeof pastedText === "string" ? pastedText.trim() : "";
    const aiCfg = getAiConfig();

    if (file instanceof File) {
      if (file.size === 0 || file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "File must be between 1 byte and 15 MB." },
          { status: 400 }
        );
      }

      const lower = file.name.toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());
      const resolvedMime = inferMimeType(file.name, file.type);
      const isImageOrPdf =
        resolvedMime === "application/pdf" || resolvedMime.startsWith("image/");

      let visionRateLimited = false;

      // Direct multimodal extraction for PDF/Image timetables preserves 2D table & grid layout
      if (isImageOrPdf && aiCfg.isConfigured && aiCfg.provider === "gemini") {
        try {
          const jsonString = await extractTextWithVision({
            buffer,
            mimeType: resolvedMime,
            filename: file.name,
            jsonMode: true,
            systemPrompt: TIMETABLE_SYSTEM_PROMPT,
            prompt: `Read this college timetable / exam schedule file carefully (preserving all table rows, columns, days, time slots, subject codes, rooms, and faculty) and extract all subjects, weekly recurring class slots, and dated events.\n${TIMETABLE_SCHEMA_PROMPT}`,
          });
          const parsed = parseJsonResponse<Partial<TimetableExtractionResult>>(jsonString);
          const normalized = normalizeExtractionResult(
            parsed,
            `Extracted directly from ${file.name} via Gemini Multimodal.`
          );

          if (
            normalized.subjects.length > 0 ||
            normalized.slots.length > 0 ||
            normalized.datedEvents.length > 0
          ) {
            return NextResponse.json(normalized);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          if (msg.includes("429") || msg.toLowerCase().includes("quota")) {
            visionRateLimited = true;
          }
          // Fall through to text-based extraction pipeline below
        }
      }

      if (lower.endsWith(".csv")) {
        rawText = buffer.toString("utf8").trim();
      } else if (!visionRateLimited || !resolvedMime.startsWith("image/")) {
        rawText = await extractDocumentText(buffer, file.name, resolvedMime).catch(() => "");
      }
    }

    if (!rawText || rawText.length < 5) {
      return NextResponse.json(
        {
          error:
            "No readable timetable text found. Upload a PDF, Image (PNG/JPG/WEBP), DOCX, CSV, or TXT, or paste text.",
        },
        { status: 400 }
      );
    }

    if (aiCfg.isConfigured) {
      try {
        const jsonString = await generateAiText({
          jsonMode: true,
          systemPrompt: TIMETABLE_SYSTEM_PROMPT,
          userPrompt: `Extract all subjects, weekly recurring class slots, and any specific dated classes/exams from the college timetable text below.\n${TIMETABLE_SCHEMA_PROMPT}\n\nTimetable Text:\n${rawText.slice(0, 24000)}`,
        });

        const parsed = parseJsonResponse<Partial<TimetableExtractionResult>>(jsonString);
        return NextResponse.json(normalizeExtractionResult(parsed, rawText.slice(0, 2000)));
      } catch {
        // Fallback cleanly to deterministic parser if AI call fails
      }
    }

    const fallback = parseTimetableFromText(rawText);
    return NextResponse.json(fallback);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to extract timetable.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
