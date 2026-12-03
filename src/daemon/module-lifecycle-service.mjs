// Obsidian Prism 模块生命周期服务：仅允许 wallpaper/mascot/ai 停用隐藏与恢复，防核心模块自锁与缓存/密钥边界隔离
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import schema from '../config/schema.cjs';
import { assertNotSymlinkSync, hasSymlinkSegment, isPathWithinRoot, writeFileAtomicSync } from './fs-atomic.mjs';
import { MODULE_MEMORY_FILENAME, createSnapshot } from './config-snapshot-service.mjs';
import { DLC_PARADIGM_REGISTRY } from '../dlc/dlc-paradigm.mjs';

export const ALLOWED_DOCK_MODULES = Object.freeze(['wallpaper', 'mascot', 'ai']);
export const PROTECTED_CORE_MODULES = Object.freeze(['appearance', 'workspace', 'system']);

const EMBEDDED_MODULES = Object.freeze({
  telemetry: { configKey: 'telemetryModule', onValue: 'auto', tags: ['canvas-gpu', 'host-dom'] },
  periodicModelPicker: { configKey: 'periodicModelPicker', onValue: 'standard', tags: ['host-dom'] },
  effortSlider: { configKey: 'effortSliderModule', onValue: 'on', tags: ['host-dom'] },
  projectPartitions: { configKey: 'projectPartitions', onValue: 'on', tags: ['host-dom'] },
  omniViewer: { configKey: 'omniModule', onValue: 'on', tags: ['pure-css'] },
  sidebarStudio: { configKey: 'sidebarStudio', onValue: 'on', tags: ['host-dom'] },
});
export const DOCK_CATALOG_MODULES = Object.freeze(['wallpaper', 'mascot', 'ai', 'periodicModelPicker', 'effortSlider', 'telemetry', 'sidebarStudio', 'projectPartitions', 'omniViewer']);
const MODULE_IMPACT_LEVELS = Object.freeze({
  wallpaper: 'high-gpu', mascot: 'medium', ai: 'medium', periodicModelPicker: 'medium',
  effortSlider: 'light', telemetry: 'medium', sidebarStudio: 'medium', projectPartitions: 'light', omniViewer: 'light',
});
const DLC_PARENTS = Object.freeze({
  'wallpaper-scene-engine': 'wallpaper',
  'periodic-keyboard-3d': 'periodicModelPicker',
});
const isManageableParentModule = (id) => Boolean(id && (ALLOWED_DOCK_MODULES.includes(id) || Object.hasOwn(EMBEDDED_MODULES, id)));
const isRegisteredDlcKind = (kind) => typeof kind === 'string' && Object.hasOwn(DLC_PARADIGM_REGISTRY, kind);
const moduleUndos = new Map();
const MODULE_UNDO_MS = 20_000;
const MAX_UNDO_ENTRIES = 24;

const SENSITIVE_KEY_RE = /(?:key|token|secret|password|auth)/i;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const THOUGHT_FILE = 'obsidian-prism-thought.json', SUGG_FILE = 'obsidian-prism-suggester.json', LLM_FILE = 'llm-profiles.json', WP_FILE = 'obsidian-prism-wallpaper.json';
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const getSidecarRoots = (configDir, root, opts) => [...new Set([configDir, root, opts?.legacyConfigDir ? path.resolve(opts.legacyConfigDir) : ''].filter(Boolean))];

function makeModuleError(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

function assertValidModuleId(moduleId) {
  if (typeof moduleId !== 'string' || !moduleId.trim()) throw makeModuleError('INVALID_MODULE', 'Module id must be a non-empty string');
  const id = moduleId.trim();
  if (PROTECTED_CORE_MODULES.includes(id)) throw makeModuleError('PROTECTED_MODULE', `Refusing to modify protected core module: ${id}`);
  if (!ALLOWED_DOCK_MODULES.includes(id) && !Object.hasOwn(EMBEDDED_MODULES, id)) throw makeModuleError('UNKNOWN_MODULE', `Unknown module id: ${id}`);
  return id;
}

function normalizeHiddenDockTabsList(raw, mutateFn = null) {
  const seen = new Set();
  const items = typeof raw === 'string' && raw.trim() ? raw.split(',') : (Array.isArray(raw) ? raw : []);
  for (const part of items) {
    const tok = typeof part === 'string' ? part.trim() : '';
    if (ALLOWED_DOCK_MODULES.includes(tok)) seen.add(tok);
  }
  if (typeof mutateFn === 'function') mutateFn(seen);
  return ALLOWED_DOCK_MODULES.filter((m) => seen.has(m)).join(',');
}

function resolveDirs(baseDir, opts = {}) {
  if (typeof baseDir !== 'string' || !baseDir.trim()) throw new Error('baseDir must be a non-empty string');
  const root = path.resolve(baseDir.trim());
  assertNotSymlinkSync(root, 'base directory');
  const configDir = typeof opts?.configDir === 'string' && opts.configDir.trim() ? path.resolve(opts.configDir.trim()) : root;
  if (configDir !== root) assertNotSymlinkSync(configDir, 'config directory');
  const snapshotsDir = path.join(root, 'backups', 'snapshots');
  return { root, configDir, snapshotsDir, memoryPath: path.join(snapshotsDir, MODULE_MEMORY_FILENAME) };
}

function readJsonSafeSync(filePath, label) {
  const st = assertNotSymlinkSync(filePath, label);
  if (!st || !st.isFile()) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
    return isObj(parsed) ? parsed : null;
  } catch { return null; }
}

