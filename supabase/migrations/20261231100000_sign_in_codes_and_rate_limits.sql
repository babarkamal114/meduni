-- A code by email at every sign-in, and limits on how often things can be tried.
-- Safe to run more than once. Run it as soon as this version of the site is live.

-- The sessions that got past the email code. The site ignores any other session, so a stolen
-- password is not enough, even for someone who talks to Supabase directly.
do $$
begin
  if to_regclass('public.approved_sessions') is null then
    create table public.approved_sessions (
      session_id uuid primary key,
      user_id uuid not null references auth.users(id) on delete cascade,
      created_at timestamptz not null default now()
    );
    -- The first time only: people who are signed in now stay signed in.
    insert into public.approved_sessions (session_id, user_id) select id, user_id from auth.sessions;
  end if;
end $$;
create index if not exists approved_sessions_user on public.approved_sessions (user_id);
alter table public.approved_sessions enable row level security;
revoke all on public.approved_sessions from anon, authenticated;
grant all on public.approved_sessions to service_role;

-- How many times something was tried. Internet and email addresses are scrambled before they get here.
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null default 1,
  resets_at timestamptz not null
);
create index if not exists rate_limits_resets_at on public.rate_limits (resets_at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

-- Counts one try. Gives 0 when it is allowed, or the seconds left to wait.
create or replace function public.count_try(p_key text, p_most integer, p_seconds integer) returns integer
language plpgsql security definer set search_path = public as $$
declare made public.rate_limits;
begin
  insert into public.rate_limits as r (key, hits, resets_at) values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at <= now() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at <= now() then now() + make_interval(secs => p_seconds) else r.resets_at end
  returning * into made;
  -- Now and then, clear away the ones that have run out.
  if random() < 0.01 then delete from public.rate_limits where resets_at < now(); end if;
  if made.hits <= p_most then return 0; end if;
  return greatest(1, ceil(extract(epoch from made.resets_at - now()))::integer);
end $$;
revoke all on function public.count_try(text, integer, integer) from public, anon, authenticated;
grant execute on function public.count_try(text, integer, integer) to service_role;
notify pgrst, 'reload schema';
