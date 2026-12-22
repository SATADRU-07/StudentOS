import type {
  DailyStudyPoint,
  StudentProfile,
  WorkspaceModuleDescriptor,
  WorkspaceOption,
} from "@/types";

export const APP_IDENTITY = {
  name: "StudentOS",
  tagline: "Your college. One workspace.",
  phase: "Workspace",
  version: "1.0.0",
} as const;

export const DEFAULT_WORKSPACES: WorkspaceOption[] = [
  {
    id: "college",
    name: "College Workspace",
    subtitle: "Academics & Productivity",
    semesterTag: "Current Term",
  },
  {
    id: "career-prep",
    name: "Career & Internships",
    subtitle: "Projects, DSA & Roles",
    semesterTag: "Active Track",
  },
];

export const DEFAULT_EMPTY_PROFILE: StudentProfile = {
  name: "Student",
  firstName: "there",
  program: "Personalize in Onboarding",
  semester: "Current Semester",
  email: "Sign in to sync your account",
  initials: "SO",
  university: "",
  attendanceTarget: 75,
};

export const EMPTY_WEEKLY_PRODUCTIVITY: DailyStudyPoint[] = [
  { day: "Mon", dateLabel: "Monday", hours: 0, focusSessions: 0 },
  { day: "Tue", dateLabel: "Tuesday", hours: 0, focusSessions: 0 },
  { day: "Wed", dateLabel: "Wednesday", hours: 0, focusSessions: 0 },
  { day: "Thu", dateLabel: "Thursday", hours: 0, focusSessions: 0 },
  { day: "Fri", dateLabel: "Friday", hours: 0, focusSessions: 0 },
  { day: "Sat", dateLabel: "Saturday", hours: 0, focusSessions: 0 },
  { day: "Sun", dateLabel: "Sunday", hours: 0, focusSessions: 0 },
];

export const INITIAL_WORKSPACE_MODULES: readonly WorkspaceModuleDescriptor[] = [
  {
    id: "academics",
    title: "Academics & Attendance",
    summary: "Track enrolled courses, class schedules, and attendance thresholds.",
    emptyTitle: "No courses configured yet",
    emptyDescription: "Add your subjects to begin tracking attendance.",
    accent: "purple",
    status: "active",
  },
  {
    id: "assignments",
    title: "Assignments & Exams",
    summary: "Manage submissions, deadlines, and exam preparation timelines.",
    emptyTitle: "No active deadlines",
    emptyDescription: "Your upcoming coursework and exam countdowns will appear here.",
    accent: "cyan",
    status: "active",
  },
  {
    id: "ai-study",
    title: "Study Space & Notes",
    summary: "Organize lecture notes, flashcards, documents, and focus timers.",
    emptyTitle: "Notes workspace empty",
    emptyDescription: "Create notes or upload course PDFs to organize your study space.",
    accent: "purple",
    status: "active",
  },
  {
    id: "career",
    title: "Projects & Internships",
    summary: "Organize builds, technical portfolios, and internship applications.",
    emptyTitle: "No projects linked",
    emptyDescription: "Add projects, hackathons, and internship applications to track progress.",
    accent: "cyan",
    status: "active",
  },
] as const;
