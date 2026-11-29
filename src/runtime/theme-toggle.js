// Obsidian Prism — Phase 1 Theme Override & ViewTransition Controller (9 locales, 0 innerHTML)
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismThemeToggle = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismThemeToggle = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const TI = {
    'zh-CN': '浅色|深色|右键自动',
    'zh-TW': '淺色|深色|右鍵自動',
    en: 'Light|Dark|R-click: Auto',
    ja: 'ライト|ダーク|右クリック自動',
    ko: '라이트|다크|우클릭 자동',
    es: 'Claro|Oscuro|Clic der.: Auto',
    fr: 'Clair|Sombre|Clic droit: Auto',
    de: 'Hell|Dunkel|Rechtsklick: Auto',
    tr: 'Açık|Koyu|Sağ tık: Oto',
  };
  const TC = 'theme-dark|theme-light|dark|light|dark-theme|light-theme'.split('|');
  const NT = 'no-transitions';
  const CS = 'color-scheme';

  function createThemeToggleController(ctx) {
    const { W, D, gC, sO, gL, isD, mR, aR, eO, oT, gM, sA } = ctx;
    const ST = setTimeout, CT = clearTimeout;
    const rAF = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : ST(f, 0));
    const de = () => D.documentElement;
    const qs = (s, r = D) => r?.querySelector?.(s) || null;
    const clHas = (e, c) => Boolean(e?.classList?.contains?.(c));
    const sp = (e, k, v) => e?.style?.setProperty?.(k, v);
    const gp = (e, k) => e?.style?.getPropertyValue?.(k) || '';

    let sn = null, gn = 0, pd = null, gT = 0, tT = 0, lp = 0, ld = 0, bt = null, idEl = null, idHad = false, ovKey = '';
    const ov = () => gC().themeOverride || 'auto';
    const rdC = (e) => TC.filter((c) => clHas(e, c));
    const hd = (a, b) => !(a.length ? a : b).some((c) => c.includes('l'));
    const dk = () => (ov() === 'auto' ? hd(rdC(D.body), rdC(de())) : ov() === 'dark');
    const tx = () => (TI[gL()] || TI.en).split('|');

    const dom = (o, h) => {
      const es = [D.body, h || de()], au = o === 'auto';
      if (au) {
        if (!sn && !idEl) return;
      } else if (!sn) {
        sn = [rdC(es[0]), rdC(es[1]), gp(es[0], CS), gp(es[1], CS)];
      }
      if (sn) {
        es.forEach((e, i) => {
          if (!e) return;
          const l = e.classList;
          if (au) {
            l?.remove?.(...TC);
            l?.add?.(...sn[i]);
            if (sn[i + 2]) sp(e, CS, sn[i + 2]);
            else e?.style?.removeProperty?.(CS);
          } else {
            l?.remove?.(...TC.filter((c) => c.includes('l') === (o === 'dark')));
            l?.add?.('theme-' + o);
            sp(e, CS, o);
          }
        });
      }
      if (!au && (!idEl || idEl.isConnected === false)) {
        const e = qs('div.h-full.w-full.dark');
        if (e && e !== D.body && e !== de()) { idEl = e; idHad = clHas(e, 'dark'); }
      }
      if (idEl) {
        const w = au ? idHad : o === 'dark';
        if (clHas(idEl, 'dark') !== w) w ? idEl.classList?.add?.('dark') : idEl.classList?.remove?.('dark');
        if (au) { idEl = null; idHad = false; }
      }
      if (au) sn = null;
    };

    const toHex = (raw) => {
      const s = String(raw || '').trim();
      if (/^#[0-9a-f]{6}$/i.test(s)) return s;
      const m = /^rgba?\(/i.test(s) && s.match(/[\d.]+/g);
      return m?.[2] && !(m[3] <= 0) ? '#' + ((1 << 24) | (+m[0] << 16) | (+m[1] << 8) | +m[2]).toString(16).slice(1) : '';
    };

    const syncOverlay = (d = dk(), force) => {
      const en = (force || !isD()) && W?.electronNative;
      if (!en?.setTitleBarOverlay || en.customWindowControls === true) return;
      const h = de(), dark = d == null ? hd(rdC(D.body), rdC(h)) : !!d, wpA = 'data-ag-prism-wallpaper', ovP = '--ag-wp-titlebar-overlay-';
      let bg = '', fg = '';
      try {
        const cs = W.getComputedStyle?.(h), g = (k) => toHex(cs.getPropertyValue(k));
        if (cs) {
          bg = !isD() && h?.getAttribute?.(wpA) === 'on' && h.getAttribute(wpA + '-hole') !== '1' ? g(ovP + 'bg') : '';
          fg = bg ? g(ovP + 'fg') : (bg = g('--sidebar'), g('--secondary-foreground'));
        }
      } catch {}
      const color = bg || (dark ? '#09090B' : '#E8EEF6'), symbolColor = fg || (dark ? '#FAFAFA' : '#18181B');
      const k = color + symbolColor;
      if (k === ovKey) return;
      try { en.setTitleBarOverlay({ color, symbolColor }); ovKey = k; } catch {}
    };

    const syncBtn = () => {
      if (!bt?.isConnected) return;
      const t = tx(), p = `${t[dk() ? 0 : 1]} (${t[2]})`;
      sA(bt, 'data-override', ov());
      sA(bt, 'title', p);
      sA(bt, 'aria-label', p);
    };

    const tst = () => {
      try {
        let t = qs('.ag-prism-theme-toast');
        if (!t) {
          t = D.createElement('div');
          t.className = 'ag-cs-ctx-toast ag-prism-theme-toast';
          sA(t, 'data-ag-owned', 1);
          (D.body || de())?.appendChild?.(t);
        }
        t.textContent = tx()[2];
        CT(tT);
        tT = ST(() => t.remove(), 1800);
      } catch {}
    };

    const tg = (m = 'toggle', ox, oy) => {
      const h = de();
      if (isD() || !h) return { ok: false };
      const nv = m === 'dark' || m === 'light' || m === 'auto' ? m : (pd ?? dk()) ? 'light' : 'dark';
      const ed = nv === 'auto' ? (sn ? hd(sn[0], sn[1]) : hd(rdC(D.body), rdC(h))) : nv === 'dark';
      const rt = ed ? 'dark' : 'light';
      const d = { mode: nv, resolvedTheme: rt, themeOverride: nv, effectiveTheme: rt };
      const g = ++gn;
      const r = bt?.isConnected ? bt.getBoundingClientRect?.() : null;
      const iw = W.innerWidth || 1280, ih = W.innerHeight || 800;
      const x = ox > 0 || ox === 0 ? ox : r?.width ? (r.left + r.width / 2) | 0 : iw - 110;
      const y = oy > 0 || oy === 0 ? oy : r?.height ? (r.top + r.height / 2) | 0 : 48;
      const ok = () => !isD() && g === gn;
      pd = ed;
      CT(gT);
      h.classList?.add?.(NT);

      const cm = () => {
        if (!ok()) return;
        sO(nv);
        aR();
        try {
          W.dispatchEvent?.(new CustomEvent('ag-prism-theme-switch', { detail: { ...d, forceSlotSync: true } }));
        } catch {}
      };

      let dn = 0;
      const fn = () => {
        if (dn) return;
        dn = 1;
        CT(gT);
        gT = 0;
        if (g !== gn) return;
        pd = null;
        h.classList?.remove?.(NT);
        if (!isD()) {
          rAF(() => ST(() => {
            if (ok()) {
              eO(nv);
              try { oT(); } catch {}
            }
          }, 0));
        }
      };

      if (typeof D.startViewTransition === 'function' && !mR() && gC().performanceMode !== 'performance') {
        let vt;
        try { vt = D.startViewTransition(cm); } catch { cm(); }
        if (vt?.ready?.then) {
          const c = (z) => `circle(${z}px at ${x}px ${y}px)`;
          vt.ready.then(() => {
            if (ok()) {
              h.animate(
                { clipPath: [c(0), c(Math.hypot(Math.max(x, iw - x), Math.max(y, ih - y)))] },
                { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
              );
            }
          }).catch(() => {});
          if (vt.finished?.finally) vt.finished.finally(fn);
          else ST(fn, 400);
          gT = ST(fn, 900);
        } else {
          rAF(fn);
        }
      } else {
        cm();
        rAF(fn);
      }
      return { ok: true, ...d };
    };

    const mount = () => {
      if (isD() || typeof D.createElement !== 'function') return;
      const ho = qs('[data-testid="pane-titlebar-toolbar"]') || qs('[data-testid="title-menu-bar"]');
      if (!ho) return;
      if (!bt) {
        const b = D.createElement('button');
        const mk = (t, a) => {
          const n = D.createElementNS('http://www.w3.org/2000/svg', t);
          for (const k in a) sA(n, k, a[k]);
          return n;
        };
        const s = mk('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
        const clr = () => { CT(lp); lp = 0; };
        const au = () => { tg('auto'); tst(); };
        b.id = 'ag-prism-theme-toggle';
        b.type = 'button';
        sA(b, 'data-ag-owned', 1);
        s.append(
          mk('path', { class: 'ag-th-moon', d: 'M20.2 12A6.2 6.2 0 0 1 12.4 4.2a7.8 7.8 0 1 0 7.8 7.8z' }),
          mk('path', { class: 'ag-th-sun', d: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 4v1.8m0 12.4V20M4 12h1.8m12.4 0H20M6.3 6.3l1.3 1.3m8.8 8.8 1.3 1.3m0-11.4-1.3 1.3M7.6 16.4l-1.3 1.3' })
        );
        b.appendChild(s);
        b.onpointerdown = (e) => { if (!e.button) { ld = 0; clr(); lp = ST(() => { lp = 0; ld = 1; au(); }, 550); } };
        b.onpointerup = b.onpointercancel = b.onpointerleave = clr;
        b.onclick = (e) => { e.stopPropagation(); if (ld) ld = 0; else tg(); };
        b.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); clr(); au(); };
        bt = b;
      }
      const ref = qs('[data-testid="ag-prism-dock-trigger"]', ho) || qs('[data-testid="toggle-overview-panel"]', ho);
      const ch = ho.children, okPos = bt.parentElement === ho && (!ref || (bt.nextElementSibling !== void 0 ? bt.nextElementSibling === ref : Array.isArray(ch) && ch.indexOf(bt) === ch.indexOf(ref) - 1));
      if (!okPos) {
        gM(() => {
          if (ref) ho.insertBefore(bt, ref);
          else ho.appendChild(bt);
        });
      }
      syncBtn();
    };

    const stop = (full) => {
      CT(gT); CT(tT); CT(lp);
      gT = tT = lp = 0;
      pd = null;
      de()?.classList?.remove?.(NT);
      if (full) {
        bt = null;
        ovKey = '';
        dom('auto');
        try { if (W.__agPrismToggleTheme === tg) delete W.__agPrismToggleTheme; } catch {}
      }
    };

    W.__agPrismToggleTheme = tg;
    return { ov, dk, dom, syncBtn, syncOverlay, mount, hasBtn: () => Boolean(bt && bt.isConnected), stop, dispose: () => stop(true) };
  }

  return { createThemeToggleController };
});
