// Obsidian Prism — Channel 7 v4 Optical Color Science & OKLCH Calibration Module
// Zero external dependencies, zero node:* imports, browser IIFE + CommonJS dual export.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const STAGE_MODES = ['melt', 'island', 'aperture'];

  const OPTICAL_PRESETS = {
    focus: { exposure: 0.22, blurPx: 0, zonalReadingMask: 0.94, zonalSidebarTrans: 0.44, dimOverlay: 0.56 },
    balanced: { exposure: 0.40, blurPx: 0, zonalReadingMask: 0.90, zonalSidebarTrans: 0.64, dimOverlay: 0.42 },
    airy: { exposure: 0.62, blurPx: 0, zonalReadingMask: 0.86, zonalSidebarTrans: 0.78, dimOverlay: 0.26 },
  };

  const DEFAULT_THEME_PROFILES = {
    'obsidian-dark': { isLight: false, isWarm: false, scrimRgb: [11, 11, 14], sidebarRgb: [9, 9, 11], fgRgb: [236, 236, 239], accentRgb: [91, 137, 214] },
    'warm-dark': { isLight: false, isWarm: true, scrimRgb: [20, 20, 19], sidebarRgb: [16, 16, 15], fgRgb: [238, 236, 230], accentRgb: [217, 119, 87] },
    'crystal-light': { isLight: true, isWarm: false, scrimRgb: [244, 247, 251], sidebarRgb: [232, 238, 246], fgRgb: [15, 23, 42], accentRgb: [37, 99, 235] },
    'alabaster-light': { isLight: true, isWarm: true, scrimRgb: [246, 244, 238], sidebarRgb: [235, 230, 220], fgRgb: [30, 27, 24], accentRgb: [201, 100, 66] },
  };

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  const APCA_VERSION = '0.0.98G-4g';
  const PRISM_PERSONAS = Object.freeze([
    'achromatic-silver',
    'muted-pastel',
    'monochrome-jewel',
    'duotone-contrast',
    'polychrome-prism',
  ]);
  const PRISM_PERSONA_SET = new Set(PRISM_PERSONAS);

  const APCA_LUT = new Float64Array(256);
  const SRGB_LUT = new Float64Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    APCA_LUT[i] = Math.pow(c, 2.4);
    SRGB_LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function parseRgb(rgb, fb) {
    if (Array.isArray(rgb) && rgb.length >= 3) {
      return [clampNum(rgb[0], 0, 255, 0), clampNum(rgb[1], 0, 255, 0), clampNum(rgb[2], 0, 255, 0)];
    }
    if (typeof rgb === 'string') {
      const m = /^#?([0-9a-f]{6})$/i.exec(rgb.trim());
      if (m) {
        const v = parseInt(m[1], 16);
        return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
      }
    }
    if (rgb && typeof rgb === 'object' && 'r' in rgb) {
      return [clampNum(rgb.r, 0, 255, 0), clampNum(rgb.g, 0, 255, 0), clampNum(rgb.b, 0, 255, 0)];
    }
    return fb ? fb.slice() : [0, 0, 0];
  }

  function srgbToLinear(c255) {
    const n = clampNum(c255, 0, 255, 0);
    const idx = n | 0;
    if (idx === n) return SRGB_LUT[idx];
    const c = n / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function linearToSrgb255(lin) {
    const c = clampNum(lin, 0, 1, 0);
    const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(clampNum(s * 255, 0, 255, 0));
  }

  function relativeLuminance(rgb) {
    return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2]);
  }

  function rgbToOklch(rgb) {
    const r = srgbToLinear(rgb[0]);
    const g = srgbToLinear(rgb[1]);
    const b = srgbToLinear(rgb[2]);
    const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    const l_ = Math.cbrt(Math.max(0, l));
    const m_ = Math.cbrt(Math.max(0, m));
    const s_ = Math.cbrt(Math.max(0, s));
    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    const C = Math.sqrt(A * A + B * B);
    let H = (Math.atan2(B, A) * 180) / Math.PI;
    if (H < 0) H += 360;
    return { L: clampNum(L, 0, 1, 0.5), C: clampNum(C, 0, 0.4, 0), H: Math.round(H) % 360 };
  }

  function oklchToLinearRgb(L, C, Hdeg) {
    const hRad = (Hdeg * Math.PI) / 180;
    const A = C * Math.cos(hRad);
    const B = C * Math.sin(hRad);
    const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
    const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
    const s_ = L - 0.0894841775 * A - 1.291485548 * B;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
  }

  function oklchToRgb(L, C, Hdeg) {
    const lin = oklchToLinearRgb(L, C, Hdeg);
    return [linearToSrgb255(lin[0]), linearToSrgb255(lin[1]), linearToSrgb255(lin[2])];
  }

  function normHue(h) {
    const n = Number(h);
    return Number.isFinite(n) ? ((n % 360) + 360) % 360 : 0;
  }

  function hueDistance(a, b) {
    const d = Math.abs(normHue(a) - normHue(b));
    return d > 180 ? 360 - d : d;
  }

  function lerpHue(a, b, t) {
    let d = normHue(b) - normHue(a);
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return normHue(a + d * clampNum(t, 0, 1, 0));
  }

  const r2 = (v) => Number(v.toFixed(2));
  const r4 = (v) => Number(v.toFixed(4));
  const RAD_TO_DEG = 180 / Math.PI;

  function srgbToOklch(rgb) {
    const c = parseRgb(rgb, [128, 128, 128]);
    const rl = SRGB_LUT[Math.round(c[0])], gl = SRGB_LUT[Math.round(c[1])], bl = SRGB_LUT[Math.round(c[2])];
    const l_ = Math.cbrt(Math.max(0, 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl));
    const m_ = Math.cbrt(Math.max(0, 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl));
    const s_ = Math.cbrt(Math.max(0, 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl));
    const L = clampNum(0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_, 0, 1, 0.5);
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    const C = clampNum(Math.sqrt(A * A + B * B), 0, 0.4, 0);
    let H = Math.atan2(B, A) * RAD_TO_DEG;
    if (H < 0) H += 360;
    const yn = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl;
    const fy = yn > 216 / 24389 ? Math.cbrt(yn) : ((24389 / 27) * yn + 16) / 116;
    return { L: r4(L), C: r4(C), H: r2(H % 360), tone: r2(clampNum(116 * fy - 16, 0, 100, 50)) };
  }

  function maxSrgbC(L, H) {
    const lc = clampNum(L, 0, 1, 0.5), hn = normHue(H);
    let lo = 0, hi = 0.34;
    for (let i = 0; i < 13; i++) {
      const m = (lo + hi) * 0.5, q = oklchToLinearRgb(lc, m, hn);
      if (q[0] >= -5e-4 && q[0] <= 1.0005 && q[1] >= -5e-4 && q[1] <= 1.0005 && q[2] >= -5e-4 && q[2] <= 1.0005) lo = m;
      else hi = m;
    }
    return lo;
  }

  function oklchToRgbGamutSafe(L, C, Hdeg) {
    const lc = clampNum(L, 0, 1, 0.5), cc = clampNum(C, 0, 0.4, 0), H = normHue(Hdeg);
    const mc = maxSrgbC(lc, H);
    return oklchToRgb(lc, Math.min(cc, mc), H);
  }

  // Narrow 2-zone chromatic scalpel: (1) muddy olive/dark ochre (H 72..122 murky band), (2) toxic neon green (H 125..150 oversaturated)
  function fixDislikedOklch(L, C, H, opts) {
    const h = normHue(H), lc = clampNum(L, 0, 1, 0.5), cc = clampNum(C, 0, 0.4, 0);
    const light = Boolean(opts && opts.light), strict = Boolean(opts && opts.strict);
    if (opts && (opts.achromatic || opts.persona === 'achromatic-silver')) return { L: lc, C: cc, H: h, fixed: false };
    // Scalpel 1a: murky dark yellow-ochre (H 72..92, low-L only; bright luminous gold L>=0.72 stays untouched)
    if (h >= 72 && h < 92 && cc > 0.045 && lc < (strict ? 0.72 : 0.68)) {
      return { L: light ? lc : Math.max(lc, 0.75), C: Math.min(cc, light ? 0.135 : 0.180), H: light ? 72 : 70, fixed: true };
    }
    // Scalpel 1b: muddy bile olive / drab yellow-green (H 92..122)
    if (h >= 92 && h <= 122 && cc > 0.045 && (lc < 0.74 || (strict && lc < 0.90))) {
      const towardGreen = h >= 107;
      const fixedH = towardGreen ? 152 : (light ? 72 : 70);
      const fixedL = light ? lc : Math.max(lc, 0.75);
      const maxC = light ? 0.130 : (towardGreen ? 0.168 : 0.180);
      return { L: fixedL, C: Math.min(cc, maxC), H: fixedH, fixed: true };
    }
    // Scalpel 2: piercing fluorescent lime-green (H 125..150 oversaturated -> minimal nudge to cool emerald >=152)
    if (h >= 125 && h <= 150 && cc > 0.165) {
      return { L: lc, C: Math.min(cc, 0.168), H: Math.max(h + 6, 152), fixed: true };
    }
    return { L: lc, C: cc, H: h, fixed: false };
  }

  function oklabDeltaE(a, b) {
    const o1 = Array.isArray(a) ? srgbToOklch(a) : a;
    const o2 = Array.isArray(b) ? srgbToOklch(b) : b;
    if (!o1 || !o2) return 0;
    const r1 = normHue(o1.H) * (Math.PI / 180), r2h = normHue(o2.H) * (Math.PI / 180);
    const dL = (o1.L || 0) - (o2.L || 0);
    const dA = (o1.C || 0) * Math.cos(r1) - (o2.C || 0) * Math.cos(r2h);
    const dB = (o1.C || 0) * Math.sin(r1) - (o2.C || 0) * Math.sin(r2h);
    return r4(Math.sqrt(dL * dL + dA * dA + dB * dB));
  }

  // Penalize muddy yellow/olive, drab brown, toxic grass-green, Christmas red-green clash & blue+dirty-yellow
  function evaluateUglyColorPenalty(L, C, H, groundH) {
    const h = normHue(H), lc = clampNum(L, 0, 1, 0.5), cc = clampNum(C, 0, 0.4, 0);
    if (cc < 0.025) return 0;
    let pen = 0;
    if (h >= 78 && h <= 126) pen += h >= 86 ? 2.4 : (lc < 0.76 ? 1.8 : 0.9);
    if (h >= 44 && h <= 92 && lc < 0.68 && cc > 0.04) pen += (0.68 - lc) * 6.5;
    if (h >= 120 && h <= 152 && (cc > 0.145 || h < 146)) pen += 1.9 + Math.max(0, cc - 0.145) * 12;
    if (Number.isFinite(groundH)) {
      const gh = normHue(groundH);
      const isR = (x) => x >= 342 || x <= 34;
      const isG = (x) => x >= 115 && x <= 168;
      if ((isR(h) && isG(gh)) || (isG(h) && isR(gh))) pen += 4.2;
      if (gh >= 205 && gh <= 285 && h >= 72 && h <= 132) pen += 3.6;
      if (gh >= 195 && gh <= 275 && h >= 135 && h <= 200) pen += 2.2;
      if (h >= 205 && h <= 285 && gh >= 78 && gh <= 128 && lc < 0.64) pen += 1.2;
    }
    return r4(pen);
  }

  const _isR = (h) => h >= 342 || h <= 34, _isG = (h) => h >= 115 && h <= 168;
  const _isBl = (h) => h >= 205 && h <= 285, _isDy = (h) => h >= 72 && h <= 132;
  const _isCoolB = (h) => h >= 195 && h <= 275;
  const _cineBlueB = (h) => ((h >= 42 && h <= 76) || h >= 332 || h <= 24 ? 1.45 : (h >= 282 && h <= 315 ? 0.95 : 0));
  const isGlowPairBad = (a, b) => (_isR(a) && _isG(b)) || (_isG(a) && _isR(b)) || (_isBl(a) && _isDy(b)) || (_isBl(b) && _isDy(a));
  function solveGlowStop(H, tL, tC, gOk, gHRef, minDe, hero) {
    const fx = fixDislikedOklch(tL, tC, H, { strict: true }), h = fx.H, br = gOk.L > 0.65;
    const lLo = hero ? (br ? 0.56 : 0.68) : (br ? 0.62 : 0.70), lHi = br ? 0.84 : 0.83;
    const cLim = hero ? (br ? 0.256 : 0.222) : 0.198, aimL = hero && br ? 0.63 : tL;
    let best = null, bestS = -1e9;
    for (let k = 0; k <= 12; k++) {
      const cL = lLo + (lHi - lLo) * (k / 12), mc = maxSrgbC(cL, h);
      const rgb = oklchToRgb(cL, Math.min(mc, hero && br ? cLim : tC), h), ok = srgbToOklch(rgb);
      const dE = oklabDeltaE(ok, gOk), ugly = evaluateUglyColorPenalty(ok.L, ok.C, ok.H, gHRef);
      const sc = Math.min(ok.C, cLim) * 3.8 - Math.abs(ok.L - aimL) * (dE >= minDe ? 0.5 : 0.12) - ugly * 6.5 + (dE >= minDe ? Math.min(dE, 0.56) * 0.8 : -(minDe - dE) * 38);
      if (sc > bestS) { bestS = sc; best = { rgb, ok, dE, ugly }; }
    }
    return best;
  }
  function pickGlowWing(cands, used, gOk, gHRef, tL, tC, aimRef, aimGap, h0) {
    const coolB = gHRef !== null && _isCoolB(gHRef);
    let best = null, bestS = -1e9;
    for (let i = 0; i < cands.length; i++) {
      const c = solveGlowStop(cands[i], tL, tC, gOk, gHRef, 0.18, false), h = c.ok.H;
      let sc = Math.min(0.20, c.ok.C) * 2.6 - c.ugly * 14, minG = 360;
      if (coolB && used.length >= 2) sc += _cineBlueB(h) * 0.9;
      for (let j = 0; j < used.length; j++) {
        const uh = used[j].ok.H, g = hueDistance(h, uh);
        if (g < minG) minG = g;
        if (isGlowPairBad(h, uh)) sc -= 20;
      }
      if (minG < 28) sc -= 10 + (28 - minG) * 0.8;
      sc += 1.8 * Math.exp(-Math.pow((hueDistance(h, aimRef) - aimGap) / 30, 2));
      if (used.length >= 3 && Math.max(hueDistance(h0, used[1].ok.H), hueDistance(h0, h), hueDistance(used[1].ok.H, h)) >= 62) sc += 1.4;
      if (sc > bestS) { bestS = sc; best = c; }
    }
    return best;
  }
  function solveGlowHero(gH, gOk, gRef, faList) {
    const gCh = gRef !== null, wG = Math.cos((gH - 42) * (Math.PI / 180)), coolB = gCh && _isCoolB(gH);
    for (let i = 0; i < faList.length; i++) {
      const f = faList[i], ok = f?.oklch || (f?.rgb ? srgbToOklch(f.rgb) : null);
      if (!ok || ok.C < 0.055 || (Number.isFinite(f.areaRatio) && f.areaRatio < 0.006)) continue;
      if (coolB && ok.H >= 135 && ok.H <= 215) continue;
      if ((gCh && hueDistance(ok.H, gH) < 45) || evaluateUglyColorPenalty(ok.L, ok.C, ok.H, gRef) >= 0.5) continue;
      const c = solveGlowStop(ok.H, 0.77, 0.21, gOk, gRef, 0.24, true);
      if ((!gCh || hueDistance(c.ok.H, gH) >= 45) && c.dE >= 0.24 && c.ugly < 0.45) return { g0: c, mode: 'figure-accent', tpl: 'figure' };
    }
    let best = null, bestS = -1e9, tpl = 'split-comp';
    for (let off = 60; off <= 300; off += 15) {
      const c = solveGlowStop(normHue(gH + off), 0.77, 0.214, gOk, gRef, 0.28, true), dH = hueDistance(c.ok.H, gH), w0 = Math.cos((c.ok.H - 42) * (Math.PI / 180));
      let sc = 2.4 * Math.exp(-Math.pow((dH - 142) / 54, 2)) + Math.min(0.55, c.dE) * 2.8 + Math.min(0.22, c.ok.C) * 3.0 - c.ugly * 16 + (wG * w0 < 0 ? 2.2 * Math.min(1, Math.abs(w0 - wG) * 0.75) : -0.5) + (coolB ? _cineBlueB(c.ok.H) : 0);
      if (dH < 55) sc -= 25 + (55 - dH) * 0.5;
      if (c.dE < 0.28) sc -= 35 + (0.28 - c.dE) * 90;
      if (sc > bestS) { bestS = sc; best = c; tpl = dH >= 142 ? 'split-comp' : dH >= 112 ? 'warm-cool' : dH >= 85 ? 'jewel-triad' : 'dispersion'; }
    }
    return { g0: best, mode: 'template-breakout', tpl };
  }

  function rgbToHex(rgb) {
    const a = parseRgb(rgb, [154, 161, 173]);
    return '#' + [0, 1, 2].map((i) => clampNum(Math.round(a[i]), 0, 255, 0).toString(16).padStart(2, '0')).join('');
  }

  function rgbTuple(rgb) {
    return `${rgb[0]},${rgb[1]},${rgb[2]}`;
  }

  function rgbCss(rgb) {
    return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  }

  function mixRgb(a, b, t) {
    const k = clampNum(t, 0, 1, 0);
    return [
      Math.round(a[0] * (1 - k) + b[0] * k),
      Math.round(a[1] * (1 - k) + b[1] * k),
      Math.round(a[2] * (1 - k) + b[2] * k),
    ];
  }

  function contrastRatioFromLuma(l1, l2) {
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  // Authoritative APCA-W3 (0.0.98G-4g) shared by optics-color, optics-vision & optics-dna (0 circular deps)
  const apcaCh = (v) => { const c = clampNum(v, 0, 255, 0), i = c | 0; return i === c ? APCA_LUT[i] : Math.pow(c / 255, 2.4); };
  function apcaY(rgb) {
    const y = 0.2126729 * apcaCh(rgb[0]) + 0.7151522 * apcaCh(rgb[1]) + 0.0721750 * apcaCh(rgb[2]);
    return y <= 0 ? Math.pow(0.022, 1.414) : (y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414));
  }
  function apcaRaw(txt, bg) {
    const tY = apcaY(txt), bY = apcaY(bg);
    if (Math.abs(bY - tY) < 0.0005) return 0;
    if (bY > tY) { const s = (Math.pow(bY, 0.56) - Math.pow(tY, 0.57)) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
    const s = (Math.pow(bY, 0.65) - Math.pow(tY, 0.62)) * 1.14;
    return s > -0.1 ? 0 : (s + 0.027) * 100;
  }
  function computeApcaLc(txtRgb, bgRgb) {
    return r2(apcaRaw(parseRgb(txtRgb, [236, 236, 239]), parseRgb(bgRgb, [11, 11, 14])));
  }
  function solveApcaSafeReaderAlpha(panelRgb, bgRgb, textRgb, targetLc) {
    const goal = clampNum(targetLc !== undefined ? targetLc : 85, 15, 105, 85);
    const panel = parseRgb(panelRgb, [14, 14, 18]), bg = parseRgb(bgRgb, [128, 128, 128]), txt = parseRgb(textRgb, [236, 236, 239]);
    const pLc = apcaRaw(txt, panel), wantPos = pLc >= 0, enforceSign = Math.abs(pLc) >= 12, blend = [0, 0, 0];
    const ok = (a) => {
      const iv = 1 - a;
      blend[0] = panel[0] * a + bg[0] * iv; blend[1] = panel[1] * a + bg[1] * iv; blend[2] = panel[2] * a + bg[2] * iv;
      const lc = apcaRaw(txt, blend);
      return (!enforceSign || (wantPos ? lc >= 0 : lc <= 0)) && Math.abs(lc) >= goal;
    };
    let lo = 0.06, hi = 0.98;
    if (ok(lo)) return lo;
    if (!ok(hi)) return hi;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) * 0.5; if (ok(mid)) hi = mid; else lo = mid; }
    return r4(hi);
  }

  function computeEffectiveContrast(wallLuma, readerAlpha, blurPx, themeProf) {
    const fgLuma = relativeLuminance(themeProf.fgRgb);
    const scrimLuma = relativeLuminance(themeProf.scrimRgb);
    const blurRelief = clampNum(blurPx / 24, 0, 1, 0) * 0.032;
    const effAlpha = clampNum(readerAlpha + blurRelief * (1 - readerAlpha), 0, 0.99, 0.88);
    const blended = scrimLuma * effAlpha + wallLuma * (1 - effAlpha);
    return contrastRatioFromLuma(fgLuma, blended);
  }

  function solveMinSafeReaderAlpha(wallLuma, blurPx, themeProf, targetRatio, apcaTargetLc) {
    const goal = Number.isFinite(targetRatio) ? targetRatio : 7.0;
    const scalarLuma = Array.isArray(wallLuma) ? relativeLuminance(wallLuma) : clampNum(wallLuma, 0, 1, 0.5);
    let lo = 0.06;
    let hi = 0.98;
    let wcagAlpha;
    if (computeEffectiveContrast(scalarLuma, lo, blurPx, themeProf) >= goal) {
      wcagAlpha = lo;
    } else if (computeEffectiveContrast(scalarLuma, hi, blurPx, themeProf) < goal) {
      wcagAlpha = hi;
    } else {
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) * 0.5;
        if (computeEffectiveContrast(scalarLuma, mid, blurPx, themeProf) >= goal) hi = mid;
        else lo = mid;
      }
      wcagAlpha = hi;
    }

    // APCA-W3 感知对比度地板双轨校验（默认主阅读区 |Lc| >= 85）
    const apcaGoal = apcaTargetLc === 0 ? 0 : clampNum(apcaTargetLc !== undefined ? apcaTargetLc : 85, 0, 105, 85);
    if (apcaGoal <= 0 || !themeProf || !themeProf.scrimRgb || !themeProf.fgRgb) {
      return wcagAlpha;
    }
    const wallRgb = Array.isArray(wallLuma)
      ? wallLuma
      : (() => {
          const g = linearToSrgb255(scalarLuma);
          return [g, g, g];
        })();
    const rawApcaAlpha = solveApcaSafeReaderAlpha(themeProf.scrimRgb, wallRgb, themeProf.fgRgb, apcaGoal);
    const blurRelief = clampNum(blurPx / 24, 0, 1, 0) * 0.032;
    const apcaAlpha = blurRelief > 0
      ? clampNum((rawApcaAlpha - blurRelief) / (1 - blurRelief), 0.06, 0.98, rawApcaAlpha)
      : rawApcaAlpha;
    return clampNum(Math.max(wcagAlpha, apcaAlpha), 0.06, 0.98, wcagAlpha);
  }

  // 对表面 RGB 执行 APCA 地板微调（保持原有色相，只微收敛明度以守住 |Lc| >= targetLc）
  function enforceSurfaceApcaFloor(surfaceRgb, fgRgb, isLight, targetLc) {
    let cur = surfaceRgb.slice();
    const anchor = isLight ? [252, 253, 255] : [8, 8, 11];
    for (let step = 0; step < 5; step++) {
      if (Math.abs(computeApcaLc(fgRgb, cur)) >= targetLc) break;
      cur = mixRgb(cur, anchor, 0.28);
    }
    return cur;
  }

  // Derive 5-level OKLCH cohesive surface ladder (L0..L4), smoked-glass atmosphere tokens,
  // neutral code surface (C<=0.008), 1px rim & shadows
  function deriveCohesiveSurfaceTokens(swatchRgb, themeProf, surfaceCohesion) {
    const cohesion = clampNum(surfaceCohesion, 0, 1, 0.75);
    const isLight = Boolean(themeProf && themeProf.isLight);
    const isWarm = Boolean(themeProf && (themeProf.isWarm || themeProf.key === 'warm-dark' || themeProf.key === 'alabaster-light'));
    const fgRgb = (themeProf && themeProf.fgRgb) || (isLight ? [15, 23, 42] : [236, 236, 239]);
    const ok = rgbToOklch(swatchRgb || (themeProf && themeProf.accentRgb) || [91, 137, 214]);
    const hasHue = ok.C >= 0.01;
    const hue = hasHue ? ok.H : (isWarm ? 58 : 252);

    const rawC = hasHue ? Math.min(0.032, Math.max(0.012, ok.C * 0.24)) : (isWarm ? 0.009 : 0.007);
    const effC = Math.min(0.032, rawC * cohesion);
    const codeC = Math.min(0.008, effC * 0.32);

    if (!isLight) {
      const baseScrim = (themeProf && themeProf.scrimRgb) || (isWarm ? [20, 20, 19] : [11, 11, 14]);
      const baseSide = (themeProf && themeProf.sidebarRgb) || (isWarm ? [16, 16, 15] : [9, 9, 11]);
      // 暗场烟熏玻璃基底色：放宽壁纸氛围色温渗透（L=0.165..0.195, effC=0.022..0.046），告别死炭黑
      const rawGlassC = hasHue
        ? clampNum(0.022 + Math.min(1, ok.C / 0.18) * 0.024, 0.022, 0.046, 0.032)
        : (isWarm ? 0.025 : 0.022);
      const glassC = clampNum(0.022 + (rawGlassC - 0.022) * Math.max(0.35, cohesion), 0.022, 0.046, 0.032);
      const glassL = clampNum((isWarm ? 0.184 : 0.176) + (ok.L - 0.45) * 0.024, 0.165, 0.195, 0.180);
      const glassRgb = oklchToRgb(glassL, glassC, hue);
      const glassCss = `${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}`;
      const glassRimTone = mixRgb([255, 255, 255], oklchToRgb(0.93, Math.min(0.026, glassC * 0.56), hue), 0.45);
      const glassRimCss = `rgba(${rgbTuple(glassRimTone)},0.095)`;
      const glassBorderCss = `rgba(${rgbTuple(glassRimTone)},0.085)`;

      const l0Raw = oklchToRgb(isWarm ? 0.172 : 0.156, effC * 0.88, hue);
      const l1Raw = oklchToRgb(isWarm ? 0.190 : 0.174, effC * 0.94, hue);
      const l2Raw = oklchToRgb(isWarm ? 0.220 : 0.206, effC, hue);
      const l3Raw = oklchToRgb(isWarm ? 0.248 : 0.234, effC, hue);
      const l4Raw = oklchToRgb(isWarm ? 0.280 : 0.266, effC * 0.94, hue);
      const l0 = enforceSurfaceApcaFloor(mixRgb(baseScrim, l0Raw, cohesion), fgRgb, false, 85);
      const l1 = enforceSurfaceApcaFloor(mixRgb(baseSide, l1Raw, cohesion), fgRgb, false, 82);
      const l2 = mixRgb(isWarm ? [27, 26, 24] : [19, 20, 24], l2Raw, cohesion);
      const l3 = mixRgb(isWarm ? [33, 31, 29] : [24, 25, 31], l3Raw, cohesion);
      const l4 = mixRgb(isWarm ? [41, 38, 35] : [31, 33, 41], l4Raw, cohesion);
      const codeRgb = oklchToRgb(isWarm ? 0.156 : 0.144, codeC, hue);
      const codeHeadRgb = oklchToRgb(isWarm ? 0.190 : 0.178, codeC, hue);
      const rimTone = oklchToRgb(0.90, Math.min(0.028, effC * 1.1), hue);
      const lc0 = computeApcaLc(fgRgb, l0);
      const lc1 = computeApcaLc(fgRgb, l1);
      const lcCode = computeApcaLc(fgRgb, codeRgb);
      const minAbsLc = Number(Math.min(Math.abs(lc0), Math.abs(lc1), Math.abs(lcCode)).toFixed(2));
      return {
        l0, l1, l2, l3, l4,
        codeRgb,
        codeHeadRgb,
        glassRgb,
        glassCss,
        glassRimCss,
        glassBorderCss,
        border: `rgba(${rgbTuple(rimTone)},0.11)`,
        borderStrong: `rgba(${rgbTuple(rimTone)},0.16)`,
        divider: `rgba(${rgbTuple(rimTone)},0.14)`,
        rimTop: `rgba(${rgbTuple(rimTone)},0.10)`,
        shadow: '0 2px 10px -4px rgba(0,0,0,0.30)',
        islandShadow: '0 14px 36px -14px rgba(0,0,0,0.42)',
        apcaLc: lc0,
        apcaDiagnostics: {
          l0: lc0,
          l1: lc1,
          code: lcCode,
          minAbsLc,
          meetsReaderFloor: Math.abs(lc0) >= 85,
          meetsAuxFloor: minAbsLc >= 62,
        },
      };
    }

    // Light mode: B3 Fluent Mica & Spicetify Bloom tinted paper gallery (L=0.935..0.968, C=0.026..0.052 when chromatic)
    const isChromatic = ok.C >= 0.028;
    const effCLight = isChromatic
      ? clampNum(Math.min(0.042, Math.max(0.022, ok.C * 0.24)) * cohesion, 0.014, 0.042, 0.026)
      : Math.min(0.014, effC * 0.65);
    const codeCLight = Math.min(0.008, effCLight * 0.30);
    const rawGlassCLight = isChromatic
      ? clampNum(0.026 + Math.min(1, ok.C / 0.18) * 0.026, 0.026, 0.052, 0.036)
      : (isWarm ? 0.012 : 0.008);
    const glassCLight = isChromatic
      ? clampNum(0.026 + (rawGlassCLight - 0.026) * Math.max(0.35, cohesion), 0.026, 0.052, 0.036)
      : rawGlassCLight;
    const glassLLight = clampNum((isWarm ? 0.948 : 0.954) + (ok.L - 0.50) * 0.024, 0.935, 0.968, 0.952);
    const glassRgb = oklchToRgb(glassLLight, glassCLight, hue);
    const glassCss = `${glassRgb[0]}, ${glassRgb[1]}, ${glassRgb[2]}`;
    const glassRimCss = 'rgba(255,255,255,0.52)';
    const glassInkTone = oklchToRgb(0.22, Math.min(0.024, glassCLight * 0.65), hue);
    const glassBorderCss = `rgba(${rgbTuple(glassInkTone)},0.09)`;

    const baseScrimL = (themeProf && themeProf.scrimRgb) || (isWarm ? [246, 244, 238] : [244, 247, 251]);
    const baseSideL = (themeProf && themeProf.sidebarRgb) || (isWarm ? [235, 230, 220] : [232, 238, 246]);
    const l0 = enforceSurfaceApcaFloor(mixRgb(baseScrimL, oklchToRgb(isWarm ? 0.950 : 0.956, effCLight * 0.88, hue), cohesion), fgRgb, true, 85);
    const l1 = enforceSurfaceApcaFloor(mixRgb(baseSideL, oklchToRgb(isWarm ? 0.936 : 0.944, effCLight * 0.94, hue), cohesion), fgRgb, true, 82);
    const l2 = mixRgb(glassRgb, oklchToRgb(0.972, effCLight * 0.65, hue), cohesion);
    const l3 = mixRgb(glassRgb, oklchToRgb(0.980, effCLight * 0.50, hue), cohesion);
    const l4 = mixRgb(glassRgb, oklchToRgb(0.988, effCLight * 0.36, hue), cohesion);
    const codeRgb = oklchToRgb(0.954, codeCLight, hue);
    const codeHeadRgb = oklchToRgb(0.928, codeCLight, hue);
    const inkTone = oklchToRgb(0.24, Math.min(0.024, effCLight * 1.1), hue);
    const lc0 = computeApcaLc(fgRgb, l0);
    const lc1 = computeApcaLc(fgRgb, l1);
    const lcCode = computeApcaLc(fgRgb, codeRgb);
    const minAbsLc = Number(Math.min(Math.abs(lc0), Math.abs(lc1), Math.abs(lcCode)).toFixed(2));
    return {
      l0, l1, l2, l3, l4,
      codeRgb,
      codeHeadRgb,
      glassRgb,
      glassCss,
      glassRimCss,
      glassBorderCss,
      border: `rgba(${rgbTuple(inkTone)},0.11)`,
      borderStrong: `rgba(${rgbTuple(inkTone)},0.16)`,
      divider: `rgba(${rgbTuple(inkTone)},0.13)`,
      rimTop: 'rgba(255,255,255,0.85)',
      shadow: '0 2px 8px -2px rgba(15,23,42,0.08)',
      islandShadow: '0 10px 28px -12px rgba(15,23,42,0.14)',
      apcaLc: lc0,
      apcaDiagnostics: {
        l0: lc0,
        l1: lc1,
        code: lcCode,
        minAbsLc,
        meetsReaderFloor: Math.abs(lc0) >= 85,
        meetsAuxFloor: minAbsLc >= 62,
      },
    };
  }

  // Shared 24-bin (15 deg/bin) circular peak detector for top2HueCoverage & activeHueCount
  function computeHueDistributionStats(hueBins24, totalWeight) {
    if (!hueBins24 || totalWeight <= 1e-6) return { top2HueCoverage: 0, activeHueCount: 0 };
    const rem = new Float64Array(24);
    for (let i = 0; i < 24; i++) rem[i] = hueBins24[i] / totalWeight;
    const peaks = [];
    for (let p = 0; p < 8; p++) {
      let best = -1, bestV = 0;
      for (let i = 0; i < 24; i++) {
        if (rem[i] > bestV) { bestV = rem[i]; best = i; }
      }
      if (best < 0 || bestV < 0.015) break;
      const prev = (best + 23) % 24, next = (best + 1) % 24;
      const w = rem[best] + rem[prev] + rem[next];
      rem[best] = rem[prev] = rem[next] = 0;
      peaks.push(w);
    }
    peaks.sort((a, b) => b - a);
    let activeHueCount = 0;
    for (let i = 0; i < peaks.length; i++) if (peaks[i] >= 0.08) activeHueCount += 1;
    const top2 = clampNum((peaks[0] || 0) + (peaks[1] || 0), 0, 1, 0);
    return { top2HueCoverage: r4(top2), activeHueCount };
  }

  function computeSwatchCircularStats(oks) {
    const bins = new Float64Array(24);
    let cosS = 0, sinS = 0, wS = 0, cSum = 0, maxC = 0;
    for (let i = 0; i < oks.length; i++) {
      const o = oks[i];
      cSum += o.C;
      if (o.C > maxC) maxC = o.C;
      if (o.C >= 0.025) {
        const rad = (normHue(o.H) * Math.PI) / 180;
        cosS += o.C * Math.cos(rad);
        sinS += o.C * Math.sin(rad);
        wS += o.C;
        bins[Math.min(23, (normHue(o.H) / 15) | 0)] += o.C;
      }
    }
    const n = Math.max(1, oks.length);
    const meanChroma = cSum / n;
    const hueConcentration = wS > 1e-6 ? clampNum(Math.hypot(cosS, sinS) / wS, 0, 1, 0) : 0;
    const dist = computeHueDistributionStats(bins, wS);
    return {
      meanChroma: r4(meanChroma),
      p95Chroma: r4(maxC),
      hueConcentration: r4(hueConcentration),
      top2HueCoverage: dist.top2HueCoverage,
      activeHueCount: dist.activeHueCount,
    };
  }

  // 5-persona optical taxonomy classifier:
  // 1) achromatic-silver  2) muted-pastel  3) monochrome-jewel  4) duotone-contrast  5) polychrome-prism
  function classifyWallpaperPersona(dna, isLight, isMono) {
    if (isMono === true) return 'achromatic-silver';
    const d = dna && typeof dna === 'object' ? dna : {};
    const cp = d.chromaProfile && typeof d.chromaProfile === 'object' ? d.chromaProfile : d;
    if (typeof d.persona === 'string' && PRISM_PERSONA_SET.has(d.persona) && isMono !== false) return d.persona;
    let swStats = null;
    if (Array.isArray(d.swatches) && d.swatches.length && (!Number.isFinite(Number(cp.hueConcentration)) || !Number.isFinite(Number(cp.meanChroma)))) {
      const oks = [];
      for (let i = 0; i < d.swatches.length; i++) {
        const s = d.swatches[i];
        const rgb = s && s.rgb ? s.rgb : (Array.isArray(s) ? s : null);
        if (rgb) oks.push(srgbToOklch(rgb));
      }
      if (oks.length) swStats = computeSwatchCircularStats(oks);
    }
    const meanC = Number.isFinite(Number(cp.meanChroma))
      ? Number(cp.meanChroma)
      : (Number.isFinite(Number(cp.effectiveChroma)) ? Number(cp.effectiveChroma) : (swStats ? swStats.meanChroma : 0.08));
    const p95C = Number.isFinite(Number(cp.p95Chroma))
      ? Number(cp.p95Chroma)
      : (Number.isFinite(Number(cp.maxChroma)) ? Number(cp.maxChroma) : (swStats ? swStats.p95Chroma : meanC));
    const hueR = Number.isFinite(Number(cp.hueConcentration))
      ? Number(cp.hueConcentration)
      : (swStats ? swStats.hueConcentration : 0.5);
    const top2 = Number.isFinite(Number(cp.top2HueCoverage))
      ? Number(cp.top2HueCoverage)
      : (swStats ? swStats.top2HueCoverage : 0.6);
    const actH = Number.isFinite(Number(cp.activeHueCount))
      ? Number(cp.activeHueCount)
      : (swStats ? swStats.activeHueCount : 3);

    // 1. Achromatic B&W / ink minimalism (protect dark-neon with high p95Chroma >= 0.085 from false silver)
    if ((p95C < 0.035 && meanC < 0.045) || (meanC < 0.028 && p95C < 0.085)) return 'achromatic-silver';
    // 2. Muted Morandi / soft pastel low-chroma
    if (meanC < 0.075 && p95C < 0.115) return 'muted-pastel';
    // 3. Predominantly single-hue jewel (R_bar >= 0.72 or single active hue peak)
    if (hueR >= 0.72 || actH <= 1) return 'monochrome-jewel';
    // 4. Clear bimodal / cool-warm duotone
    if (actH === 2 || top2 >= 0.74) return 'duotone-contrast';
    // 5. High-saturation multi-color artwork
    return 'polychrome-prism';
  }

  function resolveDualPaletteTokens(rawOrSeed, isLight) {
    const light = Boolean(isLight);
    let raw = rawOrSeed;
    if (Array.isArray(rawOrSeed)) {
      const ok = srgbToOklch(rawOrSeed);
      raw = { effectiveChroma: ok.C, meanChroma: ok.C, p95Chroma: ok.C, isMonochrome: ok.C < 0.028, vibrantSeed: rawOrSeed, mutedSeed: rawOrSeed };
    } else if (!raw || typeof raw !== 'object') {
      raw = { effectiveChroma: 0.01, meanChroma: 0.01, p95Chroma: 0.01, isMonochrome: true, vibrantSeed: [154, 161, 173], mutedSeed: [26, 29, 36] };
    }
    const effC = clampNum(raw.effectiveChroma !== undefined ? raw.effectiveChroma : raw.meanChroma, 0, 0.4, 0);
    const persona = typeof raw.persona === 'string' && PRISM_PERSONA_SET.has(raw.persona)
      ? raw.persona
      : classifyWallpaperPersona(raw, light, raw.isMonochrome === true ? true : undefined);
    const isMono = persona === 'achromatic-silver', isMuted = persona === 'muted-pastel';
    const fmt = (vRgb, mRgb, sRgb, mono, tone) => {
      const vT = rgbTuple(vRgb), mT = rgbTuple(mRgb), sT = rgbTuple(sRgb);
      return {
        isMonochrome: mono, persona, effectiveChroma: r4(effC), vibrantRgb: vRgb, vibrantTuple: vT, vibrantHex: rgbToHex(vRgb),
        vibrantSoft: `rgba(${vT},${light ? (mono ? '0.10' : '0.11') : (mono ? '0.13' : '0.16')})`,
        vibrantBorder: `rgba(${vT},${light ? (mono ? '0.22' : '0.28') : (mono ? '0.30' : '0.38')})`,
        mutedRgb: mRgb, mutedTuple: mT, mutedHex: rgbToHex(mRgb), surfaceTintRgb: sRgb, surfaceTintTuple: sT,
        surfacePaperBg: light ? `rgba(${sT},${mono ? '0.58' : '0.56'})` : `rgba(${sT},${mono ? '0.78' : '0.76'})`,
        surfaceBorder: mono ? (light ? `rgba(${vT},0.14)` : 'rgba(212,216,224,0.14)') : `rgba(${vT},${light ? '0.16' : '0.22'})`,
        refractColor: mono ? (light ? `rgba(${vT},0.22)` : 'rgba(212,216,224,0.24)') : `rgba(${vT},${light ? '0.22' : '0.32'})`,
        lightTone: tone,
      };
    };
    if (isMono) {
      return fmt(light ? [108, 118, 132] : [216, 222, 232], light ? [248, 249, 251] : [27, 30, 36], light ? [249, 250, 252] : [24, 26, 32], true, light ? 98 : 16);
    }
    const vOk = srgbToOklch(raw.vibrantSeed || [154, 161, 173]), mOk = srgbToOklch(raw.mutedSeed || raw.vibrantSeed || [154, 161, 173]);
    const rawVHue = vOk.C >= 0.015 ? vOk.H : (mOk.C >= 0.015 ? mOk.H : 220), mHue = mOk.C >= 0.015 ? mOk.H : rawVHue;
    const tVL = isMuted
      ? (light ? clampNum(0.54 + (vOk.L - 0.45) * 0.14, 0.52, 0.62, 0.57) : clampNum(0.73 + (vOk.L - 0.45) * 0.12, 0.70, 0.79, 0.75))
      : (light ? clampNum(0.56 + (vOk.L - 0.40) * 0.16, 0.54, 0.64, 0.59) : clampNum(0.71 + (vOk.L - 0.45) * 0.14, 0.68, 0.78, 0.73));
    const tVC = isMuted
      ? (light ? clampNum(vOk.C * 1.25, 0.075, 0.125, 0.098) : clampNum(vOk.C * 1.38, 0.105, 0.148, 0.128))
      : (light ? clampNum(vOk.C * 0.96, 0.130, 0.190, 0.160) : clampNum(vOk.C * 1.06, 0.140, 0.192, 0.168));
    const fxV = fixDislikedOklch(tVL, tVC, rawVHue, { light });
    const vRgb = oklchToRgbGamutSafe(fxV.L, fxV.C, fxV.H);
    const mC = light ? clampNum(0.024 + Math.min(1, mOk.C / 0.18) * 0.024, 0.024, 0.048, 0.034) : Math.min(0.045, clampNum(mOk.C * 0.28, 0.018, 0.045, 0.030));
    const mL = light ? clampNum(0.950 + (mOk.L - 0.50) * 0.024, 0.935, 0.965, 0.952) : clampNum(0.182 + (mOk.L - 0.45) * 0.026, 0.168, 0.212, 0.186);
    const mRgb = oklchToRgbGamutSafe(mL, mC, mHue);
    const sRgb = oklchToRgbGamutSafe(
      light ? clampNum(mL + 0.004, 0.938, 0.952, 0.948) : clampNum(mL - 0.008, 0.160, 0.200, 0.178),
      light ? clampNum(mC * 0.94, 0.027, 0.048, 0.032) : Math.min(0.045, mC * 0.95),
      mHue
    );
    return fmt(vRgb, mRgb, sRgb, false, srgbToOklch(sRgb).tone);
  }

  // Map primary RGB + average chroma into the 8 canonical toneKey names
  function classifyToneKey(rgb, meanChroma) {
    const ok = rgbToOklch(rgb || [91, 137, 214]);
    if (ok.C < 0.042 && (meanChroma === undefined || meanChroma < 0.036)) return 'silver';
    const h = ((ok.H % 360) + 360) % 360;
    if (h >= 12 && h < 42) return 'crimson';
    if (h >= 42 && h < 110) return 'amber';
    if (h >= 110 && h < 178) return 'emerald';
    if (h >= 178 && h < 228) return 'cyan';
    if (h >= 228 && h < 278) return 'cobalt';
    if (h >= 278 && h < 328) return 'violet';
    return 'rose';
  }

  // Calibrate site-wide brand accent tokens in OKLCH space locked to sp0 + 5-persona + MCU DislikeAnalyzer:
  // - achromatic-silver: serene titanium silver (dark) or cool graphite (light), strictly zero cyan
  // - muted-pastel: faithful wallpaper hue with calm Morandi chroma (never overrides hue to 234 deg blue)
  // - chromatic personas: locked to sp0 hue with DislikeAnalyzer anti-mud guardrail & WCAG >= 4.5
  function deriveBrandAccentTokens(rgb, isLight, archOrOpts) {
    const light = Boolean(isLight);
    const input = Array.isArray(rgb) && rgb.length >= 3 ? rgb : [91, 137, 214];
    const opts = archOrOpts && typeof archOrOpts === 'object' ? archOrOpts : null;
    const archetype = opts ? opts.archetype : (typeof archOrOpts === 'string' ? archOrOpts : '');
    const sp0Ok = opts && Array.isArray(opts.sp0Rgb) && opts.sp0Rgb.length >= 3 ? srgbToOklch(opts.sp0Rgb) : null;
    const ok = srgbToOklch(input);
    const persona = opts && typeof opts.persona === 'string' && PRISM_PERSONA_SET.has(opts.persona)
      ? opts.persona
      : (ok.C < 0.028 ? 'achromatic-silver' : (ok.C < 0.075 ? 'muted-pastel' : 'monochrome-jewel'));
    const isAch = persona === 'achromatic-silver' || (ok.C < 0.028 && (!sp0Ok || sp0Ok.C < 0.028));
    const isMuted = !isAch && persona === 'muted-pastel';
    const minimal = isAch || archetype === 'minimal-editorial';
    const rawHue = sp0Ok && sp0Ok.C >= 0.015 ? sp0Ok.H : (ok.C >= 0.012 ? ok.H : 240);

    let outRgb;
    let actualOk;
    if (isAch) {
      const warmSilver = ok.C >= 0.008 && ok.H >= 25 && ok.H <= 85;
      const mH = warmSilver ? 62 : 228;
      const mL = light ? 0.42 : 0.80;
      const mC = light ? 0.016 : 0.024;
      outRgb = oklchToRgbGamutSafe(mL, mC, mH);
      actualOk = rgbToOklch(outRgb);
    } else if (archetype === 'minimal-editorial' && !sp0Ok) {
      outRgb = oklchToRgbGamutSafe(light ? 0.46 : 0.72, light ? 0.068 : 0.016, light ? 234 : rawHue);
      actualOk = rgbToOklch(outRgb);
    } else {
      const lMin = light ? 0.46 : (isMuted ? 0.69 : 0.67);
      const lMax = light ? 0.55 : (isMuted ? 0.78 : 0.78);
      const cMin = isMuted ? (light ? 0.072 : 0.108) : (light ? 0.115 : 0.138);
      const cMax = isMuted ? (light ? 0.122 : 0.156) : (light ? 0.185 : 0.194);
      let workL = clampNum(lMin + (ok.L - 0.30) * 0.16, lMin, lMax, (lMin + lMax) * 0.5);
      let workC = clampNum(cMin + Math.min(1, ok.C / (isMuted ? 0.10 : 0.20)) * (cMax - cMin), cMin, cMax, (cMin + cMax) * 0.5);
      const fixed = fixDislikedOklch(workL, workC, rawHue, { light });
      workL = clampNum(fixed.L, lMin, lMax, workL);
      workC = clampNum(fixed.C, cMin, cMax, workC);
      const targetH = fixed.H;
      outRgb = oklchToRgbGamutSafe(workL, workC, targetH);
      actualOk = rgbToOklch(outRgb);
      for (let iter = 0; iter < 8; iter++) {
        let changed = false;
        if (actualOk.L < lMin) { workL = Math.min(0.95, workL + (lMin - actualOk.L) * 0.85 + 0.004); changed = true; }
        else if (actualOk.L > lMax) { workL = Math.max(0.20, workL - (actualOk.L - lMax) * 0.85 - 0.004); changed = true; }
        if (actualOk.C > cMax) { workC = Math.max(cMin, workC - (actualOk.C - cMax) * 0.85 - 0.003); changed = true; }
        else if (actualOk.C < cMin) { workC = Math.min(0.26, workC + (cMin - actualOk.C) * 0.85 + 0.003); changed = true; }
        if (!changed) break;
        outRgb = oklchToRgbGamutSafe(workL, workC, targetH);
        actualOk = rgbToOklch(outRgb);
      }
    }

    const hex = rgbToHex(outRgb);
    const luma = relativeLuminance(outRgb);
    const cDark = contrastRatioFromLuma(luma, 0.008);
    const cWhite = contrastRatioFromLuma(luma, 1.0);
    const fg = cDark >= cWhite ? '#0e1015' : '#ffffff';
    return {
      rgb: outRgb,
      hex,
      fg,
      oklch: actualOk,
      soft: `rgba(${rgbTuple(outRgb)},${light ? '0.12' : '0.16'})`,
      border: `rgba(${rgbTuple(outRgb)},${light ? '0.32' : '0.36'})`,
      isMinimal: minimal,
      persona,
    };
  }

  const exported = {
    APCA_VERSION, PRISM_PERSONAS, STAGE_MODES, OPTICAL_PRESETS, DEFAULT_THEME_PROFILES, SRGB_LUT,
    clampNum, parseRgb, srgbToLinear, linearToSrgb255, relativeLuminance, rgbToOklch, srgbToOklch,
    oklchToRgb, oklchToSrgb: oklchToRgb, oklchToRgbGamutSafe, maxSrgbC, normHue, hueDistance, lerpHue,
    fixDislikedOklch, oklabDeltaE, evaluateUglyColorPenalty, isGlowPairBad, solveGlowStop, pickGlowWing, solveGlowHero,
    computeHueDistributionStats, computeSwatchCircularStats, classifyWallpaperPersona, resolveDualPaletteTokens,
    rgbToHex, rgbTuple, rgbCss, mixRgb, contrastRatioFromLuma, computeApcaLc, solveApcaSafeReaderAlpha,
    computeEffectiveContrast, solveMinSafeReaderAlpha, deriveCohesiveSurfaceTokens, classifyToneKey, deriveBrandAccentTokens,
  };
  G.__agPrismWpOpticsColor = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsColor = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
