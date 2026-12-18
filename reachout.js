/* Reach-out form: builds a ready-to-send email to the talent inbox (Gmail link + mail app link + copy). */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U;
  const TO = (window.TUSKOVA_CONFIG || {}).CONTACT_EMAIL || 'tuskova.talent@gmail.com';

  TG.Reach = {
    init() {
      const form = U.$('#connect-form'), out = U.$('#connect-result'); if (!form) return;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = new FormData(form);
        const name = String(d.get('name') || '').trim(), email = String(d.get('email') || '').trim();
        const topic = String(d.get('topic') || ''), msg = String(d.get('message') || '').trim();
        const errs = {};
        if (name.length < 2) errs.name = 'Please enter your name.';
        if (!TG.D.isEmail(email)) errs.email = 'Enter a valid email.';
        if (msg.length < 10) errs.message = 'Tell us a little more (at least 10 characters).';
        U.$$('.field-err', form).forEach((n) => n.remove());
        U.$$('[aria-invalid]', form).forEach((n) => n.removeAttribute('aria-invalid'));
        const keys = Object.keys(errs);
        if (keys.length) {
          keys.forEach((k) => {
            const f = form.elements[k]; f.setAttribute('aria-invalid', 'true');
            const p = document.createElement('p'); p.className = 'field-err'; p.textContent = errs[k]; f.insertAdjacentElement('afterend', p);
          });
          form.elements[keys[0]].focus(); return;
        }
        const subject = '[' + topic + '] ' + name + ' via tuskovaglobal.com';
        const body = msg + '\n\n--\n' + name + '\n' + email;
        const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(TO) + '&su=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        const mailto = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        out.hidden = false;
        out.innerHTML = '<h3>Almost there.</h3><p>Your message is ready. Send it from your email and our team will take it from there.</p>' +
          '<div class="result-actions"><a class="btn btn-primary" href="' + U.esc(gmail) + '" target="_blank" rel="noopener">Open in Gmail</a>' +
          '<a class="btn btn-ghost" href="' + U.esc(mailto) + '">Open email app</a>' +
          '<button type="button" class="btn btn-ghost" id="copy-msg">Copy message</button></div>' +
          '';
        U.$('#copy-msg').addEventListener('click', async () => U.toast((await U.copy('To: ' + TO + '\nSubject: ' + subject + '\n\n' + body)) ? 'Message copied.' : 'Select the text and copy it.'));
        form.hidden = true;
        out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      out.addEventListener('click', (e) => { if (e.target.closest('[data-again]')) { out.hidden = true; form.hidden = false; } });
    }
  };
})();
