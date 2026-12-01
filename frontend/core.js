'use strict';
/* MilePay app core: utilities, accounts, router, events. Page renderers live in pages/*.js; main.js starts the app. */
/* ---------------- utilities ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pkr = n => 'PKR ' + Math.round(n).toLocaleString('en-US');
const num = n => Math.round(n).toLocaleString('en-US');
const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const fmtTime = iso => { const d = new Date(iso); const today = new Date(); return d.toDateString() === today.toDateString() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : fmtDate(iso) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
const COUNTRIES = { US: 'United States', GB: 'United Kingdom', AE: 'United Arab Emirates', CA: 'Canada', AU: 'Australia', DE: 'Germany', SA: 'Saudi Arabia', PK: 'Pakistan' };
const LOCK = '<rect x="4" y="10.5" width="16" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>';
const UNLOCK = '<rect x="4" y="10.5" width="16" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 7.5-2"/>';
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" stroke-width="2.5"><path d="M5 12l5 5 9-10"/></svg>';
const icon = (p, size = 16, color = '#a3a3a3', w = 2.2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round">${p}</svg>`;
const brand = () => `<a href="#/" class="brand">${icon(LOCK, 20, '#f5f5f5', 2.4)}MilePay</a>`;
const STATE_DOT = { draft: '', funded: 'lock', submitted: 'lock', approved: 'lock', released: 'ok' };
const stateLabel = s => s[0].toUpperCase() + s.slice(1);
const statePill = m => m.disputed ? `<span class="state"><span class="dot stop"></span>Disputed</span>` : `<span class="state"><span class="dot ${STATE_DOT[m.state]}"></span>${stateLabel(m.state)}</span>`;

/* ---------------- accounts & session ---------------- */
// Demo accounts the landing page and sign-in screen offer. Every account has one role, like a real product.
const DEMO = [
  { id: 'nm', hint: 'Has new work waiting for review' },
  { id: 'es', hint: 'Has a new contract invitation' },
  { id: 'bm', hint: 'Waiting for EditSide to accept' },
];
let session = null;
function loadSession() {
  try { const s = JSON.parse(localStorage.getItem('milepay-session2') || 'null'); if (s && MP.db.users[s.user]) session = { user: s.user, role: MP.db.users[s.user].role }; } catch (e) { session = null; }
}
function signIn(userId) {
  const u = MP.db.users[userId];
  session = u ? { user: u.id, role: u.role } : null;
  try { localStorage.setItem('milepay-session2', JSON.stringify(session)); } catch (e) { }
}
function signOut() { session = null; try { localStorage.removeItem('milepay-session2'); } catch (e) { } }
const me = () => session && MP.db.users[session.user];
const isClient = () => session && session.role === 'client';
const otherRole = () => isClient() ? 'contractor' : 'client';
const roleWord = r => r === 'client' ? 'Client' : 'Contractor';
const initials = n => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
function call(method, path, body, s) {
  const r = MP.api(method, path, body, s === undefined ? session : s);
  if (!r.ok) toast(r.status === 202 ? 'lock' : 'stop', r.status === 202 ? 'Sent as a change request' : 'Not allowed', r.note);
  return r;
}

