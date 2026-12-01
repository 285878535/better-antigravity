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

  const SRGB_LUT = new Float64Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    SRGB_LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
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

  function oklchToRgbGamutSafe(L, C, Hdeg) {
    const lc = clampNum(L, 0, 1, 0.5);
    const cc = clampNum(C, 0, 0.4, 0);
    const H = normHue(Hdeg);
    const fits = (c) => {
      const lin = oklchToLinearRgb(lc, c, H);
      return lin[0] >= -0.0005 && lin[0] <= 1.0005 && lin[1] >= -0.0005 && lin[1] <= 1.0005 && lin[2] >= -0.0005 && lin[2] <= 1.0005;
    };
    if (fits(cc)) return oklchToRgb(lc, cc, H);
    let lo = 0;
    let hi = cc;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) * 0.5;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    return oklchToRgb(lc, lo, H);
  }

  function rgbToHex(rgb) {
    return (
      '#' +
      [0, 1, 2]
        .map((i) => clampNum(Math.round(rgb[i]), 0, 255, 0).toString(16).padStart(2, '0'))
        .join('')
    );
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
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  let _cachedVisionMod = null;
  function getVisionMod() {
    if (_cachedVisionMod) return _cachedVisionMod;
    const mod =
      G.__agPrismWpOpticsVision ||
      (typeof window !== 'undefined' && window.__agPrismWpOpticsVision) ||
      null;
    if (mod) {
      _cachedVisionMod = mod;
      return mod;
    }
    if (typeof require === 'function') {
      try {
        const reqMod = require('./optics-vision.js');
        if (reqMod) {
          _cachedVisionMod = reqMod;
          return reqMod;
        }
      } catch {}
    }
    return null;
  }

  // 内置紧凑 APCA-W3 (0.0.98G-4g) 兜底，确保未提前挂载 optics-vision.js 时依然精确
  function computeApcaLcFallback(txtRgb, bgRgb) {
    const ch = (v) => Math.pow(clampNum(v, 0, 255, 0) / 255, 2.4);
    const softY = (rgb) => {
      const y = 0.2126729 * ch(rgb[0]) + 0.7151522 * ch(rgb[1]) + 0.0721750 * ch(rgb[2]);
      return y > 0.022 ? y : y + Math.pow(Math.max(0, 0.022 - y), 1.414);
    };
    const tY = softY(txtRgb || [236, 236, 239]);
    const bY = softY(bgRgb || [11, 11, 14]);
    if (Math.abs(bY - tY) < 0.0005) return 0;
    if (bY > tY) {
      const s = (Math.pow(bY, 0.56) - Math.pow(tY, 0.57)) * 1.14;
      return Number((s < 0.1 ? 0 : (s - 0.027) * 100).toFixed(2));
    }
    const s = (Math.pow(bY, 0.65) - Math.pow(tY, 0.62)) * 1.14;
    return Number((s > -0.1 ? 0 : (s + 0.027) * 100).toFixed(2));
  }

  function computeApcaLc(txtRgb, bgRgb) {
    const vm = getVisionMod();
    if (vm && typeof vm.computeApcaLc === 'function') {
      return vm.computeApcaLc(txtRgb, bgRgb);
    }
    return computeApcaLcFallback(txtRgb, bgRgb);
  }

  function solveApcaSafeReaderAlpha(panelRgb, bgRgb, textRgb, targetLc) {
    const vm = getVisionMod();
    if (vm && typeof vm.solveApcaSafeReaderAlpha === 'function') {
      return vm.solveApcaSafeReaderAlpha(panelRgb, bgRgb, textRgb, targetLc);
    }
    const goal = clampNum(targetLc !== undefined ? targetLc : 85, 15, 105, 85);
    const panel = panelRgb || [14, 14, 18];
    const bg = bgRgb || [128, 128, 128];
    const txt = textRgb || [236, 236, 239];
    const pLc = computeApcaLcFallback(txt, panel);
    const wantPos = pLc >= 0;
    const enforce = Math.abs(pLc) >= 12;
    const ok = (a) => {
      const m = [panel[0] * a + bg[0] * (1 - a), panel[1] * a + bg[1] * (1 - a), panel[2] * a + bg[2] * (1 - a)];
      const lc = computeApcaLcFallback(txt, m);
      if (enforce && (wantPos ? lc < 0 : lc > 0)) return false;
      return Math.abs(lc) >= goal;
    };
    let lo = 0.06;
    let hi = 0.98;
    if (ok(lo)) return lo;
    if (!ok(hi)) return hi;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) * 0.5;
      if (ok(mid)) hi = mid;
      else lo = mid;
    }
    return Number(hi.toFixed(4));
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

  // Calibrate site-wide brand accent tokens in OKLCH space:
  // - Dark: L in [0.64, 0.74], C in [0.10, 0.16]
  // - Light: L in [0.46, 0.56], C in [0.11, 0.16]
  // - Minimal editorial / ultra-low chroma: titanium silver (dark) or serene slate-cerulean (light)
  function deriveBrandAccentTokens(rgb, isLight, archetype) {
    const light = Boolean(isLight);
    const input = Array.isArray(rgb) && rgb.length >= 3 ? rgb : [91, 137, 214];
    const ok = rgbToOklch(input);
    const minimal = archetype === 'minimal-editorial' || ok.C < 0.025;
    const hue = ok.C >= 0.01 ? ok.H : 252;
    // Low-chroma cool slate-blue wallpapers steer accent slightly toward luminous ice-cyan
    // to harmonize with the refracted sp0 prism highlight without clashing with the wallpaper base.
    const steeredHue = !minimal && ok.C < 0.085 && hue >= 195 && hue <= 275 ? normHue(hue - 20) : hue;

    let outRgb;
    let actualOk;
    if (minimal) {
      const mL = light ? 0.46 : 0.72;
      const mC = light ? 0.068 : 0.016;
      const mH = light ? 234 : hue;
      outRgb = oklchToRgb(mL, mC, mH);
      actualOk = rgbToOklch(outRgb);
    } else {
      const lMin = light ? 0.46 : 0.64;
      const lMax = light ? 0.56 : 0.74;
      const cMin = light ? 0.115 : (ok.C < 0.085 ? 0.12 : 0.10);
      const cMax = 0.16;
      let workL = clampNum(lMin + (ok.L - 0.30) * 0.16, lMin, lMax, (lMin + lMax) * 0.5);
      let workC = clampNum(cMin + Math.min(1, ok.C / 0.22) * (cMax - cMin), cMin, cMax, (cMin + cMax) * 0.5);
      outRgb = oklchToRgb(workL, workC, steeredHue);
      actualOk = rgbToOklch(outRgb);
      for (let iter = 0; iter < 8; iter++) {
        let changed = false;
        if (actualOk.L < lMin) {
          workL = Math.min(0.95, workL + (lMin - actualOk.L) * 0.85 + 0.004);
          changed = true;
        } else if (actualOk.L > lMax) {
          workL = Math.max(0.20, workL - (actualOk.L - lMax) * 0.85 - 0.004);
          changed = true;
        }
        if (actualOk.C > cMax) {
          workC = Math.max(cMin, workC - (actualOk.C - cMax) * 0.85 - 0.003);
          changed = true;
        } else if (actualOk.C < cMin) {
          workC = Math.min(0.28, workC + (cMin - actualOk.C) * 0.85 + 0.003);
          changed = true;
        }
        if (!changed) break;
        outRgb = oklchToRgb(workL, workC, steeredHue);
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
    };
  }

  const exported = {
    STAGE_MODES,
    OPTICAL_PRESETS,
    DEFAULT_THEME_PROFILES,
    SRGB_LUT,
    clampNum,
    srgbToLinear,
    linearToSrgb255,
    relativeLuminance,
    rgbToOklch,
    oklchToRgb,
    oklchToRgbGamutSafe,
    normHue,
    hueDistance,
    rgbToHex,
    rgbTuple,
    rgbCss,
    mixRgb,
    contrastRatioFromLuma,
    computeApcaLc,
    solveApcaSafeReaderAlpha,
    computeEffectiveContrast,
    solveMinSafeReaderAlpha,
    deriveCohesiveSurfaceTokens,
    classifyToneKey,
    deriveBrandAccentTokens,
  };

  G.__agPrismWpOpticsColor = exported;
  if (typeof window !== 'undefined') {
    window.__agPrismWpOpticsColor = exported;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
