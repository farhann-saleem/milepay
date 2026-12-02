'use strict';
/* Milestone page: stepper, watermarked preview, actions, tax, log. */
/* ---------------- milestone ---------------- */
function stepper(m, compact) {
  const i = MP.STATES.indexOf(m.state);
  const times = {};
  if (m.id) ledgerFor(m.id).forEach(e => { const map = { created: 'draft', funded: 'funded', submitted: 'submitted', approved: 'approved', released: 'released' }; if (map[e.event]) times[map[e.event]] = e.at; });
  return MP.STATES.map((s, k) => {
    const cls = k < i || (k === i && s === 'released') ? 'done' : k === i ? 'now' : '';
    return `<span class="s ${cls}"><i>${cls === 'done' ? '✓' : cls === 'now' ? '' : k + 1}</i>${stateLabel(s)}${!compact && times[s] ? ` <small>${fmtTime(times[s])}</small>` : ''}</span>${k < 4 ? `<span class="ln ${k < i ? 'done' : ''}"></span>` : ''}`;
  }).join('');
}
function milestonePage(id) {
  const m = MP.db.milestones.find(x => x.id === id);
  if (!m || !MP.visibleMilestone(m, session)) {
    MP.api('GET', '/milestones/' + id, {}, session);
    return `<div class="crumb"><a href="#/app">Home</a></div><div class="card empty" style="padding:60px"><div class="h3" style="color:var(--text)">Not found</div><p class="sub3">Either this milestone doesn't exist or it belongs to a contract you're not part of. Row-level security hides it.</p></div>`;
  }
  const k = MP.contractOf(m); const client = clientOf(k); const contractor = MP.db.users[k.contractor];
  const isClient = session.role === 'client';
  const t = MP.taxFor(k.type, m.amount);
  const log = ledgerFor(m.id).slice().reverse();
  const lastFile = log.find(e => e.event === 'submitted');
  const fileName = lastFile ? (lastFile.data.file.endsWith('.mp4') ? lastFile.data.file : 'final_cut_' + lastFile.data.file + '.mp4') : 'no file yet';
  const crs = MP.db.changeRequests.filter(cr => cr.milestone === m.id);
  const left = Math.max(0, k.revisions - m.rev);
  const released = m.state === 'released';
  const head = {
    draft: isClient ? `Fund ${pkr(m.amount)} into escrow so ${esc(contractor.name)} can start.` : `Waiting for ${esc(client.name)} to fund ${pkr(m.amount)}.`,
    funded: isClient ? `${pkr(m.amount)} is in escrow. ${esc(contractor.name)} is working on it.` : `${pkr(m.amount)} is locked for you. Deliver when ready.`,
    submitted: isClient ? `${esc(contractor.name)} delivered ${esc(fileName)}. ${pkr(m.amount)} is in escrow until you decide.` : `Delivered. Waiting for ${esc(client.name)} to review.`,
    approved: 'Approved. Releasing…',
    released: `Released ${fmtTime(m.releasedAt)}. ${pkr(t.net)} paid out, ${pkr(t.tax)} tax recorded.`,
  }[m.state];

  let actions = '';
  if (m.disputed) actions = `<div class="h3">Escrow frozen</div><div class="sub3" style="margin-bottom:14px">A dispute is open${m.disputeNote ? ': “' + esc(m.disputeNote) + '”' : ''}. No step can happen until an admin resolves it.</div><button class="btn" data-act="resolve" data-id="${m.id}">Resolve as admin (demo)</button>`;
  else if (isClient) {
    if (m.state === 'draft' && k.status !== 'active') actions = `<div class="h3">Accept the contract first</div><div class="sub3" style="margin-bottom:14px">Both sides need to agree before any money is locked.</div><a class="btn light" href="#/c/${k.id}">Open the contract</a>`;
    else if (m.state === 'draft') actions = `<div class="h3">Fund this milestone</div><div class="sub3" style="margin-bottom:14px">The money is recorded in escrow. ${esc(contractor.name)} only gets it when you approve the work.</div><button class="btn light" data-act="do" data-a="fund" data-id="${m.id}">${icon(LOCK, 16, '#111', 2.4)}Lock ${pkr(m.amount)} in escrow</button>`;
    else if (m.state === 'submitted') actions = `<div class="h3">Your decision</div><div class="sub3" style="margin-bottom:14px">Approving releases the money and removes the watermark.</div>
<button class="btn light" data-act="do" data-a="approve" data-id="${m.id}">Approve & release ${pkr(m.amount)}</button>
<textarea class="in" id="revnote" placeholder="What should change? (${left} included revision${left === 1 ? '' : 's'} left)" style="margin-top:10px"></textarea>
<button class="btn" data-act="revision" data-id="${m.id}">${left ? 'Request revision (' + left + ' left)' : 'Request change (paid)'}</button>
<button class="btn" data-act="dispute" data-id="${m.id}">Raise a dispute</button><div class="note">A dispute freezes the money until it's resolved.</div>`;
    else if (m.state === 'funded') actions = `<div class="h3">In escrow</div><div class="sub3" style="margin-bottom:14px">${esc(contractor.name)} is working. You'll review the work here once it's submitted.</div><button class="btn" data-act="dispute" data-id="${m.id}">Raise a dispute</button>`;
    else if (released) actions = `<div class="h3"><span class="lockopen">${icon(UNLOCK, 18, '#22c55e', 2.4)}</span> Released</div><div class="sub3">The clean file is unlocked and the tax entry is written to the ledger.</div>`;
  } else {
    if (m.state === 'funded') actions = `<div class="h3">Deliver the work</div><div class="sub3" style="margin-bottom:14px">The client will see a watermarked preview until they approve.</div><button class="btn light" data-act="do" data-a="submit" data-id="${m.id}">Submit final_cut_v${m.version + 1}.mp4</button>`;
    else if (m.state === 'draft') actions = `<div class="h3">Waiting for funding</div><div class="sub3" style="margin-bottom:14px">Don't start yet. Work begins once ${esc(client.name)} locks the money.</div><button class="btn" data-act="remind" data-id="${m.id}">Send reminder</button>`;
    else if (m.state === 'submitted') actions = `<div class="h3">Under review</div><div class="sub3">${esc(client.name)} is reviewing ${esc(fileName)}. You'll be notified when they decide.</div>`;
    else if (released) actions = `<div class="h3"><span class="lockopen">${icon(UNLOCK, 18, '#22c55e', 2.4)}</span> Paid</div><div class="sub3">${pkr(t.net)} released to you after ${pkr(t.tax)} tax.</div>`;
  }
  return `<div class="crumb"><a href="#/app">Home</a> / <a href="#/c/${k.id}">Contract #${k.no}</a> / Milestone ${m.n}</div>
<div class="ph" style="margin-bottom:16px"><div><h1>${esc(m.title)}</h1><p>${head}</p></div>${statePill(m)}</div>
${released ? `<div class="banner ok"><span class="dot ok"></span>Money released, watermark removed, tax recorded in the ledger.</div>` : ''}
<div class="card" style="padding:16px 20px;margin-bottom:10px"><div class="steps">${stepper(m)}</div></div>
${(() => { const n = nextFor(m); return `<div class="nextline ${n.who}"><b>${n.who === 'you' ? 'Your turn' : n.who === 'them' ? 'Waiting' : 'Status'}:</b> ${n.text}${n.who === 'them' ? '. You don\'t need to do anything.' : '.'}</div>`; })()}
<div class="mcols"><div>
<div class="vid${released && justReleased !== m.id ? ' clean' : ''}" id="vid" style="height:380px;box-shadow:0 0 0 1px var(--line)">${released ? `<span class="tag chip ok"><span class="dot ok"></span>Clean file unlocked</span>` : m.version ? `<span class="tag chip lock"><span class="dot lock"></span>Watermarked until released</span>` : `<span class="tag chip">Nothing delivered yet</span>`}
<div class="wm">${'<span>MILEPAY · UNPAID</span>'.repeat(6)}</div>
<div class="ctl">${icon('<path d="M7 4l13 8-13 8z"/>', 12, '#fff', 0).replace('fill="none"', 'fill="#fff"')}03:12<span class="tr"></span>08:24 · ${esc(fileName)}</div></div>
<div class="under">
<div class="card pad"><div class="h3">Revisions</div><div class="sub3">${k.revisions} included in this milestone. ${m.rev} used.</div>
<div class="meter" style="margin-top:14px">${Array.from({ length: Math.max(k.revisions, 1) }, (_, i) => `<span class="${i < m.rev ? '' : 'x'}"></span>`).join('')}</div>
${crs.map(cr => `<div class="cr"><div>“${esc(cr.note)}”</div><div class="r"><span class="chip lock">${cr.reason === 'new_scope' ? 'New scope' : 'No revisions left'}</span>${cr.status === 'quoted' ? `Quoted ${pkr(cr.amount)} as a new milestone. <a href="#/m/${cr.newMilestone}" style="text-decoration:underline">Open</a>` : 'Sent to the contractor to price as a change request.'}</div></div>`).join('') || `<div class="cr" style="color:var(--text-2)">Anything outside the agreed work is caught and turned into a paid change request.</div>`}
</div>
<div class="card pad"><div class="h3">Transaction log</div><div class="sub3">Written once. Nobody can edit it, not even MilePay.</div>
<div style="margin-top:12px">${log.slice(0, 6).map((e, i) => { const l = eventLine(e); return `<div class="le hrow" style="background:none;box-shadow:none;padding:8px 0;margin:0;animation-delay:${i * 70}ms;animation-fill-mode:both">${evi(e.event)}<div><b>${l.t}</b><span class="t">${esc(who(e.actor))} · ${fmtTime(e.at)}${l.extra ? ' · ' + esc(l.extra) : ''}</span></div><span class="hash">#${e.hash.slice(0, 4)}</span></div>`; }).join('')}</div></div>
</div></div>
<div class="right">
<div class="card pad act" id="actions">${actions}</div>
<div class="card pad"><div class="h3">Tax breakdown</div><div class="sub3">Calculated on the server. This contract is ${k.type === 'export' ? 'IT export (client in ' + esc(COUNTRIES[k.country] || k.country) + ')' : 'domestic (client in Pakistan)'}.</div>
<div class="tx"><span>Milestone amount</span><span>${pkr(m.amount)}</span>${t.lines.map(l => `<span>${esc(l.label)} ${(l.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%</span><span>− ${pkr(l.amount)}</span>`).join('')}
<span class="tot">${esc(contractor.name)} receives</span><span class="tot g">${pkr(t.net)}</span></div></div>
</div></div>`;
}

