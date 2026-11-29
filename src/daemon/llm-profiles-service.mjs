// Obsidian Prism — 双层 LLM 配置文件中心服务（0 外部依赖，L3 守护进程模块）
// 独立存盘 <configDir>/llm-profiles.json（0o600 原子写 + 防符号链接），支持旧版无感迁移与 SSRF 防护。
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import {
  assertNoSymlink,
  atomicWriteFileExclusiveSync,
  isExplicitLoopbackHost,
  verifyOutboundUrlSafety,
} from '../security/net-guard.mjs';
import { sanitizeSecretText } from '../../sidecars/daemon/redact.mjs';

export const DEFAULT_LLM_PROFILES_FILENAME = 'llm-profiles.json';
export const LEGACY_THOUGHT_FILENAME = 'obsidian-prism-thought.json';
export const LEGACY_SUGGESTER_FILENAME = 'obsidian-prism-suggester.json';
export const VALID_PROTOCOLS = Object.freeze(['openai-compat', 'gemini', 'anthropic']);
export const VALID_THOUGHT_MODES = Object.freeze(['off', 'machine', 'llm']);
export const BINDING_KEYS = Object.freeze(['thought', 'suggester', 'promptEnhancer']);

const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 1000;
const MAX_TIMEOUT_MS = 120000;
const MAX_PROFILES = 32;
const MAX_ERROR_BODY_BYTES = 512;
const MAX_PROBE_RESPONSE_BYTES = 8192;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CTRL_CHAR_RE = /[\r\n\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

export function createDefaultBindings() {
  return {
    thought: { mode: 'off', profileId: '', modelOverride: '' },
    suggester: { enabled: false, profileId: '', modelOverride: '' },
    promptEnhancer: { enabled: false, profileId: '', modelOverride: '' },
  };
}

export function createDefaultStore() {
  return { version: 1, profiles: [], bindings: createDefaultBindings() };
}

function cloneBindings(b) {
  return { thought: { ...b.thought }, suggester: { ...b.suggester }, promptEnhancer: { ...b.promptEnhancer } };
}

/** 掩码展示 API Key（绝不返回明文）：短密钥返回 ****，长密钥仅保留前后 3 字符。 */
export function maskApiKey(rawKey) {
  const s = String(rawKey || '').trim();
  return !s ? '' : s.length <= 8 ? '****' : `${s.slice(0, 3)}****${s.slice(-3)}`;
}

function isMaskedOrEmptyApiKey(rawVal, existingSecret = '') {
  if (rawVal === undefined || rawVal === null) return true;
  const s = String(rawVal).trim();
  return !s || s.includes('****') || Boolean(existingSecret && s === maskApiKey(existingSecret));
}

function resolveEffectiveApiKey(draft, existing = null) {
  if (draft.clearApiKey === true) return '';
  if (existing) return isMaskedOrEmptyApiKey(draft.apiKey, existing.apiKey) ? existing.apiKey : String(draft.apiKey).trim();
  return isMaskedOrEmptyApiKey(draft.apiKey) ? '' : String(draft.apiKey).trim();
}

/** 结合已知明文 API Key 与全局正则规则彻底脱敏，防止自定义格式密钥泄漏。 */
export function redactProfileSecrets(text, secrets = []) {
  let out = String(text || '');
  const list = Array.from(
    new Set((Array.isArray(secrets) ? secrets : [secrets]).map((k) => String(k || '').trim()).filter((k) => k.length >= 4))
  ).sort((a, b) => b.length - a.length);
  for (const secret of list) {
    out = out.replace(new RegExp(secret.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '***REDACTED***');
  }
  return sanitizeSecretText(out);
}

function inferProtocol(rawProtocol, baseUrl = '') {
  const p = String(rawProtocol || '').trim().toLowerCase();
  if (VALID_PROTOCOLS.includes(p)) return p;
  const u = String(baseUrl || '').trim().toLowerCase();
  if (u.includes('generativelanguage.googleapis.com')) return 'gemini';
  if (u.includes('api.anthropic.com')) return 'anthropic';
  return 'openai-compat';
}

function clampTimeoutMs(raw, fallback = DEFAULT_TIMEOUT_MS) {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(MIN_TIMEOUT_MS, Math.min(MAX_TIMEOUT_MS, Math.round(n))) : fallback;
}

function sanitizeProfileId(rawId, fallback = '') {
  const cleaned = String(rawId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned && !FORBIDDEN_KEYS.has(cleaned) ? cleaned : fallback || `prof_${crypto.randomBytes(4).toString('hex')}`;
}

function normalizeBaseUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  if (CTRL_CHAR_RE.test(s)) throw new Error('Base URL must not contain control characters or newlines');
  return s.replace(/\/+$/, '').slice(0, 512);
}

function normalizeProfileRecord(raw, index = 0, fallbackUseProxy = true) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const baseUrl = normalizeBaseUrl(src.baseUrl);
  return {
    id: sanitizeProfileId(src.id, `prof_${index + 1}`),
    name: String(src.name || `Profile ${index + 1}`).trim().slice(0, 64) || `Profile ${index + 1}`,
    protocol: inferProtocol(src.protocol, baseUrl),
    baseUrl,
    apiKey: typeof src.apiKey === 'string' ? src.apiKey.trim() : '',
    defaultModel: String(src.defaultModel ?? src.model ?? '').trim().slice(0, 140),
    timeoutMs: clampTimeoutMs(src.timeoutMs, DEFAULT_TIMEOUT_MS),
    useProxy: typeof src.useProxy === 'boolean' ? src.useProxy : Boolean(fallbackUseProxy),
  };
}

function normalizeToggleBinding(raw, validIds) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const pid = typeof src.profileId === 'string' ? src.profileId.trim() : '';
  const validPid = pid && validIds.has(pid) ? pid : '';
  return {
    enabled: Boolean(src.enabled) && Boolean(validPid),
    profileId: validPid,
    modelOverride: validPid && typeof src.modelOverride === 'string' ? src.modelOverride.trim().slice(0, 140) : '',
  };
}

