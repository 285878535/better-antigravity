import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareDlcZipInstall } from '../src/dlc/dlc-paradigm.mjs';
import { validateDlcPackManifest, sha256Hex } from '../src/dlc/dlc-integrity.mjs';
import { parseSafeZipBuffer, validateZipEntryPath } from '../src/dlc/dlc-zip.mjs';
import { assertNoSymlink } from '../src/security/net-guard.mjs';

import { buildZip } from './build-common.mjs';
import { PERIODIC_3D_ONLY_FILES } from '../src/channels/builders-studio.cjs';

const PACK_ID = 'periodic-keyboard-3d';
const PACK_VERSION = '1.1.0';
const ENGINE_PACK_ID = 'wallpaper-scene-engine';
const ENGINE_PACK_VERSION = '1.1.0';
const ENGINE_BRIDGE_REL = 'bin/obsidian-prism-wgc-bridge.exe';
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readSources(rootDir) {
  const sourceDir = path.join(rootDir, 'vendor', 'periodic-picker');
  const files = new Map();
  for (const name of PERIODIC_3D_ONLY_FILES) {
    const filePath = path.join(sourceDir, name);
    const stat = fs.lstatSync(filePath);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`missing_periodic_3d_source:${name}`);
    files.set(name, fs.readFileSync(filePath));
  }
  return files;
}

function makeManifest(files) {
  return {
    id: PACK_ID,
    kind: 'ui-addon',
    parentModule: 'periodicModelPicker',
    name: '3D Periodic Keyboard',
    version: PACK_VERSION,
    compat: { minPrismVersion: '1.0.9' },
    license: 'GPL-3.0-only',
    upstream: 'https://github.com/RMvdesi/prism-periodic-console',
    repository: 'https://github.com/RMvdesi/prism-periodic-console',
    description: '3D Periodic Keyboard UI add-on (GPL-3.0-only), integrated from RMvdesi/prism-periodic-console.',
    integrity: {
      algorithm: 'sha256',
      files: Object.fromEntries([...files].map(([name, data]) => [name, sha256Hex(data)])),
    },
  };
}

