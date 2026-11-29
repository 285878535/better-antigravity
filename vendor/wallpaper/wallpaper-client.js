// Obsidian Prism — Channel 7 L0 Lightweight Wallpaper Probe & Bridge Shell
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WALLPAPER_ROOT_ID = 'ag-prism-wallpaper-root';
  const WALLPAPER_STYLE_ID = 'ag-prism-wallpaper-css';
  const WALLPAPER_HTML_ATTR = 'data-ag-prism-wallpaper';
  const WALLPAPER_HOLE_ATTR = 'data-ag-prism-wallpaper-hole';
  const DEFAULT_RPC_TIMEOUT_MS = 10000;
  const PICK_RPC_TIMEOUT_MS = 125000;
  const FORBIDDEN_RECIPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_CLIENT_RECIPES = 64;
  const NO_TR_ATTRS = [['translate', 'no'], ['data-no-translate', 'true'], ['data-ag-localization-skip', 'true'], ['data-agy-no-translate', 'true'], ['data-antigravity-zh-skip', '1'], ['data-ag-no-i18n', '']];
  const L0_CSS_VARS = ['--ag-prism-wp-opacity', '--ag-prism-wp-blur', '--ag-prism-wp-filter', '--ag-prism-wp-blur-pad', '--ag-prism-wp-dim', '--ag-prism-wp-fit'];

  const L0_FALLBACK_CSS = [
    '@property --ag-prism-wp-opacity{syntax:"<number>";inherits:false;initial-value:0.28}',
    '@property --ag-prism-wp-blur{syntax:"<length>";inherits:false;initial-value:4px}',
    '@property --ag-prism-wp-filter{syntax:"*";inherits:false;initial-value:blur(4px)}',
    '@property --ag-prism-wp-blur-pad{syntax:"<length>";inherits:false;initial-value:0px}',
    '@property --ag-prism-wp-dim{syntax:"<number>";inherits:false;initial-value:0.45}',
    '@property --ag-prism-wp-fit{syntax:"cover | contain";inherits:false;initial-value:cover}',
    '#ag-prism-wallpaper-root{position:fixed;inset:0;z-index:-1;background:var(--body-background,var(--background,#0B0B0E));pointer-events:none;overflow:hidden;contain:strict;opacity:0;visibility:hidden;transition:opacity 180ms ease;}',
    'html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root{opacity:1;visibility:visible;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-media{position:absolute;inset:calc(-1 * var(--ag-prism-wp-blur-pad,0px));width:calc(100% + 2 * var(--ag-prism-wp-blur-pad,0px));height:calc(100% + 2 * var(--ag-prism-wp-blur-pad,0px));object-fit:var(--ag-prism-wp-fit,cover);object-position:center;opacity:var(--ag-prism-wp-opacity,0.28);filter:var(--ag-prism-wp-filter,blur(4px));transform:translateZ(0);pointer-events:none;user-select:none;display:block;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-dim{position:absolute;inset:0;pointer-events:none;background-color:rgba(8,10,14,var(--ag-prism-wp-dim,0.45));}',
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])>body:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background:transparent !important;background-color:transparent !important;}',
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) :is(.agy-shell,.agy-inset-shell,.agy-sheet,[data-ag-cs-home-sheet="1"],[data-main-content-body]):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background:transparent !important;background-color:transparent !important;}',
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) [data-testid="plugin-theme-home-wallpaper"],html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) .ag-cs-ripple-host{display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}',
    'body[data-has-browser-hole="true"] #ag-prism-wallpaper-root,body[data-has-drawer-browser-hole="true"] #ag-prism-wallpaper-root,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wallpaper-root{display:none !important;visibility:hidden !important;opacity:0 !important;}',
  ].join('\n');

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const str = (v, fb = '') => (typeof v === 'string' ? v : fb);
  const bool = (v, fb) => (v === undefined ? fb : Boolean(v));
  const oneOf = (v, arr, fb) => (arr.includes(v) ? v : fb);
  const clampNum = (val, min, max, fb) => { const n = Number(val); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb; };
  const normConvOverlay = (val, fb) => (val === null || val === '' ? null : val === undefined ? fb : clampNum(val, 0, 1, fb));

  function markNoTrOwned(el) {
    if (el?.setAttribute) { for (const [k, v] of NO_TR_ATTRS) el.setAttribute(k, v); el.setAttribute('data-ag-owned', '1'); }
    return el;
  }

  function releaseVideoElement(v) {
    if (!v) return;
    try { if (v.__agRvfcHandle && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(v.__agRvfcHandle); v.__agRvfcHandle = 0; } catch {}
    try { v.pause?.(); v.removeAttribute?.('src'); v.src = ''; v.load?.(); } catch {}
  }

  function computeMediaKey(slotOrSource, slotKeyOrIsLight) {
    const isLight = typeof slotKeyOrIsLight === 'string' ? slotKeyOrIsLight === 'light' : Boolean(slotKeyOrIsLight);
    const obj = isObj(slotOrSource) ? slotOrSource : {};
    const src = isObj(obj.source) ? obj.source : obj;
    const kind = str(src.kind, 'builtin');
    if (kind === 'steam' && str(src.steamId).trim()) return `steam:${src.steamId.trim()}`;
    if (kind === 'local') {
      const aid = str(src.assetId).trim();
      return aid ? `local:${aid}` : `path:${str(src.path).trim().toLowerCase()}`;
    }
    if (kind === 'none') return 'none';
    return `builtin:${str(src.builtinId).trim() || (isLight ? 'daylight-blinds' : 'obsidian-caustics')}`;
  }

  const B_IDS = ['obsidian-caustics', 'daylight-blinds', 'liquid-mica', 'obsidian-facets', 'monolith-meridian'];
  const M_IDS = ['auto', 'editorial', 'focus', 'immersive'];
  const normDS = (v, fb) => (typeof v === 'boolean' ? (v ? 'auto' : 'off') : oneOf(v, ['auto', 'off'], fb));

  function sanitizeRecipeEntry(raw) {
    if (!isObj(raw)) return null;
    return {
      stage: oneOf(raw.stage, ['melt', 'island', 'aperture'], 'melt'),
      directorMood: oneOf(raw.directorMood, M_IDS, 'auto'),
      depthSandwich: normDS(raw.depthSandwich, 'auto'),
      exposure: clampNum(raw.exposure, 0.05, 0.95, 0.40),
      blurPx: clampNum(raw.blurPx, 0, 24, 0),
      focalMode: oneOf(raw.focalMode, ['auto', 'left', 'center', 'right'], 'auto'),
      selectedSwatchIndex: Math.floor(clampNum(raw.selectedSwatchIndex, 0, 3, 0)),
      customized: Boolean(raw.customized),
      updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : 0,
    };
  }

  function sanitizeMediaRecipesMap(raw, prev) {
    const out = {};
    for (const src of [prev, raw]) {
      if (!isObj(src)) continue;
      for (const k of Object.keys(src)) {
        if (!k || FORBIDDEN_RECIPE_KEYS.has(k) || k.length > 320) continue;
        if (src[k] === null) { delete out[k]; continue; }
        const clean = sanitizeRecipeEntry(src[k]);
        if (clean) out[k] = clean;
      }
    }
    const keys = Object.keys(out);
    if (keys.length > MAX_CLIENT_RECIPES) {
      keys.sort((a, b) => (out[b].updatedAt || 0) - (out[a].updatedAt || 0));
      for (let i = MAX_CLIENT_RECIPES; i < keys.length; i++) delete out[keys[i]];
    }
    return out;
  }

  function defaultSlotConfig(isLight) {
    return {
      source: { kind: 'builtin', builtinId: isLight ? 'daylight-blinds' : 'obsidian-caustics', path: '', steamId: '', assetId: '' },
      fit: 'cover', stage: 'melt', directorMood: 'auto', preset: 'balanced', vibe: 'ambient',
      exposure: isLight ? 0.34 : 0.40, blurPx: 0, dimOverlay: 0.45,
      advanced: {
        wcagLock: true, zonalReadingMask: isLight ? 0.92 : 0.90, zonalSidebarTrans: isLight ? 0.62 : 0.64,
        oklchTintStrength: isLight ? 0.08 : 0.10, selectedSwatchIndex: 0, mascotResonance: true,
        focalMode: 'auto', depthSandwich: 'auto', surfaceCohesion: 0.75, filmGrain: true, brandResonance: true,
        ambilight: true, galleryCurtain: true, focusSink: true, homePlaque: true,
      },
    };
  }

  function normalizeSlotConfig(raw, isLight, legacyFb) {
    const def = defaultSlotConfig(isLight);
    const src = isObj(raw) ? raw : {};
    const adv = isObj(src.advanced) ? src.advanced : {};
    const sSrc = isObj(src.source) ? src.source : {};
    const kind = oneOf(sSrc.kind, ['local', 'steam', 'builtin', 'none'], legacyFb?.mediaPath ? 'local' : def.source.kind);
    return {
      source: {
        kind,
        builtinId: oneOf(sSrc.builtinId, B_IDS, def.source.builtinId),
        path: str(sSrc.path, legacyFb?.mediaPath || ''),
        steamId: str(sSrc.steamId),
        assetId: str(sSrc.assetId),
      },
      fit: src.fit === 'contain' ? 'contain' : 'cover',
      stage: oneOf(src.stage, ['melt', 'island', 'aperture'], def.stage),
      directorMood: oneOf(src.directorMood, M_IDS, def.directorMood),
      preset: oneOf(src.preset, ['focus', 'balanced', 'airy', 'custom'], def.preset),
      vibe: oneOf(src.vibe, ['static', 'ambient', 'reactive'], def.vibe),
      exposure: clampNum(src.exposure !== undefined ? src.exposure : legacyFb?.opacity, 0.05, 0.95, def.exposure),
      blurPx: clampNum(src.blurPx !== undefined ? src.blurPx : legacyFb?.blurPx, 0, 24, def.blurPx),
      dimOverlay: clampNum(src.dimOverlay !== undefined ? src.dimOverlay : legacyFb?.dimOverlay, 0, 0.85, def.dimOverlay),
      mediaUrl: str(src.mediaUrl),
      mediaType: oneOf(src.mediaType, ['image', 'video'], ''),
      advanced: {
        wcagLock: bool(adv.wcagLock, def.advanced.wcagLock),
        zonalReadingMask: clampNum(adv.zonalReadingMask, 0.35, 0.96, def.advanced.zonalReadingMask),
        zonalSidebarTrans: clampNum(adv.zonalSidebarTrans, 0.15, 0.95, def.advanced.zonalSidebarTrans),
        oklchTintStrength: clampNum(adv.oklchTintStrength, 0, 0.12, def.advanced.oklchTintStrength),
        selectedSwatchIndex: Math.floor(clampNum(adv.selectedSwatchIndex, 0, 3, 0)),
        mascotResonance: bool(adv.mascotResonance, true),
        focalMode: oneOf(adv.focalMode, ['auto', 'left', 'center', 'right'], def.advanced.focalMode),
        depthSandwich: normDS(adv.depthSandwich, def.advanced.depthSandwich),
        surfaceCohesion: clampNum(adv.surfaceCohesion, 0, 1, def.advanced.surfaceCohesion),
        filmGrain: bool(adv.filmGrain, def.advanced.filmGrain),
        brandResonance: bool(adv.brandResonance, true),
        ambilight: bool(adv.ambilight, true),
        galleryCurtain: bool(adv.galleryCurtain, true),
        focusSink: bool(adv.focusSink, true),
        homePlaque: bool(adv.homePlaque, true),
      },
    };
  }

  function normalizeWallpaperConfig(raw, prev) {
    const p = prev || {};
    const n = isObj(raw) ? raw : {};
    const hasV2Slots = isObj(n.slots);
    const isV2 = Number(n.schemaVersion) >= 2 || hasV2Slots;
    const legacyMediaPath = str(n.mediaPath, str(p.mediaPath));
    const legacyMediaType = oneOf(n.mediaType, ['image', 'video', ''], p.mediaType || '');
    const legacyMediaUrl = str(n.mediaUrl, str(p.mediaUrl));
    const legacyObj = {
      mediaPath: legacyMediaPath,
      opacity: n.opacity !== undefined ? n.opacity : p.opacity,
      blurPx: n.blurPx !== undefined ? n.blurPx : p.blurPx,
      dimOverlay: n.dimOverlay !== undefined ? n.dimOverlay : p.dimOverlay,
    };
    const darkSlot = normalizeSlotConfig(hasV2Slots ? n.slots.dark : p.slots?.dark, false, legacyObj);
    const lightSlot = normalizeSlotConfig(hasV2Slots ? n.slots.light : p.slots?.light, true, legacyObj);
    const hasExplicitRecipes = isObj(n.mediaRecipes);
    const hasNullDelete = hasExplicitRecipes && Object.values(n.mediaRecipes).some((v) => v === null);
    const mediaRecipes = hasExplicitRecipes
      ? sanitizeMediaRecipesMap(n.mediaRecipes, hasNullDelete ? p.mediaRecipes : null)
      : sanitizeMediaRecipesMap(p.mediaRecipes, null);
    if (typeof n.resetRecipeKey === 'string' && n.resetRecipeKey && !FORBIDDEN_RECIPE_KEYS.has(n.resetRecipeKey)) {
      delete mediaRecipes[n.resetRecipeKey];
    }
    return {
      version: 1,
      schemaVersion: isV2 ? 2 : (p.schemaVersion || 1),
      enabled: bool(n.enabled, Boolean(p.enabled)),
      syncLightDarkSlot: bool(n.syncLightDarkSlot, Boolean(p.syncLightDarkSlot)),
      pauseOnBlur: bool(n.pauseOnBlur, p.pauseOnBlur === undefined ? true : Boolean(p.pauseOnBlur)),
      peekHotkey: str(n.peekHotkey).trim() || p.peekHotkey || 'Alt+Shift+P',
      slots: { dark: darkSlot, light: lightSlot },
      slotMediaUrls: isObj(n.slotMediaUrls) ? { ...n.slotMediaUrls } : (p.slotMediaUrls || {}),
      slotMediaMeta: isObj(n.slotMediaMeta) ? { ...n.slotMediaMeta } : (p.slotMediaMeta || {}),
      slotMediaTypes: isObj(n.slotMediaTypes) ? { ...n.slotMediaTypes } : (p.slotMediaTypes || {}),
      steam: isObj(n.steam) ? { ...n.steam } : (p.steam || { authorizedRoot: '', filter: 'all' }),
      library: isObj(n.library) ? { ...n.library } : (p.library || { recent: [], favorites: [] }),
      mediaRecipes,
      mediaPath: legacyMediaPath,
      mediaType: legacyMediaType,
      mediaUrl: legacyMediaUrl,
      opacity: clampNum(n.opacity, 0.05, 0.85, p.opacity !== undefined ? p.opacity : 0.28),
      blurPx: clampNum(n.blurPx, 0, 24, p.blurPx !== undefined ? p.blurPx : 0),
      dimOverlay: clampNum(n.dimOverlay, 0, 0.85, p.dimOverlay !== undefined ? p.dimOverlay : 0.45),
      convOverlay: normConvOverlay(n.convOverlay, p.convOverlay !== undefined ? p.convOverlay : null),
      fit: oneOf(n.fit, ['cover', 'contain'], p.fit || 'cover'),
      rev: Number.isFinite(Number(n.rev)) ? Number(n.rev) : (p.rev || 0),
      serverRunning: bool(n.serverRunning, Boolean(p.serverRunning)),
      studioBaseUrl: str(n.studioBaseUrl, str(p.studioBaseUrl)),
      masterAssets: isObj(n.masterAssets) ? { ...n.masterAssets } : (p.masterAssets || {}),
      mediaError: str(n.mediaError),
      _hasV2: isV2,
    };
  }

  const MUTATING_BRIDGE_ACTIONS = new Set(['save-config', 'set-config', 'select-steam', 'select-recent', 'pick-media', 'clear-media']);

  function createWallpaperBridge(win, onMutate) {
    const pending = new Map();
    let seq = 1, disposed = false;

    function resolve(id, resp) {
      const numId = Number(id), entry = pending.get(numId);
      if (!entry) return false;
      pending.delete(numId);
      if (entry.timer) { try { clearTimeout(entry.timer); } catch {} }
      const out = resp && typeof resp === 'object' ? resp : { ok: false, error: 'invalid-response' };
      if (typeof onMutate === 'function' && out.ok && isObj(out.config) && MUTATING_BRIDGE_ACTIONS.has(entry.action)) {
        try { onMutate(out.config); } catch {}
      }
      entry.resolve(out);
      return true;
    }

    const isOnline = () => !disposed && typeof win.__agPrismWallpaperCall === 'function';

    function call(action, payload = {}) {
      if (disposed) return Promise.resolve({ ok: false, offline: true, code: 'bridge-disposed', error: 'Wallpaper bridge disposed' });
      const rawFn = typeof win.__agPrismWallpaperCall === 'function' ? win.__agPrismWallpaperCall : null;
      if (!rawFn) return Promise.resolve({ ok: false, offline: true, code: 'bridge-offline', error: 'Wallpaper daemon bridge offline' });
      const id = seq++;
      const timeoutMs = action === 'pick-media' ? PICK_RPC_TIMEOUT_MS : DEFAULT_RPC_TIMEOUT_MS;
      return new Promise((res) => {
        const timer = setTimeout(() => {
          if (pending.has(id)) {
            pending.delete(id);
            res({ ok: false, timeout: true, code: 'rpc-timeout', error: 'Wallpaper request timed out' });
          }
        }, timeoutMs);
        pending.set(id, { resolve: res, timer, action });
        try {
          const ret = rawFn(JSON.stringify({ id, action, payload: payload || {} }));
          if (ret && typeof ret.then === 'function') {
            ret.then((val) => resolve(id, val), (err) => resolve(id, { ok: false, code: 'rpc-error', error: String(err?.message || err) }));
          }
        } catch (err) {
          resolve(id, { ok: false, code: 'rpc-error', error: String(err?.message || err) });
        }
      });
    }

    async function callWithFallback(primaryAction, fallbackAction, payload) {
      const res = await call(primaryAction, payload);
      return res && !res.ok && !res.offline && (res.code === 'unknown-action' || res.code === 'invalid-action')
        ? call(fallbackAction, payload) : res;
    }

    function dispose() {
      disposed = true;
      for (const [id, entry] of pending.entries()) {
        pending.delete(id);
        if (entry.timer) { try { clearTimeout(entry.timer); } catch {} }
        try { entry.resolve({ ok: false, offline: true, code: 'bridge-disposed' }); } catch {}
      }
    }

    const bridge = {
      call, resolve, isOnline, dispose,
      getConfig: () => callWithFallback('get-config', 'get-state', {}),
      getState: () => callWithFallback('get-state', 'get-config', {}),
      saveConfig: (p) => callWithFallback('save-config', 'set-config', p || {}),
      setConfig: (p) => callWithFallback('set-config', 'save-config', p || {}),
      pickMedia: (o) => call('pick-media', o || {}),
      clearMedia: () => call('clear-media', {}),
      getMediaBlob: (o) => call('get-media-blob', o || {}),
      requestRuntimeBundle: () => call('request-runtime-bundle', {}),
      requestHudBundle: () => call('request-hud-bundle', {}),
      dispatchUi: (p) => call('dispatch-ui', p || {}),
      status: () => call('status', {}),
    };
    try { win.__agPrismWallpaperBridge = bridge; win.__agPrismWallpaperResolve = resolve; } catch {}
    return bridge;
  }

  let bundledRuntimeFactory = null;

  function createWallpaperClient(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || (win && win.document) || (typeof document !== 'undefined' ? document : null);
    if (!win || !doc) return null;

    const bridge = opts.bridge || createWallpaperBridge(win, (cfg) => { if (!destroyed) applyConfig(cfg); });
    const subscribers = new Set();
    let state = normalizeWallpaperConfig({ enabled: false });
    let destroyed = false, winBlurred = false, l1Runtime = null, runtimeRequested = false, lastError = '';
    try { if (typeof doc.hasFocus === 'function' && doc.hasFocus() === false) winBlurred = true; } catch {}
    const queuedCommands = [];

    let l0Root = null, l0Dim = null, l0Media = null, l0MediaTag = '', l0ActiveSrc = '', l0AdoptedSheet = null;

    const notifySubscribers = () => { const snap = getState(); for (const fn of subscribers) { try { fn(snap); } catch {} } };
    const isHole = () => Boolean(doc.body && (doc.body.getAttribute?.('data-has-browser-hole') === 'true' || doc.body.getAttribute?.('data-has-drawer-browser-hole') === 'true'));

    function detachL0Sheet() {
      if (!l0AdoptedSheet) return;
      const target = l0AdoptedSheet;
      l0AdoptedSheet = null;
      try {
        if (doc.adoptedStyleSheets && typeof doc.adoptedStyleSheets[Symbol.iterator] === 'function') {
          doc.adoptedStyleSheets = Array.from(doc.adoptedStyleSheets).filter((s) => s !== target);
        }
      } catch {}
    }

    function ensureL0Style() {
      try {
        const SheetCtor = win.CSSStyleSheet || (typeof CSSStyleSheet === 'function' ? CSSStyleSheet : null);
        if (SheetCtor && typeof SheetCtor.prototype?.replaceSync === 'function' && 'adoptedStyleSheets' in doc && doc.adoptedStyleSheets && typeof doc.adoptedStyleSheets[Symbol.iterator] === 'function') {
          if (!l0AdoptedSheet) {
            const s = new SheetCtor(); s.replaceSync(L0_FALLBACK_CSS);
            const cur = Array.from(doc.adoptedStyleSheets);
            doc.adoptedStyleSheets = cur.includes(s) ? cur : cur.concat(s);
            l0AdoptedSheet = s;
          }
          try { doc.getElementById?.(WALLPAPER_STYLE_ID)?.remove?.(); } catch {}
          return;
        }
      } catch { detachL0Sheet(); }
      if (doc.head && !doc.getElementById?.(WALLPAPER_STYLE_ID)) {
        const st = doc.createElement('style'); st.id = WALLPAPER_STYLE_ID; markNoTrOwned(st);
        st.textContent = L0_FALLBACK_CSS; doc.head.appendChild(st);
      }
    }

    function unmountL0Fallback(removeStyle) {
      if (l0Media) {
        if (l0MediaTag === 'VIDEO') releaseVideoElement(l0Media);
        try { l0Media.remove?.(); } catch {}
      }
      l0Media = null; l0MediaTag = ''; l0ActiveSrc = ''; l0Dim = null;
      if (l0Root) { try { l0Root.remove?.(); } catch {} l0Root = null; }
      detachL0Sheet();
      if (removeStyle) {
        try { doc.getElementById?.(WALLPAPER_STYLE_ID)?.remove?.(); } catch {}
        const html = doc.documentElement;
        if (html) {
          html.removeAttribute?.(WALLPAPER_HTML_ATTR);
          html.removeAttribute?.(WALLPAPER_HOLE_ATTR);
          for (const k of L0_CSS_VARS) html.style?.removeProperty?.(k);
        }
        doc.body?.style?.removeProperty?.('--ag-prism-wp-conv-scrim');
      }
    }

    function renderL0Fallback() {
      if (destroyed || l1Runtime) return;
      if (!state.enabled) { unmountL0Fallback(true); notifySubscribers(); return; }
      const slotKey = doc.documentElement?.getAttribute?.('data-ag-cs-theme') === 'light' ? 'light' : 'dark';
      const slot = state.slots[slotKey] || state.slots.dark;
      const effKey = state.syncLightDarkSlot ? 'dark' : slotKey;
      const url = (state.slotMediaUrls && state.slotMediaUrls[effKey]) || slot.mediaUrl || state.mediaUrl || '';
      const mType = (state.slotMediaTypes && state.slotMediaTypes[effKey]) || slot.mediaType || state.mediaType || '';
      if (!url || (mType !== 'image' && mType !== 'video') || !doc.body) { unmountL0Fallback(true); notifySubscribers(); return; }
      ensureL0Style();
      if (!l0Root || l0Root.parentElement !== doc.body) {
        doc.getElementById?.(WALLPAPER_ROOT_ID)?.remove?.();
        const el = markNoTrOwned(doc.createElement('div'));
        el.id = WALLPAPER_ROOT_ID; el.setAttribute('aria-hidden', 'true');
        const dim = markNoTrOwned(doc.createElement('div'));
        dim.className = 'ag-prism-wp-dim';
        el.appendChild(dim);
        if (doc.body.firstChild && typeof doc.body.insertBefore === 'function') doc.body.insertBefore(el, doc.body.firstChild);
        else doc.body.appendChild(el);
        l0Root = el; l0Dim = dim;
      }
      const html = doc.documentElement;
      if (html) html.setAttribute(WALLPAPER_HTML_ATTR, 'on');
      const wantTag = mType === 'video' ? 'VIDEO' : 'IMG';
      if (!l0Media || l0MediaTag !== wantTag || l0ActiveSrc !== url) {
        if (l0Media) { if (l0MediaTag === 'VIDEO') releaseVideoElement(l0Media); try { l0Media.remove?.(); } catch {} }
        const m = markNoTrOwned(doc.createElement(wantTag.toLowerCase()));
        m.className = 'ag-prism-wp-media'; m.setAttribute('aria-hidden', 'true');
        m.setAttribute('crossorigin', 'anonymous');
        if (wantTag === 'VIDEO') {
          m.muted = true; m.loop = true; m.playsInline = true;
          for (const a of ['muted', 'loop', 'playsinline']) m.setAttribute(a, '');
          m.setAttribute('preload', 'metadata');
        } else {
          m.setAttribute('alt', ''); m.setAttribute('decoding', 'async');
        }
        m.src = url;
        l0Root.insertBefore ? l0Root.insertBefore(m, l0Root.firstChild) : l0Root.appendChild(m);
        l0Media = m; l0MediaTag = wantTag; l0ActiveSrc = url;
      }
      const blurPx = clampNum(state._hasV2 ? slot.blurPx : state.blurPx, 0, 24, 0);
      const opVal = String(clampNum(state._hasV2 ? slot.exposure : state.opacity, 0.05, 0.95, 0.28));
      const blurVal = `${blurPx}px`, filterVal = blurPx > 0 ? `blur(${blurPx}px)` : 'none';
      const padVal = `${blurPx > 0 ? Math.min(48, Math.ceil(blurPx * 2)) : 0}px`;
      const dimVal = String(clampNum(state.dimOverlay, 0, 0.85, 0.45)), fitVal = state.fit === 'contain' ? 'contain' : 'cover';
      const setP = (el, pairs) => { if (el?.style?.setProperty) for (const [k, v] of pairs) el.style.setProperty(k, v); };
      setP(l0Root, [['--ag-prism-wp-opacity', opVal], ['--ag-prism-wp-blur', blurVal], ['--ag-prism-wp-filter', filterVal], ['--ag-prism-wp-blur-pad', padVal], ['--ag-prism-wp-dim', dimVal], ['--ag-prism-wp-fit', fitVal]]);
      setP(l0Media, [['--ag-prism-wp-opacity', opVal], ['--ag-prism-wp-blur', blurVal], ['--ag-prism-wp-filter', filterVal], ['--ag-prism-wp-blur-pad', padVal], ['--ag-prism-wp-fit', fitVal]]);
      setP(l0Dim, [['--ag-prism-wp-dim', dimVal]]);
      if (doc.body?.style) {
        if (typeof state.convOverlay === 'number') doc.body.style.setProperty?.('--ag-prism-wp-conv-scrim', `${Math.round(state.convOverlay * 100)}%`);
        else doc.body.style.removeProperty?.('--ag-prism-wp-conv-scrim');
      }

      const hole = isHole();
      const ppOpen = Boolean(
        html && typeof html.getAttribute === 'function' && html.getAttribute('data-ag-pp-open') === '1' &&
        /^(performance|eco)$/.test(String(html.dataset?.agCsPerfMode || html.getAttribute('data-ag-cs-perf-mode') || '').trim().toLowerCase())
      );
      l0Root.hidden = hole;
      if (wantTag === 'VIDEO' && l0Media) {
        if (hole || doc.hidden || ppOpen || (state.pauseOnBlur !== false && winBlurred)) l0Media.pause?.();
        else l0Media.play?.()?.catch?.(() => {});
      }
      notifySubscribers();
    }

    function ensureL1Runtime() {
      if (destroyed) return null;
      if (l1Runtime) return l1Runtime;
      const factory = (win && win.__agPrismWallpaperRuntimeFactory) || G.__agPrismWallpaperRuntimeFactory || bundledRuntimeFactory;
      if (typeof factory === 'function') { attachRuntimeModules(factory); return l1Runtime; }
      if (state.enabled && !runtimeRequested && bridge.isOnline()) {
        runtimeRequested = true;
        void bridge.requestRuntimeBundle().then((res) => {
          const f2 = (win && win.__agPrismWallpaperRuntimeFactory) || G.__agPrismWallpaperRuntimeFactory || bundledRuntimeFactory;
          if (!destroyed && !l1Runtime && typeof f2 === 'function') attachRuntimeModules(f2);
          if (!l1Runtime && (!res || !res.ok || res.status === 'deferred')) runtimeRequested = false;
        }).catch?.(() => { runtimeRequested = false; });
      }
      return null;
    }

    function attachRuntimeModules(factoryOrMod) {
      if (destroyed || l1Runtime) return Boolean(l1Runtime);
      const factory = typeof factoryOrMod === 'function' ? factoryOrMod
        : (factoryOrMod && typeof factoryOrMod.createWallpaperRuntime === 'function' ? factoryOrMod.createWallpaperRuntime : null) ||
          (win && win.__agPrismWallpaperRuntimeFactory) || G.__agPrismWallpaperRuntimeFactory || bundledRuntimeFactory;
      if (typeof factory !== 'function') return false;
      unmountL0Fallback(false);
      l1Runtime = factory({
        window: win, document: doc, bridge, normalizeWallpaperConfig,
        initialState: state, initialWinBlurred: winBlurred, onNotify: notifySubscribers,
      });
      if (lastError) l1Runtime.setLastError(lastError);
      if (state.enabled) l1Runtime.applyConfig(state);
      while (queuedCommands.length > 0) l1Runtime.handleCommand(queuedCommands.shift(), openHud);
      return true;
    }

    function applyConfig(nextCfg) {
      if (destroyed || !nextCfg || typeof nextCfg !== 'object') return getState();
      if (bridge.isOnline() && lastError === 'bridge-offline') { lastError = ''; l1Runtime?.setLastError(''); }
      state = normalizeWallpaperConfig(nextCfg, state);
      if (!state.enabled && !l1Runtime) { unmountL0Fallback(true); notifySubscribers(); return getState(); }
      const rt = ensureL1Runtime();
      if (rt) return rt.applyConfig(nextCfg);
      renderL0Fallback();
      return getState();
    }

    function previewVisualVars(patch = {}) {
      if (destroyed || !patch || typeof patch !== 'object') return;
      if (l1Runtime) return l1Runtime.previewVisualVars(patch);
      if (patch.opacity !== undefined) state.opacity = clampNum(patch.opacity, 0.05, 0.95, state.opacity);
      if (patch.blurPx !== undefined) state.blurPx = clampNum(patch.blurPx, 0, 24, state.blurPx);
      if (patch.dimOverlay !== undefined) state.dimOverlay = clampNum(patch.dimOverlay, 0, 0.85, state.dimOverlay);
      if ('convOverlay' in patch) state.convOverlay = normConvOverlay(patch.convOverlay, state.convOverlay);
      if (patch.fit === 'cover' || patch.fit === 'contain') state.fit = patch.fit;
      if (state.enabled) renderL0Fallback();
    }

    async function refresh() {
      if (destroyed) return { ok: false, destroyed: true };
      const res = await bridge.getConfig();
      if (destroyed) return { ok: false, destroyed: true };
      if (res && res.ok) {
        if (lastError === 'bridge-offline') { lastError = ''; l1Runtime?.setLastError(''); }
        if (res.config) applyConfig(res.config); else notifySubscribers();
      } else if (res && res.offline) {
        lastError = 'bridge-offline'; l1Runtime?.setLastError('bridge-offline'); notifySubscribers();
      }
      return res;
    }

    function sync(bootCfg) {
      if (destroyed) return;
      if (bootCfg && typeof bootCfg === 'object' && (Object.prototype.hasOwnProperty.call(bootCfg, 'mediaPath') || Object.prototype.hasOwnProperty.call(bootCfg, 'slots'))) {
        applyConfig(bootCfg);
      } else if (state.enabled) {
        if (l1Runtime) { l1Runtime.syncHoleAvoidance(); l1Runtime.syncVideoPlayback(); }
        else renderL0Fallback();
      }
      if (bridge.isOnline()) void refresh();
    }

    async function openHud(forceState) {
      if (destroyed) return { ok: false };
      const mountHud = () => {
        let h = (win && win.__agPrismWallpaperHud) || G.__agPrismWallpaperHud || null;
        const f = (win && win.__agPrismWallpaperHudFactory) || G.__agPrismWallpaperHudFactory || null;
        if (!h && typeof f === 'function') {
          h = f({ window: win, document: doc, client: api });
          try { win.__agPrismWallpaperHud = h; G.__agPrismWallpaperHud = h; } catch {}
        }
        return h;
      };
      let hud = mountHud();
      if (!hud && bridge.isOnline()) { await bridge.requestHudBundle(); hud = mountHud(); }
      if (!hud) return { ok: false, code: 'hud-unavailable' };
      if (forceState === true) hud.open?.();
      else if (forceState === false) hud.close?.();
      else hud.toggle?.();
      return { ok: true, open: Boolean(hud.isOpen?.()) };
    }

    function handleCommand(cmd) {
      if (destroyed || !cmd || typeof cmd !== 'object') return { ok: false };
      const c = String(cmd.command || cmd.action || '');
      if (c === 'toggle-hud') return void openHud(), { ok: true };
      if (c === 'open-hud') return void openHud(true), { ok: true };
      if (c === 'close-hud') return void openHud(false), { ok: true };
      if (c === 'sync-config' && cmd.config) { applyConfig(cmd.config); return { ok: true }; }
      const rt = ensureL1Runtime();
      if (rt) return rt.handleCommand(cmd, openHud);
      queuedCommands.push(cmd);
      return { ok: true, queued: true };
    }

    function attachProceduralEngine(mod) {
      if (destroyed || !mod) return;
      try { win.__agPrismWallpaperProcedural = mod; G.__agPrismWallpaperProcedural = mod; } catch {}
      l1Runtime?.attachProceduralEngine(mod);
    }

    function getState() {
      if (l1Runtime) return l1Runtime.getState();
      const slotKey = doc.documentElement?.getAttribute?.('data-ag-cs-theme') === 'light' ? 'light' : 'dark';
      const slot = state.slots[slotKey] || state.slots.dark;
      return {
        ...state, activeSlotKey: slotKey, activeSlot: slot, mediaKey: computeMediaKey(state.syncLightDarkSlot ? state.slots.dark : slot, slotKey),
        stage: slot.stage || 'melt', scene: 'conv', narrow: false, focalPoint: { fx: 0.5, fy: 0.42 },
        renderMode: l0Media ? 'http' : 'idle', lastError, holeHidden: isHole(),
        videoPaused: Boolean(l0Media && l0MediaTag === 'VIDEO' && l0Media.paused),
        hasObjectUrl: false, bridgeOnline: bridge.isOnline(), peekActive: false, splitActive: false, splitPct: 50,
      };
    }

    function getDebugState() {
      if (l1Runtime) return l1Runtime.getDebugState();
      return {
        destroyed, enabled: state.enabled, runtimeMounted: false, renderMode: l0Media ? 'http' : 'idle',
        lastError, mediaTag: l0MediaTag, mediaKey: computeMediaKey(state.slots.dark, 'dark'),
        hasRoot: Boolean(l0Root && l0Root.parentElement),
        hasStyle: Boolean(l0AdoptedSheet || (doc.getElementById && doc.getElementById(WALLPAPER_STYLE_ID))),
        hasPlaque: false, hasPulseLine: false, holeHidden: isHole(),
        videoPaused: Boolean(l0Media && l0MediaTag === 'VIDEO' && l0Media.paused),
        hasObjectUrl: false, activeObjectUrl: '', listenersBound: false,
      };
    }

    function subscribe(fn) {
      if (typeof fn !== 'function') return () => {};
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      subscribers.clear(); queuedCommands.length = 0;
      try { (win.__agPrismWallpaperHud || G.__agPrismWallpaperHud)?.destroy?.(); } catch {}
      if (l1Runtime) { l1Runtime.destroy(); l1Runtime = null; }
      unmountL0Fallback(true);
      bridge.dispose();
    }

    const api = {
      sync, refresh, applyConfig, previewVisualVars,
      syncHoleAvoidance: () => (l1Runtime ? l1Runtime.syncHoleAvoidance() : isHole()),
      syncVideoPlayback: () => { if (l1Runtime) l1Runtime.syncVideoPlayback(); else if (state.enabled) renderL0Fallback(); },
      shouldPauseVideo: () => (l1Runtime ? l1Runtime.shouldPauseVideo() : true),
      setPeek: (a) => (ensureL1Runtime() ? l1Runtime.setPeek(a) : false),
      setSplit: (a, p) => (ensureL1Runtime() ? l1Runtime.setSplit(a, p) : false),
      openHud, handleCommand, attachRuntimeModules, attachProceduralEngine,
      getEnvironmentTone: () => (l1Runtime ? l1Runtime.getEnvironmentTone() : { active: Boolean(state.enabled) }),
      getState, getDebugState, subscribe, bridge, destroy,
    };
    return api;
  }

  let exported = {
    WALLPAPER_ROOT_ID, WALLPAPER_STYLE_ID, WALLPAPER_HTML_ATTR, WALLPAPER_CSS: L0_FALLBACK_CSS,
    computeMediaKey, normalizeWallpaperConfig, createWallpaperBridge, createWallpaperClient, releaseVideoElement,
  };

  if (typeof module === 'object' && module.exports && typeof require === 'function') {
    const colorMod = require('./optics-color.js'), dnaMod = require('./optics-dna.js'), tokensMod = require('./optics-tokens.js');
    const cssMod = require('./optics-css.js'), layoutMod = require('./optics-layout.js'), livingMod = require('./living-stage.js');
    const plaqueMod = require('./home-plaque.js'), procMod = require('./wallpaper-procedural.js'), runtimeMod = require('./wallpaper-runtime.js');
    bundledRuntimeFactory = runtimeMod.createWallpaperRuntime;
    exported = {
      ...colorMod, ...dnaMod, ...tokensMod, ...cssMod, ...layoutMod, ...livingMod, ...plaqueMod,
      WALLPAPER_PROCEDURAL: procMod, computeMediaKey: dnaMod.computeMediaKey, normalizeWallpaperConfig,
      createWallpaperBridge, createWallpaperClient, createWallpaperRuntime: runtimeMod.createWallpaperRuntime, releaseVideoElement,
    };
    module.exports = exported;
  }

  G.__agPrismWallpaperFactory = createWallpaperClient;
  if (typeof window !== 'undefined') window.__agPrismWallpaperFactory = createWallpaperClient;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
