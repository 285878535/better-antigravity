// Obsidian Prism — Channel 7 本地壁纸与策划后台薄调度入口（Schema v2/v4，零第三方依赖 ESM）
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decodeBase64Utf8Path, resolveWindowsWatcherExePath } from '../../src/security/win-picker.mjs';
import {
  ALLOWED_MEDIA_EXTENSIONS, CONTROL_CHAR_RE, MAX_BLOB_FALLBACK_BYTES, MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES, MAX_VIDEO_FILE_BYTES, RECENT_ID_RE, WALLPAPER_CONFIG_FILENAME, WORKSHOP_ID_RE,
  clampNumber, execFilePromise, findCompanionDepthAssets, hasOwn, isPlainObject, isStrictlyWithinDir,
  realpathNativeCleanSync, resolveWallpaperConfigPath, validateWallpaperMediaPath, verifyMediaMagicBytes,
} from './media-security.mjs';
import {
  DEFAULT_DARK_SLOT, DEFAULT_LIGHT_SLOT, DEFAULT_WALLPAPER_CONFIG, DEFAULT_WALLPAPER_CONFIG_V2,
  MAX_FAVORITE_ITEMS, MAX_MEDIA_PRESETS, PRESET_PROFILES, WALLPAPER_SCHEMA_VERSION,
  applySourceSwitchRecipesAndReset, applyTopAndSlotPatches, computeMediaKey, getSlotMediaRecipeKeys,
  isSameSlotSource, isValidMediaRecipeKey, normalizeSlotName, readConfigFileSync, recordRecentMedia,
  sanitizeStoredConfig, writeConfigFileAtomicSync,
} from './recipe-store.mjs';
import {
  applyPresetToSlotAndConfig, buildPresetFromSlotAndConfig, cloneMediaPresetsMap, deleteMediaPreset,
  getSmartDefaultPreset, isValidMediaPresetKey, resolveMediaPresetByKeys, sanitizeMediaPresets, upsertMediaPreset,
} from './media-preset-store.mjs';
import {
  createEmptySteamCache, detectSteamLibraries, parseSteamLibraryFoldersVdf,
  resolveAuthorizedSteamItem, scanSteamWorkshopDir, validateSteamRootPath,
} from './steam-connector.mjs';
import { createMediaStreamController, readBlobFileAsync, validateBakedSceneVideoPath } from './media-stream.mjs';
import { createWeBridgeService } from '../../src/daemon/wallpaper-we-bridge.mjs';
import { createWeSceneRpcHelper } from '../../src/daemon/wallpaper-we-scene-rpc.mjs';
import { createWgcRunner } from '../../src/daemon/wallpaper-wgc-runner.mjs';

export {
  WALLPAPER_CONFIG_FILENAME, WALLPAPER_SCHEMA_VERSION, MAX_BLOB_FALLBACK_BYTES, MAX_COMPANION_DEPTH_BYTES,
  MAX_IMAGE_FILE_BYTES, MAX_VIDEO_FILE_BYTES, MAX_MEDIA_PRESETS, DEFAULT_DARK_SLOT, DEFAULT_LIGHT_SLOT,
  PRESET_PROFILES, DEFAULT_WALLPAPER_CONFIG, DEFAULT_WALLPAPER_CONFIG_V2, ALLOWED_MEDIA_EXTENSIONS,
  resolveWallpaperConfigPath, validateWallpaperMediaPath, findCompanionDepthAssets, verifyMediaMagicBytes,
  validateSteamRootPath, parseSteamLibraryFoldersVdf, scanSteamWorkshopDir, detectSteamLibraries,
  sanitizeStoredConfig, writeConfigFileAtomicSync, computeMediaKey, getSmartDefaultPreset,
  isValidMediaPresetKey, sanitizeMediaPresets,
};

