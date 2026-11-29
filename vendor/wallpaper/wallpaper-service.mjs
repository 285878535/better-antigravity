// Obsidian Prism — Channel 7 本地壁纸与策划后台薄调度入口（Schema v2/v4，零第三方依赖 ESM）
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { decodeBase64Utf8Path, resolveWindowsWatcherExePath } from '../../src/security/win-picker.mjs';
import {
  ALLOWED_MEDIA_EXTENSIONS,
  CONTROL_CHAR_RE,
  MAX_BLOB_FALLBACK_BYTES,
  MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES,
  MAX_VIDEO_FILE_BYTES,
  RECENT_ID_RE,
  WALLPAPER_CONFIG_FILENAME,
  WORKSHOP_ID_RE,
  clampNumber,
  execFilePromise,
  findCompanionDepthAssets,
  hasOwn,
  isPlainObject,
  isStrictlyWithinDir,
  realpathNativeCleanSync,
  resolveWallpaperConfigPath,
  validateWallpaperMediaPath,
  verifyMediaMagicBytes,
} from './media-security.mjs';
import {
  DEFAULT_DARK_SLOT,
  DEFAULT_LIGHT_SLOT,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_CONFIG_V2,
  MAX_FAVORITE_ITEMS,
  MAX_MEDIA_PRESETS,
  PRESET_PROFILES,
  WALLPAPER_SCHEMA_VERSION,
  applySourceSwitchRecipesAndReset,
  applyTopAndSlotPatches,
  computeMediaKey,
  getSlotMediaRecipeKeys,
  isSameSlotSource,
  isValidMediaRecipeKey,
  normalizeSlotName,
  readConfigFileSync,
  recordRecentMedia,
  sanitizeStoredConfig,
  writeConfigFileAtomicSync,
} from './recipe-store.mjs';
import {
  applyPresetToSlotAndConfig,
  buildPresetFromSlotAndConfig,
  cloneMediaPresetsMap,
  deleteMediaPreset,
  getSmartDefaultPreset,
  isValidMediaPresetKey,
  resolveMediaPresetByKeys,
  sanitizeMediaPresets,
  upsertMediaPreset,
} from './media-preset-store.mjs';
import {
  createEmptySteamCache,
  detectSteamLibraries,
  parseSteamLibraryFoldersVdf,
  resolveAuthorizedSteamItem,
  scanSteamWorkshopDir,
  validateSteamRootPath,
} from './steam-connector.mjs';
import { createMediaStreamController, readBlobFileAsync, validateSteamSceneSource } from './media-stream.mjs';
import { prepareSceneBundle, clearSceneCache } from '../../src/daemon/wallpaper-scene-pkg.mjs';

export {
  WALLPAPER_CONFIG_FILENAME,
  WALLPAPER_SCHEMA_VERSION,
  MAX_BLOB_FALLBACK_BYTES,
  MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES,
  MAX_VIDEO_FILE_BYTES,
  MAX_MEDIA_PRESETS,
  DEFAULT_DARK_SLOT,
  DEFAULT_LIGHT_SLOT,
  PRESET_PROFILES,
  DEFAULT_WALLPAPER_CONFIG,
  DEFAULT_WALLPAPER_CONFIG_V2,
  ALLOWED_MEDIA_EXTENSIONS,
  resolveWallpaperConfigPath,
  validateWallpaperMediaPath,
  findCompanionDepthAssets,
  verifyMediaMagicBytes,
  validateSteamRootPath,
  parseSteamLibraryFoldersVdf,
  scanSteamWorkshopDir,
  detectSteamLibraries,
  sanitizeStoredConfig,
  writeConfigFileAtomicSync,
  computeMediaKey,
  getSmartDefaultPreset,
  isValidMediaPresetKey,
  sanitizeMediaPresets,
};

const WIN_WALLPAPER_FILE_FILTER =
  'Wallpapers (*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif;*.mp4;*.webm)|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif;*.mp4;*.webm|Images (*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif)|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif|Videos (*.mp4;*.webm)|*.mp4;*.webm';
const MAC_PICK_MEDIA_SCRIPT =
  'POSIX path of (choose file with prompt "Select Wallpaper" of type {"public.jpeg", "public.png", "public.webp", "com.compuserve.gif", "public.avif", "public.mpeg-4", "org.webmproject.webm"})';

