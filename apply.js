/* Apply flow: email gate -> 3-step application -> confirmation. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U, D = TG.D, esc = U.esc;
  const MAX = ((window.TUSKOVA_CONFIG || {}).MAX_RESUME_MB || 5) * 1024 * 1024;
  let S = null, root = null;

  const field = (name, label, inner, hint) =>
    '<div class="field" data-f="' + name + '"><label for="f-' + name + '">' + label + '</label>' + inner + (hint ? '<p class="hint">' + hint + '</p>' : '') + '</div>';
  const val = (k) => esc(S.data[k] || '');
  const input = (name, label, o) => { o = o || {}; return field(name, label + (o.req ? ' <span class="req" aria-hidden="true">*</span>' : ''),
    '<input class="input" id="f-' + name + '" name="' + name + '" type="' + (o.type || 'text') + '" value="' + val(name) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') +
    (o.ro ? ' readonly' : '') + (o.req ? ' required' : '') + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + '>', o.hint); };
  const select = (name, label, opts, o) => { o = o || {}; return field(name, label + (o.req ? ' <span class="req" aria-hidden="true">*</span>' : ''),
    '<select class="input" id="f-' + name + '" name="' + name + '"><option value="">Select</option>' + opts.map((x) => '<option' + (S.data[name] === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>', o.hint); };
  const area = (name, label, o) => field(name, label + ' <span class="req" aria-hidden="true">*</span>',
    '<textarea class="input" id="f-' + name + '" name="' + name + '" rows="' + (o.rows || 4) + '" maxlength="' + o.max + '">' + val(name) + '</textarea>', o.hint);

  const shell = (inner, step) => '<div class="container apply-page"><a class="back" href="#/roles/' + esc(S.role.slug) + '" data-go>' +
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg> Back to role</a>' +
    '<div class="apply-head"><span class="tag">' + esc(S.role.department) + '</span><h1>Apply: ' + esc(S.role.title) + '</h1></div>' + (step ? stepper(step) : '') + inner + '</div>';
  const stepper = (n) => '<ol class="stepper" aria-label="Progress">' + ['About you', 'Background', 'Your story'].map((l, i) =>
    '<li class="' + (i + 1 < n ? 'done' : i + 1 === n ? 'on' : '') + '"' + (i + 1 === n ? ' aria-current="step"' : '') + '><span>' + (i + 1) + '</span>' + l + '</li>').join('') + '</ol>';
  const notice = (title, body, actions) => {
    root.innerHTML = shell('<div class="panel center"><h2>' + title + '</h2><p>' + body + '</p><div class="result-actions">' + actions + '</div></div>');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const limitNotice = (eligibleOn) => notice('You have reached the application limit',
    'You can apply to up to three roles within two months, and you are at that limit. You can apply to new roles from <strong>' + esc(U.fmtDate(eligibleOn)) + '</strong>.',
    '<a class="btn btn-primary" href="#/" data-scroll="top">Back to home</a>');

  /* ---------- screens ---------- */
  function gate(msg) {
    root.innerHTML = shell('<form class="panel gate" id="gate-form" novalidate><h2>Enter your email to begin</h2>' +
      '<p>We use your email to keep your application on file and send your confirmation.</p>' +
      field('email', 'Email address', '<input class="input" id="f-email" name="email" type="email" autocomplete="email" required autofocus value="' + esc(S.email) + '">') +
      (msg ? '<p class="field-err" role="alert">' + esc(msg) + '</p>' : '') +
      '<button class="btn btn-primary btn-block" type="submit" id="gate-btn">Continue</button></form>');
  }

  async function submitGate(form) {
    const email = form.elements.email.value.trim().toLowerCase();
    if (!D.isEmail(email)) { gate('Please enter a valid email address.'); return; }
    const btn = U.$('#gate-btn'); btn.disabled = true; btn.textContent = 'Checking...';
    const r = await TG.Api.call('startApply', { email: email, slug: S.role.slug });
    if (!r.ok) { gate(r.message); return; }
    const next = r.data.next;
    if (next === 'admin') { U.session.set('tg_admin_hint', email); TG.Router.go('/admin'); return; }
    if (next === 'closed') { notice('This role just filled up', 'It reached its application limit. Other roles are still open.', '<a class="btn btn-primary" href="#/" data-scroll="careers">See open roles</a>'); return; }
    if (next === 'limit') { limitNotice(r.data.eligibleOn); return; }
    if (next === 'duplicate') {
      notice('You have already applied', 'We have your application for <strong>' + esc(S.role.title) + '</strong> (reference <strong>' + esc(r.data.ref) + '</strong>' +
        (r.data.submittedAt ? ', submitted ' + esc(U.fmtDate(r.data.submittedAt)) : '') + '). There is nothing more to do.',
        '<a class="btn btn-primary" href="#/" data-scroll="careers">Explore other roles</a>'); return;
    }
    S.email = email; U.session.set('tg_email', email);
    try { S.data = JSON.parse(U.local.get('tg_draft:' + email + ':' + S.role.slug) || '{}'); } catch (e) { S.data = {}; }
    delete S.data.resume; delete S.data.consent; S.data.email = email; S.step = 1; form_();
  }

  function stepHtml(n) {
    if (n === 1) return '<div class="field-row">' + select('title', 'Title', D.TITLES, { req: 1 }) + input('firstName', 'First name', { req: 1, auto: 'given-name' }) + input('lastName', 'Last name', { req: 1, auto: 'family-name' }) + '</div>' +
      input('email', 'Email address', { ro: 1 }) + select('gender', 'Gender', D.GENDERS, { req: 1 }) +
      input('phone', 'Phone or WhatsApp', { type: 'tel', auto: 'tel', ph: '+91 98765 43210' }) +
      select('country', 'Country of residence', D.COUNTRIES, { req: 1 }) + input('city', 'City');
    if (n === 2) return select('degree', 'Highest degree', D.DEGREES, { req: 1 }) + input('field', 'Field of study', { req: 1 }) +
      input('institution', 'University or institution', { req: 1 }) + input('gradYear', 'Graduation year (or expected)', { req: 1, ph: '2026' }) +
      field('resume', 'Resume <span class="req" aria-hidden="true">*</span>', '<input class="input file" id="f-resume" name="resume" type="file" accept=".pdf,.doc,.docx">' +
        '<p class="file-name" id="file-name">' + (S.file ? esc(S.file.name) + ' (' + Math.round(S.file.size / 1024) + ' KB)' : 'PDF, DOC or DOCX, up to ' + (MAX / 1048576) + ' MB') + '</p>') +
      input('linkedin', 'LinkedIn profile', { req: 1, type: 'url', ph: 'https://linkedin.com/in/your-name' }) +
      input('github', 'GitHub profile', { type: 'url', ph: 'https://github.com/your-name', hint: 'Optional, but strongly recommended for technical roles.' }) +
      input('portfolio', 'Portfolio or website', { type: 'url', ph: 'https://' });
    return area('why', 'Why do you want to join Tuskova Global?', { max: 1500, hint: '<span id="why-count">0</span>/1500. Be specific: what draws you to this role?' }) +
      area('commitments', 'What other commitments do you have?', { max: 800, rows: 3, hint: 'Studies, a job, other internships, exams. Honest answers help us plan.' }) +
      select('hoursPerWeek', 'Weekly availability', D.HOURS, { req: 1 }) + input('startDate', 'Earliest start date', { type: 'date' }) +
      select('heardFrom', 'How did you hear about us?', D.HEARD, { req: 1 }) +
      '<label class="check"><input type="checkbox" name="hasReferral" id="f-hasReferral"' + (S.data.hasReferral ? ' checked' : '') + '> Someone referred me</label>' +
      '<div class="ref-block" id="ref-block"' + (S.data.hasReferral ? '' : ' hidden') + '>' + input('refName', 'Referrer name', {}) + input('refEmail', 'Referrer email', { type: 'email' }) +
      input('refRole', 'Referrer role', {}) + input('refOrg', 'Referrer organization', {}) + '</div>' +
      '<div class="field" data-f="consent"><label class="check"><input type="checkbox" name="consent" id="f-consent"' + (S.data.consent ? ' checked' : '') +
      '> I confirm my answers are accurate and I agree to Tuskova Global storing my application for recruitment.</label></div>' +
      '<input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
  }

  function form_() {
    const n = S.step;
    root.innerHTML = shell('<form class="panel app-form" id="app-form" novalidate><h2>' + ['About you', 'Your background', 'Your story'][n - 1] + '</h2>' + stepHtml(n) +
      '<div class="form-actions">' + (n > 1 ? '<button class="btn btn-ghost" type="button" data-back>Back</button>' : '<span></span>') +
      '<button class="btn btn-primary" type="submit" id="step-btn">' + (n < 3 ? 'Continue' : 'Submit application') + '</button></div>' +
      '</form>', n);
    const why = U.$('#f-why'); if (why) U.$('#why-count').textContent = why.value.length;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function showErrors(errs) {
    U.$$('.field-err', root).forEach((n) => n.remove());
    U.$$('[aria-invalid]', root).forEach((n) => n.removeAttribute('aria-invalid'));
    let first = null;
    Object.keys(errs).forEach((k) => {
      const w = U.$('[data-f="' + k + '"]', root); if (!w) return;
      const el = U.$('input,select,textarea', w); if (el) { el.setAttribute('aria-invalid', 'true'); if (!first) first = el; }
      const p = document.createElement('p'); p.className = 'field-err'; p.setAttribute('role', 'alert'); p.textContent = errs[k]; w.appendChild(p);
    });
    if (first) first.focus();
  }

  const saveDraft = U.debounce(() => { try { const d = Object.assign({}, S.data); U.local.set('tg_draft:' + S.email + ':' + S.role.slug, JSON.stringify(d)); } catch (e) { /* ignore */ } }, 400);

  async function submitAll(btn) {
    btn.disabled = true; btn.textContent = 'Submitting...';
    let resume;
    try { resume = await U.fileToBase64(S.file); } catch (e) { btn.disabled = false; btn.textContent = 'Submit application'; showErrors({ resume: 'We could not read that file. Try again.' }); return; }
    const payload = Object.assign({}, S.data, { slug: S.role.slug, email: S.email, resume: resume });
    const r = await TG.Api.call('submitApplication', payload);
    if (r.ok) {
      U.local.remove('tg_draft:' + S.email + ':' + S.role.slug); TG.Api.bust();
      root.innerHTML = shell('<div class="panel center success"><div class="check-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
        '<h2>Application received</h2><p>Thank you, ' + esc(S.data.firstName || '') + '. Your reference number is <strong class="ref">' + esc(r.data.ref) + '</strong>.</p>' +
        '<p>We will review it and contact you at <strong>' + esc(S.email) + '</strong> if there is a match. Keep the reference for any follow-up.</p>' +
        '<div class="result-actions"><a class="btn btn-primary" href="#/" data-scroll="careers">Explore other roles</a><a class="btn btn-ghost" href="#/" data-scroll="culture">See how we work</a></div></div>');
      window.scrollTo({ top: 0, behavior: 'auto' }); TG.FX.confetti(); return;
    }
    btn.disabled = false; btn.textContent = 'Submit application';
    if (r.error === 'validation') {
      const f = r.fields || {}; const keys = Object.keys(f);
      const stepOf = (k) => (['title', 'firstName', 'lastName', 'gender', 'phone', 'country', 'city'].indexOf(k) >= 0 ? 1 : ['degree', 'field', 'institution', 'gradYear', 'resume', 'linkedin', 'github', 'portfolio'].indexOf(k) >= 0 ? 2 : 3);
      const s = Math.min.apply(null, keys.map(stepOf));
      if (s !== S.step) { S.step = s; form_(); }
      showErrors(f); return;
    }
    if (r.error === 'role_closed') { notice('This role just filled up', esc(r.message), '<a class="btn btn-primary" href="#/" data-scroll="careers">See open roles</a>'); return; }
    if (r.error === 'limit') { limitNotice(r.eligibleOn); return; }
    if (r.error === 'duplicate') { notice('You have already applied', 'Your reference is <strong>' + esc(r.ref || '') + '</strong>.', '<a class="btn btn-primary" href="#/" data-scroll="careers">Explore other roles</a>'); return; }
    showErrors({ consent: r.message || 'Something went wrong. Please try again.' });
  }

  function onFile(input) {
    const f = input.files && input.files[0]; const label = U.$('#file-name');
    S.file = null; delete S.data.resume;
    if (!f) { label.textContent = 'PDF, DOC or DOCX, up to ' + (MAX / 1048576) + ' MB'; return; }
    if (!/\.(pdf|doc|docx)$/i.test(f.name)) { label.textContent = 'Please choose a PDF, DOC or DOCX file.'; input.value = ''; return; }
    if (f.size > MAX) { label.textContent = 'That file is too large. The limit is ' + (MAX / 1048576) + ' MB.'; input.value = ''; return; }
    S.file = f; S.data.resume = f.name; label.textContent = f.name + ' (' + Math.round(f.size / 1024) + ' KB)';
  }

  function wire() {
    root.addEventListener('submit', (e) => {
      e.preventDefault();
      if (e.target.id === 'gate-form') { submitGate(e.target); return; }
      if (e.target.id !== 'app-form') return;
      const errs = D.validate(S.data, S.step);
      showErrors(errs);
      if (Object.keys(errs).length) return;
      if (S.step < 3) { S.step += 1; form_(); } else submitAll(U.$('#step-btn'));
    });
    root.addEventListener('input', (e) => {
      const t = e.target; if (!S || !t.name || t.type === 'file' || !t.closest('#app-form')) return;
      S.data[t.name] = t.type === 'checkbox' ? t.checked : t.value;
      if (t.name === 'why') U.$('#why-count').textContent = t.value.length;
      saveDraft();
    });
    root.addEventListener('change', (e) => {
      const t = e.target; if (!S || !t.closest('#app-form')) return;
      if (t.type === 'file') { onFile(t); return; }
      if (t.name === 'hasReferral') U.$('#ref-block').hidden = !t.checked;
      if (t.name) { S.data[t.name] = t.type === 'checkbox' ? t.checked : t.value; saveDraft(); }
    });
    root.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) { S.step -= 1; form_(); } });
  }

  async function renderApply(el, slug) {
    const t = TG.Router.token; root = el;
    root.innerHTML = '<div class="container apply-page"><div class="skeleton tall"></div></div>';
    const r = await TG.Api.call('role', { slug: slug });
    if (t !== TG.Router.token) return;
    if (!r.ok) { root.innerHTML = '<div class="container apply-page"><div class="empty big"><h2>We could not find that role.</h2><a class="btn btn-primary" href="#/" data-scroll="careers">See open roles</a></div></div>'; return; }
    S = { role: r.data.role, email: U.session.get('tg_email') || '', data: {}, file: null, step: 1 };
    document.title = 'Apply: ' + S.role.title + ' | Tuskova Global';
    if (S.role.status !== 'active') { notice('This role is closed', 'It has reached its application limit for now. Other roles are still open.', '<a class="btn btn-primary" href="#/" data-scroll="careers">See open roles</a>'); }
    else gate();
    if (!root.dataset.wired) { root.dataset.wired = '1'; wire(); }
  }

  TG.Apply = { render: renderApply };
})();
