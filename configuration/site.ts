import { APP_IDENTITY } from "@/lib/constants";

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || APP_IDENTITY.name,
  tagline: APP_IDENTITY.tagline,
  description:
    "StudentOS is an intelligent student productivity operating system combining academics, attendance, assignments, exam prep, AI studying, projects, and internships.",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  phase: "Phase 2 — UI/UX",
  version: "0.2.0",
} as const;

export type SiteConfig = typeof siteConfig;
