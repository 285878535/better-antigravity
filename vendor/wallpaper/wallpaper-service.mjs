// Obsidian Prism — Channel 7 本地壁纸与策划后台薄调度入口（Schema v2/v4，零第三方依赖 ESM）
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ALLOWED_MEDIA_EXTENSIONS, MAX_BLOB_FALLBACK_BYTES, MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES, MAX_VIDEO_FILE_BYTES, RECENT_ID_RE, WALLPAPER_CONFIG_FILENAME, WORKSHOP_ID_RE,
  clampNumber, findCompanionDepthAssets, hasOwn, isPlainObject,
  resolveWallpaperConfigPath, validateWallpaperMediaPath, verifyMediaMagicBytes,
} from './media-security.mjs';
import {
  DEFAULT_DARK_SLOT, DEFAULT_LIGHT_SLOT, DEFAULT_WALLPAPER_CONFIG, DEFAULT_WALLPAPER_CONFIG_V2,
  MAX_MEDIA_PRESETS, PRESET_PROFILES, WALLPAPER_SCHEMA_VERSION,
  applySourceSwitchRecipesAndReset, applyTopAndSlotPatches, computeMediaKey, getSlotMediaRecipeKeys,
  isSameSlotSource, isValidMediaRecipeKey, normalizeSlotName, readConfigFileSync, recordRecentMedia,
  sanitizeStoredConfig, writeConfigFileAtomicSync,
} from './recipe-store.mjs';
import {
  cloneMediaPresetsMap, getSmartDefaultPreset, isValidMediaPresetKey, sanitizeMediaPresets,
} from './media-preset-store.mjs';
import {
  createEmptySteamCache, detectSteamLibraries, parseSteamLibraryFoldersVdf,
  resolveAuthorizedSteamItem, scanSteamWorkshopDir, validateSteamRootPath,
} from './steam-connector.mjs';
import { createMediaStreamController } from './media-stream.mjs';
import { createSlotMediaResolver } from './slot-media-resolver.mjs';
import { createSteamSelectionService } from './steam-selection.mjs';
import { createWallpaperStateSnapshots, LIGHT_OPTICS_PRESET } from './wallpaper-state-snapshot.mjs';
import { applyMediaPresetsLifecycle } from './media-preset-lifecycle.mjs';
import { createWallpaperActionsHelper } from './wallpaper-actions-helper.mjs';
import { createWeBridgeService } from '../../src/daemon/wallpaper-we-bridge.mjs';
import { createWeSceneRpcHelper } from '../../src/daemon/wallpaper-we-scene-rpc.mjs';
import { createWgcRunner } from '../../src/daemon/wallpaper-wgc-runner.mjs';
import { isAttachedDlcDisabled } from '../../src/daemon/module-lifecycle-service.mjs';
export {
  WALLPAPER_CONFIG_FILENAME, WALLPAPER_SCHEMA_VERSION, MAX_BLOB_FALLBACK_BYTES, MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES, MAX_VIDEO_FILE_BYTES, MAX_MEDIA_PRESETS, DEFAULT_DARK_SLOT, DEFAULT_LIGHT_SLOT,
  PRESET_PROFILES, DEFAULT_WALLPAPER_CONFIG, DEFAULT_WALLPAPER_CONFIG_V2, ALLOWED_MEDIA_EXTENSIONS,
  resolveWallpaperConfigPath, validateWallpaperMediaPath, findCompanionDepthAssets, verifyMediaMagicBytes,
  validateSteamRootPath, parseSteamLibraryFoldersVdf, scanSteamWorkshopDir, detectSteamLibraries,
  sanitizeStoredConfig, writeConfigFileAtomicSync, computeMediaKey, getSmartDefaultPreset,
  isValidMediaPresetKey, sanitizeMediaPresets,
};
const SLOTS = ['dark', 'light'];
const DEF_SIDE = () => path.join(os.homedir(), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
export function createWallpaperService(opts = {}) {
  const configPath = resolveWallpaperConfigPath(opts);
  const rawBase = typeof opts.baseDir === 'string' && opts.baseDir.trim()
    ? opts.baseDir.trim()
    : (typeof opts.rootDir === 'string' && opts.rootDir.trim() ? opts.rootDir.trim() : '');
  const baseDir = rawBase ? path.resolve(rawBase) : DEF_SIDE();
  const sidecarDir = typeof opts.sidecarDataDir === 'string' && opts.sidecarDataDir.trim() ? path.resolve(opts.sidecarDataDir.trim()) : '';
  const dlcDir = typeof opts.dlcDir === 'string' && opts.dlcDir.trim()
    ? path.resolve(opts.dlcDir.trim())
    : (sidecarDir ? path.join(sidecarDir, 'dlc') : path.join(baseDir, 'dlc'));
  const renderedCacheDir = path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache');
  const platform = opts.platform || process.platform;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const log = typeof opts.logger === 'function' ? opts.logger : null;
  const fsPromisesImpl = opts.fsPromises || fs.promises;
  const validateOpts = {
    ...(opts.extraBlockedDirs ? { extraBlockedDirs: opts.extraBlockedDirs } : {}),
    ...(Number.isFinite(Number(opts.maxImageBytes)) && Number(opts.maxImageBytes) > 0 ? { maxImageBytes: Number(opts.maxImageBytes) } : {}),
    ...(Number.isFinite(Number(opts.maxVideoBytes)) && Number(opts.maxVideoBytes) > 0 ? { maxVideoBytes: Number(opts.maxVideoBytes) } : {}),
  };
  const weBridge = opts.weBridge || createWeBridgeService({
    baseDir, dlcDir, platform, execFileImpl,
    ...(opts.spawnImpl ? { spawnImpl: opts.spawnImpl } : {}),
    ...(typeof opts.existsSync === 'function' ? { existsSync: opts.existsSync } : {}),
    ...(opts.env ? { env: opts.env } : {}),
    ...(opts.ffmpegExe ? { ffmpegExe: opts.ffmpegExe } : {}),
    ...(typeof opts.warmupMs === 'number' ? { warmupMs: opts.warmupMs } : {}),
    ...(typeof opts.detectEnvironmentImpl === 'function' ? { detectEnvironmentImpl: opts.detectEnvironmentImpl } : {}),
  });
  let liveSceneState = null;
  const wgcRunner = opts.wgcRunner || createWgcRunner({
    rootDir: opts.rootDir, baseDir, sidecarDataDir: opts.sidecarDataDir, dlcDir, weBridge,
    ...(opts.wgcBridgeExe ? { wgcBridgeExe: opts.wgcBridgeExe } : {}),
    ...(opts.spawnImpl ? { spawnImpl: opts.spawnImpl } : {}),
    ...(opts.execFileImpl ? { execFileImpl: opts.execFileImpl } : {}),
    ...(opts.wsConnectImpl ? { wsConnectImpl: opts.wsConnectImpl } : {}),
    ...(typeof opts.existsSync === 'function' ? { existsSync: opts.existsSync } : {}),
    ...(typeof opts.readyTimeoutMs === 'number' ? { readyTimeoutMs: opts.readyTimeoutMs } : {}),
    ...(typeof opts.openWaitMs === 'number' ? { openWaitMs: opts.openWaitMs } : {}),
    ...(typeof opts.stopGraceMs === 'number' ? { stopGraceMs: opts.stopGraceMs } : {}),
    ...(typeof log === 'function' ? { log } : {}),
    onBridgeExit: (b) => { if (liveSceneState && liveSceneState.workshopId === b?.workshopId) liveSceneState = null; },
  });

  const setLiveSlotState = (slotKey, info) => {
    if (!info || !info.workshopId) { liveSceneState = null; return; }
    liveSceneState = {
      slot: normalizeSlotName(slotKey), port: info.port, token: info.token,
      width: info.width, height: info.height, fps: info.fps, workshopId: String(info.workshopId),
      ...(Number.isInteger(info.switchSeq) ? { switchSeq: info.switchSeq } : {}),
      ...(info.reusedBridge !== undefined || info.reused !== undefined ? { reusedBridge: Boolean(info.reusedBridge ?? info.reused) } : {}),
      ...(typeof info.captureBackend === 'string' && info.captureBackend ? { captureBackend: info.captureBackend } : {}),
      ...(typeof info.encoderBackend === 'string' && info.encoderBackend ? { encoderBackend: info.encoderBackend } : {}),
      ...(typeof info.borderDisabled === 'boolean' ? { borderDisabled: info.borderDisabled } : {}),
    };
  };
  const clearLiveSlotState = (onlySlot = null) => {
    if (!onlySlot || liveSceneState?.slot === normalizeSlotName(onlySlot)) liveSceneState = null;
  };
  const toPublicLiveScene = (st) => (!st ? null : {
    port: st.port, token: st.token, width: st.width, height: st.height, fps: st.fps, workshopId: st.workshopId,
    ...(Number.isInteger(st.switchSeq) ? { switchSeq: st.switchSeq } : {}),
    ...(st.reusedBridge !== undefined ? { reusedBridge: Boolean(st.reusedBridge) } : {}),
    ...(typeof st.captureBackend === 'string' && st.captureBackend ? { captureBackend: st.captureBackend } : {}),
    ...(typeof st.encoderBackend === 'string' && st.encoderBackend ? { encoderBackend: st.encoderBackend } : {}),
    ...(typeof st.borderDisabled === 'boolean' ? { borderDisabled: st.borderDisabled } : {}),
  });
  const stopLiveSceneIfActive = async ({ closeWeWindow = true, forceCloseWeWindow = false, weExe = '', standby = false, reason = 'switch-away' } = {}) => {
    const st = wgcRunner?.getState?.();
    const hadLive = Boolean(liveSceneState || wgcRunner?.getActiveBridge?.() || st?.starting || st?.baking || forceCloseWeWindow);
    liveSceneState = null;
    if (!hadLive) return;
    if (standby && !forceCloseWeWindow && typeof wgcRunner?.enterWarmStandby === 'function') {
      await wgcRunner.enterWarmStandby({ standbyMs: 45000, reason }).catch(() => {});
      return;
    }
    if (typeof wgcRunner?.stopLiveBridge === 'function') {
      await wgcRunner.stopLiveBridge({ closeWeWindow, forceCloseWeWindow, weExe, reason }).catch(() => {});
    }
  };
  let config = readConfigFileSync(configPath);
  const slotMedia = { dark: null, light: null };
  let activeMedia = null, mediaError = '', blobInFlight = null, disposed = false;
  let steamCache = createEmptySteamCache();
  let _writeQueue = Promise.resolve();
  const fail = (code, error, extra) => ({ ok: false, code, error, ...extra });
  const failCfg = (code, error, slot, extra) => fail(code, error, { config: getConfigSync(slot), ...extra });
  const disposedErr = () => fail('service-disposed', 'Wallpaper service is disposed');
  const builtinSrc = (k) => ({ kind: 'builtin', builtinId: k === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId, path: '', steamId: '' });
  const targetSlotOf = (input) => {
    if (SLOTS.includes(input?.slotKey)) return input.slotKey;
    return (input?.syncLightDarkSlot ?? config.syncLightDarkSlot) === false && input?.hostTheme === 'light' ? 'light' : 'dark';
  };
  const widOf = (p) => String(p?.workshopId || p?.steamId || p?.id || '').trim();
  const weSceneRpc = createWeSceneRpcHelper({
    configPath, baseDir, sidecarDataDir: opts.sidecarDataDir, homeDir: opts.homeDir,
    weConfigPath: opts.weConfigPath, legacyDirs: opts.legacyDirs,
    pluginDir: opts.pluginDir || opts.rootDir, legacyDlcDir: opts.legacyDlcDir,
    dlcDir, renderedCacheDir, validateOpts, weBridge, wgcRunner, setLiveSlotState, clearLiveSlotState,
    getLiveSceneState: () => liveSceneState,
    toPublicLiveScene,
    getSlotMediaUrl: (s) => streamCtrl.getSlotMediaUrl(s),
    getActiveTheme: opts.getActiveTheme,
    hasLiveReconcileMocks: Boolean(opts.wgcRunner || opts.spawnImpl || opts.detectEnvironmentImpl || opts.allowLiveReconcileInTest),
    allowMockWgcReady: Boolean(opts.wgcRunner),
    getConfig: () => config,
    getSteamCache: () => steamCache,
    scanSteamLibrary: () => scanSteamLibrary(),
    normalizeSlotName,
    getConfigSync: (s) => getConfigSync(s),
    savePatch: (patch, options) => savePatch(patch?.slots?.light && !patch.slots.dark ? { ...patch, slotKey: 'light' } : patch, options),
    isDisposed: () => disposed,
  });
  const sceneDlcEnabled = () => {
    const root = opts.pluginDir || opts.rootDir || opts.baseDir;
    if (!root) return true;
    try { return !isAttachedDlcDisabled(root, 'wallpaper-scene-engine'); }
    catch { return false; }
  };
  const reconcileActiveLiveScene = async (reason = 'reconcile', optsArg = {}) => {
    if (!sceneDlcEnabled()) {
      await stopLiveSceneIfActive({ reason: 'scene-dlc-disabled' });
      return { ok: true, action: 'stopped' };
    }
    // The existing reconciler follows the dark theater. An explicit light read
    // should leave a live bridge already running for that slot in place.
    if (optsArg.activeTheme === 'light' && liveSceneState?.slot === 'light') return { ok: true, action: 'kept' };
    return weSceneRpc.reconcileActiveLiveScene(reason, { ...optsArg, ...weSceneRpc.resolveSceneSize(optsArg) });
  };
  const isDlcReady = () => sceneDlcEnabled() && weSceneRpc.isSceneDlcInstalled();
  const inCacheDir = (raw) => weSceneRpc.isPathUnderRenderedCache(raw);
  const keepSteamFlags = (s) => (s?.kind === 'steam' ? { ...(s.bakedScene ? { bakedScene: true } : {}), ...(s.scenePendingBake ? { scenePendingBake: true } : {}) } : null);
  let configMutSeq = 0;
  let switchEpoch = 0;
  const writeOrFail = (nextCfg, slot) => {
    try {
      const df = keepSteamFlags(nextCfg.slots?.dark?.source), lf = keepSteamFlags(nextCfg.slots?.light?.source);
      const norm = sanitizeStoredConfig(nextCfg);
      writeConfigFileAtomicSync(configPath, norm);
      Object.assign(nextCfg, norm);
      if (df && nextCfg.slots?.dark?.source?.kind === 'steam') Object.assign(nextCfg.slots.dark.source, df);
      if (lf && nextCfg.slots?.light?.source?.kind === 'steam') Object.assign(nextCfg.slots.light.source, lf);
      configMutSeq += 1;
      return null;
    } catch (err) { return failCfg('config-write-failed', String(err?.message || 'Failed to write wallpaper config'), slot); }
  };
  const enqueueWrite = (task) => {
    const run = () => (disposed ? disposedErr() : task());
    const next = _writeQueue.then(run, run);
    _writeQueue = next.then(() => undefined, () => undefined);
    return next;
  };
  const getEffMedia = (slot) => slot === 'light'
    ? slotMedia.light || (config.syncLightDarkSlot ? slotMedia.dark : null)
    : slotMedia.dark;
  const hasExtMedia = () => Boolean(slotMedia.dark || slotMedia.light);
  const syncStream = async (rotate) => {
    if (!config.enabled) await streamCtrl.stopServerSync();
    else if (hasExtMedia()) await streamCtrl.ensureMediaServer(rotate);
    else streamCtrl.deactivateMedia();
  };
  const slotFields = (snap) => ({ activeSlotKey: snap.activeSlotKey, effectiveSlotKey: snap.effectiveSlotKey, adaptiveTint: snap.adaptiveTint, mediaPresets: snap.mediaPresets });
  const streamCtrl = createMediaStreamController({
    validateOpts, isDisposed: () => disposed, isConfigEnabled: () => Boolean(config.enabled),
    hasAnyExternalActiveMedia: hasExtMedia, getActiveMedia: () => activeMedia, getEffectiveSlotMedia: getEffMedia,
    setMediaError: (c) => { mediaError = c; }, getSteamCache: () => steamCache,
    getSteamAuthorizedRoot: () => config.steam?.authorizedRoot || '', getRecentList: () => config.library?.recent || [],
  });
  const slotResolver = createSlotMediaResolver({
    validateOpts, renderedCacheDir, getConfig: () => config, getSteamCache: () => steamCache,
    isPathUnderRenderedCache: inCacheDir, slotMedia,
    setActiveMedia: (value) => { activeMedia = value; }, setMediaError: (value) => { mediaError = value; },
    streamCtrl, fsPromisesImpl, isDisposed: () => disposed, disposedError: () => disposedErr(), fail,
    getBlobInFlight: () => blobInFlight, setBlobInFlight: (value) => { blobInFlight = value; },
  });
  const { validateSlotSource } = slotResolver;
  function refreshSlotMedia(targetConfig) {
    slotResolver.refreshSlotMedia(targetConfig);
    if (!targetConfig.enabled) return;
    const checked = validateSlotSource(targetConfig.slots.light);
    if (checked.ok) {
      slotMedia.light = checked.media;
      activeMedia ||= checked.media;
    }
  }
  async function getMediaBlob(input) { return slotResolver.getMediaBlob(input); }
  const stateSnapshots = createWallpaperStateSnapshots({
    getConfig: () => config, getLiveSceneState: () => liveSceneState, toPublicLiveScene,
    slotMedia, streamCtrl, getMediaError: () => mediaError, getPlatform: () => platform,
    getValidateOpts: () => ({
      maxBlobBytes: MAX_BLOB_FALLBACK_BYTES,
      maxImageBytes: validateOpts.maxImageBytes || MAX_IMAGE_FILE_BYTES,
      maxVideoBytes: validateOpts.maxVideoBytes || MAX_VIDEO_FILE_BYTES,
    }), getSchemaVersion: () => WALLPAPER_SCHEMA_VERSION,
    getConfigPresets: () => ({ isValidMediaRecipeKey, cloneMediaPresetsMap }),
    getSlotFields: slotFields, getSteamSummary, getMutationSeq: () => configMutSeq, getSwitchEpoch: () => switchEpoch,
  });
  refreshSlotMedia(config);

  function getSteamSummary() {
    const authorizedRoot = config.steam?.authorizedRoot || '';
    const m = steamCache.root === authorizedRoot;
    return {
      authorized: Boolean(authorizedRoot), authorizedRoot, filter: config.steam?.filter || 'all',
      scanned: Boolean(steamCache.scannedAt > 0 && m), scannedAt: steamCache.scannedAt,
      items: m ? steamCache.items : [],
      stats: m ? { ...steamCache.stats } : { total: 0, video: 0, scene: 0, web: 0, filtered: 0 },
    };
  }

  const getDiagnostics = stateSnapshots.getDiagnostics;

  function resolveCanonKey(slotCfg, cfgRef, slotKey) {
    const valid = getSlotMediaRecipeKeys(slotCfg, cfgRef, slotKey).find((k) => isValidMediaPresetKey(k));
    if (valid) return valid;
    const fb = computeMediaKey(slotCfg, slotKey);
    return isValidMediaPresetKey(fb) ? fb : '';
  }

  function getExplicitTuningFlags(src, slotKey, targetSlot) {
    const hasSlots = isPlainObject(src.slots);
    const sp = hasSlots && isPlainObject(src.slots[slotKey]) ? src.slots[slotKey] : null;
    const dp = hasOwn(src, 'slot') && targetSlot === slotKey ? (isPlainObject(src.patch) ? src.patch : src) : null;
    const sa = sp && isPlainObject(sp.advanced) ? sp.advanced : null;
    const da = dp && isPlainObject(dp.advanced) ? dp.advanced : null;
    const top = !hasSlots && !hasOwn(src, 'slot') && targetSlot === slotKey, flat = !hasSlots && targetSlot === slotKey;
    const sf = (k) => Boolean((sp && hasOwn(sp, k)) || (dp && hasOwn(dp, k)));
    const af = (k) => Boolean((sa && hasOwn(sa, k)) || (da && hasOwn(da, k)));
    const f = {
      exposure: sf('exposure') || sf('opacity') || (flat && (hasOwn(src, 'opacity') || hasOwn(src, 'exposure'))),
      blurPx: sf('blurPx') || (flat && hasOwn(src, 'blurPx')),
      fit: sf('fit') || (flat && hasOwn(src, 'fit')),
      directorMood: sf('directorMood') || sf('mood') || (top && (hasOwn(src, 'directorMood') || hasOwn(src, 'mood'))),
      preset: sf('preset'),
      focalMode: af('focalMode'), depthSandwich: af('depthSandwich'), selectedSwatchIndex: af('selectedSwatchIndex'),
      bottomAura: af('bottomAura') || sf('bottomAura') || (top && hasOwn(src, 'bottomAura')),
      dimOverlay: hasOwn(src, 'dimOverlay'), convOverlay: hasOwn(src, 'convOverlay'),
    };
    for (const k of ['scale', 'sat', 'stage', 'focalX', 'focalY']) f[k] = sf(k) || (top && hasOwn(src, k));
    const recipeTouched = Boolean(f.exposure || f.blurPx || f.stage || f.directorMood || f.fit || f.preset || f.focalMode || f.depthSandwich || f.selectedSwatchIndex || f.bottomAura);
    const slotTouched = Boolean(recipeTouched || f.scale || f.sat || f.focalX || f.focalY);
    const topTouched = Boolean((f.dimOverlay || f.convOverlay) && targetSlot === slotKey);
    return { ...f, recipeTouched, slotTouched, topTouched, any: slotTouched || topTouched };
  }

  function getStateSync(input) {
    return stateSnapshots.getStateSync(targetSlotOf(input));
  }

  const getConfigSync = stateSnapshots.getConfigSync;

  const isEnabledSync = () => !disposed && Boolean(config.enabled) && (Boolean(slotMedia.dark) || Boolean(liveSceneState) || config.slots?.dark?.source?.kind === 'builtin');

  async function savePatchUnlocked(patch, { rotateOnPathChange = true, keepLiveScene = false, activeTheme } = {}) {
    const src = isPlainObject(patch) ? { ...patch } : {};
    const nextCfg = sanitizeStoredConfig(config);
    const prevDark = config.slots?.dark?.source?.path || '';
    const prevSources = { dark: { ...config.slots.dark.source }, light: { ...config.slots.light.source } };
    const targetSlot = targetSlotOf(src);
    const resolvedTheme = targetSlot;
    if (hasOwn(src, 'slotKey') || targetSlot === 'light') src.slot = targetSlot;
    const { hasTopOpacity, hasTopBlur, hasTopFit } = applyTopAndSlotPatches(nextCfg, src, targetSlot);
    if (targetSlot === 'light') {
      const stored = config.mediaPresets[LIGHT_OPTICS_PRESET] || DEFAULT_WALLPAPER_CONFIG_V2;
      const optics = src.patch || src.slots?.light || src;
      if (hasOwn(optics, 'dimOverlay') || hasOwn(optics, 'convOverlay')) {
        nextCfg.mediaPresets[LIGHT_OPTICS_PRESET] = {
          dimOverlay: hasOwn(optics, 'dimOverlay') ? optics.dimOverlay : stored.dimOverlay,
          convOverlay: hasOwn(optics, 'convOverlay') ? optics.convOverlay : stored.convOverlay,
          updatedAt: Date.now(),
        };
      }
    }

    // 保留 Steam 烘焙视频与未烘焙封面态标志
    const directPatch = hasOwn(src, 'slot') ? (isPlainObject(src.patch) ? src.patch : src) : null;
    for (const key of SLOTS) {
      const s = nextCfg.slots[key]?.source;
      if (!s || s.kind !== 'steam') continue;
      const rawS = isPlainObject(src.slots?.[key]?.source) ? src.slots[key].source : (targetSlot === key && isPlainObject(directPatch?.source) ? directPatch.source : null);
      const prev = prevSources[key];
      const baked = rawS && hasOwn(rawS, 'bakedScene') ? Boolean(rawS.bakedScene) : (!rawS && prev?.kind === 'steam' && Boolean(prev.bakedScene));
      const pend = rawS && hasOwn(rawS, 'scenePendingBake') ? Boolean(rawS.scenePendingBake) : (!rawS && prev?.kind === 'steam' && Boolean(prev.scenePendingBake));
      if (baked) { s.bakedScene = true; delete s.scenePendingBake; } else if (pend) { s.scenePendingBake = true; delete s.bakedScene; }
    }

    const hasSlotSrc = isPlainObject(src.slots) || Boolean(directPatch && isPlainObject(directPatch.source));
    if (!hasSlotSrc && (hasOwn(src, 'mediaPath') || hasOwn(src, 'path'))) {
      const rawVal = hasOwn(src, 'mediaPath') ? src.mediaPath : src.path;
      const rawPath = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (!rawPath) {
        nextCfg.mediaPath = ''; nextCfg.path = ''; nextCfg.mediaType = '';
        nextCfg.slots[targetSlot].source = builtinSrc(targetSlot);
        delete nextCfg.slots[targetSlot].mediaType;
      } else {
        const chk = validateWallpaperMediaPath(rawPath, validateOpts);
        if (!chk.ok) { if (nextCfg.enabled) return failCfg(chk.code, chk.error, targetSlot); }
        else {
          nextCfg.slots[targetSlot].source = { kind: 'local', builtinId: nextCfg.slots[targetSlot].source.builtinId || builtinSrc(targetSlot).builtinId, path: chk.realPath, steamId: '' };
          delete nextCfg.slots[targetSlot].mediaType;
          recordRecentMedia(nextCfg, chk);
        }
      }
    }

    const nextMedia = { dark: null, light: null }, warnings = {};
    let nextErr = '';
    if (nextCfg.enabled) for (const key of SLOTS) {
      const s = nextCfg.slots[key].source;
      if (s.kind !== 'builtin') {
        const p = config.slots[key].source;
        const changed = s.kind !== p.kind || s.path !== p.path || s.steamId !== p.steamId || Boolean(s.bakedScene) !== Boolean(p.bakedScene);
        const chk = validateSlotSource(nextCfg.slots[key]);
        if (!chk.ok) {
          if (changed) return failCfg(chk.code, chk.error, targetSlot);
          warnings[key] = chk.code || 'invalid-media';
          if (key === targetSlot) nextErr = warnings[key];
        } else {
          nextMedia[key] = chk.media;
          if (chk.media) {
            s.path = chk.media.realPath;
            if (chk.media.isBakedSceneVideo && s.kind === 'steam') { s.bakedScene = true; delete s.scenePendingBake; }
            if (s.kind === 'local' && changed) recordRecentMedia(nextCfg, chk.media);
          }
        }
      }
    }

    applySourceSwitchRecipesAndReset(nextCfg, src, prevSources, targetSlot);
    const dCh = !isSameSlotSource(prevSources.dark, nextCfg.slots.dark.source);
    const mKey = targetSlot;
    applyMediaPresetsLifecycle(nextCfg, src, prevSources, targetSlot, mKey, getExplicitTuningFlags, resolveCanonKey);
    const resetRecipeKey = hasOwn(src, 'resetRecipeKey') && typeof src.resetRecipeKey === 'string' ? src.resetRecipeKey.trim() : '';
    const recipeNow = Date.now();
    for (const key of SLOTS) {
      const tf = getExplicitTuningFlags(src, key, targetSlot);
      if (!tf.recipeTouched) continue;
      const sl = nextCfg.slots[key];
      const cands = getSlotMediaRecipeKeys(sl, nextCfg, key);
      const isRst = Boolean(resetRecipeKey && cands.some((c) => c === resetRecipeKey || (c.startsWith('path:') && resetRecipeKey.startsWith('path:') && c.toLowerCase() === resetRecipeKey.toLowerCase())));
      if (isRst) continue;
      const recEntry = {
        stage: sl.stage, directorMood: sl.directorMood, exposure: sl.exposure, blurPx: sl.blurPx,
        focalMode: sl.advanced?.focalMode || 'auto', depthSandwich: sl.advanced?.depthSandwich || 'auto',
        selectedSwatchIndex: sl.advanced?.selectedSwatchIndex ?? 0, customized: true, updatedAt: recipeNow,
      };
      const recMap = isPlainObject(nextCfg.mediaRecipes) ? nextCfg.mediaRecipes : (nextCfg.mediaRecipes = {});
      const targets = new Set();
      for (const c of cands) if (hasOwn(recMap, c) && isValidMediaRecipeKey(c)) targets.add(c);
      const mk = computeMediaKey(sl, key);
      if (isValidMediaRecipeKey(mk)) targets.add(mk);
      else { const ck = resolveCanonKey(sl, nextCfg, key); if (isValidMediaRecipeKey(ck)) targets.add(ck); }
      for (const tk of targets) recMap[tk] = { ...recEntry };
    }

    const nextActive = nextMedia.dark || null;
    const mSrc = nextCfg.slots.dark.source;
    if (mSrc.kind !== 'builtin' && nextMedia.dark) {
      nextCfg.mediaPath = nextMedia.dark.realPath; nextCfg.path = nextCfg.mediaPath; nextCfg.mediaType = nextMedia.dark.mediaType;
    } else if (mSrc.kind !== 'builtin' && !nextCfg.enabled && mSrc.path) {
      nextCfg.mediaPath = mSrc.path; nextCfg.path = mSrc.path; nextCfg.mediaType = '';
    } else {
      nextCfg.mediaPath = ''; nextCfg.path = ''; nextCfg.mediaType = '';
    }
    if (targetSlot === 'light') {
      nextCfg.dimOverlay = config.dimOverlay;
      nextCfg.convOverlay = config.convOverlay;
    }
    const mObj = nextCfg.slots.dark;
    if (!hasTopFit || targetSlot === 'light') nextCfg.fit = mObj.fit;
    if (!hasTopOpacity || targetSlot === 'light') nextCfg.opacity = clampNumber(mObj.exposure, 0.05, 0.95, nextCfg.opacity, 2);
    if (!hasTopBlur || targetSlot === 'light') nextCfg.blurPx = clampNumber(mObj.blurPx, 0, 24, nextCfg.blurPx, 0);

    const wErr = writeOrFail(nextCfg, resolvedTheme);
    if (wErr) return wErr;

    const wasEnabled = Boolean(config.enabled);
    const pathChanged = (nextCfg.slots.dark.source.path || '') !== prevDark;
    config = nextCfg; slotMedia.dark = nextMedia.dark; slotMedia.light = nextMedia.light;
    activeMedia = nextActive || nextMedia.light; mediaError = nextCfg.enabled ? nextErr : '';
    const activeLiveSlot = liveSceneState?.slot === 'light' && (targetSlot === 'light' || activeTheme === 'light') ? 'light' : 'dark';
    const effScNow = nextCfg.slots?.[activeLiveSlot];
    const targetIsLive = Boolean(nextCfg.enabled) && effScNow?.mediaType === 'live-scene' && effScNow?.source?.kind === 'steam' && WORKSHOP_ID_RE.test(effScNow?.source?.steamId || '');
    if (!keepLiveScene) {
      if (!targetIsLive) {
        if (liveSceneState || wgcRunner?.getActiveBridge?.()) {
          await stopLiveSceneIfActive({ closeWeWindow: true, standby: false, reason: !nextCfg.enabled ? 'disable' : 'switch-away' });
        }
      } else if (liveSceneState && liveSceneState.workshopId === effScNow.source.steamId && wgcRunner?.getActiveBridge?.()?.workshopId === effScNow.source.steamId) {
        liveSceneState.slot = activeLiveSlot;
      } else if (!wasEnabled || dCh || (liveSceneState && liveSceneState.workshopId !== effScNow.source.steamId)) {
        await reconcileActiveLiveScene(!wasEnabled ? 'enable-toggle' : 'sync-slot', { activeTheme: activeLiveSlot });
      }
    }
    await syncStream(rotateOnPathChange && pathChanged);

    const snap = getConfigSync(targetSlot);
    return {
      ok: true, config: snap, ...slotFields(snap), steam: getSteamSummary(), diagnostics: getDiagnostics(),
      serverRunning: streamCtrl.isRunning(), ...(Object.keys(warnings).length > 0 ? { warnings } : {}),
    };
  }

  const savePatch = (patch, sOpts) => {
    switchEpoch += 1;
    return enqueueWrite(() => savePatchUnlocked(patch, sOpts));
  };

  const resolveHostTheme = (p, hk = '') => hk || (hasOwn(p, 'activeTheme') ? p.activeTheme : '') || (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : '') || '';
  const steamSelection = createSteamSelectionService({
    enqueueWrite, getConfig: () => config, getSteamCache: () => steamCache,
    getSwitchEpoch: () => switchEpoch, bumpSwitchEpoch: () => ++switchEpoch,
    getConfigSync, getActiveTheme: () => (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : ''),
    detectEnvironment: (force) => weBridge.detectEnvironment(force),
    resolveItem: resolveAuthorizedSteamItem, isSceneDlcReady: isDlcReady,
    prepareSceneProps: (...args) => weSceneRpc.prepareSceneProps(...args),
    getWgcRunner: () => wgcRunner, getSteamSlotMediaUrl: (slot) => streamCtrl.getSlotMediaUrl(slot),
    getLiveSceneState: () => liveSceneState, setLiveSlotState,
    toPublicLiveScene, stopLiveScene: (options) => stopLiveSceneIfActive(options),
    savePatchUnlocked, log, resolveSceneSize: (input) => weSceneRpc.resolveSceneSize(input),
    failConfig: (...args) => failCfg(...args), getWorkshopId: widOf,
    getValidateOpts: () => validateOpts, hasInjectedWgcRunner: () => Boolean(opts.wgcRunner),
    isRecentId: (id) => RECENT_ID_RE.test(id), resolveHostTheme,
    bakedSlotPatch: (slot, id, realPath, autoEnable) => ({
      enabled: autoEnable ? true : config.enabled,
      slots: { [slot]: { mediaType: 'video', source: { kind: 'steam', steamId: id, path: realPath, bakedScene: true, scenePendingBake: false } } },
    }),
  });
  const { selectSteamItem, selectRecent } = steamSelection;

  async function selectLightSteamItem(input, hooks) {
    const id = widOf(input);
    const item = resolveAuthorizedSteamItem(steamCache, config.steam?.authorizedRoot, id, validateOpts);
    if (!item.ok) return failCfg(item.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found', item.error, 'light');
    const info = item.internal;
    if (info.type === 'web') return failCfg('steam-web-unsupported', 'Web wallpapers are disabled for security', 'light');
    if (info.type === 'scene') {
      if (!isDlcReady()) return failCfg('scene-dlc-required', 'Wallpaper Scene Engine DLC is required', 'light', { requiresSceneDlc: true });
      const { propsHash, cacheHit } = weSceneRpc.inspectScenePropsAndCache(id, info.projectJsonPath, input.lang);
      if (cacheHit) return weSceneRpc.handleAction('we-scene-apply-baked', { ...input, workshopId: id, slot: 'light', bakedPath: cacheHit.realPath }, hooks, opts);
      const selection = { steamId: id, slot: 'light', sceneSelected: true, needsBake: true, scenePendingBake: true, propsHash };
      if (!info.preview?.realPath) return { ok: true, ...selection, config: getConfigSync('light') };
      const source = { kind: 'steam', steamId: id, path: info.preview.realPath, mediaType: 'scene', scenePendingBake: true };
      const saved = await savePatch({ slotKey: 'light', patch: { source, mediaType: 'scene' }, enabled: input.autoEnable !== false || config.enabled });
      return { ...saved, ...selection };
    }
    const picked = info.type === 'video' && info.video ? info.video : info.preview;
    if (!picked?.realPath) return failCfg('steam-item-unplayable', 'Selected Steam workshop item has no playable media', 'light');
    const coverOnly = picked === info.preview;
    const source = { kind: 'steam', steamId: id, path: picked.realPath, coverOnly };
    const result = await savePatch({ slotKey: 'light', patch: { source }, enabled: input.autoEnable !== false || config.enabled });
    return { ...result, steamId: id, slot: 'light', coverOnly };
  }

  const actionsHelper = createWallpaperActionsHelper({
    opts, platform, execFileImpl, validateOpts, builtinSrc, targetSlotOf, resolveHostTheme,
    enqueueWrite, bumpSwitchEpoch: () => { switchEpoch += 1; }, isDisposed: () => disposed,
    disposedErr, fail, failCfg, writeOrFail,
    getConfig: () => config, setConfig: (next) => { config = next; },
    getSteamCache: () => steamCache, setSteamCache: (next) => { steamCache = next; },
    getLiveSceneState: () => liveSceneState, getSteamSummary, getConfigSync, slotFields,
    refreshSlotMedia, resetSlotMedia: (k) => { slotMedia[k] = null; },
    stopLiveSceneIfActive, syncStream, hasExtMedia, streamCtrl, savePatchUnlocked, resolveCanonKey,
  });
  const {
    pickMediaNative, killPicker, clearPickInFlight, authorizeSteamRoot, scanSteamLibrary,
    toggleFavorite, removeRecent, restoreRecent, resetOpticsField, clearMedia, resetMediaPreset,
  } = actionsHelper;

  async function handleRpc(action, payload = {}, hooks = {}) {
    if (disposed) return disposedErr();
    const act = String(action || '').trim(), input = isPlainObject(payload) ? payload : {}, sh = isPlainObject(hooks) ? hooks : {};
    weSceneRpc.noteViewport(input);
    const hTheme = typeof sh.getActiveTheme === 'function' ? sh.getActiveTheme() : '';
    const withT = () => (hTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hTheme } : input);

    if (act === 'get-config' || act === 'get-state') {
      await _writeQueue;
      const slot = targetSlotOf(input);
      if (config.enabled) refreshSlotMedia(config);
      const effTheme = hTheme || (typeof input.activeTheme === 'string' && input.activeTheme.trim() ? input.activeTheme.trim() : '') || (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : '') || 'dark';
      await reconcileActiveLiveScene(act, { activeTheme: slot === 'light' ? 'light' : effTheme });
      await syncStream(false);
      return stateSnapshots.getStateSync(slot);
    }
    if (act === 'save-config' || act === 'set-config') return savePatch(input, { activeTheme: hTheme });
    if (act === 'reset-media-preset') return resetMediaPreset({ ...input, slotKey: input.slotKey ?? input.slot });
    if (act === 'pick-media') return pickMediaNative(withT(), hTheme);
    if (act === 'clear-media') return clearMedia(input);
    if (act === 'get-media-blob') return getMediaBlob(input);
    if (act === 'detect-steam') return detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride });
    if (act === 'authorize-steam') return authorizeSteamRoot(hasOwn(input, 'path') ? input.path : (hasOwn(input, 'authorizedRoot') ? input.authorizedRoot : ''));
    if (act === 'scan-steam') return scanSteamLibrary();
    if (act === 'select-steam') return targetSlotOf(input) === 'light' ? selectLightSteamItem(input, sh) : selectSteamItem(withT(), hTheme);
    if (act === 'toggle-favorite') return toggleFavorite(input);
    if (act === 'remove-recent') return removeRecent(input);
    if (act === 'restore-recent') return restoreRecent(input);
    if (act === 'reset-optics-field') return resetOpticsField(input);
    if (act === 'select-recent' && targetSlotOf(input) === 'light') {
      const id = String(input.id || input.recentId || '').trim();
      const entry = RECENT_ID_RE.test(id) && config.library.recent.find((item) => item.id === id);
      if (!entry) return failCfg('recent-not-found', 'Recent wallpaper was not found', 'light');
      return savePatch({ slotKey: 'light', mediaPath: entry.path, enabled: input.autoEnable !== false || config.enabled });
    }
    if (act === 'select-recent') return selectRecent(withT(), hTheme);
    if (act === 'dispatch-ui') return typeof sh.dispatchUi === 'function' ? sh.dispatchUi(input) : { ok: true, dispatched: false, command: String(input.command || '') };
    if (act === 'request-runtime-bundle') return typeof sh.deliverRuntimeBundle === 'function' ? sh.deliverRuntimeBundle(input) : { ok: true, delivered: false };
    if (act === 'request-hud-bundle') return typeof sh.deliverHudBundle === 'function' ? sh.deliverHudBundle(input) : { ok: true, delivered: false };
    if (act === 'request-scene-bundle') return { ok: false, delivered: false, reason: 'scene-engine-removed' };
    if (act.startsWith('we-scene-')) {
      if (act !== 'we-scene-close' && act !== 'we-scene-viewport' && !sceneDlcEnabled()) {
        return failCfg('scene-dlc-disabled', 'The Wallpaper Scene Engine is disabled', targetSlotOf(input), { dlcInstalled: true });
      }
      const targeted = SLOTS.includes(input.slotKey) || targetSlotOf(input) === 'light';
      const sceneRes = await weSceneRpc.handleAction(act, targeted ? { ...input, slot: targetSlotOf(input) } : input, sh, opts);
      if (sceneRes !== null) return sceneRes;
    }
    if (act === 'status') {
      const snap = getConfigSync(targetSlotOf(input));
      return {
        ok: true, enabled: snap.enabled, serverRunning: snap.serverRunning, mediaType: snap.mediaType,
        hasMedia: Boolean(activeMedia && snap.mediaPath), mediaUrl: snap.mediaUrl, slotMediaUrls: snap.slotMediaUrls,
        activeSlotKey: snap.activeSlotKey, effectiveSlotKey: snap.effectiveSlotKey, adaptiveTint: snap.adaptiveTint,
        rev: snap.rev, mediaError: snap.mediaError, config: snap, steam: getSteamSummary(), diagnostics: getDiagnostics(),
      };
    }
    return fail('unknown-action', `Unknown wallpaper action: ${act}`);
  }

  async function cleanupSceneDlc(cleanOpts = {}) {
    weSceneRpc.invalidatePendingSceneOps();
    await stopLiveSceneIfActive({ closeWeWindow: true });
    return await weBridge.cleanupForUninstall(cleanOpts);
  }

  async function suspendSceneDlc() {
    weSceneRpc.invalidatePendingSceneOps();
    wgcRunner?.cancelBake?.('scene-dlc-disabled');
    try { await weBridge.cancelRender?.(); }
    finally { await stopLiveSceneIfActive({ reason: 'scene-dlc-disabled' }); }
  }

  async function revertSceneConfigOnDlcUninstall() {
    const isSc = (sl) => Boolean(sl && (sl.mediaType === 'scene' || sl.mediaType === 'live-scene' || sl.bakedScene === true || sl.source?.bakedScene === true || sl.source?.scenePendingBake === true || ['scene', 'live-scene', 'bakedScene'].includes(sl.source?.kind)));
    const nextCfg = sanitizeStoredConfig(config);
    let touched = false;
    for (const sk of SLOTS) {
      const sl = nextCfg.slots?.[sk];
      if (!isSc(sl)) continue;
      sl.source = { kind: 'builtin', builtinId: 'obsidian-caustics', path: '', steamId: '' };
      delete sl.mediaType; delete sl.bakedScene; touched = true;
    }
    if (nextCfg.mediaType === 'scene' || nextCfg.mediaType === 'live-scene' || nextCfg.bakedScene === true) {
      nextCfg.mediaType = ''; nextCfg.mediaPath = ''; nextCfg.path = ''; delete nextCfg.bakedScene; touched = true;
    }
    if (!touched) return { reverted: false };
    writeOrFail(nextCfg, 'dark');
    config = nextCfg; refreshSlotMedia(config); activeMedia = slotMedia.dark || null; liveSceneState = null;
    await syncStream(false);
    return { reverted: true };
  }

  function dispose() {
    disposed = true; slotMedia.dark = null; slotMedia.light = null; activeMedia = null; liveSceneState = null;
    clearPickInFlight(); blobInFlight = null; weSceneRpc.invalidatePendingSceneOps(); steamCache = createEmptySteamCache();
    killPicker();
    try { weBridge.cancelRender?.().catch?.(() => {}); } catch {}
    const pWgc = Promise.resolve().then(() => wgcRunner?.dispose?.()).catch(() => {});
    const pSrv = Promise.resolve().then(() => streamCtrl.stopServerSync()).catch(() => {});
    return Promise.all([pWgc, pSrv]).then(() => undefined);
  }

  return {
    handleRpc, handleAction: handleRpc, getConfigSync: (input) => getConfigSync(targetSlotOf(input)), getStateSync,
    getMutationSeq: () => configMutSeq, getSwitchEpoch: () => switchEpoch,
    getSlotMediaUrl: streamCtrl.getSlotMediaUrl,
    isEnabledSync, authorizeSteamRoot, scanSteamLibrary, weBridge, wgcRunner, reconcileActiveLiveScene, cleanupSceneDlc, suspendSceneDlc, revertSceneConfigOnDlcUninstall, dispose,
    detectSteamLibraries: () => detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride }),
    serveSteamThumb: streamCtrl.serveSteamThumb, serveSteamVideo: streamCtrl.serveSteamVideo, serveRecentMedia: streamCtrl.serveRecentMedia,
  };
}
