"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getEmptyWorkspaceSnapshot } from "@/services/workspace.service";
import type { ServerWorkspaceBootstrap } from "@/services/server-session.service";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { isMissingTableError } from "@/lib/supabase/errors";
import { findTimetableConflicts } from "@/lib/academics";
import { getNextRecurrenceDate, isDeadlineOverdue } from "@/lib/planning";
import { uploadFileToLocalStore } from "@/lib/storage/client-upload";
import type {
  AssignmentAttachment,
  AssignmentItem,
  AssignmentPriority,
  AssignmentStatus,
  AttendanceSessionItem,
  AttendanceStatus,
  CalendarEvent,
  DailyStudyPoint,
  DocumentItem,
  DsaProblemItem,
  ExamItem,
  FlashcardDeck,
  GoalHabitItem,
  GradingScale,
  HackathonItem,
  InternshipItem,
  MarkCategory,
  MarkItem,
  MockTestEntry,
  NoteItem,
  NotificationItem,
  PreviousPaperItem,
  ProjectItem,
  QuickAddKind,
  RecurrencePattern,
  ResumeVersion,
  SemesterGrade,
  SkillRoadmap,
  StudentProfile,
  StudyPlanBlock,
  StudyScheduleItem,
  SubjectItem,
  SubjectResource,
  SubjectType,
  SubmissionHistoryEntry,
  SubtaskItem,
  SyllabusTopicItem,
  TaskBoardStatus,
  TaskItem,
  TimetableSession,
  ToastMessage,
  ToastVariant,
  TopicDifficulty,
  TopicStatus,
  UnifiedCalendarCategory,
} from "@/types";
import type { Json } from "@/types/database";

interface WorkspaceContextValue {
  authMode: "supabase" | "unconfigured";
  isAuthenticated: boolean;
  userId: string | null;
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
  updateGradingRules: (scale: GradingScale, passingPercentage: number) => Promise<void>;
  profile: StudentProfile;
  activeWorkspaceId: string;
  setActiveWorkspaceId: (id: string) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  quickAddKind: QuickAddKind | null;
  openQuickAdd: (kind: QuickAddKind) => void;
  closeQuickAdd: () => void;
  toasts: ToastMessage[];
  showToast: (title: string, description?: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;
  signOut: () => Promise<void>;

  // Subjects & Resources & Syllabus
  subjects: SubjectItem[];
  addSubject: (input: {
    code: string;
    name: string;
    faculty: string;
    credits: number;
    room: string;
    subjectType?: SubjectType;
    semesterName?: string;
  }) => Promise<SubjectItem | null>;
  updateSubject: (
    subjectId: string,
    input: {
      code: string;
      name: string;
      faculty: string;
      credits: number;
      room: string;
      subjectType: SubjectType;
      semesterName: string;
    }
  ) => Promise<void>;
  deleteSubject: (subjectId: string) => Promise<void>;
  addSubjectResource: (
    subjectId: string,
    resource: Omit<SubjectResource, "id">
  ) => Promise<void>;
  deleteSubjectResource: (subjectId: string, resourceId: string) => Promise<void>;
  syllabusTopics: SyllabusTopicItem[];
  addSyllabusTopic: (input: {
    subjectId: string;
    title: string;
    unitNumber: number;
    difficulty?: TopicDifficulty;
  }) => Promise<void>;
  toggleSyllabusTopic: (topicId: string) => Promise<void>;
  updateSyllabusTopicMeta: (
    topicId: string,
    patch: {
      topicStatus?: TopicStatus;
      difficulty?: TopicDifficulty;
      isWeak?: boolean;
    }
  ) => Promise<void>;
  deleteSyllabusTopic: (topicId: string) => Promise<void>;

  // Attendance
  attendanceSessions: AttendanceSessionItem[];
  recordAttendanceSession: (input: {
    subjectId: string;
    status: AttendanceStatus;
    sessionDate: string;
    lectureTopic?: string;
  }) => Promise<void>;
  deleteAttendanceSession: (sessionId: string) => Promise<void>;
  markAttendance: (subjectId: string, attended: boolean) => Promise<void>;

  // Timetable
  timetable: TimetableSession[];
  addTimetableEntry: (input: {
    day: TimetableSession["day"];
    subjectId?: string;
    subjectName: string;
    code: string;
    startTime: string;
    endTime: string;
    room: string;
    faculty: string;
    type: TimetableSession["type"];
  }) => Promise<boolean>;
  updateTimetableEntry: (
    id: string,
    input: {
      day: TimetableSession["day"];
      subjectId?: string;
      subjectName: string;
      code: string;
      startTime: string;
      endTime: string;
      room: string;
      faculty: string;
      type: TimetableSession["type"];
    }
  ) => Promise<boolean>;
  deleteTimetableEntry: (id: string) => Promise<void>;

  // Academic Performance & Marks
  semesterGrades: SemesterGrade[];
  addSemesterGrade: (input: SemesterGrade) => Promise<void>;
  deleteSemesterGrade: (index: number, id?: string) => Promise<void>;
  marks: MarkItem[];
  addMark: (input: {
    subjectId: string;
    assessmentName: string;
    category: MarkCategory;
    score: number;
    maxScore: number;
    weight: number;
    semesterName: string;
  }) => Promise<void>;
  deleteMark: (markId: string) => Promise<void>;

  // Tasks & Subtasks
  tasks: TaskItem[];
  addTask: (input: {
    title: string;
    course: string;
    category?: string;
    dueLabel: string;
    dueDateIso?: string | null;
    priority: TaskItem["priority"];
    estimatedMinutes?: number;
    recurrence?: RecurrencePattern;
  }) => Promise<void>;
  updateTask: (
    taskId: string,
    input: {
      title: string;
      course: string;
      category: string;
      dueLabel: string;
      dueDateIso: string | null;
      priority: TaskItem["priority"];
      estimatedMinutes: number;
      recurrence: RecurrencePattern;
    }
  ) => Promise<void>;
  moveTaskBoardStatus: (taskId: string, boardStatus: TaskBoardStatus) => Promise<void>;
  toggleTaskStatus: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  addSubtask: (taskId: string, title: string) => Promise<void>;
  toggleSubtask: (taskId: string, subtaskId: string) => Promise<void>;
  deleteSubtask: (taskId: string, subtaskId: string) => Promise<void>;

  // Assignments
  assignments: AssignmentItem[];
  addAssignment: (input: {
    title: string;
    subject: string;
    subjectId?: string | null;
    description?: string;
    instructions?: string;
    dueDate: string;
    dueDateIso?: string | null;
    weight: string;
    priority?: AssignmentPriority;
    status?: AssignmentStatus;
    attachments?: AssignmentAttachment[];
  }) => Promise<void>;
  updateAssignment: (
    assignmentId: string,
    patch: {
      title?: string;
      subject?: string;
      subjectId?: string | null;
      description?: string;
      instructions?: string;
      dueDate?: string;
      dueDateIso?: string | null;
      weight?: string;
      priority?: AssignmentPriority;
      status?: AssignmentStatus;
      attachments?: AssignmentAttachment[];
      historyNote?: string;
    }
  ) => Promise<void>;
  uploadAssignmentFile: (assignmentId: string, file: File) => Promise<void>;
  toggleAssignmentSubmitted: (assignmentId: string) => Promise<void>;
  deleteAssignment: (assignmentId: string) => Promise<void>;

  // Examinations
  exams: ExamItem[];
  addExam: (input: {
    subject: string;
    subjectId?: string | null;
    code: string;
    examDate: string;
    room: string;
    syllabusNotes?: string;
  }) => Promise<void>;
  updateExamProgress: (examId: string, progress: number) => Promise<void>;
  updateExamMeta: (
    examId: string,
    patch: {
      subject?: string;
      code?: string;
      examDateIso?: string;
      room?: string;
      syllabusNotes?: string;
      importantQuestions?: string[];
      previousPapers?: PreviousPaperItem[];
      mockTests?: MockTestEntry[];
      revisionDates?: string[];
    }
  ) => Promise<void>;
  uploadExamPaper: (examId: string, file: File, yearLabel: string) => Promise<void>;
  deleteExam: (examId: string) => Promise<void>;

  // Smart Study Planner
  studySchedules: StudyScheduleItem[];
  saveStudySchedule: (input: {
    title: string;
    examId?: string | null;
    examDate: string;
    dailyHours: number;
    blocks: StudyPlanBlock[];
  }) => Promise<void>;
  updateStudyScheduleBlocks: (scheduleId: string, blocks: StudyPlanBlock[]) => Promise<void>;
  deleteStudySchedule: (scheduleId: string) => Promise<void>;

  // Calendar Events
  events: CalendarEvent[];
  addEvent: (input: {
    title: string;
    date: string;
    startTime?: string;
    endTime?: string;
    time?: string;
    category: UnifiedCalendarCategory;
    location: string;
    recurrence?: RecurrencePattern;
    reminderMinutes?: number;
    notes?: string;
  }) => Promise<void>;
  updateEvent: (
    eventId: string,
    input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      category: UnifiedCalendarCategory;
      location: string;
      recurrence: RecurrencePattern;
      reminderMinutes: number;
      notes?: string;
    }
  ) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;

  notes: NoteItem[];
  addNote: (input: { title: string; category: string; excerpt: string }) => Promise<void>;
  updateNote: (noteId: string, input: { title: string; excerpt: string }) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;

  documents: DocumentItem[];
  uploadDocument: (
    file: File,
    folder: DocumentItem["folder"],
    subjectLabel: string
  ) => Promise<void>;
  deleteDocument: (docId: string) => Promise<void>;

  flashcardDecks: FlashcardDeck[];
  addFlashcardDeck: (input: {
    title: string;
    subject: string;
    front: string;
    back: string;
  }) => void;

  projects: ProjectItem[];
  addProject: (input: {
    name: string;
    description: string;
    stack: string[];
    websiteUrl?: string;
    githubUrl?: string;
    coverImageUrl?: string;
    screenshots?: string[];
    files?: ProjectItem["files"];
  }) => Promise<void>;
  updateProjectProgress: (projectId: string, progress: number) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;

  internships: InternshipItem[];
  addInternship: (input: {
    role: string;
    company: string;
    location: string;
    stipend: string;
    deadline: string;
  }) => Promise<void>;
  updateInternshipStatus: (id: string, status: InternshipItem["status"]) => Promise<void>;
  deleteInternship: (id: string) => Promise<void>;

  hackathons: HackathonItem[];
  addHackathon: (input: {
    name: string;
    organizer: string;
    mode: HackathonItem["mode"];
    deadline: string;
    prizePool: string;
    description?: string;
    certificateType?: HackathonItem["certificateType"];
    certificateUrl?: string;
    certificateName?: string;
    imageUrl?: string;
  }) => Promise<void>;
  toggleHackathonSaved: (id: string) => Promise<void>;

  dsaProblems: DsaProblemItem[];
  addDsaProblem: (input: {
    title: string;
    topic: string;
    difficulty: DsaProblemItem["difficulty"];
    platform: string;
  }) => void;
  toggleDsaSolved: (id: string) => void;

  resumes: ResumeVersion[];
  addResumeVersion: (input: { name: string; targetRole: string }) => void;

  roadmaps: SkillRoadmap[];
  addRoadmap: (input: { title: string; track: string; firstMilestone: string }) => void;
  toggleRoadmapMilestone: (roadmapId: string, milestoneId: string) => void;

  goalsHabits: GoalHabitItem[];
  addGoalHabit: (input: {
    title: string;
    kind: GoalHabitItem["kind"];
    targetLabel: string;
  }) => void;
  toggleHabitToday: (id: string) => void;

  notifications: NotificationItem[];
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;

