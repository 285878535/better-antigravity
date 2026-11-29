// Obsidian Prism 纯 Node 零依赖 Steam Wallpaper Engine scene.pkg 解包与私有缓存器
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { assertNotSymlinkSync, canonicalRealpathSync, hasSymlinkSegment, isPathWithinRoot } from './fs-atomic.mjs';

export const SCENE_CACHE_MAX_BYTES = 512 * 1024 * 1024;

const MAX_PKG_BYTES = 256 * 1024 * 1024, MAX_PKG_ENTRIES = 10000, MAX_LZ4_BYTES = 128 * 1024 * 1024, MAX_TEX_DIM = 16384;
const WORKSHOP_ID_RE = /^\d{1,20}$/, SAFE_ASSET_RE = /^[A-Za-z0-9._-]{1,128}$/, AUDIO_EXT_RE = /\.(?:mp3|wav|ogg)$/i;
const ALLOWED_EXTS = new Set(['.json', '.png', '.jpg', '.jpeg', '.mp4']);
const MIME_BY_EXT = Object.freeze({ '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' });
const fail = (code, error) => ({ ok: false, code, error });
const toBuf = (x) => (Buffer.isBuffer(x) ? x : (x instanceof Uint8Array ? Buffer.from(x.buffer, x.byteOffset, x.byteLength) : null));

// IEEE CRC32 表（无损 PNG 块校验）
const CRC32_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function pngChunk(type, data) {
  const out = Buffer.allocUnsafe(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, 'ascii');
  data.copy(out, 8);
  let c = 0xffffffff;
  for (let i = 4; i < 8 + data.length; i++) c = CRC32_TABLE[(c ^ out[i]) & 0xff] ^ (c >>> 8);
  out.writeUInt32BE((c ^ 0xffffffff) >>> 0, 8 + data.length);
  return out;
}

function encodeRgbaToPng(rgba, width, height) {
  const stride = width * 4;
  const raw = Buffer.allocUnsafe((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0]);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 1 })), pngChunk('IEND', Buffer.alloc(0))]);
}

// 严格防 Zip-Slip 路径归一化校验
function sanitizePkgEntryName(rawName) {
  if (typeof rawName !== 'string' || !rawName || rawName.length > 1024 || /[\x00-\x1f\x7f]/.test(rawName)) return null;
  if (/^[A-Za-z]:/.test(rawName) || /^(?:\\\\|\/\/|\/|\\)/.test(rawName)) return null;
  const norm = rawName.replace(/\\/g, '/');
  if (norm.endsWith('/')) return null;
  const parts = norm.split('/');
  return parts.some((seg) => !seg || seg === '.' || seg === '..' || seg.includes(':')) ? null : parts.join('/');
}

export function parsePkgBuffer(buf, opts = {}) {
  const raw = toBuf(buf);
  if (!raw || raw.length < 12) return fail('INVALID_PKG', 'PKG buffer is empty or truncated');
  const maxBytes = Number.isFinite(opts.maxBytes) && opts.maxBytes > 0 ? opts.maxBytes : MAX_PKG_BYTES;
  const maxEntries = Number.isFinite(opts.maxEntries) && opts.maxEntries > 0 ? opts.maxEntries : MAX_PKG_ENTRIES;
  if (raw.length > maxBytes) return fail('PKG_TOO_LARGE', `PKG size ${raw.length} exceeds ${maxBytes}`);
  const verLen = raw.readInt32LE(0);
  if (verLen < 4 || verLen > 32 || 8 + verLen > raw.length) return fail('INVALID_PKG_HEADER', 'Invalid PKG version length');
  const version = raw.toString('utf8', 4, 4 + verLen);
  if (!/^PKGV\d{4,}$/.test(version)) return fail('UNSUPPORTED_PKG_VERSION', `Unsupported PKG header: ${version}`);
  let pos = 4 + verLen;
  const entryCount = raw.readInt32LE(pos);
  pos += 4;
  if (entryCount < 0 || entryCount > maxEntries) return fail('INVALID_ENTRY_COUNT', `Invalid entryCount: ${entryCount}`);
  const metas = [];
  for (let i = 0; i < entryCount; i++) {
    if (pos + 4 > raw.length) return fail('TRUNCATED_PKG', 'Truncated entry name length');
    const nameLen = raw.readInt32LE(pos);
    pos += 4;
    if (nameLen <= 0 || nameLen > 1024 || pos + nameLen + 8 > raw.length) return fail('INVALID_ENTRY_META', 'Invalid entry metadata');
    const rawName = raw.toString('utf8', pos, pos + nameLen);
    pos += nameLen;
    const name = sanitizePkgEntryName(rawName);
    if (!name) return fail('UNSAFE_ENTRY_PATH', `Rejected unsafe path: ${rawName.slice(0, 80)}`);
    const offset = raw.readInt32LE(pos), length = raw.readInt32LE(pos + 4);
    pos += 8;
    if (offset < 0 || length < 0) return fail('INVALID_ENTRY_BOUNDS', `Negative bounds on ${name}`);
    metas.push({ name, offset, length });
  }
  const dataStart = pos, entries = [];
  for (const m of metas) {
    const start = dataStart + m.offset, end = start + m.length;
    if (start < dataStart || end > raw.length) return fail('ENTRY_OUT_OF_BOUNDS', `Entry ${m.name} out of bounds`);
    entries.push({ name: m.name, offset: m.offset, length: m.length, data: raw.subarray(start, end) });
  }
  return { ok: true, version, entries };
}

