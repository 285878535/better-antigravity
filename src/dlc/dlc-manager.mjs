// Unified pluggable DLC engine: isolated storage, 6-stage lifecycle, per-file SHA-256 verification & 5-step uninstall
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertNoSymlink } from '../security/net-guard.mjs';
import { writeFileAtomicSync } from '../daemon/fs-atomic.mjs';
import { humanError } from './dlc-errors.mjs';
import {
  migrateLegacyDlcPacks, readMigrationTombstones, recordMigrationTombstone, clearMigrationTombstone,
} from './dlc-migration.mjs';
import { revertWallpaperConfig } from './dlc-config.mjs';
import {
  DLC_PACK_ID_RE, SHA256_HEX_RE, isWithinDir, sha256Hex, validateDlcPackManifest, verifyInstalledPackDir,
} from './dlc-integrity.mjs';
import { readPackMetaLocal } from './dlc-state.mjs';
import {
  UA, MAX_DLC_UNCOMPRESSED_BYTES, MAX_DLC_ZIP_BYTES, MAX_DLC_FILE_COUNT, MAX_DLC_MANIFEST_BYTES, MAX_REDIRECTS,
  BLOCKED_DLC_EXTENSIONS, ENGINE_DLC_ALLOWED_EXTENSIONS, TRUSTED_DLC_HOSTS,
  cancelRes, getHeaderVal, isTrustedDlcUrl, validateZipEntryPath, parseSafeZipBuffer, readResWithLimit, safeTrustedFetch,
} from './dlc-zip.mjs';

export {
  MAX_DLC_UNCOMPRESSED_BYTES, MAX_DLC_ZIP_BYTES, MAX_DLC_FILE_COUNT, MAX_DLC_MANIFEST_BYTES, MAX_REDIRECTS,
  DLC_PACK_ID_RE, SHA256_HEX_RE, BLOCKED_DLC_EXTENSIONS, ENGINE_DLC_ALLOWED_EXTENSIONS, TRUSTED_DLC_HOSTS,
  isTrustedDlcUrl, validateZipEntryPath, parseSafeZipBuffer, validateDlcPackManifest,
};

export const DLC_MANIFEST_URL = 'https://rmvdesi.github.io/obsidian-prism/dlc/manifest.json';
export const PERIODIC_CONSOLE_UPSTREAM = Object.freeze({ repo: 'RMvdesi/prism-periodic-console', license: 'GPL-3.0-only' });

export const CLASSIC_THEME_MANIFEST = Object.freeze({
  id: 'classic', kind: 'theme', name: 'Obsidian Classic', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only', builtin: true,
  capabilities: Object.freeze({ palette: true, lightPreset: true, darkAura: true, accentTone: true, cornerStyle: true, logoInk: true }),
});
export const WALLPAPER_SCENE_ENGINE_PACK = Object.freeze({
  id: 'wallpaper-scene-engine', kind: 'engine-dlc', name: 'Wallpaper 场景引擎', version: '1.0.0', minPrismVersion: '1.0.9',
  license: 'GPL-3.0-only', highResource: true, platform: 'win32', localBridgeSupported: true,
  description: '支持原版 Wallpaper Engine 场景属性定制与高清循环录播（高占用外挂引擎）。',
});
export const BUILTIN_DLC_CATALOG = Object.freeze([WALLPAPER_SCENE_ENGINE_PACK]);

const fail = (error, extra) => (extra ? { ok: false, error, ...extra } : { ok: false, error });
const strT = (v) => (typeof v === 'string' ? v.trim() : '');
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const normCmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
const rmTree = (p) => { if (p) try { fs.rmSync(p, { recursive: true, force: true }); } catch {} };
const cloneClassic = () => ({ ...CLASSIC_THEME_MANIFEST, capabilities: { ...CLASSIC_THEME_MANIFEST.capabilities } });

const INSTALL_STATUS = new Map(), INFLIGHT_INSTALLS = new Map(), PACK_EPOCHS = new Map();
const bumpEpoch = (k) => { const n = (PACK_EPOCHS.get(k) || 0) + 1; PACK_EPOCHS.set(k, n); return n; };
const abortInflight = (k) => { const inf = INFLIGHT_INSTALLS.get(k); if (inf) try { inf.ac.abort(); } catch {} return inf; };
const statusKey = (id, opts) => `${normCmp(getDlcRootDir(opts))}::${id}`;
const setInstallState = (key, id, phase, rec = 0, tot = 0, pct = 0, error = '', onProg = null) => {
  const r = { id, phase, receivedBytes: Math.max(0, Number(rec) || 0), totalBytes: Math.max(0, Number(tot) || 0), percent: Math.max(0, Math.min(100, Math.round(Number(pct) || 0))), error: String(error || '') };
  INSTALL_STATUS.set(key, r);
  if (typeof onProg === 'function') try { onProg({ ok: true, ...r }); } catch {}
  return r;
};

