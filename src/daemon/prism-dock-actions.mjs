import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { getDefaultArchiveDir } from '../../sidecars/daemon/conversation-archive.mjs';
import { assertNotSymlinkSync, writeFileAtomicSync } from './fs-atomic.mjs';
import { createSnapshot, diffSnapshot, listSnapshots, restoreSnapshot } from './config-snapshot-service.mjs';
import { clearAiModuleApiKeys, disableModule, enableModule, getDlcLifecycleStatus, getModulesCatalog, readDockWidthPx, setModuleDlcEnabled, undoModuleDisable } from './module-lifecycle-service.mjs';
import { createLlmProfilesService } from './llm-profiles-service.mjs';
import { resolveWallpaperLifecycleOptions, stopWallpaperRuntime } from './wallpaper-runtime-lifecycle.mjs';
import { formatDockHumanError } from './dock-human-errors.mjs';
import { isAutomatedTestRuntime } from './pid-lock.mjs';

const require = createRequire(import.meta.url);
const { CONFIG_SCHEMA, DEFAULT_CONFIG, reconcileConfigAliases, validateConfigEntry } = require('../config/schema.cjs');
const LLM_CACHE = new Map();
const RESET_SNAPSHOTS = new Map();
const SENSITIVE_KEY = /(?:key|token|secret|password|auth)/i;
const FAILURE_CODES = /^[a-z][a-z0-9_-]{0,63}$/i;
const LEGACY_RESET_KEYS = (
  'language palette themeOverride lightPreset darkAuraStyle motionLevel performanceMode targetFps ' +
  'telemetryModule telemetryQuotaMode effortSliderModule effortMemory periodicModelPicker thoughtTranslate thoughtTrigger thoughtView ' +
  'homeLayout homeRipple homeGlow convRipple composerRestyle placeholderStyle mascot logoInk sidebarRestyle sidebarCompact ' +
  'sidebarNavFold projectPartitions smoothCaret scrollBottomMotion contextMenu accentTone cornerStyle chatFont codeFont ' +
  'codeLigatures ambientIntensity darkAura omniModule linkTarget sidebarStudio hostLocalization autoUpdate updateChannel ' +
  'autoArchiveOnExit pollIntervalMs themeId showDownloadableContent hiddenDockTabs prismDockPinned'
).split(' ');

const isObject = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const validPreference = (key, value) => !SENSITIVE_KEY.test(key) && validateConfigEntry(key, value);

function safeConfig(cfg) {
  return Object.fromEntries(Object.entries(cfg).filter(([key, value]) => validPreference(key, value)));
}

const DLC_MANIFEST_MISMATCH_CODES = new Set([
  'dlc_undeclared_file', 'dlc_integrity_missing', 'dlc_integrity_failed',
  'sha256_mismatch', 'invalid_manifest_json', 'missing_pack_manifest',
]);
const DLC_ZIP_TOO_LARGE_CODES = new Set(['zip_archive_too_large', 'zip_size_limit_exceeded', 'payload_too_large']);