// 纯 JS LZ4 Block 解压（防 OOB 与死循环）
export function decompressLz4Block(src, uncompressedSize) {
  const input = toBuf(src);
  if (!input) throw new Error('LZ4 input must be a Buffer or Uint8Array');
  if (!Number.isInteger(uncompressedSize) || uncompressedSize < 0 || uncompressedSize > MAX_LZ4_BYTES) throw new Error(`Invalid LZ4 uncompressedSize: ${uncompressedSize}`);
  if (uncompressedSize === 0) return Buffer.alloc(0);
  const dst = Buffer.allocUnsafe(uncompressedSize), srcLen = input.length;
  let ip = 0, op = 0;
  while (ip < srcLen) {
    const token = input[ip++];
    let litLen = token >>> 4;
    if (litLen === 15) {
      for (let ext = 255; ext === 255; ) {
        if (ip >= srcLen) throw new Error('LZ4 truncated literal length');
        ext = input[ip++]; litLen += ext;
        if (op + litLen > uncompressedSize) throw new Error('LZ4 literal length overflow');
      }
    }
    if (ip + litLen > srcLen || op + litLen > uncompressedSize) throw new Error('LZ4 literal copy out of bounds');
    if (litLen > 0) { dst.set(input.subarray(ip, ip + litLen), op); ip += litLen; op += litLen; }
    if (ip >= srcLen) break;
    if (ip + 2 > srcLen) throw new Error('LZ4 truncated match offset');
    const offset = input[ip] | (input[ip + 1] << 8);
    ip += 2;
    if (offset === 0 || offset > op) throw new Error('LZ4 invalid match offset');
    let matchLen = (token & 0x0f) + 4;
    if (matchLen === 19) {
      for (let ext = 255; ext === 255; ) {
        if (ip >= srcLen) throw new Error('LZ4 truncated match length');
        ext = input[ip++]; matchLen += ext;
        if (op + matchLen > uncompressedSize) throw new Error('LZ4 match length overflow');
      }
    }
    if (op + matchLen > uncompressedSize) throw new Error('LZ4 match copy out of bounds');
    for (let mPos = op - offset, i = 0; i < matchLen; i++) dst[op++] = dst[mPos++];
  }
  if (op !== uncompressedSize) throw new Error(`LZ4 size mismatch: ${op} != ${uncompressedSize}`);
  return dst;
}

// DXT1 / DXT3 / DXT5 (BC1 / BC2 / BC3) 块解压为 RGBA8888
function decodeDxtToRgba(src, width, height, mode) {
  const bw = Math.max(1, (width + 3) >> 2), bh = Math.max(1, (height + 3) >> 2);
  if (src.length < bw * bh * (mode === 1 ? 8 : 16)) throw new Error(`DXT${mode} buffer too short`);
  const out = Buffer.allocUnsafe(width * height * 4), pal = new Uint8Array(16), aLut = new Uint8Array(8);
  let off = 0;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      const aOff = off;
      let aLo = 0, aHi = 0;
      if (mode === 3) { off += 8; } else if (mode === 5) {
        const a0 = src[off], a1 = src[off + 1];
        aLut[0] = a0; aLut[1] = a1;
        if (a0 > a1) { for (let k = 1; k <= 6; k++) aLut[k + 1] = (((7 - k) * a0 + k * a1) / 7) | 0; }
        else { for (let k = 1; k <= 4; k++) aLut[k + 1] = (((5 - k) * a0 + k * a1) / 5) | 0; aLut[6] = 0; aLut[7] = 255; }
        aLo = src[off + 2] | (src[off + 3] << 8) | (src[off + 4] << 16);
        aHi = src[off + 5] | (src[off + 6] << 8) | (src[off + 7] << 16);
        off += 8;
      }
      const c0 = src[off] | (src[off + 1] << 8), c1 = src[off + 2] | (src[off + 3] << 8), bits = src.readUInt32LE(off + 4);
      off += 8;
      const r0 = (c0 >>> 11) & 31, g0 = (c0 >>> 5) & 63, b0 = c0 & 31;
      const r1 = (c1 >>> 11) & 31, g1 = (c1 >>> 5) & 63, b1 = c1 & 31;
      pal[0] = (r0 << 3) | (r0 >>> 2); pal[1] = (g0 << 2) | (g0 >>> 4); pal[2] = (b0 << 3) | (b0 >>> 2); pal[3] = 255;
      pal[4] = (r1 << 3) | (r1 >>> 2); pal[5] = (g1 << 2) | (g1 >>> 4); pal[6] = (b1 << 3) | (b1 >>> 2); pal[7] = 255;
      if (mode !== 1 || c0 > c1) {
        pal[8] = ((2 * pal[0] + pal[4]) / 3) | 0; pal[9] = ((2 * pal[1] + pal[5]) / 3) | 0; pal[10] = ((2 * pal[2] + pal[6]) / 3) | 0; pal[11] = 255;
        pal[12] = ((pal[0] + 2 * pal[4]) / 3) | 0; pal[13] = ((pal[1] + 2 * pal[5]) / 3) | 0; pal[14] = ((pal[2] + 2 * pal[6]) / 3) | 0; pal[15] = 255;
      } else {
        pal[8] = (pal[0] + pal[4]) >>> 1; pal[9] = (pal[1] + pal[5]) >>> 1; pal[10] = (pal[2] + pal[6]) >>> 1; pal[11] = 255;
        pal[12] = pal[13] = pal[14] = pal[15] = 0;
      }
      for (let py = 0; py < 4; py++) {
        const y = by * 4 + py;
        if (y >= height) continue;
        for (let px = 0; px < 4; px++) {
          const x = bx * 4 + px;
          if (x >= width) continue;
          const pIdx = py * 4 + px, ci = ((bits >>> (pIdx * 2)) & 3) * 4, dst = (y * width + x) * 4;
          out[dst] = pal[ci]; out[dst + 1] = pal[ci + 1]; out[dst + 2] = pal[ci + 2];
          if (mode === 1) out[dst + 3] = pal[ci + 3];
          else if (mode === 3) { const nb = (src[aOff + (pIdx >> 1)] >>> ((pIdx & 1) * 4)) & 0x0f; out[dst + 3] = (nb << 4) | nb; }
          else { const bo = pIdx * 3; out[dst + 3] = aLut[bo < 24 ? ((aLo >>> bo) & 7) : ((aHi >>> (bo - 24)) & 7)]; }
        }
      }
    }
  }
  return out;
}

