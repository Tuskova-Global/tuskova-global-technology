/* Open roles: six tiles on the home page, the all-roles page (search + filters) and the role detail page. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U, esc = U.esc;
  const HOME_COUNT = 6;

  const pct = (r) => Math.min(100, Math.round((r.applied / r.cap) * 100));
  const spots = (r) => r.left + ' of ' + r.cap + ' spots left';
  const list = (items) => '<ul class="ticks">' + (items || []).map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul>';
  const arrow = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* a tile: at most two tags, the title, the spots bar and the link */
  function card(r, i) {
    const tags = [r.department, r.mode].filter(Boolean).slice(0, 2);
    return '<a class="role-card spot" href="#/roles/' + esc(r.slug) + '" data-go data-reveal style="--d:' + ((i % 3) * 0.08).toFixed(2) + 's">' +
      '<div class="tags">' + tags.map((t, k) => '<span class="tag' + (k ? ' soft' : '') + '">' + esc(t) + '</span>').join('') + '</div>' +
      '<h3>' + esc(r.title) + '</h3>' +
      '<div class="spots"><span>' + spots(r) + '</span><div class="bar"><i style="width:' + pct(r) + '%"></i></div></div>' +
      '<span class="go">View role ' + arrow + '</span></a>';
  }

  /* ---------- home: first six roles + "browse all" ---------- */
  async function loadHome() {
    const grid = U.$('#roles-grid'), more = U.$('#roles-more'); if (!grid) return;
    if (!grid.children.length) grid.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    const r = await TG.Api.roles(true);
    if (!r.ok) { more.hidden = true; grid.innerHTML = '<p class="empty">' + esc(r.message || 'We could not load roles right now.') + ' <button type="button" class="link-btn" data-retry>Try again</button></p>'; return; }
    const roles = r.data.roles;
    if (!roles.length) {
      more.hidden = true;
      grid.innerHTML = '<div class="empty big"><h3>All roles are full for now.</h3><p>New rounds open regularly. <a href="#/" data-scroll="connect">Reach out</a> and we will keep you in mind.</p></div>';
      return;
    }
    grid.innerHTML = roles.slice(0, HOME_COUNT).map(card).join('');
    more.hidden = false;
    U.$('#roles-more-btn').textContent = roles.length > HOME_COUNT ? 'Browse all ' + roles.length + ' roles' : 'Search and filter roles';
    TG.FX.observe(grid);
  }

  /* ---------- all roles: search + a few filters ---------- */
  async function renderAll(root) {
    const t = TG.Router.token;
    document.title = 'Open roles | Tuskova Global';
    root.innerHTML = '<div class="container roles-page"><div class="skeleton tall"></div></div>';
    const r = await TG.Api.roles(true);
    if (t !== TG.Router.token) return;
    if (!r.ok) { root.innerHTML = '<div class="container roles-page"><div class="empty big"><h2>We could not load roles right now.</h2><a class="btn btn-primary" href="#/roles" data-go>Try again</a></div></div>'; return; }
    const roles = r.data.roles;
    const uniq = (k) => Array.from(new Set(roles.map((x) => x[k]).filter(Boolean)));
    const opt = (arr) => arr.map((v) => '<option>' + esc(v) + '</option>').join('');
    root.innerHTML = '<div class="container roles-page"><a class="back" href="#/" data-scroll="careers">' + '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg> Back</a>' +
      '<span class="tag">Careers</span><h1>Open roles</h1>' +
      '<div class="filter-bar"><input class="input search" id="rf-q" type="search" placeholder="Search roles" aria-label="Search roles">' +
      '<select class="input" id="rf-dept" aria-label="Department"><option value="">All departments</option>' + opt(uniq('department')) + '</select>' +
      '<select class="input" id="rf-mode" aria-label="Work mode"><option value="">Any work mode</option>' + opt(uniq('mode')) + '</select>' +
      '<select class="input" id="rf-comp" aria-label="Compensation"><option value="">Any compensation</option>' + opt(uniq('compensation')) + '</select></div>' +
      '<p class="result-count" id="rf-count" aria-live="polite"></p><div class="roles-grid" id="rf-grid"></div></div>';
    const q = U.$('#rf-q'), d = U.$('#rf-dept'), m = U.$('#rf-mode'), c = U.$('#rf-comp'), grid = U.$('#rf-grid'), count = U.$('#rf-count');
    function draw(animate) {
      const term = q.value.trim().toLowerCase();
      const out = roles.filter((x) => (!d.value || x.department === d.value) && (!m.value || x.mode === m.value) && (!c.value || x.compensation === c.value) &&
        (!term || [x.title, x.department, x.mode, x.compensation].join(' ').toLowerCase().indexOf(term) >= 0));
      count.textContent = out.length === roles.length ? roles.length + (roles.length === 1 ? ' role open' : ' roles open') : 'Showing ' + out.length + ' of ' + roles.length + ' roles';
      grid.innerHTML = out.length ? out.map((x, i) => card(x, animate ? i : 0).replace(' data-reveal', animate ? ' data-reveal' : '')).join('')
        : '<div class="empty big" style="grid-column:1/-1"><h3>No roles match those filters.</h3><button type="button" class="btn btn-ghost" id="rf-clear">Clear filters</button></div>';
      if (animate) TG.FX.observe(grid); else U.$$('[data-reveal]', grid).forEach((e) => { e.removeAttribute('data-reveal'); });
      const clr = U.$('#rf-clear'); if (clr) clr.addEventListener('click', () => { q.value = d.value = m.value = c.value = ''; draw(false); });
    }
    [q, d, m, c].forEach((el) => el.addEventListener(el === q ? 'input' : 'change', () => draw(false)));
    draw(true);
    window.scrollTo(0, 0);
  }

  /* ---------- one role ---------- */
  async function renderRole(root, slug) {
    const t = TG.Router.token;
    root.innerHTML = '<div class="container role-page"><div class="skeleton tall"></div></div>';
    const r = await TG.Api.call('role', { slug: slug });
    if (t !== TG.Router.token) return;
    if (!r.ok) {
      root.innerHTML = '<div class="container role-page"><div class="empty big"><h2>We could not find that role.</h2><p>It may have been removed.</p>' +
        '<a class="btn btn-primary" href="#/roles" data-go>See open roles</a></div></div>';
      return;
    }
    const role = r.data.role, open = role.status === 'active';
    document.title = role.title + ' | Tuskova Global';
    const chips = ['Internship', role.department, role.mode, role.duration, role.compensation].filter(Boolean)
      .map((c) => '<span class="chip">' + esc(c) + '</span>').join('');
    const applyBlock = open
      ? '<p class="apply-kicker"><span class="live"></span>Applications open</p><p class="apply-spots"><strong>' + role.left + '</strong> of ' + role.cap + ' spots left</p>' +
        '<div class="bar"><i style="width:' + pct(role) + '%"></i></div>' +
        '<a class="btn btn-primary btn-block" href="#/apply/' + esc(role.slug) + '" data-go>Apply now</a>'
      : '<p class="apply-kicker closed">Applications closed</p><p class="apply-spots">This role has reached its application limit for now.</p>' +
        '<a class="btn btn-primary btn-block" href="#/roles" data-go>See other open roles</a>';
    root.innerHTML =
      '<div class="container role-page"><a class="back" href="#/roles" data-go><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg> All roles</a>' +
      '<div class="role-layout"><article class="role-body">' +
      '<span class="tag">' + esc(role.department) + '</span><h1>' + esc(role.title) + '</h1><div class="chips">' + chips + '</div>' +
      '<p class="lead">' + esc(role.summary) + '</p>' +
      (role.about ? '<h2>About the role</h2><p>' + esc(role.about) + '</p>' : '') +
      (role.responsibilities.length ? '<h2>What you will do</h2>' + list(role.responsibilities) : '') +
      (role.requirements.length ? '<h2>What we are looking for</h2>' + list(role.requirements) : '') +
      (role.learning.length ? '<h2>What you will gain</h2>' + list(role.learning) : '') +
      '<p class="fine">Questions about this role? <a href="#/" data-scroll="connect">Reach out</a> or ask Tuko, the chat assistant.</p></article>' +
      '<aside class="apply-card" aria-label="Apply"><div class="apply-card-inner">' + applyBlock + '</div></aside></div></div>' +
      (open ? '<div class="apply-bar"><div><strong>' + role.left + ' of ' + role.cap + '</strong> spots left</div><a class="btn btn-primary" href="#/apply/' + esc(role.slug) + '" data-go>Apply now</a></div>' : '');
    document.body.classList.toggle('has-apply-bar', open);
    TG.FX.refresh(root);
  }

  TG.Careers = { loadHome: loadHome, renderAll: renderAll, renderRole: renderRole, pct: pct };
  document.addEventListener('click', (e) => { if (e.target.closest('[data-retry]')) loadHome(); });
})();
