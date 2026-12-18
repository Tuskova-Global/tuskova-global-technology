/* Shared helpers: escaping, storage, toasts, modals, clipboard, downloads. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = (TG.U = {});

  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  U.slugify = (s) => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  U.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  U.fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  U.fmtDateTime = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };

  /* storage with in-memory fallback (private windows, sandboxed previews) */
  function store(kind) {
    const mem = {};
    return {
      get(k) { try { const v = window[kind].getItem(k); if (v !== null) return v; } catch (e) { /* blocked */ } return mem[k] == null ? null : mem[k]; },
      set(k, v) { mem[k] = String(v); try { window[kind].setItem(k, String(v)); } catch (e) { /* blocked */ } },
      remove(k) { delete mem[k]; try { window[kind].removeItem(k); } catch (e) { /* blocked */ } }
    };
  }
  U.local = store('localStorage');
  U.session = store('sessionStorage');

  U.toast = (msg, type) => {
    const root = U.$('#toasts'); if (!root) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    root.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 4200);
  };

  U.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall through */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  };

  /* modal + drawer with focus handling */
  U.modal = (html, opts) => {
    opts = opts || {};
    const root = U.$('#modal-root');
    const prev = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop' + (opts.drawer ? ' is-drawer' : '');
    wrap.innerHTML = '<div class="modal' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' +
      U.esc(opts.label || 'Dialog') + '" tabindex="-1">' + html + '</div>';
    root.appendChild(wrap);
    document.body.classList.add('modal-open');
    const box = wrap.firstChild;
    let closed = false;
    const api = {
      el: box,
      close() {
        if (closed) return; closed = true;
        document.removeEventListener('keydown', onKey);
        wrap.classList.add('out');
        setTimeout(() => { wrap.remove(); if (!U.$('.modal-backdrop')) document.body.classList.remove('modal-open'); }, 220);
        if (prev && prev.focus) prev.focus();
        if (opts.onClose) opts.onClose();
      }
    };
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); api.close(); return; }
      if (e.key === 'Tab') {
        const f = U.$$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', box).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) api.close(); });
    U.$$('[data-close]', box).forEach((b) => b.addEventListener('click', api.close));
    const auto = U.$('[autofocus]', box) || box; auto.focus();
    return api;
  };

  U.confirm = (o) => new Promise((resolve) => {
    let answered = false;
    const m = U.modal('<h3 class="modal-title">' + U.esc(o.title) + '</h3><p>' + U.esc(o.body || '') + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-x="no">Cancel</button>' +
      '<button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-x="yes" autofocus>' + U.esc(o.confirmText || 'Confirm') + '</button></div>',
      { label: o.title, onClose: () => { if (!answered) resolve(false); } });
    m.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-x]'); if (!b) return;
      answered = true; resolve(b.dataset.x === 'yes'); m.close();
    });
  });

  /* downloads: blocked inside embedded previews, so show the content instead */
  U.download = (name, mime, content, isBase64) => {
    const embedded = window.self !== window.top;
    if (embedded) {
      if (isBase64) { U.toast('File downloads work on the live site. They are disabled in this embedded preview.'); return; }
      const m = U.modal('<h3 class="modal-title">' + U.esc(name) + '</h3><p>Downloads are disabled in this embedded preview. Copy the data below instead.</p>' +
        '<textarea class="input mono" rows="10" readonly>' + U.esc(content) + '</textarea>' +
        '<div class="modal-actions"><button type="button" class="btn btn-primary" data-copy>Copy</button><button type="button" class="btn btn-ghost" data-close>Close</button></div>', { label: 'Export' });
      U.$('[data-copy]', m.el).addEventListener('click', async () => U.toast((await U.copy(content)) ? 'Copied to clipboard.' : 'Select the text and copy it.'));
      return;
    }
    let blob;
    if (isBase64) { const bin = atob(content); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); blob = new Blob([arr], { type: mime }); }
    else blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  U.fileToBase64 = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, type: file.type, size: file.size, data: String(r.result).split(',')[1] || '' });
    r.onerror = () => reject(new Error('read'));
    r.readAsDataURL(file);
  });

  U.csv = (rows) => rows.map((r) => r.map((v) => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; /* neutralise spreadsheet formulas */
    return '"' + s.replace(/"/g, '""') + '"';
  }).join(',')).join('\r\n');
})();