function cropRgba(rgba, srcW, srcH, dstW, dstH) {
  if (srcW === dstW && srcH === dstH) return rgba;
  const out = Buffer.allocUnsafe(dstW * dstH * 4);
  for (let y = 0; y < dstH; y++) rgba.copy(out, y * dstW * 4, y * srcW * 4, y * srcW * 4 + dstW * 4);
  return out;
}

function downsampleRgba2x(rgba, w, h) {
  const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out = Buffer.allocUnsafe(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    const sy0 = Math.min(h - 1, y * 2), sy1 = Math.min(h - 1, sy0 + 1);
    for (let x = 0; x < nw; x++) {
      const sx0 = Math.min(w - 1, x * 2), sx1 = Math.min(w - 1, sx0 + 1);
      const i00 = (sy0 * w + sx0) * 4, i10 = (sy0 * w + sx1) * 4, i01 = (sy1 * w + sx0) * 4, i11 = (sy1 * w + sx1) * 4, d = (y * nw + x) * 4;
      for (let c = 0; c < 4; c++) out[d + c] = (rgba[i00 + c] + rgba[i10 + c] + rgba[i01 + c] + rgba[i11 + c] + 2) >> 2;
    }
  }
  return { rgba: out, width: nw, height: nh };
}

function detectEmbedded(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: '.png', mimeType: 'image/png' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: '.jpg', mimeType: 'image/jpeg' };
  if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) return { ext: '.mp4', mimeType: 'video/mp4' };
  return null;
}

const readNullAscii = (buf, pos) => { const end = buf.indexOf(0, pos); return end < 0 || end - pos > 16 ? null : { str: buf.toString('ascii', pos, end), next: end + 1 }; };

function parseTexMipHeader(buf, pos, texbVer) {
  const tryRead = (s, hasLz4) => {
    if (s + (hasLz4 ? 24 : 16) > buf.length) return null;
    const mipCount = buf.readInt32LE(s), mw = buf.readInt32LE(s + 4), mh = buf.readInt32LE(s + 8);
    if (mipCount < 1 || mipCount > 32 || mw < 1 || mw > MAX_TEX_DIM || mh < 1 || mh > MAX_TEX_DIM) return null;
    if (!hasLz4) {
      const byteSize = buf.readInt32LE(s + 12);
      return byteSize > 0 && s + 16 + byteSize <= buf.length ? { mw, mh, lz4Flag: 0, uncompressedSize: byteSize, byteSize, dataOff: s + 16 } : null;
    }
    const lz4Flag = buf.readInt32LE(s + 12), uncompressedSize = buf.readInt32LE(s + 16), byteSize = buf.readInt32LE(s + 20);
    if ((lz4Flag !== 0 && lz4Flag !== 1) || byteSize <= 0 || s + 24 + byteSize > buf.length) return null;
    if (lz4Flag === 1 && (uncompressedSize <= 0 || uncompressedSize > MAX_LZ4_BYTES)) return null;
    return { mw, mh, lz4Flag, uncompressedSize, byteSize, dataOff: s + 24 };
  };
  if (pos + 4 > buf.length) return null;
  const imageCount = buf.readInt32LE(pos), p = pos + 4;
  if (imageCount < 1 || imageCount > 64) return null;
  if (texbVer === 'TEXB0001') return tryRead(p, false);
  if (texbVer === 'TEXB0002') return tryRead(p, true);
  if (texbVer === 'TEXB0003') return tryRead(p + 4, true);
  if (texbVer === 'TEXB0004') { for (const extra of [8, 4, 12, 0]) { const m = tryRead(p + extra, true); if (m) return m; } }
  return null;
}

