import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { getDefaultArchiveDir } from '../../sidecars/daemon/conversation-archive.mjs';
import { invalidateAllProxyFetchCaches, parseProxyUrl, validateProxyUrl } from '../../sidecars/daemon/proxy-fetch.mjs';
import { assertNotSymlinkSync, writeFileAtomicSync } from './fs-atomic.mjs';
import { withCrossProcessConfigLock } from './llm-legacy-sync.mjs';
import { createSnapshot, diffSnapshot, listSnapshots, restoreSnapshot } from './config-snapshot-service.mjs';
import { clearAiModuleApiKeys, disableModule, enableModule, getDlcLifecycleStatus, getModulesCatalog, readDockWidthPx, setModuleDlcEnabled, undoModuleDisable } from './module-lifecycle-service.mjs';
import { createLlmProfilesService } from './llm-profiles-service.mjs';
import { resolveWallpaperLifecycleOptions, stopWallpaperRuntime } from './wallpaper-runtime-lifecycle.mjs';
import { detectActiveThemeFromConfig } from './wallpaper-theme-rpc.mjs';
import { formatDockHumanError } from './dock-human-errors.mjs';
import { dismissStorageGuardBanners } from './storage-guard-coordinator.mjs';
import { isAutomatedTestRuntime } from './pid-lock.mjs';

