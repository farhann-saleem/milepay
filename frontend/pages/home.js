'use strict';
/* App shell (sidebar), whose-turn logic, home dashboard. */
/* ---------------- app shell ---------------- */
function shell(active, body) {
  const u = me(); const c = !isClient();
  const nav = [
    ['home', '#/app', '<path d="M4 11l8-7 8 7v9H4z"/>', 'Home'],
    ['new', '#/new', '<path d="M12 5v14M5 12h14"/>', c ? 'Add a client' : 'Hire a contractor'],
    ...(c ? [['ledger', '#/ledger', '<path d="M4 7h16M4 12h16M4 17h10"/>', 'Tax ledger']] : []),
    ['log', '#/log', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', 'Activity'],
  ];
  const others = Object.values(MP.db.users).filter(x => !x.invited && x.id !== u.id && (DEMO.some(d => d.id === x.id) || /^u\d+$/.test(x.id)));
  return `<div class="shell"><aside class="side"><div style="padding:4px 8px 20px;display:flex;justify-content:space-between;align-items:center">${brand()}${themeBtn()}</div>
${nav.map(([k, href, ic, label]) => `<a class="sn${active === k ? ' on' : ''}" href="${href}"><svg viewBox="0 0 24 24">${ic}</svg>${label}</a>`).join('')}
<div class="me"><div class="top"><div class="av2">${initials(u.name)}</div><div style="min-width:0"><b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.name)}</b><span class="rolebadge">${roleWord(u.role)} account</span></div></div>
<details class="acc"><summary class="btn xs">Switch account</summary><div class="accl">${others.map(x => `<button data-act="demo" data-id="${x.id}"><span class="av2" style="width:24px;height:24px;font-size:10px">${initials(x.name)}</span><span>${esc(x.name)}<small>${roleWord(x.role)}</small></span></button>`).join('')}
<a href="#/signup" data-act="newacc">+ Create another account</a></div></details>
<button class="btn xs" data-act="signout" style="margin-top:6px">Sign out</button></div>
</aside><main class="main">${body}</main></div>`;
}

/* ---------------- what's next (plain language) ---------------- */
// One sentence for "where are we" on any milestone, from the viewer's side.
function nextFor(m) {
  const k = MP.contractOf(m); const cl = MP.db.users[k.client].name, co = MP.db.users[k.contractor].name;
  const mine = (isClient() ? 'client' : 'contractor');
  if (k.status === 'pending') return k.createdBy === session.user ? { who: 'them', text: `Waiting for ${esc(k.createdBy === k.client ? co : cl)} to accept the contract` } : { who: 'you', text: 'Accept the contract to get started' };
  if (k.status === 'declined') return { who: 'none', text: 'Contract was declined' };
  if (m.disputed) return { who: 'none', text: 'Paused: a dispute is open' };
  const map = {
    draft: ['client', `Lock ${pkr(m.amount)} in escrow`, `${cl} locks ${pkr(m.amount)} in escrow`],
    funded: ['contractor', 'Deliver the work', `${co} is working on it`],
    submitted: ['client', 'Review the work and approve', `${cl} is reviewing the work`],
    approved: ['none', 'Releasing the money', 'Releasing the money'],
    released: ['none', 'Paid. All done', 'Paid. All done'],
  }[m.state];
  return map[0] === mine ? { who: 'you', text: map[1] } : { who: map[0] === 'none' ? 'none' : 'them', text: esc(map[2]) };
}
function contractStatus(k) {
  const ms = MP.db.milestones.filter(m => m.contract === k.id);
  const paid = ms.filter(m => m.state === 'released').length;
  if (k.status === 'pending') return { label: k.createdBy === session.user ? 'Waiting for them to accept' : 'Invitation: needs your answer', tone: 'lock' };
  if (k.status === 'declined') return { label: 'Declined', tone: 'stop' };
  if (paid === ms.length) return { label: 'Completed', tone: 'ok' };
  return { label: 'Active', tone: '' };
}

/* ---------------- home ---------------- */
function homePage() {
  const u = me(); const c = !isClient();
  const ks = myContracts();
  const ms = myMilestones().filter(m => MP.contractOf(m).status === 'active');
  const escrow = ms.filter(m => ['funded', 'submitted', 'approved'].includes(m.state)).reduce((s, m) => s + m.amount, 0);
  const review = ms.filter(m => m.state === 'submitted').reduce((s, m) => s + m.amount, 0);
  const paid = myTax().reduce((s, t) => s + (c ? t.net : t.gross), 0);
  const todo = [], waiting = [];
  ks.filter(k => k.status === 'pending').forEach(k => {
    const other = MP.db.users[k.createdBy === k.client ? k.client : k.contractor].name;
    if (k.createdBy === session.user) waiting.push(row('mail', `Waiting for ${esc(MP.db.users[k.client === session.user ? k.contractor : k.client].name)} to accept`, `Contract #${k.no} · ${esc(k.title)}. They'll see it when they sign in with their email.`, `<a class="btn xs" href="#/c/${k.id}">View</a>`));
    else todo.push(row('mail', `${esc(other)} sent you a contract`, `${esc(k.title)} · ${milestonesOf(k).length} milestones · ${pkr(totalOf(k))}. Check it and accept to get started.`, `<a class="btn xs light" href="#/c/${k.id}">Review contract</a>`));
  });
  ms.forEach(m => {
    const n = nextFor(m); const k = MP.contractOf(m);
    const title = `${esc(m.title)}`;
    if (n.who === 'you') {
      const btn = { draft: 'Lock money', funded: 'Submit work', submitted: 'Review work' }[m.state] || 'Open';
      todo.push(row(m.state === 'draft' ? 'lock' : m.state === 'funded' ? 'up' : 'eye', `${n.text}: ${title}`, `Contract #${k.no} with ${esc(MP.db.users[c ? k.client : k.contractor].name)} · ${pkr(m.amount)}`, `<a class="btn xs light" href="#/m/${m.id}">${btn}</a>`));
    } else if (n.who === 'them') waiting.push(row('clock', `${n.text}`, `${title} · ${pkr(m.amount)}`, `<a class="btn xs" href="#/m/${m.id}">View</a>`));
  });
  if (c) MP.db.changeRequests.filter(cr => cr.status === 'awaiting_quote' && ms.some(m => m.id === cr.milestone)).forEach(cr => {
    const m = MP.db.milestones.find(x => x.id === cr.milestone);
    todo.unshift(row('plus', 'Price a change request', `${esc(MP.db.users[MP.contractOf(m).client].name)} asked: “${esc(cr.note)}”. It isn't in the agreed work, so set a price.`,
      `<input class="inp" style="height:32px;width:120px;font-size:13px" type="number" min="1" value="35000" id="q_${cr.id}"><button class="btn xs light" data-act="quote" data-id="${cr.id}">Send price</button>`));
  });
  const first = !ks.length;
  return `<div class="ph"><div><h1>${greet()}, ${esc(u.name.split(' ')[0])}.</h1><p>${c ? 'Contractor account. Clients lock the money before you start, and you get paid when they approve.' : 'Client account. Your money stays locked until you approve the work.'}</p></div>
<a class="btn light sm" href="#/new">+ ${c ? 'Add a client' : 'Hire a contractor'}</a></div>
${first ? gettingStarted() : `<div class="kpis" style="grid-template-columns:repeat(3,1fr)">
<div class="card kpi"><div class="l">${c ? 'Locked for you in escrow' : 'Your money in escrow'}</div><div class="v">${pkr(escrow)}</div><div class="s2">${c ? 'Yours once each milestone is approved' : 'Released only when you approve'}</div></div>
<div class="card kpi"><div class="l">${c ? 'Waiting for client approval' : 'Waiting for your review'}</div><div class="v">${pkr(review)}</div><div class="s2">${c ? 'Work you delivered' : 'Work delivered to you'}</div></div>
<div class="card kpi"><div class="l">${c ? 'Paid to you (after tax)' : 'Paid to contractors'}</div><div class="v">${pkr(paid)}</div><div class="s2">${myTax().length} milestones completed</div></div></div>
<div class="nextgrid"><div class="card pad"><div class="h3">Needs you <span class="cnt2">${todo.length}</span></div><div class="sub3">Do these to keep things moving.</div>${todo.join('') || '<div class="empty">Nothing for you right now. 🎉</div>'}</div>
<div class="card pad"><div class="h3">Waiting on others <span class="cnt2">${waiting.length}</span></div><div class="sub3">No action needed from you.</div>${waiting.join('') || '<div class="empty">Nothing pending.</div>'}</div></div>`}
${ks.length ? `<div class="h3" style="margin:30px 0 12px;font-size:22px">Your contracts</div><div class="kgrid">${ks.map(contractCard).join('')}</div>` : ''}`;
}
function greet() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
const ICONS2 = {
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', lock: LOCK, up: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
function row(ic, title, text, btn) { return `<div class="nrow"><span class="evi"><svg viewBox="0 0 24 24">${ICONS2[ic]}</svg></span><div><b>${title}</b><span>${text}</span>${btn ? `<div class="nb">${btn}</div>` : ''}</div></div>`; }
const milestonesOf = k => MP.db.milestones.filter(m => m.contract === k.id);
const totalOf = k => milestonesOf(k).reduce((s, m) => s + m.amount, 0);
function contractCard(k) {
  const ms = milestonesOf(k); const paid = ms.filter(m => m.state === 'released').length;
  const other = MP.db.users[isClient() ? k.contractor : k.client];
  const st = contractStatus(k);
  const nextM = ms.find(m => m.state !== 'released') || ms[ms.length - 1];
  const n = nextFor(nextM);
  return `<a class="kcard card" href="#/c/${k.id}"><div class="kt"><span class="av2">${initials(other.name)}</span><div><b>${esc(other.name)}</b><small>${roleWord(other.role)} · Contract #${k.no}</small></div><span class="chip ${st.tone}">${st.label}</span></div>
<div class="kn">${esc(k.title)}</div>
<div class="kprog"><i style="width:${ms.length ? paid / ms.length * 100 : 0}%"></i></div>
<div class="kf"><span>${paid} of ${ms.length} milestones paid</span><span>${pkr(totalOf(k))}</span></div>
<div class="knext ${n.who}">${n.who === 'you' ? '<b>Your turn:</b> ' : 'Next: '}${n.text}</div></a>`;
}
function gettingStarted() {
  const c = !isClient();
  const steps = c ? [['Add your first client', 'Enter their email and the milestones. They get an invite.'], ['They accept', 'They check the work and price, then accept.'], ['They lock the money', 'The money sits in escrow before you start.'], ['You deliver', 'Upload the work. They see a watermarked preview.'], ['You get paid', 'They approve, the money is released, tax is recorded.']]
    : [['Hire your first contractor', 'Enter their email and the milestones. They get an invite.'], ['They accept', 'They confirm the work and price.'], ['You lock the money', 'It stays in escrow, safe, until you approve.'], ['They deliver', 'You get a watermarked preview to review.'], ['You approve', 'The money is released. Not happy? Ask for a revision.']];
  return `<div class="card pad gs"><div class="h3" style="font-size:22px">Get started in 5 steps</div><div class="sub3">This is how every contract on MilePay works.</div>
<div class="gsteps">${steps.map(([t, d], i) => `<div class="gstep${i === 0 ? ' on' : ''}"><span class="k">${i + 1}</span><b>${t}</b><span>${d}</span></div>`).join('')}</div>
<a class="btn light" href="#/new" style="margin-top:18px">+ ${c ? 'Add your first client' : 'Hire your first contractor'}</a></div>`;
}

