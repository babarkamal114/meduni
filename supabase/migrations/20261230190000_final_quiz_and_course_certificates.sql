-- One final quiz and one certificate for each course. Safe to run more than once.
-- Certificates already earned for single modules stay valid, and so do their links.
-- Run 20261226150000 (courses) before this one.

-- Kept apart from the course, because it holds the right answers. Only the server can read it.
create table if not exists public.course_final_quizzes (
  course_id uuid primary key references public.learning_courses(id) on delete cascade,
  intro text,
  questions jsonb not null default '[]'::jsonb,
  pass_percent integer not null default 80 check (pass_percent between 1 and 100),
  -- Learners only see it once this is on.
  is_live boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.course_final_quizzes enable row level security;
revoke all on public.course_final_quizzes from anon, authenticated;
grant all on public.course_final_quizzes to service_role;

create table if not exists public.user_final_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  score_percent integer not null,
  passed boolean not null,
  completed_at timestamptz not null default now()
);
create index if not exists user_final_quiz_attempts_user on public.user_final_quiz_attempts (user_id, course_id);

create table if not exists public.course_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  certified_at timestamptz not null default now(),
  share_token text unique,
  unique (user_id, course_id)
);
create index if not exists course_certificates_course on public.course_certificates (course_id);

-- People can see their own. Only the server writes, so nobody can award themselves a certificate.
alter table public.user_final_quiz_attempts enable row level security;
alter table public.course_certificates enable row level security;
revoke all on public.user_final_quiz_attempts, public.course_certificates from anon, authenticated;
grant select on public.user_final_quiz_attempts, public.course_certificates to authenticated;
grant all on public.user_final_quiz_attempts, public.course_certificates to service_role;
drop policy if exists "People read their own final quiz attempts" on public.user_final_quiz_attempts;
create policy "People read their own final quiz attempts" on public.user_final_quiz_attempts for select to authenticated using (auth.uid() = user_id);
drop policy if exists "People read their own course certificates" on public.course_certificates;
create policy "People read their own course certificates" on public.course_certificates for select to authenticated using (auth.uid() = user_id);

-- Some modules and lessons shared the same position, so pages disagreed about the order.
-- This numbers them 0, 1, 2 and so on. Any order you chose is kept, and ties go to the one added first.
with places as (
  select id, row_number() over (partition by course_id order by sort_order, created_at, title) - 1 as place from public.learning_modules
)
update public.learning_modules m set sort_order = p.place from places p where p.id = m.id and m.sort_order is distinct from p.place;
with places as (
  select id, row_number() over (partition by module_id order by sort_order, created_at, title) - 1 as place from public.learning_lessons
)
update public.learning_lessons l set sort_order = p.place from places p where p.id = l.id and l.sort_order is distinct from p.place;
notify pgrst, 'reload schema';
