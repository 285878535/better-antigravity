// Manifest schema validation & per-file SHA-256 integrity verification for DLC packs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertNoSymlink } from '../security/net-guard.mjs';
import { humanError } from './dlc-errors.mjs';
import { manifestPathFor } from './dlc-migration.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const DLC_PACK_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const SHA256_HEX_RE = /^[0-9a-f]{64}$/i;
const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;
const THEME_CAP_KEYS = Object.freeze(['palette', 'lightPreset', 'darkAura', 'accentTone', 'cornerStyle', 'logoInk']);

const fail = (error, extra) => (extra ? { ok: false, error, ...extra } : { ok: false, error });
const strT = (v) => (typeof v === 'string' ? v.trim() : '');
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const compareSemver = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);
const normCmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
export const sha256Hex = (buf) => crypto.createHash('sha256').update(buf).digest('hex').toLowerCase();
export const isWithinDir = (cand, root, allowEq = false) => {
  const c = normCmp(cand), r = normCmp(root);
  return c === r ? allowEq : c.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
};

let cachedPrismVer = null;
function parseSemverCore(raw) {
  const s = strT(raw);
  const m = s && s.length <= 128 ? SEMVER_RE.exec(s) : null;
  if (!m) return null;
  const nums = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (nums.some((n) => !Number.isSafeInteger(n))) return null;
  if ((m[4] && m[4].split('.').some((p) => !p)) || (m[5] && m[5].split('.').some((p) => !p))) return null;
  return nums;
}

function getCurrentPrismVersion(override = null) {
  if (typeof override === 'string' && parseSemverCore(override)) return override.trim();
  if (cachedPrismVer) return cachedPrismVer;
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    if (parseSemverCore(pkg?.version)) return (cachedPrismVer = pkg.version.trim());
  } catch {}
  return '1.0.9';
}

export function safeRelativeIntegrityPath(raw) {
  const rel = typeof raw === 'string' ? raw.trim() : '';
  if (!rel || rel.includes('\0') || rel.includes('\\') || /^[A-Za-z]:/.test(rel) || rel.startsWith('/') || rel.split('/').some((part) => !part || part === '..' || part === '.')) return false;
  return rel;
}

export function validateDlcPackManifest(raw, { expectedPackId = null, currentPrismVersion = null, platform = process.platform, arch = process.arch } = {}) {
  if (!isObj(raw)) return fail('invalid_manifest_object');
  const id = strT(raw.id);
  if (!DLC_PACK_ID_RE.test(id) || id === 'classic') return fail('invalid_pack_id');
  if (expectedPackId && id !== String(expectedPackId).trim()) return fail('pack_id_mismatch');
  const version = strT(raw.version);
  if (!parseSemverCore(version)) return fail('invalid_pack_version');

  const compat = raw.compat === undefined ? {} : raw.compat;
  if (!isObj(compat)) return fail('invalid_compat');
  const minV = strT(compat.minPrismVersion || raw.minPrismVersion), minCore = parseSemverCore(minV);
  if (!minCore) return fail('invalid_min_prism_version');
  const curV = getCurrentPrismVersion(currentPrismVersion), curCore = parseSemverCore(curV);
  if (curCore && compareSemver(curCore, minCore) < 0) return fail('prism_version_too_old', { required: minV, current: curV });

  const maxV = strT(compat.maxPrismVersion);
  if (maxV) {
    const maxCore = parseSemverCore(maxV);
    if (!maxCore) return fail('invalid_max_prism_version');
    if (curCore && compareSemver(curCore, maxCore) > 0) return fail('prism_version_too_new', { maximum: maxV, current: curV });
  }
  const platforms = compat.platforms === undefined ? null : compat.platforms;
  if (platforms !== null && (!Array.isArray(platforms) || platforms.some((p) => typeof p !== 'string'))) return fail('invalid_compat_platforms');
  if (Array.isArray(platforms) && platforms.length && !platforms.includes(String(platform))) return fail('unsupported_platform', { platform, platforms });
  if (!Array.isArray(platforms) && strT(raw.platform) && strT(raw.platform) !== String(platform)) {
    return fail('unsupported_platform', { platform, requiredPlatform: strT(raw.platform) });
  }
  const archs = compat.arch === undefined ? null : compat.arch;
  if (archs !== null && (!Array.isArray(archs) || archs.some((a) => typeof a !== 'string'))) return fail('invalid_compat_arch');
  if (Array.isArray(archs) && archs.length && !archs.includes(String(arch))) return fail('unsupported_arch', { arch, architectures: archs });

  const lic = strT(raw.license);
  if (!lic || lic.length > 80) return fail('invalid_pack_license');
  const name = raw.name !== undefined ? String(raw.name).trim() : id;
  if (!name || name.length > 120) return fail('invalid_pack_name');

  const kind = strT(raw.kind) || 'pack', desc = strT(raw.description).slice(0, 500), up = strT(raw.upstream).slice(0, 160), repo = strT(raw.repository).slice(0, 200), plat = strT(raw.platform).slice(0, 32);
  const hi = raw.highResource !== undefined ? Boolean(raw.highResource) : undefined, lb = raw.localBridgeSupported !== undefined ? Boolean(raw.localBridgeSupported) : undefined;
  let cap = null;
  if (raw.capabilities !== undefined) {
    if (!isObj(raw.capabilities)) return fail('invalid_theme_capabilities');
    cap = Object.fromEntries(THEME_CAP_KEYS.map((k) => [k, Boolean(raw.capabilities[k])]));
  }
  if ((/prism-periodic-console/i.test(up) || /prism-periodic-console/i.test(repo)) && !/^GPL-3\.0/i.test(lic)) return fail('gpl3_license_required');

  const integrity = raw.integrity === undefined ? null : raw.integrity;
  if (integrity !== null) {
    if (!isObj(integrity) || integrity.algorithm !== 'sha256' || !isObj(integrity.files)) return fail('invalid_integrity');
    for (const [rel, hex] of Object.entries(integrity.files)) {
      if (!safeRelativeIntegrityPath(rel) || !SHA256_HEX_RE.test(String(hex))) return fail('invalid_integrity_file', { file: rel });
    }
  }
  if (raw.lifecycle !== undefined && !isObj(raw.lifecycle)) return fail('invalid_lifecycle');

  return {
    ok: true,
    manifest: {
      id, kind, name, version, minPrismVersion: minV, license: lic,
      ...(hi !== undefined ? { highResource: hi } : {}), ...(plat ? { platform: plat } : {}),
      ...(lb !== undefined ? { localBridgeSupported: lb } : {}), ...(desc ? { description: desc } : {}),
      ...(up ? { upstream: up } : {}), ...(repo ? { repository: repo } : {}), ...(cap ? { capabilities: cap } : {}),
      ...(raw.compat ? { compat: { ...(minV ? { minPrismVersion: minV } : {}), ...(maxV ? { maxPrismVersion: maxV } : {}), ...(Array.isArray(platforms) ? { platforms: [...platforms] } : {}), ...(Array.isArray(archs) ? { arch: [...archs] } : {}) } } : {}),
      ...(integrity ? { integrity: { algorithm: 'sha256', files: { ...integrity.files } } } : {}),
      ...(raw.provides !== undefined ? { provides: raw.provides } : {}),
      ...(raw.lifecycle !== undefined ? { lifecycle: raw.lifecycle } : {}),
    },
  };
}