function normalizeBindings(rawBindings, validIds) {
  const src = rawBindings && typeof rawBindings === 'object' && !Array.isArray(rawBindings) ? rawBindings : {};
  const rawThought = src.thought && typeof src.thought === 'object' ? src.thought : {};
  const thoughtPid = typeof rawThought.profileId === 'string' ? rawThought.profileId.trim() : '';
  const validThoughtPid = thoughtPid && validIds.has(thoughtPid) ? thoughtPid : '';
  let thoughtMode = VALID_THOUGHT_MODES.includes(rawThought.mode) ? rawThought.mode : 'off';
  if (thoughtMode === 'llm' && !validThoughtPid) thoughtMode = 'off';
  return {
    thought: {
      mode: thoughtMode,
      profileId: validThoughtPid,
      modelOverride:
        validThoughtPid && typeof rawThought.modelOverride === 'string' ? rawThought.modelOverride.trim().slice(0, 140) : '',
    },
    suggester: normalizeToggleBinding(src.suggester, validIds),
    promptEnhancer: normalizeToggleBinding(src.promptEnhancer, validIds),
  };
}

function normalizeStore(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const profiles = [];
  const seen = new Set();
  for (const item of Array.isArray(src.profiles) ? src.profiles : []) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    try {
      const rec = normalizeProfileRecord(item, profiles.length);
      if (seen.has(rec.id)) continue;
      seen.add(rec.id);
      profiles.push(rec);
      if (profiles.length >= MAX_PROFILES) break;
    } catch {}
  }
  return { version: 1, profiles, bindings: normalizeBindings(src.bindings, seen) };
}

/**
 * 出网安全校验：仅放行显式 127.0.0.1 / localhost / [::1] 走明文 http://，远端严格要求 https://，
 * 并复用 net-guard.mjs 拦截内网 IP、云元数据（169.254.169.254 等）与 DNS Rebinding。
 */
