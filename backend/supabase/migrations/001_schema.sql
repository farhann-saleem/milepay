-- MilePay backend: schema, row-level security, insert-only ledger, state machine, tax.
-- Every write goes through a SECURITY DEFINER function below. Users get SELECT only,
-- filtered by RLS. No table has an INSERT/UPDATE/DELETE policy for app users.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         text not null check (role in ('client','contractor','admin')),
  display_name text not null check (char_length(display_name) between 1 and 60),
  email        text not null unique,
  country      text not null default 'PK' check (country ~ '^[A-Z]{2}$'),
  pseb_reg     text check (pseb_reg is null or char_length(pseb_reg) <= 40),
  created_at   timestamptz not null default now()
);

create sequence public.contract_no_seq start 51;

create table public.contracts (
  id                 uuid primary key default gen_random_uuid(),
  no                 text not null unique default lpad(nextval('public.contract_no_seq')::text, 4, '0'),
  title              text not null check (char_length(title) between 1 and 60),
  client_id          uuid references public.profiles(id),
  contractor_id      uuid references public.profiles(id),
  invite_email       text,            -- the other side, until they sign up
  invite_name        text,
  invite_role        text check (invite_role in ('client','contractor')),
  client_country     text not null check (client_country ~ '^[A-Z]{2}$'),
  income_type        text not null check (income_type in ('export','domestic')),
  revisions_included int  not null default 2 check (revisions_included between 0 and 10),
  status             text not null default 'pending' check (status in ('pending','active','declined')),
  created_by         uuid not null references public.profiles(id),
  created_at         timestamptz not null default now(),
  check (client_id is not null or contractor_id is not null)
);

create table public.milestones (
  id                  uuid primary key default gen_random_uuid(),
  contract_id         uuid not null references public.contracts(id) on delete cascade,
  n                   int  not null,
  title               text not null check (char_length(title) between 1 and 80),
  amount_pkr          bigint not null check (amount_pkr between 1 and 50000000),
  state               text not null default 'draft'
                      check (state in ('draft','funded','submitted','approved','released')),
  revisions_used      int  not null default 0,
  version             int  not null default 0,
  disputed            boolean not null default false,
  dispute_note        text,
  from_change_request uuid,
  released_at         timestamptz,
  created_at          timestamptz not null default now(),
  unique (contract_id, n)
);

create table public.deliverables (
  id           uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  version      int  not null,
  file_path    text not null,          -- storage object in bucket "deliverables"
  preview_path text,                   -- optional watermarked/low-res preview
  file_name    text not null,
  uploaded_by  uuid not null references public.profiles(id),
  created_at   timestamptz not null default now()
);

create table public.change_requests (
  id               uuid primary key default gen_random_uuid(),
  milestone_id     uuid not null references public.milestones(id) on delete cascade,
  note             text not null,
  reason           text not null check (reason in ('new_scope','no_revisions_left')),
  status           text not null default 'awaiting_quote' check (status in ('awaiting_quote','quoted')),
  amount_pkr       bigint,
  new_milestone_id uuid references public.milestones(id),
  created_by       uuid not null references public.profiles(id),
  created_at       timestamptz not null default now()
);

create table public.ledger_entries (
  id           bigint generated always as identity primary key,
  milestone_id uuid references public.milestones(id),
  event        text not null,
  actor_id     uuid,
  actor_label  text not null,
  amount_pkr   bigint not null default 0,
  data         jsonb  not null default '{}'::jsonb,
  prev_hash    text not null,
  hash         text not null,
  created_at   timestamptz not null default now()
);
create index on public.ledger_entries (milestone_id);

create table public.tax_rates (
  income_type text not null check (income_type in ('export','domestic')),
  component   text not null,
  label       text not null,
  rate        numeric(6,4) not null check (rate >= 0 and rate < 1),
  sort        int not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (income_type, component)
);

create table public.tax_records (
  milestone_id    uuid primary key references public.milestones(id),
  contract_id     uuid not null references public.contracts(id),
  income_type     text not null,
  gross           bigint not null,
  lines           jsonb  not null,
  tax             bigint not null,
  net             bigint not null,
  ledger_entry_id bigint not null references public.ledger_entries(id),
  created_at      timestamptz not null default now()
);

