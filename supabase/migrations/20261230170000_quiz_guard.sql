-- Leaving a quiz. One warning, then the quiz locks for 24 hours. Safe to run more than once.
create table if not exists public.quiz_guards (
  user_id uuid not null references auth.users(id) on delete cascade,
  -- The lesson, weekly material or case study the quiz belongs to.
  quiz_id uuid not null,
  leaves integer not null default 0,
  last_left_at timestamptz not null default now(),
  -- A phone may report the same leave twice. This is how the second is spotted.
  last_leave_id text,
  locked_until timestamptz,
  primary key (user_id, quiz_id)
);
-- People can see their own record. Only the server can change one.
alter table public.quiz_guards enable row level security;
revoke all on public.quiz_guards from anon, authenticated;
grant select on public.quiz_guards to authenticated;
grant all on public.quiz_guards to service_role;
drop policy if exists "People read their own quiz record" on public.quiz_guards;
create policy "People read their own quiz record" on public.quiz_guards for select to authenticated using (auth.uid() = user_id);

-- Counts one leave. A warning lasts 24 hours. The same leave reported twice counts once.
create or replace function public.record_quiz_leave(p_user_id uuid, p_quiz_id uuid, p_leave_id text) returns public.quiz_guards
language plpgsql security definer set search_path = public as $$
declare
  guard public.quiz_guards;
  is_new boolean;
begin
  insert into public.quiz_guards (user_id, quiz_id, leaves, last_leave_id) values (p_user_id, p_quiz_id, 1, p_leave_id)
  on conflict (user_id, quiz_id) do nothing;
  is_new := found;
  select * into guard from public.quiz_guards where user_id = p_user_id and quiz_id = p_quiz_id for update;
  if is_new or guard.locked_until > now() or guard.last_leave_id = p_leave_id then return guard; end if;
  if guard.locked_until is not null or guard.last_left_at < now() - interval '24 hours' then guard.leaves := 0; end if;
  update public.quiz_guards
    set leaves = guard.leaves + 1,
        last_left_at = now(),
        last_leave_id = p_leave_id,
        locked_until = case when guard.leaves + 1 >= 2 then now() + interval '24 hours' end
    where user_id = p_user_id and quiz_id = p_quiz_id
    returning * into guard;
  return guard;
end $$;
revoke all on function public.record_quiz_leave(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.record_quiz_leave(uuid, uuid, text) to service_role;
notify pgrst, 'reload schema';
