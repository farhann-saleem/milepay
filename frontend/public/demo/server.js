'use strict';
/*
  MilePay demo backend.
  Runs in the browser and stands in for Supabase + the API routes, so the prototype works with no setup.
  Every rule here is the rule the real backend must enforce:
    - auth session required
    - role guard (Client / Contractor / System)
    - row-level visibility (you only see contracts you are part of)
    - strict state machine: Draft -> Funded -> Submitted -> Approved -> Released
    - tax calculated on the server (export: PSEB 0.25% final; domestic: example rates set by admin)
    - insert-only transaction log with a SHA-256 hash chain
  State is kept in localStorage so a reload (or a second tab) sees the same data.
*/
const MP = (() => {
  const KEY = 'milepay-demo-v2';
  const ZERO = '0'.repeat(64);
  const STATES = ['draft', 'funded', 'submitted', 'approved', 'released'];

  // The only moves the server accepts.
  const RULES = {
    fund:     { from: 'draft',     to: 'funded',    role: 'client' },
    submit:   { from: 'funded',    to: 'submitted', role: 'contractor' },
    approve:  { from: 'submitted', to: 'approved',  role: 'client' },
    revision: { from: 'submitted', to: 'funded',    role: 'client' },
    release:  { from: 'approved',  to: 'released',  role: 'system' },
  };

  // Tax rates. Domestic rates are EXAMPLES until verified; an admin sets them.
  const TAX_RATES = {
    export:   [{ key: 'pseb',  label: 'PSEB final tax', rate: 0.0025 }],
    domestic: [{ key: 'sales', label: 'Sales tax on services (example)', rate: 0.10 },
               { key: 'wht',   label: 'Withholding (example)', rate: 0.06 }],
  };

  // Words that usually mean "new work", not a revision. (Rule-based now; an AI check can replace it.)
  const SCOPE_WORDS = ['also add', 'add a', 'add an', 'another', 'extra', 'additional', 'new video', 'new version for',
    'trailer', 'teaser', 'more clips', 'one more', 'as well', 'plus a', 'separate'];

  // Trace nodes shown on /architecture, in request order.
  const NODES = ['Browser', 'Auth session', 'Role guard', 'Postgres + RLS', 'State machine', 'Tax function', 'Ledger'];

  /* ---------- SHA-256 (sync, public-domain style implementation) ---------- */
  function sha256(ascii) {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const maxWord = Math.pow(2, 32);
    let result = '';
    const words = [];
    const bitLen = ascii.length * 8;
    let hash = sha256.h = sha256.h || [];
    const k = sha256.k = sha256.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let c = 2; primeCounter < 64; c++) {
      if (!isComposite[c]) {
        for (let i = 0; i < 313; i += c) isComposite[i] = c;
        hash[primeCounter] = (Math.pow(c, .5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(c, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((bitLen / maxWord) | 0);
    words[words.length] = (bitLen);
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, j += 16);
      const oldHash = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i]
          + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7]
          + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
    return result;
  }
  const utf8 = s => unescape(encodeURIComponent(s));
  const hashOf = e => sha256(utf8(e.prev + '|' + JSON.stringify([e.id, e.milestone, e.event, e.actor, e.amount, e.data, e.at])));

  /* ---------- storage ---------- */
  let db = null;
  function load() { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* private mode: keep in memory */ } }
  function reload() { const d = load(); if (d) db = d; }

  /* ---------- tax ---------- */
  function taxFor(type, gross) {
    const lines = (TAX_RATES[type] || []).map(r => ({ label: r.label, rate: r.rate, amount: Math.round(gross * r.rate) }));
    const tax = lines.reduce((s, l) => s + l.amount, 0);
    return { type, gross, lines, tax, net: gross - tax };
  }
  function incomeType(country) { return country === 'PK' ? 'domestic' : 'export'; }

  /* ---------- ledger ---------- */
  function append(milestone, event, actor, amount, data, at) {
    const prev = db.ledger.length ? db.ledger[db.ledger.length - 1].hash : ZERO;
    const e = { id: db.ledger.length + 1, milestone, event, actor, amount: amount || 0, data: data || {}, at: at || new Date().toISOString(), prev };
    e.hash = hashOf(e);
    db.ledger.push(e);
    return e;
  }
  function verifyChain() {
    let prev = ZERO;
    for (const e of db.ledger) {
      if (e.prev !== prev || hashOf(e) !== e.hash) return { ok: false, brokenAt: e.id, count: db.ledger.length };
      prev = e.hash;
    }
    return { ok: true, count: db.ledger.length, last: prev };
  }

  /* ---------- seed ---------- */
  function seed() {
    db = {
      users: {
        nm: { id: 'nm', name: 'Northwind Media', email: 'ops@northwind.example', role: 'client', country: 'US' },
        ls: { id: 'ls', name: 'Lumen Studios', email: 'team@lumen.example', role: 'client', country: 'GB' },
        kt: { id: 'kt', name: 'Karachi Threads', email: 'hello@karachithreads.example', role: 'client', country: 'PK' },
        bm: { id: 'bm', name: 'Brightside Media', email: 'jo@brightside.example', role: 'client', country: 'CA' },
        es: { id: 'es', name: 'EditSide Studio', email: 'hello@editside.example', role: 'contractor', country: 'PK', pseb: 'PSEB-F-21837' },
      },
      contracts: [
        { id: 'c42', no: '0042', client: 'nm', contractor: 'es', country: 'US', type: 'export', revisions: 2, title: 'YouTube documentary', status: 'active', createdBy: 'es' },
        { id: 'c39', no: '0039', client: 'ls', contractor: 'es', country: 'GB', type: 'export', revisions: 2, title: 'Podcast season 3', status: 'active', createdBy: 'es' },
        { id: 'c45', no: '0045', client: 'kt', contractor: 'es', country: 'PK', type: 'domestic', revisions: 1, title: 'Brand film', status: 'active', createdBy: 'es' },
        { id: 'c50', no: '0050', client: 'bm', contractor: 'es', country: 'CA', type: 'export', revisions: 2, title: 'Channel relaunch edits', status: 'pending', createdBy: 'bm' },
      ],
      milestones: [
        { id: 'm7', contract: 'c42', n: 1, title: 'Thumbnail system',            amount: 50000,  state: 'released',  rev: 0, version: 1 },
        { id: 'm1', contract: 'c42', n: 2, title: 'Rough cut + script lock',     amount: 100000, state: 'released',  rev: 1, version: 2 },
        { id: 'm2', contract: 'c42', n: 3, title: 'Final cut, colour, captions', amount: 150000, state: 'submitted', rev: 2, version: 3 },
        { id: 'm3', contract: 'c42', n: 4, title: 'Shorts pack (5 clips)',       amount: 50000,  state: 'funded',    rev: 0, version: 0 },
        { id: 'm6', contract: 'c39', n: 1, title: 'Channel trailer',             amount: 80000,  state: 'released',  rev: 0, version: 1 },
        { id: 'm5', contract: 'c39', n: 2, title: 'Podcast edit, ep. 9–11',      amount: 150000, state: 'released',  rev: 1, version: 2 },
        { id: 'm4', contract: 'c39', n: 3, title: 'Podcast edit, ep. 12–14',     amount: 250000, state: 'funded',    rev: 0, version: 0 },
        { id: 'm8', contract: 'c45', n: 1, title: 'Brand film, rough cut',       amount: 120000, state: 'draft',     rev: 0, version: 0 },
        { id: 'm9', contract: 'c50', n: 1, title: 'Intro + channel trailer',     amount: 90000,  state: 'draft',     rev: 0, version: 0 },
        { id: 'm10', contract: 'c50', n: 2, title: '4 long-form edits',          amount: 240000, state: 'draft',     rev: 0, version: 0 },
      ],
      changeRequests: [],
      taxRecords: [],
      ledger: [],
      requests: [],
      seq: 100,
    };
    const ev = [];
    const add = (at, m, event, actor, amount, data) => ev.push({ at, m, event, actor, amount, data });
    const full = (m, actor, created, funded, submitted, released, amount, revs) => {
      add(created, m, 'created', 'es', amount);
      add(funded, m, 'funded', actor, amount);
      add(submitted, m, 'submitted', 'es', 0, { file: 'v' + (revs + 1) });
      add(released, m, 'approved', actor, 0);
      add(released.replace(/:00Z$/, ':05Z'), m, 'released', 'system', amount);
    };
    full('m7', 'nm', '2026-10-28T09:00:00Z', '2026-10-29T10:00:00Z', '2026-11-02T15:00:00Z', '2026-11-03T11:00:00Z', 50000, 0);
    full('m6', 'ls', '2026-11-05T09:00:00Z', '2026-11-06T10:00:00Z', '2026-11-14T16:00:00Z', '2026-11-15T12:00:00Z', 80000, 0);
    full('m5', 'ls', '2026-11-10T09:00:00Z', '2026-11-11T10:00:00Z', '2026-11-22T16:00:00Z', '2026-11-24T12:00:00Z', 150000, 1);
    full('m1', 'nm', '2026-11-18T09:00:00Z', '2026-11-19T10:00:00Z', '2026-11-27T16:00:00Z', '2026-11-28T12:00:00Z', 100000, 1);
    add('2026-11-18T09:01:00Z', 'm2', 'created', 'es', 150000);
    add('2026-11-18T09:02:00Z', 'm3', 'created', 'es', 50000);
    add('2026-11-25T09:00:00Z', 'm4', 'created', 'es', 250000);
    add('2026-11-26T09:15:00Z', 'm2', 'funded', 'nm', 150000);
    add('2026-11-27T10:00:00Z', 'm4', 'funded', 'ls', 250000);
    add('2026-11-28T14:00:00Z', 'm2', 'submitted', 'es', 0, { file: 'final_cut_v1.mp4' });
    add('2026-11-29T09:00:00Z', 'm2', 'revision_requested', 'nm', 0, { note: 'Tighten the intro, it drags.' });
    add('2026-11-29T11:00:00Z', 'm8', 'created', 'es', 120000);
    add('2026-11-30T15:00:00Z', 'm9', 'created', 'bm', 90000);
    add('2026-11-30T15:00:01Z', 'm10', 'created', 'bm', 240000);
    add('2026-11-30T09:15:00Z', 'm3', 'funded', 'nm', 50000);
    add('2026-11-30T12:00:00Z', 'm2', 'submitted', 'es', 0, { file: 'final_cut_v2.mp4' });
    add('2026-11-30T20:00:00Z', 'm2', 'revision_requested', 'nm', 0, { note: 'Warmer colour grade in act two.' });
    add('2026-12-01T05:42:00Z', 'm2', 'submitted', 'es', 0, { file: 'final_cut_v3.mp4' });
    ev.sort((a, b) => a.at.localeCompare(b.at));
    for (const e of ev) {
      const le = append(e.m, e.event, e.actor, e.amount, e.data, e.at);
      if (e.event === 'released') {
        const m = db.milestones.find(x => x.id === e.m);
        const c = db.contracts.find(x => x.id === m.contract);
        const t = taxFor(c.type, m.amount);
        m.releasedAt = e.at;
        db.taxRecords.push({ milestone: m.id, ...t, at: e.at, entry: le.id });
        le.data = { tax: t.tax, net: t.net, type: c.type };
        le.hash = hashOf(le); // data set before chaining the next entry
      }
    }
    db.requests = [
      { id: 1, at: '2026-12-01T05:39:30Z', actor: 'client:northwind', method: 'GET', path: '/tax/m2', status: 200, code: 'ok', stop: 5, ms: 18, note: 'IT export · 0.25% · PKR 375' },
      { id: 2, at: '2026-12-01T05:42:51Z', actor: 'contractor:editside', method: 'POST', path: '/milestones/m2/submit', status: 200, code: 'ok', stop: 6, ms: 41, note: 'final_cut_v3.mp4' },
    ];
    save();
    return db;
  }

  /* ---------- helpers ---------- */
  const contractOf = m => db.contracts.find(c => c.id === m.contract);
  const visibleContract = (c, s) => s && (s.role === 'admin' || s.role === 'system' || c.client === s.user || c.contractor === s.user);
  const visibleMilestone = (m, s) => visibleContract(contractOf(m), s);
  const actorName = s => !s ? 'anonymous' : s.role === 'system' ? 'system' : s.role === 'admin' ? 'admin' :
    s.role + ':' + db.users[s.user].name.split(' ')[0].toLowerCase();
  function isNewScope(note) { const n = (note || '').toLowerCase(); return SCOPE_WORDS.some(w => n.includes(w)); }

  let lastRequest = null;
  function logReq(s, method, path, status, code, stop, note) {
    const r = { id: ++db.seq, at: new Date().toISOString(), actor: actorName(s), method, path, status, code, stop, ms: 8 + Math.floor(Math.random() * 40), note: note || '' };
    db.requests.push(r);
    if (db.requests.length > 60) db.requests.shift();
    lastRequest = r;
    return r;
  }
  function done(s, method, path, status, code, stop, note, data) {
    logReq(s, method, path, status, code, stop, note);
    save();
    return { ok: status < 300, status, code, note, data };
  }

  /* ---------- API ---------- */
  function api(method, path, body, s) {
    body = body || {};
    if (!s) return done(s, method, path, 401, 'no_session', 1, 'Sign in first');
    const parts = path.split('/').filter(Boolean);

    // POST /contracts  (either side can start one; the other side must accept it)
    if (method === 'POST' && path === '/contracts') {
      const me = db.users[s.user];
      const otherRole = s.role === 'client' ? 'contractor' : 'client';
      const otherName = String(body.otherName || '').trim().slice(0, 60);
      const otherEmail = String(body.otherEmail || '').trim().toLowerCase().slice(0, 80);
      const ms = (body.milestones || []).map(x => ({ title: String(x.title || '').trim().slice(0, 60), amount: Math.round(Number(x.amount)) })).filter(x => x.title);
      if (!otherName) return done(s, method, path, 422, 'invalid_input', 2, 'Add the ' + otherRole + '\'s name');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(otherEmail)) return done(s, method, path, 422, 'invalid_input', 2, 'Add a valid email for the ' + otherRole);
      if (otherEmail === me.email) return done(s, method, path, 422, 'invalid_input', 2, 'You can\'t invite yourself');
      if (!ms.length) return done(s, method, path, 422, 'invalid_input', 2, 'Add at least one milestone');
      if (ms.some(x => !(x.amount > 0 && x.amount <= 50000000))) return done(s, method, path, 422, 'invalid_input', 2, 'Each milestone needs an amount between 1 and 50,000,000');
      let other = Object.values(db.users).find(u => u.email === otherEmail);
      if (other && other.role !== otherRole) return done(s, method, path, 422, 'invalid_input', 2, 'That email belongs to a ' + other.role + ' account');
      const country = s.role === 'contractor' ? String(body.country || 'US') : me.country;
      if (s.role === 'contractor' && country !== 'PK') {
        const pseb = String(body.pseb || me.pseb || '').trim();
        if (!pseb) return done(s, method, path, 422, 'invalid_input', 2, 'Add your PSEB registration for the 0.25% export rate');
        me.pseb = pseb;
      }
      if (!other) { const id = 'u' + (++db.seq); other = db.users[id] = { id, name: otherName, email: otherEmail, role: otherRole, country: otherRole === 'client' ? country : 'PK', invited: true }; }
      const revisions = Math.max(0, Math.min(10, Math.round(Number(body.revisions) || 0)));
      const no = String(51 + db.contracts.length - 4).padStart(4, '0');
      const c = { id: 'c' + (++db.seq), no, client: s.role === 'client' ? s.user : other.id, contractor: s.role === 'contractor' ? s.user : other.id,
        country, type: incomeType(country), revisions, title: String(body.title || '').trim().slice(0, 60) || 'Project with ' + otherName, status: 'pending', createdBy: s.user };
      db.contracts.push(c);
      ms.forEach((x, i) => {
        const m = { id: 'm' + (++db.seq), contract: c.id, n: i + 1, title: x.title, amount: x.amount, state: 'draft', rev: 0, version: 0 };
        db.milestones.push(m);
        append(m.id, 'created', s.user, m.amount);
      });
      return done(s, method, path, 201, 'created', 6, 'Contract #' + c.no + ' sent to ' + otherName, c);
    }

    // POST /contracts/:id/accept | decline  (only the invited side)
    if (parts[0] === 'contracts' && (parts[2] === 'accept' || parts[2] === 'decline')) {
      const c = db.contracts.find(x => x.id === parts[1]);
      if (!c || !visibleContract(c, s)) return done(s, method, path, 404, 'not_found', 3, 'Not visible to you');
      if (c.createdBy === s.user) return done(s, method, path, 403, 'forbidden_role', 2, 'The other side has to accept this');
      if (c.status !== 'pending') return done(s, method, path, 409, 'illegal_transition', 4, 'Already ' + c.status);
      c.status = parts[2] === 'accept' ? 'active' : 'declined';
      db.milestones.filter(m => m.contract === c.id).forEach(m => append(m.id, parts[2] === 'accept' ? 'terms_accepted' : 'terms_declined', s.user, 0));
      return done(s, method, path, 200, c.status, 6, 'Contract #' + c.no + ' ' + c.status, c);
    }

    // POST /ledger/tamper  (simulates: UPDATE ledger_entries SET amount = 0 WHERE id = ...)
    if (method === 'POST' && path === '/ledger/tamper') {
      return done(s, method, 'UPDATE ledger_entries', 403, 'insert_only', 6, 'Trigger refused the edit: ledger is insert-only');
    }

    // POST /change-requests/:id/quote
    if (parts[0] === 'change-requests' && parts[2] === 'quote') {
      const cr = db.changeRequests.find(x => x.id === parts[1]);
      if (s.role !== 'contractor') return done(s, method, path, 403, 'forbidden_role', 2, 'Only the contractor can quote a change request');
      if (!cr || !visibleMilestone(db.milestones.find(m => m.id === cr.milestone), s)) return done(s, method, path, 404, 'not_found', 3, 'Not visible to you');
      if (cr.status !== 'awaiting_quote') return done(s, method, path, 409, 'already_quoted', 4, 'Already quoted');
      const amount = Math.round(Number(body.amount));
      if (!(amount > 0)) return done(s, method, path, 422, 'invalid_input', 2, 'Quote must be more than 0');
      const base = db.milestones.find(m => m.id === cr.milestone);
      const siblings = db.milestones.filter(m => m.contract === base.contract);
      const m = { id: 'm' + (++db.seq), contract: base.contract, n: siblings.length + 1, title: 'Change request: ' + cr.note.slice(0, 48), amount, state: 'draft', rev: 0, version: 0, fromCr: cr.id };
      db.milestones.push(m);
      cr.status = 'quoted'; cr.amount = amount; cr.newMilestone = m.id;
      append(m.id, 'change_request_quoted', s.user, amount, { from: base.id });
      return done(s, method, path, 201, 'quoted', 6, 'New milestone drafted · PKR ' + amount.toLocaleString('en-US'), m);
    }

    if (parts[0] !== 'milestones') return done(s, method, path, 404, 'no_route', 2, 'Unknown route');
    const m = db.milestones.find(x => x.id === parts[1]);
    const action = parts[2];

    // GET /milestones/:id  (RLS demo)
    if (method === 'GET' && !action) {
      if (!m || !visibleMilestone(m, s)) return done(s, method, path, 404, 'not_found', 3, 'Row-level security hid this contract');
      return done(s, method, path, 200, 'ok', 3, m.title, m);
    }

    // dispute / resolve
    if (action === 'dispute') {
      if (!m || !visibleMilestone(m, s)) return done(s, method, path, 404, 'not_found', 3, 'Not visible to you');
      if (!['funded', 'submitted', 'approved'].includes(m.state)) return done(s, method, path, 409, 'illegal_transition', 4, 'Only money in escrow can be disputed');
      if (m.disputed) return done(s, method, path, 409, 'already_disputed', 4, 'Already in dispute');
      m.disputed = true; m.disputeNote = String(body.note || '').slice(0, 200);
      append(m.id, 'dispute_raised', s.user, 0, { note: m.disputeNote });
      return done(s, method, path, 200, 'frozen', 6, 'Escrow frozen until resolved');
    }
    if (action === 'resolve') {
      if (s.role !== 'admin') return done(s, method, path, 403, 'forbidden_role', 2, 'Only an admin can resolve disputes');
      if (!m || !m.disputed) return done(s, method, path, 409, 'not_disputed', 4, 'Nothing to resolve');
      m.disputed = false;
      append(m.id, 'dispute_resolved', 'admin', 0);
      return done(s, method, path, 200, 'resolved', 6, 'Escrow unfrozen');
    }

    const rule = RULES[action];
    if (!rule) return done(s, method, path, 404, 'no_route', 2, 'Unknown action');

    // 2. role guard
    if (s.role !== rule.role) {
      const why = rule.role === 'system' ? 'Only the system releases money, and only after approval' : 'Only the ' + rule.role + ' can ' + action;
      return done(s, method, path, 403, 'forbidden_role', 2, why);
    }
    // 3. row-level security
    if (!m || !visibleMilestone(m, s)) return done(s, method, path, 404, 'not_found', 3, 'Row-level security hid this milestone');
    // 4. state machine
    if (m.disputed) return done(s, method, path, 423, 'frozen_by_dispute', 4, 'Escrow is frozen by a dispute');
    if (m.state !== rule.from) {
      return done(s, method, path, 409, 'illegal_transition', 4,
        'State is ' + m.state.toUpperCase() + ', ' + action + ' needs ' + rule.from.toUpperCase());
    }
    const c = contractOf(m);
    if (c.status !== 'active') return done(s, method, path, 409, 'contract_not_accepted', 4, 'The contract has to be accepted first');

    if (action === 'revision') {
      const note = String(body.note || '').trim().slice(0, 300);
      if (!note) return done(s, method, path, 422, 'invalid_input', 2, 'Say what should change');
      if (isNewScope(note) || m.rev >= c.revisions) {
        const cr = { id: 'cr' + (++db.seq), milestone: m.id, note, status: 'awaiting_quote', reason: isNewScope(note) ? 'new_scope' : 'no_revisions_left', at: new Date().toISOString() };
        db.changeRequests.push(cr);
        append(m.id, 'change_request_opened', s.user, 0, { note, reason: cr.reason });
        return done(s, method, path, 202, cr.reason, 4, cr.reason === 'new_scope' ? 'New scope found: sent to the contractor to price' : 'No included revisions left: sent as a paid change request', cr);
      }
      m.rev += 1; m.state = 'funded';
      append(m.id, 'revision_requested', s.user, 0, { note, used: m.rev + '/' + c.revisions });
      return done(s, method, path, 200, 'ok', 6, 'Revision ' + m.rev + ' of ' + c.revisions);
    }

    m.state = rule.to;
    if (action === 'fund') append(m.id, 'funded', s.user, m.amount);
    if (action === 'submit') { m.version += 1; append(m.id, 'submitted', s.user, 0, { file: 'v' + m.version }); }
    if (action === 'approve') {
      append(m.id, 'approved', s.user, 0);
      logReq(s, method, path, 200, 'ok', 6, 'Approved');
      return api('POST', '/milestones/' + m.id + '/release', {}, { role: 'system' });
    }
    if (action === 'release') {
      const t = taxFor(c.type, m.amount);
      m.releasedAt = new Date().toISOString();
      const le = append(m.id, 'released', 'system', m.amount, { tax: t.tax, net: t.net, type: c.type });
      db.taxRecords.push({ milestone: m.id, ...t, at: m.releasedAt, entry: le.id });
      return done(s, method, path, 200, 'released', 6, c.type + ' · tax PKR ' + t.tax.toLocaleString('en-US'), t);
    }
    return done(s, method, path, 200, 'ok', 6, rule.from + ' → ' + rule.to);
  }

  // Demo only: change a row directly in the database, bypassing the app and the trigger,
  // to show that the hash chain still detects it.
  function corruptDirectly() {
    const e = db.ledger.find(x => x.event === 'released');
    if (!e) return;
    e.amount = 1;
    logReq({ role: 'admin' }, 'SQL', 'raw UPDATE (trigger bypassed)', 500, 'chain_broken', 6, 'Hash chain broke at entry #' + e.id);
    save();
  }

  // Demo accounts: sign-in by email, no password (prototype only).
  function signup(b) {
    const name = String(b.name || '').trim().slice(0, 60), email = String(b.email || '').trim().toLowerCase().slice(0, 80);
    const role = b.role === 'client' ? 'client' : 'contractor';
    if (!name) return { ok: false, note: 'Add your name or company name' };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, note: 'Add a valid email' };
    const ex = Object.values(db.users).find(u => u.email === email);
    if (ex && !ex.invited) return { ok: false, note: 'An account with this email already exists. Sign in instead.' };
    if (ex && ex.role !== role) return { ok: false, note: 'You were invited as a ' + ex.role + '. Pick that role to continue.' };
    const u = ex || (db.users['u' + (++db.seq)] = { id: 'u' + db.seq });
    Object.assign(u, { name, email, role, country: String(b.country || 'PK'), pseb: String(b.pseb || '').trim(), invited: false });
    save();
    return { ok: true, user: u };
  }
  function login(email) {
    email = String(email || '').trim().toLowerCase();
    const u = Object.values(db.users).find(x => x.email === email);
    if (!u) return { ok: false, note: 'No account with that email. Create one instead.' };
    if (u.invited) { u.invited = false; save(); }
    return { ok: true, user: u };
  }

  function init() { db = load() || seed(); }
  function reset() { localStorage.removeItem(KEY); seed(); }

  return {
    init, reset, reload, api, signup, login, verifyChain, taxFor, incomeType, isNewScope, corruptDirectly, sha256, utf8,
    STATES, RULES, NODES, TAX_RATES,
    get db() { return db; }, get lastRequest() { return lastRequest; },
    contractOf, visibleMilestone, visibleContract, KEY,
  };
})();
