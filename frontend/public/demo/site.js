'use strict';
/* MilePay marketing pages: landing, pricing, FAQ. Loaded before app.js; app.js routes to these. */

let timers = [];
let cleanups = [];
(function initTheme() {
  let t = null;
  try { t = localStorage.getItem('milepay-theme'); } catch (e) { }
  const q = /[?&]theme=(light|dark)/.exec(location.search); if (q) t = q[1];
  if (!t) t = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
})();
function toggleTheme() {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('milepay-theme', t); } catch (e) { }
}
const themeBtn = () => `<button class="themebtn" data-act="theme" title="Switch light / dark" aria-label="Switch light or dark mode"><svg class="moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg><svg class="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>`;
if (/[?&]shot=1/.test(location.search)) document.documentElement.classList.add('noanim');
const every = (fn, ms) => timers.push(setInterval(fn, ms));
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
function clearTimers() { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; cleanups.forEach(f => f()); cleanups = []; }

// Split text into animated words. Chips passed as {html} keep their own entrance.
function kin(parts, start = 0) {
  let i = start;
  return parts.map(p => typeof p === 'string'
    ? p.split(' ').filter(Boolean).map(w => `<span class="kw" style="--i:${i++}">${w}</span>`).join(' ')
    : p.html.replace('class="ic', `style="--i:${i++}" class="ic`)).join(' ');
}
const words = (text) => text.split(' ').map((w, i) => `<span class="kw" style="--i:${i}">${w}</span>`).join(' ');

const EVI = {
  created: '<path d="M12 5v14M5 12h14"/>',
  funded: '<rect x="4" y="10.5" width="16" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  submitted: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',
  approved: '<path d="M5 12l5 5 9-10"/>',
  released: '<rect x="4" y="10.5" width="16" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 7.5-2"/>',
  blocked: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  revision_requested: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>',
  change_request_opened: '<path d="M4 6h16M4 12h10M4 18h7"/><path d="M18 15v6M15 18h6"/>',
  change_request_quoted: '<path d="M4 6h16M4 12h10M4 18h7"/><path d="M18 15v6M15 18h6"/>',
  dispute_raised: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  dispute_resolved: '<path d="M5 12l5 5 9-10"/>',
  terms_accepted: '<path d="M4 12l4 4 8-9"/><path d="M14 15l1.5 1.5L21 10"/>',
  terms_declined: '<circle cx="12" cy="12" r="8"/><path d="M9 9l6 6M15 9l-6 6"/>',
};
const evi = k => `<span class="evi"><svg viewBox="0 0 24 24">${EVI[k] || EVI.created}</svg></span>`;

/* ---------------- shared marketing chrome ---------------- */
function mnav(active) {
  const l = (href, label, key, extra = '') => `<a href="${href}"${extra} style="${active === key ? 'color:#fff' : ''}">${label}</a>`;
  return `<svg width="0" height="0" style="position:absolute"><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="22" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g"/><feBlend in="SourceGraphic" in2="g"/></filter></svg>
<div class="nav glass" id="nav-home">${brand()}
<div class="links">${l('#/?s=how', 'How it works', 'how')}${l('#/?s=apps', 'Community', 'apps')}${l('#/pricing', 'Pricing', 'pricing')}${l('#/faq', 'FAQ', 'faq')}</div>
<div class="right">${themeBtn()}<a href="#/signin">Sign in</a><a class="btn sm light" href="#/signup">Get started</a></div></div>`;
}
function mfoot() {
  return `<footer class="mfoot"><div>${brand()}<p>Milestone escrow and a tax-compliance ledger for Pakistan's freelancers and micro-agencies.</p></div>
<div><h5>Product</h5><a href="#/?s=how">How it works</a><a href="#/pricing">Pricing</a><a href="#/?s=apps">Community</a></div>
<div><h5>Try it</h5><a href="#" data-act="try" data-role="client">As a Client</a><a href="#" data-act="try" data-role="contractor">As a Contractor</a><a href="#/signin">Sign in</a><a href="#/signup">Create an account</a></div>
<div><h5>Help</h5><a href="#/faq">FAQ</a><a href="#/?s=tax">Tax ledger</a><span style="color:var(--text-3);font-size:13px">IntraTech 3.0 prototype · demo data</span></div></footer>`;
}