export function getDefaultDlcBaseDir(homeDir = os.homedir()) {
  return path.join(path.resolve(homeDir), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
}

export function getDlcRootDir(opts = {}) {
  if (typeof opts.dlcDir === 'string' && opts.dlcDir.trim()) return path.resolve(opts.dlcDir.trim());
  const base = typeof opts.baseDir === 'string' && opts.baseDir.trim()
    ? path.resolve(opts.baseDir.trim()) : getDefaultDlcBaseDir(opts.homeDir || os.homedir());
  return path.join(base, 'dlc');
}

function resolveSafePackTarget(dlcDir, packId, { createDlcDir = false } = {}) {
  if (createDlcDir) fs.mkdirSync(dlcDir, { recursive: true, mode: 0o700 });
  assertNoSymlink(dlcDir, { expectDir: true });
  const realDlc = fs.realpathSync(dlcDir), targetDir = path.join(dlcDir, packId);
  if (!isWithinDir(targetDir, dlcDir, false)) throw new Error('path_traversal_detected');
  let exists = false;
  try {
    const st = fs.lstatSync(targetDir);
    if (st.isSymbolicLink() || !st.isDirectory() || !isWithinDir(fs.realpathSync(targetDir), realDlc, false)) {
      throw new Error('refused_symlink_target');
    }
    exists = true;
  } catch (err) {
    if (!err || err.code !== 'ENOENT') throw err;
  }
  return { realDlc, targetDir, exists };
}

function collectPackInstallDirs(packId, opts = {}, { ignoreTombstones = false } = {}) {
  const rootDir = getDlcRootDir(opts);
  const tombstones = ignoreTombstones ? null : readMigrationTombstones(rootDir);
  const candidates = [rootDir, opts.legacyDlcDir, opts.pluginDir ? path.join(opts.pluginDir, 'dlc') : null];
  const seen = new Set();
  const dirs = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const dir = candidates[i];
    if (!dir || !fs.existsSync(dir)) continue;
    if (i > 0 && tombstones?.has(packId)) continue;
    try {
      const { targetDir, exists } = resolveSafePackTarget(path.resolve(dir), packId);
      if (!exists) continue;
      const cmp = normCmp(targetDir);
      if (!seen.has(cmp)) {
        seen.add(cmp);
        dirs.push(targetDir);
      }
    } catch {}
  }
  return dirs;
}

function findPackInstallDir(packId, opts = {}) {
  return collectPackInstallDirs(packId, opts)[0] || null;
}

function calcDirSizeSafe(dirPath, rootDir) {
  let total = 0;
  const walk = (cur) => {
    let items;
    try { items = fs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
    for (const ent of items) {
      if (ent.isSymbolicLink?.()) continue;
      const abs = path.join(cur, ent.name);
      if (!isWithinDir(abs, rootDir, false)) continue;
      try {
        const st = fs.lstatSync(abs);
        if (!st.isSymbolicLink()) st.isDirectory() ? walk(abs) : (st.isFile() && (total += st.size));
      } catch {}
    }
  };
  walk(dirPath);
  return total;
}

function writeExclusiveSync(filePath, data) {
  const fd = fs.openSync(filePath, 'wx', 0o600);
  try { fs.writeFileSync(fd, data); try { fs.fsyncSync(fd); } catch {} } finally { fs.closeSync(fd); }
}

function atomicExtractZipEntries(entries, manifest, dlcDir, meta = {}) {
  let realDlc, targetDir, targetExists;
  try { ({ realDlc, targetDir, exists: targetExists } = resolveSafePackTarget(dlcDir, manifest.id, { createDlcDir: true })); } catch (e) {
    return fail(String(e?.message || 'target_stat_failed'));
  }
  const nonce = crypto.randomBytes(6).toString('hex');
  let stagingDir = path.join(dlcDir, `.staging-${manifest.id}-${process.pid}-${nonce}`), backupDir = null;
  try {
    fs.mkdirSync(stagingDir, { mode: 0o700 });
    const realStaging = fs.realpathSync(stagingDir);
    if (!isWithinDir(realStaging, realDlc, false)) throw new Error('refused_symlink_staging');
    for (const entry of entries) {
      const destFile = path.resolve(stagingDir, ...entry.segments);
      if (!isWithinDir(destFile, stagingDir, false)) throw new Error('zip_slip_detected');
      const parentDir = path.dirname(destFile);
      fs.mkdirSync(parentDir, { recursive: true, mode: 0o700 });
      assertNoSymlink(parentDir, { expectDir: true });
      if (!isWithinDir(fs.realpathSync(parentDir), realStaging, true)) throw new Error('zip_slip_detected');
      writeExclusiveSync(destFile, entry.data);
    }
    const metaJson = `${JSON.stringify({ id: manifest.id, version: manifest.version, source: meta.source || 'offline', ...(meta.mode ? { mode: meta.mode } : {}), sha256: meta.sha256 || '', totalBytes: meta.totalBytes || 0, fileCount: entries.length, installedAt: new Date().toISOString() }, null, 2)}\n`;
    writeExclusiveSync(path.join(stagingDir, '.dlc-meta.json'), Buffer.from(metaJson, 'utf8'));
    if (targetExists) {
      backupDir = path.join(dlcDir, `.backup-${manifest.id}-${process.pid}-${nonce}`);
      fs.renameSync(targetDir, backupDir);
      try { fs.renameSync(stagingDir, targetDir); stagingDir = null; } catch (swapErr) {
        try { fs.renameSync(backupDir, targetDir); } catch {}
        backupDir = null;
        throw swapErr;
      }
      rmTree(backupDir);
      backupDir = null;
    } else {
      fs.renameSync(stagingDir, targetDir);
      stagingDir = null;
    }
    clearMigrationTombstone(manifest.id, dlcDir);
    return { ok: true, id: manifest.id, version: manifest.version, manifest, fileCount: entries.length, totalBytes: meta.totalBytes || 0, sha256: meta.sha256 || '', installDir: targetDir };
  } catch (err) {
    return fail(String(err?.message || 'dlc_extract_failed'));
  } finally {
    rmTree(stagingDir);
    rmTree(backupDir);
  }
}

export function verifyDlcPackage(packId, opts = {}) {
  if (opts.legacyDlcDir || opts.pluginDir) migrateLegacyDlcPacks(opts);
  const id = strT(packId);
  if (!DLC_PACK_ID_RE.test(id) || id === 'classic') return fail('invalid_pack_id');
  const targetDir = findPackInstallDir(id, opts);
  if (!targetDir) {
    return { ok: false, installed: false, corrupted: false, status: 'not_installed', code: 'dlc_not_installed', error: 'dlc_not_installed', humanError: humanError('dlc_not_installed', id, opts.locale) };
  }
  return verifyInstalledPackDir(id, targetDir, opts);
}

export function getThemeManifest(themeId = 'classic', opts = {}) {
  const id = strT(themeId);
  if (!id || id === 'classic' || !DLC_PACK_ID_RE.test(id)) return cloneClassic();
  try {
    if (opts.legacyDlcDir || opts.pluginDir) migrateLegacyDlcPacks(opts);
    const verified = verifyDlcPackage(id, opts);
    return verified.ok && verified.manifest.capabilities ? { ...verified.manifest, builtin: false } : cloneClassic();
  } catch {
    return cloneClassic();
  }
}

export function discoverDlcPacks(opts = {}) {
  if (opts.legacyDlcDir || opts.pluginDir) migrateLegacyDlcPacks(opts);
  const tombstones = readMigrationTombstones(getDlcRootDir(opts));
  const seen = new Map();
  const candidates = [getDlcRootDir(opts), opts.legacyDlcDir, opts.pluginDir ? path.join(opts.pluginDir, 'dlc') : null];
  for (let i = 0; i < candidates.length; i += 1) {
    const dir = candidates[i];
    if (!dir || !fs.existsSync(dir)) continue;
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const ent of ents) {
      if (i > 0 && tombstones.has(ent.name)) continue;
      if (ent.isDirectory() && !ent.isSymbolicLink() && DLC_PACK_ID_RE.test(ent.name) && !seen.has(ent.name)) seen.set(ent.name, true);
    }
  }
  const packs = [];
  for (const id of seen.keys()) {
    const res = verifyDlcPackage(id, opts);
    const meta = res.ok ? readPackMetaLocal(res.installDir) : null;
    const item = res.ok ? {
      ...res.manifest, installed: true, removable: true, verified: true, corrupted: false,
      source: strT(meta?.source) || 'local', ...(meta?.mode ? { mode: strT(meta.mode) } : {}),
      installDir: res.installDir, checkedFiles: res.checkedFiles, sizeBytes: calcDirSizeSafe(res.installDir, res.installDir),
    } : { id, installed: res.installed, removable: res.installed, verified: false, corrupted: res.corrupted, status: res.status, code: res.code };
    const plats = item.manifest?.compat?.platforms || item.compat?.platforms;
    packs.push({ ...item, compatible: res.ok && (!plats?.length || plats.includes(opts.platform ?? process.platform)) });
  }
  return { ok: true, dlcDir: getDlcRootDir(opts), packs, installed: packs };
}

