'use strict';
/* Tax ledger, CSV export, activity log. */
/* ---------------- ledger ---------------- */
function ledgerPage() {
  const recs = myTax().slice().sort((a, b) => b.at.localeCompare(a.at));
  const ex = recs.filter(r => r.type === 'export'), dom = recs.filter(r => r.type === 'domestic');
  const s = (a, k) => a.reduce((x, r) => x + r[k], 0);
  const chain = MP.verifyChain();
  const refused = MP.db.requests.filter(r => r.code === 'insert_only').length;
  const pendingDom = myMilestones().filter(m => MP.contractOf(m).type === 'domestic' && m.state !== 'released');
  return `<div class="ph"><div><h1>Tax-compliance ledger</h1><p>Every released milestone, with its tax worked out on the server. Entries can't be changed after they're written.</p></div><button class="btn light sm" data-act="csv">Download for filing (CSV)</button></div>
<div class="split">
<div class="card sp"><div class="top"><h3>IT export</h3><span class="chip ok"><span class="dot ok"></span>PSEB 0.25% final</span></div><div class="big">${pkr(s(ex, 'gross'))}</div>
<div class="rows"><span class="k">Released</span><span>${ex.length} milestones</span><span class="k">Tax</span><span>${pkr(s(ex, 'tax'))}</span><span class="k">Net to you</span><span style="color:#86efac">${pkr(s(ex, 'net'))}</span></div>
<div class="why">Clients abroad + your PSEB registration. The 0.25% is a final tax on this income.</div></div>
<div class="card sp"><div class="top"><h3>Domestic</h3><span class="chip">Sales tax + withholding</span></div><div class="big">${pkr(s(dom, 'gross'))}</div>
<div class="rows"><span class="k">Released</span><span>${dom.length} milestones</span><span class="k">Tax</span><span>${pkr(s(dom, 'tax'))}</span><span class="k">Not yet released</span><span>${pendingDom.length ? pkr(pendingDom.reduce((x, m) => x + m.amount, 0)) : '—'}</span></div>
<div class="why">Clients in Pakistan. Rates shown are examples, set by the admin until verified.</div></div>
<div class="card sp" id="health"><div class="top"><h3>Ledger health</h3>${chain.ok ? '<span class="chip ok"><span class="dot ok"></span>Chain intact</span>' : '<span class="chip stop"><span class="dot stop"></span>Chain broken</span>'}</div><div class="big">${chain.count} entries</div>
<div class="rows"><span class="k">Checked</span><span>just now</span><span class="k">Edit attempts refused</span><span style="color:${refused ? '#fca5a5' : 'inherit'}">${refused}</span><span class="k">${chain.ok ? 'Last fingerprint' : 'Broken at'}</span><span class="hash" style="color:#d4d4d4">${chain.ok ? '#' + chain.last.slice(0, 4) + '…' + chain.last.slice(-4) : 'entry #' + chain.brokenAt}</span></div>
<div class="why">${chain.ok ? 'Each entry carries the fingerprint of the one before, so any change would break the chain.' : 'A row was changed outside the app. The fingerprints no longer match, so the tampering is visible.'}</div></div>
</div>
<div class="card" style="margin-top:14px">
<div class="filters"><span class="label" style="font-size:13px">Released milestones</span><span class="sp2">${icon(LOCK, 13, '#6b6b6b')}Read-only. Written by the server at release.</span></div>
<table class="t"><tr><th>Released</th><th>Milestone</th><th>Client</th><th>Type</th><th class="r">Gross</th><th class="r">Rate</th><th class="r">Tax</th><th class="r">Net</th><th class="r">Entry</th></tr>
${recs.map(r => { const m = MP.db.milestones.find(x => x.id === r.milestone); const k = MP.contractOf(m); const e = MP.db.ledger.find(x => x.id === r.entry);
    return `<tr class="click" data-href="#/m/${m.id}"><td>${fmtDate(r.at)}</td><td>${esc(m.title)}</td><td>${esc(clientOf(k).name)} · ${esc(k.country)}</td><td>${r.type === 'export' ? 'IT export' : 'Domestic'}</td><td class="r num">${num(r.gross)}</td><td class="r">${(r.lines.reduce((x, l) => x + l.rate, 0) * 100).toFixed(2).replace(/\.?0+$/, '')}%</td><td class="r num">${num(r.tax)}</td><td class="r num">${num(r.net)}</td><td class="r hash">#${e ? e.hash.slice(0, 4) : '—'}</td></tr>`; }).join('')}
<tr class="tot"><td>Total</td><td></td><td></td><td></td><td class="r num">${num(s(recs, 'gross'))}</td><td></td><td class="r num">${num(s(recs, 'tax'))}</td><td class="r num">${num(s(recs, 'net'))}</td><td></td></tr></table></div>`;
}
function downloadCsv() {
  const rows = [['released_at', 'milestone', 'client', 'country', 'income_type', 'gross_pkr', 'tax_pkr', 'net_pkr', 'ledger_entry', 'hash']];
  myTax().forEach(r => { const m = MP.db.milestones.find(x => x.id === r.milestone); const k = MP.contractOf(m); const e = MP.db.ledger.find(x => x.id === r.entry);
    rows.push([r.at, m.title, clientOf(k).name, k.country, r.type, r.gross, r.tax, r.net, r.entry, e ? e.hash : '']); });
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'milepay-tax-ledger.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('ok', 'CSV downloaded', rows.length - 1 + ' released milestones');
}

/* ---------------- transaction log ---------------- */
function logPage() {
  const L = myLedger().slice().reverse();
  const chain = MP.verifyChain();
  return `<div class="ph"><div><h1>Activity</h1><p>Everything that happened on your contracts, in order. This log can't be edited or deleted, by anyone.</p></div>${chain.ok ? '<span class="chip ok"><span class="dot ok"></span>Chain intact · ' + chain.count + ' entries</span>' : '<span class="chip stop"><span class="dot stop"></span>Chain broken at #' + chain.brokenAt + '</span>'}</div>
<div class="card"><table class="t"><tr><th>#</th><th>When</th><th>Event</th><th>Milestone</th><th>By</th><th class="r">Amount</th><th>Fingerprint</th><th>Previous</th></tr>
${L.map((e, i) => { const l = eventLine(e); const m = MP.db.milestones.find(x => x.id === e.milestone);
    return `<tr class="click logrow" style="animation-delay:${Math.min(i, 14) * 45}ms" data-href="#/m/${e.milestone}"><td class="hash">${e.id}</td><td>${fmtTime(e.at)}</td><td><span style="display:inline-flex;align-items:center;gap:10px">${evi(e.event)}${l.t}</span></td><td>${esc(m ? m.title : e.milestone)}</td><td>${esc(who(e.actor))}</td><td class="r num">${e.amount ? num(e.amount) : ''}</td><td class="hash">${e.hash.slice(0, 10)}</td><td class="hash">${e.prev.slice(0, 10)}</td></tr>`; }).join('')}
</table></div>`;
}

