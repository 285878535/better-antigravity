import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { assertNoSymlink } from '../security/net-guard.mjs';
import { writeFileAtomicSync } from '../daemon/fs-atomic.mjs';

const ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const TOMBSTONE_FILE = '.dlc-migration-tombstones.json';
const rmTree = (target) => { try { fs.rmSync(target, { recursive: true, force: true }); } catch {} };
const norm = (value) => process.platform === 'win32' ? path.resolve(value).toLowerCase() : path.resolve(value);
const within = (candidate, root, allowEq = false) => { const c = norm(candidate), r = norm(root); return c === r ? allowEq : c.startsWith(r.endsWith(path.sep) ? r : `${r}${path.sep}`); };
const rootFor = (opts = {}) => {
  if (typeof opts === 'string' && opts.trim()) return path.resolve(opts.trim());
  if (typeof opts.dlcDir === 'string' && opts.dlcDir.trim()) return path.resolve(opts.dlcDir.trim());
  const base = typeof opts.baseDir === 'string' && opts.baseDir.trim() ? path.resolve(opts.baseDir.trim()) : path.join(path.resolve(opts.homeDir || os.homedir()), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
  return path.join(base, 'dlc');
};
export function readMigrationTombstones(optsOrDir = {}) {
  const dlcDir = rootFor(optsOrDir);
  const filePath = path.join(dlcDir, TOMBSTONE_FILE);
  try {
    const dirStat = fs.lstatSync(dlcDir);
    if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) return new Set();
    const fileStat = fs.lstatSync(filePath);
    if (fileStat.isSymbolicLink() || !fileStat.isFile() || fileStat.size > 128 * 1024) return new Set();
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.uninstalled) ? parsed.uninstalled : []);
    return new Set(list.filter((item) => typeof item === 'string' && ID_RE.test(item)));
  } catch {
    return new Set();
  }
}
function writeMigrationTombstones(dlcDir, tombstones) {
  try {
    const dirStat = fs.lstatSync(dlcDir);
    if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) return;
    assertNoSymlink(dlcDir, { expectDir: true });
    const filePath = path.join(dlcDir, TOMBSTONE_FILE);
    if (fs.existsSync(filePath)) assertNoSymlink(filePath);
    if (tombstones.size === 0) {
      if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
      return;
    }
    writeFileAtomicSync(filePath, `${JSON.stringify({ schemaVersion: 1, uninstalled: [...tombstones].sort() }, null, 2)}\n`, { mode: 0o600 });
  } catch {}
}
export function recordMigrationTombstone(packId, optsOrDir = {}) {
  if (typeof packId !== 'string' || !ID_RE.test(packId)) return;
  const dlcDir = rootFor(optsOrDir);
  if (!fs.existsSync(dlcDir)) return;
  const set = readMigrationTombstones(dlcDir);
  if (set.has(packId)) return;
  set.add(packId);
  writeMigrationTombstones(dlcDir, set);
}
export function clearMigrationTombstone(packId, optsOrDir = {}) {
  if (typeof packId !== 'string' || !ID_RE.test(packId)) return;
  const dlcDir = rootFor(optsOrDir);
  if (!fs.existsSync(dlcDir)) return;
  const set = readMigrationTombstones(dlcDir);
  if (!set.delete(packId)) return;
  writeMigrationTombstones(dlcDir, set);
}
export const manifestPathFor = (dir) => {
  for (const name of ['dlc.manifest.json', 'manifest.json']) {
    const file = path.join(dir, name);
    try { const stat = fs.lstatSync(file); if (stat.isFile() && !stat.isSymbolicLink() && stat.size <= 512 * 1024) return file; } catch {}
  }
  return null;
};
const copyTree = (source, target, root = source) => {
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink()) throw new Error('refused_symlink_migration');
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true, mode: 0o700 });
    for (const entry of fs.readdirSync(source, { withFileTypes: true })) copyTree(path.join(source, entry.name), path.join(target, entry.name), root);
  } else if (stat.isFile() && within(source, root, true)) fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
  else throw new Error('invalid_migration_entry');
};

export function migrateLegacyDlcPacks(opts = {}) {
  const legacy = opts.legacyDlcDir || (opts.pluginDir ? path.join(opts.pluginDir, 'dlc') : ''), dlcDir = rootFor(opts), migrated = [], skipped = [];
  if (!legacy) return { ok: true, migrated, skipped };
  let legacyReal;
  try { if (fs.lstatSync(path.resolve(legacy)).isSymbolicLink()) return { ok: true, migrated, skipped }; legacyReal = fs.realpathSync(path.resolve(legacy)); } catch { return { ok: true, migrated, skipped }; }
  let entries;
  try { entries = fs.readdirSync(legacyReal, { withFileTypes: true }); fs.mkdirSync(dlcDir, { recursive: true, mode: 0o700 }); assertNoSymlink(dlcDir, { expectDir: true }); } catch { return { ok: true, migrated, skipped }; }
  try { if (norm(legacyReal) === norm(fs.realpathSync(dlcDir))) return { ok: true, migrated, skipped }; } catch { return { ok: true, migrated, skipped }; }
  const tombstones = readMigrationTombstones(dlcDir);
  for (const entry of entries) {
    if (!entry || entry.isSymbolicLink?.() || !entry.isDirectory?.() || !ID_RE.test(entry.name)) continue;
    const source = path.join(legacyReal, entry.name), target = path.join(dlcDir, entry.name);
    if (tombstones.has(entry.name) || !manifestPathFor(source) || fs.existsSync(target)) { skipped.push(entry.name); continue; }
    const staging = path.join(dlcDir, `.staging-migrate-${entry.name}-${process.pid}-${crypto.randomBytes(5).toString('hex')}`);
    try { copyTree(source, staging); if (fs.existsSync(target)) { skipped.push(entry.name); rmTree(staging); continue; } fs.renameSync(staging, target); migrated.push(entry.name); } catch { skipped.push(entry.name); rmTree(staging); }
  }
  return { ok: true, migrated, skipped };
}
