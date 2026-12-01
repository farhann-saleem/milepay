'use strict';
/* Hidden /architecture page and presenter tools (press D). */
/* ---------------- architecture ---------------- */
function architecturePage() {
  const R = MP.db.requests.slice(-8).reverse();
  return `<div class="ph"><div><h1>Stack & API flow</h1><p>How MilePay is built, and how every request is checked before it touches the money. This page reads live traffic: try something in another tab.</p></div><span class="state"><span class="dot ok"></span>All services on free tiers</span></div>
<div class="agrid">
<div class="b s6"><div class="well">
<div class="stack">
<div class="lay"><div class="l">Frontend</div><div class="n">Next.js on Vercel</div><div class="d">Screens, role-aware routes</div></div>
<div class="lay"><div class="l">API</div><div class="n">Next.js route handlers</div><div class="d">Validation, rate limits, role guard</div></div>
<div class="lay"><div class="l">Database + auth</div><div class="n">Supabase Postgres</div><div class="d">Row-level security, state + tax functions</div></div>
<div class="lay"><div class="l">Files</div><div class="n">Cloudinary</div><div class="d">Watermarked previews</div></div>
<div class="lay"><div class="l">Scope check</div><div class="n">Rules → Gemini API</div><div class="d">Flags new work in revision notes</div></div></div>
<div class="flow" id="flow">${MP.NODES.map((n, i) => `<span class="n2" data-n="${i}">${n}${n === 'Role guard' ? ' <span class="m">Client / Contractor</span>' : ''}</span>${i < MP.NODES.length - 1 ? `<span class="w" data-w="${i}"></span>` : ''}`).join('')}</div>
<div class="trace" id="trace"></div>
</div><h3>One request, end to end</h3><p>Every call passes the same checks in the same order. A skipped step is refused at the node that caught it, and written to the log.</p></div>
<div class="b s2"><div class="well api">
${[['POST', '/contracts', 'Contractor'], ['POST', '/milestones/:id/fund', 'Client'], ['POST', '/milestones/:id/submit', 'Contractor'], ['POST', '/milestones/:id/approve', 'Client'], ['POST', '/milestones/:id/revision', 'Client'], ['POST', '/milestones/:id/release', 'System'], ['POST', '/milestones/:id/dispute', 'Both'], ['GET', '/ledger', 'Own rows']]
    .map(([v, p, g], i, a) => `<div${i === a.length - 1 ? ' style="border:0"' : ''}><span class="v">${v}</span><span>${p}</span><span class="g">${g}</span></div>`).join('')}
</div><h3>API routes</h3><p>Each route allows one role and one state change.</p></div>
<div class="b s2"><div class="well sec2">${['Login session checked on every request', 'Input validation on every form and route', 'State rules: no skipped steps', 'Rate limits on money actions', 'Tax maths never trusted from the browser'].map(x => `<div>${CHECK}${x}</div>`).join('')}</div><h3>Application-level security</h3><p>What the app checks before doing anything.</p></div>
<div class="b s2"><div class="well sec2">${['Row-level security: own contracts only', 'Ledger table is insert-only (trigger)', 'Hash chain across ledger entries', 'Secret keys only on the server', 'Original files private until release'].map(x => `<div>${CHECK}${x}</div>`).join('')}</div><h3>Architecture-level security</h3><p>What holds even if the app has a bug.</p></div>
<div class="b s6"><div class="well"><div class="feed" id="feed">${R.map((r, i) => `<div class="ev${r.status >= 400 ? ' r' : ''}${i === 0 ? ' new' : ''}"><b>${r.status} ${r.status >= 400 ? esc(r.code.toUpperCase()) : 'OK'}</b> ${new Date(r.at).toLocaleTimeString('en-GB')}<br>${esc(r.actor)} → ${esc(r.method)} ${esc(r.path)}<br>${esc(r.note)}</div>`).join('')}</div></div>
<h3>Live request feed</h3><p>The last 8 requests from anyone in this demo. Red ones were refused.</p></div>
</div>`;
}
let traceTimer = null;
function animateTrace() {
  const r = MP.db.requests[MP.db.requests.length - 1];
  if (!r || !$('#flow')) return;
  clearInterval(traceTimer);
  const failed = r.status >= 400;
  const stop = Math.min(r.stop, MP.NODES.length - 1);
  let i = 0;
  document.querySelectorAll('#flow .n2, #flow .w').forEach(el => el.classList.remove('hit', 'dead'));
  $('#trace').innerHTML = `<span class="chip ${failed ? 'stop' : 'ok'}"><span class="dot ${failed ? 'stop' : 'ok'}"></span>${r.status}</span><span class="m">${esc(r.actor)} → ${esc(r.method)} ${esc(r.path)}</span><span>${esc(r.note)}</span>`;
  traceTimer = setInterval(() => {
    const node = document.querySelector(`#flow .n2[data-n="${i}"]`);
    if (!node) { clearInterval(traceTimer); return; }
    if (failed && i === stop) { node.classList.add('dead'); clearInterval(traceTimer); return; }
    node.classList.add('hit');
    if (i === stop) { clearInterval(traceTimer); return; }
    const w = document.querySelector(`#flow .w[data-w="${i}"]`); if (w) w.classList.add('hit');
    i++;
  }, 220);
}

/* ---------------- presenter tools (hidden; press D) ---------------- */
let demoShown = false;
function renderDemo(inApp) {
  const d = $('#demo');
  if (!inApp || !session || !demoShown) { d.style.display = 'none'; return; }
  d.style.display = ''; d.className = '';
  d.innerHTML = `<div class="hd" data-act="demohide">Presenter tools <span>press D to hide</span></div><div class="bd">
<div class="label">Try to break it</div>
<button class="btn xs danger" data-act="attack" data-k="release">Release money without approval</button>
<button class="btn xs danger" data-act="attack" data-k="skip">Skip a step</button>
${isClient() ? '<button class="btn xs danger" data-act="attack" data-k="peek">Open someone else\'s contract</button>' : ''}
<button class="btn xs danger" data-act="attack" data-k="tamper">Edit the transaction log</button>
<button class="btn xs danger" data-act="attack" data-k="corrupt">Change a row in the database directly</button>
<div class="label" style="margin-top:4px">For judges</div>
<button class="btn xs" data-act="archtab">Open /architecture in a new tab</button>
<button class="btn xs" data-act="reset">Reset demo data</button></div>`;
}
function attack(k) {
  const mine = myMilestones();
  if (k === 'release') { call('POST', '/milestones/m2/release', {}); shake('#actions'); }
  if (k === 'skip') {
    if (isClient()) { const t = mine.find(m => ['draft', 'funded'].includes(m.state)) || mine[0]; call('POST', '/milestones/' + t.id + '/approve', {}); }
    else { const t = mine.find(m => m.state === 'draft') || mine.find(m => m.state === 'released') || mine[0]; call('POST', '/milestones/' + t.id + '/submit', {}); }
    shake('#actions');
  }
  if (k === 'peek') { const t = MP.db.milestones.find(m => !MP.visibleMilestone(m, session)); if (t) { location.hash = '#/m/' + t.id; toast('stop', 'Hidden by row-level security', 'That contract belongs to other people, so it isn\'t visible to you.'); return; } }
  if (k === 'tamper') call('POST', '/ledger/tamper', { entry: 5 });
  if (k === 'corrupt') { MP.corruptDirectly(); toast('stop', 'Chain broken', 'A row was changed directly in the database. The fingerprint chain caught it: see Activity or Tax ledger.'); }
  rerender();
}

