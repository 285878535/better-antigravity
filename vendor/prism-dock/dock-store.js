// Obsidian Prism Dock — 唯一状态总线（托管 config / theme / lang / wallpaper 分槽状态与订阅分发）
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (root) root.__agPrismDockStore = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== root) globalThis.__agPrismDockStore = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismDockStore = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (G) {
  'use strict';

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';
  const isTheme = (v) => v === 'dark' || v === 'light';
  const isOv = (v) => v === 'auto' || v === 'dark' || v === 'light';
  const fill = (v, ks) => Object.fromEntries(ks.split(' ').map((k) => [k, v]));

  const DEFAULT_CONFIG = Object.freeze({
    ...fill('auto', 'language themeOverride telemetryModule effortSliderModule hostLocalization'),
    ...fill('off', 'thoughtTranslate convRipple sidebarNavFold projectPartitions sidebarStudio autoUpdate'),
    ...fill(true, 'homeRipple homeGlow composerRestyle sidebarRestyle smoothCaret contextMenu showDownloadableContent'),
    ...fill(false, 'ignoreReducedMotion sidebarCompact codeLigatures autoArchiveOnExit prismDockPinned'),
    ...fill('', 'chatFontCustom codeFontCustom hiddenDockTabs'),
    ...fill('default', 'chatFont codeFont'),
    ...fill('studio', 'homeLayout placeholderStyle'),
    ...fill('balanced', 'performanceMode cornerStyle darkAura'),
    ...fill('on', 'effortMemory omniModule'),
    palette: 'obsidian', lightPreset: 'crystal', darkAuraStyle: 'prism', motionLevel: 'ultra',
    targetFps: '180', telemetryQuotaMode: 'compact', periodicModelPicker: 'standard',
    thoughtTrigger: 'preload', thoughtView: 'immersive', mascot: 'crab', logoInk: 'accent',
    scrollBottomMotion: 'smooth', accentTone: 'follow', ambientIntensity: '100',
    linkTarget: 'builtin', updateChannel: 'stable', pollIntervalMs: 2500, themeId: 'classic',
  });

  const WALLPAPER_DEFAULTS = Object.freeze({
    enabled: false, syncLightDarkSlot: false, directorMood: 'auto', stage: 'melt',
    opacity: 0.36, exposure: 0.36, blurPx: 0, dimOverlay: 0.45, convOverlay: 0.52,
    scale: 1, sat: 1, fit: 'cover', pauseOnBlur: true, adaptiveTint: true, bottomAura: true,
  });

  const WALLPAPER_SLOT_DEFAULTS = Object.freeze({
    dark: Object.freeze({ opacity: 0.36, exposure: 0.36, convOverlay: 0.52 }),
    light: Object.freeze({ opacity: 0.3, exposure: 0.3, convOverlay: 0.66 }),
  });

  const LEGACY_MAP = Object.freeze({
    palette: Object.freeze({ claude: 'warm' }),
    performanceMode: Object.freeze({ auto: 'balanced', eco: 'performance' }),
    mascot: Object.freeze({ dual: 'crab' }),
  });

  function normCfgVal(key, raw) {
    if (raw === undefined || raw === null) return raw;
    const def = DEFAULT_CONFIG[key];
    if (typeof def === 'boolean') {
      if (typeof raw === 'boolean') return raw;
      if (raw === 'on' || raw === 'true' || raw === '1') return true;
      if (raw === 'off' || raw === 'false' || raw === '0') return false;
      return Boolean(raw);
    }
    const m = LEGACY_MAP[key];
    const s = String(raw);
    if (m && Object.prototype.hasOwnProperty.call(m, s)) return m[s];
    return typeof def === 'number' && Number.isFinite(Number(raw)) ? Number(raw) : raw;
  }

  const normSlot = (raw, fb) => (isTheme(raw) ? raw : (fb === 'light' ? 'light' : 'dark'));

  function cloneSlot(obj) {
    if (!isObj(obj)) return {};
    const out = { ...obj };
    if (isObj(obj.source)) out.source = { ...obj.source };
    return out;
  }

  function cloneMediaPresets(raw, fallback) {
    if (Array.isArray(raw)) return raw.map((it) => (isObj(it) ? { ...it } : it));
    if (isObj(raw)) {
      const out = {};
      for (const [k, v] of Object.entries(raw)) out[k] = isObj(v) ? { ...v } : v;
      return out;
    }
    return fallback !== undefined ? cloneMediaPresets(fallback, {}) : {};
  }

  function cloneSteam(st) {
    if (!isObj(st)) return null;
    return { ...st, ...(Array.isArray(st.items) ? { items: st.items.map((it) => (isObj(it) ? { ...it } : it)) } : {}) };
  }

  function cloneWp(wp) {
    const st = cloneSteam(wp.steam);
    return {
      effectiveSlotKey: wp.effectiveSlotKey,
      activeSlotKey: wp.activeSlotKey,
      syncLightDarkSlot: Boolean(wp.syncLightDarkSlot),
      slots: { dark: cloneSlot(wp.slots?.dark), light: cloneSlot(wp.slots?.light) },
      mediaPresets: cloneMediaPresets(wp.mediaPresets, {}),
      config: isObj(wp.config) ? { ...wp.config } : {},
      ...(st ? { steam: st } : {}),
      ...(isObj(wp.diagnostics) ? { diagnostics: { ...wp.diagnostics } } : {}),
      ...(typeof wp.studioBaseUrl === 'string' && wp.studioBaseUrl ? { studioBaseUrl: wp.studioBaseUrl } : {}),
      ...(typeof wp.studioToken === 'string' && wp.studioToken ? { studioToken: wp.studioToken } : {}),
      ...(wp.serverRunning !== undefined ? { serverRunning: Boolean(wp.serverRunning) } : {}),
    };
  }

  function eqVal(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number') return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6;
    if ((typeof a === 'number' || typeof b === 'number') && a !== '' && b !== '' && a != null && b != null && typeof a !== 'boolean' && typeof b !== 'boolean') {
      const na = Number(a), nb = Number(b);
      if (Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) <= 1e-6;
    }
    return false;
  }

  function detectHostTheme(ctx) {
    try {
      const doc = ctx?.doc || ctx?.win?.document || (typeof document !== 'undefined' ? document : null);
      const attr = doc?.documentElement?.getAttribute?.('data-ag-cs-theme');
      if (isTheme(attr)) return attr;
    } catch {}
    return 'dark';
  }

  function createDockStore(init = {}) {
    const o = isObj(init) ? init : {};
    const listeners = new Set();
    const cfg0 = { ...DEFAULT_CONFIG, ...(isObj(o.config) ? o.config : null) };
    const ov0 = isOv(o.themeOverride) ? o.themeOverride : (isOv(cfg0.themeOverride) ? cfg0.themeOverride : 'auto');
    cfg0.themeOverride = ov0;
    const th0 = isTheme(o.resolvedTheme) ? o.resolvedTheme : (isTheme(ov0) ? ov0 : 'dark');
    const wp0 = isObj(o.wallpaper) ? o.wallpaper : {};

    const sync0 = Boolean(wp0.syncLightDarkSlot);
    const active0 = normSlot(wp0.activeSlotKey || wp0.effectiveSlotKey, th0);
    const eff0 = sync0 ? 'dark' : normSlot(wp0.effectiveSlotKey, active0);

    const state = {
      config: cfg0,
      themeOverride: ov0,
      resolvedTheme: th0,
      lang: typeof o.lang === 'string' && o.lang ? o.lang : (cfg0.language || 'auto'),
      wallpaper: {
        effectiveSlotKey: eff0,
        activeSlotKey: active0,
        syncLightDarkSlot: sync0,
        slots: { dark: cloneSlot(wp0.slots?.dark), light: cloneSlot(wp0.slots?.light) },
        mediaPresets: cloneMediaPresets(wp0.mediaPresets, {}),
        config: isObj(wp0.config) ? { ...wp0.config } : {},
      },
    };

    const getState = () => ({
      config: { ...state.config },
      themeOverride: state.themeOverride,
      resolvedTheme: state.resolvedTheme,
      lang: state.lang,
      wallpaper: cloneWp(state.wallpaper),
    });

    function notify(meta) {
      if (!listeners.size) return;
      const snap = getState();
      for (const fn of [...listeners]) { try { fn(snap, meta || {}); } catch {} }
    }

    function subscribe(fn) {
      if (!isFn(fn)) return () => {};
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    }

    function applyWallpaper(wpState, silent) {
      if (!isObj(wpState)) return getState().wallpaper;
      const src = isObj(wpState.config) ? wpState.config : (isObj(wpState.cfg) ? wpState.cfg : wpState);
      const nextSync = wpState.syncLightDarkSlot !== undefined
        ? Boolean(wpState.syncLightDarkSlot)
        : (src.syncLightDarkSlot !== undefined ? Boolean(src.syncLightDarkSlot) : state.wallpaper.syncLightDarkSlot);
      const slotsSrc = isObj(wpState.slots) ? wpState.slots : (isObj(src.slots) ? src.slots : null);
      const nextDark = slotsSrc && isObj(slotsSrc.dark) ? { ...state.wallpaper.slots.dark, ...cloneSlot(slotsSrc.dark) } : { ...state.wallpaper.slots.dark };
      const nextLight = slotsSrc && isObj(slotsSrc.light) ? { ...state.wallpaper.slots.light, ...cloneSlot(slotsSrc.light) } : { ...state.wallpaper.slots.light };
      const incomingActive = isTheme(wpState.activeSlotKey)
        ? wpState.activeSlotKey
        : (!nextSync && isTheme(wpState.slotKey)
          ? wpState.slotKey
          : (isTheme(src.activeSlotKey) ? src.activeSlotKey : null));
      const nextActive = normSlot(incomingActive || state.wallpaper.activeSlotKey, state.resolvedTheme);
      const nextEff = nextSync ? 'dark' : (isTheme(wpState.effectiveSlotKey) ? wpState.effectiveSlotKey : nextActive);
      if (isObj(wpState.slotCfg)) Object.assign(nextEff === 'light' ? nextLight : nextDark, cloneSlot(wpState.slotCfg));
      const presetsRaw = (Array.isArray(wpState.mediaPresets) || isObj(wpState.mediaPresets))
        ? wpState.mediaPresets
        : ((Array.isArray(src.mediaPresets) || isObj(src.mediaPresets)) ? src.mediaPresets : null);
      const presets = presetsRaw !== null ? cloneMediaPresets(presetsRaw) : cloneMediaPresets(state.wallpaper.mediaPresets, {});

      const mergedCfg = { ...state.wallpaper.config };
      for (const [k, v] of Object.entries(src)) {
        if (k !== 'slots' && k !== 'mediaPresets' && k !== 'config' && k !== 'cfg' && k !== 'slotCfg') mergedCfg[k] = v;
      }
      mergedCfg.syncLightDarkSlot = nextSync;
      mergedCfg.activeSlotKey = nextActive;

      state.wallpaper = {
        effectiveSlotKey: nextEff,
        activeSlotKey: nextActive,
        syncLightDarkSlot: nextSync,
        slots: { dark: nextDark, light: nextLight },
        mediaPresets: presets,
        config: mergedCfg,
        ...(isObj(wpState.steam) ? { steam: cloneSteam(wpState.steam) } : (state.wallpaper.steam ? { steam: state.wallpaper.steam } : {})),
        ...(isObj(wpState.diagnostics) ? { diagnostics: { ...wpState.diagnostics } } : (state.wallpaper.diagnostics ? { diagnostics: state.wallpaper.diagnostics } : {})),
        ...(typeof wpState.studioBaseUrl === 'string' && wpState.studioBaseUrl ? { studioBaseUrl: wpState.studioBaseUrl } : (state.wallpaper.studioBaseUrl ? { studioBaseUrl: state.wallpaper.studioBaseUrl } : {})),
        ...(typeof wpState.studioToken === 'string' && wpState.studioToken ? { studioToken: wpState.studioToken } : (state.wallpaper.studioToken ? { studioToken: state.wallpaper.studioToken } : {})),
        ...(wpState.serverRunning !== undefined ? { serverRunning: Boolean(wpState.serverRunning) } : (state.wallpaper.serverRunning !== undefined ? { serverRunning: state.wallpaper.serverRunning } : {})),
      };
      if (!silent) notify({ type: 'wallpaper' });
      return getState().wallpaper;
    }

    const setWallpaperState = (wpState) => applyWallpaper(wpState, false);

    function syncFromShell(snap) {
      if (!isObj(snap)) return getState();
      if (isObj(snap.config)) state.config = { ...state.config, ...snap.config };
      const nextOv = isOv(snap.themeOverride) ? snap.themeOverride : (isOv(state.config.themeOverride) ? state.config.themeOverride : state.themeOverride);
      state.themeOverride = nextOv;
      state.config.themeOverride = nextOv;
      const cand = snap.resolvedTheme || snap.effectiveTheme || snap.theme;
      if (isTheme(cand)) state.resolvedTheme = cand;
      else if (isTheme(nextOv)) state.resolvedTheme = nextOv;
      if (typeof snap.lang === 'string' && snap.lang.trim()) state.lang = snap.lang.trim();
      else if (typeof state.config.language === 'string' && state.config.language.trim()) state.lang = state.config.language.trim();
      const wpSnap = isObj(snap.wallpaper) ? snap.wallpaper : (isObj(snap.wallpaperState) ? snap.wallpaperState : null);
      if (wpSnap) applyWallpaper(wpSnap, true);
      else if (!state.wallpaper.syncLightDarkSlot && isTheme(state.resolvedTheme)) {
        state.wallpaper.effectiveSlotKey = state.wallpaper.activeSlotKey || state.resolvedTheme;
      }
      notify({ type: 'sync' });
      return getState();
    }

    function getDefaultValue(key, slotKey) {
      if (typeof key !== 'string' || !key) return undefined;
      if (key.startsWith('wp.')) {
        const sub = key.slice(3);
        const sk = normSlot(slotKey, state.wallpaper.effectiveSlotKey || state.resolvedTheme);
        const sm = WALLPAPER_SLOT_DEFAULTS[sk] || WALLPAPER_SLOT_DEFAULTS.dark;
        if (Object.prototype.hasOwnProperty.call(sm, sub)) return sm[sub];
        return Object.prototype.hasOwnProperty.call(WALLPAPER_DEFAULTS, sub) ? WALLPAPER_DEFAULTS[sub] : undefined;
      }
      return Object.prototype.hasOwnProperty.call(DEFAULT_CONFIG, key) ? DEFAULT_CONFIG[key] : undefined;
    }

    function readWpVal(sub, slotKey) {
      const wp = state.wallpaper;
      const sk = isTheme(slotKey) ? slotKey : (wp.syncLightDarkSlot ? 'dark' : normSlot(wp.effectiveSlotKey, state.resolvedTheme));
      const slot = wp.slots?.[sk] || {}, cfg = wp.config || {};
      if (sub === 'opacity' || sub === 'exposure') return slot.exposure ?? slot.opacity ?? cfg.exposure ?? cfg.opacity;
      if (sub === 'syncLightDarkSlot') return Boolean(wp.syncLightDarkSlot);
      if (sub === 'adaptiveTint') return cfg.adaptiveTint;
      if (sub === 'bottomAura') return slot.advanced?.bottomAura ?? cfg.advanced?.bottomAura ?? slot.bottomAura ?? cfg.bottomAura;
      return slot[sub] !== undefined ? slot[sub] : cfg[sub];
    }

    function isModified(key, slotKey) {
      if (typeof key !== 'string' || !key) return false;
      const def = getDefaultValue(key, slotKey);
      if (def === undefined) return false;
      if (key.startsWith('wp.')) {
        const cur = readWpVal(key.slice(3), slotKey);
        return cur !== undefined && cur !== null && !eqVal(cur, def);
      }
      const raw = state.config[key];
      return raw !== undefined && raw !== null && !eqVal(normCfgVal(key, raw), def);
    }

    function setConfigKey(key, val, ctx) {
      if (typeof key !== 'string' || !key) return Promise.resolve(null);
      if (key.startsWith('wp.')) {
        const sub = key.slice(3);
        const isSynced = Boolean(state.wallpaper.syncLightDarkSlot);
        const sk = isSynced ? 'dark' : normSlot(state.wallpaper.effectiveSlotKey, state.resolvedTheme);
        const p = sub === 'opacity'
          ? { opacity: val, exposure: val }
          : (sub === 'bottomAura' ? { advanced: { ...(isObj(state.wallpaper.slots?.[sk]?.advanced) ? state.wallpaper.slots[sk].advanced : null), bottomAura: Boolean(val) } } : { [sub]: val });
        applyWallpaper({ slots: { [sk]: p }, config: p }, false);
        const savePayload = isSynced ? { slot: sk, ...p } : { activeSlotKey: sk, slot: sk, ...p };
        if (isFn(ctx?.callWallpaper)) return Promise.resolve(ctx.callWallpaper('save-config', savePayload));
        return Promise.resolve({ ok: true });
      }
      state.config[key] = val;
      if (key === 'themeOverride' && isOv(val)) {
        state.themeOverride = val;
        state.resolvedTheme = isTheme(val) ? val : detectHostTheme(ctx);
      }
      if ((key === 'language' || key === 'lang') && typeof val === 'string') state.lang = val;
      notify({ type: 'config', key, value: val });
      if (isFn(ctx?.patchConfig)) return Promise.resolve(ctx.patchConfig({ [key]: val }));
      if (isFn(ctx?.setSetting)) return Promise.resolve(ctx.setSetting(key, val));
      const win = ctx?.win || (typeof window !== 'undefined' ? window : G);
      if (isFn(win?.__agPrismSetting)) { try { win.__agPrismSetting(JSON.stringify({ key, value: val })); } catch {} }
      return Promise.resolve({ ok: true });
    }

    function setThemeMode(mode, ctx) {
      const target = isOv(mode) ? mode : (state.resolvedTheme === 'dark' ? 'light' : 'dark');
      const win = ctx?.win || (typeof window !== 'undefined' ? window : G);
      const toggleFn = isFn(win?.__agPrismToggleTheme) ? win.__agPrismToggleTheme : (isFn(G?.__agPrismToggleTheme) ? G.__agPrismToggleTheme : null);
      if (toggleFn) {
        let res = null;
        try { res = toggleFn(target); } catch {}
        const nextOv = isOv(res?.themeOverride) ? res.themeOverride : target;
        const nextEff = isTheme(res?.effectiveTheme) ? res.effectiveTheme : (isTheme(nextOv) ? nextOv : detectHostTheme(ctx));
        state.themeOverride = nextOv;
        state.config.themeOverride = nextOv;
        state.resolvedTheme = nextEff;
        notify({ type: 'theme', themeOverride: nextOv, resolvedTheme: nextEff });
        return Promise.resolve(res || { ok: true, themeOverride: nextOv, effectiveTheme: nextEff });
      }
      return setConfigKey('themeOverride', target, ctx);
    }

    return { getState, subscribe, syncFromShell, setConfigKey, setThemeMode, setWallpaperState, getDefaultValue, isModified };
  }

  const singleton = createDockStore();
  return Object.freeze({
    DEFAULT_CONFIG, WALLPAPER_DEFAULTS, createDockStore,
    getState: singleton.getState, subscribe: singleton.subscribe, syncFromShell: singleton.syncFromShell,
    setConfigKey: singleton.setConfigKey, setThemeMode: singleton.setThemeMode,
    setWallpaperState: singleton.setWallpaperState, getDefaultValue: singleton.getDefaultValue,
    isModified: singleton.isModified,
  });
});