// Full-colour official logos (from svgl.app), stored in img/logos.
// The section shows where MilePay's users come from: clients on the left, contractors on the right.
const LOGOS = {
  linkedin: 'LinkedIn', instagram: 'Instagram', facebook: 'Facebook', x: 'X', youtube: 'YouTube', whatsapp: 'WhatsApp',
  behance: 'Behance', dribbble: 'Dribbble', github: 'GitHub', tiktok: 'TikTok', discord: 'Discord', reddit: 'Reddit',
};
// White-mark logos (the dark-background variant). They are not re-inverted in light mode, so they turn dark there.
const MONO = new Set(['github', 'x', 'tiktok']);
const logo = (k, size = 26) => `<img class="lg${MONO.has(k) ? ' mono' : ''}" src="img/logos/${k}.svg" width="${size}" height="${size}" alt="${LOGOS[k]}" loading="lazy">`;
const APPS_IN = ['linkedin', 'instagram', 'facebook', 'x', 'youtube', 'whatsapp'];   // where clients come from
const APPS_OUT = ['behance', 'dribbble', 'github', 'tiktok', 'discord', 'reddit'];  // where contractors come from
const APP_TEXT = {
  linkedin: 'A founder messages you about a project. Send a MilePay link so the budget is locked first.',
  instagram: 'A brand DMs you after seeing a post. Turn the chat into milestones with money held up front.',
  facebook: 'Found work in a group? Move it here so payment does not rest on trust alone.',
  x: 'A thread turns into a gig. Share your MilePay link so the client can fund the first milestone.',
  youtube: 'A creator needs an editor. They fund each video as a milestone and release it on approval.',
  whatsapp: 'Many deals start with a forwarded number. Paste the MilePay link into the same chat.',
  behance: 'Designers bring their portfolio, so clients see past work before funding a milestone.',
  dribbble: 'Found a designer here? Hire them through MilePay and pay per approved milestone.',
  github: 'Developers link their repos. The client releases payment when the work is approved.',
  tiktok: 'Short-form editors show their cuts here. Book one and pay per finished video.',
  discord: 'Creator and developer servers share gigs. Post a MilePay link to keep the deal safe.',
  reddit: 'Hiring threads bring offers from strangers. Move the deal here before any work starts.',
};
function integrations() {
  const W = 1000, H = 470, cx = 500, cy = 235, hub = 64;
  const ys = (n) => { const gap = n > 5 ? 78 : 90; return Array.from({ length: n }, (_, i) => cy + (i - (n - 1) / 2) * gap); };
  const L = ys(APPS_IN.length), R = ys(APPS_OUT.length);
  const lx = 190, rx = 810, node = 30;
  const curve = (x1, y1, x2, y2) => `M${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`;
  const fan = (i, n) => cy + (i - (n - 1) / 2) * 6;
  const paths = [
    ...L.map((y, i) => ({ d: curve(lx + node, y, cx - hub, fan(i, L.length)), k: APPS_IN[i], dir: 'in' })),
    ...R.map((y, i) => ({ d: curve(cx + hub, fan(i, R.length), rx - node, y), k: APPS_OUT[i], dir: 'out' })),
  ];
  const tile = (k, x, y) => `<div class="itile" data-k="${k}" style="left:${x / W * 100}%;top:${y / H * 100}%">${logo(k)}</div>`;
  const item = (k, who) => `<div class="appi" data-k="${k}"><span class="ai2">${logo(k, 24)}</span><div><b>${LOGOS[k]}<em class="who">${who}</em></b><span>${APP_TEXT[k]}</span></div></div>`;
  return `<section class="sec" id="apps"><span class="tagc">Where users come from</span>
<h2 class="reveal">${words('Clients and contractors,')}<br>${words('from wherever they already are.')}</h2>
<p class="lead" style="font-size:19px;max-width:640px">Clients find you on LinkedIn, Instagram or a WhatsApp forward. Contractors show their work on Behance, GitHub or TikTok. Wherever you meet, the deal and the money move into MilePay.</p>
<div style="display:flex;gap:10px;margin-top:26px"><button class="btn light sm" data-act="try" data-role="client">Try as a client</button><button class="btn sm glassbtn" data-act="try" data-role="contractor">Try as a contractor</button></div>
<div class="appcard">
<div class="diagram"><span class="dcap" style="left:${lx / W * 100}%">Clients come from</span><span class="dcap" style="left:${rx / W * 100}%">Contractors come from</span><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
${paths.map((p, i) => `<path class="wire" data-k="${p.k}" d="${p.d}"/><path class="spark ${p.dir}" data-k="${p.k}" d="${p.d}" pathLength="100" style="animation-delay:${((i * 0.37) % 2.6).toFixed(2)}s"/>`).join('')}
</svg>
${L.map((y, i) => tile(APPS_IN[i], lx, y)).join('')}${R.map((y, i) => tile(APPS_OUT[i], rx, y)).join('')}
<div class="ihub" style="left:50%;top:50%">${icon(LOCK, 22, '#f5f5f5', 2.4)}<span>MilePay</span></div></div>
<div class="appgrid">${APPS_IN.map(k => item(k, 'Clients')).join('')}${APPS_OUT.map(k => item(k, 'Contractors')).join('')}</div>
<p class="appnote">These are places where clients and contractors already meet. Share links and profile imports for them are on the MilePay roadmap. None of them is a live integration or a partner.</p>
</div></section>

`;
}
function appsHover() {
  document.querySelectorAll('.appi, .itile').forEach(el => {
    const k = el.dataset.k;
    el.addEventListener('pointerenter', () => document.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.add('hl')));
    el.addEventListener('pointerleave', () => document.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.remove('hl')));
  });
}