create table public.request_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  actor_label text not null,
  method      text not null,
  path        text not null,
  status      int  not null,
  code        text not null,
  stop        int  not null,     -- trace node reached: 1 auth, 2 role, 3 RLS, 4 state, 5 tax, 6 ledger
  ms          int  not null default 0,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

insert into public.tax_rates (income_type, component, label, rate, sort) values
  ('export',   'pseb',  'PSEB final tax',                  0.0025, 1),
  ('domestic', 'sales', 'Sales tax on services (example)', 0.10,   1),
  ('domestic', 'wht',   'Withholding (example)',           0.06,   2);

-- ---------------------------------------------------------------- insert-only ledger + hash chain

create or replace function public.mp_entry_hash(
  p_prev text, p_id bigint, p_milestone uuid, p_event text, p_actor text,
  p_amount bigint, p_data jsonb, p_at timestamptz)
returns text language sql immutable set search_path = public, extensions as $$
  select encode(extensions.digest(
    p_prev || '|' || p_id || '|' || coalesce(p_milestone::text, '') || '|' || p_event || '|' ||
    p_actor || '|' || p_amount || '|' || p_data::text || '|' ||
    to_char(p_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), 'sha256'), 'hex');
$$;

create or replace function public.mp_ledger_chain() returns trigger
language plpgsql set search_path = public as $$
declare v_prev text;
begin
  perform pg_advisory_xact_lock(hashtext('milepay_ledger'));
  select hash into v_prev from public.ledger_entries order by id desc limit 1;
  new.prev_hash := coalesce(v_prev, repeat('0', 64));
  new.hash := public.mp_entry_hash(new.prev_hash, new.id, new.milestone_id, new.event,
                                   new.actor_label, new.amount_pkr, new.data, new.created_at);
  return new;
end $$;

create or replace function public.mp_ledger_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'ledger_entries is insert-only: % refused', tg_op using errcode = '42501';
end $$;

create trigger ledger_chain before insert on public.ledger_entries
  for each row execute function public.mp_ledger_chain();
create trigger ledger_no_update before update or delete on public.ledger_entries
  for each row execute function public.mp_ledger_immutable();
create trigger ledger_no_truncate before truncate on public.ledger_entries
  for each statement execute function public.mp_ledger_immutable();

-- ---------------------------------------------------------------- visibility helpers

create or replace function public.mp_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.mp_my_email() returns text
language sql stable security definer set search_path = public as $$
  select email from profiles where id = auth.uid();
$$;

create or replace function public.mp_can_see_contract(p_contract uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from contracts c
    where c.id = p_contract
      and (c.client_id = auth.uid() or c.contractor_id = auth.uid()
           or (c.invite_email is not null and c.invite_email = public.mp_my_email())
           or public.mp_is_admin()));
$$;

create or replace function public.mp_can_see_milestone(p_milestone uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from milestones m where m.id = p_milestone
                 and public.mp_can_see_contract(m.contract_id));
$$;

create or replace function public.mp_uuid(p text) returns uuid
language plpgsql immutable as $$
begin return p::uuid; exception when others then return null; end $$;

-- ---------------------------------------------------------------- RLS (read-only for app users)

alter table public.profiles        enable row level security;
alter table public.contracts       enable row level security;
alter table public.milestones      enable row level security;
alter table public.deliverables    enable row level security;
alter table public.change_requests enable row level security;
alter table public.ledger_entries  enable row level security;
alter table public.tax_rates       enable row level security;
alter table public.tax_records     enable row level security;
alter table public.request_log     enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (
  id = auth.uid() or public.mp_is_admin() or exists (
    select 1 from contracts c
    where (c.client_id = profiles.id or c.contractor_id = profiles.id)
      and public.mp_can_see_contract(c.id)));

create policy contracts_read on public.contracts for select to authenticated
  using (public.mp_can_see_contract(id));
create policy milestones_read on public.milestones for select to authenticated
  using (public.mp_can_see_contract(contract_id));
create policy deliverables_read on public.deliverables for select to authenticated
  using (public.mp_can_see_milestone(milestone_id));
create policy change_requests_read on public.change_requests for select to authenticated
  using (public.mp_can_see_milestone(milestone_id));
create policy ledger_read on public.ledger_entries for select to authenticated
  using (public.mp_is_admin() or public.mp_can_see_milestone(milestone_id));
