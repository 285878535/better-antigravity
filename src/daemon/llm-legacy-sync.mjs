import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { assertNoSymlink, atomicWriteFileExclusiveSync } from '../security/net-guard.mjs';

export const LEGACY_THOUGHT_FILENAME = 'obsidian-prism-thought.json';
export const LEGACY_SUGGESTER_FILENAME = 'obsidian-prism-suggester.json';
const FILES = { thought: LEGACY_THOUGHT_FILENAME, suggester: LEGACY_SUGGESTER_FILENAME };
const MAX_PROFILES = 32;
const MODES = new Set(['off', 'machine', 'llm']);
const RESERVED_IDS = new Set(['__proto__', 'constructor', 'prototype']);
const obj = (value) => value && typeof value === 'object' && !Array.isArray(value);
const clean = (value) => typeof value === 'string' ? value.trim() : '';
const idOf = (value) => clean(value).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
const runtimeId = (id) => id.length <= 36 ? id : id.slice(0, 23) + '_' + createHash('sha256').update(id).digest('hex').slice(0, 12);

function fileStamp(file) {
  // Include ctime and file identity for same-mtime replacements by an atomic writer.
  const { mtimeMs, ctimeMs, ino, size } = fs.statSync(assertNoSymlink(file));
  return { mtimeMs, revision: [file, mtimeMs, ctimeMs, ino, size].join('|') };
}

function readSource(dir, filename, previousRevision, strict = false) {
  const file = path.join(dir, filename);
  try {
    const stamp = fileStamp(file);
    if (stamp.revision === previousRevision) return { file, ...stamp };
    const text = fs.readFileSync(file, 'utf8');
    const raw = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!obj(raw)) throw new Error('Invalid legacy configuration');
    return { file, ...stamp, text, raw };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    if (strict) throw Object.assign(new Error('Cannot read legacy configuration'), { code: 'config_write_failed' });
    return {};
  }
}

function credentialRows(raw) {
  if (Array.isArray(raw.profiles) && raw.profiles.length) return raw.profiles;
  return clean(raw.baseUrl || raw.apiUrl) ? [{ ...raw, id: raw.id || raw.profileId || raw.activeProfileId || 'default' }] : [];
}

function importProfiles(state, raw, origin, normalizeProfile) {
  const profiles = [...state.profiles];
  const ids = new Map();
  for (const [index, item] of credentialRows(raw).slice(0, MAX_PROFILES).entries()) {
    if (!obj(item)) continue;
    const baseUrl = clean(item.baseUrl || item.apiUrl);
    const model = clean(item.model ?? item.defaultModel);
    if (!baseUrl || !model) continue;
    const legacyId = idOf(item.id) || 'prof_' + (index + 1);
    if (RESERVED_IDS.has(legacyId) || ids.has(legacyId)) continue;
    let existing = profiles.find((profile) => profile.legacyOrigin === origin && profile.legacyProfileId === legacyId)
      || profiles.find((profile) => runtimeId(profile.id) === legacyId);
    // The suggester also mirrors credentials from the translator's profile list.
    if (origin === 'suggester' && existing && existing.legacyOrigin !== 'suggester') {
      if (existing.baseUrl === baseUrl && (typeof item.apiKey !== 'string' || clean(item.apiKey) === existing.apiKey)) {
        ids.set(legacyId, existing.id);
        continue;
      }
      existing = null;
    }
    let id = existing?.id || legacyId;
    if (!existing && profiles.some((profile) => profile.id === id)) id = 'legacy_' + origin + '_' + runtimeId(legacyId);
    if (!existing && (profiles.length >= MAX_PROFILES || profiles.some((profile) => profile.id === id))) continue;
    const thought = state.bindings.thought;
    const isThoughtOverride = origin === 'thought' && thought.profileId === id && thought.modelOverride === model;
    const built = {
      ...existing, id, baseUrl,
      name: clean(item.name) || existing?.name || (origin === 'thought' ? 'Thought ' : 'Suggester ') + (index + 1),
      apiKey: typeof item.apiKey === 'string' ? clean(item.apiKey) : existing?.apiKey,
      protocol: item.protocol || item.provider || (baseUrl === existing?.baseUrl ? existing.protocol : undefined),
      defaultModel: isThoughtOverride && existing ? existing.defaultModel : model,
      timeoutMs: item.timeoutMs ?? existing?.timeoutMs,
      useProxy: typeof item.useProxy === 'boolean' ? item.useProxy
        : typeof raw.proxyMode === 'string' ? raw.proxyMode !== 'direct' : existing?.useProxy,
      enabled: existing?.enabled !== false && item.enabled !== false,
      legacyOrigin: existing?.legacyOrigin || origin,
      legacyProfileId: existing?.legacyProfileId || legacyId,
      updatedAt: Date.now(),
    };
    let profile;
    try { profile = normalizeProfile(built, index); } catch { continue; }
    if (!existing) profiles.push(profile);
    else {
      const changed = Object.keys(profile).some((key) => key !== 'updatedAt' && profile[key] !== existing[key]);
      if (changed) profiles[profiles.indexOf(existing)] = profile;
    }
    ids.set(legacyId, id);
  }
  return { profiles, ids };
}

