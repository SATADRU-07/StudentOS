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