export function withDockHumanError(result, locale, action) {
  if (result?.ok !== false) return result;
  const { stack: _stack, humanError: previous, error, reason, fallback, cleanup, ...details } = result;
  const code = [details.code, error, reason].find((value) => typeof value === 'string' && FAILURE_CODES.test(value));
  const rawFriendly = (previous?.code || code)?.replaceAll('-', '_');
  let friendlyCode = rawFriendly;
  if (['EACCES', 'EPERM', 'ENOSPC', 'EROFS', 'EIO'].includes(code)) friendlyCode = 'config_write_failed';
  else if (rawFriendly === 'DLC_CORRUPTED') friendlyCode = 'dlc_integrity_failed';
  else if (rawFriendly === 'dlc_untrusted_engine_binary' || rawFriendly === 'dlc_untrusted_ui_addon') friendlyCode = 'dlc_untrusted_engine_binary';
  else if (rawFriendly === 'dlc_unknown_kind') friendlyCode = 'dlc_unsupported_kind';
  else if (rawFriendly === 'dlc_disallowed_extension') friendlyCode = 'dlc_unsupported_file_type';
  else if (DLC_MANIFEST_MISMATCH_CODES.has(rawFriendly)) friendlyCode = 'dlc_manifest_mismatch';
  else if (DLC_ZIP_TOO_LARGE_CODES.has(rawFriendly)) friendlyCode = 'dlc_zip_too_large';
  else if (rawFriendly === 'pack_http_429' || rawFriendly === 'manifest_http_429') friendlyCode = 'dlc_http_429';
  else if (action.startsWith('dlc-') && (['TimeoutError', 'ETIMEDOUT', 'timeout'].includes(rawFriendly) || /timeout|ETIMEDOUT/i.test(String(error || '')))) {
    friendlyCode = 'dlc_network_timeout';
  }
  if (action.startsWith('host-bridge-')) friendlyCode = 'host_bridge_unavailable';
  const humanError = formatDockHumanError(friendlyCode, details, locale);
  const safeDetail = (value) => {
    if (!isObject(value)) return value;
    const { error: detailError, stack: _detailStack, ...fields } = value;
    return detailError ? { ...fields, error: humanError.message } : fields;
  };
  return {
    ...details,
    code: code || humanError.code,
    ...(typeof reason === 'string' && FAILURE_CODES.test(reason) ? { reason } : {}),
    error: (code && code === error) || error === 'Unknown Prism Dock action' ? error : humanError.message,
    ...(fallback ? { fallback: safeDetail(fallback) } : {}),
    ...(cleanup ? { cleanup: safeDetail(cleanup) } : {}),
    humanError,
  };
}

function resolveSafeArchiveDir(ctx) {
  const raw = typeof ctx?.archiveDir === 'string' && ctx.archiveDir.trim() ? ctx.archiveDir.trim() : getDefaultArchiveDir();
  if (!raw || typeof raw !== 'string' || raw.includes('\0')) throw new Error('Invalid archive directory path');
  const resolved = path.resolve(raw);
  assertNotSymlinkSync(resolved, 'archive directory');
  if (!fs.existsSync(resolved)) fs.mkdirSync(resolved, { recursive: true, mode: 0o700 });
  const st = fs.lstatSync(resolved);
  if (st.isSymbolicLink() || !st.isDirectory()) throw new Error('Archive path is not a regular directory');
  return resolved;
}

async function openArchiveDirectory(ctx) {
  let resolvedDir = '';
  try {
    resolvedDir = resolveSafeArchiveDir(ctx);
  } catch (err) {
    return { ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: String(err?.message || 'open_archive_dir_failed') };
  }
  if (typeof ctx?.openArchiveDirImpl === 'function') {
    try {
      const custom = await ctx.openArchiveDirImpl(resolvedDir);
      if (custom?.ok === false) return { ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: custom.error || 'open_archive_dir_failed' };
      return { ok: true, opened: true, archiveDir: resolvedDir };
    } catch (err) {
      return { ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: String(err?.message || 'open_archive_dir_failed') };
    }
  }
  const plat = ctx?.platform || process.platform;
  const cmdSpec = plat === 'win32'
    ? { cmd: 'explorer.exe', args: [resolvedDir], opts: { windowsHide: false } }
    : plat === 'darwin'
      ? { cmd: 'open', args: [resolvedDir], opts: {} }
      : plat === 'linux'
        ? { cmd: 'xdg-open', args: [resolvedDir], opts: {} }
        : null;
  if (!cmdSpec) return { ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: 'Unsupported platform' };
  const execFn = typeof ctx?.execFileImpl === 'function' ? ctx.execFileImpl : execFile;
  return await new Promise((resolve) => {
    try {
      execFn(cmdSpec.cmd, cmdSpec.args, cmdSpec.opts, (err) => {
        if (!err) { resolve({ ok: true, opened: true, archiveDir: resolvedDir }); return; }
        // Windows explorer.exe frequently returns exit code 1 after opening the folder window cleanly.
        if (plat === 'win32' && err.code === 1 && err.errno === undefined) {
          resolve({ ok: true, opened: true, archiveDir: resolvedDir });
          return;
        }
        resolve({ ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: String(err?.message || 'open_archive_dir_failed') });
      });
    } catch (err) {
      resolve({ ok: false, opened: false, code: 'open_archive_dir_failed', archiveDir: resolvedDir, error: String(err?.message || 'open_archive_dir_failed') });
    }
  });
}