export async function activateDlcPackage(packId, opts = {}) {
  const res = verifyDlcPackage(packId, opts);
  if (!res.ok) return res;
  if (typeof opts.activate === 'function') await opts.activate({ id: res.id, manifest: res.manifest, installDir: res.installDir });
  return { ...res, status: 'active', activated: true };
}

export async function deactivateDlcPackage(packId, opts = {}) {
  const res = verifyDlcPackage(packId, opts);
  if (!res.ok && res.status !== 'corrupted') return res;
  if (typeof opts.deactivate === 'function') await opts.deactivate({ id: strT(packId), installDir: res.installDir });
  return { ...res, status: res.corrupted ? 'corrupted' : 'verified', deactivated: true };
}

export function installVerifiedZipBuffer(zipBuf, opts = {}) {
  const actualSha = Buffer.isBuffer(zipBuf) ? sha256Hex(zipBuf) : '';
  const shaMatch = (v) => SHA256_HEX_RE.test(strT(v)) && actualSha === strT(v).toLowerCase();
  const hasStrongSha = Boolean(opts.sha256Verified === true || (opts.source === 'remote' && shaMatch(opts.sha256)) || shaMatch(opts.expectedSha256));
  const reqBin = opts.allowEngineBinaries === true;
  let parsed = parseSafeZipBuffer(zipBuf, { maxBytes: opts.maxBytes || MAX_DLC_UNCOMPRESSED_BYTES, maxFiles: opts.maxFiles || MAX_DLC_FILE_COUNT });
  if (!parsed.ok && reqBin && parsed.error === 'blocked_file_extension') {
    parsed = parseSafeZipBuffer(zipBuf, { maxBytes: opts.maxBytes || MAX_DLC_UNCOMPRESSED_BYTES, maxFiles: opts.maxFiles || MAX_DLC_FILE_COUNT, allowEngineBinaries: true });
  }
  if (!parsed.ok) return parsed;
  const mEnt = parsed.entries.find((e) => e.path === 'dlc.manifest.json') || parsed.entries.find((e) => e.path === 'manifest.json');
  if (!mEnt) return fail('missing_pack_manifest');
  let rawManifest;
  try { rawManifest = JSON.parse(mEnt.data.toString('utf8').replace(/^\uFEFF/, '')); } catch { return fail('invalid_manifest_json'); }
  const check = validateDlcPackManifest(rawManifest, { expectedPackId: opts.expectedPackId || null, currentPrismVersion: opts.currentPrismVersion || null, platform: opts.platform, arch: opts.arch });
  if (!check.ok) return check;

  const dlcDir = getDlcRootDir(opts);
  if (opts.source !== 'remote') {
    const k = `${normCmp(dlcDir)}::${check.manifest.id}`;
    bumpEpoch(k);
    abortInflight(k);
  }
  const engOk = check.manifest.kind === 'engine-dlc' || (opts.expectedPackId === WALLPAPER_SCENE_ENGINE_PACK.id && check.manifest.id === WALLPAPER_SCENE_ENGINE_PACK.id && hasStrongSha);
  if (reqBin && !engOk) {
    for (const ent of parsed.entries) {
      const rc = validateZipEntryPath(ent.path, { isDir: false, allowEngineBinaries: false });
      if (!rc.ok) return fail(rc.error, { file: ent.path, ext: rc.ext });
    }
  }
  const declared = check.manifest.integrity?.files || {};
  const entryMap = new Map(parsed.entries.map((e) => [e.path, e]));
  const missingFiles = [], mismatchedFiles = [];
  for (const [rel, hex] of Object.entries(declared)) {
    const ent = entryMap.get(rel);
    if (!ent) missingFiles.push(rel);
    else if (sha256Hex(ent.data) !== String(hex).toLowerCase()) mismatchedFiles.push(rel);
  }
  if (missingFiles.length || mismatchedFiles.length) return fail('dlc_integrity_failed', { missingFiles, mismatchedFiles });
  return atomicExtractZipEntries(parsed.entries, check.manifest, dlcDir, { source: opts.source || 'offline', sha256: opts.sha256 || actualSha, totalBytes: parsed.totalBytes });
}