export function buildPeriodic3dZip({ rootDir = ROOT_DIR, outDir = null } = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedOut = path.resolve(outDir || path.join(resolvedRoot, 'dist', 'dlc'));
  const files = readSources(resolvedRoot);
  const manifest = makeManifest(files);
  const manifestData = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  const entries = [{ name: 'dlc.manifest.json', data: manifestData }, ...[...files].map(([name, data]) => ({ name, data }))];
  const zip = buildZip(entries);
  const trustedUiReleases = {
    [PACK_ID]: { files: Object.fromEntries(Object.entries(manifest.integrity.files).map(([k, v]) => [k, [v]])) },
  };
  const prepared = prepareDlcZipInstall(zip, { expectedPackId: PACK_ID, expectedKind: 'ui-addon', currentPrismVersion: '1.0.9', trustedUiReleases }, {
    parseSafeZipBuffer, validateDlcPackManifest, validateZipEntryPath, sha256Hex,
  });
  if (!prepared.ok) throw new Error(`periodic_3d_zip_self_check_failed:${prepared.error}`);
  fs.mkdirSync(resolvedOut, { recursive: true });
  const zipPath = path.join(resolvedOut, `${PACK_ID}-v${PACK_VERSION}.zip`);
  const packageSha256 = prepared.actualSha;
  fs.writeFileSync(zipPath, zip);
  const summary = {
    id: PACK_ID, kind: manifest.kind, parentModule: manifest.parentModule, name: manifest.name,
    version: PACK_VERSION, license: manifest.license, upstream: manifest.upstream,
    repository: manifest.repository, description: manifest.description,
    minPrismVersion: manifest.compat.minPrismVersion,
    url: `https://rmvdesi.github.io/obsidian-prism/dlc/${path.basename(zipPath)}`,
    sha256: packageSha256, sizeBytes: zip.length, files: [...files.keys()],
  };
  const manifestPath = path.join(resolvedOut, 'manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify({ packs: [summary] }, null, 2)}\n`);
  return { ...summary, fileHashes: manifest.integrity.files, ok: true, zipPath, manifestPath };
}

const TRUST_ROOTS_REL = path.join('src', 'config', 'dlc-trust-roots.cjs');
const WGC_TRUST_ARRAY_RE = /(const\s+WGC_TRUSTED_EXE_SHA256\s*=\s*Object\.freeze\(\s*\[)([\s\S]*?)(\]\s*\)\s*;)/;

export function computeExeSha256(exePath) {
  if (typeof exePath !== 'string' || !exePath.trim() || exePath.includes('\0')) {
    throw new Error('missing_wgc_bridge_exe');
  }
  const resolvedExe = assertNoSymlink(path.resolve(exePath.trim()));
  const exeStat = fs.lstatSync(resolvedExe);
  if (exeStat.isSymbolicLink() || !exeStat.isFile() || exeStat.size <= 0) {
    throw new Error(`invalid_wgc_bridge_exe:${resolvedExe}`);
  }
  return sha256Hex(fs.readFileSync(resolvedExe));
}

export function registerWgcTrustedExeSha256(sha256, { rootDir = ROOT_DIR } = {}) {
  const raw = String(sha256 || '').trim();
  if (!/^[0-9a-f]{64}$/i.test(raw)) {
    throw new Error(`invalid_wgc_sha256:${raw}`);
  }
  const hex = raw.toLowerCase();
  const targetPath = path.join(path.resolve(rootDir), TRUST_ROOTS_REL);
  const orig = fs.readFileSync(targetPath, 'utf8');
  const match = WGC_TRUST_ARRAY_RE.exec(orig);
  if (!match) {
    throw new Error(`missing_wgc_trust_roots_anchor:${targetPath}`);
  }
  const [, prefix, body, suffix] = match;
  const existingHashes = [...body.matchAll(/['"]([0-9a-f]{64})['"]/gi)].map((m) => m[1].toLowerCase());
  if (existingHashes.includes(hex)) {
    return { ok: true, sha256: hex, updated: false, path: targetPath };
  }
  let nextBody;
  if (body.includes('// WGC_TRUSTED_EXE_SHA256_APPEND_MARKER')) {
    nextBody = body.replace(
      /([ \t]*)\/\/ WGC_TRUSTED_EXE_SHA256_APPEND_MARKER/,
      (_, indent) => `${indent}'${hex}',\n${indent}// WGC_TRUSTED_EXE_SHA256_APPEND_MARKER`,
    );
  } else {
    const trimmed = body.trim();
    const needsComma = trimmed.length > 0 && !trimmed.endsWith(',');
    nextBody = trimmed.length > 0
      ? `\n  ${trimmed.replace(/\r?\n/g, '\n')}${needsComma ? ',' : ''}\n  '${hex}',\n`
      : `\n  '${hex}',\n`;
  }
  const next = `${orig.slice(0, match.index)}${prefix}${nextBody}${suffix}${orig.slice(match.index + match[0].length)}`.replace(/\r\n/g, '\n');
  fs.writeFileSync(targetPath, next, 'utf8');
  return { ok: true, sha256: hex, updated: true, path: targetPath };
}

export function buildWallpaperSceneEngineZip({
  exePath,
  rootDir = ROOT_DIR,
  outDir = null,
  version = ENGINE_PACK_VERSION,
  releaseTag = '',
  url = '',
  allowUnregisteredDevExe = false,
} = {}) {
  if (typeof exePath !== 'string' || !exePath.trim() || exePath.includes('\0')) {
    throw new Error('missing_wgc_bridge_exe');
  }
  const resolvedExe = assertNoSymlink(path.resolve(exePath.trim()));
  const exeStat = fs.lstatSync(resolvedExe);
  if (exeStat.isSymbolicLink() || !exeStat.isFile() || exeStat.size <= 0) {
    throw new Error(`invalid_wgc_bridge_exe:${resolvedExe}`);
  }
  const exeData = fs.readFileSync(resolvedExe);
  const exeSha256 = sha256Hex(exeData);
  const packVersion = String(version || ENGINE_PACK_VERSION).trim() || ENGINE_PACK_VERSION;
  const manifest = {
    id: ENGINE_PACK_ID,
    kind: 'engine-dlc',
    parentModule: 'wallpaper',
    name: 'Wallpaper Scene Engine',
    version: packVersion,
    protocolVersion: 2,
    capabilities: { controlToken: true, bakeDir: true },
    compat: { minPrismVersion: '1.0.9', platforms: ['win32'], arch: ['x64'] },
    license: 'GPL-3.0-only',
    highResource: true,
    platform: 'win32',
    localBridgeSupported: true,
    integrity: {
      algorithm: 'sha256',
      files: { [ENGINE_BRIDGE_REL]: exeSha256 },
    },
  };
  const manifestData = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  const entries = [
    { name: 'dlc.manifest.json', data: manifestData },
    { name: ENGINE_BRIDGE_REL, data: exeData },
  ];
  const zip = buildZip(entries);
  const prepareOpts = {
    expectedPackId: ENGINE_PACK_ID,
    expectedKind: 'engine-dlc',
    currentPrismVersion: '1.0.9',
    platform: 'win32',
    arch: 'x64',
    sha256Verified: true,
    ...(allowUnregisteredDevExe === true
      ? { trustedEngineReleases: { [ENGINE_PACK_ID]: { files: { [ENGINE_BRIDGE_REL]: [exeSha256] } } } }
      : {}),
  };
  const prepared = prepareDlcZipInstall(zip, prepareOpts, {
    parseSafeZipBuffer, validateDlcPackManifest, validateZipEntryPath, sha256Hex,
  });
  if (!prepared.ok) throw new Error(`wallpaper_scene_engine_zip_self_check_failed:${prepared.error}`);

  const resolvedRoot = path.resolve(rootDir);
  const resolvedOut = path.resolve(outDir || path.join(resolvedRoot, 'dist', 'dlc'));
  fs.mkdirSync(resolvedOut, { recursive: true });
  const zipName = `${ENGINE_PACK_ID}-v${packVersion}.zip`;
  const zipPath = path.join(resolvedOut, zipName);
  fs.writeFileSync(zipPath, zip);
  const tag = String(releaseTag || '').trim() || `v${packVersion}`;
  const resolvedUrl = String(url || '').trim()
    || `https://github.com/RMvdesi/obsidian-prism/releases/download/${encodeURIComponent(tag)}/${zipName}`;
  const summary = {
    id: ENGINE_PACK_ID,
    kind: manifest.kind,
    parentModule: manifest.parentModule,
    name: manifest.name,
    version: packVersion,
    protocolVersion: manifest.protocolVersion,
    capabilities: manifest.capabilities,
    license: manifest.license,
    minPrismVersion: manifest.compat.minPrismVersion,
    highResource: manifest.highResource,
    platform: manifest.platform,
    localBridgeSupported: manifest.localBridgeSupported,
    url: resolvedUrl,
    sha256: prepared.actualSha,
    sizeBytes: zip.length,
    files: [ENGINE_BRIDGE_REL],
  };
  const manifestPath = path.join(resolvedOut, 'wallpaper-scene-engine.manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify({ packs: [summary] }, null, 2)}\n`);
  return { ...summary, fileHashes: manifest.integrity.files, ok: true, zipPath, manifestPath };
}

function parseCliArgs(args) {
  const opts = {};
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--pack') opts.pack = args[++i] || '';
    else if (arg === '--exe') opts.exePath = args[++i] || '';
    else if (arg === '--out-dir') opts.outDir = args[++i] || '';
    else if (arg === '--version') opts.version = args[++i] || '';
    else if (arg === '--release-tag') opts.releaseTag = args[++i] || '';
    else if (arg === '--url') opts.url = args[++i] || '';
    else if (arg === '--root-dir') opts.rootDir = args[++i] || '';
    else if (arg === '--register-wgc-exe') opts.registerWgcExe = args[++i] || '';
    else if (arg === '--register-wgc-sha256') opts.registerWgcSha256 = args[++i] || '';
    else if (arg === '--allow-unregistered-dev-exe') opts.allowUnregisteredDevExe = true;
  }
  return opts;
}

function cli() {
  const opts = parseCliArgs(process.argv.slice(2));
  let result;
  if (opts.registerWgcExe) {
    const sha256 = computeExeSha256(opts.registerWgcExe);
    registerWgcTrustedExeSha256(sha256, opts.rootDir ? { rootDir: opts.rootDir } : {});
    result = { ok: true, sha256 };
  } else if (opts.registerWgcSha256) {
    const registered = registerWgcTrustedExeSha256(opts.registerWgcSha256, opts.rootDir ? { rootDir: opts.rootDir } : {});
    result = { ok: true, sha256: registered.sha256 };
  } else if (opts.pack === PACK_ID) {
    result = buildPeriodic3dZip({ ...(opts.outDir ? { outDir: opts.outDir } : {}) });
  } else if (opts.pack === ENGINE_PACK_ID) {
    result = buildWallpaperSceneEngineZip({
      exePath: opts.exePath,
      ...(opts.outDir ? { outDir: opts.outDir } : {}),
      ...(opts.version ? { version: opts.version } : {}),
      ...(opts.releaseTag ? { releaseTag: opts.releaseTag } : {}),
      ...(opts.url ? { url: opts.url } : {}),
      allowUnregisteredDevExe: opts.allowUnregisteredDevExe === true,
    });
  } else {
    throw new Error(`unsupported_pack:${opts.pack || ''}`);
  }
  process.stdout.write(`${JSON.stringify(result)}${os.EOL}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try { cli(); } catch (error) { process.stderr.write(`${String(error?.message || error)}${os.EOL}`); process.exitCode = 1; }
}
