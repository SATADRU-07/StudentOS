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
