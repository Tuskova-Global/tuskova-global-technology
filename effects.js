/* Theme toggle, floating nav, scroll progress, reveals, spotlight/tilt, vision + culture animations. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U;
  const FX = (TG.FX = {});
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');

  /* ---------- light / dark theme ---------- */
  const KEY = 'tg_theme';
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const effective = () => { const t = root.getAttribute('data-theme'); return t === 'dark' || t === 'light' ? t : (mq.matches ? 'dark' : 'light'); };
  function syncToggle() {
    const b = U.$('#theme-toggle'); if (!b) return;
    const dark = effective() === 'dark';
    b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    b.setAttribute('aria-pressed', String(dark));
    b.classList.toggle('is-dark', dark);
  }
  const saved = U.local.get(KEY);
  if (saved === 'dark' || saved === 'light') root.setAttribute('data-theme', saved);
  function toggleTheme() {
    const next = effective() === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-anim');
    root.setAttribute('data-theme', next);
    U.local.set(KEY, next);
    syncToggle();
    setTimeout(() => root.classList.remove('theme-anim'), 500);
  }
  if (mq.addEventListener) mq.addEventListener('change', syncToggle);

  /* ---------- scroll helpers ---------- */
  FX.scrollToId = (id) => {
    const el = document.getElementById(id); if (!el) return;
    const y = el.getBoundingClientRect().top + window.pageYOffset - 76;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- reveal on scroll ---------- */
  let io = null;
  FX.observe = (scope) => {
    const els = U.$$('[data-reveal]', scope || document).filter((e) => !e.dataset.seen);
    els.forEach((e) => { e.dataset.seen = '1'; });
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-in')); return; }
    if (!io) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target; io.unobserve(el); el.classList.add('is-in');
          /* hand control back to the component's own hover transitions once the entrance is done */
          setTimeout(() => { el.removeAttribute('data-reveal'); el.classList.remove('is-in'); el.style.removeProperty('--d'); }, 1500);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    }
    els.forEach((e) => io.observe(e));
  };

  /* ---------- marquees: duplicate the track for a seamless loop ---------- */
  FX.marquees = (scope) => {
    U.$$('.marquee-track', scope || document).forEach((t) => {
      if (t.dataset.ready) return; t.dataset.ready = '1';
      Array.prototype.slice.call(t.children).forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); t.appendChild(k); });
    });
  };

  /* ---------- vision: words light up as you scroll ---------- */
  let words = [], visionEl = null;
  function initVision() {
    const p = U.$('#vision-text'); if (!p || p.dataset.ready) return;
    p.dataset.ready = '1'; visionEl = p;
    p.innerHTML = p.textContent.trim().split(/\s+/).map((w, i) => '<span class="w">' + U.esc(w) + '</span>').join(' ');
    words = U.$$('.w', p);
    if (reduce) words.forEach((w) => w.classList.add('lit'));
  }
  function updateVision() {
    if (!words.length || reduce || !visionEl || visionEl.offsetParent === null) return;
    const r = visionEl.getBoundingClientRect(), vh = window.innerHeight;
    const prog = Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (r.height + vh * 0.28)));
    const n = Math.round(prog * words.length);
    words.forEach((w, i) => w.classList.toggle('lit', i < n));
  }

  /* ---------- culture: rotating word ---------- */
  function initRotor() {
    const el = U.$('#rotor-word'); if (!el || reduce) return;
    const list = ['Ownership', 'Integrity', 'Excellence', 'Craft', 'Accountability', 'Curiosity'];
    let i = 0;
    setInterval(() => {
      if (document.hidden || el.offsetParent === null) return;
      el.classList.add('out');
      setTimeout(() => { i = (i + 1) % list.length; el.textContent = list[i]; el.classList.remove('out'); el.classList.add('in'); setTimeout(() => el.classList.remove('in'), 500); }, 280);
    }, 2400);
  }

  /* ---------- chapters (side dots) ---------- */
  function initChapters() {
    const home = U.$('#home'), nav = U.$('#chapters ol'); if (!home || !nav) return;
    const secs = U.$$('[data-chapter]', home);
    nav.innerHTML = secs.map((s, i) => '<li><a href="#/" data-scroll="' + s.id + '" data-ch="' + s.id + '"><span class="lab">' +
      U.esc(s.dataset.chapter) + '</span><span class="dot"></span></a></li>').join('');
    if (!('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        U.$$('#chapters a').forEach((a) => a.classList.toggle('on', a.dataset.ch === en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach((s) => seen.observe(s));
  }

  /* ---------- pointer effects (spotlight, tilt, magnetic, hero glow) ---------- */
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const t = e.target.closest ? e.target : null; if (!t) return;
    const spot = t.closest('.spot');
    if (spot) { const r = spot.getBoundingClientRect(); spot.style.setProperty('--mx', (e.clientX - r.left) + 'px'); spot.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const hero = t.closest('.hero');
    if (hero) { const r = hero.getBoundingClientRect(); hero.style.setProperty('--hx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--hy', (e.clientY - r.top) + 'px'); }
    if (reduce) return;
    const tilt = t.closest('[data-tilt]');
    if (tilt) {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-3px)';
    }
    const mag = t.closest('.magnetic');
    if (mag) { const r = mag.getBoundingClientRect(); mag.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1) + 'px)'; }
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest && e.target.closest('[data-tilt],.magnetic');
    if (el && !el.contains(e.relatedTarget)) el.style.transform = '';
  });

  /* ---------- nav, progress, global clicks ---------- */
  function initNav() {
    const nav = U.$('#nav'), bar = U.$('#progress'), burger = U.$('#nav-burger'), menu = U.$('#nav-menu');
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.pageYOffset || 0;
        nav.classList.toggle('scrolled', y > 24);
        const max = root.scrollHeight - window.innerHeight;
        bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
        updateVision();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    U.$('#theme-toggle').addEventListener('click', toggleTheme);
    burger.addEventListener('click', () => {
      const open = menu.hidden; menu.hidden = !open; burger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !e.target.closest('#nav')) { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); }
    });
    FX.closeMenu = () => { menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); };
  }

  /* ---------- confetti: a refined two-sided burst in the brand colours ---------- */
  FX.confetti = () => {
    if (reduce) return;
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:130';
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = (cv.width = Math.round(window.innerWidth * dpr)), H = (cv.height = Math.round(window.innerHeight * dpr));
    document.body.appendChild(cv);
    const colors = ['#0B6E6E', '#0E9AA7', '#5EEAD4', '#99F6E4', '#F59E0B', '#FFFFFF', '#CBD5E1'];
    const parts = [];
    const burst = (x, dir, n) => {
      for (let i = 0; i < n; i++) {
        const a = (-Math.PI / 2) + dir * (0.25 + Math.random() * 0.75) + (Math.random() - 0.5) * 0.3, sp = (9 + Math.random() * 11) * dpr;
        parts.push({ x: x * W, y: H * 0.92, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: (6 + Math.random() * 7) * dpr, h: (3 + Math.random() * 5) * dpr,
          r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35, c: colors[(Math.random() * colors.length) | 0], round: Math.random() < 0.3, life: 0, max: 130 + Math.random() * 60 });
      }
    };
    burst(0.12, 0.9, 48); burst(0.88, -0.9, 48);
    setTimeout(() => { burst(0.3, 0.45, 22); burst(0.7, -0.45, 22); }, 220);
    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      parts.forEach((p) => {
        p.life++; if (p.life > p.max) return; alive++;
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.38 * dpr; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (p.max - p.life) / 40)); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.h * 0.7, 0, 6.28); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (alive) raf = requestAnimationFrame(tick); else cv.remove();
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { cancelAnimationFrame(raf); cv.remove(); }, 5000);
  };

  FX.refresh = (scope) => { FX.observe(scope); FX.marquees(scope); };

  FX.init = () => {
    syncToggle(); initNav(); initVision(); initRotor(); initChapters(); FX.refresh(document);
  };
})();