export function decodeTexBuffer(buf, opts = {}) {
  const raw = toBuf(buf);
  if (!raw || raw.length < 48) return fail('INVALID_TEX', 'TEX buffer too short');
  const v1 = readNullAscii(raw, 0);
  if (!v1 || !/^TEXV000[1-5]$/.test(v1.str)) return fail('INVALID_TEX_MAGIC', 'Invalid TEXV magic');
  const v2 = readNullAscii(raw, v1.next);
  if (!v2 || !/^TEXI000\d$/.test(v2.str) || v2.next + 28 > raw.length) return fail('INVALID_TEXI', 'Invalid TEXI header');
  const format = raw.readInt32LE(v2.next), texWidth = raw.readInt32LE(v2.next + 8), texHeight = raw.readInt32LE(v2.next + 12);
  const imageWidth = raw.readInt32LE(v2.next + 16), imageHeight = raw.readInt32LE(v2.next + 20);
  const v3 = readNullAscii(raw, v2.next + 28);
  if (!v3 || !/^TEXB000[1-4]$/.test(v3.str)) return fail('INVALID_TEXB', 'Invalid TEXB header');
  const mip = parseTexMipHeader(raw, v3.next, v3.str);
  if (!mip) return fail('INVALID_TEX_MIP', `Failed to parse ${v3.str} mipmap header`);
  let payload = raw.subarray(mip.dataOff, mip.dataOff + mip.byteSize);
  if (mip.lz4Flag === 1) {
    try { payload = decompressLz4Block(payload, mip.uncompressedSize); } catch (e) { return fail('LZ4_DECODE_FAILED', e.message); }
  }
  const emb = detectEmbedded(payload);
  if (emb) {
    let w = imageWidth > 0 && imageWidth <= mip.mw ? imageWidth : mip.mw;
    let h = imageHeight > 0 && imageHeight <= mip.mh ? imageHeight : mip.mh;
    if (emb.ext === '.png' && payload.length >= 24) {
      const pw = payload.readUInt32BE(16), ph = payload.readUInt32BE(20);
      if (pw > 0 && pw <= MAX_TEX_DIM && ph > 0 && ph <= MAX_TEX_DIM) { w = pw; h = ph; }
    }
    return { ok: true, texVersion: `${v1.str}/${v3.str}`, format, texWidth, texHeight, width: w, height: h, origWidth: w, origHeight: h, ext: emb.ext, mimeType: emb.mimeType, data: Buffer.from(payload), isEmbedded: true };
  }
  const { mw, mh } = mip;
  let rgba;
  try {
    if (format === 0) {
      if (payload.length < mw * mh * 4) throw new Error('RGBA8888 payload too short');
      rgba = Buffer.from(payload.subarray(0, mw * mh * 4));
    } else if (format === 8) {
      if (payload.length < mw * mh * 2) throw new Error('RG88 payload too short');
      rgba = Buffer.allocUnsafe(mw * mh * 4);
      for (let i = 0, j = 0; i < mw * mh * 2; i += 2, j += 4) { rgba[j] = payload[i]; rgba[j + 1] = payload[i + 1]; rgba[j + 2] = 128; rgba[j + 3] = 255; }
    } else if (format === 9) {
      if (payload.length < mw * mh) throw new Error('R8 payload too short');
      rgba = Buffer.allocUnsafe(mw * mh * 4);
      for (let i = 0, j = 0; i < mw * mh; i++, j += 4) { const v = payload[i]; rgba[j] = v; rgba[j + 1] = v; rgba[j + 2] = v; rgba[j + 3] = 255; }
    } else if (format === 7 || format === 6 || format === 4) {
      rgba = decodeDxtToRgba(payload, mw, mh, format === 7 ? 1 : (format === 6 ? 3 : 5));
    } else return fail('UNSUPPORTED_TEX_FORMAT', `Unsupported TEX format ${format}`);
  } catch (e) { return fail('TEX_PIXEL_DECODE_FAILED', e.message); }
  let outW = imageWidth > 0 && imageWidth <= mw ? imageWidth : mw, outH = imageHeight > 0 && imageHeight <= mh ? imageHeight : mh;
  rgba = cropRgba(rgba, mw, mh, outW, outH);
  const origWidth = outW, origHeight = outH, maxDim = Number.isFinite(opts.maxDim) && opts.maxDim > 0 ? opts.maxDim : 0;
  while (maxDim > 0 && (outW > maxDim || outH > maxDim) && (outW > 2 || outH > 2)) ({ rgba, width: outW, height: outH } = downsampleRgba2x(rgba, outW, outH));
  return { ok: true, texVersion: `${v1.str}/${v3.str}`, format, texWidth, texHeight, width: outW, height: outH, origWidth, origHeight, ext: '.png', mimeType: 'image/png', data: encodeRgbaToPng(rgba, outW, outH), isEmbedded: false };
}