export function verifyInstalledPackDir(packId, targetDir, opts = {}) {
  const damaged = (extra = {}) => ({
    ok: false, id: packId, installed: true, corrupted: true, status: 'corrupted',
    code: 'dlc_integrity_failed', error: 'dlc_integrity_failed', missingFiles: [], mismatchedFiles: [],
    humanError: humanError('dlc_integrity_failed', packId, opts.locale), ...extra,
  });
  try {
    assertNoSymlink(targetDir, { expectDir: true });
    const manifestPath = manifestPathFor(targetDir);
    if (!manifestPath) return damaged({ missingFiles: ['dlc.manifest.json'] });
    const check = validateDlcPackManifest(JSON.parse(fs.readFileSync(manifestPath, 'utf8').replace(/^\uFEFF/, '')), {
      expectedPackId: packId, currentPrismVersion: opts.currentPrismVersion, platform: opts.platform, arch: opts.arch,
    });
    if (!check.ok && ['prism_version_too_old', 'prism_version_too_new', 'unsupported_platform', 'unsupported_arch'].includes(check.error)) {
      return { ok: false, id: packId, installed: true, corrupted: false, status: 'incompatible', code: check.error, error: check.error, compatibility: check, humanError: humanError(check.error, packId, opts.locale) };
    }
    if (!check.ok) return damaged({ manifestError: check.error, code: check.error, error: check.error, humanError: humanError(check.error, packId, opts.locale) });

    const expectedFiles = { ...(check.manifest.integrity?.files || {}) };
    for (const reqFile of opts.requiredFiles || []) {
      if (!safeRelativeIntegrityPath(reqFile)) return damaged({ manifestError: 'invalid_required_file' });
      if (!Object.prototype.hasOwnProperty.call(expectedFiles, reqFile)) expectedFiles[reqFile] = null;
    }
    const missingFiles = [], mismatchedFiles = [], checkedFiles = [];
    for (const [rel, expectedSha] of Object.entries(expectedFiles)) {
      const abs = path.resolve(targetDir, ...rel.split('/'));
      if (!isWithinDir(abs, targetDir, false)) return damaged({ mismatchedFiles: [rel] });
      try {
        assertNoSymlink(abs);
        if (!isWithinDir(fs.realpathSync(abs), targetDir, false) || !fs.lstatSync(abs).isFile()) throw new Error('invalid_entry');
        const ok = !expectedSha || sha256Hex(fs.readFileSync(abs)) === String(expectedSha).toLowerCase();
        (ok ? checkedFiles : mismatchedFiles).push(rel);
      } catch (err) {
        (err?.code === 'ENOENT' ? missingFiles : mismatchedFiles).push(rel);
      }
    }
    if (missingFiles.length || mismatchedFiles.length) return damaged({ missingFiles, mismatchedFiles });
    return { ok: true, id: packId, installed: true, corrupted: false, status: 'verified', version: check.manifest.version, manifest: check.manifest, installDir: targetDir, checkedFiles };
  } catch (err) {
    return damaged({ manifestError: String(err?.message || 'invalid_manifest') });
  }
}
