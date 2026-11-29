// Obsidian Prism — Wallpaper Studio API 与断线重连防乱序同步客户端（挂载 window.__prismStudio.api）
(function () {
  'use strict';
  const PS = (window.__prismStudio = window.__prismStudio || {});

  const REFRESH_RETRY_DELAYS = [600, 1500, 3000, 3000];
  const DEFAULT_FETCH_TIMEOUT_MS = 6000;
  const SCAN_STEAM_TIMEOUT_MS = 12000;
  const PICK_MEDIA_TIMEOUT_MS = 125000;
  const CLIENT_SESSION_ID = `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const WRITE_ACTIONS = new Set(['set-config', 'select-steam', 'select-recent', 'pick-media', 'clear-media']);
  const inFlightSelectControllers = new Set();
  let directBaseFailed = false;
  let directBaseVerified = false;

  function coerceToken(val) {
    return typeof val === 'string' && val.trim() ? val.trim() : '';
  }

  function resolveDirectBaseUrl() {
    const st = PS.state && PS.state.state;
    const fromState = typeof st?.studioBaseUrl === 'string' ? st.studioBaseUrl.trim().replace(/\/+$/, '') : '';
    if (/^http:\/\/127\.0\.0\.1:\d{1,5}$/i.test(fromState)) return fromState;
    try {
      const host = String((window.location && window.location.hostname) || '').trim();
      const m = /--daemon-(\d+)$/i.exec(host);
      if (m) {
        const port = Number(m[1]);
        if (Number.isInteger(port) && port >= 1 && port <= 65535) {
          return `http://127.0.0.1:${port}`;
        }
      }
    } catch {}
    return '';
  }

  function getApiBaseUrl() {
    return directBaseFailed ? '' : resolveDirectBaseUrl();
  }

  function buildStudioUrl(pathStr) {
    const raw = String(pathStr || '').trim();
    if (!raw) return '';
    if (/^(?:https?:|data:|blob:)/i.test(raw)) return raw;
    const rel = raw.startsWith('/') ? raw : `/${raw}`;
    const base = getApiBaseUrl();
    return base ? `${base}${rel}` : rel;
  }

  function resolveUiToken() {
    try {
      const qs = coerceToken(new URLSearchParams(window.location.search).get('token'));
      if (qs) return qs;
    } catch {}
    try {
      if (window.antigravity && typeof window.antigravity.getSidecarToken === 'function') {
        const tok = coerceToken(window.antigravity.getSidecarToken());
        if (tok) return tok;
      }
    } catch {}
    try {
      if (window.sidecar) {
        if (typeof window.sidecar.getToken === 'function') {
          const tok = coerceToken(window.sidecar.getToken());
          if (tok) return tok;
        }
        const uiTok = coerceToken(window.sidecar.uiToken);
        if (uiTok) return uiTok;
        const tokProp = coerceToken(window.sidecar.token);
        if (tokProp) return tokProp;
      }
    } catch {}
    return coerceToken(window.__SIDECAR_UI_TOKEN__);
  }

  function abortInFlightSelects() {
    for (const ctrl of inFlightSelectControllers) {
      try { ctrl.abort(); } catch {}
    }
    inFlightSelectControllers.clear();
  }

  function nextMutationSeq() {
    abortInFlightSelects();
    const st = PS.state.state;
    st.mutationSeq = (st.mutationSeq || 0) + 1;
    return st.mutationSeq;
  }

  function isLatestMutationSeq(seq) {
    const st = PS.state.state;
    return Number(seq) === (st.mutationSeq || 0);
  }

  function buildMediaUrl(route, id) {
    const st = PS.state.state;
    const rel = `/api/wallpaper/media/${route}/${encodeURIComponent(String(id || ''))}`;
    const withTok = st.uiToken ? `${rel}?token=${encodeURIComponent(st.uiToken)}` : rel;
    return buildStudioUrl(withTok);
  }

  function buildHeaders(hasJsonBody) {
    const st = PS.state.state;
    const h = {};
    if (hasJsonBody) h['Content-Type'] = 'application/json';
    if (st.uiToken) h['x-sidecar-token'] = st.uiToken;
    return h;
  }

  async function parseJsonResponse(res) {
    let body = null;
    try { body = await res.json(); } catch {}
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.isNetworkError = false;
      err.httpStatus = res.status;
      err.responseBody = body;
      throw err;
    }
    return body;
  }

  async function fetchWithTimeout(url, fetchOpts, opts) {
    const timeoutMs = Number(opts && opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : DEFAULT_FETCH_TIMEOUT_MS;
    const userCtrl = opts && opts.userCtrl ? opts.userCtrl : null;
    const combinedCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    let timedOut = false;
    let userAborted = false;
    let timerId = null;

    const onUserAbort = () => {
      userAborted = true;
      if (combinedCtrl) { try { combinedCtrl.abort(); } catch {} }
    };
    if (userCtrl && userCtrl.signal) {
      if (userCtrl.signal.aborted) {
        const ae = new Error('Aborted');
        ae.name = 'AbortError';
        ae.isUserAbort = true;
        throw ae;
      }
      userCtrl.signal.addEventListener('abort', onUserAbort, { once: true });
    }

    const finalOpts = combinedCtrl ? { ...fetchOpts, signal: combinedCtrl.signal } : { ...fetchOpts };
    try {
      const fetchPromise = fetch(url, finalOpts);
      const timeoutPromise = new Promise((_, reject) => {
        timerId = window.setTimeout(() => {
          timedOut = true;
          if (combinedCtrl) { try { combinedCtrl.abort(); } catch {} }
          const te = new Error(`Request timeout (${timeoutMs}ms)`);
          te.name = 'TimeoutError';
          te.isTimeout = true;
          te.isNetworkError = true;
          reject(te);
        }, timeoutMs);
      });
      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (cause) {
      if (userAborted || (userCtrl && userCtrl.signal && userCtrl.signal.aborted)) {
        const ae = new Error('Aborted');
        ae.name = 'AbortError';
        ae.isUserAbort = true;
        throw ae;
      }
      if (timedOut || (cause && cause.isTimeout)) {
        const te = new Error(`Request timeout (${timeoutMs}ms)`);
        te.name = 'TimeoutError';
        te.isTimeout = true;
        te.isNetworkError = true;
        throw te;
      }
      throw cause;
    } finally {
      if (timerId !== null) window.clearTimeout(timerId);
      if (userCtrl && userCtrl.signal) {
        try { userCtrl.signal.removeEventListener('abort', onUserAbort); } catch {}
      }
    }
  }

  async function fetchWithDirectFallback(relUrl, fetchOpts, opts) {
    const directBase = getApiBaseUrl();
    if (directBase) {
      try {
        const res = await fetchWithTimeout(`${directBase}${relUrl}`, fetchOpts, opts);
        directBaseVerified = true;
        return res;
      } catch (err) {
        if (err && err.isUserAbort) throw err;
        if (!directBaseVerified) {
          directBaseFailed = true;
          return fetchWithTimeout(relUrl, fetchOpts, opts);
        }
        throw err;
      }
    }
    return fetchWithTimeout(relUrl, fetchOpts, opts);
  }

  async function apiGetState() {
    const st = PS.state.state;
    const freshTok = resolveUiToken();
    if (freshTok) st.uiToken = freshTok;
    const relUrl = st.uiToken ? `/api/wallpaper/state?token=${encodeURIComponent(st.uiToken)}` : '/api/wallpaper/state';
    let res;
    try {
      res = await fetchWithDirectFallback(
        relUrl,
        { method: 'GET', headers: buildHeaders(false), cache: 'no-store' },
        { timeoutMs: DEFAULT_FETCH_TIMEOUT_MS }
      );
    } catch (cause) {
      const err = new Error(cause && cause.message ? cause.message : 'Network error');
      err.isNetworkError = true;
      if (cause && cause.isTimeout) err.isTimeout = true;
      throw err;
    }
    return parseJsonResponse(res);
  }

  async function apiAction(action, payload, opts) {
    const st = PS.state.state;
    const options = opts && typeof opts === 'object' ? opts : {};
    const freshTok = resolveUiToken();
    if (freshTok) st.uiToken = freshTok;
    const relUrl = st.uiToken ? `/api/wallpaper?token=${encodeURIComponent(st.uiToken)}` : '/api/wallpaper';

    const basePayload = payload && typeof payload === 'object' ? payload : {};
    const reqBody = { action, payload: basePayload };
    if (WRITE_ACTIONS.has(action)) {
      const explicitSeq = Number(options.mutationSeq);
      const seqVal = Number.isInteger(explicitSeq) && explicitSeq > 0
        ? explicitSeq
        : (st.mutationSeq > 0 ? st.mutationSeq : (st.mutationSeq = 1));
      reqBody.payload = { ...basePayload, clientSessionId: CLIENT_SESSION_ID, clientMutationSeq: seqVal };
      reqBody.clientSessionId = CLIENT_SESSION_ID;
      reqBody.clientMutationSeq = seqVal;
    }

    let ctrl = null;
    const fetchOpts = {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify(reqBody),
    };
    if (options.abortable === true && typeof AbortController === 'function') {
      ctrl = new AbortController();
      inFlightSelectControllers.add(ctrl);
    }
    const timeoutMs = Number(options.timeoutMs) > 0
      ? Number(options.timeoutMs)
      : (action === 'pick-media' ? PICK_MEDIA_TIMEOUT_MS : action === 'scan-steam' ? SCAN_STEAM_TIMEOUT_MS : DEFAULT_FETCH_TIMEOUT_MS);

    let res;
    try {
      res = await fetchWithDirectFallback(relUrl, fetchOpts, { userCtrl: ctrl, timeoutMs });
      if (ctrl && ctrl.signal.aborted) return { ok: false, aborted: true };
      return await parseJsonResponse(res);
    } catch (cause) {
      if ((cause && cause.isUserAbort) || (ctrl && ctrl.signal.aborted)) {
        return { ok: false, aborted: true };
      }
      if (cause && cause.isNetworkError === false) throw cause;
      const err = new Error(cause && cause.message ? cause.message : 'Network error');
      err.isNetworkError = true;
      if (cause && cause.isTimeout) err.isTimeout = true;
      throw err;
    } finally {
      if (ctrl) inFlightSelectControllers.delete(ctrl);
    }
  }

  function stripLegacyTopMediaFields(obj) {
    if (!obj || typeof obj !== 'object') return {};
    const clean = JSON.parse(JSON.stringify(obj));
    delete clean.mediaPath;
    delete clean.path;
    delete clean.mediaType;
    return clean;
  }

  function buildConfigPayload(patch) {
    if (patch && typeof patch === 'object') return stripLegacyTopMediaFields(patch);
    const cfg = PS.state.state.config;
    const out = {
      enabled: Boolean(cfg.enabled),
      syncLightDarkSlot: Boolean(cfg.syncLightDarkSlot),
      pauseOnBlur: Boolean(cfg.pauseOnBlur),
      slots: JSON.parse(JSON.stringify(cfg.slots)),
      mediaRecipes: JSON.parse(JSON.stringify(cfg.mediaRecipes || {})),
    };
    if (cfg.steam && typeof cfg.steam.filter === 'string') {
      out.steam = { filter: cfg.steam.filter };
    }
    return out;
  }

  function commitConfigImmediate(arg1, arg2) {
    const st = PS.state.state;
    let patchObj = null;
    let options = {};
    if (arg2 && typeof arg2 === 'object') {
      patchObj = arg1 && typeof arg1 === 'object' ? arg1 : null;
      options = arg2;
    } else if (arg1 && typeof arg1 === 'object') {
      const hasCtrlKey = 'patch' in arg1 || 'rollbackEnabled' in arg1 || 'rollbackFn' in arg1 || 'mutationSeq' in arg1;
      if (hasCtrlKey) {
        options = arg1;
        patchObj = arg1.patch && typeof arg1.patch === 'object' ? arg1.patch : null;
      } else {
        patchObj = arg1;
      }
    }
    if (st.syncTimer) {
      window.clearTimeout(st.syncTimer);
      st.syncTimer = null;
    }
    st.pendingConfigSync = false;

    const mySeq = ++st.syncSeq;
    st.syncQueued = true;
    st.syncQueuedPatch = patchObj ? stripLegacyTopMediaFields(patchObj) : null;
    const explicitMutSeq = Number(options.mutationSeq);
    st.syncQueuedMutationSeq = Number.isInteger(explicitMutSeq) && explicitMutSeq > 0 ? explicitMutSeq : null;
    const hasRollback = typeof options.rollbackEnabled === 'boolean' || typeof options.rollbackFn === 'function';
    st.syncQueuedRollback = hasRollback
      ? {
          seq: mySeq,
          prevEnabled: typeof options.rollbackEnabled === 'boolean' ? options.rollbackEnabled : null,
          fn: typeof options.rollbackFn === 'function' ? options.rollbackFn : null,
        }
      : null;

    if (st.syncInFlight && st._syncLoopPromise) {
      return st._syncLoopPromise;
    }

    st._syncLoopPromise = (async () => {
      let lastOk = true;
      try {
        st.syncInFlight = true;
        while (st.syncQueued) {
          st.syncQueued = false;
          const sendSeq = st.syncSeq;
          const queuedPatch = st.syncQueuedPatch;
          const sendMutSeq = st.syncQueuedMutationSeq;
          st.syncQueuedPatch = null;
          st.syncQueuedMutationSeq = null;
          const rollbackInfo =
            st.syncQueuedRollback && st.syncQueuedRollback.seq === sendSeq ? st.syncQueuedRollback : null;
          if (rollbackInfo) st.syncQueuedRollback = null;

          const freshTok = resolveUiToken();
          if (freshTok) st.uiToken = freshTok;
          const payload = buildConfigPayload(queuedPatch);

          let res = null;
          let networkFailed = false;
          let lastErrorMsg = '';
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              if (attempt > 0) {
                await new Promise((resolve) => window.setTimeout(resolve, 350));
                const retryTok = resolveUiToken();
                if (retryTok) st.uiToken = retryTok;
              }
              const candidate = await apiAction('set-config', payload, sendMutSeq ? { mutationSeq: sendMutSeq } : {});
              networkFailed = false;
              res = candidate && typeof candidate === 'object' ? candidate : { ok: false };
              if (res.ok === false && typeof res.error === 'string') lastErrorMsg = res.error;
              break;
            } catch (err) {
              if (err && err.isNetworkError === false && typeof err.httpStatus === 'number' && err.httpStatus >= 400 && err.httpStatus < 500) {
                networkFailed = false;
                res = err.responseBody && typeof err.responseBody === 'object'
                  ? { ok: false, ...err.responseBody }
                  : { ok: false };
                if (typeof res.error === 'string') lastErrorMsg = res.error;
                break;
              }
              networkFailed = true;
            }
          }

          if (sendSeq !== st.syncSeq) continue;
          if (res && (res.stale || res.aborted)) continue;

          if (res && res.ok) {
            lastOk = true;
            st.offlineMode = false;
            st.lastFullSyncAt = Date.now();
            if (st.refreshRetryTimer) {
              window.clearTimeout(st.refreshRetryTimer);
              st.refreshRetryTimer = null;
            }
            st.refreshRetryAttempt = 0;
            if (res.diagnostics) st.diagnostics = res.diagnostics;
            if (typeof res.themeOverride === 'string') st.themeOverride = PS.state.normalizeThemeOverride(res.themeOverride);
            if ((res.hostTheme === 'dark' || res.hostTheme === 'light') && res.hostTheme !== st.hostTheme) {
              PS.state.applyHostThemeMessage(res.hostTheme, { coarseFallback: true });
            }
            if (res.config) {
              if (st.isDragging) {
                const norm = PS.state.normalizeConfig(res.config);
                if (res.config.library) st.config.library = norm.library;
              } else {
                const getSig = PS.gallery && typeof PS.gallery.getGalleryDataSignature === 'function'
                  ? PS.gallery.getGalleryDataSignature
                  : null;
                const prevSig = getSig ? getSig() : '';
                PS.state.applyServerConfig(res.config);
                const nextSig = getSig ? getSig() : '';
                PS.app.renderTopbar();
                PS.app.renderConsole();
                PS.app.renderAdvancedDrawer();
                if (prevSig && prevSig === nextSig && typeof PS.gallery.syncSelectionClasses === 'function') {
                  PS.gallery.syncSelectionClasses();
                } else {
                  PS.gallery.renderActiveGalleryTab();
                }
              }
            }
            PS.app.renderContrastHint();
          } else {
            lastOk = false;
            if (networkFailed) st.offlineMode = true;
            else st.offlineMode = false;

            if (res && res.diagnostics) st.diagnostics = { ...st.diagnostics, ...res.diagnostics };
            if (res && res.config) {
              PS.state.applyServerConfig(res.config);
            } else if (rollbackInfo) {
              if (typeof rollbackInfo.fn === 'function') rollbackInfo.fn();
              else if (typeof rollbackInfo.prevEnabled === 'boolean') st.config.enabled = rollbackInfo.prevEnabled;
            }
            PS.app.renderAll();
            if (typeof PS.gallery.syncSelectionClasses === 'function') PS.gallery.syncSelectionClasses();
            else PS.gallery.renderActiveGalleryTab();
            PS.app.showToast(lastErrorMsg || PS.i18n.t('toastActionFailed'));
          }
        }
      } finally {
        st.syncInFlight = false;
        st._syncLoopPromise = null;
      }
      return lastOk;
    })();

    return st._syncLoopPromise;
  }

  function scheduleConfigSync() {
    const st = PS.state.state;
    st.pendingConfigSync = true;
    if (st.syncTimer) return;
    st.syncTimer = window.setTimeout(() => {
      st.syncTimer = null;
      if (st.pendingConfigSync) void commitConfigImmediate();
    }, 24);
  }

  async function refreshFullState(opts) {
    const st = PS.state.state;
    const options = opts && typeof opts === 'object' ? opts : {};
    if (options.resetRetries) {
      st.refreshRetryAttempt = 0;
      if (st.refreshRetryTimer) {
        window.clearTimeout(st.refreshRetryTimer);
        st.refreshRetryTimer = null;
      }
    }
    if (options.silent && (st.isDragging || st.syncInFlight || st.pendingConfigSync || st.pendingSteamId)) {
      return;
    }
    const startSeq = st.syncSeq;
    const startMutSeq = st.mutationSeq || 0;
    try {
      const data = await apiGetState();
      if (st.refreshRetryTimer) {
        window.clearTimeout(st.refreshRetryTimer);
        st.refreshRetryTimer = null;
      }
      st.refreshRetryAttempt = 0;
      st.offlineMode = false;
      st.lastFullSyncAt = Date.now();
      if (st.syncSeq !== startSeq || (st.mutationSeq || 0) !== startMutSeq || st.isDragging || st.syncInFlight) return;
      PS.state.applyStateResponse(data);
      PS.app.renderAll();
      PS.app.notifyParentStudioReady();
      if (st.config.steam.authorizedRoot && !st.steamItems.length) {
        void PS.gallery.handleScanSteam(false);
      }
    } catch (err) {
      if (!err || err.isNetworkError !== false) st.offlineMode = true;
      if (!options.silent) PS.app.renderAll();
      if (st.refreshRetryAttempt < REFRESH_RETRY_DELAYS.length) {
        const delay = REFRESH_RETRY_DELAYS[st.refreshRetryAttempt++];
        if (st.refreshRetryTimer) window.clearTimeout(st.refreshRetryTimer);
        st.refreshRetryTimer = window.setTimeout(() => {
          st.refreshRetryTimer = null;
          void refreshFullState({ silent: options.silent });
        }, delay);
      }
    }
  }

  async function dispatchUiCommand(payload) {
    try {
      const res = await apiAction('dispatch-ui', payload);
      if (res && res.ok !== false) PS.state.state.offlineMode = false;
    } catch {
      PS.app.showToast(PS.i18n.t('toastActionFailed'));
    }
  }

  async function setHostTheme(mode) {
    const cleanMode = mode === 'dark' || mode === 'light' || mode === 'auto' ? mode : 'toggle';
    return apiAction('set-theme', { mode: cleanMode });
  }

  function maybeSyncOnResume() {
    const st = PS.state.state;
    if (st.isDragging || st.syncInFlight || st.pendingConfigSync || st.pendingSteamId) return;
    if (Date.now() - st.lastFullSyncAt < 1500) return;
    void refreshFullState({ silent: true, resetRetries: true });
  }

  PS.api = {
    DEFAULT_FETCH_TIMEOUT_MS,
    resolveUiToken,
    resolveDirectBaseUrl,
    getApiBaseUrl,
    buildStudioUrl,
    nextMutationSeq,
    bumpMutationSeq: nextMutationSeq,
    isLatestMutationSeq,
    buildMediaUrl,
    buildHeaders,
    apiGetState,
    apiAction,
    buildConfigPayload,
    commitConfigImmediate,
    scheduleConfigSync,
    refreshFullState,
    dispatchUiCommand,
    setHostTheme,
    maybeSyncOnResume,
  };
})();
