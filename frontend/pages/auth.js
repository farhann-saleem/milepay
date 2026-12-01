'use strict';
/* Sign up (role → details → welcome) and sign in. */
/* ---------------- sign up / sign in ---------------- */
function authShell(step, body) {
  const names = ['Your role', 'Your details', 'How it works'];
  return `<div class="otop">${brand()}<div style="display:flex;gap:16px;align-items:center">${themeBtn()}${step ? `<div class="prog">${names.map((n, i) => `<span class="pstep${i + 1 < step ? ' done' : i + 1 === step ? ' on' : ''}"><i>${i + 1 < step ? '✓' : i + 1}</i>${n}</span>`).join('<span class="pline"></span>')}</div>` : ''}</div></div>${body}`;
}
function signupPage() {
  if (!signupRole) {
    return authShell(1, `<div class="owrap"><div class="label" style="font-size:13.5px">Create your MilePay account</div>
<h1>What brings you here?</h1>
<p class="lead" style="margin:12px auto 0;max-width:none">Pick one. You can always invite the other side later.</p>
<div class="roles">
<div class="rc" data-act="pickrole" data-role="client"><div class="well">
<div class="mini"><span>1. Agree on the work and price</span></div>
<div class="mini"><span>2. Lock the money in escrow</span></div>
<div class="mini"><span>3. Pay only when you approve the work</span></div></div>
<h3>I want to hire someone <span class="radio"></span></h3><p>You're the <b>Client</b>. Your money stays safe until the work is done the way you asked.</p></div>
<div class="rc" data-act="pickrole" data-role="contractor"><div class="well">
<div class="mini"><span>1. Send your client the milestones</span></div>
<div class="mini"><span>2. They lock the money before you start</span></div>
<div class="mini"><span>3. Get paid the day they approve</span></div></div>
<h3>I want to get paid for my work <span class="radio"></span></h3><p>You're the <b>Contractor</b>: a freelancer or a small agency. No more chasing payments.</p></div>
</div>
<p class="sub3" style="margin-top:26px">Already have an account? <a href="#/signin" style="text-decoration:underline;color:var(--text)">Sign in</a> · Just looking? <a href="#/signin" style="text-decoration:underline;color:var(--text)">Explore a demo account</a></p></div>`);
  }
  const c = signupRole === 'contractor';
  const opts = Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}"${(c ? 'PK' : 'US') === k ? ' selected' : ''}>${v}</option>`).join('');
  return authShell(2, `<div class="owrap" style="width:520px;text-align:left"><button class="btn xs" data-act="pickrole" data-role="">← Change role</button>
<div class="rolepill">${c ? 'Contractor · I get paid for my work' : 'Client · I hire people'}</div>
<h1 style="font-size:44px;margin-top:12px">${c ? 'Set up your contractor account.' : 'Set up your client account.'}</h1>
<p class="lead" style="max-width:none;font-size:16px">${c ? 'This is what your clients will see on every contract.' : 'This is what your contractors will see on every contract.'}</p>
<form class="form" id="sform" autocomplete="off">
<div class="f"><label for="sn">${c ? 'Your name or studio name' : 'Your name or company name'}</label><input class="inp" id="sn" name="name" placeholder="${c ? 'e.g. Ayesha Khan Design' : 'e.g. Brightside Media'}" maxlength="60"></div>
<div class="f"><label for="se">Email</label><input class="inp" id="se" name="email" type="email" placeholder="you@company.com" maxlength="80"><div class="hint">If someone already invited you, use that email and you'll see their contract.</div></div>
<div class="f"><label for="sc">Country</label><select class="inp" id="sc" name="country">${opts}</select></div>
${c ? `<div class="f"><label for="sp">PSEB registration <span style="color:var(--text-3);font-weight:400">(optional)</span></label><input class="inp" id="sp" name="pseb" placeholder="e.g. PSEB-F-12345" maxlength="30"><div class="hint">Needed for the 0.25% tax rate on work for clients abroad. You can add it later.</div></div>` : ''}
</form>
<div class="ofoot" style="justify-content:flex-start"><button class="btn light" data-act="signup">Create account and continue</button></div>
<p class="hint" style="margin-top:14px">Prototype: no password needed.</p></div>`);
}
function signinPage() {
  return authShell(0, `<div class="owrap" style="width:560px"><h1 style="font-size:48px">Welcome back.</h1>
<p class="lead" style="margin:12px auto 0;max-width:none">Sign in with your email.</p>
<form class="form" id="iform" style="text-align:left" autocomplete="off"><div class="f"><label for="ie">Email</label><input class="inp" id="ie" name="email" type="email" placeholder="you@company.com"></div></form>
<div class="ofoot"><button class="btn light" data-act="signin" style="width:100%">Sign in</button></div>
<p class="sub3" style="margin-top:14px">New here? <a href="#/signup" style="text-decoration:underline;color:var(--text)">Create an account</a></p>
<div class="label" style="margin-top:44px;text-align:left">Or open a demo account</div>
<div class="demoacc">${DEMO.map(d => { const u = MP.db.users[d.id]; return `<button class="dacc" data-act="demo" data-id="${u.id}"><span class="av2">${initials(u.name)}</span><span><b>${esc(u.name)}</b><small>${roleWord(u.role)} · ${d.hint}</small></span><span class="go">→</span></button>`; }).join('')}</div>
<p class="hint" style="margin-top:14px;justify-content:center">Prototype: no password needed.</p></div>`);
}

