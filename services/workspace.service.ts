import { siteConfig } from "@/configuration/site";
import {
  DEFAULT_EMPTY_PROFILE,
  DEFAULT_WORKSPACES,
  EMPTY_WEEKLY_PRODUCTIVITY,
  INITIAL_WORKSPACE_MODULES,
} from "@/lib/constants";
import type { WorkspaceFoundationInfo, WorkspaceModuleDescriptor } from "@/types";

export function getWorkspaceFoundationInfo(): WorkspaceFoundationInfo {
  return {
    appName: siteConfig.name,
    tagline: siteConfig.tagline,
    environment: process.env.NODE_ENV ?? "development",
    phaseLabel: siteConfig.phase,
  };
}

export function getInitialModuleSlots(): readonly WorkspaceModuleDescriptor[] {
  return INITIAL_WORKSPACE_MODULES;
}

/**
 * Clean empty workspace snapshot — users populate all records after signing in.
 */
export function getEmptyWorkspaceSnapshot() {
  return {
    profile: DEFAULT_EMPTY_PROFILE,
    workspaces: DEFAULT_WORKSPACES,
    subjects: [],
    attendanceSessions: [],
    timetable: [],
    marks: [],
    syllabusTopics: [],
    gradingRules: { scale: "10-point" as const, passingPercentage: 40 },
    tasks: [],
    assignments: [],
    exams: [],
    notes: [],
    documents: [],
    flashcardDecks: [],
    projects: [],
    internships: [],
    hackathons: [],
    dsaProblems: [],
    resumes: [],
    roadmaps: [],
    goalsHabits: [],
    notifications: [],
    events: [],
    studySchedules: [],
    weeklyProductivity: EMPTY_WEEKLY_PRODUCTIVITY,
    semesterGrades: [],
  };
}
