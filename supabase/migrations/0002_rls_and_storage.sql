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
