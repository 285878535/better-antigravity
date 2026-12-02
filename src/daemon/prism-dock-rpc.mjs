import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { sanitizeSecretText } from '../../sidecars/daemon/redact.mjs';
import { PRISM_DOCK_MAX_PAYLOAD_BYTES } from './constants.mjs';
import { formatJsonArgForEval, writeFileAtomicSync } from './fs-atomic.mjs';
import { createSnapshot, diffSnapshot, listSnapshots, restoreSnapshot } from './config-snapshot-service.mjs';
import { ALLOWED_DOCK_MODULES, PROTECTED_CORE_MODULES, cleanupWallpaperSceneDlcOnUninstall, disableModule, enableModule } from './module-lifecycle-service.mjs';
import { createLlmProfilesService } from './llm-profiles-service.mjs';
import { createDlcManagerService } from './dlc-manager-service.mjs';
import { createWeBridgeService } from './wallpaper-we-bridge.mjs';
import { resolveWallpaperLifecycleOptions, stopWallpaperRuntime } from './wallpaper-runtime-lifecycle.mjs';
const require = createRequire(import.meta.url);
const { CONFIG_SCHEMA, DEFAULT_CONFIG, reconcileConfigAliases, validateConfigEntry } = require('../config/schema.cjs');
const { CHANNEL_STATIC_SPECS } = require('../channels/registry.cjs');
const { HOST_SETTINGS_BRIDGE_SPEC, buildLiveBridgeProbeExpression } = require('../compat/host-settings-bridge.cjs');
const { buildMascotStageBundleExpression, buildWePropsBundleExpression, buildWpGalleryBundleExpression } = require('../channels/builders-prism-dock.cjs');
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SENSITIVE_KEY_RE = /(?:key|token|secret|password|auth)/i;
const DOCK_RPC_LLM_CACHE = new WeakMap();
const DOCK_RPC_DLC_CACHE = new WeakMap();
const DOCK_RPC_WE_BRIDGE_CACHE = new WeakMap();

const MODULE_OVERHEAD_DEFINITIONS = Object.freeze([
  Object.freeze({ id: 'appearance', tier: 'core', removable: false, channelIds: Object.freeze(['homeStudio', 'periodicPicker']), hostDependencies: Object.freeze(['document.documentElement[data-theme]', '.agy-home', '[data-testid="model-selector-trigger"]']) }),
  Object.freeze({ id: 'workspace', tier: 'core', removable: false, channelIds: Object.freeze(['omni', 'sidebar', 'inlineDiff', 'telemetry', 'effortSlider', 'workbenchEnhancer', 'contextMenu', 'projectPartitions']), hostDependencies: Object.freeze(['.agy-shell', '[data-testid="conversation-view"]', '[data-testid="agent-input-box"]']) }),
  Object.freeze({ id: 'system', tier: 'core', removable: false, channelIds: Object.freeze(['settings', 'hostI18n', 'swarmI18n']), hostDependencies: Object.freeze(['[role="dialog"]', 'config.json', 'backups/snapshots/']) }),
  Object.freeze({ id: 'wallpaper', tier: 'optional', removable: true, channelIds: Object.freeze(['wallpaper']), hostDependencies: Object.freeze(['__agPrismWallpaperCall', 'obsidian-prism-wallpaper.json', 'wallpapers/']) }),
  Object.freeze({ id: 'mascot', tier: 'optional', removable: true, channelIds: Object.freeze(['mascot']), hostDependencies: Object.freeze(['[data-testid="agent-input-box"]', 'dual-mascot-rig']) }),
  Object.freeze({ id: 'ai', tier: 'optional', removable: true, channelIds: Object.freeze(['thought', 'suggester']), hostDependencies: Object.freeze(['__agPrismThoughtCall', '__agPrismSuggestCall', 'llm-profiles.json']) }),
]);

