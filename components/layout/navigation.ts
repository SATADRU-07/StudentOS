import type { LucideIcon } from "lucide-react";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Code2,
  Compass,
  FileText,
  FolderKanban,
  FolderOpen,
  GraduationCap,
  Home,
  Layers,
  NotebookPen,
  Settings,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Clock,
} from "lucide-react";
import type { NavGroupKey } from "@/types";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  group: NavGroupKey;
  icon: LucideIcon;
  description: string;
  badgeKey?: "notifications";
}

export const NAV_GROUPS: readonly NavGroupKey[] = [
  "OVERVIEW",
  "ACADEMICS",
  "STUDY SPACE",
  "CAREER & DEVELOPMENT",
  "PERSONAL",
] as const;

export const NAV_ITEMS: readonly NavItem[] = [
  // OVERVIEW
  {
    id: "dashboard",
    label: "Dashboard",
    href: "/",
    group: "OVERVIEW",
    icon: Home,
    description: "Unified academic, study, task, and career command center.",
  },
  {
    id: "calendar",
    label: "Calendar",
    href: "/calendar",
    group: "OVERVIEW",
    icon: Calendar,
    description: "Classes, deadlines, exams, and personal milestones.",
  },
  {
    id: "notifications",
    label: "Notifications",
    href: "/notifications",
    group: "OVERVIEW",
    icon: Bell,
    description: "Academic alerts, career deadlines, and system updates.",
    badgeKey: "notifications",
  },

  // ACADEMICS
  {
    id: "subjects",
    label: "My Subjects",
    href: "/subjects",
    group: "ACADEMICS",
    icon: BookOpen,
    description: "Enrolled courses, faculty details, credits, and syllabus progress.",
  },
  {
    id: "attendance",
    label: "Attendance",
    href: "/attendance",
    group: "ACADEMICS",
    icon: ClipboardCheck,
    description: "Track attended classes and safe bunk margins against your target.",
  },
  {
    id: "timetable",
    label: "Timetable",
    href: "/timetable",
    group: "ACADEMICS",
    icon: Clock,
    description: "Weekly class schedule across lectures, labs, and tutorials.",
  },
  {
    id: "performance",
    label: "Academic Performance",
    href: "/performance",
    group: "ACADEMICS",
    icon: BarChart3,
    description: "Semester SGPA trends, credit breakdown, and academic standing.",
  },
  {
    id: "assignments",
    label: "Assignments",
    href: "/assignments",
    group: "ACADEMICS",
    icon: FileText,
    description: "Coursework deadlines, submission progress, and weightage.",
  },
  {
    id: "examinations",
    label: "Examinations",
    href: "/examinations",
    group: "ACADEMICS",
    icon: GraduationCap,
    description: "Exam countdowns, hall schedules, and revision readiness.",
  },

  // STUDY SPACE
  {
    id: "ai-study-hub",
    label: "AI Study Hub",
    href: "/ai-study-hub",
    group: "STUDY SPACE",
    icon: Brain,
    description: "Generate structured study guides, summaries, and practice checks.",
  },
  {
    id: "notes",
    label: "My Notes",
    href: "/notes",
    group: "STUDY SPACE",
    icon: NotebookPen,
    description: "Organize subject notes, key formulas, and lecture takeaways.",
  },
  {
    id: "documents",
    label: "Documents",
    href: "/documents",
    group: "STUDY SPACE",
    icon: FolderOpen,
    description: "Syllabi, lab manuals, cheat sheets, and academic PDFs.",
  },
  {
    id: "flashcards",
    label: "Flashcards",
    href: "/flashcards",
    group: "STUDY SPACE",
    icon: Layers,
    description: "Active recall decks with spaced-repetition mastery tracking.",
  },
  {
    id: "focus-mode",
    label: "Focus Mode",
    href: "/focus-mode",
    group: "STUDY SPACE",
    icon: Timer,
    description: "Distraction-free Pomodoro timer synced with study metrics.",
  },

  // CAREER & DEVELOPMENT
  {
    id: "projects",
    label: "My Projects",
    href: "/projects",
    group: "CAREER & DEVELOPMENT",
    icon: FolderKanban,
    description: "Track engineering builds, tech stacks, and completion milestones.",
  },
  {
    id: "internships",
    label: "Internships",
    href: "/internships",
    group: "CAREER & DEVELOPMENT",
    icon: Briefcase,
    description: "Manage saved roles, applications, and interview stages.",
  },
  {
    id: "hackathons",
    label: "Hackathons",
    href: "/hackathons",
    group: "CAREER & DEVELOPMENT",
    icon: Trophy,
    description: "Discover and bookmark upcoming collegiate and global hackathons.",
  },
  {
    id: "dsa-tracker",
    label: "DSA Tracker",
    href: "/dsa-tracker",
    group: "CAREER & DEVELOPMENT",
    icon: Code2,
    description: "Track algorithm patterns, difficulty splits, and solved problems.",
  },
  {
    id: "resume",
    label: "Resume Manager",
    href: "/resume",
    group: "CAREER & DEVELOPMENT",
    icon: Award,
    description: "Maintain role-targeted resumes and ATS readiness checks.",
  },

  // PERSONAL
  {
    id: "ai-assistant",
    label: "AI Assistant",
    href: "/ai-assistant",
    group: "PERSONAL",
    icon: Bot,
    description: "Conversational academic planner and study copilot preview.",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    group: "PERSONAL",
    icon: Settings,
    description: "Workspace preferences, attendance targets, and profile settings.",
  },
] as const;

export function getNavItemByPath(pathname: string): NavItem {
  return NAV_ITEMS.find((item) => item.href === pathname) ?? NAV_ITEMS[0];
}