function writeConfig(env, cfg) {
  if (typeof env.ctx.writeConfig === 'function') env.ctx.writeConfig(cfg);
  else {
    const file = path.join(env.baseDir, 'config.json');
    assertNotSymlinkSync(file, 'config.json');
    writeFileAtomicSync(file, JSON.stringify(cfg, null, 2) + '\n', { mode: 0o600 });
  }
  env.markConfig(cfg);
}

function resolveLegacyConfigDir(ctx, configDir) {
  const defaultLegacyDir = isAutomatedTestRuntime() ? configDir : path.join(os.homedir(), '.gemini', 'config');
  return path.resolve(ctx.legacyConfigDir || ctx.rpc?.legacyConfigDir || defaultLegacyDir);
}

function getLlmService({ ctx, configDir }) {
  if (ctx.llmProfilesService) return ctx.llmProfilesService;
  const legacyConfigDir = resolveLegacyConfigDir(ctx, configDir);
  const cacheKey = JSON.stringify([configDir, legacyConfigDir]);
  if (!LLM_CACHE.has(cacheKey)) {
    const services = ctx.channelServices || ctx.rpc?.channelOrchestrator?.services;
    LLM_CACHE.set(cacheKey, createLlmProfilesService({
      configDir,
      legacyConfigDir,
      onLegacyConfigSynced: () => services?.reloadLlmConfig?.(),
    }));
  }
  return LLM_CACHE.get(cacheKey);
}

export function refreshLegacyLlmState(ctx, configDir, thoughtMode) {
  getLlmService({ ctx, configDir }).loadStore(thoughtMode === 'ai' ? 'llm' : thoughtMode);
}

function lifecycleOptions(env, moduleId) {
  const { ctx, baseDir, configDir, getDlcService } = env;
  const service = getDlcService(ctx, baseDir);
  const installedDlcs = service.discoverDlcPacks?.(ctx.dlcOpts || {})?.installed;
  const legacyConfigDir = resolveLegacyConfigDir(ctx, configDir);
  return {
    ...(moduleId === 'wallpaper' ? resolveWallpaperLifecycleOptions(ctx, configDir) : { configDir }),
    legacyConfigDir,
    installedDlcs,
  };
}

export function annotateDlcState(state, baseDir, cfg, configDir) {
  if (state?.ok !== true || !Array.isArray(state.packs)) return state;
  const modules = getModulesCatalog(baseDir, cfg, { configDir, installedDlcs: state.installed });
  const byId = new Map(modules.flatMap(({ attachedDlcs }) => attachedDlcs.map((dlc) => [dlc.id, dlc])));
  const annotate = (pack) => {
    const dlc = byId.get(pack.id) || (pack.installed !== false ? getDlcLifecycleStatus(baseDir, pack, cfg, { configDir, installedDlcs: state.installed }) : null);
    return dlc ? { ...pack, parentModule: dlc.parentModule, verified: dlc.verified, corrupted: dlc.corrupted, enabled: dlc.enabled, disabled: dlc.disabled, sleeping: dlc.sleeping } : pack;
  };
  return { ...state, packs: state.packs.map(annotate), installed: state.installed?.map(annotate) };
}

async function moduleResult(env, result, moduleId, enabled) {
  env.markConfig(result.config);
  if (moduleId === 'wallpaper') {
    if (enabled) {
      const services = env.ctx.rpc?.channelOrchestrator?.services;
      if (services) {
        services._wallpaperStopped = false;
        void services.startWallpaperStudioServer?.()?.catch?.(() => {});
      }
    } else {
      await stopWallpaperRuntime(env.ctx, env.baseDir, env.getWeBridgeService);
    }
  }
  return { ...result, refreshed: await env.refresh() };
}

