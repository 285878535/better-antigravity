// Obsidian Prism - Channel 7 v5 Living Stage, 4-Act Spatial Theater, rVFC Ambilight & 5-Zone Mica
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isFn = (v) => typeof v === 'function', noop = () => {};
  const colorMod =
    G.__agPrismWpOpticsColor ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsColor) ||
    (isFn(typeof require !== 'undefined' ? require : null) ? require('./optics-color.js') : null);
  const { clampNum, rgbToOklch, oklchToRgb, rgbTuple } = colorMod;

  const WALLPAPER_RIPPLE_RING_ID = 'ag-prism-wp-ripple-ring';
  const WALLPAPER_BREATH_ATTR = 'data-ag-prism-wp-breath', WALLPAPER_AMB_ATTR = 'data-ag-prism-wp-amb';
  const WALLPAPER_CURTAIN_ATTR = 'data-ag-prism-wp-curtain', WALLPAPER_FOCUS_ATTR = 'data-ag-prism-wp-focus';
  const THEATER_ACT_ATTR = 'data-ag-wp-act', THEATER_RIPPLE_ATTR = 'data-ag-wp-ripple', SPLIT_PANES_ATTR = 'data-ag-wp-split-panes', OV_ATTR = 'data-ag-wp-overview';
  const SB_SCROLLED_ATTR = 'data-ag-wp-sb-scrolled', SB_LIST_SEL = '[data-testid="conversation-list-sidebar"]';
  const RVFC_MIN_INTERVAL_MS = 750, FALLBACK_AMB_INTERVAL_MS = 800, SCROLL_COOLDOWN_MS = 250;
  const AMB_PROPS = ['--ag-prism-wp-amb-rgb', '--ag-prism-wp-amb-top', '--ag-prism-wp-amb-rim'];
  const MICA_ATTR = 'data-ag-wp-mica';
  const MICA_VARS = ['--ag-wp-mica-top', '--ag-wp-mica-side', '--ag-wp-mica-aux', '--ag-wp-mica-input', '--ag-wp-mica-read'];
  const MICA_SHELL_SELS = [
    '.agy-shell>div.shrink-0.flex.bg-sidebar,.agy-inset-shell>div.shrink-0.flex.bg-sidebar,[data-testid="title-menu-bar"],[data-main-content-header="true"]',
    'first:[data-testid="sidebar-split"]',
    'last:[data-testid="aux-pane-split"]',
    '.surface-composer-card,.ag-cs-home-panel',
    '[data-ag-cs-conv-seat="1"]',
  ];
  const MICA_MIN_INTERVAL_MS = 360, MICA_SCROLL_COOLDOWN_MS = 180, MICA_KEY_COOLDOWN_MS = 250, MICA_W1 = 240, MICA_H1 = 135, MICA_W2 = 30, MICA_H2 = 17;
  const RIPPLE_DURATION_MS = 600;

  function sampleRegionAvg(data, w, h, x0, x1, y0, y1) {
    const sx0 = Math.max(0, Math.min(w - 1, x0)), sx1 = Math.max(sx0, Math.min(w - 1, x1));
    const sy0 = Math.max(0, Math.min(h - 1, y0)), sy1 = Math.max(sy0, Math.min(h - 1, y1));
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = sy0; y <= sy1; y++) {
      const row = y * w;
      for (let x = sx0; x <= sx1; x++) {
        const off = (row + x) * 4;
        if (off + 3 >= data.length || data[off + 3] < 16) continue;
        r += data[off]; g += data[off + 1]; b += data[off + 2]; n += 1;
      }
    }
    return n > 0 ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : null;
  }

  function softenMicaRgb(rgb) {
    const ok = rgbToOklch(rgb);
    return oklchToRgb(clampNum(0.16 + ok.L * 0.14, 0.16, 0.30, 0.21), clampNum(ok.C * 0.55, 0.008, 0.075, 0.032), ok.H);
  }

  const blendMicaRgb = (p, c) => (p ? [Math.round(p[0] * 0.75 + c[0] * 0.25), Math.round(p[1] * 0.75 + c[1] * 0.25), Math.round(p[2] * 0.75 + c[2] * 0.25)] : c.slice());

  // 静态图 blur=0 免挂 WebGL2 包装器：直出原生 <img>，调糊热挂载，归零释放 VRAM
  function wrapStageBridgeForZeroBlur(raw, ctx = {}) {
    if (!raw || typeof raw !== 'object') return raw;
    let pendingImg = null, pendingSpec = null, nativeBypass = false, rawAttached = false, lastBlurPx = 0;
    const hasDepth = (sp) => Boolean(sp && typeof sp.companionDepthUrl === 'string' && sp.companionDepthUrl.trim());
    const isMaster = () => Boolean(raw.isMasterActive?.());
    const resolveBlur = (opts) => {
      if (opts && opts.blurPx !== undefined && Number.isFinite(Number(opts.blurPx))) return Number(opts.blurPx);
      if (typeof ctx.getBlurPx === 'function') { const v = Number(ctx.getBlurPx()); if (Number.isFinite(v)) return v; }
      if (typeof ctx.getStateRef === 'function') {
        const st = ctx.getStateRef(), sl = ctx.getActiveSlot?.(), v = st?._hasV2 ? sl?.blurPx : st?.blurPx;
        if (v !== undefined && Number.isFinite(Number(v))) return Number(v);
      }
      return lastBlurPx;
    };
    const showImg = (img) => { if (img?.style) img.style.opacity = ''; };
    const reset = () => { showImg(pendingImg); pendingImg = pendingSpec = null; nativeBypass = rawAttached = false; };

    return {
      ...raw,
      attachStaticImage(imgEl, spec) {
        if (!imgEl) { reset(); return raw.attachStaticImage ? raw.attachStaticImage(imgEl, spec) : false; }
        if (pendingImg && pendingImg !== imgEl) showImg(pendingImg);
        pendingImg = imgEl; pendingSpec = spec || null;
        if (resolveBlur(null) <= 0 && !hasDepth(pendingSpec)) {
          if (rawAttached || raw.isWebglActive?.()) raw.releaseWebglStage?.();
          nativeBypass = true; rawAttached = false; showImg(imgEl);
          return false;
        }
        nativeBypass = false; rawAttached = true;
        return raw.attachStaticImage ? raw.attachStaticImage(imgEl, spec) : false;
      },
      attachDaylightBlindsMaster(onFallback2D) {
        reset();
        return raw.attachDaylightBlindsMaster ? raw.attachDaylightBlindsMaster(onFallback2D) : false;
      },
      syncVisualState(opts) {
        if (opts && opts.blurPx !== undefined && Number.isFinite(Number(opts.blurPx))) lastBlurPx = Number(opts.blurPx);
        if (isMaster()) { nativeBypass = false; return raw.syncVisualState?.(opts); }
        if (pendingImg) {
          if (resolveBlur(opts) <= 0 && !hasDepth(pendingSpec)) {
            if (!nativeBypass || rawAttached || raw.isWebglActive?.()) raw.releaseWebglStage?.();
            nativeBypass = true; rawAttached = false; showImg(pendingImg);
            return;
          }
          if (nativeBypass || !rawAttached) { nativeBypass = false; rawAttached = true; raw.attachStaticImage?.(pendingImg, pendingSpec); }
        }
        return raw.syncVisualState?.(opts);
      },
      syncLifecycle(paused) { if (!nativeBypass || isMaster()) return raw.syncLifecycle?.(paused); },
      releaseWebglStage() { const out = raw.releaseWebglStage?.(); rawAttached = false; showImg(pendingImg); return out; },
      unmountMedia(opts) {
        const was = nativeBypass; reset();
        return raw.unmountMedia?.(opts && was ? { ...opts, preserveWebgl: false } : opts);
      },
      teardownAll() { reset(); lastBlurPx = 0; return raw.teardownAll?.(); },
      isNativeImgBypass: () => nativeBypass,
    };
  }

  function isReducedMotionActive(doc, win) {
    const h = doc?.documentElement, ga = (k) => h?.getAttribute?.(k);
    if (ga('data-ag-cs-motion') === 'off') return true;
    const rmFn = win?.__agPrismReducedMotion || G.__agPrismReducedMotion;
    if (isFn(rmFn)) { try { return Boolean(rmFn(doc, win)); } catch {} }
    if (ga('data-ag-cs-ignore-rm') === '1') return false;
    try { return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch {}
    return false;
  }

  function readPerfCaps(doc, win) {
    const capsFn = win?.__agPrismPerfCaps || G.__agPrismPerfCaps;
    if (isFn(capsFn)) { try { const c = capsFn(); if (c && typeof c === 'object') return c; } catch {} }
    const raw = String(doc?.documentElement?.getAttribute?.('data-ag-cs-perf-mode') || 'balanced').trim().toLowerCase();
    const mode = raw === 'performance' || raw === 'eco' ? 'performance' : raw === 'quality' ? 'quality' : 'balanced';
    return { mode, maxDpr: mode === 'performance' ? 1 : mode === 'quality' ? 2 : 1.5, disableHeavyBlur: mode === 'performance' };
  }

  const isPerformanceEcoMode = (doc, win) => readPerfCaps(doc, win).mode === 'performance';

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true) return true;
    try { const ce = el.getAttribute?.('contenteditable'); return ce === '' || ce === 'true' || ce === 'plaintext-only'; } catch {}
    return false;
  }

  function createLivingStageController(ctx) {
    const {
      win, doc, markNoTrOwned, isDestroyed, isEnabled, isBrowserHoleActive, shouldPauseDynamic,
      getActiveSlot, getThemeProfile, getLayoutMetrics, getMediaEl, getMediaTag, getRenderMode,
      getRootEl, getAmbientEl, getIsLivePaused, isLiveSceneWorkerMica,
      isPeekOrSplitActive, readAgentSignals, onReapplyVars, onCuratorSync, onActChange, onCompletionRipple,
    } = ctx;

    let ambCanvas = null, ambCtx = null, ambilightTimer = null, ambRvfcHandle = 0, ambRvfcVideoEl = null;
    let ambilightMode = 'off', lastAmbSampleMs = 0, ambilightActive = false, ambEma = null;
    let micaCanvas1 = null, micaCtx1 = null, micaCanvas2 = null, micaCtx2 = null, micaTimer = null;
    let micaMode = 'off', micaActive = false, micaSampledOnce = false, micaEma = null;
    let lastMicaRvfcMs = 0, lastMicaVideoEl = null, lastMicaVars = {};
    let micaNodeCache = [null, null, null, null, null];
    let lastScrollAt = 0, lastKeyAt = 0, scrollBound = false;
    let lastAmbVars = { root: null, rgb: '', top: '', rim: '', bg: '', op: '' };
    let breathIdleTimer = null, lastAuraThinking = false, currentAct = '';
    let rippleRingEl = null, rippleTimer = null, rippleActive = false;
    let sbScrollEl = null, sbActiveEl = null, sbScrolled = false;

    const clrTimer = (t) => { if (t) { try { clearTimeout(t); } catch {} } return null; };
    const getH = () => doc.documentElement;
    const isPeriodicPickerOpen = () => Boolean(getH()?.getAttribute?.('data-ag-pp-open') === '1');
    const isStreamActive = () => {
      const b = win?.__agDomBus || win?.__agPrismDomBus || G.__agDomBus || G.__agPrismDomBus || null;
      if (isFn(b?.isStreaming)) { try { if (b.isStreaming()) return true; } catch {} }
      return getH()?.getAttribute?.('data-ag-cs-stream-active') === '1';
    };
    const setSbScrolled = (on) => {
      const next = Boolean(on); if (next === sbScrolled) return;
      sbScrolled = next; const h = getH();
      if (h) { if (next) h.setAttribute?.(SB_SCROLLED_ATTR, '1'); else h.removeAttribute?.(SB_SCROLLED_ATTR); }
    };
    const clearSbScrolled = () => { sbScrolled = false; getH()?.removeAttribute?.(SB_SCROLLED_ATTR); };
    const isInSidebarList = (t) => Boolean(t && t !== doc && t !== win && (t === sbScrollEl || (() => { try { return t.getAttribute?.('data-testid') === 'conversation-list-sidebar' || Boolean(t.closest?.(SB_LIST_SEL)); } catch { return false; } })()));
    const onSbScroll = (ev) => {
      if (isDestroyed() || !isEnabled()) return clearSbScrolled();
      const el = typeof ev?.target?.scrollTop === 'number' ? ev.target : sbScrollEl;
      if (typeof el?.scrollTop === 'number') setSbScrolled(el.scrollTop > 2);
    };
    const detachSbScroll = () => { try { sbScrollEl?.removeEventListener?.('scroll', onSbScroll); } catch {} sbScrollEl = sbActiveEl = null; };
    const syncSbScrollWatch = () => {
      if (isDestroyed() || !isEnabled()) { detachSbScroll(); return clearSbScrolled(); }
      ensureScrollListener();
      const el = doc.querySelector?.(SB_LIST_SEL) || null;
      if (el !== sbScrollEl) { const pa = sbActiveEl; detachSbScroll(); sbScrollEl = el; sbActiveEl = pa; try { el?.addEventListener?.('scroll', onSbScroll, { passive: true }); } catch {} }
      const nt = sbActiveEl && sbActiveEl !== el && sbActiveEl.isConnected !== false && isInSidebarList(sbActiveEl) && typeof sbActiveEl.scrollTop === 'number' ? sbActiveEl.scrollTop : 0;
      const ot = typeof el?.scrollTop === 'number' ? el.scrollTop : 0;
      if (nt <= 2 && sbActiveEl && sbActiveEl !== el) sbActiveEl = null;
      if (typeof el?.scrollTop === 'number' || nt > 0) setSbScrolled(Math.max(ot, nt) > 2); else if (!el) clearSbScrolled();
    };
    const onDocScroll = (ev) => {
      lastScrollAt = Date.now();
      if (isDestroyed() || !isEnabled()) { if (sbScrolled) clearSbScrolled(); return; }
      const t = ev?.target;
      if (typeof t?.scrollTop === 'number' && isInSidebarList(t)) {
        if (t.scrollTop > 2) sbActiveEl = t; else if (t === sbActiveEl) sbActiveEl = null;
        setSbScrolled(t.scrollTop > 2);
      }
    };
    const onDocKeyDown = () => { lastKeyAt = Date.now(); };
    const bindDocEv = (add) => {
      if (add === scrollBound || !doc) return;
      const fn = add ? doc.addEventListener : doc.removeEventListener;
      if (!isFn(fn)) return;
      scrollBound = add;
      const opt = add ? { capture: true, passive: true } : true;
      try { fn.call(doc, 'scroll', onDocScroll, opt); fn.call(doc, 'keydown', onDocKeyDown, opt); } catch {}
    };
    const ensureScrollListener = () => bindDocEv(true);
    const removeScrollListener = () => bindDocEv(false);
    ensureScrollListener();
    const resolveRootEl = () => (isFn(getRootEl) ? getRootEl() : null) || doc.getElementById?.('ag-prism-wallpaper-root') || null;
    const findAmbientEl = (rootEl) => {
      if (!rootEl) return null;
      if (isFn(rootEl.querySelector)) { const q = rootEl.querySelector('.ag-prism-wp-ambient'); if (q) return q; }
      const kids = rootEl.children;
      if (kids?.length) for (let i = 0; i < kids.length; i++) if (String(kids[i]?.className || '').split(/\s+/).includes('ag-prism-wp-ambient')) return kids[i];
      return null;
    };
    const resolveAmbientEl = (rootEl, createIfMissing) => {
      const provided = isFn(getAmbientEl) ? getAmbientEl() : null;
      if (provided || !rootEl) return provided;
      const existing = findAmbientEl(rootEl);
      if (existing || !createIfMissing || !isFn(doc.createElement)) return existing;
      const el = markNoTrOwned(doc.createElement('div'));
      el.className = 'ag-prism-wp-ambient'; el.setAttribute('aria-hidden', 'true');
      const dimEl = isFn(rootEl.querySelector) ? rootEl.querySelector('.ag-prism-wp-dim') : null;
      if (dimEl && isFn(rootEl.insertBefore)) rootEl.insertBefore(el, dimEl);
      else rootEl.appendChild?.(el);
      return el;
    };
    const mountOverlayDiv = (id) => {
      try { doc.getElementById?.(id)?.remove?.(); } catch {}
      const el = doc.createElement('div');
      el.id = id; markNoTrOwned(el); el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-prism-ignore', '1');
      doc.body.appendChild(el);
      return el;
    };

    function seedAmbilightFromDna(dna) {
      if (!dna || !dna.edgeColors) return;
      const ec = dna.edgeColors;
      const mean = [
        Math.round((ec.top[0] + ec.right[0] + ec.bottom[0] + ec.left[0]) / 4),
        Math.round((ec.top[1] + ec.right[1] + ec.bottom[1] + ec.left[1]) / 4),
        Math.round((ec.top[2] + ec.right[2] + ec.bottom[2] + ec.left[2]) / 4),
      ];
      ambEma = { mean, top: ec.top.slice(), rim: ((dna.swatches && dna.swatches[0] && dna.swatches[0].rgb) || mean).slice() };
    }

    function canRunAmbilight() {
      if (isDestroyed() || !isEnabled() || isPerformanceEcoMode(doc, win) || isReducedMotionActive(doc, win)) return false;
      const mediaEl = getMediaEl();
      if (getMediaTag() !== 'VIDEO' || !mediaEl || getRenderMode() === 'fallback-builtin' || mediaEl.paused === true) return false;
      if (shouldPauseDynamic()) return false;
      const slot = getActiveSlot();
      return Boolean(slot && slot.vibe !== 'static' && !(slot.advanced && slot.advanced.ambilight === false));
    }

    function applyAmbilightVars() {
      if (isDestroyed() || !ambEma) return;
      const rootEl = resolveRootEl();
      if (!rootEl || !rootEl.style || typeof rootEl.style.setProperty !== 'function') return;
      const topOk = rgbToOklch(ambEma.top);
      const topTone = oklchToRgb(clampNum(topOk.L, 0.62, 0.86, 0.76), clampNum(topOk.C, 0.04, 0.15, 0.10), topOk.H);
      const rgbVal = rgbTuple(ambEma.mean), topVal = `rgba(${rgbTuple(topTone)},0.28)`, rimVal = rgbTuple(ambEma.rim);
      if (lastAmbVars.root !== rootEl) lastAmbVars = { root: rootEl, rgb: '', top: '', rim: '', bg: '', op: '' };
      if (lastAmbVars.rgb !== rgbVal) { lastAmbVars.rgb = rgbVal; rootEl.style.setProperty('--ag-prism-wp-amb-rgb', rgbVal); }
      if (lastAmbVars.top !== topVal) { lastAmbVars.top = topVal; rootEl.style.setProperty('--ag-prism-wp-amb-top', topVal); }
      if (lastAmbVars.rim !== rimVal) { lastAmbVars.rim = rimVal; rootEl.style.setProperty('--ag-prism-wp-amb-rim', rimVal); }
      if (rootEl.getAttribute?.(WALLPAPER_AMB_ATTR) !== '1') rootEl.setAttribute?.(WALLPAPER_AMB_ATTR, '1');
      const ambEl = resolveAmbientEl(rootEl, true);
      if (ambEl && ambEl.style) {
        const bg = `radial-gradient(120% 42% at 50% 0%,rgba(${rgbTuple(ambEma.top)},0.22) 0%,transparent 72%),radial-gradient(95% 48% at 50% 100%,rgba(${rimVal},0.18) 0%,transparent 74%)`;
        if (lastAmbVars.bg !== bg) { lastAmbVars.bg = bg; ambEl.style.backgroundImage = bg; }
        if (lastAmbVars.op !== '1') { lastAmbVars.op = '1'; ambEl.style.opacity = '1'; }
      }
    }

    function sampleAmbilightFrame() {
      if (!canRunAmbilight()) return false;
      if (Date.now() - lastScrollAt < SCROLL_COOLDOWN_MS || doc.hidden === true || (typeof doc.hasFocus === 'function' && !doc.hasFocus())) return false;
      const mediaEl = getMediaEl();
      try {
        if (!ambCanvas && typeof doc.createElement === 'function') {
          ambCanvas = doc.createElement('canvas'); ambCanvas.width = 16; ambCanvas.height = 9;
          ambCtx = typeof ambCanvas.getContext === 'function' ? ambCanvas.getContext('2d', { willReadFrequently: true }) : null;
        }
        if (!ambCtx || typeof ambCtx.drawImage !== 'function' || typeof ambCtx.getImageData !== 'function') return false;
        ambCtx.clearRect(0, 0, 16, 9); ambCtx.drawImage(mediaEl, 0, 0, 16, 9);
        const img = ambCtx.getImageData(0, 0, 16, 9), data = img && img.data;
        if (!data || data.length < 16) return false;
        const w = Number(img.width) > 0 ? Number(img.width) : 16, h = Number(img.height) > 0 ? Number(img.height) : 9;
        const maxPx = Math.floor(data.length / 4), effW = maxPx >= w * h ? w : Math.min(w, maxPx);
        const effH = Math.max(1, Math.floor(Math.min(w * h, maxPx) / effW));
        let topR = 0, topG = 0, topB = 0, topW = 0, allR = 0, allG = 0, allB = 0, allW = 0, rimR = 0, rimG = 0, rimB = 0, rimW = 0;
        for (let y = 0; y < effH; y++) {
          const isTop = y <= 1, isEdge = y <= 1 || y >= effH - 2;
          for (let x = 0; x < effW; x++) {
            if (!(isEdge || x <= 1 || x >= effW - 2)) continue;
            const off = (y * effW + x) * 4;
            if (data[off + 3] < 20) continue;
            const r = data[off], g = data[off + 1], b = data[off + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const sat = (mx - mn) / 255, wt = 1 + sat * 3.2, rimWt = 0.5 + sat * 6.0;
            allR += r * wt; allG += g * wt; allB += b * wt; allW += wt;
            rimR += r * rimWt; rimG += g * rimWt; rimB += b * rimWt; rimW += rimWt;
            if (isTop) { topR += r * wt; topG += g * wt; topB += b * wt; topW += wt; }
          }
        }
        if (allW <= 0) return false;
        const meanS = [Math.round(allR / allW), Math.round(allG / allW), Math.round(allB / allW)];
        const topS = topW > 0 ? [Math.round(topR / topW), Math.round(topG / topW), Math.round(topB / topW)] : meanS;
        const rimS = rimW > 0 ? [Math.round(rimR / rimW), Math.round(rimG / rimW), Math.round(rimB / rimW)] : meanS;
        const blend = (p, n) => p ? [Math.round(p[0] * 0.65 + n[0] * 0.35), Math.round(p[1] * 0.65 + n[1] * 0.35), Math.round(p[2] * 0.65 + n[2] * 0.35)] : n.slice();
        ambEma = { mean: blend(ambEma && ambEma.mean, meanS), top: blend(ambEma && ambEma.top, topS), rim: blend(ambEma && ambEma.rim, rimS) };
        applyAmbilightVars();
        return true;
      } catch { return false; }
    }

    function cancelRvfcLoop() {
      if (ambRvfcHandle && ambRvfcVideoEl) {
        try { if (typeof ambRvfcVideoEl.cancelVideoFrameCallback === 'function') ambRvfcVideoEl.cancelVideoFrameCallback(ambRvfcHandle); } catch {}
        try { ambRvfcVideoEl.__agRvfcHandle = 0; } catch {}
      }
      ambRvfcHandle = 0; ambRvfcVideoEl = null;
    }

    function clearAmbilightDom() {
      lastAmbVars = { root: null, rgb: '', top: '', rim: '', bg: '', op: '' };
      const rootEl = resolveRootEl();
      if (rootEl) {
        rootEl.removeAttribute?.(WALLPAPER_AMB_ATTR);
        if (rootEl.style?.removeProperty) for (const p of AMB_PROPS) rootEl.style.removeProperty(p);
        const ambEl = resolveAmbientEl(rootEl, false);
        if (ambEl?.style) { ambEl.style.backgroundImage = ''; ambEl.style.opacity = '0'; }
      }
      const html = getH();
      if (html) {
        if (!html.hasAttribute || html.hasAttribute(WALLPAPER_AMB_ATTR)) html.removeAttribute?.(WALLPAPER_AMB_ATTR);
        if (html.style?.removeProperty) for (const p of AMB_PROPS) if (!html.style.getPropertyValue || html.style.getPropertyValue(p)) html.style.removeProperty(p);
      }
    }

    // Mica 1/8 分辨率（240x135 -> 30x17）双步降采样柔焦引擎
    const isAdmireActive = () => Boolean(doc.documentElement?.getAttribute?.('data-ag-wp-admire') === '1');
    const isMicaTag = () => { const t = getMediaTag(); return t === 'VIDEO' || t === 'LIVE_SCENE'; };
    const canEnableMica = () => Boolean(
      !isDestroyed() && isEnabled() && isMicaTag() && getRenderMode() !== 'fallback-builtin' &&
      !isPerformanceEcoMode(doc, win) && !isReducedMotionActive(doc, win) && !isBrowserHoleActive() &&
      !(typeof isPeekOrSplitActive === 'function' && isPeekOrSplitActive()) && !isAdmireActive()
    );
    const isMicaLoopPaused = (m) => {
      if (!m || doc.hidden === true || (typeof doc.hasFocus === 'function' && !doc.hasFocus())) return true;
      if (getMediaTag() === 'LIVE_SCENE') return typeof getIsLivePaused === 'function' ? Boolean(getIsLivePaused()) : false;
      return m.paused === true;
    };
    const isMicaFrozen = () => {
      const now = Date.now();
      return isMicaLoopPaused(getMediaEl()) || isStreamActive() || (now - lastScrollAt < MICA_SCROLL_COOLDOWN_MS) || (now - lastKeyAt < MICA_KEY_COOLDOWN_MS);
    };
    const micaApplied = new Set();
    const isMicaNodeAlive = (n) => Boolean(n && n.isConnected !== false && n.parentNode !== null);
    const clearMicaCache = () => { micaNodeCache = [null, null, null, null, null]; };
    const queryMicaNodes = (sel) => {
      if (typeof doc.querySelectorAll !== 'function') return [];
      const res = [];
      for (const part of sel.split(',')) {
        const isFirst = part.startsWith('first:'), isLast = part.startsWith('last:');
        const q = isFirst ? part.slice(6) : (isLast ? part.slice(5) : part);
        try {
          const list = doc.querySelectorAll(q);
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const item = list[i];
            if (!item) continue;
            if (isFirst) { const c = item.firstElementChild || item.children?.[0]; if (c) res.push(c); }
            else if (isLast) { const c = item.lastElementChild || item.children?.[item.children.length - 1]; if (c) res.push(c); }
            else res.push(item);
          }
        } catch {}
      }
      return res;
    };
    const getMicaNodes = (i) => {
      const c = micaNodeCache[i];
      if (c && c.length > 0 && c.every(isMicaNodeAlive)) return c;
      const n = queryMicaNodes(MICA_SHELL_SELS[i]);
      micaNodeCache[i] = n.length > 0 ? n : null;
      return n;
    };
    const releaseMicaCanvases = () => {
      if (micaCanvas1) { try { micaCanvas1.width = micaCanvas1.height = 0; } catch {} micaCanvas1 = micaCtx1 = null; }
      if (micaCanvas2) { try { micaCanvas2.width = micaCanvas2.height = 0; } catch {} micaCanvas2 = micaCtx2 = null; }
    };
    function clearMicaDom() {
      lastMicaVars = {};
      clearMicaCache();
      const clearNodeVars = (n) => {
        if (!n?.style?.removeProperty) return;
        for (const p of MICA_VARS) if (!n.style.getPropertyValue || n.style.getPropertyValue(p)) n.style.removeProperty(p);
      };
      for (const n of micaApplied) clearNodeVars(n);
      micaApplied.clear();
      for (const sel of MICA_SHELL_SELS) for (const n of queryMicaNodes(sel)) clearNodeVars(n);
      const html = doc.documentElement;
      if (!html) return;
      if (!html.hasAttribute || html.hasAttribute(MICA_ATTR)) html.removeAttribute?.(MICA_ATTR);
    }
    function stopMica(clearVars) {
      micaTimer = clrTimer(micaTimer); micaMode = 'off';
      if (!ambilightActive) cancelRvfcLoop();
      if (clearVars) {
        micaActive = micaSampledOnce = false; micaEma = lastMicaVideoEl = null; lastMicaRvfcMs = 0;
        clearMicaDom();
      }
    }

    function applyMicaRgba(data, rawW, rawH) {
      if (!data || data.length < 16) return false;
      const w = Number(rawW) > 0 ? Number(rawW) : MICA_W2, h = Number(rawH) > 0 ? Number(rawH) : MICA_H2;
      const maxPx = Math.floor(data.length / 4), effW = maxPx >= w * h ? w : Math.min(w, maxPx);
      const effH = Math.max(1, Math.floor(Math.min(w * h, maxPx) / effW));
      const sx = (f) => Math.floor(f * (effW - 1)), sy = (f) => Math.floor(f * (effH - 1));
      const yT = sy(0.18), xS = sx(0.20), xA = sx(0.80), yI = sy(0.78), fb = [20, 22, 28];
      const boxes = [
        [0, sx(0.33), 0, yT], [sx(0.33), sx(0.66), 0, yT], [sx(0.66), effW - 1, 0, yT],
        [0, xS, 0, sy(0.33)], [0, xS, sy(0.33), sy(0.66)], [0, xS, sy(0.66), effH - 1],
        [xA, effW - 1, 0, sy(0.33)], [xA, effW - 1, sy(0.33), sy(0.66)], [xA, effW - 1, sy(0.66), effH - 1],
        [sx(0.18), sx(0.40), yI, effH - 1], [sx(0.40), sx(0.60), yI, effH - 1], [sx(0.60), sx(0.82), yI, effH - 1],
        [sx(0.26), sx(0.74), sy(0.22), sy(0.74)],
      ];
      const nextEma = boxes.map((b, i) => blendMicaRgb(micaEma?.[i], softenMicaRgb(sampleRegionAvg(data, effW, effH, b[0], b[1], b[2], b[3]) || fb)));
      micaEma = nextEma; micaSampledOnce = true;
      const mkLin = (deg, a, i0, i1, i2) => `linear-gradient(${deg}deg,rgba(${rgbTuple(nextEma[i0])},${a}) 0%,rgba(${rgbTuple(nextEma[i1])},${a}) 50%,rgba(${rgbTuple(nextEma[i2])},${a}) 100%)`;
      const vals = [
        mkLin(90, '0.72', 0, 1, 2), mkLin(180, '0.74', 3, 4, 5), mkLin(180, '0.74', 6, 7, 8), mkLin(90, '0.80', 9, 10, 11),
        `radial-gradient(88% 72% at 50% 48%,rgba(${rgbTuple(nextEma[12])},0.50) 0%,rgba(${rgbTuple(nextEma[12])},0.22) 100%)`,
      ];
      for (let i = 0; i < MICA_VARS.length; i++) {
        const p = MICA_VARS[i], v = vals[i];
        lastMicaVars[p] = v;
        for (const node of getMicaNodes(i)) {
          if (!node?.style?.setProperty) continue;
          micaApplied.add(node);
          if (!node.style.getPropertyValue || node.style.getPropertyValue(p) !== v) node.style.setProperty(p, v);
        }
      }
      return true;
    }

    function applyExternalMicaPixels(rgba, w, h) {
      if (!canEnableMica() || !rgba || rgba.length < 16) return false;
      const html = doc.documentElement;
      ensureScrollListener(); micaActive = true; micaTimer = clrTimer(micaTimer);
      if (html && html.getAttribute?.(MICA_ATTR) !== '1') html.setAttribute?.(MICA_ATTR, '1');
      micaMode = isMicaLoopPaused(getMediaEl()) ? 'frozen' : 'worker';
      if (micaSampledOnce && isMicaFrozen()) return false;
      return applyMicaRgba(rgba, w, h);
    }

    function sampleMicaFrame(allowInitial) {
      if (!canEnableMica()) return false;
      const mediaEl = getMediaEl();
      if (!allowInitial && isMicaFrozen()) return false;
      if (allowInitial && isMicaLoopPaused(mediaEl)) return false;
      if (getMediaTag() === 'LIVE_SCENE') {
        if (!mediaEl || !(Number(mediaEl.width) > 0 && Number(mediaEl.height) > 0)) return false;
      } else if (!mediaEl || (typeof mediaEl.readyState === 'number' && mediaEl.readyState < 2)) return false;
      try {
        if (!micaCanvas1 && typeof doc.createElement === 'function') {
          micaCanvas1 = doc.createElement('canvas'); micaCanvas1.width = MICA_W1; micaCanvas1.height = MICA_H1;
          micaCtx1 = micaCanvas1.getContext?.('2d', { willReadFrequently: true }) || null;
          if (micaCtx1) { try { micaCtx1.imageSmoothingEnabled = true; } catch {} }
        }
        if (!micaCanvas2 && typeof doc.createElement === 'function') {
          micaCanvas2 = doc.createElement('canvas'); micaCanvas2.width = MICA_W2; micaCanvas2.height = MICA_H2;
          micaCtx2 = micaCanvas2.getContext?.('2d', { willReadFrequently: true }) || null;
          if (micaCtx2) { try { micaCtx2.imageSmoothingEnabled = true; } catch {} }
        }
        if (!micaCtx1?.drawImage || !micaCtx2?.drawImage || !micaCtx2?.getImageData) return false;
        micaCtx1.clearRect?.(0, 0, MICA_W1, MICA_H1); micaCtx1.drawImage(mediaEl, 0, 0, MICA_W1, MICA_H1);
        micaCtx2.clearRect?.(0, 0, MICA_W2, MICA_H2); micaCtx2.drawImage(micaCanvas1, 0, 0, MICA_W2, MICA_H2);
        const img = micaCtx2.getImageData(0, 0, MICA_W2, MICA_H2);
        return applyMicaRgba(img?.data, img?.width, img?.height);
      } catch { return false; }
    }

    function stopAmbilight(clearVars) {
      cancelRvfcLoop(); ambilightTimer = clrTimer(ambilightTimer); ambilightMode = 'off';
      const wasActive = ambilightActive; ambilightActive = false;
      if (clearVars) clearAmbilightDom();
      stopMica(Boolean(clearVars) || !canEnableMica());
      if (wasActive) onCuratorSync();
    }

    function scheduleRvfcFrame(videoEl) {
      if (!videoEl || typeof videoEl.requestVideoFrameCallback !== 'function') return false;
      ambRvfcVideoEl = videoEl;
      if (ambilightActive) ambilightMode = 'rvfc';
      if (micaActive && !isMicaLoopPaused(videoEl)) micaMode = 'rvfc';
      const onFrame = (nowMs) => {
        ambRvfcHandle = 0; try { videoEl.__agRvfcHandle = 0; } catch {}
        if (isDestroyed() || getMediaEl() !== videoEl) { stopAmbilight(isPerformanceEcoMode(doc, win)); return; }
        const ambOk = canRunAmbilight(), micaOk = canEnableMica(), ts = Number.isFinite(nowMs) ? nowMs : Date.now();
        if (ambOk && ts - lastAmbSampleMs >= RVFC_MIN_INTERVAL_MS) { lastAmbSampleMs = ts; sampleAmbilightFrame(); }
        if (micaOk && (lastMicaRvfcMs === 0 || ts - lastMicaRvfcMs >= MICA_MIN_INTERVAL_MS || ts < lastMicaRvfcMs)) { lastMicaRvfcMs = ts; sampleMicaFrame(); }
        if (!ambOk && ambilightActive) {
          ambilightActive = false; ambilightMode = 'off';
          if (!isEnabled() || getMediaTag() !== 'VIDEO' || getActiveSlot()?.advanced?.ambilight === false || isPerformanceEcoMode(doc, win)) clearAmbilightDom();
          onCuratorSync();
        }
        if (!micaOk && micaActive) stopMica(true);
        if ((canRunAmbilight() || (canEnableMica() && !isMicaLoopPaused(videoEl))) && getMediaEl() === videoEl) scheduleRvfcFrame(videoEl);
        else { if (!canRunAmbilight()) ambilightMode = 'off'; micaMode = canEnableMica() ? 'frozen' : 'off'; }
      };
      try { ambRvfcHandle = videoEl.requestVideoFrameCallback(onFrame); videoEl.__agRvfcHandle = ambRvfcHandle; return Boolean(ambRvfcHandle); }
      catch { cancelRvfcLoop(); return false; }
    }

    function onAmbilightTick() {
      ambilightTimer = null;
      if (!canRunAmbilight()) {
        const was = ambilightActive; ambilightActive = false; ambilightMode = 'off';
        if (isPerformanceEcoMode(doc, win)) clearAmbilightDom();
        if (was) onCuratorSync();
        return;
      }
      sampleAmbilightFrame();
      if (canRunAmbilight()) ambilightTimer = setTimeout(onAmbilightTick, FALLBACK_AMB_INTERVAL_MS);
      else { ambilightActive = false; ambilightMode = 'off'; }
    }

    function onMicaTick() {
      micaTimer = null;
      if (!canEnableMica()) { stopMica(true); return; }
      if (isMicaLoopPaused(getMediaEl())) { micaMode = 'frozen'; return; }
      sampleMicaFrame();
      if (canEnableMica() && !isMicaLoopPaused(getMediaEl())) micaTimer = setTimeout(onMicaTick, MICA_MIN_INTERVAL_MS);
      else micaMode = canEnableMica() ? 'frozen' : 'off';
    }

    function syncMicaLoop() {
      if (!canEnableMica()) { stopMica(true); return; }
      const html = doc.documentElement, mediaEl = getMediaEl(), wasActive = micaActive;
      ensureScrollListener(); micaActive = true;
      if (html && html.getAttribute?.(MICA_ATTR) !== '1') html.setAttribute?.(MICA_ATTR, '1');
      if (mediaEl !== lastMicaVideoEl) { lastMicaVideoEl = mediaEl; micaSampledOnce = false; micaEma = null; lastMicaRvfcMs = 0; }
      if (getMediaTag() === 'LIVE_SCENE' && isFn(isLiveSceneWorkerMica) && isLiveSceneWorkerMica()) {
        micaTimer = clrTimer(micaTimer);
        if (!ambilightActive) cancelRvfcLoop();
        micaMode = isMicaLoopPaused(mediaEl) ? 'frozen' : 'worker';
        return;
      }
      if ((!wasActive || !micaSampledOnce) && (!micaSampledOnce || !isMicaFrozen())) sampleMicaFrame(!micaSampledOnce);
      if (isMicaLoopPaused(mediaEl)) { micaTimer = clrTimer(micaTimer); if (!ambilightActive) cancelRvfcLoop(); micaMode = 'frozen'; return; }
      if (mediaEl && isFn(mediaEl.requestVideoFrameCallback)) {
        micaTimer = clrTimer(micaTimer); micaMode = 'rvfc';
        if (!ambRvfcHandle || ambRvfcVideoEl !== mediaEl) { cancelRvfcLoop(); scheduleRvfcFrame(mediaEl); }
      } else {
        if (!ambilightActive) cancelRvfcLoop();
        micaMode = 'timer';
        if (!micaTimer) micaTimer = setTimeout(onMicaTick, MICA_MIN_INTERVAL_MS);
      }
    }

    function syncAmbilightLoop() {
      if (!canRunAmbilight()) {
        const shouldClear = !isEnabled() || getMediaTag() !== 'VIDEO' || getActiveSlot()?.advanced?.ambilight === false || isPerformanceEcoMode(doc, win);
        const was = ambilightActive; ambilightTimer = clrTimer(ambilightTimer); ambilightMode = 'off'; ambilightActive = false;
        if (shouldClear) clearAmbilightDom();
        if (was) onCuratorSync();
        syncMicaLoop();
        return;
      }
      const mediaEl = getMediaEl(), wasActive = ambilightActive;
      ensureScrollListener(); ambilightActive = true;
      if (ambEma) applyAmbilightVars();
      if (mediaEl && isFn(mediaEl.requestVideoFrameCallback)) {
        ambilightTimer = clrTimer(ambilightTimer);
        if (!ambRvfcHandle || ambRvfcVideoEl !== mediaEl) { cancelRvfcLoop(); scheduleRvfcFrame(mediaEl); }
        else ambilightMode = 'rvfc';
      } else {
        cancelRvfcLoop(); ambilightMode = 'timer';
        if (!ambilightTimer) ambilightTimer = setTimeout(onAmbilightTick, FALLBACK_AMB_INTERVAL_MS);
      }
      if (!wasActive) onCuratorSync();
      syncMicaLoop();
    }

    const clearGalleryCurtain = () => { getH()?.removeAttribute?.(WALLPAPER_CURTAIN_ATTR); };
    const clearFocusSink = () => { getH()?.removeAttribute?.(WALLPAPER_FOCUS_ATTR); };
    const unmountPulseLine = () => { lastAuraThinking = false; };
    const isThinkSig = (s) => { const p = String(s?.phase || 'idle').toLowerCase(); return Boolean(s && (p === 'running' || p === 'thinking' || p === 'working' || s.streaming)); };

    function clearCompletionRipple() {
      rippleTimer = clrTimer(rippleTimer); rippleActive = false;
      getH()?.removeAttribute?.(THEATER_RIPPLE_ATTR);
      if (rippleRingEl) { try { rippleRingEl.remove?.(); } catch {} rippleRingEl = null; }
      try { doc.getElementById?.(WALLPAPER_RIPPLE_RING_ID)?.remove?.(); } catch {}
    }
    function triggerCompletionRipple(durationMs) {
      if (isDestroyed() || !isEnabled() || isBrowserHoleActive() || isPeriodicPickerOpen() || shouldPauseDynamic() || isReducedMotionActive(doc, win) || isPerformanceEcoMode(doc, win)) return false;
      const ms = clampNum(durationMs, 240, 900, RIPPLE_DURATION_MS);
      clearCompletionRipple();
      if (doc.body) rippleRingEl = mountOverlayDiv(WALLPAPER_RIPPLE_RING_ID);
      rippleActive = true; getH()?.setAttribute?.(THEATER_RIPPLE_ATTR, '1');
      if (isFn(onCompletionRipple)) { try { onCompletionRipple(ms); } catch {} }
      rippleTimer = setTimeout(clearCompletionRipple, ms);
      return true;
    }
    function syncTheaterAct(agentSigOverride) {
      const html = getH();
      if (!html) return '';
      if (isDestroyed() || !isEnabled()) {
        currentAct = ''; clearCompletionRipple(); detachSbScroll(); clearSbScrolled();
        html.removeAttribute(THEATER_ACT_ATTR); html.removeAttribute(SPLIT_PANES_ATTR); html.removeAttribute(OV_ATTR);
        return '';
      }
      const sig = agentSigOverride !== undefined ? agentSigOverride : readAgentSignals(), metrics = getLayoutMetrics();
      const isThinking = !shouldPauseDynamic() && isThinkSig(sig);
      const nextAct = isThinking ? 'agentic-thinking' : (metrics?.scene === 'home' ? 'home-editorial' : 'focus-coding');
      const prevAct = currentAct; currentAct = nextAct; html.setAttribute(THEATER_ACT_ATTR, nextAct);
      const setA = (a, on) => (on ? html.setAttribute(a, '1') : html.removeAttribute(a));
      setA(SPLIT_PANES_ATTR, doc.querySelector?.('[data-split-panes]'));
      setA(OV_ATTR, doc.querySelector?.('[data-testid="overview-panel"],[data-ag-cs-overview-shell="1"]'));
      syncSbScrollWatch();
      if (prevAct !== nextAct) { if (isFn(onActChange)) { try { onActChange(nextAct, prevAct); } catch {} } onCuratorSync(); }
      return nextAct;
    }

    function syncAgentBreathing(agentSig) {
      const html = getH();
      if (!html) return;
      if (!isEnabled()) { breathIdleTimer = clrTimer(breathIdleTimer); html.removeAttribute(WALLPAPER_BREATH_ATTR); unmountPulseLine(); syncTheaterAct(null); return; }
      ensureScrollListener();
      const slot = getActiveSlot(), paused = shouldPauseDynamic() || isReducedMotionActive(doc, win);
      const phase = String(agentSig?.phase || 'idle').toLowerCase(), isThinking = !paused && isThinkSig(agentSig);
      const isExplicitDone = Boolean(!paused && agentSig && (phase === 'done' || phase === 'complete' || phase === 'long-task-complete'));
      if (isThinking && slot && slot.vibe === 'reactive' && !isPerformanceEcoMode(doc, win)) {
        breathIdleTimer = clrTimer(breathIdleTimer); html.setAttribute(WALLPAPER_BREATH_ATTR, '1');
      } else if (html.getAttribute(WALLPAPER_BREATH_ATTR) === '1' && !breathIdleTimer) {
        breathIdleTimer = setTimeout(() => { breathIdleTimer = null; if (!isDestroyed()) getH()?.removeAttribute?.(WALLPAPER_BREATH_ATTR); }, 1200);
      }
      if (isThinking) lastAuraThinking = true;
      else if (!paused && (lastAuraThinking || isExplicitDone)) { lastAuraThinking = false; triggerCompletionRipple(RIPPLE_DURATION_MS); }
      else if (paused) lastAuraThinking = false;
      syncTheaterAct(agentSig);
    }

    function teardownAll(releaseCanvas) {
      removeScrollListener(); detachSbScroll(); clearSbScrolled(); stopAmbilight(true); stopMica(true); releaseMicaCanvases(); clearGalleryCurtain(); clearFocusSink(); unmountPulseLine();
      breathIdleTimer = clrTimer(breathIdleTimer); currentAct = ''; clearCompletionRipple();
      const html = getH();
      if (html) { html.removeAttribute(WALLPAPER_BREATH_ATTR); html.removeAttribute(THEATER_ACT_ATTR); html.removeAttribute(THEATER_RIPPLE_ATTR); html.removeAttribute(SPLIT_PANES_ATTR); html.removeAttribute(OV_ATTR); }
      if (releaseCanvas && ambCanvas) { try { ambCanvas.width = ambCanvas.height = 0; } catch {} ambCanvas = ambCtx = null; }
    }

    return {
      seedAmbilightFromDna, canRunAmbilight, syncAmbilightLoop, stopAmbilight,
      canEnableMica, syncMicaLoop, stopMica, applyExternalMicaPixels, applyExternalMicaSamples: applyExternalMicaPixels,
      clearGalleryCurtain, handleGalleryCurtainMove: noop, clearFocusSink, engageFocusSink: noop, scheduleFocusSinkRelease: noop,
      syncAgentBreathing, syncTheaterAct, syncSidebarScrollWatch: syncSbScrollWatch, notifyUserActivity: noop, triggerCompletionRipple, unmountPulseLine, teardownAll,
      getStatus: () => ({
        ambilightActive, ambilightRunning: Boolean(ambilightActive && (ambRvfcHandle || ambilightTimer)), ambilightMode,
        micaActive, micaRunning: Boolean(micaActive && ((micaMode === 'rvfc' && ambRvfcHandle) || micaTimer || micaMode === 'worker')), micaMode,
        curtainActive: false, focusSinkActive: false, currentAct: currentAct || 'focus-coding',
        hitlActive: false, sbScrolled, rippleActive, idleCurtainActive: false, hasPulseLine: false,
      }),
    };
  }

  const exported = {
    isReducedMotionActive, readPerfCaps, isPerformanceEcoMode, isEditableTarget,
    createLivingStageController, wrapStageBridgeForZeroBlur,
  };
  G.__agPrismWpLivingStage = exported;
  if (typeof window !== 'undefined') window.__agPrismWpLivingStage = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
