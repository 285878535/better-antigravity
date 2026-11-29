// Obsidian Prism — Channel 7 v5 智能视觉艺术指导引擎
// Zero external dependencies, zero node:* imports, browser IIFE + CommonJS dual export.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const clamp = (v, lo, hi, fb) => {
    const n = Number(v);
    return Number.isFinite(n) ? (n < lo ? lo : (n > hi ? hi : n)) : fb;
  };
  const r2 = (v) => Number(v.toFixed(2));
  const r3 = (v) => Number(v.toFixed(3));
  const r4 = (v) => Number(v.toFixed(4));

  // 1. APCA-W3 感知对比度引擎 (0.0.98G-4g)
  const APCA_TRC = 2.4, RCO = 0.2126729, GCO = 0.7151522, BCO = 0.0721750;
  const BLK_THRS = 0.022, BLK_CLMP = 1.414, DELTA_Y_MIN = 0.0005;
  const NORM_BG = 0.56, NORM_TXT = 0.57, REV_BG = 0.65, REV_TXT = 0.62;
  const SCALE_APCA = 1.14, LO_CLIP = 0.1, LO_OFF = 0.027;

  const APCA_LUT = new Float64Array(256);
  const SRGB_LUT = new Float64Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    APCA_LUT[i] = Math.pow(c, APCA_TRC);
    SRGB_LUT[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function parseRgb(rgb, fb) {
    if (Array.isArray(rgb) && rgb.length >= 3) return [clamp(rgb[0], 0, 255, 0), clamp(rgb[1], 0, 255, 0), clamp(rgb[2], 0, 255, 0)];
    if (typeof rgb === 'string') {
      const m = /^#?([0-9a-f]{6})$/i.exec(rgb.trim());
      if (m) { const v = parseInt(m[1], 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
    }
    if (rgb && typeof rgb === 'object' && 'r' in rgb) return [clamp(rgb.r, 0, 255, 0), clamp(rgb.g, 0, 255, 0), clamp(rgb.b, 0, 255, 0)];
    return fb ? fb.slice() : [0, 0, 0];
  }

  const apcaCh = (v) => { const c = clamp(v, 0, 255, 0), idx = c | 0; return idx === c ? APCA_LUT[idx] : Math.pow(c / 255, APCA_TRC); };

  function apcaY(rgb) {
    const y = RCO * apcaCh(rgb[0]) + GCO * apcaCh(rgb[1]) + BCO * apcaCh(rgb[2]);
    if (y <= 0) return Math.pow(BLK_THRS, BLK_CLMP);
    return y > BLK_THRS ? y : y + Math.pow(BLK_THRS - y, BLK_CLMP);
  }

  function apcaRaw(txt, bg) {
    const tY = apcaY(txt), bY = apcaY(bg);
    if (Math.abs(bY - tY) < DELTA_Y_MIN) return 0;
    if (bY > tY) {
      const s = (Math.pow(bY, NORM_BG) - Math.pow(tY, NORM_TXT)) * SCALE_APCA;
      return s < LO_CLIP ? 0 : (s - LO_OFF) * 100;
    }
    const s = (Math.pow(bY, REV_BG) - Math.pow(tY, REV_TXT)) * SCALE_APCA;
    return s > -LO_CLIP ? 0 : (s + LO_OFF) * 100;
  }

  function computeApcaLc(txtRgb, bgRgb) {
    return r2(apcaRaw(parseRgb(txtRgb, [236, 236, 239]), parseRgb(bgRgb, [11, 11, 14])));
  }

  // 二分求解最小叠层透明度，保证极性一致且 |Lc| >= targetLc
  function solveApcaSafeReaderAlpha(panelRgb, bgRgb, textRgb, targetLc) {
    const goal = clamp(targetLc !== undefined ? targetLc : 85, 15, 105, 85);
    const panel = parseRgb(panelRgb, [14, 14, 18]);
    const bg = parseRgb(bgRgb, [128, 128, 128]);
    const txt = parseRgb(textRgb, [236, 236, 239]);
    const pLc = apcaRaw(txt, panel);
    const wantPos = pLc >= 0, enforceSign = Math.abs(pLc) >= 12;
    const blend = [0, 0, 0];
    const ok = (a) => {
      const inv = 1 - a;
      blend[0] = panel[0] * a + bg[0] * inv;
      blend[1] = panel[1] * a + bg[1] * inv;
      blend[2] = panel[2] * a + bg[2] * inv;
      const lc = apcaRaw(txt, blend);
      return (!enforceSign || (wantPos ? lc >= 0 : lc <= 0)) && Math.abs(lc) >= goal;
    };
    let lo = 0.06, hi = 0.98;
    if (ok(lo)) return lo;
    if (!ok(hi)) return hi;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      if (ok(mid)) hi = mid; else lo = mid;
    }
    return r4(hi);
  }

  // 共享 CIE Lab (D65) 采样与 3x3 可分离高斯平滑
  const LAB_EPS = 216 / 24389, LAB_K = 24389 / 27;
  const labF = (t) => (t > LAB_EPS ? Math.cbrt(t) : (LAB_K * t + 16) / 116);

  function extractLab(rgba, width, height, maxW, maxH) {
    const rawW = Math.max(1, Math.floor(Number(width) || 0));
    const rawH = Math.max(1, Math.floor(Number(height) || 0));
    if (!rgba || rgba.length < 16 || rawW < 2 || rawH < 2) return null;
    const avail = Math.floor(rgba.length / 4);
    const srcW = Math.min(rawW, avail);
    const srcH = Math.max(1, Math.min(rawH, Math.floor(avail / srcW)));
    if (srcW < 2 || srcH < 2) return null;

    const sc = Math.min(1, maxW / srcW, maxH / srcH);
    const w = Math.max(2, Math.round(srcW * sc)), h = Math.max(2, Math.round(srcH * sc));
    const n = w * h, L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    const skin = new Float32Array(n), valid = new Uint8Array(n);
    const sxStep = srcW / w, syStep = srcH / h;
    let sL = 0, sA = 0, sB = 0, cnt = 0;

    for (let y = 0; y < h; y++) {
      const sRow = Math.min(srcH - 1, Math.floor((y + 0.5) * syStep)) * srcW;
      const dRow = y * w;
      for (let x = 0; x < w; x++) {
        const off = (sRow + Math.min(srcW - 1, Math.floor((x + 0.5) * sxStep))) * 4;
        if (rgba[off + 3] < 20) continue;
        const r = rgba[off], g = rgba[off + 1], b = rgba[off + 2];
        const rl = SRGB_LUT[r], gl = SRGB_LUT[g], bl = SRGB_LUT[b];
        const xn = (0.4124564 * rl + 0.3575761 * gl + 0.1804375 * bl) / 0.95047;
        const yn = 0.2126729 * rl + 0.7151522 * gl + 0.0721750 * bl;
        const zn = (0.0193339 * rl + 0.1191920 * gl + 0.9503041 * bl) / 1.08883;
        const fx = labF(xn > 0 ? xn : 0), fy = labF(yn > 0 ? yn : 0), fz = labF(zn > 0 ? zn : 0);
        const dst = dRow + x;
        const lv = 116 * fy - 16, av = 500 * (fx - fy), bv = 200 * (fy - fz);
        L[dst] = lv; A[dst] = av; B[dst] = bv; valid[dst] = 1;
        sL += lv; sA += av; sB += bv; cnt++;
        const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        skin[dst] = cb >= 77 && cb <= 127 && cr >= 131 && cr <= 175 && r > g && g >= b * 0.75 ? 1.42 : 1.0;
      }
    }
    if (cnt < 4) return null;
    return { w, h, L, A, B, skin, valid, cnt, mL: sL / cnt, mA: sA / cnt, mB: sB / cnt };
  }

  function blur3x3(src, w, h, tmp, out) {
    for (let y = 0; y < h; y++) {
      const r = y * w;
      for (let x = 0; x < w; x++) tmp[r + x] = (src[r + (x > 0 ? x - 1 : 0)] + src[r + x] * 2 + src[r + (x + 1 < w ? x + 1 : w - 1)]) * 0.25;
    }
    for (let y = 0; y < h; y++) {
      const ym = (y > 0 ? y - 1 : 0) * w, yc = y * w, yp = (y + 1 < h ? y + 1 : h - 1) * w;
      for (let x = 0; x < w; x++) out[yc + x] = (tmp[ym + x] + tmp[yc + x] * 2 + tmp[yp + x]) * 0.25;
    }
  }

  // 2. 混合显著性构图避让引擎 (FT + smartcrop 启发式 + 闭式避让, <15ms)
  function analyzeSmartComposition(rgba, w, h, layoutMetrics) {
    const nowFn = typeof performance !== 'undefined' && typeof performance.now === 'function' ? () => performance.now() : () => Date.now();
    const t0 = nowFn();
    const fb = {
      focalX: 0.5, focalY: 0.42, saliencyBox: { x: 0.25, y: 0.18, w: 0.5, h: 0.56 },
      confidence: 0, objectPositionX: 50, objectPositionY: 42, objectPositionCss: '50% 42%',
      avoidanceMode: 'center-balanced', elapsedMs: 0,
    };
    const buf = extractLab(rgba, w, h, 128, 72);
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
        const sat = Math.hypot(A[i], B[i]);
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
    return {
      focalX: r4(focalX), focalY: r4(focalY), saliencyBox, confidence,
      objectPositionX: objX, objectPositionY: objY, objectPositionCss: `${objX}% ${objY}%`,
      avoidanceMode: k < 0.2 ? 'center-balanced' : mode,
      elapsedMs: r2(Math.max(0, nowFn() - t0)),
    };
  }

  // 3. 跨极性双轨压暗压力检测（仅出轻建议，绝不强翻宿主主题）
  function detectCrossPolarityPressure(dna, isDarkHost) {
    const dark = Boolean(isDarkHost);
    const d = dna && typeof dna === 'object' ? dna : {};
    const mL = clamp(d.meanLuma, 0, 1, dark ? 0.14 : 0.78);
    const p85 = clamp(d.p85Luma, 0, 1, mL), p15 = clamp(d.p15Luma, 0, 1, mL);
    const topG = clamp(d.topRowGlare, 0, 1, mL);
    let ratio, gap;
    if (dark) {
      const sig = mL * 0.52 + p85 * 0.36 + topG * 0.12;
      gap = clamp(sig - 0.16, 0, 1, 0);
      ratio = clamp((sig - 0.26) / 0.68, 0, 1, 0);
    } else {
      const sig = mL * 0.60 + p15 * 0.40;
      gap = clamp(0.84 - sig, 0, 1, 0);
      ratio = clamp((0.60 - sig) / 0.58, 0, 1, 0);
    }
    const r = r3(ratio), nudge = r > 0.35;
    return {
      shouldNudge: nudge, requiredDimRatio: r, recommendedPolarity: dark ? 'light' : 'dark',
      toneContrastGap: r3(gap),
      reason: nudge ? (dark ? 'bright-artwork-on-dark-host' : 'dark-artwork-on-light-host') : 'polarity-aligned',
    };
  }

  // 4. 4 重严苛门控前景景深夹层提取（Tier 2 自动彩蛋，防翻车零锯齿）
  function morph3x3(src, dst, w, h, erode) {
    for (let y = 0; y < h; y++) {
      const y0 = y > 0 ? y - 1 : 0, y1 = y + 1 < h ? y + 1 : h - 1;
      for (let x = 0; x < w; x++) {
        const x0 = x > 0 ? x - 1 : 0, x1 = x + 1 < w ? x + 1 : w - 1;
        let acc = erode ? 1 : 0;
        for (let yy = y0; yy <= y1; yy++) {
          const row = yy * w;
          for (let xx = x0; xx <= x1; xx++) {
            const v = src[row + xx];
            if (erode ? !v : v) { acc = erode ? 0 : 1; break; }
          }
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

    // Gate 4: 铭牌压字几何重叠率必须在 10%-38%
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

    // 2px 柔和距离羽化
    const s0 = new Float32Array(n), s1 = new Float32Array(n), s2 = new Float32Array(n);
    for (let i = 0; i < n; i++) s0[i] = mainM[i] ? 1 : 0;
    blur3x3(s0, bw, bh, s1, s2); blur3x3(s2, bw, bh, s1, s0);
    const alphaMask = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) alphaMask[i] = Math.round(clamp((mainM[i] ? Math.max(s0[i], s2[i]) : s0[i] * 0.72) * 255, 0, 255, 0));

    const salB = saliencyRes && Number.isFinite(saliencyRes.confidence) ? saliencyRes.confidence * 0.12 : 0.06;
    const confidence = r3(clamp(borderPurity * 0.38 + largestCcRatio * 0.32 + clamp((labSeparation - 22) / 45, 0, 1, 0.5) * 0.24 + salB, 0, 1, 0.75));
    return { eligible: true, width: bw, height: bh, alphaMask, overlapRatio, borderPurity, largestCcRatio, fgAreaRatio, labSeparation, confidence };
  }

  // 5. 4 档策展导演气质预设表 (DIRECTOR_MOODS)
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
    const id = normalizeDirectorMood(mood), base = DIRECTOR_MOODS[id];
    const d = dna && typeof dna === 'object' ? dna : {};
    const dark = Boolean(isDarkHost);
    const arch = typeof d.archetype === 'string' ? d.archetype : (dark ? 'dark-neon' : 'minimal-editorial');
    const pressure = detectCrossPolarityPressure(d, dark);
    const topG = clamp(d.topRowGlare, 0, 1, dark ? 0.2 : 0.75);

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
    } else if (!dark && topG < 0.25) {
      lfG = clamp(lfG + 0.12, 0.7, 1.45, lfG);
    }

    return { ...base, mood: id, resolvedHint: hint, exposureBias: r3(expB), lightFieldGain: r3(lfG), agxKnee: r3(knee), bokehStrength: r3(bokeh), polarityPressure: pressure };
  }

  const exported = {
    APCA_VERSION: '0.0.98G-4g',
    DIRECTOR_MOOD_IDS,
    DIRECTOR_MOODS,
    computeApcaLc,
    solveApcaSafeReaderAlpha,
    analyzeSmartComposition,
    detectCrossPolarityPressure,
    extractForegroundDepthMask,
    normalizeDirectorMood,
    resolveDirectorMoodProfile,
  };

  G.__agPrismWpOpticsVision = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsVision = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