export async function validateOutboundProfileUrl(rawUrl, opts = {}) {
  const text = String(rawUrl || '').trim();
  if (!text || CTRL_CHAR_RE.test(text)) throw new Error('Invalid endpoint URL');
  let parsed;
  try { parsed = new URL(text); } catch { throw new Error('Invalid endpoint URL'); }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error(`Unsupported protocol: ${parsed.protocol}`);
  if (parsed.username || parsed.password) throw new Error('Endpoint URL must not embed credentials');
  if (parsed.protocol === 'http:' && !isExplicitLoopbackHost(parsed.hostname)) {
    throw new Error('Remote endpoints must use HTTPS (plain HTTP is only allowed for 127.0.0.1 / localhost)');
  }
  const safety = await verifyOutboundUrlSafety(parsed.toString(), {
    dnsLookup: opts.dnsLookup,
    skipDnsLookup: opts.skipDnsLookup,
    allowUnresolvedForProxy: opts.allowUnresolvedForProxy,
  });
  let resolvedAddresses = Array.isArray(safety.resolvedAddresses) ? safety.resolvedAddresses : [];
  if (resolvedAddresses.length === 0 && safety.loopback) {
    if (net.isIP(safety.host) !== 0) resolvedAddresses = [safety.host];
    else if (!opts.skipDnsLookup) resolvedAddresses = ['127.0.0.1'];
  }
  return { ok: true, url: parsed.toString(), ...safety, ...(resolvedAddresses.length > 0 ? { resolvedAddresses } : {}) };
}

/** 将已校验的 resolvedAddresses[0] 钉死在真实 TCP/TLS 连接中，防 DNS Rebinding TOCTOU，同时保留原始 Host 与 TLS SNI。 */
function pinnedProbeRequest(probeUrl, headers, pinnedIp, family, { timeoutMs, signal, requestImpl } = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(probeUrl);
    const isHttps = parsed.protocol === 'https:';
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
    const port = parsed.port ? Number(parsed.port) : isHttps ? 443 : 80;
    const reqFn = typeof requestImpl === 'function' ? requestImpl : isHttps ? https.request : http.request;
    const pinnedLookup = (_host, lookupOpts, cb) => {
      const callback = typeof lookupOpts === 'function' ? lookupOpts : cb;
      if (typeof callback !== 'function') return;
      process.nextTick(() => {
        if (lookupOpts && typeof lookupOpts === 'object' && lookupOpts.all) {
          callback(null, [{ address: pinnedIp, family }]);
        } else {
          callback(null, pinnedIp, family);
        }
      });
    };
    const reqOptions = {
      protocol: parsed.protocol,
      hostname,
      port,
      path: `${parsed.pathname}${parsed.search}`,
      method: 'GET',
      headers: { ...headers, Host: parsed.host },
      agent: false,
      autoSelectFamily: false,
      lookup: pinnedLookup,
      timeout: timeoutMs,
      ...(isHttps && net.isIP(hostname) === 0 ? { servername: hostname } : {}),
    };

    let settled = false;
    let req = null;
    const cleanup = () => {
      if (signal) {
        try { signal.removeEventListener('abort', onAbort); } catch {}
      }
    };
    const finishResolve = (val) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(val);
    };
    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };
    const onAbort = () => {
      const reason = signal?.reason instanceof Error ? signal.reason : new Error(`Request timed out after ${timeoutMs}ms`);
      if (req && typeof req.destroy === 'function') req.destroy(reason);
      finishReject(reason);
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    if (signal) signal.addEventListener('abort', onAbort, { once: true });

    try {
      req = reqFn(reqOptions, (res) => {
        const status = Number(res?.statusCode || 0);
        const ok = status >= 200 && status < 300;
        if (ok || (status >= 300 && status < 400)) {
          try { res.resume?.(); res.destroy?.(); } catch {}
          finishResolve({ ok, status, text: async () => '' });
          return;
        }
        const chunks = [];
        let total = 0;
        const doneBody = () => {
          const textStr = Buffer.concat(chunks, total).toString('utf8');
          finishResolve({ ok, status, text: async () => textStr });
        };
        res.on('data', (chunk) => {
          if (settled) return;
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          const rem = MAX_PROBE_RESPONSE_BYTES - total;
          if (rem > 0) {
            const slice = buf.byteLength > rem ? buf.subarray(0, rem) : buf;
            chunks.push(slice);
            total += slice.byteLength;
          }
          if (total >= MAX_PROBE_RESPONSE_BYTES) {
            try { res.destroy?.(); } catch {}
            doneBody();
          }
        });
        res.on('end', doneBody);
        res.on('close', doneBody);
        res.on('error', (err) => {
          if (total > 0) doneBody();
          else finishReject(err);
        });
      });
      req.on('timeout', () => {
        const err = new Error(`Request timed out after ${timeoutMs}ms`);
        req.destroy(err);
        finishReject(err);
      });
      req.on('error', finishReject);
      req.end();
    } catch (err) {
      finishReject(err);
    }
  });
}

