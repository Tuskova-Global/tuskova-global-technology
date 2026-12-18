/* Router + bootstrap. Hash routes: #/  #/roles/<slug>  #/apply/<slug>  #/admin  (no server rewrites needed). */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U;
  const home = U.$('#home'), view = U.$('#route-view');
  let current = null, homeY = 0, pending = null;
  const TITLE = 'Tuskova Global | Technology';

  const routes = [
    [/^\/$/, () => showHome()],
    [/^\/roles$/, () => showView(() => TG.Careers.renderAll(view))],
    [/^\/roles\/([a-z0-9-]+)$/, (m) => showView(() => TG.Careers.renderRole(view, m[1]))],
    [/^\/apply\/([a-z0-9-]+)$/, (m) => showView(() => TG.Apply.render(view, m[1]))],
    [/^\/admin$/, () => showView(() => TG.Admin.render(view))]
  ];

  function reset() {
    document.body.classList.remove('has-apply-bar');
    delete document.body.dataset.admin;
    if (TG.FX.closeMenu) TG.FX.closeMenu();
  }

  function showHome() {
    reset(); document.title = TITLE;
    view.hidden = true; view.innerHTML = ''; home.hidden = false; document.body.dataset.route = 'home';
    TG.Careers.loadHome();
    setTimeout(() => {
      if (pending) { TG.FX.scrollToId(pending); pending = null; } else window.scrollTo(0, homeY);
    }, 40);
  }

  function showView(fn) {
    reset();
    if (document.body.dataset.route === 'home') homeY = window.pageYOffset;
    home.hidden = true; view.hidden = false; document.body.dataset.route = 'view';
    view.className = 'route-view'; void view.offsetWidth; view.classList.add('route-enter');
    window.scrollTo(0, 0); fn();
  }

  function render(path) {
    TG.Router.token += 1;
    for (let i = 0; i < routes.length; i++) { const m = routes[i][0].exec(path); if (m) { routes[i][1](m); return; } }
    showHome();
  }

  TG.Router = {
    token: 0,
    go(path, anchor) {
      pending = anchor || null; current = path; render(path);
      try { if (location.hash !== '#' + path) location.hash = path; } catch (e) { /* sandboxed */ }
    },
    scrollTo(id) {
      if (document.body.dataset.route === 'home') TG.FX.scrollToId(id); else TG.Router.go('/', id);
    }
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a'); if (!a) return;
    const sc = a.getAttribute('data-scroll');
    if (sc) { e.preventDefault(); if (TG.FX.closeMenu) TG.FX.closeMenu(); TG.Router.scrollTo(sc); return; }
    const href = a.getAttribute('href') || '';
    if (href.indexOf('#/') === 0) { e.preventDefault(); TG.Router.go(href.slice(1)); }
    else if (href === '#main') { e.preventDefault(); const m = U.$('#main'); m.setAttribute('tabindex', '-1'); m.focus(); }
  });

  window.addEventListener('hashchange', () => {
    const h = location.hash;
    if (h.indexOf('#/') !== 0) return;
    const p = h.slice(1); if (p !== current) { current = p; render(p); }
  });

  function boot() {
    TG.FX.init(); TG.Chat.init(); TG.Reach.init();
    const h = location.hash;
    if (h.indexOf('#/') === 0 && h !== '#/') { current = h.slice(1); render(current); }
    else { current = '/'; document.body.dataset.route = 'home'; TG.Careers.loadHome(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
