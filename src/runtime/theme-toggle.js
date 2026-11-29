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
  const TC = ['theme-dark', 'theme-light', 'dark', 'light', 'dark-theme', 'light-theme'];
  const NT = 'no-transitions';
  const CS = 'color-scheme';

  function createThemeToggleController(ctx) {
    const W = ctx.W, D = ctx.D;
    const getCfg = ctx.getCfg || ctx.gC;
    const setThemeOverride = ctx.setThemeOverride || ctx.sO;
    const getLang = ctx.getLang || ctx.gL;
    const isDestroyed = ctx.isDestroyed || ctx.isD;
    const motionReduced = ctx.motionReduced || ctx.mR;
    const applyRootAttrs = ctx.applyRootAttrs || ctx.aR;
    const emitThemeOverride = ctx.emitThemeOverride || ctx.eO;
    const onThemeChange = ctx.onThemeChange || ctx.oT;
    const runGuardedMut = ctx.runGuardedMut || ctx.gM;
    const setAttrIfChanged = ctx.setAttrIfChanged || ctx.sA;
    const ST = setTimeout, CT = clearTimeout;
    const rAF = (f) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : ST(f, 0));
    const de = () => D.documentElement;
    const qs = (s, r = D) => r?.querySelector?.(s) || null;
    const clHas = (e, c) => Boolean(e?.classList?.contains?.(c));
    const sp = (e, k, v) => e?.style?.setProperty?.(k, v);
    const rp = (e, k) => e?.style?.removeProperty?.(k);
    const gp = (e, k) => e?.style?.getPropertyValue?.(k) || '';
    const sa = (e, k, v) => e?.setAttribute?.(k, String(v));
    const rc = (e) => (typeof e?.getBoundingClientRect === 'function' ? e.getBoundingClientRect() : null);

    let sn = null, gn = 0, pd = null, gT = 0, tT = 0, lp = 0, ld = 0, bt = null;
    let idEl = null, idHad = false, ovKey = '', cv = null;
    const ov = () => getCfg().themeOverride || 'auto';
    const rdC = (e) => TC.filter((c) => clHas(e, c));
    const hd = (a, b) => (a.length ? !a.some((c) => c.includes('l')) : b.length ? !b.some((c) => c.includes('l')) : true);
    const dk = () => (ov() === 'auto' ? hd(rdC(D.body), rdC(de())) : ov() === 'dark');
    const tx = () => (TI[getLang()] || TI.en).split('|');
    const togDark = (e, w) => {
      const l = e?.classList;
      if (!l || clHas(e, 'dark') === w) return;
      if (typeof l.toggle === 'function') l.toggle('dark', w);
      else if (w) l.add?.('dark');
      else l.remove?.('dark');
    };
    const findId = () => {
      if (idEl && idEl.isConnected !== false) return idEl;
      const e = qs('[data-ag-prism-inner-dark="1"]') || qs('div.h-full.w-full.dark');
      if (e && e !== D.body && e !== de()) {
        if (!e.hasAttribute?.('data-ag-prism-inner-dark')) {
          idHad = clHas(e, 'dark');
          sa(e, 'data-ag-prism-inner-dark', 1);
        }
        idEl = e;
        return e;
      }
      idEl = null;
      return null;
    };

    const dom = (o, h) => {
      const es = [D.body, h || de()];
      if (o === 'auto') {
        if (!sn && !idEl) return;
      } else if (!sn) {
        sn = [rdC(es[0]), rdC(es[1]), gp(es[0], CS), gp(es[1], CS)];
      }
      if (sn) {
        es.forEach((e, i) => {
          if (!e) return;
          const l = e.classList;
          if (o === 'auto') {
            l?.remove?.(...TC);
            l?.add?.(...sn[i]);
            if (sn[i + 2]) sp(e, CS, sn[i + 2]);
            else rp(e, CS);
          } else {
            l?.remove?.(...TC.filter((c) => c.includes('l') === (o === 'dark')));
            l?.add?.('theme-' + o);
            sp(e, CS, o);
          }
        });
      }
      const id = o === 'auto' ? (idEl && idEl.isConnected !== false ? idEl : qs('[data-ag-prism-inner-dark="1"]')) : findId();
      if (id) {
        if (o === 'auto') {
          togDark(id, idHad);
          id.removeAttribute?.('data-ag-prism-inner-dark');
        } else {
          togDark(id, o === 'dark');
        }
      }
      if (o === 'auto') {
        sn = null;
        idEl = null;
        idHad = false;
      }
    };

    const h2 = (n) => Math.max(0, Math.min(255, Math.round(Number(n)))).toString(16).padStart(2, '0');
    const pHexRgb = (raw) => {
      const s = String(raw || '').trim();
      if (!s || s === 'transparent') return '';
      if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
      if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
      if (/^#[0-9a-f]{8}$/i.test(s)) return parseInt(s.slice(7), 16) > 0 ? s.slice(0, 7).toUpperCase() : '';
      if (/^#[0-9a-f]{4}$/i.test(s)) return parseInt(s[4], 16) > 0 ? ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase() : '';
      const m = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(s);
      if (!m) return '';
      if (m[4] !== void 0) {
        const a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
        if (!(a > 0)) return '';
      }
      return ('#' + h2(m[1]) + h2(m[2]) + h2(m[3])).toUpperCase();
    };
    const toHex = (raw) => {
      const s = String(raw || '').trim();
      const d = pHexRgb(s);
      if (d || !s || s === 'transparent') return d;
      try {
        if (!cv && typeof D.createElement === 'function') {
          const c = D.createElement('canvas');
          if (c) { c.width = 1; c.height = 1; cv = c; }
        }
        const x = cv?.getContext?.('2d', { willReadFrequently: true }) || cv?.getContext?.('2d');
        if (x) {
          x.clearRect?.(0, 0, 1, 1);
          x.fillStyle = 'rgba(0,0,0,0)';
          x.fillStyle = s;
          if (typeof x.fillRect === 'function' && typeof x.getImageData === 'function') {
            x.fillRect(0, 0, 1, 1);
            const p = x.getImageData(0, 0, 1, 1)?.data;
            if (p && p.length >= 4) return p[3] > 0 ? ('#' + h2(p[0]) + h2(p[1]) + h2(p[2])).toUpperCase() : '';
          }
          const n = pHexRgb(x.fillStyle);
          if (n) return n;
        }
      } catch {}
      try {
        if (typeof D.createElement === 'function' && typeof W?.getComputedStyle === 'function' && (D.body || de())) {
          let out = '';
          const p = D.body || de();
          runGuardedMut(() => {
            const el = D.createElement('span');
            sp(el, 'color', s);
            p.appendChild?.(el);
            out = pHexRgb(W.getComputedStyle(el)?.color);
            el.remove?.();
          });
          return out;
        }
      } catch {}
      return '';
    };

    const syncOverlay = (isDark) => {
      if (isDestroyed()) return;
      const en = W?.electronNative;
      if (!en || typeof en.setTitleBarOverlay !== 'function' || en.customWindowControls === true) return;
      const dark = isDark === void 0 ? dk() : Boolean(isDark);
      let bg = '', fg = '', h = 0;
      try {
        const cs = typeof W?.getComputedStyle === 'function' ? W.getComputedStyle(de()) : null;
        if (cs) {
          bg = toHex(cs.getPropertyValue?.('--sidebar'));
          fg = toHex(cs.getPropertyValue?.('--secondary-foreground'));
        }
      } catch {}
      const color = bg || (dark ? '#09090B' : '#E8EEF6');
      const symbolColor = fg || (dark ? '#FAFAFA' : '#18181B');
      try {
        const r = W.navigator?.windowControlsOverlay?.getTitlebarAreaRect?.();
        if (r && Number.isFinite(r.height) && r.height > 0) h = Math.round(r.height);
      } catch {}
      const key = `${color}|${symbolColor}|${h}`;
      if (key === ovKey) return;
      const o = h > 0 ? { color, symbolColor, height: h } : { color, symbolColor };
      try {
        en.setTitleBarOverlay(o);
        ovKey = key;
      } catch {}
    };

    const syncBtn = () => {
      if (!bt?.isConnected) return;
      const t = tx(), p = `${t[dk() ? 0 : 1]} (${t[2]})`;
      setAttrIfChanged(bt, 'data-override', ov());
      setAttrIfChanged(bt, 'title', p);
      setAttrIfChanged(bt, 'aria-label', p);
    };

    const tst = () => {
      try {
        let t = qs('.ag-prism-theme-toast');
        if (!t) {
          t = D.createElement('div');
          t.className = 'ag-cs-ctx-toast ag-prism-theme-toast';
          sa(t, 'data-ag-owned', 1);
          (D.body || de())?.appendChild?.(t);
        }
        t.textContent = tx()[2];
        CT(tT);
        tT = ST(() => t.remove(), 1800);
      } catch {}
    };

    const tg = (m = 'toggle', ox, oy) => {
      const h = de();
      if (isDestroyed() || !h) return { ok: false };
      const nv = m === 'dark' || m === 'light' || m === 'auto' ? m : (pd ?? dk()) ? 'light' : 'dark';
      const ed = nv === 'auto' ? (sn ? hd(sn[0], sn[1]) : hd(rdC(D.body), rdC(h))) : nv === 'dark';
      const rt = ed ? 'dark' : 'light';
      const d = { mode: nv, resolvedTheme: rt, themeOverride: nv, effectiveTheme: rt };
      const g = ++gn;
      const r = bt?.isConnected ? rc(bt) : null;
      const iw = W.innerWidth || 1280, ih = W.innerHeight || 800;
      const x = ox > 0 || ox === 0 ? ox : r?.width ? (r.left + r.width / 2) | 0 : iw - 110;
      const y = oy > 0 || oy === 0 ? oy : r?.height ? (r.top + r.height / 2) | 0 : 48;
      const ok = () => !isDestroyed() && g === gn;
      pd = ed;
      CT(gT);
      h.classList?.add?.(NT);

      const cm = () => {
        if (!ok()) return;
        setThemeOverride(nv);
        applyRootAttrs();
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
        de()?.classList?.remove?.(NT);
        if (!isDestroyed()) {
          rAF(() => ST(() => {
            if (ok()) {
              emitThemeOverride(nv);
              try { onThemeChange(); } catch {}
            }
          }, 0));
        }
      };

      if (typeof D.startViewTransition === 'function' && !motionReduced() && getCfg().performanceMode !== 'performance') {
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
      if (isDestroyed() || typeof D.createElement !== 'function') return;
      const ho = qs('[data-testid="pane-titlebar-toolbar"]') || qs('[data-testid="title-menu-bar"]');
      if (!ho) return;
      if (!bt) {
        const b = D.createElement('button');
        const mk = (t, a) => {
          const n = D.createElementNS('http://www.w3.org/2000/svg', t);
          for (const k in a) sa(n, k, a[k]);
          return n;
        };
        const s = mk('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' });
        const clr = () => { CT(lp); lp = 0; };
        const au = () => { tg('auto'); tst(); };
        b.id = 'ag-prism-theme-toggle';
        b.type = 'button';
        sa(b, 'data-ag-owned', 1);
        s.append(
          mk('path', { class: 'ag-th-moon', d: 'M13 10A5.4 5.4 0 0 1 6 3a5.6 5.6 0 1 0 7 7z' }),
          mk('path', { class: 'ag-th-sun', d: 'M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 2v2m0 8v2M2 8h2m8 0h2M4 4l1 1m6 6 1 1m0-8-1 1M5 11l-1 1' })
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
        runGuardedMut(() => {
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
        cv = null;
        dom('auto');
        try { if (W.__agPrismToggleTheme === tg) delete W.__agPrismToggleTheme; } catch {}
      }
    };

    W.__agPrismToggleTheme = tg;
    return { ov, dk, dom, syncBtn, syncOverlay, mount, hasBtn: () => Boolean(bt && bt.isConnected), stop, dispose: () => stop(true) };
  }

  return { createThemeToggleController };
});