const isPlainObject = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
function resolveBaseDir(ctx) {
  if (typeof ctx.baseDir === 'string' && ctx.baseDir.trim()) return path.resolve(ctx.baseDir.trim());
  const orchRoot = ctx.rpc?.channelOrchestrator?._rootDir;
  if (typeof orchRoot === 'string' && orchRoot.trim()) return path.resolve(orchRoot.trim());
  const cdp = ctx.cdp || ctx.rpc?.getCdp?.();
  if (typeof cdp?.CONFIG_PATH === 'string' && cdp.CONFIG_PATH.trim()) return path.dirname(path.resolve(cdp.CONFIG_PATH));
  return process.cwd();
}
function resolveConfigDir(ctx, baseDir) {
  return typeof ctx.configDir === 'string' && ctx.configDir.trim() ? path.resolve(ctx.configDir.trim()) : baseDir;
}
function readCurrentConfig(ctx, baseDir) {
  if (typeof ctx.readConfig === 'function') {
    const c = ctx.readConfig();
    if (isPlainObject(c)) return { ...DEFAULT_CONFIG, ...c };
  }
  const cdp = ctx.cdp || ctx.rpc?.getCdp?.();
  if (typeof cdp?.readConfig === 'function') {
    try { const c = cdp.readConfig(); if (isPlainObject(c)) return { ...DEFAULT_CONFIG, ...c }; } catch {}
  }
  const cfgPath = path.join(baseDir, 'config.json');
  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''));
      if (isPlainObject(parsed)) return { ...DEFAULT_CONFIG, ...parsed };
    }
  } catch {}
  return { ...DEFAULT_CONFIG };
}
function markSelfWriteAndInvalidate(ctx, nextCfg) {
  try { ctx.rpc?.channelOrchestrator?._configFingerprintTracker?.recordSelfWrite?.(nextCfg); } catch {}
  try { (ctx.cdp || ctx.rpc?.getCdp?.())?.invalidateConfigCache?.(); } catch {}
}
async function triggerBroadcastRefresh(ctx) {
  if (typeof ctx.broadcastConfigRefresh === 'function') { await ctx.broadcastConfigRefresh(); return true; }
  if (typeof ctx.rpc?.invokeBroadcastConfigRefresh === 'function') { await ctx.rpc.invokeBroadcastConfigRefresh(); return true; }
  if (typeof ctx.rpc?.channelOrchestrator?.broadcastConfigRefresh === 'function') { await ctx.rpc.channelOrchestrator.broadcastConfigRefresh(); return true; }
  return false;
}
function getLlmService(ctx, configDir) {
  if (ctx.llmProfilesService) return ctx.llmProfilesService;
  if (ctx.rpc && typeof ctx.rpc === 'object') {
    const cached = DOCK_RPC_LLM_CACHE.get(ctx.rpc);
    if (cached && cached.configDir === configDir) return cached.svc;
    const svc = createLlmProfilesService({ configDir });
    DOCK_RPC_LLM_CACHE.set(ctx.rpc, { configDir, svc });
    return svc;
  }
  return createLlmProfilesService({ configDir });
}
function getDlcService(ctx, baseDir) {
  if (ctx.dlcManagerService) return ctx.dlcManagerService;
  const dlcOpts = { baseDir, ...(ctx.dlcDir ? { dlcDir: ctx.dlcDir } : {}), ...(ctx.dlcOpts || {}) };
  if (ctx.rpc && typeof ctx.rpc === 'object' && !ctx.dlcDir && !ctx.dlcOpts) {
    const cached = DOCK_RPC_DLC_CACHE.get(ctx.rpc);
    if (cached && cached.baseDir === baseDir) return cached.svc;
    const svc = createDlcManagerService(dlcOpts);
    DOCK_RPC_DLC_CACHE.set(ctx.rpc, { baseDir, svc });
    return svc;
  }
  return createDlcManagerService(dlcOpts);
}
function getWeBridgeService(ctx, baseDir, dlcDirOverride = '') {
  if (ctx.weBridgeService) return ctx.weBridgeService;
  const dlcDir = dlcDirOverride || ctx.dlcDir || ctx.dlcOpts?.dlcDir || path.join(baseDir, 'dlc');
  const opts = { baseDir, dlcDir, ...(isPlainObject(ctx.weBridgeOpts) ? ctx.weBridgeOpts : {}) };
  if (ctx.rpc && typeof ctx.rpc === 'object' && !ctx.weBridgeOpts) {
    const cacheKey = `${baseDir}|${dlcDir}`;
    const cached = DOCK_RPC_WE_BRIDGE_CACHE.get(ctx.rpc);
    if (cached && cached.cacheKey === cacheKey) return cached.svc;
    const svc = createWeBridgeService(opts);
    DOCK_RPC_WE_BRIDGE_CACHE.set(ctx.rpc, { cacheKey, svc });
    return svc;
  }
  return createWeBridgeService(opts);
}

const DOCK_WE_SCENE_MUTATING = new Set(['we-scene-switch-mode', 'we-scene-apply-baked']);