export function installLocalEngineDlc(packId = WALLPAPER_SCENE_ENGINE_PACK.id, opts = {}) {
  const id = strT(packId) || WALLPAPER_SCENE_ENGINE_PACK.id, platform = opts.platform ?? process.platform;
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id');
  if (id !== WALLPAPER_SCENE_ENGINE_PACK.id) return fail('unsupported_local_engine_dlc');
  if (platform !== 'win32') return fail('unsupported_platform', { platform, requiredPlatform: 'win32' });
  const check = validateDlcPackManifest({ ...WALLPAPER_SCENE_ENGINE_PACK }, { expectedPackId: id, currentPrismVersion: opts.currentPrismVersion || null, platform, arch: opts.arch });
  if (!check.ok) return check;
  const dlcDir = getDlcRootDir(opts), key = `${normCmp(dlcDir)}::${id}`;
  bumpEpoch(key);
  abortInflight(key);
  let realDlc, targetDir, targetExists;
  try { ({ realDlc, targetDir, exists: targetExists } = resolveSafePackTarget(dlcDir, id, { createDlcDir: true })); } catch (e) {
    return fail(String(e?.message || 'target_stat_failed'));
  }
  const mText = `${JSON.stringify(check.manifest, null, 2)}\n`, mBytes = Buffer.byteLength(mText, 'utf8');
  const metaText = `${JSON.stringify({ id, version: check.manifest.version, source: 'local-we-bridge', mode: 'local-we-bridge', highResource: true, platform: 'win32', localBridgeSupported: true, sha256: '', totalBytes: mBytes, fileCount: 1, installedAt: new Date().toISOString() }, null, 2)}\n`;
  let stagingDir = null;
  try {
    if (targetExists) {
      for (const name of ['dlc.manifest.json', 'manifest.json', '.dlc-meta.json']) {
        const p = path.join(targetDir, name);
        if (fs.existsSync(p)) assertNoSymlink(p);
        writeFileAtomicSync(p, name === '.dlc-meta.json' ? metaText : mText, { mode: 0o600 });
      }
    } else {
      stagingDir = path.join(dlcDir, `.staging-${id}-${process.pid}-${crypto.randomBytes(6).toString('hex')}`);
      fs.mkdirSync(stagingDir, { mode: 0o700 });
      if (!isWithinDir(fs.realpathSync(stagingDir), realDlc, false)) throw new Error('refused_symlink_staging');
      writeExclusiveSync(path.join(stagingDir, 'dlc.manifest.json'), Buffer.from(mText, 'utf8'));
      writeExclusiveSync(path.join(stagingDir, 'manifest.json'), Buffer.from(mText, 'utf8'));
      writeExclusiveSync(path.join(stagingDir, '.dlc-meta.json'), Buffer.from(metaText, 'utf8'));
      fs.renameSync(stagingDir, targetDir);
      stagingDir = null;
    }
    clearMigrationTombstone(id, dlcDir);
    setInstallState(key, id, 'done', mBytes, mBytes, 100);
    return { ok: true, id, version: check.manifest.version, mode: 'local-we-bridge', manifest: check.manifest, installDir: targetDir };
  } catch (err) {
    const code = String(err?.message || 'local_engine_dlc_install_failed');
    setInstallState(key, id, 'error', 0, mBytes, 0, code);
    return fail(code);
  } finally {
    rmTree(stagingDir);
  }
}

const buildBuiltinCatalogPack = (bp, loc) => ({ ...bp, version: loc?.version || bp.version, installed: Boolean(loc), installedVersion: loc?.version || null, removable: Boolean(loc), mode: loc?.mode || (loc ? 'installed' : null), sizeBytes: loc?.sizeBytes || 0, ...(loc?.installDir ? { installDir: loc.installDir } : {}) });

async function fetchRemoteCatalog(manifestUrl, opts = {}) {
  const res = await safeTrustedFetch(manifestUrl, { ...opts, headers: { Accept: 'application/json', 'User-Agent': UA } });
  if (!res.ok) { await cancelRes(res); throw new Error(`manifest_http_${res.status}`); }
  const parsed = JSON.parse((await readResWithLimit(res, MAX_DLC_MANIFEST_BYTES)).toString('utf8').replace(/^\uFEFF/, ''));
  if (!isObj(parsed) || !Array.isArray(parsed.packs)) throw new Error('invalid_remote_manifest');
  return parsed;
}

