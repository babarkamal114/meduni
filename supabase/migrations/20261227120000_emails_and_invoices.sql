-- Emails and invoices. Safe to run more than once.

-- One row for each email the site sends. "dedupe_key" stops the same email going out twice.
create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text unique,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null,
  recipient text not null,
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  provider text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_log_created_at on public.email_log (created_at desc);
create index if not exists email_log_recipient on public.email_log (recipient, kind, created_at desc);
alter table public.email_log enable row level security;
revoke all on public.email_log from anon, authenticated;

-- Invoices outlive the account and the webinar, because tax and company law need the record.
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique,
  user_id uuid references auth.users(id) on delete set null,
  webinar_id uuid references public.webinars(id) on delete set null,
  payment_intent_id text not null unique,
  description text not null,
  detail text,
  buyer_name text not null,
  buyer_email text not null,
  amount_pence integer not null check (amount_pence >= 0),
  refunded_pence integer not null default 0 check (refunded_pence >= 0),
  issued_at timestamptz not null default now(),
  refunded_at timestamptz
);
create index if not exists invoices_user on public.invoices (user_id);
alter table public.invoices enable row level security;
revoke all on public.invoices from anon, authenticated;
grant select on public.invoices to authenticated;
drop policy if exists "People read their own invoices" on public.invoices;
create policy "People read their own invoices" on public.invoices for select to authenticated using (auth.uid() = user_id);

-- Gives each payment one invoice, numbered 1, 2, 3 with no gaps.
create or replace function public.create_invoice(
  p_user_id uuid, p_webinar_id uuid, p_payment_intent_id text, p_description text, p_detail text,
  p_buyer_name text, p_buyer_email text, p_amount_pence integer
) returns public.invoices
language plpgsql security definer set search_path = public as $$
declare made public.invoices;
begin
  perform pg_advisory_xact_lock(hashtext('meduni.invoices'));
  select * into made from public.invoices where payment_intent_id = p_payment_intent_id;
  if found then return made; end if;
  insert into public.invoices (number, user_id, webinar_id, payment_intent_id, description, detail, buyer_name, buyer_email, amount_pence)
  values ((select coalesce(max(number), 0) + 1 from public.invoices), p_user_id, p_webinar_id, p_payment_intent_id, p_description, p_detail, p_buyer_name, p_buyer_email, p_amount_pence)
  returning * into made;
  return made;
end $$;
revoke all on function public.create_invoice(uuid, uuid, text, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.create_invoice(uuid, uuid, text, text, text, text, text, integer) to service_role;
