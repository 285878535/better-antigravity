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
import { createWePropsStore } from './wallpaper-we-props-store.mjs';
import { createWeSceneReconciler } from './wallpaper-we-scene-reconcile.mjs';

/**
 * 构建 Wallpaper Engine 场景 DLC RPC 协调器，避免 wallpaper-service.mjs 体积膨胀。
 */
export function createWeSceneRpcHelper(deps) {
  const {
    configPath, baseDir, sidecarDataDir, homeDir, weConfigPath, legacyDirs, dlcDir, renderedCacheDir,
    validateOpts, weBridge, wgcRunner = null, setLiveSlotState = null, clearLiveSlotState = null,
    getLiveSceneState = null, toPublicLiveScene = null, getSlotMediaUrl = null, getActiveTheme = null,
    hasLiveReconcileMocks = false, allowMockWgcReady = false, getConfig, getSteamCache, scanSteamLibrary,
    normalizeSlotName, getConfigSync, savePatch, isDisposed,
  } = deps;

  const propsStore = deps.propsStore || createWePropsStore({
    configPath, baseDir, sidecarDataDir, homeDir, weConfigPath, legacyDirs,
  });

  const pendingApplyByJobId = new Map();
  let sceneSessionEpoch = 0;
  const isTestEnv = Boolean(
    process.env.NODE_TEST_CONTEXT
    || (Array.isArray(process.execArgv) && process.execArgv.some((a) => a === '--test' || a.startsWith('--test-')))
  );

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

  async function detectWeExeSafe() {
    try {
      const envInfo = await weBridge.detectEnvironment?.(false);
      return typeof envInfo?.weExe === 'string' ? envInfo.weExe : '';
    } catch {
      return '';
    }
  }

  function buildProjectMeta(projectJsonPath, itemRealDir = '', extraMeta = null) {
    if (isPlainObject(extraMeta)) return extraMeta;
    const projectDir = itemRealDir || (projectJsonPath ? path.dirname(projectJsonPath) : '');
    return projectDir ? { projectDir } : {};
  }

  function buildLiveSceneDescriptor(startRes, workshopId) {
    const desc = {
      port: startRes.port, token: startRes.token, width: startRes.width, height: startRes.height, fps: startRes.fps, workshopId: String(workshopId),
    };
    if (Number.isInteger(startRes.switchSeq)) desc.switchSeq = startRes.switchSeq;
    if (startRes.reusedBridge !== undefined || startRes.reused !== undefined) desc.reusedBridge = Boolean(startRes.reusedBridge ?? startRes.reused);
    if (typeof startRes.captureBackend === 'string' && startRes.captureBackend) desc.captureBackend = startRes.captureBackend;
    if (typeof startRes.encoderBackend === 'string' && startRes.encoderBackend) desc.encoderBackend = startRes.encoderBackend;
    if (typeof startRes.borderDisabled === 'boolean') desc.borderDisabled = startRes.borderDisabled;
    return desc;
  }

  function computeDiffApplyProps(parsed, wePayload, defWe, { baselineOverrides = null, extraKeys = null } = {}) {
    const hasOwnProp = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
    const diff = {};
    for (const [k, v] of Object.entries(wePayload)) {
      if (!hasOwnProp(defWe, k) || defWe[k] !== v) diff[k] = v;
    }
    if (isPlainObject(baselineOverrides) && Object.keys(baselineOverrides).length > 0) {
      const baseWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, baselineOverrides) : baselineOverrides;
      for (const k of Object.keys(baselineOverrides)) {
        if (hasOwnProp(wePayload, k) && !hasOwnProp(diff, k) && (!hasOwnProp(baseWe, k) || baseWe[k] !== wePayload[k])) {
          diff[k] = wePayload[k];
        }
      }
    }
    if (Array.isArray(extraKeys)) {
      for (const k of extraKeys) {
        if (typeof k === 'string' && hasOwnProp(wePayload, k) && !hasOwnProp(diff, k)) {
          diff[k] = wePayload[k];
        }
      }
    }
    return diff;
  }

  function prepareSceneProps(
    idStr,
    projectJsonPath,
    { lang = 'zh-CN', incoming = null, reset = false, save = false, weExe = '', projectMeta = null } = {}
  ) {
    const parsed = projectJsonPath
      ? parseWeProjectProperties(projectJsonPath, { lang })
      : { title: '', wallpaperType: 'scene', lang, properties: [], byKey: {}, defaults: {}, warnings: [] };
    const meta = buildProjectMeta(projectJsonPath, '', projectMeta);
    const loaded = propsStore.load(idStr, { parsedSchema: parsed, weExe, projectMeta: meta });
    let saved = isPlainObject(loaded.saved) ? loaded.saved : {};
    let propsSource = loaded.source || 'default';
    let explicitReset = Boolean(loaded.explicitReset);
    let resetKeys = Array.isArray(loaded.resetKeys) ? loaded.resetKeys : [];
    let hasWeNativeOverrides = Boolean(loaded.hasWeNativeOverrides);
    let weNativeOverrides = isPlainObject(loaded.weNativeOverrides) ? loaded.weNativeOverrides : null;
    let weNativeMonitor = loaded.weNativeMonitor || null;

    let values;
    if (reset) {
      if (save) {
        const rr = propsStore.reset(idStr, { parsedSchema: parsed, weExe, projectMeta: meta });
        values = rr.values;
        saved = {};
        propsSource = 'default';
        explicitReset = true;
        resetKeys = Array.isArray(rr.resetKeys) ? rr.resetKeys : [];
        hasWeNativeOverrides = Boolean(rr.hasWeNativeOverrides);
        weNativeOverrides = isPlainObject(rr.weNativeOverrides) ? rr.weNativeOverrides : weNativeOverrides;
        weNativeMonitor = rr.weNativeMonitor || null;
      } else {
        values = parsed.properties.length > 0 ? normalizePropertyValues(parsed, parsed.defaults) : { ...parsed.defaults };
        saved = {};
        propsSource = 'default';
        explicitReset = true;
      }
    } else {
      const baseVals = isPlainObject(loaded.values) ? loaded.values : {};
      const rawMerged = incoming ? { ...baseVals, ...incoming } : baseVals;
      values = parsed.properties.length > 0 ? normalizePropertyValues(parsed, rawMerged) : { ...rawMerged };
      if (save) {
        const sr = propsStore.save(idStr, values, { parsedSchema: parsed, source: 'prism', weExe, projectMeta: meta });
        values = sr.values;
        saved = sr.saved;
        propsSource = 'prism';
        explicitReset = false;
        resetKeys = [];
        hasWeNativeOverrides = Boolean(sr.hasWeNativeOverrides);
        weNativeOverrides = isPlainObject(sr.weNativeOverrides) ? sr.weNativeOverrides : weNativeOverrides;
        weNativeMonitor = sr.weNativeMonitor || null;
      }
    }

    const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, values) : { ...values };
    const defWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, parsed.defaults) : {};
    const overrideProps = {};
    for (const [k, v] of Object.entries(wePayload)) {
      if (!Object.prototype.hasOwnProperty.call(defWe, k) || defWe[k] !== v) overrideProps[k] = v;
    }
    const diffApplyProps = computeDiffApplyProps(parsed, wePayload, defWe, {
      baselineOverrides: weNativeOverrides,
      extraKeys: explicitReset ? resetKeys : null,
    });
    const propsHash = weBridge.computePropertiesHash(wePayload);
    const savedHash = weBridge.computePropertiesHash(saved);
    const checkHash = (h) => {
      const checked = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${idStr}_${h}.mp4`), renderedCacheDir, validateOpts);
      return checked.ok ? { ...checked, propsHash: h } : null;
    };
    const cacheHit = checkHash(propsHash) || (!incoming && !reset && savedHash !== propsHash ? checkHash(savedHash) : null);
    return {
      parsed, saved, values, wePayload, overrideProps, diffApplyProps, propsSource, explicitReset,
      hasWeNativeOverrides, weNativeMonitor,
      propsHash: cacheHit ? cacheHit.propsHash : propsHash, cacheHit,
    };
  }

  function inspectScenePropsAndCache(idStr, projectJsonPath, lang = 'zh-CN', extra = {}) {
    return prepareSceneProps(idStr, projectJsonPath, { lang, ...extra });
  }

  async function stopLiveBridgeClean({ closeWeWindow = true, standby = false, reason = 'switch-away' } = {}) {
    const hadActive = Boolean(getLiveSceneState?.() || wgcRunner?.getActiveBridge?.() || wgcRunner?.getState?.()?.starting);
    try { clearLiveSlotState?.(); } catch {}
    if (!hadActive) return;
    if (standby && wgcRunner && typeof wgcRunner.enterWarmStandby === 'function') {
      try { await wgcRunner.enterWarmStandby({ standbyMs: 45000, reason }); return; } catch {}
    }
    if (wgcRunner && typeof wgcRunner.stopLiveBridge === 'function') {
      try { await wgcRunner.stopLiveBridge({ closeWeWindow, reason }); } catch {}
    }
  }

  function applyBakedSceneToSlot({ workshopId = '', bakedPath = '', slot, activeTheme = 'dark', autoEnable = true, expectedEpoch = sceneSessionEpoch, keepLiveScene = false } = {}) {
    const idStr = String(workshopId || '').trim(), cfg = getConfig();
    const slotKey = slot !== undefined && slot !== null && String(slot).trim() !== '' ? normalizeSlotName(slot) : (cfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(activeTheme || 'dark'));
    if (isDisposed() || expectedEpoch !== sceneSessionEpoch || !isSceneDlcInstalled()) {
      return Promise.resolve({ ok: false, code: 'scene-dlc-required', requiresSceneDlc: true, error: 'Wallpaper Scene Engine DLC is required', config: getConfigSync(slotKey) });
    }
    const checked = validateBakedSceneVideoPath(bakedPath, renderedCacheDir, validateOpts);
    if (!checked.ok) return Promise.resolve({ ok: false, code: checked.code, error: checked.error, config: getConfigSync(slotKey) });
    const inferredId = WORKSHOP_ID_RE.test(idStr) ? idStr : ((/^(\d{1,20})_[a-f0-9]{12}\.mp4$/i.exec(path.basename(checked.realPath)) || [])[1] || '');
    return savePatch({
      enabled: autoEnable ? true : cfg.enabled,
      slots: {
        [slotKey]: {
          mediaType: 'video',
          source: { kind: 'steam', steamId: inferredId, path: checked.realPath, bakedScene: true, scenePendingBake: false },
        },
      },
    }, { rotateOnPathChange: true, activeTheme: normalizeSlotName(activeTheme || slotKey), keepLiveScene }).then((saved) => ({
      ...saved, steamId: inferredId, slot: slotKey, bakedScene: true, bakedPath: checked.realPath,
    }));
  }

  async function handleAction(act, input = {}, safeHooks = {}, opts = {}) {
    const cfg = getConfig();
    const hookTheme = typeof safeHooks.getActiveTheme === 'function' ? safeHooks.getActiveTheme() : '';
    const hostTheme = hookTheme || (typeof getActiveTheme === 'function' ? getActiveTheme() : '') || (typeof input.activeTheme === 'string' && input.activeTheme.trim() ? input.activeTheme.trim() : '');
    const activeEffSlot = cfg.syncLightDarkSlot ? 'dark' : (hostTheme ? normalizeSlotName(hostTheme) : '');
    const resolveTargetSlot = () => (
      Object.prototype.hasOwnProperty.call(input, 'slot')
        ? normalizeSlotName(input.slot)
        : (cfg.syncLightDarkSlot ? 'dark' : normalizeSlotName(hostTheme || 'dark'))
    );
    const isActiveSlot = (sk) => (activeEffSlot ? sk === activeEffSlot : (!getLiveSceneState?.() || getLiveSceneState()?.slot === sk));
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
      const activeBridge = wgcRunner?.getActiveBridge?.() || null;
      const liveActiveWorkshopId = activeBridge?.workshopId || '';
      const engineMode = supported ? (wgcBridgeReady ? 'live-wgc' : 'baked-loop') : 'unsupported';
      return {
        ...envInfo, ok: envInfo?.ok !== false, dlcInstalled: isSceneDlcInstalled(), renderedCacheDir,
        wgcBridgeReady, wgcBridgePath, liveActiveWorkshopId, engineMode,
        captureBackend: activeBridge?.captureBackend ?? null,
        encoderBackend: activeBridge?.encoderBackend ?? null,
        borderDisabled: typeof activeBridge?.borderDisabled === 'boolean' ? activeBridge.borderDisabled : null,
      };
    }

    if (act === 'we-scene-props-get') {
      const idStr = String(input.workshopId || input.steamId || input.id || '').trim();
      const item = resolveSteamSceneItem(idStr);
      if (!item.ok) return { ok: false, code: item.code, error: item.error, dlcInstalled: isSceneDlcInstalled() };
      const weExe = await detectWeExeSafe();
      const { parsed, saved, values, propsHash, cacheHit, propsSource, hasWeNativeOverrides, weNativeMonitor } = prepareSceneProps(
        item.id,
        item.info.projectJsonPath,
        { lang: input.lang || 'zh-CN', weExe, projectMeta: buildProjectMeta(item.info.projectJsonPath, item.itemRealDir) }
      );
      return {
        ok: true, workshopId: item.id, steamId: item.id, title: parsed.title || item.info.title || '',
        schema: parsed.properties, properties: parsed.properties, defaults: parsed.defaults, saved, values, propsHash,
        propsSource, hasWeNativeOverrides, weNativeMonitor,
        cached: Boolean(cacheHit), bakedPath: cacheHit ? cacheHit.realPath : null,
        dlcInstalled: isSceneDlcInstalled(), warnings: parsed.warnings,
      };
    }

    const buildPropsMutationResp = (itemId, parsed, vals, propsSource, hasWeNativeOverrides, weNativeMonitor, livePreviewResult) => {
      const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, vals) : { ...vals };
      const propsHash = weBridge.computePropertiesHash(wePayload);
      const cacheHit = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${itemId}_${propsHash}.mp4`), renderedCacheDir, validateOpts);
      return {
        ok: true, workshopId: itemId, steamId: itemId, values: vals, properties: vals,
        propsSource, hasWeNativeOverrides: Boolean(hasWeNativeOverrides), weNativeMonitor: weNativeMonitor || null,
        propsHash, cached: Boolean(cacheHit.ok), bakedPath: cacheHit.ok ? cacheHit.realPath : null,
        dlcInstalled: isSceneDlcInstalled(), livePreviewApplied: Boolean(livePreviewResult?.ok),
        ...(livePreviewResult ? { livePreviewResult } : {}),
      };
    };

    const applyLivePreviewIfMatch = async (itemId, diffPayload, delayMs) => {
      const br = wgcRunner?.getActiveBridge?.() || null;
      const match = Boolean(br && br.workshopId === itemId && br.state !== 'WARM_STANDBY');
      if (!isSceneDlcInstalled() || !Object.keys(diffPayload).length || !((match && input.livePreview !== false) || (!br && input.livePreview === true))) return null;
      return weBridge.applyPropertiesDebounced(itemId, diffPayload, { delayMs, persist: false, windowTitle: input.windowTitle || br?.windowTitle });
    };

    if (act === 'we-scene-props-sync-we') {
      const item = resolveSteamSceneItem(input.workshopId || input.steamId || input.id);
      if (!item.ok) return { ok: false, code: item.code, error: item.error };
      const parsed = parseWeProjectProperties(item.info.projectJsonPath, { lang: input.lang || 'zh-CN' }), weExe = await detectWeExeSafe(), meta = buildProjectMeta(item.info.projectJsonPath, item.itemRealDir);
      const prevLoaded = propsStore.load(item.id, { parsedSchema: parsed, weExe, projectMeta: meta }), synced = propsStore.syncFromWeNative(item.id, { parsedSchema: parsed, weExe, projectMeta: meta });
      if (!synced.ok) return { ok: false, code: synced.code || 'we-native-overrides-not-found', error: synced.error || 'No native Wallpaper Engine overrides found for this wallpaper', workshopId: item.id, steamId: item.id, hasWeNativeOverrides: false };
      const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, synced.values) : { ...synced.values };
      const defWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, parsed.defaults) : {};
      const diffPayload = computeDiffApplyProps(parsed, wePayload, defWe, { baselineOverrides: prevLoaded?.saved || null });
      const livePreviewResult = await applyLivePreviewIfMatch(item.id, diffPayload, input.delayMs ?? 0);
      return buildPropsMutationResp(item.id, parsed, synced.values, 'we-imported', true, synced.weNativeMonitor, livePreviewResult);
    }

    if (act === 'we-scene-props-reset') {
      const item = resolveSteamSceneItem(input.workshopId || input.steamId || input.id);
      if (!item.ok) return { ok: false, code: item.code, error: item.error };
      const parsed = parseWeProjectProperties(item.info.projectJsonPath, { lang: input.lang || 'zh-CN' }), weExe = await detectWeExeSafe();
      const resetRes = propsStore.reset(item.id, { parsedSchema: parsed, weExe, projectMeta: buildProjectMeta(item.info.projectJsonPath, item.itemRealDir) });
      if (!resetRes.ok) return resetRes;
      const defWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, parsed.defaults) : { ...resetRes.values };
      const diffPayload = computeDiffApplyProps(parsed, defWe, defWe, { extraKeys: resetRes.resetKeys });
      const livePreviewResult = await applyLivePreviewIfMatch(item.id, diffPayload, input.delayMs ?? 0);
      return buildPropsMutationResp(item.id, parsed, resetRes.values, 'default', resetRes.hasWeNativeOverrides, resetRes.weNativeMonitor, livePreviewResult);
    }

    if (act === 'we-scene-props-set') {
      if (input.syncFromWe === true) return handleAction('we-scene-props-sync-we', input, safeHooks, opts);
      if (input.reset === true) return handleAction('we-scene-props-reset', input, safeHooks, opts);
      const item = resolveSteamSceneItem(input.workshopId || input.steamId || input.id);
      if (!item.ok) return { ok: false, code: item.code, error: item.error };
      const parsed = parseWeProjectProperties(item.info.projectJsonPath, { lang: input.lang || 'zh-CN' }), weExe = await detectWeExeSafe(), meta = buildProjectMeta(item.info.projectJsonPath, item.itemRealDir);
      const prevVals = propsStore.load(item.id, { parsedSchema: parsed, weExe, projectMeta: meta })?.values || {};
      const incoming = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : {});
      const normalized = parsed.properties.length > 0 ? normalizePropertyValues(parsed, { ...prevVals, ...incoming }) : { ...prevVals, ...incoming };
      const savedEntry = propsStore.save(item.id, normalized, { parsedSchema: parsed, source: 'prism', weExe, projectMeta: meta });
      if (!savedEntry.ok) return savedEntry;
      const wePayload = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, normalized) : normalized;
      const br = wgcRunner?.getActiveBridge?.() || null, liveMatches = Boolean(br && br.workshopId === item.id && br.state !== 'WARM_STANDBY');
      let livePreviewResult = null;
      if (input.livePreview === true && isSceneDlcInstalled() && (!br || liveMatches)) {
        const prevWe = parsed.properties.length > 0 ? buildWeApplyPropertiesPayload(parsed, { ...parsed.defaults, ...prevVals }) : prevVals;
        const previewProps = {};
        if (isPlainObject(input.liveProps) && Object.keys(input.liveProps).length > 0) {
          for (const k of Object.keys(input.liveProps)) if (Object.prototype.hasOwnProperty.call(wePayload, k)) previewProps[k] = wePayload[k];
        } else {
          for (const [k, v] of Object.entries(wePayload)) if (!Object.prototype.hasOwnProperty.call(prevWe, k) || prevWe[k] !== v) previewProps[k] = v;
        }
        if (Object.keys(previewProps).length > 0) {
          livePreviewResult = await weBridge.applyPropertiesDebounced(item.id, previewProps, { delayMs: input.delayMs ?? 100, persist: false, windowTitle: input.windowTitle || br?.windowTitle });
        }
      }
      return buildPropsMutationResp(item.id, parsed, normalized, 'prism', savedEntry.hasWeNativeOverrides, savedEntry.weNativeMonitor, livePreviewResult);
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
      const incoming = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : null);
      const weExe = await detectWeExeSafe(), meta = buildProjectMeta(item.info.projectJsonPath, item.itemRealDir);
      const { wePayload, propsHash } = prepareSceneProps(item.id, item.info.projectJsonPath, {
        lang: input.lang || 'zh-CN', incoming, save: Boolean(incoming), weExe, projectMeta: meta,
      });
      const stopLiveAfterBake = input.stopLiveAfterBake !== false;

      // 1) 优先复用已有烘焙 MP4 缓存（除非显式 force）
      if (!input.force) {
        const cachedCheck = validateBakedSceneVideoPath(path.join(renderedCacheDir, `${item.id}_${propsHash}.mp4`), renderedCacheDir, validateOpts);
        if (cachedCheck.ok) {
          const applied = await applyBakedSceneToSlot({
            workshopId: item.id, bakedPath: cachedCheck.realPath, slot: slotKey,
            activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false, keepLiveScene: !stopLiveAfterBake,
          });
          if (applied.ok && stopLiveAfterBake && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'bake-cached' });
          if (applied.ok && applied.config) await notifyBroadcast(applied.config);
          return {
            ...applied, ok: Boolean(applied.ok), cached: true, status: 'completed', progress: 100,
            applied: Boolean(applied.ok), steamId: item.id, slot: slotKey,
            outputPath: cachedCheck.realPath, bakedPath: cachedCheck.realPath, propsHash, config: applied.config || getConfigSync(slotKey),
          };
        }
      }

      // 2) 若 WGC 桥正在运行（或就绪可启动），先确保激活目标场景并同步属性，再经 WGC 零遮挡录制 MP4；失败时回退 gdigrab
      if (wgcRunner && typeof wgcRunner.requestBakeViaWgc === 'function') {
        let activeWgc = wgcRunner.getActiveBridge?.() || null;
        if (!activeWgc || activeWgc.workshopId !== item.id || activeWgc.state !== 'ACTIVE_STREAMING' || incoming) {
          const envInfo = await weBridge.detectEnvironment(false);
          const wgcReady = envInfo?.supported !== false && Boolean(envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.());
          if (wgcReady && envInfo?.weExe && envInfo?.ffmpegExe) {
            const { diffApplyProps } = prepareSceneProps(item.id, item.info.projectJsonPath, {
              lang: input.lang || 'zh-CN', incoming, save: false, weExe: envInfo.weExe, projectMeta: meta,
            });
            const started = await wgcRunner.startLiveBridge({
              workshopId: item.id, projectJsonPath: item.info.projectJsonPath, weExe: envInfo.weExe, ffmpegExe: envInfo.ffmpegExe,
              preferredEncoder: envInfo.preferredEncoder || 'libx264', width: input.width || 1920, height: input.height || 1080, fps: input.fps || 60,
              savedProps: diffApplyProps, ...(Object.keys(diffApplyProps).length > 0 ? { wePayload: diffApplyProps } : {}), windowTitle: input.windowTitle,
            });
            if (started?.ok) activeWgc = wgcRunner.getActiveBridge?.() || { workshopId: item.id, switchSeq: started.switchSeq };
          }
        }
        if (activeWgc && activeWgc.workshopId === item.id) {
          try { fs.mkdirSync(renderedCacheDir, { recursive: true, mode: 0o700 }); assertNotSymlinkSync(renderedCacheDir, 'render cache dir'); } catch {}
          const wgcOutPath = path.join(renderedCacheDir, `${item.id}_${propsHash}.mp4`);
          const preBakeSeq = activeWgc.switchSeq, capturedEpoch = sceneSessionEpoch;
          const wgcBake = await wgcRunner.requestBakeViaWgc({
            outputPath: wgcOutPath, durationSec: input.durationSec || 15,
            onProgress: typeof input.onProgress === 'function' ? input.onProgress : undefined,
          });
          const postWgc = wgcRunner.getActiveBridge?.();
          const sameBakeSession = !isDisposed() && capturedEpoch === sceneSessionEpoch && postWgc?.workshopId === item.id && postWgc?.switchSeq === preBakeSeq;
          if (wgcBake?.ok && sameBakeSession) {
            const finalPath = wgcBake.outputPath || wgcOutPath;
            if (stopLiveAfterBake && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'bake-done' });
            const applied = await applyBakedSceneToSlot({
              workshopId: item.id, bakedPath: finalPath, slot: slotKey,
              activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false, keepLiveScene: !stopLiveAfterBake || !isActiveSlot(slotKey),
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
          } else if (wgcBake?.ok && !sameBakeSession) {
            try { fs.rmSync(wgcBake.outputPath || wgcOutPath, { force: true }); } catch {}
          }
          // 回退 gdigrab 前先停掉占窗 WGC 桥，避免双进程争抢同一窗口标题
          if (wgcRunner.getActiveBridge?.()) await stopLiveBridgeClean({ closeWeWindow: true, standby: false });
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
        const applied = await applyBakedSceneToSlot({
          workshopId: item.id, bakedPath: renderRes.outputPath, slot: slotKey,
          activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false, keepLiveScene: !stopLiveAfterBake,
        });
        if (applied.ok && stopLiveAfterBake && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'bake-cached' });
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
            activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false,
            expectedEpoch: capturedEpoch, keepLiveScene: !stopLiveAfterBake,
          });
          if (applied?.ok && stopLiveAfterBake && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'bake-done' });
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
      const incoming = isPlainObject(input.properties) ? input.properties : (isPlainObject(input.values) ? input.values : null);
      const meta = buildProjectMeta(item.info.projectJsonPath, item.itemRealDir);

      if (mode === 'live-wgc') {
        const activeEffSlot = cfg.syncLightDarkSlot ? 'dark' : (hookTheme ? normalizeSlotName(hookTheme) : slotKey);
        const isSlotActive = (input.autoEnable !== false ? true : Boolean(cfg.enabled)) && slotKey === activeEffSlot;
        if (!isSlotActive) {
          const saved = await savePatch({
            enabled: input.autoEnable !== false ? true : cfg.enabled,
            slots: {
              [slotKey]: { mediaType: 'live-scene', source: { kind: 'steam', steamId: item.id, path: item.info.preview?.realPath || '', mediaType: 'scene', sceneId: item.id, bakedScene: false, scenePendingBake: false } },
            },
          }, { rotateOnPathChange: true, activeTheme: hookTheme || slotKey, keepLiveScene: false });
          const latestCfg = saved?.config || getConfigSync(hookTheme || slotKey);
          if (saved?.ok) await notifyBroadcast(latestCfg);
          return { ...saved, mode: 'live-wgc', engineMode: 'live-wgc', steamId: item.id, slot: slotKey, deferredUntilSlotActive: true, previewPath: item.info.preview?.realPath || '', config: latestCfg };
        }
        if (!wgcRunner || typeof wgcRunner.startLiveBridge !== 'function') {
          return { ok: false, code: 'wgc_runner_unavailable', error: 'WGC runner is unavailable', config: getConfigSync(slotKey) };
        }
        const envInfo = await weBridge.detectEnvironment(false);
        const wgcReady = envInfo?.supported !== false && Boolean(envInfo?.wgcAvailable || wgcRunner.isWgcBridgeReady?.());
        if (!wgcReady) {
          return { ok: false, code: 'wgc_bridge_missing', error: 'WGC bridge executable is not available', config: getConfigSync(slotKey) };
        }
        const { diffApplyProps } = prepareSceneProps(item.id, item.info.projectJsonPath, {
          lang: input.lang || 'zh-CN', incoming, save: Boolean(incoming), weExe: envInfo?.weExe || '', projectMeta: meta,
        });
        const startRes = await wgcRunner.startLiveBridge({
          workshopId: item.id, projectJsonPath: item.info.projectJsonPath, projectDir: item.itemRealDir || '',
          weExe: envInfo?.weExe, ffmpegExe: envInfo?.ffmpegExe, preferredEncoder: envInfo?.preferredEncoder || 'libx264',
          width: input.width || 1920, height: input.height || 1080, fps: input.fps || 60, savedProps: diffApplyProps,
          ...(Object.keys(diffApplyProps).length > 0 ? { wePayload: diffApplyProps } : {}), windowTitle: input.windowTitle,
        });
        if (!startRes?.ok) {
          return { ...(startRes || { ok: false, code: 'wgc_start_failed', error: 'Failed to start WGC live bridge' }), mode: 'live-wgc', steamId: item.id, slot: slotKey, config: getConfigSync(slotKey) };
        }
        const liveScene = buildLiveSceneDescriptor(startRes, item.id);
        setLiveSlotState?.(slotKey, liveScene);
        const saved = await savePatch({
          enabled: input.autoEnable !== false ? true : cfg.enabled,
          slots: {
            [slotKey]: {
              mediaType: 'live-scene',
              source: { kind: 'steam', steamId: item.id, path: item.info.preview?.realPath || '', mediaType: 'scene', sceneId: item.id, bakedScene: false, scenePendingBake: false },
            },
          },
        }, { rotateOnPathChange: true, activeTheme: hostTheme || slotKey, keepLiveScene: true });
        if (!saved?.ok) {
          await stopLiveBridgeClean({ closeWeWindow: true, standby: false });
          return { ...saved, mode: 'live-wgc', steamId: item.id, slot: slotKey };
        }
        const latestCfg = saved.config || getConfigSync(slotKey);
        await notifyBroadcast(latestCfg);
        return {
          ...saved, ok: true, mode: 'live-wgc', engineMode: 'live-wgc', steamId: item.id, slot: slotKey,
          liveScene, previewPath: item.info.preview?.realPath || '', config: latestCfg,
        };
      }

      // mode === 'baked-loop'
      const weExe = await detectWeExeSafe();
      const { propsHash, cacheHit } = prepareSceneProps(item.id, item.info.projectJsonPath, {
        lang: input.lang || 'zh-CN', incoming, save: Boolean(incoming), weExe, projectMeta: meta,
      });
      if (cacheHit && !input.force) {
        const applied = await applyBakedSceneToSlot({
          workshopId: item.id, bakedPath: cacheHit.realPath, slot: slotKey,
          activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false,
        });
        if (applied.ok && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'switch-baked' });
        const latestCfg = applied.config || getConfigSync(slotKey);
        if (applied.ok) await notifyBroadcast(latestCfg);
        return {
          ...applied, ok: Boolean(applied.ok), mode: 'baked-loop', engineMode: 'baked-loop', cached: true,
          applied: Boolean(applied.ok), steamId: item.id, slot: slotKey, bakedPath: cacheHit.realPath, propsHash, config: latestCfg,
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
      const applied = await applyBakedSceneToSlot({
        workshopId: idStr, bakedPath, slot: slotKey, activeTheme: hostTheme || slotKey, autoEnable: input.autoEnable !== false, keepLiveScene: input.stopLiveAfterBake === false,
      });
      if (applied.ok && input.stopLiveAfterBake !== false && isActiveSlot(slotKey)) await stopLiveBridgeClean({ closeWeWindow: true, standby: false, reason: 'apply-baked' });
      if (applied.ok && applied.config) await notifyBroadcast(applied.config);
      return applied;
    }

    if (act === 'we-scene-close') {
      if (input.cancelRender === true) { wgcRunner?.cancelBake?.('we_scene_close'); await weBridge.cancelRender(); }
      clearLiveSlotState?.();
      if (wgcRunner && typeof wgcRunner.stopLiveBridge === 'function') return { ok: true, closed: true, ...(await wgcRunner.stopLiveBridge({ closeWeWindow: true })) };
      return weBridge.closeSceneWindow(input.windowTitle);
    }

    return null;
  }

  const reconcileActiveLiveScene = createWeSceneReconciler({
    isDisposed, isTestEnv, hasLiveReconcileMocks, allowMockWgcReady, getConfig, getActiveTheme, normalizeSlotName, getLiveSceneState,
    setLiveSlotState, toPublicLiveScene, getSlotMediaUrl, wgcRunner, weBridge, isSceneDlcInstalled, resolveSteamSceneItem,
    prepareSceneProps, buildProjectMeta, buildLiveSceneDescriptor, stopLiveBridgeClean,
  });

  function clearPending() { pendingApplyByJobId.clear(); }

  return { propsStore, isSceneDlcInstalled, isPathUnderRenderedCache, prepareSceneProps, inspectScenePropsAndCache, reconcileActiveLiveScene, handleAction, clearPending, invalidatePendingSceneOps };
}