const require = createRequire(import.meta.url);
const { CONFIG_SCHEMA, DEFAULT_CONFIG, createFreshInstallConfig, reconcileConfigAliases, validateConfigEntry } = require('../config/schema.cjs');
const LLM_CACHE = new Map();
const RESET_SNAPSHOTS = new Map();
const WP_LIFECYCLE_GEN = new Map();
const WP_LIFECYCLE_CHAIN = new Map();
const DOCK_TAB_ORDER = ['wallpaper', 'mascot', 'ai'];
const SENSITIVE_KEY = /(?:key|token|secret|password|auth)/i;
const FAILURE_CODES = /^[a-z][a-z0-9_-]{0,63}$/i;
const LEGACY_RESET_KEYS = [...new Set((
  'language lang palette themeOverride lightPreset darkAuraStyle motionLevel performanceMode targetFps ' +
  'telemetryModule telemetryQuotaMode telemetryMetrics telemetrySpeedCard telemetryCardOrder ' +
  'effortSliderModule effortMemory periodicModelPicker thoughtTranslate thoughtTrigger thoughtView ' +
  'homeLayout homeMode homeRipple homeGlow convRipple ripple composerRestyle composer placeholderStyle promptStyle ' +
  'mascot logoInk sidebarRestyle sidebar sidebarCompact sidebarNavFold projectPartitions scrollBottomMotion smoothCaret ' +
  'contextMenu accentTone cornerStyle uiFontSize userBubbleStyle permissionIconTone chatFont chatFontCustom ' +
  'codeFont codeFontCustom codeLigatures ambientIntensity darkAura omniModule linkTarget sidebarStudio ' +
  'hostLocalization autoUpdate updateChannel autoArchiveOnExit pollIntervalMs configVersion themeId ' +
  'showDownloadableContent hiddenDockTabs prismDockPinned sidePanelVerticalTabs customCss uiFont uiFontCustom ' +
  'terminalFont terminalFontCustom promptEnhancer contextGuard compactThreshold storageGuard ignoreReducedMotion'
).split(' '))];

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
  const prevCode = typeof previous?.code === 'string' && FAILURE_CODES.test(previous.code) ? previous.code : code;
  const rawFriendly = prevCode?.replaceAll('-', '_');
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
  } else if (['TimeoutError', 'ETIMEDOUT', 'timeout'].includes(rawFriendly)) {
    friendlyCode = 'timeout';
  }
  if (action.startsWith('host-bridge-')) friendlyCode = 'host_bridge_unavailable';
  const hasRichPrev = Boolean(
    (!action || action.startsWith('llm-'))
    && isObject(previous)
    && typeof previous.what === 'string' && previous.what
    && typeof previous.why === 'string' && previous.why
    && typeof previous.action === 'string' && previous.action
    && typeof previous.message === 'string' && previous.message
  );
  const humanError = hasRichPrev ? previous : formatDockHumanError(friendlyCode, details, locale);
  const safeDetail = (value) => {
    if (!isObject(value)) return value;
    const { error: detailError, stack: _detailStack, ...fields } = value;
    return detailError ? { ...fields, error: humanError.message } : fields;
  };
  return {
    ...details,
    code: code || humanError.code,
    ...(typeof reason === 'string' && FAILURE_CODES.test(reason) ? { reason } : {}),
    error: (code && code === error) || error === 'Unknown Prism Dock action' || (hasRichPrev && typeof error === 'string' && error)
      ? error
      : humanError.message,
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

function resolveServices(ctx) {
  return ctx?.channelServices || ctx?.rpc?.channelOrchestrator?.services || null;
}

function resolveLogger(ctx) {
  if (typeof ctx?.logger?.log === 'function') return (m) => ctx.logger.log(m);
  if (typeof ctx?.rpc?.channelOrchestrator?._log === 'function') return (m) => ctx.rpc.channelOrchestrator._log(m);
  if (typeof ctx?.channelServices?._log === 'function') return (m) => ctx.channelServices._log(m);
  if (typeof ctx?.log === 'function') return (m) => ctx.log(m);
  return null;
}

function getLlmService({ ctx, configDir }) {
  if (ctx.llmProfilesService) return ctx.llmProfilesService;
  const legacyConfigDir = resolveLegacyConfigDir(ctx, configDir);
  const cacheKey = JSON.stringify([configDir, legacyConfigDir]);
  const services = resolveServices(ctx);
  const logger = resolveLogger(ctx);
  let entry = LLM_CACHE.get(cacheKey);
  if (!entry) {
    const servicesRef = { current: services };
    const loggerRef = { current: logger };
    const service = createLlmProfilesService({
      configDir,
      legacyConfigDir,
      logger: (msg) => loggerRef.current?.(msg),
      onLegacyConfigSynced: () => servicesRef.current?.reloadLlmConfig?.(),
    });
    entry = { service, servicesRef, loggerRef };
    LLM_CACHE.set(cacheKey, entry);
  } else {
    if (services) entry.servicesRef.current = services;
    if (logger) entry.loggerRef.current = logger;
  }
  return entry.service;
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
    const key = env.baseDir || '';
    const gen = (WP_LIFECYCLE_GEN.get(key) || 0) + 1;
    WP_LIFECYCLE_GEN.set(key, gen);
    const prev = WP_LIFECYCLE_CHAIN.get(key) || Promise.resolve();
    const run = prev.catch(() => {}).then(async () => {
      if (WP_LIFECYCLE_GEN.get(key) !== gen) return;
      const services = resolveServices(env.ctx);
      if (enabled) {
        if (services) {
          services._wallpaperStopped = false;
          await services.startWallpaperStudioServer?.()?.catch?.(() => {});
        }
      } else {
        await stopWallpaperRuntime(env.ctx, env.baseDir, env.getWeBridgeService);
      }
    }).finally(() => {
      if (WP_LIFECYCLE_CHAIN.get(key) === run) WP_LIFECYCLE_CHAIN.delete(key);
    });
    WP_LIFECYCLE_CHAIN.set(key, run);
    await run;
  }
  return { ...result, refreshed: await env.refresh() };
}

async function syncFeaturesAndAiAfterConfigWrite(env, cfg, { persistIfChanged = true, preserveExplicitDisabledFeatures = false } = {}) {
  const nextCfg = { ...cfg };
  const hiddenSet = new Set(String(nextCfg.hiddenDockTabs || '').split(',').map((s) => s.trim()).filter(Boolean));
  const prevFeatures = isObject(nextCfg.features) ? nextCfg.features : {};
  let changed = false;
  if (preserveExplicitDisabledFeatures) {
    if (prevFeatures.ai === false && !hiddenSet.has('ai')) { hiddenSet.add('ai'); changed = true; }
    if (prevFeatures.wallpaper === false && !hiddenSet.has('wallpaper')) { hiddenSet.add('wallpaper'); changed = true; }
    if (changed) {
      nextCfg.hiddenDockTabs = [
        ...DOCK_TAB_ORDER.filter((t) => hiddenSet.has(t)),
        ...[...hiddenSet].filter((t) => !DOCK_TAB_ORDER.includes(t)),
      ].join(',');
    }
  }
  const wantAi = !hiddenSet.has('ai');
  const wantWp = !hiddenSet.has('wallpaper');
  if (prevFeatures.ai !== wantAi || prevFeatures.wallpaper !== wantWp) {
    nextCfg.features = { ...prevFeatures, ai: wantAi, wallpaper: wantWp };
    changed = true;
  }
  if (changed && persistIfChanged) writeConfig(env, nextCfg);
  const services = resolveServices(env.ctx);
  if (typeof services?.syncOptionalServices === 'function') {
    await Promise.resolve(services.syncOptionalServices(nextCfg)).catch(() => {});
  }
  try {
    refreshLegacyLlmState(env.ctx, env.configDir, nextCfg.features?.ai === false ? 'off' : nextCfg.thoughtTranslate);
  } catch {}
  try { services?.reloadLlmConfig?.(); } catch {}
  return nextCfg;
}