/* ---------------- landing ---------------- */
const HERO_SEQ = [
  { k: 'created', t: 'Milestone created', s: 'EditSide · PKR 150,000', state: 'draft' },
  { k: 'funded', t: 'PKR 150,000 funded', s: 'Northwind · locked in escrow', state: 'funded' },
  { k: 'submitted', t: 'Final cut v3 submitted', s: 'EditSide · watermarked preview', state: 'submitted' },
  { k: 'blocked', t: 'Release attempt blocked', s: 'Not approved yet · server refused', state: 'submitted', blocked: true },
  { k: 'approved', t: 'Approved by client', s: 'Northwind Media', state: 'approved' },
  { k: 'released', t: 'PKR 149,625 released', s: 'Tax PKR 375 recorded', state: 'released' },
];
const HOW = [
  ['Draft', 'Agree scope, price and revisions.', 'Both'],
  ['Funded', 'Client locks the money first.', 'Client'],
  ['Submitted', 'You deliver. Preview stays watermarked.', 'Contractor'],
  ['Released', 'Client approves. Money moves, tax is recorded.', 'Client → automatic'],
];
const STEP4 = ['draft', 'funded', 'submitted', 'released'];
// 4-step bar for the landing: Approved and Released happen together, so they share the last step.
function stepper4(state) {
  const i = state === 'approved' ? 3 : STEP4.indexOf(state);
  return STEP4.map((s, k) => {
    const cls = k < i || (k === 3 && state === 'released') ? 'done' : k === i ? 'now' : '';
    return `<span class="s ${cls}"><i>${cls === 'done' ? '✓' : cls === 'now' ? '' : k + 1}</i>${stateLabel(s)}</span>${k < 3 ? `<span class="ln ${k < i ? 'done' : ''}"></span>` : ''}`;
  }).join('');
}

