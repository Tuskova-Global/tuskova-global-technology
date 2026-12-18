/* Recruiter dashboard (part 2): applications table, candidate drawer, role editor, CSV export. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U, D = TG.D, A = TG.Admin, esc = U.esc;

  function filtered() {
    const S = A.S, q = S.q.trim().toLowerCase();
    return S.apps.filter((a) => (!S.role || a.roleId === S.role) && (!S.status || a.status === S.status) &&
      (!q || [a.name, a.email, a.roleTitle, a.country, a.institution].join(' ').toLowerCase().indexOf(q) >= 0));
  }

  function rows() {
    const list = filtered();
    if (!list.length) return '<div class="empty"><p>' + (A.S.apps.length ? 'No applications match these filters.' : 'No applications yet. They will appear here as soon as candidates apply.') + '</p></div>';
    return '<div class="table-wrap"><table class="data"><thead><tr><th>Candidate</th><th>Role</th><th>Country</th><th>Degree</th><th>Submitted</th><th>Status</th></tr></thead><tbody>' +
      list.map((a) => '<tr class="clickable" data-act="open-app" data-ref="' + esc(a.ref) + '" tabindex="0"><td><strong>' + esc(a.name) + (a.demo ? ' <span class="badge example">Example</span>' : '') +
        '</strong><span class="muted block">' + esc(a.email) + '</span></td><td>' + esc(a.roleTitle) + '</td><td>' + esc(a.country) + '</td><td>' + esc(a.degree) + '</td><td class="nowrap">' +
        esc(U.fmtDate(a.createdAt)) + '</td><td>' + A.badge(a.status) + '</td></tr>').join('') + '</tbody></table></div><p class="muted count">' + list.length + ' of ' + A.S.apps.length + ' applications</p>';
  }

  A.appsTab = () => {
    const S = A.S;
    return '<div class="toolbar filters"><input class="input" id="flt-q" type="search" placeholder="Search name, email, country" aria-label="Search applications" value="' + esc(S.q) + '">' +
      '<select class="input" id="flt-role" aria-label="Filter by role"><option value="">All roles</option>' + S.roles.map((r) => '<option value="' + esc(r.id) + '"' + (S.role === r.id ? ' selected' : '') + '>' + esc(r.title) + '</option>').join('') + '</select>' +
      '<select class="input" id="flt-status" aria-label="Filter by status"><option value="">All statuses</option>' + D.STATUSES.map((s) => '<option value="' + s + '"' + (S.status === s ? ' selected' : '') + '>' + A.label(s) + '</option>').join('') + '</select>' +
      '<button class="btn btn-ghost" data-act="export">Export CSV</button></div><div id="apps-table">' + rows() + '</div>';
  };

  const cell = (l, v) => v ? '<div class="kv"><dt>' + l + '</dt><dd>' + v + '</dd></div>' : '';
  const link = (u) => u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u) + '</a>' : '';

  A.openApp = (ref) => {
    const a = A.S.apps.find((x) => x.ref === ref); if (!a) return;
    const m = U.modal('<div class="drawer-head"><div><span class="tag">' + esc(a.roleTitle) + '</span><h3 class="modal-title">' + esc(a.name) + (a.demo ? ' <span class="badge example">Example</span>' : '') + '</h3>' +
      '<p class="muted">Ref ' + esc(a.ref) + ' &middot; ' + esc(U.fmtDateTime(a.createdAt)) + '</p></div><button class="icon-x" type="button" data-close aria-label="Close">&times;</button></div>' +
      '<dl class="kvs">' + cell('Title', esc(a.title)) + cell('Gender', esc(a.gender)) + cell('Email', esc(a.email)) + cell('Phone', esc(a.phone)) + cell('Residence', esc([a.city, a.country].filter(Boolean).join(', '))) +
      cell('Highest degree', esc(a.degree)) + cell('Field', esc(a.field)) + cell('Institution', esc(a.institution) + (a.gradYear ? ' (' + esc(a.gradYear) + ')' : '')) +
      cell('LinkedIn', link(a.linkedin)) + cell('GitHub', link(a.github)) + cell('Portfolio', link(a.portfolio)) +
      cell('Availability', esc(a.hoursPerWeek)) + cell('Earliest start', esc(a.startDate)) + cell('Heard about us via', esc(a.heardFrom)) + '</dl>' +
      (a.refName ? '<h4>Referral</h4><dl class="kvs">' + cell('Name', esc(a.refName)) + cell('Email', esc(a.refEmail)) + cell('Role', esc(a.refRole)) + cell('Organization', esc(a.refOrg)) + '</dl>' : '') +
      '<h4>Why they want to join</h4><p class="prose">' + esc(a.why) + '</p><h4>Other commitments</h4><p class="prose">' + esc(a.commitments) + '</p>' +
      '<div class="drawer-actions"><button class="btn btn-ghost" type="button" id="dl-resume">Download resume' + (a.resumeName ? ' (' + esc(a.resumeName) + ')' : '') + '</button></div>' +
      '<h4>Review</h4><div class="field"><label for="d-status">Status</label><select class="input" id="d-status">' + D.STATUSES.map((s) => '<option value="' + s + '"' + (a.status === s ? ' selected' : '') + '>' + A.label(s) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="d-notes">Private notes</label><textarea class="input" id="d-notes" rows="3" maxlength="2000">' + esc(a.notes) + '</textarea></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-close>Close</button><button class="btn btn-primary" type="button" id="d-save">Save review</button></div>',
      { drawer: true, label: 'Application from ' + a.name });
    U.$('#dl-resume', m.el).addEventListener('click', async () => {
      const r = await TG.Api.admin('adminGetResume', { ref: a.ref });
      if (!r.ok) { U.toast(r.message || 'Could not fetch the resume.', 'error'); return; }
      U.download(r.data.name, r.data.mime, r.data.data, true);
    });
    U.$('#d-save', m.el).addEventListener('click', async () => {
      const r = await TG.Api.admin('adminUpdateApplication', { ref: a.ref, status: U.$('#d-status', m.el).value, notes: U.$('#d-notes', m.el).value });
      if (!r.ok) { U.toast(r.message || 'Could not save.', 'error'); return; }
      U.toast('Review saved.', 'ok'); m.close(); A.reload();
    });
  };

  /* ---------- role editor ---------- */
  A.roleEditor = (id) => {
    const r = A.S.roles.find((x) => x.id === id) || { title: '', department: '', summary: '', about: '', responsibilities: [], requirements: [], learning: [], mode: '', duration: '', compensation: '', cap: 10, status: 'active', total: 0 };
    const isNew = !id;
    const f = (name, label, v, o) => { o = o || {}; return '<div class="field" data-f="' + name + '"><label for="r-' + name + '">' + label + '</label>' +
      (o.area ? '<textarea class="input" id="r-' + name + '" rows="' + o.area + '">' + esc(v) + '</textarea>' : '<input class="input" id="r-' + name + '" type="' + (o.type || 'text') + '" value="' + esc(v) + '"' + (o.list ? ' list="dept-list"' : '') + (o.max ? ' max="' + o.max + '" min="1"' : '') + '>') +
      (o.hint ? '<p class="hint">' + o.hint + '</p>' : '') + '</div>'; };
    const sel = (name, label, opts, v) => '<div class="field" data-f="' + name + '"><label for="r-' + name + '">' + label + ' <span class="req" aria-hidden="true">*</span></label><select class="input" id="r-' + name + '"><option value="">Select</option>' +
      opts.map((o) => '<option' + (v === o ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></div>';
    const m = U.modal('<h3 class="modal-title">' + (isNew ? 'Add a role' : 'Edit role') + '</h3><div class="form-grid">' +
      f('title', 'Role title', r.title) + f('department', 'Department', r.department, { list: 1 }) +
      '<datalist id="dept-list">' + Array.from(new Set(A.S.roles.map((x) => x.department))).map((d) => '<option value="' + esc(d) + '">').join('') + '</datalist>' +
      '<div class="span2">' + f('summary', 'One-line summary (shown at the top of the role page)', r.summary) + '</div>' +
      '<div class="span2">' + f('about', 'About the role', r.about, { area: 3 }) + '</div>' +
      '<div class="span2">' + f('responsibilities', 'What they will do', r.responsibilities.join('\n'), { area: 4, hint: 'One item per line.' }) + '</div>' +
      '<div class="span2">' + f('requirements', 'What we are looking for', r.requirements.join('\n'), { area: 4, hint: 'One item per line.' }) + '</div>' +
      '<div class="span2">' + f('learning', 'What they will gain', r.learning.join('\n'), { area: 3, hint: 'One item per line.' }) + '</div>' +
      sel('mode', 'Work mode', D.MODES, r.mode) + sel('duration', 'Duration', D.DURATIONS, r.duration) + sel('compensation', 'Compensation', D.COMPENSATIONS, r.compensation) +
      f('cap', 'Applications per round', r.cap, { type: 'number', max: 500 }) +
      '<div class="field"><label for="r-status">Status</label><select class="input" id="r-status">' + ['active', 'closed', 'draft'].map((s) => '<option value="' + s + '"' + (r.status === s ? ' selected' : '') + '>' + A.label(s) + (s === 'draft' ? ' (hidden)' : '') + '</option>').join('') + '</select></div></div>' +
      '<div class="modal-actions">' + (!isNew && !r.total ? '<button class="btn btn-danger-ghost" type="button" id="r-del">Delete</button>' : '') + '<span class="grow"></span>' +
      '<button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-primary" type="button" id="r-save">' + (isNew ? 'Add role' : 'Save changes') + '</button></div>', { wide: true, label: 'Role editor' });
    const g = (n) => U.$('#r-' + n, m.el).value;
    U.$('#r-save', m.el).addEventListener('click', async () => {
      const role = { id: id || undefined, title: g('title'), department: g('department'), summary: g('summary'), about: g('about'), responsibilities: g('responsibilities'),
        requirements: g('requirements'), learning: g('learning'), mode: g('mode'), duration: g('duration'), compensation: g('compensation'), cap: g('cap'), status: g('status') };
      const res = await TG.Api.admin('adminSaveRole', { role: role });
      U.$$('.field-err', m.el).forEach((n) => n.remove());
      if (!res.ok) {
        const fl = res.fields || {};
        Object.keys(fl).forEach((k) => { const w = U.$('[data-f="' + k + '"]', m.el); if (w) { const p = document.createElement('p'); p.className = 'field-err'; p.textContent = fl[k]; w.appendChild(p); } });
        if (!Object.keys(fl).length) U.toast(res.message || 'Could not save the role.', 'error'); return;
      }
      U.toast(isNew ? 'Role added and open for applications.' : 'Role updated.', 'ok'); m.close(); A.reload();
    });
    const del = U.$('#r-del', m.el);
    if (del) del.addEventListener('click', async () => {
      if (!(await U.confirm({ title: 'Delete this role?', body: 'This cannot be undone.', confirmText: 'Delete role', danger: true }))) return;
      const res = await TG.Api.admin('adminDeleteRole', { id: id });
      if (!res.ok) { U.toast(res.message || 'Could not delete.', 'error'); return; }
      U.toast('Role deleted.', 'ok'); m.close(); A.reload();
    });
  };

  A.bulkDetails = () => {
    const opts = (arr) => '<option value="">Select</option>' + arr.map((o) => '<option>' + esc(o) + '</option>').join('');
    const m = U.modal('<h3 class="modal-title">Complete and publish draft roles</h3><p>These choices apply to every draft role. You can still change any role individually afterwards.</p>' +
      '<div class="field" data-f="mode"><label for="b-mode">Work mode</label><select class="input" id="b-mode" autofocus>' + opts(D.MODES) + '</select></div>' +
      '<div class="field" data-f="duration"><label for="b-duration">Duration</label><select class="input" id="b-duration">' + opts(D.DURATIONS) + '</select></div>' +
      '<div class="field" data-f="compensation"><label for="b-compensation">Compensation</label><select class="input" id="b-compensation">' + opts(D.COMPENSATIONS) + '</select></div>' +
      '<label class="check"><input type="checkbox" id="b-publish" checked> Publish them now</label>' +
      '<div class="modal-actions"><button class="btn btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-primary" type="button" id="b-go">Apply to draft roles</button></div>', { label: 'Complete draft roles' });
    U.$('#b-go', m.el).addEventListener('click', async () => {
      const g = (k) => U.$('#b-' + k, m.el).value;
      const res = await TG.Api.admin('adminBulkDetails', { mode: g('mode'), duration: g('duration'), compensation: g('compensation'), publish: U.$('#b-publish', m.el).checked });
      U.$$('.field-err', m.el).forEach((n) => n.remove());
      if (!res.ok) {
        const fl = res.fields || {};
        Object.keys(fl).forEach((k) => { const w = U.$('[data-f="' + k + '"]', m.el); if (w) { const p = document.createElement('p'); p.className = 'field-err'; p.textContent = fl[k]; w.appendChild(p); } });
        if (!Object.keys(fl).length) U.toast(res.message || 'Could not update the roles.', 'error'); return;
      }
      U.toast(res.data.updated + (res.data.updated === 1 ? ' role updated.' : ' roles updated.'), 'ok'); m.close(); A.reload();
    });
  };

  /* ---------- filters + export ---------- */
  A.onAct = (act) => {
    if (act !== 'export') return;
    const head = ['Reference', 'Submitted', 'Status', 'Role', 'Title', 'First name', 'Last name', 'Gender', 'Email', 'Phone', 'Country', 'City', 'Degree', 'Field', 'Institution', 'Graduation year', 'LinkedIn', 'GitHub', 'Portfolio',
      'Why join', 'Commitments', 'Hours per week', 'Start date', 'Heard from', 'Referrer name', 'Referrer email', 'Referrer role', 'Referrer organization', 'Notes'];
    const list = filtered().map((a) => [a.ref, a.createdAt, a.status, a.roleTitle, a.title, a.firstName, a.lastName, a.gender, a.email, a.phone, a.country, a.city, a.degree, a.field, a.institution, a.gradYear,
      a.linkedin, a.github, a.portfolio, a.why, a.commitments, a.hoursPerWeek, a.startDate, a.heardFrom, a.refName, a.refEmail, a.refRole, a.refOrg, a.notes]);
    U.download('tuskova-applications.csv', 'text/csv', U.csv([head].concat(list)));
  };
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'flt-q') return;
    A.S.q = e.target.value; const t = U.$('#apps-table'); if (t) t.innerHTML = rows();
  });
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'flt-role' && e.target.id !== 'flt-status') return;
    if (e.target.id === 'flt-role') A.S.role = e.target.value; else A.S.status = e.target.value;
    const t = U.$('#apps-table'); if (t) t.innerHTML = rows();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr.clickable')) A.openApp(e.target.dataset.ref);
  });
})();
