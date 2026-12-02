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

  function getConfigSync() {
    const config = getConfig();
    const liveState = getLiveSceneState();
    const resolveLiveScene = () => {
      if (!config.enabled || !liveState) return null;
      const slot = config.slots?.dark;
      if (slot?.mediaType === 'live-scene' && slot?.source?.kind === 'steam'
        && slot?.source?.steamId === liveState.workshopId) {
        return toPublicLiveScene(liveState);
      }
      return null;
    };
    const mediaMeta = () => {
      const media = slotMedia.dark;
      const companions = streamCtrl.getSlotCompanionUrls('dark');
      const slot = config.slots?.dark;
      const liveScene = resolveLiveScene();
      if (!media && !liveScene) return null;
      return {
        mediaType: liveScene ? 'live-scene' : media.mediaType,
        ...(media ? { mimeType: media.mimeType, size: media.size } : {}),
        companionFgUrl: companions.companionFgUrl,
        companionDepthUrl: companions.companionDepthUrl,
        ...(liveScene ? { liveScene, previewUrl: streamCtrl.getSlotMediaUrl('dark') || '' } : {}),
        ...(!liveScene && (media?.isBakedSceneVideo || slot?.source?.bakedScene) ? { isBakedSceneVideo: true, bakedScene: true } : {}),
        ...(!liveScene && (media?.scenePendingBake || slot?.source?.scenePendingBake) ? { scenePendingBake: true } : {}),
      };
    };
    const topLiveScene = resolveLiveScene();
    const darkUrl = streamCtrl.getSlotMediaUrl('dark');
    const darkMeta = mediaMeta();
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
      adaptiveTint: config.adaptiveTint !== false, activeSlotKey: 'dark', effectiveSlotKey: 'dark',
      pauseOnBlur: Boolean(config.pauseOnBlur), peekHotkey: config.peekHotkey || 'Alt+Shift+P',
      mediaPath: config.mediaPath || '', path: config.mediaPath || '',
      mediaType: topLiveScene ? 'live-scene' : (slotMedia.dark ? slotMedia.dark.mediaType : config.mediaType || ''),
      mediaUrl: streamCtrl.buildMediaUrl(), opacity: config.opacity, blurPx: config.blurPx,
      dimOverlay: config.dimOverlay, convOverlay: config.convOverlay ?? null, fit: config.fit,
      slotMediaUrls: { dark: darkUrl, light: darkUrl }, slotMediaMeta: { dark: darkMeta, light: darkMeta },
      ...(topLiveScene ? { liveScene: topLiveScene } : {}),
      steam: { authorizedRoot: config.steam?.authorizedRoot || '', filter: config.steam?.filter || 'all' },
      library: {
        recent: (config.library?.recent || []).map((entry) => ({ ...entry })),
        favorites: [...(config.library?.favorites || [])],
      },
      slots: {
        dark: { ...config.slots.dark, source: { ...config.slots.dark.source }, advanced: { ...config.slots.dark.advanced } },
        light: { ...config.slots.light, source: { ...config.slots.light.source }, advanced: { ...config.slots.light.advanced } },
      },
      mediaRecipes: recipes,
      mediaPresets: getConfigPresets().cloneMediaPresetsMap(config.mediaPresets),
      rev: streamCtrl.getRev(), serverRunning: streamCtrl.isRunning(), mediaError: getMediaError(),
      configMutSeq: deps.getMutationSeq(), switchEpoch: deps.getSwitchEpoch(),
    };
  }

  function getStateSync() {
    const config = getConfigSync();
    return {
      ok: true, config, activeTheme: 'dark', ...getSlotFields(config), steam: getSteamSummary(),
      diagnostics: getDiagnostics(), serverRunning: config.serverRunning,
      configMutSeq: deps.getMutationSeq(), switchEpoch: deps.getSwitchEpoch(),
    };
  }

  return { getDiagnostics, getConfigSync, getStateSync };
}
