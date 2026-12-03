import fs from 'node:fs';
import path from 'node:path';
import { getDefaultDlcBaseDir } from './dlc-manager-service.mjs';
import { cleanupWallpaperSceneDlcOnUninstall } from './module-lifecycle-service.mjs';
import { cleanupAllSceneWindows } from './wallpaper-scene-ledger.mjs';
import { resolveWallpaperConfigPath } from '../../vendor/wallpaper/media-security.mjs';
import { assertNotSymlinkSync } from './fs-atomic.mjs';

export function resolveDlcContextOptions(ctx, baseDir) {
  const dlcOpts = ctx?.dlcOpts && typeof ctx.dlcOpts === 'object' ? ctx.dlcOpts : {};
  const explicitBase = typeof dlcOpts.baseDir === 'string' && dlcOpts.baseDir.trim()
    ? path.resolve(dlcOpts.baseDir.trim())
    : (typeof ctx?.sidecarDataDir === 'string' && ctx.sidecarDataDir.trim()
      ? path.resolve(ctx.sidecarDataDir.trim())
      : (typeof ctx?.baseDir === 'string' && ctx.baseDir.trim()
        ? path.resolve(ctx.baseDir.trim())
        : getDefaultDlcBaseDir()));
  const explicitDlcDir = typeof ctx?.dlcDir === 'string' && ctx.dlcDir.trim()
    ? path.resolve(ctx.dlcDir.trim())
    : (typeof dlcOpts.dlcDir === 'string' && dlcOpts.dlcDir.trim() ? path.resolve(dlcOpts.dlcDir.trim()) : '');
  const legacyDlcDir = path.join(baseDir, 'dlc');
  return {
    ...dlcOpts,
    baseDir: explicitBase,
    ...(explicitDlcDir ? { dlcDir: explicitDlcDir } : {}),
    pluginDir: dlcOpts.pluginDir || baseDir,
    legacyDlcDir: dlcOpts.legacyDlcDir || legacyDlcDir,
  };
}

export async function executeSceneDlcUninstall({
  ctx, baseDir, configDir, packId, payload, getDlcService, getWeBridgeService, triggerBroadcastRefresh,
}) {
  const purgePrefs = payload?.purgePrefs === true;
  const dlcOpts = resolveDlcContextOptions(ctx, baseDir);
  const lifecycleOptions = resolveWallpaperLifecycleOptions(ctx, configDir);
  const dlcDir = dlcOpts.dlcDir || path.join(dlcOpts.baseDir, 'dlc');
  const dlcService = getDlcService(ctx, baseDir);
  if (packId !== 'wallpaper-scene-engine') {
    const res = await dlcService.uninstallDlcPackage(packId, {
      ...dlcOpts,
      purgePrefs,
      wallpaperConfigPath: lifecycleOptions.wallpaperConfigPath,
      geminiConfigDir: lifecycleOptions.sidecarConfigDir,
    });
    if (res?.ok) res.refreshed = await triggerBroadcastRefresh(ctx);
    return res;
  }

  const services = ctx.rpc?.channelOrchestrator?.services;
  let wpSvc = services?._lazyWallpaperService || null;
  if (!wpSvc && typeof ctx.rpc?.channelOrchestrator?.ensureWallpaperService === 'function') {
    wpSvc = await ctx.rpc.channelOrchestrator.ensureWallpaperService().catch(() => null);
  }

  let bridgeCleanup = null;
  const stopRuntime = async () => {
    if (bridgeCleanup) return;
    await wpSvc?.wgcRunner?.stopLiveBridge?.({ closeWeWindow: true, forceCloseWeWindow: true, reason: 'dlc-uninstall' }).catch(() => {});
    if (wpSvc && typeof wpSvc.cleanupSceneDlc === 'function') bridgeCleanup = await wpSvc.cleanupSceneDlc({ clearProps: false });
    else if (wpSvc?.weBridge?.cleanupForUninstall) bridgeCleanup = await wpSvc.weBridge.cleanupForUninstall({ clearProps: false });
    else bridgeCleanup = await getWeBridgeService(ctx, baseDir, dlcDir)?.cleanupForUninstall?.({ clearProps: false });
  };
  const cleanupSceneWindows = async () => {
    let weExe = '';
    try {
      const envInfo = await (wpSvc?.weBridge || getWeBridgeService(ctx, baseDir, dlcDir))?.detectEnvironment?.(false);
      weExe = typeof envInfo?.weExe === 'string' ? envInfo.weExe : '';
    } catch {}
    const cleanRes = await cleanupAllSceneWindows({
      keepTitle: '',
      weExe,
      ...(ctx?.sceneLedgerOpts && typeof ctx.sceneLedgerOpts === 'object' ? ctx.sceneLedgerOpts : {}),
    });
    if (cleanRes && cleanRes.ok === false) {
      const failed = Array.isArray(cleanRes.failedTitles) ? cleanRes.failedTitles.join(', ') : '';
      const err = new Error(failed ? `scene_windows_cleanup_failed:${failed}` : 'scene_windows_cleanup_failed');
      err.code = 'scene_windows_cleanup_failed';
      err.cleanup = cleanRes;
      throw err;
    }
    return cleanRes;
  };
  const fallbackConfig = async () => {
    await wpSvc?.revertSceneConfigOnDlcUninstall?.().catch(() => {});
    if (purgePrefs) {
      const rmFn = typeof ctx.rmSyncImpl === 'function' ? ctx.rmSyncImpl : fs.rmSync;
      for (const dir of new Set([path.join(dlcOpts.baseDir, 'we-scene-props'), path.join(baseDir, 'we-scene-props')])) {
        if (!fs.existsSync(dir)) continue;
        try {
          assertNotSymlinkSync(dir, 'scene properties dir');
          rmFn(dir, { recursive: true, force: true });
        } catch (err) {
          const error = new Error(String(err?.message || err || 'dlc_preferences_purge_failed'));
          error.code = 'dlc_preferences_purge_failed';
          error.lockedPath = dir;
          throw error;
        }
        if (fs.existsSync(dir)) {
          const error = new Error(`scene_props_dir_still_exists:${dir}`);
          error.code = 'dlc_preferences_purge_failed';
          error.lockedPath = dir;
          throw error;
        }
      }
    }
  };

  const res = await dlcService.uninstallDlcPackage(packId, {
    ...dlcOpts,
    purgePrefs,
    wallpaperConfigPath: lifecycleOptions.wallpaperConfigPath,
    geminiConfigDir: lifecycleOptions.sidecarConfigDir,
    stopRuntime,
    cleanupSceneWindows,
    fallbackConfig,
  });
  if (!res?.ok) return { ...res, bridgeCleanup, refreshed: false };

  const lifecycleCleanup = cleanupWallpaperSceneDlcOnUninstall(baseDir, { ...lifecycleOptions, dlcDir });
  const mergedReverted = [...new Set([...(res.fallback?.reverted || []), ...(lifecycleCleanup?.revertedSlots || [])])];
  lifecycleCleanup.revertedSlots = mergedReverted;
  return { ...res, bridgeCleanup, lifecycleCleanup, refreshed: await triggerBroadcastRefresh(ctx) };
}

