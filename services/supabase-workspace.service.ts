import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { isDeadlineOverdue } from "@/lib/planning";
import type {
  AssignmentAttachment,
  AssignmentItem,
  AssignmentStatus,
  AttendanceSessionItem,
  CalendarEvent,
  DocumentItem,
  ExamItem,
  GradingScale,
  HackathonItem,
  InternshipItem,
  MarkItem,
  MockTestEntry,
  NoteItem,
  NotificationItem,
  PreviousPaperItem,
  ProjectItem,
  SemesterGrade,
  StudentProfile,
  StudyPlanBlock,
  StudyScheduleItem,
  SubjectItem,
  SubjectResource,
  SubmissionHistoryEntry,
  SubtaskItem,
  SyllabusTopicItem,
  TaskBoardStatus,
  TaskItem,
  TimetableSession,
} from "@/types";

type Client = SupabaseClient<Database>;

export interface LiveWorkspacePayload {
  userId: string;
  onboardingCompleted: boolean;
  profile: StudentProfile;
  academicDetails: {
    college: string;
    degree: string;
    department: string;
    academicYear: string;
    semesterName: string;
  };
  gradingRules: {
    scale: GradingScale;
    passingPercentage: number;
  };
  subjects: SubjectItem[];
  attendanceSessions: AttendanceSessionItem[];
  timetable: TimetableSession[];
  semesterGrades: SemesterGrade[];
  marks: MarkItem[];
  syllabusTopics: SyllabusTopicItem[];
  tasks: TaskItem[];
  assignments: AssignmentItem[];
  exams: ExamItem[];
  calendarEvents: CalendarEvent[];
  studySchedules: StudyScheduleItem[];
  notes: NoteItem[];
  documents: DocumentItem[];
  projects: ProjectItem[];
  internships: InternshipItem[];
  hackathons: HackathonItem[];
  notifications: NotificationItem[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SO";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parseResources(raw: unknown): SubjectResource[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item, idx) => ({
      id: typeof item.id === "string" ? item.id : `res-${idx}`,
      title: typeof item.title === "string" ? item.title : "Resource",
      url: typeof item.url === "string" ? item.url : "",
      kind:
        item.kind === "Textbook" ||
        item.kind === "Slides" ||
        item.kind === "Lab" ||
        item.kind === "Video" ||
        item.kind === "Reference"
          ? item.kind
          : "Reference",
    }));
}

function normalizeAssignmentStatus(raw: string): AssignmentStatus {
  if (raw === "Completed" || raw === "submitted") return "Completed";
  if (raw === "In Progress") return "In Progress";
  return "Not Started";
}

function parseJsonArray<T>(raw: unknown): T[] {
  return Array.isArray(raw) ? (raw as T[]) : [];
}