function buildProbeRequest(profile) {
  const cleanBase = normalizeBaseUrl(profile.baseUrl);
  const protocol = inferProtocol(profile.protocol, cleanBase);
  const headers = { Accept: 'application/json' };
  let url;
  if (protocol === 'gemini') {
    url = /\/models$/i.test(cleanBase) ? cleanBase : /\/v1(?:beta)?$/i.test(cleanBase) ? `${cleanBase}/models` : `${cleanBase}/v1beta/models`;
    if (profile.apiKey) headers['x-goog-api-key'] = profile.apiKey;
  } else if (protocol === 'anthropic') {
    url = /\/models$/i.test(cleanBase) ? cleanBase : /\/v1$/i.test(cleanBase) ? `${cleanBase}/models` : `${cleanBase}/v1/models`;
    headers['anthropic-version'] = '2023-06-01';
    if (profile.apiKey) headers['x-api-key'] = profile.apiKey;
  } else {
    url = /\/models$/i.test(cleanBase) ? cleanBase : `${cleanBase}/models`;
    if (profile.apiKey) headers.Authorization = `Bearer ${profile.apiKey}`;
  }
  return { protocol, url, headers };
}

function readJsonFileSafely(filePath) {
  if (!fs.existsSync(filePath)) return null;
  assertNoSymlink(filePath);
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
}

function extractLegacyThoughtProfiles(rawThought) {
  const fallbackUseProxy = rawThought.proxyMode !== 'direct';
  const candidates =
    Array.isArray(rawThought.profiles) && rawThought.profiles.length > 0
      ? rawThought.profiles.filter((item) => item && typeof item === 'object' && !Array.isArray(item))
      : ['baseUrl', 'apiKey', 'model', 'defaultModel'].some((k) => typeof rawThought[k] === 'string')
      ? [{ ...rawThought, id: rawThought.id || 'default', name: rawThought.name || 'Default' }]
      : [];
  const profiles = [];
  const seen = new Set();
  for (const item of candidates) {
    try {
      const rec = normalizeProfileRecord(item, profiles.length, fallbackUseProxy);
      if ((!rec.baseUrl && !rec.apiKey && !rec.defaultModel) || seen.has(rec.id)) continue;
      seen.add(rec.id);
      profiles.push(rec);
      if (profiles.length >= MAX_PROFILES) break;
    } catch {}
  }
  return profiles;
}

export class LlmProfilesService {
  constructor(opts = {}) {
    const homeDir = opts.homeDir || os.homedir();
    const defaultDir = path.join(homeDir, '.gemini', 'config', 'plugins', 'obsidian-prism');
    this.configDir = opts.configDir
      ? path.resolve(opts.configDir)
      : opts.filePath
      ? path.dirname(path.resolve(opts.filePath))
      : defaultDir;
    this.filePath = opts.filePath ? path.resolve(opts.filePath) : path.join(this.configDir, DEFAULT_LLM_PROFILES_FILENAME);

    const searchDirs = [path.dirname(this.filePath)];
    if (opts.legacyConfigDir) searchDirs.push(path.resolve(opts.legacyConfigDir));
    else if (!opts.configDir && !opts.filePath) searchDirs.push(path.join(homeDir, '.gemini', 'config'));
    this._legacySearchDirs = [...new Set(searchDirs)];
    this._fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : null;
    this._dnsLookup = typeof opts.dnsLookup === 'function' ? opts.dnsLookup : null;
    this._logger = typeof opts.logger === 'function' ? opts.logger : null;
    this._store = null;
  }

