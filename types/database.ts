export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type TableDef<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<{
        id: string;
        full_name: string | null;
        email: string;
        avatar_url: string | null;
        onboarding_completed: boolean;
        created_at: string;
        updated_at: string;
      }>;
      academic_profiles: TableDef<{
        id: string;
        user_id: string;
        college: string | null;
        degree: string | null;
        department: string | null;
        academic_year: string | null;
        current_semester_name: string | null;
        attendance_target: number;
        created_at: string;
        updated_at: string;
      }>;
      semesters: TableDef<{
        id: string;
        user_id: string;
        name: string;
        start_date: string | null;
        end_date: string | null;
        is_active: boolean;
        sgpa: number | null;
        credits: number;
        created_at: string;
        updated_at: string;
      }>;
      subjects: TableDef<{
        id: string;
        user_id: string;
        semester_id: string | null;
        code: string;
        name: string;
        faculty: string | null;
        credits: number;
        room: string | null;
        subject_type: "Theory" | "Practical" | "Both";
        semester_name: string;
        resources: Json;
        attended_classes: number;
        total_classes: number;
        syllabus_progress: number;
        accent: "purple" | "cyan";
        created_at: string;
        updated_at: string;
      }>;
      attendance_sessions: TableDef<{
        id: string;
        user_id: string;
        subject_id: string;
        session_date: string;
        status: "present" | "absent" | "on_duty" | "cancelled";
        notes: string | null;
        lecture_topic: string | null;
        created_at: string;
        updated_at: string;
      }>;
      timetable_entries: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        subject_name: string;
        code: string;
        day_of_week: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";
        start_time: string;
        end_time: string;
        room: string | null;
        faculty: string | null;
        session_type: "Lecture" | "Lab" | "Tutorial";
        created_at: string;
        updated_at: string;
      }>;
      assignments: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        subject_name: string;
        title: string;
        description: string | null;
        instructions: string | null;
        due_at: string | null;
        due_label: string;
        weight: string;
        priority: "Low" | "Medium" | "High" | "Urgent";
        status: "Not Started" | "In Progress" | "Completed" | "pending" | "submitted" | "overdue";
        progress: number;
        reference_links: Json;
        attachments: Json;
        submission_history: Json;
        created_at: string;
        updated_at: string;
      }>;
      tasks: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        title: string;
        course_label: string;
        category: string;
        due_label: string;
        due_date: string | null;
        due_at: string | null;
        priority: "Low" | "Medium" | "High";
        status: "pending" | "completed" | "overdue";
        board_status: "todo" | "in_progress" | "completed";
        estimated_minutes: number;
        recurrence: "none" | "daily" | "weekly" | "monthly";
        created_at: string;
        updated_at: string;
      }>;
      subtasks: TableDef<{
        id: string;
        user_id: string;
        task_id: string;
        title: string;
        completed: boolean;
        created_at: string;
        updated_at: string;
      }>;
      exams: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        subject_name: string;
        code: string;
        exam_date: string;
        room: string | null;
        progress: number;
        accent: "purple" | "cyan";
        syllabus_notes: string | null;
        important_questions: Json;
        previous_papers: Json;
        mock_tests: Json;
        revision_dates: Json;
        created_at: string;
        updated_at: string;
      }>;
      syllabus_topics: TableDef<{
        id: string;
        user_id: string;
        subject_id: string;
        title: string;
        unit_number: number;
        completed: boolean;
        confidence: number;
        topic_status: "Not Started" | "Learning" | "Revised" | "Completed";
        difficulty: "Easy" | "Medium" | "Hard";
        is_weak: boolean;
        important_questions: string[];
        created_at: string;
        updated_at: string;
      }>;
      marks: TableDef<{
        id: string;
        user_id: string;
        subject_id: string;
        assessment_name: string;
        category: "Internal Exam" | "Assignment" | "Practical" | "Final Exam";
        score: number;
        max_score: number;
        weight: number;
        semester_name: string;
        recorded_at: string;
        created_at: string;
        updated_at: string;
      }>;
      folders: TableDef<{
        id: string;
        user_id: string;
        parent_id: string | null;
        name: string;
        color: string | null;
        created_at: string;
        updated_at: string;
      }>;
      notes: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        folder_id: string | null;
        title: string;
        category: string;
        content: string;
        tags: string[];
        created_at: string;
        updated_at: string;
      }>;
      documents: TableDef<{
        id: string;
        user_id: string;
        subject_id: string | null;
        folder_id: string | null;
        name: string;
        folder_label: "Syllabi" | "Lab Manuals" | "Notes PDF" | "Certificates";
        subject_label: string;
        storage_path: string;
        mime_type: string;
        size_bytes: number;
        created_at: string;
        updated_at: string;
      }>;
      projects: TableDef<{
        id: string;
        user_id: string;
        name: string;
        description: string;
        stack: string[];
        progress: number;
        status: "Active" | "Completed" | "Planning";
        repo_url: string | null;
        created_at: string;
        updated_at: string;
      }>;
      project_milestones: TableDef<{
        id: string;
        user_id: string;
        project_id: string;
        title: string;
        completed: boolean;
        due_date: string | null;
        created_at: string;
        updated_at: string;
      }>;
      internships: TableDef<{
        id: string;
        user_id: string;
        role: string;
        company: string;
        location: string;
        stipend: string;
        deadline_label: string;
        status: "Saved" | "Applied" | "Interviewing";
        apply_url: string | null;
        created_at: string;
        updated_at: string;
      }>;
      hackathons: TableDef<{
        id: string;
        user_id: string;
        name: string;
        organizer: string;
        mode: "Offline" | "Online" | "Hybrid";
        deadline_label: string;
        prize_pool: string;
        saved: boolean;
        registration_url: string | null;
        created_at: string;
        updated_at: string;
      }>;
      notifications: TableDef<{
        id: string;
        user_id: string;
        title: string;
        message: string;
        category: "Academic" | "Career" | "System";
        read: boolean;
        action_href: string | null;
        created_at: string;
        updated_at: string;
      }>;
      user_settings: TableDef<{
        id: string;
        user_id: string;
        attendance_target: number;
        daily_study_goal_hours: number;
        compact_sidebar: boolean;
        email_reminders: boolean;
        active_workspace_name: string;
        grading_scale: "10-point" | "4-point" | "percentage";
        passing_percentage: number;
        created_at: string;
        updated_at: string;
      }>;
      calendar_events: TableDef<{
        id: string;
        user_id: string;
        title: string;
        event_date: string;
        start_time: string;
        end_time: string;
        category: "Class" | "Assignment" | "Exam" | "Task" | "Study Session" | "Project" | "Personal";
        location: string | null;
        recurrence: "none" | "daily" | "weekly" | "monthly";
        reminder_minutes: number;
        notes: string | null;
        created_at: string;
        updated_at: string;
      }>;
      study_schedules: TableDef<{
        id: string;
        user_id: string;
        title: string;
        exam_id: string | null;
        exam_date: string;
        daily_hours: number;
        schedule_items: Json;
        created_at: string;
        updated_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
