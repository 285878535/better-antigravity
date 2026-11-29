// Obsidian Prism — Wallpaper Studio 状态、双极性皮肤融合、导演气质与景深夹层配方管理（挂载 window.__prismStudio.state）
(function () {
  'use strict';
  const PS = (window.__prismStudio = window.__prismStudio || {});

  const VALID_STAGES = Object.freeze(['melt', 'island', 'aperture']);
  const VALID_FOCAL_MODES = Object.freeze(['auto', 'left', 'center', 'right']);
  const VALID_DIRECTOR_MOODS = Object.freeze(['auto', 'editorial', 'focus', 'immersive']);
  const VALID_DEPTH_MODES = Object.freeze(['auto', 'off']);
  const VALID_BUILTIN_IDS = new Set([
    'obsidian-caustics', 'daylight-blinds', 'liquid-mica', 'obsidian-facets', 'monolith-meridian',
  ]);
  const FORBIDDEN_RECIPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_MEDIA_RECIPES = 64;
  const VALID_ARCHETYPES = new Set(['anime-vibrant', 'dark-neon', 'bright-scenic', 'minimal-editorial']);
  const VALID_TONE_KEYS = new Set(['crimson', 'cobalt', 'emerald', 'amber', 'violet', 'cyan', 'rose', 'silver']);

  const XY_ANCHORS = Object.freeze({
    dark: Object.freeze([
      Object.freeze({ id: 'subtle', preset: 'focus', exposure: 0.22, blurPx: 0, zonalReadingMask: 0.92, zonalSidebarTrans: 0.48 }),
      Object.freeze({ id: 'balanced', preset: 'balanced', exposure: 0.36, blurPx: 0, zonalReadingMask: 0.86, zonalSidebarTrans: 0.64 }),
      Object.freeze({ id: 'vivid', preset: 'airy', exposure: 0.52, blurPx: 0, zonalReadingMask: 0.76, zonalSidebarTrans: 0.78 }),
    ]),
    light: Object.freeze([
      Object.freeze({ id: 'subtle', preset: 'focus', exposure: 0.18, blurPx: 0, zonalReadingMask: 0.93, zonalSidebarTrans: 0.46 }),
      Object.freeze({ id: 'balanced', preset: 'balanced', exposure: 0.3, blurPx: 0, zonalReadingMask: 0.88, zonalSidebarTrans: 0.62 }),
      Object.freeze({ id: 'vivid', preset: 'airy', exposure: 0.44, blurPx: 0, zonalReadingMask: 0.78, zonalSidebarTrans: 0.74 }),
    ]),
  });

  // 黄金三件套内置光学母带
  const BUILTIN_WORLDS = Object.freeze([
    Object.freeze({ id: 'obsidian-caustics', key: 'builtinCaustics', masterThumb: '' }),
    Object.freeze({ id: 'daylight-blinds', key: 'builtinBlinds', masterThumb: '/masters/daylight-blinds.avif' }),
    Object.freeze({ id: 'liquid-mica', key: 'builtinMica', masterThumb: '' }),
  ]);

  const DEFAULT_SWATCHES_BY_SKIN = Object.freeze({
    'prism-obsidian': ['#5b89d6', '#8d73d1', '#5da699', '#d29c57'],
    'prism-warm': ['#d97757', '#c9975b', '#7f9c88', '#8d83a8'],
    'prism-crystal': ['#2563eb', '#6366f1', '#0ea5a4', '#d97706'],
    'prism-alabaster': ['#c96442', '#b8823c', '#3d8b6c', '#5b72a8'],
  });

  const isValidStage = (v) => v === 'melt' || v === 'island' || v === 'aperture';
  const isValidFocalMode = (v) => v === 'auto' || v === 'left' || v === 'center' || v === 'right';
  const isValidDirectorMood = (v) => v === 'auto' || v === 'editorial' || v === 'focus' || v === 'immersive';
  const normalizeDepthSandwich = (v) => (v === 'off' || v === false ? 'off' : 'auto');
  const normalizeThemeOverride = (v) => (v === 'dark' || v === 'light' ? v : 'auto');
  const isSafeRecipeKey = (k) => typeof k === 'string' && k.length > 0 && k.length <= 512 && !FORBIDDEN_RECIPE_KEYS.has(k);

  function clamp(v, lo, hi) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createDefaultSlot(slotKey) {
    const isLight = slotKey === 'light';
    return {
      source: {
        kind: 'builtin',
        builtinId: isLight ? 'daylight-blinds' : 'obsidian-caustics',
        path: '',
        steamId: '',
        assetId: '',
      },
      fit: 'cover',
      stage: 'melt',
      directorMood: 'auto',
      preset: 'balanced',
      vibe: 'ambient',
      exposure: isLight ? 0.3 : 0.36,
      blurPx: 0,
      advanced: {
        wcagLock: true,
        depthSandwich: 'auto',
        zonalReadingMask: isLight ? 0.88 : 0.86,
        zonalSidebarTrans: isLight ? 0.62 : 0.64,
        oklchTintStrength: isLight ? 0.08 : 0.1,
        selectedSwatchIndex: 0,
        mascotResonance: true,
        focalMode: 'auto',
        surfaceCohesion: 0.75,
        filmGrain: true,
        brandResonance: true,
        ambilight: true,
        galleryCurtain: true,
        focusSink: true,
        homePlaque: true,
      },
    };
  }

  function createDefaultConfig() {
    return {
      schemaVersion: 2,
      enabled: false,
      syncLightDarkSlot: false,
      pauseOnBlur: true,
      peekHotkey: 'Alt+Shift+P',
      steam: { authorizedRoot: '', filter: 'all' },
      library: { recent: [], favorites: [] },
      slots: { dark: createDefaultSlot('dark'), light: createDefaultSlot('light') },
      mediaRecipes: {},
    };
  }

  function computeMediaKey(slot, slotKey) {
    const src = slot && slot.source && typeof slot.source === 'object' ? slot.source : {};
    const kind = src.kind || 'builtin';
    if (kind === 'steam' && src.steamId) return `steam:${String(src.steamId)}`;
    if (kind === 'local') {
      if (src.assetId) return `local:${String(src.assetId)}`;
      if (src.path) return `path:${String(src.path).toLowerCase()}`;
    }
    const builtinId = VALID_BUILTIN_IDS.has(src.builtinId)
      ? src.builtinId
      : slotKey === 'light' ? 'daylight-blinds' : 'obsidian-caustics';
    return `builtin:${builtinId}`;
  }

  function pruneMediaRecipesLru(recipesObj, maxEntries) {
    if (!recipesObj || typeof recipesObj !== 'object') return recipesObj;
    const limit = maxEntries || MAX_MEDIA_RECIPES;
    const keys = Object.keys(recipesObj).filter((k) => isSafeRecipeKey(k));
    if (keys.length <= limit) return recipesObj;
    keys.sort((a, b) => (Number(recipesObj[b]?.updatedAt) || 0) - (Number(recipesObj[a]?.updatedAt) || 0));
    for (const dk of keys.slice(limit)) delete recipesObj[dk];
    return recipesObj;
  }

  function normalizeMediaRecipes(rawRecipes) {
    const out = {};
    if (!rawRecipes || typeof rawRecipes !== 'object' || Array.isArray(rawRecipes)) return out;
    const entries = [];
    for (const k of Object.keys(rawRecipes)) {
      if (!isSafeRecipeKey(k)) continue;
      const r = rawRecipes[k];
      if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
      entries.push([k, {
        stage: isValidStage(r.stage) ? r.stage : 'melt',
        directorMood: isValidDirectorMood(r.directorMood) ? r.directorMood : 'auto',
        depthSandwich: normalizeDepthSandwich(r.depthSandwich),
        exposure: Math.round(clamp(r.exposure ?? 0.36, 0.05, 0.95) * 100) / 100,
        blurPx: Math.round(clamp(r.blurPx ?? 0, 0, 24)),
        focalMode: isValidFocalMode(r.focalMode) ? r.focalMode : 'auto',
        selectedSwatchIndex: Math.round(clamp(r.selectedSwatchIndex ?? 0, 0, 3)),
        customized: r.customized !== false,
        updatedAt: Number(r.updatedAt) || 0,
      }]);
    }
    entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
    for (const [k, v] of entries.slice(0, MAX_MEDIA_RECIPES)) out[k] = v;
    return out;
  }

  function normalizeSlotConfig(raw, slotKey) {
    const base = createDefaultSlot(slotKey);
    if (!raw || typeof raw !== 'object') return base;
    const src = raw.source && typeof raw.source === 'object' ? raw.source : {};
    const adv = raw.advanced && typeof raw.advanced === 'object' ? raw.advanced : {};
    return {
      source: {
        kind: src.kind === 'local' || src.kind === 'steam' || src.kind === 'builtin' ? src.kind : base.source.kind,
        builtinId: VALID_BUILTIN_IDS.has(src.builtinId) ? src.builtinId : base.source.builtinId,
        path: typeof src.path === 'string' ? src.path : '',
        steamId: typeof src.steamId === 'string' ? src.steamId : '',
        assetId: typeof src.assetId === 'string' ? src.assetId : '',
      },
      fit: raw.fit === 'contain' ? 'contain' : 'cover',
      stage: isValidStage(raw.stage) ? raw.stage : base.stage,
      directorMood: isValidDirectorMood(raw.directorMood) ? raw.directorMood : base.directorMood,
      preset: raw.preset === 'focus' || raw.preset === 'balanced' || raw.preset === 'airy' ? raw.preset : base.preset,
      vibe: raw.vibe === 'static' || raw.vibe === 'ambient' || raw.vibe === 'reactive' ? raw.vibe : base.vibe,
      exposure: clamp(raw.exposure ?? base.exposure, 0.05, 0.95),
      blurPx: Math.round(clamp(raw.blurPx ?? base.blurPx, 0, 24)),
      advanced: {
        wcagLock: typeof adv.wcagLock === 'boolean' ? adv.wcagLock : base.advanced.wcagLock,
        depthSandwich: normalizeDepthSandwich(adv.depthSandwich),
        zonalReadingMask: clamp(adv.zonalReadingMask ?? base.advanced.zonalReadingMask, 0.35, 0.96),
        zonalSidebarTrans: clamp(adv.zonalSidebarTrans ?? base.advanced.zonalSidebarTrans, 0.15, 0.95),
        oklchTintStrength: clamp(adv.oklchTintStrength ?? base.advanced.oklchTintStrength, 0, 0.25),
        selectedSwatchIndex: Math.round(clamp(adv.selectedSwatchIndex ?? 0, 0, 3)),
        mascotResonance: typeof adv.mascotResonance === 'boolean' ? adv.mascotResonance : true,
        focalMode: isValidFocalMode(adv.focalMode) ? adv.focalMode : base.advanced.focalMode,
        surfaceCohesion: Math.round(clamp(adv.surfaceCohesion ?? base.advanced.surfaceCohesion, 0, 1) * 100) / 100,
        filmGrain: typeof adv.filmGrain === 'boolean' ? adv.filmGrain : base.advanced.filmGrain,
        brandResonance: typeof adv.brandResonance === 'boolean' ? adv.brandResonance : true,
        ambilight: typeof adv.ambilight === 'boolean' ? adv.ambilight : true,
        galleryCurtain: typeof adv.galleryCurtain === 'boolean' ? adv.galleryCurtain : true,
        focusSink: typeof adv.focusSink === 'boolean' ? adv.focusSink : true,
        homePlaque: typeof adv.homePlaque === 'boolean' ? adv.homePlaque : true,
      },
    };
  }

  function normalizeConfig(raw) {
    const base = createDefaultConfig();
    if (!raw || typeof raw !== 'object') return base;
    const st = raw.steam && typeof raw.steam === 'object' ? raw.steam : {};
    const lib = raw.library && typeof raw.library === 'object' ? raw.library : {};
    const sl = raw.slots && typeof raw.slots === 'object' ? raw.slots : {};
    return {
      schemaVersion: 2,
      enabled: Boolean(raw.enabled),
      syncLightDarkSlot: Boolean(raw.syncLightDarkSlot),
      pauseOnBlur: typeof raw.pauseOnBlur === 'boolean' ? raw.pauseOnBlur : true,
      peekHotkey: typeof raw.peekHotkey === 'string' && raw.peekHotkey ? raw.peekHotkey : 'Alt+Shift+P',
      steam: {
        authorizedRoot: typeof st.authorizedRoot === 'string' ? st.authorizedRoot : '',
        filter: st.filter === 'video' || st.filter === 'scene' ? st.filter : 'all',
      },
      library: {
        recent: Array.isArray(lib.recent)
          ? lib.recent.filter((it) => it && typeof it === 'object' && typeof it.id === 'string' && it.id).map((it) => ({
              id: it.id,
              path: typeof it.path === 'string' ? it.path : '',
              kind: it.kind === 'video' ? 'video' : 'image',
              name: typeof it.name === 'string' && it.name ? it.name : it.id,
              addedAt: Number(it.addedAt) || 0,
            }))
          : [],
        favorites: Array.isArray(lib.favorites) ? lib.favorites.filter((k) => typeof k === 'string' && k.length > 0) : [],
      },
      slots: { dark: normalizeSlotConfig(sl.dark, 'dark'), light: normalizeSlotConfig(sl.light, 'light') },
      mediaRecipes: normalizeMediaRecipes(raw.mediaRecipes),
    };
  }

  const state = {
    uiToken: '',
    lang: PS.i18n.normalizeLanguage(new URLSearchParams(window.location.search).get('lang') || navigator.language || 'zh-CN', 'zh-CN'),
    skin: 'prism-obsidian',
    hasPreciseHostSkin: false,
    hostTheme: 'dark',
    themeOverride: 'auto',
    activeSlot: 'dark',
    slotManualOverride: false,
    activeTab: 'builtin',
    localFilter: 'all',
    studioBaseUrl: '',
    masterAssets: null,
    nudgeDismissedKey: '',
    config: createDefaultConfig(),
    slotMeta: { dark: { hasExplicitStage: false, userAdjustedBlur: false }, light: { hasExplicitStage: false, userAdjustedBlur: false } },
    steamItems: [],
    steamStats: { total: 0, video: 0, scene: 0, web: 0, filtered: 0 },
    steamCandidates: [],
    diagnostics: { contrastRatio: null, apcaLc: null, swatches: null, lowContrast: false, objectPositionCss: '', depthSandwichState: '' },
    curator: {
      archetype: '', toneKey: '', recommendedStage: '', recommendedExposure: null, recommendedFocal: '',
      customized: false, mediaKey: '', swatches: null, polarityPressure: null, apcaLc: null, objectPositionCss: '',
      depthSandwichState: '',
    },
    curatorByMediaKey: Object.create(null),
    splitActive: false,
    peekActive: false,
    xyGuardPulse: false,
    offlineMode: false,
    syncTimer: null,
    pendingConfigSync: false,
    syncSeq: 0,
    mutationSeq: 0,
    pendingSteamId: '',
    syncInFlight: false,
    syncQueued: false,
    syncQueuedPatch: null,
    syncQueuedRollback: null,
    _syncLoopPromise: null,
    lastFullSyncAt: 0,
    isDragging: false,
    refreshRetryTimer: null,
    refreshRetryAttempt: 0,
    toastTimer: null,
  };

  const getActiveSlot = () => state.config.slots[state.activeSlot] || state.config.slots.dark;
  const isSlotLight = () => state.activeSlot === 'light';
  const getSlotMeta = (k) => state.slotMeta[k === 'light' ? 'light' : 'dark'];
  const getCurrentMediaKey = (k) => { const sk = k || state.activeSlot; return computeMediaKey(state.config.slots[sk] || getActiveSlot(), sk); };
  const wakeIfDisabled = () => { if (!state.config.enabled) state.config.enabled = true; };

  function getMasterBeautyUrl(worldId) {
    const found = BUILTIN_WORLDS.find((w) => w.id === worldId);
    if (found && found.masterThumb) return found.masterThumb;
    const fromServer = state.masterAssets && state.masterAssets[worldId] && state.masterAssets[worldId].beauty;
    if (typeof fromServer === 'string' && fromServer) {
      if (fromServer.startsWith('/')) return fromServer;
      try {
        const u = new URL(fromServer);
        if (u.pathname && u.pathname.startsWith('/masters/')) return u.pathname;
      } catch {}
    }
    return '';
  }

  function applyServerConfig(rawConfig) {
    if (!rawConfig || typeof rawConfig !== 'object') return false;
    syncSlotMetaFromRaw(rawConfig);
    state.config = normalizeConfig(rawConfig);
    return true;
  }

  function syncSlotMetaFromRaw(rawConfig) {
    if (!rawConfig || typeof rawConfig !== 'object') return;
    const rawSlots = rawConfig.slots && typeof rawConfig.slots === 'object' ? rawConfig.slots : {};
    for (const key of ['dark', 'light']) {
      if (rawSlots[key] && typeof rawSlots[key] === 'object' && isValidStage(rawSlots[key].stage)) {
        state.slotMeta[key].hasExplicitStage = true;
      }
    }
  }

  function ensureFreshStageOnPick(slotKey) {
    const key = slotKey === 'light' ? 'light' : 'dark';
    const slot = state.config.slots[key];
    const meta = state.slotMeta[key];
    if (!meta.hasExplicitStage) {
      slot.stage = 'melt';
      slot.blurPx = 0;
      meta.hasExplicitStage = true;
      meta.userAdjustedBlur = false;
      return true;
    }
    return false;
  }

  function getStoredRecipe(mediaKey) {
    const recipes = state.config.mediaRecipes;
    if (!recipes || typeof recipes !== 'object' || !isSafeRecipeKey(mediaKey)) return null;
    if (!Object.prototype.hasOwnProperty.call(recipes, mediaKey)) return null;
    const rec = recipes[mediaKey];
    return rec && typeof rec === 'object' ? rec : null;
  }

  function recordCurrentMediaRecipe(slotKeyOverride) {
    const sk = slotKeyOverride || state.activeSlot;
    const slot = state.config.slots[sk] || getActiveSlot();
    const key = computeMediaKey(slot, sk);
    if (!isSafeRecipeKey(key)) return null;
    if (!state.config.mediaRecipes || typeof state.config.mediaRecipes !== 'object') state.config.mediaRecipes = {};
    const entry = {
      stage: isValidStage(slot.stage) ? slot.stage : 'melt',
      directorMood: isValidDirectorMood(slot.directorMood) ? slot.directorMood : 'auto',
      depthSandwich: normalizeDepthSandwich(slot.advanced.depthSandwich),
      exposure: Math.round(clamp(slot.exposure, 0.05, 0.95) * 100) / 100,
      blurPx: Math.round(clamp(slot.blurPx, 0, 24)),
      focalMode: isValidFocalMode(slot.advanced.focalMode) ? slot.advanced.focalMode : 'auto',
      selectedSwatchIndex: Math.round(clamp(slot.advanced.selectedSwatchIndex, 0, 3)),
      customized: true,
      updatedAt: Date.now(),
    };
    state.config.mediaRecipes[key] = entry;
    pruneMediaRecipesLru(state.config.mediaRecipes, MAX_MEDIA_RECIPES);
    if (sk === state.activeSlot) {
      state.curator.mediaKey = key;
      state.curator.customized = true;
    }
    if (state.curatorByMediaKey[key]) state.curatorByMediaKey[key].customized = true;
    return { key, entry };
  }

  function applyStoredRecipeToSlot(slotKey) {
    const sk = slotKey === 'light' ? 'light' : 'dark';
    const slot = state.config.slots[sk];
    if (!slot) return false;
    const rec = getStoredRecipe(computeMediaKey(slot, sk));
    if (rec && rec.customized !== false) {
      if (isValidStage(rec.stage)) slot.stage = rec.stage;
      if (isValidDirectorMood(rec.directorMood)) slot.directorMood = rec.directorMood;
      if (rec.depthSandwich !== undefined) slot.advanced.depthSandwich = normalizeDepthSandwich(rec.depthSandwich);
      if (Number.isFinite(Number(rec.exposure))) slot.exposure = Math.round(clamp(rec.exposure, 0.05, 0.95) * 100) / 100;
      if (Number.isFinite(Number(rec.blurPx))) slot.blurPx = Math.round(clamp(rec.blurPx, 0, 24));
      if (isValidFocalMode(rec.focalMode)) slot.advanced.focalMode = rec.focalMode;
      if (Number.isFinite(Number(rec.selectedSwatchIndex))) slot.advanced.selectedSwatchIndex = Math.round(clamp(rec.selectedSwatchIndex, 0, 3));
      const meta = getSlotMeta(sk);
      meta.hasExplicitStage = true;
      meta.userAdjustedBlur = slot.blurPx > 0;
      return true;
    }
    return false;
  }

  function parseHexRgb(hex) {
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    const raw = m[1];
    return raw.length === 3
      ? [parseInt(raw[0] + raw[0], 16), parseInt(raw[1] + raw[1], 16), parseInt(raw[2] + raw[2], 16)]
      : [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
  }

  function detectSkinFromPayload(payload) {
    if (!payload) return null;
    const skins = new Set(['prism-obsidian', 'prism-warm', 'prism-crystal', 'prism-alabaster']);
    if (typeof payload === 'string') {
      const low = payload.toLowerCase();
      if (skins.has(low)) return low;
      return low === 'light' ? 'prism-crystal' : low === 'dark' ? 'prism-obsidian' : null;
    }
    if (typeof payload !== 'object') return null;
    const direct = String(payload.skin || payload.prismSkin || payload.themeId || payload.themeName || '').trim().toLowerCase();
    if (skins.has(direct)) return direct;
    const themeRaw = String(payload.themeType || payload.theme || payload.mode || '').trim().toLowerCase();
    const paletteRaw = String(payload.palette || '').trim().toLowerCase();
    const lightPreset = String(payload.lightPreset || '').trim().toLowerCase();
    let isLight = themeRaw === 'light';
    let isWarm = paletteRaw === 'warm' || lightPreset === 'alabaster';
    const cv = payload.cssVariables || payload.vars || payload.cssVars || payload.tokens || payload.themeVars || null;
    if (cv && typeof cv === 'object') {
      const bgRgb = parseHexRgb(cv['--background'] || cv['--ag-cs-tonal-1']);
      if (bgRgb && !themeRaw) isLight = (0.2126 * bgRgb[0] + 0.7152 * bgRgb[1] + 0.0722 * bgRgb[2]) / 255 > 0.5;
      const priRgb = parseHexRgb(cv['--primary']);
      if (priRgb && !paletteRaw && !lightPreset && priRgb[0] > priRgb[2] + 35) isWarm = true;
      if (bgRgb && !paletteRaw && !lightPreset && isLight && bgRgb[0] > bgRgb[2] + 4) isWarm = true;
    }
    return isLight ? (isWarm ? 'prism-alabaster' : 'prism-crystal') : (isWarm ? 'prism-warm' : 'prism-obsidian');
  }

  function sanitizeCssVarValue(val) {
    const s = String(val ?? '').trim();
    if (!s || s.length > 256 || /[;{}]|url\s*\(|expression\s*\(/i.test(s)) return '';
    return s;
  }

  function applyHostThemeMessage(payload, opts) {
    if (!payload) return;
    const htmlEl = document.documentElement;
    const options = opts && typeof opts === 'object' ? opts : {};
    const detectedSkin = detectSkinFromPayload(payload);
    if (detectedSkin) {
      if (options.coarseFallback && state.hasPreciseHostSkin) {
        const nextTheme = detectedSkin === 'prism-crystal' || detectedSkin === 'prism-alabaster' ? 'light' : 'dark';
        if (nextTheme !== state.hostTheme) {
          const isWarmFamily = state.skin === 'prism-warm' || state.skin === 'prism-alabaster';
          state.skin = nextTheme === 'light' ? (isWarmFamily ? 'prism-alabaster' : 'prism-crystal') : (isWarmFamily ? 'prism-warm' : 'prism-obsidian');
          state.hostTheme = nextTheme;
          htmlEl.setAttribute('data-skin', state.skin);
          htmlEl.setAttribute('data-theme', state.hostTheme);
          if (!state.slotManualOverride) state.activeSlot = state.hostTheme;
        }
      } else {
        state.skin = detectedSkin;
        state.hostTheme = detectedSkin === 'prism-crystal' || detectedSkin === 'prism-alabaster' ? 'light' : 'dark';
        if (options.fromHostBridge || options.preciseSkin) state.hasPreciseHostSkin = true;
        htmlEl.setAttribute('data-skin', state.skin);
        htmlEl.setAttribute('data-theme', state.hostTheme);
        if (!state.slotManualOverride) state.activeSlot = state.hostTheme;
      }
    }
    // 仅同步字体，避免旧宿主暗灰前景/背景变量拉低 Studio 校准后的 APCA 对比度与明度台阶
    const cv = typeof payload === 'object' ? (payload.cssVariables || payload.vars || payload.cssVars || payload.tokens || payload.themeVars) : null;
    if (cv && typeof cv === 'object' && Object.prototype.hasOwnProperty.call(cv, '--font-sans')) {
      const safeFont = sanitizeCssVarValue(cv['--font-sans']);
      if (safeFont) htmlEl.style.setProperty('--font-sans', safeFont);
    }
    if (typeof payload === 'object') {
      const incomingLang = payload.language || payload.lang || payload.locale;
      if (typeof incomingLang === 'string' && incomingLang.trim()) {
        const nextLang = PS.i18n.normalizeLanguage(incomingLang, state.lang);
        if (nextLang !== state.lang) {
          state.lang = nextLang;
          PS.app.applyLocalization();
        }
      }
    }
    PS.app.renderTopbar();
    if (state.activeTab === 'builtin') PS.gallery.renderBuiltinCards();
    else if (typeof PS.gallery.syncSelectionClasses === 'function') PS.gallery.syncSelectionClasses();
    PS.app.renderDarkroom();
    PS.pad.drawXYPad();
  }

  function applyThemeOverrideLocal(nextTheme, nextOverride) {
    const htmlEl = document.documentElement;
    if (nextOverride !== undefined) state.themeOverride = normalizeThemeOverride(nextOverride);
    if (nextTheme === 'dark' || nextTheme === 'light') {
      const isWarmFamily = state.skin === 'prism-warm' || state.skin === 'prism-alabaster';
      state.hostTheme = nextTheme;
      state.skin = nextTheme === 'light'
        ? (isWarmFamily ? 'prism-alabaster' : 'prism-crystal')
        : (isWarmFamily ? 'prism-warm' : 'prism-obsidian');
      htmlEl.setAttribute('data-theme', state.hostTheme);
      htmlEl.setAttribute('data-skin', state.skin);
      state.activeSlot = nextTheme;
      state.slotManualOverride = false;
      applyStoredRecipeToSlot(nextTheme);
    }
  }

  function getSkinAccentRgb() {
    if (state.skin === 'prism-warm') return [196, 93, 60];
    if (state.skin === 'prism-crystal') return [29, 88, 216];
    if (state.skin === 'prism-alabaster') return [181, 79, 45];
    return [46, 98, 204];
  }

  function normalizeSwatchColor(colorVal) {
    if (colorVal && typeof colorVal === 'object' && !Array.isArray(colorVal)) {
      if (typeof colorVal.hex === 'string') { const h = sanitizeCssVarValue(colorVal.hex); if (h) return h; }
      if (Array.isArray(colorVal.rgb) && colorVal.rgb.length >= 3) {
        return `rgb(${Math.round(clamp(colorVal.rgb[0], 0, 255))}, ${Math.round(clamp(colorVal.rgb[1], 0, 255))}, ${Math.round(clamp(colorVal.rgb[2], 0, 255))})`;
      }
    }
    if (Array.isArray(colorVal) && colorVal.length >= 3) {
      return `rgb(${Math.round(clamp(colorVal[0], 0, 255))}, ${Math.round(clamp(colorVal[1], 0, 255))}, ${Math.round(clamp(colorVal[2], 0, 255))})`;
    }
    return sanitizeCssVarValue(colorVal) || '#5b89d6';
  }

  function normalizePolarityPressure(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!raw.shouldNudge) return null;
    return {
      shouldNudge: true,
      requiredDimRatio: clamp(raw.requiredDimRatio ?? 0.4, 0, 1),
      recommendedPolarity: raw.recommendedPolarity === 'light' ? 'light' : 'dark',
      reason: typeof raw.reason === 'string' ? raw.reason : '',
    };
  }

  function getActiveCuratorSnapshot() {
    const mediaKey = getCurrentMediaKey();
    const cached = isSafeRecipeKey(mediaKey) ? state.curatorByMediaKey[mediaKey] : null;
    const directMatch = state.curator.mediaKey && state.curator.mediaKey === mediaKey ? state.curator : null;
    const src = directMatch || cached || (!state.curator.mediaKey ? state.curator : null);
    const storedRecipe = getStoredRecipe(mediaKey);
    return {
      mediaKey,
      archetype: src && VALID_ARCHETYPES.has(src.archetype) ? src.archetype : 'minimal-editorial',
      toneKey: src && VALID_TONE_KEYS.has(src.toneKey) ? src.toneKey : '',
      recommendedStage: src && isValidStage(src.recommendedStage) ? src.recommendedStage : '',
      recommendedExposure: src && Number.isFinite(Number(src.recommendedExposure)) ? Math.round(clamp(src.recommendedExposure, 0.05, 0.95) * 100) / 100 : null,
      recommendedFocal: src && isValidFocalMode(src.recommendedFocal) ? src.recommendedFocal : '',
      customized: Boolean((storedRecipe && storedRecipe.customized !== false) || (src && src.customized === true)),
      swatches: src && Array.isArray(src.swatches) && src.swatches.length >= 4 ? src.swatches.slice(0, 4) : null,
      polarityPressure: normalizePolarityPressure(src && src.polarityPressure),
      apcaLc: src && src.apcaLc != null && Number.isFinite(Number(src.apcaLc)) && Math.abs(Number(src.apcaLc)) > 0 ? Math.round(Math.abs(Number(src.apcaLc))) : null,
      objectPositionCss: src && typeof src.objectPositionCss === 'string' ? src.objectPositionCss : '',
    };
  }

  function getEffectiveSwatches() {
    const snap = getActiveCuratorSnapshot();
    if (snap.swatches && snap.swatches.length >= 4) return snap.swatches;
    if (state.diagnostics && Array.isArray(state.diagnostics.swatches) && state.diagnostics.swatches.length >= 4) {
      return state.diagnostics.swatches.slice(0, 4);
    }
    return DEFAULT_SWATCHES_BY_SKIN[state.skin] || DEFAULT_SWATCHES_BY_SKIN['prism-obsidian'];
  }

  // 严格单向只读遥测同步：仅更新只读遥测（palette/apcaLc/polarityPressure/depthSandwichState/activeSlotKey/hostTheme），绝不反向改写用户 stage/slots
  function applyCuratorSyncPayload(payload) {
    if (!payload || typeof payload !== 'object') return;
    const prevSlot = state.activeSlot;
    if (typeof payload.themeOverride === 'string') state.themeOverride = normalizeThemeOverride(payload.themeOverride);
    if ((payload.hostTheme === 'light' || payload.hostTheme === 'dark') && payload.hostTheme !== state.hostTheme) {
      applyHostThemeMessage(payload.hostTheme, { coarseFallback: true });
    }
    const incomingSlot = payload.activeSlotKey === 'light' || payload.activeSlotKey === 'dark' ? payload.activeSlotKey : '';
    if (incomingSlot && !state.slotManualOverride && state.activeSlot !== incomingSlot) {
      state.activeSlot = incomingSlot;
    }
    const slotAutoAligned = state.activeSlot !== prevSlot;

    const cur = payload.curator && typeof payload.curator === 'object' ? payload.curator : {};
    const payloadMediaKey = (typeof payload.mediaKey === 'string' && payload.mediaKey) || (typeof cur.mediaKey === 'string' && cur.mediaKey) || '';
    const archetype = VALID_ARCHETYPES.has(cur.archetype) ? cur.archetype : (VALID_ARCHETYPES.has(payload.archetype) ? payload.archetype : '');
    const toneKey = VALID_TONE_KEYS.has(cur.toneKey) ? cur.toneKey : (VALID_TONE_KEYS.has(payload.toneKey) ? payload.toneKey : '');
    const recommendedStage = isValidStage(cur.recommendedStage) ? cur.recommendedStage : '';
    const recommendedExposure = Number.isFinite(Number(cur.recommendedExposure)) ? Math.round(clamp(cur.recommendedExposure, 0.05, 0.95) * 100) / 100 : null;
    const recommendedFocal = isValidFocalMode(cur.recommendedFocal) ? cur.recommendedFocal : '';
    const rawPalette = Array.isArray(payload.palette) && payload.palette.length >= 4
      ? payload.palette
      : (Array.isArray(payload.swatches) && payload.swatches.length >= 4 ? payload.swatches : (Array.isArray(cur.palette) && cur.palette.length >= 4 ? cur.palette : null));
    const swatches = rawPalette ? rawPalette.slice(0, 4) : null;
    const customized = Boolean(cur.customized);
    const polarityPressure = normalizePolarityPressure(cur.polarityPressure || payload.polarityPressure);
    const rawApcaLc = cur.apcaLc ?? payload.apcaLc;
    const apcaLc = rawApcaLc != null && Number.isFinite(Number(rawApcaLc)) && Math.abs(Number(rawApcaLc)) > 0 ? Math.round(Math.abs(Number(rawApcaLc))) : null;
    const objectPositionCss = typeof (cur.objectPositionCss || payload.objectPositionCss) === 'string' ? (cur.objectPositionCss || payload.objectPositionCss) : '';
    const depthSandwichState = typeof (payload.depthSandwichState ?? cur.depthSandwichState) === 'string'
      ? String(payload.depthSandwichState ?? cur.depthSandwichState)
      : '';

    if (isSafeRecipeKey(payloadMediaKey)) {
      const prev = state.curatorByMediaKey[payloadMediaKey] || {};
      state.curatorByMediaKey[payloadMediaKey] = {
        mediaKey: payloadMediaKey,
        archetype: archetype || prev.archetype || 'minimal-editorial',
        toneKey: toneKey || prev.toneKey || '',
        recommendedStage: recommendedStage || prev.recommendedStage || '',
        recommendedExposure: recommendedExposure !== null ? recommendedExposure : Number.isFinite(Number(prev.recommendedExposure)) ? prev.recommendedExposure : null,
        recommendedFocal: recommendedFocal || prev.recommendedFocal || '',
        customized,
        swatches: swatches || prev.swatches || null,
        polarityPressure,
        apcaLc: apcaLc !== null ? apcaLc : prev.apcaLc ?? null,
        objectPositionCss: objectPositionCss || prev.objectPositionCss || '',
        depthSandwichState: depthSandwichState || prev.depthSandwichState || '',
      };
      const cacheKeys = Object.keys(state.curatorByMediaKey);
      if (cacheKeys.length > 32) delete state.curatorByMediaKey[cacheKeys[0]];
    }

    const currentKey = getCurrentMediaKey();
    if (slotAutoAligned || !payload.activeSlotKey || payload.activeSlotKey === state.activeSlot || (payloadMediaKey && payloadMediaKey === currentKey)) {
      state.curator = {
        archetype: archetype || state.curator.archetype || 'minimal-editorial',
        toneKey: toneKey || state.curator.toneKey || '',
        recommendedStage: recommendedStage || state.curator.recommendedStage || '',
        recommendedExposure: recommendedExposure !== null ? recommendedExposure : Number.isFinite(Number(state.curator.recommendedExposure)) ? state.curator.recommendedExposure : null,
        recommendedFocal: recommendedFocal || state.curator.recommendedFocal || '',
        customized,
        mediaKey: payloadMediaKey || currentKey,
        swatches: swatches || state.curator.swatches || null,
        polarityPressure,
        apcaLc: apcaLc !== null ? apcaLc : state.curator.apcaLc,
        objectPositionCss: objectPositionCss || state.curator.objectPositionCss || '',
        depthSandwichState: depthSandwichState || state.curator.depthSandwichState || '',
      };
      if (swatches && state.diagnostics) state.diagnostics.swatches = swatches;
      if (apcaLc !== null && state.diagnostics) state.diagnostics.apcaLc = apcaLc;
      if (depthSandwichState && state.diagnostics) state.diagnostics.depthSandwichState = depthSandwichState;
      PS.app.renderTopbar();
      PS.app.renderMoodBar();
      PS.app.renderDarkroom();
      if (slotAutoAligned) {
        if (state.activeTab === 'builtin') PS.gallery.renderBuiltinCards();
        else if (typeof PS.gallery.syncSelectionClasses === 'function') PS.gallery.syncSelectionClasses();
        PS.pad.drawXYPad();
      }
    }
  }

  const maxSafeExposureForBlur = (blurPx, isLight) => clamp((isLight ? 0.46 : 0.54) + clamp(blurPx / 24, 0, 1) * 0.18, 0.38, 0.74);
  const minSafeReadingMask = (exposure, blurPx, isLight) => clamp((isLight ? 0.76 : 0.72) + exposure * 0.16 - clamp(blurPx / 24, 0, 1) * 0.06, 0.62, 0.94);

  function isReadingContrastLow() {
    const slot = getActiveSlot();
    if (slot.advanced.wcagLock) return false;
    if (state.diagnostics && state.diagnostics.lowContrast === true) return true;
    if (state.diagnostics && state.diagnostics.apcaLc != null && Number.isFinite(Number(state.diagnostics.apcaLc)) && Math.abs(Number(state.diagnostics.apcaLc)) > 0) return Math.abs(Number(state.diagnostics.apcaLc)) < 62;
    if (state.diagnostics && state.diagnostics.contrastRatio != null && Number.isFinite(Number(state.diagnostics.contrastRatio)) && Number(state.diagnostics.contrastRatio) > 0) return Number(state.diagnostics.contrastRatio) < 4.5;
    return slot.exposure > maxSafeExposureForBlur(slot.blurPx, isSlotLight()) + 0.08 ||
      slot.advanced.zonalReadingMask < minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight()) - 0.12;
  }

  const makeFavKey = (type, id) => `${type}:${id}`;
  function isFavorited(type, id) {
    const favs = state.config.library.favorites || [];
    return favs.includes(makeFavKey(type, id)) || favs.includes(String(id));
  }

  function applyStateResponse(data) {
    if (!data || typeof data !== 'object') return;
    if (typeof data.studioBaseUrl === 'string' && data.studioBaseUrl) state.studioBaseUrl = data.studioBaseUrl;
    if (data.masterAssets && typeof data.masterAssets === 'object') state.masterAssets = data.masterAssets;
    const cfg = data.config || (data.state && data.state.config);
    if (cfg) applyServerConfig(cfg);
    if (typeof data.themeOverride === 'string') state.themeOverride = normalizeThemeOverride(data.themeOverride);
    else if (cfg && typeof cfg.themeOverride === 'string') state.themeOverride = normalizeThemeOverride(cfg.themeOverride);
    const explicitHostTheme = data.hostTheme === 'light' || data.hostTheme === 'dark' ? data.hostTheme : '';
    const rawActiveSkin = typeof data.activeSkin === 'string' ? data.activeSkin.trim().toLowerCase() : '';
    if (['prism-obsidian', 'prism-warm', 'prism-crystal', 'prism-alabaster'].includes(rawActiveSkin)) {
      const skinTheme = rawActiveSkin === 'prism-crystal' || rawActiveSkin === 'prism-alabaster' ? 'light' : 'dark';
      if (explicitHostTheme && explicitHostTheme !== skinTheme) {
        const isWarm = rawActiveSkin === 'prism-warm' || rawActiveSkin === 'prism-alabaster';
        applyHostThemeMessage(explicitHostTheme === 'light' ? (isWarm ? 'prism-alabaster' : 'prism-crystal') : (isWarm ? 'prism-warm' : 'prism-obsidian'), { preciseSkin: true });
      } else {
        applyHostThemeMessage(rawActiveSkin, { preciseSkin: true });
      }
    } else if (explicitHostTheme) {
      applyHostThemeMessage(explicitHostTheme, { coarseFallback: true });
    } else if (data.activeTheme) {
      const coarse = typeof data.activeTheme === 'string' && ['dark', 'light'].includes(data.activeTheme.trim().toLowerCase());
      applyHostThemeMessage(data.activeTheme, { coarseFallback: coarse });
    }
    if (data.diagnostics && typeof data.diagnostics === 'object') {
      state.diagnostics = { ...state.diagnostics, ...data.diagnostics };
      if (typeof data.diagnostics.splitActive === 'boolean') state.splitActive = data.diagnostics.splitActive;
    }
    if (data.curator && typeof data.curator === 'object') {
      applyCuratorSyncPayload({ curator: data.curator, swatches: data.diagnostics?.swatches });
    }
    if (data.steam && typeof data.steam === 'object') {
      if (Array.isArray(data.steam.items)) state.steamItems = data.steam.items;
      if (data.steam.stats && typeof data.steam.stats === 'object') state.steamStats = data.steam.stats;
      if (typeof data.steam.authorizedRoot === 'string' && data.steam.authorizedRoot) state.config.steam.authorizedRoot = data.steam.authorizedRoot;
    }
  }

  PS.state = {
    VALID_STAGES, VALID_FOCAL_MODES, VALID_DIRECTOR_MOODS, VALID_DEPTH_MODES, XY_ANCHORS,
    BUILTIN_WORLDS, DEFAULT_SWATCHES_BY_SKIN, MAX_MEDIA_RECIPES,
    clamp, lerp, isValidStage, isValidFocalMode, isValidDirectorMood, normalizeDepthSandwich, normalizeThemeOverride, isSafeRecipeKey,
    createDefaultSlot, createDefaultConfig, normalizeSlotConfig, normalizeConfig,
    state, getActiveSlot, isSlotLight, getSlotMeta, getMasterBeautyUrl, applyServerConfig, syncSlotMetaFromRaw, ensureFreshStageOnPick, wakeIfDisabled,
    computeMediaKey, getCurrentMediaKey, getStoredRecipe, pruneMediaRecipesLru, normalizeMediaRecipes,
    recordCurrentMediaRecipe, applyStoredRecipeToSlot,
    parseHexRgb, detectSkinFromPayload, sanitizeCssVarValue, applyHostThemeMessage, applyThemeOverrideLocal, getSkinAccentRgb,
    maxSafeExposureForBlur, minSafeReadingMask, isReadingContrastLow,
    makeFavKey, isFavorited, normalizeSwatchColor, getActiveCuratorSnapshot, getEffectiveSwatches,
    applyCuratorSyncPayload, applyStateResponse,
  };
})();