  _collectAllSecrets(extra = '') {
    const keys = (this._store || createDefaultStore()).profiles.map((p) => p.apiKey).filter(Boolean);
    if (extra) keys.push(extra);
    return keys;
  }

  _logError(context, message, extraSecret = '') {
    if (!this._logger) return;
    try {
      this._logger(`[llm-profiles] ${context}: ${redactProfileSecrets(message, this._collectAllSecrets(extraSecret))}`);
    } catch {}
  }

  _persist(store) {
    assertNoSymlink(this.filePath);
    atomicWriteFileExclusiveSync(this.filePath, JSON.stringify(store, null, 2) + '\n', 0o600);
    this._store = store;
  }

  _readLegacyJson(filename, tag) {
    for (const dir of this._legacySearchDirs) {
      const candidate = path.join(dir, filename);
      if (!fs.existsSync(candidate)) continue;
      try { return readJsonFileSafely(candidate); } catch (err) { this._logError(tag, err?.message || String(err)); return null; }
    }
    return null;
  }

  _tryMigrateLegacy() {
    const rawThought = this._readLegacyJson(LEGACY_THOUGHT_FILENAME, 'migrate-thought');
    const rawSug = this._readLegacyJson(LEGACY_SUGGESTER_FILENAME, 'migrate-suggester');
    const profiles = rawThought ? extractLegacyThoughtProfiles(rawThought) : [];
    if (profiles.length === 0) return null;

    const validIds = new Set(profiles.map((p) => p.id));
    const bindings = createDefaultBindings();
    const rawThoughtPid = typeof rawThought.activeProfileId === 'string' ? rawThought.activeProfileId.trim() : '';
    const thoughtPid = validIds.has(rawThoughtPid) ? rawThoughtPid : profiles[0].id;
    const activeProfile = profiles.find((p) => p.id === thoughtPid);
    bindings.thought = {
      mode: VALID_THOUGHT_MODES.includes(rawThought.mode) ? rawThought.mode : activeProfile && (activeProfile.apiKey || activeProfile.baseUrl) ? 'llm' : 'off',
      profileId: thoughtPid,
      modelOverride: typeof rawThought.modelOverride === 'string' ? rawThought.modelOverride.trim().slice(0, 140) : '',
    };

    if (rawSug) {
      const rawSugPid = String(rawSug.activeProfileId || rawSug.profileId || '').trim();
      const sugPid = validIds.has(rawSugPid) ? rawSugPid : rawSug.enabled ? thoughtPid : '';
      const modelsMap = rawSug.modelsByProfile && typeof rawSug.modelsByProfile === 'object' && !Array.isArray(rawSug.modelsByProfile) ? rawSug.modelsByProfile : null;
      const sugModelOverride = modelsMap && sugPid && !FORBIDDEN_KEYS.has(sugPid) && typeof modelsMap[sugPid] === 'string'
        ? modelsMap[sugPid].trim().slice(0, 140)
        : typeof rawSug.modelOverride === 'string' ? rawSug.modelOverride.trim().slice(0, 140) : '';
      bindings.suggester = { enabled: Boolean(rawSug.enabled) && Boolean(sugPid), profileId: sugPid, modelOverride: sugModelOverride };
    }

    const migrated = normalizeStore({ version: 1, profiles, bindings });
    this._persist(migrated);
    return migrated;
  }

  loadStore() {
    if (this._store) return this._store;
    assertNoSymlink(this.filePath);
    if (fs.existsSync(this.filePath)) {
      try {
        const parsed = readJsonFileSafely(this.filePath);
        if (parsed) return (this._store = normalizeStore(parsed));
      } catch (err) {
        if (String(err?.message || '').includes('symbolic link')) throw err;
        this._logError('load', err?.message || String(err));
      }
    } else {
      const migrated = this._tryMigrateLegacy();
      if (migrated) return migrated;
    }
    return (this._store = createDefaultStore());
  }

