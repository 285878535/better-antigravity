import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import {
  activateDlcPackage, deactivateDlcPackage, discoverDlcPacks, getDlcRootDir, getThemeManifest,
  importOfflineZip, uninstallDlcPackage, uninstallPack, validateDlcPackManifest, verifyDlcPackage,
} from '../src/dlc/dlc-manager.mjs';

const require = createRequire(import.meta.url);
const cdp = require('../cdp.js');
const teardowns = require('../src/channels/channel-teardowns.cjs');
const tmp = (name) => fs.mkdtempSync(path.join(os.tmpdir(), `prism-dlc-${name}-`));

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files) {
  const localParts = [], centralParts = [];
  let offset = 0;
  for (const [name, value] of Object.entries(files)) {
    const filename = Buffer.from(name), data = Buffer.from(value), crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(filename.length, 26); localParts.push(local, filename, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8); central.writeUInt16LE(0, 10); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(filename.length, 28);
    central.writeUInt32LE(offset, 42); centralParts.push(central, filename);
    offset += local.length + filename.length + data.length;
  }
  const directory = Buffer.concat(centralParts), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, directory, end]);
}

function validManifest(id, extra = {}) {
  return { id, kind: 'theme', name: id, version: '1.0.0', minPrismVersion: '1.0.0', license: 'GPL-3.0-only', ...extra };
}

function installPack(root, id, manifest, files = {}) {
  const dir = path.join(root, id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'dlc.manifest.json'), JSON.stringify(manifest));
  for (const [rel, data] of Object.entries(files)) {
    const file = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data);
  }
  return dir;
}

test('DLC root, manifest compatibility and structured platform/version validation', () => {
  const home = path.join(os.tmpdir(), 'prism-home');
  assert.equal(getDlcRootDir({ homeDir: home }), path.join(home, '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism', 'dlc'));
  assert.equal(getDlcRootDir({ baseDir: 'relative-root' }), path.resolve('relative-root', 'dlc'));
  const base = validManifest('compat-pack', { compat: { minPrismVersion: '1.0.0', maxPrismVersion: '1.0.9', platforms: ['win32'], arch: ['x64'] } });
  assert.equal(validateDlcPackManifest(base, { currentPrismVersion: '1.0.10', platform: 'win32', arch: 'x64' }).error, 'prism_version_too_new');
  assert.equal(validateDlcPackManifest(base, { currentPrismVersion: '1.0.8', platform: 'darwin', arch: 'x64' }).error, 'unsupported_platform');
  assert.equal(validateDlcPackManifest(base, { currentPrismVersion: '1.0.8', platform: 'win32', arch: 'arm64' }).error, 'unsupported_arch');
});

