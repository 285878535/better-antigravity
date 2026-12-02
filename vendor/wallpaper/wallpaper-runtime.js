// Obsidian Prism - Ch7 L1 Optical Curator Runtime Factory
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isFn = (v) => typeof v === 'function';
  const req = isFn(typeof require !== 'undefined' ? require : null) ? require : null;
  const pick = (k, rel, opt) => G[k] || (typeof window !== 'undefined' && window[k]) || (req ? (opt ? (() => { try { return req(rel); } catch { return null; } })() : req(rel)) : null);
  const colorMod = pick('__agPrismWpOpticsColor', './optics-color.js'), C = pick('__agPrismWpOpticsCss', './optics-css.js');
  const layoutMod = pick('__agPrismWpOpticsLayout', './optics-layout.js'), livingMod = pick('__agPrismWpLivingStage', './living-stage.js');
  const plaqueMod = pick('__agPrismWpHomePlaque', './home-plaque.js'), curatorMod = pick('__agPrismWpRuntimeCurator', './runtime-curator.js');
  const stageBridgeMod = pick('__agPrismWpStageBridge', './stage-bridge.js', true), domMod = pick('__agPrismWpRuntimeDom', './runtime-dom.js');
  const admireMod = pick('__agPrismWpAdmire', './wallpaper-admire.js', true);
  const getLiveSceneMod = () => pick('__agPrismWpLiveSceneStage', './live-scene-stage.js', true);
  if (req && !G.__agPrismWallpaperProcedural) { try { req('./wallpaper-procedural.js'); } catch {} }

  const { OPTICAL_PRESETS, clampNum } = colorMod, { markNoTrOwned } = C;
  const VARS_ID = C.WALLPAPER_VARS_STYLE_ID || 'ag-prism-wp-vars-css';
  const { createDefaultLayoutMetrics, getSplitChildDivs, measureLayoutMetrics, haveLayoutMetricsChanged } = layoutMod;
  const { isReducedMotionActive, isPerformanceEcoMode, isEditableTarget, createLivingStageController, wrapStageBridgeForZeroBlur } = livingMod;
  const { createHomePlaqueController } = plaqueMod, { releaseVideoElement, parseHotkeySpec, createCuratorHelpers } = curatorMod;
  const { createRuntimeDomHelpers } = domMod;
  const RE_STAGE = /^(?:melt|island|aperture)$/, RE_MOOD = /^(?:auto|editorial|focus|immersive)$/, RE_VIBE = /^(?:static|ambient|reactive)$/;
  const normDepth = (ds) => (typeof ds === 'boolean' ? (ds ? 'auto' : 'off') : (ds === 'off' ? 'off' : 'auto'));
  const specKey = (sp) => (sp.kind === 'builtin' ? `builtin:${sp.builtinId}` : sp.kind === 'live-scene' ? `live:${sp.liveScene?.workshopId || ''}:${sp.liveScene?.switchSeq || 0}:${sp.liveScene?.port || 0}:${sp.liveScene?.token || ''}` : (sp.mediaUrl || ''));
  const NOOP = () => {}, RET_FALSE = () => false, VIDEO_LOAD_TIMEOUT_MS = 6500;
  const NOOP_ADMIRE = Object.freeze({ setAdmire: RET_FALSE, onDocDblClick: NOOP, onDocPointerDown: NOOP, handleWindowBlur: NOOP, handleKeyDown: RET_FALSE, handleKeyUp: NOOP, cleanup: NOOP });

  function createWallpaperRuntime(opts = {}) {
    const { window: win, document: doc, bridge, normalizeWallpaperConfig, onNotify } = opts;
    const notify = () => { if (isFn(onNotify)) onNotify(); };
    const getProceduralMod = () => (win && win.__agPrismWallpaperProcedural) || G.__agPrismWallpaperProcedural || null;

    const rt = {
      state: opts.initialState || normalizeWallpaperConfig({ enabled: false }),
      destroyed: false,
      winBlurred: Boolean(opts.initialWinBlurred),
      rootEl: null, stageEl: null, ambientEl: null, dimEl: null, grainEl: null, adoptedSheet: null,
      appliedCssMode: '', appliedCssText: '', lastBrandSig: '', lastVarsEventSig: '',
      mediaEl: null, rawMirrorEl: null, fxCanvasEl: null, splitCurtainEl: null,
      mediaTag: '', activeSrc: '', activeObjectUrl: '', renderMode: 'idle', lastError: '',
      blobFallbackTriedKey: '', blobFallbackInFlight: false, blobFallbackToken: 0, explicitStageSlots: { dark: false },
      switchEpoch: 0, lastConfigMutSeq: -1, activeLiveEpoch: 0, activeLiveSwitchSeq: 0, liveDnaRetryLeft: 0,
      videoRetryCount: 0, videoRetryTimer: null, videoLoadTimer: null, videoResampleTimer: null, videoPausedByRule: false,
      htmlObserver: null, bodyObserver: null, auraObserver: null, dockObserver: null, resizeObserver: null,
      observedResizeNodes: new Set(), listenersBound: false, parallaxBound: false, lastLayoutChanged: true,
      pointerIdleTimer: null, layoutThrottleTimer: null, sceneFollowupTimer: null, postTransitionTimer: null, postTransitionIdleId: 0,
      parallaxRafId: 0, cssBatchRafId: 0, pendingParallax: null, currentParallaxScale: 1,
      lastHoleState: null, lastTelemetrySig: '',
      peekActive: false, admireActive: false, admireEnteredAt: 0, admireKeyDownAt: 0, admireKeyHeld: false, splitActive: false, splitPct: 50, varsCssText: '',
      paletteData: null, dnaData: null, focalPoint: { fx: 0.5, fy: 0.42 },
      smartComposition: null, polarityPressure: null, apcaDiagnostics: null, currentApcaLc: 0,
      currentContrast: 14.0, lowContrastWarning: false, activeRimRgb: [91, 137, 214],
      activeMediaKey: '', lastCuratedMediaKey: '', pendingCuratorResetKey: '', highlightRolloff: 0,
      procEngine: null, liveSceneCtl: null, dnaCanvas: null, dnaCtx: null, lastVpW: 0, lastVpH: 0,
      layoutMetrics: createDefaultLayoutMetrics(),
      brandApplied: false, savedInlineBrand: null,
      curator: null, dom: null, livingStage: null, homePlaque: null, stageBridge: null,
    };

    const isBrowserHoleActive = () => {
      const b = doc.body;
      return !!(b?.getAttribute && (b.getAttribute('data-has-browser-hole') === 'true' || b.getAttribute('data-has-drawer-browser-hole') === 'true'));
    };

    const isActiveSidecarIframe = () => {
      const ae = doc?.activeElement;
      if (!ae || String(ae.tagName || '').toUpperCase() !== 'IFRAME') return false;
      const tid = String(ae.getAttribute?.('data-testid') || '');
      return tid === 'sidecar-iframe' || tid.includes('sidecar-iframe') || /^plugin:\/\//i.test(String(ae.src || ae.getAttribute?.('src') || ''));
    };

    function shouldPauseDynamic() {
      if (rt.destroyed || !rt.state.enabled || isBrowserHoleActive() || doc.hidden === true || isReducedMotionActive(doc, win)) return true;
      const html = doc.documentElement, sidecar = isActiveSidecarIframe();
      if (html?.getAttribute) {
        if (html.getAttribute('data-ag-prism-mode') === 'chat') return true;
        if (html.getAttribute('data-ag-pp-open') === '1') {
          const pm = String(html.dataset?.agCsPerfMode || html.getAttribute('data-ag-cs-perf-mode') || '').trim().toLowerCase();
          if (pm === 'performance' || pm === 'eco') return true;
        }
        if (rt.state.pauseOnBlur !== false && !sidecar && html.getAttribute('data-ag-cs-win-blur') === '1') return true;
      }
      return !!(rt.state.pauseOnBlur !== false && !sidecar && rt.winBlurred);
    }

    const alive = () => !rt.destroyed && rt.state.enabled;
    const clearT = (k) => { if (rt[k]) { try { clearTimeout(rt[k]); } catch {} rt[k] = null; } };
    const clearPostIdle = () => { if (!rt.postTransitionIdleId) return; const id = rt.postTransitionIdleId; rt.postTransitionIdleId = 0; try { (win.cancelIdleCallback || (typeof cancelIdleCallback === 'function' ? cancelIdleCallback : null))?.(id); } catch {} };
    const isInThemeTransition = () => Boolean(doc.documentElement?.classList?.contains?.('no-transitions'));
    function schedulePostTransitionSync(delayMs = 400) {
      if (!alive()) return;
      clearPostIdle(); clearT('postTransitionTimer');
      rt.postTransitionTimer = setTimeout(() => {
        rt.postTransitionTimer = null;
        if (!alive()) return;
        const run = () => { if (alive()) { refreshLayout(); rt.dom.applyCssVars({ batch: true }); rt.curator.broadcastCuratorSync(true); } };
        const ric = win.requestIdleCallback || (typeof requestIdleCallback === 'function' ? requestIdleCallback : null);
        if (isFn(ric)) { clearPostIdle(); rt.postTransitionIdleId = ric(() => { rt.postTransitionIdleId = 0; run(); }, { timeout: 120 }); } else run();
      }, Number.isFinite(delayMs) ? delayMs : 400);
    }
    function syncSceneViewport() {
      if (rt.destroyed || !bridge?.isOnline?.()) return;
      const vw = Math.round(Number(win.innerWidth) || 0), vh = Math.round(Number(win.innerHeight) || 0);
      if (vw > 0 && vh > 0 && (vw !== rt.lastVpW || vh !== rt.lastVpH)) { rt.lastVpW = vw; rt.lastVpH = vh; void bridge.call?.('we-scene-viewport', { viewportWidth: vw, viewportHeight: vh })?.catch?.(() => {}); }
    }
    function refreshLayout() {
      const prev = rt.layoutMetrics, next = measureLayoutMetrics(doc, win, { resizeObserver: rt.resizeObserver, observedResizeNodes: rt.observedResizeNodes, enabled: rt.state.enabled, prevMetrics: prev });
      rt.layoutMetrics = next;
      rt.lastLayoutChanged = haveLayoutMetricsChanged ? haveLayoutMetricsChanged(prev, next) : (!prev || !next || prev.scene !== next.scene);
      rt.liveSceneCtl?.invalidateGeometry?.();
      return next;
    }
    function scheduleLayoutRefresh(delayMs, onlyIfChanged) {
      if (!alive() || rt.layoutThrottleTimer) return;
      const base = Number.isFinite(delayMs) ? delayMs : 64;
      rt.layoutThrottleTimer = setTimeout(() => { rt.layoutThrottleTimer = null; if (!alive()) return; refreshLayout(); if (!onlyIfChanged || rt.lastLayoutChanged) rt.dom.applyCssVars({ batch: true }); }, isInThemeTransition() ? Math.max(base, 400) : base);
    }
    function setPeek(active) {
      if (rt.destroyed) return false;
      const want = !!active && rt.state.enabled && !isBrowserHoleActive();
      if (rt.peekActive === want) return rt.peekActive;
      rt.peekActive = want;
      const h = doc.documentElement;
      if (h) want ? h.setAttribute(C.WALLPAPER_PEEK_ATTR, '1') : h.removeAttribute(C.WALLPAPER_PEEK_ATTR);
      rt.dom?.syncWpLiveAttr?.(); rt.livingStage?.syncMicaLoop?.(); notify(); return rt.peekActive;
    }
    const admireCtl = admireMod?.createAdmireController
      ? admireMod.createAdmireController({ win, doc, rt, alive, notify: () => { rt.livingStage?.syncMicaLoop?.(); notify(); }, isBrowserHoleActive, isEditableTarget, admireAttr: C.WALLPAPER_ADMIRE_ATTR || 'data-ag-wp-admire' })
      : NOOP_ADMIRE;
    const { setAdmire } = admireCtl;

    const helperCtx = { win, doc, bridge, rt, notify, getProceduralMod, isBrowserHoleActive, shouldPauseDynamic, refreshLayout, syncParallaxListener, styleId: C.WALLPAPER_STYLE_ID };
    const curator = createCuratorHelpers(helperCtx); rt.curator = curator;
    const syncCurator = (f) => (isInThemeTransition() ? (schedulePostTransitionSync(400), 0) : curator.broadcastCuratorSync(f));
    const sharedCtrl = { win, doc, markNoTrOwned, isBrowserHoleActive, isDestroyed: () => rt.destroyed, isEnabled: () => !!rt.state.enabled, getActiveSlot: curator.getActiveSlot, getLayoutMetrics: () => rt.layoutMetrics };
    const livingStage = createLivingStageController({
      ...sharedCtrl, shouldPauseDynamic, getThemeProfile: curator.getThemeProfile, getRootEl: () => rt.rootEl, getAmbientEl: () => rt.ambientEl,
      getMediaEl: () => rt.mediaEl, getMediaTag: () => rt.mediaTag, getRenderMode: () => rt.renderMode,
      getIsLivePaused: () => !!(rt.liveSceneCtl?.isPaused?.() || shouldPauseDynamic()), isLiveSceneWorkerMica: () => !!rt.liveSceneCtl?.isWorkerMode?.(),
      isPeekOrSplitActive: () => rt.peekActive || rt.splitActive, readAgentSignals: curator.readAgentSignals,
      onReapplyVars: () => dom.applyCssVars({ batch: true }), onCuratorSync: () => syncCurator(),
      onActChange: (act) => { rt.stageBridge?.setTheaterAct?.(act); },
      onCompletionRipple: (ms) => { rt.stageBridge?.triggerCompletionRipple?.(ms); rt.procEngine?.triggerRipple?.(ms); },
    });
    rt.livingStage = livingStage;
    const homePlaque = createHomePlaqueController({
      ...sharedCtrl, getStateRef: () => rt.state, getActiveSlotKey: curator.getActiveSlotKey, getThemeProfile: curator.getThemeProfile, getDnaData: () => rt.dnaData,
      onSelectSwatch: (i, p) => curator.selectSwatch(i, p), onSetPeek: setPeek,
      onDismissPersist: (sk) => { rt.stageBridge?.clearDepthSandwich?.(false, 'plaque-dismissed'); syncCurator(); notify(); if (bridge.isOnline()) void bridge.saveConfig({ slot: sk, advanced: { homePlaque: false } }).catch?.(() => {}); },
    });
    rt.homePlaque = homePlaque;
    if (stageBridgeMod?.createStageBridgeController) {
      const rawSb = stageBridgeMod.createStageBridgeController({
        ...sharedCtrl, shouldPauseDynamic, getStateRef: () => rt.state, getDnaData: () => rt.dnaData, getStageEl: () => rt.stageEl, getHomePlaque: () => rt.homePlaque,
        onMasterDnaReady: (imgEl) => { if (!alive()) return; curator.sampleSourceDna(imgEl); dom.applyCssVars({ batch: false }); dom.syncProceduralState(false); syncCurator(); notify(); },
        onDepthStateChanged: () => { if (alive()) syncCurator(); },
      });
      rt.stageBridge = wrapStageBridgeForZeroBlur ? wrapStageBridgeForZeroBlur(rawSb, { getStateRef: () => rt.state, getActiveSlot: curator.getActiveSlot }) : rawSb;
    }

    const dom = createRuntimeDomHelpers(helperCtx);
    rt.dom = dom;
    const isParallaxEligible = () => {
      if (!alive() || !rt.listenersBound || shouldPauseDynamic()) return false;
      const slot = curator.getActiveSlot();
      if (!slot || slot.vibe === 'static') return false;
      if (rt.liveSceneCtl || rt.mediaTag === 'LIVE_SCENE') return true;
      if (isPerformanceEcoMode(doc, win) || isReducedMotionActive(doc, win)) return false;
      const m = curator.detectHostThemeMeta().motion;
      if (m !== 'standard' && m !== 'ultra') return false;
      const pv = slot.advanced?.parallax ?? slot.parallax ?? rt.state.parallax;
      return !(pv !== undefined && Number(pv) <= 0);
    };
    function syncParallaxListener() {
      const want = isParallaxEligible();
      if (want === rt.parallaxBound) return want;
      rt.parallaxBound = want;
      try { if (want) doc.addEventListener?.('pointermove', onDocPointerMove, { passive: true }); else { doc.removeEventListener?.('pointermove', onDocPointerMove); dom.cancelParallaxRaf(); } } catch {}
      return want;
    }
    const syncPlayback = () => { dom.syncVideoPlayback(); rt.liveSceneCtl?.setPaused?.(shouldPauseDynamic()); rt.liveSceneCtl?.syncThrottle?.(); livingStage.syncMicaLoop?.(); syncParallaxListener(); };
    const pauseStage = () => { setPeek(false); admireCtl.handleWindowBlur?.(); livingStage.stopAmbilight(false); };
    const onVisibilityChange = () => { if (!rt.destroyed) { if (doc.hidden) pauseStage(); syncPlayback(); } };
    const onWindowBlur = () => { if (rt.destroyed) return; if (isActiveSidecarIframe()) { rt.winBlurred = false; admireCtl.handleWindowBlur?.(); } else { rt.winBlurred = true; pauseStage(); } syncPlayback(); };
    const onWindowFocus = () => { if (!rt.destroyed) { rt.winBlurred = false; syncPlayback(); scheduleLayoutRefresh(40); } };
    const onWindowResize = () => { if (alive()) { scheduleLayoutRefresh(48); rt.stageBridge?.resize?.(); dom.syncProceduralState(true); syncSceneViewport(); } };
    const onRouteChange = () => { if (alive()) scheduleLayoutRefresh(60); };
    const onWindowMessage = (ev) => { if (!rt.destroyed && ev?.data?.type === 'wallpaper-studio-ready') curator.broadcastCuratorSync(true); };
    const onPerfOrRmChange = () => { if (alive()) { dom.applyCssVars({ batch: true }); syncPlayback(); } };
    const onThemeSwitch = () => { if (alive()) { dom.cancelCssBatchRaf?.(); dom.applyCssVars({ batch: false, forceSync: true }); dom.syncProceduralState(false); if (isInThemeTransition()) schedulePostTransitionSync(400); } };
    const onDocDblClick = admireCtl.onDocDblClick;
    const onDocPointerDown = () => {
      if (rt.destroyed) return;
      admireCtl.onDocPointerDown(); if (rt.winBlurred) { rt.winBlurred = false; syncPlayback(); }
      if (!rt.state.enabled) return;
      scheduleLayoutRefresh(90, true); clearT('sceneFollowupTimer');
      rt.sceneFollowupTimer = setTimeout(() => { rt.sceneFollowupTimer = null; if (alive()) { refreshLayout(); if (rt.lastLayoutChanged) dom.applyCssVars(); } }, 280);
    };
    const flushParallaxFrame = () => {
      rt.parallaxRafId = 0;
      const next = rt.pendingParallax; rt.pendingParallax = null;
      if (!alive() || shouldPauseDynamic() || !next) return;
      const meta = curator.detectHostThemeMeta(), slot = curator.getActiveSlot();
      if (slot.vibe === 'static' || meta.motion === 'off' || meta.motion === 'subtle' || isPerformanceEcoMode(doc, win) || isReducedMotionActive(doc, win)) { dom.resetStageTransform(); return; }
      if (rt.stageEl?.style) rt.stageEl.style.transform = `translate3d(${next.px}px,${next.py}px,0) scale(${next.scale})`;
      if (rt.mediaTag !== 'VIDEO') { rt.procEngine?.setPointer?.(next.nx, next.ny); rt.stageBridge?.setPointer?.(next.nx, next.ny); }
    };
    const onDocPointerMove = (ev) => {
      if (!alive() || shouldPauseDynamic()) return;
      const slot = curator.getActiveSlot();
      if (!slot || slot.vibe === 'static') return;
      rt.liveSceneCtl?.forwardPointer?.(ev?.clientX, ev?.clientY);
      const meta = curator.detectHostThemeMeta();
      if (meta.motion === 'off' || meta.motion === 'subtle' || isPerformanceEcoMode(doc, win)) return;
      const vw = Math.max(1, Number(win.innerWidth) || 1280), vh = Math.max(1, Number(win.innerHeight) || 720);
      const nx = clampNum((Number(ev?.clientX) / vw) * 2 - 1, -1, 1, 0), ny = clampNum((Number(ev?.clientY) / vh) * 2 - 1, -1, 1, 0);
      const maxS = meta.motion === 'ultra' ? 6 : 4.5;
      rt.pendingParallax = { px: (-nx * maxS).toFixed(2), py: (-ny * maxS).toFixed(2), scale: rt.currentParallaxScale || 1.022, nx, ny };
      if (!rt.parallaxRafId) { const raf = win.requestAnimationFrame || (isFn(typeof requestAnimationFrame !== 'undefined' ? requestAnimationFrame : null) ? requestAnimationFrame : null); if (isFn(raf)) rt.parallaxRafId = raf(flushParallaxFrame); else flushParallaxFrame(); }
      clearT('pointerIdleTimer'); rt.pointerIdleTimer = setTimeout(() => { rt.pointerIdleTimer = null; }, 1200);
    };
    const onKeyDown = (ev) => {
      if (!alive() || !ev) return;
      const key = String(ev.key || '').toLowerCase();
      if (admireCtl.handleKeyDown(ev, key) || isEditableTarget(doc.activeElement) || isEditableTarget(ev.target)) return;
      const hk = parseHotkeySpec(rt.state.peekHotkey);
      if (Boolean(ev.altKey) === hk.alt && Boolean(ev.shiftKey) === hk.shift && Boolean(ev.ctrlKey) === hk.ctrl && Boolean(ev.metaKey) === hk.meta && key === hk.key && !rt.peekActive) setPeek(true);
    };
    const onKeyUp = (ev) => {
      if (rt.destroyed || !ev) return;
      const key = String(ev.key || '').toLowerCase();
      admireCtl.handleKeyUp(key);
      if (rt.peekActive) { const hk = parseHotkeySpec(rt.state.peekHotkey); if (key === hk.key || key === 'alt' || key === 'shift' || key === 'control' || key === 'meta') setPeek(false); }
      if (rt.state.enabled && (ev.ctrlKey || ev.metaKey || ev.altKey)) scheduleLayoutRefresh(120);
    };
    const DOC_EVENTS = [['visibilitychange', onVisibilityChange], ['pointerdown', onDocPointerDown, { passive: true }], ['dblclick', onDocDblClick], ['keydown', onKeyDown], ['keyup', onKeyUp]];
    const WIN_EVENTS = [['blur', onWindowBlur], ['focus', onWindowFocus], ['resize', onWindowResize, { passive: true }], ['popstate', onRouteChange], ['hashchange', onRouteChange], ['message', onWindowMessage], ['ag-prism-theme-switch', onThemeSwitch], ['ag-prism-rm-change', onPerfOrRmChange], ['ag-prism-perf-mode-change', onPerfOrRmChange]];
    const toggleAllEv = (m) => {
      try { for (const [ev, fn, opt] of DOC_EVENTS) doc[m]?.(ev, fn, opt); } catch {}
      try { for (const [ev, fn, opt] of WIN_EVENTS) win[m]?.(ev, fn, opt); } catch {}
    };

    function bindObserversAndListeners() {
      if (rt.destroyed || rt.listenersBound) return;
      rt.listenersBound = true;
      toggleAllEv('addEventListener');
      syncParallaxListener();
      const RO = win.ResizeObserver || (typeof ResizeObserver === 'function' ? ResizeObserver : null);
      if (isFn(RO)) {
        try {
          rt.resizeObserver = new RO(() => { if (alive()) scheduleLayoutRefresh(64, true); });
          rt.observedResizeNodes.clear();
          const aS = getSplitChildDivs(doc, 'aux-pane-split'), sS = getSplitChildDivs(doc, 'sidebar-split');
          for (const n of [doc.body, aS.first, aS.last, sS.first].filter(Boolean)) { rt.resizeObserver.observe(n); rt.observedResizeNodes.add(n); }
        } catch { rt.resizeObserver = null; }
      }
      const MO = win.MutationObserver || (typeof MutationObserver === 'function' ? MutationObserver : null);
      if (!isFn(MO)) return;
      const obs = (el, attrs, fn) => { if (!el) return null; const m = new MO(fn); try { m.observe(el, { attributes: true, attributeFilter: attrs }); } catch {} return m; };
      const htmlEl = doc.documentElement, CS = 'data-ag-cs-';
      const H_ATTRS = 'win-blur prism-mode motion palette accent pp-open sidebar-collapsed perf-mode ignore-rm lang stream-active'.split(' ').map((k) => (k === 'prism-mode' || k === 'pp-open' ? `data-ag-${k}` : CS + k));
      rt.htmlObserver = obs(htmlEl, H_ATTRS, (recs) => {
        if (rt.destroyed) return;
        let pal = 0, lp = 0;
        for (let i = 0; i < recs.length; i++) {
          const a = recs[i]?.attributeName || '';
          if (a === `${CS}win-blur`) { rt.winBlurred = htmlEl.getAttribute(`${CS}win-blur`) === '1' && !isActiveSidecarIframe(); if (rt.winBlurred) { setPeek(false); admireCtl.handleWindowBlur?.(); } }
          else if (a === `${CS}palette` || a === `${CS}accent`) pal = 1;
          else if (a === 'data-ag-prism-mode' || a === `${CS}sidebar-collapsed` || a === `${CS}lang` || a === `${CS}perf-mode` || a === `${CS}ignore-rm`) lp = 1;
        }
        if ((pal || lp) && rt.state.enabled) {
          if (isInThemeTransition()) { dom.applyCssVars({ batch: false }); schedulePostTransitionSync(400); }
          else { if (lp) refreshLayout(); dom.applyCssVars(); if (pal) dom.syncProceduralState(false); }
        }
        syncPlayback();
      });
      const syncDockObserver = () => {
        if (!rt.dockObserver && !rt.destroyed) rt.dockObserver = obs(doc.querySelector?.('[data-testid="ag-prism-dock-host"]'), ['data-dock-open'], () => { if (alive()) { dom.syncDockOpenAttr?.(); dom.applyCssVars({ batch: true }); rt.liveSceneCtl?.invalidateGeometry?.(); } });
      };
      rt.bodyObserver = obs(doc.body, ['data-has-browser-hole', 'data-has-drawer-browser-hole'], () => { if (!rt.destroyed) { syncDockObserver(); dom.syncHoleAvoidance(); syncPlayback(); } });
      syncDockObserver();
      try { rt.auraObserver = obs(doc.querySelector?.('[data-aura-phase]'), ['data-aura-phase'], () => { if (alive()) { livingStage.syncAgentBreathing(shouldPauseDynamic() ? null : curator.readAgentSignals()); dom.syncProceduralState(false); } }); } catch {}
    }

    function unbindObserversAndListeners() {
      dom.cancelParallaxRaf(); dom.cancelCssBatchRaf?.(); livingStage.teardownAll(false); clearPostIdle();
      for (const k of 'pointerIdle layoutThrottle sceneFollowup postTransition'.split(' ')) clearT(`${k}Timer`);
      admireCtl.cleanup();
      for (const o of [rt.htmlObserver, rt.bodyObserver, rt.auraObserver, rt.dockObserver, rt.resizeObserver]) try { o?.disconnect?.(); } catch {}
      rt.htmlObserver = rt.bodyObserver = rt.auraObserver = rt.dockObserver = rt.resizeObserver = null;
      rt.observedResizeNodes.clear();
      if (rt.parallaxBound) { rt.parallaxBound = false; try { doc.removeEventListener?.('pointermove', onDocPointerMove); } catch {} }
      if (rt.listenersBound) { rt.listenersBound = false; toggleAllEv('removeEventListener'); }
    }

    function renderMedia() {
      if (rt.destroyed) return;
      const teardownIdle = (err) => {
        rt.blobFallbackInFlight = false; rt.blobFallbackTriedKey = '';
        unbindObserversAndListeners(); dom.unmountRootLayer(true);
        rt.renderMode = 'idle'; if (err !== undefined) rt.lastError = err;
        curator.broadcastCuratorSync(); notify();
      };
      if (!rt.state.enabled) return teardownIdle('');
      const spec = curator.resolveActiveMediaSpec();
      if (spec.kind === 'none') return teardownIdle(rt.state.mediaError || undefined);

      dom.ensureStyleTag();
      bindObserversAndListeners();
      const layer = dom.ensureRootLayer();
      if (!layer || !rt.stageEl) return;

      if (doc.documentElement) doc.documentElement.setAttribute(C.WALLPAPER_HTML_ATTR, 'on');
      const inTransition = isInThemeTransition();
      if (!inTransition) refreshLayout();

      const ls = spec.liveScene, wantTag = spec.kind === 'builtin' ? 'CANVAS' : spec.kind === 'live-scene' ? 'LIVE_SCENE' : spec.mediaType === 'video' ? 'VIDEO' : 'IMG';
      const targetKey = specKey(spec);
      const blobKey = `${rt.state.rev}:${spec.slotKey}:${targetKey}`;
      const nextUsesStageWebgl = wantTag === 'IMG' || (wantTag === 'CANVAS' && spec.builtinId === 'daylight-blinds');
      const needRebuild =
        !rt.mediaEl || rt.mediaTag !== wantTag ||
        (wantTag === 'CANVAS' && (rt.activeSrc !== targetKey || rt.renderMode === 'fallback-builtin')) ||
        (wantTag !== 'CANVAS' && rt.renderMode !== 'blob-fallback' && rt.activeSrc !== targetKey) ||
        (wantTag === 'IMG' && rt.renderMode === 'blob-fallback' && blobKey !== rt.blobFallbackTriedKey && targetKey && targetKey !== rt.activeSrc);

      const mountStageNode = (node, first) => {
        if (first && rt.stageEl.firstChild && isFn(rt.stageEl.insertBefore)) rt.stageEl.insertBefore(node, rt.stageEl.firstChild);
        else rt.stageEl.appendChild(node);
      };
      const mkMedia = (tag, attrs) => {
        const el = markNoTrOwned(doc.createElement(tag));
        el.className = 'ag-prism-wp-media'; el.setAttribute('aria-hidden', 'true');
        for (const [k, v] of attrs) el.setAttribute(k, v);
        return el;
      };

      const hotLive = needRebuild && wantTag === 'LIVE_SCENE' && rt.mediaTag === 'LIVE_SCENE' && rt.liveSceneCtl && !rt.liveSceneCtl.isDestroyed?.() && rt.liveSceneCtl.matchesConnection?.(ls);
      if (hotLive) {
        rt.switchEpoch += 1; rt.activeLiveEpoch = rt.switchEpoch; rt.activeLiveSwitchSeq = Number(ls?.switchSeq) || 0;
        rt.dnaData = rt.paletteData = null; rt.activeSrc = targetKey; rt.liveDnaRetryLeft = 0;
        rt.liveSceneCtl.beginHotSwitch(spec.previewUrl || '', ls?.switchSeq, ls?.workshopId);
      } else if (needRebuild) {
        if (rt.activeSrc && rt.activeSrc !== targetKey) rt.dnaData = rt.paletteData = null;
        dom.unmountMediaNode({ preserveWebgl: nextUsesStageWebgl });
        const ep = rt.switchEpoch;
        rt.blobFallbackInFlight = false;
        if (blobKey !== rt.blobFallbackTriedKey) rt.blobFallbackTriedKey = '';
        const isCur = (el) => alive() && el === rt.mediaEl && ep === rt.switchEpoch;
        const syncD = () => { if (isInThemeTransition()) schedulePostTransitionSync(400); else curator.broadcastCuratorSync(); notify(); };

        if (wantTag === 'CANVAS') {
          const cv = mkMedia('canvas', []); mountStageNode(cv, true);
          rt.mediaEl = cv; rt.mediaTag = 'CANVAS'; rt.activeSrc = targetKey; rt.renderMode = 'builtin'; rt.lastError = '';
          if (!(spec.builtinId === 'daylight-blinds' && rt.stageBridge?.attachDaylightBlindsMaster?.(() => { if (isCur(cv)) dom.attachFxAndProcedural(cv); }))) dom.attachFxAndProcedural(cv);
        } else if (wantTag === 'LIVE_SCENE') {
          syncSceneViewport(); rt.activeLiveEpoch = ep; rt.activeLiveSwitchSeq = Number(ls?.switchSeq) || 0; rt.liveDnaRetryLeft = 0;
          const isLC = () => alive() && rt.liveSceneCtl === ctl && rt.activeLiveEpoch === rt.switchEpoch;
          const applyLiveDna = (cv, dm) => {
            const dna = curator.sampleSourceDna(cv || rt.mediaEl, dm);
            rt.liveDnaRetryLeft = (!dna || dna.pixelCount < 4 || dna.meanLuma < 0.015) ? 1 : 0;
            dom.applyCssVars(); livingStage.syncMicaLoop?.(); syncD();
          };
          const ctl = getLiveSceneMod()?.createLiveSceneController?.({
            window: win, document: doc, stageEl: rt.stageEl, previewUrl: spec.previewUrl || '', liveScene: ls,
            onFirstFrame: (cv, fSeq, dm) => { if (isLC() && (!cv || cv === rt.mediaEl) && (fSeq === undefined || fSeq >= rt.activeLiveSwitchSeq)) applyLiveDna(cv, { rgba: dm?.rgba, width: dm?.width, height: dm?.height, forceResample: true }); },
            onMicaPixels: (rgba, w, h) => {
              if (!alive() || rt.liveSceneCtl !== ctl) return;
              livingStage.applyExternalMicaPixels?.(rgba, w, h);
              if (isLC() && (rt.liveDnaRetryLeft > 0 || !rt.dnaData || rt.dnaData.pixelCount < 4) && rgba?.length >= 16) {
                rt.liveDnaRetryLeft = 0; curator.sampleSourceDna(rt.mediaEl, { rgba, width: w, height: h, forceResample: true }); dom.applyCssVars(); syncD();
              }
            },
            onCanvasSwap: (cv) => { if (rt.liveSceneCtl === ctl) { rt.mediaEl = cv; if (alive()) livingStage.syncMicaLoop?.(); } },
            onError: (e) => { if (alive() && rt.liveSceneCtl === ctl) rt.lastError = e?.code || 'live-scene-error'; },
          }) || null;
          rt.liveSceneCtl = ctl; rt.mediaEl = ctl?.canvas || null; rt.mediaTag = 'LIVE_SCENE'; rt.activeSrc = targetKey; rt.renderMode = 'live-wgc'; rt.lastError = '';
          dom.releaseFxCanvas();
        } else if (wantTag === 'VIDEO') {
          const el = mkMedia('video', [['draggable', 'false'], ['muted', ''], ['loop', ''], ['playsinline', ''], ['preload', 'metadata'], ['tabindex', '-1'], ['crossorigin', 'anonymous']]);
          const lkM = () => { try { el.muted = true; el.defaultMuted = true; el.volume = 0; } catch {} };
          lkM(); el.loop = el.playsInline = true;
          el.addEventListener('volumechange', () => { if (!el.muted || el.volume !== 0) lkM(); });
          const onVF = () => {
            if (!isCur(el)) return;
            dom.clearVideoTimers();
            if (rt.videoRetryCount < 1) { rt.videoRetryCount += 1; rt.videoRetryTimer = setTimeout(() => { if (isCur(el)) try { el.src = targetKey; el.load?.(); dom.syncVideoPlayback(); } catch { dom.activateBuiltinFallback('video-stream-blocked'); } }, 240); return; }
            dom.activateBuiltinFallback('video-stream-blocked');
          };
          let rsmp = false;
          const doRs = () => { if (rsmp || !isCur(el)) return; rsmp = true; curator.sampleSourceDna(el); dom.applyCssVars(); livingStage.syncAmbilightLoop(); dom.syncProceduralState(false); syncD(); };
          const stopAmb = () => { if (!rt.destroyed && el === rt.mediaEl) livingStage.stopAmbilight(false); };
          el.addEventListener('loadeddata', () => {
            if (!isCur(el)) return;
            dom.clearVideoTimers(); rt.videoRetryCount = 0;
            const p = curator.sampleSourceDna(el);
            if (p && p.meanLuma < 0.015) { rsmp = false; rt.videoResampleTimer = setTimeout(doRs, 820); } else rsmp = true;
            dom.applyCssVars(); livingStage.syncAmbilightLoop(); dom.syncProceduralState(false); syncD();
          });
          el.addEventListener('play', () => { if (isCur(el)) livingStage.syncAmbilightLoop(); });
          el.addEventListener('pause', stopAmb); el.addEventListener('ended', stopAmb);
          el.addEventListener('timeupdate', () => { if (!rsmp && isCur(el) && Number(el.currentTime) >= 0.8) { clearT('videoResampleTimer'); doRs(); } });
          el.addEventListener('error', onVF);
          el.src = targetKey; mountStageNode(el, false);
          rt.mediaEl = el; rt.mediaTag = 'VIDEO'; rt.activeSrc = targetKey; rt.renderMode = 'http'; rt.lastError = '';
          dom.releaseFxCanvas();
          if (typeof el.readyState === 'number') rt.videoLoadTimer = setTimeout(() => { if (isCur(el) && el.readyState < 2 && !shouldPauseDynamic()) onVF(); }, VIDEO_LOAD_TIMEOUT_MS);
        } else {
          const el = mkMedia('img', [['draggable', 'false'], ['alt', ''], ['decoding', 'async'], ['crossorigin', 'anonymous']]);
          const curRev = rt.state.rev;
          el.addEventListener('load', () => { if (isCur(el)) { curator.sampleSourceDna(el); dom.applyCssVars(); rt.stageBridge?.attachStaticImage?.(el, spec); dom.syncProceduralState(false); syncD(); } });
          el.addEventListener('error', () => {
            if (!isCur(el)) return;
            if (rt.activeObjectUrl && el.src === rt.activeObjectUrl) { rt.renderMode = 'error'; rt.lastError = 'image-decode-failed'; notify(); return; }
            void dom.tryImageBlobFallback(el, curRev, blobKey, ep);
          });
          el.src = targetKey; mountStageNode(el, true);
          rt.mediaEl = el; rt.mediaTag = 'IMG'; rt.activeSrc = targetKey; rt.renderMode = 'http'; rt.lastError = '';
          dom.releaseFxCanvas();
        }
      } else dom.syncProceduralState(false);
      dom.applyCssVars({ batch: false, forceSync: true });

      if (rt.splitActive) dom.ensureSplitCurtain();
      dom.syncHoleAvoidance(); syncPlayback();
      if (inTransition) schedulePostTransitionSync(400); else curator.broadcastCuratorSync();
      notify();
    }

    function applyConfig(nextCfg) {
      if (rt.destroyed || !nextCfg || typeof nextCfg !== 'object') return curator.getState();
      const rawSeq = nextCfg.configMutSeq;
      if (rawSeq !== undefined && rawSeq !== null && rawSeq !== '') {
        const seq = Number(rawSeq);
        if (Number.isFinite(seq)) { if (seq < rt.lastConfigMutSeq) return curator.getState(); rt.lastConfigMutSeq = seq; }
      }
      if (bridge.isOnline() && rt.lastError === 'bridge-offline') rt.lastError = '';
      const prevRev = rt.state.rev, prevUrl = rt.state.mediaUrl, sKey = (rev, sp) => `${rev}:${sp.slotKey}:${specKey(sp)}`;
      const prevBlobKey = sKey(prevRev, curator.resolveActiveMediaSpec()), prevMediaKey = curator.getCurrentMediaKey(), prevRecipes = rt.state.mediaRecipes;
      if (RE_STAGE.test(String(nextCfg.slots?.dark?.stage || ''))) rt.explicitStageSlots.dark = true;
      rt.state = normalizeWallpaperConfig(nextCfg, rt.state);
      curator.reconcileRecipesOnConfig(nextCfg, prevMediaKey, prevRecipes);
      const nextBlobKey = sKey(rt.state.rev, curator.resolveActiveMediaSpec());
      if (rt.state.rev !== prevRev || rt.state.mediaUrl !== prevUrl || nextBlobKey !== prevBlobKey) {
        rt.blobFallbackTriedKey = '';
        if (rt.renderMode === 'blob-fallback') { dom.revokeActiveObjectUrl(); rt.renderMode = 'idle'; }
      }
      renderMedia();
      return curator.getState();
    }
    function previewVisualVars(patch = {}) {
      if (rt.destroyed || !patch || typeof patch !== 'object') return;
      const slot = curator.getActiveSlot(); let touched = false;
      const op = patch.exposure ?? patch.opacity;
      if (op !== undefined) { slot.exposure = rt.state.opacity = clampNum(op, 0.05, 0.95, patch.exposure !== undefined ? slot.exposure : rt.state.opacity); touched = true; }
      if (patch.blurPx !== undefined) { slot.blurPx = rt.state.blurPx = clampNum(patch.blurPx, 0, 24, rt.state.blurPx); touched = true; }
      if (patch.dimOverlay !== undefined) slot.dimOverlay = rt.state.dimOverlay = clampNum(patch.dimOverlay, 0, 0.85, rt.state.dimOverlay);
      if ('convOverlay' in patch) { rt.state.convOverlay = patch.convOverlay === null || patch.convOverlay === '' ? null : clampNum(patch.convOverlay, 0, 1, rt.state.convOverlay); touched = true; }
      if (patch.fit === 'cover' || patch.fit === 'contain') slot.fit = rt.state.fit = patch.fit;
      if (RE_STAGE.test(String(patch.stage || ''))) { slot.stage = patch.stage; rt.explicitStageSlots.dark = true; touched = true; }
      if (RE_MOOD.test(String(patch.directorMood || ''))) { slot.directorMood = patch.directorMood; touched = true; }
      if (/^(?:focus|balanced|airy|custom)$/.test(String(patch.preset || ''))) slot.preset = patch.preset;
      if (RE_VIBE.test(String(patch.vibe || ''))) slot.vibe = patch.vibe;
      if (patch.advanced && typeof patch.advanced === 'object') {
        const adv = { ...slot.advanced, ...patch.advanced }, ds = patch.advanced.depthSandwich;
        if (ds !== undefined) { adv.depthSandwich = normDepth(ds); touched = true; }
        slot.advanced = adv;
        if (patch.advanced.homePlaque === true) homePlaque.resetDismissed();
        if (patch.advanced.focalMode !== undefined || patch.advanced.selectedSwatchIndex !== undefined) touched = true;
      }
      if (touched) { rt.lastCuratedMediaKey = curator.getCurrentMediaKey(); rt.pendingCuratorResetKey = ''; }
      if (rt.state.enabled) { refreshLayout(); dom.applyCssVars({ forceSync: true }); livingStage.syncAmbilightLoop(); syncParallaxListener(); dom.syncProceduralState(false); curator.broadcastCuratorSync(); }
    }

    function handleCommand(cmd, openHudFn) {
      if (rt.destroyed || !cmd || typeof cmd !== 'object') return { ok: false };
      const c = String(cmd.command || cmd.action || ''), pv = previewVisualVars;
      if (c === 'toggle-hud' || c === 'open-hud' || c === 'close-hud') return openHudFn?.(c === 'open-hud' ? true : c === 'close-hud' ? false : undefined), { ok: true };
      if (c === 'set-peek') return { ok: true, active: setPeek(!!cmd.active) };
      if (c === 'set-admire' || c === 'toggle-admire') return { ok: true, active: setAdmire(c === 'set-admire' ? !!cmd.active : !rt.admireActive) };
      if (c === 'toggle-split' || c === 'set-split') return { ok: true, active: dom.setSplit(c === 'set-split' ? !!cmd.active : !rt.splitActive, cmd.pct) };
      if (c === 'sync-config' && cmd.config) return applyConfig(cmd.config), { ok: true };
      if (c === 'set-stage' && RE_STAGE.test(String(cmd.stage || ''))) return pv({ stage: cmd.stage, ...(cmd.resetBlur ? { blurPx: 0 } : {}) }), { ok: true, stage: cmd.stage };
      if (c === 'set-director-mood' && RE_MOOD.test(String(cmd.directorMood || ''))) return pv({ directorMood: cmd.directorMood }), { ok: true, directorMood: cmd.directorMood };
      if (c === 'set-depth-sandwich') { const mode = normDepth(cmd.depthSandwich); return pv({ advanced: { depthSandwich: mode } }), { ok: true, depthSandwich: mode }; }
      if (c === 'trigger-ripple') return { ok: !!livingStage.triggerCompletionRipple?.(cmd.durationMs) };
      if (c === 'apply-preset' && OPTICAL_PRESETS[cmd.preset]) { const p = OPTICAL_PRESETS[cmd.preset]; return pv({ preset: cmd.preset, exposure: p.exposure, blurPx: p.blurPx, dimOverlay: p.dimOverlay, advanced: { zonalReadingMask: p.zonalReadingMask, zonalSidebarTrans: p.zonalSidebarTrans } }), { ok: true }; }
      if (c === 'set-vibe' && RE_VIBE.test(String(cmd.vibe || ''))) return pv({ vibe: cmd.vibe }), { ok: true };
      if (c === 'select-swatch') return { ok: true, index: curator.selectSwatch(cmd.index, !!cmd.persist), curator: curator.buildCuratorSnapshot() };
      if (c === 'reset-curator') return curator.resetCurator(!!cmd.persist);
      return { ok: false, code: 'unknown-command' };
    }

    function destroy() {
      if (rt.destroyed) return;
      rt.destroyed = true; unbindObserversAndListeners(); rt.stageBridge?.teardownAll?.();
      dom.unmountRootLayer(true); livingStage.teardownAll(true);
      for (const id of 'SPLIT PULSE PLAQUE FG_CANVAS HITL_RIM RIPPLE_RING STYLE'.split(' ').map((k) => C[`WALLPAPER_${k}_ID`]).concat(VARS_ID, 'ag-prism-wallpaper-ui-css', 'ag-prism-wp-hud-css')) if (id) try { doc.getElementById?.(id)?.remove?.(); } catch {}
      curator.disposeDnaCanvas();
    }

    syncSceneViewport();
    return {
      applyConfig, previewVisualVars, syncHoleAvoidance: dom.syncHoleAvoidance, syncVideoPlayback: syncPlayback,
      shouldPauseVideo: () => (curator.resolveActiveMediaSpec().mediaType !== 'video' && rt.state.mediaType !== 'video' ? true : shouldPauseDynamic()),
      setPeek, setAdmire, setSplit: dom.setSplit, handleCommand,
      attachProceduralEngine(mod) { if (!rt.destroyed && mod) { try { win.__agPrismWallpaperProcedural = G.__agPrismWallpaperProcedural = mod; } catch {} if (rt.state.enabled && rt.rootEl && rt.mediaTag === 'CANVAS') dom.attachFxAndProcedural(rt.mediaEl); } },
      setLastError(err) { rt.lastError = err || ''; }, getLastError: () => rt.lastError,
      getEnvironmentTone: curator.getEnvironmentTone, getState: curator.getState, getDebugState: curator.getDebugState, destroy,
    };
  }

  G.__agPrismWallpaperRuntimeFactory = createWallpaperRuntime;
  if (typeof window !== 'undefined') window.__agPrismWallpaperRuntimeFactory = createWallpaperRuntime;
  const exCli = (typeof window !== 'undefined' && window.__agPrismWallpaper) || G.__agPrismWallpaper;
  if (exCli && isFn(exCli.attachRuntimeModules)) try { exCli.attachRuntimeModules(createWallpaperRuntime); } catch {}
  if (typeof module === 'object' && module.exports) module.exports = { createWallpaperRuntime, releaseVideoElement };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