  reload() {
    this._store = null;
    return this.loadStore();
  }

  _sanitizeProfile(p, bindings) {
    return {
      id: p.id, name: p.name, protocol: p.protocol, baseUrl: p.baseUrl,
      apiKey: maskApiKey(p.apiKey), hasApiKey: Boolean(p.apiKey),
      defaultModel: p.defaultModel, timeoutMs: p.timeoutMs, useProxy: Boolean(p.useProxy),
      usedBy: BINDING_KEYS.filter((k) => bindings[k] && bindings[k].profileId === p.id),
    };
  }

  getSanitizedState() {
    const store = this.loadStore();
    return { version: store.version, profiles: store.profiles.map((p) => this._sanitizeProfile(p, store.bindings)), bindings: cloneBindings(store.bindings) };
  }

  getProfileSecret(profileId) {
    const hit = this.loadStore().profiles.find((p) => p.id === profileId);
    return hit ? { ...hit } : null;
  }

  resolveBinding(bindingKey) {
    if (!BINDING_KEYS.includes(bindingKey)) return null;
    const store = this.loadStore();
    const binding = store.bindings[bindingKey];
    const profile = binding?.profileId ? store.profiles.find((p) => p.id === binding.profileId) : null;
    return profile ? { binding: { ...binding }, profile: { ...profile }, effectiveModel: binding.modelOverride || profile.defaultModel } : null;
  }

  saveProfile(draft) {
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return { ok: false, error: 'Profile draft must be an object' };
    const store = this.loadStore();
    const rawId = typeof draft.id === 'string' ? draft.id.trim() : '';
    const existingIdx = rawId ? store.profiles.findIndex((p) => p.id === rawId) : -1;
    const existing = existingIdx >= 0 ? store.profiles[existingIdx] : null;
    if (!existing && store.profiles.length >= MAX_PROFILES) return { ok: false, error: `Maximum profile limit (${MAX_PROFILES}) reached` };
    if (draft.protocol !== undefined && !VALID_PROTOCOLS.includes(String(draft.protocol).trim().toLowerCase())) {
      return { ok: false, error: `Unsupported protocol: ${String(draft.protocol)}` };
    }

    let nextBaseUrl;
    try { nextBaseUrl = draft.baseUrl !== undefined ? normalizeBaseUrl(draft.baseUrl) : existing ? existing.baseUrl : ''; }
    catch (err) { return { ok: false, error: err.message }; }

    const rawModel = draft.defaultModel !== undefined ? draft.defaultModel : draft.model;
    const nextRecord = {
      id: existing ? existing.id : sanitizeProfileId(rawId),
      name: draft.name !== undefined ? String(draft.name).trim().slice(0, 64) || (existing ? existing.name : 'Profile') : existing ? existing.name : `Profile ${store.profiles.length + 1}`,
      protocol: draft.protocol !== undefined ? inferProtocol(draft.protocol, nextBaseUrl) : existing ? existing.protocol : inferProtocol('', nextBaseUrl),
      baseUrl: nextBaseUrl,
      apiKey: resolveEffectiveApiKey(draft, existing),
      defaultModel: rawModel !== undefined ? String(rawModel).trim().slice(0, 140) : existing ? existing.defaultModel : '',
      timeoutMs: draft.timeoutMs !== undefined ? clampTimeoutMs(draft.timeoutMs, DEFAULT_TIMEOUT_MS) : existing ? existing.timeoutMs : DEFAULT_TIMEOUT_MS,
      useProxy: typeof draft.useProxy === 'boolean' ? draft.useProxy : existing ? existing.useProxy : true,
    };

    const nextProfiles = [...store.profiles];
    if (existingIdx >= 0) nextProfiles[existingIdx] = nextRecord;
    else nextProfiles.push(nextRecord);
    const nextStore = { version: 1, profiles: nextProfiles, bindings: cloneBindings(store.bindings) };
    this._persist(nextStore);
    return { ok: true, profile: this._sanitizeProfile(nextRecord, nextStore.bindings), state: this.getSanitizedState() };
  }