/* ---------------- welcome (step 3 of sign-up) ---------------- */
function welcomePage() {
  const u = me(); const c = !isClient();
  const invites = myContracts().filter(k => k.status === 'pending' && k.createdBy !== u.id);
  const flow = c ? [
    ['You', 'Add a client', 'Their name, email and the milestones. They get an invite.'],
    ['Client', 'Accepts and locks the money', 'The money for a milestone sits in escrow before you start.'],
    ['You', 'Deliver the work', 'Upload it. The client sees a watermarked preview.'],
    ['Client', 'Approves', 'Or asks for one of the free revisions you agreed.'],
    ['MilePay', 'Pays you', 'Money released, 0.25% export tax recorded for you.'],
  ] : [
    ['You', 'Hire a contractor', 'Their name, email and the milestones. They get an invite.'],
    ['Contractor', 'Accepts', 'They confirm the work and the price.'],
    ['You', 'Lock the money', 'It stays in escrow, safe, until you approve.'],
    ['Contractor', 'Delivers', 'You get a watermarked preview to review.'],
    ['You', 'Approve', 'Only then is the money released. Not right? Ask for a revision.'],
  ];
  return authShell(3, `<div class="owrap" style="width:980px"><div class="label" style="font-size:13.5px">Welcome, ${esc(u.name)}</div>
<h1>${c ? 'Here\'s how you get paid.' : 'Here\'s how you hire safely.'}</h1>
<p class="lead" style="margin:12px auto 0;max-width:620px">${c ? 'Every contract follows the same five steps. You always know whose turn it is.' : 'Every contract follows the same five steps. Your money only moves when you say so.'}</p>
<div class="wflow">${flow.map(([who, t, d], i) => `<div class="wstep${who === 'You' ? ' you' : ''}"><span class="who">${who === 'You' ? 'You' : who}</span><span class="k">${i + 1}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
${invites.length ? `<div class="banner ok" style="margin-top:26px;text-align:left"><span><b>${esc(MP.db.users[invites[0].createdBy].name)}</b> already invited you to a contract: ${esc(invites[0].title)}.</span><a class="btn light sm" href="#/c/${invites[0].id}">Review invitation</a></div>` : ''}
<div class="ofoot"><a class="btn" href="#/app">Go to my dashboard</a>${invites.length ? '' : `<a class="btn light" href="#/new">${c ? '+ Add my first client' : '+ Hire my first contractor'}</a>`}</div></div>`);
}