function landing() {
  const flip = `<span class="flip" id="flipchip"><span>${icon(LOCK, 14, '#fcd38a', 2.6)}<span style="color:#fcd38a">In escrow</span></span><span class="below">${icon('<path d="M5 12l5 5 9-10"/>', 14, '#22c55e', 3)}<span style="color:#86efac">Released</span></span></span>`;
  return `${mnav('')}
<section class="hero"><div class="liquid"><i></i><i></i><i></i><i></i></div>
<span class="pill fadeup"><b>NEW</b>Milestone escrow and tax ledger for PSEB freelancers</span>
<h1 class="kin"><span class="row">${kin(['Where every', { html: '<span class="ic glass"><span class="thumb"><i style="background-image:url(img/p3.jpg)"></i><i style="background-image:url(img/p1.jpg)"></i><i style="background-image:url(img/p445.jpg)"></i></span></span>' }, 'milestone'])}</span>
<span class="row">${kin(['gets paid', { html: `<span class="ic paid glass"><span class="k"><b>PKR 150,000</b>Milestone 3</span><span class="v">${flip}</span></span>` }, 'on time.'], 4)}</span></h1>
<p class="sub fadeup" style="animation-delay:.7s">The client locks the money before you start. You get paid the day they approve.</p>
<div class="ctas fadeup doors" style="animation-delay:.85s"><a class="btn light" href="#/signup?role=client"><span>I'm hiring</span><small>Pay only when you approve</small></a><a class="btn glassbtn" href="#/signup?role=contractor"><span>I'm a freelancer</span><small>Get paid on time</small></a></div>
<p class="fine fadeup" style="animation-delay:1s">Just looking? <a href="#/signin" style="text-decoration:underline">Open a demo account</a></p>
</section>

<div class="fadeup" style="animation-delay:.9s"><div class="desk"><div class="photo"></div><div class="vignette"></div>
<div class="menubar"><b>Safari</b><span>File</span><span>Edit</span><span>View</span><span>Window</span>
<div class="r"><span style="display:flex;align-items:center;gap:7px" id="hmenu">${icon(LOCK, 13, '#e5e5e5', 2.4)}PKR 150,000 in escrow</span><span>${new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></div></div>
<div class="win glass" data-act="try" data-role="client" title="Open this milestone as the client">
<div class="bar"><span class="tl" style="background:#ff5f57"></span><span class="tl" style="background:#febc2e"></span><span class="tl" style="background:#28c840"></span><div class="url">milepay.app/milestones/m2</div></div>
<div class="wapp">
<div class="col"><div style="font-size:13px;color:var(--text-2)">EditSide Studio → Northwind Media</div>
<div class="d" style="font-size:23px;margin-top:6px;line-height:1.15">Final cut, colour, captions</div>
<div class="d" style="font-size:32px;margin-top:18px"><small style="font-family:Inter;font-size:14px;color:var(--text-3);margin-right:6px">PKR</small><span class="counter" id="hamt">150,000</span></div>
<div style="margin-top:14px;display:grid;gap:11px;font-size:13.5px;color:#d4d4d4">
<div style="display:flex;gap:10px;align-items:center" id="hstate">${icon(LOCK, 16, '#8a8a8a', 2)}Draft</div>
<div style="display:flex;gap:10px;align-items:center">${icon('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>', 16, '#8a8a8a', 2)}Client in USA · IT export</div>
<div style="display:flex;gap:10px;align-items:center">${icon('<path d="M4 7h16M4 12h16M4 17h10"/>', 16, '#8a8a8a', 2)}PSEB final tax 0.25%</div></div></div>
<div class="col"><div class="vid" id="hvid" style="height:286px"><span class="tag chip" id="htag">Watermarked until released</span><div class="wm">${'<span>MILEPAY · UNPAID</span>'.repeat(6)}</div></div>
<div class="steps" style="margin-top:18px" id="hsteps">${stepper4('draft')}</div></div>
<div class="col"><div class="d" style="font-size:17px;display:flex;justify-content:space-between">Transaction log <span style="font-family:Inter;font-size:12px;color:var(--text-3)">live</span></div>
<div class="hlog" id="hlog"></div></div>
</div></div></div></div>

<section class="sec howscroll" id="how"><div class="howsticky"><span class="tagc">How it works</span>
<h2 class="reveal">${words('Four steps. None skipped.')}</h2>
<div class="how"><div class="steplist" id="steplist">${HOW.map(([t, p, w], i) => `<div class="st2${i === 0 ? ' on' : ''}" data-act="howstep" data-i="${i}"><span class="pb"></span><div class="row"><span class="k">${i + 1}</span><h3>${t}</h3><span class="who3">${w}</span></div><p>${p}</p></div>`).join('')}
<div class="howprog"><i id="howbar"></i></div>
<div class="skipline"><b>Skip a step?</b> The server refuses and writes it in the log.</div></div>
<div class="stage"><div class="photo"></div><div class="vignette"></div><div class="scard glass" id="scard"></div></div></div></div></section>

${integrations()}<section class="sec taxsec" id="tax"><div><span class="tagc">Tax-compliance ledger</span><h2 class="reveal">${words('Same invoice.')}<br>${words('Very different tax.')}</h2>
<p class="lead">Foreign client: 0.25% PSEB final tax. Local client: sales tax and withholding. MilePay tells them apart from the contract.</p></div>
<div class="card tt glass"><table><tr><th>PKR 150,000 milestone</th><th>Tax</th><th>You keep</th></tr>
<tr><td>Foreign client<div class="plain">IT export · PSEB final tax 0.25%</div></td><td>${num(MP.taxFor('export', 150000).tax)}</td><td><b style="color:#86efac">${num(MP.taxFor('export', 150000).net)}</b></td></tr>
<tr><td>Local client<div class="plain">Domestic · sales tax + withholding</div></td><td>~${num(MP.taxFor('domestic', 150000).tax)}</td><td><b>~${num(MP.taxFor('domestic', 150000).net)}</b></td></tr></table>
<div class="foot">Calculated on the server. Domestic rates are examples set by the admin.</div></div></section>

<div class="cta glass"><h2 class="reveal">${words('Lock your next milestone.')}</h2><p class="sub" style="margin-top:14px;font-size:18px">Free to start. Takes a minute.</p>
<div class="ctas doors"><a class="btn light" href="#/signup?role=client"><span>I'm hiring</span><small>Pay only when you approve</small></a><a class="btn glassbtn" href="#/signup?role=contractor"><span>I'm a freelancer</span><small>Get paid on time</small></a></div></div>
${mfoot()}`;
}

