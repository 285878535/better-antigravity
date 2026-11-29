// Obsidian Prism — Channel 7 v5 Four-Act Spatial Theater, rVFC 2-5Hz Ambilight & Living Stage Choreography
// - 4-Act Spatial Theater: home-editorial / focus-coding / agentic-thinking / agentic-hitl / idle-curtain
// - 600ms completion ripple then strict 0fps sleep; yields silently to data-ag-pp-open, reduced-motion & performance eco mode
// - 4K video rVFC 2-5Hz throttled Ambilight with strict cancelVideoFrameCallback on blur/hide/pause/unmount

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const colorMod =
    G.__agPrismWpOpticsColor ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsColor) ||
    (typeof require === 'function' ? require('./optics-color.js') : null);
  const { clampNum, rgbToOklch, oklchToRgb, rgbTuple } = colorMod;

  const WALLPAPER_PULSE_ID = 'ag-prism-wp-pulse-line';
  const WALLPAPER_HITL_RIM_ID = 'ag-prism-wp-hitl-rim';
  const WALLPAPER_RIPPLE_RING_ID = 'ag-prism-wp-ripple-ring';
  const WALLPAPER_BREATH_ATTR = 'data-ag-prism-wp-breath';
  const WALLPAPER_AMB_ATTR = 'data-ag-prism-wp-amb';
  const WALLPAPER_CURTAIN_ATTR = 'data-ag-prism-wp-curtain';
  const WALLPAPER_FOCUS_ATTR = 'data-ag-prism-wp-focus';
  const WALLPAPER_PULSE_ATTR = 'data-ag-prism-wp-pulse';
  const THEATER_ACT_ATTR = 'data-ag-wp-act';
  const THEATER_RIPPLE_ATTR = 'data-ag-wp-ripple';
  const RVFC_MIN_INTERVAL_MS = 250;
  const FALLBACK_AMB_INTERVAL_MS = 400;
  const RIPPLE_DURATION_MS = 600;
  const IDLE_CURTAIN_DELAY_MS = 45000;
  const HITL_SELECTORS = '[data-ag-cs-prism-reflect],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[data-testid="side-question-card"],[data-ag-wp-hitl="1"]';
  const CURTAIN_BLOCK_SEL = '[data-ag-cs-overview-shell="1"],[data-testid="overview-panel-host-sibling"],[data-side-panel-body],#ag-prism-wp-hud,#ag-prism-wp-plaque,aside,.bg-sidebar,button,a,input,textarea,select,[role="button"],[role="slider"],[data-testid="user-message-bubble"],.agy-user-bubble,.surface-composer-card,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],[data-testid="step-plan-card"],[data-testid="running-items-panel"],[data-testid="overlay-scrollbar"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"]';

  function isReducedMotionActive(doc, win) {
    const html = doc && doc.documentElement;
    if (html && typeof html.getAttribute === 'function' && html.getAttribute('data-ag-cs-motion') === 'off') return true;
    const rmFn = (win && win.__agPrismReducedMotion) || G.__agPrismReducedMotion;
    if (typeof rmFn === 'function') { try { return Boolean(rmFn(doc, win)); } catch {} }
    if (html && typeof html.getAttribute === 'function' && html.getAttribute('data-ag-cs-ignore-rm') === '1') return false;
    try {
      if (win && typeof win.matchMedia === 'function') return Boolean(win.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
    } catch {}
    return false;
  }

  function readPerfCaps(doc, win) {
    const capsFn = (win && win.__agPrismPerfCaps) || G.__agPrismPerfCaps;
    if (typeof capsFn === 'function') { try { const caps = capsFn(); if (caps && typeof caps === 'object') return caps; } catch {} }
    const html = doc && doc.documentElement;
    const raw = String((html && typeof html.getAttribute === 'function' && html.getAttribute('data-ag-cs-perf-mode')) || 'balanced').trim().toLowerCase();
    const mode = raw === 'performance' || raw === 'eco' ? 'performance' : raw === 'quality' ? 'quality' : 'balanced';
    return { mode, maxDpr: mode === 'performance' ? 1 : mode === 'quality' ? 2 : 1.5, disableHeavyBlur: mode === 'performance' };
  }

  const isPerformanceEcoMode = (doc, win) => readPerfCaps(doc, win).mode === 'performance';

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true) return true;
    try { const ce = el.getAttribute && el.getAttribute('contenteditable'); return ce === '' || ce === 'true' || ce === 'plaintext-only'; } catch {}
    return false;
  }

  function createLivingStageController(ctx) {
    const {
      win, doc, markNoTrOwned, isDestroyed, isEnabled, isBrowserHoleActive, shouldPauseDynamic,
      getActiveSlot, getThemeProfile, getLayoutMetrics, getMediaEl, getMediaTag, getRenderMode,
      isPeekOrSplitActive, readAgentSignals, onReapplyVars, onCuratorSync, onActChange, onCompletionRipple,
    } = ctx;

    let ambCanvas = null, ambCtx = null, ambilightTimer = null, ambRvfcHandle = 0, ambRvfcVideoEl = null;
    let ambilightMode = 'off', lastAmbSampleMs = 0, ambilightActive = false, ambEma = null;
    let curtainDwellTimer = null, curtainActive = false, lastCurtainCheckAt = 0, lastCurtainPos = { x: -1, y: -1 };
    let focusSinkTimer = null, focusSinkActive = false;
    let breathIdleTimer = null, pulseDoneTimer = null, pulseLineEl = null, lastAuraThinking = false;
    let currentAct = '', idleCurtainActive = false, idleCurtainTimer = null;
    let hitlRimEl = null, hitlActive = false, rippleRingEl = null, rippleTimer = null, rippleActive = false;

    const clrTimer = (t) => { if (t) { try { clearTimeout(t); } catch {} } return null; };
    const isPeriodicPickerOpen = () => Boolean(doc.documentElement && doc.documentElement.getAttribute?.('data-ag-pp-open') === '1');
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
      const html = doc.documentElement;
      if (!html || !html.style || typeof html.style.setProperty !== 'function') return;
      const prof = getThemeProfile(), topOk = rgbToOklch(ambEma.top);
      const topTone = oklchToRgb(
        prof.isLight ? clampNum(topOk.L, 0.72, 0.94, 0.86) : clampNum(topOk.L, 0.62, 0.86, 0.76),
        clampNum(topOk.C, 0.04, 0.15, 0.10), topOk.H
      );
      html.style.setProperty('--ag-prism-wp-amb-rgb', rgbTuple(ambEma.mean));
      html.style.setProperty('--ag-prism-wp-amb-top', `rgba(${rgbTuple(topTone)},${prof.isLight ? '0.68' : '0.28'})`);
      html.style.setProperty('--ag-prism-wp-amb-rim', rgbTuple(ambEma.rim));
      html.setAttribute(WALLPAPER_AMB_ATTR, '1');
    }

    function sampleAmbilightFrame() {
      if (!canRunAmbilight()) return false;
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

    function stopAmbilight(clearVars) {
      cancelRvfcLoop();
      ambilightTimer = clrTimer(ambilightTimer);
      ambilightMode = 'off';
      const wasActive = ambilightActive;
      ambilightActive = false;
      const html = doc.documentElement;
      if (clearVars && html) {
        html.removeAttribute(WALLPAPER_AMB_ATTR);
        if (html.style && typeof html.style.removeProperty === 'function') {
          html.style.removeProperty('--ag-prism-wp-amb-rgb');
          html.style.removeProperty('--ag-prism-wp-amb-top');
          html.style.removeProperty('--ag-prism-wp-amb-rim');
        }
      }
      if (wasActive) onCuratorSync();
    }

    function scheduleRvfcFrame(videoEl) {
      if (!videoEl || typeof videoEl.requestVideoFrameCallback !== 'function') return false;
      ambRvfcVideoEl = videoEl; ambilightMode = 'rvfc';
      const onFrame = (nowMs) => {
        ambRvfcHandle = 0; try { videoEl.__agRvfcHandle = 0; } catch {}
        if (!canRunAmbilight() || getMediaEl() !== videoEl) { stopAmbilight(isPerformanceEcoMode(doc, win)); return; }
        const ts = Number.isFinite(nowMs) ? nowMs : Date.now();
        if (ts - lastAmbSampleMs >= RVFC_MIN_INTERVAL_MS) { lastAmbSampleMs = ts; sampleAmbilightFrame(); }
        if (canRunAmbilight() && getMediaEl() === videoEl) scheduleRvfcFrame(videoEl);
        else stopAmbilight(false);
      };
      try {
        ambRvfcHandle = videoEl.requestVideoFrameCallback(onFrame);
        videoEl.__agRvfcHandle = ambRvfcHandle;
        return Boolean(ambRvfcHandle);
      } catch { cancelRvfcLoop(); return false; }
    }

    function onAmbilightTick() {
      ambilightTimer = null;
      if (!canRunAmbilight()) { stopAmbilight(isPerformanceEcoMode(doc, win)); return; }
      sampleAmbilightFrame();
      if (canRunAmbilight()) ambilightTimer = setTimeout(onAmbilightTick, FALLBACK_AMB_INTERVAL_MS);
      else stopAmbilight(false);
    }

    function syncAmbilightLoop() {
      if (!canRunAmbilight()) {
        const slot = getActiveSlot();
        stopAmbilight(!isEnabled() || getMediaTag() !== 'VIDEO' || slot?.advanced?.ambilight === false || isPerformanceEcoMode(doc, win));
        return;
      }
      const mediaEl = getMediaEl(), wasActive = ambilightActive;
      ambilightActive = true;
      if (ambEma) applyAmbilightVars();
      if (mediaEl && typeof mediaEl.requestVideoFrameCallback === 'function') {
        ambilightTimer = clrTimer(ambilightTimer);
        if (!ambRvfcHandle || ambRvfcVideoEl !== mediaEl) { cancelRvfcLoop(); scheduleRvfcFrame(mediaEl); }
      } else {
        cancelRvfcLoop(); ambilightMode = 'timer';
        if (!ambilightTimer) ambilightTimer = setTimeout(onAmbilightTick, FALLBACK_AMB_INTERVAL_MS);
      }
      if (!wasActive) onCuratorSync();
    }

    function clearGalleryCurtain(silent) {
      curtainDwellTimer = clrTimer(curtainDwellTimer);
      if (!curtainActive) return;
      curtainActive = false;
      if (doc.documentElement) doc.documentElement.removeAttribute(WALLPAPER_CURTAIN_ATTR);
      if (!silent && !isDestroyed() && isEnabled()) { onReapplyVars(); onCuratorSync(); }
    }

    function isPointInGalleryBlankArea(clientX, clientY) {
      if (isDestroyed() || !isEnabled() || isPeekOrSplitActive() || isBrowserHoleActive() || isReducedMotionActive(doc, win)) return false;
      const slot = getActiveSlot();
      const stage = slot && (slot.stage === 'island' || slot.stage === 'aperture') ? slot.stage : 'melt';
      if ((stage !== 'melt' && stage !== 'island') || slot?.advanced?.galleryCurtain === false) return false;
      const metrics = getLayoutMetrics();
      if (metrics.scene !== 'conv' || metrics.narrow) return false;
      const x = Number(clientX), y = Number(clientY);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      if (x <= metrics.seatLeft + metrics.colRight + 28 || x >= metrics.seatLeft + metrics.seatWidth - 12 || y <= 74) return false;
      if (typeof doc.elementFromPoint === 'function') {
        try {
          const hit = doc.elementFromPoint(x, y);
          if (hit && typeof hit.closest === 'function' && hit.closest(CURTAIN_BLOCK_SEL)) return false;
        } catch {}
      }
      return true;
    }

    function handleGalleryCurtainMove(ev) {
      const now = Date.now();
      if (now - lastCurtainCheckAt < 36) return;
      lastCurtainCheckAt = now;
      const x = Number(ev && ev.clientX), y = Number(ev && ev.clientY);
      if (!isPointInGalleryBlankArea(x, y)) { lastCurtainPos = { x: -1, y: -1 }; clearGalleryCurtain(false); return; }
      const moved = Math.hypot(x - lastCurtainPos.x, y - lastCurtainPos.y);
      lastCurtainPos = { x, y };
      if (curtainActive || (curtainDwellTimer && moved < 10)) return;
      curtainDwellTimer = clrTimer(curtainDwellTimer);
      curtainDwellTimer = setTimeout(() => {
        curtainDwellTimer = null;
        if (!isPointInGalleryBlankArea(lastCurtainPos.x, lastCurtainPos.y)) return;
        curtainActive = true;
        if (doc.documentElement) doc.documentElement.setAttribute(WALLPAPER_CURTAIN_ATTR, '1');
        onReapplyVars(); onCuratorSync();
      }, 650);
    }

    function clearFocusSink(silent) {
      focusSinkTimer = clrTimer(focusSinkTimer);
      if (!focusSinkActive) return;
      focusSinkActive = false;
      if (doc.documentElement) doc.documentElement.removeAttribute(WALLPAPER_FOCUS_ATTR);
      if (!silent && !isDestroyed() && isEnabled()) { onReapplyVars(); onCuratorSync(); }
    }

    function scheduleFocusSinkRelease(delayMs) {
      focusSinkTimer = clrTimer(focusSinkTimer);
      focusSinkTimer = setTimeout(() => {
        focusSinkTimer = null;
        if (isDestroyed() || !isEnabled()) return;
        const sig = readAgentSignals(), ph = String((sig && sig.phase) || 'idle').toLowerCase();
        if (sig && (sig.streaming || ph === 'running' || ph === 'thinking' || ph === 'working')) return;
        clearFocusSink(false);
      }, Number.isFinite(delayMs) ? delayMs : 2000);
    }

    function engageFocusSink(autoReleaseMs) {
      if (isDestroyed() || !isEnabled()) return;
      if (getActiveSlot()?.advanced?.focusSink === false) { clearFocusSink(false); return; }
      focusSinkTimer = clrTimer(focusSinkTimer);
      const changed = !focusSinkActive;
      focusSinkActive = true;
      if (doc.documentElement) doc.documentElement.setAttribute(WALLPAPER_FOCUS_ATTR, '1');
      if (autoReleaseMs > 0) scheduleFocusSinkRelease(autoReleaseMs);
      if (changed) { onReapplyVars(); onCuratorSync(); }
    }

    function ensurePulseLine() {
      if (isDestroyed() || !doc.body || !isEnabled() || isBrowserHoleActive() || isReducedMotionActive(doc, win)) return null;
      if (pulseLineEl && pulseLineEl.parentElement === doc.body) return pulseLineEl;
      pulseLineEl = mountOverlayDiv(WALLPAPER_PULSE_ID);
      return pulseLineEl;
    }

    function unmountPulseLine() {
      pulseDoneTimer = clrTimer(pulseDoneTimer);
      lastAuraThinking = false;
      if (doc.documentElement) doc.documentElement.removeAttribute(WALLPAPER_PULSE_ATTR);
      if (pulseLineEl) { try { pulseLineEl.remove?.(); } catch {} pulseLineEl = null; }
      try { doc.getElementById?.(WALLPAPER_PULSE_ID)?.remove?.(); } catch {}
    }

    function ensureHitlRim() {
      if (isDestroyed() || !doc.body || !isEnabled() || isBrowserHoleActive() || isPerformanceEcoMode(doc, win) || isPeriodicPickerOpen()) return null;
      if (hitlRimEl && hitlRimEl.parentElement === doc.body) return hitlRimEl;
      hitlRimEl = mountOverlayDiv(WALLPAPER_HITL_RIM_ID);
      return hitlRimEl;
    }

    function unmountHitlRim() {
      if (hitlRimEl) { try { hitlRimEl.remove?.(); } catch {} hitlRimEl = null; }
      try { doc.getElementById?.(WALLPAPER_HITL_RIM_ID)?.remove?.(); } catch {}
    }

    function clearCompletionRipple() {
      rippleTimer = clrTimer(rippleTimer);
      rippleActive = false;
      if (doc.documentElement) doc.documentElement.removeAttribute(THEATER_RIPPLE_ATTR);
      if (rippleRingEl) { try { rippleRingEl.remove?.(); } catch {} rippleRingEl = null; }
      try { doc.getElementById?.(WALLPAPER_RIPPLE_RING_ID)?.remove?.(); } catch {}
    }

    function triggerCompletionRipple(durationMs) {
      if (isDestroyed() || !isEnabled() || isBrowserHoleActive() || isPeriodicPickerOpen()) return false;
      if (shouldPauseDynamic() || isReducedMotionActive(doc, win) || isPerformanceEcoMode(doc, win)) return false;
      const ms = clampNum(durationMs, 240, 900, RIPPLE_DURATION_MS);
      clearCompletionRipple();
      if (doc.body) rippleRingEl = mountOverlayDiv(WALLPAPER_RIPPLE_RING_ID);
      rippleActive = true;
      if (doc.documentElement) doc.documentElement.setAttribute(THEATER_RIPPLE_ATTR, '1');
      if (typeof onCompletionRipple === 'function') { try { onCompletionRipple(ms); } catch {} }
      rippleTimer = setTimeout(clearCompletionRipple, ms);
      return true;
    }

    function detectHitlPrompt(agentSig) {
      const ph = String((agentSig && agentSig.phase) || '').toLowerCase();
      if (ph === 'approval' || ph === 'hitl' || ph === 'waiting-user' || ph === 'needs-approval') return true;
      if (doc.querySelector) {
        try { const el = doc.querySelector(HITL_SELECTORS); if (el && !el.hidden && el.style?.display !== 'none') return true; } catch {}
      }
      return false;
    }

    function syncTheaterAct(agentSigOverride) {
      const html = doc.documentElement;
      if (!html) return '';
      if (isDestroyed() || !isEnabled()) {
        idleCurtainTimer = clrTimer(idleCurtainTimer);
        idleCurtainActive = hitlActive = false; currentAct = '';
        unmountHitlRim(); clearCompletionRipple();
        html.removeAttribute(THEATER_ACT_ATTR);
        return '';
      }
      const sig = agentSigOverride !== undefined ? agentSigOverride : readAgentSignals();
      const slot = getActiveSlot(), metrics = getLayoutMetrics(), ppOpen = isPeriodicPickerOpen();
      const paused = shouldPauseDynamic(), rm = isReducedMotionActive(doc, win), eco = isPerformanceEcoMode(doc, win);
      const phase = String((sig && sig.phase) || 'idle').toLowerCase();
      const isThinking = Boolean(!paused && sig && (phase === 'running' || phase === 'thinking' || phase === 'working' || sig.streaming));
      const isHitl = Boolean(!ppOpen && detectHitlPrompt(sig));
      hitlActive = isHitl;

      let nextAct;
      if (isHitl) { idleCurtainActive = false; nextAct = 'agentic-hitl'; }
      else if (isThinking) { idleCurtainActive = false; nextAct = 'agentic-thinking'; }
      else if (idleCurtainActive && !ppOpen && !rm && !eco && !paused && !focusSinkActive && !isPeekOrSplitActive() && !isBrowserHoleActive() && slot?.advanced?.galleryCurtain !== false) {
        nextAct = 'idle-curtain';
      } else {
        nextAct = metrics && metrics.scene === 'home' ? 'home-editorial' : 'focus-coding';
      }

      if (nextAct === 'agentic-hitl') ensureHitlRim();
      else unmountHitlRim();

      const prevAct = currentAct;
      currentAct = nextAct;
      html.setAttribute(THEATER_ACT_ATTR, nextAct);
      if (prevAct !== nextAct) {
        if (typeof onActChange === 'function') { try { onActChange(nextAct, prevAct); } catch {} }
        onCuratorSync();
      }
      return nextAct;
    }

    function notifyUserActivity() {
      if (isDestroyed() || !isEnabled()) return;
      const wasIdle = idleCurtainActive;
      idleCurtainActive = false;
      idleCurtainTimer = clrTimer(idleCurtainTimer);
      if (wasIdle) syncTheaterAct();
      if (isReducedMotionActive(doc, win) || isPerformanceEcoMode(doc, win) || shouldPauseDynamic() || isPeriodicPickerOpen() || isBrowserHoleActive() || getActiveSlot()?.advanced?.galleryCurtain === false) return;
      idleCurtainTimer = setTimeout(() => {
        idleCurtainTimer = null;
        if (isDestroyed() || !isEnabled() || shouldPauseDynamic() || isPeriodicPickerOpen() || isBrowserHoleActive() || focusSinkActive || isPeekOrSplitActive()) return;
        const sig = readAgentSignals(), ph = String((sig && sig.phase) || 'idle').toLowerCase();
        if (sig && (sig.streaming || ph === 'running' || ph === 'thinking' || ph === 'working' || detectHitlPrompt(sig))) return;
        idleCurtainActive = true;
        syncTheaterAct(sig);
      }, IDLE_CURTAIN_DELAY_MS);
    }

    function syncAgentBreathing(agentSig) {
      const html = doc.documentElement;
      if (!html) return;
      if (!isEnabled()) {
        breathIdleTimer = clrTimer(breathIdleTimer);
        html.removeAttribute(WALLPAPER_BREATH_ATTR);
        unmountPulseLine(); syncTheaterAct(null);
        return;
      }
      const slot = getActiveSlot(), paused = shouldPauseDynamic() || isReducedMotionActive(doc, win);
      const phase = String((agentSig && agentSig.phase) || 'idle').toLowerCase();
      const isThinking = Boolean(!paused && agentSig && (phase === 'running' || phase === 'thinking' || phase === 'working' || agentSig.streaming));
      const isExplicitDone = Boolean(!paused && agentSig && (phase === 'done' || phase === 'complete' || phase === 'long-task-complete'));
      if (isThinking && slot && slot.vibe === 'reactive' && !isPerformanceEcoMode(doc, win)) {
        breathIdleTimer = clrTimer(breathIdleTimer);
        html.setAttribute(WALLPAPER_BREATH_ATTR, '1');
      } else if (html.getAttribute(WALLPAPER_BREATH_ATTR) === '1' && !breathIdleTimer) {
        breathIdleTimer = setTimeout(() => {
          breathIdleTimer = null;
          if (!isDestroyed() && doc.documentElement) doc.documentElement.removeAttribute(WALLPAPER_BREATH_ATTR);
        }, 1200);
      }
      if (isThinking) {
        pulseDoneTimer = clrTimer(pulseDoneTimer);
        lastAuraThinking = true; ensurePulseLine();
        html.setAttribute(WALLPAPER_PULSE_ATTR, 'thinking');
      } else if (!paused && (lastAuraThinking || isExplicitDone)) {
        lastAuraThinking = false; ensurePulseLine();
        html.setAttribute(WALLPAPER_PULSE_ATTR, 'done');
        triggerCompletionRipple(RIPPLE_DURATION_MS);
        pulseDoneTimer = clrTimer(pulseDoneTimer);
        pulseDoneTimer = setTimeout(() => {
          pulseDoneTimer = null;
          if (!isDestroyed() && doc.documentElement && doc.documentElement.getAttribute(WALLPAPER_PULSE_ATTR) === 'done') {
            doc.documentElement.removeAttribute(WALLPAPER_PULSE_ATTR);
          }
        }, 1450);
      } else if (paused) {
        lastAuraThinking = false; pulseDoneTimer = clrTimer(pulseDoneTimer);
        html.removeAttribute(WALLPAPER_PULSE_ATTR);
      }
      if (isThinking && slot?.advanced?.focusSink !== false) engageFocusSink(0);
      else if (!isThinking && focusSinkActive && !focusSinkTimer) scheduleFocusSinkRelease(2000);
      syncTheaterAct(agentSig);
    }

    function teardownAll(releaseCanvas) {
      stopAmbilight(true); clearGalleryCurtain(true); clearFocusSink(true); unmountPulseLine();
      idleCurtainTimer = clrTimer(idleCurtainTimer); breathIdleTimer = clrTimer(breathIdleTimer);
      idleCurtainActive = hitlActive = false; currentAct = '';
      unmountHitlRim(); clearCompletionRipple();
      if (doc.documentElement) {
        doc.documentElement.removeAttribute(WALLPAPER_BREATH_ATTR);
        doc.documentElement.removeAttribute(THEATER_ACT_ATTR);
        doc.documentElement.removeAttribute(THEATER_RIPPLE_ATTR);
      }
      if (releaseCanvas && ambCanvas) { try { ambCanvas.width = ambCanvas.height = 0; } catch {} ambCanvas = ambCtx = null; }
    }

    return {
      seedAmbilightFromDna, canRunAmbilight, syncAmbilightLoop, stopAmbilight,
      clearGalleryCurtain, handleGalleryCurtainMove, clearFocusSink, engageFocusSink, scheduleFocusSinkRelease,
      syncAgentBreathing, syncTheaterAct, notifyUserActivity, triggerCompletionRipple, unmountPulseLine, teardownAll,
      getStatus: () => ({
        ambilightActive, ambilightRunning: Boolean(ambRvfcHandle || ambilightTimer), ambilightMode,
        curtainActive, focusSinkActive, currentAct: currentAct || 'focus-coding',
        hitlActive, rippleActive, idleCurtainActive, hasPulseLine: Boolean(pulseLineEl && pulseLineEl.parentElement),
      }),
    };
  }

  const exported = { isReducedMotionActive, readPerfCaps, isPerformanceEcoMode, isEditableTarget, createLivingStageController };
  G.__agPrismWpLivingStage = exported;
  if (typeof window !== 'undefined') window.__agPrismWpLivingStage = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