  weeklyProductivity: DailyStudyPoint[];
  focusSessionsCompleted: number;
  logFocusSession: (minutes: number) => void;
  updateAttendanceTarget: (target: number) => Promise<void>;
  updateProfileSettings: (input: {
    fullName: string;
    college: string;
    degree: string;
    department: string;
    academicYear: string;
    semesterName: string;
    attendanceTarget: number;
  }) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  children,
  bootstrap,
}: {
  children: ReactNode;
  bootstrap?: ServerWorkspaceBootstrap;
}) {
  const router = useRouter();
  const empty = useMemo(() => getEmptyWorkspaceSnapshot(), []);
  const live = bootstrap?.data ?? null;
  const authMode = bootstrap?.mode ?? "unconfigured";
  const isAuthenticated = Boolean(bootstrap?.authenticated && live);
  const userId = live?.userId ?? null;

  const [profile, setProfile] = useState<StudentProfile>(
    live ? live.profile : empty.profile
  );
  const [academicDetails, setAcademicDetails] = useState(
    live
      ? live.academicDetails
      : {
          college: "",
          degree: "",
          department: "",
          academicYear: "",
          semesterName: "",
        }
  );
  const [gradingRules, setGradingRules] = useState(
    live ? live.gradingRules : empty.gradingRules
  );
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(empty.workspaces[0].id);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (window.localStorage.getItem("studentos:sidebar_collapsed") === "true") {
          setSidebarCollapsed(true);
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickAddKind, setQuickAddKind] = useState<QuickAddKind | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [subjects, setSubjects] = useState<SubjectItem[]>(live ? live.subjects : []);
  const subjectsRef = useRef<SubjectItem[]>(subjects);
  useEffect(() => {
    subjectsRef.current = subjects;
  }, [subjects]);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSessionItem[]>(
    live ? live.attendanceSessions : []
  );
  const [timetable, setTimetable] = useState<TimetableSession[]>(live ? live.timetable : []);
  const timetableRef = useRef<TimetableSession[]>(timetable);
  useEffect(() => {
    timetableRef.current = timetable;
  }, [timetable]);
  const [semesterGrades, setSemesterGrades] = useState<SemesterGrade[]>(
    live ? live.semesterGrades : []
  );
  const [marks, setMarks] = useState<MarkItem[]>(live ? live.marks : []);
  const [syllabusTopics, setSyllabusTopics] = useState<SyllabusTopicItem[]>(
    live ? live.syllabusTopics : []
  );

  const [tasks, setTasks] = useState<TaskItem[]>(live ? live.tasks : []);
  const [assignments, setAssignments] = useState<AssignmentItem[]>(live ? live.assignments : []);
  const [exams, setExams] = useState<ExamItem[]>(live ? live.exams : []);
  const [studySchedules, setStudySchedules] = useState<StudyScheduleItem[]>(
    live ? live.studySchedules : []
  );
  const [events, setEvents] = useState<CalendarEvent[]>(
    live ? live.calendarEvents : []
  );
  const [notes, setNotes] = useState<NoteItem[]>(live ? live.notes : []);
  const [documents, setDocuments] = useState<DocumentItem[]>(live ? live.documents : []);
  const [flashcardDecks, setFlashcardDecks] = useState<FlashcardDeck[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>(live ? live.projects : []);
  const [internships, setInternships] = useState<InternshipItem[]>(live ? live.internships : []);
  const [hackathons, setHackathons] = useState<HackathonItem[]>(live ? live.hackathons : []);
  const [dsaProblems, setDsaProblems] = useState<DsaProblemItem[]>([]);
  const [resumes, setResumes] = useState<ResumeVersion[]>([]);
  const [roadmaps, setRoadmaps] = useState<SkillRoadmap[]>([]);
  const [goalsHabits, setGoalsHabits] = useState<GoalHabitItem[]>([]);
  const [dbNotifications, setDbNotifications] = useState<NotificationItem[]>(
    live ? live.notifications : []
  );
  const [weeklyProductivity, setWeeklyProductivity] = useState<DailyStudyPoint[]>(
    empty.weeklyProductivity
  );
  const [focusSessionsCompleted, setFocusSessionsCompleted] = useState(0);

  const localStoreKey = `studentos:workspace:${userId ?? "local"}`;
  const hasHydratedLocalRef = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(localStoreKey);
        if (!raw) {
          hasHydratedLocalRef.current = true;
          return;
        }
        const saved = JSON.parse(raw) as Record<string, unknown>;
        const mergeById = <T extends { id?: string }>(current: T[], stored: unknown): T[] => {
          if (!Array.isArray(stored)) return current;
          const map = new Map<string, T>();
          (stored as T[]).forEach((item, idx) => {
            if (item && typeof item === "object") {
              map.set(typeof item.id === "string" ? item.id : `stored-${idx}`, item);
            }
          });
          current.forEach((item, idx) => {
            map.set(typeof item.id === "string" ? item.id : `current-${idx}`, item);
          });
          return Array.from(map.values());
        };

        if (saved.subjects) setSubjects((prev) => mergeById(prev, saved.subjects));
        if (saved.attendanceSessions) setAttendanceSessions((prev) => mergeById(prev, saved.attendanceSessions));
        if (saved.timetable) setTimetable((prev) => mergeById(prev, saved.timetable));
        if (saved.semesterGrades) setSemesterGrades((prev) => mergeById(prev, saved.semesterGrades));
        if (saved.marks) setMarks((prev) => mergeById(prev, saved.marks));
        if (saved.syllabusTopics) setSyllabusTopics((prev) => mergeById(prev, saved.syllabusTopics));
        if (saved.tasks) setTasks((prev) => mergeById(prev, saved.tasks));
        if (saved.assignments) setAssignments((prev) => mergeById(prev, saved.assignments));
        if (saved.exams) setExams((prev) => mergeById(prev, saved.exams));
        if (saved.studySchedules) setStudySchedules((prev) => mergeById(prev, saved.studySchedules));
        if (saved.events) setEvents((prev) => mergeById(prev, saved.events));
        if (saved.notes) setNotes((prev) => mergeById(prev, saved.notes));
        if (saved.documents) setDocuments((prev) => mergeById(prev, saved.documents));
        if (saved.flashcardDecks) setFlashcardDecks((prev) => mergeById(prev, saved.flashcardDecks));
        if (saved.projects) setProjects((prev) => mergeById(prev, saved.projects));
        if (saved.internships) setInternships((prev) => mergeById(prev, saved.internships));
        if (saved.hackathons) setHackathons((prev) => mergeById(prev, saved.hackathons));
        if (saved.dsaProblems) setDsaProblems((prev) => mergeById(prev, saved.dsaProblems));
        if (saved.resumes) setResumes((prev) => mergeById(prev, saved.resumes));
        if (saved.roadmaps) setRoadmaps((prev) => mergeById(prev, saved.roadmaps));
        if (saved.goalsHabits) setGoalsHabits((prev) => mergeById(prev, saved.goalsHabits));
        if (saved.dbNotifications) setDbNotifications((prev) => mergeById(prev, saved.dbNotifications));
        if (typeof saved.focusSessionsCompleted === "number") {
          setFocusSessionsCompleted(saved.focusSessionsCompleted);
        }
        if (Array.isArray(saved.weeklyProductivity)) {
          setWeeklyProductivity(saved.weeklyProductivity as DailyStudyPoint[]);
        }
      } catch {
        // Ignore malformed local storage
      } finally {
        hasHydratedLocalRef.current = true;
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [localStoreKey]);

  // Auto-sync any timetable subjects missing from My Subjects (fixes legacy imports)
  useEffect(() => {
    if (!hasHydratedLocalRef.current || timetable.length === 0) return;
    const timer = window.setTimeout(() => {
      setSubjects((prev) => {
        const existingNames = new Set(prev.map((s) => s.name.trim().toLowerCase()));
        const additions: SubjectItem[] = [];
        const generic = new Set(["", "COURSE", "SUB", "SUBJECT", "EXAM", "TBA", "TBD", "N/A", "NA", "NONE", "NULL", "-", "--"]);

        for (const slot of timetable) {
          const cleanName = (slot.subjectName || "").trim();
          const nameKey = cleanName.toLowerCase();
          if (!nameKey || existingNames.has(nameKey)) continue;
          existingNames.add(nameKey);

          const rawCode = (slot.code || "").trim().toUpperCase();
          const safeCode = generic.has(rawCode)
            ? cleanName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "COURSE"
            : rawCode;

          additions.push({
            id: slot.subjectId && !prev.some((p) => p.id === slot.subjectId)
              ? slot.subjectId
              : `sub-sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            code: safeCode,
            name: cleanName,
            faculty: slot.faculty || "Faculty TBA",
            credits: slot.type === "Lab" ? 2 : 4,
            room: slot.room || "Room TBA",
            subjectType: slot.type === "Lab" ? "Practical" : "Theory",
            semesterName: academicDetails.semesterName || "Semester 1",
            attended: 0,
            total: 0,
            syllabusProgress: 0,
            accent: (prev.length + additions.length) % 2 === 0 ? "purple" : "cyan",
            resources: [],
          });
        }
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [academicDetails.semesterName, timetable]);

  useEffect(() => {
    if (!hasHydratedLocalRef.current) return;
    try {
      window.localStorage.setItem(
        localStoreKey,
        JSON.stringify({
          subjects,
          attendanceSessions,
          timetable,
          semesterGrades,
          marks,
          syllabusTopics,
          tasks,
          assignments,
          exams,
          studySchedules,
          events,
          notes,
          documents,
          flashcardDecks,
          projects,
          internships,
          hackathons,
          dsaProblems,
          resumes,
          roadmaps,
          goalsHabits,
          dbNotifications,
          weeklyProductivity,
          focusSessionsCompleted,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    localStoreKey,
    subjects,
    attendanceSessions,
    timetable,
    semesterGrades,
    marks,
    syllabusTopics,
    tasks,
    assignments,
    exams,
    studySchedules,
    events,
    notes,
    documents,
    flashcardDecks,
    projects,
    internships,
    hackathons,
    dsaProblems,
    resumes,
    roadmaps,
    goalsHabits,
    dbNotifications,
    weeklyProductivity,
    focusSessionsCompleted,
  ]);

  // Merge live deadline alerts with stored notifications
  const notifications = useMemo<NotificationItem[]>(() => {
    const dynamicAlerts: NotificationItem[] = [];
    for (const asg of assignments) {
      if (asg.status !== "Completed" && isDeadlineOverdue(asg.dueDateIso, false)) {
        dynamicAlerts.push({
          id: `deadline-asg-${asg.id}`,
          title: `Overdue assignment: ${asg.title}`,
          message: `${asg.subject} · Due ${asg.dueDate}`,
          category: "Academic",
          timestamp: "Overdue",
          read: false,
        });
      }
    }
    for (const ex of exams) {
      if (ex.daysLeft >= 0 && ex.daysLeft <= 7) {
        const countdownMsg =
          ex.daysLeft === 0
            ? "Exam is today!"
            : ex.daysLeft === 1
            ? "Exam is tomorrow (1 day left)"
            : `1-week exam alert · ${ex.daysLeft} days left`;
        dynamicAlerts.push({
          id: `deadline-exam-${ex.id}`,
          title: `Upcoming exam: ${ex.subject}`,
          message: `${countdownMsg} · ${ex.progress}% prepared`,
          category: "Academic",
          timestamp: ex.examDateIso ?? ex.dateLabel,
          read: false,
        });
      }
    }
    return [...dynamicAlerts, ...dbNotifications];
  }, [assignments, dbNotifications, exams]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastVariant = "success") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("studentos:sidebar_collapsed", String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const openQuickAdd = useCallback((kind: QuickAddKind) => setQuickAddKind(kind), []);
  const closeQuickAdd = useCallback(() => setQuickAddKind(null), []);

  const getActiveDb = useCallback(() => {
    if (authMode !== "supabase" || !isAuthenticated || !userId) return null;
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return null;
    return { supabase, userId };
  }, [authMode, isAuthenticated, userId]);

  const signOut = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }, [router]);

  const addSubject = useCallback(
    async (input: {
      code: string;
      name: string;
      faculty: string;
      credits: number;
      room: string;
      subjectType?: SubjectType;
      semesterName?: string;
    }) => {
      const subjectType = input.subjectType ?? "Theory";
      const semesterName =
        input.semesterName?.trim() || academicDetails.semesterName || "Semester 1";
      const db = getActiveDb();

      let createdSubject: SubjectItem | null = null;
      if (db) {
        const accent = subjects.length % 2 === 0 ? "purple" : "cyan";
        const { data, error } = await db.supabase
          .from("subjects")
          .insert({
            user_id: db.userId,
            code: input.code.trim().toUpperCase(),
            name: input.name.trim(),
            faculty: input.faculty.trim() || null,
            credits: input.credits,
            room: input.room.trim() || null,
            subject_type: subjectType,
            semester_name: semesterName,
            accent,
          })
          .select("*")
          .single();

        if (error && !isMissingTableError(error)) {
          showToast("Could not add subject", error.message, "danger");
          return null;
        }
        if (data) {
          createdSubject = {
            id: data.id,
            code: data.code,
            name: data.name,
            faculty: data.faculty || "Faculty TBA",
            credits: data.credits,
            room: data.room || "Room TBA",
            subjectType: data.subject_type ?? subjectType,
            semesterName: data.semester_name ?? semesterName,
            attended: data.attended_classes,
            total: data.total_classes,
            syllabusProgress: data.syllabus_progress,
            accent: data.accent,
            resources: [],
          };
        }
      }
      const finalSubject: SubjectItem = createdSubject ?? {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        faculty: input.faculty.trim() || "Faculty TBA",
        credits: input.credits,
        room: input.room.trim() || "Room TBA",
        subjectType,
        semesterName,
        attended: 0,
        total: 0,
        syllabusProgress: 0,
        accent: subjectsRef.current.length % 2 === 0 ? "purple" : "cyan",
        resources: [],
      };
      subjectsRef.current = [...subjectsRef.current, finalSubject];
      setSubjects((prev) => [...prev, finalSubject]);
      showToast("Subject added", input.name, "success");
      return finalSubject;
    },
    [academicDetails.semesterName, getActiveDb, showToast, subjects.length]
  );

  const updateSubject = useCallback(
    async (
      subjectId: string,
      input: {
        code: string;
        name: string;
        faculty: string;
        credits: number;
        room: string;
        subjectType: SubjectType;
        semesterName: string;
      }
    ) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subjects")
          .update({
            code: input.code.trim().toUpperCase(),
            name: input.name.trim(),
            faculty: input.faculty.trim() || null,
            credits: input.credits,
            room: input.room.trim() || null,
            subject_type: input.subjectType,
            semester_name: input.semesterName.trim() || "Semester 1",
          })
          .eq("id", subjectId)
          .eq("user_id", db.userId);

        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                code: input.code.trim().toUpperCase(),
                name: input.name.trim(),
                faculty: input.faculty.trim() || "Faculty TBA",
                credits: input.credits,
                room: input.room.trim() || "Room TBA",
                subjectType: input.subjectType,
                semesterName: input.semesterName.trim() || "Semester 1",
              }
            : s
        )
      );
      showToast("Subject updated", input.name, "success");
    },
    [getActiveDb, showToast]
  );

  const deleteSubject = useCallback(
    async (subjectId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subjects")
          .delete()
          .eq("id", subjectId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      setAttendanceSessions((prev) => prev.filter((a) => a.subjectId !== subjectId));
      setSyllabusTopics((prev) => prev.filter((t) => t.subjectId !== subjectId));
      setMarks((prev) => prev.filter((m) => m.subjectId !== subjectId));
      showToast("Subject deleted", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addSubjectResource = useCallback(
    async (subjectId: string, resource: Omit<SubjectResource, "id">) => {
      const target = subjects.find((s) => s.id === subjectId);
      if (!target) return;

      const nextResources: SubjectResource[] = [
        ...target.resources,
        { ...resource, id: `res-${Date.now()}` },
      ];

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subjects")
          .update({ resources: nextResources as unknown as Json })
          .eq("id", subjectId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Could not save resource", error.message, "danger");
          return;
        }
      }

      setSubjects((prev) =>
        prev.map((s) => (s.id === subjectId ? { ...s, resources: nextResources } : s))
      );
      showToast("Resource added", resource.title, "success");
    },
    [getActiveDb, showToast, subjects]
  );

  const deleteSubjectResource = useCallback(
    async (subjectId: string, resourceId: string) => {
      const target = subjects.find((s) => s.id === subjectId);
      if (!target) return;
      const nextResources = target.resources.filter((r) => r.id !== resourceId);

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subjects")
          .update({ resources: nextResources as unknown as Json })
          .eq("id", subjectId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Remove failed", error.message, "danger");
          return;
        }
      }

      setSubjects((prev) =>
        prev.map((s) => (s.id === subjectId ? { ...s, resources: nextResources } : s))
      );
      showToast("Resource removed", undefined, "info");
    },
    [getActiveDb, showToast, subjects]
  );

  const syncSubjectSyllabusProgress = useCallback(
    async (subjectId: string, nextTopics: SyllabusTopicItem[]) => {
      const scoped = nextTopics.filter((t) => t.subjectId === subjectId);
      const progress =
        scoped.length > 0
          ? Math.round(
              (scoped.filter((t) => t.topicStatus === "Completed" || t.topicStatus === "Revised")
                .length /
                scoped.length) *
                100
            )
          : 0;

      const db = getActiveDb();
      if (db) {
        await db.supabase
          .from("subjects")
          .update({ syllabus_progress: progress })
          .eq("id", subjectId)
          .eq("user_id", db.userId);
      }

      setSubjects((prev) =>
        prev.map((s) => (s.id === subjectId ? { ...s, syllabusProgress: progress } : s))
      );
    },
    [getActiveDb]
  );

  const addSyllabusTopic = useCallback(
    async (input: {
      subjectId: string;
      title: string;
      unitNumber: number;
      difficulty?: TopicDifficulty;
    }) => {
      const difficulty = input.difficulty ?? "Medium";
      const db = getActiveDb();
      let created: SyllabusTopicItem | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("syllabus_topics")
          .insert({
            user_id: db.userId,
            subject_id: input.subjectId,
            title: input.title,
            unit_number: input.unitNumber,
            completed: false,
            topic_status: "Not Started",
            difficulty,
            is_weak: false,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add topic", error.message, "danger");
          return;
        }
        if (data) {
          created = {
            id: data.id,
            subjectId: data.subject_id,
            title: data.title,
            unitNumber: data.unit_number,
            completed: data.completed,
            topicStatus: data.topic_status,
            difficulty: data.difficulty,
            isWeak: data.is_weak,
            importantQuestions: data.important_questions ?? [],
          };
        }
      }
      const finalTopic: SyllabusTopicItem = created ?? {
        id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        subjectId: input.subjectId,
        title: input.title,
        unitNumber: input.unitNumber,
        completed: false,
        topicStatus: "Not Started",
        difficulty,
        isWeak: false,
        importantQuestions: [],
      };

      const nextTopics = [...syllabusTopics, finalTopic];
      setSyllabusTopics(nextTopics);
      await syncSubjectSyllabusProgress(input.subjectId, nextTopics);
      showToast("Syllabus topic added", input.title, "success");
    },
    [getActiveDb, showToast, syllabusTopics, syncSubjectSyllabusProgress]
  );

  const updateSyllabusTopicMeta = useCallback(
    async (
      topicId: string,
      patch: {
        topicStatus?: TopicStatus;
        difficulty?: TopicDifficulty;
        isWeak?: boolean;
      }
    ) => {
      const target = syllabusTopics.find((t) => t.id === topicId);
      if (!target) return;

      const nextStatus = patch.topicStatus ?? target.topicStatus;
      const nextDifficulty = patch.difficulty ?? target.difficulty;
      const nextWeak = patch.isWeak ?? target.isWeak;
      const nextDone = nextStatus === "Completed";

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("syllabus_topics")
          .update({
            topic_status: nextStatus,
            difficulty: nextDifficulty,
            is_weak: nextWeak,
            completed: nextDone,
          })
          .eq("id", topicId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      const nextTopics = syllabusTopics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              topicStatus: nextStatus,
              difficulty: nextDifficulty,
              isWeak: nextWeak,
              completed: nextDone,
            }
          : t
      );
      setSyllabusTopics(nextTopics);
      await syncSubjectSyllabusProgress(target.subjectId, nextTopics);
    },
    [getActiveDb, showToast, syllabusTopics, syncSubjectSyllabusProgress]
  );

  const toggleSyllabusTopic = useCallback(
    async (topicId: string) => {
      const target = syllabusTopics.find((t) => t.id === topicId);
      if (!target) return;
      await updateSyllabusTopicMeta(topicId, {
        topicStatus: target.completed ? "Learning" : "Completed",
      });
    },
    [syllabusTopics, updateSyllabusTopicMeta]
  );

  const deleteSyllabusTopic = useCallback(
    async (topicId: string) => {
      const target = syllabusTopics.find((t) => t.id === topicId);
      if (!target) return;

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("syllabus_topics")
          .delete()
          .eq("id", topicId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }

      const nextTopics = syllabusTopics.filter((t) => t.id !== topicId);
      setSyllabusTopics(nextTopics);
      await syncSubjectSyllabusProgress(target.subjectId, nextTopics);
    },
    [getActiveDb, showToast, syllabusTopics, syncSubjectSyllabusProgress]
  );

  const recordAttendanceSession = useCallback(
    async (input: {
      subjectId: string;
      status: AttendanceStatus;
      sessionDate: string;
      lectureTopic?: string;
    }) => {
      const targetSub = subjects.find((s) => s.id === input.subjectId);
      if (!targetSub) return;

      const existing = attendanceSessions.find(
        (s) => s.subjectId === input.subjectId && s.sessionDate === input.sessionDate
      );

      if (existing && existing.status === input.status) {
        const statusLabel =
          input.status === "present"
            ? "Present"
            : input.status === "on_duty"
            ? "On Duty"
            : "Absent";
        showToast(
          "Attendance already marked",
          `${targetSub.code} is already marked ${statusLabel} on ${input.sessionDate}.`,
          "info"
        );
        return;
      }

      const countsAsAttended = input.status === "present" || input.status === "on_duty";

      if (existing) {
        const wasAttended = existing.status === "present" || existing.status === "on_duty";
        const nextAttended = Math.max(
          0,
          targetSub.attended + (countsAsAttended ? 1 : 0) - (wasAttended ? 1 : 0)
        );
        const nextTotal = targetSub.total;
        const nextTopic = input.lectureTopic?.trim() || existing.lectureTopic;

        const db = getActiveDb();
        if (db) {
          const { error: sessErr } = await db.supabase
            .from("attendance_sessions")
            .update({
              status: input.status,
              lecture_topic: nextTopic || null,
            })
            .eq("id", existing.id)
            .eq("user_id", db.userId);
          if (sessErr && !isMissingTableError(sessErr)) {
            showToast("Could not update session", sessErr.message, "danger");
            return;
          }

          const { error: subErr } = await db.supabase
            .from("subjects")
            .update({ attended_classes: nextAttended, total_classes: nextTotal })
            .eq("id", input.subjectId)
            .eq("user_id", db.userId);
          if (subErr && !isMissingTableError(subErr)) {
            showToast("Attendance update failed", subErr.message, "danger");
            return;
          }
        }

        setAttendanceSessions((prev) =>
          prev.map((s) =>
            s.id === existing.id
              ? { ...s, status: input.status, lectureTopic: nextTopic }
              : s
          )
        );
        setSubjects((prev) =>
          prev.map((sub) =>
            sub.id === input.subjectId ? { ...sub, attended: nextAttended } : sub
          )
        );

        const label =
          input.status === "present"
            ? "Present"
            : input.status === "on_duty"
            ? "On Duty"
            : "Absent";
        showToast(
          `Updated to ${label}`,
          `${targetSub.code} · ${input.sessionDate} (1 mark per day)`,
          countsAsAttended ? "success" : "warning"
        );
        return;
      }

      const nextAttended = countsAsAttended ? targetSub.attended + 1 : targetSub.attended;
      const nextTotal = targetSub.total + 1;

      const db = getActiveDb();
      let newSession: AttendanceSessionItem | null = null;

      if (db) {
        const { data: sessRow, error: sessErr } = await db.supabase
          .from("attendance_sessions")
          .insert({
            user_id: db.userId,
            subject_id: input.subjectId,
            session_date: input.sessionDate,
            status: input.status,
            lecture_topic: input.lectureTopic?.trim() || null,
          })
          .select("*")
          .single();

        if (sessErr && !isMissingTableError(sessErr)) {
          showToast("Could not record session", sessErr.message, "danger");
          return;
        }

        if (sessRow) {
          const { error: subErr } = await db.supabase
            .from("subjects")
            .update({ attended_classes: nextAttended, total_classes: nextTotal })
            .eq("id", input.subjectId)
            .eq("user_id", db.userId);

          if (subErr && !isMissingTableError(subErr)) {
            showToast("Attendance update failed", subErr.message, "danger");
            return;
          }

          newSession = {
            id: sessRow.id,
            subjectId: targetSub.id,
            subjectName: targetSub.name,
            subjectCode: targetSub.code,
            sessionDate: sessRow.session_date,
            status: input.status,
            lectureTopic: sessRow.lecture_topic ?? "",
          };
        }
      }
      if (!newSession) {
        newSession = {
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          subjectId: targetSub.id,
          subjectName: targetSub.name,
          subjectCode: targetSub.code,
          sessionDate: input.sessionDate,
          status: input.status,
          lectureTopic: input.lectureTopic?.trim() || "",
        };
      }

      setAttendanceSessions((prev) => [newSession, ...prev]);
      setSubjects((prev) =>
        prev.map((sub) =>
          sub.id === input.subjectId
            ? { ...sub, attended: nextAttended, total: nextTotal }
            : sub
        )
      );

      const label =
        input.status === "present"
          ? "Marked Present"
          : input.status === "on_duty"
          ? "Marked On Duty"
          : "Marked Absent";

      showToast(
        label,
        `${targetSub.code} · ${targetSub.name}`,
        countsAsAttended ? "success" : "warning"
      );
    },
    [attendanceSessions, getActiveDb, showToast, subjects]
  );

  const deleteAttendanceSession = useCallback(
    async (sessionId: string) => {
      const target = attendanceSessions.find((s) => s.id === sessionId);
      if (!target) return;
      const targetSub = subjects.find((s) => s.id === target.subjectId);
      const wasAttended = target.status === "present" || target.status === "on_duty";

      const nextAttended = targetSub
        ? Math.max(0, wasAttended ? targetSub.attended - 1 : targetSub.attended)
        : 0;
      const nextTotal = targetSub ? Math.max(nextAttended, targetSub.total - 1) : 0;

      const db = getActiveDb();
      if (db) {
        const { error: delErr } = await db.supabase
          .from("attendance_sessions")
          .delete()
          .eq("id", sessionId)
          .eq("user_id", db.userId);
        if (delErr && !isMissingTableError(delErr)) {
          showToast("Delete failed", delErr.message, "danger");
          return;
        }
        if (targetSub) {
          await db.supabase
            .from("subjects")
            .update({ attended_classes: nextAttended, total_classes: nextTotal })
            .eq("id", targetSub.id)
            .eq("user_id", db.userId);
        }
      }

      setAttendanceSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (targetSub) {
        setSubjects((prev) =>
          prev.map((s) =>
            s.id === targetSub.id
              ? { ...s, attended: nextAttended, total: nextTotal }
              : s
          )
        );
      }
      showToast("Attendance entry removed", undefined, "info");
    },
    [attendanceSessions, getActiveDb, showToast, subjects]
  );

  const markAttendance = useCallback(
    async (subjectId: string, attended: boolean) => {
      const todayIso = new Date().toISOString().slice(0, 10);
      await recordAttendanceSession({
        subjectId,
        status: attended ? "present" : "absent",
        sessionDate: todayIso,
      });
    },
    [recordAttendanceSession]
  );

  const addTimetableEntry = useCallback(
    async (input: {
      day: TimetableSession["day"];
      subjectId?: string;
      subjectName: string;
      code: string;
      startTime: string;
      endTime: string;
      room: string;
      faculty: string;
      type: TimetableSession["type"];
    }) => {
      const conflicts = findTimetableConflicts(timetableRef.current, {
        day: input.day,
        startTime: input.startTime,
        endTime: input.endTime,
      });
      if (conflicts.length > 0) {
        showToast(
          "Timetable conflict detected",
          `Overlaps with ${conflicts[0].subjectName} (${conflicts[0].timeRange})`,
          "danger"
        );
        return false;
      }

      let resolvedSubjectId = input.subjectId;
      if (!resolvedSubjectId || !subjectsRef.current.some((s) => s.id === resolvedSubjectId)) {
        const cleanName = input.subjectName.trim().toLowerCase();
        const existingSub = subjectsRef.current.find(
          (s) => s.name.trim().toLowerCase() === cleanName
        );
        if (existingSub) {
          resolvedSubjectId = existingSub.id;
        } else {
          const rawCode = (input.code || "").trim().toUpperCase();
          const generic = new Set(["", "COURSE", "SUB", "SUBJECT", "EXAM", "TBA", "TBD", "N/A", "NA", "NONE", "NULL", "-", "--"]);
          const safeCode = generic.has(rawCode)
            ? input.subjectName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "COURSE"
            : rawCode;
          const createdSub = await addSubject({
            code: safeCode,
            name: input.subjectName.trim(),
            faculty: input.faculty || "Faculty TBA",
            credits: input.type === "Lab" ? 2 : 4,
            room: input.room || "Room TBA",
            subjectType: input.type === "Lab" ? "Practical" : "Theory",
          });
          if (createdSub) {
            resolvedSubjectId = createdSub.id;
          }
        }
      }

      const db = getActiveDb();
      let inserted: TimetableSession | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("timetable_entries")
          .insert({
            user_id: db.userId,
            subject_id: resolvedSubjectId || null,
            day_of_week: input.day,
            subject_name: input.subjectName,
            code: input.code || "COURSE",
            start_time: input.startTime,
            end_time: input.endTime,
            room: input.room || null,
            faculty: input.faculty || null,
            session_type: input.type,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add timetable entry", error.message, "danger");
          return false;
        }
        if (data) {
          inserted = {
            id: data.id,
            day: data.day_of_week,
            subjectId: data.subject_id ?? data.id,
            subjectName: data.subject_name,
            code: data.code,
            startTime: data.start_time,
            endTime: data.end_time,
            timeRange: `${data.start_time} – ${data.end_time}`,
            room: data.room || "Room TBA",
            faculty: data.faculty || "Faculty TBA",
            type: data.session_type,
          };
        }
      }
      const finalEntry: TimetableSession = inserted ?? {
        id: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        day: input.day,
        subjectId: resolvedSubjectId || `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        subjectName: input.subjectName,
        code: input.code || "COURSE",
        startTime: input.startTime,
        endTime: input.endTime,
        timeRange: `${input.startTime} – ${input.endTime}`,
        room: input.room || "Room TBA",
        faculty: input.faculty || "Faculty TBA",
        type: input.type,
      };
      timetableRef.current = [...timetableRef.current, finalEntry];
      setTimetable((prev) => [...prev, finalEntry]);
      showToast("Timetable slot added", `${input.day} · ${input.subjectName}`, "success");
      return true;
    },
    [addSubject, getActiveDb, showToast]
  );

  const updateTimetableEntry = useCallback(
    async (
      id: string,
      input: {
        day: TimetableSession["day"];
        subjectId?: string;
        subjectName: string;
        code: string;
        startTime: string;
        endTime: string;
        room: string;
        faculty: string;
        type: TimetableSession["type"];
      }
    ) => {
      const conflicts = findTimetableConflicts(
        timetable,
        { day: input.day, startTime: input.startTime, endTime: input.endTime },
        id
      );
      if (conflicts.length > 0) {
        showToast(
          "Timetable conflict detected",
          `Overlaps with ${conflicts[0].subjectName} (${conflicts[0].timeRange})`,
          "danger"
        );
        return false;
      }

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("timetable_entries")
          .update({
            subject_id: input.subjectId || null,
            day_of_week: input.day,
            subject_name: input.subjectName,
            code: input.code || "COURSE",
            start_time: input.startTime,
            end_time: input.endTime,
            room: input.room || null,
            faculty: input.faculty || null,
            session_type: input.type,
          })
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return false;
        }
      }

      setTimetable((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                day: input.day,
                subjectId: input.subjectId || item.subjectId,
                subjectName: input.subjectName,
                code: input.code || "COURSE",
                startTime: input.startTime,
                endTime: input.endTime,
                timeRange: `${input.startTime} – ${input.endTime}`,
                room: input.room || "Room TBA",
                faculty: input.faculty || "Faculty TBA",
                type: input.type,
              }
            : item
        )
      );
      showToast("Timetable updated", input.subjectName, "success");
      return true;
    },
    [getActiveDb, showToast, timetable]
  );

  const deleteTimetableEntry = useCallback(
    async (id: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("timetable_entries")
          .delete()
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setTimetable((prev) => prev.filter((item) => item.id !== id));
      showToast("Timetable slot removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addSemesterGrade = useCallback(
    async (input: SemesterGrade) => {
      const db = getActiveDb();
      let insertedId: string | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("semesters")
          .insert({
            user_id: db.userId,
            name: input.semester,
            sgpa: input.sgpa,
            credits: input.credits,
            is_active: input.standing === "Current",
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not save semester", error.message, "danger");
          return;
        }
        insertedId = data?.id ?? null;
      }
      setSemesterGrades((prev) => [
        ...prev,
        { ...input, id: insertedId ?? `sem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` },
      ]);
      showToast("Semester result saved", input.semester, "success");
    },
    [getActiveDb, showToast]
  );

  const deleteSemesterGrade = useCallback(
    async (index: number, id?: string) => {
      const db = getActiveDb();
      if (db && id) {
        const { error } = await db.supabase
          .from("semesters")
          .delete()
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setSemesterGrades((prev) => prev.filter((_, i) => i !== index));
      showToast("Semester record removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addMark = useCallback(
    async (input: {
      subjectId: string;
      assessmentName: string;
      category: MarkCategory;
      score: number;
      maxScore: number;
      weight: number;
      semesterName: string;
    }) => {
      const sub = subjects.find((s) => s.id === input.subjectId);
      const subjectName = sub?.name ?? "Subject";
      const todayIso = new Date().toISOString().slice(0, 10);

      const dbCategory: "Internal Exam" | "Assignment" | "Practical" | "Final Exam" =
        input.category === "IA Internal" ||
        input.category === "IA 1" ||
        input.category === "IA 2"
          ? "Internal Exam"
          : input.category === "End Semester"
          ? "Final Exam"
          : input.category;

      const db = getActiveDb();
      let createdMark: MarkItem | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("marks")
          .insert({
            user_id: db.userId,
            subject_id: input.subjectId,
            assessment_name: input.assessmentName,
            category: dbCategory,
            score: input.score,
            max_score: input.maxScore,
            weight: input.weight,
            semester_name: input.semesterName,
            recorded_at: todayIso,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not save mark", error.message, "danger");
          return;
        }
        if (data) {
          createdMark = {
            id: data.id,
            subjectId: data.subject_id,
            subjectName,
            assessmentName: data.assessment_name,
            category: input.category,
            score: Number(data.score),
            maxScore: Number(data.max_score),
            weight: Number(data.weight),
            semesterName: data.semester_name,
            recordedAt: data.recorded_at,
          };
        }
      }
      setMarks((prev) => [
        createdMark ?? {
          id: `mk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          subjectId: input.subjectId,
          subjectName,
          assessmentName: input.assessmentName,
          category: input.category,
          score: input.score,
          maxScore: input.maxScore,
          weight: input.weight,
          semesterName: input.semesterName,
          recordedAt: todayIso,
        },
        ...prev,
      ]);
      showToast("Marks recorded", `${input.assessmentName}: ${input.score}/${input.maxScore}`, "success");
    },
    [getActiveDb, showToast, subjects]
  );

  const deleteMark = useCallback(
    async (markId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("marks")
          .delete()
          .eq("id", markId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setMarks((prev) => prev.filter((m) => m.id !== markId));
      showToast("Mark removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const updateGradingRules = useCallback(
    async (scale: GradingScale, passingPercentage: number) => {
      const clampedPass = Math.max(30, Math.min(75, passingPercentage));
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("user_settings")
          .upsert(
            {
              user_id: db.userId,
              grading_scale: scale,
              passing_percentage: clampedPass,
            },
            { onConflict: "user_id" }
          );
        if (error && !isMissingTableError(error)) {
          showToast("Could not save grading rules", error.message, "danger");
          return;
        }
      }
      setGradingRules({ scale, passingPercentage: clampedPass });
      showToast("Grading rules saved", `${scale} · Pass ≥ ${clampedPass}%`, "success");
    },
    [getActiveDb, showToast]
  );

  const addTask = useCallback(
    async (input: {
      title: string;
      course: string;
      category?: string;
      dueLabel: string;
      dueDateIso?: string | null;
      priority: TaskItem["priority"];
      estimatedMinutes?: number;
      recurrence?: RecurrencePattern;
    }) => {
      const dueDateIso = input.dueDateIso ?? null;
      const dueLabel = input.dueLabel || dueDateIso || "Soon";
      const category = input.category?.trim() || "General";
      const estimatedMinutes = input.estimatedMinutes ?? 30;
      const recurrence = input.recurrence ?? "none";
      const overdue = isDeadlineOverdue(dueDateIso, false);

      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("tasks")
          .insert({
            user_id: db.userId,
            title: input.title,
            course_label: input.course || "General",
            category,
            due_label: dueLabel,
            due_date: dueDateIso,
            priority: input.priority,
            status: overdue ? "overdue" : "pending",
            board_status: "todo",
            estimated_minutes: estimatedMinutes,
            recurrence,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not save task", error.message, "danger");
          return;
        }
        if (data) {
          setTasks((prev) => [
            {
              id: data.id,
              title: data.title,
              course: data.course_label,
              category: data.category,
              dueLabel: data.due_label,
              dueDateIso: data.due_date,
              priority: data.priority,
              status: data.status,
              boardStatus: data.board_status,
              estimatedMinutes: data.estimated_minutes,
              recurrence: data.recurrence,
              subtasks: [],
            },
            ...prev,
          ]);
          showToast("Task created", input.title, "success");
          return;
        }
      }
      setTasks((prev) => [
        {
          id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: input.title,
          course: input.course || "General",
          category,
          dueLabel,
          dueDateIso,
          priority: input.priority,
          status: overdue ? "overdue" : "pending",
          boardStatus: "todo",
          estimatedMinutes,
          recurrence,
          subtasks: [],
        },
        ...prev,
      ]);
      showToast("Task created", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const updateTask = useCallback(
    async (
      taskId: string,
      input: {
        title: string;
        course: string;
        category: string;
        dueLabel: string;
        dueDateIso: string | null;
        priority: TaskItem["priority"];
        estimatedMinutes: number;
        recurrence: RecurrencePattern;
      }
    ) => {
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing) return;
      const done = existing.boardStatus === "completed";
      const nextStatus: TaskItem["status"] = done
        ? "completed"
        : isDeadlineOverdue(input.dueDateIso, false)
        ? "overdue"
        : "pending";

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("tasks")
          .update({
            title: input.title,
            course_label: input.course,
            category: input.category,
            due_label: input.dueLabel,
            due_date: input.dueDateIso,
            priority: input.priority,
            status: nextStatus,
            estimated_minutes: input.estimatedMinutes,
            recurrence: input.recurrence,
          })
          .eq("id", taskId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                title: input.title,
                course: input.course,
                category: input.category,
                dueLabel: input.dueLabel,
                dueDateIso: input.dueDateIso,
                priority: input.priority,
                status: nextStatus,
                estimatedMinutes: input.estimatedMinutes,
                recurrence: input.recurrence,
              }
            : t
        )
      );
      showToast("Task updated", input.title, "success");
    },
    [getActiveDb, showToast, tasks]
  );

  const moveTaskBoardStatus = useCallback(
    async (taskId: string, boardStatus: TaskBoardStatus) => {
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing || existing.boardStatus === boardStatus) return;

      const isCompleting = boardStatus === "completed";
      const nextStatus: TaskItem["status"] = isCompleting
        ? "completed"
        : isDeadlineOverdue(existing.dueDateIso, false)
        ? "overdue"
        : "pending";

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("tasks")
          .update({ board_status: boardStatus, status: nextStatus })
          .eq("id", taskId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? { ...task, boardStatus, status: nextStatus }
            : task
        )
      );

      // Spawn next occurrence automatically when completing a recurring task
      if (isCompleting && existing.recurrence !== "none") {
        const baseDate = existing.dueDateIso || new Date().toISOString().slice(0, 10);
        const nextDue = getNextRecurrenceDate(baseDate, existing.recurrence);
        await addTask({
          title: existing.title,
          course: existing.course,
          category: existing.category,
          dueLabel: nextDue,
          dueDateIso: nextDue,
          priority: existing.priority,
          estimatedMinutes: existing.estimatedMinutes,
          recurrence: existing.recurrence,
        });
      }
    },
    [addTask, getActiveDb, showToast, tasks]
  );

  const toggleTaskStatus = useCallback(
    async (taskId: string) => {
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing) return;
      const nextBoard: TaskBoardStatus =
        existing.boardStatus === "completed" ? "todo" : "completed";
      await moveTaskBoardStatus(taskId, nextBoard);
    },
    [moveTaskBoardStatus, tasks]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("tasks")
          .delete()
          .eq("id", taskId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      showToast("Task removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addSubtask = useCallback(
    async (taskId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      const db = getActiveDb();
      let newSub: SubtaskItem | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("subtasks")
          .insert({
            user_id: db.userId,
            task_id: taskId,
            title: clean,
            completed: false,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add subtask", error.message, "danger");
          return;
        }
        if (data) {
          newSub = {
            id: data.id,
            taskId: data.task_id,
            title: data.title,
            completed: data.completed,
          };
        }
      }
      const finalSub: SubtaskItem = newSub ?? {
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        taskId,
        title: clean,
        completed: false,
      };

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId ? { ...t, subtasks: [...t.subtasks, finalSub] } : t
        )
      );
    },
    [getActiveDb, showToast]
  );

  const toggleSubtask = useCallback(
    async (taskId: string, subtaskId: string) => {
      const parent = tasks.find((t) => t.id === taskId);
      const target = parent?.subtasks.find((s) => s.id === subtaskId);
      if (!target) return;
      const nextDone = !target.completed;

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subtasks")
          .update({ completed: nextDone })
          .eq("id", subtaskId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((s) =>
                  s.id === subtaskId ? { ...s, completed: nextDone } : s
                ),
              }
            : t
        )
      );
    },
    [getActiveDb, showToast, tasks]
  );

  const deleteSubtask = useCallback(
    async (taskId: string, subtaskId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("subtasks")
          .delete()
          .eq("id", subtaskId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }

      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subtaskId) }
            : t
        )
      );
    },
    [getActiveDb, showToast]
  );

  const addAssignment = useCallback(
    async (input: {
      title: string;
      subject: string;
      subjectId?: string | null;
      description?: string;
      instructions?: string;
      dueDate: string;
      dueDateIso?: string | null;
      weight: string;
      priority?: AssignmentPriority;
      status?: AssignmentStatus;
      attachments?: AssignmentAttachment[];
    }) => {
      const status: AssignmentStatus = input.status ?? "Not Started";
      const priority: AssignmentPriority = input.priority ?? "Medium";
      const progress = status === "Completed" ? 100 : status === "In Progress" ? 50 : 0;
      const dueDateIso = input.dueDateIso ?? null;
      const dueLabel = input.dueDate || dueDateIso || "Upcoming";
      const attachments = input.attachments ?? [];
      const history: SubmissionHistoryEntry[] = [
        {
          id: `hist-${Date.now()}`,
          status,
          note: "Assignment created",
          timestamp: new Date().toLocaleString(),
        },
      ];

      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("assignments")
          .insert({
            user_id: db.userId,
            subject_id: input.subjectId || null,
            title: input.title,
            subject_name: input.subject || "General",
            description: input.description || null,
            instructions: input.instructions || null,
            due_at: dueDateIso ? `${dueDateIso}T23:59:00Z` : null,
            due_label: dueLabel,
            weight: input.weight || "10%",
            priority,
            status,
            progress,
            attachments: attachments.filter((a) => a.kind === "file") as unknown as Json,
            reference_links: attachments.filter((a) => a.kind === "link") as unknown as Json,
            submission_history: history as unknown as Json,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add assignment", error.message, "danger");
          return;
        }
        if (data) {
          setAssignments((prev) => [
            {
              id: data.id,
              subjectId: data.subject_id,
              title: data.title,
              subject: data.subject_name,
              description: data.description ?? "",
              instructions: data.instructions ?? "",
              dueDate: data.due_label,
              dueDateIso,
              weight: data.weight,
              priority,
              status,
              progress: data.progress,
              attachments,
              submissionHistory: history,
            },
            ...prev,
          ]);
          showToast("Assignment added", input.title, "success");
          return;
        }
      }
      setAssignments((prev) => [
        {
          id: `asg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          subjectId: input.subjectId,
          title: input.title,
          subject: input.subject || "General",
          description: input.description ?? "",
          instructions: input.instructions ?? "",
          dueDate: dueLabel,
          dueDateIso,
          weight: input.weight || "10%",
          priority,
          status,
          progress,
          attachments,
          submissionHistory: history,
        },
        ...prev,
      ]);
      showToast("Assignment added", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const updateAssignment = useCallback(
    async (
      assignmentId: string,
      patch: {
        title?: string;
        subject?: string;
        subjectId?: string | null;
        description?: string;
        instructions?: string;
        dueDate?: string;
        dueDateIso?: string | null;
        weight?: string;
        priority?: AssignmentPriority;
        status?: AssignmentStatus;
        attachments?: AssignmentAttachment[];
        historyNote?: string;
      }
    ) => {
      const existing = assignments.find((a) => a.id === assignmentId);
      if (!existing) return;

      const nextStatus = patch.status ?? existing.status;
      const nextProgress =
        nextStatus === "Completed" ? 100 : nextStatus === "In Progress" ? 50 : 0;
      const nextDueIso = patch.dueDateIso !== undefined ? patch.dueDateIso : existing.dueDateIso;
      const nextDueLabel = patch.dueDate ?? nextDueIso ?? existing.dueDate;
      const nextAttachments = patch.attachments ?? existing.attachments;
      const statusChanged = nextStatus !== existing.status || Boolean(patch.historyNote);
      const nextHistory: SubmissionHistoryEntry[] = statusChanged
        ? [
            {
              id: `hist-${Date.now()}`,
              status: nextStatus,
              note: patch.historyNote || `Status set to ${nextStatus}`,
              timestamp: new Date().toLocaleString(),
            },
            ...existing.submissionHistory,
          ]
        : existing.submissionHistory;

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("assignments")
          .update({
            title: patch.title ?? existing.title,
            subject_name: patch.subject ?? existing.subject,
            subject_id: patch.subjectId !== undefined ? patch.subjectId : existing.subjectId ?? null,
            description: patch.description ?? existing.description,
            instructions: patch.instructions ?? existing.instructions,
            due_label: nextDueLabel,
            due_at: nextDueIso ? `${nextDueIso}T23:59:00Z` : null,
            weight: patch.weight ?? existing.weight,
            priority: patch.priority ?? existing.priority,
            status: nextStatus,
            progress: nextProgress,
            attachments: nextAttachments.filter((a) => a.kind === "file") as unknown as Json,
            reference_links: nextAttachments.filter((a) => a.kind === "link") as unknown as Json,
            submission_history: nextHistory as unknown as Json,
          })
          .eq("id", assignmentId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setAssignments((prev) =>
        prev.map((a) =>
          a.id === assignmentId
            ? {
                ...a,
                title: patch.title ?? a.title,
                subject: patch.subject ?? a.subject,
                subjectId: patch.subjectId !== undefined ? patch.subjectId : a.subjectId,
                description: patch.description ?? a.description,
                instructions: patch.instructions ?? a.instructions,
                dueDate: nextDueLabel,
                dueDateIso: nextDueIso,
                weight: patch.weight ?? a.weight,
                priority: patch.priority ?? a.priority,
                status: nextStatus,
                progress: nextProgress,
                attachments: nextAttachments,
                submissionHistory: nextHistory,
              }
            : a
        )
      );
      showToast("Assignment updated", patch.title ?? existing.title, "success");
    },
    [assignments, getActiveDb, showToast]
  );

  const uploadAssignmentFile = useCallback(
    async (assignmentId: string, file: File) => {
      const existing = assignments.find((a) => a.id === assignmentId);
      if (!existing) return;
      if (file.size > 15 * 1024 * 1024) {
        showToast("File too large", "Max attachment size is 15 MB.", "danger");
        return;
      }

      let uploadedUrl = "";
      let storagePath: string | undefined;
      try {
        const localSaved = await uploadFileToLocalStore(file);
        uploadedUrl = localSaved.url;
      } catch (err) {
        showToast(
          "Attachment upload failed",
          err instanceof Error ? err.message : "Could not save attachment.",
          "danger"
        );
        return;
      }

      const db = getActiveDb();
      if (db && file.size <= 10 * 1024 * 1024) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const candidatePath = `${db.userId}/assignments/${Date.now()}_${safeName}`;
        const { error } = await db.supabase.storage
          .from("student-documents")
          .upload(candidatePath, file, { upsert: false });
        if (!error) {
          storagePath = candidatePath;
        }
      }

      const newAtt: AssignmentAttachment = {
        id: `att-${Date.now()}`,
        name: file.name,
        url: uploadedUrl,
        kind: "file",
        storagePath,
      };
      await updateAssignment(assignmentId, {
        attachments: [...existing.attachments, newAtt],
        historyNote: `Attached file: ${file.name}`,
      });
    },
    [assignments, getActiveDb, showToast, updateAssignment]
  );

  const toggleAssignmentSubmitted = useCallback(
    async (assignmentId: string) => {
      const existing = assignments.find((a) => a.id === assignmentId);
      if (!existing) return;
      const nextStatus: AssignmentStatus =
        existing.status === "Completed" ? "In Progress" : "Completed";
      await updateAssignment(assignmentId, { status: nextStatus });
    },
    [assignments, updateAssignment]
  );

  const deleteAssignment = useCallback(
    async (assignmentId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("assignments")
          .delete()
          .eq("id", assignmentId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
      showToast("Assignment removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addExam = useCallback(
    async (input: {
      subject: string;
      subjectId?: string | null;
      code: string;
      examDate: string;
      room: string;
      syllabusNotes?: string;
    }) => {
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(input.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      );
      const accent = exams.length % 2 === 0 ? "purple" : "cyan";
      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("exams")
          .insert({
            user_id: db.userId,
            subject_id: input.subjectId || null,
            subject_name: input.subject,
            code: input.code || "EXAM",
            exam_date: input.examDate,
            room: input.room || null,
            syllabus_notes: input.syllabusNotes || null,
            progress: 0,
            accent,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add exam", error.message, "danger");
          return;
        }
        if (data) {
          setExams((prev) => [
            ...prev,
            {
              id: data.id,
              subjectId: data.subject_id,
              subject: data.subject_name,
              code: data.code,
              examDateIso: data.exam_date,
              dateLabel: daysLeft === 0 ? "Today" : `${daysLeft} days left`,
              daysLeft,
              progress: data.progress,
              room: data.room || "Hall TBA",
              accent: data.accent,
              syllabusNotes: data.syllabus_notes ?? "",
              importantQuestions: [],
              previousPapers: [],
              mockTests: [],
              revisionDates: [],
            },
          ]);
          showToast("Exam added", input.subject, "success");
          return;
        }
      }
      setExams((prev) => [
        ...prev,
        {
          id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          subjectId: input.subjectId,
          subject: input.subject,
          code: input.code || "EXAM",
          examDateIso: input.examDate,
          dateLabel: daysLeft === 0 ? "Today" : `${daysLeft} days left`,
          daysLeft,
          progress: 0,
          room: input.room || "Hall TBA",
          accent,
          syllabusNotes: input.syllabusNotes ?? "",
          importantQuestions: [],
          previousPapers: [],
          mockTests: [],
          revisionDates: [],
        },
      ]);
      showToast("Examination scheduled", input.subject, "success");
    },
    [exams.length, getActiveDb, showToast]
  );

  const updateExamProgress = useCallback(
    async (examId: string, progress: number) => {
      const clamped = Math.max(0, Math.min(100, progress));
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("exams")
          .update({ progress: clamped })
          .eq("id", examId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }
      setExams((prev) =>
        prev.map((ex) => (ex.id === examId ? { ...ex, progress: clamped } : ex))
      );
    },
    [getActiveDb, showToast]
  );

  const updateExamMeta = useCallback(
    async (
      examId: string,
      patch: {
        subject?: string;
        code?: string;
        examDateIso?: string;
        room?: string;
        syllabusNotes?: string;
        importantQuestions?: string[];
        previousPapers?: PreviousPaperItem[];
        mockTests?: MockTestEntry[];
        revisionDates?: string[];
      }
    ) => {
      const existing = exams.find((e) => e.id === examId);
      if (!existing) return;

      const nextDate = patch.examDateIso ?? existing.examDateIso;
      const daysLeft = Math.max(
        0,
        Math.ceil((new Date(nextDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      );

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("exams")
          .update({
            subject_name: patch.subject ?? existing.subject,
            code: patch.code ?? existing.code,
            exam_date: nextDate,
            room: patch.room ?? existing.room,
            syllabus_notes: patch.syllabusNotes ?? existing.syllabusNotes,
            important_questions: (patch.importantQuestions ?? existing.importantQuestions) as unknown as Json,
            previous_papers: (patch.previousPapers ?? existing.previousPapers) as unknown as Json,
            mock_tests: (patch.mockTests ?? existing.mockTests) as unknown as Json,
            revision_dates: (patch.revisionDates ?? existing.revisionDates) as unknown as Json,
          })
          .eq("id", examId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setExams((prev) =>
        prev.map((e) =>
          e.id === examId
            ? {
                ...e,
                subject: patch.subject ?? e.subject,
                code: patch.code ?? e.code,
                examDateIso: nextDate,
                daysLeft,
                dateLabel: daysLeft === 0 ? "Today" : `${daysLeft} days left`,
                room: patch.room ?? e.room,
                syllabusNotes: patch.syllabusNotes ?? e.syllabusNotes,
                importantQuestions: patch.importantQuestions ?? e.importantQuestions,
                previousPapers: patch.previousPapers ?? e.previousPapers,
                mockTests: patch.mockTests ?? e.mockTests,
                revisionDates: patch.revisionDates ?? e.revisionDates,
              }
            : e
        )
      );
      showToast("Exam updated", patch.subject ?? existing.subject, "success");
    },
    [exams, getActiveDb, showToast]
  );

  const uploadExamPaper = useCallback(
    async (examId: string, file: File, yearLabel: string) => {
      const existing = exams.find((e) => e.id === examId);
      if (!existing) return;
      if (file.size > 15 * 1024 * 1024) {
        showToast("File too large", "Max file size is 15 MB.", "danger");
        return;
      }

      let uploadedUrl = "";
      let storagePath: string | undefined;
      try {
        const localSaved = await uploadFileToLocalStore(file);
        uploadedUrl = localSaved.url;
      } catch (err) {
        showToast(
          "Paper upload failed",
          err instanceof Error ? err.message : "Could not save paper.",
          "danger"
        );
        return;
      }

      const db = getActiveDb();
      if (db && file.size <= 10 * 1024 * 1024) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const candidatePath = `${db.userId}/pyq/${Date.now()}_${safeName}`;
        const { error } = await db.supabase.storage
          .from("student-documents")
          .upload(candidatePath, file, { upsert: false });
        if (!error) {
          storagePath = candidatePath;
        }
      }

      const paper: PreviousPaperItem = {
        id: `pyq-${Date.now()}`,
        title: file.name,
        year: yearLabel || String(new Date().getFullYear()),
        url: uploadedUrl,
        storagePath,
      };
      await updateExamMeta(examId, {
        previousPapers: [...existing.previousPapers, paper],
      });
    },
    [exams, getActiveDb, showToast, updateExamMeta]
  );

  const deleteExam = useCallback(
    async (examId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("exams")
          .delete()
          .eq("id", examId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setExams((prev) => prev.filter((e) => e.id !== examId));
      showToast("Exam removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const saveStudySchedule = useCallback(
    async (input: {
      title: string;
      examId?: string | null;
      examDate: string;
      dailyHours: number;
      blocks: StudyPlanBlock[];
    }) => {
      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("study_schedules")
          .insert({
            user_id: db.userId,
            title: input.title,
            exam_id: input.examId || null,
            exam_date: input.examDate,
            daily_hours: input.dailyHours,
            schedule_items: input.blocks as unknown as Json,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not save study plan", error.message, "danger");
          return;
        }
        if (data) {
          setStudySchedules((prev) => [
            {
              id: data.id,
              title: data.title,
              examId: data.exam_id,
              examDate: data.exam_date,
              dailyHours: Number(data.daily_hours),
              blocks: input.blocks,
              createdAt: data.created_at,
            },
            ...prev,
          ]);
          showToast("Study schedule saved", input.title, "success");
          return;
        }
      }
      setStudySchedules((prev) => [
        {
          id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: input.title,
          examId: input.examId,
          examDate: input.examDate,
          dailyHours: input.dailyHours,
          blocks: input.blocks,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast("Study schedule saved", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const updateStudyScheduleBlocks = useCallback(
    async (scheduleId: string, blocks: StudyPlanBlock[]) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("study_schedules")
          .update({ schedule_items: blocks as unknown as Json })
          .eq("id", scheduleId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }
      setStudySchedules((prev) =>
        prev.map((s) => (s.id === scheduleId ? { ...s, blocks } : s))
      );
    },
    [getActiveDb, showToast]
  );

  const deleteStudySchedule = useCallback(
    async (scheduleId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("study_schedules")
          .delete()
          .eq("id", scheduleId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setStudySchedules((prev) => prev.filter((s) => s.id !== scheduleId));
      showToast("Study schedule deleted", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addEvent = useCallback(
    async (input: {
      title: string;
      date: string;
      startTime?: string;
      endTime?: string;
      time?: string;
      category: UnifiedCalendarCategory;
      location: string;
      recurrence?: RecurrencePattern;
      reminderMinutes?: number;
      notes?: string;
    }) => {
      const startTime = input.startTime || input.time || "09:00";
      const endTime = input.endTime || "10:00";
      const recurrence = input.recurrence ?? "none";
      const reminderMinutes = input.reminderMinutes ?? 30;
      const dateIso = /^\d{4}-\d{2}-\d{2}$/.test(input.date)
        ? input.date
        : new Date().toISOString().slice(0, 10);

      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("calendar_events")
          .insert({
            user_id: db.userId,
            title: input.title,
            event_date: dateIso,
            start_time: startTime,
            end_time: endTime,
            category: input.category,
            location: input.location || null,
            recurrence,
            reminder_minutes: reminderMinutes,
            notes: input.notes || null,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not schedule event", error.message, "danger");
          return;
        }
        if (data) {
          setEvents((prev) => [
            {
              id: data.id,
              title: data.title,
              date: data.event_date,
              startTime: data.start_time,
              endTime: data.end_time,
              time: `${data.start_time} – ${data.end_time}`,
              category: data.category,
              location: data.location || "Campus",
              recurrence: data.recurrence,
              reminderMinutes: data.reminder_minutes,
              notes: data.notes ?? "",
              source: "custom",
            },
            ...prev,
          ]);
          showToast("Event scheduled", input.title, "success");
          return;
        }
      }
      setEvents((prev) => [
        {
          id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: input.title,
          date: dateIso,
          startTime,
          endTime,
          time: `${startTime} – ${endTime}`,
          category: input.category,
          location: input.location || "Campus",
          recurrence,
          reminderMinutes,
          notes: input.notes ?? "",
          source: "custom",
        },
        ...prev,
      ]);
      showToast("Event scheduled", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const updateEvent = useCallback(
    async (
      eventId: string,
      input: {
        title: string;
        date: string;
        startTime: string;
        endTime: string;
        category: UnifiedCalendarCategory;
        location: string;
        recurrence: RecurrencePattern;
        reminderMinutes: number;
        notes?: string;
      }
    ) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("calendar_events")
          .update({
            title: input.title,
            event_date: input.date,
            start_time: input.startTime,
            end_time: input.endTime,
            category: input.category,
            location: input.location || null,
            recurrence: input.recurrence,
            reminder_minutes: input.reminderMinutes,
            notes: input.notes || null,
          })
          .eq("id", eventId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                title: input.title,
                date: input.date,
                startTime: input.startTime,
                endTime: input.endTime,
                time: `${input.startTime} – ${input.endTime}`,
                category: input.category,
                location: input.location || "Campus",
                recurrence: input.recurrence,
                reminderMinutes: input.reminderMinutes,
                notes: input.notes ?? "",
              }
            : ev
        )
      );
      showToast("Event updated", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const deleteEvent = useCallback(
    async (eventId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("calendar_events")
          .delete()
          .eq("id", eventId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      showToast("Event removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addNote = useCallback(
    async (input: { title: string; category: string; excerpt: string }) => {
      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("notes")
          .insert({
            user_id: db.userId,
            title: input.title,
            category: input.category || "General",
            content: input.excerpt || "",
            tags: ["Note"],
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not save note", error.message, "danger");
          return;
        }
        if (data) {
          setNotes((prev) => [
            {
              id: data.id,
              title: data.title,
              category: data.category,
              updatedAt: "Just now",
              excerpt: data.content,
              tags: data.tags,
            },
            ...prev,
          ]);
          showToast("Note saved", input.title, "success");
          return;
        }
      }
      setNotes((prev) => [
        {
          id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: input.title,
          category: input.category || "General",
          updatedAt: "Just now",
          excerpt: input.excerpt || "",
          tags: ["Note"],
        },
        ...prev,
      ]);
      showToast("Note saved", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const updateNote = useCallback(
    async (noteId: string, input: { title: string; excerpt: string }) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("notes")
          .update({ title: input.title, content: input.excerpt })
          .eq("id", noteId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Could not update note", error.message, "danger");
          return;
        }
      }
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? { ...n, title: input.title, excerpt: input.excerpt, updatedAt: "Just now" }
            : n
        )
      );
      showToast("Note updated", input.title, "success");
    },
    [getActiveDb, showToast]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("notes")
          .delete()
          .eq("id", noteId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      showToast("Note deleted", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const uploadDocument = useCallback(
    async (file: File, folder: DocumentItem["folder"], subjectLabel: string) => {
      if (file.size > 15 * 1024 * 1024) {
        showToast("File too large", "Maximum file size is 15 MB.", "danger");
        return;
      }

      let localSaved: Awaited<ReturnType<typeof uploadFileToLocalStore>> | null = null;
      try {
        localSaved = await uploadFileToLocalStore(file);
      } catch (err) {
        showToast(
          "Upload failed",
          err instanceof Error ? err.message : "Could not store uploaded file.",
          "danger"
        );
        return;
      }

      const db = getActiveDb();
      if (db && file.size <= 10 * 1024 * 1024) {
        const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const storagePath = `${db.userId}/${Date.now()}_${safeFileName}`;

        const { error: uploadErr } = await db.supabase.storage
          .from("student-documents")
          .upload(storagePath, file, { upsert: false });

        if (!uploadErr) {
          const res = await fetch("/api/documents", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: file.name,
              folderLabel: folder,
              subjectLabel: subjectLabel || "General",
              storagePath,
              mimeType: localSaved.mimeType,
              sizeBytes: file.size,
            }),
          });

          const body = (await res.json().catch(() => ({}))) as {
            document?: {
              id: string;
              name: string;
              folder_label: DocumentItem["folder"];
              size_bytes: number;
              subject_label: string;
            };
          };

          if (res.ok && body.document) {
            setDocuments((prev) => [
              {
                id: body.document!.id,
                name: body.document!.name,
                folder: body.document!.folder_label,
                size: `${Math.max(1, Math.round(body.document!.size_bytes / 1024))} KB`,
                updatedAt: "Just now",
                subject: body.document!.subject_label,
                storagePath,
                mimeType: localSaved!.mimeType,
                previewUrl: localSaved!.url,
              },
              ...prev,
            ]);
            showToast("Document uploaded", file.name, "success");
            return;
          }
          await db.supabase.storage.from("student-documents").remove([storagePath]);
        }
      }

      setDocuments((prev) => [
        {
          id: `doc-${Date.now()}`,
          name: file.name,
          folder,
          size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
          updatedAt: "Just now",
          subject: subjectLabel || "General",
          mimeType: localSaved.mimeType,
          previewUrl: localSaved.url,
        },
        ...prev,
      ]);
      showToast("Document uploaded", file.name, "success");
    },
    [getActiveDb, showToast]
  );

  const deleteDocument = useCallback(
    async (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      const db = getActiveDb();
      if (db && target?.storagePath) {
        await db.supabase
          .from("documents")
          .delete()
          .eq("id", docId)
          .eq("user_id", db.userId);
        await db.supabase.storage.from("student-documents").remove([target.storagePath]);
      }
      if (target?.previewUrl?.startsWith("/api/files/")) {
        const storedName = target.previewUrl.split("/api/files/")[1]?.split("?")[0];
        if (storedName) {
          await fetch(`/api/files/${storedName}`, { method: "DELETE" }).catch(() => {});
        }
      }
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      showToast("Document deleted", undefined, "info");
    },
    [documents, getActiveDb, showToast]
  );

  const addFlashcardDeck = useCallback(
    (input: { title: string; subject: string; front: string; back: string }) => {
      setFlashcardDecks((prev) => [
        ...prev,
        {
          id: `deck-${Date.now()}`,
          title: input.title,
          subject: input.subject || "General",
          cards: [
            {
              id: `fc-${Date.now()}`,
              front: input.front,
              back: input.back,
              mastery: "learning",
            },
          ],
        },
      ]);
      showToast("Flashcard deck created", input.title, "success");
    },
    [showToast]
  );

  const addProject = useCallback(
    async (input: {
      name: string;
      description: string;
      stack: string[];
      websiteUrl?: string;
      githubUrl?: string;
      coverImageUrl?: string;
      screenshots?: string[];
      files?: ProjectItem["files"];
    }) => {
      const stack = input.stack.length > 0 ? input.stack : ["TypeScript"];
      const db = getActiveDb();
      let created: ProjectItem | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("projects")
          .insert({
            user_id: db.userId,
            name: input.name,
            description: input.description || "Student build project",
            stack,
            progress: 0,
            status: "Active",
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not create project", error.message, "danger");
          return;
        }
        if (data) {
          created = {
            id: data.id,
            name: data.name,
            description: data.description,
            stack: data.stack,
            progress: data.progress,
            status: data.status,
            websiteUrl: input.websiteUrl,
            githubUrl: input.githubUrl,
            coverImageUrl: input.coverImageUrl,
            screenshots: input.screenshots,
            files: input.files,
          };
        }
      }
      setProjects((prev) => [
        created ?? {
          id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: input.name,
          description: input.description || "Student build project",
          stack,
          progress: 0,
          status: "Active",
          websiteUrl: input.websiteUrl,
          githubUrl: input.githubUrl,
          coverImageUrl: input.coverImageUrl,
          screenshots: input.screenshots,
          files: input.files,
        },
        ...prev,
      ]);
      showToast("Project added", input.name, "success");
    },
    [getActiveDb, showToast]
  );

  const updateProjectProgress = useCallback(
    async (projectId: string, progress: number) => {
      const clamped = Math.max(0, Math.min(100, progress));
      const status: ProjectItem["status"] = clamped >= 100 ? "Completed" : "Active";

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("projects")
          .update({ progress: clamped, status })
          .eq("id", projectId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }

      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, progress: clamped, status } : p))
      );
    },
    [getActiveDb, showToast]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("projects")
          .delete()
          .eq("id", projectId)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      showToast("Project deleted", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addInternship = useCallback(
    async (input: {
      role: string;
      company: string;
      location: string;
      stipend: string;
      deadline: string;
    }) => {
      const db = getActiveDb();
      if (db) {
        const { data, error } = await db.supabase
          .from("internships")
          .insert({
            user_id: db.userId,
            role: input.role,
            company: input.company,
            location: input.location || "Remote",
            stipend: input.stipend || "Unlisted",
            deadline_label: input.deadline || "Open",
            status: "Saved",
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add internship", error.message, "danger");
          return;
        }
        if (data) {
          setInternships((prev) => [
            {
              id: data.id,
              role: data.role,
              company: data.company,
              location: data.location,
              stipend: data.stipend,
              deadline: data.deadline_label,
              status: data.status,
              logoMark: data.company.slice(0, 1).toUpperCase(),
            },
            ...prev,
          ]);
          showToast("Internship added", input.role, "success");
          return;
        }
      }
      setInternships((prev) => [
        {
          id: `int-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: input.role,
          company: input.company,
          location: input.location || "Remote",
          stipend: input.stipend || "Unlisted",
          deadline: input.deadline || "Open",
          status: "Saved",
          logoMark: input.company.slice(0, 1).toUpperCase(),
        },
        ...prev,
      ]);
      showToast("Internship added", input.role, "success");
    },
    [getActiveDb, showToast]
  );

  const updateInternshipStatus = useCallback(
    async (id: string, status: InternshipItem["status"]) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("internships")
          .update({ status })
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }
      setInternships((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
      showToast("Application status updated", `Moved to ${status}`, "info");
    },
    [getActiveDb, showToast]
  );

  const deleteInternship = useCallback(
    async (id: string) => {
      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("internships")
          .delete()
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Delete failed", error.message, "danger");
          return;
        }
      }
      setInternships((prev) => prev.filter((item) => item.id !== id));
      showToast("Internship removed", undefined, "info");
    },
    [getActiveDb, showToast]
  );

  const addHackathon = useCallback(
    async (input: {
      name: string;
      organizer: string;
      mode: HackathonItem["mode"];
      deadline: string;
      prizePool: string;
      description?: string;
      certificateType?: HackathonItem["certificateType"];
      certificateUrl?: string;
      certificateName?: string;
      imageUrl?: string;
    }) => {
      const db = getActiveDb();
      let created: HackathonItem | null = null;
      if (db) {
        const { data, error } = await db.supabase
          .from("hackathons")
          .insert({
            user_id: db.userId,
            name: input.name,
            organizer: input.organizer || "Organizer",
            mode: input.mode,
            deadline_label: input.deadline || "Upcoming",
            prize_pool: input.prizePool || "TBD",
            saved: true,
          })
          .select("*")
          .single();
        if (error && !isMissingTableError(error)) {
          showToast("Could not add hackathon", error.message, "danger");
          return;
        }
        if (data) {
          created = {
            id: data.id,
            name: data.name,
            organizer: data.organizer,
            mode: data.mode,
            deadline: data.deadline_label,
            prizePool: data.prize_pool,
            saved: data.saved,
            description: input.description,
            certificateType: input.certificateType,
            certificateUrl: input.certificateUrl,
            certificateName: input.certificateName,
            imageUrl: input.imageUrl,
          };
        }
      }
      setHackathons((prev) => [
        created ?? {
          id: `hack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: input.name,
          organizer: input.organizer || "Organizer",
          mode: input.mode,
          deadline: input.deadline || "Upcoming",
          prizePool: input.prizePool || "TBD",
          saved: true,
          description: input.description,
          certificateType: input.certificateType,
          certificateUrl: input.certificateUrl,
          certificateName: input.certificateName,
          imageUrl: input.imageUrl,
        },
        ...prev,
      ]);
      showToast("Hackathon added", input.name, "success");
    },
    [getActiveDb, showToast]
  );

  const toggleHackathonSaved = useCallback(
    async (id: string) => {
      const current = hackathons.find((h) => h.id === id);
      if (!current) return;
      const nextSaved = !current.saved;

      const db = getActiveDb();
      if (db) {
        const { error } = await db.supabase
          .from("hackathons")
          .update({ saved: nextSaved })
          .eq("id", id)
          .eq("user_id", db.userId);
        if (error && !isMissingTableError(error)) {
          showToast("Update failed", error.message, "danger");
          return;
        }
      }
      setHackathons((prev) => prev.map((h) => (h.id === id ? { ...h, saved: nextSaved } : h)));
    },
    [getActiveDb, hackathons, showToast]
  );

  const addDsaProblem = useCallback(
    (input: {
      title: string;
      topic: string;
      difficulty: DsaProblemItem["difficulty"];
      platform: string;
    }) => {
      setDsaProblems((prev) => [
        {
          id: `dsa-${Date.now()}`,
          title: input.title,
          topic: input.topic || "Algorithms",
          difficulty: input.difficulty,
          platform: input.platform || "LeetCode",
          solved: false,
        },
        ...prev,
      ]);
      showToast("DSA problem added", input.title, "success");
    },
    [showToast]
  );

  const toggleDsaSolved = useCallback((id: string) => {
    setDsaProblems((prev) => prev.map((p) => (p.id === id ? { ...p, solved: !p.solved } : p)));
  }, []);

  const addResumeVersion = useCallback(
    (input: { name: string; targetRole: string }) => {
      setResumes((prev) => [
        {
          id: `res-${Date.now()}`,
          name: input.name,
          targetRole: input.targetRole,
          updatedAt: "Just now",
          atsScore: 0,
          sectionsComplete: ["Draft"],
        },
        ...prev,
      ]);
      showToast("Resume entry created", input.name, "success");
    },
    [showToast]
  );

  const addRoadmap = useCallback(
    (input: { title: string; track: string; firstMilestone: string }) => {
      setRoadmaps((prev) => [
        ...prev,
        {
          id: `rm-${Date.now()}`,
          title: input.title,
          track: input.track || "Custom Track",
          milestones: [
            {
              id: `m-${Date.now()}`,
              label: input.firstMilestone || "Initial milestone",
              done: false,
            },
          ],
        },
      ]);
      showToast("Roadmap created", input.title, "success");
    },
    [showToast]
  );

  const toggleRoadmapMilestone = useCallback((roadmapId: string, milestoneId: string) => {
    setRoadmaps((prev) =>
      prev.map((rm) =>
        rm.id === roadmapId
          ? {
              ...rm,
              milestones: rm.milestones.map((m) =>
                m.id === milestoneId ? { ...m, done: !m.done } : m
              ),
            }
          : rm
      )
    );
  }, []);

  const addGoalHabit = useCallback(
    (input: { title: string; kind: GoalHabitItem["kind"]; targetLabel: string }) => {
      setGoalsHabits((prev) => [
        {
          id: `gh-${Date.now()}`,
          title: input.title,
          kind: input.kind,
          targetLabel: input.targetLabel || "Daily consistency",
          progress: 0,
          streakDays: 0,
          checkedToday: false,
        },
        ...prev,
      ]);
      showToast("Goal added", input.title, "success");
    },
    [showToast]
  );

  const toggleHabitToday = useCallback((id: string) => {
    setGoalsHabits((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              checkedToday: !g.checkedToday,
              streakDays: g.checkedToday ? Math.max(0, g.streakDays - 1) : g.streakDays + 1,
            }
          : g
      )
    );
  }, []);

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (id.startsWith("deadline-")) return;
      const db = getActiveDb();
      if (db) {
        await db.supabase
          .from("notifications")
          .update({ read: true })
          .eq("id", id)
          .eq("user_id", db.userId);
      }
      setDbNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [getActiveDb]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const db = getActiveDb();
    if (db) {
      await db.supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", db.userId)
        .eq("read", false);
    }
    setDbNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast("All notifications marked as read", undefined, "info");
  }, [getActiveDb, showToast]);

  const deleteNotification = useCallback(
    async (id: string) => {
      if (id.startsWith("deadline-")) return;
      const db = getActiveDb();
      if (db) {
        await db.supabase
          .from("notifications")
          .delete()
          .eq("id", id)
          .eq("user_id", db.userId);
      }
      setDbNotifications((prev) => prev.filter((n) => n.id !== id));
    },
    [getActiveDb]
  );

  const logFocusSession = useCallback(
    (minutes: number) => {
      const addedHours = Number((minutes / 60).toFixed(1));
      setFocusSessionsCompleted((c) => c + 1);
      setWeeklyProductivity((prev) =>
        prev.map((pt, idx) =>
          idx === prev.length - 1
            ? {
                ...pt,
                hours: Number((pt.hours + addedHours).toFixed(1)),
                focusSessions: pt.focusSessions + 1,
              }
            : pt
        )
      );
      showToast("Focus session logged", `+${minutes} minutes added to today's study log.`, "success");
    },
    [showToast]
  );

  const updateAttendanceTarget = useCallback(
    async (target: number) => {
      const clamped = Math.max(50, Math.min(95, target));
      const db = getActiveDb();
      if (db) {
        await db.supabase
          .from("user_settings")
          .upsert({ user_id: db.userId, attendance_target: clamped }, { onConflict: "user_id" });
        await db.supabase
          .from("academic_profiles")
          .upsert({ user_id: db.userId, attendance_target: clamped }, { onConflict: "user_id" });
      }
      setProfile((p) => ({ ...p, attendanceTarget: clamped }));
      showToast("Attendance target saved", `Updated target threshold to ${clamped}%`, "success");
    },
    [getActiveDb, showToast]
  );

  const updateProfileSettings = useCallback(
    async (input: {
      fullName: string;
      college: string;
      degree: string;
      department: string;
      academicYear: string;
      semesterName: string;
      attendanceTarget: number;
    }) => {
      const clamped = Math.max(50, Math.min(95, input.attendanceTarget));
      const db = getActiveDb();
      if (db) {
        const { error: pErr } = await db.supabase
          .from("profiles")
          .update({ full_name: input.fullName })
          .eq("id", db.userId);
        if (pErr && !isMissingTableError(pErr)) {
          showToast("Profile save failed", pErr.message, "danger");
          return;
        }
        await db.supabase.from("academic_profiles").upsert(
          {
            user_id: db.userId,
            college: input.college || null,
            degree: input.degree || null,
            department: input.department || null,
            academic_year: input.academicYear || null,
            current_semester_name: input.semesterName || null,
            attendance_target: clamped,
          },
          { onConflict: "user_id" }
        );
        await db.supabase
          .from("user_settings")
          .upsert({ user_id: db.userId, attendance_target: clamped }, { onConflict: "user_id" });
      }

      const firstName = input.fullName.trim().split(/\s+/)[0] || "Student";
      setProfile((p) => ({
        ...p,
        name: input.fullName,
        firstName,
        program: [input.degree, input.academicYear].filter(Boolean).join(" · ") || p.program,
        semester: input.semesterName || p.semester,
        university: input.college || p.university,
        attendanceTarget: clamped,
      }));
      setAcademicDetails({
        college: input.college,
        degree: input.degree,
        department: input.department,
        academicYear: input.academicYear,
        semesterName: input.semesterName,
      });
      showToast("Settings saved", "Profile and academic preferences updated.", "success");
    },
    [getActiveDb, showToast]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      authMode,
      isAuthenticated,
      userId,
      academicDetails,
      gradingRules,
      updateGradingRules,
      profile,
      activeWorkspaceId,
      setActiveWorkspaceId,
      sidebarCollapsed,
      toggleSidebar,
      mobileNavOpen,
      setMobileNavOpen,
      commandPaletteOpen,
      setCommandPaletteOpen,
      quickAddKind,
      openQuickAdd,
      closeQuickAdd,
      toasts,
      showToast,
      dismissToast,
      signOut,
      subjects,
      addSubject,
      updateSubject,
      deleteSubject,
      addSubjectResource,
      deleteSubjectResource,
      syllabusTopics,
      addSyllabusTopic,
      toggleSyllabusTopic,
      updateSyllabusTopicMeta,
      deleteSyllabusTopic,
      attendanceSessions,
      recordAttendanceSession,
      deleteAttendanceSession,
      markAttendance,
      timetable,
      addTimetableEntry,
      updateTimetableEntry,
      deleteTimetableEntry,
      semesterGrades,
      addSemesterGrade,
      deleteSemesterGrade,
      marks,
      addMark,
      deleteMark,
      tasks,
      addTask,
      updateTask,
      moveTaskBoardStatus,
      toggleTaskStatus,
      deleteTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      assignments,
      addAssignment,
      updateAssignment,
      uploadAssignmentFile,
      toggleAssignmentSubmitted,
      deleteAssignment,
      exams,
      addExam,
      updateExamProgress,
      updateExamMeta,
      uploadExamPaper,
      deleteExam,
      studySchedules,
      saveStudySchedule,
      updateStudyScheduleBlocks,
      deleteStudySchedule,
      events,
      addEvent,
      updateEvent,
      deleteEvent,
      notes,
      addNote,
      updateNote,
      deleteNote,
      documents,
      uploadDocument,
      deleteDocument,
      flashcardDecks,
      addFlashcardDeck,
      projects,
      addProject,
      updateProjectProgress,
      deleteProject,
      internships,
      addInternship,
      updateInternshipStatus,
      deleteInternship,
      hackathons,
      addHackathon,
      toggleHackathonSaved,
      dsaProblems,
      addDsaProblem,
      toggleDsaSolved,
      resumes,
      addResumeVersion,
      roadmaps,
      addRoadmap,
      toggleRoadmapMilestone,
      goalsHabits,
      addGoalHabit,
      toggleHabitToday,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      weeklyProductivity,
      focusSessionsCompleted,
      logFocusSession,
      updateAttendanceTarget,
      updateProfileSettings,
    }),
    [
      authMode,
      isAuthenticated,
      userId,
      academicDetails,
      gradingRules,
      updateGradingRules,
      profile,
      activeWorkspaceId,
      sidebarCollapsed,
      toggleSidebar,
      mobileNavOpen,
      commandPaletteOpen,
      quickAddKind,
      openQuickAdd,
      closeQuickAdd,
      toasts,
      showToast,
      dismissToast,
      signOut,
      subjects,
      addSubject,
      updateSubject,
      deleteSubject,
      addSubjectResource,
      deleteSubjectResource,
      syllabusTopics,
      addSyllabusTopic,
      toggleSyllabusTopic,
      updateSyllabusTopicMeta,
      deleteSyllabusTopic,
      attendanceSessions,
      recordAttendanceSession,
      deleteAttendanceSession,
      markAttendance,
      timetable,
      addTimetableEntry,
      updateTimetableEntry,
      deleteTimetableEntry,
      semesterGrades,
      addSemesterGrade,
      deleteSemesterGrade,
      marks,
      addMark,
      deleteMark,
      tasks,
      addTask,
      updateTask,
      moveTaskBoardStatus,
      toggleTaskStatus,
      deleteTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      assignments,
      addAssignment,
      updateAssignment,
      uploadAssignmentFile,
      toggleAssignmentSubmitted,
      deleteAssignment,
      exams,
      addExam,
      updateExamProgress,
      updateExamMeta,
      uploadExamPaper,
      deleteExam,
      studySchedules,
      saveStudySchedule,
      updateStudyScheduleBlocks,
      deleteStudySchedule,
      events,
      addEvent,
      updateEvent,
      deleteEvent,
      notes,
      addNote,
      updateNote,
      deleteNote,
      documents,
      uploadDocument,
      deleteDocument,
      flashcardDecks,
      addFlashcardDeck,
      projects,
      addProject,
      updateProjectProgress,
      deleteProject,
      internships,
      addInternship,
      updateInternshipStatus,
      deleteInternship,
      hackathons,
      addHackathon,
      toggleHackathonSaved,
      dsaProblems,
      addDsaProblem,
      toggleDsaSolved,
      resumes,
      addResumeVersion,
      roadmaps,
      addRoadmap,
      toggleRoadmapMilestone,
      goalsHabits,
      addGoalHabit,
      toggleHabitToday,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      weeklyProductivity,
      focusSessionsCompleted,
      logFocusSession,
      updateAttendanceTarget,
      updateProfileSettings,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return ctx;
}
