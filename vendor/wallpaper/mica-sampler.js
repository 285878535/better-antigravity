// Obsidian Prism - Channel 7 L1 5-Zone Mica Downsampling & Dirty-Check Sampler
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isFn = (v) => typeof v === 'function';
  const colorMod =
    G.__agPrismWpOpticsColor ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsColor) ||
    (isFn(typeof require !== 'undefined' ? require : null) ? require('./optics-color.js') : null);
  const { clampNum, rgbToOklch, oklchToRgb, rgbTuple } = colorMod;

  const MICA_ATTR = 'data-ag-wp-mica';
  const MICA_VARS = ['--ag-wp-mica-top', '--ag-wp-mica-side', '--ag-wp-mica-aux', '--ag-wp-mica-input', '--ag-wp-mica-read'];
  const MICA_SHELL_SELS = [
    '.agy-shell>div.shrink-0.flex,.agy-inset-shell>div.shrink-0.flex:not(.absolute),.agy-shell>div.shrink-0.flex.bg-sidebar,.agy-inset-shell>div.shrink-0.flex.bg-sidebar:not(.absolute),[data-testid="title-menu-bar"]',
    'first:[data-testid="sidebar-split"]',
    'last:[data-testid="aux-pane-split"]',
    '.surface-composer-card,.ag-cs-home-panel',
    '[data-ag-cs-conv-seat="1"]',
  ];
  const MICA_ZONE_SWATCHES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [12]];
  const MICA_MIN_INTERVAL_MS = 360, MICA_SCROLL_COOLDOWN_MS = 180, MICA_KEY_COOLDOWN_MS = 250;
  const MICA_EMPTY_TTL_MS = 4000, MICA_RGB_DIRTY_TOL = 2;
  const MICA_W1 = 240, MICA_H1 = 135, MICA_W2 = 30, MICA_H2 = 17;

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

  function softenMicaRgb(rgb, isTop) {
    const ok = rgbToOklch(rgb);
    if (isTop) return oklchToRgb(clampNum(0.10 + ok.L * 0.06, 0.10, 0.16, 0.13), clampNum(ok.C * 0.36, 0.004, 0.042, 0.018), ok.H);
    return oklchToRgb(clampNum(0.13 + ok.L * 0.08, 0.13, 0.21, 0.16), clampNum(ok.C * 0.45, 0.006, 0.055, 0.024), ok.H);
  }

  const blendMicaRgb = (p, c) => (p ? [Math.round(p[0] * 0.75 + c[0] * 0.25), Math.round(p[1] * 0.75 + c[1] * 0.25), Math.round(p[2] * 0.75 + c[2] * 0.25)] : c.slice());

  function createMicaSamplerController(ctx) {
    const {
      win, doc, isDestroyed, isEnabled, isBrowserHoleActive, getActiveSlot,
      getMediaEl, getMediaTag, getRenderMode, getIsLivePaused, isLiveSceneWorkerMica,
      isPeekOrSplitActive, isReducedMotion, isEcoMode, isStreamActive, getLastInputAt,
      ensureScrollListener, scheduleRvfcFrame, cancelRvfcLoop, isAmbilightActive, getRvfcHandle,
      getRvfcVideoEl, clearTimer,
    } = ctx;

    let micaCanvas1 = null, micaCtx1 = null, micaCanvas2 = null, micaCtx2 = null, micaTimer = null;
    let micaMode = 'off', micaActive = false, micaSampledOnce = false, micaEma = null;
    let lastMicaRvfcMs = 0, lastMicaVideoEl = null, lastMicaVars = {};
    let micaNodeCache = [null, null, null, null, null];
    let lastMicaRgbs = [null, null, null, null, null];
    let lastMicaNodes = [null, null, null, null, null];
    const micaApplied = new Set();

    const clrT = (t) => (isFn(clearTimer) ? clearTimer(t) : (t ? (() => { try { clearTimeout(t); } catch {} return null; })() : null));
    const isAdmireActive = () => Boolean(doc?.documentElement?.getAttribute?.('data-ag-wp-admire') === '1');
    const isMicaTag = () => { const t = getMediaTag(); return t === 'VIDEO' || t === 'LIVE_SCENE'; };
    const canEnableMica = () => Boolean(
      !isDestroyed() && isEnabled() && isMicaTag() && getRenderMode() !== 'fallback-builtin' &&
      !isEcoMode() && !isReducedMotion() && !isBrowserHoleActive() &&
      !(isFn(isPeekOrSplitActive) && isPeekOrSplitActive()) && !isAdmireActive()
    );
    const isSidecarFocused = () => {
      const ae = doc?.activeElement;
      if (!ae || String(ae.tagName || '').toUpperCase() !== 'IFRAME') return false;
      const tid = String(ae.getAttribute?.('data-testid') || '');
      return tid === 'sidecar-iframe' || tid.includes('sidecar-iframe') || /^plugin:\/\//i.test(String(ae.src || ae.getAttribute?.('src') || ''));
    };
    const isLoopPaused = (m) => {
      if (!m || doc.hidden === true || (isFn(doc.hasFocus) && !doc.hasFocus() && !isSidecarFocused())) return true;
      if (getMediaTag() === 'LIVE_SCENE') return isFn(getIsLivePaused) ? Boolean(getIsLivePaused()) : false;
      return m.paused === true;
    };
    const isMicaFrozen = () => {
      const now = Date.now(), inp = isFn(getLastInputAt) ? getLastInputAt() : null;
      const sAt = Number(inp?.scrollAt) || 0, kAt = Number(inp?.keyAt) || 0;
      return isLoopPaused(getMediaEl()) || isStreamActive() || (now - sAt < MICA_SCROLL_COOLDOWN_MS) || (now - kAt < MICA_KEY_COOLDOWN_MS);
    };

    const isMicaNodeAlive = (n) => Boolean(n && n.isConnected !== false && n.parentNode !== null);
    const clearMicaCache = () => { micaNodeCache = [null, null, null, null, null]; };
    const queryMicaNodes = (sel) => {
      if (!isFn(doc.querySelectorAll)) return [];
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
            else if (!(item.classList?.contains?.('absolute') || (typeof item.className === 'string' && /\babsolute\b/.test(item.className)))) res.push(item);
          }
        } catch {}
      }
      return res;
    };

    const getMicaNodes = (i) => {
      const c = micaNodeCache[i];
      if (Array.isArray(c) && c.length > 0 && c.every(isMicaNodeAlive)) return c;
      const now = Date.now();
      if (c && c.empty === true && (now - c.at) < MICA_EMPTY_TTL_MS) return [];
      const n = queryMicaNodes(MICA_SHELL_SELS[i]);
      micaNodeCache[i] = n.length > 0 ? n : { empty: true, at: now };
      return n;
    };

    const releaseMicaCanvases = () => {
      if (micaCanvas1) { try { micaCanvas1.width = micaCanvas1.height = 0; } catch {} micaCanvas1 = micaCtx1 = null; }
      if (micaCanvas2) { try { micaCanvas2.width = micaCanvas2.height = 0; } catch {} micaCanvas2 = micaCtx2 = null; }
    };

    function clearMicaDom() {
      lastMicaVars = {};
      lastMicaRgbs = [null, null, null, null, null];
      lastMicaNodes = [null, null, null, null, null];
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
      micaTimer = clrT(micaTimer); micaMode = 'off';
      if (!(isFn(isAmbilightActive) && isAmbilightActive())) cancelRvfcLoop?.();
      if (clearVars) {
        micaActive = micaSampledOnce = false; micaEma = lastMicaVideoEl = null; lastMicaRvfcMs = 0;
        clearMicaDom();
      }
    }

    const sameNodes = (prev, cur) => {
      if (!Array.isArray(prev) || prev.length !== cur.length) return false;
      for (let j = 0; j < cur.length; j++) if (prev[j] !== cur[j]) return false;
      return true;
    };
    const isZoneRgbClean = (zoneIdx, nextEma) => {
      const prev = lastMicaRgbs[zoneIdx];
      if (!prev) return false;
      const sw = MICA_ZONE_SWATCHES[zoneIdx];
      for (let j = 0; j < sw.length; j++) {
        const a = nextEma[sw[j]], b = prev[j];
        if (!a || !b) return false;
        if (Math.abs(a[0] - b[0]) > MICA_RGB_DIRTY_TOL || Math.abs(a[1] - b[1]) > MICA_RGB_DIRTY_TOL || Math.abs(a[2] - b[2]) > MICA_RGB_DIRTY_TOL) return false;
      }
      return true;
    };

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
      const nextEma = boxes.map((b, i) => blendMicaRgb(micaEma?.[i], softenMicaRgb(sampleRegionAvg(data, effW, effH, b[0], b[1], b[2], b[3]) || fb, i < 3)));
      micaEma = nextEma; micaSampledOnce = true;
      const html = doc.documentElement;
      if (html && html.getAttribute?.(MICA_ATTR) !== '1') html.setAttribute?.(MICA_ATTR, '1');
      const mkLin = (deg, a, i0, i1, i2) => `linear-gradient(${deg}deg,rgba(${rgbTuple(nextEma[i0])},${a}) 0%,rgba(${rgbTuple(nextEma[i1])},${a}) 50%,rgba(${rgbTuple(nextEma[i2])},${a}) 100%)`;
      const fmtVal = (i) => (
        i === 0 ? mkLin(90, '0.82', 0, 1, 2)
          : i === 1 ? mkLin(180, '0.76', 3, 4, 5)
            : i === 2 ? mkLin(180, '0.76', 6, 7, 8)
              : i === 3 ? mkLin(90, '0.80', 9, 10, 11)
                : `radial-gradient(88% 72% at 50% 48%,rgba(${rgbTuple(nextEma[12])},0.50) 0%,rgba(${rgbTuple(nextEma[12])},0.22) 100%)`
      );
      for (let i = 0; i < MICA_VARS.length; i++) {
        const nodes = getMicaNodes(i);
        const p = MICA_VARS[i], v = fmtVal(i);
        lastMicaVars[p] = v;
        if (nodes.length === 0) { lastMicaNodes[i] = null; continue; }
        if (sameNodes(lastMicaNodes[i], nodes) && nodes.every((n) => micaApplied.has(n)) && isZoneRgbClean(i, nextEma)) continue;
        lastMicaNodes[i] = nodes.slice();
        lastMicaRgbs[i] = MICA_ZONE_SWATCHES[i].map((idx) => nextEma[idx].slice());
        for (const node of nodes) {
          if (!node?.style?.setProperty) continue;
          micaApplied.add(node);
          if (!node.style.getPropertyValue || node.style.getPropertyValue(p) !== v) node.style.setProperty(p, v);
        }
      }
      return true;
    }

    function reapplyCachedMicaNodes() {
      if (!micaSampledOnce) return;
      for (let i = 0; i < MICA_VARS.length; i++) {
        const p = MICA_VARS[i], v = lastMicaVars[p];
        if (!v) continue;
        const nodes = getMicaNodes(i);
        if (nodes.length === 0) { lastMicaNodes[i] = null; continue; }
        if (sameNodes(lastMicaNodes[i], nodes) && nodes.every((n) => micaApplied.has(n))) continue;
        lastMicaNodes[i] = nodes.slice();
        for (const node of nodes) {
          if (!node?.style?.setProperty) continue;
          micaApplied.add(node);
          if (!node.style.getPropertyValue || node.style.getPropertyValue(p) !== v) node.style.setProperty(p, v);
        }
      }
    }

    function applyExternalMicaPixels(rgba, w, h) {
      if (!canEnableMica() || !rgba || rgba.length < 16) return false;
      ensureScrollListener?.(); micaActive = true; micaTimer = clrT(micaTimer);
      micaMode = isLoopPaused(getMediaEl()) ? 'frozen' : 'worker';
      if (micaSampledOnce && isMicaFrozen()) { reapplyCachedMicaNodes(); return false; }
      return applyMicaRgba(rgba, w, h);
    }

    function sampleMicaFrame(allowInitial) {
      if (!canEnableMica()) return false;
      const mediaEl = getMediaEl();
      const initial = Boolean(allowInitial || !micaSampledOnce);
      if (!initial && isMicaFrozen()) return false;
      if (doc.hidden === true) return false;
      if (getMediaTag() === 'LIVE_SCENE') {
        if (!mediaEl || !(Number(mediaEl.width) > 0 && Number(mediaEl.height) > 0)) return false;
        if (initial && isFn(getIsLivePaused) && getIsLivePaused()) return false;
      } else if (!mediaEl || (typeof mediaEl.readyState === 'number' && mediaEl.readyState < 2)) return false;
      try {
        if (!micaCanvas1 && isFn(doc.createElement)) {
          micaCanvas1 = doc.createElement('canvas'); micaCanvas1.width = MICA_W1; micaCanvas1.height = MICA_H1;
          micaCtx1 = micaCanvas1.getContext?.('2d', { willReadFrequently: true }) || null;
          if (micaCtx1) { try { micaCtx1.imageSmoothingEnabled = true; } catch {} }
        }
        if (!micaCanvas2 && isFn(doc.createElement)) {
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

    function onMicaTick() {
      micaTimer = null;
      if (!canEnableMica()) { stopMica(true); return; }
      if (isLoopPaused(getMediaEl())) { micaMode = 'frozen'; return; }
      sampleMicaFrame(!micaSampledOnce);
      if (canEnableMica() && !isLoopPaused(getMediaEl())) micaTimer = setTimeout(onMicaTick, MICA_MIN_INTERVAL_MS);
      else micaMode = canEnableMica() ? 'frozen' : 'off';
    }

    function syncMicaLoop() {
      if (!canEnableMica()) { stopMica(true); return; }
      const html = doc.documentElement, mediaEl = getMediaEl(), wasActive = micaActive;
      ensureScrollListener?.(); micaActive = true;
      if (mediaEl !== lastMicaVideoEl) {
        lastMicaVideoEl = mediaEl; micaSampledOnce = false; micaEma = null; lastMicaRvfcMs = 0; lastMicaRgbs = [null, null, null, null, null]; lastMicaVars = {};
        if (html && (!html.hasAttribute || html.hasAttribute(MICA_ATTR))) html.removeAttribute?.(MICA_ATTR);
      }
      if (getMediaTag() === 'LIVE_SCENE' && isFn(isLiveSceneWorkerMica) && isLiveSceneWorkerMica()) {
        micaTimer = clrT(micaTimer);
        if (!(isFn(isAmbilightActive) && isAmbilightActive())) cancelRvfcLoop?.();
        if (micaSampledOnce) {
          if (html && html.getAttribute?.(MICA_ATTR) !== '1') html.setAttribute?.(MICA_ATTR, '1');
          reapplyCachedMicaNodes();
        }
        micaMode = isLoopPaused(mediaEl) ? 'frozen' : 'worker';
        return;
      }
      if (!micaSampledOnce) sampleMicaFrame(true);
      else {
        if (html && html.getAttribute?.(MICA_ATTR) !== '1') html.setAttribute?.(MICA_ATTR, '1');
        reapplyCachedMicaNodes();
        if (!wasActive && !isMicaFrozen()) sampleMicaFrame(false);
      }
      if (isLoopPaused(mediaEl)) { micaTimer = clrT(micaTimer); if (!(isFn(isAmbilightActive) && isAmbilightActive())) cancelRvfcLoop?.(); micaMode = 'frozen'; return; }
      if (mediaEl && isFn(mediaEl.requestVideoFrameCallback)) {
        micaTimer = clrT(micaTimer); micaMode = 'rvfc';
        const rvfcH = isFn(getRvfcHandle) ? getRvfcHandle() : 0, rvfcV = isFn(getRvfcVideoEl) ? getRvfcVideoEl() : null;
        if (!rvfcH || rvfcV !== mediaEl) { cancelRvfcLoop?.(); scheduleRvfcFrame?.(mediaEl); }
      } else {
        if (!(isFn(isAmbilightActive) && isAmbilightActive())) cancelRvfcLoop?.();
        micaMode = 'timer';
        if (!micaTimer) micaTimer = setTimeout(onMicaTick, MICA_MIN_INTERVAL_MS);
      }
    }

    return {
      canEnableMica, syncMicaLoop, stopMica, applyMicaRgba, applyExternalMicaPixels, sampleMicaFrame, clearMicaDom, clearMicaCache, releaseMicaCanvases, isLoopPaused,
      onRvfcBind: (videoEl) => { if (micaActive && !isLoopPaused(videoEl)) micaMode = 'rvfc'; },
      onRvfcTick: (ts) => {
        const micaOk = canEnableMica();
        if (micaOk && (!micaSampledOnce || lastMicaRvfcMs === 0 || ts - lastMicaRvfcMs >= MICA_MIN_INTERVAL_MS || ts < lastMicaRvfcMs)) { lastMicaRvfcMs = ts; sampleMicaFrame(!micaSampledOnce); }
        if (!micaOk && micaActive) stopMica(true);
        return canEnableMica() && !isLoopPaused(getMediaEl());
      },
      onRvfcIdle: () => { micaMode = canEnableMica() ? 'frozen' : 'off'; },
      getStatusSlice: (rvfcHandle) => ({
        micaActive,
        micaRunning: Boolean(micaActive && ((micaMode === 'rvfc' && rvfcHandle) || micaTimer || micaMode === 'worker')),
        micaMode,
      }),
    };
  }

  const exported = {
    MICA_ATTR, MICA_VARS, MICA_SHELL_SELS, MICA_MIN_INTERVAL_MS, MICA_SCROLL_COOLDOWN_MS, MICA_KEY_COOLDOWN_MS,
    MICA_EMPTY_TTL_MS, MICA_RGB_DIRTY_TOL, MICA_W1, MICA_H1, MICA_W2, MICA_H2,
    sampleRegionAvg, softenMicaRgb, blendMicaRgb, createMicaSamplerController,
  };
  G.__agPrismWpMicaSampler = exported;
  if (typeof window !== 'undefined') window.__agPrismWpMicaSampler = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
