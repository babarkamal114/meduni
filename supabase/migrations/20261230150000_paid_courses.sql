-- Paid courses. Safe to run more than once. Every course you have now stays free.
-- Run 20261226150000 (courses) and 20261227120000 (emails and invoices) before this one.

-- The price in pence. 0 means free. Stripe cannot take less than 30p.
alter table public.learning_courses add column if not exists price_pence integer not null default 0;
alter table public.learning_courses drop constraint if exists learning_courses_price_pence_check;
alter table public.learning_courses add constraint learning_courses_price_pence_check check (price_pence = 0 or price_pence >= 30);

-- Who may open a paid course. No payment ID means an admin gave it to them.
create table if not exists public.course_enrolments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  stripe_payment_intent_id text,
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create index if not exists course_enrolments_course on public.course_enrolments (course_id);
create index if not exists course_enrolments_payment on public.course_enrolments (stripe_payment_intent_id);

-- Only the server writes here, so nobody can give themselves a course from the browser.
alter table public.course_enrolments enable row level security;
revoke all on public.course_enrolments from anon, authenticated;
grant select on public.course_enrolments to authenticated;
grant all on public.course_enrolments to service_role;
drop policy if exists "People read their own courses" on public.course_enrolments;
create policy "People read their own courses" on public.course_enrolments for select to authenticated using (auth.uid() = user_id);

-- Invoices can now be for a course.
alter table public.invoices add column if not exists course_id uuid references public.learning_courses(id) on delete set null;
alter table public.invoices add column if not exists kind text not null default 'webinar';

-- The same numbering as before, with room for a course.
drop function if exists public.create_invoice(uuid, uuid, text, text, text, text, text, integer);
create or replace function public.create_invoice(
  p_user_id uuid, p_webinar_id uuid, p_payment_intent_id text, p_description text, p_detail text,
  p_buyer_name text, p_buyer_email text, p_amount_pence integer, p_course_id uuid default null
) returns public.invoices
language plpgsql security definer set search_path = public as $$
declare made public.invoices;
begin
  perform pg_advisory_xact_lock(hashtext('meduni.invoices'));
  select * into made from public.invoices where payment_intent_id = p_payment_intent_id;
  if found then return made; end if;
  insert into public.invoices (number, user_id, webinar_id, course_id, kind, payment_intent_id, description, detail, buyer_name, buyer_email, amount_pence)
  values (
    (select coalesce(max(number), 0) + 1 from public.invoices), p_user_id, p_webinar_id, p_course_id,
    case when p_course_id is null then 'webinar' else 'course' end,
    p_payment_intent_id, p_description, p_detail, p_buyer_name, p_buyer_email, p_amount_pence
  )
  returning * into made;
  return made;
end $$;
revoke all on function public.create_invoice(uuid, uuid, text, text, text, text, text, integer, uuid) from public, anon, authenticated;
grant execute on function public.create_invoice(uuid, uuid, text, text, text, text, text, integer, uuid) to service_role;
notify pgrst, 'reload schema';
