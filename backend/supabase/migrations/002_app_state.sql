-- MilePay live backend storage (what the deployed app uses).
-- The Next.js server (app/api/mp) is the only writer: it verifies the Supabase session, runs the
-- engine (role guard, visibility, state machine, tax) and saves. Browsers never get table access:
-- RLS is on with NO policies, so only the server's secret key can read or write these tables.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.mp_state (
  id         int primary key check (id = 1),
  db         jsonb  not null,
  rev        bigint not null,
  updated_at timestamptz not null default now()
);

-- Insert-only copy of every ledger event, chained with SHA-256 inside Postgres.
create table if not exists public.mp_ledger (
  id          bigint generated always as identity primary key,
  epoch       text   not null,          -- demo data set the event belongs to
  seq         int    not null,          -- engine entry id
  milestone   text   not null,
  event       text   not null,
  actor       text   not null,
  amount      bigint not null default 0,
  data        jsonb  not null default '{}'::jsonb,
  engine_hash text   not null,          -- the app's own chain hash for this entry
  at          timestamptz not null,
  prev_hash   text   not null default '',
  hash        text   not null default '',
  created_at  timestamptz not null default now()
);

create or replace function public.mp_ledger_hash(r public.mp_ledger) returns text
language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(
    r.prev_hash || '|' || r.id || '|' || r.epoch || '|' || r.seq || '|' || r.milestone || '|' || r.event || '|' ||
    r.actor || '|' || r.amount || '|' || r.data::text || '|' || r.engine_hash || '|' ||
    to_char(r.at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), 'sha256'), 'hex');
$$;

create or replace function public.mp_ledger_chain() returns trigger
language plpgsql set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('mp_ledger'));
  select hash into new.prev_hash from public.mp_ledger order by id desc limit 1;
  new.prev_hash := coalesce(new.prev_hash, repeat('0', 64));
  new.hash := public.mp_ledger_hash(new);
  return new;
end $$;

create or replace function public.mp_ledger_refuse() returns trigger
language plpgsql as $$
begin
  raise exception 'mp_ledger is insert-only: % refused', tg_op using errcode = '42501';
end $$;

drop trigger if exists mp_ledger_chain on public.mp_ledger;
drop trigger if exists mp_ledger_no_edit on public.mp_ledger;
drop trigger if exists mp_ledger_no_truncate on public.mp_ledger;
create trigger mp_ledger_chain before insert on public.mp_ledger for each row execute function public.mp_ledger_chain();
create trigger mp_ledger_no_edit before update or delete on public.mp_ledger for each row execute function public.mp_ledger_refuse();
create trigger mp_ledger_no_truncate before truncate on public.mp_ledger for each statement execute function public.mp_ledger_refuse();

create or replace function public.mp_verify_ledger() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.mp_ledger; prev text := repeat('0', 64); n int := 0;
begin
  for r in select * from public.mp_ledger order by id loop
    n := n + 1;
    if r.prev_hash <> prev or public.mp_ledger_hash(r) <> r.hash then
      return jsonb_build_object('ok', false, 'count', (select count(*) from public.mp_ledger), 'brokenAt', r.id);
    end if;
    prev := r.hash;
  end loop;
  return jsonb_build_object('ok', true, 'count', n);
end $$;

alter table public.mp_state  enable row level security;
alter table public.mp_ledger enable row level security;
revoke all on public.mp_state, public.mp_ledger from anon, authenticated;
revoke execute on function public.mp_verify_ledger(), public.mp_ledger_hash(public.mp_ledger) from public, anon, authenticated;
grant select, insert, update on public.mp_state to service_role;
grant select, insert on public.mp_ledger to service_role;
grant execute on function public.mp_verify_ledger() to service_role;
