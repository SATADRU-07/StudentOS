import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const signUpSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name (at least 2 characters).").max(80),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters.").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const onboardingSubjectSchema = z.object({
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(120),
  credits: z.number().int().min(1).max(12).default(3),
  faculty: z.string().trim().max(80).optional(),
  room: z.string().trim().max(40).optional(),
});

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name.").max(80),
  college: z.string().trim().max(120).optional().default(""),
  degree: z.string().trim().max(80).optional().default(""),
  department: z.string().trim().max(80).optional().default(""),
  academicYear: z.string().trim().max(40).optional().default(""),
  semesterName: z.string().trim().max(60).optional().default(""),
  attendanceTarget: z.number().int().min(50).max(95).default(75),
  subjects: z.array(onboardingSubjectSchema).max(15).optional().default([]),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required.").max(160),
  course: z.string().trim().max(60).default("General"),
  dueLabel: z.string().trim().max(60).default("Soon"),
  priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
});

export const createAssignmentSchema = z.object({
  title: z.string().trim().min(1, "Assignment title is required.").max(160),
  subject: z.string().trim().min(1).max(120).default("General"),
  dueDate: z.string().trim().max(60).default("Upcoming"),
  weight: z.string().trim().max(20).default("10%"),
});

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, "Note title is required.").max(160),
  category: z.string().trim().max(80).default("General"),
  excerpt: z.string().trim().max(10000).default(""),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required.").max(120),
  description: z.string().trim().max(400).default(""),
  stack: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

export const createSubjectSchema = z.object({
  code: z.string().trim().min(1, "Course code is required.").max(20),
  name: z.string().trim().min(1, "Subject name is required.").max(120),
  faculty: z.string().trim().max(80).default(""),
  credits: z.number().int().min(1).max(12).default(3),
  room: z.string().trim().max(40).default(""),
  subjectType: z.enum(["Theory", "Practical", "Both"]).default("Theory"),
  semesterName: z.string().trim().max(60).default("Semester 1"),
  accent: z.enum(["purple", "cyan"]).default("purple"),
});

export const recordAttendanceSchema = z.object({
  subjectId: z.string().min(1),
  status: z.enum(["present", "absent", "on_duty"]),
  sessionDate: z.string().min(4),
  lectureTopic: z.string().trim().max(120).optional().default(""),
});

export const timetableEntrySchema = z.object({
  day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]),
  subjectId: z.string().optional(),
  subjectName: z.string().trim().min(1, "Subject name is required.").max(120),
  code: z.string().trim().max(20).default("COURSE"),
  startTime: z.string().min(1, "Start time is required."),
  endTime: z.string().min(1, "End time is required."),
  room: z.string().trim().max(40).default(""),
  faculty: z.string().trim().max(80).default(""),
  type: z.enum(["Lecture", "Lab", "Tutorial"]).default("Lecture"),
});

export const createMarkSchema = z.object({
  subjectId: z.string().min(1, "Select a subject."),
  assessmentName: z.string().trim().min(1, "Assessment title is required.").max(100),
  category: z.enum(["Internal Exam", "Assignment", "Practical", "Final Exam"]),
  score: z.number().min(0),
  maxScore: z.number().positive(),
  weight: z.number().min(0).max(100).default(0),
  semesterName: z.string().trim().max(60).default("Semester 1"),
});

export const updateGradingRulesSchema = z.object({
  gradingScale: z.enum(["10-point", "4-point", "percentage"]),
  passingPercentage: z.number().int().min(30).max(75),
});

export const updateSettingsSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  college: z.string().trim().max(120).optional().default(""),
  degree: z.string().trim().max(80).optional().default(""),
  department: z.string().trim().max(80).optional().default(""),
  academicYear: z.string().trim().max(40).optional().default(""),
  semesterName: z.string().trim().max(60).optional().default(""),
  attendanceTarget: z.number().int().min(50).max(95),
});