export async function getDlcState(opts = {}) {
  if (opts.legacyDlcDir || opts.pluginDir) migrateLegacyDlcPacks(opts);
  const show = opts.showDownloadableContent !== false, dlcDir = getDlcRootDir(opts);
  const inst = discoverDlcPacks(opts).packs;
  if (!show) return { ok: true, offline: false, showDownloadableContent: false, remoteFetched: false, dlcDir, packs: inst, installed: inst };
  const lMap = new Map(inst.map((p) => [p.id, p])), bMap = new Map(BUILTIN_DLC_CATALOG.map((p) => [p.id, p])), s = (a, b, c = '') => (typeof a === 'string' && a ? a : b || c);
  try {
    const cat = await fetchRemoteCatalog(opts.manifestUrl || DLC_MANIFEST_URL, opts), mrg = [], seen = new Set();
    for (const it of cat.packs) {
      const id = strT(it?.id);
      if (!DLC_PACK_ID_RE.test(id) || id === 'classic' || seen.has(id)) continue;
      seen.add(id);
      const loc = lMap.get(id), bp = bMap.get(id), hr = it.highResource !== undefined ? Boolean(it.highResource) : (loc?.highResource ?? bp?.highResource);
      const plat = s(strT(it.platform), loc?.platform, bp?.platform), lb = it.localBridgeSupported !== undefined ? Boolean(it.localBridgeSupported) : (loc?.localBridgeSupported ?? bp?.localBridgeSupported);
      mrg.push({
        id, kind: s(it.kind, loc?.kind, bp?.kind || 'pack'), name: s(it.name, loc?.name, bp?.name || id),
        version: s(it.version, loc?.version, bp?.version), minPrismVersion: s(it.minPrismVersion, loc?.minPrismVersion, bp?.minPrismVersion),
        license: s(it.license, loc?.license, bp?.license), description: s(it.description, loc?.description, bp?.description),
        url: typeof it.url === 'string' ? it.url : '', sha256: typeof it.sha256 === 'string' ? it.sha256.toLowerCase() : '',
        ...(hr !== undefined ? { highResource: hr } : {}), ...(plat ? { platform: plat } : {}), ...(lb !== undefined ? { localBridgeSupported: lb } : {}),
        ...(loc?.mode ? { mode: loc.mode } : {}), installed: Boolean(loc), installedVersion: loc?.version || null, removable: Boolean(loc), sizeBytes: loc?.sizeBytes || Number(it.sizeBytes) || 0,
      });
    }
    for (const bp of BUILTIN_DLC_CATALOG) if (!seen.has(bp.id)) { seen.add(bp.id); mrg.push(buildBuiltinCatalogPack(bp, lMap.get(bp.id))); }
    for (const loc of inst) if (!seen.has(loc.id)) mrg.push(loc);
    return { ok: true, offline: false, showDownloadableContent: true, remoteFetched: true, dlcDir, packs: mrg, installed: inst };
  } catch {
    const off = [], seen = new Set();
    for (const loc of inst) { seen.add(loc.id); const bp = bMap.get(loc.id); off.push(bp ? buildBuiltinCatalogPack(bp, loc) : loc); }
    for (const bp of BUILTIN_DLC_CATALOG) if (!seen.has(bp.id)) { seen.add(bp.id); off.push(buildBuiltinCatalogPack(bp, null)); }
    return { ok: true, offline: true, showDownloadableContent: true, remoteFetched: false, dlcDir, packs: off, installed: inst };
  }
}

export function getInstallStatus(packId = WALLPAPER_SCENE_ENGINE_PACK.id, opts = {}) {
  const id = strT(packId) || WALLPAPER_SCENE_ENGINE_PACK.id;
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id');
  const st = INSTALL_STATUS.get(statusKey(id, opts));
  return st ? { ok: true, ...st } : { ok: true, id, phase: 'idle', receivedBytes: 0, totalBytes: 0, percent: 0, error: '' };
}