function heroLoop() {
  let step = 0;
  const log = $('#hlog');
  if (!log) return;
  const rows = [];
  const tick = () => {
    if (!$('#hlog')) return;
    if (step === HERO_SEQ.length) { // pause on released, then restart
      step = 0; rows.length = 0;
      $('#hvid').classList.remove('clean');
      $('#htag').textContent = 'Watermarked until released';
      $('#hamt').textContent = '150,000';
    }
    const e = HERO_SEQ[step++];
    rows.unshift(e);
    if (rows.length > 5) rows.pop();
    log.innerHTML = rows.map((r, i) => `<div class="hrow${i === 0 ? ' top' : ''}${r.blocked ? ' blocked' : ''}"${i ? ' style="animation:none"' : ''}>${evi(r.k)}<div><b>${r.t}</b>${r.s}</div></div>`).join('');
    $('#hsteps').innerHTML = stepper4(e.state);
    $('#hstate').innerHTML = `${icon(e.state === 'released' ? UNLOCK : LOCK, 16, '#8a8a8a', 2)}${e.blocked ? 'Submitted · release refused' : stateLabel(e.state)}`;
    $('#hmenu').innerHTML = `${icon(e.state === 'released' ? UNLOCK : LOCK, 13, '#e5e5e5', 2.4)}${e.state === 'released' ? 'PKR 149,625 released' : e.state === 'draft' ? 'Milestone drafted' : 'PKR 150,000 in escrow'}`;
    if (e.state === 'released') {
      $('#hvid').classList.add('clean');
      $('#htag').textContent = 'Clean file unlocked';
      countTo($('#hamt'), 150000, 149625, 0, 900);
    }
  };
  tick();
  every(tick, 1300);
}

