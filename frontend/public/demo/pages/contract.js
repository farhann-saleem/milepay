'use strict';
/* Contract page and the new-contract (invite) form. */
/* ---------------- contract page ---------------- */
function contractPage(id) {
  const k = MP.db.contracts.find(x => x.id === id);
  if (!k || !MP.visibleContract(k, session)) return `<div class="crumb"><a href="#/app">Home</a></div><div class="card empty" style="padding:60px">This contract doesn't exist or isn't yours.</div>`;
  const cl = MP.db.users[k.client], co = MP.db.users[k.contractor];
  const ms = milestonesOf(k);
  const st = contractStatus(k);
  const mineInvite = k.status === 'pending' && k.createdBy !== session.user;
  const t = MP.taxFor(k.type, totalOf(k));
  const cur = ms.find(m => m.state !== 'released');
  const phase = k.status === 'pending' ? 0 : !cur ? 4 : { draft: 1, funded: 2, submitted: 3, approved: 3 }[cur.state];
  const phases = [['Agree', 'Both accept the contract'], ['Lock money', 'Client funds a milestone'], ['Deliver', 'Contractor submits work'], ['Approve', 'Client reviews the work'], ['Get paid', 'Money released, tax recorded']];
  return `<div class="crumb"><a href="#/app">Home</a> / Contract #${k.no}</div>
<div class="ph" style="margin-bottom:16px"><div><h1>${esc(k.title)}</h1><p>${esc(co.name)} (contractor) and ${esc(cl.name)} (client) · ${k.type === 'export' ? 'IT export, client in ' + esc(COUNTRIES[k.country] || k.country) : 'Domestic, client in Pakistan'}</p></div><span class="chip ${st.tone}">${st.label}</span></div>
${mineInvite ? `<div class="banner ok"><span>${esc(MP.db.users[k.createdBy].name)} sent you this contract. Check the milestones below. Accepting doesn't charge anything; money is only locked when a milestone is funded.</span><button class="btn xs" data-act="decline" data-id="${k.id}">Decline</button><button class="btn xs light" data-act="accept" data-id="${k.id}" style="margin-left:0">Accept contract</button></div>` : ''}
${k.status === 'pending' && !mineInvite ? `<div class="banner"><span>Invitation sent. ${esc(MP.db.users[k.createdBy === k.client ? k.contractor : k.client].name)} will see this contract as soon as they sign in or sign up with <b>${esc(MP.db.users[k.createdBy === k.client ? k.contractor : k.client].email)}</b>.</span><button class="btn xs" data-act="copylink">Copy invite link</button></div>` : ''}
<div class="card phasebar">${phases.map(([t2, d], i) => `<div class="ph2 ${i < phase ? 'done' : i === phase ? 'now' : ''}"><span class="k">${i < phase ? '✓' : i + 1}</span><b>${t2}</b><small>${d}</small></div>`).join('')}</div>
<div class="mcols" style="margin-top:14px"><div class="card"><div class="ttl"><h3>Milestones</h3><span class="label">${k.revisions} revision${k.revisions === 1 ? '' : 's'} included in each</span></div>
<table class="t"><tr><th>#</th><th>What gets delivered</th><th>Step</th><th>Who's next</th><th class="r">Amount</th></tr>
${ms.map(m => { const n = nextFor(m); return `<tr class="click" data-href="#/m/${m.id}"><td class="hash">${m.n}</td><td>${esc(m.title)}</td><td>${statePill(m)}</td><td class="${n.who === 'you' ? 'you' : ''}">${n.who === 'you' ? 'You: ' : ''}${n.text}</td><td class="r num">${pkr(m.amount)}</td></tr>`; }).join('')}
</table></div>
<div class="right"><div class="card pad"><div class="h3">Money and tax</div><div class="sub3">For the whole contract. Calculated on the server for each milestone at release.</div>
<div class="tx"><span>Contract value</span><span>${pkr(totalOf(k))}</span>${t.lines.map(l => `<span>${esc(l.label)} ${(l.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%</span><span>− ${pkr(l.amount)}</span>`).join('')}<span class="tot">${esc(co.name)} receives</span><span class="tot g">${pkr(t.net)}</span></div></div>
<div class="card pad"><div class="h3">People</div><div class="ppl"><span class="av2">${initials(co.name)}</span><div><b>${esc(co.name)}</b><small>Contractor · ${esc(co.email)}</small></div></div><div class="ppl"><span class="av2">${initials(cl.name)}</span><div><b>${esc(cl.name)}</b><small>Client · ${esc(cl.email)}</small></div></div>
<div class="sub3" style="margin-top:10px">Only these two accounts can see this contract.</div></div></div></div>`;
}

/* ---------------- new contract ---------------- */
function newDraft() {
  return { otherName: '', otherEmail: '', title: '', country: 'US', pseb: (me() && me().pseb) || '', revisions: 2,
    milestones: [{ title: 'First draft', amount: 100000 }, { title: 'Final version', amount: 150000 }] };
}
function newContractPage() {
  if (!draft) draft = newDraft();
  const c = !isClient();
  const opts = Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}"${draft.country === k ? ' selected' : ''}>${v}</option>`).join('');
  return `<div class="crumb"><a href="#/app">Home</a> / New contract</div>
<div class="cgrid" style="margin:10px 0 40px;grid-template-columns:minmax(0,620px) 440px;justify-content:start;gap:40px"><div>
<h1 style="font-size:40px">${c ? 'Add a client.' : 'Hire a contractor.'}</h1>
<p class="lead" style="max-width:none;font-size:16px">${c ? 'Tell us who you\'re working for and how the work is split. We\'ll email them an invite.' : 'Tell us who you\'re hiring and how the work is split. We\'ll email them an invite.'}</p>
<form class="form" id="cform" autocomplete="off">
<div class="fsec">1. ${c ? 'Your client' : 'Your contractor'}</div>
<div class="two"><div class="f"><label for="on">${c ? 'Client name' : 'Contractor name'}</label><input class="inp" id="on" name="otherName" placeholder="${c ? 'e.g. Brightside Media' : 'e.g. Ayesha Khan Design'}" value="${esc(draft.otherName)}" maxlength="60"></div>
<div class="f"><label for="oe">${c ? 'Client email' : 'Contractor email'}</label><input class="inp" id="oe" name="otherEmail" type="email" placeholder="name@company.com" value="${esc(draft.otherEmail)}" maxlength="80"></div></div>
${c ? `<div class="two"><div class="f"><label for="cc">Client's country</label><select class="inp" id="cc" name="country">${opts}</select><div class="hint" id="cchint"></div></div>
<div class="f"><label for="cp">Your PSEB registration</label><input class="inp" id="cp" name="pseb" value="${esc(draft.pseb)}" placeholder="e.g. PSEB-F-12345" maxlength="30"><div class="hint">Needed for clients abroad (0.25% tax).</div></div></div>` : `<div class="hint" id="cchint" style="margin-top:-6px"></div>`}
<div class="fsec">2. The work</div>
<div class="two"><div class="f"><label for="ct">Project name</label><input class="inp" id="ct" name="title" placeholder="e.g. Website redesign" value="${esc(draft.title)}" maxlength="60"></div>
<div class="f"><label for="cr">Free revisions per milestone</label><input class="inp" id="cr" name="revisions" type="number" min="0" max="10" value="${draft.revisions}"></div></div>
<div class="f"><label>Milestones <span style="color:var(--text-3);font-weight:400">(each one is paid separately)</span></label><div class="ms" id="mslist">${draft.milestones.map((x, i) => `<div class="r"><span class="n">${i + 1}</span><input name="mt" data-i="${i}" value="${esc(x.title)}" placeholder="What gets delivered" maxlength="60"><input class="a" name="ma" data-i="${i}" type="number" min="1" value="${x.amount}"><button type="button" class="x" data-act="msdel" data-i="${i}" title="Remove">×</button></div>`).join('')}
<button type="button" class="add" data-act="msadd"><span class="n">+</span>Add milestone</button></div></div>
</form>
<div class="ofoot" style="justify-content:flex-start"><a class="btn" href="#/app">Cancel</a><button class="btn light" data-act="createcontract">Send invite</button></div>
</div>
<div><div class="prev"><div class="well">
<div class="pl"><span>Preview</span><span>Not sent yet</span></div>
<div class="pt" id="pvt"></div><div class="pp" id="pvs"></div>
<div class="box"><div class="typ"><b>Tax type</b><span id="pvtype"></span></div><div class="why" id="pvwhy"></div><div class="tx" id="pvtx"></div></div>
<div class="box"><b style="font-size:14px">What happens next</b><ol class="whatnext" id="pvnext"></ol></div></div></div></div>
</div>`;
}
function readDraft() {
  const f = $('#cform'); if (!f) return;
  draft.otherName = f.otherName.value; draft.otherEmail = f.otherEmail.value; draft.title = f.title.value; draft.revisions = Number(f.revisions.value);
  if (f.country) draft.country = f.country.value;
  if (f.pseb) draft.pseb = f.pseb.value;
  f.querySelectorAll('input[name=mt]').forEach(i => { draft.milestones[i.dataset.i].title = i.value; });
  f.querySelectorAll('input[name=ma]').forEach(i => { draft.milestones[i.dataset.i].amount = Number(i.value); });
}
function updatePreview() {
  if (!$('#pvt')) return;
  const c = !isClient();
  const country = c ? draft.country : me().country;
  const type = MP.incomeType(country);
  const total = draft.milestones.reduce((s, x) => s + (Number(x.amount) > 0 ? Number(x.amount) : 0), 0);
  const t = MP.taxFor(type, total);
  const other = draft.otherName.trim() || (c ? 'your client' : 'your contractor');
  $('#pvt').textContent = draft.title.trim() || (c ? 'You × ' + other : other + ' × you');
  $('#pvs').textContent = draft.milestones.length + ' milestone' + (draft.milestones.length === 1 ? '' : 's') + ' · ' + pkr(total);
  $('#pvtype').innerHTML = type === 'export' ? '<span class="chip ok">IT export</span>' : '<span class="chip">Domestic</span>';
  $('#cchint').textContent = type === 'export' ? (c ? 'Client is abroad, so this counts as IT export.' : 'You\'re outside Pakistan, so this counts as IT export for your contractor.') : (c ? 'Client is in Pakistan, so this is a domestic invoice.' : 'You\'re in Pakistan, so this is a domestic invoice.');
  $('#pvwhy').textContent = type === 'export' ? 'IT export income carries PSEB\'s 0.25% final tax.' : 'Domestic invoices carry sales tax and withholding (example rates set by the admin).';
  $('#pvtx').innerHTML = `<span>Contract value</span><span>${pkr(total)}</span>` + t.lines.map(l => `<span>${esc(l.label)} ${(l.rate * 100).toFixed(2).replace(/\.?0+$/, '')}%</span><span>− ${pkr(l.amount)}</span>`).join('') + `<span class="tot">Contractor receives</span><span class="tot g">${pkr(t.net)}</span>`;
  const o = esc(other);
  $('#pvnext').innerHTML = (c ? [`${o} gets an email invite`, `${o} accepts the contract`, `${o} locks milestone 1 in escrow`, 'You deliver, they approve, you get paid']
    : [`${o} gets an email invite`, `${o} accepts the contract`, 'You lock milestone 1 in escrow', `${o} delivers, you approve, they get paid`]).map(x => `<li>${x}</li>`).join('');
}

