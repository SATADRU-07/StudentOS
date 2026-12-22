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