async function handleWeSceneAction(act, payload, ctx, _baseDir) {
  const wpSvc = typeof ctx.rpc?.channelOrchestrator?.ensureWallpaperService === 'function'
    ? await ctx.rpc.channelOrchestrator.ensureWallpaperService().catch(() => null)
    : null;
  if (!wpSvc || typeof wpSvc.handleAction !== 'function') {
    return { ok: false, code: 'wallpaper_service_unavailable', error: 'Wallpaper service is unavailable' };
  }
  let broadcasted = false;
  const res = await wpSvc.handleAction(act, payload, {
    onConfigChanged: async (cfgSnap) => {
      broadcasted = true;
      await triggerBroadcastRefresh(ctx);
      if (typeof ctx.onWallpaperConfigChanged === 'function') {
        await Promise.resolve(ctx.onWallpaperConfigChanged(cfgSnap)).catch(() => {});
      }
    },
  });
  if (!broadcasted && res?.ok && (DOCK_WE_SCENE_MUTATING.has(act) || (act === 'we-scene-render' && res.applied === true))) {
    await triggerBroadcastRefresh(ctx);
  }
  return res;
}

async function evalInHostContext(ctx, expression, timeoutMs = 3500) {
  if (typeof ctx.evaluateInHost === 'function') return ctx.evaluateInHost(expression, timeoutMs);
  const entry = ctx.entry;
  if (!entry || !entry.session || entry.session.closed) {
    return { ok: false, fallbackToNative: true, reason: 'no_active_host_session' };
  }
  const params = { expression, returnByValue: true, awaitPromise: false };
  if (typeof ctx.executionContextId === 'number' && ctx.executionContextId > 0) params.contextId = ctx.executionContextId;
  const res = await entry.session.send('Runtime.evaluate', params, timeoutMs);
  if (res?.exceptionDetails) return { ok: false, fallbackToNative: true, reason: 'host_eval_exception' };
  return res?.result?.value;
}

function buildSafeConfigExport(cfg) {
  const out = {};
  for (const key of Object.keys(CONFIG_SCHEMA)) {
    if (FORBIDDEN_KEYS.has(key) || SENSITIVE_KEY_RE.test(key)) continue;
    if (Object.prototype.hasOwnProperty.call(cfg, key) && validateConfigEntry(key, cfg[key])) out[key] = cfg[key];
  }
  return out;
}

function buildModuleOverheadReport(cfg) {
  const specMap = new Map(CHANNEL_STATIC_SPECS.map((s) => [s.id, s]));
  const hiddenSet = new Set(String(cfg.hiddenDockTabs || '').split(',').map((s) => s.trim()).filter(Boolean));
  const modules = MODULE_OVERHEAD_DEFINITIONS.map((def) => {
    const channels = def.channelIds
      .map((cid) => specMap.get(cid))
      .filter(Boolean)
      .map((ch) => ({ id: ch.id, channelNumber: ch.channelNumber, label: ch.label, budgetBytes: ch.budgetBytes, configKeys: [...ch.configKeys] }));
    const totalBudgetBytes = channels.reduce((sum, ch) => sum + (Number(ch.budgetBytes) || 0), 0);
    return {
      id: def.id, tier: def.tier, removable: def.removable,
      enabled: def.removable ? !hiddenSet.has(def.id) : true,
      channels, totalBudgetBytes, hostDependencies: [...def.hostDependencies],
    };
  });
  return { ok: true, coreModules: [...PROTECTED_CORE_MODULES], optionalModules: [...ALLOWED_DOCK_MODULES], modules };
}

