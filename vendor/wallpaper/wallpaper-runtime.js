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
  const { createDefaultLayoutMetrics, getSplitChildDivs, measureLayoutMetrics } = layoutMod;
  const haveLayoutMetricsChanged = isFn(layoutMod.haveLayoutMetricsChanged)
    ? layoutMod.haveLayoutMetricsChanged
    : (a, b) => !a || !b || a.scene !== b.scene || a.narrow !== b.narrow || a.apT !== b.apT || a.plaqueLeft !== b.plaqueLeft;
  const { isReducedMotionActive, isPerformanceEcoMode, isEditableTarget, createLivingStageController, wrapStageBridgeForZeroBlur } = livingMod;
  const { createHomePlaqueController } = plaqueMod, { releaseVideoElement, parseHotkeySpec, createCuratorHelpers } = curatorMod;
  const { createRuntimeDomHelpers } = domMod;
  const RE_STAGE = /^(?:melt|island|aperture)$/, RE_MOOD = /^(?:auto|editorial|focus|immersive)$/, RE_VIBE = /^(?:static|ambient|reactive)$/;
  const normDepth = (ds) => (typeof ds === 'boolean' ? (ds ? 'auto' : 'off') : (ds === 'off' ? 'off' : 'auto'));
  const specKey = (sp) => (sp.kind === 'builtin' ? `builtin:${sp.builtinId}` : sp.kind === 'live-scene' ? `live:${sp.liveScene?.workshopId || ''}:${sp.liveScene?.switchSeq || 0}:${sp.liveScene?.port || 0}:${sp.liveScene?.token || ''}` : (sp.mediaUrl || ''));
  const NOOP = () => {}, RET_FALSE = () => false;
  const VIDEO_LOAD_TIMEOUT_MS = 6500;
  const NOOP_ADMIRE = Object.freeze({
    setAdmire: RET_FALSE, onDocDblClick: NOOP, onDocPointerDown: NOOP, handleWindowBlur: NOOP, handleKeyDown: RET_FALSE, handleKeyUp: NOOP, cleanup: NOOP,
  });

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
      blobFallbackTriedKey: '', blobFallbackInFlight: false, explicitStageSlots: { dark: false, light: false },
      videoRetryCount: 0, videoRetryTimer: null, videoLoadTimer: null, videoResampleTimer: null, videoPausedByRule: false,
      htmlObserver: null, bodyObserver: null, auraObserver: null, dockObserver: null, resizeObserver: null,
      observedResizeNodes: new Set(), listenersBound: false, parallaxBound: false, lastLayoutChanged: true,
      pointerIdleTimer: null, layoutThrottleTimer: null, sceneFollowupTimer: null, postTransitionTimer: null,
      parallaxRafId: 0, cssBatchRafId: 0, pendingParallax: null, currentParallaxScale: 1,
      lastHoleState: null, lastTelemetrySig: '', lastThemeSwitchTheme: '', lastThemeSwitchAt: 0,
      peekActive: false, admireActive: false, admireEnteredAt: 0, admireKeyDownAt: 0, admireKeyHeld: false, splitActive: false, splitPct: 50, varsCssText: '',
      paletteData: null, dnaData: null, focalPoint: { fx: 0.5, fy: 0.42 },
      smartComposition: null, polarityPressure: null, apcaDiagnostics: null, currentApcaLc: 0,
      currentContrast: 14.0, lowContrastWarning: false, activeRimRgb: [91, 137, 214],
      activeMediaKey: '', lastCuratedMediaKey: '', pendingCuratorResetKey: '', highlightRolloff: 0,
      procEngine: null, liveSceneCtl: null, dnaCanvas: null, dnaCtx: null,
      layoutMetrics: createDefaultLayoutMetrics(),
      brandApplied: false, savedInlineBrand: null,
      curator: null, dom: null, livingStage: null, homePlaque: null, stageBridge: null,
    };

    const isBrowserHoleActive = () => {
      const b = doc.body;
      return Boolean(b?.getAttribute && (b.getAttribute('data-has-browser-hole') === 'true' || b.getAttribute('data-has-drawer-browser-hole') === 'true'));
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
      return Boolean(rt.state.pauseOnBlur !== false && !sidecar && rt.winBlurred);
    }

    const alive = () => !rt.destroyed && rt.state.enabled;
    const clearT = (k) => { if (rt[k]) { try { clearTimeout(rt[k]); } catch {} rt[k] = null; } };
    const isInThemeTransition = () => Boolean(doc.documentElement?.classList?.contains?.('no-transitions'));

    function schedulePostTransitionSync(delayMs = 400) {
      if (!alive()) return;
      clearT('postTransitionTimer');
      rt.postTransitionTimer = setTimeout(() => {
        rt.postTransitionTimer = null;
        if (!alive()) return;
        const run = () => { if (!alive()) return; refreshLayout(); rt.dom.applyCssVars({ batch: true }); rt.curator.broadcastCuratorSync(); };
        if (isFn(win.requestIdleCallback)) win.requestIdleCallback(run, { timeout: 120 });
        else run();
      }, Number.isFinite(delayMs) ? delayMs : 400);
    }

    function refreshLayout() {
      const prev = rt.layoutMetrics;
      const next = measureLayoutMetrics(doc, win, {
        resizeObserver: rt.resizeObserver, observedResizeNodes: rt.observedResizeNodes, enabled: rt.state.enabled, prevMetrics: prev,
      });
      rt.layoutMetrics = next;
      rt.lastLayoutChanged = haveLayoutMetricsChanged(prev, next);
      return next;
    }

    function scheduleLayoutRefresh(delayMs, onlyIfChanged) {
      if (!alive() || rt.layoutThrottleTimer) return;
      const base = Number.isFinite(delayMs) ? delayMs : 64;
      rt.layoutThrottleTimer = setTimeout(() => {
        rt.layoutThrottleTimer = null;
        if (!alive()) return;
        refreshLayout();
        if (!onlyIfChanged || rt.lastLayoutChanged) rt.dom.applyCssVars({ batch: true });
      }, isInThemeTransition() ? Math.max(base, 400) : base);
    }

    function setPeek(active) {
      if (rt.destroyed) return false;
      const want = Boolean(active) && rt.state.enabled && !isBrowserHoleActive();
      if (rt.peekActive === want) return rt.peekActive;
      rt.peekActive = want;
      const h = doc.documentElement;
      if (h) want ? h.setAttribute(C.WALLPAPER_PEEK_ATTR, '1') : h.removeAttribute(C.WALLPAPER_PEEK_ATTR);
      rt.dom?.syncWpLiveAttr?.(); rt.livingStage?.syncMicaLoop?.();
      notify(); return rt.peekActive;
    }

    const admireCtl = admireMod?.createAdmireController
      ? admireMod.createAdmireController({
          win, doc, rt, alive, notify: () => { rt.livingStage?.syncMicaLoop?.(); notify(); },
          isBrowserHoleActive, isEditableTarget, admireAttr: C.WALLPAPER_ADMIRE_ATTR || 'data-ag-wp-admire',
        })
      : NOOP_ADMIRE;
    const { setAdmire } = admireCtl;

    const helperCtx = { win, doc, bridge, rt, notify, getProceduralMod, isBrowserHoleActive, shouldPauseDynamic, refreshLayout, syncParallaxListener, styleId: C.WALLPAPER_STYLE_ID };
    const curator = createCuratorHelpers(helperCtx);
    rt.curator = curator;
    const syncCurator = (force) => (isInThemeTransition() ? (schedulePostTransitionSync(400), 0) : curator.broadcastCuratorSync(force));
    const sharedCtrl = { win, doc, markNoTrOwned, isBrowserHoleActive, isDestroyed: () => rt.destroyed, isEnabled: () => Boolean(rt.state.enabled), getActiveSlot: curator.getActiveSlot, getLayoutMetrics: () => rt.layoutMetrics };

    const livingStage = createLivingStageController({
      ...sharedCtrl, shouldPauseDynamic, getThemeProfile: curator.getThemeProfile,
      getRootEl: () => rt.rootEl, getAmbientEl: () => rt.ambientEl,
      getMediaEl: () => rt.mediaEl, getMediaTag: () => rt.mediaTag, getRenderMode: () => rt.renderMode,
      getIsLivePaused: () => Boolean(rt.liveSceneCtl?.isPaused?.() || shouldPauseDynamic()),
      isLiveSceneWorkerMica: () => Boolean(rt.liveSceneCtl?.isWorkerMode?.()),
      isPeekOrSplitActive: () => rt.peekActive || rt.splitActive, readAgentSignals: curator.readAgentSignals,
      onReapplyVars: () => rt.dom.applyCssVars({ batch: true }), onCuratorSync: () => syncCurator(),
      onActChange: (act) => { rt.stageBridge?.setTheaterAct?.(act); },
      onCompletionRipple: (ms) => { rt.stageBridge?.triggerCompletionRipple?.(ms); rt.procEngine?.triggerRipple?.(ms); },
    });
    rt.livingStage = livingStage;

    const homePlaque = createHomePlaqueController({
      ...sharedCtrl, getStateRef: () => rt.state, getActiveSlotKey: curator.getActiveSlotKey,
      getThemeProfile: curator.getThemeProfile, getDnaData: () => rt.dnaData,
      onSelectSwatch: (idx, persist) => curator.selectSwatch(idx, persist), onSetPeek: setPeek,
      onDismissPersist: (slotKey) => {
        rt.stageBridge?.clearDepthSandwich?.(false, 'plaque-dismissed'); syncCurator(); notify();
        if (bridge.isOnline()) void bridge.saveConfig({ slot: slotKey, advanced: { homePlaque: false } }).catch?.(() => {});
      },
    });
    rt.homePlaque = homePlaque;

    if (stageBridgeMod?.createStageBridgeController) {
      const rawSb = stageBridgeMod.createStageBridgeController({
        ...sharedCtrl, shouldPauseDynamic, getStateRef: () => rt.state, getDnaData: () => rt.dnaData,
        getStageEl: () => rt.stageEl, getHomePlaque: () => rt.homePlaque,
        onMasterDnaReady: (imgEl) => {
          if (!alive()) return;
          curator.sampleSourceDna(imgEl); dom.applyCssVars({ batch: false }); dom.syncProceduralState(false); syncCurator(); notify();
        },
        onDepthStateChanged: () => { if (alive()) syncCurator(); },
      });
      rt.stageBridge = wrapStageBridgeForZeroBlur
        ? wrapStageBridgeForZeroBlur(rawSb, { getStateRef: () => rt.state, getActiveSlot: curator.getActiveSlot })
        : rawSb;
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

    const onVisibilityChange = () => {
      if (rt.destroyed) return;
      if (doc.hidden) { setPeek(false); admireCtl.handleWindowBlur?.(); livingStage.stopAmbilight(false); }
      syncPlayback();
    };
    const onWindowBlur = () => {
      if (rt.destroyed) return;
      if (isActiveSidecarIframe()) { rt.winBlurred = false; admireCtl.handleWindowBlur?.(); syncPlayback(); return; }
      rt.winBlurred = true; setPeek(false); admireCtl.handleWindowBlur?.(); livingStage.stopAmbilight(false); syncPlayback();
    };
    const onWindowFocus = () => { if (!rt.destroyed) { rt.winBlurred = false; syncPlayback(); scheduleLayoutRefresh(40); } };
    const onWindowResize = () => { if (alive()) { scheduleLayoutRefresh(48); rt.stageBridge?.resize?.(); dom.syncProceduralState(true); } };
    const onRouteChange = () => { if (alive()) scheduleLayoutRefresh(60); };
    const onWindowMessage = (ev) => { if (!rt.destroyed && ev?.data?.type === 'wallpaper-studio-ready') curator.broadcastCuratorSync(true); };
    const onPerfOrRmChange = () => { if (alive()) { dom.applyCssVars({ batch: true }); syncPlayback(); } };
    const onThemeSwitch = (ev) => {
      if (!alive()) return;
      const d = ev?.detail && typeof ev.detail === 'object' ? ev.detail : {};
      const eff = d.effectiveTheme === 'light' || d.effectiveTheme === 'dark' ? d.effectiveTheme : '';
      if (eff && doc.documentElement?.getAttribute?.('data-ag-cs-theme') !== eff) doc.documentElement?.setAttribute?.('data-ag-cs-theme', eff);
      if (d.forceSlotSync === true && rt.state.syncLightDarkSlot) rt.state.syncLightDarkSlot = false;
      rt.lastThemeSwitchTheme = eff || curator.detectHostThemeMeta().theme;
      rt.lastThemeSwitchAt = Date.now();
      dom.cancelCssBatchRaf?.(); renderMedia(); dom.applyCssVars({ batch: false, forceSync: true });
      if (isInThemeTransition()) schedulePostTransitionSync(400);
    };
    const onDocDblClick = admireCtl.onDocDblClick;
    const onDocPointerDown = () => {
      if (rt.destroyed) return;
      admireCtl.onDocPointerDown();
      if (rt.winBlurred) { rt.winBlurred = false; syncPlayback(); }
      if (!rt.state.enabled) return;
      scheduleLayoutRefresh(90, true); clearT('sceneFollowupTimer');
      rt.sceneFollowupTimer = setTimeout(() => {
        rt.sceneFollowupTimer = null;
        if (!alive()) return;
        refreshLayout(); if (rt.lastLayoutChanged) dom.applyCssVars();
      }, 280);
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
      const vw = Math.max(1, Number(win.innerWidth) || 1280), vh = Math.max(1, Number(win.innerHeight) || 720);
      if (rt.liveSceneCtl) rt.liveSceneCtl.sendMouse(Number(ev?.clientX) / vw, Number(ev?.clientY) / vh);
      const meta = curator.detectHostThemeMeta();
      if (meta.motion === 'off' || meta.motion === 'subtle' || isPerformanceEcoMode(doc, win)) return;
      const nx = clampNum((Number(ev?.clientX) / vw) * 2 - 1, -1, 1, 0);
      const ny = clampNum((Number(ev?.clientY) / vh) * 2 - 1, -1, 1, 0);
      const maxShift = meta.motion === 'ultra' ? 6 : 4.5;
      rt.pendingParallax = { px: (-nx * maxShift).toFixed(2), py: (-ny * maxShift).toFixed(2), scale: rt.currentParallaxScale || 1.022, nx, ny };
      if (!rt.parallaxRafId) {
        const raf = win.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
        if (isFn(raf)) rt.parallaxRafId = raf(flushParallaxFrame); else flushParallaxFrame();
      }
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
      if (rt.peekActive) {
        const hk = parseHotkeySpec(rt.state.peekHotkey);
        if (key === hk.key || key === 'alt' || key === 'shift' || key === 'control' || key === 'meta') setPeek(false);
      }
      if (rt.state.enabled && (ev.ctrlKey || ev.metaKey || ev.altKey)) scheduleLayoutRefresh(120);
    };

    const DOC_EVENTS = [
      ['visibilitychange', onVisibilityChange], ['pointerdown', onDocPointerDown, { passive: true }], ['dblclick', onDocDblClick],
      ['keydown', onKeyDown], ['keyup', onKeyUp],
      ['ag-prism-rm-change', onPerfOrRmChange], ['ag-prism-perf-mode-change', onPerfOrRmChange],
    ];
    const WIN_EVENTS = [
      ['blur', onWindowBlur], ['focus', onWindowFocus], ['resize', onWindowResize, { passive: true }],
      ['popstate', onRouteChange], ['hashchange', onRouteChange], ['message', onWindowMessage],
      ['ag-prism-rm-change', onPerfOrRmChange], ['ag-prism-perf-mode-change', onPerfOrRmChange], ['ag-prism-theme-switch', onThemeSwitch],
    ];

    function bindObserversAndListeners() {
      if (rt.destroyed || rt.listenersBound) return;
      rt.listenersBound = true;
      try { for (const [ev, fn, opt] of DOC_EVENTS) doc.addEventListener?.(ev, fn, opt); } catch {}
      try { for (const [ev, fn, opt] of WIN_EVENTS) win.addEventListener?.(ev, fn, opt); } catch {}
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
      const H_ATTRS = 'win-blur prism-mode motion theme palette light-preset accent pp-open sidebar-collapsed perf-mode ignore-rm lang stream-active'.split(' ').map((k) => (k === 'prism-mode' || k === 'pp-open' ? `data-ag-${k}` : `data-ag-cs-${k}`));
      rt.htmlObserver = obs(doc.documentElement, H_ATTRS, (records) => {
        if (rt.destroyed) return;
        let thChg = false, palChg = false, lpChg = false;
        for (let i = 0; i < records.length; i++) {
          const a = records[i]?.attributeName;
          if (a === 'data-ag-cs-win-blur') {
            rt.winBlurred = doc.documentElement.getAttribute('data-ag-cs-win-blur') === '1' && !isActiveSidecarIframe();
            if (rt.winBlurred) { setPeek(false); admireCtl.handleWindowBlur?.(); }
          } else if (a === 'data-ag-cs-theme') thChg = true;
          else if (a === 'data-ag-cs-palette' || a === 'data-ag-cs-light-preset' || a === 'data-ag-cs-accent') palChg = true;
          else if (a === 'data-ag-prism-mode' || a === 'data-ag-cs-sidebar-collapsed' || a === 'data-ag-cs-lang' || a === 'data-ag-cs-perf-mode' || a === 'data-ag-cs-ignore-rm') lpChg = true;
        }
        const curTh = doc.documentElement.getAttribute('data-ag-cs-theme') || '';
        const skipDup = thChg && !palChg && curTh === rt.lastThemeSwitchTheme && (Date.now() - rt.lastThemeSwitchAt) < 80;
        if ((thChg || palChg) && !skipDup && rt.state.enabled) renderMedia();
        else {
          if (lpChg && rt.state.enabled) {
            if (isInThemeTransition()) { dom.applyCssVars({ batch: false }); schedulePostTransitionSync(400); }
            else { refreshLayout(); dom.applyCssVars(); }
          }
          syncPlayback();
        }
      });
      const syncDockObserver = () => {
        if (rt.dockObserver || rt.destroyed) return;
        rt.dockObserver = obs(doc.querySelector?.('[data-testid="ag-prism-dock-host"]'), ['data-dock-open'], () => { if (alive()) { dom.syncDockOpenAttr?.(); dom.applyCssVars({ batch: true }); } });
      };
      rt.bodyObserver = obs(doc.body, ['data-has-browser-hole', 'data-has-drawer-browser-hole'], () => { if (!rt.destroyed) { syncDockObserver(); dom.syncHoleAvoidance(); syncPlayback(); } });
      syncDockObserver();
      try {
        rt.auraObserver = obs(doc.querySelector?.('[data-aura-phase]'), ['data-aura-phase'], () => { if (alive()) { livingStage.syncAgentBreathing(shouldPauseDynamic() ? null : curator.readAgentSignals()); dom.syncProceduralState(false); } });
      } catch {}
    }

    function unbindObserversAndListeners() {
      dom.cancelParallaxRaf(); dom.cancelCssBatchRaf?.(); livingStage.teardownAll(false);
      for (const k of 'pointerIdle layoutThrottle sceneFollowup postTransition'.split(' ')) clearT(`${k}Timer`);
      admireCtl.cleanup();
      for (const obs of [rt.htmlObserver, rt.bodyObserver, rt.auraObserver, rt.dockObserver, rt.resizeObserver]) { try { obs?.disconnect?.(); } catch {} }
      rt.htmlObserver = rt.bodyObserver = rt.auraObserver = rt.dockObserver = rt.resizeObserver = null;
      rt.observedResizeNodes.clear();
      if (rt.parallaxBound) { rt.parallaxBound = false; try { doc.removeEventListener?.('pointermove', onDocPointerMove); } catch {} }
      if (rt.listenersBound) {
        rt.listenersBound = false;
        try { for (const [ev, fn] of DOC_EVENTS) doc.removeEventListener?.(ev, fn); for (const [ev, fn] of WIN_EVENTS) win.removeEventListener?.(ev, fn); } catch {}
      }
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
        rt.dnaData = rt.paletteData = null; rt.activeSrc = targetKey;
        rt.liveSceneCtl.beginHotSwitch(spec.previewUrl || '', ls?.switchSeq, ls?.workshopId);
      } else if (needRebuild) {
        const switchedMedia = Boolean(rt.activeSrc && rt.activeSrc !== targetKey);
        if (switchedMedia) rt.dnaData = rt.paletteData = null;
        dom.unmountMediaNode({ preserveWebgl: nextUsesStageWebgl });
        rt.blobFallbackInFlight = false;
        if (blobKey !== rt.blobFallbackTriedKey) rt.blobFallbackTriedKey = '';
        const isCur = (el) => alive() && el === rt.mediaEl;
        const syncSyncOrDefer = () => { if (isInThemeTransition()) schedulePostTransitionSync(400); else curator.broadcastCuratorSync(); notify(); };

        if (wantTag === 'CANVAS') {
          const cv = mkMedia('canvas', []); mountStageNode(cv, true);
          rt.mediaEl = cv; rt.mediaTag = 'CANVAS'; rt.activeSrc = targetKey; rt.renderMode = 'builtin'; rt.lastError = '';
          const usingMaster = spec.builtinId === 'daylight-blinds' && rt.stageBridge?.attachDaylightBlindsMaster?.(() => { if (isCur(cv)) dom.attachFxAndProcedural(cv); });
          if (!usingMaster) dom.attachFxAndProcedural(cv);
        } else if (wantTag === 'LIVE_SCENE') {
          const ctl = getLiveSceneMod()?.createLiveSceneController?.({
            window: win, document: doc, stageEl: rt.stageEl, previewUrl: spec.previewUrl || '', liveScene: ls,
            onFirstFrame: (cv) => { if (isCur(cv)) { curator.sampleSourceDna(cv); dom.applyCssVars(); livingStage.syncMicaLoop?.(); syncSyncOrDefer(); } },
            onMicaPixels: (rgba, w, h) => { if (alive() && rt.liveSceneCtl === ctl) livingStage.applyExternalMicaPixels?.(rgba, w, h); },
            onCanvasSwap: (cv) => { if (rt.liveSceneCtl === ctl) { rt.mediaEl = cv; if (alive()) livingStage.syncMicaLoop?.(); } },
            onError: (e) => { if (alive() && rt.liveSceneCtl === ctl) rt.lastError = e?.code || 'live-scene-error'; },
          }) || null;
          rt.liveSceneCtl = ctl; rt.mediaEl = ctl?.canvas || null; rt.mediaTag = 'LIVE_SCENE'; rt.activeSrc = targetKey; rt.renderMode = 'live-wgc'; rt.lastError = '';
          dom.releaseFxCanvas();
        } else if (wantTag === 'VIDEO') {
          const el = mkMedia('video', [['draggable', 'false'], ['muted', ''], ['loop', ''], ['playsinline', ''], ['preload', 'metadata'], ['tabindex', '-1'], ['crossorigin', 'anonymous']]);
          el.muted = el.loop = el.playsInline = true;
          const handleVideoFailure = () => {
            if (!isCur(el)) return;
            dom.clearVideoTimers();
            if (rt.videoRetryCount < 1) {
              rt.videoRetryCount += 1;
              rt.videoRetryTimer = setTimeout(() => {
                if (!isCur(el)) return;
                try { el.src = targetKey; el.load?.(); dom.syncVideoPlayback(); } catch { dom.activateBuiltinFallback('video-stream-blocked'); }
              }, 240);
              return;
            }
            dom.activateBuiltinFallback('video-stream-blocked');
          };
          let resampled = false;
          const doResample = () => {
            if (resampled || !isCur(el)) return;
            resampled = true;
            curator.sampleSourceDna(el); dom.applyCssVars(); livingStage.syncAmbilightLoop(); dom.syncProceduralState(false); syncSyncOrDefer();
          };
          const stopAmb = () => { if (!rt.destroyed && el === rt.mediaEl) livingStage.stopAmbilight(false); };
          el.addEventListener('loadeddata', () => {
            if (!isCur(el)) return;
            dom.clearVideoTimers(); rt.videoRetryCount = 0;
            const p = curator.sampleSourceDna(el);
            if (p && p.meanLuma < 0.015) { resampled = false; rt.videoResampleTimer = setTimeout(doResample, 820); } else resampled = true;
            dom.applyCssVars(); livingStage.syncAmbilightLoop(); dom.syncProceduralState(false); syncSyncOrDefer();
          });
          el.addEventListener('play', () => { if (isCur(el)) livingStage.syncAmbilightLoop(); });
          el.addEventListener('pause', stopAmb);
          el.addEventListener('ended', stopAmb);
          el.addEventListener('timeupdate', () => { if (!resampled && isCur(el) && Number(el.currentTime) >= 0.8) { clearT('videoResampleTimer'); doResample(); } });
          el.addEventListener('error', handleVideoFailure);
          el.src = targetKey; mountStageNode(el, false);
          rt.mediaEl = el; rt.mediaTag = 'VIDEO'; rt.activeSrc = targetKey; rt.renderMode = 'http'; rt.lastError = '';
          dom.releaseFxCanvas();
          if (typeof el.readyState === 'number') {
            rt.videoLoadTimer = setTimeout(() => { if (isCur(el) && el.readyState < 2 && !shouldPauseDynamic()) handleVideoFailure(); }, VIDEO_LOAD_TIMEOUT_MS);
          }
        } else {
          const el = mkMedia('img', [['draggable', 'false'], ['alt', ''], ['decoding', 'async'], ['crossorigin', 'anonymous']]);
          const curRev = rt.state.rev;
          el.addEventListener('load', () => {
            if (!isCur(el)) return;
            curator.sampleSourceDna(el); dom.applyCssVars(); rt.stageBridge?.attachStaticImage?.(el, spec); dom.syncProceduralState(false); syncSyncOrDefer();
          });
          el.addEventListener('error', () => {
            if (!isCur(el)) return;
            if (rt.activeObjectUrl && el.src === rt.activeObjectUrl) { rt.renderMode = 'error'; rt.lastError = 'image-decode-failed'; notify(); return; }
            void dom.tryImageBlobFallback(el, curRev, blobKey);
          });
          el.src = targetKey; mountStageNode(el, true);
          rt.mediaEl = el; rt.mediaTag = 'IMG'; rt.activeSrc = targetKey; rt.renderMode = 'http'; rt.lastError = '';
          dom.releaseFxCanvas();
        }
      } else {
        dom.syncProceduralState(false);
      }
      dom.applyCssVars({ batch: false, forceSync: true });

      if (rt.splitActive) dom.ensureSplitCurtain();
      dom.syncHoleAvoidance(); syncPlayback();
      if (inTransition) schedulePostTransitionSync(400); else curator.broadcastCuratorSync();
      notify();
    }

    function applyConfig(nextCfg) {
      if (rt.destroyed || !nextCfg || typeof nextCfg !== 'object') return curator.getState();
      if (bridge.isOnline() && rt.lastError === 'bridge-offline') rt.lastError = '';
      const prevRev = rt.state.rev, prevUrl = rt.state.mediaUrl;
      const sKey = (rev, sp) => `${rev}:${sp.slotKey}:${specKey(sp)}`;
      const prevBlobKey = sKey(prevRev, curator.resolveActiveMediaSpec());
      const prevMediaKey = curator.getCurrentMediaKey(), prevRecipes = rt.state.mediaRecipes;
      if (nextCfg.slots && typeof nextCfg.slots === 'object') {
        for (const k of ['dark', 'light']) { if (RE_STAGE.test(String(nextCfg.slots[k]?.stage || ''))) rt.explicitStageSlots[k] = true; }
      }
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
      const slot = curator.getActiveSlot();
      let touched = false;
      if (patch.opacity !== undefined) { slot.exposure = rt.state.opacity = clampNum(patch.opacity, 0.05, 0.95, rt.state.opacity); touched = true; }
      if (patch.exposure !== undefined) { rt.state.opacity = slot.exposure = clampNum(patch.exposure, 0.05, 0.95, slot.exposure); touched = true; }
      if (patch.blurPx !== undefined) { slot.blurPx = rt.state.blurPx = clampNum(patch.blurPx, 0, 24, rt.state.blurPx); touched = true; }
      if (patch.dimOverlay !== undefined) slot.dimOverlay = rt.state.dimOverlay = clampNum(patch.dimOverlay, 0, 0.85, rt.state.dimOverlay);
      if ('convOverlay' in patch) { rt.state.convOverlay = patch.convOverlay === null || patch.convOverlay === '' ? null : clampNum(patch.convOverlay, 0, 1, rt.state.convOverlay); touched = true; }
      if (patch.fit === 'cover' || patch.fit === 'contain') slot.fit = rt.state.fit = patch.fit;
      if (RE_STAGE.test(String(patch.stage || ''))) { slot.stage = patch.stage; rt.explicitStageSlots[curator.getActiveSlotKey()] = true; touched = true; }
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
      const c = String(cmd.command || cmd.action || '');
      if (c === 'toggle-hud' || c === 'open-hud' || c === 'close-hud') return openHudFn?.(c === 'open-hud' ? true : c === 'close-hud' ? false : undefined), { ok: true };
      if (c === 'set-peek') return { ok: true, active: setPeek(Boolean(cmd.active)) };
      if (c === 'set-admire' || c === 'toggle-admire') return { ok: true, active: setAdmire(c === 'set-admire' ? Boolean(cmd.active) : !rt.admireActive) };
      if (c === 'toggle-split' || c === 'set-split') return { ok: true, active: dom.setSplit(c === 'set-split' ? Boolean(cmd.active) : !rt.splitActive, cmd.pct) };
      if (c === 'sync-config' && cmd.config) return applyConfig(cmd.config), { ok: true };
      if (c === 'set-stage' && RE_STAGE.test(String(cmd.stage || ''))) return previewVisualVars({ stage: cmd.stage, ...(cmd.resetBlur ? { blurPx: 0 } : {}) }), { ok: true, stage: cmd.stage };
      if (c === 'set-director-mood' && RE_MOOD.test(String(cmd.directorMood || ''))) return previewVisualVars({ directorMood: cmd.directorMood }), { ok: true, directorMood: cmd.directorMood };
      if (c === 'set-depth-sandwich') { const mode = normDepth(cmd.depthSandwich); return previewVisualVars({ advanced: { depthSandwich: mode } }), { ok: true, depthSandwich: mode }; }
      if (c === 'trigger-ripple') return { ok: Boolean(livingStage.triggerCompletionRipple?.(cmd.durationMs)) };
      if (c === 'apply-preset' && OPTICAL_PRESETS[cmd.preset]) {
        const p = OPTICAL_PRESETS[cmd.preset];
        return previewVisualVars({ preset: cmd.preset, exposure: p.exposure, blurPx: p.blurPx, dimOverlay: p.dimOverlay, advanced: { zonalReadingMask: p.zonalReadingMask, zonalSidebarTrans: p.zonalSidebarTrans } }), { ok: true };
      }
      if (c === 'set-vibe' && RE_VIBE.test(String(cmd.vibe || ''))) return previewVisualVars({ vibe: cmd.vibe }), { ok: true };
      if (c === 'select-swatch') return { ok: true, index: curator.selectSwatch(cmd.index, Boolean(cmd.persist)), curator: curator.buildCuratorSnapshot() };
      if (c === 'reset-curator') return curator.resetCurator(Boolean(cmd.persist));
      return { ok: false, code: 'unknown-command' };
    }

    function destroy() {
      if (rt.destroyed) return;
      rt.destroyed = true; unbindObserversAndListeners(); rt.stageBridge?.teardownAll?.();
      dom.unmountRootLayer(true); livingStage.teardownAll(true);
      const ids = 'SPLIT PULSE PLAQUE FG_CANVAS HITL_RIM RIPPLE_RING STYLE'.split(' ').map((k) => C[`WALLPAPER_${k}_ID`]).concat(VARS_ID, 'ag-prism-wallpaper-ui-css', 'ag-prism-wp-hud-css');
      for (const id of ids) if (id) try { doc.getElementById?.(id)?.remove?.(); } catch {}
      curator.disposeDnaCanvas();
    }

    return {
      applyConfig, previewVisualVars, syncHoleAvoidance: dom.syncHoleAvoidance, syncVideoPlayback: syncPlayback,
      shouldPauseVideo: () => (curator.resolveActiveMediaSpec().mediaType !== 'video' && rt.state.mediaType !== 'video' ? true : shouldPauseDynamic()),
      setPeek, setAdmire, setSplit: dom.setSplit, handleCommand,
      attachProceduralEngine(mod) {
        if (rt.destroyed || !mod) return;
        try { win.__agPrismWallpaperProcedural = G.__agPrismWallpaperProcedural = mod; } catch {}
        if (rt.state.enabled && rt.rootEl && rt.mediaTag === 'CANVAS') dom.attachFxAndProcedural(rt.mediaEl);
      },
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
