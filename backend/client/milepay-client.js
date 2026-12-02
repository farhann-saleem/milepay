/*
  MilePay client: the only file the frontend needs to talk to the real backend.

  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>
  <script src="milepay-client.js"></script>
  <script>
    const api = MilePay.create({ url: 'https://<project>.supabase.co', key: '<publishable/anon key>' });
  </script>

  Every write returns the same shape as the prototype's MP.api():
    { ok, status, code, note, data }
  Reads return { ok, data, note }.
  All rules (role guard, row-level security, state machine, tax, insert-only ledger)
  run inside Postgres. Nothing here can bypass them.
*/
(function (global) {
  'use strict';

  const DEMO = {
    northwind:  'ops@northwind.example',
    lumen:      'team@lumen.example',
    karachi:    'hello@karachithreads.example',
    brightside: 'jo@brightside.example',
    editside:   'hello@editside.example',
    auditor:    'auditor@milepay.example',
  };
  const DEMO_PASSWORD = 'MilePay-Demo-2026'; // demo accounts only, public on purpose

  const fail = (note, status, code) => ({ ok: false, status: status || 500, code: code || 'error', note: note || 'Something went wrong', data: null });
  const read = ({ data, error }) => error ? { ok: false, note: error.message, data: null } : { ok: true, data };

  function create(opts) {
    if (!global.supabase) throw new Error('Load supabase-js before milepay-client.js');
    const sb = global.supabase.createClient(opts.url, opts.key, { auth: { persistSession: true, autoRefreshToken: true } });

    async function rpc(fn, args) {
      const { data, error } = await sb.rpc(fn, args || {});
      if (error) return fail(error.message, 500, error.code || 'rpc_error');
      return data; // already { ok, status, code, note, data }
    }

    const api = {
      client: sb,
      DEMO, DEMO_PASSWORD,

      /* ---------- auth ---------- */
      async signUp({ name, email, password, role, country, pseb }) {
        name = String(name || '').trim(); email = String(email || '').trim().toLowerCase();
        if (!name) return fail('Add your name or company name', 422, 'invalid_input');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Add a valid email', 422, 'invalid_input');
        if (String(password || '').length < 8) return fail('Password needs at least 8 characters', 422, 'invalid_input');
        const { data, error } = await sb.auth.signUp({
          email, password,
          options: { data: { display_name: name, role: role === 'client' ? 'client' : 'contractor', country: country || 'PK', pseb: pseb || '' } },
        });
        if (error) return fail(error.message, error.status || 400, 'auth_error');
        if (!data.session) return { ok: true, status: 200, code: 'confirm_email', note: 'Check your email to confirm, then sign in', data: data.user };
        return { ok: true, status: 201, code: 'signed_up', note: 'Welcome to MilePay', data: await api.me().then((r) => r.data) };
      },
      async signIn(email, password) {
        const { error } = await sb.auth.signInWithPassword({ email: String(email || '').trim().toLowerCase(), password: password || '' });
        if (error) return fail(error.message === 'Invalid login credentials' ? 'Wrong email or password' : error.message, 401, 'auth_error');
        return { ok: true, status: 200, code: 'signed_in', note: 'Signed in', data: await api.me().then((r) => r.data) };
      },
      signInDemo(who) { return api.signIn(DEMO[who] || who, DEMO_PASSWORD); },
      async signOut() { await sb.auth.signOut(); return { ok: true, status: 200, code: 'signed_out', note: 'Signed out', data: null }; },
      async session() { const { data } = await sb.auth.getSession(); return data.session; },
      onAuthChange(cb) { return sb.auth.onAuthStateChange((_e, s) => cb(s)); },
      async me() {
        const { data: u } = await sb.auth.getUser();
        if (!u || !u.user) return { ok: false, note: 'Not signed in', data: null };
        return read(await sb.from('profiles').select('*').eq('id', u.user.id).single());
      },
      updateProfile(p) { return rpc('mp_update_profile', { p }); },

      /* ---------- reads (row-level security decides what comes back) ---------- */
      contracts() {
        return sb.from('contracts')
          .select('*, client:profiles!contracts_client_id_fkey(id,display_name,country,email), contractor:profiles!contracts_contractor_id_fkey(id,display_name,country,pseb_reg,email), milestones(*)')
          .order('created_at', { ascending: false }).order('n', { referencedTable: 'milestones' }).then(read);
      },
      contract(id) {
        return sb.from('contracts')
          .select('*, client:profiles!contracts_client_id_fkey(id,display_name,country,email), contractor:profiles!contracts_contractor_id_fkey(id,display_name,country,pseb_reg,email), milestones(*)')
          .eq('id', id).order('n', { referencedTable: 'milestones' }).maybeSingle()
          .then((r) => r.error || r.data ? read(r) : { ok: false, status: 404, note: 'Row-level security hid this contract', data: null });
      },
      async milestone(id) {
        const m = await sb.from('milestones')
          .select('*, contract:contracts(*, client:profiles!contracts_client_id_fkey(id,display_name,country), contractor:profiles!contracts_contractor_id_fkey(id,display_name,country,pseb_reg)), deliverables(*), change_requests!change_requests_milestone_id_fkey(*), tax_record:tax_records(*)')
          .eq('id', id).maybeSingle();
        if (m.error) return read(m);
        if (!m.data) return { ok: false, status: 404, note: 'Row-level security hid this milestone', data: null };
        const log = await sb.from('ledger_entries').select('*').eq('milestone_id', id).order('id');
        m.data.ledger = log.data || [];
        return { ok: true, data: m.data };
      },
      ledger(limit) { return sb.from('ledger_entries').select('*').order('id', { ascending: false }).limit(limit || 200).then(read); },
      taxRecords() { return sb.from('tax_records').select('*, milestone:milestones(title, contract_id)').order('created_at', { ascending: false }).then(read); },
      taxRates() { return sb.from('tax_rates').select('*').order('income_type').order('sort').then(read); },
      requests(limit) { return sb.from('request_log').select('*').order('id', { ascending: false }).limit(limit || 40).then(read); },
      changeRequests() { return sb.from('change_requests').select('*').order('created_at', { ascending: false }).then(read); },

      /* ---------- writes (Postgres functions; same response shape as MP.api) ---------- */
      createContract(body) { return rpc('mp_create_contract', { p: body }); },
      acceptContract(id) { return rpc('mp_respond_contract', { p_contract: id, p_accept: true }); },
      declineContract(id) { return rpc('mp_respond_contract', { p_contract: id, p_accept: false }); },
      act(milestoneId, action, extra) {
        extra = extra || {};
        return rpc('mp_action', { p_milestone: milestoneId, p_action: action, p_note: extra.note || null, p_file: extra.file || null });
      },
      fund(id) { return api.act(id, 'fund'); },
      approve(id) { return api.act(id, 'approve'); },
      revision(id, note) { return api.act(id, 'revision', { note }); },
      dispute(id, note) { return api.act(id, 'dispute', { note }); },
      release(id) { return api.act(id, 'release'); }, // always 403: only the System releases (blocked-attempt demo)
      resolveDispute(id) { return rpc('mp_resolve_dispute', { p_milestone: id }); },
      quoteChangeRequest(id, amount) { return rpc('mp_quote_change_request', { p_cr: id, p_amount: Number(amount) }); },
      setTaxRate(type, component, rate) { return rpc('mp_set_tax_rate', { p_type: type, p_component: component, p_rate: Number(rate) }); },
      taxPreview(country, amount) { return sb.rpc('mp_tax_preview', { p_country: country, p_gross: Number(amount) || 0 }).then(read); },
      tamper() { return rpc('mp_tamper_demo'); },
      verifyChain() { return sb.rpc('mp_verify_chain').then(read); },

      /* ---------- files: upload the deliverable, then submit ---------- */
      async submit(milestoneId, file, previewFile) {
        if (!file) return fail('Pick a file to upload', 422, 'invalid_input');
        const m = await sb.from('milestones').select('version').eq('id', milestoneId).maybeSingle();
        if (!m.data) return fail('Row-level security hid this milestone', 404, 'not_found');
        const v = 'v' + (m.data.version + 1);
        const safe = (n) => String(n || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
        const path = `${milestoneId}/${v}/${Date.now()}-${safe(file.name)}`;
        const up = await sb.storage.from('deliverables').upload(path, file, { upsert: false, contentType: file.type || undefined });
        if (up.error) return fail(/row-level|policy|unauthorized/i.test(up.error.message) ? 'Only the contractor can upload, and only while the milestone is Funded' : up.error.message, 403, 'upload_refused');
        let preview_path = null;
        if (previewFile) {
          preview_path = `${milestoneId}/${v}/preview/${Date.now()}-${safe(previewFile.name)}`;
          const pu = await sb.storage.from('deliverables').upload(preview_path, previewFile, { upsert: false, contentType: previewFile.type || undefined });
          if (pu.error) preview_path = null;
        }
        return api.act(milestoneId, 'submit', { file: { path, preview_path, name: file.name } });
      },
      // Short-lived link. Storage policy: client gets previews after submit, the clean original only after Released.
      async fileUrl(path, seconds) {
        const { data, error } = await sb.storage.from('deliverables').createSignedUrl(path, seconds || 120);
        if (error) return { ok: false, status: 403, note: 'Locked until the milestone is released', data: null };
        return { ok: true, data: data.signedUrl };
      },
    };
    return api;
  }

  global.MilePay = { create, DEMO };
})(typeof window !== 'undefined' ? window : globalThis);