/* ---------------- toasts ---------------- */
function toast(kind, title, text) {
  const t = document.createElement('div');
  t.className = 'toast ' + (kind === 'ok' ? 'ok' : kind === 'stop' ? 'stop' : '');
  t.innerHTML = `<span class="dot ${kind}"></span><div><b>${esc(title)}</b><span>${esc(text || '')}</span></div>`;
  $('#toasts').prepend(t);
  setTimeout(() => t.remove(), 5200);
}
function shake(sel) { const el = $(sel); if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ---------------- data views (respect row-level visibility) ---------------- */
const myMilestones = () => MP.db.milestones.filter(m => MP.visibleMilestone(m, session));
const myContracts = () => MP.db.contracts.filter(c => MP.visibleContract(c, session));
const clientOf = c => MP.db.users[c.client];
const ledgerFor = id => MP.db.ledger.filter(e => e.milestone === id);
const myLedger = () => { const ids = new Set(myMilestones().map(m => m.id)); return MP.db.ledger.filter(e => ids.has(e.milestone)); };
const myTax = () => { const ids = new Set(myMilestones().map(m => m.id)); return MP.db.taxRecords.filter(t => ids.has(t.milestone)); };
const EVENT_TEXT = {
  created: ['Milestone created', ''], funded: ['Funded into escrow', 'lock'], submitted: ['Work submitted', 'lock'],
  approved: ['Approved by client', 'ok'], released: ['Released', 'ok'], revision_requested: ['Revision requested', 'lock'],
  change_request_opened: ['Change request opened', 'lock'], change_request_quoted: ['Change request quoted', 'lock'],
  dispute_raised: ['Dispute raised · escrow frozen', 'stop'], dispute_resolved: ['Dispute resolved', 'ok'],
  terms_accepted: ['Contract accepted', 'ok'], terms_declined: ['Contract declined', 'stop'],
};
const who = id => id === 'system' ? 'MilePay' : id === 'admin' ? 'Admin' : (MP.db.users[id] ? MP.db.users[id].name : id);
function eventLine(e) {
  const [t, dot] = EVENT_TEXT[e.event] || [e.event, ''];
  let extra = '';
  if (e.event === 'funded' || e.event === 'released' || e.event === 'created' || e.event === 'change_request_quoted') extra = pkr(e.amount);
  if (e.event === 'submitted') extra = e.data.file && e.data.file.endsWith('.mp4') ? e.data.file : 'final_cut_' + e.data.file + '.mp4';
  if (e.data && e.data.note) extra = '“' + e.data.note + '”';
  return { t, dot, extra };
}

/* ---------------- router ---------------- */
let justReleased = null;
let draft = null; // new-contract form state
let signupRole = null;

function route() {
  if (location.hash && !location.hash.startsWith('#/')) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else location.hash = '#/';
    return;
  }
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const qrole = new URLSearchParams(qs || '').get('role');
  if (path === '/signup' && (qrole === 'client' || qrole === 'contractor')) signupRole = qrole;
  const p = path.split('/').filter(Boolean);
  clearTimers();
  window.scrollTo(0, 0);
  const inApp = ['app', 'new', 'c', 'm', 'ledger', 'log', 'welcome'].includes(p[0]);
  if (inApp && !session) { location.hash = '#/signin'; return; }
  if (p[0] === 'ledger' && isClient()) { location.hash = '#/app'; return; }
  if ((p[0] === 'signin' || p[0] === 'signup') && session) { location.hash = '#/app'; return; }
  let html;
  if (!p.length) html = landing();
  else if (p[0] === 'pricing') html = pricingPage();
  else if (p[0] === 'faq') html = faqPage();
  else if (p[0] === 'signup') html = signupPage();
  else if (p[0] === 'signin') html = signinPage();
  else if (p[0] === 'welcome') html = welcomePage();
  else if (p[0] === 'app') html = shell('home', homePage());
  else if (p[0] === 'new') html = shell('new', newContractPage());
  else if (p[0] === 'c') html = shell('home', contractPage(p[1]));
  else if (p[0] === 'm') html = shell('home', milestonePage(p[1]));
  else if (p[0] === 'ledger') html = shell('ledger', ledgerPage());
  else if (p[0] === 'log') html = shell('log', logPage());
  else if (p[0] === 'architecture') html = session ? shell('', architecturePage()) : mnav('') + `<div style="padding:40px 72px 80px">${architecturePage()}</div>`;
  else html = landing();
  $('#app').innerHTML = html;
  document.title = 'MilePay' + (p[0] ? ' · ' + ({ pricing: 'Pricing', faq: 'FAQ', signup: 'Create account', signin: 'Sign in', welcome: 'Welcome', app: 'Home', new: 'New contract', c: 'Contract', m: 'Milestone', ledger: 'Tax ledger', log: 'Activity', architecture: 'Stack & API flow' }[p[0]] || '') : '');
  renderDemo(inApp || p[0] === 'architecture');
  after(p);
}
function rerender() { const y = window.scrollY; route(); window.scrollTo(0, y); }
function after(p) {
  if (p[0] === 'm' && justReleased === p[1]) { justReleased = null; setTimeout(() => { const v = $('.vid'); if (v) v.classList.add('clean'); }, 350); }
  if (p[0] === 'architecture') animateTrace();
  if (p[0] === 'new') updatePreview();
  siteAfter(!p.length ? 'landing' : p[0]);
}

