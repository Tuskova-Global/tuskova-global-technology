/* DEMO MODE ONLY: a browser-only imitation of the Google Apps Script backend.
 * Same actions, same rules (10-application cap, batches, duplicate check, admin sign-in),
 * but data lives in this browser. Delete nothing here when going live: it switches off by itself
 * as soon as TUSKOVA_CONFIG.API_URL is set. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U, D = TG.D;
  const KEY = 'tg_mock_db_v2';
  const ADMIN_EMAIL = 'tuskova.talent@gmail.com';
  const DEMO_PASSWORD = 'demo-admin';
  let db = null;

  function load() {
    if (db) return db;
    try { db = JSON.parse(U.local.get(KEY) || 'null'); } catch (e) { db = null; }
    if (!db) {
      const roles = TG.seedRoles();
      roles.find((r) => r.slug === 'project-coordinator').cap = 3;      // demo: one more application closes it
      const seo = roles.find((r) => r.slug === 'seo'); seo.status = 'closed'; seo.closedReason = 'manual'; // demo: reopen it from the dashboard
      db = { roles: roles, apps: TG.seedApps(roles), otp: null, sessions: {} };
      save();
    }
    return db;
  }
  function save() { U.local.set(KEY, JSON.stringify(db)); }
  const ok = (data) => ({ ok: true, data: data || {} });
  const fail = (error, message, extra) => Object.assign({ ok: false, error: error, message: message }, extra || {});
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), 220));
  const rand = (n) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

  const count = (role) => load().apps.filter((a) => a.roleId === role.id && a.batch === role.batch).length;
  const total = (role) => load().apps.filter((a) => a.roleId === role.id).length;
  function view(role) { const applied = count(role); return Object.assign({}, role, { applied: applied, left: Math.max(0, role.cap - applied), total: total(role) }); }
  /* a candidate may apply to 3 roles within 60 days */
  function limitFor(email) {
    const win = D.WINDOW_DAYS * 864e5, now = Date.now();
    const mine = load().apps.filter((a) => a.email === email).map((a) => new Date(a.createdAt).getTime()).filter((t) => now - t < win).sort((a, b) => a - b);
    return mine.length < D.MAX_ACTIVE_APPS ? { blocked: false } : { blocked: true, eligibleOn: new Date(mine[mine.length - D.MAX_ACTIVE_APPS] + win).toISOString() };
  }
  const detailErrs = (r) => { const e = {}; if (D.MODES.indexOf(r.mode) < 0) e.mode = 'Choose a work mode.'; if (D.DURATIONS.indexOf(r.duration) < 0) e.duration = 'Choose a duration.'; if (D.COMPENSATIONS.indexOf(r.compensation) < 0) e.compensation = 'Choose a compensation type.'; return e; };
  const byToken = (t) => load().sessions[t] && load().sessions[t] > Date.now();

  const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((s) => String(s).trim()).filter(Boolean);

  const A = {
    roles() { return ok({ roles: load().roles.filter((r) => r.status === 'active').sort((a, b) => a.sortOrder - b.sortOrder).map(view) }); },
    role(p) {
      const r = load().roles.find((x) => x.slug === p.slug);
      return !r || r.status === 'draft' ? fail('not_found', 'This role could not be found.') : ok({ role: view(r) });
    },
    startApply(p) {
      const email = String(p.email || '').trim().toLowerCase();
      if (!D.isEmail(email)) return fail('invalid_email', 'Please enter a valid email address.');
      if (email === ADMIN_EMAIL) return ok({ next: 'admin' });
      const r = load().roles.find((x) => x.slug === p.slug);
      if (!r || r.status === 'draft') return fail('not_found', 'This role could not be found.');
      if (r.status !== 'active') return ok({ next: 'closed' });
      const dup = load().apps.find((a) => a.roleId === r.id && a.email === email);
      if (dup) return ok({ next: 'duplicate', ref: dup.ref, submittedAt: dup.createdAt });
      const lim = limitFor(email);
      return lim.blocked ? ok({ next: 'limit', eligibleOn: lim.eligibleOn }) : ok({ next: 'form' });
    },
    submitApplication(p) {
      if (p.website) return ok({ ref: 'TG-OK' });
      const email = String(p.email || '').trim().toLowerCase();
      if (!D.isEmail(email) || email === ADMIN_EMAIL) return fail('invalid_email', 'Please enter a valid email address.');
      const errs = D.validate(p);
      if (Object.keys(errs).length) return fail('validation', 'Please fix the highlighted fields.', { fields: errs });
      const r = load().roles.find((x) => x.slug === p.slug);
      if (!r || r.status !== 'active') return fail('role_closed', 'This role is no longer accepting applications.');
      const dup = load().apps.find((a) => a.roleId === r.id && a.email === email);
      if (dup) return fail('duplicate', 'You have already applied for this role.', { ref: dup.ref });
      const lim = limitFor(email);
      if (lim.blocked) return fail('limit', 'You have reached the limit of three applications.', { eligibleOn: lim.eligibleOn });
      if (count(r) >= r.cap) { r.status = 'closed'; r.closedReason = 'cap'; save(); return fail('role_closed', 'This role has reached its application limit.'); }
      p.name = (String(p.firstName || '').trim() + ' ' + String(p.lastName || '').trim()).trim();
      const f = ['title', 'firstName', 'lastName', 'name', 'gender', 'phone', 'country', 'city', 'degree', 'field', 'institution', 'gradYear', 'linkedin', 'github', 'portfolio', 'why', 'commitments', 'hoursPerWeek', 'startDate', 'heardFrom', 'refName', 'refEmail', 'refRole', 'refOrg'];
      const app = { ref: 'TG-' + String(new Date().getFullYear()).slice(2) + '-' + rand(6), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        status: 'new', roleId: r.id, roleTitle: r.title, batch: r.batch, email: email, notes: '',
        resumeName: (p.resume && p.resume.name) || 'resume', hasResume: true, resumeData: p.resume && p.resume.data && p.resume.data.length < 200000 ? p.resume.data : null };
      f.forEach((k) => { app[k] = String(p[k] == null ? '' : p[k]).trim(); });
      if (!p.hasReferral) app.refName = app.refEmail = app.refRole = app.refOrg = '';
      load().apps.push(app);
      if (count(r) >= r.cap) { r.status = 'closed'; r.closedReason = 'cap'; }
      save();
      return ok({ ref: app.ref });
    },
    adminLogin(p) {
      if (String(p.password || '') !== DEMO_PASSWORD) return fail('invalid_credentials', 'Incorrect password.');
      const code = String(Math.floor(100000 + Math.random() * 900000));
      load().otp = { code: code, exp: Date.now() + 600000 }; save();
      return ok({ challenge: true, demo: { code: code } });
    },
    adminVerify(p) {
      const o = load().otp;
      if (!o || o.exp < Date.now()) return fail('code_expired', 'That code has expired. Sign in again.');
      if (String(p.code || '').trim() !== o.code) return fail('invalid_code', 'That code is not correct.');
      const token = rand(40); load().sessions[token] = Date.now() + 6 * 3600e3; load().otp = null; save();
      return ok({ token: token, expiresAt: load().sessions[token] });
    },
    adminLogout(p) { delete load().sessions[p.token]; save(); return ok({}); },
    adminListRoles() { return ok({ roles: load().roles.slice().sort((a, b) => a.sortOrder - b.sortOrder).map(view) }); },
    adminListApplications() {
      const apps = load().apps.map((a) => { const c = Object.assign({}, a); delete c.resumeData; return c; });
      return ok({ applications: apps.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)) });
    },
    adminUpdateApplication(p) {
      const a = load().apps.find((x) => x.ref === p.ref);
      if (!a || D.STATUSES.indexOf(p.status) < 0) return fail('invalid', 'Could not update this application.');
      a.status = p.status; a.notes = String(p.notes || '').slice(0, 2000); a.updatedAt = new Date().toISOString(); save(); return ok({});
    },
    adminGetResume(p) {
      const a = load().apps.find((x) => x.ref === p.ref);
      if (!a) return fail('not_found', 'Resume not found.');
      const data = a.resumeData || btoa('Demo preview: resume files are only stored when you connect the real backend.\r\n');
      return ok({ name: a.resumeData ? a.resumeName : 'demo-resume-note.txt', mime: a.resumeData ? 'application/octet-stream' : 'text/plain', data: data });
    },
    adminSaveRole(p) {
      const r = p.role || {}; const e = {};
      if (!String(r.title || '').trim()) e.title = 'Enter a title.';
      if (!String(r.department || '').trim()) e.department = 'Enter a department.';
      if (!String(r.summary || '').trim()) e.summary = 'Enter a short summary.';
      if (Object.keys(e).length) return fail('validation', 'Please fix the highlighted fields.', { fields: e });
      let role = load().roles.find((x) => x.id === r.id); const isNew = !role;
      if (isNew) role = { id: 'r_' + rand(8), status: 'active', batch: 1, closedReason: '', createdAt: new Date().toISOString(), sortOrder: load().roles.reduce((m, x) => Math.max(m, x.sortOrder), 0) + 1 };
      let slug = U.slugify(r.slug || r.title) || 'role'; const base = slug; let n = 2;
      while (load().roles.some((x) => x.slug === slug && x.id !== role.id)) slug = base + '-' + (n++);
      Object.assign(role, { slug: slug, title: String(r.title).trim(), department: String(r.department).trim(), summary: String(r.summary).trim(),
        about: String(r.about || '').trim(), responsibilities: lines(r.responsibilities), requirements: lines(r.requirements), learning: lines(r.learning),
        mode: String(r.mode || '').trim(), duration: String(r.duration || '').trim(), compensation: String(r.compensation || '').trim(),
        cap: Math.min(500, Math.max(1, Math.round(Number(r.cap) || 10))), updatedAt: new Date().toISOString() });
      const wanted = ['active', 'closed', 'draft'].indexOf(r.status) >= 0 ? r.status : role.status;
      const de = detailErrs(role);
      if (wanted === 'active' && Object.keys(de).length) return fail('validation', 'Complete the role details to open it.', { fields: de });
      if (isNew) { role.status = ['active', 'closed', 'draft'].indexOf(r.status) >= 0 ? r.status : 'active'; load().roles.push(role); }
      else if (r.status && r.status !== role.status) return A.adminRoleStatus({ id: role.id, status: r.status, cap: role.cap });
      save(); return ok({ id: role.id });
    },
    adminRoleStatus(p) {
      const r = load().roles.find((x) => x.id === p.id);
      if (!r || ['active', 'closed', 'draft'].indexOf(p.status) < 0) return fail('invalid', 'Could not update this role.');
      if (p.status === 'active' && Object.keys(detailErrs(r)).length) return fail('incomplete', 'Add the work mode, duration and compensation before opening this role.');
      if (p.cap) r.cap = Math.min(500, Math.max(1, Math.round(Number(p.cap))));
      if (p.status === 'active' && r.status !== 'active') {
        if (r.closedReason === 'cap' || count(r) >= r.cap) r.batch += 1; // reopening a full role starts a fresh batch
        r.closedReason = '';
      }
      if (p.status === 'closed' && r.status !== 'closed') r.closedReason = 'manual';
      r.status = p.status; r.updatedAt = new Date().toISOString(); save();
      return ok({ id: r.id, status: r.status, batch: r.batch });
    },
    adminDeleteRole(p) {
      const r = load().roles.find((x) => x.id === p.id);
      if (!r) return fail('not_found', 'Role not found.');
      if (total(r) > 0) return fail('has_applications', 'This role has applications. Set it to Draft instead of deleting.');
      load().roles = load().roles.filter((x) => x.id !== r.id); save(); return ok({});
    },
    adminBulkDetails(p) {
      const d = { mode: p.mode, duration: p.duration, compensation: p.compensation }; const e = detailErrs(d);
      if (Object.keys(e).length) return fail('validation', 'Choose all three options.', { fields: e });
      let n = 0; load().roles.filter((r) => r.status === 'draft').forEach((r) => { Object.assign(r, d); if (p.publish === true) r.status = 'active'; n++; }); save(); return ok({ updated: n });
    },
    resetDemo() { U.local.remove(KEY); db = null; load(); return ok({}); }
  };

  TG.Mock = {
    DEMO_PASSWORD: DEMO_PASSWORD,
    handle(action, p) {
      p = p || {};
      if (action.indexOf('admin') === 0 && action !== 'adminLogin' && action !== 'adminVerify' && !byToken(p.token))
        return wait(fail('unauthorized', 'Your session has expired. Please sign in again.'));
      if (!A[action]) return wait(fail('unknown_action', 'Unknown action.'));
      return wait(A[action](p));
    }
  };
})();
