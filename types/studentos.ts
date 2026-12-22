export type NavGroupKey =
  | "OVERVIEW"
  | "ACADEMICS"
  | "STUDY SPACE"
  | "PRODUCTIVITY"
  | "CAREER & DEVELOPMENT"
  | "PERSONAL";

export type QuickAddKind = "task" | "assignment" | "note" | "event" | "project";

export type ToastVariant = "success" | "info" | "warning" | "danger";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface StudentProfile {
  name: string;
  firstName: string;
  program: string;
  semester: string;
  email: string;
  initials: string;
  university: string;
  attendanceTarget: number;
}

export interface WorkspaceOption {
  id: string;
  name: string;
  subtitle: string;
  semesterTag: string;
}

export type SubjectType = "Theory" | "Practical" | "Both";

export interface SubjectResource {
  id: string;
  title: string;
  url: string;
  kind: "Textbook" | "Slides" | "Lab" | "Video" | "Reference";
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  faculty: string;
  credits: number;
  room: string;
  subjectType: SubjectType;
  semesterName: string;
  attended: number;
  total: number;
  syllabusProgress: number;
  accent: "purple" | "cyan";
  resources: SubjectResource[];
}

export type AttendanceStatus = "present" | "absent" | "on_duty";

export interface AttendanceSessionItem {
  id: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  sessionDate: string;
  status: AttendanceStatus;
  lectureTopic: string;
}

export interface TimetableSession {
  id: string;
  day: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";
  subjectId: string;
  subjectName: string;
  code: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  room: string;
  faculty: string;
  type: "Lecture" | "Lab" | "Tutorial";
  isNow?: boolean;
}

export type GradingScale = "10-point" | "4-point" | "percentage";

export type MarkCategory =
  | "IA Internal"
  | "IA 1"
  | "IA 2"
  | "End Semester"
  | "Internal Exam"
  | "Assignment"
  | "Practical"
  | "Final Exam";

export interface MarkItem {
  id: string;
  subjectId: string;
  subjectName: string;
  assessmentName: string;
  category: MarkCategory;
  score: number;
  maxScore: number;
  weight: number;
  semesterName: string;
  recordedAt: string;
}

export type TopicStatus = "Not Started" | "Learning" | "Revised" | "Completed";

export type TopicDifficulty = "Easy" | "Medium" | "Hard";

export interface SyllabusTopicItem {
  id: string;
  subjectId: string;
  title: string;
  unitNumber: number;
  completed: boolean;
  topicStatus: TopicStatus;
  difficulty: TopicDifficulty;
  isWeak: boolean;
  importantQuestions: string[];
}

export type TaskBoardStatus = "todo" | "in_progress" | "completed";

export type RecurrencePattern = "none" | "daily" | "weekly" | "monthly";

export interface SubtaskItem {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  course: string;
  category: string;
  dueLabel: string;
  dueDateIso: string | null;
  priority: "Low" | "Medium" | "High";
  status: "pending" | "completed" | "overdue";
  boardStatus: TaskBoardStatus;
  estimatedMinutes: number;
  recurrence: RecurrencePattern;
  subtasks: SubtaskItem[];
}

export type AssignmentPriority = "Low" | "Medium" | "High" | "Urgent";

export type AssignmentStatus = "Not Started" | "In Progress" | "Completed";

export interface AssignmentAttachment {
  id: string;
  name: string;
  url: string;
  kind: "link" | "file";
  storagePath?: string;
}

export interface SubmissionHistoryEntry {
  id: string;
  status: AssignmentStatus;
  note: string;
  timestamp: string;
}

export interface AssignmentItem {
  id: string;
  subjectId?: string | null;
  title: string;
  subject: string;
  description: string;
  instructions: string;
  dueDate: string;
  dueDateIso: string | null;
  weight: string;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  progress: number;
  attachments: AssignmentAttachment[];
  submissionHistory: SubmissionHistoryEntry[];
}

export interface MockTestEntry {
  id: string;
  title: string;
  score: number;
  maxScore: number;
  date: string;
}

