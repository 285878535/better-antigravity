import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { assertNoSymlink, atomicWriteFileExclusiveSync } from '../security/net-guard.mjs';
import { createProxyFetch, redactProxySecrets } from '../../sidecars/daemon/proxy-fetch.mjs';
import { formatDockHumanError } from './dock-human-errors.mjs';

const BINDINGS = ['thought', 'suggester', 'promptEnhancer'];
const CONFIG_KEYS = ['thoughtTranslate', 'suggester', 'promptEnhancer'];
const UNDO_TTL_MS = 20_000;
const MAX_UNDO_ENTRIES = 24;
const MAX_MODELS_BODY_BYTES = 4 * 1024 * 1024;
let proxyResolver;
export const PAUSED_NEEDS_PROFILE = 'PAUSED_NEEDS_PROFILE';

export function cleanProfileInput(value) {
  return String(value ?? '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
}

export function profileFailure(result, opts = {}) {
  let code = result.code;
  if (!code) {
    if (result.status === 401 || result.status === 403) code = 'auth_invalid';
    else if (result.status === 429) code = 'rate_limited';
    else if (result.blocked) code = 'ssrf_blocked';
    else code = 'network_unreachable';
  }
  const humanCode = code === 'config_write_conflict' ? 'config_write_failed' : code;
  const humanError = formatDockHumanError(humanCode, {}, opts.locale);
  return { ok: false, code, humanError, error: humanError.message,
    ...(result.status ? { status: result.status } : {}),
    ...(result.blocked ? { blocked: true } : {}),
    ...(result.latencyMs !== undefined ? { latencyMs: result.latencyMs } : {}) };
}

function writeErrorCode(err) {
  return err?.code === 'config_write_conflict' ? 'config_write_conflict' : 'config_write_failed';
}

async function parseModels(response) {
  let body;
  if (typeof response.text === 'function') {
    const text = await response.text();
    if (Buffer.byteLength(text) > MAX_MODELS_BODY_BYTES) throw new Error('Model response exceeds size limit');
    body = JSON.parse(text);
  } else if (typeof response.json === 'function') {
    body = await response.json();
  }
  const models = [...(Array.isArray(body?.data) ? body.data.map((entry) => entry?.id) : []),
    ...(Array.isArray(body?.models) ? body.models.map((entry) => entry?.name) : [])];
  return [...new Set(models.filter((id) => typeof id === 'string').map((id) => id.trim()).filter(Boolean))].sort();
}

function resolveThoughtConfigFile(opts = {}) {
  if (opts.thoughtConfigFile) return opts.thoughtConfigFile;
  if (opts.configDir) {
    const primary = path.join(opts.configDir, 'obsidian-prism-thought.json');
    if (!opts.legacyConfigDir || fs.existsSync(primary)) return primary;
    return path.join(opts.legacyConfigDir, 'obsidian-prism-thought.json');
  }
  return undefined;
}

function formatProxyOverrideConfig(proxy) {
  if (!proxy || typeof proxy !== 'object') return null;
  let url = proxy.href || '';
  if (!url && proxy.protocol && proxy.hostname && proxy.port) {
    const auth = proxy.username || proxy.password
      ? `${encodeURIComponent(proxy.username || '')}:${encodeURIComponent(proxy.password || '')}@`
      : '';
    const host = proxy.hostname.includes(':') && !proxy.hostname.startsWith('[') ? `[${proxy.hostname}]` : proxy.hostname;
    url = `${proxy.protocol}//${auth}${host}:${proxy.port}/`;
  }
  return url ? { proxyMode: 'custom', customProxyUrl: url } : null;
}

function createConfiguredProxyFetch(opts = {}, proxyOverride = null) {
  const overrideCfg = formatProxyOverrideConfig(proxyOverride);
  return createProxyFetch({
    env: opts.env || (overrideCfg && !opts.proxyConfig ? {} : process.env),
    platform: opts.platform,
    execFileFn: opts.execFileFn,
    execFileAsyncFn: opts.execFileAsyncFn,
    thoughtConfigFile: resolveThoughtConfigFile(opts),
    readFileFn: opts.readFileFn,
    getConfig: opts.getConfig,
    config: opts.proxyConfig || overrideCfg || undefined,
    dnsLookup: opts.dnsLookup,
    tlsOptions: opts.tlsOptions,
    maxResponseBytes: opts.maxResponseBytes,
    directFetchFn: () => { throw new Error('Proxy unavailable'); },
  });
}

export async function resolveConfiguredProxy(url, opts = {}) {
  if (opts.proxyResolver) {
    if (typeof opts.proxyResolver === 'function') return opts.proxyResolver(url, opts.signal);
    if (typeof opts.proxyResolver.resolveProxyForUrl === 'function') return opts.proxyResolver.resolveProxyForUrl(url, opts.signal);
    if (typeof opts.proxyResolver._resolveProxyForUrlAsync === 'function') return opts.proxyResolver._resolveProxyForUrlAsync(url, opts.signal);
  }
  const pf = typeof opts.proxyFetch === 'function' ? opts.proxyFetch : createConfiguredProxyFetch(opts);
  if (typeof pf.resolveProxyForUrl === 'function') return pf.resolveProxyForUrl(url, opts.signal);
  return null;
}

export async function requestModelsViaProxy(url, init = {}, pinnedIp = '', opts = {}) {
  if (new URL(url).protocol !== 'https:') return null;
  const proxy = opts.proxy !== undefined ? opts.proxy : await resolveConfiguredProxy(url, { ...opts, signal: init?.signal });
  const hasCustomProxyFetch = typeof opts.proxyFetch === 'function';
  const customFetchFallback = hasCustomProxyFetch && typeof opts.proxyFetch.resolveProxyForUrl !== 'function' && Boolean(opts.allowUnresolvedForProxy);
  if (!proxy && !customFetchFallback) return null;
  if (!pinnedIp && !proxy && !opts.allowUnresolvedForProxy) return null;

  const reqInit = { ...init, redirect: 'manual' };
  try {
    if (hasCustomProxyFetch) {
      return await opts.proxyFetch(url, reqInit);
    }
    if (pinnedIp) {
      const { ThoughtTranslatorService } = await import('../../vendor/thought-translator/translator-service.mjs');
      const hasCustomTranslatorOpts = Boolean(
        opts.env || opts.platform || opts.execFileFn || opts.execFileAsyncFn
        || opts.thoughtConfigFile || opts.configDir || opts.legacyConfigDir || opts.tlsOptions || opts.dnsLookup
      );
      const resolver = hasCustomTranslatorOpts
        ? new ThoughtTranslatorService({
            configFile: resolveThoughtConfigFile(opts),
            proxyEnv: opts.env,
            proxyPlatform: opts.platform,
            proxyExecFile: opts.execFileFn,
            proxyExecFileAsync: opts.execFileAsyncFn,
            proxyTlsOptions: opts.tlsOptions,
            dnsLookup: opts.dnsLookup,
          })
        : (proxyResolver ??= new ThoughtTranslatorService());
      // Keep validation, TLS verification and Host on the original URL. Only the
      // tunnel's destination uses the address vetted by the outbound guard.
      const authorityHost = pinnedIp.includes(':') ? `[${pinnedIp}]` : pinnedIp;
      const transport = Object.create(resolver);
      transport._openConnectTunnel = (info, authority, authHeader, signal) =>
        resolver._openConnectTunnel(info, `${authorityHost}${authority.slice(authority.lastIndexOf(':'))}`, authHeader, signal);
      transport._resolveSocks5ConnectHost = () => pinnedIp;
      return await transport._fetchViaProxy(url, reqInit, proxy);
    }
    const pf = createConfiguredProxyFetch(opts, proxy);
    return await pf(url, reqInit);
  } catch (err) {
    const safeMsg = redactProxySecrets(err?.message || String(err || 'Proxy request failed'), proxy);
    throw Object.assign(new Error(safeMsg || 'Proxy request failed'), { code: 'proxy_error' });
  }
}

export async function fetchModels(service, draftOrId, opts = {}) {
  try {
    const result = await service.testProfile(draftOrId, { ...opts, readModels: parseModels, maxResponseBytes: MAX_MODELS_BODY_BYTES });
    if (!result.ok) return profileFailure(result, opts);
    return { ok: true, models: result.models, endpoint: result.endpoint };
  } catch {
    return profileFailure({ code: 'network_unreachable' }, opts);
  }
}

export async function validateAndSaveProfile(service, draft, opts = {}) {
  try {
    let candidate = service._prepareProfile(draft);
    if (!candidate.ok) return profileFailure(candidate, opts);
    if (opts.skipProbe !== true) {
      const verified = await service.testProfile({ ...candidate.record, clearApiKey: !candidate.record.apiKey }, opts);
      if (!verified.ok) return profileFailure(verified, opts);
    }
    // Recompute on completion so overlapping probes cannot overwrite a newer store.
    // Reject a candidate that was edited while its outbound request was pending.
    if (service.loadStore() !== candidate.store) {
      const current = service._prepareProfile({ ...draft, id: candidate.record.id });
      if (!current.ok || current.previous !== candidate.previous) {
        return profileFailure({ code: 'config_write_failed' }, opts);
      }
      candidate = { ...current, record: candidate.record };
    }
    const result = service._insertPreparedProfile(candidate);
    return result.ok ? { ...result, ...result.state } : profileFailure(result, opts);
  } catch (err) {
    return profileFailure({ code: writeErrorCode(err) }, opts);
  }
}

function configAccess(service, opts) {
  const file = opts.configPath || path.join(service.configDir, 'config.json');
  return {
    read: opts.getConfig || (() => {
      assertNoSymlink(file);
      return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    }),
    write: opts.writeConfig || ((value) => {
      assertNoSymlink(file);
      atomicWriteFileExclusiveSync(file, JSON.stringify(value, null, 2) + '\n', 0o600);
    }),
  };
}

function commitProfileChange(service, store, previous, nextCfg, writeConfig) {
  service._persistTransaction(store, nextCfg ? () => writeConfig(nextCfg) : null, { previous });
}

export function commitBindings(service, previous, profiles, bindings, thoughtPatched, opts) {
  const access = configAccess(service, opts);
  const cfg = thoughtPatched ? access.read() : null;
  const mode = bindings.thought.mode === 'llm' ? 'ai' : bindings.thought.mode;
  const hidden = Array.isArray(cfg?.hiddenDockTabs) ? cfg.hiddenDockTabs : String(cfg?.hiddenDockTabs || '').split(',');
  const nextCfg = cfg && cfg.features?.ai !== false && !hidden.includes('ai') && cfg.thoughtTranslate !== mode
    ? { ...cfg, thoughtTranslate: mode } : null;
  commitProfileChange(service, { ...previous, profiles, bindings }, previous, nextCfg, access.write);
}

function deleteUndo(service, token) {
  clearTimeout(service._profileUndo.get(token)?.timer);
  service._profileUndo.delete(token);
}

function rememberUndo(service, snapshot) {
  for (const [token, entry] of service._profileUndo) {
    if (entry.profile.id === snapshot.profile.id) deleteUndo(service, token);
  }
  if (service._profileUndo.size >= MAX_UNDO_ENTRIES) {
    deleteUndo(service, service._profileUndo.keys().next().value);
  }
  const token = crypto.randomUUID();
  const timer = setTimeout(() => deleteUndo(service, token), UNDO_TTL_MS).unref();
  const entry = { ...snapshot, expiresAt: Date.now() + UNDO_TTL_MS, timer };
  service._profileUndo.set(token, entry);
  return token;
}

function saveResult(service, extra) {
  const state = service.getSanitizedState();
  return { ok: true, ...extra, profiles: state.profiles, bindings: state.bindings, state };
}

function rankProfiles(a, b) {
  return b.lastUsedAt - a.lastUsedAt || b.updatedAt - a.updatedAt;
}

export function changeProfileAvailability(service, profileId, operation, opts = {}) {
  try {
    const id = cleanProfileInput(profileId);
    const previous = service.loadStore();
    const profile = previous.profiles.find((item) => item.id === id);
    if (!profile) return profileFailure({ code: 'profile_not_found' }, opts);
    if (operation === 'enable') {
      service._persist({ ...previous, profiles: previous.profiles.map((item) =>
        item === profile ? { ...item, enabled: true } : item) });
      return saveResult(service, { enabledId: id });
    }

    let profiles = operation === 'delete'
      ? previous.profiles.filter((item) => item.id !== id)
      : previous.profiles.map((item) => item === profile ? { ...item, enabled: false } : item);
    const fallback = profiles.filter((item) => item.enabled !== false).sort(rankProfiles)[0];
    const bindings = { ...previous.bindings };
    const rebound = {};
    const degraded = {};
    const undoBindings = {};
    for (const key of BINDINGS) {
      const binding = bindings[key];
      if (binding.profileId !== id) continue;
      undoBindings[key] = binding;
      if (fallback) {
        bindings[key] = { ...binding, profileId: fallback.id, modelOverride: '' };
        rebound[key] = fallback.id;
      } else if (key === 'thought') {
        bindings[key] = { ...binding, profileId: '', modelOverride: '', mode: 'machine' };
        degraded[key] = 'machine';
      } else {
        bindings[key] = { ...binding, profileId: '', modelOverride: '', status: PAUSED_NEEDS_PROFILE };
        degraded[key] = PAUSED_NEEDS_PROFILE;
      }
    }

    if (Object.keys(rebound).length) {
      profiles = profiles.map((item) => item === fallback ? { ...item, lastUsedAt: Date.now() } : item);
    }
    const access = configAccess(service, opts);
    const cfg = access.read();
    const undoConfig = Object.fromEntries(CONFIG_KEYS.map((key) => [key, cfg[key]]));
    const nextCfg = degraded.thought && cfg.thoughtTranslate !== 'machine'
      ? { ...cfg, thoughtTranslate: 'machine' } : null;
    commitProfileChange(service, { ...previous, profiles, bindings }, previous, nextCfg, access.write);
    const undoToken = rememberUndo(service, {
      profile, index: previous.profiles.indexOf(profile), undoBindings, undoConfig,
      committedProfile: profiles.find((item) => item.id === id),
      committedBindings: Object.fromEntries(Object.keys(undoBindings).map((key) => [key, bindings[key]])),
      changedThoughtConfig: Boolean(nextCfg),
    });
    return saveResult(service, {
      [operation === 'delete' ? 'deletedId' : 'disabledId']: id,
      pausedBindings: Object.keys(degraded).filter((key) => key !== 'thought'),
      undoToken, fallbackSummary: { rebound, degraded },
    });
  } catch (err) {
    return profileFailure({ code: writeErrorCode(err) }, opts);
  }
}

export function undoDeleteProfile(service, token, opts = {}) {
  const snapshot = service._profileUndo.get(token);
  if (!snapshot || snapshot.expiresAt <= Date.now()) {
    deleteUndo(service, token);
    return profileFailure({ code: 'undo_expired' }, opts);
  }
  try {
    const previous = service.loadStore();
    const index = previous.profiles.findIndex((item) => item.id === snapshot.profile.id);
    if (previous.profiles[index] !== snapshot.committedProfile
      || Object.entries(snapshot.committedBindings).some(([key, binding]) =>
        JSON.stringify(previous.bindings[key]) !== JSON.stringify(binding))) {
      return profileFailure({ code: 'undo_conflict' }, opts);
    }
    const profiles = [...previous.profiles];
    if (index < 0) profiles.splice(snapshot.index, 0, snapshot.profile);
    else profiles[index] = snapshot.profile;
    const bindings = { ...previous.bindings, ...snapshot.undoBindings };
    const access = configAccess(service, opts);
    const cfg = access.read();
    let nextCfg = null;
    if (snapshot.changedThoughtConfig && cfg.thoughtTranslate === 'machine') {
      nextCfg = { ...cfg };
      const original = snapshot.undoConfig.thoughtTranslate;
      if (original === undefined) delete nextCfg.thoughtTranslate;
      else nextCfg.thoughtTranslate = original;
    }
    commitProfileChange(service, { ...previous, profiles, bindings }, previous, nextCfg, access.write);
    deleteUndo(service, token);
    return saveResult(service, { restoredId: snapshot.profile.id });
  } catch (err) {
    return profileFailure({ code: writeErrorCode(err) }, opts);
  }
}

export function clearAllProfileApiKeys(service, opts = {}) {
  const store = service.loadStore();
  let clearedCount = 0;
  const nextProfiles = store.profiles.map((p) => {
    if (p.apiKey) clearedCount += 1;
    return { ...p, apiKey: '' };
  });
  const nextBindings = {
    thought: { ...store.bindings.thought },
    suggester: { ...store.bindings.suggester },
    promptEnhancer: { ...store.bindings.promptEnhancer },
  };
  const pausedBindings = [];
  if (opts?.pauseBindings !== false) {
    if (nextBindings.thought.mode === 'llm') {
      nextBindings.thought = { ...nextBindings.thought, mode: 'machine', profileId: '', modelOverride: '' };
      pausedBindings.push('thought');
    }
    for (const key of ['suggester', 'promptEnhancer']) {
      if (nextBindings[key].enabled || nextBindings[key].profileId) {
        nextBindings[key] = { enabled: false, profileId: '', modelOverride: '', status: PAUSED_NEEDS_PROFILE };
        pausedBindings.push(key);
      }
    }
  }
  const nextStore = { ...store, version: 1, profiles: nextProfiles, bindings: nextBindings };
  if (typeof opts?.getConfig === 'function' && typeof opts?.writeConfig === 'function') {
    const cfg = opts.getConfig();
    const nextCfg = cfg && cfg.thoughtTranslate === 'ai' ? { ...cfg, thoughtTranslate: 'machine' } : null;
    commitProfileChange(service, nextStore, store, nextCfg, opts.writeConfig);
  } else {
    service._persist(nextStore);
  }
  service._profileUndo.clear();
  return { ok: true, clearedCount, pausedBindings, state: service.getSanitizedState() };
}