test('DLC lifecycle verifies declared hashes and reports missing or tampered files as corrupted', async () => {
  const root = tmp('lifecycle');
  try {
    const data = Buffer.from('original'), digest = crypto.createHash('sha256').update(data).digest('hex');
    const manifest = validManifest('sample-pack', { integrity: { algorithm: 'sha256', files: { 'payload/data.txt': digest } }, provides: ['theme'], lifecycle: { entry: 'payload/data.txt' } });
    const dir = installPack(root, manifest.id, manifest, { 'payload/data.txt': data });
    const discovered = discoverDlcPacks({ dlcDir: root });
    assert.equal(discovered.packs[0].verified, true);
    assert.equal((await activateDlcPackage(manifest.id, { dlcDir: root, activate: ({ id }) => assert.equal(id, manifest.id) })).status, 'active');
    assert.equal((await deactivateDlcPackage(manifest.id, { dlcDir: root, deactivate() {} })).deactivated, true);
    fs.writeFileSync(path.join(dir, 'payload/data.txt'), 'tampered');
    const damaged = verifyDlcPackage(manifest.id, { dlcDir: root });
    assert.equal(damaged.corrupted, true); assert.deepEqual(damaged.mismatchedFiles, ['payload/data.txt']);
    fs.rmSync(path.join(dir, 'payload/data.txt'));
    assert.deepEqual(verifyDlcPackage(manifest.id, { dlcDir: root }).missingFiles, ['payload/data.txt']);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('offline ZIP integrity is checked before writes and engine binaries require an engine manifest', () => {
  const root = tmp('zip'), archive = path.join(root, 'pack.zip');
  try {
    const content = Buffer.from('engine'), wrong = '0'.repeat(64);
    const manifest = { ...validManifest('engine-pack', { kind: 'engine-dlc' }), integrity: { algorithm: 'sha256', files: { 'engine.exe': wrong } } };
    fs.writeFileSync(archive, buildZip({ 'dlc.manifest.json': JSON.stringify(manifest), 'engine.exe': content }));
    const rejected = importOfflineZip(archive, { dlcDir: path.join(root, 'dlc') });
    assert.equal(rejected.error, 'dlc_integrity_failed'); assert.equal(fs.existsSync(path.join(root, 'dlc')), false);
    manifest.integrity.files['engine.exe'] = crypto.createHash('sha256').update(content).digest('hex');
    fs.writeFileSync(archive, buildZip({ 'dlc.manifest.json': JSON.stringify(manifest), 'engine.exe': content }));
    assert.equal(importOfflineZip(archive, { dlcDir: path.join(root, 'dlc') }).ok, true);
    const themeZip = path.join(root, 'theme.zip');
    fs.writeFileSync(themeZip, buildZip({ 'manifest.json': JSON.stringify(validManifest('plain-theme')), 'evil.exe': content }));
    assert.equal(importOfflineZip(themeZip, { dlcDir: path.join(root, 'dlc') }).error, 'blocked_file_extension');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('legacy packs migrate without deleting source and remain readable when destination cannot be written', () => {
  const root = tmp('migration'), plugin = path.join(root, 'plugin'), legacyDir = path.join(plugin, 'dlc'), id = 'legacy-pack';
  try {
    const legacyPack = installPack(legacyDir, id, validManifest(id, { capabilities: { palette: true } }), { 'theme.css': 'body{}' });
    const opts = { pluginDir: plugin, dlcDir: path.join(root, 'new', 'dlc') };
    assert.equal(discoverDlcPacks(opts).packs[0].verified, true);
    assert.equal(fs.existsSync(path.join(opts.dlcDir, id, 'theme.css')), true);
    assert.equal(fs.existsSync(path.join(legacyPack, 'theme.css')), true);
    const blockedRoot = path.join(root, 'blocked'); fs.writeFileSync(blockedRoot, 'file');
    assert.equal(verifyDlcPackage(id, { pluginDir: plugin, dlcDir: blockedRoot }).ok, true);
    assert.equal(getThemeManifest(id, { pluginDir: plugin, dlcDir: blockedRoot }).id, id);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('uninstall awaits runtime and window cleanup, verifies deletion and applies preferences policy', async () => {
  const root = tmp('uninstall'), dlcDir = path.join(root, 'dlc'), configDir = path.join(root, 'config');
  fs.mkdirSync(configDir); const id = 'scene-pack'; installPack(dlcDir, id, validManifest(id));
  const wallpaperPath = path.join(configDir, 'obsidian-prism-wallpaper.json');
  fs.writeFileSync(wallpaperPath, JSON.stringify({ slots: { dark: { source: { kind: 'scene', id }, mediaType: 'video' }, light: { kind: 'builtin', builtinId: 'classic' } } }));
  const prefsPath = path.join(configDir, 'obsidian-prism-we-props.json'); fs.writeFileSync(prefsPath, '{"keep":true}');
  const order = [];
  try {
    const result = await uninstallDlcPackage(id, {
      dlcDir, geminiConfigDir: configDir,
      async stopRuntime() { order.push('stop'); },
      async cleanupSceneWindows() { order.push('windows'); },
      rmSyncImpl(target, options) { order.push('remove'); fs.rmSync(target, options); },
      async fallbackConfig() { order.push('fallback'); },
    });
    assert.deepEqual(order, ['stop', 'windows', 'remove', 'fallback']);
    assert.equal(result.verifiedRemoved, true); assert.equal(result.prefsPurged, false);
    assert.equal(fs.readFileSync(prefsPath, 'utf8'), '{"keep":true}');
    const config = JSON.parse(fs.readFileSync(wallpaperPath, 'utf8'));
    assert.deepEqual(config.slots.dark.source, { kind: 'builtin', builtinId: 'obsidian-caustics' });
    assert.equal(config.slots.dark.mediaType, undefined);
    const id2 = 'prefs-pack'; installPack(dlcDir, id2, validManifest(id2));
    const purged = await uninstallDlcPackage(id2, { dlcDir, geminiConfigDir: configDir, purgePrefs: true });
    assert.equal(purged.prefsPurged, true); assert.equal(fs.existsSync(prefsPath), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('locked uninstall reports a truthful failure with localized humanError', async () => {
  const root = tmp('locked'), dlcDir = path.join(root, 'dlc'), id = 'locked-pack';
  try {
    installPack(dlcDir, id, validManifest(id));
    const result = await uninstallDlcPackage(id, { dlcDir, retryDelaysMs: [], rmSyncImpl() { const error = new Error('busy'); error.code = 'EBUSY'; throw error; } });
    assert.equal(result.ok, false); assert.equal(result.removed, false); assert.equal(result.code, 'dlc_files_locked');
    assert.equal(fs.existsSync(path.join(dlcDir, id)), true);
    for (const locale of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']) {
      const localized = await uninstallDlcPackage(id, { dlcDir, locale, retryDelaysMs: [], rmSyncImpl() { const error = new Error('busy'); error.code = 'EPERM'; throw error; } });
      assert.deepEqual(Object.keys(localized.humanError).sort(), ['action', 'message', 'what', 'why']);
      if (locale === 'en') assert.doesNotMatch(JSON.stringify(localized.humanError), /[\u3400-\u9fff]/);
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('synchronous uninstall compatibility and Ch7 disable path remain intact', () => {
  const root = tmp('sync');
  try {
    installPack(path.join(root, 'dlc'), 'sync-pack', validManifest('sync-pack'));
    const result = uninstallPack('sync-pack', { baseDir: root });
    assert.equal(result instanceof Promise, false); assert.equal(result.verifiedRemoved, true);
    const wallpaper = cdp.findChannel('wallpaper');
    assert.equal(wallpaper.shouldEnable(cdp.DEFAULT_CONFIG), true);
    assert.ok(wallpaper.build(cdp.DEFAULT_CONFIG, { noDiskCache: true }).length > 0);
    const disabled = { ...cdp.DEFAULT_CONFIG, features: { wallpaper: false } };
    assert.equal(wallpaper.shouldEnable(disabled), false); assert.equal(wallpaper.build(disabled, { noDiskCache: true }), '');
    const expression = teardowns.WALLPAPER_REMOVE_EXPRESSION;
    for (const token of ['--ag-wp-', '--ag-wp-glow-', 'data-ag-wp-', 'ag-prism-wp-fg-canvas', 'ag-prism-wp-plaque']) assert.ok(expression.includes(token));
    assert.equal(expression.includes('ag-prism-wp-split-curtain'), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('legacy packs do not reappear after explicit uninstall and tombstone clears on reinstall', async () => {
  const root = tmp('tombstone'), plugin = path.join(root, 'plugin'), legacyDir = path.join(plugin, 'dlc');
  const dlcDir = path.join(root, 'sidecar', 'dlc'), id = 'zombie-pack';
  try {
    installPack(legacyDir, id, validManifest(id, { capabilities: { palette: true } }), { 'theme.css': 'body{}' });
    const opts = { pluginDir: plugin, legacyDlcDir: legacyDir, dlcDir };
    assert.equal(discoverDlcPacks(opts).packs.length, 1);
    assert.equal(fs.existsSync(path.join(dlcDir, id)), true);

    const uninst = await uninstallDlcPackage(id, opts);
    assert.equal(uninst.ok, true);
    assert.equal(uninst.removed, true);
    assert.equal(fs.existsSync(path.join(dlcDir, id)), false);
    assert.equal(fs.existsSync(path.join(legacyDir, id)), false);
    assert.equal(discoverDlcPacks(opts).packs.length, 0);
    assert.equal(verifyDlcPackage(id, opts).ok, false);

    // Even if legacy directory is externally restored without explicit install, tombstone blocks re-migration
    installPack(legacyDir, id, validManifest(id, { capabilities: { palette: true } }), { 'theme.css': 'body{}' });
    assert.equal(discoverDlcPacks(opts).packs.length, 0);
    assert.equal(verifyDlcPackage(id, opts).ok, false);

    // Explicit offline ZIP reinstall clears the tombstone cleanly
    const zipPath = path.join(root, 'reinstall.zip');
    fs.writeFileSync(zipPath, buildZip({ 'dlc.manifest.json': JSON.stringify(validManifest(id, { capabilities: { palette: true } })), 'theme.css': 'body{color:#fff}' }));
    assert.equal(importOfflineZip(zipPath, opts).ok, true);
    assert.equal(discoverDlcPacks(opts).packs.length, 1);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('uninstall clears read-only bits cleanly across canonical and legacy DLC directories', async () => {
  const root = tmp('readonly-uninst'), plugin = path.join(root, 'plugin'), legacyDir = path.join(plugin, 'dlc');
  const dlcDir = path.join(root, 'sidecar', 'dlc'), id = 'ro-pack';
  try {
    const legPack = installPack(legacyDir, id, validManifest(id), { 'bin/helper.txt': 'locked-ro' });
    const canPack = installPack(dlcDir, id, validManifest(id), { 'bin/helper.txt': 'locked-ro' });
    fs.chmodSync(path.join(legPack, 'bin', 'helper.txt'), 0o444);
    fs.chmodSync(path.join(canPack, 'bin', 'helper.txt'), 0o444);
    const res = await uninstallDlcPackage(id, { dlcDir, pluginDir: plugin, legacyDlcDir: legacyDir, retryDelaysMs: [10] });
    assert.equal(res.ok, true);
    assert.equal(fs.existsSync(legPack), false);
    assert.equal(fs.existsSync(canPack), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('legacy empty DELETE_PENDING shell allows uninstall to tombstone and revert while real legacy files still fail closed', async () => {
  const root = tmp('legacy-shell'), plugin = path.join(root, 'plugin'), legacyDir = path.join(plugin, 'dlc');
  const dlcDir = path.join(root, 'sidecar', 'dlc'), configDir = path.join(root, 'config'), id = 'shell-pack';
  fs.mkdirSync(configDir, { recursive: true });
  const wpCfg = path.join(configDir, 'obsidian-prism-wallpaper.json');
  try {
    // 1) Legacy dir containing real manifest/file locked EPERM -> MUST still fail with dlc_files_locked
    const canPack = installPack(dlcDir, id, validManifest(id));
    const legPack = installPack(legacyDir, id, validManifest(id), { 'bin/app.exe': 'bin' });
    const blocked = await uninstallDlcPackage(id, {
      dlcDir, pluginDir: plugin, legacyDlcDir: legacyDir, geminiConfigDir: configDir, retryDelaysMs: [],
      rmSyncImpl(target, options) {
        if (path.resolve(target) === path.resolve(legPack)) { const e = new Error('busy'); e.code = 'EPERM'; throw e; }
        fs.rmSync(target, options);
      },
    });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.code, 'dlc_files_locked');

    // 2) Legacy dir reduced to an empty shell (0 manifests, 0 real files, simulating STATUS_DELETE_PENDING bin/) -> completes uninstall + tombstone + config fallback
    fs.rmSync(legPack, { recursive: true, force: true });
    fs.mkdirSync(path.join(legPack, 'bin'), { recursive: true });
    fs.writeFileSync(wpCfg, JSON.stringify({ slots: { dark: { source: { kind: 'scene', id } } } }));
    const pass = await uninstallDlcPackage(id, {
      dlcDir, pluginDir: plugin, legacyDlcDir: legacyDir, geminiConfigDir: configDir, retryDelaysMs: [],
      rmSyncImpl(target, options) {
        if (path.resolve(target) === path.resolve(legPack)) { const e = new Error('delete pending'); e.code = 'EPERM'; throw e; }
        fs.rmSync(target, options);
      },
    });
    assert.equal(pass.ok, true);
    assert.equal(pass.legacyCleanupPending, true);
    assert.equal(fs.existsSync(canPack), false);
    assert.deepEqual(JSON.parse(fs.readFileSync(wpCfg, 'utf8')).slots.dark.source, { kind: 'builtin', builtinId: 'obsidian-caustics' });
    assert.equal(discoverDlcPacks({ dlcDir, pluginDir: plugin, legacyDlcDir: legacyDir }).packs.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('installer manifests protect the DLC directory', () => {
  for (const file of ['../installer/common/InstallManifest.cs', '../installer/macos/Common/InstallManifest.swift']) {
    assert.match(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), /"dlc\/"/);
  }
  assert.ok(teardowns.WALLPAPER_REMOVE_EXPRESSION.includes('startsWith(\'--ag-wp-\')'));
  assert.doesNotThrow(() => vm.runInNewContext(teardowns.WALLPAPER_REMOVE_EXPRESSION, { window: {}, globalThis: {}, document: {} }));
});