export interface PreviousPaperItem {
  id: string;
  title: string;
  year: string;
  url: string;
  storagePath?: string;
}

export interface ExamItem {
  id: string;
  subjectId?: string | null;
  subject: string;
  code: string;
  examDateIso: string;
  dateLabel: string;
  daysLeft: number;
  progress: number;
  room: string;
  accent: "purple" | "cyan";
  syllabusNotes: string;
  importantQuestions: string[];
  previousPapers: PreviousPaperItem[];
  mockTests: MockTestEntry[];
  revisionDates: string[];
}

export interface StudyPlanBlock {
  id: string;
  date: string;
  subjectName: string;
  topicTitle: string;
  durationMinutes: number;
  priority: "Low" | "Medium" | "High";
  completed: boolean;
}

export interface StudyScheduleItem {
  id: string;
  title: string;
  examId?: string | null;
  examDate: string;
  dailyHours: number;
  blocks: StudyPlanBlock[];
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  excerpt: string;
  tags: string[];
}

export interface DocumentItem {
  id: string;
  name: string;
  folder: "Syllabi" | "Lab Manuals" | "Notes PDF" | "Certificates";
  size: string;
  updatedAt: string;
  subject: string;
  storagePath?: string;
  mimeType?: string;
  extractedText?: string;
  previewUrl?: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  mastery: "learning" | "review" | "mastered";
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subject: string;
  cards: FlashcardItem[];
}

export interface ProjectAttachment {
  id: string;
  name: string;
  kind: "pdf" | "image" | "file";
  dataUrl: string;
  addedAt: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  stack: string[];
  progress: number;
  status: "Active" | "Completed" | "Planning";
  repoLabel?: string;
  websiteUrl?: string;
  githubUrl?: string;
  coverImageUrl?: string;
  screenshots?: string[];
  files?: ProjectAttachment[];
}

export interface InternshipItem {
  id: string;
  role: string;
  company: string;
  location: string;
  stipend: string;
  deadline: string;
  status: "Saved" | "Applied" | "Interviewing";
  logoMark: string;
}

export interface HackathonItem {
  id: string;
  name: string;
  organizer: string;
  mode: "Offline" | "Online" | "Hybrid";
  deadline: string;
  prizePool: string;
  saved: boolean;
  description?: string;
  certificateType?: "Participation" | "Winner" | "Finalist" | "None";
  certificateUrl?: string;
  certificateName?: string;
  imageUrl?: string;
}

export interface DsaProblemItem {
  id: string;
  title: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  platform: string;
  solved: boolean;
}

export interface ResumeVersion {
  id: string;
  name: string;
  targetRole: string;
  updatedAt: string;
  atsScore: number;
  sectionsComplete: string[];
}

export interface SkillMilestone {
  id: string;
  label: string;
  done: boolean;
}

export interface SkillRoadmap {
  id: string;
  title: string;
  track: string;
  milestones: SkillMilestone[];
}

export interface GoalHabitItem {
  id: string;
  title: string;
  kind: "goal" | "habit";
  targetLabel: string;
  progress: number;
  streakDays: number;
  checkedToday: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: "Academic" | "Career" | "System";
  timestamp: string;
  read: boolean;
}

export type UnifiedCalendarCategory =
  | "Class"
  | "Assignment"
  | "Exam"
  | "Task"
  | "Study Session"
  | "Project"
  | "Personal";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  time: string;
  category: UnifiedCalendarCategory;
  location: string;
  recurrence: RecurrencePattern;
  reminderMinutes: number;
  notes?: string;
  source?: "custom" | "timetable" | "assignment" | "exam" | "task" | "planner" | "project";
}

export interface DailyStudyPoint {
  day: string;
  dateLabel: string;
  hours: number;
  focusSessions: number;
}

export interface SemesterGrade {
  id?: string;
  semester: string;
  sgpa: number;
  credits: number;
  standing: string;
}

export interface AiBriefingData {
  title: string;
  badgeLabel: string;
  bullets: string[];
  disclaimer: string;
}