function flipLoop() {
  const f = $('#flipchip'); if (!f) return;
  const [a, b] = f.children;
  let on = false;
  every(() => {
    on = !on;
    const show = on ? b : a, hide = on ? a : b;
    hide.className = 'off';
    show.className = 'below'; void show.offsetWidth; show.className = '';
    later(() => { if (hide.className === 'off') hide.className = 'below'; }, 400);
  }, 2000);
}

function howLoop() {
  let cur = -1;
  const lines = ['Scope, price and 2 revisions agreed', 'Locked in escrow by Northwind', 'final_cut_v3.mp4 · watermarked', 'Approved, paid to EditSide · tax PKR 375'];
  const draw = i => {
    const card = $('#scard'); if (!card || i === cur) return;
    cur = i;
    document.querySelectorAll('.st2').forEach((el, k) => el.classList.toggle('on', k === i));
    const st = STEP4[i];
    const open = st === 'released';
    card.innerHTML = `<div class="swap"><div class="top"><span>Contract #0042 · Milestone 3</span><span>${stateLabel(st)}</span></div>
<div style="display:flex;justify-content:space-between;align-items:flex-end"><div class="amt"><small>PKR</small>${open ? '149,625' : '150,000'}</div><div class="lockbig">${icon(open ? UNLOCK : st === 'draft' ? '<path d="M4 20h4L19 9l-4-4L4 16z"/>' : LOCK, 22, '#e5e5e5', 2.2)}</div></div>
<div class="line"><span>${lines[i]}</span></div>
<div class="viz well">${i === 2 ? `<div class="vid" style="position:absolute;inset:0;border-radius:12px"><div class="wm" style="gap:14px 30px">${'<span style="font-size:13px">MILEPAY · UNPAID</span>'.repeat(4)}</div></div>`
      : i === 3 ? `<div class="vid clean" style="position:absolute;inset:0;border-radius:12px"></div>`
      : `<div style="padding:16px;display:grid;gap:9px">${[80, 62, 70].map(w => `<div style="height:8px;border-radius:4px;width:${w}%;background:rgba(255,255,255,${i === 1 ? .2 : .1})"></div>`).join('')}</div>`}</div>
<div class="bar5">${STEP4.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div></div>`;
  };
  const sec = $('#how');
  const onScroll = () => {
    if (!sec.isConnected) return;
    const r = sec.getBoundingClientRect();
    const total = sec.offsetHeight - window.innerHeight;
    const p = Math.max(0, Math.min(1, -r.top / Math.max(1, total)));
    draw(Math.min(3, Math.floor(p * 4)));
    const bar = $('#howbar'); if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
  };
  draw(0);
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));
  every(onScroll, 250); // backup for browsers that throttle scroll events
  onScroll();
  // Clicking a step scrolls to its part of the section.
  howLoop.go = k => {
    const total = sec.offsetHeight - window.innerHeight;
    window.scrollTo({ top: sec.offsetTop + total * (k + 0.5) / 4, behavior: 'smooth' });
  };
}

function countTo(el, from, to, dec, ms, suffix = '') {
  if (document.documentElement.classList.contains('noanim')) { el.textContent = (dec ? to.toFixed(dec) : Math.round(to).toLocaleString('en-US')) + suffix; return; }
  const t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    const v = from + (to - from) * e;
    el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suffix;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function observeReveals() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    if (el.classList.contains('reveal')) el.classList.add('in');
    if (el.dataset.count) countTo(el, 0, Number(el.dataset.count), Number(el.dataset.dec || 0), 1400, el.dataset.suffix || '');
  }), { threshold: .3 });
  document.querySelectorAll('.reveal, [data-count]').forEach(el => io.observe(el));
  // Block reveal (Cal.com style): rise 24px and fade in, siblings staggered by 60ms.
  const blocks = document.querySelectorAll('.sec > .lead, .sec > div[style*="display:flex"], .appcard, .taxsec .tt, .how, .cta, .plans .plan, .cmpt table, .mfoot > div, .kgrid > *, .kpis > *');
  const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  blocks.forEach(el => {
    if (el.classList.contains('fadeup')) return;
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('rv') || blocks.length);
    el.classList.add('rv'); el.style.setProperty('--i', Math.min(6, [...el.parentElement.children].indexOf(el)));
    rio.observe(el);
  });
}