// 解包动态属性对象并严格丢弃 script / scriptproperties
const unwrapProp = (v, fb = undefined) => (v == null ? fb : (typeof v === 'object' && !Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, 'value') ? (v.value ?? fb) : v));
const parseNum = (v, fb) => { const n = Number(unwrapProp(v)); return Number.isFinite(n) ? n : fb; };
function parseVec(val, len, fb) {
  const v = unwrapProp(val);
  if (Array.isArray(v)) { const ns = v.slice(0, len).map(Number); return ns.length === len && ns.every(Number.isFinite) ? ns : fb; }
  if (typeof v === 'string') { const ns = v.trim().split(/\s+/).slice(0, len).map(Number); return ns.length === len && ns.every(Number.isFinite) ? ns : fb; }
  return typeof v === 'number' && Number.isFinite(v) ? Array(len).fill(v) : fb;
}
const normalizeBlending = (raw) => {
  const s = String(raw || '').toLowerCase();
  return s === 'additive' || s === 'add' ? 'additive' : (s === 'screen' || s === 'multiply' ? s : 'normal');
};
function classifyEffectType(fp) {
  const s = String(fp || '').toLowerCase();
  for (const k of ['waterwaves', 'waterripple', 'foliage', 'shake', 'sway', 'swing', 'scroll', 'pulse', 'tint']) {
    if (s.includes(`/${k}/`) || s.startsWith(`effects/${k}/`) || s.includes(`_${k}`)) return k;
  }
  return null;
}
function makeFlatAssetName(texPath, ext) {
  const base = path.posix.basename(texPath, path.posix.extname(texPath)).replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '').slice(0, 48) || 'tex';
  return `tex_${base}_${crypto.createHash('sha1').update(texPath.toLowerCase()).digest('hex').slice(0, 8)}${ext}`;
}
function extractSafeParams(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const u = unwrapProp(v);
    if ((typeof u === 'number' && Number.isFinite(u)) || typeof u === 'boolean' || (typeof u === 'string' && u.length <= 128)) out[k] = u;
  }
  return out;
}

