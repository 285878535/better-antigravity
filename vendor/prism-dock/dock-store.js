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
    opacity: 0.36, exposure: 0.36, blurPx: 0, fit: 'cover', pauseOnBlur: true, adaptiveTint: true, bottomAura: true,
  });

  const WALLPAPER_SLOT_DEFAULTS = Object.freeze({
    dark: Object.freeze({ opacity: 0.36, exposure: 0.36 }),
    light: Object.freeze({ opacity: 0.3, exposure: 0.3 }),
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
    const st = cloneSteam(wp.steam), out = {
      effectiveSlotKey: wp.effectiveSlotKey, activeSlotKey: wp.activeSlotKey, syncLightDarkSlot: Boolean(wp.syncLightDarkSlot),
      slots: { dark: cloneSlot(wp.slots?.dark), light: cloneSlot(wp.slots?.light) },
      mediaPresets: cloneMediaPresets(wp.mediaPresets, {}), config: isObj(wp.config) ? { ...wp.config } : {},
    };
    if (st) out.steam = st;
    if (isObj(wp.diagnostics)) out.diagnostics = { ...wp.diagnostics };
    if (typeof wp.studioBaseUrl === 'string' && wp.studioBaseUrl) out.studioBaseUrl = wp.studioBaseUrl;
    if (typeof wp.studioToken === 'string' && wp.studioToken) out.studioToken = wp.studioToken;
    if (wp.serverRunning !== undefined) out.serverRunning = Boolean(wp.serverRunning);
    return out;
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
    const o = isObj(init) ? init : {}, ls = new Set();
    const c0 = { ...DEFAULT_CONFIG, ...(isObj(o.config) ? o.config : null) };
    const ov0 = isOv(o.themeOverride) ? o.themeOverride : (isOv(c0.themeOverride) ? c0.themeOverride : 'auto');
    c0.themeOverride = ov0;
    const th0 = isTheme(o.resolvedTheme) ? o.resolvedTheme : (isTheme(ov0) ? ov0 : 'dark');
    const w0 = isObj(o.wallpaper) ? o.wallpaper : {}, sy0 = Boolean(w0.syncLightDarkSlot);
    const ac0 = normSlot(w0.activeSlotKey || w0.effectiveSlotKey, th0), ef0 = sy0 ? 'dark' : normSlot(w0.effectiveSlotKey, ac0);
    const st = {
      config: c0, themeOverride: ov0, resolvedTheme: th0,
      lang: typeof o.lang === 'string' && o.lang ? o.lang : (c0.language || 'auto'),
      wallpaper: {
        effectiveSlotKey: ef0, activeSlotKey: ac0, syncLightDarkSlot: sy0,
        slots: { dark: cloneSlot(w0.slots?.dark), light: cloneSlot(w0.slots?.light) },
        mediaPresets: cloneMediaPresets(w0.mediaPresets, {}), config: isObj(w0.config) ? { ...w0.config } : {},
      },
    };
    const getState = () => ({ config: { ...st.config }, themeOverride: st.themeOverride, resolvedTheme: st.resolvedTheme, lang: st.lang, wallpaper: cloneWp(st.wallpaper) });
    const notify = (m) => { if (!ls.size) return; const sn = getState(); for (const fn of [...ls]) try { fn(sn, m || {}); } catch {} };
    const subscribe = (fn) => (!isFn(fn) ? () => {} : (ls.add(fn), () => { ls.delete(fn); }));
    function applyWp(ws, silent) {
      if (!isObj(ws)) return getState().wallpaper;
      const src = isObj(ws.config) ? ws.config : (isObj(ws.cfg) ? ws.cfg : ws), cw = st.wallpaper;
      const nSy = ws.syncLightDarkSlot !== undefined ? Boolean(ws.syncLightDarkSlot) : (src.syncLightDarkSlot !== undefined ? Boolean(src.syncLightDarkSlot) : cw.syncLightDarkSlot);
      const ss = isObj(ws.slots) ? ws.slots : (isObj(src.slots) ? src.slots : null);
      const nD = ss && isObj(ss.dark) ? { ...cw.slots.dark, ...cloneSlot(ss.dark) } : { ...cw.slots.dark };
      const nL = ss && isObj(ss.light) ? { ...cw.slots.light, ...cloneSlot(ss.light) } : { ...cw.slots.light };
      const inA = isTheme(ws.activeSlotKey) ? ws.activeSlotKey : (!nSy && isTheme(ws.slotKey) ? ws.slotKey : (isTheme(src.activeSlotKey) ? src.activeSlotKey : null));
      const nA = normSlot(inA || cw.activeSlotKey, st.resolvedTheme), nE = nSy ? 'dark' : (isTheme(ws.effectiveSlotKey) ? ws.effectiveSlotKey : nA);
      if (isObj(ws.slotCfg)) Object.assign(nE === 'light' ? nL : nD, cloneSlot(ws.slotCfg));
      const pr = (Array.isArray(ws.mediaPresets) || isObj(ws.mediaPresets)) ? ws.mediaPresets : ((Array.isArray(src.mediaPresets) || isObj(src.mediaPresets)) ? src.mediaPresets : null);
      const mc = { ...cw.config };
      for (const [k, v] of Object.entries(src)) if (!/^(?:slots|mediaPresets|config|cfg|slotCfg)$/.test(k)) mc[k] = v;
      mc.syncLightDarkSlot = nSy; mc.activeSlotKey = nA;
      const nw = { effectiveSlotKey: nE, activeSlotKey: nA, syncLightDarkSlot: nSy, slots: { dark: nD, light: nL }, mediaPresets: pr !== null ? cloneMediaPresets(pr) : cloneMediaPresets(cw.mediaPresets, {}), config: mc };
      if (isObj(ws.steam)) nw.steam = cloneSteam(ws.steam); else if (cw.steam) nw.steam = cw.steam;
      if (isObj(ws.diagnostics)) nw.diagnostics = { ...ws.diagnostics }; else if (cw.diagnostics) nw.diagnostics = cw.diagnostics;
      for (const k of ['studioBaseUrl', 'studioToken']) { if (typeof ws[k] === 'string' && ws[k]) nw[k] = ws[k]; else if (cw[k]) nw[k] = cw[k]; }
      if (ws.serverRunning !== undefined) nw.serverRunning = Boolean(ws.serverRunning); else if (cw.serverRunning !== undefined) nw.serverRunning = cw.serverRunning;
      st.wallpaper = nw;
      if (!silent) notify({ type: 'wallpaper' });
      return getState().wallpaper;
    }
    const setWallpaperState = (ws) => applyWp(ws, false);
    function syncFromShell(sn) {
      if (!isObj(sn)) return getState();
      if (isObj(sn.config)) st.config = { ...st.config, ...sn.config };
      const nO = isOv(sn.themeOverride) ? sn.themeOverride : (isOv(st.config.themeOverride) ? st.config.themeOverride : st.themeOverride);
      st.themeOverride = st.config.themeOverride = nO;
      const cd = sn.resolvedTheme || sn.effectiveTheme || sn.theme;
      if (isTheme(cd)) st.resolvedTheme = cd; else if (isTheme(nO)) st.resolvedTheme = nO;
      if (typeof sn.lang === 'string' && sn.lang.trim()) st.lang = sn.lang.trim();
      else if (typeof st.config.language === 'string' && st.config.language.trim()) st.lang = st.config.language.trim();
      const ws = isObj(sn.wallpaper) ? sn.wallpaper : (isObj(sn.wallpaperState) ? sn.wallpaperState : null);
      if (ws) applyWp(ws, true);
      else if (!st.wallpaper.syncLightDarkSlot && isTheme(st.resolvedTheme)) st.wallpaper.effectiveSlotKey = st.wallpaper.activeSlotKey || st.resolvedTheme;
      notify({ type: 'sync' }); return getState();
    }
    function getDefaultValue(k, sk0) {
      if (typeof k !== 'string' || !k) return undefined;
      if (k.startsWith('wp.')) {
        const sub = k.slice(3), sk = normSlot(sk0, st.wallpaper.effectiveSlotKey || st.resolvedTheme), sm = WALLPAPER_SLOT_DEFAULTS[sk] || WALLPAPER_SLOT_DEFAULTS.dark;
        return Object.prototype.hasOwnProperty.call(sm, sub) ? sm[sub] : (Object.prototype.hasOwnProperty.call(WALLPAPER_DEFAULTS, sub) ? WALLPAPER_DEFAULTS[sub] : undefined);
      }
      return Object.prototype.hasOwnProperty.call(DEFAULT_CONFIG, k) ? DEFAULT_CONFIG[k] : undefined;
    }
    function readWpVal(sub, sk0) {
      const w = st.wallpaper, sk = isTheme(sk0) ? sk0 : (w.syncLightDarkSlot ? 'dark' : normSlot(w.effectiveSlotKey, st.resolvedTheme)), sl = w.slots?.[sk] || {}, c = w.config || {};
      if (sub === 'opacity' || sub === 'exposure') return sl.exposure ?? sl.opacity ?? c.exposure ?? c.opacity;
      if (sub === 'syncLightDarkSlot') return Boolean(w.syncLightDarkSlot);
      if (sub === 'adaptiveTint') return c.adaptiveTint;
      if (sub === 'bottomAura') return sl.advanced?.bottomAura ?? c.advanced?.bottomAura ?? sl.bottomAura ?? c.bottomAura;
      return sl[sub] !== undefined ? sl[sub] : c[sub];
    }
    function isModified(k, sk) {
      if (typeof k !== 'string' || !k) return false;
      const d = getDefaultValue(k, sk); if (d === undefined) return false;
      if (k.startsWith('wp.')) { const v = readWpVal(k.slice(3), sk); return v != null && !eqVal(v, d); }
      const r = st.config[k]; return r != null && !eqVal(normCfgVal(k, r), d);
    }
    function setConfigKey(k, v, x) {
      if (typeof k !== 'string' || !k) return Promise.resolve(null);
      if (k.startsWith('wp.')) {
        const sub = k.slice(3), sy = Boolean(st.wallpaper.syncLightDarkSlot), sk = sy ? 'dark' : normSlot(st.wallpaper.effectiveSlotKey, st.resolvedTheme);
        const p = sub === 'opacity' ? { opacity: v, exposure: v } : (sub === 'bottomAura' ? { advanced: { ...(isObj(st.wallpaper.slots?.[sk]?.advanced) ? st.wallpaper.slots[sk].advanced : null), bottomAura: Boolean(v) } } : { [sub]: v });
        applyWp({ slots: { [sk]: p }, config: p }, false);
        return isFn(x?.callWallpaper) ? Promise.resolve(x.callWallpaper('save-config', sy ? { slot: sk, ...p } : { activeSlotKey: sk, slot: sk, ...p })) : Promise.resolve({ ok: true });
      }
      st.config[k] = v;
      if (k === 'themeOverride' && isOv(v)) { st.themeOverride = v; st.resolvedTheme = isTheme(v) ? v : detectHostTheme(x); }
      if ((k === 'language' || k === 'lang') && typeof v === 'string') st.lang = v;
      notify({ type: 'config', key: k, value: v });
      if (isFn(x?.patchConfig)) return Promise.resolve(x.patchConfig({ [k]: v }));
      if (isFn(x?.setSetting)) return Promise.resolve(x.setSetting(k, v));
      const w = x?.win || (typeof window !== 'undefined' ? window : G);
      if (isFn(w?.__agPrismSetting)) try { w.__agPrismSetting(JSON.stringify({ key: k, value: v })); } catch {}
      return Promise.resolve({ ok: true });
    }
    function setThemeMode(m, x) {
      const tg = isOv(m) ? m : (st.resolvedTheme === 'dark' ? 'light' : 'dark'), w = x?.win || (typeof window !== 'undefined' ? window : G);
      const fn = isFn(w?.__agPrismToggleTheme) ? w.__agPrismToggleTheme : (isFn(G?.__agPrismToggleTheme) ? G.__agPrismToggleTheme : null);
      if (fn) {
        let r = null; try { r = fn(tg); } catch {}
        const nO = isOv(r?.themeOverride) ? r.themeOverride : tg, nE = isTheme(r?.effectiveTheme) ? r.effectiveTheme : (isTheme(nO) ? nO : detectHostTheme(x));
        st.themeOverride = st.config.themeOverride = nO; st.resolvedTheme = nE;
        notify({ type: 'theme', themeOverride: nO, resolvedTheme: nE });
        return Promise.resolve(r || { ok: true, themeOverride: nO, effectiveTheme: nE });
      }
      return setConfigKey('themeOverride', tg, x);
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