function importSource(state, source, origin, normalizeProfile, thoughtMode) {
  const { raw } = source;
  const { profiles, ids } = importProfiles(state, raw, origin, normalizeProfile);
  const bindings = { ...state.bindings };
  const current = bindings[origin];
  const legacyId = idOf(raw.activeProfileId || raw.profileId);
  const selectedId = ids.get(legacyId) || (legacyId && profiles.find((profile) => runtimeId(profile.id) === legacyId)?.id)
    || ids.values().next().value || (origin === 'suggester' ? bindings.thought.profileId : '');
  const selected = profiles.find((profile) => profile.id === selectedId && profile.enabled !== false);
  const profileId = selected?.id || '';
  if (origin === 'thought') {
    const requestedMode = thoughtMode || raw.mode;
    const mode = MODES.has(requestedMode) ? requestedMode : current.profileId ? current.mode : selected ? 'llm' : current.mode;
    const override = clean(raw.modelOverride);
    const currentOverride = current.profileId === profileId && current.modelOverride &&
      credentialRows(raw).some((item) => obj(item) && idOf(item.id) === runtimeId(profileId) && clean(item.model) === current.modelOverride)
      ? current.modelOverride : '';
    bindings.thought = { mode: mode === 'llm' && !profileId ? 'off' : mode, profileId, modelOverride: profileId ? (override || currentOverride).slice(0, 140) : '' };
  } else if (typeof raw.enabled === 'boolean' && !(current.status === 'PAUSED_NEEDS_PROFILE' && !raw.enabled && !profileId)) {
    const override = clean(obj(raw.modelsByProfile) ? raw.modelsByProfile[legacyId || runtimeId(profileId)] : '') || clean(raw.modelOverride);
    const modelOverride = profileId && (current.modelOverride || override !== selected.defaultModel) ? override.slice(0, 140) : '';
    bindings.suggester = { enabled: raw.enabled && Boolean(profileId), profileId, modelOverride };
  }
  return { ...state, profiles, bindings };
}

export function syncFromLegacyFiles({ legacyConfigDir, state, saveState, normalizeProfile = (record) => record, thoughtMode }) {
  const dirs = [legacyConfigDir].flat().filter(Boolean);
  const revisions = { ...state.legacyRevisions };
  let next = state;
  for (const [origin, filename] of Object.entries(FILES)) {
    let source;
    for (const dir of dirs) {
      source = readSource(dir, filename, revisions[origin]);
      if (source) break;
    }
    if (!source?.raw) continue;
    next = importSource(next, source, origin, normalizeProfile, thoughtMode);
    revisions[origin] = source.revision;
    next.lastLegacySyncAt = Math.max(next.lastLegacySyncAt || 0, source.mtimeMs);
  }
  if (MODES.has(thoughtMode) && thoughtMode !== next.bindings.thought.mode) {
    const thought = next.bindings.thought;
    if (thoughtMode !== 'llm' || thought.profileId) {
      next = { ...next, bindings: { ...next.bindings, thought: { ...thought, mode: thoughtMode } } };
    }
  }
  if (next !== state) {
    next.legacyRevisions = revisions;
    saveState?.(next);
  }
  return next;
}

function legacyCredentials(profile, model) {
  return {
    baseUrl: profile.baseUrl, apiKey: profile.apiKey, model, defaultModel: profile.defaultModel,
    protocol: profile.protocol, timeoutMs: profile.timeoutMs, useProxy: profile.useProxy,
  };
}