export function resolveWallpaperLifecycleOptions(ctx, configDir) {
  const options = { configDir };
  if (Object.prototype.hasOwnProperty.call(ctx, 'configDir')) {
    if (typeof ctx.wallpaperConfigPath === 'string' && ctx.wallpaperConfigPath.trim()) {
      options.wallpaperConfigPath = path.resolve(ctx.wallpaperConfigPath.trim());
      options.sidecarConfigDir = path.dirname(options.wallpaperConfigPath);
    }
    return options;
  }
  const wallpaperConfigPath = resolveWallpaperConfigPath(
    typeof ctx.wallpaperConfigPath === 'string' && ctx.wallpaperConfigPath.trim()
      ? { configPath: ctx.wallpaperConfigPath }
      : {}
  );
  options.wallpaperConfigPath = wallpaperConfigPath;
  options.sidecarConfigDir = path.dirname(wallpaperConfigPath);
  return options;
}

export async function stopWallpaperRuntime(ctx, baseDir, getWeBridgeService) {
  if (typeof ctx.stopAllWallpaperRuntime === 'function') {
    await ctx.stopAllWallpaperRuntime();
    return;
  }
  const services = ctx.rpc?.channelOrchestrator?.services;
  if (!services) return;
  services._wallpaperStopped = true;
  await services._wallpaperServicePromise?.catch?.(() => null);
  const wpSvc = services._lazyWallpaperService;
  let weExe = '';
  try {
    const environment = await wpSvc?.weBridge?.detectEnvironment?.(false);
    weExe = typeof environment?.weExe === 'string' ? environment.weExe : '';
  } catch {}
  services._lazyWallpaperService = null;
  await wpSvc?.dispose?.().catch?.(() => {});
  await services.stopWallpaperStudioServer?.();
  await cleanupAllSceneWindows({ weExe }).catch(() => {});
  if (!weExe) {
    try {
      const environment = await getWeBridgeService(ctx, baseDir)?.detectEnvironment?.(false);
      weExe = typeof environment?.weExe === 'string' ? environment.weExe : '';
      if (weExe) await cleanupAllSceneWindows({ weExe }).catch(() => {});
    } catch {}
  }
}
