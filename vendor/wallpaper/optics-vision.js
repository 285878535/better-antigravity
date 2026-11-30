// Obsidian Prism - Ch7 v5 Vision Director Engine (0 deps, IIFE + CJS)

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const clamp = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : (n > hi ? hi : n)) : fb; };
  const r2 = (v) => Number(v.toFixed(2)), r3 = (v) => Number(v.toFixed(3)), r4 = (v) => Number(v.toFixed(4));
  const RAD_TO_DEG = 180 / Math.PI;
  function linearToSrgb255(lin) { const c = clamp(lin, 0, 1, 0); return Math.round(clamp((c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255, 0, 255, 0)); }
  function rgbToHex(rgb) { const a = parseRgb(rgb, [154, 161, 173]); return '#' + [0, 1, 2].map((i) => Math.round(clamp(a[i], 0, 255, 0)).toString(16).padStart(2, '0')).join(''); }
  function srgbToOklch(rgb) {
    const c = parseRgb(rgb, [128, 128, 128]);
    const rl = SRGB_LUT[Math.round(c[0])], gl = SRGB_LUT[Math.round(c[1])], bl = SRGB_LUT[Math.round(c[2])];
    const l_ = Math.cbrt(Math.max(0, 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl));
    const m_ = Math.cbrt(Math.max(0, 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl));
    const s_ = Math.cbrt(Math.max(0, 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl));
    const L = clamp(0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_, 0, 1, 0.5);
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    const C = clamp(Math.sqrt(A * A + B * B), 0, 0.4, 0);
    let H = Math.atan2(B, A) * RAD_TO_DEG; if (H < 0) H += 360;
    const yn = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl;
    const fy = yn > 216 / 24389 ? Math.cbrt(yn) : ((24389 / 27) * yn + 16) / 116;
    return { L: r4(L), C: r4(C), H: r2(H % 360), tone: r2(clamp(116 * fy - 16, 0, 100, 50)) };
  }
  function oklchToSrgb(L, C, Hdeg) {
    const hRad = ((Number(Hdeg) || 0) * Math.PI) / 180, lc = clamp(L, 0, 1, 0.5), cc = clamp(C, 0, 0.4, 0);
    const A = cc * Math.cos(hRad), B = cc * Math.sin(hRad);
    const l_ = lc + 0.3963377774 * A + 0.2158037573 * B, m_ = lc - 0.1055613458 * A - 0.0638541728 * B, s_ = lc - 0.0894841775 * A - 1.291485548 * B;
    const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [
      linearToSrgb255(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      linearToSrgb255(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      linearToSrgb255(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }
  function computeSmartSubjectYield(focal, layoutMetrics, dockOpen) {
    const f = focal && typeof focal === 'object' ? focal : {};
    const rFx = Number.isFinite(Number(f.focalX)) ? Number(f.focalX) : (Number.isFinite(Number(f.fx)) ? Number(f.fx) : 0.5);
    const rFy = Number.isFinite(Number(f.focalY)) ? Number(f.focalY) : (Number.isFinite(Number(f.fy)) ? Number(f.fy) : 0.42);
    const fx = rFx > 1.01 ? clamp(rFx / 100, 0, 1, 0.5) : clamp(rFx, 0, 1, 0.5);
    const fy = rFy > 1.01 ? clamp(rFy / 100, 0, 1, 0.42) : clamp(rFy, 0, 1, 0.42);
    const lm = layoutMetrics && typeof layoutMetrics === 'object' ? layoutMetrics : {};
    const vw = Math.max(360, Number(lm.viewportW) || ((Number(lm.seatLeft) || 257) + (Number(lm.seatWidth) || 1183)) || 1440);
    const sbRatio = clamp(clamp(Number(lm.sidebarWidth !== undefined ? lm.sidebarWidth : lm.seatLeft), 0, vw * 0.42, vw * 0.20) / vw, 0, 0.35, 0.20);
    const isDock = dockOpen !== undefined ? Boolean(dockOpen) : Boolean(lm.dockOpen);
    const balX = fx < 0.54 ? clamp(fx * 100 + clamp((0.54 - fx) * sbRatio * 96, 0, 14, 0), 0, 100, 50) : clamp(fx * 100, 0, 100, 50);
    const focalX = r2(balX), focalY = r2(clamp(fy * 100 < 16 ? 16 + fy * 25 : fy * 100, 0, 100, 42));
    const yieldShiftX = isDock ? r2(-(6 + clamp((fx - 0.28) / 0.38, 0, 1, 0.5) * 3)) : 0;
    return { focalX, focalY, focalXCss: `${focalX}%`, focalYCss: `${focalY}%`, yieldShiftX, yieldShiftCss: `${yieldShiftX}%`, dockOpen: isDock };
  }
  function solveSpatialZoneAlphas(rawZones, isLight) {
    const light = Boolean(isLight), rz = rawZones && typeof rawZones === 'object' ? rawZones : {};
    const caps = { top: 0.44, left: 0.38, center: 0.42, bottom: 0.44 }, out = {};
    for (const key of ['top', 'left', 'center', 'bottom']) {
      const z = rz[key] && typeof rz[key] === 'object' ? rz[key] : { luma: light ? 0.82 : 0.16, clutter: 0.08 };
      const luma = clamp(z.luma, 0, 1, light ? 0.82 : 0.16), clutter = clamp(z.clutter, 0, 1, 0.08), cap = caps[key];
      const contrastRisk = light ? clamp((0.72 - luma) / 0.62, 0, 1, 0) : clamp((luma - 0.26) / 0.62, 0, 1, 0);
      const busy = clamp((clutter - 0.20) / 0.65, 0, 1, 0);
      const need = Math.max(contrastRisk * 0.92, busy * (light ? 0.48 : 0.52), contrastRisk * 0.68 + busy * 0.34);
      out[key] = { luma: r4(luma), clutter: r4(clutter), alpha: r3(need <= 0.02 ? 0 : clamp(need * cap, 0, cap, 0)) };
    }
    return out;
  }
  function analyzeSpatialLuminanceField(rgba, width, height, opts) {
    const light = Boolean(opts?.isLight), rw = Math.max(1, Math.floor(Number(width) || 0)), rh = Math.max(1, Math.floor(Number(height) || 0));
    if (!rgba || rgba.length < 16 || rw < 2 || rh < 2) return solveSpatialZoneAlphas(null, light);
    const av = rgba.length >> 2, ew = Math.min(rw, av), eh = Math.max(1, Math.min(rh, (av / ew) | 0));
    const st = ew >= 96 && eh >= 54 ? 2 : 1, sw = Math.ceil(ew / st), sh = Math.ceil(eh / st), cnt = sw * sh;
    const pL = new Float32Array(cnt), vd = new Uint8Array(cnt);
    for (let sy = 0; sy < sh; sy++) {
      const sR = sy * st * ew, dR = sy * sw;
      for (let sx = 0; sx < sw; sx++) {
        const o = (sR + sx * st) << 2; if (rgba[o + 3] < 20) continue;
        const idx = dR + sx; vd[idx] = 1;
        pL[idx] = 0.2126 * SRGB_LUT[rgba[o]] + 0.7152 * SRGB_LUT[rgba[o + 1]] + 0.0722 * SRGB_LUT[rgba[o + 2]];
      }
    }
    const mk = () => ({ sL: 0, s2: 0, sG: 0, hi: 0, lo: 1, n: 0 });
    const acc = { top: mk(), left: mk(), center: mk(), bottom: mk() };
    const tLim = Math.max(1, Math.ceil(sh * 0.1)), bSt = Math.min(sh - 1, Math.floor(sh * 0.82));
    const lLim = Math.max(1, Math.ceil(sw * 0.22)), rLim = Math.max(lLim + 1, Math.floor(sw * 0.84));
    const push = (b, lv, g) => { b.sL += lv; b.s2 += lv * lv; b.sG += g; b.n++; if (lv > b.hi) b.hi = lv; if (lv < b.lo) b.lo = lv; };
    for (let y = 0; y < sh; y++) {
      const r0 = y * sw, r1 = y + 1 < sh ? r0 + sw : r0;
      for (let x = 0; x < sw; x++) {
        const i = r0 + x; if (!vd[i]) continue;
        const lv = pL[i], g = Math.abs(pL[x + 1 < sw ? i + 1 : i] - lv) + Math.abs(pL[r1 + x] - lv);
        if (y < tLim) push(acc.top, lv, g);
        if (x < lLim) push(acc.left, lv, g);
        if (y >= bSt) push(acc.bottom, lv, g);
        if (x >= lLim && x < rLim && y >= tLim && y < bSt) push(acc.center, lv, g);
      }
    }
    const raw = {};
    for (const k of ['top', 'left', 'center', 'bottom']) {
      const b = acc[k];
      if (!b.n) { raw[k] = { luma: light ? 0.82 : 0.16, clutter: 0.06 }; continue; }
      const m = b.sL / b.n, sd = Math.sqrt(Math.max(0, b.s2 / b.n - m * m));
      raw[k] = { luma: r4(light ? m * 0.72 + b.lo * 0.28 : m * 0.72 + b.hi * 0.28), clutter: r4(clamp((b.sG / b.n) * 2.4 + sd * 1.35, 0, 1, 0)) };
    }
    return solveSpatialZoneAlphas(raw, light);
  }
  function estimateSpatialZonesFromDna(dna, isLight) {
    const light = Boolean(isLight), d = dna && typeof dna === 'object' ? dna : {};
    const mL = clamp(d.meanLuma, 0, 1, light ? 0.8 : 0.16), ed = clamp((Number(d.edgeDensity) || 0.04) * 2.5, 0, 1, 0.1);
    const g = Array.isArray(d.gridLuma) ? d.gridLuma : null, c = (r, k) => (g && Array.isArray(g[r]) ? clamp(g[r][k], 0, 1, mL) : mL);
    return solveSpatialZoneAlphas({
      top: { luma: clamp(d.topRowGlare, 0, 1, (c(0, 0) + c(0, 1) + c(0, 2) + c(0, 3)) * 0.25), clutter: ed },
      left: { luma: (c(0, 0) + c(1, 0) + c(2, 0)) / 3, clutter: ed },
      center: { luma: (c(0, 1) + c(0, 2) + c(1, 1) + c(1, 2) + c(2, 1) + c(2, 2)) / 6, clutter: ed },
      bottom: { luma: (c(2, 0) + c(2, 1) + c(2, 2) + c(2, 3)) * 0.25, clutter: ed },
    }, light);
  }
  function extractDualPaletteFromRgba(rgba, width, height) {
    const fb = { effectiveChroma: 0.01, isMonochrome: true, vibrantSeed: [154, 161, 173], mutedSeed: [26, 29, 36] };
    const rw = Math.max(1, Math.floor(Number(width) || 0)), rh = Math.max(1, Math.floor(Number(height) || 0));
    if (!rgba || rgba.length < 16 || rw < 2 || rh < 2) return fb;
    const av = rgba.length >> 2, ew = Math.min(rw, av), eh = Math.max(1, Math.min(rh, (av / ew) | 0));
    const st = ew >= 96 && eh >= 54 ? 2 : 1, ch = new Float32Array(Math.ceil(ew / st) * Math.ceil(eh / st));
    let vc = 0, cS = 0, mR = 0, mG = 0, mB = 0, mW = 0;
    const hR = new Float64Array(12), hG = new Float64Array(12), hB = new Float64Array(12), hW = new Float64Array(12), hC = new Int32Array(12);
    for (let y = 0; y < eh; y += st) {
      const rO = y * ew;
      for (let x = 0; x < ew; x += st) {
        const o = (rO + x) << 2; if (rgba[o + 3] < 20) continue;
        const r = rgba[o], g = rgba[o + 1], b = rgba[o + 2];
        const rl = SRGB_LUT[r], gl = SRGB_LUT[g], bl = SRGB_LUT[b];
        const lm = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl;
        const mm = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl;
        const sm = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl;
        const l_ = lm > 0 ? Math.cbrt(lm) : 0, m_ = mm > 0 ? Math.cbrt(mm) : 0, s_ = sm > 0 ? Math.cbrt(sm) : 0;
        const oL = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
        const oA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
        const oB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
        const oC = Math.min(0.4, Math.sqrt(oA * oA + oB * oB));
        ch[vc++] = oC; cS += oC;
        const mw = oL >= 0.14 && oL <= 0.9 ? 1.2 : 0.6;
        mR += r * mw; mG += g * mw; mB += b * mw; mW += mw;
        if (oC >= 0.025) {
          let h = Math.atan2(oB, oA) * RAD_TO_DEG; if (h < 0) h += 360;
          const bn = Math.min(11, (h / 30) | 0), vw = (0.2 + oC * 16) * (oL >= 0.24 && oL <= 0.84 ? 1.35 : 0.65);
          hR[bn] += r * vw; hG[bn] += g * vw; hB[bn] += b * vw; hW[bn] += vw; hC[bn]++;
        }
      }
    }
    if (!vc) return fb;
    const sc = ch.subarray(0, vc); sc.sort();
    const effectiveChroma = r4((cS / vc) * 0.55 + sc[Math.min(vc - 1, (vc * 0.88) | 0)] * 0.45);
    const isMonochrome = effectiveChroma < 0.03;
    let bestB = -1, bestS = 0;
    for (let b = 0; b < 12; b++) if (hC[b] && hW[b] > 0) { const s = Math.pow(hC[b], 0.62) * (hW[b] / hC[b]); if (s > bestS) { bestS = s; bestB = b; } }
    const mutedSeed = mW > 0 ? [Math.round(mR / mW), Math.round(mG / mW), Math.round(mB / mW)] : [26, 29, 36];
    const vibrantSeed = bestB >= 0 && !isMonochrome ? [Math.round(hR[bestB] / hW[bestB]), Math.round(hG[bestB] / hW[bestB]), Math.round(hB[bestB] / hW[bestB])] : (isMonochrome ? [154, 161, 173] : mutedSeed.slice());
    return { effectiveChroma, isMonochrome, vibrantSeed, mutedSeed };
  }
  function resolveDualPaletteTokens(rawOrSeed, isLight) {
    const light = Boolean(isLight);
    let raw = rawOrSeed;
    if (Array.isArray(rawOrSeed)) { const ok = srgbToOklch(rawOrSeed); raw = { effectiveChroma: ok.C, isMonochrome: ok.C < 0.03, vibrantSeed: rawOrSeed, mutedSeed: rawOrSeed }; }
    else if (!raw || typeof raw !== 'object') raw = { effectiveChroma: 0.01, isMonochrome: true, vibrantSeed: [154, 161, 173], mutedSeed: [26, 29, 36] };
    const effC = clamp(raw.effectiveChroma, 0, 0.4, 0), isMono = raw.isMonochrome === true || effC < 0.03;
    const fmt = (vRgb, mRgb, sRgb, mono, tone) => {
      const vT = `${vRgb[0]},${vRgb[1]},${vRgb[2]}`, mT = `${mRgb[0]},${mRgb[1]},${mRgb[2]}`, sT = `${sRgb[0]},${sRgb[1]},${sRgb[2]}`;
      return {
        isMonochrome: mono, effectiveChroma: r4(effC), vibrantRgb: vRgb, vibrantTuple: vT, vibrantHex: rgbToHex(vRgb),
        vibrantSoft: `rgba(${vT},${light ? (mono ? '0.11' : '0.12') : (mono ? '0.14' : '0.16')})`,
        vibrantBorder: `rgba(${vT},${light ? (mono ? '0.26' : '0.32') : (mono ? '0.32' : '0.38')})`,
        mutedRgb: mRgb, mutedTuple: mT, mutedHex: rgbToHex(mRgb), surfaceTintRgb: sRgb, surfaceTintTuple: sT,
        surfacePaperBg: light ? `rgba(${sT},${mono ? '0.58' : '0.56'})` : `rgba(${sT},${mono ? '0.78' : '0.76'})`,
        surfaceBorder: mono ? (light ? `rgba(${vT},0.14)` : 'rgba(212,216,224,0.14)') : `rgba(${vT},${light ? '0.18' : '0.22'})`,
        refractColor: mono ? (light ? `rgba(${vT},0.28)` : 'rgba(212,216,224,0.24)') : `rgba(${vT},${light ? '0.26' : '0.32'})`,
        lightTone: tone,
      };
    };
    if (isMono) return fmt(light ? [91, 135, 158] : [212, 216, 224], light ? [248, 249, 251] : [27, 30, 36], light ? [249, 250, 252] : [24, 26, 32], true, light ? 98 : 16);
    const vOk = srgbToOklch(raw.vibrantSeed || [154, 161, 173]), mOk = srgbToOklch(raw.mutedSeed || raw.vibrantSeed || [154, 161, 173]);
    const vHue = vOk.C >= 0.015 ? vOk.H : (mOk.C >= 0.015 ? mOk.H : 220), mHue = mOk.C >= 0.015 ? mOk.H : vHue;
    const vRgb = oklchToSrgb(light ? clamp(0.56 + (vOk.L - 0.40) * 0.16, 0.54, 0.64, 0.59) : clamp(0.66 + (vOk.L - 0.45) * 0.16, 0.65, 0.76, 0.70), light ? clamp(vOk.C * 0.92, 0.135, 0.195, 0.16) : clamp(vOk.C * 0.88, 0.11, 0.17, 0.14), vHue);
    const mC = light ? clamp(0.026 + Math.min(1, mOk.C / 0.18) * 0.024, 0.026, 0.050, 0.036) : Math.min(0.045, clamp(mOk.C * 0.28, 0.018, 0.045, 0.030));
    const mL = light ? clamp(0.950 + (mOk.L - 0.50) * 0.024, 0.935, 0.965, 0.952) : clamp(0.182 + (mOk.L - 0.45) * 0.026, 0.168, 0.212, 0.186);
    const mRgb = oklchToSrgb(mL, mC, mHue);
    const sRgb = oklchToSrgb(light ? clamp(mL + 0.004, 0.938, 0.968, 0.956) : clamp(mL - 0.008, 0.160, 0.200, 0.178), light ? clamp(mC * 0.94, 0.026, 0.050, 0.034) : Math.min(0.045, mC * 0.95), mHue);
    return fmt(vRgb, mRgb, sRgb, false, srgbToOklch(sRgb).tone);
  }
  function derivePrismSpectrumTokens(swatches, activeRimRgb, isLight, isMono, arch) {
    const light = Boolean(isLight), mono = Boolean(isMono);
    const pack = (c) => ({ rgb: c.slice(), hex: rgbToHex(c), tuple: `${c[0]},${c[1]},${c[2]}` });
    const ret = (arr, m) => ({ sp0: pack(arr[0]), sp1: pack(arr[1]), sp2: pack(arr[2]), sp3: pack(arr[3]), isMonochrome: m });
    if (mono) return ret(light ? [[107, 161, 186], [133, 174, 200], [157, 188, 212], [181, 202, 223]] : [[224, 227, 233], [192, 197, 207], [156, 162, 174], [122, 128, 140]], true);
    const seeds = [], rawList = [activeRimRgb].concat(Array.isArray(swatches) ? swatches.map((s) => (s && s.rgb) || s) : []);
    for (let i = 0; i < rawList.length && seeds.length < 4; i++) {
      const rgb = rawList[i] ? parseRgb(rawList[i], null) : null;
      if (rgb && !seeds.some((e) => Math.hypot(e[0] - rgb[0], e[1] - rgb[1], e[2] - rgb[2]) < 26)) seeds.push(rgb);
    }
    const bOk = srgbToOklch(seeds[0] || [91, 137, 214]), bH = bOk.C >= 0.015 ? bOk.H : 220;
    const minEd = arch === 'minimal-editorial' || arch?.archetype === 'minimal-editorial';
    if (light && (minEd || (bH >= 45 && bH <= 95) || (bOk.C < 0.045 && seeds.every((s) => srgbToOklch(s).C < 0.055)))) {
      return ret([[0, 183, 236], [140, 126, 244], [236, 103, 117], [223, 146, 0]], false);
    }
    const hOff = [0, 52, 118, 208], out = [];
    for (let i = 0; i < 4; i++) {
      const ok = seeds[i] ? srgbToOklch(seeds[i]) : { L: bOk.L, C: Math.max(0.145, bOk.C), H: (bH + hOff[i]) % 360 };
      const H = ok.C >= 0.015 ? ok.H : (bH + hOff[i]) % 360;
      const bL = light ? clamp(0.65 + (ok.L - 0.5) * 0.16, 0.60, 0.74, 0.67) : clamp(0.66 + (ok.L - 0.5) * 0.16, 0.62, 0.78, 0.70);
      const L = light && H >= 45 && H <= 95 ? Math.max(bL, 0.68) : bL;
      const C = light ? clamp(Math.max(0.145, ok.C * 0.96), 0.145, 0.215, 0.17) : clamp(Math.max(0.085, ok.C * 0.88), 0.085, 0.175, 0.13);
      out.push(oklchToSrgb(L, C, H));
    }
    return ret(out, false);
  }
  function classifyWallpaperPersona(dna, isLight, isMono) {
    const mono = isMono === true || (isMono === undefined && dna && Number.isFinite(dna.meanChroma) && dna.meanChroma < 0.03);
    return mono ? 'mono' : (isLight ? 'washi' : 'darkroom');
  }

  // APCA-W3 (0.0.98G-4g)
  const APCA_TRC = 2.4, RCO = 0.2126729, GCO = 0.7151522, BCO = 0.0721750, BLK_THRS = 0.022, BLK_CLMP = 1.414, DELTA_Y_MIN = 0.0005;
  const NORM_BG = 0.56, NORM_TXT = 0.57, REV_BG = 0.65, REV_TXT = 0.62, SCALE_APCA = 1.14, LO_CLIP = 0.1, LO_OFF = 0.027;
  const APCA_LUT = new Float64Array(256), SRGB_LUT = new Float64Array(256);
  for (let i = 0; i < 256; i++) { const c = i / 255; APCA_LUT[i] = Math.pow(c, APCA_TRC); SRGB_LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function parseRgb(rgb, fb) {
    if (Array.isArray(rgb) && rgb.length >= 3) return [clamp(rgb[0], 0, 255, 0), clamp(rgb[1], 0, 255, 0), clamp(rgb[2], 0, 255, 0)];
    if (typeof rgb === 'string') { const m = /^#?([0-9a-f]{6})$/i.exec(rgb.trim()); if (m) { const v = parseInt(m[1], 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; } }
    if (rgb && typeof rgb === 'object' && 'r' in rgb) return [clamp(rgb.r, 0, 255, 0), clamp(rgb.g, 0, 255, 0), clamp(rgb.b, 0, 255, 0)];
    return fb ? fb.slice() : [0, 0, 0];
  }
  const apcaCh = (v) => { const c = clamp(v, 0, 255, 0), idx = c | 0; return idx === c ? APCA_LUT[idx] : Math.pow(c / 255, APCA_TRC); };
  function apcaY(rgb) { const y = RCO * apcaCh(rgb[0]) + GCO * apcaCh(rgb[1]) + BCO * apcaCh(rgb[2]); return y <= 0 ? Math.pow(BLK_THRS, BLK_CLMP) : (y > BLK_THRS ? y : y + Math.pow(BLK_THRS - y, BLK_CLMP)); }
  function apcaRaw(txt, bg) {
    const tY = apcaY(txt), bY = apcaY(bg);
    if (Math.abs(bY - tY) < DELTA_Y_MIN) return 0;
    if (bY > tY) { const s = (Math.pow(bY, NORM_BG) - Math.pow(tY, NORM_TXT)) * SCALE_APCA; return s < LO_CLIP ? 0 : (s - LO_OFF) * 100; }
    const s = (Math.pow(bY, REV_BG) - Math.pow(tY, REV_TXT)) * SCALE_APCA;
    return s > -LO_CLIP ? 0 : (s + LO_OFF) * 100;
  }
  function computeApcaLc(txtRgb, bgRgb) { return r2(apcaRaw(parseRgb(txtRgb, [236, 236, 239]), parseRgb(bgRgb, [11, 11, 14]))); }
  function solveApcaSafeReaderAlpha(panelRgb, bgRgb, textRgb, targetLc) {
    const goal = clamp(targetLc !== undefined ? targetLc : 85, 15, 105, 85), panel = parseRgb(panelRgb, [14, 14, 18]), bg = parseRgb(bgRgb, [128, 128, 128]), txt = parseRgb(textRgb, [236, 236, 239]);
    const pLc = apcaRaw(txt, panel), wantPos = pLc >= 0, enforceSign = Math.abs(pLc) >= 12, blend = [0, 0, 0];
    const ok = (a) => {
      const inv = 1 - a; blend[0] = panel[0] * a + bg[0] * inv; blend[1] = panel[1] * a + bg[1] * inv; blend[2] = panel[2] * a + bg[2] * inv;
      const lc = apcaRaw(txt, blend);
      return (!enforceSign || (wantPos ? lc >= 0 : lc <= 0)) && Math.abs(lc) >= goal;
    };
    let lo = 0.06, hi = 0.98;
    if (ok(lo)) return lo; if (!ok(hi)) return hi;
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) * 0.5; if (ok(mid)) hi = mid; else lo = mid; }
    return r4(hi);
  }
  const LAB_EPS = 216 / 24389, LAB_K = 24389 / 27;
  function extractLab(rgba, width, height, maxW, maxH) {
    const rawW = Math.max(1, Math.floor(Number(width) || 0)), rawH = Math.max(1, Math.floor(Number(height) || 0));
    if (!rgba || rgba.length < 16 || rawW < 2 || rawH < 2) return null;
    const avail = Math.floor(rgba.length / 4), srcW = Math.min(rawW, avail), srcH = Math.max(1, Math.min(rawH, Math.floor(avail / srcW)));
    if (srcW < 2 || srcH < 2) return null;
    const sc = Math.min(1, maxW / srcW, maxH / srcH), w = Math.max(2, Math.round(srcW * sc)), h = Math.max(2, Math.round(srcH * sc));
    const n = w * h, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), skin = new Float32Array(n), valid = new Uint8Array(n);
    const sxStep = srcW / w, syStep = srcH / h;
    let sL = 0, sA = 0, sB = 0, cnt = 0;
    for (let y = 0; y < h; y++) {
      const sRow = Math.min(srcH - 1, Math.floor((y + 0.5) * syStep)) * srcW, dRow = y * w;
      for (let x = 0; x < w; x++) {
        const off = (sRow + Math.min(srcW - 1, Math.floor((x + 0.5) * sxStep))) * 4;
        if (rgba[off + 3] < 20) continue;
        const r = rgba[off], g = rgba[off + 1], b = rgba[off + 2], rl = SRGB_LUT[r], gl = SRGB_LUT[g], bl = SRGB_LUT[b];
        const xn = 0.4339499 * rl + 0.3762098 * gl + 0.1898403 * bl, yn = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl, zn = 0.0177566 * rl + 0.1094680 * gl + 0.8727755 * bl;
        const fx = xn > LAB_EPS ? Math.cbrt(xn) : (LAB_K * (xn > 0 ? xn : 0) + 16) * (1 / 116);
        const fy = yn > LAB_EPS ? Math.cbrt(yn) : (LAB_K * (yn > 0 ? yn : 0) + 16) * (1 / 116);
        const fz = zn > LAB_EPS ? Math.cbrt(zn) : (LAB_K * (zn > 0 ? zn : 0) + 16) * (1 / 116);
        const dst = dRow + x, lv = 116 * fy - 16, av = 500 * (fx - fy), bv = 200 * (fy - fz);
        L[dst] = lv; A[dst] = av; B[dst] = bv; valid[dst] = 1; sL += lv; sA += av; sB += bv; cnt++;
        const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        skin[dst] = cb >= 77 && cb <= 127 && cr >= 131 && cr <= 175 && r > g && g >= b * 0.75 ? 1.42 : 1.0;
      }
    }
    return cnt < 4 ? null : { w, h, L, A, B, skin, valid, cnt, mL: sL / cnt, mA: sA / cnt, mB: sB / cnt };
  }
  function blur3x3(src, w, h, tmp, out) {
    for (let y = 0; y < h; y++) { const r = y * w; for (let x = 0; x < w; x++) tmp[r + x] = (src[r + (x > 0 ? x - 1 : 0)] + src[r + x] * 2 + src[r + (x + 1 < w ? x + 1 : w - 1)]) * 0.25; }
    for (let y = 0; y < h; y++) { const ym = (y > 0 ? y - 1 : 0) * w, yc = y * w, yp = (y + 1 < h ? y + 1 : h - 1) * w; for (let x = 0; x < w; x++) out[yc + x] = (tmp[ym + x] + tmp[yc + x] * 2 + tmp[yp + x]) * 0.25; }
  }
  function analyzeSmartComposition(rgba, w, h, layoutMetrics) {
    const nowFn = typeof performance !== 'undefined' && typeof performance.now === 'function' ? () => performance.now() : () => Date.now();
    const t0 = nowFn();
    const fb = {
      focalX: 0.5, focalY: 0.42, saliencyBox: { x: 0.25, y: 0.18, w: 0.5, h: 0.56 },
      confidence: 0, objectPositionX: 50, objectPositionY: 42, objectPositionCss: '50% 42%',
      avoidanceMode: 'center-balanced', elapsedMs: 0,
    };
    const buf = extractLab(rgba, w, h, 80, 45);
    if (!buf) return fb;

    const { w: bw, h: bh, L, A, B, skin, valid, mL, mA, mB } = buf;
    const n = bw * bh;
    const tmp = new Float32Array(n), sL = new Float32Array(n), sA = new Float32Array(n), sB = new Float32Array(n);
    blur3x3(L, bw, bh, tmp, sL); blur3x3(A, bw, bh, tmp, sA); blur3x3(B, bw, bh, tmp, sB);

    const ftMap = new Float32Array(n), detMap = new Float32Array(n), satMap = new Float32Array(n);
    let maxFt = 1e-4, maxDet = 1e-4, maxSat = 1e-4;
    for (let y = 0; y < bh; y++) {
      const ym = (y > 0 ? y - 1 : 0) * bw, yc = y * bw, yp = (y + 1 < bh ? y + 1 : bh - 1) * bw;
      for (let x = 0; x < bw; x++) {
        const i = yc + x;
        if (!valid[i]) continue;
        const dL = sL[i] - mL, dA = sA[i] - mA, dB = sB[i] - mB;
        const ft = dL * dL + dA * dA + dB * dB;
        ftMap[i] = ft; if (ft > maxFt) maxFt = ft;
        const xm = x > 0 ? x - 1 : 0, xp = x + 1 < bw ? x + 1 : bw - 1;
        const gx = (L[ym + xp] + 2 * L[yc + xp] + L[yp + xp]) - (L[ym + xm] + 2 * L[yc + xm] + L[yp + xm]);
        const gy = (L[yp + xm] + 2 * L[yp + x] + L[yp + xp]) - (L[ym + xm] + 2 * L[ym + x] + L[ym + xp]);
        const det = Math.abs(gx) + Math.abs(gy);
        detMap[i] = det; if (det > maxDet) maxDet = det;
        const av = A[i], bv = B[i], sat = Math.sqrt(av * av + bv * bv);
        satMap[i] = sat; if (sat > maxSat) maxSat = sat;
      }
    }

    const salMap = new Float32Array(n);
    const invFt = 1 / Math.max(maxFt, 160), invDet = 1 / Math.max(maxDet, 40), invSat = 1 / Math.max(maxSat, 28);
    let maxSal = 0, sumSal = 0, sumSal2 = 0, sumW = 0, sumWX = 0, sumWY = 0;
    for (let y = 0; y < bh; y++) {
      const ny = (y + 0.5) / bh, eY = Math.min(ny, 1 - ny);
      const yPri = eY < 0.08 ? 0.68 + (eY / 0.08) * 0.32 : 1;
      const upB = ny >= 0.14 && ny <= 0.56 ? 1.24 : (ny > 0.86 ? 0.78 : 1);
      const row = y * bw;
      for (let x = 0; x < bw; x++) {
        const i = row + x;
        if (!valid[i]) continue;
        const nx = (x + 0.5) / bw, eX = Math.min(nx, 1 - nx);
        const xPri = eX < 0.06 ? 0.68 + (eX / 0.06) * 0.32 : 1;
        const sal = (0.48 * Math.min(1, ftMap[i] * invFt) + 0.30 * Math.min(1, detMap[i] * invDet) + 0.22 * Math.min(1, satMap[i] * invSat)) * skin[i] * xPri * yPri * upB;
        salMap[i] = sal;
        if (sal > maxSal) maxSal = sal;
        sumSal += sal; sumSal2 += sal * sal;
        if (sal >= 0.12) { const wt = sal * sal; sumW += wt; sumWX += wt * nx; sumWY += wt * ny; }
      }
    }

    const meanSal = sumSal / Math.max(1, buf.cnt);
    const stdSal = Math.sqrt(Math.max(0, sumSal2 / Math.max(1, buf.cnt) - meanSal * meanSal));
    const focalX = sumW > 1e-5 ? clamp(sumWX / sumW, 0.12, 0.88, 0.5) : 0.5;
    const focalY = sumW > 1e-5 ? clamp(sumWY / sumW, 0.15, 0.85, 0.42) : 0.42;

    const boxTh = Math.max(meanSal + stdSal * 0.65, maxSal * 0.38, 0.14);
    let minX = bw, maxX = -1, minY = bh, maxY = -1, act = 0;
    for (let y = 0; y < bh; y++) {
      const row = y * bw;
      for (let x = 0; x < bw; x++) {
        if (salMap[row + x] >= boxTh) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
          act++;
        }
      }
    }
    const saliencyBox = act >= 2 && maxX >= minX && maxY >= minY
      ? { x: r4(minX / bw), y: r4(minY / bh), w: r4((maxX - minX + 1) / bw), h: r4((maxY - minY + 1) / bh) }
      : fb.saliencyBox;

    const peakC = maxSal > 0.04 ? clamp((maxSal - meanSal) / Math.max(0.18, maxSal), 0, 1, 0) : 0;
    const frac = act / Math.max(1, buf.cnt);
    const comp = frac > 0.01 && frac < 0.72 ? clamp(1 - Math.abs(frac - 0.24) * 1.4, 0.25, 1, 0.5) : 0.2;
    const confidence = r3(clamp(clamp((maxSal - 0.08) / 0.32, 0, 1, 0) * (peakC * 0.62 + comp * 0.38), 0, 1, 0));

    // 闭式避让：结合侧栏宽、读区与顶栏高度求解 object-position
    const lm = layoutMetrics && typeof layoutMetrics === 'object' ? layoutMetrics : {};
    const vw = Math.max(360, Number(lm.viewportW) || (Number(lm.seatLeft) || 257) + (Number(lm.seatWidth) || 1183) || 1440);
    const vh = Math.max(320, Number(lm.viewportH) || (Number(lm.seatTop) || 70) + (Number(lm.seatHeight) || 830) || 900);
    const sbW = clamp(Number(lm.sidebarWidth !== undefined ? lm.sidebarWidth : lm.seatLeft), 0, vw * 0.45, 257);
    const topH = clamp(Number(lm.topBarHeight !== undefined ? lm.topBarHeight : lm.seatTop), 0, vh * 0.25, 70);
    const scene = lm.scene === 'home' ? 'home' : 'conv';
    const narrow = Boolean(lm.narrow || (vw - sbW) < 920);
    const seatW = Math.max(320, Number(lm.seatWidth) || (vw - sbW));
    const colR = clamp(Number(lm.colRight), 240, seatW, Math.min(seatW, 882));
    const rightFree = clamp((seatW - colR) / vw, 0, 0.55, 0.22);

    let tgtX = (sbW + vw) * 0.5 / vw, mode = 'sidebar-clear';
    if (scene === 'conv' && !narrow && rightFree >= 0.14) {
      tgtX = clamp((sbW + colR + (seatW - colR) * 0.48) / vw, 0.56, 0.84, 0.72);
      mode = 'right-gallery';
    } else if (narrow) { tgtX = 0.52; mode = 'center-balanced'; }
    const tgtY = clamp((topH / vh + 0.92) * 0.5, 0.44, 0.56, 0.50);

    let sX;
    if (focalX >= 0.58) sX = clamp(focalX * 100 - (tgtX - 0.62) * 26, 56, 86, 70);
    else if (focalX <= 0.38) sX = clamp(focalX * 100 - (sbW / vw) * 22, 14, 42, 26);
    else sX = clamp(focalX * 100 - (tgtX - 0.5) * (mode === 'right-gallery' ? 88 : 56), 18, 82, 38);
    const sY = clamp(focalY * 92 - (tgtY - 0.48) * 32, 18, 72, 42);

    const k = clamp((confidence - 0.10) / 0.35, 0, 1, 0);
    const defX = mode === 'right-gallery' ? 38 : 48;
    const objX = Math.round(defX + (sX - defX) * k);
    const objY = Math.round(42 + (sY - 42) * k);
    const subjectYield = computeSmartSubjectYield({ focalX, focalY }, lm, Boolean(lm.dockOpen));
    const zones = analyzeSpatialLuminanceField(rgba, w, h, { isLight: Boolean(lm.isLight) });
    const rawZones = {
      top: { luma: zones.top.luma, clutter: zones.top.clutter },
      left: { luma: zones.left.luma, clutter: zones.left.clutter },
      center: { luma: zones.center.luma, clutter: zones.center.clutter },
      bottom: { luma: zones.bottom.luma, clutter: zones.bottom.clutter },
    };
    const dualPaletteRaw = extractDualPaletteFromRgba(rgba, w, h);
    const dualPalette = resolveDualPaletteTokens(dualPaletteRaw, Boolean(lm.isLight));
    return {
      focalX: r4(focalX), focalY: r4(focalY), saliencyBox, confidence,
      objectPositionX: objX, objectPositionY: objY, objectPositionCss: `${objX}% ${objY}%`,
      avoidanceMode: k < 0.2 ? 'center-balanced' : mode,
      subjectYield, balancedFocalX: subjectYield.focalX, balancedFocalY: subjectYield.focalY, yieldShiftX: subjectYield.yieldShiftX,
      zones, rawZones, dualPaletteRaw, dualPalette,
      elapsedMs: r2(Math.max(0, nowFn() - t0)),
    };
  }

  // Cross-polarity pressure detector
  function detectCrossPolarityPressure(dna, isDarkHost) {
    const dark = Boolean(isDarkHost), d = dna && typeof dna === 'object' ? dna : {};
    const mL = clamp(d.meanLuma, 0, 1, dark ? 0.14 : 0.78), p85 = clamp(d.p85Luma, 0, 1, mL), p15 = clamp(d.p15Luma, 0, 1, mL), topG = clamp(d.topRowGlare, 0, 1, mL);
    const sig = dark ? (mL * 0.52 + p85 * 0.36 + topG * 0.12) : (mL * 0.60 + p15 * 0.40);
    const gap = dark ? clamp(sig - 0.16, 0, 1, 0) : clamp(0.84 - sig, 0, 1, 0);
    const r = r3(dark ? clamp((sig - 0.26) / 0.68, 0, 1, 0) : clamp((0.60 - sig) / 0.58, 0, 1, 0)), nudge = r > 0.35;
    return { shouldNudge: nudge, requiredDimRatio: r, recommendedPolarity: dark ? 'light' : 'dark', toneContrastGap: r3(gap), reason: nudge ? (dark ? 'bright-artwork-on-dark-host' : 'dark-artwork-on-light-host') : 'polarity-aligned' };
  }
  function morph3x3(src, dst, w, h, erode) {
    for (let y = 0; y < h; y++) {
      const y0 = y > 0 ? y - 1 : 0, y1 = y + 1 < h ? y + 1 : h - 1;
      for (let x = 0; x < w; x++) {
        const x0 = x > 0 ? x - 1 : 0, x1 = x + 1 < w ? x + 1 : w - 1;
        let acc = erode ? 1 : 0;
        for (let yy = y0; yy <= y1; yy++) {
          const row = yy * w;
          for (let xx = x0; xx <= x1; xx++) if (erode ? !src[row + xx] : src[row + xx]) { acc = erode ? 0 : 1; break; }
          if (erode ? !acc : acc) break;
        }
        dst[y * w + x] = acc;
      }
    }
  }

  function extractForegroundDepthMask(rgba, w, h, saliencyRes, plaqueRect) {
    const rej = (reason, metrics) => ({ eligible: false, reason, metrics: metrics || {} });
    const buf = extractLab(rgba, w, h, 160, 96);
    if (!buf || buf.w < 12 || buf.h < 12) return rej('invalid-input');
    const { w: bw, h: bh, L, A, B, valid } = buf;
    const n = bw * bh;

    // Gate 1: 四周边框背景纯度 (< 0.60 否决)
    const band = Math.max(2, Math.round(Math.min(bw, bh) * 0.05));
    const bIdx = [];
    for (let y = 0; y < bh; y++) {
      const yEdge = y < band || y >= bh - band, row = y * bw;
      for (let x = 0; x < bw; x++) if ((yEdge || x < band || x >= bw - band) && valid[row + x]) bIdx.push(row + x);
    }
    if (bIdx.length < 16) return rej('gate1-insufficient-border');

    const bins = new Map();
    let bestK = '', bestC = 0;
    for (let i = 0; i < bIdx.length; i++) {
      const p = bIdx[i];
      const k = `${Math.round(L[p] / 14)}:${Math.round((A[p] + 128) / 14)}:${Math.round((B[p] + 128) / 14)}`;
      let e = bins.get(k);
      if (!e) { e = [0, 0, 0, 0]; bins.set(k, e); }
      e[0]++; e[1] += L[p]; e[2] += A[p]; e[3] += B[p];
      if (e[0] > bestC) { bestC = e[0]; bestK = k; }
    }
    const sb = bins.get(bestK);
    let bgL = sb[1] / sb[0], bgA = sb[2] / sb[0], bgB = sb[3] / sb[0];
    let inC = 0, rL = 0, rA = 0, rB = 0, dSum = 0;
    for (let i = 0; i < bIdx.length; i++) {
      const p = bIdx[i], d = Math.hypot(L[p] - bgL, A[p] - bgA, B[p] - bgB);
      if (d <= 20) { inC++; rL += L[p]; rA += A[p]; rB += B[p]; dSum += d; }
    }
    if (inC > 0) { bgL = rL / inC; bgA = rA / inC; bgB = rB / inC; }
    const inRatio = inC / bIdx.length, bgSp = inC > 0 ? dSum / inC : 99;
    const borderPurity = r4(clamp(inRatio * clamp(1 - bgSp / 42, 0.35, 1, 0.5), 0, 1, 0));
    if (borderPurity < 0.60) return rej('gate1-border-impurity', { borderPurity, inlierRatio: r4(inRatio), bgSpread: r2(bgSp) });

    // Gate 2: 前后景 Lab 欧氏分离 + 3x3 开闭去噪 + 面积比 (12%-55%) & Lab 距 >= 22
    const thSq = Math.pow(clamp(16 + bgSp * 1.6, 18, 34, 20), 2);
    const rawM = new Uint8Array(n), tmpM = new Uint8Array(n), clnM = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (!valid[i]) continue;
      const dL = L[i] - bgL, dA = A[i] - bgA, dB = B[i] - bgB;
      if (dL * dL + dA * dA + dB * dB >= thSq) rawM[i] = 1;
    }
    morph3x3(rawM, tmpM, bw, bh, true); morph3x3(tmpM, clnM, bw, bh, false);
    morph3x3(clnM, tmpM, bw, bh, false); morph3x3(tmpM, clnM, bw, bh, true);

    let fgC = 0, bgC = 0, fL = 0, fA = 0, fB = 0, bL = 0, bA = 0, bB = 0;
    for (let i = 0; i < n; i++) {
      if (!valid[i]) continue;
      if (clnM[i]) { fgC++; fL += L[i]; fA += A[i]; fB += B[i]; }
      else { bgC++; bL += L[i]; bA += A[i]; bB += B[i]; }
    }
    const fgAreaRatio = r4(fgC / Math.max(1, buf.cnt));
    if (fgC < 16 || bgC < 16 || fgAreaRatio < 0.12 || fgAreaRatio > 0.55) return rej('gate2-area-out-of-range', { borderPurity, fgAreaRatio });
    const labSeparation = r2(Math.hypot(fL / fgC - bL / bgC, fA / fgC - bA / bgC, fB / fgC - bB / bgC));
    if (labSeparation < 22) return rej('gate2-low-lab-separation', { borderPurity, fgAreaRatio, labSeparation });

    // Gate 3: BFS 4-邻域最大连通域占比 >= 80%
    const lbl = new Int32Array(n), q = new Int32Array(n);
    let nextL = 0, bestL = 0, bestA = 0;
    for (let i = 0; i < n; i++) {
      if (!clnM[i] || lbl[i]) continue;
      nextL++; let hd = 0, tl = 0; lbl[i] = nextL; q[tl++] = i;
      while (hd < tl) {
        const cur = q[hd++], cx = cur % bw, cy = (cur - cx) / bw;
        if (cx > 0 && clnM[cur - 1] && !lbl[cur - 1]) { lbl[cur - 1] = nextL; q[tl++] = cur - 1; }
        if (cx + 1 < bw && clnM[cur + 1] && !lbl[cur + 1]) { lbl[cur + 1] = nextL; q[tl++] = cur + 1; }
        if (cy > 0 && clnM[cur - bw] && !lbl[cur - bw]) { lbl[cur - bw] = nextL; q[tl++] = cur - bw; }
        if (cy + 1 < bh && clnM[cur + bw] && !lbl[cur + bw]) { lbl[cur + bw] = nextL; q[tl++] = cur + bw; }
      }
      if (tl > bestA) { bestA = tl; bestL = nextL; }
    }
    const largestCcRatio = r4(bestA / fgC);
    if (largestCcRatio < 0.80) return rej('gate3-fragmented-foreground', { borderPurity, fgAreaRatio, labSeparation, largestCcRatio });
    const mainM = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (lbl[i] === bestL) mainM[i] = 1;

    const pr = plaqueRect && typeof plaqueRect === 'object' ? plaqueRect : { x: 0.24, y: 0.64, w: 0.34, h: 0.22 };
    const px = pr.x > 1.01 || pr.y > 1.01 || pr.w > 1.01 || pr.h > 1.01;
    const x0 = Math.max(0, Math.floor((px ? pr.x / Math.max(1, w) : clamp(pr.x, 0, 1, 0.24)) * bw));
    const y0 = Math.max(0, Math.floor((px ? pr.y / Math.max(1, h) : clamp(pr.y, 0, 1, 0.64)) * bh));
    const x1 = Math.min(bw, Math.ceil((px ? (pr.x + pr.w) / Math.max(1, w) : clamp(pr.x + pr.w, 0, 1, 0.58)) * bw));
    const y1 = Math.min(bh, Math.ceil((px ? (pr.y + pr.h) / Math.max(1, h) : clamp(pr.y + pr.h, 0, 1, 0.86)) * bh));
    let pPx = 0, oPx = 0;
    for (let y = y0; y < y1; y++) { const row = y * bw; for (let x = x0; x < x1; x++) { pPx++; if (mainM[row + x]) oPx++; } }
    const overlapRatio = r4(oPx / Math.max(1, pPx));
    if (overlapRatio < 0.10) return rej('gate4-overlap-too-low', { borderPurity, fgAreaRatio, labSeparation, largestCcRatio, overlapRatio });
    if (overlapRatio > 0.38) return rej('gate4-overlap-too-high', { borderPurity, fgAreaRatio, labSeparation, largestCcRatio, overlapRatio });
    const s0 = new Float32Array(n), s1 = new Float32Array(n), s2 = new Float32Array(n);
    for (let i = 0; i < n; i++) s0[i] = mainM[i] ? 1 : 0;
    blur3x3(s0, bw, bh, s1, s2); blur3x3(s2, bw, bh, s1, s0);
    const alphaMask = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) alphaMask[i] = Math.round(clamp((mainM[i] ? Math.max(s0[i], s2[i]) : s0[i] * 0.72) * 255, 0, 255, 0));
    const salB = saliencyRes && Number.isFinite(saliencyRes.confidence) ? saliencyRes.confidence * 0.12 : 0.06;
    const confidence = r3(clamp(borderPurity * 0.38 + largestCcRatio * 0.32 + clamp((labSeparation - 22) / 45, 0, 1, 0.5) * 0.24 + salB, 0, 1, 0.75));
    return { eligible: true, width: bw, height: bh, alphaMask, overlapRatio, borderPurity, largestCcRatio, fgAreaRatio, labSeparation, confidence };
  }

  const makeMood = (id, targetApcaLc, auxApcaLc, minWcagRatio, exposureBias, readingAlphaBias, edgeOpenness, lightFieldGain, agxKnee, agxShoulder, bokehStrength, saturationScale, depthSandwichAllowed, homePlaqueEmphasis, compositionBias) =>
    Object.freeze({ id, targetApcaLc, auxApcaLc, minWcagRatio, exposureBias, readingAlphaBias, edgeOpenness, lightFieldGain, agxKnee, agxShoulder, bokehStrength, saturationScale, depthSandwichAllowed, homePlaqueEmphasis, compositionBias });
  const DIRECTOR_MOOD_IDS = Object.freeze(['auto', 'editorial', 'focus', 'immersive']);
  const DIRECTOR_MOODS = Object.freeze({
    auto: makeMood('auto', 85, 64, 7.0, 0.0, 0.0, 1.0, 1.0, 0.82, 0.28, 0.28, 1.0, true, 1.0, 0.88),
    editorial: makeMood('editorial', 84, 64, 6.8, 0.06, -0.02, 1.18, 0.92, 0.84, 0.32, 0.46, 1.03, true, 1.25, 1.0),
    focus: makeMood('focus', 90, 68, 7.8, -0.10, 0.05, 0.72, 1.32, 0.72, 0.22, 0.16, 0.88, false, 0.75, 0.65),
    immersive: makeMood('immersive', 72, 62, 5.2, 0.12, -0.07, 1.38, 0.72, 0.88, 0.34, 0.64, 1.05, true, 1.10, 0.96),
  });
  function normalizeDirectorMood(mood) {
    const m = typeof mood === 'string' ? mood.trim().toLowerCase() : 'auto';
    return DIRECTOR_MOODS[m] ? m : 'auto';
  }
  function resolveDirectorMoodProfile(mood, dna, isDarkHost) {
    const id = normalizeDirectorMood(mood), base = DIRECTOR_MOODS[id], d = dna && typeof dna === 'object' ? dna : {}, dark = Boolean(isDarkHost);
    const arch = typeof d.archetype === 'string' ? d.archetype : (dark ? 'dark-neon' : 'minimal-editorial');
    const pressure = detectCrossPolarityPressure(d, dark), topG = clamp(d.topRowGlare, 0, 1, dark ? 0.2 : 0.75);
    let expB = base.exposureBias, lfG = base.lightFieldGain, knee = base.agxKnee, bokeh = base.bokehStrength, hint = id;
    if (id === 'auto') {
      if (arch === 'bright-scenic' && dark) { expB -= 0.06; lfG = 1.24; knee = 0.74; bokeh = 0.34; hint = 'focus'; }
      else if (arch === 'minimal-editorial') { expB += 0.04; lfG = 0.86; knee = 0.86; bokeh = 0.36; hint = 'editorial'; }
      else if (arch === 'dark-neon' && dark) { expB += 0.05; lfG = 0.90; knee = 0.86; bokeh = 0.42; hint = 'immersive'; }
      else if (arch === 'anime-vibrant') { lfG = 1.08; knee = 0.79; bokeh = 0.38; hint = 'editorial'; }
    }
    if (pressure.shouldNudge && dark) {
      knee = Math.min(knee, clamp(0.82 - pressure.requiredDimRatio * 0.20, 0.66, 0.82, 0.72));
      lfG = clamp(lfG + pressure.requiredDimRatio * 0.25, 0.7, 1.55, lfG);
    } else if (!dark && topG < 0.25) lfG = clamp(lfG + 0.12, 0.7, 1.45, lfG);
    return { ...base, mood: id, resolvedHint: hint, exposureBias: r3(expB), lightFieldGain: r3(lfG), agxKnee: r3(knee), bokehStrength: r3(bokeh), polarityPressure: pressure };
  }

  const exported = {
    APCA_VERSION: '0.0.98G-4g', DIRECTOR_MOOD_IDS, DIRECTOR_MOODS, computeApcaLc, solveApcaSafeReaderAlpha,
    srgbToOklch, oklchToSrgb, rgbToHex, computeSmartSubjectYield, solveSpatialZoneAlphas, analyzeSpatialLuminanceField,
    estimateSpatialZonesFromDna, extractDualPaletteFromRgba, resolveDualPaletteTokens, derivePrismSpectrumTokens,
    classifyWallpaperPersona, analyzeSmartComposition, detectCrossPolarityPressure, extractForegroundDepthMask,
    normalizeDirectorMood, resolveDirectorMoodProfile,
  };

  G.__agPrismWpOpticsVision = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsVision = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
