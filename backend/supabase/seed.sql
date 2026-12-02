-- MilePay demo data. Run AFTER scripts/seed.mjs has created the demo auth users.
-- Mirrors the frontend prototype's seed (frontend/server.js) so every screen shows the same numbers.
do $$
declare
  nm uuid := (select id from public.profiles where email = 'ops@northwind.example');
  ls uuid := (select id from public.profiles where email = 'team@lumen.example');
  kt uuid := (select id from public.profiles where email = 'hello@karachithreads.example');
  bm uuid := (select id from public.profiles where email = 'jo@brightside.example');
  es uuid := (select id from public.profiles where email = 'hello@editside.example');
  c42 uuid; c39 uuid; c45 uuid; c50 uuid;
  m jsonb := '{}'::jsonb;   -- key -> milestone id
  ev record; le public.ledger_entries; t jsonb; mid uuid; cid uuid; ctype text; amt bigint;
begin
  if es is null then raise exception 'demo users missing: run scripts/seed.mjs first'; end if;
  if exists (select 1 from public.contracts where no = '0042') then
    raise notice 'seed already applied, skipping'; return;
  end if;

  update public.profiles set role = 'admin' where email = 'auditor@milepay.example';
  update public.profiles set pseb_reg = 'PSEB-F-21837' where id = es;

  insert into public.contracts (no, title, client_id, contractor_id, client_country, income_type, revisions_included, status, created_by, created_at)
  values ('0042', 'YouTube documentary', nm, es, 'US', 'export', 2, 'active', es, '2026-10-27T09:00:00Z') returning id into c42;
  insert into public.contracts (no, title, client_id, contractor_id, client_country, income_type, revisions_included, status, created_by, created_at)
  values ('0039', 'Podcast season 3', ls, es, 'GB', 'export', 2, 'active', es, '2026-11-04T09:00:00Z') returning id into c39;
  insert into public.contracts (no, title, client_id, contractor_id, client_country, income_type, revisions_included, status, created_by, created_at)
  values ('0045', 'Brand film', kt, es, 'PK', 'domestic', 1, 'active', es, '2026-11-29T10:00:00Z') returning id into c45;
  insert into public.contracts (no, title, client_id, contractor_id, client_country, income_type, revisions_included, status, created_by, created_at)
  values ('0050', 'Channel relaunch edits', bm, es, 'CA', 'export', 2, 'pending', bm, '2026-11-30T14:59:00Z') returning id into c50;

  -- milestones: key, contract, n, title, amount, state, revisions_used, version
  for ev in select * from (values
    ('m7',  c42, 1, 'Thumbnail system',            50000,  'released',  0, 1),
    ('m1',  c42, 2, 'Rough cut + script lock',     100000, 'released',  1, 2),
    ('m2',  c42, 3, 'Final cut, colour, captions', 150000, 'submitted', 2, 3),
    ('m3',  c42, 4, 'Shorts pack (5 clips)',       50000,  'funded',    0, 0),
    ('m6',  c39, 1, 'Channel trailer',             80000,  'released',  0, 1),
    ('m5',  c39, 2, 'Podcast edit, ep. 9–11',      150000, 'released',  1, 2),
    ('m4',  c39, 3, 'Podcast edit, ep. 12–14',     250000, 'funded',    0, 0),
    ('m8',  c45, 1, 'Brand film, rough cut',       120000, 'draft',     0, 0),
    ('m9',  c50, 1, 'Intro + channel trailer',     90000,  'draft',     0, 0),
    ('m10', c50, 2, '4 long-form edits',           240000, 'draft',     0, 0)
  ) as v(k, cid, n, title, amount, state, rev, ver) loop
    insert into public.milestones (contract_id, n, title, amount_pkr, state, revisions_used, version, created_at)
    values (ev.cid, ev.n, ev.title, ev.amount, ev.state, ev.rev, ev.ver, '2026-10-28T09:00:00Z') returning id into mid;
    m := m || jsonb_build_object(ev.k, mid);
  end loop;

  -- ledger history, in time order (the hash chain is built by the insert trigger)
  for ev in select * from (values
    ('2026-10-28T09:00:00Z', 'm7', 'created',   'es', 50000,  '{}'),
    ('2026-10-29T10:00:00Z', 'm7', 'funded',    'nm', 50000,  '{}'),
    ('2026-11-02T15:00:00Z', 'm7', 'submitted', 'es', 0,      '{"file":"thumbnails_v1.zip","version":1}'),
    ('2026-11-03T11:00:00Z', 'm7', 'approved',  'nm', 0,      '{}'),
    ('2026-11-03T11:00:05Z', 'm7', 'released',  'system', 50000, '{}'),
    ('2026-11-05T09:00:00Z', 'm6', 'created',   'es', 80000,  '{}'),
    ('2026-11-06T10:00:00Z', 'm6', 'funded',    'ls', 80000,  '{}'),
    ('2026-11-10T09:00:00Z', 'm5', 'created',   'es', 150000, '{}'),
    ('2026-11-11T10:00:00Z', 'm5', 'funded',    'ls', 150000, '{}'),
    ('2026-11-14T16:00:00Z', 'm6', 'submitted', 'es', 0,      '{"file":"trailer_v1.mp4","version":1}'),
    ('2026-11-15T12:00:00Z', 'm6', 'approved',  'ls', 0,      '{}'),
    ('2026-11-15T12:00:05Z', 'm6', 'released',  'system', 80000, '{}'),
    ('2026-11-18T09:00:00Z', 'm1', 'created',   'es', 100000, '{}'),
    ('2026-11-18T09:01:00Z', 'm2', 'created',   'es', 150000, '{}'),
    ('2026-11-18T09:02:00Z', 'm3', 'created',   'es', 50000,  '{}'),
    ('2026-11-19T10:00:00Z', 'm1', 'funded',    'nm', 100000, '{}'),
    ('2026-11-22T16:00:00Z', 'm5', 'submitted', 'es', 0,      '{"file":"podcast_ep9-11_v2.mp4","version":2}'),
    ('2026-11-24T12:00:00Z', 'm5', 'approved',  'ls', 0,      '{}'),
    ('2026-11-24T12:00:05Z', 'm5', 'released',  'system', 150000, '{}'),
    ('2026-11-25T09:00:00Z', 'm4', 'created',   'es', 250000, '{}'),
    ('2026-11-26T09:15:00Z', 'm2', 'funded',    'nm', 150000, '{}'),
    ('2026-11-27T10:00:00Z', 'm4', 'funded',    'ls', 250000, '{}'),
    ('2026-11-27T16:00:00Z', 'm1', 'submitted', 'es', 0,      '{"file":"rough_cut_v2.mp4","version":2}'),
    ('2026-11-28T12:00:00Z', 'm1', 'approved',  'nm', 0,      '{}'),
    ('2026-11-28T12:00:05Z', 'm1', 'released',  'system', 100000, '{}'),
    ('2026-11-28T14:00:00Z', 'm2', 'submitted', 'es', 0,      '{"file":"final_cut_v1.mp4","version":1}'),
    ('2026-11-29T09:00:00Z', 'm2', 'revision_requested', 'nm', 0, '{"note":"Tighten the intro, it drags.","used":"1/2"}'),
    ('2026-11-29T11:00:00Z', 'm8', 'created',   'es', 120000, '{}'),
    ('2026-11-29T11:05:00Z', 'm8', 'terms_accepted', 'kt', 0, '{}'),
    ('2026-11-30T09:15:00Z', 'm3', 'funded',    'nm', 50000,  '{}'),
    ('2026-11-30T12:00:00Z', 'm2', 'submitted', 'es', 0,      '{"file":"final_cut_v2.mp4","version":2}'),
    ('2026-11-30T15:00:00Z', 'm9', 'created',   'bm', 90000,  '{}'),
    ('2026-11-30T15:00:01Z', 'm10', 'created',  'bm', 240000, '{}'),
    ('2026-11-30T20:00:00Z', 'm2', 'revision_requested', 'nm', 0, '{"note":"Warmer colour grade in act two.","used":"2/2"}'),
    ('2026-12-01T05:42:00Z', 'm2', 'submitted', 'es', 0,      '{"file":"final_cut_v3.mp4","version":3}')
  ) as v(at, k, event, who, amount, data) order by at loop
    mid := (m->>ev.k)::uuid;
    select c.id, c.income_type into cid, ctype from public.milestones x join public.contracts c on c.id = x.contract_id where x.id = mid;
    if ev.event = 'released' then
      select amount_pkr into amt from public.milestones where id = mid;
      t := public.mp_tax(ctype, amt);
      insert into public.ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr, data, created_at)
      values (mid, 'released', null, 'system', ev.amount,
              jsonb_build_object('tax', t->'tax', 'net', t->'net', 'type', ctype), ev.at::timestamptz)
      returning * into le;
      insert into public.tax_records (milestone_id, contract_id, income_type, gross, lines, tax, net, ledger_entry_id, created_at)
      values (mid, cid, ctype, amt, t->'lines', (t->>'tax')::bigint, (t->>'net')::bigint, le.id, ev.at::timestamptz);
      update public.milestones set released_at = ev.at::timestamptz where id = mid;
    else
      insert into public.ledger_entries (milestone_id, event, actor_id, actor_label, amount_pkr, data, created_at)
      values (mid, ev.event,
              case ev.who when 'nm' then nm when 'ls' then ls when 'kt' then kt when 'bm' then bm when 'es' then es end,
              public.mp_label(case ev.who when 'nm' then nm when 'ls' then ls when 'kt' then kt when 'bm' then bm when 'es' then es end),
              ev.amount, ev.data::jsonb, ev.at::timestamptz);
    end if;
  end loop;

  insert into public.request_log (actor_id, actor_label, method, path, status, code, stop, ms, note, created_at) values
    (nm, 'client:northwind', 'GET', '/tax/' || (m->>'m2'), 200, 'ok', 5, 18, 'IT export · 0.25% · PKR 375', '2026-12-01T05:39:30Z'),
    (es, 'contractor:editside', 'POST', '/milestones/' || (m->>'m2') || '/submit', 200, 'ok', 6, 41, 'final_cut_v3.mp4', '2026-12-01T05:42:51Z');
end $$;
