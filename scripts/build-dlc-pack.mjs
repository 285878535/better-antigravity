import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareDlcZipInstall } from '../src/dlc/dlc-paradigm.mjs';
import { validateDlcPackManifest, sha256Hex } from '../src/dlc/dlc-integrity.mjs';
import { parseSafeZipBuffer, validateZipEntryPath } from '../src/dlc/dlc-zip.mjs';

import { buildZip } from './build-common.mjs';
import { PERIODIC_3D_ONLY_FILES } from '../src/channels/builders-studio.cjs';

const PACK_ID = 'periodic-keyboard-3d';
const PACK_VERSION = '1.0.0';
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
    version: PACK_VERSION, license: manifest.license, minPrismVersion: manifest.compat.minPrismVersion,
    url: `https://rmvdesi.github.io/obsidian-prism/dlc/${path.basename(zipPath)}`,
    sha256: packageSha256, sizeBytes: zip.length, files: [...files.keys()],
  };
  const manifestPath = path.join(resolvedOut, 'manifest.json');
  fs.writeFileSync(manifestPath, `${JSON.stringify({ packs: [summary] }, null, 2)}\n`);
  return { ...summary, fileHashes: manifest.integrity.files, ok: true, zipPath, manifestPath };
}

function cli() {
  const args = process.argv.slice(2);
  const pack = args[0] === '--pack' ? args[1] : '';
  if (pack !== PACK_ID) throw new Error(`unsupported_pack:${pack || ''}`);
  const result = buildPeriodic3dZip({});
  process.stdout.write(`${JSON.stringify(result)}${os.EOL}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try { cli(); } catch (error) { process.stderr.write(`${String(error?.message || error)}${os.EOL}`); process.exitCode = 1; }
}
