// Obsidian Prism DLC 扩展包与主题包管理服务（0 外部 npm 依赖，纯 Node 内置 ZIP 解析 + SHA-256 验签 + 原子落盘）
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { assertNoSymlink, verifyOutboundUrlSafety } from '../security/net-guard.mjs';
import { writeFileAtomicSync } from './fs-atomic.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const F = Object.freeze;
const UA = 'Obsidian-Prism-DlcManager';
export const DLC_MANIFEST_URL = 'https://rmvdesi.github.io/obsidian-prism/dlc/manifest.json';
export const PERIODIC_CONSOLE_UPSTREAM = F({ repo: 'RMvdesi/prism-periodic-console', license: 'GPL-3.0-only' });
export const MAX_DLC_UNCOMPRESSED_BYTES = 64 * 1024 * 1024;
export const MAX_DLC_ZIP_BYTES = 64 * 1024 * 1024;
export const MAX_DLC_FILE_COUNT = 256;
export const MAX_DLC_MANIFEST_BYTES = 512 * 1024;
export const MAX_REDIRECTS = 5;
export const DLC_PACK_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
export const SHA256_HEX_RE = /^[0-9a-f]{64}$/i;

const SEMVER_RE = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;
const EXPLICIT_PORT_RE = /^https:\/\/[^/?#]*:\d+(?:[/?#]|$)/i;
const ENCODED_TRAVERSAL_RE = /(?:%2e|%5c|%00)/i;
const WIN_BAD_SEG_RE = /[<>:"|?*]/;
const WIN_RESERVED_RE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const THEME_CAP_KEYS = F(['palette', 'lightPreset', 'darkAura', 'accentTone', 'cornerStyle', 'logoInk']);

export const BLOCKED_DLC_EXTENSIONS = F(['.exe', '.dll', '.so', '.dylib', '.cmd', '.bat', '.ps1', '.sh', '.vbs', '.msi', '.com', '.scr', '.node', '.cjs', '.mjs']);
const BLOCKED_EXT_SET = new Set(BLOCKED_DLC_EXTENSIONS);
export const ENGINE_DLC_ALLOWED_EXTENSIONS = F(['.exe', '.dll', '.node', '.json', '.txt', '.md']);
const ENGINE_DLC_ALLOWED_EXT_SET = new Set(ENGINE_DLC_ALLOWED_EXTENSIONS);

export const TRUSTED_DLC_HOSTS = F(['rmvdesi.github.io', 'github.com', 'raw.githubusercontent.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com', 'github-releases.githubusercontent.com']);
const TRUSTED_HOST_SET = new Set(TRUSTED_DLC_HOSTS);
const REDIRECT_ONLY_CDN_HOSTS = new Set(TRUSTED_DLC_HOSTS.slice(3));
const HOST_PREFIX_ALLOWLIST = F({
  'rmvdesi.github.io': ['/obsidian-prism/', '/prism-periodic-console/'],
  'github.com': ['/rmvdesi/obsidian-prism/', '/rmvdesi/prism-periodic-console/'],
  'raw.githubusercontent.com': ['/rmvdesi/obsidian-prism/', '/rmvdesi/prism-periodic-console/'],
});

export const CLASSIC_THEME_MANIFEST = F({
  id: 'classic', kind: 'theme', name: 'Obsidian Classic', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only', builtin: true,
  capabilities: F({ palette: true, lightPreset: true, darkAura: true, accentTone: true, cornerStyle: true, logoInk: true }),
});
export const WALLPAPER_SCENE_ENGINE_PACK = F({
  id: 'wallpaper-scene-engine', kind: 'engine-dlc', name: 'Wallpaper 场景引擎', version: '1.0.0', minPrismVersion: '1.0.9',
  license: 'GPL-3.0-only', highResource: true, platform: 'win32', localBridgeSupported: true,
  description: '支持原版 Wallpaper Engine 场景属性定制与高清循环录播（高占用外挂引擎）。',
});
export const BUILTIN_DLC_CATALOG = F([WALLPAPER_SCENE_ENGINE_PACK]);

const fail = (error, extra) => (extra ? { ok: false, error, ...extra } : { ok: false, error });
const sha256Hex = (b) => crypto.createHash('sha256').update(b).digest('hex').toLowerCase();
const compareSemver = (a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]);
const normCmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
const strT = (v) => (typeof v === 'string' ? v.trim() : '');
const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
const rmTree = (p) => { if (p) try { fs.rmSync(p, { recursive: true, force: true }); } catch {} };
const cancelRes = async (r) => { try { await r?.body?.cancel?.(); } catch {} };
const cloneClassic = () => ({ ...CLASSIC_THEME_MANIFEST, capabilities: { ...CLASSIC_THEME_MANIFEST.capabilities } });
const isWithinDir = (cand, root, allowEq = false) => { const c = normCmp(cand), r = normCmp(root); return c === r ? allowEq : c.startsWith(r.endsWith(path.sep) ? r : r + path.sep); };
const INSTALL_STATUS = new Map(), INFLIGHT_INSTALLS = new Map(), PACK_EPOCHS = new Map();
const bumpEpoch = (k) => { const n = (PACK_EPOCHS.get(k) || 0) + 1; PACK_EPOCHS.set(k, n); return n; };
const abortInflight = (k) => { const inf = INFLIGHT_INSTALLS.get(k); if (inf) try { inf.ac.abort(); } catch {} return inf; };
const statusKey = (id, opts) => `${normCmp(resolveDlcDir(opts))}::${id}`;
const setInstallState = (key, id, phase, rec = 0, tot = 0, pct = 0, error = '', onProg = null) => {
  const r = { id, phase, receivedBytes: Math.max(0, Number(rec) || 0), totalBytes: Math.max(0, Number(tot) || 0), percent: Math.max(0, Math.min(100, Math.round(Number(pct) || 0))), error: String(error || '') };
  INSTALL_STATUS.set(key, r); if (typeof onProg === 'function') try { onProg({ ok: true, ...r }); } catch {} return r;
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

let crcTable = null;
function computeCrc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let j = 0; j < 8; j += 1) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[i] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function getDefaultDlcBaseDir(homeDir = os.homedir()) {
  return path.join(path.resolve(homeDir), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
}
function resolveDlcDir(opts = {}) {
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

export function isTrustedDlcUrl(rawUrl, opts = {}) {
  const s = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!s || s.length > 4096 || /[\x00-\x1f\x7f\s\\]/.test(s) || EXPLICIT_PORT_RE.test(s)) return false;
  let u;
  try { u = new URL(s); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  const host = u.hostname.toLowerCase();
  if (!TRUSTED_HOST_SET.has(host)) return false;
  const allowRedirectCdn = Boolean(opts && opts.allowRedirectCdn === true);
  if (REDIRECT_ONLY_CDN_HOSTS.has(host) && !allowRedirectCdn) return false;
  const pStart = s.indexOf('/', s.indexOf('://') + 3);
  if (pStart < 0) return false;
  const rawPath = s.slice(pStart).split(/[?#]/)[0];
  if (ENCODED_TRAVERSAL_RE.test(rawPath) || rawPath.split('/').some((seg) => seg === '..' || seg === '.')) return false;
  if (!u.pathname || u.pathname.includes('\\') || u.pathname.includes('\0') || u.pathname.split('/').some((seg) => seg === '..' || seg === '.')) return false;
  if (REDIRECT_ONLY_CDN_HOSTS.has(host)) return u.pathname.length > 1;
  const prefixes = HOST_PREFIX_ALLOWLIST[host];
  return Array.isArray(prefixes) && prefixes.some((pre) => u.pathname.toLowerCase().startsWith(pre) && u.pathname.length > pre.length);
}

export function validateZipEntryPath(rawName, { isDir = false, allowEngineBinaries = false } = {}) {
  if (typeof rawName !== 'string' || !rawName || rawName.length > 256) return fail('invalid_zip_entry_path');
  if (/[\x00-\x1f\x7f]/.test(rawName) || rawName.includes('\\') || rawName.startsWith('/') || /^[a-zA-Z]:/.test(rawName) || rawName.includes(':')) {
    return fail('zip_slip_detected');
  }
  const trimmed = isDir ? rawName.replace(/\/+$/, '') : rawName;
  if (!trimmed) return isDir ? { ok: true, normalized: '', segments: [], isDir: true } : fail('invalid_zip_entry_path');
  if (trimmed.endsWith('/') || path.isAbsolute(trimmed) || path.posix.isAbsolute(trimmed) || path.win32.isAbsolute(trimmed)) return fail('zip_slip_detected');
  const segments = trimmed.split('/');
  if (!segments.length || segments.length > 16) return fail('invalid_zip_entry_path');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') return fail('zip_slip_detected');
    if (WIN_BAD_SEG_RE.test(seg) || seg.endsWith('.') || seg.endsWith(' ')) return fail('invalid_zip_entry_path');
    if (WIN_RESERVED_RE.test(seg) || seg.toLowerCase() === '.git') return fail('forbidden_zip_entry_path');
  }
  const normalized = segments.join('/');
  if (!isDir) {
    const ext = path.posix.extname(normalized).toLowerCase();
    if (allowEngineBinaries) {
      if (!ext || !ENGINE_DLC_ALLOWED_EXT_SET.has(ext)) return fail('blocked_file_extension', { file: normalized, ext });
    } else if (ext && BLOCKED_EXT_SET.has(ext)) {
      return fail('blocked_file_extension', { file: normalized, ext });
    }
    if (normalized.toLowerCase() === '.dlc-meta.json') return fail('reserved_dlc_filename', { file: normalized });
  }
  return { ok: true, normalized, segments, isDir };
}

// 纯 Node（zlib.inflateRawSync + Buffer）安全 ZIP 解析：防 Zip-Slip/symlink/黑名单后缀/Zip Bomb
export function parseSafeZipBuffer(z, { maxBytes = MAX_DLC_UNCOMPRESSED_BYTES, maxFiles = MAX_DLC_FILE_COUNT, allowEngineBinaries = false } = {}) {
  if (!Buffer.isBuffer(z) || z.byteLength < 22) return fail('invalid_zip_buffer');
  if (z.byteLength > MAX_DLC_ZIP_BYTES) return fail('zip_archive_too_large');
  const u16 = (o) => z.readUInt16LE(o), u32 = (o) => z.readUInt32LE(o);
  let eocd = -1;
  for (let i = z.byteLength - 22, min = Math.max(0, z.byteLength - 65557); i >= min; i -= 1) {
    if (u32(i) === 0x06054b50 && i + 22 + u16(i + 20) === z.byteLength) { eocd = i; break; }
  }
  if (eocd < 0) return fail('invalid_zip_eocd');
  const nEnt = u16(eocd + 10), cdSize = u32(eocd + 12), cdOff = u32(eocd + 16);
  if (u16(eocd + 4) !== 0 || u16(eocd + 6) !== 0 || u16(eocd + 8) !== nEnt) return fail('unsupported_multipart_zip');
  if (nEnt === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) return fail('zip_size_limit_exceeded');
  if (nEnt === 0) return fail('empty_zip_archive');
  if (nEnt > maxFiles) return fail('zip_too_many_entries');
  if (cdOff + cdSize > eocd) return fail('corrupt_zip_central_dir');

  const entries = [], seen = new Set(), allowBin = !!allowEngineBinaries;
  let totU = 0, p = cdOff;
  for (let i = 0; i < nEnt; i += 1) {
    if (p + 46 > cdOff + cdSize || u32(p) !== 0x02014b50) return fail('corrupt_zip_entry');
    const fl = u16(p + 8), meth = u16(p + 10), crc = u32(p + 16), cSz = u32(p + 20), uSz = u32(p + 24);
    const nLen = u16(p + 28), eLen = u16(p + 30), cLen = u16(p + 32), attr = u32(p + 38), lfh = u32(p + 42);
    const nx = p + 46 + nLen + eLen + cLen;
    if (nx > cdOff + cdSize) return fail('corrupt_zip_entry');
    const raw = z.subarray(p + 46, p + 46 + nLen).toString('utf8');
    p = nx;
    if (fl & 1) return fail('zip_encrypted_entry', { file: raw });
    if (cSz === 0xffffffff || uSz === 0xffffffff || lfh === 0xffffffff) return fail('zip_size_limit_exceeded', { file: raw });
    const um = (attr >>> 16) & 0o170000;
    if (um === 0o120000) return fail('zip_symlink_not_allowed', { file: raw });
    if (um !== 0 && um !== 0o100000 && um !== 0o040000) return fail('zip_special_file_not_allowed', { file: raw });
    const isDir = raw.endsWith('/') || um === 0o040000;
    const pc = validateZipEntryPath(raw, { isDir, allowEngineBinaries: allowBin });
    if (!pc.ok) return fail(pc.error, { file: raw });
    if (isDir) continue;
    const nm = pc.normalized, low = nm.toLowerCase();
    if (seen.has(low)) return fail('duplicate_zip_entry', { file: nm });
    seen.add(low);
    if (uSz > maxBytes || totU + uSz > maxBytes) return fail('zip_size_limit_exceeded', { file: nm });
    if (lfh + 30 > cdOff || u32(lfh) !== 0x04034b50) return fail('corrupt_zip_local_header', { file: nm });
    const ds = lfh + 30 + u16(lfh + 26) + u16(lfh + 28);
    if (ds + cSz > cdOff) return fail('corrupt_zip_data_bounds', { file: nm });
    const slice = z.subarray(ds, ds + cSz);
    let data;
    if (meth === 0) {
      if (cSz !== uSz) return fail('corrupt_zip_stored_size', { file: nm });
      data = Buffer.from(slice);
    } else if (meth === 8) {
      try { data = zlib.inflateRawSync(slice, { maxOutputLength: maxBytes - totU }); } catch (e) {
        return fail(e?.code === 'ERR_BUFFER_TOO_LARGE' || /maxOutputLength|too large/i.test(String(e?.message || '')) ? 'zip_size_limit_exceeded' : 'zip_inflate_failed', { file: nm });
      }
    } else return fail('zip_unsupported_method', { file: nm });
    if ((totU += data.byteLength) > maxBytes) return fail('zip_size_limit_exceeded', { file: nm });
    if (data.byteLength !== uSz) return fail('zip_size_mismatch', { file: nm });
    if (computeCrc32(data) !== crc) return fail('zip_crc_mismatch', { file: nm });
    entries.push({ path: nm, segments: pc.segments, data, size: data.byteLength });
  }
  return { ok: true, entries, totalBytes: totU };
}

export function validateDlcPackManifest(raw, { expectedPackId = null, currentPrismVersion = null } = {}) {
  if (!isObj(raw)) return fail('invalid_manifest_object');
  const id = strT(raw.id); if (!DLC_PACK_ID_RE.test(id) || id === 'classic') return fail('invalid_pack_id');
  if (expectedPackId && id !== String(expectedPackId).trim()) return fail('pack_id_mismatch');
  const version = strT(raw.version); if (!parseSemverCore(version)) return fail('invalid_pack_version');
  const minV = strT(raw.minPrismVersion), minCore = parseSemverCore(minV); if (!minCore) return fail('invalid_min_prism_version');
  const curV = getCurrentPrismVersion(currentPrismVersion), curCore = parseSemverCore(curV);
  if (curCore && compareSemver(curCore, minCore) < 0) return fail('prism_version_too_old', { required: minV, current: curV });
  const lic = strT(raw.license); if (!lic || lic.length > 80) return fail('invalid_pack_license');
  const name = raw.name !== undefined ? String(raw.name).trim() : id; if (!name || name.length > 120) return fail('invalid_pack_name');
  const kind = strT(raw.kind) || 'pack', desc = strT(raw.description).slice(0, 500), up = strT(raw.upstream).slice(0, 160), repo = strT(raw.repository).slice(0, 200), plat = strT(raw.platform).slice(0, 32);
  const hi = raw.highResource !== undefined ? !!raw.highResource : undefined, lb = raw.localBridgeSupported !== undefined ? !!raw.localBridgeSupported : undefined;
  let cap = null;
  if (raw.capabilities !== undefined) {
    if (!isObj(raw.capabilities)) return fail('invalid_theme_capabilities');
    cap = Object.fromEntries(THEME_CAP_KEYS.map((k) => [k, !!raw.capabilities[k]]));
  }
  if ((/prism-periodic-console/i.test(up) || /prism-periodic-console/i.test(repo)) && !/^GPL-3\.0/i.test(lic)) return fail('gpl3_license_required');
  return {
    ok: true,
    manifest: {
      id, kind, name, version, minPrismVersion: minV, license: lic,
      ...(hi !== undefined ? { highResource: hi } : {}), ...(plat ? { platform: plat } : {}),
      ...(lb !== undefined ? { localBridgeSupported: lb } : {}), ...(desc ? { description: desc } : {}),
      ...(up ? { upstream: up } : {}), ...(repo ? { repository: repo } : {}), ...(cap ? { capabilities: cap } : {}),
    },
  };
}

export function getThemeManifest(themeId = 'classic', opts = {}) {
  const id = strT(themeId);
  if (!id || id === 'classic' || !DLC_PACK_ID_RE.test(id)) return cloneClassic();
  try {
    const { targetDir, exists } = resolveSafePackTarget(resolveDlcDir(opts), id);
    if (!exists) return cloneClassic();
    const mp = path.join(targetDir, 'manifest.json');
    assertNoSymlink(mp);
    const st = fs.lstatSync(mp);
    if (!st.isFile() || st.size > MAX_DLC_MANIFEST_BYTES) return cloneClassic();
    const check = validateDlcPackManifest(JSON.parse(fs.readFileSync(mp, 'utf8')), { expectedPackId: id, currentPrismVersion: opts.currentPrismVersion || null });
    return check.ok && check.manifest.capabilities ? { ...check.manifest, builtin: false } : cloneClassic();
  } catch { return cloneClassic(); }
}

function getHeaderVal(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') return String(headers.get(name) || '');
  const low = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) if (k.toLowerCase() === low) return String(v || '');
  return '';
}

async function readResWithLimit(res, maxBytes, onProg = null) {
  const cl = Number(getHeaderVal(res.headers, 'content-length')), hint = Number.isFinite(cl) && cl > 0 ? cl : 0;
  if (Number.isFinite(cl) && cl > maxBytes) { await cancelRes(res); throw new Error('payload_too_large'); }
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader(), chunks = []; let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read(); if (done) break;
        const buf = Buffer.from(value);
        if ((total += buf.byteLength) > maxBytes) { try { await reader.cancel(); } catch {} throw new Error('payload_too_large'); }
        chunks.push(buf); if (typeof onProg === 'function') onProg(total, hint);
      }
    } finally { try { reader.releaseLock(); } catch {} }
    return Buffer.concat(chunks, total);
  }
  if (typeof res.arrayBuffer === 'function') {
    const buf = Buffer.from(await res.arrayBuffer()); if (buf.byteLength > maxBytes) throw new Error('payload_too_large');
    if (typeof onProg === 'function') onProg(buf.byteLength, hint || buf.byteLength);
    return buf;
  }
  throw new Error('unsupported_response_body');
}