export function createWallpaperService(opts = {}) {
  const configPath = resolveWallpaperConfigPath(opts);
  const sceneCacheRoot = opts.sceneCacheDir || path.join(path.dirname(configPath), '.cache', 'scene');
  const platform = opts.platform || process.platform;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const fsPromisesImpl = opts.fsPromises || fs.promises;
  const validateOpts = {
    ...(opts.extraBlockedDirs ? { extraBlockedDirs: opts.extraBlockedDirs } : {}),
    ...(Number.isFinite(Number(opts.maxImageBytes)) && Number(opts.maxImageBytes) > 0 ? { maxImageBytes: Number(opts.maxImageBytes) } : {}),
    ...(Number.isFinite(Number(opts.maxVideoBytes)) && Number(opts.maxVideoBytes) > 0 ? { maxVideoBytes: Number(opts.maxVideoBytes) } : {}),
  };

  let config = readConfigFileSync(configPath);
  const slotMedia = { dark: null, light: null };
  let activeMedia = null;
  let mediaError = '';
  let pickInFlightPromise = null;
  let activePickerChild = null;
  let blobInFlight = null;
  let disposed = false;
  let steamCache = createEmptySteamCache();
  // 单实例 Promise 串行互斥队列：确保并发连切、挑图、清空与收藏严格 FIFO 读写落盘，零并发覆写竞态
  let _writeQueue = Promise.resolve();

  function enqueueWrite(task) {
    const run = () => {
      if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
      return task();
    };
    const next = _writeQueue.then(run, run);
    _writeQueue = next.then(() => undefined, () => undefined);
    return next;
  }

  const getEffectiveSlotMedia = (slotName) => {
    const norm = normalizeSlotName(slotName);
    return config.syncLightDarkSlot && norm === 'light' ? slotMedia.dark : slotMedia[norm];
  };
  const hasAnyExternalActiveMedia = () => Boolean(slotMedia.dark || slotMedia.light);

  const streamCtrl = createMediaStreamController({
    validateOpts,
    isDisposed: () => disposed,
    isConfigEnabled: () => Boolean(config.enabled),
    hasAnyExternalActiveMedia,
    getActiveMedia: () => activeMedia,
    getEffectiveSlotMedia,
    setMediaError: (errCode) => { mediaError = errCode; },
    getSteamCache: () => steamCache,
    getSteamAuthorizedRoot: () => config.steam?.authorizedRoot || '',
    getRecentList: () => config.library?.recent || [],
    getSceneCacheRoot: () => sceneCacheRoot,
  });

  function attachCompanionMeta(media, companionOpts = validateOpts) {
    if (!media || !media.realPath) return media;
    const companions = findCompanionDepthAssets(media.realPath, companionOpts);
    return {
      ...media,
      companionFg: companions.fg ? { ...companions.fg, maxBytes: MAX_COMPANION_DEPTH_BYTES } : null,
      companionDepth: companions.depth ? { ...companions.depth, maxBytes: MAX_COMPANION_DEPTH_BYTES } : null,
    };
  }

  function validateSlotSource(slotCfg) {
    const src = slotCfg?.source;
    if (!src || src.kind === 'builtin') return { ok: true, media: null };
    if (src.kind === 'local') {
      if (!src.path) return { ok: true, media: null };
      const checked = validateWallpaperMediaPath(src.path, validateOpts);
      return checked.ok
        ? { ok: true, media: attachCompanionMeta(checked, validateOpts) }
        : { ok: false, code: checked.code, error: checked.error };
    }
    if (src.kind === 'steam') {
      if (src.mediaType === 'scene') {
        return validateSteamSceneSource(src, config.steam?.authorizedRoot || '', sceneCacheRoot, validateOpts);
      }
      const authRoot = config.steam?.authorizedRoot || '';
      if (!authRoot || !WORKSHOP_ID_RE.test(src.steamId || '')) {
        return { ok: false, code: 'steam-not-authorized', error: 'Steam workshop root is not authorized' };
      }
      const rootCheck = validateSteamRootPath(authRoot, validateOpts);
      if (!rootCheck.ok) return { ok: false, code: rootCheck.code, error: rootCheck.error };
      let itemRealDir;
      try {
        itemRealDir = realpathNativeCleanSync(path.join(rootCheck.realPath, src.steamId));
      } catch {
        return { ok: false, code: 'file-not-found', error: 'Steam workshop item directory not found' };
      }
      if (!isStrictlyWithinDir(itemRealDir, rootCheck.realPath)) {
        return { ok: false, code: 'path-outside-root', error: 'Steam workshop item escapes authorized root' };
      }
      if (!src.path) return { ok: false, code: 'file-not-found', error: 'Steam workshop media path missing' };
      const checked = validateWallpaperMediaPath(src.path, { ...validateOpts, expectedRootDir: itemRealDir });
      return checked.ok
        ? { ok: true, media: attachCompanionMeta({ ...checked, expectedRootDir: itemRealDir }, { ...validateOpts, expectedRootDir: itemRealDir }) }
        : { ok: false, code: checked.code, error: checked.error };
    }
    return { ok: true, media: null };
  }

  function refreshSlotMediaFromConfig(targetCfg = config) {
    let firstErr = '';
    for (const key of ['dark', 'light']) {
      const slotCfg = targetCfg.slots?.[key];
      const check = validateSlotSource(slotCfg);
      if (check.ok) {
        slotMedia[key] = check.media;
        if (check.media && slotCfg.source.path !== check.media.realPath) slotCfg.source.path = check.media.realPath;
      } else {
        slotMedia[key] = null;
        if (!firstErr) firstErr = check.code || 'invalid-media';
      }
    }
    activeMedia = slotMedia.dark || slotMedia.light || null;
    mediaError = firstErr;
    if (activeMedia) {
      targetCfg.mediaPath = activeMedia.realPath;
      targetCfg.path = activeMedia.realPath;
      targetCfg.mediaType = activeMedia.mediaType;
    } else if (targetCfg.slots?.dark?.source?.kind === 'builtin' && targetCfg.slots?.light?.source?.kind === 'builtin') {
      targetCfg.mediaPath = '';
      targetCfg.path = '';
      targetCfg.mediaType = '';
    }
  }

  refreshSlotMediaFromConfig(config);

  function killActivePickerChild() {
    const ch = activePickerChild;
    activePickerChild = null;
    if (!ch) return;
    try { if (typeof ch.kill === 'function' && !ch.killed) ch.kill('SIGTERM'); } catch {
      try { if (typeof ch.kill === 'function') ch.kill(); } catch {}
    }
  }

  function getSteamSummary() {
    const authorizedRoot = config.steam?.authorizedRoot || '';
    const matched = steamCache.root === authorizedRoot;
    return {
      authorized: Boolean(authorizedRoot),
      authorizedRoot,
      filter: config.steam?.filter || 'all',
      scanned: Boolean(steamCache.scannedAt > 0 && matched),
      scannedAt: steamCache.scannedAt,
      items: matched ? steamCache.items : [],
      stats: matched ? { ...steamCache.stats } : { total: 0, video: 0, scene: 0, web: 0, filtered: 0 },
    };
  }

  function getDiagnostics() {
    return {
      schemaVersion: WALLPAPER_SCHEMA_VERSION,
      serverRunning: streamCtrl.isRunning(),
      serverPort: streamCtrl.getPort(),
      rev: streamCtrl.getRev(),
      mediaError,
      maxImageBytes: validateOpts.maxImageBytes || MAX_IMAGE_FILE_BYTES,
      maxVideoBytes: validateOpts.maxVideoBytes || MAX_VIDEO_FILE_BYTES,
      maxBlobBytes: MAX_BLOB_FALLBACK_BYTES,
      platform,
    };
  }

  function resolveSlotKeys(activeTheme = 'dark', cfgRef = config) {
    const activeSlotKey = normalizeSlotName(activeTheme);
    const effectiveSlotKey = cfgRef.syncLightDarkSlot ? 'dark' : activeSlotKey;
    return { activeSlotKey, effectiveSlotKey };
  }

  function resolveCanonicalMediaKey(slotCfg, cfgRef, slotKey) {
    const keys = getSlotMediaRecipeKeys(slotCfg, cfgRef, slotKey);
    const valid = keys.find((k) => isValidMediaPresetKey(k));
    if (valid) return valid;
    const fb = computeMediaKey(slotCfg, slotKey);
    return isValidMediaPresetKey(fb) ? fb : '';
  }

  function getExplicitTuningFlags(src, slotKey, targetSlot) {
    const hasSlots = isPlainObject(src.slots);
    const sp = hasSlots && isPlainObject(src.slots[slotKey]) ? src.slots[slotKey] : null;
    const dp = hasOwn(src, 'slot') && targetSlot === slotKey ? (isPlainObject(src.patch) ? src.patch : src) : null;
    const topTarget = !hasSlots && !hasOwn(src, 'slot') && targetSlot === slotKey;
    const flatTarget = !hasSlots && targetSlot === slotKey;
    const hasSlotField = (k) => Boolean((sp && hasOwn(sp, k)) || (dp && hasOwn(dp, k)));

    const exposure = hasSlotField('exposure') || hasSlotField('opacity') || (flatTarget && hasOwn(src, 'opacity'));
    const blurPx = hasSlotField('blurPx') || (flatTarget && hasOwn(src, 'blurPx'));
    const scale = hasSlotField('scale') || (topTarget && hasOwn(src, 'scale'));
    const sat = hasSlotField('sat') || (topTarget && hasOwn(src, 'sat'));
    const stage = hasSlotField('stage') || (topTarget && hasOwn(src, 'stage'));
    const directorMood = hasSlotField('directorMood') || hasSlotField('mood') || (topTarget && (hasOwn(src, 'directorMood') || hasOwn(src, 'mood')));
    const fit = hasSlotField('fit') || (flatTarget && hasOwn(src, 'fit'));
    const focalX = hasSlotField('focalX') || (topTarget && hasOwn(src, 'focalX'));
    const focalY = hasSlotField('focalY') || (topTarget && hasOwn(src, 'focalY'));
    const presetApplied = hasSlotField('preset');
    const dimOverlay = hasOwn(src, 'dimOverlay');
    const convOverlay = hasOwn(src, 'convOverlay');

    const slotTouched = Boolean(exposure || blurPx || scale || sat || stage || directorMood || fit || focalX || focalY || presetApplied);
    const topTouched = Boolean((dimOverlay || convOverlay) && targetSlot === slotKey);
    return {
      exposure, blurPx, scale, sat, stage, directorMood, fit, focalX, focalY,
      dimOverlay, convOverlay, slotTouched, topTouched, any: slotTouched || topTouched,
    };
  }

  function keyMatchesCandidates(targetKey, candidates) {
    if (!targetKey || !Array.isArray(candidates)) return false;
    const lowerTarget = targetKey.startsWith('path:') ? targetKey.toLowerCase() : targetKey;
    return candidates.some((k) => k === targetKey || (k.startsWith('path:') && targetKey.startsWith('path:') && k.toLowerCase() === lowerTarget));
  }

  function applyMediaPresetsLifecycle(nextCfg, src, prevSlotSources, targetSlot, mirrorSlotKey) {
    const resetKey = hasOwn(src, 'resetRecipeKey') && typeof src.resetRecipeKey === 'string' ? src.resetRecipeKey.trim() : '';
    if (resetKey) {
      const toPurge = [resetKey];
      for (const k of ['dark', 'light']) {
        const cands = getSlotMediaRecipeKeys(nextCfg.slots[k], nextCfg, k);
        if (keyMatchesCandidates(resetKey, cands)) toPurge.push(...cands);
      }
      nextCfg.mediaPresets = deleteMediaPreset(nextCfg.mediaPresets, toPurge).mediaPresets;
    }

    for (const key of ['dark', 'light']) {
      const slotCfg = nextCfg.slots[key];
      const sourceChanged = !isSameSlotSource(prevSlotSources[key], slotCfg.source);
      const explicit = getExplicitTuningFlags(src, key, targetSlot);
      const candidates = getSlotMediaRecipeKeys(slotCfg, nextCfg, key);
      const canonicalKey = resolveCanonicalMediaKey(slotCfg, nextCfg, key);
      const isResetTarget = Boolean(resetKey && keyMatchesCandidates(resetKey, candidates));
      if (!canonicalKey) continue;

      if (sourceChanged) {
        const hit = resolveMediaPresetByKeys(nextCfg.mediaPresets, candidates);
        if (hit && !isResetTarget) {
          applyPresetToSlotAndConfig(slotCfg, nextCfg, hit.preset, key, explicit, key === mirrorSlotKey);
          if (explicit.any) {
            nextCfg.mediaPresets = upsertMediaPreset(
              nextCfg.mediaPresets,
              canonicalKey,
              buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, hit.preset),
              key
            );
          } else {
            nextCfg.mediaPresets = upsertMediaPreset(nextCfg.mediaPresets, hit.key, { ...hit.preset }, key);
          }
        } else {
          const hasLegacyRecipe = candidates.some(
            (k) => hasOwn(nextCfg.mediaRecipes, k) && nextCfg.mediaRecipes[k]?.customized === true
          );
          if (!hasLegacyRecipe) {
            applyPresetToSlotAndConfig(slotCfg, nextCfg, getSmartDefaultPreset(key), key, explicit, key === mirrorSlotKey);
          }
          if (explicit.any && !isResetTarget) {
            nextCfg.mediaPresets = upsertMediaPreset(
              nextCfg.mediaPresets,
              canonicalKey,
              buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, null),
              key
            );
          }
        }
      } else if (explicit.any && !isResetTarget) {
        const hit = resolveMediaPresetByKeys(nextCfg.mediaPresets, candidates);
        const existingPreset = hit ? hit.preset : null;
        const writeKey = hit ? hit.key : canonicalKey;
        nextCfg.mediaPresets = upsertMediaPreset(
          nextCfg.mediaPresets,
          writeKey,
          buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, existingPreset),
          key
        );
      }
    }
  }

  function getConfigSync(activeTheme = 'dark') {
    const { activeSlotKey, effectiveSlotKey } = resolveSlotKeys(activeTheme);
    const darkM = getEffectiveSlotMedia('dark');
    const lightM = getEffectiveSlotMedia('light');
    const darkComp = streamCtrl.getSlotCompanionUrls('dark');
    const lightComp = streamCtrl.getSlotCompanionUrls('light');
    const darkUrl = streamCtrl.getSlotMediaUrl('dark');
    const lightUrl = streamCtrl.getSlotMediaUrl('light');
    const buildSlotMeta = (m, comp, slotUrl) => {
      if (!m) return null;
      const base = { mediaType: m.mediaType, mimeType: m.mimeType, size: m.size, companionFgUrl: comp.companionFgUrl, companionDepthUrl: comp.companionDepthUrl };
      if (m.mediaType === 'scene' && m.sceneId) {
        const thumbUrl = `/api/wallpaper/media/steam-thumb/${encodeURIComponent(m.sceneId)}`;
        const previewUrl = streamCtrl.buildScenePreviewUrl(m.sceneId) || thumbUrl;
        return {
          ...base,
          sceneId: m.sceneId,
          sceneBundleUrl: streamCtrl.buildSceneAssetUrl(m.sceneId, 'bundle.json'),
          sceneAssetBaseUrl: streamCtrl.buildSceneAssetBaseUrl(m.sceneId),
          previewUrl,
          primaryImageUrl: m.isScenePkgFallback ? previewUrl : (slotUrl || previewUrl),
        };
      }
      return base;
    };
    const darkMeta = buildSlotMeta(darkM, darkComp, darkUrl);
    const lightMeta = buildSlotMeta(lightM, lightComp, lightUrl);
    const effMeta = effectiveSlotKey === 'light' ? lightMeta : darkMeta;
    const effIsScene = Boolean(effMeta && effMeta.mediaType === 'scene' && effMeta.sceneId);
    const mediaRecipesSnap = {};
    for (const k of Object.keys(config.mediaRecipes || {})) {
      if (hasOwn(config.mediaRecipes, k) && isValidMediaRecipeKey(k) && isPlainObject(config.mediaRecipes[k])) {
        mediaRecipesSnap[k] = { ...config.mediaRecipes[k] };
      }
    }
    const mediaPresetsSnap = cloneMediaPresetsMap(config.mediaPresets);
    return {
      version: 1,
      schemaVersion: WALLPAPER_SCHEMA_VERSION,
      enabled: Boolean(config.enabled),
      syncLightDarkSlot: Boolean(config.syncLightDarkSlot),
      adaptiveTint: config.adaptiveTint !== false,
      activeSlotKey,
      effectiveSlotKey,
      pauseOnBlur: Boolean(config.pauseOnBlur),
      peekHotkey: config.peekHotkey || 'Alt+Shift+P',
      mediaPath: config.mediaPath || '',
      path: config.mediaPath || '',
      mediaType: effIsScene ? 'scene' : (activeMedia ? activeMedia.mediaType : config.mediaType || ''),
      ...(effIsScene ? { sceneId: effMeta.sceneId, sceneBundleUrl: effMeta.sceneBundleUrl, mediaKey: `steam-scene:${effMeta.sceneId}` } : {}),
      mediaUrl: streamCtrl.buildMediaUrl(),
      opacity: config.opacity,
      blurPx: config.blurPx,
      dimOverlay: config.dimOverlay,
      convOverlay: config.convOverlay ?? null,
      fit: config.fit,
      slotMediaUrls: { dark: darkUrl, light: lightUrl },
      slotMediaMeta: { dark: darkMeta, light: lightMeta },
      steam: { authorizedRoot: config.steam?.authorizedRoot || '', filter: config.steam?.filter || 'all' },
      library: { recent: (config.library?.recent || []).map((r) => ({ ...r })), favorites: [...(config.library?.favorites || [])] },
      slots: {
        dark: { ...config.slots.dark, source: { ...config.slots.dark.source }, advanced: { ...config.slots.dark.advanced } },
        light: { ...config.slots.light, source: { ...config.slots.light.source }, advanced: { ...config.slots.light.advanced } },
      },
      mediaRecipes: mediaRecipesSnap,
      mediaPresets: mediaPresetsSnap,
      rev: streamCtrl.getRev(),
      serverRunning: streamCtrl.isRunning(),
      mediaError,
    };
  }

  function getStateSync(activeTheme = 'dark') {
    const normTheme = normalizeSlotName(activeTheme);
    const cfgSnap = getConfigSync(normTheme);
    return {
      ok: true,
      config: cfgSnap,
      activeTheme: normTheme,
      activeSlotKey: cfgSnap.activeSlotKey,
      effectiveSlotKey: cfgSnap.effectiveSlotKey,
      adaptiveTint: cfgSnap.adaptiveTint,
      mediaPresets: cfgSnap.mediaPresets,
      steam: getSteamSummary(),
      diagnostics: getDiagnostics(),
      serverRunning: cfgSnap.serverRunning,
    };
  }

  function isEnabledSync() {
    if (disposed || !config.enabled) return false;
    if (hasAnyExternalActiveMedia()) return true;
    return config.slots?.dark?.source?.kind === 'builtin' || config.slots?.light?.source?.kind === 'builtin';
  }

  async function savePatchUnlocked(patch, { rotateOnPathChange = true, activeTheme = '' } = {}) {
    const src = isPlainObject(patch) ? patch : {};
    const nextCfg = sanitizeStoredConfig(config);
    const prevDarkPath = config.slots?.dark?.source?.path || '';
    const prevLightPath = config.slots?.light?.source?.path || '';
    const prevSlotSources = { dark: { ...config.slots.dark.source }, light: { ...config.slots.light.source } };
    const nextSyncLightDark = hasOwn(src, 'syncLightDarkSlot') ? Boolean(src.syncLightDarkSlot) : Boolean(config.syncLightDarkSlot);
    const resolvedTheme = hasOwn(src, 'activeTheme')
      ? normalizeSlotName(src.activeTheme)
      : (activeTheme ? normalizeSlotName(activeTheme) : (hasOwn(src, 'slot') ? normalizeSlotName(src.slot) : 'dark'));
    const targetSlot = hasOwn(src, 'slot')
      ? normalizeSlotName(src.slot)
      : (nextSyncLightDark ? 'dark' : resolvedTheme);

    const { hasTopOpacity, hasTopBlur, hasTopFit } = applyTopAndSlotPatches(nextCfg, src, targetSlot);

    // P0-8：显式包含 v2 slots 或 slot.source 时，严禁再用顶层遗留 mediaPath/path 覆写槽位来源
    const hasExplicitSlotSource =
      isPlainObject(src.slots) ||
      (hasOwn(src, 'slot') && isPlainObject((isPlainObject(src.patch) ? src.patch : src).source));

    if (!hasExplicitSlotSource && (hasOwn(src, 'mediaPath') || hasOwn(src, 'path'))) {
      const rawVal = hasOwn(src, 'mediaPath') ? src.mediaPath : src.path;
      const rawMediaPath = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (!rawMediaPath) {
        nextCfg.mediaPath = '';
        nextCfg.path = '';
        nextCfg.mediaType = '';
        nextCfg.slots[targetSlot].source = {
          kind: 'builtin',
          builtinId: targetSlot === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId,
          path: '',
          steamId: '',
        };
      } else {
        const checked = validateWallpaperMediaPath(rawMediaPath, validateOpts);
        if (!checked.ok) {
          if (nextCfg.enabled) {
            return { ok: false, code: checked.code, error: checked.error, config: getConfigSync() };
          }
        } else {
          nextCfg.slots[targetSlot].source = {
            kind: 'local',
            builtinId: nextCfg.slots[targetSlot].source.builtinId || (targetSlot === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId),
            path: checked.realPath,
            steamId: '',
          };
          recordRecentMedia(nextCfg, checked);
        }
      }
    }

    const nextSlotMedia = { dark: null, light: null };
    let nextMediaError = '';
    const slotWarnings = {};
    // P0-4：关闭壁纸无条件放行并落盘，跳过外部文件路径阻断校验，直接释放流媒体
    if (nextCfg.enabled) {
      for (const key of ['dark', 'light']) {
        const slotSrc = nextCfg.slots[key].source;
        if (slotSrc.kind === 'builtin') { nextSlotMedia[key] = null; continue; }
        const prevSrc = config.slots[key].source;
        const changedThisSlot = slotSrc.kind !== prevSrc.kind || slotSrc.path !== prevSrc.path || slotSrc.steamId !== prevSrc.steamId;
        const check = validateSlotSource(nextCfg.slots[key]);
        if (!check.ok) {
          if (changedThisSlot) {
            return { ok: false, code: check.code, error: check.error, config: getConfigSync() };
          }
          // P0-5：未改动的另一槽文件失效时仅释放该槽媒体并记录非阻断提示，绝不连坐阻断当前槽切换
          nextSlotMedia[key] = null;
          slotWarnings[key] = check.code || 'invalid-media';
          if (!nextMediaError) nextMediaError = check.code || 'invalid-media';
        } else {
          nextSlotMedia[key] = check.media;
          if (check.media) {
            slotSrc.path = check.media.realPath;
            if (slotSrc.kind === 'local' && changedThisSlot) recordRecentMedia(nextCfg, check.media);
          }
        }
      }
    }

    applySourceSwitchRecipesAndReset(nextCfg, src, prevSlotSources, targetSlot);

    const darkChanged = !isSameSlotSource(prevSlotSources.dark, nextCfg.slots.dark.source);
    const lightChanged = !isSameSlotSource(prevSlotSources.light, nextCfg.slots.light.source);
    const mirrorSlotKey = hasOwn(src, 'slot')
      ? targetSlot
      : darkChanged && !lightChanged
        ? 'dark'
        : lightChanged && !darkChanged
          ? 'light'
          : resolvedTheme === 'light' && !nextCfg.syncLightDarkSlot
            ? 'light'
            : 'dark';
    applyMediaPresetsLifecycle(nextCfg, src, prevSlotSources, targetSlot, mirrorSlotKey);
    const nextActive = nextSlotMedia[mirrorSlotKey] || nextSlotMedia.dark || nextSlotMedia.light || null;
    const mirrorSrc = nextCfg.slots[mirrorSlotKey].source;
    if (mirrorSrc.kind === 'builtin') {
      nextCfg.mediaPath = '';
      nextCfg.path = '';
      nextCfg.mediaType = '';
    } else if (nextSlotMedia[mirrorSlotKey]) {
      nextCfg.mediaPath = nextSlotMedia[mirrorSlotKey].realPath;
      nextCfg.path = nextCfg.mediaPath;
      nextCfg.mediaType = nextSlotMedia[mirrorSlotKey].mediaType;
    } else if (!nextCfg.enabled && mirrorSrc.path) {
      nextCfg.mediaPath = mirrorSrc.path;
      nextCfg.path = mirrorSrc.path;
      nextCfg.mediaType = '';
    } else {
      nextCfg.mediaPath = '';
      nextCfg.path = '';
      nextCfg.mediaType = '';
    }
    const mirrorSlotObj = nextCfg.slots[mirrorSlotKey] || nextCfg.slots.dark;
    if (!hasTopFit) nextCfg.fit = mirrorSlotObj.fit;
    if (!hasTopOpacity) nextCfg.opacity = clampNumber(mirrorSlotObj.exposure, 0.05, 0.85, nextCfg.opacity, 2);
    if (!hasTopBlur) nextCfg.blurPx = clampNumber(mirrorSlotObj.blurPx, 0, 24, nextCfg.blurPx, 0);

    try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
      return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync(resolvedTheme) };
    }

    const pathChanged = (nextCfg.slots.dark.source.path || '') !== prevDarkPath || (nextCfg.slots.light.source.path || '') !== prevLightPath;
    config = nextCfg;
    slotMedia.dark = nextSlotMedia.dark;
    slotMedia.light = nextSlotMedia.light;
    activeMedia = nextActive;
    mediaError = nextCfg.enabled ? nextMediaError : '';

    if (!config.enabled) await streamCtrl.stopServerSync();
    else if (hasAnyExternalActiveMedia()) await streamCtrl.ensureMediaServer(rotateOnPathChange && pathChanged);
    else streamCtrl.deactivateMedia();

    const outTheme = hasOwn(src, 'slot') ? targetSlot : resolvedTheme;
    const cfgSnap = getConfigSync(outTheme);
    const hasWarnings = Object.keys(slotWarnings).length > 0;
    return {
      ok: true,
      config: cfgSnap,
      activeSlotKey: cfgSnap.activeSlotKey,
      effectiveSlotKey: cfgSnap.effectiveSlotKey,
      adaptiveTint: cfgSnap.adaptiveTint,
      mediaPresets: cfgSnap.mediaPresets,
      steam: getSteamSummary(),
      diagnostics: getDiagnostics(),
      serverRunning: streamCtrl.isRunning(),
      ...(hasWarnings ? { warnings: slotWarnings } : {}),
    };
  }

  function savePatch(patch, opts) {
    return enqueueWrite(() => savePatchUnlocked(patch, opts));
  }

  function finalizePickedPath(pickedRaw, payload = {}) {
    return enqueueWrite(async () => {
      if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
      const checked = validateWallpaperMediaPath(pickedRaw, validateOpts);
      if (!checked.ok) return { ok: false, code: checked.code, error: checked.error, config: getConfigSync() };
      if (payload && payload.apply === false) {
        return { ok: true, canceled: false, path: checked.realPath, mediaType: checked.mediaType, mimeType: checked.mimeType, config: getConfigSync() };
      }
      const enableOnPick = payload?.autoEnable !== false ? true : config.enabled;
      const slotKey = hasOwn(payload, 'slot')
        ? normalizeSlotName(payload.slot)
        : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(payload.activeTheme || 'dark'));
      const saved = await savePatchUnlocked({ slot: slotKey, mediaPath: checked.realPath, enabled: enableOnPick }, { rotateOnPathChange: true, activeTheme: slotKey });
      return { ...saved, canceled: false, path: checked.realPath, mediaType: checked.mediaType, mimeType: checked.mimeType };
    });
  }

  async function runPickMediaNative(payload = {}) {
    if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
    if (typeof opts.pickMediaImpl === 'function') {
      const custom = await opts.pickMediaImpl(payload);
      if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
      if (!custom || custom.canceled) return { ok: true, canceled: true, config: getConfigSync() };
      if (custom.manualRequired) return { ok: false, manualRequired: true, code: 'manual-input-required', error: 'manual-input-required', config: getConfigSync() };
      return finalizePickedPath(custom.path, payload);
    }

    const manualResp = () => ({ ok: false, manualRequired: true, code: 'manual-input-required', error: 'manual-input-required', config: getConfigSync() });
    if (platform === 'linux' || (platform !== 'win32' && platform !== 'darwin')) return manualResp();

    const trackChild = (spawned, finished) => {
      if (spawned) {
        if (disposed) { try { if (typeof spawned.kill === 'function' && !spawned.killed) spawned.kill('SIGTERM'); } catch {} return; }
        activePickerChild = spawned;
      } else if (finished && activePickerChild === finished) {
        activePickerChild = null;
      }
    };

    let pickedRaw = '';
    if (platform === 'win32') {
      const watcherExe = resolveWindowsWatcherExePath(
        hasOwn(opts, 'watcherExePath') ? { watcherExePath: opts.watcherExePath } : { env: opts.env || process.env, rootDir: opts.rootDir }
      );
      if (!watcherExe) return manualResp();
      try {
        const { stdout } = await execFilePromise(
          watcherExe, ['--pick-file', '--base64', '--title', 'Select Wallpaper (Image / Video)', '--filter', WIN_WALLPAPER_FILE_FILTER],
          { encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 }, execFileImpl, trackChild
        );
        pickedRaw = decodeBase64Utf8Path(stdout);
      } catch (err) {
        if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
        return { ok: false, code: 'picker-failed', error: String(err?.message || 'File dialog failed'), config: getConfigSync() };
      }
    } else {
      try {
        const { stdout } = await execFilePromise(
          'osascript', ['-e', MAC_PICK_MEDIA_SCRIPT],
          { encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 }, execFileImpl, trackChild
        );
        pickedRaw = stdout.trim();
      } catch (err) {
        if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
        if (/-128\b|user canceled/i.test(`${err?.stderr || ''} ${err?.message || ''}`)) return { ok: true, canceled: true, config: getConfigSync() };
        return { ok: false, code: 'picker-failed', error: String(err?.message || 'File dialog failed'), config: getConfigSync() };
      }
    }

    if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
    return pickedRaw ? finalizePickedPath(pickedRaw, payload) : { ok: true, canceled: true, config: getConfigSync() };
  }

  function pickMediaNative(payload = {}) {
    if (disposed) return Promise.resolve({ ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' });
    if (pickInFlightPromise) return pickInFlightPromise;
    const p = runPickMediaNative(payload).finally(() => { if (pickInFlightPromise === p) pickInFlightPromise = null; });
    pickInFlightPromise = p;
    return p;
  }

  function authorizeSteamRoot(rawPath) {
    return enqueueWrite(async () => {
      if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
      const trimmed = typeof rawPath === 'string' ? rawPath.trim() : '';
      const nextCfg = sanitizeStoredConfig(config);
      if (!trimmed) {
        nextCfg.steam.authorizedRoot = '';
        for (const key of ['dark', 'light']) {
          if (nextCfg.slots[key].source.kind === 'steam') {
            nextCfg.slots[key].source = {
              kind: 'builtin',
              builtinId: key === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId,
              path: '',
              steamId: '',
            };
            slotMedia[key] = null;
          }
        }
        try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
          return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync() };
        }
        config = nextCfg;
        refreshSlotMediaFromConfig(config);
        steamCache = createEmptySteamCache();
        if (!config.enabled) await streamCtrl.stopServerSync();
        else if (!hasAnyExternalActiveMedia()) streamCtrl.deactivateMedia();
        return { ok: true, authorizedRoot: '', config: getConfigSync(), steam: getSteamSummary(), serverRunning: streamCtrl.isRunning() };
      }

      const checked = validateSteamRootPath(trimmed, validateOpts);
      if (!checked.ok) return { ok: false, code: checked.code, error: checked.error, config: getConfigSync(), steam: getSteamSummary() };
      nextCfg.steam.authorizedRoot = checked.realPath;
      try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
        return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync() };
      }
      config = nextCfg;
      if (steamCache.root !== checked.realPath) steamCache = createEmptySteamCache();
      return { ok: true, authorizedRoot: checked.realPath, config: getConfigSync(), steam: getSteamSummary() };
    });
  }

  function scanSteamLibrary() {
    if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
    const authRoot = config.steam?.authorizedRoot || '';
    if (!authRoot) {
      return { ok: false, code: 'steam-not-authorized', error: 'Steam workshop library is not authorized', root: '', items: [], stats: { total: 0, video: 0, scene: 0, web: 0, filtered: 0 } };
    }
    const scanned = scanSteamWorkshopDir(authRoot, validateOpts);
    if (!scanned.ok) return { ok: false, code: scanned.code, error: scanned.error, root: scanned.root, items: [], stats: scanned.stats };
    steamCache = { root: scanned.root, items: scanned.items, internalMap: scanned.internalMap, stats: scanned.stats, scannedAt: Date.now() };
    return { ok: true, root: scanned.root, items: scanned.items, stats: scanned.stats };
  }

  function collectProtectedSceneIds(extraId = '') {
    const out = new Set();
    if (extraId && WORKSHOP_ID_RE.test(String(extraId).trim())) out.add(String(extraId).trim());
    for (const key of ['dark', 'light']) {
      const src = config.slots?.[key]?.source;
      if (src?.kind === 'steam' && src?.mediaType === 'scene') {
        const sid = String(src.sceneId || src.steamId || '').trim();
        if (WORKSHOP_ID_RE.test(sid)) out.add(sid);
      }
    }
    return out;
  }

  function selectSteamItem(payload = {}) {
    return enqueueWrite(async () => {
      const idStr = String(payload.workshopId || payload.steamId || payload.id || '').trim();
      const slotKey = hasOwn(payload, 'slot')
        ? normalizeSlotName(payload.slot)
        : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(payload.activeTheme || 'dark'));
      const resolved = resolveAuthorizedSteamItem(steamCache, config.steam?.authorizedRoot || '', idStr, validateOpts);
      if (!resolved.ok) {
        return { ok: false, code: resolved.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found', error: resolved.error || 'Steam workshop item not available', config: getConfigSync() };
      }
      const info = resolved.internal;
      if (info.type === 'web') {
        return { ok: false, code: 'steam-web-unsupported', error: 'Web wallpapers are disabled for security', config: getConfigSync() };
      }
      if (info.type === 'scene' && info.scenePkg) {
        let prep;
        try {
          prep = await prepareSceneBundle({
            workshopId: idStr,
            itemDir: info.itemRealDir,
            cacheDir: sceneCacheRoot,
            protectedIds: collectProtectedSceneIds(idStr),
          });
        } catch (err) {
          return { ok: false, code: 'scene-prepare-failed', error: String(err?.message || 'Failed to prepare Steam scene'), config: getConfigSync() };
        }
        if (!prep || !prep.ok) {
          return { ok: false, code: prep?.code || 'scene-prepare-failed', error: prep?.error || 'Failed to prepare Steam scene', config: getConfigSync() };
        }
        const chosenPath = prep.primaryImagePath || info.preview?.realPath || info.scenePkg.realPath;
        const saved = await savePatchUnlocked({
          enabled: payload.autoEnable !== false ? true : config.enabled,
          slots: { [slotKey]: { mediaType: 'scene', source: { kind: 'steam', steamId: idStr, path: chosenPath, mediaType: 'scene', sceneId: idStr, coverOnly: false } } },
        }, { rotateOnPathChange: true, activeTheme: slotKey });
        return { ...saved, steamId: idStr, sceneId: idStr, slot: slotKey, coverOnly: false, cached: Boolean(prep.cached) };
      }
      let chosenMedia = null;
      let coverOnly = false;
      if (info.type === 'video' && info.video) chosenMedia = info.video;
      else if (info.preview) { chosenMedia = info.preview; coverOnly = true; }
      if (!chosenMedia || !chosenMedia.realPath) {
        return { ok: false, code: 'steam-item-unplayable', error: 'Selected Steam workshop item has no playable video or preview image', config: getConfigSync() };
      }
      const saved = await savePatchUnlocked({
        enabled: payload.autoEnable !== false ? true : config.enabled,
        slots: { [slotKey]: { source: { kind: 'steam', steamId: idStr, path: chosenMedia.realPath, ...(coverOnly ? { coverOnly: true } : {}) } } },
      }, { rotateOnPathChange: true, activeTheme: slotKey });
      return { ...saved, steamId: idStr, slot: slotKey, coverOnly };
    });
  }

  function toggleFavorite(payload = {}) {
    return enqueueWrite(() => {
      const rawKey = String(payload.key || payload.id || '').trim();
      if (!rawKey || rawKey.length > 128 || CONTROL_CHAR_RE.test(rawKey)) {
        return { ok: false, code: 'invalid-favorite-key', error: 'Invalid favorite key', config: getConfigSync() };
      }
      const nextCfg = sanitizeStoredConfig(config);
      const list = [...(nextCfg.library?.favorites || [])];
      const idx = list.indexOf(rawKey);
      const favorited = idx < 0;
      if (favorited) list.unshift(rawKey);
      else list.splice(idx, 1);
      nextCfg.library.favorites = list.slice(0, MAX_FAVORITE_ITEMS);
      try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
        return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync() };
      }
      config = nextCfg;
      return { ok: true, key: rawKey, favorited, favorites: [...config.library.favorites], config: getConfigSync() };
    });
  }

  function removeRecent(payload = {}) {
    return enqueueWrite(() => {
      const idStr = String(payload.id || '').trim();
      if (!RECENT_ID_RE.test(idStr)) return { ok: false, code: 'invalid-recent-id', error: 'Invalid recent media ID', config: getConfigSync() };
      const nextCfg = sanitizeStoredConfig(config);
      const before = nextCfg.library.recent.length;
      nextCfg.library.recent = nextCfg.library.recent.filter((r) => r.id !== idStr);
      try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
        return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync() };
      }
      config = nextCfg;
      return { ok: true, id: idStr, removed: config.library.recent.length < before, recent: config.library.recent.map((r) => ({ ...r })), config: getConfigSync() };
    });
  }

  function selectRecent(payload = {}) {
    return enqueueWrite(() => {
      const idStr = String(payload.id || '').trim();
      if (!RECENT_ID_RE.test(idStr)) return { ok: false, code: 'invalid-recent-id', error: 'Invalid recent media ID', config: getConfigSync() };
      const entry = (config.library?.recent || []).find((r) => r.id === idStr);
      if (!entry || !entry.path) return { ok: false, code: 'recent-not-found', error: 'Recent media entry not found', config: getConfigSync() };
      const slotKey = hasOwn(payload, 'slot')
        ? normalizeSlotName(payload.slot)
        : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(payload.activeTheme || 'dark'));
      return savePatchUnlocked({ slot: slotKey, mediaPath: entry.path, enabled: payload.autoEnable !== false ? true : config.enabled }, { rotateOnPathChange: true, activeTheme: slotKey });
    });
  }

  // 以下保留 async function getMediaBlob 且不引入任何同步读盘
  async function getMediaBlob(payload = {}) {
    if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
    const reqSlot = hasOwn(payload, 'slot') ? normalizeSlotName(payload.slot) : '';
    const slotTarget = reqSlot
      ? ((config.syncLightDarkSlot && reqSlot === 'light' ? config.slots?.dark?.source?.path : config.slots?.[reqSlot]?.source?.path) || '')
      : config.mediaPath;
    if (payload && typeof payload.mediaPath === 'string' && payload.mediaPath.trim() && slotTarget) {
      const reqResolved = path.resolve(payload.mediaPath.trim());
      const curResolved = path.resolve(slotTarget);
      if (reqResolved !== curResolved) {
        let sameCanonical = false;
        try { sameCanonical = realpathNativeCleanSync(reqResolved) === realpathNativeCleanSync(curResolved); } catch {}
        if (!sameCanonical) return { ok: false, code: 'media-path-mismatch', error: 'Requested blob path does not match active wallpaper' };
      }
    }
    if (!slotTarget) return { ok: false, code: 'no-media-configured', error: 'No wallpaper media configured' };
    const checked = validateWallpaperMediaPath(slotTarget, validateOpts);
    if (!checked.ok) return { ok: false, code: checked.code, error: checked.error };
    if (checked.mediaType !== 'image') {
      return { ok: false, code: 'blob-image-only', error: 'Blob fallback only supports static images <= 8 MB; use local HTTP stream for video' };
    }
    if (checked.size > MAX_BLOB_FALLBACK_BYTES) {
      return { ok: false, code: 'blob-size-limit-exceeded', maxBytes: MAX_BLOB_FALLBACK_BYTES, size: checked.size, error: `Image exceeds ${MAX_BLOB_FALLBACK_BYTES} bytes Blob fallback limit` };
    }
    const reqRev = streamCtrl.getRev();
    const reqKey = `${reqRev}:${checked.realPath}`;
    if (blobInFlight && blobInFlight.key === reqKey) return blobInFlight.promise;
    const prevInFlight = blobInFlight ? blobInFlight.promise : null;
    const entry = { key: reqKey, rev: reqRev, promise: null };
    entry.promise = (async () => {
      if (prevInFlight) { try { await prevInFlight; } catch {} }
      if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
      return readBlobFileAsync(checked, reqRev, fsPromisesImpl, validateOpts);
    })().finally(() => { if (blobInFlight === entry) blobInFlight = null; });
    blobInFlight = entry;
    return entry.promise;
  }

  function clearMedia(input) {
    return enqueueWrite(async () => {
      const nextCfg = sanitizeStoredConfig(config);
      if (hasOwn(input, 'slot')) {
        const slotKey = normalizeSlotName(input.slot);
        nextCfg.slots[slotKey].source = {
          kind: 'builtin',
          builtinId: slotKey === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId,
          path: '',
          steamId: '',
        };
        if (input.disable === true) nextCfg.enabled = false;
      } else {
        nextCfg.enabled = false;
        nextCfg.mediaPath = '';
        nextCfg.path = '';
        nextCfg.mediaType = '';
        nextCfg.slots.dark.source = { kind: 'builtin', builtinId: DEFAULT_DARK_SLOT.source.builtinId, path: '', steamId: '' };
        nextCfg.slots.light.source = { kind: 'builtin', builtinId: DEFAULT_LIGHT_SLOT.source.builtinId, path: '', steamId: '' };
      }
      refreshSlotMediaFromConfig(nextCfg);
      try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
        refreshSlotMediaFromConfig(config);
        return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync() };
      }
      config = nextCfg;
      if (!config.enabled) await streamCtrl.stopServerSync();
      else if (hasAnyExternalActiveMedia()) await streamCtrl.ensureMediaServer(true);
      else streamCtrl.deactivateMedia();
      return { ok: true, config: getConfigSync(), steam: getSteamSummary(), serverRunning: streamCtrl.isRunning() };
    });
  }

  function resetMediaPreset(payload = {}, activeTheme = 'dark') {
    return enqueueWrite(() => {
      const nextCfg = sanitizeStoredConfig(config);
      const reqSlot = hasOwn(payload, 'slot')
        ? normalizeSlotName(payload.slot)
        : (nextCfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(activeTheme));
      const effSlot = nextCfg.syncLightDarkSlot ? 'dark' : reqSlot;
      const rawKey = typeof payload.mediaKey === 'string' ? payload.mediaKey.trim() : '';
      let targetKey = rawKey;
      if (rawKey) {
        if (!isValidMediaPresetKey(rawKey)) {
          return { ok: false, code: 'invalid-media-key', error: 'Invalid wallpaper mediaKey', config: getConfigSync(reqSlot) };
        }
      } else {
        targetKey = resolveCanonicalMediaKey(nextCfg.slots[effSlot], nextCfg, effSlot);
      }

      const purgeKeys = targetKey ? [targetKey] : [];
      const matchedSlots = [];
      for (const k of ['dark', 'light']) {
        const cands = getSlotMediaRecipeKeys(nextCfg.slots[k], nextCfg, k);
        if (targetKey && keyMatchesCandidates(targetKey, cands)) {
          matchedSlots.push(k);
          purgeKeys.push(...cands);
        }
      }

      const delPreset = deleteMediaPreset(nextCfg.mediaPresets, purgeKeys);
      nextCfg.mediaPresets = delPreset.mediaPresets;
      let removedRecipe = false;
      if (isPlainObject(nextCfg.mediaRecipes)) {
        for (const rk of Object.keys(nextCfg.mediaRecipes)) {
          if (hasOwn(nextCfg.mediaRecipes, rk) && keyMatchesCandidates(rk, purgeKeys)) {
            delete nextCfg.mediaRecipes[rk];
            removedRecipe = true;
          }
        }
      }
      const removed = Boolean(delPreset.removed || removedRecipe);

      for (const k of matchedSlots) {
        const def = getSmartDefaultPreset(k);
        applyPresetToSlotAndConfig(nextCfg.slots[k], nextCfg, def, k, {}, k === effSlot);
        if (nextCfg.slots[k].advanced) {
          nextCfg.slots[k].advanced.focalMode = 'auto';
          nextCfg.slots[k].advanced.depthSandwich = 'auto';
          nextCfg.slots[k].advanced.selectedSwatchIndex = 0;
        }
        if (k === effSlot) {
          nextCfg.opacity = clampNumber(def.exposure, 0.05, 0.85, nextCfg.opacity, 2);
          nextCfg.blurPx = def.blurPx;
          nextCfg.fit = def.fit;
        }
      }

      try { writeConfigFileAtomicSync(configPath, nextCfg); } catch (err) {
        return { ok: false, code: 'config-write-failed', error: String(err?.message || 'Failed to write wallpaper config'), config: getConfigSync(reqSlot) };
      }
      config = nextCfg;
      const cfgSnap = getConfigSync(reqSlot);
      return {
        ok: true,
        mediaKey: targetKey,
        slot: reqSlot,
        removed,
        activeSlotKey: cfgSnap.activeSlotKey,
        effectiveSlotKey: cfgSnap.effectiveSlotKey,
        adaptiveTint: cfgSnap.adaptiveTint,
        mediaPresets: cfgSnap.mediaPresets,
        config: cfgSnap,
      };
    });
  }

  async function handleRpc(action, payload = {}, hooks = {}) {
    if (disposed) return { ok: false, code: 'service-disposed', error: 'Wallpaper service is disposed' };
    const act = String(action || '').trim();
    const input = isPlainObject(payload) ? payload : {};
    const safeHooks = isPlainObject(hooks) ? hooks : {};
    const hookTheme = typeof safeHooks.getActiveTheme === 'function' ? safeHooks.getActiveTheme() : '';

    if (act === 'get-config' || act === 'get-state') {
      await _writeQueue;
      if (config.enabled) {
        refreshSlotMediaFromConfig(config);
        if (hasAnyExternalActiveMedia()) await streamCtrl.ensureMediaServer(false);
        else streamCtrl.deactivateMedia();
      } else {
        await streamCtrl.stopServerSync();
      }
      return getStateSync(hookTheme || 'dark');
    }
    if (act === 'save-config' || act === 'set-config') {
      return savePatch(input, { activeTheme: hookTheme });
    }
    if (act === 'reset-media-preset') return resetMediaPreset(input, hookTheme || 'dark');
    if (act === 'pick-media') return pickMediaNative(hookTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hookTheme } : input);
    if (act === 'clear-media') return clearMedia(input);
    if (act === 'get-media-blob') return getMediaBlob(input);
    if (act === 'detect-steam') return detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride });
    if (act === 'authorize-steam') return authorizeSteamRoot(hasOwn(input, 'path') ? input.path : (hasOwn(input, 'authorizedRoot') ? input.authorizedRoot : ''));
    if (act === 'scan-steam') return scanSteamLibrary();
    if (act === 'select-steam') return selectSteamItem(hookTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hookTheme } : input);
    if (act === 'toggle-favorite') return toggleFavorite(input);
    if (act === 'remove-recent') return removeRecent(input);
    if (act === 'select-recent') return selectRecent(hookTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hookTheme } : input);
    if (act === 'dispatch-ui') return typeof safeHooks.dispatchUi === 'function' ? safeHooks.dispatchUi(input) : { ok: true, dispatched: false, command: String(input.command || '') };
    if (act === 'request-runtime-bundle') return typeof safeHooks.deliverRuntimeBundle === 'function' ? safeHooks.deliverRuntimeBundle(input) : { ok: true, delivered: false };
    if (act === 'request-hud-bundle') return typeof safeHooks.deliverHudBundle === 'function' ? safeHooks.deliverHudBundle(input) : { ok: true, delivered: false };
    if (act === 'request-scene-bundle') return typeof safeHooks.deliverSceneBundle === 'function' ? safeHooks.deliverSceneBundle(input) : { ok: true, delivered: false };
    if (act === 'status') {
      const snap = getConfigSync(hookTheme || 'dark');
      return {
        ok: true, enabled: snap.enabled, serverRunning: snap.serverRunning, mediaType: snap.mediaType,
        hasMedia: Boolean(activeMedia && snap.mediaPath), mediaUrl: snap.mediaUrl, slotMediaUrls: snap.slotMediaUrls,
        activeSlotKey: snap.activeSlotKey, effectiveSlotKey: snap.effectiveSlotKey, adaptiveTint: snap.adaptiveTint,
        rev: snap.rev, mediaError: snap.mediaError, config: snap, steam: getSteamSummary(), diagnostics: getDiagnostics(),
      };
    }
    return { ok: false, code: 'unknown-action', error: `Unknown wallpaper action: ${act}` };
  }

  function dispose() {
    disposed = true;
    slotMedia.dark = null;
    slotMedia.light = null;
    activeMedia = null;
    pickInFlightPromise = null;
    blobInFlight = null;
    steamCache = createEmptySteamCache();
    killActivePickerChild();
    return streamCtrl.stopServerSync();
  }

  return {
    handleRpc, handleAction: handleRpc, getConfigSync, getStateSync,
    getSlotMediaUrl: streamCtrl.getSlotMediaUrl, isEnabledSync,
    detectSteamLibraries: () => detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride }),
    authorizeSteamRoot, scanSteamLibrary,
    serveSteamThumb: streamCtrl.serveSteamThumb, serveSteamVideo: streamCtrl.serveSteamVideo, serveRecentMedia: streamCtrl.serveRecentMedia,
    serveSceneAsset: streamCtrl.serveSceneAsset, clearSceneCache: (workshopId = null) => clearSceneCache(sceneCacheRoot, workshopId),
    dispose,
  };
}
