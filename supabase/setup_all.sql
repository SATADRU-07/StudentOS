-- StudentOS Combined Database Setup Script
-- Run this entire file once in Supabase Dashboard -> SQL Editor -> New query -> Run

-- ============================================================================
-- Migration: 0001_initial_schema.sql
-- ============================================================================
-- StudentOS Phase 3 Migration 0001: Core Schema, Constraints, Indexes, and Auth Triggers

create extension if not exists "pgcrypto";

-- Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text not null,
  avatar_url text,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. academic_profiles
create table if not exists public.academic_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  college text,
  degree text,
  department text,
  academic_year text,
  current_semester_name text,
  attendance_target integer not null default 75 check (attendance_target between 50 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. semesters
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  start_date date,
  end_date date,
  is_active boolean not null default false,
  sgpa numeric(4,2) check (sgpa is null or (sgpa >= 0 and sgpa <= 10)),
  credits integer not null default 0 check (credits >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid references public.semesters(id) on delete set null,
  code text not null check (char_length(trim(code)) > 0),
  name text not null check (char_length(trim(name)) > 0),
  faculty text,
  credits integer not null default 3 check (credits between 0 and 12),
  room text,
  attended_classes integer not null default 0 check (attended_classes >= 0),
  total_classes integer not null default 0 check (total_classes >= attended_classes),
  syllabus_progress integer not null default 0 check (syllabus_progress between 0 and 100),
  accent text not null default 'purple' check (accent in ('purple', 'cyan')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. attendance_sessions
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  session_date date not null default current_date,
  status text not null check (status in ('present', 'absent', 'cancelled')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. timetable_entries
create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_name text not null check (char_length(trim(subject_name)) > 0),
  code text not null default 'COURSE',
  day_of_week text not null check (day_of_week in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat')),
  start_time text not null,
  end_time text not null,
  room text,
  faculty text,
  session_type text not null default 'Lecture' check (session_type in ('Lecture', 'Lab', 'Tutorial')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_name text not null,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  due_at timestamptz,
  due_label text not null default 'Upcoming',
  weight text not null default '10%',
  status text not null default 'pending' check (status in ('pending', 'submitted', 'overdue')),
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  course_label text not null default 'General',
  due_label text not null default 'Soon',
  due_at timestamptz,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  status text not null default 'pending' check (status in ('pending', 'completed', 'overdue')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 9. exams
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_name text not null check (char_length(trim(subject_name)) > 0),
  code text not null default 'EXAM',
  exam_date date not null,
  room text,
  progress integer not null default 0 check (progress between 0 and 100),
  accent text not null default 'purple' check (accent in ('purple', 'cyan')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. syllabus_topics
create table if not exists public.syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  unit_number integer not null default 1 check (unit_number >= 1),
  completed boolean not null default false,
  confidence integer not null default 0 check (confidence between 0 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 11. marks
create table if not exists public.marks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  assessment_name text not null check (char_length(trim(assessment_name)) > 0),
  score numeric(6,2) not null check (score >= 0),
  max_score numeric(6,2) not null check (max_score > 0 and score <= max_score),
  weight numeric(5,2) not null default 0 check (weight >= 0 and weight <= 100),
  recorded_at date not null default current_date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 12. folders
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.folders(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  folder_id uuid references public.folders(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  category text not null default 'General',
  content text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 14. documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  folder_id uuid references public.folders(id) on delete set null,
  name text not null check (char_length(trim(name)) > 0),
  folder_label text not null default 'Notes PDF' check (folder_label in ('Syllabi', 'Lab Manuals', 'Notes PDF', 'Certificates')),
  subject_label text not null default 'General',
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0 and size_bytes <= 10485760),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 15. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  stack text[] not null default '{}',
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'Active' check (status in ('Active', 'Completed', 'Planning')),
  repo_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. project_milestones
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  completed boolean not null default false,
  due_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 17. internships
create table if not exists public.internships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (char_length(trim(role)) > 0),
  company text not null check (char_length(trim(company)) > 0),
  location text not null default 'Remote',
  stipend text not null default 'Unlisted',
  deadline_label text not null default 'Open',
  status text not null default 'Saved' check (status in ('Saved', 'Applied', 'Interviewing')),
  apply_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 18. hackathons
create table if not exists public.hackathons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  organizer text not null default '',
  mode text not null default 'Online' check (mode in ('Offline', 'Online', 'Hybrid')),
  deadline_label text not null default 'Upcoming',
  prize_pool text not null default 'TBD',
  saved boolean not null default true,
  registration_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 19. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  message text not null,
  category text not null default 'System' check (category in ('Academic', 'Career', 'System')),
  read boolean not null default false,
  action_href text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 20. user_settings
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  attendance_target integer not null default 75 check (attendance_target between 50 and 100),
  daily_study_goal_hours numeric(4,2) not null default 4.0 check (daily_study_goal_hours >= 0 and daily_study_goal_hours <= 24),
  compact_sidebar boolean not null default false,
  email_reminders boolean not null default true,
  active_workspace_name text not null default 'College Workspace',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Indexes for fast user-scoped queries
create index if not exists idx_semesters_user on public.semesters(user_id);
create index if not exists idx_subjects_user on public.subjects(user_id);
create index if not exists idx_attendance_sessions_user_subject on public.attendance_sessions(user_id, subject_id);
create index if not exists idx_timetable_user_day on public.timetable_entries(user_id, day_of_week);
create index if not exists idx_assignments_user_status on public.assignments(user_id, status);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_exams_user_date on public.exams(user_id, exam_date);
create index if not exists idx_syllabus_topics_user_subject on public.syllabus_topics(user_id, subject_id);
create index if not exists idx_marks_user_subject on public.marks(user_id, subject_id);
create index if not exists idx_folders_user on public.folders(user_id);
create index if not exists idx_notes_user_updated on public.notes(user_id, updated_at desc);
create index if not exists idx_documents_user on public.documents(user_id);
create index if not exists idx_projects_user on public.projects(user_id);
create index if not exists idx_project_milestones_user_project on public.project_milestones(user_id, project_id);
create index if not exists idx_internships_user on public.internships(user_id);
create index if not exists idx_hackathons_user on public.hackathons(user_id);
create index if not exists idx_notifications_user_read on public.notifications(user_id, read, created_at desc);

-- Attach updated_at triggers across all 20 tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles','academic_profiles','semesters','subjects','attendance_sessions',
    'timetable_entries','assignments','tasks','exams','syllabus_topics','marks',
    'folders','notes','documents','projects','project_milestones','internships',
    'hackathons','notifications','user_settings'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      tbl, tbl
    );
  end loop;
end;
$$;

-- Provision profile, academic profile, and settings automatically on auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    coalesce(new.email, ''),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;

  insert into public.academic_profiles (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.notifications (user_id, title, message, category)
  values (
    new.id,
    'Welcome to StudentOS',
    'Complete onboarding or add your semester courses to begin tracking attendance and deadlines.',
    'System'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================================
-- Migration: 0002_rls_and_storage.sql
-- ============================================================================
-- StudentOS Phase 3 Migration 0002: Strict Row-Level Security & Private Storage Bucket

-- Enable RLS on every user-owned table
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles','academic_profiles','semesters','subjects','attendance_sessions',
    'timetable_entries','assignments','tasks','exams','syllabus_topics','marks',
    'folders','notes','documents','projects','project_milestones','internships',
    'hackathons','notifications','user_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', tbl);
  end loop;
end;
$$;

-- profiles (pk = auth.uid())
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Generic user_id ownership policies for standard user-owned tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'academic_profiles','semesters','subjects','timetable_entries',
    'assignments','tasks','exams','folders','notes','documents',
    'projects','internships','hackathons','notifications','user_settings'
  ] loop
    execute format('drop policy if exists "%1$s_select_own" on public.%1$I;', tbl);
    execute format('create policy "%1$s_select_own" on public.%1$I for select using (auth.uid() = user_id);', tbl);

    execute format('drop policy if exists "%1$s_insert_own" on public.%1$I;', tbl);
    execute format('create policy "%1$s_insert_own" on public.%1$I for insert with check (auth.uid() = user_id);', tbl);

    execute format('drop policy if exists "%1$s_update_own" on public.%1$I;', tbl);
    execute format('create policy "%1$s_update_own" on public.%1$I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl);

    execute format('drop policy if exists "%1$s_delete_own" on public.%1$I;', tbl);
    execute format('create policy "%1$s_delete_own" on public.%1$I for delete using (auth.uid() = user_id);', tbl);
  end loop;
end;
$$;

-- Child tables also verify ownership of parent subject/project
drop policy if exists "attendance_sessions_own" on public.attendance_sessions;
create policy "attendance_sessions_own" on public.attendance_sessions
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = attendance_sessions.subject_id and s.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = attendance_sessions.subject_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "syllabus_topics_own" on public.syllabus_topics;
create policy "syllabus_topics_own" on public.syllabus_topics
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = syllabus_topics.subject_id and s.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = syllabus_topics.subject_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "marks_own" on public.marks;
create policy "marks_own" on public.marks
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = marks.subject_id and s.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.subjects s
      where s.id = marks.subject_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "project_milestones_own" on public.project_milestones;
create policy "project_milestones_own" on public.project_milestones
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_milestones.project_id and p.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_milestones.project_id and p.user_id = auth.uid()
    )
  );

-- Private Storage Bucket for Student Documents (10MB cap, safe file types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-documents',
  'student-documents',
  false,
  10485760,
  array[
    'application/pdf',
    'text/plain',
    'text/markdown',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "student_docs_select_own" on storage.objects;
create policy "student_docs_select_own" on storage.objects
  for select
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "student_docs_insert_own" on storage.objects;
create policy "student_docs_insert_own" on storage.objects
  for insert
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "student_docs_update_own" on storage.objects;
create policy "student_docs_update_own" on storage.objects
  for update
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "student_docs_delete_own" on storage.objects;
create policy "student_docs_delete_own" on storage.objects
  for delete
  using (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );


-- ============================================================================
-- Migration: 0003_phase4_academic_management.sql
-- ============================================================================
-- StudentOS Phase 4 Migration 0003: Academic Management Enhancements

-- 1. Subjects: theory/practical classification, semester name, and subject resources
alter table public.subjects
  add column if not exists subject_type text not null default 'Theory'
    check (subject_type in ('Theory', 'Practical', 'Both')),
  add column if not exists semester_name text not null default 'Semester 1',
  add column if not exists resources jsonb not null default '[]'::jsonb;

-- 2. Attendance Sessions: support On Duty ('on_duty') and lecture topic notes
alter table public.attendance_sessions
  drop constraint if exists attendance_sessions_status_check;

alter table public.attendance_sessions
  add constraint attendance_sessions_status_check
    check (status in ('present', 'absent', 'on_duty', 'cancelled'));

alter table public.attendance_sessions
  add column if not exists lecture_topic text;

-- 3. Marks: classify Internal Exam, Assignment, Practical, Final Exam
alter table public.marks
  add column if not exists category text not null default 'Internal Exam'
    check (category in ('Internal Exam', 'Assignment', 'Practical', 'Final Exam')),
  add column if not exists semester_name text not null default 'Semester 1';

-- 4. User Settings: configurable grading scale and passing percentage
alter table public.user_settings
  add column if not exists grading_scale text not null default '10-point'
    check (grading_scale in ('10-point', '4-point', 'percentage')),
  add column if not exists passing_percentage integer not null default 40
    check (passing_percentage between 30 and 75);


-- ============================================================================
-- Migration: 0004_phase5_tasks_exams_calendar.sql
-- ============================================================================
-- StudentOS Phase 5 Migration 0004: Assignments, Tasks, Subtasks, Unified Calendar, Exams, and Smart Study Planner

-- 1. Assignments upgrades
alter table public.assignments
  add column if not exists priority text not null default 'Medium'
    check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  add column if not exists instructions text,
  add column if not exists reference_links jsonb not null default '[]'::jsonb,
  add column if not exists attachments jsonb not null default '[]'::jsonb,
  add column if not exists submission_history jsonb not null default '[]'::jsonb;

alter table public.assignments
  drop constraint if exists assignments_status_check;

alter table public.assignments
  add constraint assignments_status_check
    check (status in ('Not Started', 'In Progress', 'Completed', 'pending', 'submitted', 'overdue'));

-- 2. Tasks upgrades
alter table public.tasks
  add column if not exists category text not null default 'General',
  add column if not exists board_status text not null default 'todo'
    check (board_status in ('todo', 'in_progress', 'completed')),
  add column if not exists estimated_minutes integer not null default 30 check (estimated_minutes >= 0),
  add column if not exists recurrence text not null default 'none'
    check (recurrence in ('none', 'daily', 'weekly', 'monthly')),
  add column if not exists due_date date;

-- 3. Subtasks table
create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_subtasks_user_task on public.subtasks(user_id, task_id);

-- 4. Syllabus Topics upgrades
alter table public.syllabus_topics
  add column if not exists topic_status text not null default 'Not Started'
    check (topic_status in ('Not Started', 'Learning', 'Revised', 'Completed')),
  add column if not exists difficulty text not null default 'Medium'
    check (difficulty in ('Easy', 'Medium', 'Hard')),
  add column if not exists is_weak boolean not null default false,
  add column if not exists important_questions text[] not null default '{}';

-- 5. Exams upgrades (PYQs, mock tests, important questions, revision schedule)
alter table public.exams
  add column if not exists syllabus_notes text,
  add column if not exists important_questions jsonb not null default '[]'::jsonb,
  add column if not exists previous_papers jsonb not null default '[]'::jsonb,
  add column if not exists mock_tests jsonb not null default '[]'::jsonb,
  add column if not exists revision_dates jsonb not null default '[]'::jsonb;

-- 6. Unified Calendar Events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  event_date date not null,
  start_time text not null default '09:00',
  end_time text not null default '10:00',
  category text not null default 'Personal'
    check (category in ('Class', 'Assignment', 'Exam', 'Task', 'Study Session', 'Project', 'Personal')),
  location text,
  recurrence text not null default 'none'
    check (recurrence in ('none', 'daily', 'weekly', 'monthly')),
  reminder_minutes integer not null default 30 check (reminder_minutes >= 0),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_calendar_events_user_date on public.calendar_events(user_id, event_date);

-- 7. Smart Study Schedules
create table if not exists public.study_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  exam_id uuid references public.exams(id) on delete set null,
  exam_date date not null,
  daily_hours numeric(4,2) not null check (daily_hours > 0 and daily_hours <= 16),
  schedule_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_schedules_user on public.study_schedules(user_id);

-- Updated_at triggers for new tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array['subtasks', 'calendar_events', 'study_schedules'] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      tbl, tbl
    );
  end loop;
end;
$$;

-- RLS Policies for new Phase 5 tables
alter table public.subtasks enable row level security;
alter table public.calendar_events enable row level security;
alter table public.study_schedules enable row level security;

drop policy if exists "subtasks_own" on public.subtasks;
create policy "subtasks_own" on public.subtasks
  for all
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.tasks t
      where t.id = subtasks.task_id and t.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.tasks t
      where t.id = subtasks.task_id and t.user_id = auth.uid()
    )
  );

drop policy if exists "calendar_events_own" on public.calendar_events;
create policy "calendar_events_own" on public.calendar_events
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_schedules_own" on public.study_schedules;
create policy "study_schedules_own" on public.study_schedules
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- ============================================================================
-- Migration: 0005_phase6_ai_knowledge.sql
-- ============================================================================
-- StudentOS Phase 6 Migration 0005: AI Study Hub, RAG (pgvector), Quizzes, Flashcards & Knowledge Management

-- Enable pgvector extension for semantic embeddings
create extension if not exists vector;

-- Extend notes table for Notion-like workspace features
alter table public.notes
  add column if not exists content_md text not null default '',
  add column if not exists is_pinned boolean not null default false,
  add column if not exists is_favorite boolean not null default false,
  add column if not exists share_token text unique,
  add column if not exists share_permission text not null default 'private' check (share_permission in ('private', 'view', 'edit')),
  add column if not exists version_history jsonb not null default '[]'::jsonb,
  add column if not exists attachments jsonb not null default '[]'::jsonb;

-- Extend documents table for text extraction & recently viewed tracking
alter table public.documents
  add column if not exists extracted_text text not null default '',
  add column if not exists word_count integer not null default 0 check (word_count >= 0),
  add column if not exists last_viewed_at timestamptz,
  add column if not exists processing_status text not null default 'ready' check (processing_status in ('pending', 'processing', 'ready', 'failed'));

-- 1. document_chunks (RAG storage with pgvector)
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null check (char_length(content) > 0),
  embedding vector(768),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 2. flashcards (SM-2 spaced repetition)
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_id text not null default 'general',
  deck_title text not null default 'General Deck',
  subject text not null default 'General',
  front text not null check (char_length(trim(front)) > 0),
  back text not null check (char_length(trim(back)) > 0),
  rating text not null default 'New' check (rating in ('New', 'Easy', 'Medium', 'Difficult')),
  repetitions integer not null default 0 check (repetitions >= 0),
  interval_days integer not null default 0 check (interval_days >= 0),
  ease_factor numeric(4,2) not null default 2.50 check (ease_factor >= 1.30),
  next_review_at timestamptz not null default timezone('utc', now()),
  source_document_id uuid references public.documents(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. quizzes
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  subject text not null default 'General',
  difficulty text not null default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  source_document_id uuid references public.documents(id) on delete set null,
  questions jsonb not null default '[]'::jsonb,
  time_limit_seconds integer not null default 600 check (time_limit_seconds > 0),
  created_at timestamptz not null default timezone('utc', now())
);

-- 4. quiz_attempts
create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  score numeric(6,2) not null default 0,
  total_questions integer not null check (total_questions > 0),
  percentage integer not null check (percentage between 0 and 100),
  answers jsonb not null default '{}'::jsonb,
  duration_seconds integer not null default 0,
  completed_at timestamptz not null default timezone('utc', now())
);

-- 5. ai_conversations
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Study Chat',
  document_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. ai_messages
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- Indexes
create index if not exists idx_document_chunks_user_doc on public.document_chunks(user_id, document_id, chunk_index);
create index if not exists idx_flashcards_user_review on public.flashcards(user_id, next_review_at);
create index if not exists idx_quizzes_user on public.quizzes(user_id, created_at desc);
create index if not exists idx_quiz_attempts_user_quiz on public.quiz_attempts(user_id, quiz_id, completed_at desc);
create index if not exists idx_ai_conversations_user on public.ai_conversations(user_id, updated_at desc);
create index if not exists idx_ai_messages_conv on public.ai_messages(conversation_id, created_at asc);

-- Vector similarity search RPC scoped strictly to the authenticated user
create or replace function public.match_document_chunks(
  query_embedding vector(768),
  match_count integer default 5,
  filter_doc_ids uuid[] default null
)
returns table (
  id uuid,
  document_id uuid,
  chunk_index integer,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
as $$
  select
    dc.id,
    dc.document_id,
    dc.chunk_index,
    dc.content,
    dc.metadata,
    1 - (dc.embedding <=> query_embedding) as similarity
  from public.document_chunks dc
  where dc.user_id = auth.uid()
    and dc.embedding is not null
    and (filter_doc_ids is null or dc.document_id = any(filter_doc_ids))
  order by dc.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 20);
$$;

-- RLS Policies
alter table public.document_chunks enable row level security;
alter table public.flashcards enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'document_chunks',
    'flashcards',
    'quizzes',
    'quiz_attempts',
    'ai_conversations',
    'ai_messages'
  ] loop
    execute format('drop policy if exists %I_select_own on public.%I;', tbl, tbl);
    execute format('create policy %I_select_own on public.%I for select using (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_insert_own on public.%I;', tbl, tbl);
    execute format('create policy %I_insert_own on public.%I for insert with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_update_own on public.%I;', tbl, tbl);
    execute format('create policy %I_update_own on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_delete_own on public.%I;', tbl, tbl);
    execute format('create policy %I_delete_own on public.%I for delete using (auth.uid() = user_id);', tbl, tbl);
  end loop;
end;
$$;

-- updated_at triggers
drop trigger if exists trg_flashcards_updated_at on public.flashcards;
create trigger trg_flashcards_updated_at
  before update on public.flashcards
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ai_conversations_updated_at on public.ai_conversations;
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.set_updated_at();


-- ============================================================================
-- Migration: 0006_phase7_productivity_journal.sql
-- ============================================================================
-- StudentOS Phase 7 Migration 0006: Productivity Journal, Focus Study Sessions & Habits/Goals

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_name text not null default 'General',
  duration_minutes integer not null check (duration_minutes between 1 and 720),
  session_type text not null default 'focus' check (session_type in ('focus', 'break', 'manual')),
  notes text,
  session_date date not null default current_date,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  energy_level integer not null default 3 check (energy_level between 1 and 5),
  highlights text not null default '',
  blockers text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.goals_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  kind text not null default 'habit' check (kind in ('goal', 'habit')),
  cadence text not null default 'daily' check (cadence in ('daily', 'weekly')),
  target_label text not null default '',
  progress integer not null default 0 check (progress between 0 and 100),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_checked_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_study_sessions_user_date on public.study_sessions(user_id, session_date desc);
create index if not exists idx_journal_entries_user_date on public.journal_entries(user_id, entry_date desc);
create index if not exists idx_goals_habits_user on public.goals_habits(user_id);

alter table public.study_sessions enable row level security;
alter table public.journal_entries enable row level security;
alter table public.goals_habits enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['study_sessions', 'journal_entries', 'goals_habits'] loop
    execute format('drop policy if exists %I_select_own on public.%I;', tbl, tbl);
    execute format('create policy %I_select_own on public.%I for select using (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_insert_own on public.%I;', tbl, tbl);
    execute format('create policy %I_insert_own on public.%I for insert with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_update_own on public.%I;', tbl, tbl);
    execute format('create policy %I_update_own on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id);', tbl, tbl);

    execute format('drop policy if exists %I_delete_own on public.%I;', tbl, tbl);
    execute format('create policy %I_delete_own on public.%I for delete using (auth.uid() = user_id);', tbl, tbl);
  end loop;
end;
$$;

drop trigger if exists trg_journal_entries_updated_at on public.journal_entries;
create trigger trg_journal_entries_updated_at
  before update on public.journal_entries
  for each row execute function public.set_updated_at();

drop trigger if exists trg_goals_habits_updated_at on public.goals_habits;
create trigger trg_goals_habits_updated_at
  before update on public.goals_habits
  for each row execute function public.set_updated_at();


-- ============================================================================
-- Ensure API role grants and reload PostgREST schema cache
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to authenticated, service_role;
grant all privileges on all sequences in schema public to authenticated, service_role;
grant all privileges on all routines in schema public to authenticated, service_role;
notify pgrst, 'reload schema';