/* ---------------- pricing ---------------- */
let yearly = true;
const PLANS = [
  { n: 'Free', m: 0, y: 0, d: 'For freelancers trying it out.', cta: 'Start free', fine: 'Free forever', inc: 'Includes:',
    f: ['1 active contract', '5-step escrow flow', 'Watermarked previews', 'Tax ledger, export and domestic', 'Transaction log'] },
  { n: 'Pro', m: 2900, y: 2300, d: 'For full-time freelancers.', cta: 'Start with Pro', fine: 'Cancel anytime', inc: 'Free features, plus:', inv: true, tag: 'Most popular',
    f: ['Unlimited contracts', 'Scope check on revision notes', 'Paid change requests', 'CSV for tax filing'] },
  { n: 'Agency', m: 7900, y: 6300, d: 'For micro-agencies with a team.', cta: 'Start with Agency', fine: 'Per workspace', inc: 'Pro features, plus:',
    f: ['5 team seats', 'Roles for teammates', 'Dispute desk', 'Monthly tax summary'] },
];
const CMP = [
  ['Active contracts', '1', 'Unlimited', 'Unlimited'],
  ['5-step escrow flow', 1, 1, 1], ['Watermarked previews', 1, 1, 1], ['Tax ledger, export and domestic', 1, 1, 1], ['Transaction log', 1, 1, 1],
  ['Scope check on revisions', 0, 1, 1], ['Paid change requests', 0, 1, 1], ['CSV for tax filing', 0, 1, 1],
  ['Team seats', '1', '1', '5'], ['Dispute desk', 0, 0, 1],
];
function pricingPage() {
  const tick = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d4d4d4" stroke-width="2.6"><path d="M5 12l5 5 9-10"/></svg>';
  const cell = v => v === 1 ? '<span class="yes"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="3.4"><path d="M5 12l5 5 9-10"/></svg></span>' : v === 0 ? '<span class="no">—</span>' : v;
  return `${mnav('pricing')}
<section class="ppage"><span class="tagc">Pricing</span>
<h1 class="kin">${kin(['Pay for the plan. Not per milestone.'])}</h1>
<p class="lead fadeup" style="animation-delay:.5s;font-size:18px">Start free. Upgrade when the work grows.</p>
<div class="bill glass fadeup" style="animation-delay:.6s"><button class="${!yearly ? 'on' : ''}" data-act="bill" data-y="0">Monthly</button><button class="${yearly ? 'on' : ''}" data-act="bill" data-y="1">Yearly<span class="save">Save 20%</span></button></div>
<div class="plans" style="grid-template-columns:repeat(3,1fr)">${PLANS.map((p, i) => `<div class="plan${p.inv ? ' inv' : ' glass'} fadeup" style="animation-delay:${.65 + i * .1}s">
<div class="pn">${p.n}${p.tag ? `<span class="tagx">${p.tag}</span>` : ''}</div>
<div class="price">${p.m ? 'PKR ' + num(yearly ? p.y : p.m) : 'Free'}${p.m ? '<small>per month</small>' : ''}</div>
<div class="ds">${p.d}${p.m && yearly ? ' Billed yearly.' : ''}</div>
<a class="btn${p.inv ? '' : ' light'}" href="#/signup">${p.cta}</a><div class="fine2">${p.fine}</div>
<div class="inc">${p.inc}</div><ul>${p.f.map(x => `<li>${tick}${x}</li>`).join('')}</ul></div>`).join('')}</div>
<p class="pnote">Prototype pricing for IntraTech 3.0. No payment is taken in this demo.</p>
<div class="cmpt"><h2 class="reveal" style="font-size:44px">${words('Compare plans')}</h2>
<table><tr><th>Features</th>${PLANS.map(p => `<th>${p.n}</th>`).join('')}</tr>
${CMP.map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(v => `<td>${cell(v)}</td>`).join('')}</tr>`).join('')}</table></div>
</section>${mfoot()}`;
}

/* ---------------- FAQ ---------------- */
const FAQ = [
  ['Basics', [
    ['What is MilePay?', 'Milestone escrow for freelancers and micro-agencies. The client locks the money for a milestone before work starts, the contractor delivers, and the money is released when the client approves. Tax is worked out and logged on the way.'],
    ['Who is it for?', 'Pakistani freelancers and small agencies who work in milestones, especially for clients abroad. Clients use it too: they only pay for work they have approved.'],
  ]],
  ['Money and tax', [
    ['Where is the money held?', 'In this prototype, funding is recorded in MilePay\'s escrow ledger. There is no payment gateway yet, as the hackathon brief allows. In production a licensed payment partner would hold the funds.'],
    ['How is tax calculated?', 'On the server, never in your browser. Income from a client abroad counts as IT export and carries PSEB\'s 0.25% final tax. Local clients are domestic invoices with sales tax and withholding; those rates are set by the admin. MilePay is not tax advice, so confirm with your tax adviser.'],
    ['Do I need PSEB registration?', 'For the 0.25% export rate, yes. MilePay asks for your registration when you set up a contract with a client abroad.'],
  ]],
  ['Safety', [
    ['Can a step be skipped?', 'No. Every milestone goes Draft → Funded → Submitted → Approved → Released. Any other move is refused by the server and written to the log. You can try it in the demo.'],
    ['Can anyone edit the transaction log?', 'No. Entries are written once. Each one carries a fingerprint of the one before it, so changing any row breaks the chain and shows up straight away.'],
    ['What if we disagree?', 'Either side can raise a dispute. The money is frozen until it is resolved, so nobody can move it in the meantime.'],
  ]],
];
function faqPage() {
  let i = 0;
  return `${mnav('faq')}
