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