function beforeResetSnapshot(env, cfg) {
  const scrubbed = safeConfig(cfg);
  const previous = RESET_SNAPSHOTS.get(env.baseDir);
  RESET_SNAPSHOTS.delete(env.baseDir);
  if (previous && Date.now() - previous.timestampMs < 20000 &&
      JSON.stringify(previous.config) === JSON.stringify(scrubbed) &&
      listSnapshots(env.baseDir).some(({ id }) => id === previous.id)) return previous;
  return createSnapshot(env.baseDir, 'before-reset', scrubbed);
}

async function resetPreferences(env, keys, resetWidth = false) {
  const current = env.readConfig();
  const snapshot = beforeResetSnapshot(env, current);
  const patch = Object.fromEntries(keys.map((key) => [key, DEFAULT_CONFIG[key]]));
  const nextCfg = { ...current, ...reconcileConfigAliases(patch) };
  if (resetWidth && isObject(current.features)) {
    nextCfg.features = { ...current.features };
    delete nextCfg.features.dockWidthPx;
  }
  writeConfig(env, nextCfg);
  return {
    ok: true, snapshotId: snapshot.id, appliedKeys: keys, rejectedKeys: [],
    config: safeConfig(nextCfg), refreshed: await env.refresh(),
  };
}

async function importPreferences(env, payload) {
  let raw = payload.config ?? payload.data ?? payload.entries;
  if (typeof raw === 'string' || typeof payload.json === 'string') {
    try { raw = JSON.parse(typeof raw === 'string' ? raw : payload.json); }
    catch { return { ok: false, code: 'invalid_config_json' }; }
  }
  if (isObject(raw?.config) && Object.keys(raw).every((key) => ['version', 'exportedAt', 'config'].includes(key))) raw = raw.config;
  if (!isObject(raw)) return { ok: false, code: 'invalid_config' };
  const entries = Object.entries(raw);
  if (entries.length === LEGACY_RESET_KEYS.length && LEGACY_RESET_KEYS.every((key) => raw[key] === DEFAULT_CONFIG[key])) {
    return resetPreferences(env, LEGACY_RESET_KEYS);
  }
  const patch = {}, appliedKeys = [], rejectedKeys = [];
  for (const [key, value] of entries) {
    if (!validPreference(key, value)) { rejectedKeys.push(key); continue; }
    patch[key] = value;
    appliedKeys.push(key);
  }
  if (!appliedKeys.length) return { ok: false, code: 'empty_config_patch', appliedKeys, rejectedKeys };
  const nextCfg = { ...env.readConfig(), ...reconcileConfigAliases(patch) };
  writeConfig(env, nextCfg);
  return { ok: true, appliedKeys, rejectedKeys, config: safeConfig(nextCfg), refreshed: await env.refresh() };
}

async function llmAction(action, payload, env) {
  const service = getLlmService(env);
  const draft = isObject(payload.profile) ? payload.profile : isObject(payload.draft) ? payload.draft : payload;
  const id = payload.id ?? payload.profileId;
  const target = draft === payload && typeof id === 'string' && payload.baseUrl === undefined && payload.apiKey === undefined &&
    payload.provider === undefined && payload.protocol === undefined && payload.clearApiKey === undefined ? id : draft;
  const opts = { ...env.ctx.llmTestOpts, locale: payload.locale };
  if (Number.isFinite(Number(payload.timeoutMs))) opts.timeoutMs = Number(payload.timeoutMs);
  const configOpts = {
    locale: payload.locale,
    getConfig: env.readConfig,
    writeConfig: (cfg) => { writeConfig(env, cfg); configChanged = true; },
  };
  let configChanged = false;
  let result;
  switch (action) {
    case 'llm-state': return { ok: true, ...service.getSanitizedState() };
    case 'llm-save-profile': return service.saveProfile(draft);
    case 'llm-save-bindings': {
      const bindings = payload.bindings ?? payload.patch ?? payload;
      result = service.saveBindings(bindings, configOpts);
      break;
    }
    case 'llm-test-profile': return service.testProfile(target, opts);
    case 'llm-fetch-models': return service.fetchModels(target, opts);
    case 'llm-validate-and-save': return service.validateAndSaveProfile(draft, { ...opts, skipProbe: (payload.skipProbe ?? draft.skipProbe) === true });
    case 'llm-delete-profile': result = service.deleteProfile(id, configOpts); break;
    case 'llm-disable-profile': result = service.disableProfile(id, configOpts); break;
    case 'llm-set-profile-enabled':
      if (typeof payload.enabled !== 'boolean') return { ok: false, code: 'invalid_enabled' };
      result = service.setProfileEnabled(id, payload.enabled, configOpts);
      break;
    case 'llm-undo-delete': result = service.undoDeleteProfile(payload.undoToken, configOpts); break;
    default: return undefined;
  }
  if (result.ok && configChanged) return { ...result, refreshed: await env.refresh() };
  return result;
}

