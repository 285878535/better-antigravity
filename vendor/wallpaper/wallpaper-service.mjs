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
import { buildWeApplyPropertiesPayload, normalizePropertyValues, parseWeProjectProperties } from '../../src/daemon/wallpaper-we-properties.mjs';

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
  const baseDir = typeof opts.baseDir === 'string' && opts.baseDir.trim() ? path.resolve(opts.baseDir.trim()) : DEF_SIDE();
  const dlcDir = typeof opts.dlcDir === 'string' && opts.dlcDir.trim() ? path.resolve(opts.dlcDir.trim()) : path.join(baseDir, 'dlc');
  const renderedCacheDir = path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache');
  const platform = opts.platform || process.platform;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const fsPromisesImpl = opts.fsPromises || fs.promises;
  const validateOpts = {
    ...(opts.extraBlockedDirs ? { extraBlockedDirs: opts.extraBlockedDirs } : {}),
    ...(Number.isFinite(Number(opts.maxImageBytes)) && Number(opts.maxImageBytes) > 0 ? { maxImageBytes: Number(opts.maxImageBytes) } : {}),
    ...(Number.isFinite(Number(opts.maxVideoBytes)) && Number(opts.maxVideoBytes) > 0 ? { maxVideoBytes: Number(opts.maxVideoBytes) } : {}),
  };

  const isDlcReady = () => { try { return fs.existsSync(path.join(dlcDir, 'wallpaper-scene-engine', 'manifest.json')); } catch { return false; } };
  const inCacheDir = (raw) => {
    if (typeof raw !== 'string' || !raw.trim() || path.extname(raw.trim()).toLowerCase() !== '.mp4') return false;
    try { return isStrictlyWithinDir(path.resolve(raw.trim()), path.resolve(renderedCacheDir)); } catch { return false; }
  };

  const weBridge = opts.weBridge || createWeBridgeService({
    baseDir, dlcDir, platform, execFileImpl,
    ...(opts.spawnImpl ? { spawnImpl: opts.spawnImpl } : {}),
    ...(opts.env ? { env: opts.env } : {}),
    ...(opts.ffmpegExe ? { ffmpegExe: opts.ffmpegExe } : {}),
    ...(typeof opts.warmupMs === 'number' ? { warmupMs: opts.warmupMs } : {}),
    ...(typeof opts.detectEnvironmentImpl === 'function' ? { detectEnvironmentImpl: opts.detectEnvironmentImpl } : {}),
  });

  let config = readConfigFileSync(configPath);
  const slotMedia = { dark: null, light: null };
  let activeMedia = null, mediaError = '', pickInFlight = null, activePicker = null, blobInFlight = null, disposed = false;
  let steamCache = createEmptySteamCache();
  const pendingApply = new Map();
  let _writeQueue = Promise.resolve();

  const fail = (code, error, extra) => ({ ok: false, code, error, ...extra });
  const failCfg = (code, error, slot, extra) => fail(code, error, { config: getConfigSync(slot), ...extra });
  const disposedErr = () => fail('service-disposed', 'Wallpaper service is disposed');
  const builtinSrc = (k) => ({ kind: 'builtin', builtinId: k === 'light' ? DEFAULT_LIGHT_SLOT.source.builtinId : DEFAULT_DARK_SLOT.source.builtinId, path: '', steamId: '' });
  const targetSlotOf = (p, fb = 'dark') => (hasOwn(p, 'slot') ? normalizeSlotName(p.slot) : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(p?.activeTheme || fb)));
  const widOf = (p) => String(p?.workshopId || p?.steamId || p?.id || '').trim();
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
      if (src.mediaType === 'scene') {
        let pv = null;
        if (src.path) { const d = validateWallpaperMediaPath(src.path, iOpts); if (d.ok && d.mediaType === 'image') pv = d; }
        if (!pv) { const res = resolveAuthorizedSteamItem(steamCache, authRoot, src.steamId, validateOpts); if (res.ok && res.internal?.preview?.realPath) pv = res.internal.preview; }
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
    const metaOf = (s) => {
      const m = getEffMedia(s), c = streamCtrl.getSlotCompanionUrls(s), sc = config.syncLightDarkSlot && s === 'light' ? config.slots?.dark : config.slots?.[s];
      return !m ? null : {
        mediaType: m.mediaType, mimeType: m.mimeType, size: m.size,
        companionFgUrl: c.companionFgUrl, companionDepthUrl: c.companionDepthUrl,
        ...(m.isBakedSceneVideo || sc?.source?.bakedScene ? { isBakedSceneVideo: true, bakedScene: true } : {}),
        ...(m.scenePendingBake || sc?.source?.scenePendingBake ? { scenePendingBake: true } : {}),
      };
    };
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
      mediaType: activeMedia ? activeMedia.mediaType : config.mediaType || '',
      mediaUrl: streamCtrl.buildMediaUrl(), opacity: config.opacity, blurPx: config.blurPx,
      dimOverlay: config.dimOverlay, convOverlay: config.convOverlay ?? null, fit: config.fit,
      slotMediaUrls: { dark: streamCtrl.getSlotMediaUrl('dark'), light: streamCtrl.getSlotMediaUrl('light') },
      slotMediaMeta: { dark: metaOf('dark'), light: metaOf('light') },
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

  const isEnabledSync = () => !disposed && Boolean(config.enabled) && (hasExtMedia() || config.slots?.dark?.source?.kind === 'builtin' || config.slots?.light?.source?.kind === 'builtin');

  async function savePatchUnlocked(patch, { rotateOnPathChange = true, activeTheme = '' } = {}) {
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
      } else {
        const chk = validateWallpaperMediaPath(rawPath, validateOpts);
        if (!chk.ok) { if (nextCfg.enabled) return failCfg(chk.code, chk.error); }
        else {
          nextCfg.slots[targetSlot].source = { kind: 'local', builtinId: nextCfg.slots[targetSlot].source.builtinId || builtinSrc(targetSlot).builtinId, path: chk.realPath, steamId: '' };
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

    const pathChanged = (nextCfg.slots.dark.source.path || '') !== prevDark || (nextCfg.slots.light.source.path || '') !== prevLight;
    config = nextCfg; slotMedia.dark = nextMedia.dark; slotMedia.light = nextMedia.light;
    activeMedia = nextActive; mediaError = nextCfg.enabled ? nextErr : '';
    await syncStream(rotateOnPathChange && pathChanged);

    const snap = getConfigSync(hasOwn(src, 'slot') ? targetSlot : resolvedTheme);
    return {
      ok: true, config: snap, ...slotFields(snap), steam: getSteamSummary(), diagnostics: getDiagnostics(),
      serverRunning: streamCtrl.isRunning(), ...(Object.keys(warnings).length > 0 ? { warnings } : {}),
    };
  }

  const savePatch = (patch, sOpts) => enqueueWrite(() => savePatchUnlocked(patch, sOpts));

  function finalizePickedPath(pickedRaw, payload = {}) {
    return enqueueWrite(async () => {
      if (disposed) return disposedErr();
      const chk = validateWallpaperMediaPath(pickedRaw, validateOpts);
      if (!chk.ok) return failCfg(chk.code, chk.error);
      if (payload?.apply === false) return { ok: true, canceled: false, path: chk.realPath, mediaType: chk.mediaType, mimeType: chk.mimeType, config: getConfigSync() };
      const slotKey = targetSlotOf(payload);
      const saved = await savePatchUnlocked({ slot: slotKey, mediaPath: chk.realPath, enabled: payload?.autoEnable !== false ? true : config.enabled }, { rotateOnPathChange: true, activeTheme: slotKey });
      return { ...saved, canceled: false, path: chk.realPath, mediaType: chk.mediaType, mimeType: chk.mimeType };
    });
  }

  async function runPickMediaNative(payload = {}) {
    if (disposed) return disposedErr();
    const manual = () => failCfg('manual-input-required', 'manual-input-required', undefined, { manualRequired: true });
    if (typeof opts.pickMediaImpl === 'function') {
      const c = await opts.pickMediaImpl(payload);
      if (disposed) return disposedErr();
      if (!c || c.canceled) return { ok: true, canceled: true, config: getConfigSync() };
      return c.manualRequired ? manual() : finalizePickedPath(c.path, payload);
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
    return disposed ? disposedErr() : (picked ? finalizePickedPath(picked, payload) : { ok: true, canceled: true, config: getConfigSync() });
  }

  function pickMediaNative(payload = {}) {
    if (disposed) return Promise.resolve(disposedErr());
    if (pickInFlight) return pickInFlight;
    const p = runPickMediaNative(payload).finally(() => { if (pickInFlight === p) pickInFlight = null; });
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
        for (const k of SLOTS) if (nextCfg.slots[k].source.kind === 'steam') { nextCfg.slots[k].source = builtinSrc(k); slotMedia[k] = null; }
        const wErr = writeOrFail(nextCfg); if (wErr) return wErr;
        config = nextCfg; refreshSlotMedia(config); steamCache = createEmptySteamCache();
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

  function resolveSteamSceneItem(workshopId) {
    const idStr = String(workshopId || '').trim();
    if (!WORKSHOP_ID_RE.test(idStr)) return fail('invalid-workshop-id', 'Invalid Steam workshop ID');
    const authRoot = config.steam?.authorizedRoot || '';
    if (!authRoot) return fail('steam-not-authorized', 'Steam workshop library is not authorized');
    let res = resolveAuthorizedSteamItem(steamCache, authRoot, idStr, validateOpts);
    if (!res.ok && (steamCache.scannedAt <= 0 || steamCache.root !== authRoot)) {
      scanSteamLibrary();
      res = resolveAuthorizedSteamItem(steamCache, authRoot, idStr, validateOpts);
    }
    if (!res.ok) return fail(res.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found', res.error || 'Steam workshop item not available');
    return { ok: true, id: idStr, info: res.internal, itemRealDir: res.itemRealDir };
  }

  function prepareSceneProps(idStr, projectJsonPath, { lang = 'zh-CN', incoming = null, reset = false, save = false } = {}) {
    const parsed = projectJsonPath ? parseWeProjectProperties(projectJsonPath, { lang }) : { title: '', wallpaperType: 'scene', lang, properties: [], byKey: {}, defaults: {}, warnings: [] };
    const bp = weBridge.getSceneProperties(idStr, projectJsonPath);
    const saved = isPlainObject(bp?.saved) ? bp.saved : {};
    const merged = reset ? { ...parsed.defaults } : (incoming ? { ...saved, ...incoming } : saved);
    const values = parsed.properties.length > 0 ? normalizePropertyValues(parsed, merged) : { ...merged };
    if (save) weBridge.saveSceneProperties(idStr, values);
    const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, values) : { ...values };
    const propsHash = weBridge.computePropertiesHash(wePayload);
    const savedHash = weBridge.computePropertiesHash(saved);
    const checkHash = (h) => {
      const c = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${idStr}_${h}.mp4`), renderedCacheDir, validateOpts);
      return c.ok ? { ...c, propsHash: h } : null;
    };
    const cacheHit = checkHash(propsHash) || (!incoming && !reset && savedHash !== propsHash ? checkHash(savedHash) : null);
    return { parsed, saved, values, wePayload, propsHash: cacheHit ? cacheHit.propsHash : propsHash, cacheHit };
  }

  function bakedSlotPatch(slotKey, steamId, realPath, autoEnable) {
    return {
      enabled: autoEnable ? true : config.enabled,
      slots: { [slotKey]: { mediaType: 'video', source: { kind: 'steam', steamId, path: realPath, bakedScene: true, scenePendingBake: false } } },
    };
  }

  function applyBakedSceneToSlot({ workshopId = '', bakedPath = '', slot, activeTheme = 'dark', autoEnable = true } = {}) {
    const idStr = String(workshopId || '').trim();
    const slotKey = slot !== undefined && slot !== null && String(slot).trim() !== '' ? normalizeSlotName(slot) : (config.syncLightDarkSlot ? 'dark' : normalizeSlotName(activeTheme || 'dark'));
    const chk = validateBakedSceneVideoPath(bakedPath, renderedCacheDir, validateOpts);
    if (!chk.ok) return Promise.resolve(failCfg(chk.code, chk.error, slotKey));
    const inferred = WORKSHOP_ID_RE.test(idStr) ? idStr : ((/^(\d{1,20})_[a-f0-9]{12}\.mp4$/i.exec(path.basename(chk.realPath)) || [])[1] || '');
    return savePatch(bakedSlotPatch(slotKey, inferred, chk.realPath, autoEnable), { rotateOnPathChange: true, activeTheme: slotKey })
      .then((saved) => ({ ...saved, steamId: inferred, slot: slotKey, bakedScene: true, bakedPath: chk.realPath }));
  }

  function selectSteamItem(payload = {}) {
    return enqueueWrite(async () => {
      const idStr = widOf(payload), slotKey = targetSlotOf(payload);
      const res = resolveAuthorizedSteamItem(steamCache, config.steam?.authorizedRoot || '', idStr, validateOpts);
      if (!res.ok) return failCfg(res.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found', res.error || 'Steam workshop item not available');
      const info = res.internal;
      if (info.type === 'web') return failCfg('steam-web-unsupported', 'Web wallpapers are disabled for security');
      if (info.type === 'scene') {
        if (!isDlcReady()) return failCfg('scene-dlc-required', 'Wallpaper Scene Engine DLC is required', undefined, { requiresSceneDlc: true, steamId: idStr, title: info.title });
        const { propsHash, cacheHit } = prepareSceneProps(idStr, info.projectJsonPath, { lang: payload.lang || 'zh-CN' });
        const common = { steamId: idStr, slot: slotKey, sceneSelected: true, propsHash, hasProperties: Boolean(info.hasProperties) };
        if (cacheHit) {
          const saved = await savePatchUnlocked(bakedSlotPatch(slotKey, idStr, cacheHit.realPath, payload.autoEnable !== false), { rotateOnPathChange: true, activeTheme: slotKey });
          return { ...saved, ...common, bakedScene: true, needsBake: false, cached: true, bakedPath: cacheHit.realPath };
        }
        if (info.preview?.realPath) {
          const saved = await savePatchUnlocked({
            enabled: payload.autoEnable !== false ? true : config.enabled,
            slots: { [slotKey]: { mediaType: 'scene', source: { kind: 'steam', steamId: idStr, path: info.preview.realPath, mediaType: 'scene', sceneId: idStr, scenePendingBake: true, bakedScene: false } } },
          }, { rotateOnPathChange: true, activeTheme: slotKey });
          return { ...saved, ...common, needsBake: true, bakedScene: false, scenePendingBake: true };
        }
        return { ok: true, ...common, needsBake: true, bakedScene: false, scenePendingBake: true, config: getConfigSync(slotKey) };
      }
      const chosen = info.type === 'video' && info.video ? info.video : (info.preview || null);
      const coverOnly = !(info.type === 'video' && info.video) && Boolean(info.preview);
      if (!chosen?.realPath) return failCfg('steam-item-unplayable', 'Selected Steam workshop item has no playable video or preview image');
      const saved = await savePatchUnlocked({
        enabled: payload.autoEnable !== false ? true : config.enabled,
        slots: { [slotKey]: { source: { kind: 'steam', steamId: idStr, path: chosen.realPath, ...(coverOnly ? { coverOnly: true } : {}) } } },
      }, { rotateOnPathChange: true, activeTheme: slotKey });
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

  function selectRecent(payload = {}) {
    return enqueueWrite(() => {
      const id = String(payload.id || '').trim();
      if (!RECENT_ID_RE.test(id)) return failCfg('invalid-recent-id', 'Invalid recent media ID');
      const ent = (config.library?.recent || []).find((r) => r.id === id);
      if (!ent?.path) return failCfg('recent-not-found', 'Recent media entry not found');
      const slotKey = targetSlotOf(payload);
      return savePatchUnlocked({ slot: slotKey, mediaPath: ent.path, enabled: payload.autoEnable !== false ? true : config.enabled }, { rotateOnPathChange: true, activeTheme: slotKey });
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
        if (input.disable === true) nextCfg.enabled = false;
      } else {
        nextCfg.enabled = false; nextCfg.mediaPath = ''; nextCfg.path = ''; nextCfg.mediaType = '';
        nextCfg.slots.dark.source = builtinSrc('dark'); nextCfg.slots.light.source = builtinSrc('light');
      }
      refreshSlotMedia(nextCfg);
      const wErr = writeOrFail(nextCfg);
      if (wErr) { refreshSlotMedia(config); return wErr; }
      config = nextCfg;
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
    const hTheme = typeof sh.getActiveTheme === 'function' ? sh.getActiveTheme() : '';
    const withT = () => (hTheme && !hasOwn(input, 'slot') ? { ...input, activeTheme: hTheme } : input);

    if (act === 'get-config' || act === 'get-state') {
      await _writeQueue;
      if (config.enabled) refreshSlotMedia(config);
      await syncStream(false);
      return getStateSync(hTheme || 'dark');
    }
    if (act === 'save-config' || act === 'set-config') return savePatch(input, { activeTheme: hTheme });
    if (act === 'reset-media-preset') return resetMediaPreset(input, hTheme || 'dark');
    if (act === 'pick-media') return pickMediaNative(withT());
    if (act === 'clear-media') return clearMedia(input);
    if (act === 'get-media-blob') return getMediaBlob(input);
    if (act === 'detect-steam') return detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride });
    if (act === 'authorize-steam') return authorizeSteamRoot(hasOwn(input, 'path') ? input.path : (hasOwn(input, 'authorizedRoot') ? input.authorizedRoot : ''));
    if (act === 'scan-steam') return scanSteamLibrary();
    if (act === 'select-steam') return selectSteamItem(withT());
    if (act === 'toggle-favorite') return toggleFavorite(input);
    if (act === 'remove-recent') return removeRecent(input);
    if (act === 'select-recent') return selectRecent(withT());
    if (act === 'dispatch-ui') return typeof sh.dispatchUi === 'function' ? sh.dispatchUi(input) : { ok: true, dispatched: false, command: String(input.command || '') };
    if (act === 'request-runtime-bundle') return typeof sh.deliverRuntimeBundle === 'function' ? sh.deliverRuntimeBundle(input) : { ok: true, delivered: false };
    if (act === 'request-hud-bundle') return typeof sh.deliverHudBundle === 'function' ? sh.deliverHudBundle(input) : { ok: true, delivered: false };
    if (act === 'request-scene-bundle') return { ok: false, delivered: false, reason: 'scene-engine-removed' };
    if (act === 'we-scene-env') {
      const envInfo = await weBridge.detectEnvironment(Boolean(input.force));
      return { ...envInfo, ok: envInfo?.ok !== false, dlcInstalled: isDlcReady(), renderedCacheDir };
    }
    if (act === 'we-scene-props-get') {
      const item = resolveSteamSceneItem(widOf(input));
      if (!item.ok) return fail(item.code, item.error, { dlcInstalled: isDlcReady() });
      const { parsed, saved, values, propsHash, cacheHit } = prepareSceneProps(item.id, item.info.projectJsonPath, { lang: input.lang || 'zh-CN' });
      return {
        ok: true, workshopId: item.id, steamId: item.id, title: parsed.title || item.info.title || '',
        schema: parsed.properties, properties: parsed.properties, defaults: parsed.defaults, saved, values, propsHash,
        cached: Boolean(cacheHit), bakedPath: cacheHit ? cacheHit.realPath : null, dlcInstalled: isDlcReady(), warnings: parsed.warnings,
      };
    }
    if (act === 'we-scene-props-set') {
      const item = resolveSteamSceneItem(widOf(input));
      if (!item.ok) return fail(item.code, item.error);
      const inc = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : {});
      const { values, wePayload, propsHash, cacheHit } = prepareSceneProps(item.id, item.info.projectJsonPath, { lang: input.lang || 'zh-CN', incoming: inc, reset: input.reset === true, save: true });
      const dlcInstalled = isDlcReady();
      const livePreviewResult = input.livePreview === true && dlcInstalled
        ? await weBridge.applyPropertiesDebounced(item.id, wePayload, { delayMs: input.delayMs ?? 100, persist: false, windowTitle: input.windowTitle }) : null;
      return {
        ok: true, workshopId: item.id, steamId: item.id, values, properties: values, propsHash,
        cached: Boolean(cacheHit), bakedPath: cacheHit ? cacheHit.realPath : null, dlcInstalled,
        livePreviewApplied: Boolean(livePreviewResult?.ok), ...(livePreviewResult ? { livePreviewResult } : {}),
      };
    }
    if (act === 'we-scene-render') {
      const slotKey = targetSlotOf(input, hTheme || 'dark');
      if (!isDlcReady()) return failCfg('scene-dlc-required', 'Wallpaper Scene Engine DLC is required', slotKey, { requiresSceneDlc: true });
      const item = resolveSteamSceneItem(widOf(input));
      if (!item.ok) return failCfg(item.code, item.error, slotKey);
      if (item.info.type !== 'scene') return failCfg('steam-item-not-scene', 'Selected Steam workshop item is not a scene', slotKey);
      const inc = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : null);
      const { wePayload } = prepareSceneProps(item.id, item.info.projectJsonPath, { lang: input.lang || 'zh-CN', incoming: inc, save: Boolean(inc) });
      const r = await weBridge.startSceneRender({
        workshopId: item.id, projectJsonPath: item.info.projectJsonPath, properties: wePayload,
        width: input.width, height: input.height, fps: input.fps, durationSec: input.durationSec,
        captureMode: input.captureMode, force: Boolean(input.force), windowTitle: input.windowTitle,
      });
      if (!r?.ok) return { ...(r || { ok: false, error: 'scene-render-failed' }), steamId: item.id, slot: slotKey, config: getConfigSync(slotKey) };
      const applyArgs = (bp) => ({ workshopId: item.id, bakedPath: bp, slot: slotKey, activeTheme: hTheme || slotKey, autoEnable: input.autoEnable !== false });
      const notify = (cfg) => { const fn = typeof sh.onConfigChanged === 'function' ? sh.onConfigChanged : opts.onConfigChanged; return cfg && typeof fn === 'function' ? Promise.resolve(fn(cfg)).catch(() => {}) : Promise.resolve(); };
      if (r.cached && r.status === 'completed' && r.outputPath) {
        const ap = await applyBakedSceneToSlot(applyArgs(r.outputPath));
        if (ap.ok && ap.config && typeof sh.onConfigChanged !== 'function' && typeof opts.onConfigChanged === 'function') await notify(ap.config);
        return { ...r, ...ap, ok: Boolean(ap.ok), applied: Boolean(ap.ok), steamId: item.id, slot: slotKey, bakedPath: r.outputPath, propsHash: r.propsHash, config: ap.config || getConfigSync(slotKey) };
      }
      if (r.jobId) {
        const p = weBridge.waitForRender(r.jobId).then(async (done) => {
          if (disposed || !done || done.status !== 'completed' || !done.outputPath) return null;
          const ap = await applyBakedSceneToSlot(applyArgs(done.outputPath));
          if (ap?.ok && ap.config) await notify(ap.config);
          return ap;
        }).catch(() => null).finally(() => { if (pendingApply.get(r.jobId) === p) pendingApply.delete(r.jobId); });
        pendingApply.set(r.jobId, p);
      }
      return { ...r, steamId: item.id, slot: slotKey, applied: false, config: getConfigSync(slotKey) };
    }
    if (act === 'we-scene-render-status') {
      const st = weBridge.getRenderStatus(input.jobId);
      if (st?.jobId && st.status === 'completed' && pendingApply.has(st.jobId)) await pendingApply.get(st.jobId).catch(() => null);
      return { ...st, config: getConfigSync(hTheme || 'dark') };
    }
    if (act === 'we-scene-apply-baked') {
      const idStr = widOf(input), slotKey = targetSlotOf(input, hTheme || 'dark');
      let bakedPath = String(input.bakedPath || input.outputPath || input.path || '').trim();
      if (!bakedPath && WORKSHOP_ID_RE.test(idStr)) {
        const h = typeof input.propsHash === 'string' && /^[a-f0-9]{12}$/i.test(input.propsHash.trim()) ? input.propsHash.trim() : '';
        if (h) bakedPath = path.join(renderedCacheDir, `${idStr}_${h}.mp4`);
        else { const it = resolveSteamSceneItem(idStr); const { cacheHit } = prepareSceneProps(idStr, it.ok ? it.info.projectJsonPath : '', { lang: input.lang || 'zh-CN' }); if (cacheHit) bakedPath = cacheHit.realPath; }
      }
      return applyBakedSceneToSlot({ workshopId: idStr, bakedPath, slot: slotKey, activeTheme: hTheme || slotKey, autoEnable: input.autoEnable !== false });
    }
    if (act === 'we-scene-close') return weBridge.closeSceneWindow(input.windowTitle);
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

  function dispose() {
    disposed = true; slotMedia.dark = null; slotMedia.light = null; activeMedia = null;
    pickInFlight = null; blobInFlight = null; pendingApply.clear(); steamCache = createEmptySteamCache();
    killPicker();
    try { weBridge.cancelRender?.().catch?.(() => {}); } catch {}
    return streamCtrl.stopServerSync();
  }

  return {
    handleRpc, handleAction: handleRpc, getConfigSync, getStateSync, getSlotMediaUrl: streamCtrl.getSlotMediaUrl,
    isEnabledSync, authorizeSteamRoot, scanSteamLibrary, weBridge, dispose,
    detectSteamLibraries: () => detectSteamLibraries({ platform, execFileImpl, validateOpts, steamRegQueryImpl: opts.steamRegQueryImpl, steamRootsOverride: opts.steamRootsOverride }),
    serveSteamThumb: streamCtrl.serveSteamThumb, serveSteamVideo: streamCtrl.serveSteamVideo, serveRecentMedia: streamCtrl.serveRecentMedia,
  };
}