const WIN_FILTER = 'Wallpapers (*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif;*.mp4;*.webm)|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif;*.mp4;*.webm|Images (*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif)|*.jpg;*.jpeg;*.png;*.webp;*.gif;*.avif|Videos (*.mp4;*.webm)|*.mp4;*.webm';
const MAC_SCRIPT = 'POSIX path of (choose file with prompt "Select Wallpaper" of type {"public.jpeg", "public.png", "public.webp", "com.compuserve.gif", "public.avif", "public.mpeg-4", "org.webmproject.webm"})';
const SLOTS = ['dark', 'light'];
const DEF_SIDE = () => path.join(os.homedir(), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');

export function createWallpaperService(opts = {}) {
  const configPath = resolveWallpaperConfigPath(opts);
  const rawBase = typeof opts.baseDir === 'string' && opts.baseDir.trim()
    ? opts.baseDir.trim()
    : (typeof opts.rootDir === 'string' && opts.rootDir.trim() ? opts.rootDir.trim() : '');
  const baseDir = rawBase ? path.resolve(rawBase) : DEF_SIDE();
  const dlcDir = typeof opts.dlcDir === 'string' && opts.dlcDir.trim() ? path.resolve(opts.dlcDir.trim()) : path.join(baseDir, 'dlc');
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
    rootDir: opts.rootDir, baseDir, dlcDir, weBridge,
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
  const stopLiveSceneIfActive = async ({ closeWeWindow = true, standby = false, reason = 'switch-away' } = {}) => {
    const st = wgcRunner?.getState?.();
    const hadLive = Boolean(liveSceneState || wgcRunner?.getActiveBridge?.() || st?.starting || st?.baking);
    liveSceneState = null;
    if (!hadLive) return;
    if (standby && typeof wgcRunner?.enterWarmStandby === 'function') {
      await wgcRunner.enterWarmStandby({ standbyMs: 45000, reason }).catch(() => {});
      return;
    }
    if (typeof wgcRunner?.stopLiveBridge === 'function') {
      await wgcRunner.stopLiveBridge({ closeWeWindow, reason }).catch(() => {});
    }
  };

  let config = readConfigFileSync(configPath);
  const slotMedia = { dark: null, light: null };
  let activeMedia = null, mediaError = '', pickInFlight = null, activePicker = null, blobInFlight = null, disposed = false;
  let steamCache = createEmptySteamCache();
  let _writeQueue = Promise.resolve();

  const fail = (code, error, extra) => ({ ok: false, code, error, ...extra });
  const failCfg = (code, error, slot, extra) => fail(code, error, { config: getConfigSync(slot), ...extra });
  const disposedErr = () => fail('service-disposed', 'Wallpaper service is disposed');
  const builtinSrc = (k) => ({ kind: 'builtin', builtinId: k === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId, path: '', steamId: '' });
  const targetSlotOf = (p, fb = 'dark') => (hasOwn(p, 'slot') ? normalizeSlotName(p.slot) : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(p?.activeTheme || fb)));
  const widOf = (p) => String(p?.workshopId || p?.steamId || p?.id || '').trim();

  const weSceneRpc = createWeSceneRpcHelper({
    configPath, baseDir, sidecarDataDir: opts.sidecarDataDir, homeDir: opts.homeDir,
    weConfigPath: opts.weConfigPath, legacyDirs: opts.legacyDirs,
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
    savePatch: (...a) => savePatch(...a),
    isDisposed: () => disposed,
  });
  const reconcileActiveLiveScene = (reason = 'reconcile', optsArg = {}) => weSceneRpc.reconcileActiveLiveScene(reason, { ...optsArg, ...weSceneRpc.resolveSceneSize(optsArg) });
  const isDlcReady = () => weSceneRpc.isSceneDlcInstalled();
  const inCacheDir = (raw) => weSceneRpc.isPathUnderRenderedCache(raw);
  const writeOrFail = (nextCfg, slot) => {
    try { writeConfigFileAtomicSync(configPath, nextCfg); return null; }
    catch (err) { return failCfg('config-write-failed', String(err?.message || 'Failed to write wallpaper config'), slot); }
  };
  const enqueueWrite = (task) => {
    const run = () => (disposed ? disposedErr() : task());
    const next = _writeQueue.then(run, run);
    _writeQueue = next.then(() => undefined, () => undefined);
    return next;
  };
  const getEffMedia = (s) => { const n = normalizeSlotName(s); return config.syncLightDarkSlot && n === 'light' ? slotMedia.dark : slotMedia[n]; };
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

  function withCompanions(media, cOpts = validateOpts) {
    if (!media?.realPath) return media;
    const c = findCompanionDepthAssets(media.realPath, cOpts);
    return {
      ...media,
      companionFg: c.fg ? { ...c.fg, maxBytes: MAX_COMPANION_DEPTH_BYTES } : null,
      companionDepth: c.depth ? { ...c.depth, maxBytes: MAX_COMPANION_DEPTH_BYTES } : null,
    };
  }

  function validateSlotSource(slotCfg) {
    const src = slotCfg?.source;
    if (!src || src.kind === 'builtin') return { ok: true, media: null };
    if (src.kind === 'local') {
      if (!src.path) return { ok: true, media: null };
      const r = validateWallpaperMediaPath(src.path, validateOpts);
      return r.ok ? { ok: true, media: withCompanions(r) } : fail(r.code, r.error);
    }
    if (src.kind === 'steam') {
      if ((src.bakedScene === true || inCacheDir(src.path)) && src.path) {
        const r = validateBakedSceneVideoPath(src.path, renderedCacheDir, validateOpts);
        return r.ok ? { ok: true, media: { ...r, companionFg: null, companionDepth: null } } : fail(r.code, r.error);
      }
      const authRoot = config.steam?.authorizedRoot || '';
      if (!authRoot || !WORKSHOP_ID_RE.test(src.steamId || '')) return fail('steam-not-authorized', 'Steam workshop root is not authorized');
      const rc = validateSteamRootPath(authRoot, validateOpts);
      if (!rc.ok) return fail(rc.code, rc.error);
      let itemDir;
      try { itemDir = realpathNativeCleanSync(path.join(rc.realPath, src.steamId)); }
      catch { return fail('file-not-found', 'Steam workshop item directory not found'); }
      if (!isStrictlyWithinDir(itemDir, rc.realPath)) return fail('path-outside-root', 'Steam workshop item escapes authorized root');
      const iOpts = { ...validateOpts, expectedRootDir: itemDir };
      if (src.mediaType === 'scene' || slotCfg?.mediaType === 'live-scene') {
        let pv = null;
        if (src.path) { const d = validateWallpaperMediaPath(src.path, iOpts); if (d.ok && d.mediaType === 'image') pv = d; }
        if (!pv) { const res = resolveAuthorizedSteamItem(steamCache, authRoot, src.steamId, validateOpts); if (res.ok && res.internal?.preview?.realPath) pv = res.internal.preview; }
        if (slotCfg?.mediaType === 'live-scene') {
          return pv
            ? { ok: true, media: withCompanions({ ...pv, expectedRootDir: itemDir, sceneId: src.steamId, liveScene: true }, iOpts) }
            : { ok: true, media: null };
        }
        return pv ? { ok: true, media: withCompanions({ ...pv, expectedRootDir: itemDir, sceneId: src.steamId, scenePendingBake: true }, iOpts) } : fail('scene-preview-missing', 'Steam scene preview image not found');
      }
      if (!src.path) return fail('file-not-found', 'Steam workshop media path missing');
      const r = validateWallpaperMediaPath(src.path, iOpts);
      return r.ok ? { ok: true, media: withCompanions({ ...r, expectedRootDir: itemDir }, iOpts) } : fail(r.code, r.error);
    }
    return { ok: true, media: null };
  }

  function refreshSlotMedia(targetCfg = config) {
    let firstErr = '';
    for (const key of SLOTS) {
      const slotCfg = targetCfg.slots?.[key];
      const chk = validateSlotSource(slotCfg);
      if (chk.ok) {
        slotMedia[key] = chk.media;
        if (chk.media && slotCfg.source.path !== chk.media.realPath) slotCfg.source.path = chk.media.realPath;
        if (chk.media?.isBakedSceneVideo && slotCfg.source?.kind === 'steam') { slotCfg.source.bakedScene = true; delete slotCfg.source.scenePendingBake; }
      } else {
        slotMedia[key] = null;
        if (!firstErr) firstErr = chk.code || 'invalid-media';
      }
    }
    activeMedia = slotMedia.dark || slotMedia.light || null;
    mediaError = firstErr;
    if (activeMedia) { targetCfg.mediaPath = activeMedia.realPath; targetCfg.path = activeMedia.realPath; targetCfg.mediaType = activeMedia.mediaType; }
    else if (targetCfg.slots?.dark?.source?.kind === 'builtin' && targetCfg.slots?.light?.source?.kind === 'builtin') {
      targetCfg.mediaPath = ''; targetCfg.path = ''; targetCfg.mediaType = '';
    }
  }

  refreshSlotMedia(config);

  function killPicker() {
    const ch = activePicker; activePicker = null;
    if (!ch) return;
    try { if (typeof ch.kill === 'function' && !ch.killed) ch.kill('SIGTERM'); }
    catch { try { if (typeof ch.kill === 'function') ch.kill(); } catch {} }
  }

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

  function getDiagnostics() {
    return {
      schemaVersion: WALLPAPER_SCHEMA_VERSION, serverRunning: streamCtrl.isRunning(), serverPort: streamCtrl.getPort(),
      rev: streamCtrl.getRev(), mediaError, platform, maxBlobBytes: MAX_BLOB_FALLBACK_BYTES,
      maxImageBytes: validateOpts.maxImageBytes || MAX_IMAGE_FILE_BYTES,
      maxVideoBytes: validateOpts.maxVideoBytes || MAX_VIDEO_FILE_BYTES,
    };
  }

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
    const top = !hasSlots && !hasOwn(src, 'slot') && targetSlot === slotKey, flat = !hasSlots && targetSlot === slotKey;
    const sf = (k) => Boolean((sp && hasOwn(sp, k)) || (dp && hasOwn(dp, k)));
    const f = {
      exposure: sf('exposure') || sf('opacity') || (flat && hasOwn(src, 'opacity')),
      blurPx: sf('blurPx') || (flat && hasOwn(src, 'blurPx')),
      fit: sf('fit') || (flat && hasOwn(src, 'fit')),
      directorMood: sf('directorMood') || sf('mood') || (top && (hasOwn(src, 'directorMood') || hasOwn(src, 'mood'))),
      dimOverlay: hasOwn(src, 'dimOverlay'), convOverlay: hasOwn(src, 'convOverlay'),
    };
    for (const k of ['scale', 'sat', 'stage', 'focalX', 'focalY']) f[k] = sf(k) || (top && hasOwn(src, k));
    const slotTouched = Boolean(f.exposure || f.blurPx || f.scale || f.sat || f.stage || f.directorMood || f.fit || f.focalX || f.focalY || sf('preset'));
    const topTouched = Boolean((f.dimOverlay || f.convOverlay) && targetSlot === slotKey);
    return { ...f, slotTouched, topTouched, any: slotTouched || topTouched };
  }

  function keyMatches(tKey, cands) {
    if (!tKey || !Array.isArray(cands)) return false;
    const low = tKey.startsWith('path:') ? tKey.toLowerCase() : tKey;
    return cands.some((k) => k === tKey || (k.startsWith('path:') && tKey.startsWith('path:') && k.toLowerCase() === low));
  }

  function applyMediaPresetsLifecycle(nextCfg, src, prevSources, targetSlot, mirrorKey) {
    const resetKey = hasOwn(src, 'resetRecipeKey') && typeof src.resetRecipeKey === 'string' ? src.resetRecipeKey.trim() : '';
    if (resetKey) {
      const toPurge = [resetKey];
      for (const k of SLOTS) { const c = getSlotMediaRecipeKeys(nextCfg.slots[k], nextCfg, k); if (keyMatches(resetKey, c)) toPurge.push(...c); }
      nextCfg.mediaPresets = deleteMediaPreset(nextCfg.mediaPresets, toPurge).mediaPresets;
    }
    for (const key of SLOTS) {
      const slotCfg = nextCfg.slots[key], cands = getSlotMediaRecipeKeys(slotCfg, nextCfg, key), cKey = resolveCanonKey(slotCfg, nextCfg, key);
      if (!cKey) continue;
      const ex = getExplicitTuningFlags(src, key, targetSlot), isReset = Boolean(resetKey && keyMatches(resetKey, cands));
      if (!isSameSlotSource(prevSources[key], slotCfg.source)) {
        const hit = resolveMediaPresetByKeys(nextCfg.mediaPresets, cands);
        if (hit && !isReset) {
          applyPresetToSlotAndConfig(slotCfg, nextCfg, hit.preset, key, ex, key === mirrorKey);
          nextCfg.mediaPresets = upsertMediaPreset(nextCfg.mediaPresets, ex.any ? cKey : hit.key, ex.any ? buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, hit.preset) : { ...hit.preset }, key);
        } else {
          if (!cands.some((k) => hasOwn(nextCfg.mediaRecipes, k) && nextCfg.mediaRecipes[k]?.customized === true)) {
            applyPresetToSlotAndConfig(slotCfg, nextCfg, getSmartDefaultPreset(key), key, ex, key === mirrorKey);
          }
          if (ex.any && !isReset) nextCfg.mediaPresets = upsertMediaPreset(nextCfg.mediaPresets, cKey, buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, null), key);
        }
      } else if (ex.any && !isReset) {
        const hit = resolveMediaPresetByKeys(nextCfg.mediaPresets, cands);
        nextCfg.mediaPresets = upsertMediaPreset(nextCfg.mediaPresets, hit ? hit.key : cKey, buildPresetFromSlotAndConfig(slotCfg, nextCfg, key, hit ? hit.preset : null), key);
      }
    }
  }

  function getConfigSync(activeTheme = 'dark') {
    const activeSlotKey = normalizeSlotName(activeTheme);
    const effectiveSlotKey = config.syncLightDarkSlot ? 'dark' : activeSlotKey;
    const resolveLiveForSlot = (s) => {
      if (!config.enabled || !liveSceneState) return null;
      const eff = config.syncLightDarkSlot && s === 'light' ? 'dark' : s;
      const sc = config.slots?.[eff];
      if (sc?.mediaType === 'live-scene' && sc?.source?.kind === 'steam' && sc?.source?.steamId === liveSceneState.workshopId) {
        return toPublicLiveScene(liveSceneState);
      }
      return null;
    };
    const metaOf = (s) => {
      const m = getEffMedia(s), c = streamCtrl.getSlotCompanionUrls(s), sc = config.syncLightDarkSlot && s === 'light' ? config.slots?.dark : config.slots?.[s];
      const ls = resolveLiveForSlot(s);
      if (!m && !ls) return null;
      const previewUrl = ls ? (streamCtrl.getSlotMediaUrl(s) || '') : '';
      return {
        mediaType: ls ? 'live-scene' : m.mediaType,
        ...(m ? { mimeType: m.mimeType, size: m.size } : {}),
        companionFgUrl: c.companionFgUrl, companionDepthUrl: c.companionDepthUrl,
        ...(ls ? { liveScene: ls, previewUrl } : {}),
        ...(!ls && (m?.isBakedSceneVideo || sc?.source?.bakedScene) ? { isBakedSceneVideo: true, bakedScene: true } : {}),
        ...(!ls && (m?.scenePendingBake || sc?.source?.scenePendingBake) ? { scenePendingBake: true } : {}),
      };
    };
    const topLiveScene = resolveLiveForSlot(effectiveSlotKey);
    const mediaRecipes = {};
    for (const k of Object.keys(config.mediaRecipes || {})) {
      if (hasOwn(config.mediaRecipes, k) && isValidMediaRecipeKey(k) && isPlainObject(config.mediaRecipes[k])) mediaRecipes[k] = { ...config.mediaRecipes[k] };
    }
    return {
      version: 1, schemaVersion: WALLPAPER_SCHEMA_VERSION,
      enabled: Boolean(config.enabled), syncLightDarkSlot: Boolean(config.syncLightDarkSlot),
      adaptiveTint: config.adaptiveTint !== false, activeSlotKey, effectiveSlotKey,
      pauseOnBlur: Boolean(config.pauseOnBlur), peekHotkey: config.peekHotkey || 'Alt+Shift+P',
      mediaPath: config.mediaPath || '', path: config.mediaPath || '',
      mediaType: topLiveScene ? 'live-scene' : (activeMedia ? activeMedia.mediaType : config.mediaType || ''),
      mediaUrl: streamCtrl.buildMediaUrl(), opacity: config.opacity, blurPx: config.blurPx,
      dimOverlay: config.dimOverlay, convOverlay: config.convOverlay ?? null, fit: config.fit,
      slotMediaUrls: { dark: streamCtrl.getSlotMediaUrl('dark'), light: streamCtrl.getSlotMediaUrl('light') },
      slotMediaMeta: { dark: metaOf('dark'), light: metaOf('light') },
      ...(topLiveScene ? { liveScene: topLiveScene } : {}),
      steam: { authorizedRoot: config.steam?.authorizedRoot || '', filter: config.steam?.filter || 'all' },
      library: { recent: (config.library?.recent || []).map((r) => ({ ...r })), favorites: [...(config.library?.favorites || [])] },
      slots: {
        dark: { ...config.slots.dark, source: { ...config.slots.dark.source }, advanced: { ...config.slots.dark.advanced } },
        light: { ...config.slots.light, source: { ...config.slots.light.source }, advanced: { ...config.slots.light.advanced } },
      },
      mediaRecipes, mediaPresets: cloneMediaPresetsMap(config.mediaPresets),
      rev: streamCtrl.getRev(), serverRunning: streamCtrl.isRunning(), mediaError,
    };
  }

  function getStateSync(activeTheme = 'dark') {
    const normTheme = normalizeSlotName(activeTheme), snap = getConfigSync(normTheme);
    return { ok: true, config: snap, activeTheme: normTheme, ...slotFields(snap), steam: getSteamSummary(), diagnostics: getDiagnostics(), serverRunning: snap.serverRunning };
  }

  const isEnabledSync = () => !disposed && Boolean(config.enabled) && (hasExtMedia() || Boolean(liveSceneState) || config.slots?.dark?.source?.kind === 'builtin' || config.slots?.light?.source?.kind === 'builtin');

  async function savePatchUnlocked(patch, { rotateOnPathChange = true, activeTheme = '', keepLiveScene = false } = {}) {
    const src = isPlainObject(patch) ? patch : {};
    const nextCfg = sanitizeStoredConfig(config);
    const prevDark = config.slots?.dark?.source?.path || '', prevLight = config.slots?.light?.source?.path || '';
    const prevSources = { dark: { ...config.slots.dark.source }, light: { ...config.slots.light.source } };
    const nextSync = hasOwn(src, 'syncLightDarkSlot') ? Boolean(src.syncLightDarkSlot) : Boolean(config.syncLightDarkSlot);
    const resolvedTheme = hasOwn(src, 'activeTheme') ? normalizeSlotName(src.activeTheme) : (activeTheme ? normalizeSlotName(activeTheme) : (hasOwn(src, 'slot') ? normalizeSlotName(src.slot) : 'dark'));
    const targetSlot = hasOwn(src, 'slot') ? normalizeSlotName(src.slot) : (nextSync ? 'dark' : resolvedTheme);
    const { hasTopOpacity, hasTopBlur, hasTopFit } = applyTopAndSlotPatches(nextCfg, src, targetSlot);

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
        if (!chk.ok) { if (nextCfg.enabled) return failCfg(chk.code, chk.error); }
        else {
          nextCfg.slots[targetSlot].source = { kind: 'local', builtinId: nextCfg.slots[targetSlot].source.builtinId || builtinSrc(targetSlot).builtinId, path: chk.realPath, steamId: '' };
          delete nextCfg.slots[targetSlot].mediaType;
          recordRecentMedia(nextCfg, chk);
        }
      }
    }

    const nextMedia = { dark: null, light: null }, warnings = {};
    let nextErr = '';
    if (nextCfg.enabled) {
      for (const key of SLOTS) {
        const s = nextCfg.slots[key].source;
        if (s.kind === 'builtin') continue;
        const p = config.slots[key].source;
        const changed = s.kind !== p.kind || s.path !== p.path || s.steamId !== p.steamId || Boolean(s.bakedScene) !== Boolean(p.bakedScene);
        const chk = validateSlotSource(nextCfg.slots[key]);
        if (!chk.ok) {
          if (changed) return failCfg(chk.code, chk.error);
          warnings[key] = chk.code || 'invalid-media';
          if (!nextErr) nextErr = warnings[key];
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
    const lCh = !isSameSlotSource(prevSources.light, nextCfg.slots.light.source);
    const mKey = hasOwn(src, 'slot') ? targetSlot : dCh && !lCh ? 'dark' : lCh && !dCh ? 'light' : (resolvedTheme === 'light' && !nextCfg.syncLightDarkSlot ? 'light' : 'dark');
    applyMediaPresetsLifecycle(nextCfg, src, prevSources, targetSlot, mKey);

    const nextActive = nextMedia[mKey] || nextMedia.dark || nextMedia.light || null;
    const mSrc = nextCfg.slots[mKey].source;
    if (mSrc.kind !== 'builtin' && nextMedia[mKey]) {
      nextCfg.mediaPath = nextMedia[mKey].realPath; nextCfg.path = nextCfg.mediaPath; nextCfg.mediaType = nextMedia[mKey].mediaType;
    } else if (mSrc.kind !== 'builtin' && !nextCfg.enabled && mSrc.path) {
      nextCfg.mediaPath = mSrc.path; nextCfg.path = mSrc.path; nextCfg.mediaType = '';
    } else {
      nextCfg.mediaPath = ''; nextCfg.path = ''; nextCfg.mediaType = '';
    }
    const mObj = nextCfg.slots[mKey] || nextCfg.slots.dark;
    if (!hasTopFit) nextCfg.fit = mObj.fit;
    if (!hasTopOpacity) nextCfg.opacity = clampNumber(mObj.exposure, 0.05, 0.85, nextCfg.opacity, 2);
    if (!hasTopBlur) nextCfg.blurPx = clampNumber(mObj.blurPx, 0, 24, nextCfg.blurPx, 0);

    const wErr = writeOrFail(nextCfg, resolvedTheme);
    if (wErr) return wErr;

    const wasEnabled = Boolean(config.enabled), prevSync = Boolean(config.syncLightDarkSlot);
    const pathChanged = (nextCfg.slots.dark.source.path || '') !== prevDark || (nextCfg.slots.light.source.path || '') !== prevLight;
    config = nextCfg; slotMedia.dark = nextMedia.dark; slotMedia.light = nextMedia.light;
    activeMedia = nextActive; mediaError = nextCfg.enabled ? nextErr : '';
    const knownTheme = hasOwn(src, 'activeTheme')
      ? normalizeSlotName(src.activeTheme)
      : (activeTheme ? normalizeSlotName(activeTheme) : (typeof opts.getActiveTheme === 'function' ? normalizeSlotName(opts.getActiveTheme() || 'dark') : ''));
    const activeLiveSlot = nextCfg.syncLightDarkSlot
      ? 'dark'
      : (knownTheme || (hasOwn(src, 'slot') && liveSceneState?.slot && targetSlot !== liveSceneState.slot && nextCfg.syncLightDarkSlot === prevSync ? liveSceneState.slot : resolvedTheme));
    const effScNow = nextCfg.slots?.[activeLiveSlot];
    const targetIsLive = Boolean(nextCfg.enabled) && effScNow?.mediaType === 'live-scene' && effScNow?.source?.kind === 'steam' && WORKSHOP_ID_RE.test(effScNow?.source?.steamId || '');
    if (!keepLiveScene) {
      if (!targetIsLive) {
        if (liveSceneState || wgcRunner?.getActiveBridge?.()) {
          await stopLiveSceneIfActive({ closeWeWindow: true, standby: false, reason: !nextCfg.enabled ? 'disable' : 'switch-away' });
        }
      } else if (liveSceneState && liveSceneState.workshopId === effScNow.source.steamId && wgcRunner?.getActiveBridge?.()?.workshopId === effScNow.source.steamId) {
        liveSceneState.slot = activeLiveSlot;
      } else if (!wasEnabled || nextCfg.syncLightDarkSlot !== prevSync || dCh || lCh || (liveSceneState && liveSceneState.workshopId !== effScNow.source.steamId)) {
        await reconcileActiveLiveScene(!wasEnabled ? 'enable-toggle' : 'sync-slot', { activeTheme: activeLiveSlot });
      }
    }
    await syncStream(rotateOnPathChange && pathChanged);

    const snap = getConfigSync(hasOwn(src, 'slot') ? targetSlot : resolvedTheme);
    return {
      ok: true, config: snap, ...slotFields(snap), steam: getSteamSummary(), diagnostics: getDiagnostics(),
      serverRunning: streamCtrl.isRunning(), ...(Object.keys(warnings).length > 0 ? { warnings } : {}),
    };
  }

  const savePatch = (patch, sOpts) => enqueueWrite(() => savePatchUnlocked(patch, sOpts));

  const resolveHostTheme = (p, hk = '') => hk || (hasOwn(p, 'activeTheme') ? p.activeTheme : '') || (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : '') || '';
  function finalizePickedPath(pickedRaw, payload = {}, hookTheme = '') {
    return enqueueWrite(async () => {
      if (disposed) return disposedErr();
      const chk = validateWallpaperMediaPath(pickedRaw, validateOpts);
      if (!chk.ok) return failCfg(chk.code, chk.error);
      if (payload?.apply === false) return { ok: true, canceled: false, path: chk.realPath, mediaType: chk.mediaType, mimeType: chk.mimeType, config: getConfigSync() };
      const slotKey = targetSlotOf(payload), hostTheme = resolveHostTheme(payload, hookTheme);
      const saved = await savePatchUnlocked({ slot: slotKey, mediaPath: chk.realPath, enabled: payload?.autoEnable !== false ? true : config.enabled }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey });
      return { ...saved, canceled: false, path: chk.realPath, mediaType: chk.mediaType, mimeType: chk.mimeType };
    });
  }

  async function runPickMediaNative(payload = {}, hookTheme = '') {
    if (disposed) return disposedErr();
    const manual = () => failCfg('manual-input-required', 'manual-input-required', undefined, { manualRequired: true });
    if (typeof opts.pickMediaImpl === 'function') {
      const c = await opts.pickMediaImpl(payload);
      if (disposed) return disposedErr();
      if (!c || c.canceled) return { ok: true, canceled: true, config: getConfigSync() };
      return c.manualRequired ? manual() : finalizePickedPath(c.path, payload, hookTheme);
    }
    if (platform !== 'win32' && platform !== 'darwin') return manual();
    const track = (sp, fin) => {
      if (sp) { if (disposed) { try { if (typeof sp.kill === 'function' && !sp.killed) sp.kill('SIGTERM'); } catch {} return; } activePicker = sp; }
      else if (fin && activePicker === fin) activePicker = null;
    };
    let picked = '';
    if (platform === 'win32') {
      const exe = resolveWindowsWatcherExePath(hasOwn(opts, 'watcherExePath') ? { watcherExePath: opts.watcherExePath } : { env: opts.env || process.env, rootDir: opts.rootDir });
      if (!exe) return manual();
      try {
    const { stdout } = await execFilePromise(exe, ['--pick-file', '--base64', '--title', 'Select Wallpaper (Image / Video)', '--filter', WIN_FILTER], { encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 1024 * 1024 }, execFileImpl, track);
    picked = decodeBase64Utf8Path(stdout);
    } catch (err) { return disposed ? disposedErr() : failCfg('picker-failed', String(err?.message || 'File dialog failed')); }
    } else {
    try {
    const { stdout } = await execFilePromise('osascript', ['-e', MAC_SCRIPT], { encoding: 'utf8', timeout: 120000, maxBuffer: 1024 * 1024 }, execFileImpl, track);
    picked = stdout.trim();
    } catch (err) {
    if (disposed) return disposedErr();
    if (/-128\b|user canceled/i.test(`${err?.stderr || ''} ${err?.message || ''}`)) return { ok: true, canceled: true, config: getConfigSync() };
    return failCfg('picker-failed', String(err?.message || 'File dialog failed'));
    }
    }
    return disposed ? disposedErr() : (picked ? finalizePickedPath(picked, payload, hookTheme) : { ok: true, canceled: true, config: getConfigSync() });
  }

  function pickMediaNative(payload = {}, hookTheme = '') {
    if (disposed) return Promise.resolve(disposedErr());
    if (pickInFlight) return pickInFlight;
    const p = runPickMediaNative(payload, hookTheme).finally(() => { if (pickInFlight === p) pickInFlight = null; });
    pickInFlight = p;
    return p;
  }

  function authorizeSteamRoot(rawPath) {
    return enqueueWrite(async () => {
      if (disposed) return disposedErr();
      const trimmed = typeof rawPath === 'string' ? rawPath.trim() : '';
      const nextCfg = sanitizeStoredConfig(config);
      if (!trimmed) {
        nextCfg.steam.authorizedRoot = '';
        for (const k of SLOTS) if (nextCfg.slots[k].source.kind === 'steam') { nextCfg.slots[k].source = builtinSrc(k); delete nextCfg.slots[k].mediaType; slotMedia[k] = null; }
        const wErr = writeOrFail(nextCfg); if (wErr) return wErr;
        config = nextCfg; refreshSlotMedia(config); steamCache = createEmptySteamCache();
        await stopLiveSceneIfActive({ closeWeWindow: true });
        if (!config.enabled) await streamCtrl.stopServerSync();
        else if (!hasExtMedia()) streamCtrl.deactivateMedia();
        return { ok: true, authorizedRoot: '', config: getConfigSync(), steam: getSteamSummary(), serverRunning: streamCtrl.isRunning() };
      }
      const chk = validateSteamRootPath(trimmed, validateOpts);
      if (!chk.ok) return failCfg(chk.code, chk.error, undefined, { steam: getSteamSummary() });
      nextCfg.steam.authorizedRoot = chk.realPath;
      const wErr = writeOrFail(nextCfg); if (wErr) return wErr;
      config = nextCfg;
      if (steamCache.root !== chk.realPath) steamCache = createEmptySteamCache();
      return { ok: true, authorizedRoot: chk.realPath, config: getConfigSync(), steam: getSteamSummary() };
    });
  }

  function scanSteamLibrary() {
    if (disposed) return disposedErr();
    const authRoot = config.steam?.authorizedRoot || '';
    if (!authRoot) return fail('steam-not-authorized', 'Steam workshop library is not authorized', { root: '', items: [], stats: { total: 0, video: 0, scene: 0, web: 0, filtered: 0 } });
    const sc = scanSteamWorkshopDir(authRoot, validateOpts);
    if (!sc.ok) return fail(sc.code, sc.error, { root: sc.root, items: [], stats: sc.stats });
    steamCache = { root: sc.root, items: sc.items, internalMap: sc.internalMap, stats: sc.stats, scannedAt: Date.now() };
    return { ok: true, root: sc.root, items: sc.items, stats: sc.stats };
  }

  function bakedSlotPatch(slotKey, steamId, realPath, autoEnable) {
    return {
      enabled: autoEnable ? true : config.enabled,
      slots: { [slotKey]: { mediaType: 'video', source: { kind: 'steam', steamId, path: realPath, bakedScene: true, scenePendingBake: false } } },
    };
  }

  function selectSteamItem(payload = {}, hookTheme = '') {
    return enqueueWrite(async () => {
      const idStr = widOf(payload), slotKey = targetSlotOf(payload);
      const hostTheme = hookTheme || (hasOwn(payload, 'activeTheme') ? payload.activeTheme : '') || (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : '');
      const willEnable = payload.autoEnable !== false ? true : Boolean(config.enabled);
      const activeEffSlot = config.syncLightDarkSlot ? 'dark' : (hostTheme ? normalizeSlotName(hostTheme) : slotKey);
      const isTargetSlotActive = willEnable && slotKey === activeEffSlot;
      const res = resolveAuthorizedSteamItem(steamCache, config.steam?.authorizedRoot || '', idStr, validateOpts);
      if (!res.ok) return failCfg(res.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found', res.error || 'Steam workshop item not available');
      const info = res.internal;
      if (info.type === 'web') return failCfg('steam-web-unsupported', 'Web wallpapers are disabled for security');
      if (info.type === 'scene') {
        if (!isDlcReady()) return failCfg('scene-dlc-required', 'Wallpaper Scene Engine DLC is required', undefined, { requiresSceneDlc: true, steamId: idStr, title: info.title });
        const envInfo = (!payload.preferBaked && wgcRunner) ? await weBridge.detectEnvironment(false).catch(() => null) : null;
        const { diffApplyProps, propsHash, cacheHit } = weSceneRpc.prepareSceneProps(idStr, info.projectJsonPath, {
          lang: payload.lang || 'zh-CN', weExe: envInfo?.weExe || '', projectMeta: { projectDir: res.itemRealDir },
        });
        const common = { steamId: idStr, slot: slotKey, sceneSelected: true, propsHash, hasProperties: Boolean(info.hasProperties) };
        if (!payload.preferBaked && wgcRunner) {
          const wgcReady = Boolean((envInfo?.supported !== false && (envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.())) || (opts.wgcRunner && wgcRunner.isWgcBridgeReady?.()));
          if (wgcReady) {
            if (!isTargetSlotActive) {
              const saved = await savePatchUnlocked({
                enabled: payload.autoEnable !== false ? true : config.enabled,
                slots: {
                  [slotKey]: {
                    mediaType: 'live-scene',
                    source: { kind: 'steam', steamId: idStr, path: info.preview?.realPath || '', mediaType: 'scene', sceneId: idStr, bakedScene: false, scenePendingBake: false },
                  },
                },
              }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey, keepLiveScene: false });
              return { ...saved, ...common, bakedScene: false, needsBake: false, engineMode: 'live-wgc', deferredUntilSlotActive: true, previewPath: info.preview?.realPath || '' };
            }
            const liveRes = await wgcRunner.startLiveBridge({
              workshopId: idStr, projectJsonPath: info.projectJsonPath, projectDir: res.itemRealDir || '',
              weExe: envInfo?.weExe, ffmpegExe: envInfo?.ffmpegExe,
              preferredEncoder: envInfo?.preferredEncoder || 'libx264',
              ...weSceneRpc.resolveSceneSize(payload), fps: payload.fps || 60,
              savedProps: diffApplyProps, ...(Object.keys(diffApplyProps).length > 0 ? { wePayload: diffApplyProps } : {}),
              previewUrl: streamCtrl.getSlotMediaUrl(slotKey) || '', windowTitle: payload.windowTitle,
            }).catch((err) => {
              const msg = String(err?.message || err || 'wgc_start_exception');
              log?.(`[wallpaper] live-wgc startLiveBridge threw for ${idStr}: ${msg}`);
              return { ok: false, code: 'wgc_start_exception', error: msg };
            });
            if (liveRes?.ok) {
              setLiveSlotState(slotKey, { ...liveRes, workshopId: idStr });
              const liveScene = toPublicLiveScene(liveSceneState);
              const saved = await savePatchUnlocked({
                enabled: payload.autoEnable !== false ? true : config.enabled,
                slots: {
                  [slotKey]: {
                    mediaType: 'live-scene',
                    source: { kind: 'steam', steamId: idStr, path: info.preview?.realPath || '', mediaType: 'scene', sceneId: idStr, bakedScene: false, scenePendingBake: false },
                  },
                },
              }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey, keepLiveScene: true });
              if (!saved?.ok) { await stopLiveSceneIfActive({ closeWeWindow: true }); return saved; }
              return { ...saved, ...common, bakedScene: false, needsBake: false, engineMode: 'live-wgc', liveScene, previewPath: info.preview?.realPath || '' };
            }
            log?.(`[wallpaper] live-wgc fallback to baked-loop for ${idStr}: code=${liveRes?.code || 'unknown'} error=${liveRes?.error || 'unknown'}`);
          }
        }
        if (isTargetSlotActive || liveSceneState?.slot === slotKey) {
          await stopLiveSceneIfActive({ closeWeWindow: true, standby: false, reason: 'select-other' });
        }
        if (cacheHit) {
          const saved = await savePatchUnlocked(bakedSlotPatch(slotKey, idStr, cacheHit.realPath, payload.autoEnable !== false), { rotateOnPathChange: true, activeTheme: hostTheme || slotKey });
          return { ...saved, ...common, bakedScene: true, needsBake: false, cached: true, bakedPath: cacheHit.realPath };
        }
        if (info.preview?.realPath) {
          const saved = await savePatchUnlocked({
            enabled: payload.autoEnable !== false ? true : config.enabled,
            slots: { [slotKey]: { mediaType: 'scene', source: { kind: 'steam', steamId: idStr, path: info.preview.realPath, mediaType: 'scene', sceneId: idStr, scenePendingBake: true, bakedScene: false } } },
          }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey });
          return { ...saved, ...common, needsBake: true, bakedScene: false, scenePendingBake: true };
        }
        return { ok: true, ...common, needsBake: true, bakedScene: false, scenePendingBake: true, config: getConfigSync(slotKey) };
      }
      if (isTargetSlotActive || liveSceneState?.slot === slotKey) {
        await stopLiveSceneIfActive({ closeWeWindow: true, standby: false, reason: 'select-other' });
      }
      const chosen = info.type === 'video' && info.video ? info.video : (info.preview || null);
      const coverOnly = !(info.type === 'video' && info.video) && Boolean(info.preview);
      if (!chosen?.realPath) return failCfg('steam-item-unplayable', 'Selected Steam workshop item has no playable video or preview image');
      const saved = await savePatchUnlocked({
        enabled: payload.autoEnable !== false ? true : config.enabled,
        slots: { [slotKey]: { source: { kind: 'steam', steamId: idStr, path: chosen.realPath, ...(coverOnly ? { coverOnly: true } : {}) } } },
      }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey });
      return { ...saved, steamId: idStr, slot: slotKey, coverOnly };
    });
  }

  function toggleFavorite(payload = {}) {
    return enqueueWrite(() => {
      const key = String(payload.key || payload.id || '').trim();
      if (!key || key.length > 128 || CONTROL_CHAR_RE.test(key)) return failCfg('invalid-favorite-key', 'Invalid favorite key');
      const nextCfg = sanitizeStoredConfig(config), list = [...(nextCfg.library?.favorites || [])], idx = list.indexOf(key), fav = idx < 0;
      if (fav) list.unshift(key); else list.splice(idx, 1);
      nextCfg.library.favorites = list.slice(0, MAX_FAVORITE_ITEMS);
      const wErr = writeOrFail(nextCfg); if (wErr) return wErr;
      config = nextCfg;
      return { ok: true, key, favorited: fav, favorites: [...config.library.favorites], config: getConfigSync() };
    });
  }

  function removeRecent(payload = {}) {
    return enqueueWrite(() => {
      const id = String(payload.id || '').trim();
      if (!RECENT_ID_RE.test(id)) return failCfg('invalid-recent-id', 'Invalid recent media ID');
      const nextCfg = sanitizeStoredConfig(config), before = nextCfg.library.recent.length;
      nextCfg.library.recent = nextCfg.library.recent.filter((r) => r.id !== id);
      const wErr = writeOrFail(nextCfg); if (wErr) return wErr;
      config = nextCfg;
      return { ok: true, id, removed: config.library.recent.length < before, recent: config.library.recent.map((r) => ({ ...r })), config: getConfigSync() };
    });
  }

  function selectRecent(payload = {}, hookTheme = '') {
    return enqueueWrite(() => {
      const id = String(payload.id || '').trim();
      if (!RECENT_ID_RE.test(id)) return failCfg('invalid-recent-id', 'Invalid recent media ID');
      const ent = (config.library?.recent || []).find((r) => r.id === id);
      if (!ent?.path) return failCfg('recent-not-found', 'Recent media entry not found');
      const slotKey = targetSlotOf(payload), hostTheme = resolveHostTheme(payload, hookTheme);
      return savePatchUnlocked({ slot: slotKey, mediaPath: ent.path, enabled: payload.autoEnable !== false ? true : config.enabled }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey });
    });
  }

  // 以下保留 async function getMediaBlob 且不引入任何同步读盘
  async function getMediaBlob(payload = {}) {
    if (disposed) return disposedErr();
    const reqSlot = hasOwn(payload, 'slot') ? normalizeSlotName(payload.slot) : '';
    const slotTarget = reqSlot ? ((config.syncLightDarkSlot && reqSlot === 'light' ? config.slots?.dark?.source?.path : config.slots?.[reqSlot]?.source?.path) || '') : config.mediaPath;
    if (typeof payload?.mediaPath === 'string' && payload.mediaPath.trim() && slotTarget) {
      const a = path.resolve(payload.mediaPath.trim()), b = path.resolve(slotTarget);
      if (a !== b) {
        let same = false;
        try { same = realpathNativeCleanSync(a) === realpathNativeCleanSync(b); } catch {}
        if (!same) return fail('media-path-mismatch', 'Requested blob path does not match active wallpaper');
      }
    }
    if (!slotTarget) return fail('no-media-configured', 'No wallpaper media configured');
    const chk = validateWallpaperMediaPath(slotTarget, validateOpts);
    if (!chk.ok) return fail(chk.code, chk.error);
    if (chk.mediaType !== 'image') return fail('blob-image-only', 'Blob fallback only supports static images <= 8 MB; use local HTTP stream for video');
    if (chk.size > MAX_BLOB_FALLBACK_BYTES) return fail('blob-size-limit-exceeded', `Image exceeds ${MAX_BLOB_FALLBACK_BYTES} bytes Blob fallback limit`, { maxBytes: MAX_BLOB_FALLBACK_BYTES, size: chk.size });
    const reqRev = streamCtrl.getRev(), reqKey = `${reqRev}:${chk.realPath}`;
    if (blobInFlight?.key === reqKey) return blobInFlight.promise;
    const prev = blobInFlight ? blobInFlight.promise : null;
    const entry = { key: reqKey, rev: reqRev, promise: null };
    entry.promise = (async () => {
      if (prev) { try { await prev; } catch {} }
      return disposed ? disposedErr() : readBlobFileAsync(chk, reqRev, fsPromisesImpl, validateOpts);
    })().finally(() => { if (blobInFlight === entry) blobInFlight = null; });
    blobInFlight = entry;
    return entry.promise;
  }

  function clearMedia(input) {
    return enqueueWrite(async () => {
      const nextCfg = sanitizeStoredConfig(config);
      if (hasOwn(input, 'slot')) {
        const k = normalizeSlotName(input.slot);
        nextCfg.slots[k].source = builtinSrc(k);
        delete nextCfg.slots[k].mediaType;
        if (input.disable === true) nextCfg.enabled = false;
      } else {
        nextCfg.enabled = false; nextCfg.mediaPath = ''; nextCfg.path = ''; nextCfg.mediaType = '';
        nextCfg.slots.dark.source = builtinSrc('dark'); nextCfg.slots.light.source = builtinSrc('light');
        delete nextCfg.slots.dark.mediaType; delete nextCfg.slots.light.mediaType;
      }
      refreshSlotMedia(nextCfg);
      const wErr = writeOrFail(nextCfg);
      if (wErr) { refreshSlotMedia(config); return wErr; }
      config = nextCfg;
      const clearedEff = hasOwn(input, 'slot') ? (nextCfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(input.slot)) : '';
      if (!hasOwn(input, 'slot') || input.disable === true || !liveSceneState || liveSceneState.slot === clearedEff) {
        await stopLiveSceneIfActive({ closeWeWindow: true, standby: false, reason: 'clear-media' });
      }
      await syncStream(true);
      return { ok: true, config: getConfigSync(), steam: getSteamSummary(), serverRunning: streamCtrl.isRunning() };
    });
  }

  function resetMediaPreset(payload = {}, activeTheme = 'dark') {
    return enqueueWrite(() => {
      const nextCfg = sanitizeStoredConfig(config);
      const reqSlot = hasOwn(payload, 'slot') ? normalizeSlotName(payload.slot) : (nextCfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(activeTheme));
      const effSlot = nextCfg.syncLightDarkSlot ? 'dark' : reqSlot;
      const rawKey = typeof payload.mediaKey === 'string' ? payload.mediaKey.trim() : '';
      let tKey = rawKey;
      if (rawKey) { if (!isValidMediaPresetKey(rawKey)) return failCfg('invalid-media-key', 'Invalid wallpaper mediaKey', reqSlot); }
      else tKey = resolveCanonKey(nextCfg.slots[effSlot], nextCfg, effSlot);
      const purge = tKey ? [tKey] : [], matched = [];
      for (const k of SLOTS) { const c = getSlotMediaRecipeKeys(nextCfg.slots[k], nextCfg, k); if (tKey && keyMatches(tKey, c)) { matched.push(k); purge.push(...c); } }
      const delP = deleteMediaPreset(nextCfg.mediaPresets, purge);
      nextCfg.mediaPresets = delP.mediaPresets;
      let delR = false;
      if (isPlainObject(nextCfg.mediaRecipes)) {
        for (const rk of Object.keys(nextCfg.mediaRecipes)) if (hasOwn(nextCfg.mediaRecipes, rk) && keyMatches(rk, purge)) { delete nextCfg.mediaRecipes[rk]; delR = true; }
      }
      for (const k of matched) {
        const def = getSmartDefaultPreset(k);
        applyPresetToSlotAndConfig(nextCfg.slots[k], nextCfg, def, k, {}, k === effSlot);
        if (nextCfg.slots[k].advanced) Object.assign(nextCfg.slots[k].advanced, { focalMode: 'auto', depthSandwich: 'auto', selectedSwatchIndex: 0 });
        if (k === effSlot) { nextCfg.opacity = clampNumber(def.exposure, 0.05, 0.85, nextCfg.opacity, 2); nextCfg.blurPx = def.blurPx; nextCfg.fit = def.fit; }
      }
      const wErr = writeOrFail(nextCfg, reqSlot); if (wErr) return wErr;
      config = nextCfg;
      const snap = getConfigSync(reqSlot);
      return { ok: true, mediaKey: tKey, slot: reqSlot, removed: Boolean(delP.removed || delR), ...slotFields(snap), config: snap };
    });
  }

  async function handleRpc(action, payload = {}, hooks = {}) {
    if (disposed) return disposedErr();
    const act = String(action || '').trim(), input = isPlainObject(payload) ? payload : {}, sh = isPlainObject(hooks) ? hooks : {};
    weSceneRpc.noteViewport(input);
    const hTheme = typeof sh.getActiveTheme === 'function' ? sh.getActiveTheme() : '';
    const withT = () => (hTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hTheme } : input);

    if (act === 'get-config' || act === 'get-state') {
      await _writeQueue;
      if (config.enabled) refreshSlotMedia(config);
      const effTheme = hTheme || (typeof input.activeTheme === 'string' && input.activeTheme.trim() ? input.activeTheme.trim() : '') || (typeof opts.getActiveTheme === 'function' ? opts.getActiveTheme() : '') || 'dark';
      await reconcileActiveLiveScene(act, { activeTheme: effTheme });
      await syncStream(false);
      return getStateSync(effTheme);
    }
    if (act === 'save-config' || act === 'set-config') return savePatch(input, { activeTheme: hTheme });
    if (act === 'reset-media-preset') return resetMediaPreset(input, hTheme || 'dark');
    if (act === 'pick-media') return pickMediaNative(withT(), hTheme);
    if (act === 'clear-media') return clearMedia(input);
    if (act === 'get-media-blob') return getMediaBlob(input);
    if (act === 'detect-steam') return detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride });
    if (act === 'authorize-steam') return authorizeSteamRoot(hasOwn(input, 'path') ? input.path : (hasOwn(input, 'authorizedRoot') ? input.authorizedRoot : ''));
    if (act === 'scan-steam') return scanSteamLibrary();
    if (act === 'select-steam') return selectSteamItem(withT(), hTheme);
    if (act === 'toggle-favorite') return toggleFavorite(input);
    if (act === 'remove-recent') return removeRecent(input);
    if (act === 'select-recent') return selectRecent(withT(), hTheme);
    if (act === 'dispatch-ui') return typeof sh.dispatchUi === 'function' ? sh.dispatchUi(input) : { ok: true, dispatched: false, command: String(input.command || '') };
    if (act === 'request-runtime-bundle') return typeof sh.deliverRuntimeBundle === 'function' ? sh.deliverRuntimeBundle(input) : { ok: true, delivered: false };
    if (act === 'request-hud-bundle') return typeof sh.deliverHudBundle === 'function' ? sh.deliverHudBundle(input) : { ok: true, delivered: false };
    if (act === 'request-scene-bundle') return { ok: false, delivered: false, reason: 'scene-engine-removed' };
    if (act.startsWith('we-scene-')) {
      const sceneRes = await weSceneRpc.handleAction(act, input, sh, opts);
      if (sceneRes !== null) return sceneRes;
    }
    if (act === 'status') {
      const snap = getConfigSync(hTheme || 'dark');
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

  function dispose() {
    disposed = true; slotMedia.dark = null; slotMedia.light = null; activeMedia = null; liveSceneState = null;
    pickInFlight = null; blobInFlight = null; weSceneRpc.invalidatePendingSceneOps(); steamCache = createEmptySteamCache();
    killPicker();
    try { weBridge.cancelRender?.().catch?.(() => {}); } catch {}
    const pWgc = Promise.resolve().then(() => wgcRunner?.dispose?.()).catch(() => {});
    const pSrv = Promise.resolve().then(() => streamCtrl.stopServerSync()).catch(() => {});
    return Promise.all([pWgc, pSrv]).then(() => undefined);
  }

  return {
    handleRpc, handleAction: handleRpc, getConfigSync, getStateSync, getSlotMediaUrl: streamCtrl.getSlotMediaUrl,
    isEnabledSync, authorizeSteamRoot, scanSteamLibrary, weBridge, wgcRunner, reconcileActiveLiveScene, cleanupSceneDlc, dispose,
    detectSteamLibraries: () => detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride }),
    serveSteamThumb: streamCtrl.serveSteamThumb, serveSteamVideo: streamCtrl.serveSteamVideo, serveRecentMedia: streamCtrl.serveRecentMedia,
  };
}