function buildToggleThinkingExpression(nextVal) {
  const arg = typeof nextVal === 'boolean' ? String(nextVal) : 'undefined';
  const cfgJson = JSON.stringify({
    ignored: HOST_SETTINGS_BRIDGE_SPEC.ignoredAncestors,
    selectors: HOST_SETTINGS_BRIDGE_SPEC.showThinking.selectors,
    controlSelector: HOST_SETTINGS_BRIDGE_SPEC.showThinking.controlSelector,
    terms: Object.values(HOST_SETTINGS_BRIDGE_SPEC.showThinking.labelKeywords).flat().map((s) => s.toLowerCase()),
  });
  return `(() => { const b = window.__agPrismHostSettingsBridge || globalThis.__agPrismHostSettingsBridge; if (b && typeof b.toggleShowThinking === 'function') return b.toggleShowThinking(document, ${arg}); const c = ${cfgJson}, nextVal = ${arg}; const qsa = (s) => { try { return Array.from(document.querySelectorAll(s)); } catch { return []; } }; const ign = (e) => c.ignored.some((s) => { try { return Boolean(e.closest(s)); } catch { return false; } }); const vis = (e) => !(!e || e.hidden || e.getAttribute('aria-hidden') === 'true'); const chk = (e) => { for (const a of ['aria-checked','aria-pressed','data-checked']) { const v = e.getAttribute(a); if (v === 'true') return true; if (v === 'false') return false; } return typeof e.checked === 'boolean' ? e.checked : null; }; let node = null, sel = ''; for (const s of c.selectors) { const h = qsa(s).find((n) => !ign(n) && vis(n)); if (h) { node = h; sel = s; break; } } if (!node) { node = qsa(c.controlSelector).find((e) => !ign(e) && vis(e) && c.terms.some((k) => ((e.getAttribute('aria-label') || '') + ' ' + (e.textContent || '')).toLowerCase().includes(k))); sel = node ? 'semantic:showThinking' : ''; } if (!node) return { ok: false, fallbackToNative: true, reason: 'anchor_missing' }; const cur = chk(node); if (cur === null) return { ok: false, fallbackToNative: true, reason: 'state_unreadable', selector: sel }; if (typeof nextVal === 'boolean' && cur === nextVal) return { ok: true, checked: cur, fallbackToNative: false, selector: sel }; if (typeof node.click !== 'function') return { ok: false, fallbackToNative: true, reason: 'not_clickable', selector: sel }; node.click(); const after = chk(node); const desired = typeof nextVal === 'boolean' ? nextVal : !cur; return after === desired ? { ok: true, checked: after, fallbackToNative: false, selector: sel } : { ok: false, fallbackToNative: true, reason: 'state_unchanged', checked: after, selector: sel }; })()`;
}

function buildOpenNativeSettingsExpression() {
  const cfgJson = JSON.stringify({
    ignored: HOST_SETTINGS_BRIDGE_SPEC.ignoredAncestors,
    selectors: HOST_SETTINGS_BRIDGE_SPEC.openNativeSettings.selectors,
    iconSelectors: HOST_SETTINGS_BRIDGE_SPEC.openNativeSettings.iconSelectors,
    triggerSelector: HOST_SETTINGS_BRIDGE_SPEC.openNativeSettings.triggerSelector,
    terms: Object.values(HOST_SETTINGS_BRIDGE_SPEC.openNativeSettings.labelKeywords).flat().map((s) => s.toLowerCase()),
  });
  return `(() => { const b = window.__agPrismHostSettingsBridge || globalThis.__agPrismHostSettingsBridge; if (b && typeof b.openNativeSettings === 'function') return b.openNativeSettings(document); const c = ${cfgJson}; const qsa = (s) => { try { return Array.from(document.querySelectorAll(s)); } catch { return []; } }; const ign = (e) => c.ignored.some((s) => { try { return Boolean(e.closest(s)); } catch { return false; } }); const vis = (e) => !(!e || e.hidden || e.disabled || e.getAttribute('aria-hidden') === 'true' || e.getAttribute('aria-disabled') === 'true'); for (const s of c.selectors) { const h = qsa(s).find((n) => !ign(n) && vis(n)); if (h && typeof h.click === 'function') { h.click(); return { ok: true, method: 'selector', selector: s, fallbackToNative: false }; } } const ts = new Set(c.terms); for (const e of qsa(c.triggerSelector)) { if (ign(e) || !vis(e) || typeof e.click !== 'function') continue; const ic = c.iconSelectors.find((s) => { try { return Boolean(e.querySelector(s)); } catch { return false; } }); if (ic) { e.click(); return { ok: true, method: 'icon', selector: ic, fallbackToNative: false }; } if ([e.getAttribute('aria-label'), e.getAttribute('title'), e.textContent].some((x) => ts.has(String(x || '').replace(/\\s+/g, ' ').trim().toLowerCase()))) { e.click(); return { ok: true, method: 'semantic-label', selector: 'semantic:openNativeSettings', fallbackToNative: false }; } } return { ok: false, fallbackToNative: true, reason: 'trigger_missing' }; })()`;
}

