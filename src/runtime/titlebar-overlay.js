// Electron native Windows titleBarOverlay synchronization (prevents dark/light race on theme switches)
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismTitleBarOverlay = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismTitleBarOverlay = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  let lO = null, cvC = null, bW = null, sO = null, rT = 0;

  const oF = () => { if (sO) syncTitleBarOverlay({ ...sO, isDark: undefined }); };
  const oR = () => {
    if (!sO || rT || typeof bW?.setTimeout !== 'function') return;
    rT = bW.setTimeout(() => { rT = 0; if (sO) syncTitleBarOverlay({ ...sO, isDark: undefined }); }, 180);
  };
  function ub() {
    if (rT && typeof bW?.clearTimeout === 'function') try { bW.clearTimeout(rT); } catch {}
    rT = 0;
    if (bW?.removeEventListener) {
      try { bW.removeEventListener('focus', oF); } catch {}
      try { bW.removeEventListener('resize', oR); } catch {}
    }
    bW = sO = null;
  }

  const cl8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const hex2 = (n) => cl8(n).toString(16).padStart(2, '0');
  const rgbToHex = (c) => '#' + hex2(c[0]) + hex2(c[1]) + hex2(c[2]);
  const pNum = (t, sc = 1, a = 0) => {
    const s = String(t ?? '').trim();
    if (!s) return a ? 1 : NaN;
    const p = s.endsWith('%'), v = parseFloat(p ? s.slice(0, -1) : s);
    return Number.isFinite(v) ? (a ? Math.max(0, Math.min(1, p ? v / 100 : v)) : p ? (v * 255) / 100 : v * sc) : a ? 1 : NaN;
  };

  function parseOverlayRgb(raw, base, doc, aC = true) {
    const s = String(raw || '').trim();
    if (!s || s.toLowerCase() === 'transparent') return null;
    let q = null;
    if (s[0] === '#') {
      const h = s.slice(1), hx = (i, k) => parseInt(k ? h.slice(i, i + 2) : h[i] + h[i], 16);
      if (/^[0-9a-f]{3,4}$/i.test(h)) q = [hx(0), hx(1), hx(2), h[3] ? hx(3) / 255 : 1];
      else if (/^[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(h)) q = [hx(0, 1), hx(2, 1), hx(4, 1), h.length === 8 ? hx(6, 1) / 255 : 1];
    } else {
      const m = /^rgba?\(([^)]+)\)$/i.exec(s) || /^color\(\s*srgb\s+([^)]+)\)$/i.exec(s);
      if (m) {
        const sc = /^color\(/i.test(s) ? 255 : 1, sl = m[1].split('/'), ch = sl[0].trim().split(/[\s,]+/).filter(Boolean);
        if (ch.length >= 3) {
          const r = pNum(ch[0], sc), g = pNum(ch[1], sc), b = pNum(ch[2], sc), a = pNum(sl.length > 1 ? sl[1] : ch[3], 1, 1);
          if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) q = [r, g, b, a];
        }
      } else if (aC && doc?.createElement) {
        if (cvC === null) try { cvC = doc.createElement('canvas')?.getContext?.('2d') || false; } catch { cvC = false; }
        if (cvC) {
          cvC.fillStyle = '#010203'; cvC.fillStyle = s;
          const n = String(cvC.fillStyle || '');
          if (n && n !== '#010203') return parseOverlayRgb(n, base, doc, false);
        }
      }
    }
    if (!q || q[3] <= 0) return null;
    const a = q[3];
    if (a < 1) return base ? [0, 1, 2].map((i) => Math.round(q[i] * a + base[i] * (1 - a))) : null;
    return [cl8(q[0]), cl8(q[1]), cl8(q[2])];
  }

  function dDk(doc) {
    for (const el of [doc?.body, doc?.documentElement]) {
      const cl = el?.classList;
      if (!cl?.contains) continue;
      if (['theme-light', 'light-theme', 'light'].some((c) => cl.contains(c))) return false;
      if (['theme-dark', 'dark', 'dark-theme'].some((c) => cl.contains(c))) return true;
    }
    return true;
  }

  function syncTitleBarOverlay(opts = {}) {
    const win = opts.win || (typeof window !== 'undefined' ? window : G);
    const doc = opts.doc || win?.document || (typeof document !== 'undefined' ? document : null);
    const en = win?.electronNative;
    if (!en || typeof en.setTitleBarOverlay !== 'function' || en.customWindowControls === true) return null;

    const td = opts.teardown === true, ga = (e, k) => e?.getAttribute?.(k);
    const pal = td ? 'host' : String(opts.palette || 'obsidian'), lp = String(opts.lightPreset || 'crystal'), sId = String(opts.styleId || 'ag-prism-css');
    const h = doc?.documentElement || null, okC = td || pal === 'host' || Boolean(doc?.getElementById?.(sId)?.sheet);
    const lv = ga(h, 'data-ag-wp-live'), wpOn = !td && (ga(h, 'data-ag-prism-wallpaper') === 'on' || lv === '1' || lv === 'dark') && ga(h, 'data-ag-prism-wallpaper-hole') !== '1';
    const dk = wpOn ? true : (typeof opts.isDark === 'boolean' ? opts.isDark : dDk(doc));
    if (td) ub();
    else {
      if (bW !== win) {
        ub();
        if (win?.addEventListener) try { win.addEventListener('focus', oF); win.addEventListener('resize', oR); bW = win; } catch {}
      }
      sO = { win, doc, palette: pal, lightPreset: lp, styleId: sId };
    }

    const [fbBg, fbSym] = pal === 'warm'
      ? (dk ? ['#10100f', '#cec8bc'] : ['#ebe6dc', '#3f3830'])
      : pal === 'host'
        ? (dk ? ['#131313', '#fafafa'] : ['#ffffff', '#000000'])
        : (dk ? ['#09090b', '#c4c4ce'] : lp === 'alabaster' ? ['#ebe6dc', '#3f3830'] : ['#e8eef6', '#334155']);

    let cs = null;
    if (h && (okC || wpOn) && win?.getComputedStyle) try { cs = win.getComputedStyle(h); } catch {}
    const rv = (k) => String(cs?.getPropertyValue?.(k) || h?.style?.getPropertyValue?.(k) || '').trim();
    const wpBg = wpOn ? parseOverlayRgb(rv('--ag-wp-titlebar-overlay-bg'), null, doc) : null;
    const wpFg = wpBg ? parseOverlayRgb(rv('--ag-wp-titlebar-overlay-fg'), wpBg, doc) : null;
    const b0 = wpBg ? null : (okC && parseOverlayRgb(rv('--background'), null, doc)) || (dk ? [19, 19, 19] : [255, 255, 255]);
    const sC = wpBg || (okC ? parseOverlayRgb(rv('--sidebar'), b0, doc) : null);
    const color = sC ? rgbToHex(sC) : fbBg, f0 = sC || parseOverlayRgb(color, null, doc);
    const sF = wpBg ? wpFg : (okC ? parseOverlayRgb(rv('--secondary-foreground'), f0, doc) : null);
    const symbolColor = sF ? rgbToHex(sF) : wpBg ? (dk ? '#fafafa' : '#18181b') : fbSym;

    lO = td ? null : { color, symbolColor };
    try { en.setTitleBarOverlay({ color, symbolColor }); } catch {}
    return lO ? { ...lO } : { color, symbolColor };
  }

  return {
    parseOverlayRgb,
    rgbToHex,
    syncTitleBarOverlay,
    getLastOverlay: () => (lO ? { ...lO } : null),
    dispose: (doc, win) => {
      ub();
      syncTitleBarOverlay({ win: win || (typeof window !== 'undefined' ? window : G), doc, teardown: true });
      lO = cvC = null;
    },
  };
});