<section class="faq"><div class="side2"><span class="tagc">FAQ</span>
<h1 class="kin">${kin(['Frequently asked questions.'])}</h1>
<p class="lead fadeup" style="animation-delay:.4s">The short ones are here. For anything else, ask below.</p>
<div class="btns fadeup" style="animation-delay:.5s"><button class="btn light" data-act="try" data-role="client">Try the demo</button><a class="btn glassbtn" href="#/pricing">See pricing</a></div></div>
<div>${FAQ.map(([g, qs]) => `<div class="qgrp">${g}</div>${qs.map(([q, a]) => `<details class="qa fadeup" style="animation-delay:${.3 + (i++) * .05}s"${i === 1 ? ' open' : ''}><summary>${q}<span class="pm">${icon('<path d="M12 5v14M5 12h14"/>', 12, '#bdbdbd', 2.4)}</span></summary><div class="ans">${a}</div></details>`).join('')}`).join('')}
<div class="ask glass"><div class="d" style="font-size:20px">Ask anything else</div><textarea id="askq" placeholder="Type your question"></textarea><button class="btn light sm" style="margin-top:12px" data-act="askq">Send question</button></div>
</div></section>${mfoot()}`;
}

/* ---------------- hooks ---------------- */
function siteAfter(page) {
  document.querySelectorAll('.glass').forEach(el => el.addEventListener('pointermove', ev => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    el.style.setProperty('--my', (ev.clientY - r.top) + 'px');
  }));
  if (page === 'landing') {
    heroLoop(); flipLoop(); howLoop(); appsHover();
    const s = new URLSearchParams(location.hash.split('?')[1] || '').get('s');
    if (s && document.getElementById(s)) later(() => document.getElementById(s).scrollIntoView({ behavior: 'smooth' }), 60);
  }
  observeReveals();
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'howstep' && howLoop.go) howLoop.go(Number(a.dataset.i));
  if (a.dataset.act === 'theme') toggleTheme();
  if (a.dataset.act === 'bill') { yearly = a.dataset.y === '1'; rerender(); }
  if (a.dataset.act === 'askq') { const q = $('#askq'); if (q && q.value.trim()) { toast('ok', 'Question sent', 'Thanks. We\'ll reply by email.'); q.value = ''; } else toast('', 'Type a question first', ''); }
});