create policy tax_rates_read on public.tax_rates for select to authenticated using (true);
create policy tax_records_read on public.tax_records for select to authenticated
  using (public.mp_can_see_contract(contract_id));
create policy request_log_read on public.request_log for select to authenticated
  using (actor_id = auth.uid() or public.mp_is_admin());

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;

-- ---------------------------------------------------------------- sign-up: profile + invite linking

create or replace function public.mp_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  r text := m->>'role';
  c text := upper(coalesce(m->>'country', 'PK'));
begin
  if r is null or r not in ('client','contractor') then r := 'contractor'; end if;  -- never admin
  if c !~ '^[A-Z]{2}$' then c := 'PK'; end if;
  insert into profiles (id, role, display_name, email, country, pseb_reg)
  values (new.id, r,
          left(coalesce(nullif(trim(m->>'display_name'), ''), split_part(new.email, '@', 1)), 60),
          lower(new.email), c, nullif(left(trim(coalesce(m->>'pseb', '')), 40), ''));
  -- contracts that invited this email for this role now belong to the new account
  update contracts set client_id = new.id, invite_email = null, invite_name = null, invite_role = null
   where invite_email = lower(new.email) and invite_role = 'client' and r = 'client';
  update contracts set contractor_id = new.id, invite_email = null, invite_name = null, invite_role = null
   where invite_email = lower(new.email) and invite_role = 'contractor' and r = 'contractor';
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.mp_handle_new_user();

-- ---------------------------------------------------------------- internals

create or replace function public.mp_label(p_uid uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when role = 'admin' then 'admin'
                               else role || ':' || lower(split_part(display_name, ' ', 1)) end
                   from profiles where id = p_uid), 'anonymous');
$$;

create or replace function public.mp_done(
  p_uid uuid, p_method text, p_path text, p_status int, p_code text, p_stop int,
  p_note text, p_data jsonb, p_t0 timestamptz)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  insert into request_log (actor_id, actor_label, method, path, status, code, stop, ms, note)
  values (p_uid, mp_label(p_uid), p_method, p_path, p_status, p_code, p_stop,
          greatest(1, (extract(epoch from clock_timestamp() - p_t0) * 1000)::int), coalesce(p_note, ''));
  return jsonb_build_object('ok', p_status < 300, 'status', p_status, 'code', p_code,
                            'note', coalesce(p_note, ''), 'data', p_data);
end $$;

create or replace function public.mp_tax(p_type text, p_gross bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  with l as (
    select label, rate, round(p_gross * rate)::bigint as amount, sort
    from tax_rates where income_type = p_type)
  select jsonb_build_object(
    'type', p_type, 'gross', p_gross,
    'lines', coalesce((select jsonb_agg(jsonb_build_object('label', label, 'rate', rate, 'amount', amount) order by sort) from l), '[]'::jsonb),
    'tax', coalesce((select sum(amount) from l), 0),
    'net', p_gross - coalesce((select sum(amount) from l), 0));
$$;

create or replace function public.mp_income_type(p_country text) returns text
language sql immutable as $$ select case when upper(p_country) = 'PK' then 'domestic' else 'export' end $$;

create or replace function public.mp_is_new_scope(p_note text) returns boolean
language sql immutable as $$
  select exists (select 1 from unnest(array['also add','add a','add an','another','extra','additional',
    'new video','new version for','trailer','teaser','more clips','one more','as well','plus a','separate']) w
    where position(w in lower(coalesce(p_note, ''))) > 0);
$$;

-- release: only ever called from inside mp_action after approval (the "System" role)
create or replace function public.mp_release_internal(p_m public.milestones, p_c public.contracts)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t jsonb; e public.ledger_entries;
begin
  t := mp_tax(p_c.income_type, p_m.amount_pkr);
  update milestones set state = 'released', released_at = now() where id = p_m.id;
  insert into ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr, data)
  values (p_m.id, 'released', null, 'system', p_m.amount_pkr,
          jsonb_build_object('tax', t->'tax', 'net', t->'net', 'type', p_c.income_type))
  returning * into e;
  insert into tax_records (milestone_id, contract_id, income_type, gross, lines, tax, net, ledger_entry_id)
  values (p_m.id, p_c.id, p_c.income_type, p_m.amount_pkr, t->'lines', (t->>'tax')::bigint, (t->>'net')::bigint, e.id);
  return t;
