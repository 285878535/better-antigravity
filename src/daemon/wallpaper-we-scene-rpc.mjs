// Obsidian Prism — Wallpaper Engine 场景属性、环境体检、实时 WGC 桥与录播 RPC 协同助手（Tier 2 ESM）
import fs from 'node:fs';
import path from 'node:path';
import {
  WORKSHOP_ID_RE,
  isPlainObject,
  isStrictlyWithinDir,
} from '../../vendor/wallpaper/media-security.mjs';
import { validateBakedSceneVideoPath } from '../../vendor/wallpaper/media-stream.mjs';
import { resolveAuthorizedSteamItem } from '../../vendor/wallpaper/steam-connector.mjs';
import { assertNotSymlinkSync } from './fs-atomic.mjs';
import {
  buildWeApplyPropertiesPayload,
  normalizePropertyValues,
  parseWeProjectProperties,
} from './wallpaper-we-properties.mjs';

/**
 * 构建 Wallpaper Engine 场景 DLC RPC 协调器，避免 wallpaper-service.mjs 体积膨胀。
 */
export function createWeSceneRpcHelper(deps) {
  const {
    dlcDir,
    renderedCacheDir,
    validateOpts,
    weBridge,
    wgcRunner = null,
    setLiveSlotState = null,
    clearLiveSlotState = null,
    getConfig,
    getSteamCache,
    scanSteamLibrary,
    normalizeSlotName,
    getConfigSync,
    savePatch,
    isDisposed,
  } = deps;

  const pendingApplyByJobId = new Map();
  let sceneSessionEpoch = 0;

  function isSceneDlcInstalled() {
    try { return fs.existsSync(path.join(dlcDir, 'wallpaper-scene-engine', 'manifest.json')); } catch { return false; }
  }

  function invalidatePendingSceneOps() {
    sceneSessionEpoch += 1;
    pendingApplyByJobId.clear();
  }

  function isPathUnderRenderedCache(rawPath) {
    if (typeof rawPath !== 'string' || !rawPath.trim()) return false;
    if (path.extname(rawPath.trim()).toLowerCase() !== '.mp4') return false;
    try { return isStrictlyWithinDir(path.resolve(rawPath.trim()), path.resolve(renderedCacheDir)); } catch { return false; }
  }

  function resolveSteamSceneItem(workshopId) {
    const idStr = String(workshopId || '').trim();
    if (!WORKSHOP_ID_RE.test(idStr)) return { ok: false, code: 'invalid-workshop-id', error: 'Invalid Steam workshop ID' };
    const authRoot = getConfig()?.steam?.authorizedRoot || '';
    if (!authRoot) return { ok: false, code: 'steam-not-authorized', error: 'Steam workshop library is not authorized' };
    let cache = getSteamCache();
    let resolved = resolveAuthorizedSteamItem(cache, authRoot, idStr, validateOpts);
    if (!resolved.ok && (cache.scannedAt <= 0 || cache.root !== authRoot)) {
      scanSteamLibrary();
      cache = getSteamCache();
      resolved = resolveAuthorizedSteamItem(cache, authRoot, idStr, validateOpts);
    }
    if (!resolved.ok) {
      return {
        ok: false,
        code: resolved.status === 403 ? 'steam-not-authorized' : 'steam-item-not-found',
        error: resolved.error || 'Steam workshop item not available',
      };
    }
    return { ok: true, id: idStr, info: resolved.internal, itemRealDir: resolved.itemRealDir };
  }

  function prepareSceneProps(idStr, projectJsonPath, { lang = 'zh-CN', incoming = null, reset = false, save = false } = {}) {
    const parsed = projectJsonPath
      ? parseWeProjectProperties(projectJsonPath, { lang })
      : { title: '', wallpaperType: 'scene', lang, properties: [], byKey: {}, defaults: {}, warnings: [] };
    const bridgeProps = weBridge.getSceneProperties(idStr, projectJsonPath);
    const saved = isPlainObject(bridgeProps?.saved) ? bridgeProps.saved : {};
    const rawMerged = reset ? { ...parsed.defaults } : (incoming ? { ...saved, ...incoming } : saved);
    const values = parsed.properties.length > 0 ? normalizePropertyValues(parsed, rawMerged) : { ...rawMerged };
    if (save) weBridge.saveSceneProperties(idStr, values);
    const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, values) : { ...values };
    const defWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, parsed.defaults) : {};
    const overrideProps = {};
    for (const [k, v] of Object.entries(wePayload)) {
      if (!Object.prototype.hasOwnProperty.call(defWe, k) || defWe[k] !== v) overrideProps[k] = v;
    }
    const propsHash = weBridge.computePropertiesHash(wePayload);
    const savedHash = weBridge.computePropertiesHash(saved);
    const checkHash = (h) => {
      const checked = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${idStr}_${h}.mp4`), renderedCacheDir, validateOpts);
      return checked.ok ? { ...checked, propsHash: h } : null;
    };
    const cacheHit = checkHash(propsHash) || (!incoming && !reset && savedHash !== propsHash ? checkHash(savedHash) : null);
    return { parsed, saved, values, wePayload, overrideProps, propsHash: cacheHit ? cacheHit.propsHash : propsHash, cacheHit };
  }

  function inspectScenePropsAndCache(idStr, projectJsonPath, lang = 'zh-CN') {
    return prepareSceneProps(idStr, projectJsonPath, { lang });
  }

  async function stopLiveBridgeClean({ closeWeWindow = true } = {}) {
    try { clearLiveSlotState?.(); } catch {}
    if (wgcRunner && typeof wgcRunner.stopLiveBridge === 'function') {
      try { await wgcRunner.stopLiveBridge({ closeWeWindow }); } catch {}
    }
  }

  function applyBakedSceneToSlot({
    workshopId = '', bakedPath = '', slot, activeTheme = 'dark', autoEnable = true,
    expectedEpoch = sceneSessionEpoch, keepLiveScene = false,
  } = {}) {
    const idStr = String(workshopId || '').trim();
    const cfg = getConfig();
    const slotKey = slot !== undefined && slot !== null && String(slot).trim() !== ''
      ? normalizeSlotName(slot)
      : (cfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(activeTheme || 'dark'));
    if (isDisposed() || expectedEpoch !== sceneSessionEpoch || !isSceneDlcInstalled()) {
      return Promise.resolve({ ok: false, code: 'scene-dlc-required', requiresSceneDlc: true, error: 'Wallpaper Scene Engine DLC is required', config: getConfigSync(slotKey) });
    }
    const checked = validateBakedSceneVideoPath(bakedPath, renderedCacheDir, validateOpts);
    if (!checked.ok) {
      return Promise.resolve({ ok: false, code: checked.code, error: checked.error, config: getConfigSync(slotKey) });
    }
    const inferredId = WORKSHOP_ID_RE.test(idStr)
      ? idStr
      : ((/^(\d{1,20})_[a-f0-9]{12}\.mp4$/i.exec(path.basename(checked.realPath)) || [])[1] || '');
    return savePatch({
      enabled: autoEnable ? true : cfg.enabled,
      slots: {
        [slotKey]: {
          mediaType: 'video',
          source: { kind: 'steam', steamId: inferredId, path: checked.realPath, bakedScene: true, scenePendingBake: false },
        },
      },
    }, { rotateOnPathChange: true, activeTheme: slotKey, keepLiveScene }).then((saved) => ({
      ...saved, steamId: inferredId, slot: slotKey, bakedScene: true, bakedPath: checked.realPath,
    }));
  }

  async function handleAction(act, input = {}, safeHooks = {}, opts = {}) {
    const cfg = getConfig();
    const hookTheme = typeof safeHooks.getActiveTheme === 'function' ? safeHooks.getActiveTheme() : '';
    const resolveTargetSlot = () => (
      Object.prototype.hasOwnProperty.call(input, 'slot')
        ? normalizeSlotName(input.slot)
        : (cfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(input.activeTheme || hookTheme || 'dark'))
    );
    const notifyBroadcast = async (cfgSnap) => {
      if (!cfgSnap || typeof cfgSnap !== 'object') return;
      if (typeof safeHooks.onConfigChanged === 'function') await Promise.resolve(safeHooks.onConfigChanged(cfgSnap)).catch(() => {});
      else if (typeof opts.onConfigChanged === 'function') await Promise.resolve(opts.onConfigChanged(cfgSnap)).catch(() => {});
    };

    if (act === 'we-scene-env') {
      const envInfo = await weBridge.detectEnvironment(Boolean(input.force));
      const supported = envInfo?.supported !== false;
      const wgcBridgeReady = supported && Boolean(envInfo?.wgcAvailable || wgcRunner?.isWgcBridgeReady?.());
      const wgcBridgePath = supported ? (envInfo?.wgcBridgeExe || wgcRunner?.resolveExePath?.() || null) : null;
      const liveActiveWorkshopId = wgcRunner?.getActiveBridge?.()?.workshopId || '';
      const engineMode = supported ? (wgcBridgeReady ? 'live-wgc' : 'baked-loop') : 'unsupported';
      return {
        ...envInfo,
        ok: envInfo?.ok !== false,
        dlcInstalled: isSceneDlcInstalled(),
        renderedCacheDir,
        wgcBridgeReady,
        wgcBridgePath,
        liveActiveWorkshopId,
        engineMode,
      };
    }

    if (act === 'we-scene-props-get') {
      const idStr = String(input.workshopId || input.steamId || input.id || '').trim();
      const item = resolveSteamSceneItem(idStr);
      if (!item.ok) return { ok: false, code: item.code, error: item.error, dlcInstalled: isSceneDlcInstalled() };
      const { parsed, saved, values, propsHash, cacheHit } = inspectScenePropsAndCache(item.id, item.info.projectJsonPath, input.lang || 'zh-CN');
      return {
        ok: true, workshopId: item.id, steamId: item.id, title: parsed.title || item.info.title || '',
        schema: parsed.properties, properties: parsed.properties, defaults: parsed.defaults, saved, values, propsHash,
        cached: Boolean(cacheHit), bakedPath: cacheHit ? cacheHit.realPath : null,
        dlcInstalled: isSceneDlcInstalled(), warnings: parsed.warnings,
      };
    }

    if (act === 'we-scene-props-set') {
      const idStr = String(input.workshopId || input.steamId || input.id || '').trim();
      const item = resolveSteamSceneItem(idStr);
      if (!item.ok) return { ok: false, code: item.code, error: item.error };
      const parsed = parseWeProjectProperties(item.info.projectJsonPath, { lang: input.lang || 'zh-CN' });
      const prevSaved = isPlainObject(weBridge.getSceneProperties(item.id, item.info.projectJsonPath)?.saved)
        ? weBridge.getSceneProperties(item.id, item.info.projectJsonPath).saved : {};
      const incoming = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : {});
      const rawMerged = input.reset === true ? { ...parsed.defaults } : { ...prevSaved, ...incoming };
      const normalized = parsed.properties.length > 0 ? normalizePropertyValues(parsed, rawMerged) : rawMerged;
      weBridge.saveSceneProperties(item.id, normalized);
      const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, normalized) : normalized;
      const propsHash = weBridge.computePropertiesHash(wePayload);
      const cacheHit = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${item.id}_${propsHash}.mp4`), renderedCacheDir, validateOpts);
      const dlcInstalled = isSceneDlcInstalled();
      let livePreviewResult = null;
      if (input.livePreview === true && dlcInstalled) {
        const prevWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, { ...parsed.defaults, ...prevSaved }) : prevSaved;
        let previewProps = null;
        if (isPlainObject(input.liveProps) && Object.keys(input.liveProps).length > 0) {
          previewProps = {};
          for (const k of Object.keys(input.liveProps)) {
            if (Object.prototype.hasOwnProperty.call(wePayload, k)) previewProps[k] = wePayload[k];
          }
        } else {
          previewProps = {};
          for (const [k, v] of Object.entries(wePayload)) {
            if (!Object.prototype.hasOwnProperty.call(prevWe, k) || prevWe[k] !== v) previewProps[k] = v;
          }
          if (Object.keys(previewProps).length === 0) previewProps = null;
        }
        if (previewProps && Object.keys(previewProps).length > 0) {
          livePreviewResult = await weBridge.applyPropertiesDebounced(item.id, previewProps, {
            delayMs: input.delayMs ?? 100, persist: false, windowTitle: input.windowTitle,
          });
        }
      }
      return {
        ok: true, workshopId: item.id, steamId: item.id, values: normalized, properties: normalized,
        propsHash, cached: Boolean(cacheHit.ok), bakedPath: cacheHit.ok ? cacheHit.realPath : null,
        dlcInstalled, livePreviewApplied: Boolean(livePreviewResult?.ok),
        ...(livePreviewResult ? { livePreviewResult } : {}),
      };
    }

    if (act === 'we-scene-render') {
      const slotKey = resolveTargetSlot();
      if (!isSceneDlcInstalled()) {
        return { ok: false, code: 'scene-dlc-required', requiresSceneDlc: true, error: 'Wallpaper Scene Engine DLC is required', config: getConfigSync(slotKey) };
      }
      const idStr = String(input.workshopId || input.steamId || input.id || '').trim();
      const item = resolveSteamSceneItem(idStr);
      if (!item.ok) return { ok: false, code: item.code, error: item.error, config: getConfigSync(slotKey) };
      if (item.info.type !== 'scene') {
        return { ok: false, code: 'steam-item-not-scene', error: 'Selected Steam workshop item is not a scene', config: getConfigSync(slotKey) };
      }
      const parsed = parseWeProjectProperties(item.info.projectJsonPath, { lang: input.lang || 'zh-CN' });
      const prevSaved = isPlainObject(weBridge.getSceneProperties(item.id, item.info.projectJsonPath)?.saved)
        ? weBridge.getSceneProperties(item.id, item.info.projectJsonPath).saved : {};
      const incoming = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : null);
      const normalized = parsed.properties.length > 0 ? normalizePropertyValues(parsed, incoming ? { ...prevSaved, ...incoming } : prevSaved) : (incoming ? { ...prevSaved, ...incoming } : prevSaved);
      if (incoming) weBridge.saveSceneProperties(item.id, normalized);
      const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, normalized) : normalized;
      const propsHash = weBridge.computePropertiesHash(wePayload);
      const stopLiveAfterBake = input.stopLiveAfterBake !== false;

      // 1) 优先复用已有烘焙 MP4 缓存（除非显式 force）
      if (!input.force) {
        const cachedCheck = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${item.id}_${propsHash}.mp4`), renderedCacheDir, validateOpts);
        if (cachedCheck.ok) {
          if (stopLiveAfterBake) await stopLiveBridgeClean({ closeWeWindow: true });
          const applied = await applyBakedSceneToSlot({
            workshopId: item.id, bakedPath: cachedCheck.realPath, slot: slotKey,
            activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
            keepLiveScene: !stopLiveAfterBake,
          });
          if (applied.ok && applied.config) await notifyBroadcast(applied.config);
          return {
            ...applied, ok: Boolean(applied.ok), cached: true, status: 'completed', progress: 100,
            applied: Boolean(applied.ok), steamId: item.id, slot: slotKey,
            outputPath: cachedCheck.realPath, bakedPath: cachedCheck.realPath, propsHash,
            config: applied.config || getConfigSync(slotKey),
          };
        }
      }

      // 2) 若 WGC 桥正在运行（或就绪可启动），优先尝试经 WGC 零遮挡录制 MP4；失败时回退 gdigrab
      if (wgcRunner && typeof wgcRunner.requestBakeViaWgc === 'function') {
        let activeWgc = wgcRunner.getActiveBridge?.() || null;
        if (!activeWgc || activeWgc.workshopId !== item.id) {
          const envInfo = await weBridge.detectEnvironment(false);
          const wgcReady = envInfo?.supported !== false && Boolean(envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.());
          if (wgcReady && envInfo?.weExe && envInfo?.ffmpegExe) {
            const started = await wgcRunner.startLiveBridge({
              workshopId: item.id,
              projectJsonPath: item.info.projectJsonPath,
              weExe: envInfo.weExe,
              ffmpegExe: envInfo.ffmpegExe,
              preferredEncoder: envInfo.preferredEncoder || 'libx264',
              width: input.width || 1920,
              height: input.height || 1080,
              fps: input.fps || 30,
              savedProps: wePayload,
              windowTitle: input.windowTitle,
            });
            if (started?.ok) activeWgc = wgcRunner.getActiveBridge?.() || { workshopId: item.id };
          }
        }
        if (activeWgc && activeWgc.workshopId === item.id) {
          try {
            fs.mkdirSync(renderedCacheDir, { recursive: true, mode: 0o700 });
            assertNotSymlinkSync(renderedCacheDir, 'render cache dir');
          } catch {}
          const wgcOutPath = path.join(renderedCacheDir, `${item.id}_${propsHash}.mp4`);
          const wgcBake = await wgcRunner.requestBakeViaWgc({
            outputPath: wgcOutPath,
            durationSec: input.durationSec || 15,
            onProgress: typeof input.onProgress === 'function' ? input.onProgress : undefined,
          });
          if (wgcBake?.ok) {
            const finalPath = wgcBake.outputPath || wgcOutPath;
            if (stopLiveAfterBake) await stopLiveBridgeClean({ closeWeWindow: true });
            const applied = await applyBakedSceneToSlot({
              workshopId: item.id, bakedPath: finalPath, slot: slotKey,
              activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
              keepLiveScene: !stopLiveAfterBake,
            });
            if (applied.ok) {
              const latestCfg = applied.config || getConfigSync(slotKey);
              await notifyBroadcast(latestCfg);
              return {
                ...applied, ok: true, via: 'wgc', cached: false, status: 'completed', progress: 100,
                applied: true, steamId: item.id, slot: slotKey, outputPath: finalPath, bakedPath: finalPath,
                propsHash, bytes: wgcBake.bytes || 0, config: latestCfg,
              };
            }
          }
          // 回退 gdigrab 前先停掉占窗 WGC 桥，避免双进程争抢同一窗口标题
          if (wgcRunner.getActiveBridge?.()) await stopLiveBridgeClean({ closeWeWindow: true });
        }
      }

      // 3) 回退既有 gdigrab 离屏录播流水线
      const renderRes = await weBridge.startSceneRender({
        workshopId: item.id, projectJsonPath: item.info.projectJsonPath, properties: wePayload,
        width: input.width, height: input.height, fps: input.fps, durationSec: input.durationSec,
        captureMode: input.captureMode, force: Boolean(input.force), windowTitle: input.windowTitle,
      });
      if (!renderRes || !renderRes.ok) {
        return { ...(renderRes || { ok: false, error: 'scene-render-failed' }), steamId: item.id, slot: slotKey, config: getConfigSync(slotKey) };
      }
      if (renderRes.cached && renderRes.status === 'completed' && renderRes.outputPath) {
        if (stopLiveAfterBake) await stopLiveBridgeClean({ closeWeWindow: true });
        const applied = await applyBakedSceneToSlot({
          workshopId: item.id, bakedPath: renderRes.outputPath, slot: slotKey,
          activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
          keepLiveScene: !stopLiveAfterBake,
        });
        if (applied.ok && applied.config) await notifyBroadcast(applied.config);
        return {
          ...renderRes, ...applied, ok: Boolean(applied.ok), applied: Boolean(applied.ok),
          steamId: item.id, slot: slotKey, bakedPath: renderRes.outputPath, propsHash: renderRes.propsHash,
          config: applied.config || getConfigSync(slotKey),
        };
      }
      if (renderRes.jobId) {
        const capturedEpoch = sceneSessionEpoch;
        const applyPromise = weBridge.waitForRender(renderRes.jobId).then(async (done) => {
          if (isDisposed() || capturedEpoch !== sceneSessionEpoch || !isSceneDlcInstalled() || !done || done.status !== 'completed' || !done.outputPath) return null;
          if (stopLiveAfterBake) await stopLiveBridgeClean({ closeWeWindow: true });
          const applied = await applyBakedSceneToSlot({
            workshopId: item.id, bakedPath: done.outputPath, slot: slotKey,
            activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
            expectedEpoch: capturedEpoch, keepLiveScene: !stopLiveAfterBake,
          });
          if (applied?.ok && applied.config) await notifyBroadcast(applied.config);
          return applied;
        }).catch(() => null).finally(() => {
          if (pendingApplyByJobId.get(renderRes.jobId) === applyPromise) pendingApplyByJobId.delete(renderRes.jobId);
        });
        pendingApplyByJobId.set(renderRes.jobId, applyPromise);
      }
      return { ...renderRes, steamId: item.id, slot: slotKey, applied: false, config: getConfigSync(slotKey) };
    }

    if (act === 'we-scene-switch-mode') {
      const slotKey = resolveTargetSlot();
      if (!isSceneDlcInstalled()) {
        return { ok: false, code: 'scene-dlc-required', requiresSceneDlc: true, error: 'Wallpaper Scene Engine DLC is required', config: getConfigSync(slotKey) };
      }
      const mode = String(input.mode || input.engineMode || '').trim().toLowerCase();
      if (mode !== 'live-wgc' && mode !== 'baked-loop') {
        return { ok: false, code: 'invalid-scene-mode', error: 'Scene mode must be live-wgc or baked-loop', config: getConfigSync(slotKey) };
      }
      const fallbackId = cfg?.slots?.[slotKey]?.source?.kind === 'steam'
        ? (cfg.slots[slotKey].source.steamId || '')
        : (wgcRunner?.getActiveBridge?.()?.workshopId || '');
      const idStr = String(input.workshopId || input.steamId || input.id || fallbackId || '').trim();
      const item = resolveSteamSceneItem(idStr);
      if (!item.ok) return { ok: false, code: item.code, error: item.error, config: getConfigSync(slotKey) };
      if (item.info.type !== 'scene') {
        return { ok: false, code: 'steam-item-not-scene', error: 'Selected Steam workshop item is not a scene', config: getConfigSync(slotKey) };
      }

      if (mode === 'live-wgc') {
        if (!wgcRunner || typeof wgcRunner.startLiveBridge !== 'function') {
          return { ok: false, code: 'wgc_runner_unavailable', error: 'WGC runner is unavailable', config: getConfigSync(slotKey) };
        }
        const envInfo = await weBridge.detectEnvironment(false);
        const wgcReady = envInfo?.supported !== false && Boolean(envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.());
        if (!wgcReady) {
          return { ok: false, code: 'wgc_bridge_missing', error: 'WGC bridge executable is not available', config: getConfigSync(slotKey) };
        }
        const { overrideProps } = inspectScenePropsAndCache(item.id, item.info.projectJsonPath, input.lang || 'zh-CN');
        const startRes = await wgcRunner.startLiveBridge({
          workshopId: item.id,
          projectJsonPath: item.info.projectJsonPath,
          weExe: envInfo?.weExe,
          ffmpegExe: envInfo?.ffmpegExe,
          preferredEncoder: envInfo?.preferredEncoder || 'libx264',
          width: input.width || 1920,
          height: input.height || 1080,
          fps: input.fps || 30,
          savedProps: overrideProps,
          windowTitle: input.windowTitle,
        });
        if (!startRes?.ok) {
          return { ...(startRes || { ok: false, code: 'wgc_start_failed', error: 'Failed to start WGC live bridge' }), mode: 'live-wgc', steamId: item.id, slot: slotKey, config: getConfigSync(slotKey) };
        }
        const liveScene = {
          port: startRes.port,
          token: startRes.token,
          width: startRes.width,
          height: startRes.height,
          fps: startRes.fps,
          workshopId: item.id,
        };
        setLiveSlotState?.(slotKey, liveScene);
        const saved = await savePatch({
          enabled: input.autoEnable !== false ? true : cfg.enabled,
          slots: {
            [slotKey]: {
              mediaType: 'live-scene',
              source: {
                kind: 'steam', steamId: item.id, path: item.info.preview?.realPath || '',
                mediaType: 'scene', sceneId: item.id, bakedScene: false, scenePendingBake: false,
              },
            },
          },
        }, { rotateOnPathChange: true, activeTheme: slotKey, keepLiveScene: true });
        if (!saved?.ok) {
          await stopLiveBridgeClean({ closeWeWindow: true });
          return { ...saved, mode: 'live-wgc', steamId: item.id, slot: slotKey };
        }
        const latestCfg = saved.config || getConfigSync(slotKey);
        await notifyBroadcast(latestCfg);
        return {
          ...saved,
          ok: true,
          mode: 'live-wgc',
          engineMode: 'live-wgc',
          steamId: item.id,
          slot: slotKey,
          liveScene,
          previewPath: item.info.preview?.realPath || '',
          config: latestCfg,
        };
      }

      // mode === 'baked-loop'
      const { propsHash, cacheHit } = inspectScenePropsAndCache(item.id, item.info.projectJsonPath, input.lang || 'zh-CN');
      if (cacheHit && !input.force) {
        await stopLiveBridgeClean({ closeWeWindow: true });
        const applied = await applyBakedSceneToSlot({
          workshopId: item.id, bakedPath: cacheHit.realPath, slot: slotKey,
          activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
        });
        const latestCfg = applied.config || getConfigSync(slotKey);
        if (applied.ok) await notifyBroadcast(latestCfg);
        return {
          ...applied,
          ok: Boolean(applied.ok),
          mode: 'baked-loop',
          engineMode: 'baked-loop',
          cached: true,
          applied: Boolean(applied.ok),
          steamId: item.id,
          slot: slotKey,
          bakedPath: cacheHit.realPath,
          propsHash,
          config: latestCfg,
        };
      }
      const rendered = await handleAction('we-scene-render', {
        ...input, workshopId: item.id, slot: slotKey, stopLiveAfterBake: true,
      }, safeHooks, opts);
      return { ...rendered, mode: 'baked-loop', engineMode: 'baked-loop' };
    }

    if (act === 'we-scene-render-status') {
      const st = weBridge.getRenderStatus(input.jobId);
      if (st?.jobId && st.status === 'completed' && pendingApplyByJobId.has(st.jobId)) {
        await pendingApplyByJobId.get(st.jobId).catch(() => null);
      }
      return { ...st, config: getConfigSync(hookTheme || 'dark') };
    }

    if (act === 'we-scene-apply-baked') {
      const idStr = String(input.workshopId || input.steamId || input.id || '').trim();
      const slotKey = resolveTargetSlot();
      let bakedPath = String(input.bakedPath || input.outputPath || input.path || '').trim();
      if (!bakedPath && WORKSHOP_ID_RE.test(idStr)) {
        const hashStr = typeof input.propsHash === 'string' && /^[a-f0-9]{12}$/i.test(input.propsHash.trim()) ? input.propsHash.trim() : '';
        if (hashStr) bakedPath = path.join(renderedCacheDir, `${idStr}_${hashStr}.mp4`);
        else {
          const item = resolveSteamSceneItem(idStr);
          const inspected = inspectScenePropsAndCache(idStr, item.ok ? item.info.projectJsonPath : '', input.lang || 'zh-CN');
          if (inspected.cacheHit) bakedPath = inspected.cacheHit.realPath;
        }
      }
      if (input.stopLiveAfterBake !== false) await stopLiveBridgeClean({ closeWeWindow: true });
      const applied = await applyBakedSceneToSlot({
        workshopId: idStr, bakedPath, slot: slotKey, activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
        keepLiveScene: input.stopLiveAfterBake === false,
      });
      if (applied.ok && applied.config) await notifyBroadcast(applied.config);
      return applied;
    }

    if (act === 'we-scene-close') {
      if (input.cancelRender === true) await weBridge.cancelRender();
      clearLiveSlotState?.();
      if (wgcRunner && typeof wgcRunner.stopLiveBridge === 'function') {
        const stopRes = await wgcRunner.stopLiveBridge({ closeWeWindow: true });
        return { ok: true, closed: true, ...stopRes };
      }
      return weBridge.closeSceneWindow(input.windowTitle);
    }

    return null;
  }

  function clearPending() { pendingApplyByJobId.clear(); }

  return {
    isSceneDlcInstalled,
    isPathUnderRenderedCache,
    prepareSceneProps,
    inspectScenePropsAndCache,
    handleAction,
    clearPending,
    invalidatePendingSceneOps,
  };
}
