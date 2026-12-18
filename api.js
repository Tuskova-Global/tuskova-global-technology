/* API client. Talks to the Google Apps Script web app, or to the demo mock when API_URL is empty. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U;
  const C = window.TUSKOVA_CONFIG || {};

  async function remote(action, payload) {
    try {
      const res = await fetch(C.API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, /* simple request: no CORS preflight */
        body: JSON.stringify(Object.assign({ action: action }, payload || {}))
      });
      return JSON.parse(await res.text());
    } catch (e) {
      return { ok: false, error: 'network', message: 'We could not reach the server. Please check your connection and try again.' };
    }
  }

  const Api = (TG.Api = {
    demo: !C.API_URL,
    call(action, payload) { return Api.demo ? TG.Mock.handle(action, payload) : remote(action, payload); },
    token() { return U.session.get('tg_admin_token') || ''; },
    /* admin calls attach the session token and handle expiry in one place */
    async admin(action, payload) {
      const r = await Api.call(action, Object.assign({ token: Api.token() }, payload || {}));
      if (!r.ok && r.error === 'unauthorized') { U.session.remove('tg_admin_token'); document.dispatchEvent(new CustomEvent('tg:unauthorized')); }
      return r;
    }
  });

  /* short-lived cache of public roles (home grid + chatbot) */
  let cached = null, at = 0;
  Api.roles = async (force) => {
    if (!force && cached && Date.now() - at < 20000) return cached;
    const r = await Api.call('roles');
    if (r.ok) { cached = r; at = Date.now(); }
    return r;
  };
  Api.bust = () => { cached = null; };
})();