end $$;

-- ---------------------------------------------------------------- public API (RPC)

-- Milestone actions: fund | submit | approve | revision | release | dispute
create or replace function public.mp_action(
  p_milestone uuid, p_action text, p_note text default null, p_file jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  t0 timestamptz := clock_timestamp();
  uid uuid := auth.uid();
  me public.profiles;
  m public.milestones;
  c public.contracts;
  path text := '/milestones/' || coalesce(p_milestone::text, '?') || '/' || coalesce(p_action, '?');
  need_role text; need_state text; note text; t jsonb; cr public.change_requests;
  fpath text; ppath text; fname text;
begin
  if uid is null then return mp_done(null, 'POST', path, 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  select * into me from profiles where id = uid;

  need_role := case p_action when 'fund' then 'client' when 'submit' then 'contractor'
                 when 'approve' then 'client' when 'revision' then 'client'
                 when 'release' then 'system' when 'dispute' then 'party' end;
  if need_role is null then return mp_done(uid, 'POST', path, 404, 'no_route', 2, 'Unknown action', null, t0); end if;

  -- 2. role guard
  if need_role = 'system' then
    return mp_done(uid, 'POST', path, 403, 'forbidden_role', 2, 'Only the system releases money, and only after approval', null, t0);
  end if;
  if need_role <> 'party' and me.role <> need_role then
    return mp_done(uid, 'POST', path, 403, 'forbidden_role', 2, 'Only the ' || need_role || ' can ' || p_action, null, t0);
  end if;

  -- 3. row-level visibility (lock the row so two clicks can't race)
  select * into m from milestones where id = p_milestone for update;
  if not found then return mp_done(uid, 'POST', path, 404, 'not_found', 3, 'Row-level security hid this milestone', null, t0); end if;
  select * into c from contracts where id = m.contract_id;
  if not (c.client_id = uid or c.contractor_id = uid) then
    return mp_done(uid, 'POST', path, 404, 'not_found', 3, 'Row-level security hid this milestone', null, t0);
  end if;

  -- dispute is a flag, not a state
  if p_action = 'dispute' then
    if m.state not in ('funded','submitted','approved') then
      return mp_done(uid, 'POST', path, 409, 'illegal_transition', 4, 'Only money in escrow can be disputed', null, t0); end if;
    if m.disputed then return mp_done(uid, 'POST', path, 409, 'already_disputed', 4, 'Already in dispute', null, t0); end if;
    note := left(trim(coalesce(p_note, '')), 200);
    update milestones set disputed = true, dispute_note = note where id = m.id;
    insert into ledger_entries (milestone_id, event, actor_id, actor_label, data)
    values (m.id, 'dispute_raised', uid, mp_label(uid), jsonb_build_object('note', note));
    return mp_done(uid, 'POST', path, 200, 'frozen', 6, 'Escrow frozen until resolved', null, t0);
  end if;

  -- 4. state machine
  if m.disputed then return mp_done(uid, 'POST', path, 423, 'frozen_by_dispute', 4, 'Escrow is frozen by a dispute', null, t0); end if;
  need_state := case p_action when 'fund' then 'draft' when 'submit' then 'funded'
                  when 'approve' then 'submitted' when 'revision' then 'submitted' end;
  if m.state <> need_state then
    return mp_done(uid, 'POST', path, 409, 'illegal_transition', 4,
      'State is ' || upper(m.state) || ', ' || p_action || ' needs ' || upper(need_state), null, t0);
  end if;
  if c.status <> 'active' then
    return mp_done(uid, 'POST', path, 409, 'contract_not_accepted', 4, 'The contract has to be accepted first', null, t0);
  end if;

  if p_action = 'fund' then
    update milestones set state = 'funded' where id = m.id;
    insert into ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr)
    values (m.id, 'funded', uid, mp_label(uid), m.amount_pkr);
    return mp_done(uid, 'POST', path, 200, 'ok', 6, 'PKR ' || to_char(m.amount_pkr, 'FM999,999,999') || ' locked in escrow', null, t0);
  end if;

  if p_action = 'submit' then
    fpath := p_file->>'path'; ppath := nullif(p_file->>'preview_path', ''); fname := left(coalesce(p_file->>'name', ''), 120);
    if fpath is null or split_part(fpath, '/', 1) <> m.id::text
       or not exists (select 1 from storage.objects where bucket_id = 'deliverables' and name = fpath) then
      return mp_done(uid, 'POST', path, 422, 'invalid_input', 2, 'Upload the deliverable file first', null, t0);
    end if;
    if ppath is not null and (split_part(ppath, '/', 1) <> m.id::text
       or not exists (select 1 from storage.objects where bucket_id = 'deliverables' and name = ppath)) then
      ppath := null;
    end if;
    update milestones set state = 'submitted', version = version + 1 where id = m.id returning * into m;
    insert into deliverables (milestone_id, version, file_path, preview_path, file_name, uploaded_by)
    values (m.id, m.version, fpath, ppath, coalesce(nullif(fname, ''), split_part(fpath, '/', -1)), uid);
    insert into ledger_entries (milestone_id, event, actor_id, actor_label, data)
    values (m.id, 'submitted', uid, mp_label(uid), jsonb_build_object('file', coalesce(nullif(fname, ''), split_part(fpath, '/', -1)), 'version', m.version));
    return mp_done(uid, 'POST', path, 200, 'ok', 6, 'Version ' || m.version || ' submitted for review', null, t0);
  end if;

  if p_action = 'revision' then
    note := left(trim(coalesce(p_note, '')), 300);
    if note = '' then return mp_done(uid, 'POST', path, 422, 'invalid_input', 2, 'Say what should change', null, t0); end if;
    if mp_is_new_scope(note) or m.revisions_used >= c.revisions_included then
      insert into change_requests (milestone_id, note, reason, created_by)
      values (m.id, note, case when mp_is_new_scope(note) then 'new_scope' else 'no_revisions_left' end, uid)
      returning * into cr;
      insert into ledger_entries (milestone_id, event, actor_id, actor_label, data)
      values (m.id, 'change_request_opened', uid, mp_label(uid), jsonb_build_object('note', note, 'reason', cr.reason));
      return mp_done(uid, 'POST', path, 202, cr.reason, 4,
        case when cr.reason = 'new_scope' then 'New scope found: sent to the contractor to price'
             else 'No included revisions left: sent as a paid change request' end, to_jsonb(cr), t0);
    end if;
    update milestones set state = 'funded', revisions_used = revisions_used + 1 where id = m.id returning * into m;
    insert into ledger_entries (milestone_id, event, actor_id, actor_label, data)
    values (m.id, 'revision_requested', uid, mp_label(uid), jsonb_build_object('note', note, 'used', m.revisions_used || '/' || c.revisions_included));
    return mp_done(uid, 'POST', path, 200, 'ok', 6, 'Revision ' || m.revisions_used || ' of ' || c.revisions_included, null, t0);
  end if;

  -- approve -> the System releases immediately, in the same transaction
  update milestones set state = 'approved' where id = m.id returning * into m;
  insert into ledger_entries (milestone_id, event, actor_id, actor_label)
  values (m.id, 'approved', uid, mp_label(uid));
  t := mp_release_internal(m, c);
  return mp_done(uid, 'POST', path, 200, 'released', 6,
    c.income_type || ' · tax PKR ' || to_char((t->>'tax')::bigint, 'FM999,999,990'), t, t0);
end $$;

-- Create a contract and invite the other side
create or replace function public.mp_create_contract(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  t0 timestamptz := clock_timestamp();
  uid uuid := auth.uid();
  me public.profiles; other public.profiles;
  other_role text; other_name text; other_email text; country text; pseb text; revisions int;
  ms jsonb; x jsonb; c public.contracts; i int := 0; mrow public.milestones;
begin
  if uid is null then return mp_done(null, 'POST', '/contracts', 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  select * into me from profiles where id = uid;
  if me.role not in ('client','contractor') then
    return mp_done(uid, 'POST', '/contracts', 403, 'forbidden_role', 2, 'Only a client or contractor can start a contract', null, t0); end if;
  other_role := case me.role when 'client' then 'contractor' else 'client' end;
  other_name := left(trim(coalesce(p->>'otherName', '')), 60);
  other_email := lower(left(trim(coalesce(p->>'otherEmail', '')), 80));
  ms := coalesce(p->'milestones', '[]'::jsonb);
  if other_name = '' then return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Add the ' || other_role || '''s name', null, t0); end if;
  if other_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Add a valid email for the ' || other_role, null, t0); end if;
  if other_email = me.email then return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'You can''t invite yourself', null, t0); end if;
  if jsonb_typeof(ms) <> 'array' or jsonb_array_length(ms) = 0 or jsonb_array_length(ms) > 20 then
    return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Add between 1 and 20 milestones', null, t0); end if;
  for x in select * from jsonb_array_elements(ms) loop
    if trim(coalesce(x->>'title', '')) = '' or coalesce(x->>'amount', '') !~ '^\d{1,8}(\.\d+)?$'
       or round((x->>'amount')::numeric) not between 1 and 50000000 then
      return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Each milestone needs a title and an amount between 1 and 50,000,000', null, t0);
    end if;
  end loop;
  select * into other from profiles where email = other_email;
  if found and other.role <> other_role then
    return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'That email belongs to a ' || other.role || ' account', null, t0); end if;

  country := case when me.role = 'contractor' then upper(coalesce(nullif(p->>'country', ''), 'US')) else me.country end;
  if country !~ '^[A-Z]{2}$' then return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Pick the client''s country', null, t0); end if;
  if me.role = 'contractor' and country <> 'PK' then
    pseb := left(trim(coalesce(nullif(p->>'pseb', ''), me.pseb_reg, '')), 40);
    if pseb = '' then return mp_done(uid, 'POST', '/contracts', 422, 'invalid_input', 2, 'Add your PSEB registration for the 0.25% export rate', null, t0); end if;
    update profiles set pseb_reg = pseb where id = uid;
  end if;
  revisions := greatest(0, least(10, coalesce(round((nullif(p->>'revisions', ''))::numeric)::int, 2)));

  insert into contracts (title, client_id, contractor_id, invite_email, invite_name, invite_role,
                         client_country, income_type, revisions_included, status, created_by)
  values (coalesce(nullif(left(trim(coalesce(p->>'title', '')), 60), ''), 'Project with ' || other_name),
          case when me.role = 'client' then uid else other.id end,
          case when me.role = 'contractor' then uid else other.id end,
          case when other.id is null then other_email end,
          case when other.id is null then other_name end,
          case when other.id is null then other_role end,
          country, mp_income_type(country), revisions, 'pending', uid)
  returning * into c;

  for x in select * from jsonb_array_elements(ms) loop
    i := i + 1;
    insert into milestones (contract_id, n, title, amount_pkr)
    values (c.id, i, left(trim(x->>'title'), 80), round((x->>'amount')::numeric)::bigint) returning * into mrow;
    insert into ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr)
    values (mrow.id, 'created', uid, mp_label(uid), mrow.amount_pkr);
  end loop;
  return mp_done(uid, 'POST', '/contracts', 201, 'created', 6, 'Contract #' || c.no || ' sent to ' || other_name, to_jsonb(c), t0);
end $$;

-- Accept or decline a contract (only the invited side)
create or replace function public.mp_respond_contract(p_contract uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid(); c public.contracts;
  path text := '/contracts/' || coalesce(p_contract::text, '?') || case when p_accept then '/accept' else '/decline' end;
begin
  if uid is null then return mp_done(null, 'POST', path, 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  select * into c from contracts where id = p_contract for update;
  if not found or not (c.client_id = uid or c.contractor_id = uid) then
    return mp_done(uid, 'POST', path, 404, 'not_found', 3, 'Not visible to you', null, t0); end if;
  if c.created_by = uid then return mp_done(uid, 'POST', path, 403, 'forbidden_role', 2, 'The other side has to accept this', null, t0); end if;
  if c.status <> 'pending' then return mp_done(uid, 'POST', path, 409, 'illegal_transition', 4, 'Already ' || c.status, null, t0); end if;
  update contracts set status = case when p_accept then 'active' else 'declined' end where id = c.id returning * into c;
  insert into ledger_entries (milestone_id, event, actor_id, actor_label)
  select id, case when p_accept then 'terms_accepted' else 'terms_declined' end, uid, mp_label(uid)
  from milestones where contract_id = c.id order by n;
  return mp_done(uid, 'POST', path, 200, c.status, 6, 'Contract #' || c.no || ' ' || c.status, to_jsonb(c), t0);
end $$;

-- Contractor prices a change request -> a new Draft milestone on the same contract
create or replace function public.mp_quote_change_request(p_cr uuid, p_amount numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid(); cr public.change_requests;
  base public.milestones; c public.contracts; nm public.milestones; amt bigint;
  path text := '/change-requests/' || coalesce(p_cr::text, '?') || '/quote';
begin
  if uid is null then return mp_done(null, 'POST', path, 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  select * into cr from change_requests where id = p_cr for update;
  if found then select * into base from milestones where id = cr.milestone_id; select * into c from contracts where id = base.contract_id; end if;
  if not found or c.contractor_id is distinct from uid then
    if (select role from profiles where id = uid) <> 'contractor' then
      return mp_done(uid, 'POST', path, 403, 'forbidden_role', 2, 'Only the contractor can quote a change request', null, t0); end if;
    return mp_done(uid, 'POST', path, 404, 'not_found', 3, 'Not visible to you', null, t0);
  end if;
  if cr.status <> 'awaiting_quote' then return mp_done(uid, 'POST', path, 409, 'already_quoted', 4, 'Already quoted', null, t0); end if;
  amt := round(coalesce(p_amount, 0))::bigint;
  if amt < 1 or amt > 50000000 then return mp_done(uid, 'POST', path, 422, 'invalid_input', 2, 'Quote must be between 1 and 50,000,000', null, t0); end if;
  insert into milestones (contract_id, n, title, amount_pkr, from_change_request)
  values (c.id, (select coalesce(max(n), 0) + 1 from milestones where contract_id = c.id),
          left('Change request: ' || cr.note, 80), amt, cr.id) returning * into nm;
  update change_requests set status = 'quoted', amount_pkr = amt, new_milestone_id = nm.id where id = cr.id;
  insert into ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr, data)
  values (nm.id, 'change_request_quoted', uid, mp_label(uid), amt, jsonb_build_object('from', base.id));
  return mp_done(uid, 'POST', path, 201, 'quoted', 6, 'New milestone drafted · PKR ' || to_char(amt, 'FM999,999,999'), to_jsonb(nm), t0);
end $$;

-- Admin unfreezes a disputed milestone
create or replace function public.mp_resolve_dispute(p_milestone uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid(); m public.milestones;
  path text := '/milestones/' || coalesce(p_milestone::text, '?') || '/resolve';
begin
  if uid is null then return mp_done(null, 'POST', path, 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  if not mp_is_admin() then return mp_done(uid, 'POST', path, 403, 'forbidden_role', 2, 'Only an admin can resolve disputes', null, t0); end if;
  select * into m from milestones where id = p_milestone for update;
  if not found or not m.disputed then return mp_done(uid, 'POST', path, 409, 'not_disputed', 4, 'Nothing to resolve', null, t0); end if;
  update milestones set disputed = false where id = m.id;
  insert into ledger_entries (milestone_id, event, actor_id, actor_label) values (m.id, 'dispute_resolved', uid, 'admin');
  return mp_done(uid, 'POST', path, 200, 'resolved', 6, 'Escrow unfrozen', null, t0);
end $$;

-- Admin changes a tax rate (domestic rates are examples until verified)
create or replace function public.mp_set_tax_rate(p_type text, p_component text, p_rate numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid();
begin
  if uid is null then return mp_done(null, 'PUT', '/tax-rates', 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  if not mp_is_admin() then return mp_done(uid, 'PUT', '/tax-rates', 403, 'forbidden_role', 2, 'Only an admin can change tax rates', null, t0); end if;
  if p_rate is null or p_rate < 0 or p_rate >= 1 then return mp_done(uid, 'PUT', '/tax-rates', 422, 'invalid_input', 2, 'Rate must be between 0 and 1', null, t0); end if;
  update tax_rates set rate = p_rate, updated_at = now() where income_type = p_type and component = p_component;
  if not found then return mp_done(uid, 'PUT', '/tax-rates', 404, 'not_found', 3, 'No such tax component', null, t0); end if;
  return mp_done(uid, 'PUT', '/tax-rates', 200, 'ok', 6, p_type || '/' || p_component || ' = ' || p_rate, null, t0);
end $$;

-- Tax preview for the contract form (the browser never computes tax)
create or replace function public.mp_tax_preview(p_country text, p_gross numeric) returns jsonb
language sql stable security definer set search_path = public as $$
  select mp_tax(mp_income_type(coalesce(p_country, 'US')), greatest(0, round(coalesce(p_gross, 0)))::bigint);
$$;

-- Tamper demo: really tries UPDATE on the ledger; the trigger refuses it
create or replace function public.mp_tamper_demo() returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid(); msg text;
begin
  if uid is null then return mp_done(null, 'SQL', 'UPDATE ledger_entries', 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  begin
    update ledger_entries set amount_pkr = 0 where id = (select min(id) from ledger_entries);
    msg := 'UPDATE went through (trigger missing!)';
  exception when others then msg := sqlerrm;
  end;
  return mp_done(uid, 'SQL', 'UPDATE ledger_entries', 403, 'insert_only', 6, 'Trigger refused the edit: ' || msg, null, t0);
end $$;

-- Recompute the whole hash chain
create or replace function public.mp_verify_chain() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.ledger_entries; prev text := repeat('0', 64); n int := 0;
begin
  for r in select * from ledger_entries order by id loop
    n := n + 1;
    if r.prev_hash <> prev or public.mp_entry_hash(r.prev_hash, r.id, r.milestone_id, r.event, r.actor_label,
                                                   r.amount_pkr, r.data, r.created_at) <> r.hash then
      return jsonb_build_object('ok', false, 'broken_at', r.id, 'count', (select count(*) from ledger_entries));
    end if;
    prev := r.hash;
  end loop;
  return jsonb_build_object('ok', true, 'count', n, 'last', prev);
end $$;

-- Update own profile (name, country, PSEB number). Role can never be changed here.
create or replace function public.mp_update_profile(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t0 timestamptz := clock_timestamp(); uid uuid := auth.uid(); me public.profiles;
begin
  if uid is null then return mp_done(null, 'PATCH', '/me', 401, 'no_session', 1, 'Sign in first', null, t0); end if;
  update profiles set
    display_name = coalesce(nullif(left(trim(p->>'display_name'), 60), ''), display_name),
    country = case when upper(coalesce(p->>'country', '')) ~ '^[A-Z]{2}$' then upper(p->>'country') else country end,
    pseb_reg = case when p ? 'pseb' then nullif(left(trim(coalesce(p->>'pseb', '')), 40), '') else pseb_reg end
  where id = uid returning * into me;
  return mp_done(uid, 'PATCH', '/me', 200, 'ok', 6, 'Profile saved', to_jsonb(me), t0);
end $$;

-- Lock down function execution: internals are not callable from the API at all
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.mp_action(uuid, text, text, jsonb),
  public.mp_create_contract(jsonb),
  public.mp_respond_contract(uuid, boolean),
  public.mp_quote_change_request(uuid, numeric),
  public.mp_resolve_dispute(uuid),
  public.mp_set_tax_rate(text, text, numeric),
  public.mp_tax_preview(text, numeric),
  public.mp_tamper_demo(),
  public.mp_verify_chain(),
  public.mp_update_profile(jsonb),
  -- used inside RLS policies, so the signed-in role must be able to run them
  public.mp_is_admin(), public.mp_my_email(), public.mp_can_see_contract(uuid),
  public.mp_can_see_milestone(uuid), public.mp_uuid(text)
to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------- storage: deliverable files

insert into storage.buckets (id, name, public, file_size_limit)
values ('deliverables', 'deliverables', false, 52428800)
on conflict (id) do nothing;

-- Path convention: <milestone_id>/v<n>/<file>. Previews: <milestone_id>/v<n>/preview/<file>.
create policy deliverables_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'deliverables' and exists (
    select 1 from public.milestones m join public.contracts c on c.id = m.contract_id
    where m.id = public.mp_uuid(split_part(name, '/', 1))
      and c.contractor_id = auth.uid() and m.state = 'funded' and not m.disputed));

-- Contractor always reads own uploads. Client reads previews once submitted,
-- and the clean original only after the milestone is Released.
create policy deliverables_download on storage.objects for select to authenticated using (
  bucket_id = 'deliverables' and exists (
    select 1 from public.milestones m join public.contracts c on c.id = m.contract_id
    where m.id = public.mp_uuid(split_part(name, '/', 1))
      and (c.contractor_id = auth.uid()
           or (c.client_id = auth.uid() and (m.state = 'released'
               or (position('/preview/' in name) > 0 and m.state in ('submitted','approved')))))));
