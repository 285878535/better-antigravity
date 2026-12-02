import path from 'node:path';
import { cleanupAllSceneWindows } from './wallpaper-scene-ledger.mjs';
import { resolveWallpaperConfigPath } from '../../vendor/wallpaper/media-security.mjs';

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
