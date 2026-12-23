-- Run this in Supabase Dashboard > SQL Editor for a NEW project.
create extension if not exists pgcrypto;

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  token_hash text not null unique,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired'))
);

create table if not exists public.exam_results (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references public.exam_attempts(id),
  student_name text not null,
  score integer not null check (score between 0 and 100),
  correct_count integer not null check (correct_count between 0 and 50),
  wrong_count integer not null check (wrong_count between 0 and 50),
  unanswered_count integer not null check (unanswered_count between 0 and 50),
  answers jsonb not null,
  submitted_at timestamptz not null default now(),
  submission_reason text not null default 'student'
);

create index if not exists exam_results_submitted_at_idx on public.exam_results(submitted_at desc);
create index if not exists exam_results_score_idx on public.exam_results(score desc);

alter table public.exam_attempts enable row level security;
alter table public.exam_results enable row level security;
-- No anon/authenticated policies: only the Edge Function service role accesses these tables.