export function buildSceneBundleFromPkg(parsedPkg, workshopId, opts = {}) {
  if (!WORKSHOP_ID_RE.test(String(workshopId || ''))) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!parsedPkg?.ok || !Array.isArray(parsedPkg.entries)) return fail('INVALID_PARSED_PKG', 'Invalid parsed PKG object');
  const entryMap = new Map();
  for (const e of parsedPkg.entries) { if (!AUDIO_EXT_RE.test(e.name)) entryMap.set(e.name.toLowerCase(), e); }
  const getJson = (rel) => {
    const hit = typeof rel === 'string' && rel ? entryMap.get(rel.replace(/\\/g, '/').toLowerCase()) : null;
    if (!hit) return null;
    try { return JSON.parse(hit.data.toString('utf8')); } catch { return null; }
  };
  const scene = getJson('scene.json');
  if (!scene || typeof scene !== 'object') return fail('MISSING_SCENE_JSON', 'scene.json not found or invalid');

  const orthoObj = scene.general?.orthogonalprojection || {};
  const ortho = { width: Math.max(1, parseNum(orthoObj.width, 1920)), height: Math.max(1, parseNum(orthoObj.height, 1080)) };
  const clearColor = parseVec(scene.general?.clearcolor, 3, [0, 0, 0]);
  const assets = new Map(), decodedCache = new Map(), unsupportedEffects = [];
  const stats = { totalObjects: 0, decodedTextures: 0, failedTextures: 0, skippedAudio: 0 };

  const resolveTexAsset = (texRef, decodeOpts = {}) => {
    if (typeof texRef !== 'string' || !texRef.trim()) return null;
    const norm = texRef.replace(/\\/g, '/').replace(/^\/+/, '');
    const withExt = norm.endsWith('.tex') ? norm : `${norm}.tex`;
    const hit = entryMap.get(withExt.toLowerCase()) || entryMap.get(`materials/${withExt}`.toLowerCase());
    if (!hit) return null;
    const key = hit.name.toLowerCase();
    if (decodedCache.has(key)) return decodedCache.get(key);
    const res = decodeTexBuffer(hit.data, decodeOpts);
    if (!res.ok) { stats.failedTextures += 1; decodedCache.set(key, null); return null; }
    const assetName = makeFlatAssetName(hit.name, res.ext);
    assets.set(assetName, res.data);
    stats.decodedTextures += 1;
    const meta = {
      assetName, width: res.width, height: res.height, origWidth: res.origWidth, origHeight: res.origHeight,
      format: res.format, ext: res.ext, isEmbedded: res.isEmbedded,
      isMaskOrNormal: /(?:^|\/)(?:masks?|normal)|_(?:mask|normal)\b/i.test(hit.name) || res.format === 8 || res.format === 9,
    };
    decodedCache.set(key, meta);
    return meta;
  };

  const layers = [], particles = [];
  const objects = Array.isArray(scene.objects) ? scene.objects : [];
  stats.totalObjects = objects.length;

  for (const obj of objects) {
    if (!obj || typeof obj !== 'object') continue;
    if (obj.sound || AUDIO_EXT_RE.test(String(obj.name || ''))) { stats.skippedAudio += 1; continue; }
    if (unwrapProp(obj.visible, true) === false) continue;
    const origin = parseVec(obj.origin, 3, [ortho.width / 2, ortho.height / 2, 0]);
    const scale = parseVec(obj.scale, 3, [1, 1, 1]);
    const angles = parseVec(obj.angles, 3, [0, 0, 0]);
    const parallaxDepth = parseVec(obj.parallaxDepth, 2, [1, 1]);

    if (typeof obj.image === 'string' && obj.image) {
      const model = getJson(obj.image);
      const pass0 = model?.material ? getJson(model.material)?.passes?.[0] : null;
      const texMeta = resolveTexAsset(pass0?.textures?.[0], opts.maxDim ? { maxDim: opts.maxDim } : {});
      if (!texMeta) continue;
      const effects = [];
      for (const eff of Array.isArray(obj.effects) ? obj.effects : []) {
        if (!eff || unwrapProp(eff.visible, true) === false) continue;
        const type = classifyEffectType(eff.file);
        if (!type) { if (eff.file && !unsupportedEffects.includes(eff.file)) unsupportedEffects.push(eff.file); continue; }
        let maskAsset = null, normalAsset = null;
        const effPasses = (Array.isArray(eff.passes) ? eff.passes : []).map((ep) => ({
          params: extractSafeParams(ep?.constantshadervalues),
          combos: extractSafeParams(ep?.combos),
          textures: (Array.isArray(ep?.textures) ? ep.textures : []).map((t, idx) => {
            if (!t) return null;
            const tm = resolveTexAsset(t, { maxDim: 1024 });
            if (tm) {
              if (!normalAsset && (/normal/i.test(t) || tm.format === 8)) normalAsset = tm.assetName;
              else if (!maskAsset && (/mask/i.test(t) || tm.format === 9 || idx === 1)) maskAsset = tm.assetName;
            }
            return tm ? tm.assetName : null;
          }),
        }));
        effects.push({ type, file: eff.file, name: String(eff.name || ''), maskAsset, normalAsset, passes: effPasses });
      }
      layers.push({
        id: obj.id ?? null, name: String(obj.name || ''), asset: texMeta.assetName,
        width: texMeta.width, height: texMeta.height, origin,
        size: parseVec(obj.size, 2, [texMeta.origWidth, texMeta.origHeight]), scale, angles,
        alpha: Math.max(0, Math.min(1, parseNum(obj.alpha, 1))), blending: normalizeBlending(pass0?.blending),
        parallaxDepth, visible: true, isMaskOrNormal: texMeta.isMaskOrNormal, effects,
      });
    } else if (typeof obj.particle === 'string' && obj.particle) {
      const pJson = getJson(obj.particle);
      if (!pJson || typeof pJson !== 'object') continue;
      const pPass0 = pJson.material ? getJson(pJson.material)?.passes?.[0] : null;
      const pTexMeta = resolveTexAsset(pPass0?.textures?.[0], { maxDim: 512 });
      particles.push({
        id: obj.id ?? null, name: String(obj.name || ''), source: obj.particle, origin, scale, angles, parallaxDepth,
        maxCount: Math.min(2000, Math.max(1, parseNum(pJson.maxcount, 100))), startTime: parseNum(pJson.starttime, 0),
        renderer: { type: String(pJson.renderer?.[0]?.name || 'sprite'), textureAsset: pTexMeta ? pTexMeta.assetName : null, blending: normalizeBlending(pPass0?.blending) },
        emitters: (Array.isArray(pJson.emitter) ? pJson.emitter : []).map((em) => ({
          name: String(em?.name || ''), rate: parseNum(em?.rate, 10), instantaneous: parseNum(em?.instantaneous, 0),
          distanceMax: parseVec(em?.distancemax, 3, [256, 256, 0]), distanceMin: parseVec(em?.distancemin, 3, [0, 0, 0]), origin: parseVec(em?.origin, 3, [0, 0, 0]),
        })),
        initializers: (Array.isArray(pJson.initializer) ? pJson.initializer : []).map((ini) => ({
          name: String(ini?.name || ''),
          min: typeof ini?.min === 'string' ? parseVec(ini.min, 3, [0, 0, 0]) : parseNum(ini?.min, 0),
          max: typeof ini?.max === 'string' ? parseVec(ini.max, 3, [0, 0, 0]) : parseNum(ini?.max, 0),
        })),
        operators: (Array.isArray(pJson.operator) ? pJson.operator : []).map((op) => ({
          name: String(op?.name || ''),
          gravity: op?.gravity !== undefined ? parseVec(op.gravity, 3, [0, 0, 0]) : undefined,
          drag: op?.drag !== undefined ? parseNum(op.drag, 0) : undefined,
          speedMin: op?.speedmin !== undefined ? parseNum(op.speedmin, 0) : undefined,
          speedMax: op?.speedmax !== undefined ? parseNum(op.speedmax, 0) : undefined,
          scale: op?.scale !== undefined ? parseNum(op.scale, 1) : undefined,
          fadeInTime: op?.fadeintime !== undefined ? parseNum(op.fadeintime, 0) : undefined,
          fadeOutTime: op?.fadeouttime !== undefined ? parseNum(op.fadeouttime, 1) : undefined,
        })),
      });
    }
  }

  let primaryImageAsset = null, bestArea = -1;
  for (const l of layers) {
    if (l.isMaskOrNormal || l.alpha <= 0) continue;
    const area = Math.abs((l.size[0] || l.width) * (l.scale[0] || 1) * (l.size[1] || l.height) * (l.scale[1] || 1));
    if (area > bestArea) { bestArea = area; primaryImageAsset = l.asset; }
  }
  if (!primaryImageAsset) {
    for (const m of decodedCache.values()) {
      if (m && !m.isMaskOrNormal && m.width * m.height > bestArea) { bestArea = m.width * m.height; primaryImageAsset = m.assetName; }
    }
  }

  const bundle = {
    schemaVersion: 1, workshopId: String(workshopId), pkgVersion: parsedPkg.version,
    sourceMtimeMs: opts.sourceMtimeMs ?? 0, sourceSize: opts.sourceSize ?? 0,
    ortho, clearColor, primaryImageAsset, layers, particles, unsupportedEffects,
    stats: { ...stats, layerCount: layers.length, particleCount: particles.length, assetCount: assets.size },
  };
  return { ok: true, bundle, assets, primaryImageAsset };
}