async function safeTrustedFetch(rawUrl, opts = {}, rc = 0) {
  const fetchFn = opts.fetchFn || globalThis.fetch; if (typeof fetchFn !== 'function') throw new Error('fetch_unavailable');
  if (!isTrustedDlcUrl(rawUrl, { allowRedirectCdn: rc > 0 })) throw new Error(rc > 0 ? 'untrusted_redirect_url' : 'untrusted_dlc_url');
  const sf = await verifyOutboundUrlSafety(rawUrl, { dnsLookup: opts.dnsLookup, skipDnsLookup: !!opts.skipDnsLookup, allowUnresolvedForProxy: !!opts.allowUnresolvedForProxy });
  if (!sf?.ok || sf.loopback) throw new Error('blocked_outbound_url');
  const sig = opts.signal || (typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(Math.max(500, Number(opts.timeoutMs) || 15_000)) : undefined);
  const res = await fetchFn(rawUrl, { method: 'GET', headers: opts.headers || { 'User-Agent': UA }, ...(sig ? { signal: sig } : {}), redirect: 'manual' });
  if ([301, 302, 303, 307, 308].includes(Number(res?.status || 0))) {
    await cancelRes(res); if (rc >= MAX_REDIRECTS) throw new Error('too_many_redirects');
    const loc = getHeaderVal(res.headers, 'location').trim();
    if (!loc || (/^https?:\/\//i.test(loc) && EXPLICIT_PORT_RE.test(loc))) throw new Error('untrusted_redirect_url');
    let nextUrl; try { nextUrl = new URL(loc, rawUrl).toString(); } catch { throw new Error('untrusted_redirect_url'); }
    const nh = { ...(opts.headers || {}) };
    for (const h of ['Authorization', 'authorization', 'Cookie', 'cookie']) delete nh[h];
    return safeTrustedFetch(nextUrl, { ...opts, headers: nh }, rc + 1);
  }
  return res;
}

function calcDirSizeSafe(dirPath, rootDir) {
  let total = 0;
  const walk = (cur) => {
    let items; try { items = fs.readdirSync(cur, { withFileTypes: true }); } catch { return; }
    for (const ent of items) {
      if (ent.isSymbolicLink?.()) continue;
      const abs = path.join(cur, ent.name); if (!isWithinDir(abs, rootDir, false)) continue;
      try { const st = fs.lstatSync(abs); if (!st.isSymbolicLink()) st.isDirectory() ? walk(abs) : (st.isFile() && (total += st.size)); } catch {}
    }
  };
  walk(dirPath); return total;
}

function readPackMetaLocal(targetDir) {
  try {
    const p = path.join(targetDir, '.dlc-meta.json'); if (!fs.existsSync(p)) return null;
    assertNoSymlink(p); const st = fs.lstatSync(p);
    if (!st.isFile() || st.isSymbolicLink() || st.size > 65536) return null;
    const obj = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
    return isObj(obj) ? obj : null;
  } catch { return null; }
}

function listInstalledPacksLocal(dlcDir, curVer = null) {
  const list = []; if (!fs.existsSync(dlcDir)) return list;
  let ents; try { assertNoSymlink(dlcDir, { expectDir: true }); ents = fs.readdirSync(dlcDir, { withFileTypes: true }); } catch { return list; }
  for (const ent of ents) {
    if (!ent?.name || ent.name.startsWith('.') || !DLC_PACK_ID_RE.test(ent.name) || ent.isSymbolicLink?.()) continue;
    try {
      const { targetDir, exists } = resolveSafePackTarget(dlcDir, ent.name); if (!exists) continue;
      const mp = path.join(targetDir, 'manifest.json'), mst = fs.lstatSync(mp);
      if (!mst.isFile() || mst.isSymbolicLink() || mst.size > MAX_DLC_MANIFEST_BYTES) continue;
      const chk = validateDlcPackManifest(JSON.parse(fs.readFileSync(mp, 'utf8')), { expectedPackId: ent.name, currentPrismVersion: curVer });
      if (chk.ok) {
        const meta = readPackMetaLocal(targetDir), mode = strT(meta?.mode) || null;
        list.push({ ...chk.manifest, installed: true, removable: true, source: strT(meta?.source) || 'local', ...(mode ? { mode } : {}), installDir: targetDir, sizeBytes: calcDirSizeSafe(targetDir, targetDir) });
      }
    } catch {}
  }
  return list;
}

function writeExclusiveSync(filePath, data) {
  const fd = fs.openSync(filePath, 'wx', 0o600);
  try { fs.writeFileSync(fd, data); try { fs.fsyncSync(fd); } catch {} } finally { fs.closeSync(fd); }
}

function atomicExtractZipEntries(entries, manifest, dlcDir, meta = {}) {
  let realDlc, targetDir, targetExists;
  try { ({ realDlc, targetDir, exists: targetExists } = resolveSafePackTarget(dlcDir, manifest.id, { createDlcDir: true })); } catch (e) { return fail(String(e?.message || 'target_stat_failed')); }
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
    const metaJson = JSON.stringify({ id: manifest.id, version: manifest.version, source: meta.source || 'offline', ...(meta.mode ? { mode: meta.mode } : {}), sha256: meta.sha256 || '', totalBytes: meta.totalBytes || 0, fileCount: entries.length, installedAt: new Date().toISOString() }, null, 2) + '\n';
    writeExclusiveSync(path.join(stagingDir, '.dlc-meta.json'), Buffer.from(metaJson, 'utf8'));
    if (targetExists) {
      backupDir = path.join(dlcDir, `.backup-${manifest.id}-${process.pid}-${nonce}`);
      fs.renameSync(targetDir, backupDir);
      try { fs.renameSync(stagingDir, targetDir); stagingDir = null; } catch (swapErr) { try { fs.renameSync(backupDir, targetDir); } catch {} backupDir = null; throw swapErr; }
      rmTree(backupDir); backupDir = null;
    } else {
      fs.renameSync(stagingDir, targetDir); stagingDir = null;
    }
    return { ok: true, id: manifest.id, version: manifest.version, manifest, fileCount: entries.length, totalBytes: meta.totalBytes || 0, sha256: meta.sha256 || '', installDir: targetDir };
  } catch (err) {
    return fail(String(err?.message || 'dlc_extract_failed'));
  } finally {
    rmTree(stagingDir); rmTree(backupDir);
  }
}

export function installVerifiedZipBuffer(zipBuf, opts = {}) {
  const actualSha = Buffer.isBuffer(zipBuf) ? sha256Hex(zipBuf) : '', shaMatch = (v) => SHA256_HEX_RE.test(strT(v)) && actualSha === strT(v).toLowerCase();
  const hasStrongSha = Boolean(opts.sha256Verified === true || (opts.source === 'remote' && shaMatch(opts.sha256)) || shaMatch(opts.expectedSha256)), reqBin = opts.allowEngineBinaries === true;
  const parsed = parseSafeZipBuffer(zipBuf, { maxBytes: opts.maxBytes || MAX_DLC_UNCOMPRESSED_BYTES, maxFiles: opts.maxFiles || MAX_DLC_FILE_COUNT, allowEngineBinaries: reqBin });
  if (!parsed.ok) return parsed;
  const mEnt = parsed.entries.find((e) => e.path === 'manifest.json');
  if (!mEnt) return fail('missing_pack_manifest');
  let rawManifest; try { rawManifest = JSON.parse(mEnt.data.toString('utf8').replace(/^\uFEFF/, '')); } catch { return fail('invalid_manifest_json'); }
  const check = validateDlcPackManifest(rawManifest, { expectedPackId: opts.expectedPackId || null, currentPrismVersion: opts.currentPrismVersion || null });
  if (!check.ok) return check;
  const dlcDir = resolveDlcDir(opts);
  if (opts.source !== 'remote') { const k = `${normCmp(dlcDir)}::${check.manifest.id}`; bumpEpoch(k); abortInflight(k); }
  const engOk = check.manifest.kind === 'engine-dlc' || (opts.expectedPackId === WALLPAPER_SCENE_ENGINE_PACK.id && check.manifest.id === WALLPAPER_SCENE_ENGINE_PACK.id && hasStrongSha);
  if (reqBin && !engOk) for (const ent of parsed.entries) { const rc = validateZipEntryPath(ent.path, { isDir: false, allowEngineBinaries: false }); if (!rc.ok) return fail(rc.error, { file: ent.path, ext: rc.ext }); }
  return atomicExtractZipEntries(parsed.entries, check.manifest, dlcDir, { source: opts.source || 'offline', sha256: opts.sha256 || actualSha, totalBytes: parsed.totalBytes });
}

export function installLocalEngineDlc(packId = WALLPAPER_SCENE_ENGINE_PACK.id, opts = {}) {
  const id = strT(packId) || WALLPAPER_SCENE_ENGINE_PACK.id, platform = opts.platform ?? process.platform;
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id');
  if (id !== WALLPAPER_SCENE_ENGINE_PACK.id) return fail('unsupported_local_engine_dlc');
  if (platform !== 'win32') return fail('unsupported_platform', { platform, requiredPlatform: 'win32' });
  const check = validateDlcPackManifest({ ...WALLPAPER_SCENE_ENGINE_PACK }, { expectedPackId: id, currentPrismVersion: opts.currentPrismVersion || null });
  if (!check.ok) return check;
  const dlcDir = resolveDlcDir(opts), key = `${normCmp(dlcDir)}::${id}`;
  bumpEpoch(key); abortInflight(key);
  let realDlc, targetDir, targetExists;
  try { ({ realDlc, targetDir, exists: targetExists } = resolveSafePackTarget(dlcDir, id, { createDlcDir: true })); } catch (e) { return fail(String(e?.message || 'target_stat_failed')); }
  const mText = `${JSON.stringify(check.manifest, null, 2)}\n`, mBytes = Buffer.byteLength(mText, 'utf8');
  const metaText = `${JSON.stringify({ id, version: check.manifest.version, source: 'local-we-bridge', mode: 'local-we-bridge', highResource: true, platform: 'win32', localBridgeSupported: true, sha256: '', totalBytes: mBytes, fileCount: 1, installedAt: new Date().toISOString() }, null, 2)}\n`;
  let stagingDir = null;
  try {
    if (targetExists) {
      const mPath = path.join(targetDir, 'manifest.json'), metaPath = path.join(targetDir, '.dlc-meta.json');
      if (fs.existsSync(mPath)) assertNoSymlink(mPath); if (fs.existsSync(metaPath)) assertNoSymlink(metaPath);
      writeFileAtomicSync(mPath, mText, { mode: 0o600 }); writeFileAtomicSync(metaPath, metaText, { mode: 0o600 });
    } else {
      stagingDir = path.join(dlcDir, `.staging-${id}-${process.pid}-${crypto.randomBytes(6).toString('hex')}`);
      fs.mkdirSync(stagingDir, { mode: 0o700 });
      if (!isWithinDir(fs.realpathSync(stagingDir), realDlc, false)) throw new Error('refused_symlink_staging');
      writeExclusiveSync(path.join(stagingDir, 'manifest.json'), Buffer.from(mText, 'utf8'));
      writeExclusiveSync(path.join(stagingDir, '.dlc-meta.json'), Buffer.from(metaText, 'utf8'));
      fs.renameSync(stagingDir, targetDir); stagingDir = null;
    }
    setInstallState(key, id, 'done', mBytes, mBytes, 100);
    return { ok: true, id, version: check.manifest.version, mode: 'local-we-bridge', manifest: check.manifest, installDir: targetDir };
  } catch (err) {
    const code = String(err?.message || 'local_engine_dlc_install_failed');
    setInstallState(key, id, 'error', 0, mBytes, 0, code); return fail(code);
  } finally { rmTree(stagingDir); }
}

const buildBuiltinCatalogPack = (bp, loc) => ({ ...bp, version: loc?.version || bp.version, installed: !!loc, installedVersion: loc?.version || null, removable: !!loc, mode: loc?.mode || (loc ? 'installed' : null), sizeBytes: loc?.sizeBytes || 0, ...(loc?.installDir ? { installDir: loc.installDir } : {}) });

async function fetchRemoteCatalog(manifestUrl, opts = {}) {
  const res = await safeTrustedFetch(manifestUrl, { ...opts, headers: { Accept: 'application/json', 'User-Agent': UA } });
  if (!res.ok) { await cancelRes(res); throw new Error(`manifest_http_${res.status}`); }
  const parsed = JSON.parse((await readResWithLimit(res, MAX_DLC_MANIFEST_BYTES)).toString('utf8').replace(/^\uFEFF/, ''));
  if (!isObj(parsed) || !Array.isArray(parsed.packs)) throw new Error('invalid_remote_manifest');
  return parsed;
}

export async function getDlcState(opts = {}) {
  const show = opts.showDownloadableContent !== false, dlcDir = resolveDlcDir(opts), inst = listInstalledPacksLocal(dlcDir, opts.currentPrismVersion || null);
  if (!show) return { ok: true, offline: false, showDownloadableContent: false, remoteFetched: false, dlcDir, packs: inst, installed: inst };
  const lMap = new Map(inst.map((p) => [p.id, p])), bMap = new Map(BUILTIN_DLC_CATALOG.map((p) => [p.id, p])), s = (a, b, c = '') => (typeof a === 'string' && a ? a : b || c);
  try {
    const cat = await fetchRemoteCatalog(opts.manifestUrl || DLC_MANIFEST_URL, opts), mrg = [], seen = new Set();
    for (const it of cat.packs) {
      const id = strT(it?.id); if (!DLC_PACK_ID_RE.test(id) || id === 'classic' || seen.has(id)) continue; seen.add(id);
      const loc = lMap.get(id), bp = bMap.get(id), hr = it.highResource !== undefined ? !!it.highResource : (loc?.highResource ?? bp?.highResource);
      const plat = s(strT(it.platform), loc?.platform, bp?.platform), lb = it.localBridgeSupported !== undefined ? !!it.localBridgeSupported : (loc?.localBridgeSupported ?? bp?.localBridgeSupported);
      mrg.push({
        id, kind: s(it.kind, loc?.kind, bp?.kind || 'pack'), name: s(it.name, loc?.name, bp?.name || id),
        version: s(it.version, loc?.version, bp?.version), minPrismVersion: s(it.minPrismVersion, loc?.minPrismVersion, bp?.minPrismVersion),
        license: s(it.license, loc?.license, bp?.license), description: s(it.description, loc?.description, bp?.description),
        url: typeof it.url === 'string' ? it.url : '', sha256: typeof it.sha256 === 'string' ? it.sha256.toLowerCase() : '',
        ...(hr !== undefined ? { highResource: hr } : {}), ...(plat ? { platform: plat } : {}), ...(lb !== undefined ? { localBridgeSupported: lb } : {}),
        ...(loc?.mode ? { mode: loc.mode } : {}), installed: !!loc, installedVersion: loc?.version || null, removable: !!loc, sizeBytes: loc?.sizeBytes || Number(it.sizeBytes) || 0,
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
  const id = strT(packId); if (!DLC_PACK_ID_RE.test(id) || id === 'classic') return fail('invalid_pack_id');
  const key = statusKey(id, opts); if (INFLIGHT_INSTALLS.has(key)) return INFLIGHT_INSTALLS.get(key).promise;
  const myEp = PACK_EPOCHS.get(key) || 0, ac = new AbortController();
  const sig = opts.signal && AbortSignal.any ? AbortSignal.any([opts.signal, ac.signal]) : (opts.signal || ac.signal);
  const can = () => ac.signal.aborted || (PACK_EPOCHS.get(key) || 0) !== myEp;
  const run = (async () => {
    const onP = opts.onProgress; let pm = isObj(opts.packMeta) ? opts.packMeta : null, tot = Number(pm?.sizeBytes) || 0, rec = 0;
    const upd = (ph, r = rec, t = tot, pct = 0, err = '') => { rec = r; tot = t; setInstallState(key, id, ph, r, t, pct, err, onP); };
    const abt = (code, ex) => { upd('error', rec, tot, tot > 0 ? Math.round((rec * 100) / tot) : 0, code); return fail(code, ex); };
    upd('connecting', 0, tot, 0);
    if (!pm) {
      try { pm = (await fetchRemoteCatalog(opts.manifestUrl || DLC_MANIFEST_URL, { ...opts, signal: sig })).packs.find((p) => strT(p?.id) === id) || null; }
      catch (err) { return abt(can() ? 'install_cancelled' : String(err?.message || 'manifest_fetch_failed')); }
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
      const hl = Number(getHeaderVal(res.headers, 'content-length')); if (Number.isFinite(hl) && hl > 0) tot = hl;
      upd('downloading', 0, tot, 0);
      zBuf = await readResWithLimit(res, MAX_DLC_ZIP_BYTES, (r, h) => {
        if (!can()) { const t = h > 0 ? h : tot; upd('downloading', r, t, t > 0 ? Math.min(100, Math.round((r * 100) / t)) : 0); }
      });
    } catch (err) { return abt(can() ? 'install_cancelled' : String(err?.message || 'pack_fetch_failed')); }
    if (can()) return abt('install_cancelled');
    const fTot = tot || zBuf.byteLength; upd('verifying', zBuf.byteLength, fTot, 100);
    const act = sha256Hex(zBuf); if (act !== exp) return abt('sha256_mismatch', { expected: exp, actual: act });
    if (can()) return abt('install_cancelled');
    upd('extracting', zBuf.byteLength, fTot, 100);
    const res = installVerifiedZipBuffer(zBuf, { ...opts, expectedPackId: id, source: 'remote', sha256: act, sha256Verified: true, allowEngineBinaries: pm.kind === 'engine-dlc' || id === WALLPAPER_SCENE_ENGINE_PACK.id });
    if (can()) { try { const { targetDir, exists } = resolveSafePackTarget(resolveDlcDir(opts), id); if (exists) rmTree(targetDir); } catch {} return abt('install_cancelled'); }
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
  const res = installVerifiedZipBuffer(zipBuf, { ...opts, source: 'offline', sha256: actualSha, sha256Verified });
  if (res.ok) setInstallState(statusKey(res.id, opts), res.id, 'done', zipBuf.byteLength, zipBuf.byteLength, 100);
  return res;
}

export function uninstallPack(packId, opts = {}) {
  const id = strT(packId);
  if (!DLC_PACK_ID_RE.test(id)) return fail('invalid_pack_id', { freedBytes: 0 });
  if (id === 'classic') return fail('cannot_uninstall_builtin', { freedBytes: 0 });
  const dlcDir = resolveDlcDir(opts), key = `${normCmp(dlcDir)}::${id}`;
  bumpEpoch(key); const inf = abortInflight(key);
  const runDone = () => {
    if (!fs.existsSync(dlcDir)) { INSTALL_STATUS.delete(key); return { ok: true, id, removed: false, freedBytes: 0 }; }
    const { targetDir, exists } = resolveSafePackTarget(dlcDir, id);
    if (!exists) { INSTALL_STATUS.delete(key); return { ok: true, id, removed: false, freedBytes: 0 }; }
    const before = calcDirSizeSafe(targetDir, targetDir);
    const fin = () => {
      const after = fs.existsSync(targetDir) ? calcDirSizeSafe(targetDir, targetDir) : 0;
      rmTree(targetDir); INSTALL_STATUS.delete(key);
      return { ok: true, id, removed: true, freedBytes: Math.max(before, after) };
    };
    const hook = typeof opts.onBeforeUninstall === 'function' ? opts.onBeforeUninstall(id, targetDir) : null;
    return hook && typeof hook.then === 'function' ? Promise.resolve(hook).then(fin).catch((e) => fail(String(e?.message || 'dlc_uninstall_failed'), { freedBytes: 0 })) : fin();
  };
  try {
    if (inf) return inf.promise.catch(() => {}).then(runDone).catch((e) => fail(String(e?.message || 'dlc_uninstall_failed'), { freedBytes: 0 }));
    return runDone();
  } catch (err) { return fail(String(err?.message || 'dlc_uninstall_failed'), { freedBytes: 0 }); }
}

const cSvc = (f, d) => (a, o = {}) => f(a, { ...d, ...o });
export function createDlcManagerService(d = {}) {
  return {
    manifestUrl: d.manifestUrl || DLC_MANIFEST_URL,
    getThemeManifest: cSvc(getThemeManifest, d), getDlcState: (o = {}) => getDlcState({ ...d, ...o }),
    getInstallStatus: cSvc(getInstallStatus, d), installRemotePack: cSvc(installRemotePack, d),
    installLocalEngineDlc: cSvc(installLocalEngineDlc, d), importOfflineZip: cSvc(importOfflineZip, d), uninstallPack: cSvc(uninstallPack, d),
  };
}