export async function installRemotePack(packId, opts = {}) {
  const id = strT(packId);
  if (!DLC_PACK_ID_RE.test(id) || id === 'classic') return fail('invalid_pack_id');
  const key = statusKey(id, opts);
  if (INFLIGHT_INSTALLS.has(key)) return INFLIGHT_INSTALLS.get(key).promise;
  const myEp = PACK_EPOCHS.get(key) || 0, ac = new AbortController();
  const sig = opts.signal && AbortSignal.any ? AbortSignal.any([opts.signal, ac.signal]) : (opts.signal || ac.signal);
  const can = () => ac.signal.aborted || (PACK_EPOCHS.get(key) || 0) !== myEp;
  const run = (async () => {
    const onP = opts.onProgress;
    let pm = isObj(opts.packMeta) ? opts.packMeta : null, tot = Number(pm?.sizeBytes) || 0, rec = 0;
    const upd = (ph, r = rec, t = tot, pct = 0, err = '') => { rec = r; tot = t; setInstallState(key, id, ph, r, t, pct, err, onP); };
    const abt = (code, ex) => { upd('error', rec, tot, tot > 0 ? Math.round((rec * 100) / tot) : 0, code); return fail(code, ex); };
    upd('connecting', 0, tot, 0);
    if (!pm) {
      try { pm = (await fetchRemoteCatalog(opts.manifestUrl || DLC_MANIFEST_URL, { ...opts, signal: sig })).packs.find((p) => strT(p?.id) === id) || null; } catch (err) {
        return abt(can() ? 'install_cancelled' : String(err?.message || 'manifest_fetch_failed'));
      }
    }
    if (can()) return abt('install_cancelled');
    if (!pm) return abt('pack_not_found');
    tot = Number(pm.sizeBytes) || tot;
    const u = strT(pm.url), exp = strT(pm.sha256).toLowerCase();
    if (!isTrustedDlcUrl(u)) return abt('untrusted_dlc_url');
    if (!SHA256_HEX_RE.test(exp)) return abt('missing_pack_sha256');
    let zBuf;
    try {
      const res = await safeTrustedFetch(u, { ...opts, signal: sig, headers: { Accept: 'application/zip, application/octet-stream', 'User-Agent': UA } });
      if (!res.ok) { await cancelRes(res); return abt(`pack_http_${res.status}`); }
      const hl = Number(getHeaderVal(res.headers, 'content-length'));
      if (Number.isFinite(hl) && hl > 0) tot = hl;
      upd('downloading', 0, tot, 0);
      zBuf = await readResWithLimit(res, MAX_DLC_ZIP_BYTES, (r, h) => {
        if (!can()) { const t = h > 0 ? h : tot; upd('downloading', r, t, t > 0 ? Math.min(100, Math.round((r * 100) / t)) : 0); }
      });
    } catch (err) { return abt(can() ? 'install_cancelled' : String(err?.message || 'pack_fetch_failed')); }
    if (can()) return abt('install_cancelled');
    const fTot = tot || zBuf.byteLength;
    upd('verifying', zBuf.byteLength, fTot, 100);
    const act = sha256Hex(zBuf);
    if (act !== exp) return abt('sha256_mismatch', { expected: exp, actual: act });
    if (can()) return abt('install_cancelled');
    upd('extracting', zBuf.byteLength, fTot, 100);
    const res = installVerifiedZipBuffer(zBuf, { ...opts, expectedPackId: id, source: 'remote', sha256: act, sha256Verified: true, allowEngineBinaries: pm.kind === 'engine-dlc' || id === WALLPAPER_SCENE_ENGINE_PACK.id });
    if (can()) { try { const { targetDir, exists } = resolveSafePackTarget(getDlcRootDir(opts), id); if (exists) rmTree(targetDir); } catch {} return abt('install_cancelled'); }
    upd(res.ok ? 'done' : 'error', zBuf.byteLength, fTot, 100, res.ok ? '' : (res.error || 'dlc_extract_failed'));
    return res;
  })().finally(() => { INFLIGHT_INSTALLS.delete(key); });
  INFLIGHT_INSTALLS.set(key, { promise: run, ac });
  return run;
}

export function importOfflineZip(zipPath, opts = {}) {
  if (typeof zipPath !== 'string' || !zipPath.trim() || zipPath.includes('\0')) return fail('invalid_zip_path');
  let zipBuf;
  try {
    const resolved = assertNoSymlink(zipPath.trim()), st = fs.lstatSync(resolved);
    if (!st.isFile() || st.isSymbolicLink()) return fail('refused_symlink_zip');
    if (st.size > MAX_DLC_ZIP_BYTES) return fail('zip_archive_too_large');
    zipBuf = fs.readFileSync(resolved);
  } catch (err) { return fail(String(err?.message || 'zip_read_failed')); }
  const actualSha = sha256Hex(zipBuf);
  let sha256Verified = false;
  if (opts.expectedSha256) {
    const exp = strT(opts.expectedSha256).toLowerCase();
    if (!SHA256_HEX_RE.test(exp) || actualSha !== exp) return fail('sha256_mismatch', { expected: exp, actual: actualSha });
    sha256Verified = true;
  }
  const allowBin = opts.allowEngineBinaries !== false && (opts.allowEngineBinaries ?? true);
  const res = installVerifiedZipBuffer(zipBuf, { ...opts, source: 'offline', sha256: actualSha, sha256Verified, allowEngineBinaries: allowBin });
  if (res.ok) setInstallState(statusKey(res.id, opts), res.id, 'done', zipBuf.byteLength, zipBuf.byteLength, 100);
  return res;
}

function clearReadOnlyRecursive(dirPath, rootDir) {
  const stack = [dirPath];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur || !isWithinDir(cur, rootDir, true)) continue;
    try {
      const st = fs.lstatSync(cur);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) {
        try { fs.chmodSync(cur, 0o777); } catch {}
        for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
          if (!ent.isSymbolicLink?.()) stack.push(path.join(cur, ent.name));
        }
      } else if (st.isFile()) {
        try { fs.chmodSync(cur, 0o666); } catch {}
      }
    } catch {}
  }
}

function isLegacyDeletePendingShell(dirPath) {
  const stack = [dirPath];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (!cur) continue;
    let st;
    try {
      st = fs.lstatSync(cur);
    } catch (err) {
      if (err && (err.code === 'EPERM' || err.code === 'ENOENT' || err.code === 'EACCES' || err.code === 'EBUSY')) continue;
      return false;
    }
    if (st.isSymbolicLink() || !st.isDirectory()) return false;
    let entries;
    try {
      entries = fs.readdirSync(cur, { withFileTypes: true });
    } catch (err) {
      if (err && (err.code === 'EPERM' || err.code === 'ENOENT' || err.code === 'EACCES' || err.code === 'EBUSY')) continue;
      return false;
    }
    for (const ent of entries) {
      if (ent.name === 'dlc.manifest.json' || ent.name === 'manifest.json' || !ent.isDirectory?.()) return false;
      stack.push(path.join(cur, ent.name));
    }
  }
  return true;
}

