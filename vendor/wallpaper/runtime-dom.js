// Obsidian Prism - Ch7 L1 DOM, CSS Tokens & Media Layer Helpers
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;
  const req = typeof require === 'function' ? require : null;
  const isFn = (x) => typeof x === 'function';
  const pick = (k, r, opt) => G[k] || (typeof window !== 'undefined' && window[k]) || (req ? (opt ? (() => { try { return req(r); } catch { return null; } })() : req(r)) : null);
  const cMod = pick('__agPrismWpOpticsColor', './optics-color.js'), vMod = pick('__agPrismWpOpticsVision', './optics-vision.js', true);
  const dMod = pick('__agPrismWpOpticsDna', './optics-dna.js'), tMod = pick('__agPrismWpOpticsTokens', './optics-tokens.js');
  const C = pick('__agPrismWpOpticsCss', './optics-css.js'), lMod = pick('__agPrismWpLivingStage', './living-stage.js');
  const curMod = pick('__agPrismWpRuntimeCurator', './runtime-curator.js');
  const { clampNum: cl, rgbTuple, rgbCss, rgbToHex } = cMod, { markNoTrOwned: mkOwn } = C;
  const VARS_ID = C.WALLPAPER_VARS_STYLE_ID || 'ag-prism-wp-vars-css', DOCK_ATTR = C.WALLPAPER_DOCK_OPEN_ATTR || 'data-ag-dock-open';
  const TINT_A = C.WALLPAPER_ADAPTIVE_TINT_ATTR || 'data-ag-wp-adaptive-tint', TINT_S = C.WALLPAPER_TINT_ATTR || 'data-ag-wp-tint';
  const PERS_A = C.WALLPAPER_PERSONA_ATTR || 'data-ag-wp-persona', MONO_A = C.WALLPAPER_MONO_ATTR || 'data-ag-wp-mono';
  const LIVE_A = 'data-ag-wp-live', VBLUR_A = 'data-ag-wp-video-blur', BAURA_A = 'data-ag-wp-bottom-aura', AMB_A = C.WALLPAPER_AMB_ATTR || 'data-ag-prism-wp-amb';
  const EXTRA_A = [LIVE_A, VBLUR_A, PERS_A, MONO_A, BAURA_A];
  const AP_KEYS = 'ap-l:apL ap-t:apT ap-r:apR ap-b:apB ap-w:apW ap-h:apH sb-ap-t:sbApT sb-ap-b:sbApB sb-ap-h:sbApH plaque-left:plaqueLeft'.split(' ').map((s) => s.split(':'));
  const DP_KEYS = 'vibrant-rgb:vibrantTuple vibrant-hex:vibrantHex vibrant-soft:vibrantSoft vibrant-border:vibrantBorder muted-rgb:mutedTuple muted-hex:mutedHex surface-tint-rgb:surfaceTintTuple surface-paper-bg:surfacePaperBg surface-border:surfaceBorder refract-color:refractColor'.split(' ').map((s) => s.split(':'));
  const { isReducedMotionActive: isRM, readPerfCaps, isPerformanceEcoMode: isEco } = lMod, { decodeBase64ToBytes: b64Bytes, releaseVideoElement: relVid } = curMod;
  const WP = '--ag-prism-wp-', BRAND_P = '--primary --ring --ag-cs-accent --primary-foreground --primary-soft --primary-border'.split(' ');
  const ROOT_V = 'opacity blur filter blur-pad dim fit'.split(' ').map((k) => WP + k);
  const AMB_V = 'amb-rgb amb-top amb-rim'.split(' ').map((k) => WP + k);
  const GLASS_V = 'rgb rim border blur sat read-a side-a top-a aux-a input-a'.split(' ').map((k) => `--ag-wp-glass-${k}`).concat('--ag-wp-dim-alpha');
  const FOCAL_V = ['--ag-wp-focal-x', '--ag-wp-focal-y', '--ag-wp-yield-shift-x'];
  const f3 = (v) => v.toFixed(3), n3 = (v) => String(+v.toFixed(3)), rm = (n) => { try { n?.remove?.(); } catch {} };

  function fallbackZonal(mood, exp, isL, sm) {
    const s = sm === 'smoked' || (sm !== 'clear' && mood === 'focus'), t = cl((Number(exp) - 0.05) / 0.9, 0, 1, 0.39);
    const rd = s ? (isL ? 0.8 - t * 0.08 : 0.78 - t * 0.1) : (isL ? 0.28 - t * 0.12 : 0.4 - t * 0.14);
    return { readingAlpha: +rd.toFixed(3), sidebarAlpha: s ? (isL ? 0.78 : 0.72) : (isL ? 0.44 : 0.52), topbarAlpha: s ? (isL ? 0.72 : 0.62) : (isL ? 0.28 : 0.52), auxAlpha: s ? (isL ? 0.78 : 0.7) : (isL ? 0.48 : 0.56), inputAlpha: s ? (isL ? 0.82 : 0.74) : (isL ? 0.55 : 0.65), scrimDimAlpha: s ? (isL ? 0.05 : 0.13) : (isL ? 0.04 : 0.09), lightVeilAlpha: 0.38, glassBlurPx: s ? (mood === 'focus' ? 18 : 14) : 10, glassSaturatePct: isL ? 118 : 108, surfaceMode: s ? 'smoked' : 'clear' };
  }

  function createRuntimeDomHelpers(ctx) {
    const { win, doc, bridge, rt, notify, getProceduralMod, isBrowserHoleActive: isHole, shouldPauseDynamic: isPaused } = ctx;
    let sCache = new WeakMap(); const aCache = new Map();
    const resetDomCaches = () => { sCache = new WeakMap(); aCache.clear(); rt.lastBrandSig = ''; };
    const setSD = (el, pairs, pfx = '') => {
      const st = el?.style; if (!st?.setProperty) return;
      let c = sCache.get(el); if (!c) { c = new Map(); sCache.set(el, c); }
      for (let i = 0; i < pairs.length; i++) {
        const k = pfx ? pfx + pairs[i][0] : pairs[i][0], v = String(pairs[i][1]);
        if (c.get(k) === v) continue;
        c.set(k, v); st.setProperty(k, v);
      }
    };
    const setAD = (h, a, v) => {
      if (!h) return;
      if (v === null || v === false) { if (aCache.get(a) === null && !h.hasAttribute?.(a)) return; aCache.set(a, null); h.removeAttribute?.(a); }
      else { const s = String(v); if (aCache.get(a) === s) return; aCache.set(a, s); h.setAttribute?.(a, s); }
    };
    const clrRaf = (k) => { if (!rt[k]) return; try { (win.cancelAnimationFrame || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null))?.(rt[k]); } catch {} rt[k] = 0; };
    const cancelCssBatchRaf = () => clrRaf('cssBatchRafId');
    const cancelParallaxRaf = () => { clrRaf('parallaxRafId'); rt.pendingParallax = null; };
    const resetStageTransform = () => { cancelParallaxRaf(); if (rt.stageEl?.style) rt.stageEl.style.transform = ''; };
    const syncDockOpenAttr = () => {
      const h = doc.documentElement, host = doc.querySelector?.('[data-testid="ag-prism-dock-host"]');
      const open = host ? host.getAttribute?.('data-dock-open') === '1' : h?.getAttribute?.(DOCK_ATTR) === '1';
      if (h) setAD(h, DOCK_ATTR, open ? '1' : '0'); return open;
    };
    const syncWpLiveAttr = () => {
      const h = doc.documentElement; if (!h) return;
      const live = !rt.destroyed && Boolean(rt.state.enabled) && !isHole() && !rt.peekActive;
      setAD(h, LIVE_A, live ? (rt.curator.getThemeProfile()?.isLight ? 'light' : 'dark') : null);
    };
    const emitVars = (dt) => {
      const sig = `${dt?.tint ?? ''}|${dt?.persona ?? ''}|${dt?.overlayBg ?? ''}|${dt?.overlayFg ?? ''}|${dt?.sp0 ?? ''}`;
      if (rt.lastVarsEventSig === sig) return;
      rt.lastVarsEventSig = sig;
      try {
        const CE = win.CustomEvent || (typeof CustomEvent === 'function' ? CustomEvent : null);
        win.dispatchEvent?.(CE ? new CE('ag-prism-wp-vars-updated', { detail: dt }) : { type: 'ag-prism-wp-vars-updated', detail: dt });
      } catch {}
    };
    const clearHProps = (props) => {
      const h = doc.documentElement, hc = sCache.get(h);
      if (!h?.style?.removeProperty) return;
      for (let i = 0; i < props.length; i++) { hc?.delete(props[i]); h.style.removeProperty(props[i]); }
    };
    const syncVarsTag = (pairs) => {
      if (rt.destroyed || !doc.head) return;
      const body = `:root{${pairs.map(([k, v]) => `--ag-wp-${k}:${v}`).join(';')};}`;
      if (rt.varsCssText === body && doc.getElementById?.(VARS_ID)) return;
      rt.varsCssText = body;
      let st = doc.getElementById?.(VARS_ID) || null;
      if (!st) { st = mkOwn(doc.createElement('style')); st.id = VARS_ID; doc.head.appendChild(st); }
      st.textContent = body;
    };
    function syncBrandPriorityVars(brandOn, bt) {
      const h = doc.documentElement, b = doc.body; if (!h?.style) return;
      const snap = (s, p) => (s?.getPropertyValue ? { v: s.getPropertyValue(p) || '', pr: s.getPropertyPriority?.(p) || '' } : { v: '', pr: '' });
      const rest = (s, p, e) => { if (!s) return; if (e?.v) s.setProperty?.(p, e.v, e.pr || ''); else s.removeProperty?.(p); };
      if (brandOn && bt && !isHole()) {
        const rgbStr = rgbTuple(bt.rgb), sig = `${bt.hex}|${bt.fg}|${bt.soft}|${bt.border}|${rgbStr}`;
        if (!rt.brandApplied) {
          rt.savedInlineBrand = { html: {}, body: {} };
          for (const p of BRAND_P) { rt.savedInlineBrand.html[p] = snap(h.style, p); rt.savedInlineBrand.body[p] = snap(b?.style, p); }
          rt.brandApplied = true;
        } else if (rt.lastBrandSig === sig) { setAD(h, C.WALLPAPER_BRAND_ATTR, '1'); return; }
        rt.lastBrandSig = sig;
        setSD(h, [['brand-rgb', rgbStr], ['brand-hex', bt.hex], ['brand-fg', bt.fg], ['brand-soft', bt.soft], ['brand-border', bt.border]], WP);
        const vals = [bt.hex, bt.hex, bt.hex, bt.fg, bt.soft, bt.border];
        for (let i = 0; i < BRAND_P.length; i++) { h.style.setProperty(BRAND_P[i], vals[i], 'important'); b?.style?.setProperty?.(BRAND_P[i], vals[i], 'important'); }
        setAD(h, C.WALLPAPER_BRAND_ATTR, '1'); return;
      }
      rt.lastBrandSig = '';
      setAD(h, C.WALLPAPER_BRAND_ATTR, null);
      const hc = sCache.get(h);
      for (const k of ['rgb', 'hex', 'fg', 'soft', 'border']) { const p = `${WP}brand-${k}`; hc?.delete(p); h.style.removeProperty?.(p); }
      if (rt.brandApplied) { const sv = rt.savedInlineBrand; rt.brandApplied = false; rt.savedInlineBrand = null; for (const p of BRAND_P) { rest(h.style, p, sv?.html?.[p]); rest(b?.style, p, sv?.body?.[p]); } }
    }
    function releaseFxCanvas() {
      if (rt.procEngine) { try { rt.procEngine.destroy(); } catch {} rt.procEngine = null; }
      if (rt.fxCanvasEl) { try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; } catch {} rm(rt.fxCanvasEl); rt.fxCanvasEl = null; }
    }
    function syncProceduralState(forceRedraw) {
      if (rt.destroyed) return;
      const spec = rt.curator.resolveActiveMediaSpec(), meta = rt.curator.detectHostThemeMeta(), slot = spec.slot;
      const paused = isPaused(), eco = isEco(doc, win), caps = readPerfCaps(doc, win), ag = rt.curator.readAgentSignals();
      rt.livingStage.syncAgentBreathing(paused ? null : ag);
      const useB = spec.kind === 'builtin' || rt.renderMode === 'fallback-builtin';
      const masterBg = Boolean(useB && spec.builtinId === 'daylight-blinds' && rt.stageBridge?.isMasterActive?.() && rt.stageBridge?.isWebglActive?.());
      if (!useB || rt.mediaTag === 'IMG' || (rt.mediaTag === 'VIDEO' && rt.renderMode !== 'fallback-builtin') || (eco && !useB) || masterBg) { releaseFxCanvas(); return; }
      if (!rt.procEngine && rt.state.enabled && rt.rootEl && !eco && rt.mediaTag === 'CANVAS') { attachFxAndProcedural(rt.mediaEl); return; }
      if (!rt.procEngine) return;
      if (eco && rt.fxCanvasEl) { try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; } catch {} }
      rt.procEngine.configure({
        useBuiltin: useB, builtinId: spec.builtinId || (meta.theme === 'light' ? 'daylight-blinds' : 'obsidian-caustics'),
        theme: meta.theme, palette: meta.palette, lightPreset: meta.lightPreset, accentKey: meta.accentKey,
        motion: eco || isRM(doc, win) ? 'off' : meta.motion, vibe: eco ? 'static' : (slot.vibe || 'ambient'),
        disableParticles: eco, maxDpr: caps.maxDpr || 1.5, tintRgb: rt.activeRimRgb, paused,
        releaseVram: paused && (doc.hidden === true || isHole() || doc.documentElement?.getAttribute?.('data-ag-pp-open') === '1'),
        agent: ag, forceRedraw: Boolean(forceRedraw),
      });
    }

    function applyCssVarsNow() {
      if (rt.destroyed || !rt.state.enabled) return;
      const h = doc.documentElement; if (!h?.style?.setProperty) return;
      const cu = rt.curator, st = rt.state, prof = cu.getThemeProfile(), slot = cu.getActiveSlot(), adv = slot.advanced || {}, isL = prof.isLight;
      if (rt.appliedCssMode !== (isL ? 'light' : 'dark')) ensureStyleTag();
      if (!rt.dnaData) rt.dnaData = rt.paletteData = dMod.buildFallbackDna(prof.accentRgb, isL);
      if (!rt.paletteData) rt.paletteData = rt.dnaData;
      const dna = rt.dnaData, pal = rt.paletteData, sws = pal.swatches || [];
      const activeSw = sws[cl(adv.selectedSwatchIndex, 0, Math.max(0, sws.length - 1), 0)] || { rgb: prof.accentRgb };
      rt.activeRimRgb = (activeSw.rgb || prof.accentRgb).slice();

      const useV2 = Boolean(st._hasV2), stage = slot.stage === 'island' || slot.stage === 'aperture' ? slot.stage : 'melt';
      const exp = cl(useV2 ? slot.exposure : st.opacity, 0.05, useV2 ? 0.95 : 0.85, 0.4), expT = cl((exp - 0.05) / 0.9, 0, 1, 0.39);
      const rawB = cl(useV2 ? slot.blurPx : st.blurPx, 0, 24, 0), eco = isEco(doc, win);
      const blurPx = eco && useV2 && !cu.isMediaCustomized(cu.getCurrentMediaKey()) ? 0 : rawB;
      const mediaOp = useV2 ? 1 : exp, fit = (useV2 ? slot.fit : st.fit) === 'contain' ? 'contain' : 'cover';
      const blurPad = blurPx > 0 ? Math.min(48, Math.ceil(blurPx * 2)) : 0;

      const tok = cMod.deriveCohesiveSurfaceTokens(rt.activeRimRgb, prof, cl(adv.surfaceCohesion, 0, 1, 0.75));
      const mood = slot.directorMood || 'auto', mTok = tMod.resolveDirectorMoodTokens?.(mood, dna, isL) || null;
      const xp = tMod.computeCrossThemeProtection(dna, isL, mood);
      rt.highlightRolloff = xp.highlightRolloff;

      const isVid = rt.mediaTag === 'VIDEO', isLive = rt.mediaTag === 'LIVE_SCENE', liveBlurOn = isLive && blurPx > 2;
      let fExpr = 'none';
      if (isVid || isLive) { if ((isVid && blurPx > 0) || liveBlurOn) fExpr = `blur(${Math.round(blurPx)}px)`; }
      else {
        const fp = [];
        if (blurPx > 0) fp.push(`blur(${Math.round(blurPx)}px)`);
        if (rt.highlightRolloff > 0) fp.push(`brightness(${rt.highlightRolloff}) contrast(1.04) saturate(1.04)`);
        if (fp.length) fExpr = fp.join(' ');
      }

      const wcag = adv.wcagLock !== false, sMode = (mood === 'focus' || stage === 'island') ? 'smoked' : 'clear';
      const tintOn = st.adaptiveTint !== false, tintVal = tintOn ? '1' : '0';
      const z = tMod.computeZonalSmokedGlassAlphas ? tMod.computeZonalSmokedGlassAlphas(dna, mood, exp, isL, wcag, sMode) : fallbackZonal(mood, exp, isL, sMode);
      const rawG = Array.isArray(tok.glassRgb) && tok.glassRgb.length >= 3 ? tok.glassRgb : (isL ? tok.l2 : tok.l1);
      const gRgb = (!tintOn && isL) ? [250, 249, 247] : rawG, gCss = (!tintOn && isL) ? '250, 249, 247' : (tok.glassCss || rgbTuple(gRgb));
      const gRim = tok.glassRimCss || (isL ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.09)');
      const gBd = tok.glassBorderCss || (isL ? 'rgba(18,22,30,0.09)' : 'rgba(255,255,255,0.08)');
      const lm = rt.layoutMetrics;
      const readA = cl(z.readingAlpha, 0.1, isL ? 0.88 : 0.86, isL ? 0.24 : 0.36), sideA = cl(z.sidebarAlpha, 0.4, 0.88, isL ? 0.44 : 0.54);
      const topA = cl(z.topbarAlpha, 0.2, 0.84, isL ? 0.28 : 0.52), auxA = cl(z.auxAlpha, 0.44, 0.88, isL ? 0.48 : 0.56);
      const inA = cl(z.inputAlpha, 0.5, 0.9, isL ? 0.55 : 0.65), sDim = cl(z.scrimDimAlpha, 0.02, 0.24, isL ? 0.04 : 0.09);
      const dimOv = useV2 ? sDim : cl(st.dimOverlay, 0, 0.85, 0.45);
      const gBlur = Math.round(cl(z.glassBlurPx, 0, 22, sMode === 'smoked' ? 14 : 10)), gSat = Math.round(cl(z.glassSaturatePct, 100, 125, isL ? 118 : 108));

      const effW = pal.meanLuma * 0.55 + (isL ? pal.p15Luma : pal.p85Luma) * 0.45, wv = Math.round(cl(effW, 0, 1, isL ? 0.8 : 0.14) * 255);
      rt.currentContrast = cMod.computeEffectiveContrast(effW, readA, blurPx, { ...prof, scrimRgb: gRgb });
      if (vMod?.computeApcaLc) { const iv = 1 - readA; rt.currentApcaLc = vMod.computeApcaLc(prof.fgRgb, [gRgb[0] * readA + wv * iv, gRgb[1] * readA + wv * iv, gRgb[2] * readA + wv * iv]); }
      rt.lowContrastWarning = Boolean(!wcag && rt.currentContrast < 4.5);

      const rEdge = cl(0.46 - expT * 0.46, 0, 0.46, 0.16), lEdge = cl(0.62 - expT * 0.42, 0.14, 0.62, 0.4);
      const nEdge = cl(0.66 - expT * 0.4, 0.22, 0.66, 0.44), homeA = cl(0.24 - exp * 0.16, 0.04, 0.24);
      const surfA = cl(Math.max(readA + 0.06, 0.62), 0.58, 0.9, 0.72), compA = cl(inA + 0.04, 0.6, 0.92, 0.72), codeA = cl(Math.max(readA + 0.16, 0.86), 0.8, 0.94, 0.88);
      const focalOut = tMod.resolveFocalAndObjectPos({ ...adv, directorMood: mood }, rt.focalPoint, dna?.smartComposition, lm);
      const meltGrad = sMode === 'clear' && tMod.buildClearFeatherCloudGradient
        ? tMod.buildClearFeatherCloudGradient(gRgb, readA, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow)
        : tMod.buildMeltScrimGradient(gRgb, readA, rEdge, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow, focalOut.fx, lEdge, nEdge);
      const sideGrad = tMod.buildSidebarMeltGradient(gRgb, sideA), topGrad = tMod.buildTopGuardGradient(gRgb, dna.topRowGlare, dna.recommendedTopSpanPx, isL);
      const cloudGrad = tMod.buildLocalLightFieldCloud(gRgb, dna, lm, win.innerWidth || 1440, isL, false, mood);

      const dockOpen = syncDockOpenAttr(), sc = dna?.smartComposition;
      const sy = vMod?.computeSmartSubjectYield ? vMod.computeSmartSubjectYield(sc || rt.focalPoint, { ...lm, dockOpen }, dockOpen) : { focalXCss: `${Math.round(focalOut.fx * 100)}%`, focalYCss: `${Math.round(focalOut.fy * 100)}%`, yieldShiftCss: dockOpen ? '-7.5%' : '0%' };
      const zones = sc?.rawZones && vMod?.solveSpatialZoneAlphas ? vMod.solveSpatialZoneAlphas(sc.rawZones, isL) : (vMod?.estimateSpatialZonesFromDna?.(dna, isL) || { top: { alpha: 0 }, left: { alpha: 0 }, center: { alpha: 0 }, bottom: { alpha: 0 } });
      const cp = dna?.chromaProfile;
      const dSeed = sc?.dualPaletteRaw ? (cp ? { ...sc.dualPaletteRaw, ...cp } : sc.dualPaletteRaw) : { ...(cp || {}), effectiveChroma: dna?.effChroma ?? dna?.meanChroma ?? 0.06, meanChroma: dna?.meanChroma ?? 0.06, p95Chroma: dna?.p95Chroma ?? dna?.meanChroma ?? 0.06, vibrantSeed: rt.activeRimRgb, mutedSeed: rt.activeRimRgb };
      const dp = (vMod?.resolveDualPaletteTokens || cMod.resolveDualPaletteTokens)(dSeed, isL);
      const toHex = vMod?.rgbToHex || rgbToHex, fbSp = { rgb: dp.vibrantRgb || rt.activeRimRgb, hex: dp.vibrantHex || toHex(rt.activeRimRgb), tuple: dp.vibrantTuple || rgbTuple(rt.activeRimRgb) };
      const resolvedPersona = dna?.persona || dp.persona || (vMod?.classifyWallpaperPersona || cMod.classifyWallpaperPersona)(dna, isL, dp.isMonochrome);
      const isMonoP = resolvedPersona === 'achromatic-silver' || dp.isMonochrome;
      const sp = tintOn ? (vMod?.derivePrismSpectrumTokens?.(sws, rt.activeRimRgb, isL, isMonoP, dna) || { sp0: fbSp, sp1: fbSp, sp2: fbSp, sp3: fbSp, persona: resolvedPersona }) : null;
      const persona = tintOn ? (sp?.persona || resolvedPersona) : null;
      const trSrc = Array.isArray(dna?.topRightRgb) && dna.topRightRgb.length >= 3 ? dna.topRightRgb : (dna?.edgeColors?.top || (isL ? [242, 245, 250] : [14, 16, 22]));
      const ro = rt.highlightRolloff > 0 ? rt.highlightRolloff : 1, barA = cl(topA * (isL ? 0.82 : 0.88), 0.15, 0.92, isL ? 0.25 : 0.45);
      const ovRgb = [0, 1, 2].map((i) => Math.round(cl((cl(trSrc[i] * ro, 0, 255, 0) * (1 - dimOv) + gRgb[i] * dimOv) * (1 - barA) + gRgb[i] * barA, 0, 255, isL ? 240 : 18)));
      const ovBg = toHex(ovRgb), apcaFn = vMod?.computeApcaLc || cMod.computeApcaLc;
      const ovFg = apcaFn ? (Math.abs(apcaFn([250, 250, 250], ovRgb)) >= Math.abs(apcaFn([24, 24, 27], ovRgb)) ? '#FAFAFA' : '#18181B') : (isL ? '#18181B' : '#FAFAFA');
      const sR = dp.surfaceTintRgb, washiRgb = !tintOn ? [250, 249, 247] : (dp.isMonochrome ? [246, 247, 250] : (isL && Array.isArray(sR) ? sR.slice(0, 3) : [250, 248, 245]));
      const pPairs = tintOn && sp ? [0, 1, 2, 3].flatMap((i) => [[`prism-${i}`, sp[`sp${i}`].hex], [`prism-${i}-rgb`, sp[`sp${i}`].tuple]]) : [];
      const cPairs = [...pPairs, ['titlebar-overlay-bg', ovBg], ['titlebar-overlay-rgb', rgbTuple(ovRgb)], ['titlebar-overlay-fg', ovFg], ['washi-rgb', rgbTuple(washiRgb)]];
      if (!tintOn) clearHProps([0, 1, 2, 3].flatMap((i) => [`--ag-wp-prism-${i}`, `--ag-wp-prism-${i}-rgb`]));
      syncVarsTag([
        ['focal-x', sy.focalXCss], ['focal-y', sy.focalYCss], ['yield-shift-x', sy.yieldShiftCss],
        ['zone-top-a', zones.top.alpha], ['zone-left-a', zones.left.alpha], ['zone-center-a', zones.center.alpha], ['zone-bottom-a', zones.bottom.alpha],
        ['light-veil-a', f3(cl(z.lightVeilAlpha, 0.24, 0.48, 0.38))],
        ...(tintOn ? DP_KEYS.map(([k, p]) => [k, dp[p]]) : []),
        ...cPairs,
      ]);
      setSD(h, cPairs, '--ag-wp-');
      setSD(rt.rootEl, [[FOCAL_V[0], sy.focalXCss], [FOCAL_V[1], sy.focalYCss], [FOCAL_V[2], sy.yieldShiftCss]]);

      const meta = cu.detectHostThemeMeta(), pVal = adv.parallax ?? slot.parallax ?? st.parallax;
      const pActive = !eco && !isRM(doc, win) && slot.vibe !== 'static' && (meta.motion === 'standard' || meta.motion === 'ultra') && !(pVal !== undefined && Number(pVal) <= 0);
      const pScale = pActive ? 1.022 : 1; rt.currentParallaxScale = pScale;
      if (!pActive || isPaused()) resetStageTransform();
      else if (rt.stageEl?.style && !rt.stageEl.style.transform) rt.stageEl.style.transform = `translate3d(0px,0px,0) scale(${pScale})`;
      ctx.syncParallaxListener?.();
      const rimT = rgbTuple(rt.activeRimRgb), opV = n3(exp), blV = `${Math.round(blurPx)}px`, bpV = `${blurPad}px`, dmV = n3(dimOv);
      setSD(rt.rootEl, [['opacity', opV], ['blur', blV], ['filter', fExpr], ['blur-pad', bpV], ['dim', dmV], ['fit', fit]], WP);
      setSD(rt.stageEl, [['blur-pad', bpV]], WP);
      setSD(rt.mediaEl, [['opacity', opV], ['blur', blV], ['filter', fExpr], ['fit', fit]], WP);
      setSD(rt.rawMirrorEl, [['fit', fit]], WP); setSD(rt.dimEl, [['dim', dmV]], WP);
      if (doc.body?.style) {
        if (typeof st.convOverlay === 'number') setSD(doc.body, [['--ag-prism-wp-conv-scrim', `${Math.round(st.convOverlay * 100)}%`]]);
        else { sCache.get(doc.body)?.delete('--ag-prism-wp-conv-scrim'); doc.body.style.removeProperty?.('--ag-prism-wp-conv-scrim'); }
      }
      setSD(h, [['rgb', gCss], ['rim', gRim], ['border', gBd], ['blur', `${gBlur}px`], ['sat', `${gSat}%`], ['read-a', f3(readA)], ['side-a', f3(sideA)], ['top-a', f3(topA)], ['aux-a', f3(auxA)], ['input-a', f3(inA)]], '--ag-wp-glass-');
      setSD(h, [['--ag-wp-dim-alpha', f3(sDim)]]);
      const hKeys = 'media-opacity scrim-rgb sidebar-rgb tint-rgb rim-rgb reading-alpha sidebar-alpha home-alpha shell-alpha scale split-x'.split(' ');
      const hVals = [n3(mediaOp), rgbTuple(tok.l0), rgbTuple(tok.l1), rimT, rimT, f3(readA), f3(sideA), f3(homeA), '0.000', String(pScale), `${rt.splitPct.toFixed(2)}%`];
      setSD(h, hKeys.map((k, i) => [k, hVals[i]]).concat([0, 1, 2, 3, 4].flatMap((i) => [[`l${i}`, rgbCss(tok[`l${i}`])], [`l${i}-rgb`, rgbTuple(tok[`l${i}`])]]), [['code-bg', rgbCss(tok.codeRgb)], ['code-rgb', rgbTuple(tok.codeRgb)], ['code-head-rgb', rgbTuple(tok.codeHeadRgb)], ['border', tok.border], ['border-strong', tok.borderStrong], ['divider', tok.divider], ['rim-top', tok.rimTop], ['shadow', tok.shadow], ['island-shadow', tok.islandShadow], ['surf-alpha', f3(surfA)], ['comp-alpha', f3(compA)], ['code-alpha', f3(codeA)], ['focal-x', `${Math.round(focalOut.fx * 100)}%`], ['focal-y', `${Math.round(focalOut.fy * 100)}%`], ['obj-pos', focalOut.objPos], ['col-left', `${lm.colLeft.toFixed(1)}px`], ['col-right', `${lm.colRight.toFixed(1)}px`], ['col-width', `${lm.colWidth.toFixed(1)}px`], ['melt-bg', meltGrad], ['sidebar-melt', sideGrad], ['top-guard', topGrad], ['local-cloud', cloudGrad]], AP_KEYS.map(([k, p]) => [k, `${lm[p]}px`])), WP);
      const brandOn = Boolean(st.enabled && adv.brandResonance !== false), grainOn = Boolean(!isL && !eco && adv.filmGrain !== false && st.enabled);
      syncBrandPriorityVars(brandOn, brandOn ? cMod.deriveBrandAccentTokens(rt.activeRimRgb, isL, { archetype: dna.archetype, persona: resolvedPersona, sp0Rgb: sp?.sp0?.rgb }) : null);
      for (const [a, v] of [
        [C.WALLPAPER_STAGE_ATTR, stage], [C.WALLPAPER_SCENE_ATTR, lm.scene], [C.WALLPAPER_NARROW_ATTR, lm.narrow ? '1' : '0'],
        [C.WALLPAPER_CURATED_ATTR, '1'], [C.WALLPAPER_PAPER_VEIL_ATTR, xp.isLightDarkCross ? '1' : null],
        [C.WALLPAPER_AP_RIGHT_ATTR, lm.apRight ? '1' : null], [C.WALLPAPER_AP_SIDE_ATTR, lm.apSide ? '1' : null],
        [C.WALLPAPER_GRAIN_ATTR, grainOn ? '1' : null], [C.WALLPAPER_RIM_ATTR, adv.mascotResonance !== false && st.enabled ? '1' : null],
        [C.WALLPAPER_SURFACE_ATTR || 'data-ag-wp-surface', sMode],
        [TINT_A, tintVal], [TINT_S, tintVal], [PERS_A, persona], [MONO_A, tintOn && isMonoP ? '1' : null],
        [BAURA_A, adv.bottomAura === false ? '0' : '1'], [VBLUR_A, (isVid && blurPx > 0) || liveBlurOn ? '1' : null],
      ]) setAD(h, a, v);
      syncWpLiveAttr();
      emitVars({ tint: tintVal, persona, overlayBg: ovBg, overlayFg: ovFg, sp0: sp?.sp0?.hex || '' });
      if (C.THEATER_MOOD_ATTR) setAD(h, C.THEATER_MOOD_ATTR, mood);
      if (grainOn && rt.grainEl && !rt.grainEl.style.backgroundImage) { const uri = tMod.getStaticBlueNoiseUri(doc); if (uri) rt.grainEl.style.backgroundImage = `url("${uri}")`; }

      rt.homePlaque.sync(); rt.livingStage.syncTheaterAct?.(); rt.livingStage.syncMicaLoop?.();
      rt.stageBridge?.syncVisualState?.({ focalOut, moodTokens: mTok, prof, layoutMetrics: lm, exposure: exp, blurPx, fit, vibe: slot.vibe, activeRimRgb: rt.activeRimRgb, tokens: tok, highlightRolloff: rt.highlightRolloff, paused: isPaused() });
    }

    function applyCssVars(opts) {
      if (rt.destroyed || !rt.state.enabled) return;
      if (opts?.batch && !opts.forceSync) {
        if (rt.cssBatchRafId) return;
        const raf = win.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
        if (isFn(raf)) { rt.cssBatchRafId = raf(() => { rt.cssBatchRafId = 0; applyCssVarsNow(); }); return; }
      }
      cancelCssBatchRaf(); applyCssVarsNow();
    }

    function clearCssVarsAndAttrs() {
      cancelCssBatchRaf(); resetDomCaches(); syncBrandPriorityVars(false, null); rt.varsCssText = '';
      rm(doc.getElementById?.(VARS_ID));
      for (const n of [rt.rootEl, rt.stageEl, rt.mediaEl, rt.rawMirrorEl, rt.dimEl]) if (n?.style?.removeProperty) for (const k of ROOT_V) n.style.removeProperty(k);
      if (rt.rootEl) {
        rt.rootEl.removeAttribute?.(AMB_A);
        if (rt.rootEl.style?.removeProperty) { for (const k of FOCAL_V) rt.rootEl.style.removeProperty(k); for (const k of AMB_V) rt.rootEl.style.removeProperty(k); }
        const amb = rt.ambientEl || rt.rootEl.querySelector?.('.ag-prism-wp-ambient');
        if (amb?.style) { amb.style.backgroundImage = ''; amb.style.opacity = ''; }
      }
      const h = doc.documentElement;
      if (h?.style?.removeProperty) { for (const k of C.CSS_VARS) h.style.removeProperty(k); for (const k of GLASS_V) h.style.removeProperty(k); }
      doc.body?.style?.removeProperty?.('--ag-prism-wp-conv-scrim');
      if (h?.removeAttribute) { for (const a of C.HTML_ATTRS) h.removeAttribute(a); for (const a of EXTRA_A) h.removeAttribute(a); }
      rt.livingStage?.stopMica?.(true);
      for (const a of EXTRA_A) aCache.set(a, null);
      emitVars({ tint: '0', persona: null, overlayBg: '', overlayFg: '', sp0: '' });
    }
    function detachAdoptedStyleSheet() {
      rt.appliedCssMode = ''; rt.appliedCssText = '';
      if (!rt.adoptedSheet) return;
      const t = rt.adoptedSheet; rt.adoptedSheet = null;
      try { if (doc?.adoptedStyleSheets?.[Symbol.iterator]) doc.adoptedStyleSheets = Array.from(doc.adoptedStyleSheets).filter((s) => s !== t); } catch {}
    }
    function ensureStyleTag() {
      if (rt.destroyed) return null;
      const mode = rt.curator.getThemeProfile()?.isLight ? 'light' : 'dark';
      const css = isFn(C.getWallpaperCssForMode) ? C.getWallpaperCssForMode(mode) : C.WALLPAPER_CSS;
      const chg = rt.appliedCssText !== css;
      try {
        const SC = win.CSSStyleSheet || (typeof CSSStyleSheet === 'function' ? CSSStyleSheet : null);
        if (SC?.prototype?.replaceSync && doc?.adoptedStyleSheets?.[Symbol.iterator]) {
          if (!rt.adoptedSheet) { const s = new SC(); s.replaceSync(css); rt.adoptedSheet = s; }
          else if (chg) rt.adoptedSheet.replaceSync(css);
          rt.appliedCssMode = mode; rt.appliedCssText = css;
          const cur = Array.from(doc.adoptedStyleSheets);
          if (!cur.includes(rt.adoptedSheet)) doc.adoptedStyleSheets = cur.concat(rt.adoptedSheet);
          rm(doc.getElementById?.(C.WALLPAPER_STYLE_ID)); return rt.adoptedSheet;
        }
      } catch { detachAdoptedStyleSheet(); }
      if (!doc.head) return null;
      let st = doc.getElementById?.(C.WALLPAPER_STYLE_ID) || null;
      if (!st) { st = mkOwn(doc.createElement('style')); st.id = C.WALLPAPER_STYLE_ID; st.textContent = css; doc.head.appendChild(st); }
      else if (chg || st.textContent !== css) st.textContent = css;
      rt.appliedCssMode = mode; rt.appliedCssText = css;
      return st;
    }
    function syncHoleAvoidance() {
      if (rt.destroyed) return false;
      const hole = isHole(), h = doc.documentElement;
      if (!rt.state.enabled) { h?.removeAttribute?.(C.WALLPAPER_HOLE_ATTR); syncWpLiveAttr(); return hole; }
      if (h) { setAD(h, C.WALLPAPER_HOLE_ATTR, hole ? '1' : null); if (hole && rt.peekActive) { rt.peekActive = false; h.removeAttribute?.(C.WALLPAPER_PEEK_ATTR); } }
      syncWpLiveAttr();
      if (rt.rootEl) {
        rt.rootEl.hidden = hole;
        if (hole) { rt.rootEl.setAttribute('data-hole-hidden', '1'); if (rt.rootEl.style) rt.rootEl.style.display = 'none'; }
        else { rt.rootEl.removeAttribute('data-hole-hidden'); if (rt.rootEl.style) rt.rootEl.style.display = ''; }
      }
      if (rt.splitCurtainEl) rt.splitCurtainEl.hidden = hole || !rt.splitActive;
      rt.homePlaque.syncVisibilityOnly(hole);
      const prev = rt.lastHoleState; rt.lastHoleState = hole;
      if (hole) { syncBrandPriorityVars(false, null); rt.livingStage.clearGalleryCurtain(true); rt.livingStage.stopAmbilight(false); rt.procEngine?.pause?.(true); rt.stageBridge?.syncLifecycle?.(true); }
      else if (rt.state.enabled && (prev === true || (!rt.brandApplied && rt.curator.getActiveSlot()?.advanced?.brandResonance !== false))) applyCssVars();
      return hole;
    }
    function syncVideoPlayback() {
      if (rt.destroyed) return;
      const paused = isPaused();
      if (rt.mediaEl && rt.mediaTag === 'VIDEO') { rt.videoPausedByRule = paused; try { if (paused) rt.mediaEl.pause?.(); else rt.mediaEl.play?.()?.catch?.(() => {}); } catch {} }
      else rt.videoPausedByRule = false;
      if (paused || isRM(doc, win) || isEco(doc, win) || rt.curator.getActiveSlot().vibe === 'static') resetStageTransform();
      rt.livingStage.syncAgentBreathing(paused ? null : rt.curator.readAgentSignals());
      rt.livingStage.syncAmbilightLoop(); rt.stageBridge?.syncLifecycle?.(paused); syncProceduralState(false);
    }
    function clearVideoTimers() { for (const t of [rt.videoRetryTimer, rt.videoLoadTimer, rt.videoResampleTimer]) if (t) try { clearTimeout(t); } catch {} rt.videoRetryTimer = rt.videoLoadTimer = rt.videoResampleTimer = null; }
    function revokeActiveObjectUrl() { if (!rt.activeObjectUrl) return; const u = rt.activeObjectUrl; rt.activeObjectUrl = ''; try { (win.URL || (typeof URL !== 'undefined' ? URL : null))?.revokeObjectURL?.(u); } catch {} }
    function unmountSplitCurtain() { rt.splitActive = false; doc.documentElement?.removeAttribute?.(C.WALLPAPER_SPLIT_ATTR); rm(rt.rawMirrorEl); rt.rawMirrorEl = null; rm(rt.splitCurtainEl); rt.splitCurtainEl = null; }

    function ensureSplitCurtain() {
      if (rt.destroyed || !doc.body || !rt.state.enabled || isHole()) return;
      const h = doc.documentElement; h?.setAttribute?.(C.WALLPAPER_SPLIT_ATTR, '1');
      if (!rt.splitCurtainEl) {
        const cur = mkOwn(doc.createElement('div')); cur.id = C.WALLPAPER_SPLIT_ID; cur.setAttribute('data-prism-ignore', '1');
        const blade = mkOwn(doc.createElement('div')); blade.className = 'ag-prism-wp-blade';
        const knob = mkOwn(doc.createElement('div')); knob.className = 'ag-prism-wp-blade-knob'; knob.textContent = '\u25C0\u25B6';
        for (const [k, v] of [['data-testid', 'prism-wp-split-knob'], ['data-prism-ignore', '1'], ['role', 'slider'], ['aria-valuemin', '10'], ['aria-valuemax', '90'], ['aria-valuenow', String(Math.round(rt.splitPct))]]) knob.setAttribute(k, v);
        cur.appendChild(blade); cur.appendChild(knob);
        let drag = false;
        const onMove = (ev) => {
          if (!drag || rt.destroyed) return;
          const x = Number(ev?.clientX); if (!Number.isFinite(x)) return;
          rt.splitPct = cl((x / Math.max(320, Number(win.innerWidth) || 1280)) * 100, 10, 90, 50);
          knob.setAttribute('aria-valuenow', String(Math.round(rt.splitPct)));
          setSD(h, [['split-x', `${rt.splitPct.toFixed(2)}%`]], WP);
        };
        const bind = (on) => { const fn = on ? win.addEventListener : win.removeEventListener; try { fn?.call(win, 'pointermove', onMove); fn?.call(win, 'pointerup', onUp); fn?.call(win, 'pointercancel', onUp); } catch {} };
        const onUp = () => { if (drag) { drag = false; bind(false); } };
        knob.addEventListener('pointerdown', (ev) => { ev.preventDefault?.(); ev.stopPropagation?.(); drag = true; bind(true); });
        doc.body.appendChild(cur); rt.splitCurtainEl = cur;
      }
      if (rt.rootEl && rt.mediaTag === 'IMG' && rt.mediaEl?.src && !rt.rawMirrorEl) {
        const m = mkOwn(doc.createElement('img'));
        m.className = 'ag-prism-wp-raw-mirror'; m.setAttribute('alt', ''); m.setAttribute('aria-hidden', 'true'); m.src = rt.mediaEl.src;
        const fv = rt.rootEl.style?.getPropertyValue?.(`${WP}fit`); if (fv) m.style?.setProperty?.(`${WP}fit`, fv);
        rt.rootEl.appendChild(m); rt.rawMirrorEl = m;
      }
    }
    function setSplit(active, pct) {
      if (rt.destroyed) return false;
      if (Number.isFinite(Number(pct))) rt.splitPct = cl(pct, 10, 90, 50);
      rt.splitActive = Boolean(active) && rt.state.enabled && !isHole();
      if (rt.splitActive) { rt.livingStage.clearGalleryCurtain(true); applyCssVars(); ensureSplitCurtain(); } else unmountSplitCurtain();
      rt.livingStage.syncMicaLoop?.();
      notify(); return rt.splitActive;
    }
    function unmountMediaNode(opts) {
      rt.livingStage.stopAmbilight(true); clearVideoTimers(); rt.videoRetryCount = 0; releaseFxCanvas();
      rt.liveSceneCtl?.destroy?.(); rt.liveSceneCtl = null;
      rt.stageBridge?.unmountMedia?.({ preserveWebgl: Boolean(opts?.preserveWebgl) });
      if (rt.mediaEl) {
        if (rt.mediaTag === 'VIDEO') {
          if (rt.stageBridge?.destroyVideoStrict) rt.stageBridge.destroyVideoStrict(rt.mediaEl, true);
          else { relVid(rt.mediaEl); rm(rt.mediaEl); }
        } else {
          if (rt.mediaTag === 'IMG') { try { rt.mediaEl.removeAttribute?.('src'); rt.mediaEl.src = ''; } catch {} }
          else if (rt.mediaTag === 'CANVAS') { try { rt.mediaEl.width = rt.mediaEl.height = 0; } catch {} }
          rm(rt.mediaEl);
        }
      }
      rm(rt.rawMirrorEl); rt.rawMirrorEl = rt.mediaEl = null; rt.mediaTag = rt.activeSrc = ''; revokeActiveObjectUrl();
    }
    function unmountRootLayer(removeStyle) {
      resetStageTransform(); unmountSplitCurtain();
      rt.stageBridge?.teardownAll?.(); rt.livingStage.teardownAll(Boolean(removeStyle)); rt.homePlaque.unmount();
      rt.peekActive = false; rt.highlightRolloff = 0; unmountMediaNode(); rm(rt.rootEl);
      try { const o = doc.getElementById?.(C.WALLPAPER_ROOT_ID); if (o) { for (const v of o.querySelectorAll?.('video') || []) relVid(v); o.remove?.(); } } catch {}
      rt.rootEl = rt.stageEl = rt.ambientEl = rt.dimEl = rt.grainEl = null; clearCssVarsAndAttrs();
      if (removeStyle) { rt.curator?.disposeDnaCanvas?.(); detachAdoptedStyleSheet(); rm(doc.getElementById?.(C.WALLPAPER_STYLE_ID)); }
    }
    function ensureRootLayer() {
      if (rt.destroyed || !doc.body) return null;
      if (rt.rootEl && rt.rootEl.parentElement === doc.body && rt.stageEl) return rt.rootEl;
      const ex = doc.getElementById?.(C.WALLPAPER_ROOT_ID);
      if (ex) { for (const v of ex.querySelectorAll?.('video') || []) relVid(v); ex.remove?.(); }
      const mkDiv = (cls) => { const d = mkOwn(doc.createElement('div')); if (cls) d.className = cls; return d; };
      const el = mkDiv('ag-prism-wp-root'); el.id = C.WALLPAPER_ROOT_ID; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-ag-prism-layer', 'wallpaper');
      const stage = mkDiv('ag-prism-wp-stage'), amb = mkDiv('ag-prism-wp-ambient'), dim = mkDiv('ag-prism-wp-dim'), grain = mkDiv('ag-prism-wp-grain'), uri = tMod.getStaticBlueNoiseUri(doc);
      amb.setAttribute('aria-hidden', 'true');
      if (uri) grain.style.backgroundImage = `url("${uri}")`;
      el.appendChild(stage); el.appendChild(amb); el.appendChild(dim); el.appendChild(grain);
      if (doc.body.firstChild && isFn(doc.body.insertBefore)) doc.body.insertBefore(el, doc.body.firstChild); else doc.body.appendChild(el);
      rt.rootEl = el; rt.stageEl = stage; rt.ambientEl = amb; rt.dimEl = dim; rt.grainEl = grain; return el;
    }
    function attachFxAndProcedural(bgCanvas) {
      if (rt.destroyed || !rt.rootEl) return;
      const eco = isEco(doc, win);
      if (!bgCanvas || rt.mediaTag === 'IMG' || rt.mediaTag === 'VIDEO') { releaseFxCanvas(); return; }
      const pMod = getProceduralMod(); if (!pMod?.createProceduralEngine) return;
      if (!rt.fxCanvasEl && !eco) {
        const fx = mkOwn(doc.createElement('canvas')); fx.className = 'ag-prism-wp-fx'; fx.setAttribute('aria-hidden', 'true');
        if (rt.dimEl && isFn(rt.rootEl.insertBefore)) rt.rootEl.insertBefore(fx, rt.dimEl); else rt.rootEl.appendChild(fx);
        rt.fxCanvasEl = fx;
      }
      if (!rt.procEngine) rt.procEngine = pMod.createProceduralEngine({ window: win, document: doc, onCanvasSwap: (nx, pv) => { if (rt.mediaEl === pv) rt.mediaEl = nx; } });
      rt.procEngine.attach(bgCanvas, eco ? null : rt.fxCanvasEl); syncProceduralState(true);
      if (bgCanvas && rt.mediaTag === 'CANVAS') {
        rt.curator.sampleSourceDna(null); applyCssVars();
        if (!doc.documentElement?.classList?.contains?.('no-transitions')) rt.curator.broadcastCuratorSync();
      }
    }
    function activateBuiltinFallback(reasonCode) {
      if (rt.destroyed || !rt.stageEl) return;
      const pMod = getProceduralMod(); rt.lastError = reasonCode || 'video-stream-blocked';
      if (!pMod?.createProceduralEngine) { rt.renderMode = 'error'; notify(); return; }
      unmountMediaNode();
      const cv = mkOwn(doc.createElement('canvas')); cv.className = 'ag-prism-wp-media'; cv.setAttribute('aria-hidden', 'true');
      rt.stageEl.appendChild(cv); rt.mediaEl = cv; rt.mediaTag = 'CANVAS'; rt.activeSrc = 'builtin:fallback'; rt.renderMode = 'fallback-builtin';
      attachFxAndProcedural(cv); notify();
    }
    async function tryImageBlobFallback(img, rev, bKey) {
      const spec = rt.curator.resolveActiveMediaSpec(), key = bKey || `${rev}:${spec.slotKey}:${spec.mediaUrl || ''}`;
      if (rt.destroyed || rt.blobFallbackInFlight || rt.blobFallbackTriedKey === key || !rt.state.enabled || spec.mediaType !== 'image') return;
      rt.blobFallbackTriedKey = key; rt.blobFallbackInFlight = true;
      try {
        const res = await bridge.getMediaBlob({ rev, slot: spec.slotKey });
        if (rt.destroyed || !rt.state.enabled || rt.state.rev !== rev || img !== rt.mediaEl) return;
        if (!res?.ok || !res.base64 || !res.mimeType) { rt.renderMode = 'error'; rt.lastError = res?.code || res?.error || 'csp-blocked'; notify(); return; }
        const bytes = b64Bytes(res.base64, win), BC = win.Blob || (typeof Blob !== 'undefined' ? Blob : null), uApi = win.URL || (typeof URL !== 'undefined' ? URL : null);
        if (!BC || !uApi?.createObjectURL || !bytes.length) { rt.renderMode = 'error'; rt.lastError = 'blob-api-unavailable'; notify(); return; }
        const nextUrl = uApi.createObjectURL(new BC([bytes], { type: res.mimeType })); revokeActiveObjectUrl();
        rt.activeObjectUrl = rt.activeSrc = nextUrl; rt.renderMode = 'blob-fallback'; rt.lastError = '';
        img.setAttribute('data-render-mode', 'blob-fallback'); img.src = nextUrl;
        if (rt.rawMirrorEl) rt.rawMirrorEl.src = nextUrl; notify();
      } catch { if (!rt.destroyed) { rt.renderMode = 'error'; rt.lastError = 'csp-fallback-failed'; notify(); } }
      finally { rt.blobFallbackInFlight = false; }
    }

    return {
      syncBrandPriorityVars, syncDockOpenAttr, syncWpLiveAttr, applyCssVars, cancelCssBatchRaf, clearCssVarsAndAttrs, ensureStyleTag, syncHoleAvoidance,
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