/* ---------------- events ---------------- */
const DEMO_FOR = { client: 'nm', contractor: 'es' };
document.addEventListener('click', e => {
  const href = e.target.closest('[data-href]');
  const a = e.target.closest('[data-act]');
  if (!a && href && !e.target.closest('a,button,input')) { location.hash = href.dataset.href; return; }
  if (!a) return;
  const act = a.dataset.act;
  if (act === 'try') {
    e.preventDefault();
    signIn(DEMO_FOR[a.dataset.role] || 'nm');
    toast('', 'Signed in as ' + me().name, roleWord(me().role) + ' demo account. Use “Switch account” to see the other side.');
    location.hash = a.dataset.to || '#/app';
  }
  if (act === 'pickrole') { signupRole = a.dataset.role || null; route(); }
  if (act === 'signup') {
    const f = $('#sform');
    const r = MP.signup({ name: f.name.value, email: f.email.value, country: f.country.value, pseb: f.pseb ? f.pseb.value : '', role: signupRole });
    if (!r.ok) { toast('stop', 'Check your details', r.note); return; }
    signIn(r.user.id); signupRole = null; draft = null;
    const invites = MP.db.contracts.filter(k => k.status === 'pending' && (k.client === r.user.id || k.contractor === r.user.id)).length;
    toast('ok', 'Account created', invites ? 'You have ' + invites + ' contract invitation waiting.' : 'One last screen: how it works for you.');
    location.hash = '#/welcome';
  }
  if (act === 'signin') {
    const r = MP.login(($('#ie') || {}).value);
    if (!r.ok) { toast('stop', 'Couldn\'t sign in', r.note); return; }
    signIn(r.user.id); location.hash = '#/app';
  }
  if (act === 'demo') {
    e.preventDefault();
    signIn(a.dataset.id); draft = null;
    toast('', 'Signed in as ' + me().name, roleWord(me().role) + ' account');
    if (location.hash === '#/app') rerender(); else location.hash = '#/app';
  }
  if (act === 'newacc') { e.preventDefault(); signOut(); signupRole = null; location.hash = '#/signup'; }
  if (act === 'signout') { signOut(); location.hash = '#/'; }
  if (act === 'msadd') { readDraft(); draft.milestones.push({ title: '', amount: 50000 }); rerender(); }
  if (act === 'msdel') { readDraft(); if (draft.milestones.length > 1) draft.milestones.splice(Number(a.dataset.i), 1); rerender(); }
  if (act === 'createcontract') {
    readDraft();
    const r = call('POST', '/contracts', draft);
    if (r.ok) { toast('ok', 'Invite sent to ' + draft.otherName.trim(), 'They\'ll see contract #' + r.data.no + ' when they sign in with ' + draft.otherEmail.trim() + '.'); draft = null; location.hash = '#/c/' + r.data.id; }
  }
  if (act === 'accept' || act === 'decline') {
    const r = call('POST', '/contracts/' + a.dataset.id + '/' + act, {});
    if (r.ok) toast(act === 'accept' ? 'ok' : '', act === 'accept' ? 'Contract accepted' : 'Contract declined', act === 'accept' ? (isClient() ? 'Next: lock the first milestone in escrow.' : 'Next: the client locks the first milestone in escrow.') : 'The other side has been told.');
    rerender();
  }
  if (act === 'copylink') { try { navigator.clipboard.writeText(location.origin + location.pathname + '#/signup'); } catch (err) { } toast('ok', 'Invite link copied', 'Send it on WhatsApp or email. They sign up with the invited email.'); }
  if (act === 'do') {
    const r = call('POST', '/milestones/' + a.dataset.id + '/' + a.dataset.a, {});
    if (r.ok) {
      if (a.dataset.a === 'approve') { justReleased = a.dataset.id; toast('ok', 'Approved and paid', pkr(r.data.net) + ' released to the contractor. Tax ' + pkr(r.data.tax) + ' recorded.'); }
      if (a.dataset.a === 'fund') toast('ok', 'Money locked in escrow', 'The contractor has been told they can start.');
      if (a.dataset.a === 'submit') toast('ok', 'Work submitted', 'The client sees a watermarked preview and will review it.');
    } else shake('#actions');
    rerender();
  }
  if (act === 'revision') {
    const note = ($('#revnote') || {}).value || '';
    const r = call('POST', '/milestones/' + a.dataset.id + '/revision', { note });
    if (r.status === 200) toast('ok', 'Revision requested', 'The contractor will send a new version.');
    if (r.ok || r.status === 202) rerender(); else shake('#actions');
  }
  if (act === 'dispute') {
    const note = ($('#revnote') || {}).value || 'Work does not match the agreed brief.';
    const r = call('POST', '/milestones/' + a.dataset.id + '/dispute', { note });
    if (r.ok) toast('stop', 'Dispute raised', 'The money is paused until it\'s resolved.');
    rerender();
  }
  if (act === 'resolve') { const r = call('POST', '/milestones/' + a.dataset.id + '/resolve', {}, { role: 'admin' }); if (r.ok) toast('ok', 'Dispute resolved', 'Things can move again.'); rerender(); }
  if (act === 'quote') {
    const amount = Number(($('#q_' + a.dataset.id) || {}).value);
    const r = call('POST', '/change-requests/' + a.dataset.id + '/quote', { amount });
    if (r.ok) toast('ok', 'Price sent', 'A new milestone for ' + pkr(amount) + ' was added. The client locks it before you start.');
    rerender();
  }
  if (act === 'remind') toast('ok', 'Reminder sent', 'The client got a link to lock this milestone.');
  if (act === 'csv') downloadCsv();
  if (act === 'demohide') { demoShown = false; renderDemo(false); }
  if (act === 'attack') attack(a.dataset.k);
  if (act === 'archtab') window.open(location.pathname + '#/architecture', '_blank');
  if (act === 'reset') { MP.reset(); loadSession(); if (!session) signIn('nm'); draft = null; toast('ok', 'Demo reset', 'All data is back to the starting point.'); rerender(); }
});
document.addEventListener('input', e => { if (e.target.closest('#cform')) { readDraft(); updatePreview(); } });
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select')) return;
  if (e.key === 'd' || e.key === 'D') { demoShown = !demoShown; const p = (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]); renderDemo(['app', 'new', 'c', 'm', 'ledger', 'log', 'architecture'].includes(p)); }
});
window.addEventListener('storage', e => { if (e.key === MP.KEY) { MP.reload(); rerender(); } });
window.addEventListener('hashchange', route);

