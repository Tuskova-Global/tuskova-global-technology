/* Recruiter dashboard (part 1): sign-in, shell, overview, roles. Part 2 (admin-apps.js): applications + editors. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U, esc = U.esc;
  const A = (TG.Admin = { S: { tab: 'overview', roles: [], apps: [], q: '', role: '', status: '' }, root: null, L: { stage: 'password' } });
  const label = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  A.badge = (s) => '<span class="badge ' + esc(s) + '">' + esc(label(s)) + '</span>';
  A.label = label;

  /* ---------- sign-in ---------- */
  function login(msg) {
    const demo = TG.Api.demo, L = A.L, email = U.session.get('tg_admin_hint') || 'tuskova.talent@gmail.com';
    const hint = demo ? '<div class="demo-hint"><strong>Preview mode.</strong> Demo password: <code>' + esc(TG.Mock.DEMO_PASSWORD) + '</code>' +
      (L.demoCode ? '. Your sign-in code: <code>' + esc(L.demoCode) + '</code> (in the live site it is emailed to the recruiter inbox)' : '') + '</div>' : '';
    A.root.innerHTML = '<div class="container admin-login"><form class="panel gate" id="adm-login" novalidate><span class="tag">Recruiter access</span>' +
      (L.stage === 'password'
        ? '<h1>Sign in</h1><p>Signed in as <strong>' + esc(email) + '</strong>. Enter your password to receive a one-time code.</p>' +
          '<div class="field"><label for="a-pass">Password</label><input class="input" id="a-pass" name="password" type="password" autocomplete="current-password" autofocus required></div>'
        : '<h1>Check your email</h1><p>We sent a 6-digit code to the recruiter inbox. It expires in 10 minutes.</p>' +
          '<div class="field"><label for="a-code">Sign-in code</label><input class="input code-input" id="a-code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" autofocus required></div>') +
      (msg ? '<p class="field-err" role="alert">' + esc(msg) + '</p>' : '') + hint +
      '<button class="btn btn-primary btn-block" type="submit" id="adm-btn">' + (L.stage === 'password' ? 'Send my code' : 'Sign in') + '</button>' +
      (L.stage === 'code' ? '<button class="link-btn" type="button" data-act="restart">Use a different password</button>' : '') + '</form></div>';
  }

  async function submitLogin(form) {
    const btn = U.$('#adm-btn'); btn.disabled = true;
    if (A.L.stage === 'password') {
      const r = await TG.Api.call('adminLogin', { password: form.elements.password.value });
      if (!r.ok) { login(r.message); return; }
      A.L.stage = 'code'; A.L.demoCode = r.data.demo && r.data.demo.code; login();
    } else {
      const r = await TG.Api.call('adminVerify', { code: form.elements.code.value });
      if (!r.ok) { if (r.error === 'code_expired') A.L = { stage: 'password' }; login(r.message); return; }
      U.session.set('tg_admin_token', r.data.token); A.L = { stage: 'password' };
      load();
    }
  }

  /* ---------- data ---------- */
  async function load() {
    A.root.innerHTML = '<div class="container admin"><div class="skeleton tall"></div></div>';
    const [r, a] = await Promise.all([TG.Api.admin('adminListRoles'), TG.Api.admin('adminListApplications')]);
    if (!TG.Api.token()) return;
    if (!r.ok || !a.ok) { A.root.innerHTML = '<div class="container admin"><div class="empty big"><h2>We could not load the dashboard.</h2><p>' + esc((r.message || a.message) || '') + '</p><button class="btn btn-primary" data-act="reload">Try again</button></div></div>'; return; }
    A.S.roles = r.data.roles; A.S.apps = a.data.applications; shell();
  }
  A.reload = async () => {
    const [r, a] = await Promise.all([TG.Api.admin('adminListRoles'), TG.Api.admin('adminListApplications')]);
    if (r.ok && a.ok) { A.S.roles = r.data.roles; A.S.apps = a.data.applications; TG.Api.bust(); draw(); }
  };

  /* ---------- shell ---------- */
  function shell() {
    const S = A.S;
    A.root.innerHTML = '<div class="container admin"><header class="admin-head"><div><span class="tag">Recruiter dashboard</span><h1>Hiring command centre</h1></div>' +
      '<div class="admin-tools">' + (TG.Api.demo ? '<button class="link-btn" data-act="reset-demo">Reset demo data</button>' : '') + '<button class="btn btn-ghost btn-sm" data-act="logout">Sign out</button></div></header>' +
      (TG.Api.demo ? '<div class="demo-hint wide"><strong>Preview mode:</strong> data lives in this browser only. Rows marked Example are sample data. Connect the backend to go live.</div>' : '') +
      '<div class="tabs" role="tablist">' + [['overview', 'Overview'], ['roles', 'Roles'], ['applications', 'Applications']].map((t) =>
        '<button type="button" role="tab" class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-act="tab" data-tab="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>' +
      '<div id="adm-content"></div></div>';
    draw();
  }
  function draw() {
    const S = A.S, c = U.$('#adm-content'); if (!c) return;
    U.$$('.tab').forEach((t) => { const on = t.dataset.tab === S.tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
    c.innerHTML = S.tab === 'overview' ? overview() : S.tab === 'roles' ? rolesTab() : A.appsTab();
  }
  A.draw = draw;

  function overview() {
    const S = A.S, week = Date.now() - 7 * 864e5;
    const stat = (n, l, tone) => '<div class="stat ' + (tone || '') + '"><strong>' + n + '</strong><span>' + l + '</span></div>';
    const full = S.roles.filter((r) => r.status === 'closed' && r.closedReason === 'cap');
    return '<div class="stats">' + stat(S.apps.length, 'Total applications') + stat(S.apps.filter((a) => a.status === 'new').length, 'New, awaiting review', 'hot') +
      stat(S.apps.filter((a) => new Date(a.createdAt) > week).length, 'Received this week') + stat(S.roles.filter((r) => r.status === 'active').length, 'Active roles') + '</div>' +
      '<div class="two-col"><section class="panel"><h2>Needs your attention</h2>' + (full.length
        ? '<ul class="plain">' + full.map((r) => '<li><div><strong>' + esc(r.title) + '</strong><span class="muted">Reached its limit of ' + r.cap + ' applications and closed automatically.</span></div>' +
          '<button class="btn btn-primary btn-sm" data-act="reopen" data-id="' + esc(r.id) + '">Reopen</button></li>').join('') + '</ul>'
        : '<p class="muted">Nothing waiting. Roles that hit their limit will appear here so you can reopen them.</p>') + '</section>' +
      '<section class="panel"><h2>Latest applications</h2>' + (S.apps.length ? '<ul class="plain">' + S.apps.slice(0, 6).map((a) =>
        '<li><div><strong>' + esc(a.name) + (a.demo ? ' <span class="badge example">Example</span>' : '') + '</strong><span class="muted">' + esc(a.roleTitle) + ' &middot; ' + esc(U.fmtDate(a.createdAt)) + '</span></div>' +
        '<button class="link-btn" data-act="open-app" data-ref="' + esc(a.ref) + '">Open</button></li>').join('') + '</ul>' : '<p class="muted">No applications yet.</p>') + '</section></div>';
  }

  function rolesTab() {
    const S = A.S;
    const drafts = S.roles.filter((r) => r.status === 'draft').length;
    return (drafts ? '<div class="bulk-note"><p><strong>' + drafts + ' draft ' + (drafts === 1 ? 'role needs' : 'roles need') + ' details before going live.</strong> Choose the work mode, duration and compensation once and publish them together.</p>' +
      '<button class="btn btn-primary btn-sm" data-act="bulk">Complete and publish</button></div>' : '') +
      '<div class="toolbar"><p class="muted">Roles open automatically and close after their application limit. Reopen a role to start a new round.</p>' +
      '<button class="btn btn-primary" data-act="new-role">Add role</button></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Role</th><th>Status</th><th>This round</th><th>All time</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      S.roles.map((r) => '<tr><td><strong>' + esc(r.title) + '</strong><span class="muted block">' + esc([r.department, r.mode, r.duration, r.compensation].filter(Boolean).join(' · ')) + '</span></td><td>' + A.badge(r.status) +
        (r.status === 'closed' ? '<span class="muted block">' + (r.closedReason === 'cap' ? 'Limit reached' : 'Closed by recruiter') + '</span>' : '') + '</td>' +
        '<td><span class="nowrap">' + r.applied + ' / ' + r.cap + '</span><div class="bar sm"><i style="width:' + Math.min(100, Math.round(r.applied / r.cap * 100)) + '%"></i></div></td><td>' + r.total + '</td>' +
        '<td class="actions"><button class="link-btn" data-act="edit-role" data-id="' + esc(r.id) + '">Edit</button>' +
        (r.status === 'active' ? '<button class="link-btn" data-act="close" data-id="' + esc(r.id) + '">Close</button>'
          : '<button class="link-btn strong" data-act="reopen" data-id="' + esc(r.id) + '">' + (r.status === 'draft' ? 'Publish' : 'Reopen') + '</button>') +
        (r.status !== 'draft' ? '<a class="link-btn" href="#/roles/' + esc(r.slug) + '" data-go>View</a>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
  }

  /* ---------- actions ---------- */
  async function setStatus(id, status, cap) {
    const r = await TG.Api.admin('adminRoleStatus', { id: id, status: status, cap: cap });
    if (!r.ok) { U.toast(r.message || 'Could not update the role.', 'error'); return; }
    U.toast(status === 'active' ? 'Role is open for applications.' : 'Role closed.', 'ok'); A.reload();
  }
  function reopen(id) {
    const role = A.S.roles.find((r) => r.id === id); if (!role) return;
    if (!role.mode || !role.duration || !role.compensation) { U.toast('Add the work mode, duration and compensation first.', 'error'); A.roleEditor(id); return; }
    const m = U.modal('<h3 class="modal-title">' + (role.status === 'draft' ? 'Publish' : 'Reopen') + ' ' + esc(role.title) + '</h3>' +
      '<p>' + (role.status === 'closed' && role.closedReason === 'cap' ? 'This starts a fresh round, so the application counter goes back to zero.' : 'The role becomes visible and accepts applications.') + '</p>' +
      '<div class="field"><label for="m-cap">Applications to accept this round</label><input class="input" id="m-cap" type="number" min="1" max="500" value="' + role.cap + '" autofocus></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-primary" type="button" id="m-go">Open role</button></div>', { label: 'Reopen role' });
    U.$('#m-go', m.el).addEventListener('click', () => { const cap = parseInt(U.$('#m-cap', m.el).value, 10) || role.cap; m.close(); setStatus(id, 'active', cap); });
  }

  function wire() {
    A.root.addEventListener('submit', (e) => { if (e.target.id === 'adm-login') { e.preventDefault(); submitLogin(e.target); } });
    A.root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-act]'); if (!b || !A.root.contains(b)) return;
      const act = b.dataset.act, id = b.dataset.id;
      if (act === 'tab') { A.S.tab = b.dataset.tab; draw(); }
      else if (act === 'logout') { await TG.Api.admin('adminLogout'); U.session.remove('tg_admin_token'); A.L = { stage: 'password' }; login(); }
      else if (act === 'restart') { A.L = { stage: 'password' }; login(); }
      else if (act === 'reload') load();
      else if (act === 'reopen') reopen(id);
      else if (act === 'close') { if (await U.confirm({ title: 'Close this role?', body: 'It disappears from the website and stops accepting applications until you reopen it.', confirmText: 'Close role', danger: true })) setStatus(id, 'closed'); }
      else if (act === 'new-role') A.roleEditor(null);
      else if (act === 'bulk') A.bulkDetails();
      else if (act === 'edit-role') A.roleEditor(id);
      else if (act === 'open-app') A.openApp(b.dataset.ref);
      else if (act === 'reset-demo') { await TG.Api.call('resetDemo'); U.toast('Demo data reset.', 'ok'); load(); }
      else if (A.onAct) A.onAct(act, b);
    });
  }

  A.render = (root) => {
    A.root = root; document.title = 'Recruiter dashboard | Tuskova Global';
    document.body.dataset.admin = '1';
    if (!root.dataset.adminWired) { root.dataset.adminWired = '1'; wire(); }
    if (TG.Api.token()) load(); else { A.L = { stage: 'password' }; login(); }
  };
  document.addEventListener('tg:unauthorized', () => { if (A.root && document.body.dataset.route === 'view' && document.body.dataset.admin) { A.L = { stage: 'password' }; login('Your session has expired. Please sign in again.'); } });
})();