function tryRemovePackOnce(id, opts, key) {
  const canonicalCmp = normCmp(path.join(getDlcRootDir(opts), id));
  const targetDirs = collectPackInstallDirs(id, opts, { ignoreTombstones: true });
  const rmFn = opts.rmSyncImpl || fs.rmSync;
  if (!opts.rmSyncImpl) {
    const parents = new Set([getDlcRootDir(opts), opts.legacyDlcDir, opts.pluginDir ? path.join(opts.pluginDir, 'dlc') : null].filter(Boolean));
    for (const parent of parents) {
      try {
        for (const ent of fs.readdirSync(parent, { withFileTypes: true })) {
          if (ent.isDirectory() && !ent.isSymbolicLink?.() && ent.name.startsWith(`.trash-${id}-`)) {
            const staleTrash = path.join(parent, ent.name);
            clearReadOnlyRecursive(staleTrash, staleTrash);
            try { fs.rmSync(staleTrash, { recursive: true, force: true }); } catch {}
          }
        }
      } catch {}
    }
  }
  if (targetDirs.length === 0) return { ok: true, id, removed: false, verifiedRemoved: true, freedBytes: 0, targetDir: null, remainingDirs: [], legacyPendingDirs: [] };
  let freedBytes = 0;
  let lastError = null;
  const remainingDirs = [];
  const legacyPendingDirs = [];
  for (const dir of targetDirs) {
    const before = calcDirSizeSafe(dir, dir);
    try { rmFn(dir, { recursive: true, force: true }); } catch (err) { lastError = err; }
    if (fs.existsSync(dir) && !opts.rmSyncImpl) {
      clearReadOnlyRecursive(dir, dir);
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (err) { lastError = err; }
    }
    if (fs.existsSync(dir) && !opts.rmSyncImpl) {
      const trashDir = path.join(path.dirname(dir), `.trash-${id}-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
      try {
        fs.renameSync(dir, trashDir);
        clearReadOnlyRecursive(trashDir, trashDir);
        try { fs.rmSync(trashDir, { recursive: true, force: true }); } catch (err) { lastError = err; }
        if (fs.existsSync(trashDir)) {
          try { fs.renameSync(trashDir, dir); } catch {}
        }
      } catch (err) {
        lastError = err;
      }
    }
    if (fs.existsSync(dir)) {
      if (normCmp(dir) !== canonicalCmp && isLegacyDeletePendingShell(dir)) legacyPendingDirs.push(dir);
      else remainingDirs.push(dir);
    } else {
      freedBytes += before;
    }
  }
  INSTALL_STATUS.delete(key);
  const ok = remainingDirs.length === 0 && legacyPendingDirs.length === 0;
  return { ok, id, removed: remainingDirs.length === 0, verifiedRemoved: ok, freedBytes, targetDir: remainingDirs[0] || legacyPendingDirs[0] || targetDirs[0], remainingDirs, legacyPendingDirs, lastError };
}

function finalizeUninstallSyncOrTail(id, opts, rmRes, runtimeStopped, windowsCleaned) {
  recordMigrationTombstone(id, opts);
  for (const dir of opts.cacheDirs || []) {
    try { assertNoSymlink(dir, { expectDir: true }); fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
  const fallback = revertWallpaperConfig(id, opts);
  if (fallback.error) {
    return { ok: false, id, removed: true, verifiedRemoved: true, freedBytes: rmRes.freedBytes, code: 'dlc_config_fallback_failed', error: fallback.error, fallback, humanError: humanError('dlc_config_fallback_failed', id, opts.locale) };
  }
  const cfgDir = opts.geminiConfigDir || path.join(opts.homeDir || os.homedir(), '.gemini', 'config');
  const prefsPath = opts.wePropsConfigPath || path.join(cfgDir, 'obsidian-prism-we-props.json');
  let prefsPurged = false;
  if (opts.purgePrefs === true && fs.existsSync(prefsPath)) {
    try { assertNoSymlink(prefsPath); fs.unlinkSync(prefsPath); prefsPurged = true; } catch (err) {
      return { ok: false, id, removed: true, verifiedRemoved: true, freedBytes: rmRes.freedBytes, code: 'dlc_preferences_purge_failed', error: String(err?.message || err), humanError: humanError('dlc_preferences_purge_failed', id, opts.locale) };
    }
  }
  return { ok: true, id, removed: Boolean(rmRes.targetDir), verifiedRemoved: true, freedBytes: rmRes.freedBytes, purgePrefs: Boolean(opts.purgePrefs), prefsPurged, runtimeStopped, windowsCleaned, fallback };
}

async function finishUninstallAsync(id, opts, initialRm, runtimeStopped, windowsCleaned) {
  let rmRes = initialRm;
  let totalFreedBytes = initialRm.freedBytes || 0;
  const delays = Array.isArray(opts.retryDelaysMs) ? opts.retryDelaysMs : [150, 300, 500, 700, 850];
  for (const ms of delays) {
    if (rmRes.ok) break;
    const waitMs = Math.max(0, Number(ms) || 0);
    if (waitMs > 0) await new Promise((r) => setTimeout(r, waitMs));
    rmRes = tryRemovePackOnce(id, opts, statusKey(id, opts));
    totalFreedBytes += rmRes.freedBytes || 0;
  }
  if (rmRes.remainingDirs?.length > 0) {
    const lockedPath = rmRes.remainingDirs[0] || rmRes.targetDir;
    return { ok: false, id, removed: false, verifiedRemoved: false, freedBytes: 0, code: 'dlc_files_locked', error: 'dlc_files_locked', lockedPath, humanError: humanError('dlc_files_locked', id, opts.locale) };
  }
  const legacyCleanupPending = Array.isArray(rmRes.legacyPendingDirs) && rmRes.legacyPendingDirs.length > 0;
  const mergedRm = { ...rmRes, freedBytes: totalFreedBytes };
  const res = finalizeUninstallSyncOrTail(id, opts, mergedRm, runtimeStopped, windowsCleaned);
  if (typeof opts.fallbackConfig === 'function') {
    try {
      const fbRes = await opts.fallbackConfig({ id, purgePrefs: Boolean(opts.purgePrefs), wallpaperConfigPath: res.fallback?.wallpaperConfigPath, reverted: res.fallback?.reverted || [] });
      if (fbRes && fbRes.ok === false && res.ok) {
        const code = fbRes.code || 'dlc_preferences_purge_failed';
        return { ok: false, id, removed: Boolean(mergedRm.targetDir), verifiedRemoved: true, freedBytes: mergedRm.freedBytes, code, error: fbRes.error || code, ...(fbRes.lockedPath ? { lockedPath: fbRes.lockedPath } : {}), humanError: humanError(code, id, opts.locale) };
      }
    } catch (err) {
      if (res.ok) {
        const code = err?.code === 'dlc_preferences_purge_failed' || err?.code === 'dlc_config_fallback_failed' ? err.code : 'dlc_uninstall_failed';
        return { ok: false, id, removed: Boolean(mergedRm.targetDir), verifiedRemoved: true, freedBytes: mergedRm.freedBytes, code, error: String(err?.message || code), ...(err?.lockedPath ? { lockedPath: err.lockedPath } : {}), humanError: humanError(code, id, opts.locale) };
      }
    }
  }
  return legacyCleanupPending ? { ...res, legacyCleanupPending: true } : res;
}

export async function uninstallDlcPackage(packId, opts = {}) {
  const id = strT(packId);
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id', { freedBytes: 0 });
  if (id === 'classic') return fail('cannot_uninstall_builtin', { freedBytes: 0 });
  const key = statusKey(id, opts);
  bumpEpoch(key);
  const inf = abortInflight(key);
  try {
    let runtimeStopped = false, windowsCleaned = false;
    const stopHook = opts.stopRuntime || opts.onBeforeUninstall;
    if (typeof stopHook === 'function') { await stopHook(id, findPackInstallDir(id, opts)); runtimeStopped = true; }
    if (inf) await inf.promise.catch(() => {});
    if (typeof opts.cleanupSceneWindows === 'function') {
      const cleanRes = await opts.cleanupSceneWindows(id);
      if (cleanRes && cleanRes.ok === false) {
        return { ok: false, id, removed: false, verifiedRemoved: false, freedBytes: 0, code: 'scene_windows_cleanup_failed', error: 'scene_windows_cleanup_failed', cleanup: cleanRes, humanError: humanError('scene_windows_cleanup_failed', id, opts.locale) };
      }
      windowsCleaned = true;
    }
    const rmRes = tryRemovePackOnce(id, opts, key);
    return await finishUninstallAsync(id, opts, rmRes, runtimeStopped, windowsCleaned);
  } catch (err) {
    const code = typeof err?.code === 'string' && (err.code.startsWith('dlc_') || err.code === 'scene_windows_cleanup_failed') ? err.code : 'dlc_uninstall_failed';
    return { ok: false, id, removed: false, verifiedRemoved: false, freedBytes: 0, code, error: String(err?.message || code), ...(err?.cleanup ? { cleanup: err.cleanup } : {}), humanError: humanError(code, id, opts.locale) };
  }
}

export function uninstallPack(packId, opts = {}) {
  const id = strT(packId);
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id', { freedBytes: 0 });
  if (id === 'classic') return fail('cannot_uninstall_builtin', { freedBytes: 0 });
  const key = statusKey(id, opts);
  if (opts.stopRuntime || opts.onBeforeUninstall || opts.cleanupSceneWindows || opts.fallbackConfig || INFLIGHT_INSTALLS.has(key)) {
    return uninstallDlcPackage(id, opts);
  }
  bumpEpoch(key);
  const rmRes = tryRemovePackOnce(id, opts, key);
  if (!rmRes.ok) return finishUninstallAsync(id, opts, rmRes, false, false);
  return finalizeUninstallSyncOrTail(id, opts, rmRes, false, false);
}

const cSvc = (fn, d) => (arg, o = {}) => fn(arg, { ...d, ...o });
export function createDlcManagerService(d = {}) {
  return {
    manifestUrl: d.manifestUrl || DLC_MANIFEST_URL,
    getThemeManifest: cSvc(getThemeManifest, d), getDlcState: (o = {}) => getDlcState({ ...d, ...o }),
    getInstallStatus: cSvc(getInstallStatus, d), installRemotePack: cSvc(installRemotePack, d),
    installLocalEngineDlc: cSvc(installLocalEngineDlc, d), importOfflineZip: cSvc(importOfflineZip, d),
    verifyDlcPackage: cSvc(verifyDlcPackage, d), discoverDlcPacks: (o = {}) => discoverDlcPacks({ ...d, ...o }),
    activateDlcPackage: cSvc(activateDlcPackage, d), deactivateDlcPackage: cSvc(deactivateDlcPackage, d),
    uninstallDlcPackage: cSvc(uninstallDlcPackage, d), uninstallPack: cSvc(uninstallPack, d),
  };
}
