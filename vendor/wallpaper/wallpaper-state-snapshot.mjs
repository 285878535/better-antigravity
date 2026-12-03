import { DEFAULT_WALLPAPER_CONFIG_V2 } from './recipe-store.mjs';

export const LIGHT_OPTICS_PRESET = 'builtin:light-slot-optics';

export function createWallpaperStateSnapshots(deps = {}) {
  const {
    getConfig, getLiveSceneState, toPublicLiveScene, slotMedia, streamCtrl,
    getMediaError, getPlatform, getValidateOpts, getSchemaVersion, getConfigPresets,
    getSlotFields, getSteamSummary,
  } = deps;

  function getDiagnostics() {
    const validateOpts = getValidateOpts();
    return {
      schemaVersion: getSchemaVersion(), serverRunning: streamCtrl.isRunning(), serverPort: streamCtrl.getPort(),
      rev: streamCtrl.getRev(), mediaError: getMediaError(), platform: getPlatform(),
      maxBlobBytes: validateOpts.maxBlobBytes,
      maxImageBytes: validateOpts.maxImageBytes, maxVideoBytes: validateOpts.maxVideoBytes,
    };
  }

  function getConfigSync(slotKey = 'dark') {
    const key = slotKey === 'light' ? 'light' : 'dark';
    const config = getConfig();
    const liveState = getLiveSceneState();
    const lightOptics = config.mediaPresets?.[LIGHT_OPTICS_PRESET] || DEFAULT_WALLPAPER_CONFIG_V2;
    const lightSlot = { ...config.slots.light, dimOverlay: lightOptics.dimOverlay, convOverlay: lightOptics.convOverlay };
    const selected = key === 'light' ? lightSlot : config.slots.dark;
    const resolveLiveScene = (slotKey) => {
      if (!config.enabled || !liveState) return null;
      const slot = config.slots[slotKey];
      if ((liveState.slot || 'dark') !== slotKey) return null;
      if (slot?.mediaType === 'live-scene' && slot?.source?.kind === 'steam'
        && slot?.source?.steamId === liveState.workshopId) {
        return toPublicLiveScene(liveState);
      }
      return null;
    };
    const mediaMeta = (slotKey) => {
      const media = slotMedia[slotKey];
      const companions = streamCtrl.getSlotCompanionUrls(slotKey);
      const slot = config.slots[slotKey];
      const liveScene = resolveLiveScene(slotKey);
      if (!media && !liveScene) return null;
      return {
        mediaType: liveScene ? 'live-scene' : media.mediaType,
        ...(media ? { mimeType: media.mimeType, size: media.size } : {}),
        companionFgUrl: companions.companionFgUrl,
        companionDepthUrl: companions.companionDepthUrl,
        ...(liveScene ? { liveScene, previewUrl: streamCtrl.getSlotMediaUrl(slotKey) || '' } : {}),
        ...(!liveScene && (media?.isBakedSceneVideo || slot?.source?.bakedScene) ? { isBakedSceneVideo: true, bakedScene: true } : {}),
        ...(!liveScene && (media?.scenePendingBake || slot?.source?.scenePendingBake) ? { scenePendingBake: true } : {}),
      };
    };
    const darkUrl = streamCtrl.getSlotMediaUrl('dark');
    const darkMeta = mediaMeta('dark');
    const lightOwnMeta = mediaMeta('light');
    const inheritDark = config.syncLightDarkSlot === true && !lightOwnMeta && Boolean(darkMeta);
    const lightMeta = inheritDark ? darkMeta : lightOwnMeta;
    const lightUrl = inheritDark ? darkUrl : streamCtrl.getSlotMediaUrl('light');
    const selectedMeta = key === 'light' ? lightMeta : darkMeta;
    const topLiveScene = selectedMeta?.liveScene;
    const mediaPath = key === 'light' && !inheritDark ? selected.source.path || '' : config.mediaPath || '';
    const recipes = {};
    for (const key of Object.keys(config.mediaRecipes || {})) {
      const value = config.mediaRecipes[key];
        if (getConfigPresets().isValidMediaRecipeKey(key) && value && typeof value === 'object' && !Array.isArray(value)) {
        recipes[key] = { ...value };
      }
    }
    return {
      version: 1, schemaVersion: getSchemaVersion(), singleSlotMigrated: Boolean(config.singleSlotMigrated),
      enabled: Boolean(config.enabled), syncLightDarkSlot: Boolean(config.syncLightDarkSlot),
      adaptiveTint: config.adaptiveTint !== false, activeSlotKey: key, effectiveSlotKey: key,
      pauseOnBlur: Boolean(config.pauseOnBlur), peekHotkey: config.peekHotkey || 'Alt+Shift+P',
      mediaPath, path: mediaPath,
      mediaType: selectedMeta?.mediaType || (key === 'dark' ? config.mediaType : selected.mediaType) || '',
      mediaUrl: key === 'light' ? lightUrl : darkUrl ? streamCtrl.buildMediaUrl() : '',
      opacity: key === 'light' ? selected.exposure : config.opacity,
      blurPx: key === 'light' ? selected.blurPx : config.blurPx,
      dimOverlay: key === 'light' ? selected.dimOverlay ?? config.dimOverlay : config.dimOverlay,
      convOverlay: key === 'light' && Object.hasOwn(selected, 'convOverlay') ? selected.convOverlay : config.convOverlay ?? null,
      fit: key === 'light' ? selected.fit : config.fit,
      slotMediaUrls: { dark: darkUrl, light: lightUrl },
      slotMediaMeta: { dark: darkMeta, light: lightMeta },
      ...(topLiveScene ? { liveScene: topLiveScene } : {}),
      steam: { authorizedRoot: config.steam?.authorizedRoot || '', filter: config.steam?.filter || 'all' },
      library: {
        recent: (config.library?.recent || []).map((entry) => ({ ...entry })),
        favorites: [...(config.library?.favorites || [])],
      },
      slots: {
        dark: { ...config.slots.dark, source: { ...config.slots.dark.source }, advanced: { ...config.slots.dark.advanced } },
        light: { ...lightSlot, source: { ...lightSlot.source }, advanced: { ...lightSlot.advanced } },
      },
      mediaRecipes: recipes,
      mediaPresets: getConfigPresets().cloneMediaPresetsMap(config.mediaPresets),
      rev: streamCtrl.getRev(), serverRunning: streamCtrl.isRunning(), mediaError: getMediaError(),
      configMutSeq: deps.getMutationSeq(), switchEpoch: deps.getSwitchEpoch(),
    };
  }

  function getStateSync(slotKey) {
    const config = getConfigSync(slotKey);
    return {
      ok: true, config, activeTheme: config.activeSlotKey, ...getSlotFields(config), steam: getSteamSummary(),
      diagnostics: getDiagnostics(), serverRunning: config.serverRunning,
      configMutSeq: deps.getMutationSeq(), switchEpoch: deps.getSwitchEpoch(),
    };
  }

  return { getDiagnostics, getConfigSync, getStateSync };
}