function writeBufferAtomicSync(targetPath, data, mode = 0o600) {
  const resolved = path.resolve(targetPath), dir = path.dirname(resolved);
  assertNotSymlinkSync(dir, 'cache directory');
  assertNotSymlinkSync(resolved, 'cache file');
  const tmpPath = path.join(dir, `.${path.basename(resolved)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  let fd = null;
  try {
    fd = fs.openSync(tmpPath, 'wx', mode);
    fs.writeFileSync(fd, data);
    fs.closeSync(fd); fd = null;
    try { fs.renameSync(tmpPath, resolved); } catch (err) {
      if (process.platform === 'win32' && ['EBUSY', 'EPERM', 'EACCES', 'EEXIST'].includes(err?.code)) {
        assertNotSymlinkSync(resolved, 'cache file');
        fs.copyFileSync(tmpPath, resolved);
        try { fs.unlinkSync(tmpPath); } catch {}
      } else throw err;
    }
  } catch (err) {
    if (fd !== null) try { fs.closeSync(fd); } catch {}
    try { fs.unlinkSync(tmpPath); } catch {}
    throw err;
  }
}

function calcDirBytesSync(dirPath) {
  let total = 0, entries;
  try { entries = fs.readdirSync(dirPath, { withFileTypes: true }); } catch { return 0; }
  for (const ent of entries) {
    if (ent.isSymbolicLink()) continue;
    const p = path.join(dirPath, ent.name);
    if (ent.isDirectory()) total += calcDirBytesSync(p);
    else if (ent.isFile()) { try { total += fs.lstatSync(p).size; } catch {} }
  }
  return total;
}

function listCacheItemDirs(realRoot) {
  const items = [];
  for (const ent of fs.readdirSync(realRoot, { withFileTypes: true })) {
    if (!ent.isDirectory() || ent.isSymbolicLink() || !WORKSHOP_ID_RE.test(ent.name)) continue;
    try {
      const abs = path.join(realRoot, ent.name), st = fs.lstatSync(abs);
      if (st.isSymbolicLink() || !st.isDirectory()) continue;
      const realItem = canonicalRealpathSync(abs);
      if (isPathWithinRoot(realRoot, realItem, false)) items.push({ id: ent.name, realItem, mtimeMs: st.mtimeMs, bytes: calcDirBytesSync(realItem) });
    } catch {}
  }
  return items;
}

export function enforceSceneCacheLru(cacheDir, maxCacheBytes = SCENE_CACHE_MAX_BYTES, protectWorkshopId = null) {
  if (!cacheDir || !fs.existsSync(cacheDir)) return { ok: true, totalBytes: 0, evicted: [] };
  const dirStat = assertNotSymlinkSync(cacheDir, 'scene cache root');
  if (!dirStat || !dirStat.isDirectory()) return fail('INVALID_CACHE_DIR', 'Invalid cacheDir');
  const realRoot = canonicalRealpathSync(cacheDir);
  const limit = Number.isFinite(maxCacheBytes) && maxCacheBytes > 0 ? maxCacheBytes : SCENE_CACHE_MAX_BYTES;
  const items = listCacheItemDirs(realRoot).sort((a, b) => a.mtimeMs - b.mtimeMs);
  let totalBytes = items.reduce((s, it) => s + it.bytes, 0);
  const evicted = [], protectedId = protectWorkshopId ? String(protectWorkshopId) : null;
  for (const it of items) {
    if (totalBytes <= limit) break;
    if (protectedId && it.id === protectedId) continue;
    try { fs.rmSync(it.realItem, { recursive: true, force: true }); totalBytes = Math.max(0, totalBytes - it.bytes); evicted.push(it.id); } catch {}
  }
  return { ok: true, totalBytes, evicted };
}

export async function prepareSceneBundle({ workshopId, itemDir, cacheDir, maxCacheBytes = SCENE_CACHE_MAX_BYTES } = {}) {
  const idStr = String(workshopId || '');
  if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!itemDir || !cacheDir) return fail('MISSING_ARGS', 'itemDir and cacheDir are required');
  const pkgPath = path.join(itemDir, 'scene.pkg');
  let pkgStat;
  try { assertNotSymlinkSync(itemDir, 'item directory'); pkgStat = assertNotSymlinkSync(pkgPath, 'scene.pkg'); } catch (e) { return fail('UNSAFE_PKG_PATH', e.message); }
  if (!pkgStat || !pkgStat.isFile()) return fail('PKG_NOT_FOUND', 'scene.pkg not found');
  const itemCacheDir = path.join(cacheDir, idStr), bundlePath = path.join(itemCacheDir, 'scene-bundle.json');
  // 热命中快速路径：<5ms 返回并刷新目录 LRU 时间戳
  try {
    if (fs.existsSync(bundlePath) && !hasSymlinkSegment(cacheDir, bundlePath)) {
      const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
      const primary = bundle?.primaryImageAsset || null, primaryPath = primary ? path.join(itemCacheDir, primary) : null;
      const primaryOk = !primary || (SAFE_ASSET_RE.test(primary) && fs.existsSync(primaryPath) && !hasSymlinkSegment(itemCacheDir, primaryPath));
      if (bundle?.sourceMtimeMs === pkgStat.mtimeMs && bundle?.sourceSize === pkgStat.size && primaryOk) {
        const now = new Date();
        try { fs.utimesSync(itemCacheDir, now, now); } catch {}
        return { ok: true, cached: true, bundlePath, itemCacheDir, bundle, primaryImageAsset: primary, primaryImagePath: primaryPath };
      }
    }
  } catch {}
  const parsed = parsePkgBuffer(await fs.promises.readFile(pkgPath));
  if (!parsed.ok) return parsed;
  const built = buildSceneBundleFromPkg(parsed, idStr, { sourceMtimeMs: pkgStat.mtimeMs, sourceSize: pkgStat.size });
  if (!built.ok) return built;
  fs.mkdirSync(cacheDir, { recursive: true }); assertNotSymlinkSync(cacheDir, 'scene cache root');
  fs.mkdirSync(itemCacheDir, { recursive: true }); assertNotSymlinkSync(itemCacheDir, 'scene item cache dir');
  for (const [assetName, data] of built.assets.entries()) {
    if (SAFE_ASSET_RE.test(assetName)) writeBufferAtomicSync(path.join(itemCacheDir, assetName), data);
  }
  writeBufferAtomicSync(bundlePath, Buffer.from(JSON.stringify(built.bundle), 'utf8'));
  const now = new Date();
  try { fs.utimesSync(itemCacheDir, now, now); } catch {}
  enforceSceneCacheLru(cacheDir, maxCacheBytes, idStr);
  const primaryImagePath = built.primaryImageAsset ? path.join(itemCacheDir, built.primaryImageAsset) : null;
  return { ok: true, cached: false, bundlePath, itemCacheDir, bundle: built.bundle, primaryImageAsset: built.primaryImageAsset, primaryImagePath };
}

export function resolveSceneCacheFile(cacheDir, workshopId, assetName) {
  const idStr = String(workshopId || ''), rawName = String(assetName || '');
  if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!SAFE_ASSET_RE.test(rawName) || rawName.startsWith('.') || rawName.includes('..')) return fail('INVALID_ASSET_NAME', 'Invalid assetName');
  const mappedName = rawName === 'bundle.json' ? 'scene-bundle.json' : rawName;
  const ext = path.extname(mappedName).toLowerCase();
  if (!ALLOWED_EXTS.has(ext)) return fail('DISALLOWED_ASSET_EXT', `Disallowed ext: ${ext}`);
  try {
    const realRoot = canonicalRealpathSync(cacheDir), itemDir = path.join(realRoot, idStr);
    if (hasSymlinkSegment(realRoot, itemDir)) return fail('SYMLINK_REJECTED', 'Refusing symlink');
    const realItemDir = canonicalRealpathSync(itemDir);
    if (!isPathWithinRoot(realRoot, realItemDir, false)) return fail('PATH_ESCAPE', 'Item dir escapes root');
    const candidate = path.join(realItemDir, mappedName), st = fs.lstatSync(candidate);
    if (st.isSymbolicLink() || !st.isFile()) return fail('NOT_REGULAR_FILE', 'Not a regular file');
    const realFile = canonicalRealpathSync(candidate);
    if (!isPathWithinRoot(realItemDir, realFile, false)) return fail('PATH_ESCAPE', 'File escapes item dir');
    return { ok: true, filePath: realFile, assetName: mappedName, mimeType: MIME_BY_EXT[ext] || 'application/octet-stream', size: st.size };
  } catch (e) { return fail(e?.code === 'ENOENT' ? 'NOT_FOUND' : 'RESOLVE_FAILED', e.message); }
}

export function clearSceneCache(cacheDir, workshopId = null) {
  if (!cacheDir || !fs.existsSync(cacheDir)) return { ok: true, removed: [], freedBytes: 0 };
  const rootStat = assertNotSymlinkSync(cacheDir, 'scene cache root');
  if (!rootStat || !rootStat.isDirectory()) return fail('INVALID_CACHE_DIR', 'Invalid cacheDir');
  const realRoot = canonicalRealpathSync(cacheDir);
  if (workshopId !== null && workshopId !== undefined) {
    const idStr = String(workshopId);
    if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
    const target = path.join(realRoot, idStr);
    if (!fs.existsSync(target)) return { ok: true, removed: [], freedBytes: 0 };
    assertNotSymlinkSync(target, 'scene item cache dir');
    const realTarget = canonicalRealpathSync(target);
    if (!isPathWithinRoot(realRoot, realTarget, false)) return fail('PATH_ESCAPE', 'Target escapes root');
    const freedBytes = calcDirBytesSync(realTarget);
    fs.rmSync(realTarget, { recursive: true, force: true });
    return { ok: true, removed: [idStr], freedBytes };
  }
  const removed = [];
  let freedBytes = 0;
  for (const it of listCacheItemDirs(realRoot)) {
    try { fs.rmSync(it.realItem, { recursive: true, force: true }); freedBytes += it.bytes; removed.push(it.id); } catch {}
  }
  return { ok: true, removed, freedBytes };
}