function mergeThought(raw, state, previous, thought, suggester) {
  const oldRows = Array.isArray(raw.profiles) ? raw.profiles : [];
  const previousIds = new Set(previous.profiles.map((profile) => runtimeId(profile.id)));
  const currentIds = new Set(state.profiles.filter((profile) => profile.enabled !== false).map((profile) => runtimeId(profile.id)));
  const required = new Map([thought, suggester].filter(Boolean).map((profile) => [runtimeId(profile.id), profile]));
  const activeId = thought ? runtimeId(thought.id) : '';
  const thoughtBinding = state.bindings.thought;
  const rows = [];
  for (const [id, profile] of required) {
    const old = oldRows.find((row) => row?.id === id) || {};
    rows.push({ ...old, id, name: profile.name, enabled: true,
      ...legacyCredentials(profile, (id === activeId && thoughtBinding.modelOverride) || profile.defaultModel) });
  }
  for (const row of oldRows) {
    if (required.has(row?.id) || (previousIds.has(row?.id) && !currentIds.has(row.id))) continue;
    const current = state.profiles.find((profile) => runtimeId(profile.id) === row?.id);
    rows.push(current ? { ...row, ...legacyCredentials(current, current.defaultModel), name: current.name } : row);
  }
  const active = thought || suggester;
  return {
    ...raw,
    ...legacyCredentials(thought || { baseUrl: '', apiKey: '', defaultModel: '' }, thoughtBinding.modelOverride || thought?.defaultModel || ''),
    ...(Object.hasOwn(raw, 'apiUrl') ? { apiUrl: thought?.baseUrl || '' } : {}),
    mode: thoughtBinding.mode,
    modelOverride: thoughtBinding.modelOverride,
    activeProfileId: activeId || rows[0]?.id || '',
    proxyMode: !active ? raw.proxyMode : active.useProxy === false ? 'direct' : raw.proxyMode === 'custom' ? 'custom' : 'auto',
    profiles: rows,
  };
}

function mergeSuggester(raw, state, previous, profile, thought) {
  const binding = state.bindings.suggester;
  const id = profile ? runtimeId(profile.id) : '';
  const models = { ...raw.modelsByProfile };
  const legacyRows = Array.isArray(raw.profiles) ? raw.profiles.flatMap((row) => {
    const old = previous.profiles.find((item) => item.legacyOrigin === 'suggester' && item.legacyProfileId === row?.id)
      || previous.profiles.find((item) => runtimeId(item.id) === row?.id);
    if (!old) return [row];
    const current = state.profiles.find((item) => item.id === old.id && item.enabled !== false);
    return current ? [{ ...row, ...legacyCredentials(current, current.defaultModel) }] : [];
  }) : null;
  const override = binding.modelOverride || (profile && profile === thought && state.bindings.thought.modelOverride ? profile.defaultModel : '');
  if (id && override) models[id] = override;
  else if (id) delete models[id];
  return {
    ...raw,
    ...legacyCredentials(profile || { baseUrl: '', apiKey: '', defaultModel: '' }, binding.modelOverride || profile?.defaultModel || ''),
    ...(Object.hasOwn(raw, 'apiUrl') ? { apiUrl: profile?.baseUrl || '' } : {}),
    enabled: Boolean(binding.enabled && binding.status !== 'PAUSED_NEEDS_PROFILE' && profile),
    activeProfileId: id,
    profileId: id,
    modelOverride: binding.modelOverride,
    modelsByProfile: models,
    ...(legacyRows ? { profiles: legacyRows } : {}),
  };
}

export function mirrorToLegacyFiles({ legacyConfigDir, state, previous = state, saveState }) {
  const bindingProfile = (key) => state.profiles.find((profile) =>
    profile.id === state.bindings[key].profileId && profile.enabled !== false);
  const thought = bindingProfile('thought');
  const suggester = bindingProfile('suggester');
  const revisions = { ...state.legacyRevisions };
  const written = [];
  const next = { ...state, legacyRevisions: revisions };
  try {
    for (const [origin, filename] of Object.entries(FILES)) {
      const source = readSource(legacyConfigDir, filename, null, true);
      if (!source && !(origin === 'thought' ? thought || suggester : suggester)) continue;
      const raw = source?.raw || {};
      const merged = origin === 'thought' ? mergeThought(raw, state, previous, thought, suggester)
        : mergeSuggester(raw, state, previous, suggester, thought);
      const file = path.join(legacyConfigDir, filename);
      if (JSON.stringify(raw) !== JSON.stringify(merged)) {
        atomicWriteFileExclusiveSync(file, JSON.stringify(merged, null, 2) + '\n', 0o600);
        written.push({ file, source });
      }
      const stamp = fileStamp(file);
      revisions[origin] = stamp.revision;
      next.lastLegacySyncAt = Math.max(next.lastLegacySyncAt || 0, stamp.mtimeMs);
    }
    saveState?.(next);
  } catch (error) {
    const failures = [];
    for (const { file, source } of written.reverse()) {
      try {
        if (source) atomicWriteFileExclusiveSync(file, source.text, 0o600);
        else fs.unlinkSync(assertNoSymlink(file));
      } catch (rollbackError) { failures.push(rollbackError); }
    }
    if (failures.length) throw new AggregateError([error, ...failures], 'Legacy configuration rollback failed');
    throw error;
  }
  return next;
}