  deleteProfile(profileId) {
    const id = String(profileId || '').trim();
    const store = this.loadStore();
    if (!store.profiles.some((p) => p.id === id)) return { ok: false, error: 'Profile not found', pausedBindings: [] };

    const nextProfiles = store.profiles.filter((p) => p.id !== id);
    const nextBindings = cloneBindings(store.bindings);
    const pausedBindings = [];
    for (const key of BINDING_KEYS) {
      const binding = nextBindings[key];
      if (binding.profileId !== id) continue;
      if (key === 'thought' && binding.mode === 'llm') {
        binding.mode = 'off';
        pausedBindings.push('thought');
      } else if (key !== 'thought' && binding.enabled) {
        binding.enabled = false;
        pausedBindings.push(key);
      }
      binding.profileId = '';
      binding.modelOverride = '';
    }
    this._persist({ version: 1, profiles: nextProfiles, bindings: nextBindings });
    return { ok: true, deletedId: id, pausedBindings, state: this.getSanitizedState() };
  }

  saveBindings(patch) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { ok: false, error: 'Bindings patch must be an object' };
    const store = this.loadStore();
    const validIds = new Set(store.profiles.map((p) => p.id));
    const nextBindings = cloneBindings(store.bindings);

    for (const key of BINDING_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(patch, key)) continue;
      const part = patch[key];
      if (!part || typeof part !== 'object' || Array.isArray(part)) return { ok: false, error: `Invalid binding patch for ${key}` };
      if (part.profileId !== undefined) {
        const pid = String(part.profileId || '').trim();
        if (pid && !validIds.has(pid)) return { ok: false, error: `Referenced profile not found for ${key}: ${pid}` };
        nextBindings[key].profileId = pid;
      }
      if (part.modelOverride !== undefined) nextBindings[key].modelOverride = String(part.modelOverride || '').trim().slice(0, 140);
      if (key === 'thought') {
        if (part.mode !== undefined) {
          if (!VALID_THOUGHT_MODES.includes(part.mode)) return { ok: false, error: `Invalid thought mode: ${String(part.mode)}` };
          nextBindings.thought.mode = part.mode;
        }
        if (nextBindings.thought.mode === 'llm' && !nextBindings.thought.profileId) return { ok: false, error: 'Thought LLM mode requires a valid profileId' };
      } else {
        if (part.enabled !== undefined) nextBindings[key].enabled = Boolean(part.enabled);
        if (nextBindings[key].enabled && !nextBindings[key].profileId) return { ok: false, error: `Enabling ${key} requires a valid profileId` };
      }
    }

    this._persist({ version: 1, profiles: [...store.profiles], bindings: nextBindings });
    return { ok: true, bindings: cloneBindings(nextBindings), state: this.getSanitizedState() };
  }

  clearAllApiKeys() {
    const store = this.loadStore();
    let clearedCount = 0;
    const nextProfiles = store.profiles.map((p) => {
      if (p.apiKey) clearedCount += 1;
      return { ...p, apiKey: '' };
    });
    this._persist({ version: 1, profiles: nextProfiles, bindings: cloneBindings(store.bindings) });
    return { ok: true, clearedCount, state: this.getSanitizedState() };
  }

  _resolveTestTarget(profileIdOrDraft, store) {
    if (typeof profileIdOrDraft === 'string') {
      const hit = store.profiles.find((p) => p.id === profileIdOrDraft.trim());
      return hit ? { target: hit } : { error: 'Profile not found' };
    }
    if (!profileIdOrDraft || typeof profileIdOrDraft !== 'object' || Array.isArray(profileIdOrDraft)) {
      return { error: 'Profile ID or draft is required' };
    }
    const existing = profileIdOrDraft.id ? store.profiles.find((p) => p.id === String(profileIdOrDraft.id).trim()) : null;
    return {
      target: {
        id: existing ? existing.id : String(profileIdOrDraft.id || 'draft'),
        protocol: inferProtocol(profileIdOrDraft.protocol ?? existing?.protocol, profileIdOrDraft.baseUrl ?? existing?.baseUrl),
        baseUrl: String(profileIdOrDraft.baseUrl ?? existing?.baseUrl ?? '').trim(),
        apiKey: resolveEffectiveApiKey(profileIdOrDraft, existing),
        timeoutMs: clampTimeoutMs(profileIdOrDraft.timeoutMs ?? existing?.timeoutMs, DEFAULT_TIMEOUT_MS),
      },
    };
  }

  async testProfile(profileIdOrDraft, opts = {}) {
    const resolved = this._resolveTestTarget(profileIdOrDraft, this.loadStore());
    if (resolved.error) return { ok: false, error: resolved.error, latencyMs: 0 };
    const { target } = resolved;
    const secrets = this._collectAllSecrets(target.apiKey);
    if (!target.baseUrl) return { ok: false, error: 'Base URL is required', latencyMs: 0 };

    let probe;
    let safety;
    try {
      probe = buildProbeRequest(target);
      safety = await validateOutboundProfileUrl(probe.url, {
        dnsLookup: opts.dnsLookup || this._dnsLookup || undefined,
        skipDnsLookup: Boolean(opts.skipDnsLookup),
        allowUnresolvedForProxy: Boolean(opts.allowUnresolvedForProxy),
      });
    } catch (err) {
      const safeErr = redactProfileSecrets(err?.message || String(err), secrets);
      this._logError('test-blocked', safeErr, target.apiKey);
      return { ok: false, blocked: true, error: safeErr, latencyMs: 0 };
    }

    const customFetch = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : this._fetchImpl;
    let pinnedIp = '';
    let pinnedFamily = 0;
    if (!customFetch) {
      pinnedIp =
        Array.isArray(safety?.resolvedAddresses) && safety.resolvedAddresses.length > 0
          ? String(safety.resolvedAddresses[0] || '').trim().replace(/^\[|\]$/g, '')
          : '';
      pinnedFamily = net.isIP(pinnedIp);
      if (pinnedFamily !== 4 && pinnedFamily !== 6) {
        const safeErr = 'Blocked outbound request: no validated resolved IP address for DNS pinning';
        this._logError('test-blocked', safeErr, target.apiKey);
        return { ok: false, blocked: true, error: safeErr, latencyMs: 0 };
      }
    }

    const timeoutMs = clampTimeoutMs(opts.timeoutMs ?? target.timeoutMs, DEFAULT_TIMEOUT_MS);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs);
    const startedAt = performance.now();

    try {
      const res = customFetch
        ? await customFetch(probe.url, { method: 'GET', headers: probe.headers, redirect: 'manual', signal: controller.signal })
        : await pinnedProbeRequest(probe.url, probe.headers, pinnedIp, pinnedFamily, {
            timeoutMs,
            signal: controller.signal,
            requestImpl: opts.requestImpl,
          });
      const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
      if (res.status >= 300 && res.status < 400) {
        const msg = `Blocked redirect response (HTTP ${res.status})`;
        this._logError('test-redirect', msg, target.apiKey);
        return { ok: false, blocked: true, status: res.status, latencyMs, error: msg };
      }
      if (!res.ok) {
        let snippet = '';
        try { if (typeof res.text === 'function') snippet = (await res.text()).slice(0, MAX_ERROR_BODY_BYTES).trim(); } catch {}
        const safeErr = redactProfileSecrets(snippet ? `HTTP ${res.status}: ${snippet}` : `HTTP ${res.status}`, secrets);
        this._logError('test-http', safeErr, target.apiKey);
        return { ok: false, status: res.status, latencyMs, error: safeErr };
      }
      return { ok: true, status: res.status, latencyMs, protocol: probe.protocol, endpoint: sanitizeSecretText(probe.url) };
    } catch (err) {
      const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));
      const safeErr = redactProfileSecrets(err?.message || String(err), secrets);
      this._logError('test-fetch', safeErr, target.apiKey);
      return { ok: false, latencyMs, error: safeErr };
    } finally {
      clearTimeout(timer);
    }
  }
}

export function createLlmProfilesService(opts = {}) {
  return new LlmProfilesService(opts);
}
