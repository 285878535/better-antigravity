// Obsidian Prism — Channel 7 v4 64x36 Visual DNA Analyzer & 12-Grid Heatmap Module
// Single-pass TypedArray pixel scanner: 12-grid luma/sat, 4 archetypes, upper-mid portrait saliency, 4 swatches & 8 toneKeys.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const colorMod =
    G.__agPrismWpOpticsColor ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsColor) ||
    (typeof require === 'function' ? require('./optics-color.js') : null);

  const {
    SRGB_LUT,
    clampNum,
    linearToSrgb255,
    rgbToOklch,
    oklchToRgb,
    oklchToRgbGamutSafe,
    rgbToHex,
    hueDistance,
    evaluateUglyColorPenalty,
    classifyToneKey,
    computeApcaLc,
    solveApcaSafeReaderAlpha,
    computeHueDistributionStats,
    classifyWallpaperPersona,
  } = colorMod;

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

  function extractForegroundDepthMask(rgba, w, h, saliencyRes, plaqueRect) {
    const vm = getVisionMod();
    if (vm && typeof vm.extractForegroundDepthMask === 'function') {
      return vm.extractForegroundDepthMask(rgba, w, h, saliencyRes, plaqueRect);
    }
    return { eligible: false, reason: 'vision-module-unavailable', metrics: {} };
  }

  function fallbackPolarityPressure(dnaSummary, isDarkHost) {
    const vm = getVisionMod();
    if (vm && typeof vm.detectCrossPolarityPressure === 'function') {
      return vm.detectCrossPolarityPressure(dnaSummary, isDarkHost);
    }
    const meanL = clampNum(dnaSummary && dnaSummary.meanLuma, 0, 1, isDarkHost ? 0.14 : 0.78);
    const p85 = clampNum(dnaSummary && dnaSummary.p85Luma, 0, 1, meanL);
    const p15 = clampNum(dnaSummary && dnaSummary.p15Luma, 0, 1, meanL);
    const topGlare = clampNum(dnaSummary && dnaSummary.topRowGlare, 0, 1, meanL);
    const ratio = isDarkHost
      ? clampNum((meanL * 0.52 + p85 * 0.36 + topGlare * 0.12 - 0.26) / 0.68, 0, 1, 0)
      : clampNum((0.60 - (meanL * 0.60 + p15 * 0.40)) / 0.58, 0, 1, 0);
    const gap = isDarkHost
      ? clampNum(meanL * 0.52 + p85 * 0.36 + topGlare * 0.12 - 0.16, 0, 1, 0)
      : clampNum(0.84 - (meanL * 0.60 + p15 * 0.40), 0, 1, 0);
    const r = Number(ratio.toFixed(3));
    return {
      shouldNudge: r > 0.35,
      requiredDimRatio: r,
      recommendedPolarity: isDarkHost ? 'light' : 'dark',
      toneContrastGap: Number(gap.toFixed(3)),
      reason: r > 0.35 ? (isDarkHost ? 'bright-artwork-on-dark-host' : 'dark-artwork-on-light-host') : 'polarity-aligned',
    };
  }

  function computeDnaApcaDiagnostics(meanLuma, p85Luma, p15Luma, isLight) {
    const panelRgb = isLight ? [244, 247, 251] : [11, 11, 14];
    const fgRgb = isLight ? [15, 23, 42] : [236, 236, 239];
    const effWallLuma = isLight ? meanLuma * 0.55 + p15Luma * 0.45 : meanLuma * 0.55 + p85Luma * 0.45;
    const gray = typeof linearToSrgb255 === 'function' ? linearToSrgb255(effWallLuma) : Math.round(clampNum(effWallLuma, 0, 1, 0.5) * 255);
    const wallRgb = [gray, gray, gray];
    const rawWallLc = typeof computeApcaLc === 'function' ? computeApcaLc(fgRgb, wallRgb) : 0;
    const readerSurfaceLc = typeof computeApcaLc === 'function' ? computeApcaLc(fgRgb, panelRgb) : (isLight ? 98 : -96);
    const minSafeAlpha = typeof solveApcaSafeReaderAlpha === 'function'
      ? solveApcaSafeReaderAlpha(panelRgb, wallRgb, fgRgb, 85)
      : 0.82;
    return {
      rawWallLc,
      readerSurfaceLc,
      minSafeAlpha,
      targetLc: 85,
      meetsFloor: Math.abs(readerSurfaceLc) >= 85,
    };
  }

  function selectRecommendedDirectorMood(archetype, polarityPressure, edgeDensity, isLight, smartComp) {
    if (polarityPressure && polarityPressure.shouldNudge) return 'focus';
    if (archetype === 'minimal-editorial') return 'editorial';
    if (archetype === 'dark-neon' && !isLight && edgeDensity < 0.08) return 'immersive';
    if (archetype === 'anime-vibrant' && smartComp && smartComp.confidence >= 0.42) return 'editorial';
    return 'auto';
  }

  function buildDefaultSmartComposition(focal) {
    const fx = clampNum(focal && focal.fx, 0.12, 0.88, 0.5);
    const fy = clampNum(focal && focal.fy, 0.15, 0.85, 0.42);
    const objX = Math.round(fx * 100);
    const objY = Math.round(fy * 100);
    return {
      focalX: Number(fx.toFixed(4)),
      focalY: Number(fy.toFixed(4)),
      saliencyBox: { x: 0.25, y: 0.18, w: 0.5, h: 0.56 },
      confidence: 0,
      objectPositionX: objX,
      objectPositionY: objY,
      objectPositionCss: `${objX}% ${objY}%`,
      avoidanceMode: 'center-balanced',
      elapsedMs: 0,
    };
  }

  // Unified mediaKey rule shared across client / backend / Studio
  function computeMediaKey(slotOrSource, slotKeyOrIsLight) {
    const isLight = typeof slotKeyOrIsLight === 'string'
      ? slotKeyOrIsLight === 'light'
      : Boolean(slotKeyOrIsLight);
    const obj = slotOrSource && typeof slotOrSource === 'object' ? slotOrSource : {};
    const src = obj.source && typeof obj.source === 'object' ? obj.source : obj;
    const kind = typeof src.kind === 'string' ? src.kind : 'builtin';
    if (kind === 'steam' && typeof src.steamId === 'string' && src.steamId.trim()) {
      return `steam:${src.steamId.trim()}`;
    }
    if (kind === 'local') {
      const assetId = typeof src.assetId === 'string' && src.assetId.trim() ? src.assetId.trim() : '';
      if (assetId) return `local:${assetId}`;
      const p = typeof src.path === 'string' ? src.path.trim() : '';
      return `path:${p.toLowerCase()}`;
    }
    if (kind === 'none') return 'none';
    const bid = typeof src.builtinId === 'string' && src.builtinId.trim()
      ? src.builtinId.trim()
      : (isLight ? 'daylight-blinds' : 'obsidian-caustics');
    return `builtin:${bid}`;
  }

  function buildFallbackPalette(accentRgb, isLight) {
    const seed0 = accentRgb || [91, 137, 214];
    const seeds = [seed0, [155, 114, 203], [217, 119, 87], [80, 163, 123]];
    return {
      meanLuma: isLight ? 0.78 : 0.12,
      p85Luma: isLight ? 0.88 : 0.22,
      p15Luma: isLight ? 0.62 : 0.04,
      swatches: seeds.map((s) => ({ rgb: s.slice(), hex: rgbToHex(s), oklch: rgbToOklch(s) })),
    };
  }

  function buildFallbackDna(accentRgb, isLight) {
    const pal = buildFallbackPalette(accentRgb, isLight);
    const baseL = pal.meanLuma;
    const gridLuma = [
      [baseL, baseL, baseL, baseL],
      [baseL, baseL, baseL, baseL],
      [baseL, baseL, baseL, baseL],
    ];
    const gridSat = [
      [0.06, 0.06, 0.06, 0.06],
      [0.06, 0.06, 0.06, 0.06],
      [0.06, 0.06, 0.06, 0.06],
    ];
    const archetype = isLight ? 'minimal-editorial' : 'dark-neon';
    const baseRgb = (pal.swatches[0] && pal.swatches[0].rgb) || [91, 137, 214];
    const edgeRgb = baseRgb.slice();
    const trBase = isLight ? [242, 245, 249] : [16, 19, 27];
    const topRightRgb = [
      Math.round(trBase[0] * 0.85 + edgeRgb[0] * 0.15),
      Math.round(trBase[1] * 0.85 + edgeRgb[1] * 0.15),
      Math.round(trBase[2] * 0.85 + edgeRgb[2] * 0.15),
    ];
    const warmth = Number(((edgeRgb[0] - edgeRgb[2]) / 255).toFixed(3));
    const focal = { fx: 0.5, fy: 0.42 };
    const smartComposition = buildDefaultSmartComposition(focal);
    const polarityPressure = fallbackPolarityPressure({ meanLuma: pal.meanLuma, p85Luma: pal.p85Luma, p15Luma: pal.p15Luma, topRowGlare: baseL }, !isLight);
    const apcaDiagnostics = computeDnaApcaDiagnostics(pal.meanLuma, pal.p85Luma, pal.p15Luma, isLight);
    const baseOk = rgbToOklch(baseRgb), fbMeanC = Number(clampNum(baseOk.C, 0, 0.4, 0.06).toFixed(4));
    const fbHueR = fbMeanC >= 0.025 ? 0.55 : 0, fbTop2 = fbMeanC >= 0.025 ? 0.65 : 0, fbActH = fbMeanC >= 0.025 ? 3 : 0;
    const fbPersona = classifyWallpaperPersona({ meanChroma: fbMeanC, p95Chroma: fbMeanC, hueConcentration: fbHueR, top2HueCoverage: fbTop2, activeHueCount: fbActH }, isLight);
    const fbChromaProfile = {
      meanChroma: fbMeanC, p88Chroma: fbMeanC, p95Chroma: fbMeanC, effChroma: fbMeanC, maxChroma: fbMeanC,
      hueConcentration: fbHueR, top2HueCoverage: fbTop2, activeHueCount: fbActH, realSwatchCount: 1, persona: fbPersona,
    };
    return {
      meanLuma: pal.meanLuma, p85Luma: pal.p85Luma, p15Luma: pal.p15Luma,
      meanChroma: fbMeanC, p95Chroma: fbMeanC, effChroma: fbMeanC,
      hueConcentration: fbHueR, top2HueCoverage: fbTop2, activeHueCount: fbActH,
      persona: fbPersona, chromaProfile: fbChromaProfile,
      highSatRatio: 0.08, edgeDensity: 0.04, pixelCount: 0, gridLuma, gridSat,
      topRowGlare: baseL, colGlare: [baseL, baseL, baseL, baseL],
      edgeTemp: {
        top: { rgb: edgeRgb.slice(), warmth }, right: { rgb: edgeRgb.slice(), warmth },
        bottom: { rgb: edgeRgb.slice(), warmth }, left: { rgb: edgeRgb.slice(), warmth },
      },
      edgeColors: { top: edgeRgb.slice(), right: edgeRgb.slice(), bottom: edgeRgb.slice(), left: edgeRgb.slice() },
      topRightRgb, focal, smartComposition, polarityPressure,
      recommendedDirectorMood: selectRecommendedDirectorMood(archetype, polarityPressure, 0.04, isLight, smartComposition),
      apcaDiagnostics, swatches: pal.swatches, toneKey: classifyToneKey(baseRgb, 0.06), archetype,
      groundRgb: baseRgb.slice(), groundHex: rgbToHex(baseRgb), groundOklch: baseOk,
      groundHue: baseOk.H, groundCoverage: 1, figureAccents: [],
      recommendedStage: 'melt', recommendedExposure: isLight ? 0.34 : 0.40,
      recommendedFocal: 'auto', recommendedTopSpanPx: isLight ? 96 : 82,
    };
  }

  // Zero-AI single-pass edge-gradient + saturation saliency focal detector
  function analyzeImageSaliency(rgbaData, width, height) {
    const w = Math.max(1, Math.floor(Number(width) || 0));
    const h = Math.max(1, Math.floor(Number(height) || 0));
    if (!rgbaData || rgbaData.length < 16) return { fx: 0.5, fy: 0.42 };
    const totalPixels = Math.min(w * h, Math.floor(rgbaData.length / 4));
    if (totalPixels < 4) return { fx: 0.5, fy: 0.42 };
    const effW = Math.min(w, totalPixels);
    const effH = Math.max(1, Math.floor(totalPixels / effW));
    const luma = new Float32Array(effW * effH);
    const sat = new Float32Array(effW * effH);
    const skin = new Float32Array(effW * effH);

    for (let i = 0; i < effW * effH; i++) {
      const idx = i * 4;
      const r = rgbaData[idx];
      const g = rgbaData[idx + 1];
      const b = rgbaData[idx + 2];
      const a = rgbaData[idx + 3];
      if (a < 20) continue;
      luma[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      sat[i] = (mx - mn) / 255;
      const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
      skin[i] = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 ? 1.25 : 1.0;
    }

    let sumW = 0;
    let sumWX = 0;
    let sumWY = 0;
    for (let y = 0; y < effH; y++) {
      const rowOff = y * effW;
      const nextRowOff = y + 1 < effH ? (y + 1) * effW : rowOff;
      for (let x = 0; x < effW; x++) {
        const cur = rowOff + x;
        const right = x + 1 < effW ? cur + 1 : cur;
        const down = nextRowOff + x;
        const gx = Math.abs(luma[right] - luma[cur]);
        const gy = Math.abs(luma[down] - luma[cur]);
        const sal = ((gx + gy) * 1.15 + sat[cur] * 0.48) * skin[cur];
        if (sal < 0.065) continue;
        const weight = sal * sal;
        sumW += weight;
        sumWX += weight * ((x + 0.5) / effW);
        sumWY += weight * ((y + 0.5) / effH);
      }
    }
    if (sumW <= 1e-5) return { fx: 0.5, fy: 0.42 };
    return {
      fx: clampNum(sumWX / sumW, 0.12, 0.88, 0.5),
      fy: clampNum(sumWY / sumW, 0.15, 0.85, 0.42),
    };
  }

  // Single-pass 64x36 Visual DNA Analyzer (<3ms):
  // - 4x3 (12-grid) luma & saturation matrices, topRowGlare, colGlare, 4-edge color temperatures
  // - Upper-mid character/portrait weighted saliency (fx, fy) with y in [0.15, 0.55] boost
  // - 4 hue-separated OKLCH swatches + canonical toneKey
  // - 4-archetype optical director classification & auto-curated stage/exposure/focal/topSpan
  function analyzeArtworkDna(rgbaData, width, height, opts = {}) {
    const isLight = Boolean(opts && opts.isLight);
    const fallbackAccent = (opts && opts.fallbackAccentRgb) || [91, 137, 214];
    const reqW = Math.max(1, Math.floor(Number(width) || 64));
    const reqH = Math.max(1, Math.floor(Number(height) || 36));
    if (!rgbaData || rgbaData.length < 16) {
      return buildFallbackDna(fallbackAccent, isLight);
    }
    const maxPixels = Math.floor(rgbaData.length / 4);
    const totalPixels = Math.min(reqW * reqH, maxPixels);
    if (totalPixels < 4) {
      return buildFallbackDna(fallbackAccent, isLight);
    }
    const effW = totalPixels === reqW * reqH ? reqW : Math.min(reqW, totalPixels);
    const effH = Math.max(1, Math.floor(totalPixels / effW));
    const count = effW * effH;

    const percepLuma = new Float32Array(count);
    const satArr = new Float32Array(count);
    const skinArr = new Float32Array(count);
    const lumas = new Float64Array(count);
    const chromas = new Float32Array(count);
    const hueBin24 = new Float64Array(24);

    const gLumaSum = new Float64Array(12);
    const gSatSum = new Float64Array(12);
    const gCnt = new Int32Array(12);

    let topR = 0, topG = 0, topB = 0, topN = 0;
    let rightR = 0, rightG = 0, rightB = 0, rightN = 0;
    let botR = 0, botG = 0, botB = 0, botN = 0;
    let leftR = 0, leftG = 0, leftB = 0, leftN = 0;
    let trR = 0, trG = 0, trB = 0, trN = 0;

    // 13 hue bins (-1 neutral + 0..11 chromatic) x 3 lightness bins = 39 flat slots (0 GC allocations)
    const bkR = new Float64Array(39);
    const bkG = new Float64Array(39);
    const bkB = new Float64Array(39);
    const bkW = new Float64Array(39);
    const bkCnt = new Int32Array(39);
    // Ground Canopy (area-weighted 13 bins) + compact per-pixel OKLab cache for Figure Saliency pass
    const grR = new Float64Array(13), grG = new Float64Array(13), grB = new Float64Array(13), grCnt = new Int32Array(13);
    const pxL = new Float32Array(count), pxA = new Float32Array(count), pxB = new Float32Array(count);
    const pxC = new Float32Array(count), pxH = new Float32Array(count);
    const pxR = new Uint8Array(count), pxG = new Uint8Array(count), pxB2 = new Uint8Array(count);

    let chromaSum = 0;
    let maxChroma = 0;
    let hueCosSum = 0;
    let hueSinSum = 0;
    let hueWeightSum = 0;
    let highSatCnt = 0;
    let vividCnt = 0;
    let validCnt = 0;
    let lumaSum = 0;

    const topBand = Math.max(1, Math.ceil(effH * 0.16));
    const botBand = Math.max(0, effH - topBand);
    const sideBand = Math.max(1, Math.ceil(effW * 0.14));
    const rightBand = Math.max(0, effW - sideBand);
    const trStartX = Math.min(effW - 1, Math.floor(effW * 0.78));
    const trEndY = Math.max(1, Math.ceil(effH * 0.12));
    const RAD_TO_DEG = 180 / Math.PI;

    for (let y = 0; y < effH; y++) {
      const gRow = Math.min(2, ((y * 3) / effH) | 0);
      const gRowOff = gRow * 4;
      const rowOff = y * effW;
      const inTop = y < topBand;
      const inBot = y >= botBand;
      const inTrY = y < trEndY;
      for (let x = 0; x < effW; x++) {
        const i = rowOff + x;
        const off = i * 4;
        const a = rgbaData[off + 3];
        if (a < 20) continue;
        const r = rgbaData[off];
        const g = rgbaData[off + 1];
        const b = rgbaData[off + 2];

        const rl = SRGB_LUT[r];
        const gl = SRGB_LUT[g];
        const bl = SRGB_LUT[b];
        const relL = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
        const pL = (0.299 * r + 0.587 * g + 0.114 * b) * (1 / 255);
        const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
        const hsvSat = (mx - mn) * (1 / 255);

        const lm = 0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl;
        const mm = 0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl;
        const sm = 0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl;
        const l_ = Math.cbrt(lm > 0 ? lm : 0);
        const m_ = Math.cbrt(mm > 0 ? mm : 0);
        const s_ = Math.cbrt(sm > 0 ? sm : 0);
        const okL = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
        const okA = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
        const okB = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
        const okC = Math.sqrt(okA * okA + okB * okB);
        let okH = Math.atan2(okB, okA) * RAD_TO_DEG;
        if (okH < 0) okH += 360;

        percepLuma[i] = pL;
        satArr[i] = hsvSat;
        const cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b;
        skinArr[i] = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 ? 1.35 : 1.0;

        lumas[validCnt] = relL;
        chromas[validCnt] = okC;
        pxL[validCnt] = okL; pxA[validCnt] = okA; pxB[validCnt] = okB;
        pxC[validCnt] = okC; pxH[validCnt] = okH;
        pxR[validCnt] = r; pxG[validCnt] = g; pxB2[validCnt] = b;
        lumaSum += relL;
        validCnt += 1;
        chromaSum += okC;
        if (okC > maxChroma) maxChroma = okC;
        if (okC >= 0.025) {
          hueCosSum += okA;
          hueSinSum += okB;
          hueWeightSum += okC;
          hueBin24[Math.min(23, (okH / 15) | 0)] += okC;
        }
        if (okC >= 0.10 || hsvSat >= 0.42) highSatCnt += 1;
        if (okC >= 0.14 || hsvSat >= 0.58) vividCnt += 1;

        const gIdx = gRowOff + Math.min(3, ((x * 4) / effW) | 0);
        gLumaSum[gIdx] += relL;
        gSatSum[gIdx] += okC;
        gCnt[gIdx] += 1;

        if (inTop) { topR += r; topG += g; topB += b; topN += 1; }
        if (inBot) { botR += r; botG += g; botB += b; botN += 1; }
        if (x < sideBand) { leftR += r; leftG += g; leftB += b; leftN += 1; }
        if (x >= rightBand) { rightR += r; rightG += g; rightB += b; rightN += 1; }
        if (inTrY && x >= trStartX) { trR += r; trG += g; trB += b; trN += 1; }

        const hBin = okC < 0.028 ? 0 : Math.min(11, (okH / 30) | 0) + 1;
        const lBin = okL < 0.333 ? 0 : (okL < 0.666 ? 1 : 2);
        const slotIdx = hBin * 3 + lBin;
        const extremePenalty = okL < 0.14 || okL > 0.94 ? 0.55 : 1.0;
        const wt = (1 + okC * 14) * extremePenalty;
        bkR[slotIdx] += r * wt;
        bkG[slotIdx] += g * wt;
        bkB[slotIdx] += b * wt;
        bkW[slotIdx] += wt;
        bkCnt[slotIdx] += 1;
        grR[hBin] += r; grG[hBin] += g; grB[hBin] += b; grCnt[hBin] += 1;
      }
    }

    if (!validCnt) {
      return buildFallbackDna(fallbackAccent, isLight);
    }

    const sortedLumas = lumas.subarray(0, validCnt);
    sortedLumas.sort();
    const sortedChromas = chromas.subarray(0, validCnt);
    sortedChromas.sort();
    const meanLuma = lumaSum / validCnt;
    const p85Luma = sortedLumas[Math.min(validCnt - 1, Math.floor(validCnt * 0.85))];
    const p15Luma = sortedLumas[Math.floor(validCnt * 0.15)];
    const meanChroma = chromaSum / validCnt;
    const p88Chroma = sortedChromas[Math.min(validCnt - 1, Math.floor(validCnt * 0.88))];
    const p95Chroma = sortedChromas[Math.min(validCnt - 1, Math.floor(validCnt * 0.95))];
    const effChroma = meanChroma * 0.55 + p88Chroma * 0.45;
    const hueConcentration = hueWeightSum > 1e-6
      ? clampNum(Math.hypot(hueCosSum, hueSinSum) / hueWeightSum, 0, 1, 0)
      : 0;
    const hueDist = computeHueDistributionStats(hueBin24, hueWeightSum);
    const top2HueCoverage = hueDist.top2HueCoverage;
    const activeHueCount = hueDist.activeHueCount;
    const persona = classifyWallpaperPersona(
      { meanChroma, p95Chroma, hueConcentration, top2HueCoverage, activeHueCount },
      isLight
    );
    const highSatRatio = highSatCnt / validCnt;
    const vividRatio = vividCnt / validCnt;

    const gridLuma = [[], [], []];
    const gridSat = [[], [], []];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const n = gCnt[idx];
        gridLuma[r][c] = Number((n > 0 ? gLumaSum[idx] / n : meanLuma).toFixed(4));
        gridSat[r][c] = Number((n > 0 ? gSatSum[idx] / n : meanChroma).toFixed(4));
      }
    }
    const topMax = Math.max(gridLuma[0][0], gridLuma[0][1], gridLuma[0][2], gridLuma[0][3]);
    const topAvg = (gridLuma[0][0] + gridLuma[0][1] + gridLuma[0][2] + gridLuma[0][3]) * 0.25;
    const topRowGlare = Number((topMax * 0.65 + topAvg * 0.35).toFixed(4));
    const colGlare = [0, 1, 2, 3].map((c) =>
      Number((gridLuma[0][c] * 0.25 + gridLuma[1][c] * 0.50 + gridLuma[2][c] * 0.25).toFixed(4))
    );

    const finalizeEdge = (er, eg, eb, en) => {
      const rgb = en > 0
        ? [Math.round(er / en), Math.round(eg / en), Math.round(eb / en)]
        : fallbackAccent.slice();
      return {
        rgb,
        warmth: Number(((rgb[0] - rgb[2]) / 255).toFixed(3)),
      };
    };
    const edgeTemp = {
      top: finalizeEdge(topR, topG, topB, topN),
      right: finalizeEdge(rightR, rightG, rightB, rightN),
      bottom: finalizeEdge(botR, botG, botB, botN),
      left: finalizeEdge(leftR, leftG, leftB, leftN),
    };
    const edgeColors = {
      top: edgeTemp.top.rgb.slice(),
      right: edgeTemp.right.rgb.slice(),
      bottom: edgeTemp.bottom.rgb.slice(),
      left: edgeTemp.left.rgb.slice(),
    };
    const topRightRgb = trN > 0
      ? [Math.round(trR / trN), Math.round(trG / trN), Math.round(trB / trN)]
      : edgeTemp.top.rgb.slice();

    // Upper-mid weighted character/foreground saliency (fx, fy) + edge density
    let sumW = 0;
    let sumWX = 0;
    let sumWY = 0;
    let edgeGradSum = 0;
    for (let y = 0; y < effH; y++) {
      const ny = (y + 0.5) / effH;
      const inUpperMid = ny >= 0.15 && ny <= 0.55;
      const upperMidBoost = inUpperMid ? 1.65 : (ny > 0.85 ? 0.65 : 1.0);
      const rowOff = y * effW;
      const nextRowOff = y + 1 < effH ? (y + 1) * effW : rowOff;
      for (let x = 0; x < effW; x++) {
        const cur = rowOff + x;
        const right = x + 1 < effW ? cur + 1 : cur;
        const down = nextRowOff + x;
        const grad = Math.abs(percepLuma[right] - percepLuma[cur]) + Math.abs(percepLuma[down] - percepLuma[cur]);
        edgeGradSum += grad;
        const faceBoost = inUpperMid && (skinArr[cur] > 1.0 || satArr[cur] > 0.28) ? 1.35 : 1.0;
        const sal = (grad * 1.25 + satArr[cur] * 0.52) * skinArr[cur] * upperMidBoost * faceBoost;
        if (sal < 0.065) continue;
        const weight = sal * sal;
        sumW += weight;
        sumWX += weight * ((x + 0.5) / effW);
        sumWY += weight * ny;
      }
    }
    const edgeDensity = Number((edgeGradSum / Math.max(1, count)).toFixed(4));
    const focal = sumW <= 1e-5
      ? { fx: 0.5, fy: 0.42 }
      : {
          fx: clampNum(sumWX / sumW, 0.12, 0.88, 0.5),
          fy: clampNum(sumWY / sumW, 0.15, 0.85, 0.42),
        };

    // 4 hue-separated aesthetic OKLCH swatches
    const ranked = [];
    for (let s = 0; s < 39; s++) {
      const cnt = bkCnt[s];
      if (cnt <= 0 || bkW[s] <= 0) continue;
      const rgb = [Math.round(bkR[s] / bkW[s]), Math.round(bkG[s] / bkW[s]), Math.round(bkB[s] / bkW[s])];
      const oklch = rgbToOklch(rgb);
      const isDullBackdrop = oklch.C < 0.04 && (oklch.L < 0.20 || oklch.L > 0.93);
      const lQual = isDullBackdrop ? 0.14 : (oklch.L >= 0.22 && oklch.L <= 0.88 ? 1.25 : 0.82);
      const pop = Math.pow(cnt, 0.58);
      ranked.push({ rgb, hex: rgbToHex(rgb), oklch, score: pop * (0.26 + oklch.C * 22.0) * lQual });
    }
    ranked.sort((a, b) => b.score - a.score);

    const swatches = [];
    for (let i = 0; i < ranked.length && swatches.length < 4; i++) {
      const cand = ranked[i];
      const dup = swatches.some((s) => {
        const dr = s.rgb[0] - cand.rgb[0];
        const dg = s.rgb[1] - cand.rgb[1];
        const db = s.rgb[2] - cand.rgb[2];
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        let dh = Math.abs(s.oklch.H - cand.oklch.H);
        if (dh > 180) dh = 360 - dh;
        const bothChromatic = s.oklch.C >= 0.028 && cand.oklch.C >= 0.028;
        return dist < 34 || (bothChromatic && dh < 24 && Math.abs(s.oklch.L - cand.oklch.L) < 0.20);
      });
      if (!dup) swatches.push({ rgb: cand.rgb, hex: cand.hex, oklch: cand.oklch });
    }
    const realSwatchCount = swatches.length;
    const baseSwatch = swatches[0] || { rgb: fallbackAccent.slice(), oklch: rgbToOklch(fallbackAccent) };
    const isLowChroma = persona === 'achromatic-silver' || (meanChroma < 0.036 && maxChroma < 0.085);
    const jewelSteps = [0, 32, -34, 152];
    while (swatches.length < 4) {
      const idx = swatches.length;
      let rgb;
      if (isLowChroma) {
        const lStep = clampNum(0.32 + idx * 0.16, 0.24, 0.82, 0.56);
        rgb = oklchToRgbGamutSafe(lStep, 0.012, baseSwatch.oklch.H || 240);
      } else {
        const nextH = ((baseSwatch.oklch.H + jewelSteps[idx % 4]) % 360 + 360) % 360;
        const nextL = clampNum(baseSwatch.oklch.L + (idx % 2 === 0 ? 0.07 : -0.05), 0.36, 0.80, 0.60);
        const nextC = clampNum(Math.max(0.11, baseSwatch.oklch.C * 0.94), 0.10, 0.19, 0.15);
        rgb = oklchToRgbGamutSafe(nextL, nextC, nextH);
      }
      swatches.push({ rgb, hex: rgbToHex(rgb), oklch: rgbToOklch(rgb) });
    }

    const toneKey = classifyToneKey(swatches[0].rgb, meanChroma);

    // Dual-Path Figure-Ground Extraction: (1) Area-Weighted Ground Canopy, (2) Small-Area High-Contrast Figure Saliency
    let bestGr = 0, bestGrCnt = grCnt[0], bestChrGr = -1, bestChrCnt = 0;
    for (let b = 1; b < 13; b++) {
      if (grCnt[b] > bestChrCnt) { bestChrCnt = grCnt[b]; bestChrGr = b; }
      if (grCnt[b] > bestGrCnt) { bestGrCnt = grCnt[b]; bestGr = b; }
    }
    const winGr = bestGr === 0 && bestChrGr > 0 && bestChrCnt >= validCnt * 0.25 ? bestChrGr : bestGr;
    const gDiv = Math.max(1, grCnt[winGr]);
    const groundRgb = [Math.round(grR[winGr] / gDiv), Math.round(grG[winGr] / gDiv), Math.round(grB[winGr] / gDiv)];
    const groundHex = rgbToHex(groundRgb);
    const groundOklch = rgbToOklch(groundRgb);
    const groundHue = groundOklch.H;
    const groundCoverage = Number((grCnt[winGr] / validCnt).toFixed(4));
    const gRad = groundHue * (Math.PI / 180), gL = groundOklch.L, gA = groundOklch.C * Math.cos(gRad), gB = groundOklch.C * Math.sin(gRad);
    const gChrom = groundOklch.C >= 0.025;
    const fgR = new Float64Array(24), fgG = new Float64Array(24), fgB = new Float64Array(24), fgW = new Float64Array(24);
    const fgDe = new Float64Array(24), fgCnt = new Int32Array(24);
    for (let i = 0; i < validCnt; i++) {
      const c = pxC[i], l = pxL[i];
      if (c < 0.055 || l < 0.14 || l > 0.94) continue;
      const dE = Math.hypot(l - gL, pxA[i] - gA, pxB[i] - gB);
      if (dE < 0.18) continue;
      const h = pxH[i], dH = gChrom ? hueDistance(h, groundHue) : 180;
      if (gChrom && dH < 36) continue;
      const bin = Math.min(23, (h / 15) | 0);
      const w = (0.4 + c * 8) * (0.5 + dE * 3.2);
      fgR[bin] += pxR[i] * w; fgG[bin] += pxG[i] * w; fgB[bin] += pxB2[i] * w;
      fgW[bin] += w; fgDe[bin] += dE * w; fgCnt[bin] += 1;
    }
    const fgCand = [];
    const minFgCnt = validCnt < 200 ? 1 : Math.max(2, Math.floor(validCnt * 0.005));
    for (let b = 0; b < 24; b++) {
      if (fgCnt[b] < minFgCnt || fgW[b] <= 0) continue;
      const areaRatio = fgCnt[b] / validCnt;
      if (areaRatio > 0.45) continue;
      const rgb = [Math.round(fgR[b] / fgW[b]), Math.round(fgG[b] / fgW[b]), Math.round(fgB[b] / fgW[b])];
      const oklch = rgbToOklch(rgb);
      const dH = gChrom ? hueDistance(oklch.H, groundHue) : 180;
      const avgDe = fgDe[b] / fgW[b];
      const areaBoost = areaRatio <= 0.15 ? clampNum(areaRatio / 0.02, 0.48, 1.18, 0.8) : clampNum(1.18 - (areaRatio - 0.15) * 1.35, 0.45, 1.18, 0.8);
      const uglyPen = evaluateUglyColorPenalty(oklch.L, oklch.C, oklch.H, gChrom ? groundHue : null);
      const saliencyScore = Number((avgDe * (0.65 + oklch.C * 5.2) * areaBoost * Math.max(0.08, 1 - uglyPen * 0.42)).toFixed(4));
      fgCand.push({ rgb, hex: rgbToHex(rgb), oklch, areaRatio: Number(areaRatio.toFixed(4)), deltaE: Number(avgDe.toFixed(4)), deltaH: Number(dH.toFixed(2)), saliencyScore });
    }
    fgCand.sort((a, b) => b.saliencyScore - a.saliencyScore);
    const figureAccents = [];
    for (let i = 0; i < fgCand.length && figureAccents.length < 4; i++) {
      if (figureAccents.every((f) => hueDistance(f.oklch.H, fgCand[i].oklch.H) >= 24)) figureAccents.push(fgCand[i]);
    }

    // 4-archetype optical director classification
    const hasNeonAccents = vividRatio >= 0.012 || (highSatRatio >= 0.025 && maxChroma >= 0.11);
    let archetype;
    if (meanLuma < 0.24 && p85Luma < 0.58 && (hasNeonAccents || maxChroma >= 0.08)) {
      archetype = 'dark-neon';
    } else if (
      (meanChroma < 0.036 && highSatRatio < 0.08 && maxChroma < 0.095) ||
      (meanLuma >= 0.22 && meanChroma < 0.044 && edgeDensity < 0.045 && highSatRatio < 0.08)
    ) {
      archetype = 'minimal-editorial';
    } else if (meanLuma < 0.24 && p85Luma < 0.58) {
      archetype = 'dark-neon';
    } else if (vividRatio >= 0.24 || (highSatRatio >= 0.36 && edgeDensity >= 0.055) || (meanChroma >= 0.115 && highSatRatio >= 0.26)) {
      archetype = 'anime-vibrant';
    } else if (meanLuma >= 0.46 || (topRowGlare >= 0.60 && meanLuma >= 0.32)) {
      archetype = 'bright-scenic';
    } else if (meanChroma >= 0.075) {
      archetype = 'anime-vibrant';
    } else if (meanLuma < 0.28) {
      archetype = 'dark-neon';
    } else {
      archetype = 'minimal-editorial';
    }

    let recommendedStage = 'melt';
    let recommendedExposure = isLight ? 0.36 : 0.44;
    let recommendedFocal = 'auto';
    let recommendedTopSpanPx = Math.round(clampNum(74 + topRowGlare * 56, 74, 132, 96));

    if (archetype === 'anime-vibrant') {
      recommendedStage = 'melt';
      recommendedExposure = isLight ? 0.36 : 0.46;
      recommendedFocal = 'auto';
      recommendedTopSpanPx = Math.round(clampNum(76 + topRowGlare * 56, 76, 132, 108));
    } else if (archetype === 'dark-neon') {
      recommendedStage = 'melt';
      recommendedExposure = isLight ? 0.32 : 0.56;
      recommendedFocal = 'auto';
      recommendedTopSpanPx = Math.round(clampNum(74 + topRowGlare * 52, 74, 126, 80));
    } else if (archetype === 'bright-scenic') {
      recommendedStage = 'melt';
      recommendedExposure = isLight ? 0.42 : 0.34;
      recommendedFocal = 'auto';
      recommendedTopSpanPx = Math.round(clampNum(88 + topRowGlare * 44, 88, 132, 122));
    } else {
      recommendedStage = 'island';
      recommendedExposure = isLight ? 0.44 : 0.50;
      recommendedFocal = 'center';
      recommendedTopSpanPx = Math.round(clampNum(74 + topRowGlare * 50, 74, 124, 84));
    }

    const vm = getVisionMod();
    const smartComposition = vm && typeof vm.analyzeSmartComposition === 'function'
      ? vm.analyzeSmartComposition(rgbaData, effW, effH, opts && opts.layoutMetrics)
      : buildDefaultSmartComposition(focal);
    const polarityPressure = fallbackPolarityPressure(
      { meanLuma, p85Luma, p15Luma, topRowGlare },
      !isLight
    );
    const apcaDiagnostics = computeDnaApcaDiagnostics(meanLuma, p85Luma, p15Luma, isLight);
    const recommendedDirectorMood = selectRecommendedDirectorMood(
      archetype,
      polarityPressure,
      edgeDensity,
      isLight,
      smartComposition
    );

    const chromaProfile = {
      meanChroma: Number(meanChroma.toFixed(4)), p88Chroma: Number(p88Chroma.toFixed(4)),
      p95Chroma: Number(p95Chroma.toFixed(4)), effChroma: Number(effChroma.toFixed(4)),
      maxChroma: Number(maxChroma.toFixed(4)), hueConcentration: Number(hueConcentration.toFixed(4)),
      top2HueCoverage, activeHueCount, realSwatchCount, persona,
    };

    return {
      meanLuma: Number(meanLuma.toFixed(4)), p85Luma: Number(p85Luma.toFixed(4)), p15Luma: Number(p15Luma.toFixed(4)),
      meanChroma: chromaProfile.meanChroma, p95Chroma: chromaProfile.p95Chroma, effChroma: chromaProfile.effChroma,
      hueConcentration: chromaProfile.hueConcentration, top2HueCoverage, activeHueCount, persona, chromaProfile,
      highSatRatio: Number(highSatRatio.toFixed(4)), edgeDensity, pixelCount: validCnt, gridLuma, gridSat,
      topRowGlare, colGlare, edgeTemp, edgeColors, topRightRgb, focal, smartComposition, polarityPressure,
      recommendedDirectorMood, apcaDiagnostics, swatches, toneKey, archetype,
      groundRgb, groundHex, groundOklch, groundHue, groundCoverage, figureAccents,
      recommendedStage, recommendedExposure, recommendedFocal, recommendedTopSpanPx,
    };
  }

  const MAX_DNA_CACHE_SIZE = 64;
  const _dnaLruCache = new Map();

  function buildDnaCacheKey(mediaKey, polarity) {
    const mk = typeof mediaKey === 'string' ? mediaKey.trim() : '';
    if (!mk) return '';
    if (polarity === undefined || polarity === null || polarity === '') return mk;
    const pol = typeof polarity === 'boolean'
      ? (polarity ? 'light' : 'dark')
      : (String(polarity).trim().toLowerCase() === 'light' ? 'light' : 'dark');
    return `${mk}|${pol}`;
  }

  function getCachedDna(mediaKey, polarity) {
    const key = buildDnaCacheKey(mediaKey, polarity);
    if (!key || !_dnaLruCache.has(key)) return null;
    const val = _dnaLruCache.get(key);
    _dnaLruCache.delete(key);
    _dnaLruCache.set(key, val);
    return val;
  }

  function setCachedDna(mediaKey, polarityOrDna, maybeDna) {
    const isTwoArg = maybeDna === undefined && polarityOrDna && typeof polarityOrDna === 'object';
    const key = isTwoArg ? buildDnaCacheKey(mediaKey) : buildDnaCacheKey(mediaKey, polarityOrDna);
    const dna = isTwoArg ? polarityOrDna : maybeDna;
    if (!key || !dna || typeof dna !== 'object') return null;
    if (_dnaLruCache.has(key)) {
      _dnaLruCache.delete(key);
    } else if (_dnaLruCache.size >= MAX_DNA_CACHE_SIZE) {
      const oldest = _dnaLruCache.keys().next().value;
      if (oldest !== undefined) _dnaLruCache.delete(oldest);
    }
    _dnaLruCache.set(key, dna);
    return dna;
  }

  function clearDnaCache() {
    _dnaLruCache.clear();
  }

  const exported = {
    MAX_DNA_CACHE_SIZE,
    computeMediaKey,
    buildFallbackPalette,
    buildFallbackDna,
    analyzeImageSaliency,
    analyzeArtworkDna,
    extractForegroundDepthMask,
    getCachedDna,
    setCachedDna,
    clearDnaCache,
  };

  G.__agPrismWpOpticsDna = exported;
  if (typeof window !== 'undefined') {
    window.__agPrismWpOpticsDna = exported;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