async function reconcileWallpaperThemeAfterPatch(ctx, patchInput, nextCfg) {
  if (!Object.hasOwn(patchInput, 'themeOverride') && !Object.hasOwn(patchInput, 'skin') && !Object.hasOwn(patchInput, 'theme')) return;
  const services = resolveServices(ctx);
  if (services?._wallpaperStopped) return;
  const wpSvc = services?._lazyWallpaperService;
  if (typeof wpSvc?.reconcileActiveLiveScene !== 'function') return;
  const hasSkin = Object.hasOwn(patchInput, 'skin');
  const cfgOv = nextCfg?.themeOverride;
  const det = detectActiveThemeFromConfig({ readConfig: () => nextCfg });
  const activeTheme = !hasSkin && (!cfgOv || cfgOv === 'auto') && (ctx?.rpc?._lastHostTheme === 'light' || ctx?.rpc?._lastHostTheme === 'dark')
    ? ctx.rpc._lastHostTheme
    : det;
  await wpSvc.reconcileActiveLiveScene('theme-change', { activeTheme }).catch(() => {});
}

function resolveThoughtProxyFile(env) {
  const services = resolveServices(env.ctx);
  const thoughtFile = env.ctx?.thoughtConfigFile
    || services?._lazyThoughtService?.configFile
    || env.ctx?.thoughtService?.configFile
    || path.join(resolveLegacyConfigDir(env.ctx, env.configDir), 'obsidian-prism-thought.json');
  return { thoughtFile, services };
}

function maskDockProxyUrl(rawProxy) {
  const s = String(rawProxy || '').trim();
  if (!s) return '';
  const parsed = parseProxyUrl(s);
  if (!parsed) return '';
  const hostPart = parsed.hostname.includes(':') ? `[${parsed.hostname}]` : parsed.hostname;
  return parsed.username || parsed.password
    ? `${parsed.protocol}//••••@${hostPart}:${parsed.port}`
    : `${parsed.protocol}//${hostPart}:${parsed.port}`;
}

function readThoughtProxySnapshot(thoughtFile) {
  if (!fs.existsSync(thoughtFile)) {
    return { ok: true, exists: false, rawObj: {}, proxyMode: 'auto', customProxyUrl: '', maskedProxyUrl: '', hasProxyCredentials: false };
  }
  assertNotSymlinkSync(thoughtFile, 'obsidian-prism-thought.json');
  const rawText = fs.readFileSync(thoughtFile, 'utf8');
  if (!rawText.trim()) {
    return { ok: true, exists: true, rawObj: {}, proxyMode: 'auto', customProxyUrl: '', maskedProxyUrl: '', hasProxyCredentials: false };
  }
  let parsedJson;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, exists: true, rawObj: {}, proxyMode: 'auto', customProxyUrl: '', maskedProxyUrl: '', hasProxyCredentials: false };
  }
  if (!isObject(parsedJson)) {
    return { ok: false, exists: true, rawObj: {}, proxyMode: 'auto', customProxyUrl: '', maskedProxyUrl: '', hasProxyCredentials: false };
  }
  const proxyMode = ['auto', 'custom', 'direct'].includes(parsedJson.proxyMode) ? parsedJson.proxyMode : 'auto';
  const customProxyUrl = typeof parsedJson.customProxyUrl === 'string' ? parsedJson.customProxyUrl.trim() : '';
  const parsedProxy = customProxyUrl ? parseProxyUrl(customProxyUrl) : null;
  return {
    ok: true,
    exists: true,
    rawObj: parsedJson,
    proxyMode,
    customProxyUrl,
    maskedProxyUrl: customProxyUrl ? maskDockProxyUrl(customProxyUrl) : '',
    hasProxyCredentials: Boolean(parsedProxy && (parsedProxy.username || parsedProxy.password)),
  };
}