export async function handleDockActions(action, payload, env) {
  const { baseDir, configDir, ctx } = env;
  if (action.startsWith('llm-')) return llmAction(action, payload, env);
  const moduleId = typeof (payload.moduleId ?? payload.id) === 'string' ? (payload.moduleId ?? payload.id).trim() : '';
  switch (action) {
    case 'get-state':
    case 'dock-state':
    case 'config': {
      const current = env.readConfig();
      return { ok: true, config: safeConfig(current), dockWidthPx: readDockWidthPx(current) };
    }
    case 'dock-set-width': {
      if (typeof payload.widthPx !== 'number' || !Number.isFinite(payload.widthPx)) return { ok: false, code: 'invalid_dock_width' };
      const dockWidthPx = Math.max(380, Math.min(560, Math.round(payload.widthPx)));
      const current = env.readConfig();
      const nextCfg = { ...current, features: { ...current.features, dockWidthPx } };
      writeConfig(env, nextCfg);
      return { ok: true, dockWidthPx, config: safeConfig(nextCfg), refreshed: await env.refresh() };
    }
    case 'modules-catalog':
    case 'module-catalog': {
      const options = lifecycleOptions(env);
      const modules = getModulesCatalog(baseDir, env.readConfig(), options);
      return { ok: true, modules };
    }
    case 'module-disable': {
      const clearApiKeys = moduleId === 'ai' && payload.clearApiKeys === true;
      const result = disableModule(baseDir, moduleId, env.readConfig(), {
        ...lifecycleOptions(env, moduleId), clearCache: payload.clearCache === true, clearApiKeys,
        ...(clearApiKeys ? { resetProfiles: () => getLlmService(env).clearAllApiKeys() } : {}),
      });
      return moduleResult(env, result, moduleId, false);
    }
    case 'module-enable': {
      const result = enableModule(baseDir, moduleId, env.readConfig(), lifecycleOptions(env, moduleId));
      return moduleResult(env, result, moduleId, true);
    }
    case 'module-undo': {
      const result = undoModuleDisable(baseDir, payload.undoToken, env.readConfig(), { configDir });
      return moduleResult(env, result, result.moduleId, result.enabled);
    }
    case 'ai-clear-keys': {
      const result = clearAiModuleApiKeys(baseDir, env.readConfig(), {
        ...lifecycleOptions(env, 'ai'),
        resetProfiles: () => getLlmService(env).clearAllApiKeys({ pauseBindings: true }),
      });
      env.markConfig(result.config);
      return { ...result, refreshed: await env.refresh() };
    }
    case 'archive-and-restart': {
      const runner = typeof ctx.executeRepoAction === 'function'
        ? ctx.executeRepoAction
        : typeof ctx.rpc?.invokeExecuteRepoAction === 'function'
          ? (req) => ctx.rpc.invokeExecuteRepoAction(req)
          : null;
      if (!runner) return { ok: false, code: 'bridge_offline', error: 'Archive service is unavailable' };
      const reqPayload = { ...payload, action: 'archive-and-restart', confirm: payload.confirm === true };
      delete reqPayload._testOverrides;
      delete reqPayload.forceBusy;
      delete reqPayload.convDir;
      delete reqPayload.archiveDir;
      return await runner(reqPayload);
    }
    case 'open-archive-dir': return await openArchiveDirectory(ctx);
    case 'config-patch': {
      const rawEntries = isObject(payload.entries) ? payload.entries : (isObject(payload.patch) ? payload.patch : (isObject(payload.config) ? payload.config : null));
      const patchInput = rawEntries || (typeof payload.key === 'string' ? { [payload.key]: payload.value } : null);
      if (!isObject(patchInput)) return { ok: false, code: 'invalid_config' };
      const orch = ctx.rpc?.channelOrchestrator;
      if (typeof orch?.updateConfigBatchWithResult === 'function') {
        const res = orch.updateConfigBatchWithResult(patchInput);
        if (!res.ok) return { ok: false, code: res.error || 'config_write_failed', config: res.config ? safeConfig(res.config) : safeConfig(env.readConfig()) };
        return { ok: true, config: safeConfig(res.config), refreshed: await env.refresh() };
      }
      const validPatch = {}, appliedKeys = [], rejectedKeys = [];
      for (const [k, v] of Object.entries(patchInput)) {
        if (!validPreference(k, v)) { rejectedKeys.push(k); continue; }
        validPatch[k] = v;
        appliedKeys.push(k);
      }
      if (!appliedKeys.length) return { ok: false, code: 'empty_config_patch', appliedKeys, rejectedKeys };
      const nextCfg = { ...env.readConfig(), ...reconcileConfigAliases(validPatch) };
      try { writeConfig(env, nextCfg); } catch { return { ok: false, code: 'config_write_failed', config: safeConfig(env.readConfig()) }; }
      return { ok: true, appliedKeys, rejectedKeys, config: safeConfig(nextCfg), refreshed: await env.refresh() };
    }
    case 'dlc-set-enabled': {
      const id = payload.packId ?? payload.id;
      const baseOpts = lifecycleOptions(env, id === 'wallpaper-scene-engine' ? 'wallpaper' : '');
      const matched = baseOpts.installedDlcs?.find((item) => item?.id === id && item.installed !== false);
      const options = matched?.parentModule === 'wallpaper' && id !== 'wallpaper-scene-engine'
        ? lifecycleOptions(env, 'wallpaper')
        : baseOpts;
      const result = setModuleDlcEnabled(baseDir, id, payload.enabled, env.readConfig(), options);
      if ((id === 'wallpaper-scene-engine' || result.kind === 'engine-dlc') && !payload.enabled) {
        await ctx.rpc?.channelOrchestrator?.services?._lazyWallpaperService?.suspendSceneDlc?.();
      }
      return moduleResult(env, result, result.autoEnabledParent, true);
    }
    case 'snapshot-list': return { ok: true, snapshots: listSnapshots(baseDir) };
    case 'snapshot-create': {
      const reason = typeof payload.reason === 'string' ? payload.reason : 'manual';
      const current = env.readConfig();
      const snapshot = createSnapshot(baseDir, reason, reason === 'before-reset' ? safeConfig(current) : current);
      if (reason === 'before-reset') {
        RESET_SNAPSHOTS.set(baseDir, snapshot);
        setTimeout(() => {
          if (RESET_SNAPSHOTS.get(baseDir) === snapshot) RESET_SNAPSHOTS.delete(baseDir);
        }, 20000).unref();
      }
      return { ok: true, id: snapshot.id, snapshot };
    }
    case 'snapshot-diff':
      if (!payload.id) return { ok: false, code: 'snapshot_id_required' };
      return { ok: true, diff: diffSnapshot(baseDir, payload.id, env.readConfig()) };
    case 'snapshot-restore': {
      if (!payload.id) return { ok: false, code: 'snapshot_id_required' };
      const result = restoreSnapshot(baseDir, payload.id);
      env.markConfig(result.config);
      return { ok: true, id: result.id, config: result.config, refreshed: await env.refresh() };
    }
    case 'config-export':
      return { ok: true, version: 1, exportedAt: new Date().toISOString(), config: safeConfig(env.readConfig()) };
    case 'config-import': return importPreferences(env, payload);
    case 'config-reset':
    case 'config-reset-preferences':
      return resetPreferences(env, Object.keys(CONFIG_SCHEMA).filter((key) => Object.hasOwn(DEFAULT_CONFIG, key) && validPreference(key, DEFAULT_CONFIG[key])), true);
    default: return undefined;
  }
}
