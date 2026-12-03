// Floating Overlay Scrollbar Viewport Clip Guard (vendor/workbench/overlay-scrollbar-clip.js)
((G) => {
  'use strict';
  if (!G) return;
  const { max: X, min: L, ceil: C, abs: Z } = Math,
    A = 'data-ag-sb-clip', O = 'overlay-scrollbar', K = 'data-testid', T = (x) => `[${K}="${x}"]`,
    /* @host-compat host-selectors.cjs#autoscrollViewport */
    V = T('autoscroll-viewport'), SK = `${T(O)},.ag-cs-crab,.ag-cs-prism-rim-cv`,
    P = '[role="dialog"],.agy-overlay,[data-ag-cs-overview-shell="1"],.ag-cs-nav-outline-popover,' +
      'overview-panel|side-question-panel|model-selector-panel|agent-input-box|running-items-panel|bottom-terminal-panel'.split('|').map(T).join(','),
    AT = ['style', K, 'class'], SC = { capture: !0, passive: !0 }, RS = { passive: !0 },
    F = (v) => typeof v === 'function', S = (f) => { try { return f(); } catch {} },
    g = (e, k) => e?.getAttribute?.(k) ?? null, r = (e) => e?.getBoundingClientRect?.(),
    c = (e, s) => S(() => e?.closest?.(s) || null) || null,
    isFixedBar = (e) => !!(e?.nodeType === 1 && g(e, K) === O && e.classList?.contains?.('fixed')),
    N = (n) => g(n, K) === O || !!n?.hasAttribute?.(A),
    B = (x) => !!(x && x.width > 0 && x.height > 0),
    on = (t, a, n, f, o) => S(() => t?.[a ? 'addEventListener' : 'removeEventListener']?.(n, f, o)),
    D = (b) => { if (b?.hasAttribute?.(A)) { b.style && (b.style.clipPath = ''); b.removeAttribute?.(A); } },
    W = (d) => { for (const e of S(() => [...d.querySelectorAll(`[${A}]`)]) || d?.body?.children || []) D(e); },
    H = (a, b) => Z(a - b) <= 18, M = (a, b, s, d) => (X(a, b) + L(s, d)) / 2,
    ov = (a, b, h) => {
      if (!B(b) || a.top >= b.bottom || a.bottom <= b.top) return !1;
      const x = a.left + a.width / 2;
      return h ? a.right > b.left && a.left < b.right : x >= b.left && x <= b.right;
    },
    hv = (d, b, a, v, u, h) => {
      const s = S(() => d.elementsFromPoint(h ? M(a.left, u.left, a.right, u.right) : X(u.left + 2, a.left - 6), h ? X(u.top + 2, a.top - 6) : M(a.top, u.top, a.bottom, u.bottom)));
      if (!Array.isArray(s)) return !0;
      for (const e of s) if (e?.nodeType === 1 && e !== b && !c(e, SK)) return !c(e, P) && (v === e || !!v.contains?.(e));
      return !1;
    },
    rv = (l, n, a, h) => {
      let e;
      return l && n() - l.ts < 350 && l.el?.isConnected !== !1 && l.vp?.isConnected !== !1 && (e = r(l.el)) &&
        (h ? H(a.bottom, e.bottom) && H(a.left, e.left) : H(a.right, e.right) && H(a.top, e.top)) ? l.vp : null;
    },
    cc = (a, b) => {
      const t = X(0, C(b.top - a.top)), o = X(0, C(a.bottom - b.bottom)), l = X(0, C(b.left - a.left)), i = X(0, C(a.right - b.right));
      return !(t || o || l || i) ? '' : t + o >= a.height || l + i >= a.width ? 'inset(100% 0 0 0)' : `inset(${t}px ${i}px ${o}px ${l}px)`;
    };

  function createOverlayScrollbarClipGuard(o = {}) {
    const d = o.doc || G.document || null, w = o.win || d?.defaultView || G.window || G,
      nw = F(o.now) ? o.now : Date.now, st = F(d?.addEventListener) ? d : w,
      ow = new WeakMap(), os = new WeakSet();
    let f = !1, j = 0, m = null, u = null, ub = !1, bo = !1, ls = null, cn = 0, bn = 0;
    const gs = () => ({ clippedScrollbars: cn, trackedBars: bn, usingDomBus: ub, destroyed: f }),
      cR = () => { j && (S(() => (w?.cancelAnimationFrame || G.cancelAnimationFrame)?.(j)), j = 0); },
      wa = (b) => { m && !os.has(b) && (os.add(b), S(() => m.observe(b, { attributes: !0, attributeFilter: AT }))); },
      oB = () => { m && !bo && d?.body && (bo = !0, S(() => m.observe(d.body, { childList: !0 }))); },
      fv = (b, a, vs) => {
        const k = ow.get(b);
        if (k !== undefined && (!k || k.isConnected !== !1)) return k;
        const h = g(b, 'data-orientation') === 'horizontal';
        let v = rv(ls, nw, a, h);
        if (!v) for (const x of vs) { const y = r(x); if (ov(a, y, h) && hv(d, b, a, x, y, h)) { v = x; break; } }
        if (v) ow.set(b, v);
        return v;
      },
      sy = () => {
        cR();
        if (f || !d) return gs();
        oB();
        const bs = [];
        for (const e of d.body?.children || []) isFixedBar(e) ? bs.push(e) : D(e);
        bn = bs.length; cn = 0;
        if (!bn) return gs();
        const vs = (S(() => [...d.querySelectorAll(V)]) || []).filter((v) => !c(v, P));
        let n = 0;
        for (const b of bs) {
          wa(b);
          const a = r(b), y = B(a) && vs.length ? r(fv(b, a, vs)) : null, v = B(y) ? cc(a, y) : '';
          if (v) {
            b.style && b.style.clipPath !== v && (b.style.clipPath = v);
            g(b, A) !== '1' && b.setAttribute?.(A, '1');
            n += 1;
          } else D(b);
        }
        cn = n;
        return gs();
      },
      sc = () => {
        if (f || j) return;
        const fn = w?.requestAnimationFrame || G.requestAnimationFrame;
        if (!F(fn)) return sy();
        let e = !1, k = fn(() => { e = !0; j = 0; !f && sy(); });
        j = e ? 0 : k;
      },
      onS = (e) => {
        if (f) return;
        const t = e?.target, v = t?.nodeType === 1 && !c(t, P) ? c(t, V) : null;
        v && v !== t && !c(v, P) && (ls = { el: t, vp: v, ts: nw() });
        sc();
      },
      onZ = () => !f && sc(),
      hl = (l, k) => { let h = 0; for (const n of l || []) N(n) && (k && wa(n), h = 1); return h; },
      fl = (q, k) => {
        const b = d?.body, t = q?.target;
        return b && t && (q.type === 'attributes' ? (t.parentNode === b || t.parentElement === b) && N(t) : q.type === 'childList' && t === b && (hl(q.addedNodes, k) || hl(q.removedNodes)));
      },
      onM = (ms) => { if (!f && ms) { let h = 0; for (const q of ms) fl(q, 1) && (h = 1); h && sc(); } },
      ev = (a) => { on(st, a, 'scroll', onS, SC); on(w, a, 'resize', onZ, RS); },
      ds = () => {
        if (f) return;
        f = !0; cR(); u && S(u); m && S(() => m.disconnect()); u = m = ls = null;
        ev(0); W(d); cn = bn = 0;
        api.__activeGuard === gd && (api.__activeGuard = null);
      };

    const bus = o.useDomBus !== !1 && (o.domBus || w?.__agPrismDomBus || G.__agPrismDomBus);
    F(bus?.subscribe) && S(() => {
      u = bus.subscribe('overlay-scrollbar-clip', onM, { doc: d, win: w, priority: 'high', filter: fl, observeOptions: { childList: !0, subtree: !0 } });
      ub = !0;
    });
    if (!ub) { const M0 = w?.MutationObserver || G.MutationObserver; F(M0) && S(() => { m = new M0(onM); oB(); }); }
    ev(1);
    const gd = { sync: sy, getStats: gs, destroy: ds };
    return gd;
  }

  const w = (m) => {
    const k = m?.createHostEnhancerController;
    if (!F(k) || k.__sbW) return;
    (m.createHostEnhancerController = function (o) {
      const x = k.call(this, o);
      if (!x || typeof x !== 'object') return x;
      let a; S(() => { api.__activeGuard?.destroy(); a = api.__activeGuard = createOverlayScrollbarClipGuard(o); });
      const { sync: s, destroy: d, getDebugState: b } = x;
      x.sync = (...p) => (p = s?.apply(x, p), S(() => a?.sync()), p);
      x.destroy = (...p) => (S(() => a?.destroy()), a = null, d?.apply(x, p));
      x.getDebugState = () => ({ ...b?.call(x), clippedScrollbars: a ? a.getStats().clippedScrollbars : 0 });
      return x;
    }).__sbW = 1;
  };

  const api = { ATTR_CLIP: A, POPUP_BAR_SEL: P, isFixedBar, createOverlayScrollbarClipGuard, c: W, w, __activeGuard: null };
  if (typeof module === 'object' && module.exports) module.exports = api;
  G.__agPrismScrollbarClip = api;
  G.window && G.window !== G && (G.window.__agPrismScrollbarClip = api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