/** 执行 Prism Dock 单一 RPC 动作，所有错误均经脱敏处理。 */
export async function executePrismDockAction(action, actionPayload = {}, ctx = {}) {
  const act = typeof action === 'string' ? action.trim() : '';
  const payload = isPlainObject(actionPayload) ? actionPayload : {};
  const baseDir = resolveBaseDir(ctx);
  const configDir = resolveConfigDir(ctx, baseDir);

  try {
    switch (act) {
      case 'snapshot-list': return { ok: true, snapshots: listSnapshots(baseDir) };
      case 'snapshot-create': {
        const snap = createSnapshot(baseDir, typeof payload.reason === 'string' ? payload.reason : 'manual', readCurrentConfig(ctx, baseDir));
        return { ok: true, id: snap.id, snapshot: snap };
      }
      case 'snapshot-diff': {
        const id = typeof payload.id === 'string' ? payload.id.trim() : '';
        if (!id) return { ok: false, error: 'Snapshot id is required' };
        return { ok: true, diff: diffSnapshot(baseDir, id, readCurrentConfig(ctx, baseDir)) };
      }
      case 'snapshot-restore': {
        const id = typeof payload.id === 'string' ? payload.id.trim() : '';
        if (!id) return { ok: false, error: 'Snapshot id is required' };
        const res = restoreSnapshot(baseDir, id);
        markSelfWriteAndInvalidate(ctx, res.config);
        return { ok: true, id: res.id, config: res.config, refreshed: await triggerBroadcastRefresh(ctx) };
      }
      case 'module-disable': {
        const moduleId = typeof (payload.moduleId ?? payload.id) === 'string' ? String(payload.moduleId ?? payload.id).trim() : '';
        const clearCache = payload.clearCache === true, clearApiKeys = payload.clearApiKeys === true;
        const llmSvc = moduleId === 'ai' && clearApiKeys ? getLlmService(ctx, configDir) : null;
        const lifecycleOptions = moduleId === 'wallpaper' ? resolveWallpaperLifecycleOptions(ctx, configDir) : { configDir };
        const res = disableModule(baseDir, moduleId, readCurrentConfig(ctx, baseDir), {
          ...lifecycleOptions, clearCache, clearApiKeys, ...(llmSvc ? { resetProfiles: () => llmSvc.clearAllApiKeys() } : {}),
        });
        markSelfWriteAndInvalidate(ctx, res.config);
        if (moduleId === 'wallpaper') await stopWallpaperRuntime(ctx, baseDir, getWeBridgeService);
        return { ...res, refreshed: await triggerBroadcastRefresh(ctx) };
      }
      case 'module-enable': {
        const moduleId = typeof (payload.moduleId ?? payload.id) === 'string' ? String(payload.moduleId ?? payload.id).trim() : '';
        const lifecycleOptions = moduleId === 'wallpaper' ? resolveWallpaperLifecycleOptions(ctx, configDir) : { configDir };
        const res = enableModule(baseDir, moduleId, readCurrentConfig(ctx, baseDir), lifecycleOptions);
        markSelfWriteAndInvalidate(ctx, res.config);
        if (moduleId === 'wallpaper') {
          const services = ctx.rpc?.channelOrchestrator?.services;
          if (services) {
            services._wallpaperStopped = false;
            void services.startWallpaperStudioServer?.()?.catch?.(() => {});
          }
        }
        return { ...res, refreshed: await triggerBroadcastRefresh(ctx) };
      }
      case 'llm-state': return { ok: true, ...getLlmService(ctx, configDir).getSanitizedState() };
      case 'llm-save-profile': return getLlmService(ctx, configDir).saveProfile(isPlainObject(payload.profile) ? payload.profile : isPlainObject(payload.draft) ? payload.draft : payload);
      case 'llm-delete-profile': return getLlmService(ctx, configDir).deleteProfile(payload.id ?? payload.profileId);
      case 'llm-save-bindings': return getLlmService(ctx, configDir).saveBindings(isPlainObject(payload.bindings) ? payload.bindings : isPlainObject(payload.patch) ? payload.patch : payload);
      case 'llm-test-profile': {
        const target = typeof payload.id === 'string' && !payload.baseUrl && !payload.apiKey ? payload.id
          : typeof payload.profileId === 'string' && !payload.baseUrl && !payload.apiKey ? payload.profileId
            : isPlainObject(payload.profile) ? payload.profile : isPlainObject(payload.draft) ? payload.draft : payload;
        const safeOpts = { ...(ctx.llmTestOpts || {}), ...(Number.isFinite(Number(payload.timeoutMs)) ? { timeoutMs: Number(payload.timeoutMs) } : {}) };
        return await getLlmService(ctx, configDir).testProfile(target, safeOpts);
      }
      case 'dlc-state': {
        const cfg = readCurrentConfig(ctx, baseDir);
        const showDownloadableContent = payload.showDownloadableContent !== undefined ? Boolean(payload.showDownloadableContent) : cfg.showDownloadableContent !== false;
        return await getDlcService(ctx, baseDir).getDlcState({ showDownloadableContent, ...(ctx.dlcOpts || {}) });
      }
      case 'dlc-theme-manifest': {
        const cfg = readCurrentConfig(ctx, baseDir);
        const rawTid = payload.themeId ?? payload.id;
        const themeId = typeof rawTid === 'string' && rawTid.trim() ? rawTid.trim() : cfg.themeId || 'classic';
        return { ok: true, themeId, manifest: getDlcService(ctx, baseDir).getThemeManifest(themeId, ctx.dlcOpts || {}) };
      }
      case 'dlc-install': {
        // 严禁透传不可信 CDP/RPC 客户端提交的 payload.packMeta / payload.manifest，强制走官方 DLC_MANIFEST_URL 校验或本地正版 WE 桥
        const safeDlcOpts = isPlainObject(ctx.dlcOpts) ? { ...ctx.dlcOpts } : {};
        delete safeDlcOpts.packMeta;
        delete safeDlcOpts.manifest;
        const packId = payload.packId ?? payload.id;
        if (payload.localBridge === true || payload.mode === 'local-we-bridge') {
          const res = getDlcService(ctx, baseDir).installLocalEngineDlc(packId, safeDlcOpts);
          if (res?.ok) await triggerBroadcastRefresh(ctx);
          return res;
        }
        const remoteRes = await getDlcService(ctx, baseDir).installRemotePack(packId, safeDlcOpts);
        if (remoteRes?.ok) await triggerBroadcastRefresh(ctx);
        return remoteRes;
      }
      case 'dlc-install-status': {
        const packId = payload.packId ?? payload.id ?? 'wallpaper-scene-engine';
        return getDlcService(ctx, baseDir).getInstallStatus(packId, ctx.dlcOpts || {});
      }
      case 'dlc-import-zip': {
        const importRes = getDlcService(ctx, baseDir).importOfflineZip(payload.zipPath ?? payload.path, {
          ...(ctx.dlcOpts || {}), ...(typeof payload.expectedSha256 === 'string' ? { expectedSha256: payload.expectedSha256 } : {}),
        });
        if (importRes?.ok) await triggerBroadcastRefresh(ctx);
        return importRes;
      }
      case 'dlc-uninstall': {
        const packId = typeof (payload.packId ?? payload.id) === 'string' ? String(payload.packId ?? payload.id).trim() : '';
        const dlcOpts = isPlainObject(ctx.dlcOpts) ? { ...ctx.dlcOpts } : {};
        if (packId === 'wallpaper-scene-engine') {
          const dlcDir = ctx.dlcDir || dlcOpts.dlcDir || path.join(baseDir, 'dlc');
          const wpSvc = typeof ctx.rpc?.channelOrchestrator?.ensureWallpaperService === 'function'
            ? await ctx.rpc.channelOrchestrator.ensureWallpaperService().catch(() => null)
            : null;
          let bridgeCleanup = null;
          const runBridgeCleanup = async () => {
            if (bridgeCleanup) return;
            if (wpSvc && typeof wpSvc.cleanupSceneDlc === 'function') bridgeCleanup = await wpSvc.cleanupSceneDlc();
            else if (wpSvc?.weBridge?.cleanupForUninstall) bridgeCleanup = await wpSvc.weBridge.cleanupForUninstall();
            else bridgeCleanup = await getWeBridgeService(ctx, baseDir, dlcDir)?.cleanupForUninstall?.();
          };
          const res = await getDlcService(ctx, baseDir).uninstallPack(packId, { ...dlcOpts, onBeforeUninstall: runBridgeCleanup });
          if (!bridgeCleanup) await runBridgeCleanup();
          const lifecycleOptions = resolveWallpaperLifecycleOptions(ctx, configDir);
          const lifecycleCleanup = cleanupWallpaperSceneDlcOnUninstall(baseDir, { ...lifecycleOptions, dlcDir });
          return { ...res, bridgeCleanup, lifecycleCleanup, refreshed: await triggerBroadcastRefresh(ctx) };
        }
        return await getDlcService(ctx, baseDir).uninstallPack(packId, dlcOpts);
      }
      case 'we-scene-env':
      case 'we-scene-props-get':
      case 'we-scene-props-set':
      case 'we-scene-props-sync-we':
      case 'we-scene-props-reset':
      case 'we-scene-render':
      case 'we-scene-render-status':
      case 'we-scene-apply-baked':
      case 'we-scene-switch-mode':
      case 'we-scene-viewport':
      case 'we-scene-close':
        return await handleWeSceneAction(act, payload, ctx, baseDir);
      case 'host-bridge-spec': return { ok: true, spec: HOST_SETTINGS_BRIDGE_SPEC };
      case 'host-bridge-probe': {
        const probe = await evalInHostContext(ctx, buildLiveBridgeProbeExpression(), 3500);
        if (isPlainObject(probe) && Array.isArray(probe.entries)) return { ok: true, probe, fallbackToNative: probe.status === 'UNAVAILABLE' };
        return { ok: true, fallbackToNative: true, probe: { advisory: true, nonGating: true, status: 'UNAVAILABLE', entries: [] } };
      }
      case 'host-bridge-toggle-thinking': {
        const nextVal = typeof payload.nextVal === 'boolean' ? payload.nextVal : typeof payload.value === 'boolean' ? payload.value : undefined;
        const res = await evalInHostContext(ctx, buildToggleThinkingExpression(nextVal), 3500);
        return isPlainObject(res) ? { ok: Boolean(res.ok), ...res } : { ok: false, fallbackToNative: true, reason: 'anchor_missing' };
      }
      case 'host-bridge-open-settings': {
        const res = await evalInHostContext(ctx, buildOpenNativeSettingsExpression(), 3500);
        return isPlainObject(res) ? { ok: Boolean(res.ok), ...res } : { ok: false, fallbackToNative: true, reason: 'trigger_missing' };
      }
      case 'mascot-stage-open': {
        const expr = buildMascotStageBundleExpression({ rootDir: baseDir });
        if (!expr) return { ok: false, fallbackToNative: true, reason: 'stage_bundle_missing' };
        const res = await evalInHostContext(ctx, expr, 6000);
        if (isPlainObject(res)) {
          if (res.ok && res.hasStageEngine !== false) {
            return { ok: true, injected: res.injected !== false, reused: Boolean(res.reused), hasStageEngine: true, ...(res.codeHash ? { codeHash: res.codeHash } : {}) };
          }
          return { ok: false, fallbackToNative: true, reason: String(res.reason || res.error || 'stage_inject_failed') };
        }
        return { ok: false, fallbackToNative: true, reason: 'stage_eval_empty' };
      }
      case 'we-scene-props-open': {
        const expr = buildWePropsBundleExpression({ rootDir: baseDir });
        if (!expr) return { ok: false, reason: 'we_props_bundle_missing' };
        const res = await evalInHostContext(ctx, expr, 6000);
        if (isPlainObject(res)) {
          if (res.ok && res.hasWeProps !== false) {
            return { ok: true, injected: res.injected !== false, reused: Boolean(res.reused), hasWeProps: true, ...(res.codeHash ? { codeHash: res.codeHash } : {}) };
          }
          return { ok: false, reason: String(res.reason || res.error || 'we_props_inject_failed') };
        }
        return { ok: false, reason: 'we_props_eval_empty' };
      }
      case 'wp-gallery-open': {
        const expr = buildWpGalleryBundleExpression({ rootDir: baseDir });
        if (!expr) return { ok: false, reason: 'wp_gallery_bundle_missing' };
        const res = await evalInHostContext(ctx, expr, 6000);
        if (isPlainObject(res)) {
          if (res.ok && res.hasWpGallery !== false) {
            return { ok: true, injected: res.injected !== false, reused: Boolean(res.reused), hasWpGallery: true, ...(res.codeHash ? { codeHash: res.codeHash } : {}) };
          }
          return { ok: false, reason: String(res.reason || res.error || 'wp_gallery_inject_failed') };
        }
        return { ok: false, reason: 'wp_gallery_eval_empty' };
      }
      case 'config-export':
        return { ok: true, version: 1, exportedAt: new Date().toISOString(), config: buildSafeConfigExport(readCurrentConfig(ctx, baseDir)) };
      case 'config-import': {
        let rawObj = payload.config ?? payload.data ?? payload.entries;
        if (typeof rawObj === 'string') { try { rawObj = JSON.parse(rawObj); } catch { return { ok: false, error: 'Invalid config JSON' }; } }
        else if (typeof payload.json === 'string') { try { rawObj = JSON.parse(payload.json); } catch { return { ok: false, error: 'Invalid config JSON' }; } }
        if (isPlainObject(rawObj) && isPlainObject(rawObj.config) && Object.keys(rawObj).every((k) => ['version', 'exportedAt', 'config'].includes(k))) rawObj = rawObj.config;
        if (!isPlainObject(rawObj)) return { ok: false, error: 'Imported config must be a JSON object' };
        const validPatch = {}, appliedKeys = [], rejectedKeys = [];
        for (const [k, v] of Object.entries(rawObj)) {
          if (FORBIDDEN_KEYS.has(k) || SENSITIVE_KEY_RE.test(k) || !validateConfigEntry(k, v)) { rejectedKeys.push(k); continue; }
          validPatch[k] = v; appliedKeys.push(k);
        }
        if (appliedKeys.length === 0) return { ok: false, error: 'No valid configuration entries to import', appliedKeys, rejectedKeys };
        const nextCfg = { ...readCurrentConfig(ctx, baseDir), ...reconcileConfigAliases(validPatch) };
        if (typeof ctx.writeConfig === 'function') ctx.writeConfig(nextCfg);
        else writeFileAtomicSync(path.join(baseDir, 'config.json'), JSON.stringify(nextCfg, null, 2) + '\n', { mode: 0o600 });
        markSelfWriteAndInvalidate(ctx, nextCfg);
        return { ok: true, appliedKeys, rejectedKeys, config: buildSafeConfigExport(nextCfg), refreshed: await triggerBroadcastRefresh(ctx) };
      }
      case 'module-overhead': return buildModuleOverheadReport(readCurrentConfig(ctx, baseDir));
      default: return { ok: false, error: `Unknown prism dock action: ${act || 'empty'}` };
    }
  } catch (err) {
    return { ok: false, ...(err?.code ? { code: String(err.code) } : {}), error: sanitizeSecretText(err?.message || String(err || 'prism_dock_error')) };
  }
}