function writeJsonSafeSync(filePath, data, label) {
  assertNotSymlinkSync(filePath, label);
  writeFileAtomicSync(filePath, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
}

function readMainConfig(root, currentCfg) {
  return isObj(currentCfg) ? { ...currentCfg } : (readJsonSafeSync(path.join(root, 'config.json'), 'config.json') || {});
}

function readModuleMemory(root, snapshotsDir, memoryPath) {
  if (hasSymlinkSegment(root, snapshotsDir)) throw new Error(`Refusing symbolic link segment in snapshots path: ${snapshotsDir}`);
  const parsed = readJsonSafeSync(memoryPath, MODULE_MEMORY_FILENAME);
  return {
    ...parsed, version: parsed?.version ?? 1, modules: { ...parsed?.modules },
    sleepingDlcs: { ...parsed?.sleepingDlcs }, disabledDlcs: { ...parsed?.disabledDlcs },
  };
}

export function readDockWidthPx(config) {
  const width = config?.features?.dockWidthPx;
  return Number.isInteger(width) && width >= 380 && width <= 560 ? width : undefined;
}

export function isAttachedDlcDisabled(baseDir, id) {
  const { root, snapshotsDir, memoryPath } = resolveDirs(baseDir);
  const memory = readModuleMemory(root, snapshotsDir, memoryPath);
  return Boolean(memory.disabledDlcs[id] || memory.sleepingDlcs[id]);
}

function moduleEnabled(id, cfg) {
  const embedded = EMBEDDED_MODULES[id];
  if (embedded) {
    const mode = cfg[embedded.configKey] ?? schema.DEFAULT_CONFIG[embedded.configKey];
    return mode !== 'off' && mode !== false;
  }
  if (normalizeHiddenDockTabsList(cfg.hiddenDockTabs).split(',').includes(id)) return false;
  if (id === 'ai' && cfg.features?.ai === false) return false;
  return id !== 'wallpaper' || cfg.features?.wallpaper !== false;
}

function resolveDlcMeta(id, pack = null) {
  const kind = pack?.kind || (id === 'wallpaper-scene-engine' ? 'engine-dlc' : id === 'periodic-keyboard-3d' ? 'ui-addon' : '');
  const paradigm = isRegisteredDlcKind(kind) ? DLC_PARADIGM_REGISTRY[kind] : null;
  const parentModule = DLC_PARENTS[id] || (typeof pack?.parentModule === 'string' && pack.parentModule.trim()) || paradigm?.parentModule || '';
  return { kind: kind || 'engine', parentModule, paradigm };
}

function dlcStatus(id, cfg, memoryStore, installedDlcs, packOverride = null) {
  const pack = packOverride || installedDlcs?.find((item) => item?.id === id && item.installed !== false) || null;
  const { kind, parentModule } = resolveDlcMeta(id, pack);
  const installed = Boolean(pack);
  const corrupted = installed && (pack?.corrupted === true || pack?.verified === false);
  const verified = installed && !corrupted;
  const hasManageableParent = isManageableParentModule(parentModule);
  const parentOn = !hasManageableParent || moduleEnabled(parentModule, cfg);
  const sleeping = installed && (Boolean(memoryStore.sleepingDlcs[id]) || !parentOn);
  const disabled = Boolean(memoryStore.disabledDlcs[id]);
  let enabled = false;
  if (verified && !sleeping && !disabled) {
    if (kind === 'theme') enabled = cfg.themeId === id;
    else if (parentModule === 'periodicModelPicker' && id === 'periodic-keyboard-3d') enabled = parentOn && cfg.periodicModelPicker === 'keyboard3d';
    else enabled = parentOn;
  }
  return {
    id, kind, parentModule, installed, verified, corrupted, enabled, disabled, sleeping,
    sizeBytes: Number.isFinite(pack?.sizeBytes) ? pack.sizeBytes : 0,
  };
}

export function getDlcLifecycleStatus(baseDir, pack, currentCfg = null, opts = {}) {
  const id = typeof pack === 'string' ? pack.trim() : (typeof pack?.id === 'string' ? pack.id.trim() : '');
  if (!id) return null;
  const { root, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const packObj = pack && typeof pack === 'object' ? pack : null;
  return dlcStatus(id, readMainConfig(root, currentCfg), readModuleMemory(root, snapshotsDir, memoryPath), opts.installedDlcs, packObj && packObj.installed !== false ? packObj : null);
}

/** 重装或离线导入 DLC 后清理 module-memory.json 中遗留的 disabledDlcs / sleepingDlcs 标记，防止状态陈旧。 */
export function clearStaleDlcLifecycleMemory(baseDir, dlcId, currentCfg = null, opts = {}) {
  const id = typeof dlcId === 'string' ? dlcId.trim() : '';
  if (!id) return false;
  const { root, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  if (!fs.existsSync(memoryPath)) return false;
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);
  const cfg = readMainConfig(root, currentCfg);
  const parentModule = DLC_PARENTS[id] || '';
  let changed = false;
  if (Object.hasOwn(memoryStore.disabledDlcs, id)) { delete memoryStore.disabledDlcs[id]; changed = true; }
  if ((!parentModule || moduleEnabled(parentModule, cfg)) && Object.hasOwn(memoryStore.sleepingDlcs, id)) { delete memoryStore.sleepingDlcs[id]; changed = true; }
  if (changed) writeJsonSafeSync(memoryPath, memoryStore, MODULE_MEMORY_FILENAME);
  return changed;
}

export function getModulesCatalog(baseDir, currentCfg = null, opts = {}) {
  const { root, configDir, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const cfg = readMainConfig(root, currentCfg);
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);
  return DOCK_CATALOG_MODULES.map((id) => {
    const embedded = EMBEDDED_MODULES[id];
    const enabled = moduleEnabled(id, cfg);
    const attachedDlcs = Object.keys(DLC_PARENTS).filter((dlcId) => DLC_PARENTS[dlcId] === id)
      .map((dlcId) => dlcStatus(dlcId, cfg, memoryStore, opts.installedDlcs));
    return {
      id, group: embedded ? 'embedded' : 'standalone', category: embedded ? 'tools' : 'visual', enabled,
      ...(embedded ? { configKey: embedded.configKey, offValue: 'off', onValue: embedded.onValue } : {}),
      tags: embedded ? [...embedded.tags] : [id === 'ai' ? 'pure-css' : 'canvas-gpu'],
      impactLevel: MODULE_IMPACT_LEVELS[id], suspendedLabelKey: enabled ? '' : 'searchDisabledModule',
      attachedDlcs, ...getModuleCacheStats(id, root, configDir),
    };
  });
}

function executeTransactionalJsonWrites(entries, opts = {}) {
  const { preSnapshotPaths = [], beforeWrites, afterWrites, writeFile = writeFileAtomicSync, wrapErrorCode = '' } = opts;
  const snapshots = new Map(), written = [], preResolved = [...new Set(preSnapshotPaths.map((fp) => path.resolve(fp)))];
  const readBuf = (r) => { const st = assertNotSymlinkSync(r, path.basename(r)); return st && st.isFile() ? fs.readFileSync(r) : null; };
  const capture = (fp) => { const r = path.resolve(fp); if (!snapshots.has(r)) snapshots.set(r, readBuf(r)); return r; };
  const sameBuf = (a, b) => (a === null ? b === null : Boolean(b && a.equals(b)));
  const recordBeforeDiff = (ignoreErr = false) => {
    for (const r of preResolved) {
      try {
        const curBuf = readBuf(r);
        if (!sameBuf(snapshots.get(r), curBuf)) written.push([r, curBuf]);
        else snapshots.delete(r);
      } catch (err) { if (!ignoreErr) throw err; }
    }
  };
  try {
    for (const r of preResolved) capture(r);
    if (Array.isArray(entries)) for (const [fp] of entries) capture(fp);
    if (typeof beforeWrites === 'function') {
      try { beforeWrites(); } catch (err) { recordBeforeDiff(true); throw err; }
      recordBeforeDiff(false);
    }
    for (const [fp, value] of typeof entries === 'function' ? entries() : entries) {
      const resolved = capture(fp), writtenText = `${JSON.stringify(value, null, 2)}\n`;
      assertNotSymlinkSync(resolved, path.basename(resolved));
      writeFile(resolved, writtenText, { mode: 0o600 });
      written.push([resolved, Buffer.from(writtenText, 'utf8')]);
    }
    afterWrites?.();
  } catch (error) {
    const rollbackErrors = [], seen = new Set();
    for (const [resolved, writtenBuf] of written.reverse()) {
      if (seen.has(resolved)) continue;
      seen.add(resolved);
      try {
        const prev = snapshots.get(resolved), curBuf = readBuf(resolved);
        if (!sameBuf(writtenBuf, curBuf)) { rollbackErrors.push(new Error(`Rollback conflict on ${path.basename(resolved)}`)); continue; }
        if (prev === null) { if (curBuf !== null) fs.unlinkSync(resolved); }
        else if (!sameBuf(curBuf, prev)) writeFileAtomicSync(resolved, prev, { mode: 0o600 });
      } catch (rollbackError) { rollbackErrors.push(rollbackError); }
    }
    if (rollbackErrors.length) throw Object.assign(new AggregateError([error, ...rollbackErrors], 'Module lifecycle rollback failed'), wrapErrorCode ? { code: wrapErrorCode } : {});
    if (wrapErrorCode && error?.code !== wrapErrorCode) throw makeModuleError(wrapErrorCode, error?.message || 'Transactional JSON write failed');
    throw error;
  }
}

function writeLifecycleState(root, memoryPath, memoryStore, nextCfg, sidecarWrites = [], finish) {
  fs.mkdirSync(path.dirname(memoryPath), { recursive: true, mode: 0o700 });
  executeTransactionalJsonWrites([...sidecarWrites, [memoryPath, memoryStore], [path.join(root, 'config.json'), nextCfg]], { afterWrites: finish });
}

function rememberUndo(root, moduleId, cfg, memoryStore, sidecarWrites) {
  const token = randomUUID();
  const sidecars = sidecarWrites.map(([filePath]) => {
    const base = path.basename(filePath);
    const cur = readJsonSafeSync(filePath, base);
    return base === 'obsidian-prism-thought.json' ? [filePath, cur?.mode, 'mode'] : [filePath, cur?.enabled, 'enabled'];
  });
  const prevConfigPatch = { hidden: normalizeHiddenDockTabsList(cfg.hiddenDockTabs).split(',').includes(moduleId) };
  const embedded = EMBEDDED_MODULES[moduleId];
  const keys = embedded ? [embedded.configKey] : moduleId === 'ai' ? ['thoughtTranslate'] : moduleId === 'mascot' ? ['mascot'] : [];
  for (const key of keys) prevConfigPatch[key] = cfg[key];
  if (moduleId === 'wallpaper') prevConfigPatch.featuresWallpaper = cfg.features?.wallpaper;
  if (moduleId === 'ai') prevConfigPatch.featuresAi = cfg.features?.ai;
  return {
    token, root, moduleId, prevConfigPatch, sidecars, prevModule: memoryStore.modules[moduleId],
    prevSleepingDlcs: { ...memoryStore.sleepingDlcs }, expiresAt: Date.now() + MODULE_UNDO_MS,
  };
}

function clearModuleUndo(root, moduleId) {
  for (const [token, prior] of moduleUndos) {
    if (prior.root === root && prior.moduleId === moduleId) deleteModuleUndo(token);
  }
}

function deleteModuleUndo(token) {
  clearTimeout(moduleUndos.get(token)?.timer);
  moduleUndos.delete(token);
}

function publishUndo(undo) {
  clearModuleUndo(undo.root, undo.moduleId);
  if (moduleUndos.size >= MAX_UNDO_ENTRIES) deleteModuleUndo(moduleUndos.keys().next().value);
  undo.timer = setTimeout(() => deleteModuleUndo(undo.token), MODULE_UNDO_MS).unref();
  moduleUndos.set(undo.token, undo);
}

function stripSecretsShallow(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (!FORBIDDEN_KEYS.has(k) && !SENSITIVE_KEY_RE.test(k)) out[k] = v;
  }
  return out;
}

function findSidecarFiles(dirs, fileName) {
  const paths = [];
  const seen = new Set();
  for (const dir of dirs) {
    const p = path.join(dir, fileName);
    if (seen.has(p)) continue;
    seen.add(p);
    const st = assertNotSymlinkSync(p, fileName);
    if (st && st.isFile()) paths.push(p);
  }
  return paths;
}

function findWallpaperConfigFiles(sidecarRoots, opts = {}) {
  const paths = [], seen = new Set();
  const explicitPath = typeof opts.wallpaperConfigPath === 'string' && opts.wallpaperConfigPath.trim() ? path.resolve(opts.wallpaperConfigPath.trim()) : '';
  if (explicitPath) {
    const st = assertNotSymlinkSync(explicitPath, WP_FILE);
    if (st && st.isFile()) { paths.push(explicitPath); seen.add(explicitPath); }
  }
  const roots = typeof opts.sidecarConfigDir === 'string' && opts.sidecarConfigDir.trim() ? [opts.sidecarConfigDir, ...sidecarRoots] : sidecarRoots;
  for (const filePath of findSidecarFiles(roots, WP_FILE)) {
    const resolved = path.resolve(filePath);
    if (!seen.has(resolved)) { seen.add(resolved); paths.push(resolved); }
  }
  return paths;
}

function removeCacheTargetSafe(rootDir, targetPath) {
  if (!isPathWithinRoot(rootDir, targetPath) || hasSymlinkSegment(rootDir, targetPath)) return false;
  const st = assertNotSymlinkSync(targetPath, 'cache target');
  if (!st) return false;
  if (st.isDirectory()) { fs.rmSync(targetPath, { recursive: true, force: true }); return true; }
  if (st.isFile()) { fs.unlinkSync(targetPath); return true; }
  return false;
}

function moduleCacheTargets(moduleId, root, configDir) {
  const targets = new Map();
  const searchRoots = configDir !== root ? [root, configDir] : [root];
  const relByModule = {
    // 严格只清缩略图与 .cache，绝不删用户 wallpapers 原图或任何 Steam 目录
    wallpaper: [path.join('wallpapers', '.cache'), path.join('wallpapers', 'thumbnails'), path.join('.cache', 'wallpaper'), path.join('.cache', 'scene'), 'thumbnails'],
    mascot: [path.join('.cache', 'mascot'), 'obsidian-prism-mascot-cache.json', 'mascot-cache.json'],
    ai: ['obsidian-prism-thought-cache.json', 'obsidian-prism-suggester-cache.json', path.join('.cache', 'ai'), path.join('.cache', 'thought'), path.join('.cache', 'suggester')],
  };
  const dirs = moduleId === 'wallpaper' ? [root] : searchRoots;
  for (const dir of dirs) {
    for (const rel of relByModule[moduleId] || []) {
      const target = path.join(dir, rel);
      targets.set(target, dir);
    }
  }
  if (moduleId === 'wallpaper' && configDir !== root) {
    const cfgSceneCache = path.join(configDir, '.cache', 'scene');
    targets.set(cfgSceneCache, configDir);
  }
  return targets;
}

function getModuleCacheStats(moduleId, root, configDir) {
  const pending = [...moduleCacheTargets(moduleId, root, configDir).keys()];
  const visited = new Set();
  let cacheSizeBytes = 0;
  let cacheFiles = 0;
  while (pending.length) {
    const target = pending.pop();
    if (visited.has(target) || hasSymlinkSegment(path.parse(target).root, target)) continue;
    visited.add(target);
    try {
      const stat = fs.lstatSync(target);
      if (stat.isDirectory()) {
        for (const child of fs.readdirSync(target)) pending.push(path.join(target, child));
      } else if (stat.isFile()) {
        cacheSizeBytes += stat.size;
        cacheFiles += 1;
      }
    } catch {}
  }
  return { cacheSizeBytes, cacheFiles };
}

function clearModuleCaches(moduleId, root, configDir) {
  const cleared = [];
  for (const [target, dir] of moduleCacheTargets(moduleId, root, configDir)) {
    if (removeCacheTargetSafe(dir, target)) cleared.push(target);
  }
  return cleared;
}

function parseJsonObjectStrictSync(filePath, label) {
  const st = assertNotSymlinkSync(filePath, label);
  if (!st || !st.isFile()) return null;
  let parsed;
  try { parsed = JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')); } catch {
    throw makeModuleError('config_write_failed', `Invalid JSON in ${label || path.basename(filePath)}`);
  }
  if (!isObj(parsed)) throw makeModuleError('config_write_failed', 'Invalid API key store');
  return parsed;
}
function scrubApiKeysInObject(parsed) {
  let touched = false;
  if (Array.isArray(parsed.profiles)) {
    for (const prof of parsed.profiles) {
      if (!isObj(prof)) continue;
      for (const f of ['apiKey', 'key', 'token', 'secret']) {
        if (Object.hasOwn(prof, f) && prof[f] !== '') { prof[f] = ''; touched = true; }
      }
    }
  }
  if (typeof parsed.apiKey === 'string' && parsed.apiKey !== '') { parsed.apiKey = ''; touched = true; }
  return touched;
}
function profileApiKeyRemoval(filePath) {
  const parsed = parseJsonObjectStrictSync(filePath, path.basename(filePath));
  return parsed && scrubApiKeysInObject(parsed) ? parsed : null;
}

/** 停用指定专享模块：先落盘快照与记忆，再关停开关、写入 hiddenDockTabs 并按选项隔离清理缓存/密钥。 */
export function disableModule(baseDir, moduleId, currentCfg = null, opts = {}) {
  const id = assertValidModuleId(moduleId);
  const { root, configDir, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const cfg = readMainConfig(root, currentCfg);

  const snapshot = createSnapshot(root, `disable:${id}`, cfg);
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);

  const nextCfg = { ...cfg };
  const rememberedConfig = {};
  const rememberedSidecar = {};
  const sidecarRoots = getSidecarRoots(configDir, root, opts);
  const sidecarWrites = [];
  const embedded = EMBEDDED_MODULES[id];

  if (embedded) {
    rememberedConfig[embedded.configKey] = cfg[embedded.configKey] ?? embedded.onValue;
    nextCfg[embedded.configKey] = 'off';
  } else if (id === 'mascot') {
    rememberedConfig.mascot = typeof cfg.mascot === 'string' && cfg.mascot ? cfg.mascot : 'crab';
    nextCfg.mascot = 'off';
  } else if (id === 'ai') {
    rememberedConfig.thoughtTranslate = typeof cfg.thoughtTranslate === 'string' ? cfg.thoughtTranslate : 'off';
    if (cfg.thoughtTrigger !== undefined) rememberedConfig.thoughtTrigger = cfg.thoughtTrigger;
    if (cfg.thoughtView !== undefined) rememberedConfig.thoughtView = cfg.thoughtView;
    nextCfg.thoughtTranslate = 'off';
    nextCfg.features = { ...(isObj(cfg.features) ? cfg.features : {}), ai: false };
    for (const suggPath of findSidecarFiles(sidecarRoots, SUGG_FILE)) {
      const suggCfg = readJsonSafeSync(suggPath, SUGG_FILE);
      if (suggCfg) { rememberedSidecar.suggesterEnabled = Boolean(suggCfg.enabled); suggCfg.enabled = false; sidecarWrites.push([suggPath, suggCfg]); }
    }
    for (const thoughtPath of findSidecarFiles(sidecarRoots, THOUGHT_FILE)) {
      const thoughtCfg = readJsonSafeSync(thoughtPath, THOUGHT_FILE);
      if (thoughtCfg) {
        if (typeof thoughtCfg.mode === 'string' && thoughtCfg.mode) rememberedSidecar.thoughtMode = thoughtCfg.mode;
        thoughtCfg.mode = 'off';
        sidecarWrites.push([thoughtPath, thoughtCfg]);
      }
    }
  } else if (id === 'wallpaper') {
    rememberedConfig.featuresWallpaper = cfg?.features?.wallpaper !== false;
    nextCfg.features = { ...(isObj(cfg.features) ? cfg.features : {}), wallpaper: false };
    for (const wpPath of findWallpaperConfigFiles(sidecarRoots, opts)) {
      const wpCfg = readJsonSafeSync(wpPath, WP_FILE);
      if (wpCfg) {
        rememberedSidecar.wallpaperEnabled = wpCfg.enabled !== false;
        wpCfg.enabled = false;
        sidecarWrites.push([wpPath, wpCfg]);
      }
    }
  }

  if (!embedded) nextCfg.hiddenDockTabs = normalizeHiddenDockTabsList(cfg.hiddenDockTabs, (set) => set.add(id));

  const undo = rememberUndo(root, id, cfg, memoryStore, sidecarWrites);
  const memEntry = {
    disabledAt: new Date().toISOString(),
    config: stripSecretsShallow(rememberedConfig),
    sidecar: stripSecretsShallow(rememberedSidecar),
  };
  if (moduleEnabled(id, cfg) || !memoryStore.modules[id]) memoryStore.modules[id] = memEntry;
  for (const [dlcId, parentModule] of Object.entries(DLC_PARENTS)) {
    if (parentModule === id && dlcStatus(dlcId, cfg, memoryStore, opts.installedDlcs).installed) {
      memoryStore.sleepingDlcs[dlcId] ??= { parentModule, prevEnabled: true, sleepingAt: new Date().toISOString() };
    }
  }
  const cacheStats = getModuleCacheStats(id, root, configDir);
  const keyWrites = [];
  let resetProfiles;
  if (id === 'ai' && opts?.clearApiKeys === true) {
    const legacyFiles = [LLM_FILE, THOUGHT_FILE, SUGG_FILE];
    if (typeof opts.resetProfiles === 'function') {
      resetProfiles = () => {
        const result = opts.resetProfiles({ baseDir: root, configDir, legacyConfigDir: opts.legacyConfigDir });
        if (result?.ok === false || result === false) throw makeModuleError('config_write_failed', 'API key cleanup failed');
        for (const fileName of [THOUGHT_FILE, SUGG_FILE]) {
          for (const filePath of findSidecarFiles(sidecarRoots, fileName)) {
            const updated = profileApiKeyRemoval(filePath);
            if (updated) writeJsonSafeSync(filePath, updated, fileName);
          }
        }
      };
    } else {
      for (const fileName of legacyFiles) {
        for (const filePath of findSidecarFiles(sidecarRoots, fileName)) {
          const updated = profileApiKeyRemoval(filePath);
          if (updated) keyWrites.push([filePath, updated]);
        }
      }
    }
  }
  writeLifecycleState(root, memoryPath, memoryStore, nextCfg, [...sidecarWrites, ...keyWrites], resetProfiles);
  publishUndo(undo);
  const clearedCaches = opts?.clearCache === true ? clearModuleCaches(id, root, configDir) : [];

  return {
    ok: true, moduleId: id, config: nextCfg, snapshotId: snapshot.id, memory: { ...memoryStore.modules[id], ...cacheStats },
    undoToken: undo.token, cacheCleared: opts?.clearCache === true, clearedCaches, ...cacheStats,
    apiKeysCleared: keyWrites.length > 0 || Boolean(resetProfiles),
  };
}

/** 仅清空 AI 密钥并安全暂停依赖 AI 渠道的活跃绑定，绝不隐藏 AI 页签也不把 features.ai 设为 false。 */
export function clearAiModuleApiKeys(baseDir, currentCfg = null, opts = {}) {
  const { root, configDir } = resolveDirs(baseDir, opts);
  const cfg = readMainConfig(root, currentCfg), hasReset = typeof opts.resetProfiles === 'function';
  const sidecarRoots = getSidecarRoots(configDir, root, opts);
  const sidecarSpecs = [[THOUGHT_FILE, (c) => c.mode !== 'off' && c.mode !== 'machine' ? ((c.mode = 'machine'), true) : false], [SUGG_FILE, (c) => c.enabled !== false ? ((c.enabled = false), true) : false]];
  const cfgPath = path.join(root, 'config.json');
  const preSnapshotPaths = hasReset ? sidecarRoots.flatMap((d) => [LLM_FILE, THOUGHT_FILE, SUGG_FILE].map((f) => path.join(d, f))) : [];
  let llmFiles = [], clearedCount = 0, pausedBindings = [], state = null;
  try {
    llmFiles = findSidecarFiles(sidecarRoots, LLM_FILE);
    if (!hasReset) for (const fp of llmFiles) parseJsonObjectStrictSync(fp, LLM_FILE);
    for (const [name] of sidecarSpecs) for (const fp of findSidecarFiles(sidecarRoots, name)) parseJsonObjectStrictSync(fp, name);
  } catch (err) { throw err?.code === 'config_write_failed' ? err : makeModuleError('config_write_failed', err?.message || 'API key cleanup failed'); }
  const nextCfg = { ...cfg }, patchConfig = nextCfg.thoughtTranslate === 'ai';
  if (patchConfig) nextCfg.thoughtTranslate = 'machine';
  executeTransactionalJsonWrites(() => {
    const entries = [];
    if (!hasReset) {
      for (const fp of llmFiles) {
        const parsed = parseJsonObjectStrictSync(fp, LLM_FILE);
        if (!parsed) continue;
        for (const p of Array.isArray(parsed.profiles) ? parsed.profiles : []) {
          if (!p || typeof p !== 'object') continue;
          if (typeof p.apiKey === 'string' && p.apiKey !== '') clearedCount += 1;
          for (const f of ['apiKey', 'key', 'token', 'secret']) if (Object.hasOwn(p, f)) p[f] = '';
        }
        if (parsed.bindings && typeof parsed.bindings === 'object') {
          if (parsed.bindings.thought?.mode === 'llm') { parsed.bindings.thought = { ...parsed.bindings.thought, mode: 'machine', profileId: '', modelOverride: '' }; if (!pausedBindings.includes('thought')) pausedBindings.push('thought'); }
          for (const key of ['suggester', 'promptEnhancer']) {
            const b = parsed.bindings[key];
            if (b && (b.enabled || b.profileId)) { parsed.bindings[key] = { enabled: false, profileId: '', modelOverride: '', status: 'PAUSED_NEEDS_PROFILE' }; if (!pausedBindings.includes(key)) pausedBindings.push(key); }
          }
        }
        entries.push([fp, parsed]);
        if (!state) state = { version: parsed.version || 1, profiles: (parsed.profiles || []).map((p) => ({ ...p, apiKey: '', hasApiKey: false })), bindings: parsed.bindings || {} };
      }
    }
    for (const [name, patch] of sidecarSpecs) {
      for (const fp of findSidecarFiles(sidecarRoots, name)) {
        const target = parseJsonObjectStrictSync(fp, name);
        if (!target) continue;
        const scrubbed = scrubApiKeysInObject(target), patched = patch(target);
        if (scrubbed || patched) entries.push([fp, target]);
      }
    }
    if (patchConfig) entries.push([cfgPath, nextCfg]);
    return entries;
  }, {
    preSnapshotPaths,
    writeFile: typeof opts.writeFileAtomicSync === 'function' ? opts.writeFileAtomicSync : writeFileAtomicSync,
    wrapErrorCode: 'config_write_failed',
    beforeWrites: hasReset ? () => {
      const res = opts.resetProfiles({ baseDir: root, configDir, legacyConfigDir: opts.legacyConfigDir });
      if (res?.ok === false || res === false) throw makeModuleError('config_write_failed', 'API key cleanup failed');
      clearedCount = Number(res?.clearedCount) || 0;
      pausedBindings = Array.isArray(res?.pausedBindings) ? [...res.pausedBindings] : [];
      state = res?.state || null;
    } : null,
  });
  return { ok: true, clearedCount, pausedBindings, apiKeysCleared: true, config: nextCfg, state };
}

/** 恢复指定专享模块：从 module-memory.json 回填停用前记忆子开关并移出 hiddenDockTabs。 */
function enableModuleInternal(baseDir, moduleId, currentCfg, opts, wakeDlcId) {
  const id = assertValidModuleId(moduleId);
  const { root, configDir, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const cfg = readMainConfig(root, currentCfg);
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);
  const memEntry = memoryStore.modules[id] && typeof memoryStore.modules[id] === 'object' ? memoryStore.modules[id] : null;
  const nextCfg = { ...cfg }, restoredKeys = [], sidecarWrites = [], embedded = EMBEDDED_MODULES[id];
  const memConfig = isObj(memEntry?.config) ? memEntry.config : {};
  const memSidecar = isObj(memEntry?.sidecar) ? memEntry.sidecar : {};
  const sidecarRoots = getSidecarRoots(configDir, root, opts);
  if (embedded) {
    const key = embedded.configKey, saved = memConfig[key];
    nextCfg[key] = wakeDlcId ? 'keyboard3d' : saved && saved !== 'off' ? saved : embedded.onValue;
    restoredKeys.push(key);
  } else if (id === 'mascot') {
    nextCfg.mascot = typeof memConfig.mascot === 'string' && memConfig.mascot && memConfig.mascot !== 'off' ? memConfig.mascot : 'crab';
    restoredKeys.push('mascot');
  } else if (id === 'ai') {
    for (const key of ['thoughtTranslate', 'thoughtTrigger', 'thoughtView']) {
      if (Object.hasOwn(memConfig, key)) { nextCfg[key] = memConfig[key]; restoredKeys.push(key); }
    }
    nextCfg.features = { ...(isObj(cfg.features) ? cfg.features : {}), ai: true };
    restoredKeys.push('features.ai');
    if (Object.hasOwn(memSidecar, 'suggesterEnabled')) {
      for (const suggPath of findSidecarFiles(sidecarRoots, SUGG_FILE)) {
        const suggCfg = readJsonSafeSync(suggPath, SUGG_FILE);
        if (suggCfg) { suggCfg.enabled = Boolean(memSidecar.suggesterEnabled); sidecarWrites.push([suggPath, suggCfg]); }
      }
    }
    if (typeof memSidecar.thoughtMode === 'string' && memSidecar.thoughtMode && memSidecar.thoughtMode !== 'off') {
      for (const thoughtPath of findSidecarFiles(sidecarRoots, THOUGHT_FILE)) {
        const thoughtCfg = readJsonSafeSync(thoughtPath, THOUGHT_FILE);
        if (thoughtCfg) { thoughtCfg.mode = memSidecar.thoughtMode; sidecarWrites.push([thoughtPath, thoughtCfg]); }
      }
    }
  } else if (id === 'wallpaper') {
    nextCfg.features = { ...(isObj(cfg.features) ? cfg.features : {}), wallpaper: true };
    restoredKeys.push('features.wallpaper');
    if (Object.hasOwn(memSidecar, 'wallpaperEnabled')) {
      for (const wpPath of findWallpaperConfigFiles(sidecarRoots, opts)) {
        const wpCfg = readJsonSafeSync(wpPath, WP_FILE);
        if (wpCfg) { wpCfg.enabled = Boolean(memSidecar.wallpaperEnabled); sidecarWrites.push([wpPath, wpCfg]); }
      }
    }
  }

  if (!embedded) nextCfg.hiddenDockTabs = normalizeHiddenDockTabsList(cfg.hiddenDockTabs, (set) => set.delete(id));
  delete memoryStore.modules[id];
  for (const [dlcId, parentModule] of Object.entries(DLC_PARENTS)) {
    if (parentModule === id) delete memoryStore.sleepingDlcs[dlcId];
  }
  if (wakeDlcId) delete memoryStore.disabledDlcs[wakeDlcId];
  writeLifecycleState(root, memoryPath, memoryStore, nextCfg, sidecarWrites);
  clearModuleUndo(root, id);

  return {
    ok: true,
    moduleId: id,
    config: nextCfg,
    restoredKeys,
    memoryRestored: Boolean(memEntry),
  };
}

export function enableModule(baseDir, moduleId, currentCfg = null, opts = {}) {
  return enableModuleInternal(baseDir, moduleId, currentCfg, opts);
}

export function setModuleDlcEnabled(baseDir, dlcId, enabled, currentCfg = null, opts = {}) {
  const id = typeof dlcId === 'string' ? dlcId.trim() : '';
  if (!id || typeof enabled !== 'boolean') {
    throw makeModuleError('INVALID_DLC', 'A valid DLC id and a boolean enabled flag are required');
  }
  const { root, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const cfg = readMainConfig(root, currentCfg);
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);
  const pack = opts.installedDlcs?.find((item) => item?.id === id && item.installed !== false) || null;
  const isKnownBuiltIn = Object.hasOwn(DLC_PARENTS, id);
  if (!isKnownBuiltIn) {
    if (!pack) throw makeModuleError('DLC_NOT_INSTALLED', 'The requested DLC is not installed');
    if (!isRegisteredDlcKind(pack.kind)) {
      throw makeModuleError('INVALID_DLC', `Unsupported DLC paradigm kind: ${String(pack.kind || 'unknown')}`);
    }
  }
  const status = dlcStatus(id, cfg, memoryStore, opts.installedDlcs, pack);
  if (!status.installed) throw makeModuleError('DLC_NOT_INSTALLED', 'The requested DLC is not installed');
  if (enabled === true && status.corrupted) {
    throw makeModuleError('DLC_CORRUPTED', 'The requested DLC is corrupted and must be reinstalled');
  }
  const { parentModule, kind } = status;
  if (enabled && isManageableParentModule(parentModule) && !moduleEnabled(parentModule, cfg)) {
    const wake3d = id === 'periodic-keyboard-3d' ? id : '';
    const res = enableModuleInternal(baseDir, parentModule, cfg, opts, wake3d);
    if (!wake3d) {
      const memAfter = readModuleMemory(root, snapshotsDir, memoryPath);
      delete memAfter.disabledDlcs[id];
      delete memAfter.sleepingDlcs[id];
      writeLifecycleState(root, memoryPath, memAfter, res.config);
    }
    return { ...res, id, kind, enabled: true, disabled: false, sleeping: false, autoEnabledParent: parentModule };
  }
  const nextCfg = { ...cfg };
  if (enabled) {
    delete memoryStore.disabledDlcs[id];
    delete memoryStore.sleepingDlcs[id];
    if (id === 'periodic-keyboard-3d' && parentModule === 'periodicModelPicker') nextCfg.periodicModelPicker = 'keyboard3d';
    else if (kind === 'theme') nextCfg.themeId = id;
  } else {
    memoryStore.disabledDlcs[id] = true;
    if (id === 'periodic-keyboard-3d' && cfg.periodicModelPicker === 'keyboard3d' && parentModule === 'periodicModelPicker') {
      nextCfg.periodicModelPicker = 'standard';
    } else if (kind === 'theme' && cfg.themeId === id) {
      nextCfg.themeId = 'classic';
    }
  }
  writeLifecycleState(root, memoryPath, memoryStore, nextCfg);
  return { ok: true, ...dlcStatus(id, nextCfg, memoryStore, opts.installedDlcs, pack), config: nextCfg };
}

export function undoModuleDisable(baseDir, undoToken, currentCfg = null, opts = {}) {
  const { root, snapshotsDir, memoryPath } = resolveDirs(baseDir, opts);
  const undo = moduleUndos.get(undoToken);
  if (!undo || undo.root !== root || undo.expiresAt <= Date.now()) {
    throw makeModuleError('INVALID_UNDO_TOKEN', 'The undo token is invalid or expired');
  }
  const { moduleId, prevConfigPatch, prevSleepingDlcs, prevModule, sidecars } = undo;
  const nextCfg = readMainConfig(root, currentCfg);
  const memoryStore = readModuleMemory(root, snapshotsDir, memoryPath);
  if (!Object.hasOwn(EMBEDDED_MODULES, moduleId)) {
    nextCfg.hiddenDockTabs = normalizeHiddenDockTabsList(nextCfg.hiddenDockTabs, (set) => {
      if (prevConfigPatch.hidden) set.add(moduleId);
      else set.delete(moduleId);
    });
  }
  for (const [key, value] of Object.entries(prevConfigPatch)) {
    if (key === 'hidden') continue;
    if (key === 'featuresWallpaper') {
      nextCfg.features = { ...nextCfg.features };
      if (value === undefined) delete nextCfg.features.wallpaper;
      else nextCfg.features.wallpaper = value;
    } else if (key === 'featuresAi') {
      nextCfg.features = { ...(nextCfg.features && typeof nextCfg.features === 'object' && !Array.isArray(nextCfg.features) ? nextCfg.features : {}) };
      nextCfg.features.ai = true;
    } else if (value === undefined) delete nextCfg[key];
    else nextCfg[key] = value;
  }
  for (const [dlcId, parentModule] of Object.entries(DLC_PARENTS)) {
    if (parentModule !== moduleId) continue;
    if (prevSleepingDlcs[dlcId]) memoryStore.sleepingDlcs[dlcId] = prevSleepingDlcs[dlcId];
    else delete memoryStore.sleepingDlcs[dlcId];
  }
  if (prevModule) memoryStore.modules[moduleId] = prevModule;
  else delete memoryStore.modules[moduleId];
  const sidecarWrites = [];
  for (const [filePath, val, field = 'enabled'] of sidecars) {
    const sidecar = readJsonSafeSync(filePath, path.basename(filePath));
    if (!sidecar) continue;
    if (val === undefined) delete sidecar[field];
    else sidecar[field] = val;
    sidecarWrites.push([filePath, sidecar]);
  }
  writeLifecycleState(root, memoryPath, memoryStore, nextCfg, sidecarWrites);
  deleteModuleUndo(undoToken);
  return { ok: true, moduleId, enabled: moduleEnabled(moduleId, nextCfg), config: nextCfg };
}

function isSceneOrBakedSlot(slot) {
  if (!slot || typeof slot !== 'object' || Array.isArray(slot)) return false;
  const src = slot.source && typeof slot.source === 'object' && !Array.isArray(slot.source) ? slot.source : null;
  return slot.mediaType === 'scene' || slot.mediaType === 'live-scene' || slot.bakedScene === true || src?.mediaType === 'scene' || src?.bakedScene === true;
}

/**
 * 卸载 wallpaper-scene-engine DLC 时安全清理渲染与场景缓存，并将正在使用 scene/bakedScene 的壁纸槽位回退为内置默认壁纸。
 * 绝不触碰用户 Steam 目录与 wallpapers/ 原图。
 */
export function cleanupWallpaperSceneDlcOnUninstall(baseDir, opts = {}) {
  const { root, configDir } = resolveDirs(baseDir, opts);
  const dlcRoot = typeof opts?.dlcDir === 'string' && opts.dlcDir.trim()
    ? path.resolve(opts.dlcDir.trim())
    : path.join(root, 'dlc');
  if (fs.existsSync(dlcRoot)) assertNotSymlinkSync(dlcRoot, 'dlc directory');

  const clearedCaches = [];
  if (removeCacheTargetSafe(dlcRoot, path.join(dlcRoot, 'wallpaper-scene-engine', 'rendered-cache'))) clearedCaches.push(path.join(dlcRoot, 'wallpaper-scene-engine', 'rendered-cache'));
  if (removeCacheTargetSafe(root, path.join(root, '.cache', 'scene'))) clearedCaches.push(path.join(root, '.cache', 'scene'));
  if (configDir !== root && removeCacheTargetSafe(configDir, path.join(configDir, '.cache', 'scene'))) clearedCaches.push(path.join(configDir, '.cache', 'scene'));

  const revertedSlots = [], updatedConfigPaths = [];
  const sidecarRoots = getSidecarRoots(configDir, root, opts);
  for (const wpPath of findWallpaperConfigFiles(sidecarRoots, opts)) {
    const wpCfg = readJsonSafeSync(wpPath, WP_FILE);
    if (!wpCfg) continue;
    let touched = false;
    if (isObj(wpCfg.slots)) {
      for (const slotKey of ['dark', 'light']) {
        const slot = wpCfg.slots[slotKey];
        if (!isSceneOrBakedSlot(slot)) continue;
        slot.source = { kind: 'builtin', builtinId: 'obsidian-caustics' };
        if (slot.mediaType === 'scene' || slot.mediaType === 'live-scene') delete slot.mediaType;
        delete slot.bakedScene;
        revertedSlots.push(slotKey);
        touched = true;
      }
    }
    if (wpCfg.mediaType === 'scene' || wpCfg.mediaType === 'live-scene' || wpCfg.bakedScene === true) {
      wpCfg.mediaType = ''; wpCfg.mediaPath = '';
      if (Object.hasOwn(wpCfg, 'path')) wpCfg.path = '';
      delete wpCfg.bakedScene;
      touched = true;
    }
    if (touched) { writeJsonSafeSync(wpPath, wpCfg, WP_FILE); updatedConfigPaths.push(wpPath); }
  }
  return { ok: true, clearedCaches, revertedSlots, updatedConfigPaths };
}
