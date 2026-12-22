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