/** 处理主帧 `__agPrismDockCall` CDP 绑定调用（含主帧隔离、载荷上限校验与结果回调）。 */
export async function handlePrismDockBinding(rpc, entry, payload, executionContextId, { isTrustedHostContext, resolveTrustedBroadcastContextId, sendFireAndForgetEval } = {}) {
  if (typeof isTrustedHostContext !== 'function' || typeof resolveTrustedBroadcastContextId !== 'function' || typeof sendFireAndForgetEval !== 'function') return;
  const expectedDocGen = typeof entry?.sidebarDocument === 'number' ? entry.sidebarDocument : null;
  const expectedContext = typeof executionContextId === 'number' ? entry?.contextFrames?.get?.(executionContextId) : undefined;
  const checkCtx = () => isTrustedHostContext(entry, executionContextId, expectedDocGen, {
    expectedContext, stopped: Boolean(rpc?.channelOrchestrator && !rpc.channelOrchestrator.isRunning?.()),
  });
  if (!checkCtx()) return;
  if (typeof payload !== 'string' || payload.length > PRISM_DOCK_MAX_PAYLOAD_BYTES || Buffer.byteLength(payload, 'utf8') > PRISM_DOCK_MAX_PAYLOAD_BYTES) return;
  let parsed;
  try { parsed = JSON.parse(payload); } catch { return; }
  if (!isPlainObject(parsed)) return;
  const reqId = Number.isSafeInteger(parsed.id) && parsed.id >= 0 ? parsed.id : null;
  const action = typeof parsed.action === 'string' ? parsed.action.trim() : '';
  let actionPayload = {};
  if (isPlainObject(parsed.payload)) actionPayload = parsed.payload;
  else if (isPlainObject(parsed.input)) actionPayload = parsed.input;
  else { actionPayload = { ...parsed }; delete actionPayload.id; delete actionPayload.action; }
  const result = await executePrismDockAction(action, actionPayload, { rpc, entry, executionContextId });
  if (reqId !== null && checkCtx()) {
    const safeId = Number(reqId) | 0;
    const resolveExpr = `(() => { const r = ${formatJsonArgForEval(result)}; if (typeof window.__agPrismDockResolve === 'function') window.__agPrismDockResolve(${safeId}, r); else if (window.__agPrismDockBridge && typeof window.__agPrismDockBridge.resolve === 'function') window.__agPrismDockBridge.resolve(${safeId}, r); })()`;
    await sendFireAndForgetEval(entry.session, resolveExpr, executionContextId);
  }
  return result;
}