function resolveFileAccessUrl(url: string | undefined, storagePath: string | undefined, fallbackName: string): string {
  if (url && (url.startsWith("/") || url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:"))) {
    return url;
  }
  const pathRef = storagePath || url;
  if (pathRef) {
    const fileName = pathRef.split("/").pop() || fallbackName || "document";
    return `/api/files/${encodeURIComponent(fileName)}?storagePath=${encodeURIComponent(pathRef)}`;
  }
  return url ?? "";
}

export async function fetchUserWorkspaceData(
  supabase: Client,
  userId: string,
  userEmail: string
): Promise<LiveWorkspacePayload> {
  const [
    profileRes,
    academicRes,
    settingsRes,
    subjectsRes,
    attendanceRes,
    timetableRes,
    semestersRes,
    marksRes,
    topicsRes,
    tasksRes,
    subtasksRes,
    assignmentsRes,
    examsRes,
    calendarRes,
    schedulesRes,
    notesRes,
    documentsRes,
    projectsRes,
    internshipsRes,
    hackathonsRes,
    notificationsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("academic_profiles").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("subjects").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase
      .from("attendance_sessions")
      .select("*")
      .eq("user_id", userId)
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("timetable_entries").select("*").eq("user_id", userId).order("start_time", { ascending: true }),
    supabase.from("semesters").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase.from("marks").select("*").eq("user_id", userId).order("recorded_at", { ascending: false }),
    supabase.from("syllabus_topics").select("*").eq("user_id", userId).order("unit_number", { ascending: true }),
    supabase.from("tasks").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("subtasks").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase.from("assignments").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("exams").select("*").eq("user_id", userId).order("exam_date", { ascending: true }),
    supabase.from("calendar_events").select("*").eq("user_id", userId).order("event_date", { ascending: true }),
    supabase.from("study_schedules").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("notes").select("*").eq("user_id", userId).order("updated_at", { ascending: false }),
    supabase.from("documents").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("projects").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("internships").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("hackathons").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
  ]);

  const fullName = profileRes.data?.full_name?.trim() || userEmail.split("@")[0] || "Student";
  const firstName = fullName.split(/\s+/)[0] || "Student";
  const degree = academicRes.data?.degree || "";
  const year = academicRes.data?.academic_year || "";
  const program = [degree, year].filter(Boolean).join(" · ");
  const semester = academicRes.data?.current_semester_name || "Current Semester";
  const target =
    settingsRes.data?.attendance_target ?? academicRes.data?.attendance_target ?? 75;

  const subjects: SubjectItem[] = (subjectsRes.data ?? []).map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    faculty: row.faculty || "Faculty TBA",
    credits: row.credits,
    room: row.room || "Room TBA",
    subjectType: row.subject_type ?? "Theory",
    semesterName: row.semester_name ?? semester,
    attended: row.attended_classes,
    total: row.total_classes,
    syllabusProgress: row.syllabus_progress,
    accent: row.accent,
    resources: parseResources(row.resources),
  }));

  const subjectById = new Map(subjects.map((s) => [s.id, s]));

  const attendanceSessions: AttendanceSessionItem[] = (attendanceRes.data ?? [])
    .filter((row) => row.status !== "cancelled")
    .map((row) => {
      const sub = subjectById.get(row.subject_id);
      return {
        id: row.id,
        subjectId: row.subject_id,
        subjectName: sub?.name ?? "Subject",
        subjectCode: sub?.code ?? "COURSE",
        sessionDate: row.session_date,
        status:
          row.status === "on_duty"
            ? "on_duty"
            : row.status === "absent"
            ? "absent"
            : "present",
        lectureTopic: row.lecture_topic ?? row.notes ?? "",
      };
    });

  const timetable: TimetableSession[] = (timetableRes.data ?? []).map((row) => ({
    id: row.id,
    day: row.day_of_week,
    subjectId: row.subject_id ?? row.id,
    subjectName: row.subject_name,
    code: row.code,
    startTime: row.start_time,
    endTime: row.end_time,
    timeRange: `${row.start_time} – ${row.end_time}`,
    room: row.room || "Room TBA",
    faculty: row.faculty || "Faculty TBA",
    type: row.session_type,
  }));

  const semesterGrades: SemesterGrade[] = (semestersRes.data ?? [])
    .filter((s) => s.sgpa !== null)
    .map((s) => ({
      id: s.id,
      semester: s.name,
      sgpa: Number(s.sgpa ?? 0),
      credits: s.credits,
      standing: s.is_active ? "Current" : "Completed",
    }));

  const marks: MarkItem[] = (marksRes.data ?? []).map((row) => {
    const sub = subjectById.get(row.subject_id);
    return {
      id: row.id,
      subjectId: row.subject_id,
      subjectName: sub?.name ?? "Subject",
      assessmentName: row.assessment_name,
      category: row.category ?? "Internal Exam",
      score: Number(row.score),
      maxScore: Number(row.max_score),
      weight: Number(row.weight),
      semesterName: row.semester_name ?? sub?.semesterName ?? semester,
      recordedAt: row.recorded_at,
    };
  });

  const syllabusTopics: SyllabusTopicItem[] = (topicsRes.data ?? []).map((row) => ({
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    unitNumber: row.unit_number,
    completed: row.completed || row.topic_status === "Completed",
    topicStatus: row.topic_status ?? (row.completed ? "Completed" : "Not Started"),
    difficulty: row.difficulty ?? "Medium",
    isWeak: Boolean(row.is_weak),
    importantQuestions: Array.isArray(row.important_questions) ? row.important_questions : [],
  }));

  const subtasksByTask = new Map<string, SubtaskItem[]>();
  for (const st of subtasksRes.data ?? []) {
    const list = subtasksByTask.get(st.task_id) ?? [];
    list.push({
      id: st.id,
      taskId: st.task_id,
      title: st.title,
      completed: st.completed,
    });
    subtasksByTask.set(st.task_id, list);
  }

  const tasks: TaskItem[] = (tasksRes.data ?? []).map((row) => {
    const dueIso = row.due_date ?? (row.due_at ? row.due_at.slice(0, 10) : null);
    const boardStatus: TaskBoardStatus =
      row.board_status ?? (row.status === "completed" ? "completed" : "todo");
    const isOverdue = isDeadlineOverdue(dueIso, boardStatus === "completed");
    return {
      id: row.id,
      title: row.title,
      course: row.course_label,
      category: row.category ?? "General",
      dueLabel: row.due_label,
      dueDateIso: dueIso,
      priority: row.priority,
      status:
        boardStatus === "completed"
          ? "completed"
          : isOverdue
          ? "overdue"
          : row.status,
      boardStatus,
      estimatedMinutes: row.estimated_minutes ?? 30,
      recurrence: row.recurrence ?? "none",
      subtasks: subtasksByTask.get(row.id) ?? [],
    };
  });

  const assignments: AssignmentItem[] = (assignmentsRes.data ?? []).map((row) => {
    const status = normalizeAssignmentStatus(row.status);
    const dueIso = row.due_at ? row.due_at.slice(0, 10) : null;
    const links = parseJsonArray<AssignmentAttachment>(row.reference_links);
    const files = parseJsonArray<AssignmentAttachment>(row.attachments).map((att) => ({
      ...att,
      url: resolveFileAccessUrl(att.url, att.storagePath, att.name),
    }));
    return {
      id: row.id,
      subjectId: row.subject_id,
      title: row.title,
      subject: row.subject_name,
      description: row.description ?? "",
      instructions: row.instructions ?? "",
      dueDate: row.due_label,
      dueDateIso: dueIso,
      weight: row.weight,
      priority: row.priority ?? "Medium",
      status,
      progress: row.progress,
      attachments: [...files, ...links],
      submissionHistory: parseJsonArray<SubmissionHistoryEntry>(row.submission_history),
    };
  });

  const nowMs = Date.now();
  const exams: ExamItem[] = (examsRes.data ?? []).map((row) => {
    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(row.exam_date).getTime() - nowMs) / (1000 * 60 * 60 * 24))
    );
    return {
      id: row.id,
      subjectId: row.subject_id,
      subject: row.subject_name,
      code: row.code,
      examDateIso: row.exam_date,
      dateLabel: daysLeft === 0 ? "Today" : `${daysLeft} days left`,
      daysLeft,
      progress: row.progress,
      room: row.room || "Hall TBA",
      accent: row.accent,
      syllabusNotes: row.syllabus_notes ?? "",
      importantQuestions: parseJsonArray<string>(row.important_questions),
      previousPapers: parseJsonArray<PreviousPaperItem>(row.previous_papers).map((paper) => ({
        ...paper,
        url: resolveFileAccessUrl(paper.url, paper.storagePath, paper.title),
      })),
      mockTests: parseJsonArray<MockTestEntry>(row.mock_tests),
      revisionDates: parseJsonArray<string>(row.revision_dates),
    };
  });

  const calendarEvents: CalendarEvent[] = (calendarRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    date: row.event_date,
    startTime: row.start_time,
    endTime: row.end_time,
    time: `${row.start_time} – ${row.end_time}`,
    category: row.category,
    location: row.location ?? "Campus",
    recurrence: row.recurrence ?? "none",
    reminderMinutes: row.reminder_minutes ?? 30,
    notes: row.notes ?? "",
    source: "custom",
  }));

  const studySchedules: StudyScheduleItem[] = (schedulesRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    examId: row.exam_id,
    examDate: row.exam_date,
    dailyHours: Number(row.daily_hours),
    blocks: parseJsonArray<StudyPlanBlock>(row.schedule_items),
    createdAt: row.created_at,
  }));

  const notes: NoteItem[] = (notesRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    updatedAt: new Date(row.updated_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    excerpt: row.content,
    tags: row.tags,
  }));

  const documents: DocumentItem[] = (documentsRes.data ?? []).map((row) => {
    const rowExt = row as unknown as {
      storage_path?: string;
      mime_type?: string;
      extracted_text?: string;
    };
    const storagePath = rowExt.storage_path;
    return {
      id: row.id,
      name: row.name,
      folder: row.folder_label,
      size: `${Math.max(1, Math.round(row.size_bytes / 1024))} KB`,
      updatedAt: new Date(row.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      subject: row.subject_label,
      storagePath,
      mimeType: rowExt.mime_type,
      extractedText: rowExt.extracted_text || undefined,
      previewUrl: storagePath
        ? resolveFileAccessUrl(undefined, storagePath, row.name)
        : undefined,
    };
  });

  const projects: ProjectItem[] = (projectsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    stack: row.stack,
    progress: row.progress,
    status: row.status,
    repoLabel: row.repo_url ?? undefined,
  }));

  const internships: InternshipItem[] = (internshipsRes.data ?? []).map((row) => ({
    id: row.id,
    role: row.role,
    company: row.company,
    location: row.location,
    stipend: row.stipend,
    deadline: row.deadline_label,
    status: row.status,
    logoMark: row.company.slice(0, 1).toUpperCase(),
  }));

  const hackathons: HackathonItem[] = (hackathonsRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    organizer: row.organizer,
    mode: row.mode,
    deadline: row.deadline_label,
    prizePool: row.prize_pool,
    saved: row.saved,
  }));

  const notifications: NotificationItem[] = (notificationsRes.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    message: row.message,
    category: row.category,
    timestamp: new Date(row.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    read: row.read,
  }));

  return {
    userId,
    onboardingCompleted: Boolean(profileRes.data?.onboarding_completed),
    profile: {
      name: fullName,
      firstName,
      program: program || "Student",
      semester,
      email: profileRes.data?.email || userEmail,
      initials: getInitials(fullName),
      university: academicRes.data?.college || "",
      attendanceTarget: target,
    },
    academicDetails: {
      college: academicRes.data?.college || "",
      degree: academicRes.data?.degree || "",
      department: academicRes.data?.department || "",
      academicYear: academicRes.data?.academic_year || "",
      semesterName: academicRes.data?.current_semester_name || "",
    },
    gradingRules: {
      scale: settingsRes.data?.grading_scale ?? "10-point",
      passingPercentage: settingsRes.data?.passing_percentage ?? 40,
    },
    subjects,
    attendanceSessions,
    timetable,
    semesterGrades,
    marks,
    syllabusTopics,
    tasks,
    assignments,
    exams,
    calendarEvents,
    studySchedules,
    notes,
    documents,
    projects,
    internships,
    hackathons,
    notifications,
  };
}
