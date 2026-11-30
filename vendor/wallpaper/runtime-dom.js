// Obsidian Prism - Ch7 L1 DOM, CSS Tokens & Media Layer Helpers

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const req = typeof require === 'function' ? require : null;
  const pick = (k, r, opt) => G[k] || (typeof window !== 'undefined' && window[k]) || (req ? (opt ? (() => { try { return req(r); } catch { return null; } })() : req(r)) : null);
  const colorMod = pick('__agPrismWpOpticsColor', './optics-color.js'), visionMod = pick('__agPrismWpOpticsVision', './optics-vision.js', true);
  const dnaMod = pick('__agPrismWpOpticsDna', './optics-dna.js'), tokensMod = pick('__agPrismWpOpticsTokens', './optics-tokens.js');
  const C = pick('__agPrismWpOpticsCss', './optics-css.js'), livingMod = pick('__agPrismWpLivingStage', './living-stage.js');
  const curatorMod = pick('__agPrismWpRuntimeCurator', './runtime-curator.js');

  const { clampNum, rgbTuple, rgbCss, rgbToHex, computeApcaLc, computeEffectiveContrast, deriveCohesiveSurfaceTokens, deriveBrandAccentTokens } = colorMod;
  const { buildFallbackDna } = dnaMod;
  const { getStaticBlueNoiseUri, buildMeltScrimGradient, buildClearFeatherCloudGradient, buildSidebarMeltGradient, buildTopGuardGradient, buildLocalLightFieldCloud, computeCrossThemeProtection, resolveDirectorMoodTokens, resolveFocalAndObjectPos } = tokensMod;
  const { markNoTrOwned } = C;
  const VARS_ID = C.WALLPAPER_VARS_STYLE_ID || 'ag-prism-wp-vars-css', DOCK_ATTR = C.WALLPAPER_DOCK_OPEN_ATTR || 'data-ag-dock-open';
  const TINT_ATTR = C.WALLPAPER_ADAPTIVE_TINT_ATTR || 'data-ag-wp-adaptive-tint', TINT_SHORT_ATTR = C.WALLPAPER_TINT_ATTR || 'data-ag-wp-tint';
  const PERSONA_ATTR = C.WALLPAPER_PERSONA_ATTR || 'data-ag-wp-persona', MONO_ATTR = C.WALLPAPER_MONO_ATTR || 'data-ag-wp-mono';
  const { isReducedMotionActive, readPerfCaps, isPerformanceEcoMode } = livingMod, { decodeBase64ToBytes, releaseVideoElement } = curatorMod;
  const WP = '--ag-prism-wp-', BRAND_PROPS = ['--primary', '--ring', '--ag-cs-accent', '--primary-foreground', '--primary-soft', '--primary-border'];
  const ROOT_VARS = ['opacity', 'blur', 'filter', 'blur-pad', 'dim', 'fit'].map((k) => WP + k);
  const GLASS_VARS = ['rgb', 'rim', 'border', 'blur', 'sat', 'read-a', 'side-a', 'top-a', 'aux-a', 'input-a'].map((k) => `--ag-wp-glass-${k}`).concat('--ag-wp-dim-alpha');
  const FOCAL_VARS = ['--ag-wp-focal-x', '--ag-wp-focal-y', '--ag-wp-yield-shift-x'];
  const f3 = (v) => v.toFixed(3), n3 = (v) => String(+v.toFixed(3)), rmNode = (n) => { try { n?.remove?.(); } catch {} };

  function fallbackZonal(mood, exp, isL, sm) {
    const s = sm === 'smoked' || (sm !== 'clear' && mood === 'focus'), t = clampNum((Number(exp) - 0.05) / 0.9, 0, 1, 0.39);
    const rd = s ? (isL ? 0.8 - t * 0.08 : 0.78 - t * 0.1) : (isL ? 0.28 - t * 0.12 : 0.4 - t * 0.14);
    return { readingAlpha: +rd.toFixed(3), sidebarAlpha: s ? (isL ? 0.78 : 0.72) : (isL ? 0.44 : 0.52), topbarAlpha: s ? (isL ? 0.72 : 0.62) : (isL ? 0.28 : 0.52), auxAlpha: s ? (isL ? 0.78 : 0.7) : (isL ? 0.48 : 0.56), inputAlpha: s ? (isL ? 0.82 : 0.74) : (isL ? 0.55 : 0.65), scrimDimAlpha: s ? (isL ? 0.05 : 0.13) : (isL ? 0.04 : 0.09), lightVeilAlpha: 0.38, glassBlurPx: s ? (mood === 'focus' ? 18 : 14) : 10, glassSaturatePct: isL ? 118 : 108, surfaceMode: s ? 'smoked' : 'clear' };
  }
  function createRuntimeDomHelpers(ctx) {
    const { win, doc, bridge, rt, notify, getProceduralMod, isBrowserHoleActive, shouldPauseDynamic } = ctx;
    let styleCache = new WeakMap(); const attrCache = new Map();
    const resetDomCaches = () => { styleCache = new WeakMap(); attrCache.clear(); };
    const setStyleDiff = (el, pairs, pfx = '') => {
      const st = el?.style; if (!st?.setProperty) return;
      let cache = styleCache.get(el); if (!cache) { cache = new Map(); styleCache.set(el, cache); }
      for (let i = 0; i < pairs.length; i++) {
        const k = pfx ? pfx + pairs[i][0] : pairs[i][0], v = String(pairs[i][1]);
        if (cache.get(k) === v) continue;
        cache.set(k, v); st.setProperty(k, v);
      }
    };
    const setAttrDiff = (html, attr, val) => {
      if (!html) return;
      if (val === null || val === false) { if (attrCache.get(attr) === null && !html.hasAttribute?.(attr)) return; attrCache.set(attr, null); html.removeAttribute?.(attr); }
      else { const s = String(val); if (attrCache.get(attr) === s) return; attrCache.set(attr, s); html.setAttribute?.(attr, s); }
    };
    const cancelRafKey = (key) => { if (!rt[key]) return; try { (win.cancelAnimationFrame || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null))?.(rt[key]); } catch {} rt[key] = 0; };
    const cancelCssBatchRaf = () => cancelRafKey('cssBatchRafId');
    const cancelParallaxRaf = () => { cancelRafKey('parallaxRafId'); rt.pendingParallax = null; };
    const resetStageTransform = () => { cancelParallaxRaf(); if (rt.stageEl?.style) rt.stageEl.style.transform = ''; };
    const syncDockOpenAttr = () => {
      const html = doc.documentElement, host = doc.querySelector?.('[data-testid="ag-prism-dock-host"]');
      const open = host ? host.getAttribute?.('data-dock-open') === '1' : html?.getAttribute?.(DOCK_ATTR) === '1';
      if (html) setAttrDiff(html, DOCK_ATTR, open ? '1' : '0'); return open;
    };
    const emitVarsUpdated = (dt) => {
      try {
        const CE = win.CustomEvent || (typeof CustomEvent === 'function' ? CustomEvent : null);
        win.dispatchEvent?.(CE ? new CE('ag-prism-wp-vars-updated', { detail: dt }) : { type: 'ag-prism-wp-vars-updated', detail: dt });
      } catch {}
    };
    const clearHtmlProps = (props) => {
      const html = doc.documentElement, hc = styleCache.get(html);
      if (!html?.style?.removeProperty) return;
      for (let i = 0; i < props.length; i++) { hc?.delete(props[i]); html.style.removeProperty(props[i]); }
    };
    const syncVarsStyleTag = (pairs) => {
      if (rt.destroyed || !doc.head) return;
      const body = `:root{${pairs.map(([k, v]) => `--ag-wp-${k}:${v}`).join(';')};}`;
      if (rt.varsCssText === body && doc.getElementById?.(VARS_ID)) return;
      rt.varsCssText = body;
      let st = doc.getElementById?.(VARS_ID) || null;
      if (!st) { st = markNoTrOwned(doc.createElement('style')); st.id = VARS_ID; doc.head.appendChild(st); }
      st.textContent = body;
    };
    function syncBrandPriorityVars(brandOn, bt) {
      const html = doc.documentElement, body = doc.body; if (!html?.style) return;
      const snap = (s, p) => (s?.getPropertyValue ? { v: s.getPropertyValue(p) || '', pr: s.getPropertyPriority?.(p) || '' } : { v: '', pr: '' });
      const rest = (s, p, e) => { if (!s) return; if (e?.v) s.setProperty?.(p, e.v, e.pr || ''); else s.removeProperty?.(p); };
      if (brandOn && bt && !isBrowserHoleActive()) {
        if (!rt.brandApplied) {
          rt.savedInlineBrand = { html: {}, body: {} };
          for (const p of BRAND_PROPS) { rt.savedInlineBrand.html[p] = snap(html.style, p); rt.savedInlineBrand.body[p] = snap(body?.style, p); }
          rt.brandApplied = true;
        }
        setStyleDiff(html, [['brand-rgb', rgbTuple(bt.rgb)], ['brand-hex', bt.hex], ['brand-fg', bt.fg], ['brand-soft', bt.soft], ['brand-border', bt.border]], WP);
        const vals = [bt.hex, bt.hex, bt.hex, bt.fg, bt.soft, bt.border];
        for (let i = 0; i < BRAND_PROPS.length; i++) { html.style.setProperty(BRAND_PROPS[i], vals[i], 'important'); body?.style?.setProperty?.(BRAND_PROPS[i], vals[i], 'important'); }
        setAttrDiff(html, C.WALLPAPER_BRAND_ATTR, '1'); return;
      }
      setAttrDiff(html, C.WALLPAPER_BRAND_ATTR, null);
      const hc = styleCache.get(html);
      for (const k of ['rgb', 'hex', 'fg', 'soft', 'border']) { const p = `${WP}brand-${k}`; hc?.delete(p); html.style.removeProperty?.(p); }
      if (rt.brandApplied) { const sv = rt.savedInlineBrand; rt.brandApplied = false; rt.savedInlineBrand = null; for (const p of BRAND_PROPS) { rest(html.style, p, sv?.html?.[p]); rest(body?.style, p, sv?.body?.[p]); } }
    }
    function releaseFxCanvas() {
      if (rt.procEngine) { try { rt.procEngine.destroy(); } catch {} rt.procEngine = null; }
      if (rt.fxCanvasEl) { try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; } catch {} rmNode(rt.fxCanvasEl); rt.fxCanvasEl = null; }
    }

    function syncProceduralState(forceRedraw) {
      if (rt.destroyed) return;
      const spec = rt.curator.resolveActiveMediaSpec(), meta = rt.curator.detectHostThemeMeta(), slot = spec.slot;
      const paused = shouldPauseDynamic(), eco = isPerformanceEcoMode(doc, win), caps = readPerfCaps(doc, win);
      const agentSig = rt.curator.readAgentSignals();
      rt.livingStage.syncAgentBreathing(paused ? null : agentSig);
      const useBuiltin = spec.kind === 'builtin' || rt.renderMode === 'fallback-builtin';
      const masterBg = Boolean(useBuiltin && spec.builtinId === 'daylight-blinds' && rt.stageBridge?.isMasterActive?.() && rt.stageBridge?.isWebglActive?.());
      if (!useBuiltin || rt.mediaTag === 'IMG' || (rt.mediaTag === 'VIDEO' && rt.renderMode !== 'fallback-builtin') || (eco && !useBuiltin) || masterBg) {
        releaseFxCanvas(); return;
      }
      if (!rt.procEngine && rt.state.enabled && rt.rootEl && !eco && rt.mediaTag === 'CANVAS') { attachFxAndProcedural(rt.mediaEl); return; }
      if (!rt.procEngine) return;
      if (eco && rt.fxCanvasEl) { try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; } catch {} }
      rt.procEngine.configure({
        useBuiltin, builtinId: spec.builtinId || (meta.theme === 'light' ? 'daylight-blinds' : 'obsidian-caustics'),
        theme: meta.theme, palette: meta.palette, lightPreset: meta.lightPreset, accentKey: meta.accentKey,
        motion: eco || isReducedMotionActive(doc, win) ? 'off' : meta.motion,
        vibe: eco ? 'static' : (slot.vibe || 'ambient'), disableParticles: eco, maxDpr: caps.maxDpr || 1.5,
        tintRgb: rt.activeRimRgb, paused,
        releaseVram: paused && (doc.hidden === true || isBrowserHoleActive() || doc.documentElement?.getAttribute?.('data-ag-pp-open') === '1'),
        agent: agentSig, forceRedraw: Boolean(forceRedraw),
      });
    }

    function applyCssVarsNow() {
      if (rt.destroyed || !rt.state.enabled) return;
      const html = doc.documentElement;
      if (!html?.style?.setProperty) return;
      const prof = rt.curator.getThemeProfile(), slot = rt.curator.getActiveSlot(), adv = slot.advanced || {}, isL = prof.isLight;
      if (!rt.dnaData) rt.dnaData = rt.paletteData = buildFallbackDna(prof.accentRgb, isL);
      if (!rt.paletteData) rt.paletteData = rt.dnaData;

      const sws = rt.paletteData.swatches || [];
      const activeSw = sws[clampNum(adv.selectedSwatchIndex, 0, Math.max(0, sws.length - 1), 0)] || { rgb: prof.accentRgb };
      rt.activeRimRgb = (activeSw.rgb || prof.accentRgb).slice();

      const useV2 = Boolean(rt.state._hasV2), stage = slot.stage === 'island' || slot.stage === 'aperture' ? slot.stage : 'melt';
      const exposure = clampNum(useV2 ? slot.exposure : rt.state.opacity, 0.05, useV2 ? 0.95 : 0.85, 0.4);
      const expT = clampNum((exposure - 0.05) / 0.9, 0, 1, 0.39);
      const rawBlur = clampNum(useV2 ? slot.blurPx : rt.state.blurPx, 0, 24, 0), eco = isPerformanceEcoMode(doc, win);
      const blurPx = eco && useV2 && !rt.curator.isMediaCustomized(rt.curator.getCurrentMediaKey()) ? 0 : rawBlur;
      const mediaOp = useV2 ? 1 : exposure, fit = (useV2 ? slot.fit : rt.state.fit) === 'contain' ? 'contain' : 'cover';
      const blurPad = blurPx > 0 ? Math.min(48, Math.ceil(blurPx * 2)) : 0;

      const tokens = deriveCohesiveSurfaceTokens(rt.activeRimRgb, prof, clampNum(adv.surfaceCohesion, 0, 1, 0.75));
      const directorMood = slot.directorMood || 'auto';
      const moodTokens = resolveDirectorMoodTokens?.(directorMood, rt.dnaData, isL) || null;
      const crossProt = computeCrossThemeProtection(rt.dnaData, isL, directorMood);
      rt.highlightRolloff = crossProt.highlightRolloff;

      const fParts = [];
      if (blurPx > 0) fParts.push(`blur(${Math.round(blurPx)}px)`);
      if (rt.highlightRolloff > 0) fParts.push(`brightness(${rt.highlightRolloff}) contrast(1.04) saturate(1.04)`);
      const filterExpr = fParts.length ? fParts.join(' ') : 'none';

      const wcagLocked = adv.wcagLock !== false, surfaceMode = (directorMood === 'focus' || stage === 'island') ? 'smoked' : 'clear';
      const tintOn = rt.state.adaptiveTint !== false, tintVal = tintOn ? '1' : '0';
      const zonal = tokensMod.computeZonalSmokedGlassAlphas
        ? tokensMod.computeZonalSmokedGlassAlphas(rt.dnaData, directorMood, exposure, isL, wcagLocked, surfaceMode)
        : fallbackZonal(directorMood, exposure, isL, surfaceMode);
      const rawGlass = Array.isArray(tokens.glassRgb) && tokens.glassRgb.length >= 3 ? tokens.glassRgb : (isL ? tokens.l2 : tokens.l1);
      const glassRgb = (!tintOn && isL) ? [250, 249, 247] : rawGlass;
      const glassCss = (!tintOn && isL) ? '250, 249, 247' : (tokens.glassCss || rgbTuple(glassRgb));
      const glassRim = tokens.glassRimCss || (isL ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.09)');
      const glassBd = tokens.glassBorderCss || (isL ? 'rgba(18,22,30,0.09)' : 'rgba(255,255,255,0.08)');
      const lm = rt.layoutMetrics;
      const readA = clampNum(zonal.readingAlpha, 0.10, isL ? 0.88 : 0.86, isL ? 0.24 : 0.36);
      const sideA = clampNum(zonal.sidebarAlpha, 0.40, 0.88, isL ? 0.44 : 0.54);
      const topA = clampNum(zonal.topbarAlpha, 0.20, 0.84, isL ? 0.28 : 0.52);
      const auxA = clampNum(zonal.auxAlpha, 0.44, 0.88, isL ? 0.48 : 0.56);
      const inputA = clampNum(zonal.inputAlpha, 0.50, 0.90, isL ? 0.55 : 0.65);
      const scrimDim = clampNum(zonal.scrimDimAlpha, 0.02, 0.24, isL ? 0.04 : 0.09);
      const dimOverlay = useV2 ? scrimDim : clampNum(rt.state.dimOverlay, 0, 0.85, 0.45);
      const gBlur = Math.round(clampNum(zonal.glassBlurPx, 0, 22, surfaceMode === 'smoked' ? 14 : 10));
      const gSat = Math.round(clampNum(zonal.glassSaturatePct, 100, 125, isL ? 118 : 108));

      const effWall = isL ? rt.paletteData.meanLuma * 0.55 + rt.paletteData.p15Luma * 0.45 : rt.paletteData.meanLuma * 0.55 + rt.paletteData.p85Luma * 0.45;
      const wv = Math.round(clampNum(effWall, 0, 1, isL ? 0.8 : 0.14) * 255);
      rt.currentContrast = computeEffectiveContrast(effWall, readA, blurPx, { ...prof, scrimRgb: glassRgb });
      if (visionMod?.computeApcaLc) {
        const iv = 1 - readA;
        rt.currentApcaLc = visionMod.computeApcaLc(prof.fgRgb, [glassRgb[0] * readA + wv * iv, glassRgb[1] * readA + wv * iv, glassRgb[2] * readA + wv * iv]);
      }
      rt.lowContrastWarning = Boolean(!wcagLocked && rt.currentContrast < 4.5);

      const rEdge = clampNum(0.46 - expT * 0.46, 0, 0.46, 0.16), lEdge = clampNum(0.62 - expT * 0.42, 0.14, 0.62, 0.4);
      const nEdge = clampNum(0.66 - expT * 0.4, 0.22, 0.66, 0.44), homeA = clampNum(0.24 - exposure * 0.16, 0.04, 0.24);
      const surfA = clampNum(Math.max(readA + 0.06, 0.62), 0.58, 0.9, 0.72), compA = clampNum(inputA + 0.04, 0.6, 0.92, 0.72);
      const codeA = clampNum(Math.max(readA + 0.16, 0.86), 0.8, 0.94, 0.88);
      const focalOut = resolveFocalAndObjectPos({ ...adv, directorMood }, rt.focalPoint, rt.dnaData?.smartComposition, lm);
      const meltGrad = surfaceMode === 'clear' && buildClearFeatherCloudGradient
        ? buildClearFeatherCloudGradient(glassRgb, readA, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow)
        : buildMeltScrimGradient(glassRgb, readA, rEdge, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow, focalOut.fx, lEdge, nEdge);
      const sideGrad = buildSidebarMeltGradient(glassRgb, sideA);
      const topGrad = buildTopGuardGradient(glassRgb, rt.dnaData.topRowGlare, rt.dnaData.recommendedTopSpanPx, isL);
      const cloudGrad = buildLocalLightFieldCloud(glassRgb, rt.dnaData, lm, win.innerWidth || 1440, isL, false, directorMood);

      const dockOpen = syncDockOpenAttr(), sc = rt.dnaData?.smartComposition;
      const sy = visionMod?.computeSmartSubjectYield
        ? visionMod.computeSmartSubjectYield(sc || rt.focalPoint, { ...lm, dockOpen }, dockOpen)
        : { focalXCss: `${Math.round(focalOut.fx * 100)}%`, focalYCss: `${Math.round(focalOut.fy * 100)}%`, yieldShiftCss: dockOpen ? '-7.5%' : '0%' };
      const zones = sc?.rawZones && visionMod?.solveSpatialZoneAlphas
        ? visionMod.solveSpatialZoneAlphas(sc.rawZones, isL)
        : (visionMod?.estimateSpatialZonesFromDna?.(rt.dnaData, isL) || { top: { alpha: 0 }, left: { alpha: 0 }, center: { alpha: 0 }, bottom: { alpha: 0 } });
      const dualSeed = sc?.dualPaletteRaw || {
        effectiveChroma: Number.isFinite(rt.dnaData?.meanChroma) ? rt.dnaData.meanChroma : 0.06,
        isMonochrome: Number.isFinite(rt.dnaData?.meanChroma) && rt.dnaData.meanChroma < 0.03,
        vibrantSeed: rt.activeRimRgb, mutedSeed: rt.activeRimRgb,
      };
      const dp = visionMod?.resolveDualPaletteTokens?.(dualSeed, isL) || {
        isMonochrome: false, vibrantRgb: rt.activeRimRgb, vibrantTuple: rgbTuple(rt.activeRimRgb), vibrantHex: '#9aa1ad',
        vibrantSoft: 'rgba(154,161,173,0.14)', vibrantBorder: 'rgba(154,161,173,0.32)', mutedTuple: glassCss, mutedHex: '#181a1f',
        surfaceTintRgb: glassRgb, surfaceTintTuple: glassCss, surfacePaperBg: isL ? 'rgba(244,242,248,0.56)' : 'rgba(24,26,32,0.76)',
        surfaceBorder: glassBd, refractColor: 'rgba(212,216,224,0.24)',
      };
      const toHex = visionMod?.rgbToHex || rgbToHex, fbSp = { hex: dp.vibrantHex || toHex(rt.activeRimRgb), tuple: dp.vibrantTuple || rgbTuple(rt.activeRimRgb) };
      const sp = tintOn ? (visionMod?.derivePrismSpectrumTokens?.(sws, rt.activeRimRgb, isL, dp.isMonochrome) || { sp0: fbSp, sp1: fbSp, sp2: fbSp, sp3: fbSp }) : null;
      const persona = tintOn ? (visionMod?.classifyWallpaperPersona ? visionMod.classifyWallpaperPersona(rt.dnaData, isL, dp.isMonochrome) : (dp.isMonochrome ? 'mono' : (isL ? 'washi' : 'darkroom'))) : null;
      const trSrc = Array.isArray(rt.dnaData?.topRightRgb) && rt.dnaData.topRightRgb.length >= 3 ? rt.dnaData.topRightRgb : (rt.dnaData?.edgeColors?.top || (isL ? [242, 245, 250] : [14, 16, 22]));
      const ro = rt.highlightRolloff > 0 ? rt.highlightRolloff : 1, barA = clampNum(topA * (isL ? 0.82 : 0.88), 0.15, 0.92, isL ? 0.25 : 0.45);
      const ovRgb = [0, 1, 2].map((i) => Math.round(clampNum((clampNum(trSrc[i] * ro, 0, 255, 0) * (1 - dimOverlay) + glassRgb[i] * dimOverlay) * (1 - barA) + glassRgb[i] * barA, 0, 255, isL ? 240 : 18)));
      const overlayBg = toHex(ovRgb), apcaFn = visionMod?.computeApcaLc || computeApcaLc;
      const overlayFg = apcaFn ? (Math.abs(apcaFn([250, 250, 250], ovRgb)) >= Math.abs(apcaFn([24, 24, 27], ovRgb)) ? '#FAFAFA' : '#18181B') : (isL ? '#18181B' : '#FAFAFA');
      const sR = dp.surfaceTintRgb, washiRgb = !tintOn ? [250, 249, 247] : (dp.isMonochrome ? [246, 247, 250] : (isL && Array.isArray(sR) ? sR.slice(0, 3) : [250, 248, 245]));
      const prismPairs = tintOn && sp ? [0, 1, 2, 3].flatMap((i) => [[`prism-${i}`, sp[`sp${i}`].hex], [`prism-${i}-rgb`, sp[`sp${i}`].tuple]]) : [];
      const contractPairs = [...prismPairs, ['titlebar-overlay-bg', overlayBg], ['titlebar-overlay-rgb', rgbTuple(ovRgb)], ['titlebar-overlay-fg', overlayFg], ['washi-rgb', rgbTuple(washiRgb)]];
      if (!tintOn) clearHtmlProps([0, 1, 2, 3].flatMap((i) => [`--ag-wp-prism-${i}`, `--ag-wp-prism-${i}-rgb`]));
      syncVarsStyleTag([
        ['focal-x', sy.focalXCss], ['focal-y', sy.focalYCss], ['yield-shift-x', sy.yieldShiftCss],
        ['zone-top-a', zones.top.alpha], ['zone-left-a', zones.left.alpha], ['zone-center-a', zones.center.alpha], ['zone-bottom-a', zones.bottom.alpha],
        ['light-veil-a', f3(clampNum(zonal.lightVeilAlpha, 0.24, 0.48, 0.38))],
        ...(tintOn ? [['vibrant-rgb', dp.vibrantTuple], ['vibrant-hex', dp.vibrantHex], ['vibrant-soft', dp.vibrantSoft], ['vibrant-border', dp.vibrantBorder], ['muted-rgb', dp.mutedTuple], ['muted-hex', dp.mutedHex], ['surface-tint-rgb', dp.surfaceTintTuple], ['surface-paper-bg', dp.surfacePaperBg], ['surface-border', dp.surfaceBorder], ['refract-color', dp.refractColor]] : []),
        ...contractPairs,
      ]);
      setStyleDiff(html, contractPairs, '--ag-wp-');
      setStyleDiff(rt.rootEl, [[FOCAL_VARS[0], sy.focalXCss], [FOCAL_VARS[1], sy.focalYCss], [FOCAL_VARS[2], sy.yieldShiftCss]]);

      const meta = rt.curator.detectHostThemeMeta(), pActive = !eco && !isReducedMotionActive(doc, win) && slot.vibe !== 'static' && (meta.motion === 'standard' || meta.motion === 'ultra');
      const pScale = pActive ? 1.022 : 1; rt.currentParallaxScale = pScale;
      if (!pActive || shouldPauseDynamic()) resetStageTransform();
      else if (rt.stageEl?.style && !rt.stageEl.style.transform) rt.stageEl.style.transform = `translate3d(0px,0px,0) scale(${pScale})`;
      const rimT = rgbTuple(rt.activeRimRgb), opV = n3(exposure), blV = `${Math.round(blurPx)}px`, bpV = `${blurPad}px`, dmV = n3(dimOverlay);
      setStyleDiff(rt.rootEl, [['opacity', opV], ['blur', blV], ['filter', filterExpr], ['blur-pad', bpV], ['dim', dmV], ['fit', fit]], WP);
      setStyleDiff(rt.stageEl, [['blur-pad', bpV]], WP);
      setStyleDiff(rt.mediaEl, [['opacity', opV], ['blur', blV], ['filter', filterExpr], ['fit', fit]], WP);
      setStyleDiff(rt.rawMirrorEl, [['fit', fit]], WP); setStyleDiff(rt.dimEl, [['dim', dmV]], WP);
      if (doc.body?.style) {
        if (typeof rt.state.convOverlay === 'number') setStyleDiff(doc.body, [['--ag-prism-wp-conv-scrim', `${Math.round(rt.state.convOverlay * 100)}%`]]);
        else { styleCache.get(doc.body)?.delete('--ag-prism-wp-conv-scrim'); doc.body.style.removeProperty?.('--ag-prism-wp-conv-scrim'); }
      }
      setStyleDiff(html, [['rgb', glassCss], ['rim', glassRim], ['border', glassBd], ['blur', `${gBlur}px`], ['sat', `${gSat}%`], ['read-a', f3(readA)], ['side-a', f3(sideA)], ['top-a', f3(topA)], ['aux-a', f3(auxA)], ['input-a', f3(inputA)]], '--ag-wp-glass-');
      setStyleDiff(html, [['--ag-wp-dim-alpha', f3(scrimDim)]]);
      setStyleDiff(html, ['media-opacity', 'scrim-rgb', 'sidebar-rgb', 'tint-rgb', 'rim-rgb', 'reading-alpha', 'sidebar-alpha', 'home-alpha', 'shell-alpha', 'scale', 'split-x'].map((k, i) => [k, [n3(mediaOp), rgbTuple(tokens.l0), rgbTuple(tokens.l1), rimT, rimT, f3(readA), f3(sideA), f3(homeA), '0.000', String(pScale), `${rt.splitPct.toFixed(2)}%`][i]]).concat([0, 1, 2, 3, 4].flatMap((i) => [[`l${i}`, rgbCss(tokens[`l${i}`])], [`l${i}-rgb`, rgbTuple(tokens[`l${i}`])]]), [['code-bg', rgbCss(tokens.codeRgb)], ['code-rgb', rgbTuple(tokens.codeRgb)], ['code-head-rgb', rgbTuple(tokens.codeHeadRgb)], ['border', tokens.border], ['border-strong', tokens.borderStrong], ['divider', tokens.divider], ['rim-top', tokens.rimTop], ['shadow', tokens.shadow], ['island-shadow', tokens.islandShadow], ['surf-alpha', f3(surfA)], ['comp-alpha', f3(compA)], ['code-alpha', f3(codeA)], ['focal-x', `${Math.round(focalOut.fx * 100)}%`], ['focal-y', `${Math.round(focalOut.fy * 100)}%`], ['obj-pos', focalOut.objPos], ['col-left', `${lm.colLeft.toFixed(1)}px`], ['col-right', `${lm.colRight.toFixed(1)}px`], ['col-width', `${lm.colWidth.toFixed(1)}px`], ['melt-bg', meltGrad], ['sidebar-melt', sideGrad], ['top-guard', topGrad], ['local-cloud', cloudGrad]], [['ap-l', 'apL'], ['ap-t', 'apT'], ['ap-r', 'apR'], ['ap-b', 'apB'], ['ap-w', 'apW'], ['ap-h', 'apH'], ['sb-ap-t', 'sbApT'], ['sb-ap-b', 'sbApB'], ['sb-ap-h', 'sbApH'], ['plaque-left', 'plaqueLeft']].map(([k, p]) => [k, `${lm[p]}px`])), WP);
      const brandOn = Boolean(rt.state.enabled && adv.brandResonance !== false), grainOn = Boolean(!isL && !eco && adv.filmGrain !== false && rt.state.enabled);
      syncBrandPriorityVars(brandOn, brandOn ? deriveBrandAccentTokens(dp.isMonochrome ? dp.vibrantRgb : rt.activeRimRgb, isL, dp.isMonochrome ? 'minimal-editorial' : rt.dnaData.archetype) : null);
      for (const [a, v] of [
        [C.WALLPAPER_STAGE_ATTR, stage], [C.WALLPAPER_SCENE_ATTR, lm.scene], [C.WALLPAPER_NARROW_ATTR, lm.narrow ? '1' : '0'],
        [C.WALLPAPER_CURATED_ATTR, '1'], [C.WALLPAPER_PAPER_VEIL_ATTR, crossProt.isLightDarkCross ? '1' : null],
        [C.WALLPAPER_AP_RIGHT_ATTR, lm.apRight ? '1' : null], [C.WALLPAPER_AP_SIDE_ATTR, lm.apSide ? '1' : null],
        [C.WALLPAPER_GRAIN_ATTR, grainOn ? '1' : null], [C.WALLPAPER_RIM_ATTR, adv.mascotResonance !== false && rt.state.enabled ? '1' : null],
        [C.WALLPAPER_SURFACE_ATTR || 'data-ag-wp-surface', surfaceMode],
        [TINT_ATTR, tintVal], [TINT_SHORT_ATTR, tintVal], [PERSONA_ATTR, persona], [MONO_ATTR, tintOn && dp.isMonochrome ? '1' : null],
      ]) setAttrDiff(html, a, v);
      emitVarsUpdated({ tint: tintVal, persona, overlayBg, overlayFg });
      if (C.THEATER_MOOD_ATTR) setAttrDiff(html, C.THEATER_MOOD_ATTR, directorMood);
      if (grainOn && rt.grainEl && !rt.grainEl.style.backgroundImage) {
        const uri = getStaticBlueNoiseUri(doc);
        if (uri) rt.grainEl.style.backgroundImage = `url("${uri}")`;
      }

      rt.homePlaque.sync();
      rt.livingStage.syncTheaterAct?.();
      rt.stageBridge?.syncVisualState?.({
        focalOut, moodTokens, prof, layoutMetrics: lm, exposure, blurPx, fit, vibe: slot.vibe,
        activeRimRgb: rt.activeRimRgb, tokens, highlightRolloff: rt.highlightRolloff, paused: shouldPauseDynamic(),
      });
    }

    function applyCssVars(opts) {
      if (rt.destroyed || !rt.state.enabled) return;
      if (opts?.batch && !opts.forceSync) {
        if (rt.cssBatchRafId) return;
        const raf = win.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
        if (typeof raf === 'function') { rt.cssBatchRafId = raf(() => { rt.cssBatchRafId = 0; applyCssVarsNow(); }); return; }
      }
      cancelCssBatchRaf(); applyCssVarsNow();
    }

    function clearCssVarsAndAttrs() {
      cancelCssBatchRaf(); resetDomCaches(); syncBrandPriorityVars(false, null); rt.varsCssText = '';
      rmNode(doc.getElementById?.(VARS_ID));
      for (const n of [rt.rootEl, rt.stageEl, rt.mediaEl, rt.rawMirrorEl, rt.dimEl]) if (n?.style?.removeProperty) for (const k of ROOT_VARS) n.style.removeProperty(k);
      if (rt.rootEl?.style?.removeProperty) for (const k of FOCAL_VARS) rt.rootEl.style.removeProperty(k);
      const html = doc.documentElement;
      if (html?.style?.removeProperty) { for (const k of C.CSS_VARS) html.style.removeProperty(k); for (const k of GLASS_VARS) html.style.removeProperty(k); }
      doc.body?.style?.removeProperty?.('--ag-prism-wp-conv-scrim');
      if (html?.removeAttribute) for (const a of C.HTML_ATTRS) html.removeAttribute(a);
      emitVarsUpdated({ tint: '0', persona: null, overlayBg: '', overlayFg: '' });
    }
    function detachAdoptedStyleSheet() {
      if (!rt.adoptedSheet) return;
      const target = rt.adoptedSheet; rt.adoptedSheet = null;
      try { if (doc?.adoptedStyleSheets?.[Symbol.iterator]) doc.adoptedStyleSheets = Array.from(doc.adoptedStyleSheets).filter((s) => s !== target); } catch {}
    }
    function ensureStyleTag() {
      if (rt.destroyed) return null;
      try {
        const SC = win.CSSStyleSheet || (typeof CSSStyleSheet === 'function' ? CSSStyleSheet : null);
        if (SC?.prototype?.replaceSync && doc?.adoptedStyleSheets?.[Symbol.iterator]) {
          if (!rt.adoptedSheet) { const s = new SC(); s.replaceSync(C.WALLPAPER_CSS); rt.adoptedSheet = s; }
          const cur = Array.from(doc.adoptedStyleSheets);
          if (!cur.includes(rt.adoptedSheet)) doc.adoptedStyleSheets = cur.concat(rt.adoptedSheet);
          rmNode(doc.getElementById?.(C.WALLPAPER_STYLE_ID)); return rt.adoptedSheet;
        }
      } catch { detachAdoptedStyleSheet(); }
      if (!doc.head) return null;
      let st = doc.getElementById?.(C.WALLPAPER_STYLE_ID) || null;
      if (!st) { st = markNoTrOwned(doc.createElement('style')); st.id = C.WALLPAPER_STYLE_ID; st.textContent = C.WALLPAPER_CSS; doc.head.appendChild(st); }
      else if (st.textContent !== C.WALLPAPER_CSS) st.textContent = C.WALLPAPER_CSS;
      return st;
    }
    function syncHoleAvoidance() {
      if (rt.destroyed) return false;
      const hole = isBrowserHoleActive(), html = doc.documentElement;
      if (!rt.state.enabled) { html?.removeAttribute?.(C.WALLPAPER_HOLE_ATTR); return hole; }
      if (html) { setAttrDiff(html, C.WALLPAPER_HOLE_ATTR, hole ? '1' : null); if (hole && rt.peekActive) { rt.peekActive = false; html.removeAttribute?.(C.WALLPAPER_PEEK_ATTR); } }
      if (rt.rootEl) {
        rt.rootEl.hidden = hole;
        if (hole) { rt.rootEl.setAttribute('data-hole-hidden', '1'); if (rt.rootEl.style) rt.rootEl.style.display = 'none'; }
        else { rt.rootEl.removeAttribute('data-hole-hidden'); if (rt.rootEl.style) rt.rootEl.style.display = ''; }
      }
      if (rt.splitCurtainEl) rt.splitCurtainEl.hidden = hole || !rt.splitActive;
      rt.homePlaque.syncVisibilityOnly(hole);
      const prevHole = rt.lastHoleState; rt.lastHoleState = hole;
      if (hole) { syncBrandPriorityVars(false, null); rt.livingStage.clearGalleryCurtain(true); rt.livingStage.stopAmbilight(false); rt.procEngine?.pause?.(true); rt.stageBridge?.syncLifecycle?.(true); }
      else if (rt.state.enabled && (prevHole === true || (!rt.brandApplied && rt.curator.getActiveSlot()?.advanced?.brandResonance !== false))) applyCssVars();
      return hole;
    }
    function syncVideoPlayback() {
      if (rt.destroyed) return;
      const paused = shouldPauseDynamic();
      if (rt.mediaEl && rt.mediaTag === 'VIDEO') { rt.videoPausedByRule = paused; try { if (paused) rt.mediaEl.pause?.(); else rt.mediaEl.play?.()?.catch?.(() => {}); } catch {} }
      else rt.videoPausedByRule = false;
      if (paused || isReducedMotionActive(doc, win) || isPerformanceEcoMode(doc, win) || rt.curator.getActiveSlot().vibe === 'static') resetStageTransform();
      rt.livingStage.syncAgentBreathing(paused ? null : rt.curator.readAgentSignals());
      rt.livingStage.syncAmbilightLoop(); rt.stageBridge?.syncLifecycle?.(paused); syncProceduralState(false);
    }
    function clearVideoTimers() { for (const t of [rt.videoRetryTimer, rt.videoLoadTimer, rt.videoResampleTimer]) if (t) try { clearTimeout(t); } catch {} rt.videoRetryTimer = rt.videoLoadTimer = rt.videoResampleTimer = null; }
    function revokeActiveObjectUrl() { if (!rt.activeObjectUrl) return; const u = rt.activeObjectUrl; rt.activeObjectUrl = ''; try { (win.URL || (typeof URL !== 'undefined' ? URL : null))?.revokeObjectURL?.(u); } catch {} }
    function unmountSplitCurtain() { rt.splitActive = false; doc.documentElement?.removeAttribute?.(C.WALLPAPER_SPLIT_ATTR); rmNode(rt.rawMirrorEl); rt.rawMirrorEl = null; rmNode(rt.splitCurtainEl); rt.splitCurtainEl = null; }

    function ensureSplitCurtain() {
      if (rt.destroyed || !doc.body || !rt.state.enabled || isBrowserHoleActive()) return;
      const html = doc.documentElement; html?.setAttribute?.(C.WALLPAPER_SPLIT_ATTR, '1');
      if (!rt.splitCurtainEl) {
        const cur = markNoTrOwned(doc.createElement('div')); cur.id = C.WALLPAPER_SPLIT_ID; cur.setAttribute('data-prism-ignore', '1');
        const blade = markNoTrOwned(doc.createElement('div')); blade.className = 'ag-prism-wp-blade';
        const knob = markNoTrOwned(doc.createElement('div')); knob.className = 'ag-prism-wp-blade-knob'; knob.textContent = '\u25C0\u25B6';
        for (const [k, v] of [['data-testid', 'prism-wp-split-knob'], ['data-prism-ignore', '1'], ['role', 'slider'], ['aria-valuemin', '10'], ['aria-valuemax', '90'], ['aria-valuenow', String(Math.round(rt.splitPct))]]) knob.setAttribute(k, v);
        cur.appendChild(blade); cur.appendChild(knob);
        let dragging = false;
        const onMove = (ev) => {
          if (!dragging || rt.destroyed) return;
          const x = Number(ev?.clientX); if (!Number.isFinite(x)) return;
          rt.splitPct = clampNum((x / Math.max(320, Number(win.innerWidth) || 1280)) * 100, 10, 90, 50);
          knob.setAttribute('aria-valuenow', String(Math.round(rt.splitPct)));
          setStyleDiff(html, [['split-x', `${rt.splitPct.toFixed(2)}%`]], WP);
        };
        const bind = (on) => { const fn = on ? win.addEventListener : win.removeEventListener; try { fn?.call(win, 'pointermove', onMove); fn?.call(win, 'pointerup', onUp); fn?.call(win, 'pointercancel', onUp); } catch {} };
        const onUp = () => { if (dragging) { dragging = false; bind(false); } };
        knob.addEventListener('pointerdown', (ev) => { ev.preventDefault?.(); ev.stopPropagation?.(); dragging = true; bind(true); });
        doc.body.appendChild(cur); rt.splitCurtainEl = cur;
      }
      if (rt.rootEl && rt.mediaTag === 'IMG' && rt.mediaEl?.src && !rt.rawMirrorEl) {
        const mirror = markNoTrOwned(doc.createElement('img'));
        mirror.className = 'ag-prism-wp-raw-mirror'; mirror.setAttribute('alt', ''); mirror.setAttribute('aria-hidden', 'true'); mirror.src = rt.mediaEl.src;
        const fv = rt.rootEl.style?.getPropertyValue?.(`${WP}fit`); if (fv) mirror.style?.setProperty?.(`${WP}fit`, fv);
        rt.rootEl.appendChild(mirror); rt.rawMirrorEl = mirror;
      }
    }
    function setSplit(active, pct) {
      if (rt.destroyed) return false;
      if (Number.isFinite(Number(pct))) rt.splitPct = clampNum(pct, 10, 90, 50);
      rt.splitActive = Boolean(active) && rt.state.enabled && !isBrowserHoleActive();
      if (rt.splitActive) { rt.livingStage.clearGalleryCurtain(true); applyCssVars(); ensureSplitCurtain(); } else unmountSplitCurtain();
      notify(); return rt.splitActive;
    }
    function unmountMediaNode(opts) {
      rt.livingStage.stopAmbilight(true); clearVideoTimers(); rt.videoRetryCount = 0; releaseFxCanvas();
      rt.stageBridge?.unmountMedia?.({ preserveWebgl: Boolean(opts?.preserveWebgl) });
      if (rt.mediaEl) {
        if (rt.mediaTag === 'VIDEO') {
          if (rt.stageBridge?.destroyVideoStrict) rt.stageBridge.destroyVideoStrict(rt.mediaEl, true);
          else { releaseVideoElement(rt.mediaEl); rmNode(rt.mediaEl); }
        } else {
          if (rt.mediaTag === 'IMG') { try { rt.mediaEl.removeAttribute?.('src'); rt.mediaEl.src = ''; } catch {} }
          else if (rt.mediaTag === 'CANVAS') { try { rt.mediaEl.width = rt.mediaEl.height = 0; } catch {} }
          rmNode(rt.mediaEl);
        }
      }
      rmNode(rt.rawMirrorEl); rt.rawMirrorEl = rt.mediaEl = null; rt.mediaTag = rt.activeSrc = ''; revokeActiveObjectUrl();
    }
    function unmountRootLayer(removeStyle) {
      resetStageTransform(); unmountSplitCurtain();
      rt.stageBridge?.teardownAll?.(); rt.livingStage.teardownAll(Boolean(removeStyle)); rt.homePlaque.unmount();
      rt.peekActive = false; rt.highlightRolloff = 0; unmountMediaNode(); rmNode(rt.rootEl);
      try { const orph = doc.getElementById?.(C.WALLPAPER_ROOT_ID); if (orph) { for (const v of orph.querySelectorAll?.('video') || []) releaseVideoElement(v); orph.remove?.(); } } catch {}
      rt.rootEl = rt.stageEl = rt.dimEl = rt.grainEl = null; clearCssVarsAndAttrs();
      if (removeStyle) { rt.curator?.disposeDnaCanvas?.(); detachAdoptedStyleSheet(); rmNode(doc.getElementById?.(C.WALLPAPER_STYLE_ID)); }
    }
    function ensureRootLayer() {
      if (rt.destroyed || !doc.body) return null;
      if (rt.rootEl && rt.rootEl.parentElement === doc.body && rt.stageEl) return rt.rootEl;
      const ex = doc.getElementById?.(C.WALLPAPER_ROOT_ID);
      if (ex) { for (const v of ex.querySelectorAll?.('video') || []) releaseVideoElement(v); ex.remove?.(); }
      const mkDiv = (cls) => { const d = markNoTrOwned(doc.createElement('div')); if (cls) d.className = cls; return d; };
      const el = mkDiv(''); el.id = C.WALLPAPER_ROOT_ID; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-ag-prism-layer', 'wallpaper');
      const stage = mkDiv('ag-prism-wp-stage'), dim = mkDiv('ag-prism-wp-dim'), grain = mkDiv('ag-prism-wp-grain'), uri = getStaticBlueNoiseUri(doc);
      if (uri) grain.style.backgroundImage = `url("${uri}")`;
      el.appendChild(stage); el.appendChild(dim); el.appendChild(grain);
      if (doc.body.firstChild && typeof doc.body.insertBefore === 'function') doc.body.insertBefore(el, doc.body.firstChild); else doc.body.appendChild(el);
      rt.rootEl = el; rt.stageEl = stage; rt.dimEl = dim; rt.grainEl = grain; return el;
    }
    function attachFxAndProcedural(bgCanvas) {
      if (rt.destroyed || !rt.rootEl) return;
      const eco = isPerformanceEcoMode(doc, win);
      if (!bgCanvas || rt.mediaTag === 'IMG' || rt.mediaTag === 'VIDEO') { releaseFxCanvas(); return; }
      const procMod = getProceduralMod(); if (!procMod?.createProceduralEngine) return;
      if (!rt.fxCanvasEl && !eco) {
        const fx = markNoTrOwned(doc.createElement('canvas')); fx.className = 'ag-prism-wp-fx'; fx.setAttribute('aria-hidden', 'true');
        if (rt.dimEl && typeof rt.rootEl.insertBefore === 'function') rt.rootEl.insertBefore(fx, rt.dimEl); else rt.rootEl.appendChild(fx);
        rt.fxCanvasEl = fx;
      }
      if (!rt.procEngine) rt.procEngine = procMod.createProceduralEngine({ window: win, document: doc, onCanvasSwap: (nx, pv) => { if (rt.mediaEl === pv) rt.mediaEl = nx; } });
      rt.procEngine.attach(bgCanvas, eco ? null : rt.fxCanvasEl); syncProceduralState(true);
      if (bgCanvas && rt.mediaTag === 'CANVAS') {
        rt.curator.sampleSourceDna(null); applyCssVars();
        if (!doc.documentElement?.classList?.contains?.('no-transitions')) rt.curator.broadcastCuratorSync();
      }
    }
    function activateBuiltinFallback(reasonCode) {
      if (rt.destroyed || !rt.stageEl) return;
      const procMod = getProceduralMod(); rt.lastError = reasonCode || 'video-stream-blocked';
      if (!procMod?.createProceduralEngine) { rt.renderMode = 'error'; notify(); return; }
      unmountMediaNode();
      const cv = markNoTrOwned(doc.createElement('canvas')); cv.className = 'ag-prism-wp-media'; cv.setAttribute('aria-hidden', 'true');
      rt.stageEl.appendChild(cv); rt.mediaEl = cv; rt.mediaTag = 'CANVAS'; rt.activeSrc = 'builtin:fallback'; rt.renderMode = 'fallback-builtin';
      attachFxAndProcedural(cv); notify();
    }
    async function tryImageBlobFallback(targetImg, targetRev, targetBlobKey) {
      const spec = rt.curator.resolveActiveMediaSpec(), blobKey = targetBlobKey || `${targetRev}:${spec.slotKey}:${spec.mediaUrl || ''}`;
      if (rt.destroyed || rt.blobFallbackInFlight || rt.blobFallbackTriedKey === blobKey || !rt.state.enabled || spec.mediaType !== 'image') return;
      rt.blobFallbackTriedKey = blobKey; rt.blobFallbackInFlight = true;
      try {
        const res = await bridge.getMediaBlob({ rev: targetRev, slot: spec.slotKey });
        if (rt.destroyed || !rt.state.enabled || rt.state.rev !== targetRev || targetImg !== rt.mediaEl) return;
        if (!res?.ok || !res.base64 || !res.mimeType) { rt.renderMode = 'error'; rt.lastError = res?.code || res?.error || 'csp-blocked'; notify(); return; }
        const bytes = decodeBase64ToBytes(res.base64, win), BlobCtor = win.Blob || (typeof Blob !== 'undefined' ? Blob : null), urlApi = win.URL || (typeof URL !== 'undefined' ? URL : null);
        if (!BlobCtor || !urlApi?.createObjectURL || !bytes.length) { rt.renderMode = 'error'; rt.lastError = 'blob-api-unavailable'; notify(); return; }
        const nextUrl = urlApi.createObjectURL(new BlobCtor([bytes], { type: res.mimeType })); revokeActiveObjectUrl();
        rt.activeObjectUrl = rt.activeSrc = nextUrl; rt.renderMode = 'blob-fallback'; rt.lastError = '';
        targetImg.setAttribute('data-render-mode', 'blob-fallback'); targetImg.src = nextUrl;
        if (rt.rawMirrorEl) rt.rawMirrorEl.src = nextUrl; notify();
      } catch { if (!rt.destroyed) { rt.renderMode = 'error'; rt.lastError = 'csp-fallback-failed'; notify(); } }
      finally { rt.blobFallbackInFlight = false; }
    }

    return {
      syncBrandPriorityVars, syncDockOpenAttr, applyCssVars, cancelCssBatchRaf, clearCssVarsAndAttrs, ensureStyleTag, syncHoleAvoidance,
      ensureRootLayer, unmountRootLayer, unmountMediaNode, attachFxAndProcedural, releaseFxCanvas,
      syncProceduralState, ensureSplitCurtain, unmountSplitCurtain, setSplit, syncVideoPlayback,
      clearVideoTimers, revokeActiveObjectUrl, activateBuiltinFallback, tryImageBlobFallback, cancelParallaxRaf, resetStageTransform,
    };
  }

  const exported = { createRuntimeDomHelpers };
  G.__agPrismWpRuntimeDom = exported;
  if (typeof window !== 'undefined') window.__agPrismWpRuntimeDom = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