function syncResidentThoughtProxyState(env, services, proxyMode, customProxyUrl) {
  for (const svc of [env.ctx?.thoughtService, services?._lazyThoughtService, services?._suggesterTranslator]) {
    if (!svc) continue;
    if (svc._config && typeof svc._config === 'object') {
      svc._config.proxyMode = proxyMode;
      svc._config.customProxyUrl = customProxyUrl;
    }
    try { svc.invalidateProxyCache?.(); } catch {}
  }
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

async function dismissStorageGuardIfDisabled(ctx, prevCfg, nextCfg) {
  const offNow = nextCfg?.storageGuard === 'off' || nextCfg?.storageGuard === false;
  const offBefore = prevCfg?.storageGuard === 'off' || prevCfg?.storageGuard === false;
  if (!offNow || offBefore) return;
  if (ctx?.rpc?.updateStorageSubsystem) {
    ctx.rpc.updateStorageSubsystem._storageGuardBannerShownAt = 0;
    ctx.rpc.updateStorageSubsystem._storageGuardEpoch = Number(ctx.rpc.updateStorageSubsystem._storageGuardEpoch || 0) + 1;
  }
  if (ctx?.rpc?.sessionRegistry?.sessions && !ctx?.rpc?.channelOrchestrator) {
    await dismissStorageGuardBanners(ctx.rpc.sessionRegistry.sessions);
  }
}

async function resetPreferences(env, keys, resetWidth = false) {
  const current = env.readConfig();
  const snapshot = beforeResetSnapshot(env, current);
  const isFreshV2 = Number(current?.configVersion) >= 2;
  const baseDefaults = isFreshV2 ? createFreshInstallConfig() : DEFAULT_CONFIG;
  const patch = Object.fromEntries(keys.map((key) => [key, baseDefaults[key]]));
  if (isFreshV2) patch.configVersion = Math.max(2, Number(current.configVersion) || 2);
  const nextCfg = { ...current, ...reconcileConfigAliases(patch) };
  const baseFeatures = isObject(current.features) ? { ...current.features } : {};
  if (resetWidth) delete baseFeatures.dockWidthPx;
  const hiddenSet = new Set(String(nextCfg.hiddenDockTabs || '').split(',').map((s) => s.trim()).filter(Boolean));
  nextCfg.features = isFreshV2
    ? { ...baseFeatures, wallpaper: !hiddenSet.has('wallpaper'), mascot: !hiddenSet.has('mascot'), ai: !hiddenSet.has('ai') }
    : { ...baseFeatures, ai: !hiddenSet.has('ai'), wallpaper: !hiddenSet.has('wallpaper') };
  writeConfig(env, nextCfg);
  const syncedCfg = await syncFeaturesAndAiAfterConfigWrite(env, nextCfg);
  await dismissStorageGuardIfDisabled(env.ctx, current, syncedCfg);
  return {
    ok: true, snapshotId: snapshot.id, appliedKeys: keys, rejectedKeys: [],
    config: safeConfig(syncedCfg), refreshed: await env.refresh(),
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
  if (
    (entries.length === LEGACY_RESET_KEYS.length && LEGACY_RESET_KEYS.every((key) => raw[key] === DEFAULT_CONFIG[key]))
    || (entries.length === 55 && entries.every(([k, v]) => LEGACY_RESET_KEYS.includes(k) && v === DEFAULT_CONFIG[k]))
  ) {
    return resetPreferences(env, entries.length === 55 ? entries.map(([k]) => k) : LEGACY_RESET_KEYS);
  }
  const patch = {}, appliedKeys = [], rejectedKeys = [];
  for (const [key, value] of entries) {
    if (!validPreference(key, value)) { rejectedKeys.push(key); continue; }
    patch[key] = value;
    appliedKeys.push(key);
  }
  if (!appliedKeys.length) return { ok: false, code: 'empty_config_patch', appliedKeys, rejectedKeys };
  const prevCfg = env.readConfig();
  const nextCfg = { ...prevCfg, ...reconcileConfigAliases(patch) };
  writeConfig(env, nextCfg);
  const preserveExplicitDisabledFeatures = Object.hasOwn(raw, 'features') || !Object.hasOwn(raw, 'hiddenDockTabs');
  const syncedCfg = await syncFeaturesAndAiAfterConfigWrite(env, nextCfg, { preserveExplicitDisabledFeatures });
  await dismissStorageGuardIfDisabled(env.ctx, prevCfg, syncedCfg);
  return { ok: true, appliedKeys, rejectedKeys, config: safeConfig(syncedCfg), refreshed: await env.refresh() };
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
    case 'llm-save-profile': result = await service.saveProfile(draft); break;
    case 'llm-save-bindings': {
      const bindings = payload.bindings ?? payload.patch ?? payload;
      result = await service.saveBindings(bindings, configOpts);
      break;
    }
    case 'llm-test-profile': return service.testProfile(target, opts);
    case 'llm-fetch-models': return service.fetchModels(target, opts);
    case 'llm-validate-and-save':
      result = await service.validateAndSaveProfile(draft, {
        ...opts,
        skipProbe: (payload.skipProbe ?? draft.skipProbe) === true,
        clearStaleOverrides: (payload.clearStaleOverrides ?? draft.clearStaleOverrides) === true,
      });
      break;
    case 'llm-delete-profile': result = await service.deleteProfile(id, configOpts); break;
    case 'llm-disable-profile': result = await service.disableProfile(id, configOpts); break;
    case 'llm-set-profile-enabled':
      if (typeof payload.enabled !== 'boolean') return { ok: false, code: 'invalid_enabled' };
      result = await service.setProfileEnabled(id, payload.enabled, configOpts);
      break;
    case 'llm-undo-delete': result = await service.undoDeleteProfile(payload.undoToken, configOpts); break;
    default: return undefined;
  }
  if (result?.ok && action !== 'llm-state' && action !== 'llm-test-profile' && action !== 'llm-fetch-models') {
    try { resolveServices(env.ctx)?.reloadLlmConfig?.(); } catch {}
  }
  if (result?.ok && configChanged) return { ...result, refreshed: await env.refresh() };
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
      const services = resolveServices(ctx);
      const result = disableModule(baseDir, moduleId, env.readConfig(), {
        ...lifecycleOptions(env, moduleId), clearCache: payload.clearCache === true, clearApiKeys,
        ...(clearApiKeys ? {
          resetProfiles: () => getLlmService(env).clearAllApiKeys(),
          clearThoughtCache: () => services?._lazyThoughtService?.clearCache?.(),
        } : {}),
      });
      if (clearApiKeys) { try { services?.reloadLlmConfig?.(); } catch {} }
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
      const services = resolveServices(ctx);
      const result = clearAiModuleApiKeys(baseDir, env.readConfig(), {
        ...lifecycleOptions(env, 'ai'),
        resetProfiles: () => getLlmService(env).clearAllApiKeys({ pauseBindings: true }),
        clearThoughtCache: () => services?._lazyThoughtService?.clearCache?.(),
      });
      env.markConfig(result.config);
      try { services?.reloadLlmConfig?.(); } catch {}
      return { ...result, refreshed: await env.refresh() };
    }
    case 'proxy-get': {
      if (env.ctx?.thoughtService && !env.ctx.thoughtService.configFile && typeof env.ctx.thoughtService.getSanitizedConfig === 'function') {
        const cfg = env.ctx.thoughtService.getSanitizedConfig();
        return {
          ok: true,
          proxyMode: cfg?.proxyMode || 'auto',
          customProxyUrl: cfg?.customProxyUrl || '',
          hasProxyCredentials: Boolean(cfg?.hasProxyCredentials),
        };
      }
      const { thoughtFile } = resolveThoughtProxyFile(env);
      const snap = readThoughtProxySnapshot(thoughtFile);
      return {
        ok: true,
        proxyMode: snap.proxyMode,
        customProxyUrl: snap.maskedProxyUrl,
        hasProxyCredentials: snap.hasProxyCredentials,
      };
    }
    case 'proxy-save': {
      if (env.ctx?.thoughtService && !env.ctx.thoughtService.configFile && typeof env.ctx.thoughtService.saveConfig === 'function') {
        const services = resolveServices(env.ctx);
        const patch = {};
        if (payload.proxyMode !== undefined) patch.proxyMode = payload.proxyMode;
        if (payload.customProxyUrl !== undefined) patch.customProxyUrl = payload.customProxyUrl;
        const res = env.ctx.thoughtService.saveConfig(patch);
        if (!res?.ok) {
          return {
            ok: false,
            code: 'invalid_proxy_url',
            error: res?.error || 'Invalid proxy URL',
            proxyMode: res?.proxyMode || 'auto',
            customProxyUrl: res?.customProxyUrl || '',
            hasProxyCredentials: Boolean(res?.hasProxyCredentials),
          };
        }
        invalidateAllProxyFetchCaches();
        try { services?.reloadLlmConfig?.(); } catch {}
        try { services?._suggesterTranslator?.invalidateProxyCache?.(); } catch {}
        return {
          ok: true,
          proxyMode: res.proxyMode || 'auto',
          customProxyUrl: res.customProxyUrl || '',
          hasProxyCredentials: Boolean(res.hasProxyCredentials),
        };
      }
      const { thoughtFile, services } = resolveThoughtProxyFile(env);
      const lockTarget = path.join(path.dirname(thoughtFile), 'llm-profiles.json');
      const saveLocked = () => {
        const cur = readThoughtProxySnapshot(thoughtFile);
        if (!cur.ok) {
          return {
            ok: false,
            code: 'invalid_thought_config',
            error: 'Existing obsidian-prism-thought.json is malformed; proxy settings cannot be patched safely',
            proxyMode: 'auto',
            customProxyUrl: '',
            hasProxyCredentials: false,
          };
        }
        let nextCustomProxyUrl = cur.customProxyUrl;
        if (payload.customProxyUrl !== undefined) {
          const rawInputProxy = typeof payload.customProxyUrl === 'string' ? payload.customProxyUrl : '';
          if (/[\r\n\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(rawInputProxy)) {
            return {
              ok: false,
              code: 'invalid_proxy_url',
              error: 'Invalid proxy URL (control characters or newlines are not allowed)',
              proxyMode: cur.proxyMode,
              customProxyUrl: cur.maskedProxyUrl,
              hasProxyCredentials: cur.hasProxyCredentials,
            };
          }
          const trimmed = rawInputProxy.trim();
          if (!trimmed) {
            nextCustomProxyUrl = '';
          } else if (trimmed.includes('••••')) {
            if (cur.customProxyUrl && maskDockProxyUrl(cur.customProxyUrl) === trimmed) {
              nextCustomProxyUrl = cur.customProxyUrl;
            } else {
              return {
                ok: false,
                code: 'invalid_proxy_url',
                error: 'Invalid proxy URL',
                proxyMode: cur.proxyMode,
                customProxyUrl: cur.maskedProxyUrl,
                hasProxyCredentials: cur.hasProxyCredentials,
              };
            }
          } else {
            const checked = validateProxyUrl(rawInputProxy);
            if (!checked.ok) {
              return {
                ok: false,
                code: 'invalid_proxy_url',
                error: checked.error || 'Invalid proxy URL',
                proxyMode: cur.proxyMode,
                customProxyUrl: cur.maskedProxyUrl,
                hasProxyCredentials: cur.hasProxyCredentials,
              };
            }
            nextCustomProxyUrl = trimmed;
          }
        }
        const nextProxyMode = payload.proxyMode !== undefined
          ? (['auto', 'custom', 'direct'].includes(payload.proxyMode) ? payload.proxyMode : cur.proxyMode)
          : payload.customProxyUrl !== undefined
            ? (nextCustomProxyUrl ? 'custom' : (cur.proxyMode === 'direct' ? 'direct' : 'auto'))
            : cur.proxyMode;
        const nextDoc = { ...cur.rawObj, proxyMode: nextProxyMode, customProxyUrl: nextCustomProxyUrl };
        assertNotSymlinkSync(thoughtFile, 'obsidian-prism-thought.json');
        fs.mkdirSync(path.dirname(thoughtFile), { recursive: true });
        writeFileAtomicSync(thoughtFile, JSON.stringify(nextDoc, null, 2) + '\n', { mode: 0o600 });
        return { ok: true, nextProxyMode, nextCustomProxyUrl };
      };
      const primaryLock = path.join(env.configDir, 'llm-profiles.json');
      const writeRes = path.resolve(primaryLock) === path.resolve(lockTarget)
        ? withCrossProcessConfigLock(primaryLock, saveLocked)
        : withCrossProcessConfigLock(primaryLock, () => withCrossProcessConfigLock(lockTarget, saveLocked));
      if (!writeRes?.ok) return writeRes;
      const { nextProxyMode, nextCustomProxyUrl } = writeRes;
      syncResidentThoughtProxyState(env, services, nextProxyMode, nextCustomProxyUrl);
      invalidateAllProxyFetchCaches();
      try { services?.reloadLlmConfig?.(); } catch {}
      const parsedNext = nextCustomProxyUrl ? parseProxyUrl(nextCustomProxyUrl) : null;
      return {
        ok: true,
        proxyMode: nextProxyMode,
        customProxyUrl: nextCustomProxyUrl ? maskDockProxyUrl(nextCustomProxyUrl) : '',
        hasProxyCredentials: Boolean(parsedNext && (parsedNext.username || parsedNext.password)),
      };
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
      const prevCfg = env.readConfig();
      const orch = ctx.rpc?.channelOrchestrator;
      if (typeof orch?.updateConfigBatchWithResult === 'function') {
        const res = orch.updateConfigBatchWithResult(patchInput);
        if (!res.ok) return { ok: false, code: res.error || 'config_write_failed', config: res.config ? safeConfig(res.config) : safeConfig(env.readConfig()) };
        const hasFeatureTouch = Object.hasOwn(patchInput, 'hiddenDockTabs') || Object.hasOwn(patchInput, 'features');
        const outCfg = hasFeatureTouch
          ? await syncFeaturesAndAiAfterConfigWrite(env, res.config, {
              preserveExplicitDisabledFeatures: Object.hasOwn(patchInput, 'features') || !Object.hasOwn(patchInput, 'hiddenDockTabs'),
            })
          : res.config;
        await reconcileWallpaperThemeAfterPatch(ctx, patchInput, outCfg);
        await dismissStorageGuardIfDisabled(ctx, prevCfg, outCfg);
        return { ok: true, config: safeConfig(outCfg), refreshed: await env.refresh() };
      }
      const validPatch = {}, appliedKeys = [], rejectedKeys = [];
      for (const [k, v] of Object.entries(patchInput)) {
        if (!validPreference(k, v)) { rejectedKeys.push(k); continue; }
        validPatch[k] = v;
        appliedKeys.push(k);
      }
      if (!appliedKeys.length) return { ok: false, code: 'empty_config_patch', appliedKeys, rejectedKeys };
      const nextCfg = { ...prevCfg, ...reconcileConfigAliases(validPatch) };
      try { writeConfig(env, nextCfg); } catch { return { ok: false, code: 'config_write_failed', config: safeConfig(env.readConfig()) }; }
      const hasFeatureTouch = Object.hasOwn(patchInput, 'hiddenDockTabs') || Object.hasOwn(patchInput, 'features');
      const outCfg = hasFeatureTouch
        ? await syncFeaturesAndAiAfterConfigWrite(env, nextCfg, {
            preserveExplicitDisabledFeatures: Object.hasOwn(patchInput, 'features') || !Object.hasOwn(patchInput, 'hiddenDockTabs'),
          })
        : nextCfg;
      await reconcileWallpaperThemeAfterPatch(ctx, patchInput, outCfg);
      await dismissStorageGuardIfDisabled(ctx, prevCfg, outCfg);
      return { ok: true, appliedKeys, rejectedKeys, config: safeConfig(outCfg), refreshed: await env.refresh() };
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
      const prevCfg = env.readConfig();
      const result = restoreSnapshot(baseDir, payload.id);
      env.markConfig(result.config);
      const syncedCfg = await syncFeaturesAndAiAfterConfigWrite(env, result.config, { preserveExplicitDisabledFeatures: true });
      await dismissStorageGuardIfDisabled(ctx, prevCfg, syncedCfg);
      return { ok: true, id: result.id, config: syncedCfg, refreshed: await env.refresh() };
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
