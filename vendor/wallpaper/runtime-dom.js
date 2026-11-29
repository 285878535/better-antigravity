// Obsidian Prism — Channel 7 L1 DOM, CSS Tokens & Media Layer Helpers
// Manages brand priority override, optical CSS vars, hole avoidance, root/FX/split DOM, video playback & blob fallback.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const req = typeof require === 'function' ? require : null;
  const pick = (k, r, opt) => G[k] || (typeof window !== 'undefined' && window[k]) || (req ? (opt ? (() => { try { return req(r); } catch { return null; } })() : req(r)) : null);
  const colorMod = pick('__agPrismWpOpticsColor', './optics-color.js');
  const visionMod = pick('__agPrismWpOpticsVision', './optics-vision.js', true);
  const dnaMod = pick('__agPrismWpOpticsDna', './optics-dna.js');
  const tokensMod = pick('__agPrismWpOpticsTokens', './optics-tokens.js');
  const cssMod = pick('__agPrismWpOpticsCss', './optics-css.js');
  const livingMod = pick('__agPrismWpLivingStage', './living-stage.js');
  const curatorMod = pick('__agPrismWpRuntimeCurator', './runtime-curator.js');

  const { clampNum, rgbTuple, rgbCss, computeEffectiveContrast, deriveCohesiveSurfaceTokens, deriveBrandAccentTokens } = colorMod;
  const { buildFallbackDna } = dnaMod;
  const { getStaticBlueNoiseUri, buildMeltScrimGradient, buildClearFeatherCloudGradient, buildSidebarMeltGradient, buildTopGuardGradient, buildLocalLightFieldCloud, computeCrossThemeProtection, resolveDirectorMoodTokens, resolveFocalAndObjectPos } = tokensMod;
  const {
    WALLPAPER_ROOT_ID, WALLPAPER_STYLE_ID, WALLPAPER_SPLIT_ID, WALLPAPER_HOLE_ATTR, WALLPAPER_PEEK_ATTR,
    WALLPAPER_SPLIT_ATTR, WALLPAPER_RIM_ATTR, WALLPAPER_STAGE_ATTR, WALLPAPER_SCENE_ATTR, WALLPAPER_NARROW_ATTR,
    WALLPAPER_GRAIN_ATTR, WALLPAPER_AP_RIGHT_ATTR, WALLPAPER_AP_SIDE_ATTR, WALLPAPER_CURATED_ATTR,
    WALLPAPER_PAPER_VEIL_ATTR, WALLPAPER_BRAND_ATTR, WALLPAPER_SURFACE_ATTR, THEATER_MOOD_ATTR, HTML_ATTRS, CSS_VARS, WALLPAPER_CSS, markNoTrOwned,
  } = cssMod;
  const { isReducedMotionActive, readPerfCaps, isPerformanceEcoMode } = livingMod;
  const { decodeBase64ToBytes, releaseVideoElement } = curatorMod;

  const WP_PFX = '--ag-prism-wp-';
  const BRAND_PROPS = ['--primary', '--ring', '--ag-cs-accent', '--primary-foreground', '--primary-soft', '--primary-border'];
  const ROOT_WP_VARS = ['opacity', 'blur', 'filter', 'blur-pad', 'dim', 'fit'].map((k) => WP_PFX + k);
  const GLASS_VARS = ['rgb', 'rim', 'border', 'blur', 'sat', 'read-a', 'side-a', 'top-a', 'aux-a', 'input-a'].map((k) => `--ag-wp-glass-${k}`).concat('--ag-wp-dim-alpha');

  function fallbackZonalAlphas(mood, exposure, isLight, surfaceMode) {
    const sm = surfaceMode === 'smoked' || (surfaceMode !== 'clear' && mood === 'focus');
    const t = clampNum((Number(exposure) - 0.05) / 0.90, 0, 1, 0.39);
    const rd = sm ? (isLight ? 0.80 - t * 0.08 : 0.78 - t * 0.10) : (isLight ? 0.44 - t * 0.12 : 0.40 - t * 0.14);
    const r3 = (v) => Number(v.toFixed(3));
    return {
      readingAlpha: r3(rd),
      sidebarAlpha: r3(sm ? (isLight ? 0.78 : 0.72) : (isLight ? 0.60 : 0.52)),
      topbarAlpha: r3(sm ? (isLight ? 0.72 : 0.62) : (isLight ? 0.62 : 0.52)),
      auxAlpha: r3(sm ? (isLight ? 0.78 : 0.70) : (isLight ? 0.64 : 0.56)),
      inputAlpha: r3(sm ? (isLight ? 0.82 : 0.74) : (isLight ? 0.72 : 0.65)),
      scrimDimAlpha: r3(sm ? (isLight ? 0.05 : 0.13) : (isLight ? 0.04 : 0.09)),
      glassBlurPx: sm ? (mood === 'focus' ? 18 : 14) : 10,
      glassSaturatePct: isLight ? 118 : 130,
      surfaceMode: sm ? 'smoked' : 'clear',
    };
  }

  function createRuntimeDomHelpers(ctx) {
    const { win, doc, bridge, rt, notify, getProceduralMod, isBrowserHoleActive, shouldPauseDynamic } = ctx;
    let styleCache = new WeakMap();
    const attrCache = new Map();
    const resetDomCaches = () => { styleCache = new WeakMap(); attrCache.clear(); };
    const setStyleDiff = (el, pairs, pfx = '') => {
      const st = el && el.style;
      if (!st || typeof st.setProperty !== 'function') return;
      let cache = styleCache.get(el);
      if (!cache) { cache = new Map(); styleCache.set(el, cache); }
      for (let i = 0; i < pairs.length; i++) {
        const k = pfx ? pfx + pairs[i][0] : pairs[i][0], v = String(pairs[i][1]);
        if (cache.get(k) === v) continue;
        cache.set(k, v);
        st.setProperty(k, v);
      }
    };
    const setAttrDiff = (html, attr, val) => {
      if (!html) return;
      if (val === null || val === false) {
        if (attrCache.get(attr) === null && !html.hasAttribute?.(attr)) return;
        attrCache.set(attr, null); html.removeAttribute?.(attr);
      } else {
        const s = String(val);
        if (attrCache.get(attr) === s) return;
        attrCache.set(attr, s); html.setAttribute?.(attr, s);
      }
    };
    const cancelRafKey = (key) => {
      if (!rt[key]) return;
      try { const caf = win.cancelAnimationFrame || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null); if (caf) caf(rt[key]); } catch {}
      rt[key] = 0;
    };
    const cancelCssBatchRaf = () => cancelRafKey('cssBatchRafId');
    const cancelParallaxRaf = () => { cancelRafKey('parallaxRafId'); rt.pendingParallax = null; };
    const resetStageTransform = () => { cancelParallaxRaf(); if (rt.stageEl?.style) rt.stageEl.style.transform = ''; };

    function syncBrandPriorityVars(brandOn, brandTokens) {
      const html = doc.documentElement, body = doc.body;
      if (!html || !html.style) return;
      const readSnap = (s, p) => (s?.getPropertyValue ? { value: s.getPropertyValue(p) || '', priority: s.getPropertyPriority?.(p) || '' } : { value: '', priority: '' });
      const restoreSnap = (s, p, e) => {
        if (!s) return;
        const val = e && typeof e === 'object' ? e.value : e;
        if (val) s.setProperty?.(p, val, (e && e.priority) || '');
        else s.removeProperty?.(p);
      };
      if (brandOn && brandTokens && !isBrowserHoleActive()) {
        if (!rt.brandApplied) {
          rt.savedInlineBrand = { html: {}, body: {} };
          for (const p of BRAND_PROPS) {
            rt.savedInlineBrand.html[p] = readSnap(html.style, p);
            rt.savedInlineBrand.body[p] = readSnap(body && body.style, p);
          }
          rt.brandApplied = true;
        }
        setStyleDiff(html, [
          ['brand-rgb', rgbTuple(brandTokens.rgb)], ['brand-hex', brandTokens.hex],
          ['brand-fg', brandTokens.fg], ['brand-soft', brandTokens.soft], ['brand-border', brandTokens.border],
        ], WP_PFX);
        const pairs = [
          ['--primary', brandTokens.hex], ['--ring', brandTokens.hex], ['--ag-cs-accent', brandTokens.hex],
          ['--primary-foreground', brandTokens.fg], ['--primary-soft', brandTokens.soft], ['--primary-border', brandTokens.border],
        ];
        for (const [k, v] of pairs) {
          html.style.setProperty(k, v, 'important');
          body?.style?.setProperty?.(k, v, 'important');
        }
        setAttrDiff(html, WALLPAPER_BRAND_ATTR, '1');
        return;
      }
      setAttrDiff(html, WALLPAPER_BRAND_ATTR, null);
      const hc = styleCache.get(html);
      for (const k of ['rgb', 'hex', 'fg', 'soft', 'border']) {
        const prop = `${WP_PFX}brand-${k}`;
        hc?.delete(prop); html.style.removeProperty?.(prop);
      }
      if (rt.brandApplied) {
        const snap = rt.savedInlineBrand;
        rt.brandApplied = false; rt.savedInlineBrand = null;
        for (const p of BRAND_PROPS) {
          restoreSnap(html.style, p, snap?.html?.[p]);
          restoreSnap(body && body.style, p, snap?.body?.[p]);
        }
      }
    }

    function releaseFxCanvas() {
      if (rt.procEngine) { try { rt.procEngine.destroy(); } catch {} rt.procEngine = null; }
      if (rt.fxCanvasEl) {
        try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; rt.fxCanvasEl.remove?.(); } catch {}
        rt.fxCanvasEl = null;
      }
    }

    function syncProceduralState(forceRedraw) {
      if (rt.destroyed) return;
      const spec = rt.curator.resolveActiveMediaSpec(), meta = rt.curator.detectHostThemeMeta(), slot = spec.slot;
      const paused = shouldPauseDynamic(), ecoPerf = isPerformanceEcoMode(doc, win), perfCaps = readPerfCaps(doc, win);
      const agentSig = rt.curator.readAgentSignals();
      rt.livingStage.syncAgentBreathing(paused ? null : agentSig);
      const useBuiltin = spec.kind === 'builtin' || rt.renderMode === 'fallback-builtin';
      const masterOwnsBg = Boolean(useBuiltin && spec.builtinId === 'daylight-blinds' && rt.stageBridge?.isMasterActive?.() && rt.stageBridge?.isWebglActive?.());
      if (!useBuiltin || rt.mediaTag === 'IMG' || (rt.mediaTag === 'VIDEO' && rt.renderMode !== 'fallback-builtin') || (ecoPerf && !useBuiltin) || masterOwnsBg) {
        releaseFxCanvas(); return;
      }
      if (!rt.procEngine && rt.state.enabled && rt.rootEl && !ecoPerf && rt.mediaTag === 'CANVAS') { attachFxAndProcedural(rt.mediaEl); return; }
      if (!rt.procEngine) return;
      if (ecoPerf && rt.fxCanvasEl) { try { rt.fxCanvasEl.width = rt.fxCanvasEl.height = 0; } catch {} }
      rt.procEngine.configure({
        useBuiltin, builtinId: spec.builtinId || (meta.theme === 'light' ? 'daylight-blinds' : 'obsidian-caustics'),
        theme: meta.theme, palette: meta.palette, lightPreset: meta.lightPreset, accentKey: meta.accentKey,
        motion: ecoPerf || isReducedMotionActive(doc, win) ? 'off' : meta.motion,
        vibe: ecoPerf ? 'static' : (slot.vibe || 'ambient'), disableParticles: ecoPerf, maxDpr: perfCaps.maxDpr || 1.5,
        tintRgb: rt.activeRimRgb, paused,
        releaseVram: paused && (doc.hidden === true || isBrowserHoleActive() || doc.documentElement?.getAttribute?.('data-ag-pp-open') === '1'),
        agent: agentSig, forceRedraw: Boolean(forceRedraw),
      });
    }

    function applyCssVarsNow() {
      if (rt.destroyed || !rt.state.enabled) return;
      const html = doc.documentElement;
      if (!html?.style || typeof html.style.setProperty !== 'function') return;
      const prof = rt.curator.getThemeProfile(), slot = rt.curator.getActiveSlot(), adv = slot.advanced || {};
      if (!rt.dnaData) rt.dnaData = rt.paletteData = buildFallbackDna(prof.accentRgb, prof.isLight);
      if (!rt.paletteData) rt.paletteData = rt.dnaData;

      const swatches = rt.paletteData.swatches || [];
      const activeSw = swatches[clampNum(adv.selectedSwatchIndex, 0, Math.max(0, swatches.length - 1), 0)] || { rgb: prof.accentRgb };
      rt.activeRimRgb = (activeSw.rgb || prof.accentRgb).slice();

      const useV2 = Boolean(rt.state._hasV2);
      const stage = slot.stage === 'island' || slot.stage === 'aperture' ? slot.stage : 'melt';
      const exposure = clampNum(useV2 ? slot.exposure : rt.state.opacity, 0.05, useV2 ? 0.95 : 0.85, 0.40);
      const expT = clampNum((exposure - 0.05) / 0.90, 0, 1, 0.39);
      const rawBlurPx = clampNum(useV2 ? slot.blurPx : rt.state.blurPx, 0, 24, 0);
      const ecoPerf = isPerformanceEcoMode(doc, win);
      const blurPx = ecoPerf && useV2 && !rt.curator.isMediaCustomized(rt.curator.getCurrentMediaKey()) ? 0 : rawBlurPx;
      const mediaOpacity = useV2 ? 1 : exposure, fit = (useV2 ? slot.fit : rt.state.fit) === 'contain' ? 'contain' : 'cover';
      const blurPad = blurPx > 0 ? Math.min(48, Math.ceil(blurPx * 2)) : 0;

      const tokens = deriveCohesiveSurfaceTokens(rt.activeRimRgb, prof, clampNum(adv.surfaceCohesion, 0, 1, 0.75));
      const directorMood = slot.directorMood || 'auto';
      const moodTokens = typeof resolveDirectorMoodTokens === 'function' ? resolveDirectorMoodTokens(directorMood, rt.dnaData, prof.isLight) : null;
      const crossProt = computeCrossThemeProtection(rt.dnaData, prof.isLight, directorMood);
      rt.highlightRolloff = crossProt.highlightRolloff;

      const fParts = [];
      if (blurPx > 0) fParts.push(`blur(${Math.round(blurPx)}px)`);
      if (rt.highlightRolloff > 0) fParts.push(`brightness(${rt.highlightRolloff}) contrast(1.04) saturate(1.04)`);
      const filterExpr = fParts.length ? fParts.join(' ') : 'none';

      const wcagLocked = adv.wcagLock !== false;
      const surfaceMode = (directorMood === 'focus' || stage === 'island') ? 'smoked' : 'clear';
      const zonal = typeof tokensMod.computeZonalSmokedGlassAlphas === 'function'
        ? tokensMod.computeZonalSmokedGlassAlphas(rt.dnaData, directorMood, exposure, prof.isLight, wcagLocked, surfaceMode)
        : fallbackZonalAlphas(directorMood, exposure, prof.isLight, surfaceMode);
      const glassRgb = Array.isArray(tokens.glassRgb) && tokens.glassRgb.length >= 3 ? tokens.glassRgb : (prof.isLight ? tokens.l2 : tokens.l1);
      const glassCss = tokens.glassCss || rgbTuple(glassRgb);
      const glassRimCss = tokens.glassRimCss || (prof.isLight ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.09)');
      const glassBorderCss = tokens.glassBorderCss || (prof.isLight ? 'rgba(18,22,30,0.09)' : 'rgba(255,255,255,0.08)');
      const stgStatus = rt.livingStage.getStatus(), lm = rt.layoutMetrics, maxRead = prof.isLight ? 0.88 : 0.86;
      let readingAlpha = clampNum(zonal.readingAlpha, 0.14, maxRead, prof.isLight ? 0.42 : 0.36);
      if (stgStatus.focusSinkActive && adv.focusSink !== false) readingAlpha = clampNum(readingAlpha + 0.03, 0.14, maxRead, readingAlpha);
      const sidebarAlpha = clampNum(zonal.sidebarAlpha, 0.42, 0.88, prof.isLight ? 0.62 : 0.54);
      const topbarAlpha = clampNum(zonal.topbarAlpha, 0.40, 0.84, prof.isLight ? 0.64 : 0.52);
      const auxAlpha = clampNum(zonal.auxAlpha, 0.46, 0.88, prof.isLight ? 0.64 : 0.56);
      const inputAlpha = clampNum(zonal.inputAlpha, 0.56, 0.90, prof.isLight ? 0.72 : 0.65);
      const scrimDimAlpha = clampNum(zonal.scrimDimAlpha, 0.02, 0.24, prof.isLight ? 0.04 : 0.09);
      const dimOverlay = useV2 ? scrimDimAlpha : clampNum(rt.state.dimOverlay, 0, 0.85, 0.45);
      const glassBlurPx = Math.round(clampNum(zonal.glassBlurPx, 0, 22, surfaceMode === 'smoked' ? 14 : 10));
      const glassSaturatePct = Math.round(clampNum(zonal.glassSaturatePct, 100, 160, prof.isLight ? 118 : 130));

      const effWallLuma = prof.isLight ? rt.paletteData.meanLuma * 0.55 + rt.paletteData.p15Luma * 0.45 : rt.paletteData.meanLuma * 0.55 + rt.paletteData.p85Luma * 0.45;
      const wallVal = Math.round(clampNum(effWallLuma, 0, 1, prof.isLight ? 0.8 : 0.14) * 255);
      rt.currentContrast = computeEffectiveContrast(effWallLuma, readingAlpha, blurPx, { ...prof, scrimRgb: glassRgb });
      if (typeof visionMod?.computeApcaLc === 'function') {
        const inv = 1 - readingAlpha;
        rt.currentApcaLc = visionMod.computeApcaLc(prof.fgRgb, [glassRgb[0] * readingAlpha + wallVal * inv, glassRgb[1] * readingAlpha + wallVal * inv, glassRgb[2] * readingAlpha + wallVal * inv]);
      }
      rt.lowContrastWarning = Boolean(!wcagLocked && rt.currentContrast < 4.5);

      let rightEdgeA = clampNum(0.46 - expT * 0.46, 0, 0.46, 0.16), leftEdgeA = clampNum(0.62 - expT * 0.42, 0.14, 0.62, 0.40), meltCoreA = readingAlpha;
      const narrowEdgeA = clampNum(0.66 - expT * 0.40, 0.22, 0.66, 0.44);
      if (stgStatus.curtainActive && stage === 'melt' && !lm.narrow && adv.galleryCurtain !== false) {
        rightEdgeA = 0; leftEdgeA = Math.max(0.14, leftEdgeA * 0.48); meltCoreA = Math.max(surfaceMode === 'clear' ? 0.14 : 0.46, readingAlpha - 0.10);
      }

      const homeA = clampNum(0.24 - exposure * 0.16, 0.04, 0.24), surfA = clampNum(Math.max(readingAlpha + 0.06, 0.62), 0.58, 0.90, 0.72);
      const compA = clampNum(inputAlpha + 0.04, 0.60, 0.92, 0.72), codeA = clampNum(Math.max(readingAlpha + 0.16, 0.86), 0.80, 0.94, 0.88);
      const focalOut = resolveFocalAndObjectPos({ ...adv, directorMood }, rt.focalPoint, rt.dnaData?.smartComposition, lm);
      const meltGrad = surfaceMode === 'clear' && typeof buildClearFeatherCloudGradient === 'function'
        ? buildClearFeatherCloudGradient(glassRgb, meltCoreA, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow)
        : buildMeltScrimGradient(glassRgb, meltCoreA, rightEdgeA, lm.colLeft, lm.colRight, lm.seatWidth, lm.narrow, focalOut.fx, leftEdgeA, narrowEdgeA);
      const sidebarMeltGrad = buildSidebarMeltGradient(glassRgb, sidebarAlpha);
      const topGuardGrad = buildTopGuardGradient(glassRgb, rt.dnaData.topRowGlare, rt.dnaData.recommendedTopSpanPx, prof.isLight);
      const localCloudGrad = buildLocalLightFieldCloud(glassRgb, rt.dnaData, lm, win.innerWidth || 1440, prof.isLight, stgStatus.curtainActive, directorMood);

      const meta = rt.curator.detectHostThemeMeta();
      const pActive = !ecoPerf && !isReducedMotionActive(doc, win) && slot.vibe !== 'static' && (meta.motion === 'standard' || meta.motion === 'ultra');
      const pScale = pActive ? 1.022 : 1;
      rt.currentParallaxScale = pScale;
      if (!pActive || shouldPauseDynamic()) resetStageTransform();
      else if (rt.stageEl?.style && !rt.stageEl.style.transform) rt.stageEl.style.transform = `translate3d(0px,0px,0) scale(${pScale})`;

      const rimTuple = rgbTuple(rt.activeRimRgb), opVal = String(Number(exposure.toFixed(3)));
      const blurVal = `${Math.round(blurPx)}px`, blurPadVal = `${blurPad}px`, dimVal = String(Number(dimOverlay.toFixed(3)));
      setStyleDiff(rt.rootEl, [['opacity', opVal], ['blur', blurVal], ['filter', filterExpr], ['blur-pad', blurPadVal], ['dim', dimVal], ['fit', fit]], WP_PFX);
      setStyleDiff(rt.stageEl, [['blur-pad', blurPadVal]], WP_PFX);
      setStyleDiff(rt.mediaEl, [['opacity', opVal], ['blur', blurVal], ['filter', filterExpr], ['fit', fit]], WP_PFX);
      setStyleDiff(rt.rawMirrorEl, [['fit', fit]], WP_PFX);
      setStyleDiff(rt.dimEl, [['dim', dimVal]], WP_PFX);
      if (doc.body?.style) {
        if (typeof rt.state.convOverlay === 'number') setStyleDiff(doc.body, [['--ag-prism-wp-conv-scrim', `${Math.round(rt.state.convOverlay * 100)}%`]]);
        else { styleCache.get(doc.body)?.delete('--ag-prism-wp-conv-scrim'); doc.body.style.removeProperty?.('--ag-prism-wp-conv-scrim'); }
      }

      setStyleDiff(html, [
        ['rgb', glassCss], ['rim', glassRimCss], ['border', glassBorderCss], ['blur', `${glassBlurPx}px`], ['sat', `${glassSaturatePct}%`],
        ['read-a', readingAlpha.toFixed(3)], ['side-a', sidebarAlpha.toFixed(3)], ['top-a', topbarAlpha.toFixed(3)],
        ['aux-a', auxAlpha.toFixed(3)], ['input-a', inputAlpha.toFixed(3)],
      ], '--ag-wp-glass-');
      setStyleDiff(html, [['--ag-wp-dim-alpha', scrimDimAlpha.toFixed(3)]]);
      setStyleDiff(html, [
        ['media-opacity', String(Number(mediaOpacity.toFixed(3)))], ['scrim-rgb', rgbTuple(tokens.l0)], ['sidebar-rgb', rgbTuple(tokens.l1)],
        ['tint-rgb', rimTuple], ['rim-rgb', rimTuple], ['reading-alpha', readingAlpha.toFixed(3)], ['sidebar-alpha', sidebarAlpha.toFixed(3)],
        ['home-alpha', homeA.toFixed(3)], ['shell-alpha', '0.000'], ['scale', String(pScale)], ['split-x', `${rt.splitPct.toFixed(2)}%`],
        ['l0', rgbCss(tokens.l0)], ['l1', rgbCss(tokens.l1)], ['l2', rgbCss(tokens.l2)], ['l3', rgbCss(tokens.l3)], ['l4', rgbCss(tokens.l4)],
        ['l0-rgb', rgbTuple(tokens.l0)], ['l1-rgb', rgbTuple(tokens.l1)], ['l2-rgb', rgbTuple(tokens.l2)], ['l3-rgb', rgbTuple(tokens.l3)], ['l4-rgb', rgbTuple(tokens.l4)],
        ['code-bg', rgbCss(tokens.codeRgb)], ['code-rgb', rgbTuple(tokens.codeRgb)], ['code-head-rgb', rgbTuple(tokens.codeHeadRgb)],
        ['border', tokens.border], ['border-strong', tokens.borderStrong], ['divider', tokens.divider],
        ['rim-top', tokens.rimTop], ['shadow', tokens.shadow], ['island-shadow', tokens.islandShadow],
        ['surf-alpha', surfA.toFixed(3)], ['comp-alpha', compA.toFixed(3)], ['code-alpha', codeA.toFixed(3)],
        ['focal-x', `${Math.round(focalOut.fx * 100)}%`], ['focal-y', `${Math.round(focalOut.fy * 100)}%`], ['obj-pos', focalOut.objPos],
        ['col-left', `${lm.colLeft.toFixed(1)}px`], ['col-right', `${lm.colRight.toFixed(1)}px`], ['col-width', `${lm.colWidth.toFixed(1)}px`],
        ['melt-bg', meltGrad], ['sidebar-melt', sidebarMeltGrad], ['top-guard', topGuardGrad], ['local-cloud', localCloudGrad],
        ['ap-l', `${lm.apL}px`], ['ap-t', `${lm.apT}px`], ['ap-r', `${lm.apR}px`], ['ap-b', `${lm.apB}px`], ['ap-w', `${lm.apW}px`], ['ap-h', `${lm.apH}px`],
        ['sb-ap-t', `${lm.sbApT}px`], ['sb-ap-b', `${lm.sbApB}px`], ['sb-ap-h', `${lm.sbApH}px`], ['plaque-left', `${lm.plaqueLeft}px`],
      ], WP_PFX);

      const brandOn = Boolean(rt.state.enabled && adv.brandResonance !== false);
      syncBrandPriorityVars(brandOn, brandOn ? deriveBrandAccentTokens(rt.activeRimRgb, prof.isLight, rt.dnaData.archetype) : null);

      const grainOn = Boolean(!prof.isLight && !ecoPerf && adv.filmGrain !== false && rt.state.enabled);
      for (const [a, v] of [
        [WALLPAPER_STAGE_ATTR, stage], [WALLPAPER_SCENE_ATTR, lm.scene], [WALLPAPER_NARROW_ATTR, lm.narrow ? '1' : '0'],
        [WALLPAPER_CURATED_ATTR, '1'], [WALLPAPER_PAPER_VEIL_ATTR, crossProt.isLightDarkCross ? '1' : null],
        [WALLPAPER_AP_RIGHT_ATTR, lm.apRight ? '1' : null], [WALLPAPER_AP_SIDE_ATTR, lm.apSide ? '1' : null],
        [WALLPAPER_GRAIN_ATTR, grainOn ? '1' : null], [WALLPAPER_RIM_ATTR, adv.mascotResonance !== false && rt.state.enabled ? '1' : null],
        [WALLPAPER_SURFACE_ATTR || 'data-ag-wp-surface', surfaceMode],
      ]) setAttrDiff(html, a, v);
      if (THEATER_MOOD_ATTR) setAttrDiff(html, THEATER_MOOD_ATTR, directorMood);
      if (grainOn && rt.grainEl && !rt.grainEl.style.backgroundImage) {
        const uri = getStaticBlueNoiseUri(doc);
        if (uri) rt.grainEl.style.backgroundImage = `url("${uri}")`;
      }

      if (lm.scene !== 'conv' || lm.narrow || (stage !== 'melt' && stage !== 'island') || adv.galleryCurtain === false) rt.livingStage.clearGalleryCurtain(true);
      if (adv.focusSink === false) rt.livingStage.clearFocusSink(true);
      rt.homePlaque.sync();
      rt.livingStage.syncTheaterAct?.();
      rt.stageBridge?.syncVisualState?.({
        focalOut, moodTokens, prof, layoutMetrics: lm, exposure, blurPx, fit, vibe: slot.vibe,
        activeRimRgb: rt.activeRimRgb, tokens, highlightRolloff: rt.highlightRolloff, paused: shouldPauseDynamic(),
      });
    }

    function applyCssVars(opts) {
      if (rt.destroyed || !rt.state.enabled) return;
      if (opts && opts.batch && !opts.forceSync) {
        if (rt.cssBatchRafId) return;
        const raf = win.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
        if (typeof raf === 'function') { rt.cssBatchRafId = raf(() => { rt.cssBatchRafId = 0; applyCssVarsNow(); }); return; }
      }
      cancelCssBatchRaf();
      applyCssVarsNow();
    }

    function clearCssVarsAndAttrs() {
      cancelCssBatchRaf(); resetDomCaches(); syncBrandPriorityVars(false, null);
      for (const n of [rt.rootEl, rt.stageEl, rt.mediaEl, rt.rawMirrorEl, rt.dimEl]) {
        if (n?.style?.removeProperty) for (const k of ROOT_WP_VARS) n.style.removeProperty(k);
      }
      const html = doc.documentElement;
      if (html?.style?.removeProperty) {
        for (const k of CSS_VARS) html.style.removeProperty(k);
        for (const k of GLASS_VARS) html.style.removeProperty(k);
      }
      doc.body?.style?.removeProperty?.('--ag-prism-wp-conv-scrim');
      if (html?.removeAttribute) for (const a of HTML_ATTRS) html.removeAttribute(a);
    }

    function detachAdoptedStyleSheet() {
      if (!rt.adoptedSheet) return;
      const target = rt.adoptedSheet; rt.adoptedSheet = null;
      try { if (doc?.adoptedStyleSheets?.[Symbol.iterator]) doc.adoptedStyleSheets = Array.from(doc.adoptedStyleSheets).filter((s) => s !== target); } catch {}
    }

    function ensureStyleTag() {
      if (rt.destroyed) return null;
      try {
        const SheetCtor = win.CSSStyleSheet || (typeof CSSStyleSheet === 'function' ? CSSStyleSheet : null);
        if (SheetCtor && typeof SheetCtor.prototype?.replaceSync === 'function' && doc?.adoptedStyleSheets?.[Symbol.iterator]) {
          if (!rt.adoptedSheet) { const s = new SheetCtor(); s.replaceSync(WALLPAPER_CSS); rt.adoptedSheet = s; }
          const cur = Array.from(doc.adoptedStyleSheets);
          if (!cur.includes(rt.adoptedSheet)) doc.adoptedStyleSheets = cur.concat(rt.adoptedSheet);
          try { doc.getElementById?.(WALLPAPER_STYLE_ID)?.remove?.(); } catch {}
          return rt.adoptedSheet;
        }
      } catch { detachAdoptedStyleSheet(); }
      if (!doc.head) return null;
      let st = doc.getElementById?.(WALLPAPER_STYLE_ID) || null;
      if (!st) { st = markNoTrOwned(doc.createElement('style')); st.id = WALLPAPER_STYLE_ID; st.textContent = WALLPAPER_CSS; doc.head.appendChild(st); }
      else if (st.textContent !== WALLPAPER_CSS) st.textContent = WALLPAPER_CSS;
      return st;
    }

    function syncHoleAvoidance() {
      if (rt.destroyed) return false;
      const hole = isBrowserHoleActive(), html = doc.documentElement;
      if (!rt.state.enabled) { html?.removeAttribute?.(WALLPAPER_HOLE_ATTR); return hole; }
      if (html) {
        setAttrDiff(html, WALLPAPER_HOLE_ATTR, hole ? '1' : null);
        if (hole && rt.peekActive) { rt.peekActive = false; html.removeAttribute?.(WALLPAPER_PEEK_ATTR); }
      }
      if (rt.rootEl) {
        rt.rootEl.hidden = hole;
        if (hole) { rt.rootEl.setAttribute('data-hole-hidden', '1'); if (rt.rootEl.style) rt.rootEl.style.display = 'none'; }
        else { rt.rootEl.removeAttribute('data-hole-hidden'); if (rt.rootEl.style) rt.rootEl.style.display = ''; }
      }
      if (rt.splitCurtainEl) rt.splitCurtainEl.hidden = hole || !rt.splitActive;
      rt.homePlaque.syncVisibilityOnly(hole);
      const prevHole = rt.lastHoleState; rt.lastHoleState = hole;
      if (hole) {
        syncBrandPriorityVars(false, null); rt.livingStage.clearGalleryCurtain(true); rt.livingStage.stopAmbilight(false);
        rt.procEngine?.pause?.(true); rt.stageBridge?.syncLifecycle?.(true);
      } else if (rt.state.enabled && (prevHole === true || (!rt.brandApplied && rt.curator.getActiveSlot()?.advanced?.brandResonance !== false))) {
        applyCssVars();
      }
      return hole;
    }

    function syncVideoPlayback() {
      if (rt.destroyed) return;
      const paused = shouldPauseDynamic();
      if (rt.mediaEl && rt.mediaTag === 'VIDEO') {
        rt.videoPausedByRule = paused;
        try {
          if (paused) rt.mediaEl.pause?.();
          else { const p = rt.mediaEl.play?.(); if (p && typeof p.catch === 'function') p.catch(() => {}); }
        } catch {}
      } else rt.videoPausedByRule = false;
      if (paused || isReducedMotionActive(doc, win) || isPerformanceEcoMode(doc, win) || rt.curator.getActiveSlot().vibe === 'static') resetStageTransform();
      rt.livingStage.syncAgentBreathing(paused ? null : rt.curator.readAgentSignals());
      rt.livingStage.syncAmbilightLoop();
      rt.stageBridge?.syncLifecycle?.(paused);
      syncProceduralState(false);
    }

    function clearVideoTimers() {
      for (const t of [rt.videoRetryTimer, rt.videoLoadTimer, rt.videoResampleTimer]) if (t) try { clearTimeout(t); } catch {}
      rt.videoRetryTimer = rt.videoLoadTimer = rt.videoResampleTimer = null;
    }

    function revokeActiveObjectUrl() {
      if (!rt.activeObjectUrl) return;
      const u = rt.activeObjectUrl; rt.activeObjectUrl = '';
      try { (win.URL || (typeof URL !== 'undefined' ? URL : null))?.revokeObjectURL?.(u); } catch {}
    }

    function unmountSplitCurtain() {
      rt.splitActive = false; doc.documentElement?.removeAttribute?.(WALLPAPER_SPLIT_ATTR);
      if (rt.rawMirrorEl) { try { rt.rawMirrorEl.remove?.(); } catch {} rt.rawMirrorEl = null; }
      if (rt.splitCurtainEl) { try { rt.splitCurtainEl.remove?.(); } catch {} rt.splitCurtainEl = null; }
    }

    function ensureSplitCurtain() {
      if (rt.destroyed || !doc.body || !rt.state.enabled || isBrowserHoleActive()) return;
      const html = doc.documentElement;
      if (html) html.setAttribute(WALLPAPER_SPLIT_ATTR, '1');
      if (!rt.splitCurtainEl) {
        const cur = markNoTrOwned(doc.createElement('div'));
        cur.id = WALLPAPER_SPLIT_ID; cur.setAttribute('data-prism-ignore', '1');
        const blade = markNoTrOwned(doc.createElement('div'));
        blade.className = 'ag-prism-wp-blade';
        const knob = markNoTrOwned(doc.createElement('div'));
        knob.className = 'ag-prism-wp-blade-knob'; knob.textContent = '\u25C0\u25B6';
        for (const [k, v] of [['data-testid', 'prism-wp-split-knob'], ['data-prism-ignore', '1'], ['role', 'slider'], ['aria-valuemin', '10'], ['aria-valuemax', '90'], ['aria-valuenow', String(Math.round(rt.splitPct))]]) knob.setAttribute(k, v);
        cur.appendChild(blade); cur.appendChild(knob);

        let dragging = false;
        const onMove = (ev) => {
          if (!dragging || rt.destroyed) return;
          const x = Number(ev && ev.clientX);
          if (!Number.isFinite(x)) return;
          rt.splitPct = clampNum((x / Math.max(320, Number(win.innerWidth) || 1280)) * 100, 10, 90, 50);
          knob.setAttribute('aria-valuenow', String(Math.round(rt.splitPct)));
          setStyleDiff(html, [['split-x', `${rt.splitPct.toFixed(2)}%`]], WP_PFX);
        };
        const bindDrag = (on) => {
          const fn = on ? win.addEventListener : win.removeEventListener;
          try { fn?.call(win, 'pointermove', onMove); fn?.call(win, 'pointerup', onUp); fn?.call(win, 'pointercancel', onUp); } catch {}
        };
        const onUp = () => { if (dragging) { dragging = false; bindDrag(false); } };
        knob.addEventListener('pointerdown', (ev) => { ev.preventDefault?.(); ev.stopPropagation?.(); dragging = true; bindDrag(true); });
        doc.body.appendChild(cur);
        rt.splitCurtainEl = cur;
      }
      if (rt.rootEl && rt.mediaTag === 'IMG' && rt.mediaEl?.src && !rt.rawMirrorEl) {
        const mirror = markNoTrOwned(doc.createElement('img'));
        mirror.className = 'ag-prism-wp-raw-mirror'; mirror.setAttribute('alt', ''); mirror.setAttribute('aria-hidden', 'true');
        mirror.src = rt.mediaEl.src;
        const fitVal = rt.rootEl.style?.getPropertyValue?.(`${WP_PFX}fit`);
        if (fitVal) mirror.style?.setProperty?.(`${WP_PFX}fit`, fitVal);
        rt.rootEl.appendChild(mirror); rt.rawMirrorEl = mirror;
      }
    }

    function setSplit(active, pct) {
      if (rt.destroyed) return false;
      if (Number.isFinite(Number(pct))) rt.splitPct = clampNum(pct, 10, 90, 50);
      rt.splitActive = Boolean(active) && rt.state.enabled && !isBrowserHoleActive();
      if (rt.splitActive) { rt.livingStage.clearGalleryCurtain(true); applyCssVars(); ensureSplitCurtain(); }
      else unmountSplitCurtain();
      notify();
      return rt.splitActive;
    }

    function unmountMediaNode(opts) {
      rt.livingStage.stopAmbilight(true); clearVideoTimers(); rt.videoRetryCount = 0; releaseFxCanvas();
      rt.stageBridge?.unmountMedia?.({ preserveWebgl: Boolean(opts && opts.preserveWebgl) });
      if (rt.mediaEl) {
        if (rt.mediaTag === 'VIDEO') {
          if (typeof rt.stageBridge?.destroyVideoStrict === 'function') rt.stageBridge.destroyVideoStrict(rt.mediaEl, true);
          else { releaseVideoElement(rt.mediaEl); try { rt.mediaEl.remove?.(); } catch {} }
        } else {
          if (rt.mediaTag === 'IMG') { try { rt.mediaEl.removeAttribute?.('src'); rt.mediaEl.src = ''; } catch {} }
          else if (rt.mediaTag === 'CANVAS') { try { rt.mediaEl.width = rt.mediaEl.height = 0; } catch {} }
          try { rt.mediaEl.remove?.(); } catch {}
        }
      }
      if (rt.rawMirrorEl) { try { rt.rawMirrorEl.remove?.(); } catch {} rt.rawMirrorEl = null; }
      rt.mediaEl = null; rt.mediaTag = ''; rt.activeSrc = '';
      revokeActiveObjectUrl();
    }

    function unmountRootLayer(removeStyle) {
      resetStageTransform(); unmountSplitCurtain();
      rt.stageBridge?.teardownAll?.(); rt.livingStage.teardownAll(Boolean(removeStyle)); rt.homePlaque.unmount();
      rt.peekActive = false; rt.highlightRolloff = 0;
      unmountMediaNode();
      if (rt.rootEl) { try { rt.rootEl.remove?.(); } catch {} }
      try {
        const orphan = doc.getElementById?.(WALLPAPER_ROOT_ID);
        if (orphan) { for (const v of orphan.querySelectorAll?.('video') || []) releaseVideoElement(v); orphan.remove?.(); }
      } catch {}
      rt.rootEl = rt.stageEl = rt.dimEl = rt.grainEl = null;
      clearCssVarsAndAttrs();
      if (removeStyle) {
        rt.curator?.disposeDnaCanvas?.(); detachAdoptedStyleSheet();
        try { doc.getElementById?.(WALLPAPER_STYLE_ID)?.remove?.(); } catch {}
      }
    }

    function ensureRootLayer() {
      if (rt.destroyed || !doc.body) return null;
      if (rt.rootEl && rt.rootEl.parentElement === doc.body && rt.stageEl) return rt.rootEl;
      const existing = doc.getElementById?.(WALLPAPER_ROOT_ID);
      if (existing) { for (const v of existing.querySelectorAll?.('video') || []) releaseVideoElement(v); existing.remove?.(); }
      const mkDiv = (cls) => { const d = markNoTrOwned(doc.createElement('div')); if (cls) d.className = cls; return d; };
      const el = mkDiv(''); el.id = WALLPAPER_ROOT_ID;
      el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-ag-prism-layer', 'wallpaper');
      const stage = mkDiv('ag-prism-wp-stage'), dim = mkDiv('ag-prism-wp-dim'), grain = mkDiv('ag-prism-wp-grain');
      const uri = getStaticBlueNoiseUri(doc);
      if (uri) grain.style.backgroundImage = `url("${uri}")`;
      el.appendChild(stage); el.appendChild(dim); el.appendChild(grain);
      if (doc.body.firstChild && typeof doc.body.insertBefore === 'function') doc.body.insertBefore(el, doc.body.firstChild);
      else doc.body.appendChild(el);
      rt.rootEl = el; rt.stageEl = stage; rt.dimEl = dim; rt.grainEl = grain;
      return rt.rootEl;
    }

    function attachFxAndProcedural(bgCanvas) {
      if (rt.destroyed || !rt.rootEl) return;
      const ecoPerf = isPerformanceEcoMode(doc, win);
      if (!bgCanvas || rt.mediaTag === 'IMG' || rt.mediaTag === 'VIDEO') { releaseFxCanvas(); return; }
      const procMod = getProceduralMod();
      if (!procMod || typeof procMod.createProceduralEngine !== 'function') return;
      if (!rt.fxCanvasEl && !ecoPerf) {
        const fx = markNoTrOwned(doc.createElement('canvas'));
        fx.className = 'ag-prism-wp-fx'; fx.setAttribute('aria-hidden', 'true');
        if (rt.dimEl && typeof rt.rootEl.insertBefore === 'function') rt.rootEl.insertBefore(fx, rt.dimEl);
        else rt.rootEl.appendChild(fx);
        rt.fxCanvasEl = fx;
      }
      if (!rt.procEngine) rt.procEngine = procMod.createProceduralEngine({ window: win, document: doc, onCanvasSwap: (nx, pv) => { if (rt.mediaEl === pv) rt.mediaEl = nx; } });
      rt.procEngine.attach(bgCanvas, ecoPerf ? null : rt.fxCanvasEl);
      syncProceduralState(true);
      if (bgCanvas && rt.mediaTag === 'CANVAS') {
        rt.curator.sampleSourceDna(null);
        applyCssVars();
        if (!doc.documentElement?.classList?.contains?.('no-transitions')) rt.curator.broadcastCuratorSync();
      }
    }

    function activateBuiltinFallback(reasonCode) {
      if (rt.destroyed || !rt.stageEl) return;
      const procMod = getProceduralMod();
      rt.lastError = reasonCode || 'video-stream-blocked';
      if (!procMod || typeof procMod.createProceduralEngine !== 'function') { rt.renderMode = 'error'; notify(); return; }
      unmountMediaNode();
      const cv = markNoTrOwned(doc.createElement('canvas'));
      cv.className = 'ag-prism-wp-media'; cv.setAttribute('aria-hidden', 'true');
      rt.stageEl.appendChild(cv);
      rt.mediaEl = cv; rt.mediaTag = 'CANVAS'; rt.activeSrc = 'builtin:fallback'; rt.renderMode = 'fallback-builtin';
      attachFxAndProcedural(cv); notify();
    }

    async function tryImageBlobFallback(targetImg, targetRev, targetBlobKey) {
      const spec = rt.curator.resolveActiveMediaSpec();
      const blobKey = targetBlobKey || `${targetRev}:${spec.slotKey}:${spec.mediaUrl || ''}`;
      if (rt.destroyed || rt.blobFallbackInFlight || rt.blobFallbackTriedKey === blobKey) return;
      if (!rt.state.enabled || spec.mediaType !== 'image') return;
      rt.blobFallbackTriedKey = blobKey;
      rt.blobFallbackInFlight = true;
      try {
        const res = await bridge.getMediaBlob({ rev: targetRev, slot: spec.slotKey });
        if (rt.destroyed || !rt.state.enabled || rt.state.rev !== targetRev || targetImg !== rt.mediaEl) return;
        if (!res || !res.ok || !res.base64 || !res.mimeType) {
          rt.renderMode = 'error'; rt.lastError = (res && (res.code || res.error)) || 'csp-blocked'; notify(); return;
        }
        const bytes = decodeBase64ToBytes(res.base64, win);
        const BlobCtor = win.Blob || (typeof Blob !== 'undefined' ? Blob : null);
        const urlApi = win.URL || (typeof URL !== 'undefined' ? URL : null);
        if (!BlobCtor || !urlApi || typeof urlApi.createObjectURL !== 'function' || bytes.length === 0) {
          rt.renderMode = 'error'; rt.lastError = 'blob-api-unavailable'; notify(); return;
        }
        const nextUrl = urlApi.createObjectURL(new BlobCtor([bytes], { type: res.mimeType }));
        revokeActiveObjectUrl();
        rt.activeObjectUrl = rt.activeSrc = nextUrl;
        rt.renderMode = 'blob-fallback'; rt.lastError = '';
        targetImg.setAttribute('data-render-mode', 'blob-fallback');
        targetImg.src = nextUrl;
        if (rt.rawMirrorEl) rt.rawMirrorEl.src = nextUrl;
        notify();
      } catch {
        if (!rt.destroyed) { rt.renderMode = 'error'; rt.lastError = 'csp-fallback-failed'; notify(); }
      } finally {
        rt.blobFallbackInFlight = false;
      }
    }

    return {
      syncBrandPriorityVars, applyCssVars, cancelCssBatchRaf, clearCssVarsAndAttrs, ensureStyleTag, syncHoleAvoidance,
      ensureRootLayer, unmountRootLayer, unmountMediaNode, attachFxAndProcedural, releaseFxCanvas,
      syncProceduralState, ensureSplitCurtain, unmountSplitCurtain, setSplit, syncVideoPlayback,
      clearVideoTimers, revokeActiveObjectUrl, activateBuiltinFallback, tryImageBlobFallback,
      cancelParallaxRaf, resetStageTransform,
    };
  }

  const exported = { createRuntimeDomHelpers };
  G.__agPrismWpRuntimeDom = exported;
  if (typeof window !== 'undefined') window.__agPrismWpRuntimeDom = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
