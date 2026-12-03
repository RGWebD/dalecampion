/* Password reset landing page: the emailed link signs the user in for recovery, then they set a new password. */
(async function(){
'use strict';
const {$, esc, C} = DC;
const el = $('#reset');
const hash = new URLSearchParams(location.hash.slice(1)), q = new URLSearchParams(location.search);
const linkErr = hash.get('error_description') || q.get('error_description');
const sb = supabase.createClient(C.url, C.anon, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}});
const sign = `<div class="dl-sign" aria-hidden="true"><b>NEW PERMIT</b><span class="mono">Choose a password</span></div>`;
function bad(msg){
  el.innerHTML = `${sign}<h1>That link didn't work</h1><p class="sub">${esc(msg)}</p><p class="sub">Reset links work once and expire after an hour. Ask for a fresh one from the sign-in page.</p><a class="btn sign" href="dashboard.html">Back to sign in ▸</a>`;
}
if (linkErr) return bad(linkErr.replace(/\+/g, ' '));
let recovering = /type=recovery/.test(location.hash) || q.has('code');
sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') recovering = true; });
if (q.has('code')){ const {error} = await sb.auth.exchangeCodeForSession(q.get('code')); if (error) return bad(error.message); }
const {data: {session}} = await sb.auth.getSession();
if (!session) return bad('This page only works from the link in a password-reset email.');
history.replaceState(null, '', location.pathname);
el.innerHTML = `${sign}<h1>Pick a new password</h1><p class="sub">Signed in as <b>${esc(session.user.email)}</b>${recovering ? ' from your reset link' : ''}. Use at least 8 characters.</p>
<form class="dform" data-new><label>New password<input type="password" name="pw" minlength="8" autocomplete="new-password" required></label>
<label>Type it again<input type="password" name="pw2" minlength="8" autocomplete="new-password" required></label>
<label class="ck"><input type="checkbox" data-showpw> Show passwords</label>
<button class="btn sign" type="submit">Save my new password ▸</button><p class="derr" role="alert"></p></form>`;
const f = $('[data-new]'), err = $('.derr', f);
$('[data-showpw]').onchange = e => f.querySelectorAll('input[name^=pw]').forEach(i => i.type = e.target.checked ? 'text' : 'password');
f.querySelector('input').focus();
f.onsubmit = async e => {
  e.preventDefault(); err.textContent = ''; const d = new FormData(f);
  if (d.get('pw') !== d.get('pw2')){ err.textContent = "Those two don't match."; return; }
  const b = $('button[type=submit]', f); b.disabled = true; b.textContent = 'Saving…';
  const {error} = await sb.auth.updateUser({password: d.get('pw')});
  if (error){ err.textContent = error.message; b.disabled = false; b.textContent = 'Save my new password ▸'; return; }
  el.innerHTML = `${sign}<h1>All set</h1><p class="sub">Your new password is saved and you're signed in.</p><a class="btn sign" href="dashboard.html">Go to the ranger station ▸</a>`;
};
})();
