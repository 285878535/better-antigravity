// Obsidian Prism — Wallpaper Engine 场景属性、环境体检与录播 RPC 协同助手（Tier 2 ESM）
import fs from 'node:fs';
import path from 'node:path';
import {
  WORKSHOP_ID_RE,
  isPlainObject,
  isStrictlyWithinDir,
} from '../../vendor/wallpaper/media-security.mjs';
import { validateBakedSceneVideoPath } from '../../vendor/wallpaper/media-stream.mjs';
import { resolveAuthorizedSteamItem } from '../../vendor/wallpaper/steam-connector.mjs';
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
    const propsHash = weBridge.computePropertiesHash(wePayload);
    const savedHash = weBridge.computePropertiesHash(saved);
    const checkHash = (h) => {
      const checked = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${idStr}_${h}.mp4`), renderedCacheDir, validateOpts);
      return checked.ok ? { ...checked, propsHash: h } : null;
    };
    const cacheHit = checkHash(propsHash) || (!incoming && !reset && savedHash !== propsHash ? checkHash(savedHash) : null);
    return { parsed, saved, values, wePayload, propsHash: cacheHit ? cacheHit.propsHash : propsHash, cacheHit };
  }

  function inspectScenePropsAndCache(idStr, projectJsonPath, lang = 'zh-CN') {
    return prepareSceneProps(idStr, projectJsonPath, { lang });
  }

  function applyBakedSceneToSlot({ workshopId = '', bakedPath = '', slot, activeTheme = 'dark', autoEnable = true, expectedEpoch = sceneSessionEpoch } = {}) {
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
    }, { rotateOnPathChange: true, activeTheme: slotKey }).then((saved) => ({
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

    if (act === 'we-scene-env') {
      const envInfo = await weBridge.detectEnvironment(Boolean(input.force));
      return { ...envInfo, ok: envInfo?.ok !== false, dlcInstalled: isSceneDlcInstalled(), renderedCacheDir };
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
        livePreviewResult = await weBridge.applyPropertiesDebounced(item.id, wePayload, {
          delayMs: input.delayMs ?? 100, persist: false, windowTitle: input.windowTitle,
        });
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
      const renderRes = await weBridge.startSceneRender({
        workshopId: item.id, projectJsonPath: item.info.projectJsonPath, properties: wePayload,
        width: input.width, height: input.height, fps: input.fps, durationSec: input.durationSec,
        captureMode: input.captureMode, force: Boolean(input.force), windowTitle: input.windowTitle,
      });
      if (!renderRes || !renderRes.ok) {
        return { ...(renderRes || { ok: false, error: 'scene-render-failed' }), steamId: item.id, slot: slotKey, config: getConfigSync(slotKey) };
      }
      const notifyBroadcast = async (cfgSnap) => {
        if (!cfgSnap || typeof cfgSnap !== 'object') return;
        if (typeof safeHooks.onConfigChanged === 'function') await Promise.resolve(safeHooks.onConfigChanged(cfgSnap)).catch(() => {});
        else if (typeof opts.onConfigChanged === 'function') await Promise.resolve(opts.onConfigChanged(cfgSnap)).catch(() => {});
      };
      if (renderRes.cached && renderRes.status === 'completed' && renderRes.outputPath) {
        const applied = await applyBakedSceneToSlot({
          workshopId: item.id, bakedPath: renderRes.outputPath, slot: slotKey,
          activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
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
          const applied = await applyBakedSceneToSlot({
            workshopId: item.id, bakedPath: done.outputPath, slot: slotKey,
            activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false, expectedEpoch: capturedEpoch,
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
      return applyBakedSceneToSlot({
        workshopId: idStr, bakedPath, slot: slotKey, activeTheme: hookTheme || slotKey, autoEnable: input.autoEnable !== false,
      });
    }
    if (act === 'we-scene-close') {
      if (input.cancelRender === true) await weBridge.cancelRender();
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
