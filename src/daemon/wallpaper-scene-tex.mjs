// Obsidian Prism 纯 Node 零依赖 Steam Wallpaper Engine PKG / LZ4 / TEX 二进制解码器
import fs from 'node:fs';
import zlib from 'node:zlib';

export const MAX_PKG_BYTES = 256 * 1024 * 1024;
export const MAX_PKG_STREAM_BYTES = 2 * 1024 * 1024 * 1024;
export const MAX_PKG_ENTRY_BYTES = 256 * 1024 * 1024;
export const MAX_PKG_INDEX_BYTES = 8 * 1024 * 1024;
export const MAX_PKG_ENTRIES = 10000;
export const MAX_LZ4_BYTES = 128 * 1024 * 1024;
export const MAX_TEX_DIM = 16384;
export const MAX_TEX_PIXEL_DIM = 4096;
export const MAX_SCENE_DECODE_RGBA_BYTES = 256 * 1024 * 1024;

export const TEX_FLAG_NO_INTERPOLATION = 1;
export const TEX_FLAG_CLAMP_UVS = 2;
export const TEX_FLAG_IS_GIF = 4;
export const TEX_FLAG_IS_VIDEO_MP4 = 32;

const fail = (code, error) => ({ ok: false, code, error });
const toBuf = (x) => (Buffer.isBuffer(x) ? x : (x instanceof Uint8Array ? Buffer.from(x.buffer, x.byteOffset, x.byteLength) : null));
const posInt = (v, fb) => (Number.isFinite(v) && v >= 1 ? Math.floor(v) : fb);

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

export function encodeRgbaToPng(rgba, width, height) {
  const stride = width * 4;
  const raw = Buffer.allocUnsafe((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0]);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 1 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sanitizePkgEntryName(rawName) {
  if (typeof rawName !== 'string' || !rawName || rawName.length > 1024 || /[\x00-\x1f\x7f]/.test(rawName)) return null;
  if (/^[A-Za-z]:/.test(rawName) || /^(?:\\\\|\/\/|\/|\\)/.test(rawName)) return null;
  const norm = rawName.replace(/\\/g, '/');
  if (norm.endsWith('/')) return null;
  const parts = norm.split('/');
  return parts.some((seg) => !seg || seg === '.' || seg === '..' || seg.includes(':')) ? null : parts.join('/');
}

function parsePkgDirectory(raw, totalFileSize, maxEntries) {
  if (!raw || raw.length < 12) return fail('INVALID_PKG', 'PKG buffer is empty or truncated');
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
    if (pos + 4 > raw.length) return fail('NEED_MORE_HEADER', 'Need more header bytes');
    const nameLen = raw.readInt32LE(pos);
    pos += 4;
    if (nameLen <= 0 || nameLen > 1024) return fail('INVALID_ENTRY_META', 'Invalid entry metadata');
    if (pos + nameLen + 8 > raw.length) return fail('NEED_MORE_HEADER', 'Need more header bytes');
    const rawName = raw.toString('utf8', pos, pos + nameLen);
    pos += nameLen;
    const name = sanitizePkgEntryName(rawName);
    if (!name) return fail('UNSAFE_ENTRY_PATH', `Rejected unsafe path: ${rawName.slice(0, 80)}`);
    const offset = raw.readUInt32LE(pos), length = raw.readUInt32LE(pos + 4);
    const sOff = raw.readInt32LE(pos), sLen = raw.readInt32LE(pos + 4);
    pos += 8;
    if (sOff < 0 || sLen < 0) return fail('INVALID_ENTRY_BOUNDS', `Negative bounds on ${name}`);
    metas.push({ name, offset, length });
  }
  const dataStart = pos;
  for (const m of metas) {
    const start = dataStart + m.offset, end = start + m.length;
    if (start < dataStart || end > totalFileSize) return fail('ENTRY_OUT_OF_BOUNDS', `Entry ${m.name} out of bounds`);
  }
  return { ok: true, version, dataStart, metas };
}

export function parsePkgBuffer(buf, opts = {}) {
  const raw = toBuf(buf);
  if (!raw || raw.length < 12) return fail('INVALID_PKG', 'PKG buffer is empty or truncated');
  const maxBytes = Math.min(MAX_PKG_BYTES, posInt(opts.maxBytes, MAX_PKG_BYTES));
  const maxEntries = Math.min(MAX_PKG_ENTRIES, posInt(opts.maxEntries, MAX_PKG_ENTRIES));
  if (raw.length > maxBytes) return fail('PKG_TOO_LARGE', `PKG size ${raw.length} exceeds ${maxBytes}`);
  const dir = parsePkgDirectory(raw, raw.length, maxEntries);
  if (!dir.ok) {
    return dir.code === 'NEED_MORE_HEADER' ? fail('TRUNCATED_PKG', 'Truncated PKG header/entries') : dir;
  }
  const entries = dir.metas.map((m) => ({
    name: m.name,
    offset: m.offset,
    length: m.length,
    data: raw.subarray(dir.dataStart + m.offset, dir.dataStart + m.offset + m.length),
  }));
  return { ok: true, version: dir.version, entries };
}

async function readExactRange(fh, fileOffset, byteLength) {
  const out = Buffer.allocUnsafe(byteLength);
  let got = 0;
  while (got < byteLength) {
    const { bytesRead } = await fh.read(out, got, byteLength - got, fileOffset + got);
    if (!bytesRead) break;
    got += bytesRead;
  }
  return got === byteLength ? out : out.subarray(0, got);
}

// 流式打开 PKG 目录索引，仅按需读取指定条目切片（彻底解禁 >256MB 超大包）
export async function openPkgIndex(pkgPath, opts = {}) {
  const maxBytes = Math.min(MAX_PKG_STREAM_BYTES, posInt(opts.maxBytes, MAX_PKG_STREAM_BYTES));
  const maxEntries = Math.min(MAX_PKG_ENTRIES, posInt(opts.maxEntries, MAX_PKG_ENTRIES));
  const maxEntryBytes = Math.min(MAX_PKG_ENTRY_BYTES, posInt(opts.maxEntryBytes, MAX_PKG_ENTRY_BYTES));
  let fh = null;
  try {
    fh = await fs.promises.open(pkgPath, 'r');
    const st = await fh.stat();
    if (!st || !st.isFile() || st.size < 12) {
      await fh.close().catch(() => {});
      return fail('INVALID_PKG', 'PKG file is empty or truncated');
    }
    if (st.size > maxBytes) {
      await fh.close().catch(() => {});
      return fail('PKG_TOO_LARGE', `scene.pkg ${st.size} > ${maxBytes}`);
    }
    let readCap = Math.min(st.size, 65536);
    let dir = null;
    while (true) {
      const hdrBuf = await readExactRange(fh, 0, readCap);
      dir = parsePkgDirectory(hdrBuf, st.size, maxEntries);
      if (dir.ok) break;
      if (dir.code !== 'NEED_MORE_HEADER' || readCap >= st.size || readCap >= MAX_PKG_INDEX_BYTES) {
        await fh.close().catch(() => {});
        return dir.code === 'NEED_MORE_HEADER' ? fail('TRUNCATED_PKG', 'Truncated PKG header') : dir;
      }
      readCap = Math.min(st.size, MAX_PKG_INDEX_BYTES, readCap * 4);
    }
    let closed = false;
    const handle = fh;
    const dataStart = dir.dataStart;
    const entries = dir.metas.map((m) => ({ name: m.name, offset: m.offset, length: m.length }));
    return {
      ok: true,
      version: dir.version,
      fileSize: st.size,
      dataStart,
      entries,
      async readEntry(entry, limit = maxEntryBytes) {
        if (closed || !entry) return null;
        if (!Number.isInteger(entry.offset) || entry.offset < 0 || !Number.isInteger(entry.length) || entry.length < 0) {
          return fail('INVALID_ENTRY_BOUNDS', `Invalid bounds on ${entry.name || ''}`);
        }
        const effLimit = Math.min(maxEntryBytes, MAX_PKG_ENTRY_BYTES, posInt(limit, maxEntryBytes));
        if (entry.length > effLimit) return fail('PKG_ENTRY_TOO_LARGE', `Entry ${entry.name} ${entry.length} > ${effLimit}`);
        if (dataStart + entry.offset + entry.length > st.size) {
          return fail('ENTRY_OUT_OF_BOUNDS', `Entry ${entry.name} out of bounds`);
        }
        if (entry.length === 0) return Buffer.alloc(0);
        return readExactRange(handle, dataStart + entry.offset, entry.length);
      },
      async close() {
        if (closed) return;
        closed = true;
        try { await handle.close(); } catch {}
      },
    };
  } catch (err) {
    if (fh) try { await fh.close(); } catch {}
    return fail(err?.code === 'ENOENT' ? 'PKG_NOT_FOUND' : 'PKG_READ_FAILED', String(err?.message || err));
  }
}

export function decompressLz4Block(src, uncompressedSize) {
  const input = toBuf(src);
  if (!input) throw new Error('LZ4 input must be a Buffer or Uint8Array');
  if (!Number.isInteger(uncompressedSize) || uncompressedSize < 0 || uncompressedSize > MAX_LZ4_BYTES) {
    throw new Error(`Invalid LZ4 uncompressedSize: ${uncompressedSize}`);
  }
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

function decodeDxtBlock(src, off, mode, pal, aLut, outBlock) {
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
  for (let pIdx = 0; pIdx < 16; pIdx++) {
    const ci = ((bits >>> (pIdx * 2)) & 3) * 4, d = pIdx * 4;
    outBlock[d] = pal[ci]; outBlock[d + 1] = pal[ci + 1]; outBlock[d + 2] = pal[ci + 2];
    if (mode === 1) outBlock[d + 3] = pal[ci + 3];
    else if (mode === 3) { const nb = (src[aOff + (pIdx >> 1)] >>> ((pIdx & 1) * 4)) & 0x0f; outBlock[d + 3] = (nb << 4) | nb; }
    else { const bo = pIdx * 3; outBlock[d + 3] = aLut[bo < 24 ? ((aLo >>> bo) & 7) : ((aHi >>> (bo - 24)) & 7)]; }
  }
}

// 支持按 shift (0=原尺寸, 1=1/2, 2=1/4) 直接在块解码阶段完成均值降采样，避免 8K 单级 DXT 分配巨额临时 RGBA 缓冲
function decodeDxtToRgba(src, width, height, mode, shift = 0) {
  const bw = Math.max(1, (width + 3) >> 2), bh = Math.max(1, (height + 3) >> 2);
  const blockBytes = mode === 1 ? 8 : 16;
  if (src.length < bw * bh * blockBytes) throw new Error(`DXT${mode} buffer too short`);
  const pal = new Uint8Array(16), aLut = new Uint8Array(8), blk = new Uint8Array(64);
  if (shift <= 0) {
    const out = Buffer.allocUnsafe(width * height * 4);
    let off = 0;
    for (let by = 0; by < bh; by++) {
      for (let bx = 0; bx < bw; bx++) {
        decodeDxtBlock(src, off, mode, pal, aLut, blk);
        off += blockBytes;
        for (let py = 0; py < 4; py++) {
          const y = by * 4 + py;
          if (y >= height) continue;
          for (let px = 0; px < 4; px++) {
            const x = bx * 4 + px;
            if (x >= width) continue;
            const si = (py * 4 + px) * 4, di = (y * width + x) * 4;
            out[di] = blk[si]; out[di + 1] = blk[si + 1]; out[di + 2] = blk[si + 2]; out[di + 3] = blk[si + 3];
          }
        }
      }
    }
    return { rgba: out, width, height };
  }
  // 块内 2x2 快速均值降采样（先降至 1/2，如 shift > 1 再循环 downsampleRgba2x）
  const hw = Math.max(1, width >> 1), hh = Math.max(1, height >> 1);
  const out = Buffer.allocUnsafe(hw * hh * 4);
  let off = 0;
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      decodeDxtBlock(src, off, mode, pal, aLut, blk);
      off += blockBytes;
      for (let qy = 0; qy < 2; qy++) {
        const dy = by * 2 + qy;
        if (dy >= hh) continue;
        for (let qx = 0; qx < 2; qx++) {
          const dx = bx * 2 + qx;
          if (dx >= hw) continue;
          const i00 = ((qy * 2) * 4 + qx * 2) * 4, i10 = i00 + 4, i01 = i00 + 16, i11 = i00 + 20;
          const di = (dy * hw + dx) * 4;
          for (let c = 0; c < 4; c++) out[di + c] = (blk[i00 + c] + blk[i10 + c] + blk[i01 + c] + blk[i11 + c] + 2) >> 2;
        }
      }
    }
  }
  let res = { rgba: out, width: hw, height: hh };
  for (let s = 1; s < shift; s++) res = downsampleRgba2x(res.rgba, res.width, res.height);
  return res;
}

// 未压缩纹理（RGBA8888/RG88/R8）在 shift > 0 时直接按目标尺寸边解码边盒式降采样，杜绝超 4K 分配全尺寸 RGBA 缓冲
function decodeRawToRgba(payload, mw, mh, format, shift = 0) {
  const bpp = format === 0 ? 4 : (format === 8 ? 2 : 1);
  if (payload.length < mw * mh * bpp) {
    throw new Error(format === 0 ? 'RGBA8888 short' : (format === 8 ? 'RG88 short' : 'R8 short'));
  }
  if (shift <= 0) {
    if (format === 0) return { rgba: Buffer.from(payload.subarray(0, mw * mh * 4)), width: mw, height: mh };
    const out = Buffer.allocUnsafe(mw * mh * 4);
    if (format === 8) {
      for (let i = 0, j = 0, len = mw * mh * 2; i < len; i += 2, j += 4) {
        out[j] = payload[i]; out[j + 1] = payload[i + 1]; out[j + 2] = 128; out[j + 3] = 255;
      }
    } else {
      for (let i = 0, j = 0, len = mw * mh; i < len; i++, j += 4) {
        const v = payload[i]; out[j] = v; out[j + 1] = v; out[j + 2] = v; out[j + 3] = 255;
      }
    }
    return { rgba: out, width: mw, height: mh };
  }
  const dw = Math.max(1, mw >> shift), dh = Math.max(1, mh >> shift), step = 1 << shift;
  const out = Buffer.allocUnsafe(dw * dh * 4);
  const rowStride = mw * bpp;
  let di = 0;
  for (let y = 0; y < dh; y++) {
    const sy0 = y * step, syEnd = sy0 + step < mh ? sy0 + step : mh;
    const hCnt = syEnd - sy0;
    for (let x = 0; x < dw; x++) {
      const sx0 = x * step, sxEnd = sx0 + step < mw ? sx0 + step : mw;
      const cnt = hCnt * (sxEnd - sx0), half = cnt >> 1;
      if (format === 0) {
        let sr = 0, sg = 0, sb = 0, sa = 0;
        for (let sy = sy0; sy < syEnd; sy++) {
          let o = sy * rowStride + sx0 * 4;
          for (let sx = sx0; sx < sxEnd; sx++, o += 4) {
            sr += payload[o]; sg += payload[o + 1]; sb += payload[o + 2]; sa += payload[o + 3];
          }
        }
        out[di] = ((sr + half) / cnt) | 0; out[di + 1] = ((sg + half) / cnt) | 0;
        out[di + 2] = ((sb + half) / cnt) | 0; out[di + 3] = ((sa + half) / cnt) | 0;
      } else if (format === 8) {
        let sr = 0, sg = 0;
        for (let sy = sy0; sy < syEnd; sy++) {
          let o = sy * rowStride + sx0 * 2;
          for (let sx = sx0; sx < sxEnd; sx++, o += 2) { sr += payload[o]; sg += payload[o + 1]; }
        }
        out[di] = ((sr + half) / cnt) | 0; out[di + 1] = ((sg + half) / cnt) | 0;
        out[di + 2] = 128; out[di + 3] = 255;
      } else {
        let sv = 0;
        for (let sy = sy0; sy < syEnd; sy++) {
          let o = sy * rowStride + sx0;
          for (let sx = sx0; sx < sxEnd; sx++, o++) sv += payload[o];
        }
        const v = ((sv + half) / cnt) | 0;
        out[di] = v; out[di + 1] = v; out[di + 2] = v; out[di + 3] = 255;
      }
      di += 4;
    }
  }
  return { rgba: out, width: dw, height: dh };
}

function cropRgba(rgba, srcW, srcH, dstW, dstH) {
  if (srcW === dstW && srcH === dstH) return rgba;
  const out = Buffer.allocUnsafe(dstW * dstH * 4);
  for (let y = 0; y < dstH; y++) rgba.copy(out, y * dstW * 4, y * srcW * 4, y * srcW * 4 + dstW * 4);
  return out;
}

export function downsampleRgba2x(rgba, w, h) {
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

const readNullAscii = (buf, pos) => {
  const end = buf.indexOf(0, pos);
  return end < 0 || end - pos > 16 ? null : { str: buf.toString('ascii', pos, end), next: end + 1 };
};

function readMipChainAt(buf, start, hasLz4, imageCount) {
  let pos = start;
  const images = [];
  for (let imgIdx = 0; imgIdx < imageCount; imgIdx++) {
    if (pos + 4 > buf.length) return null;
    const mipCount = buf.readInt32LE(pos);
    pos += 4;
    if (mipCount < 1 || mipCount > 32) return null;
    const mips = [];
    for (let m = 0; m < mipCount; m++) {
      if (pos + (hasLz4 ? 20 : 12) > buf.length) return null;
      const mw = buf.readInt32LE(pos), mh = buf.readInt32LE(pos + 4);
      if (mw < 1 || mw > MAX_TEX_DIM || mh < 1 || mh > MAX_TEX_DIM) return null;
      if (!hasLz4) {
        const byteSize = buf.readInt32LE(pos + 8);
        const dataOff = pos + 12;
        if (byteSize <= 0 || dataOff + byteSize > buf.length) return null;
        mips.push({ mw, mh, lz4Flag: 0, uncompressedSize: byteSize, byteSize, dataOff });
        pos = dataOff + byteSize;
      } else {
        const lz4Flag = buf.readInt32LE(pos + 8);
        const uncompressedSize = buf.readInt32LE(pos + 12);
        const byteSize = buf.readInt32LE(pos + 16);
        const dataOff = pos + 20;
        if ((lz4Flag !== 0 && lz4Flag !== 1) || byteSize <= 0 || dataOff + byteSize > buf.length) return null;
        if (lz4Flag === 1 && (uncompressedSize <= 0 || uncompressedSize > MAX_LZ4_BYTES)) return null;
        mips.push({ mw, mh, lz4Flag, uncompressedSize, byteSize, dataOff });
        pos = dataOff + byteSize;
      }
    }
    images.push(mips);
  }
  return { images, endPos: pos };
}

function parseTexAllMips(buf, pos, texbVer) {
  if (pos + 4 > buf.length) return null;
  const imageCount = buf.readInt32LE(pos), p = pos + 4;
  if (imageCount < 1 || imageCount > 64) return null;
  if (texbVer === 'TEXB0001') return readMipChainAt(buf, p, false, imageCount);
  if (texbVer === 'TEXB0002') return readMipChainAt(buf, p, true, imageCount);
  if (texbVer === 'TEXB0003') return readMipChainAt(buf, p + 4, true, imageCount);
  if (texbVer === 'TEXB0004') {
    for (const extra of [8, 4, 12, 0]) {
      const m = readMipChainAt(buf, p + extra, true, imageCount);
      if (m) return m;
    }
  }
  return null;
}

// 解析尾随 TEXS0002 / TEXS0003 精灵帧表
function parseTexSpritesheet(buf, startPos) {
  let idx = -1;
  if (startPos >= 0 && startPos + 13 <= buf.length) {
    const tag = buf.toString('ascii', startPos, startPos + 8);
    if (tag === 'TEXS0002' || tag === 'TEXS0003') idx = startPos;
  }
  if (idx < 0) {
    const scanFrom = Math.max(0, buf.length - 65536);
    const i3 = buf.indexOf('TEXS0003\0', scanFrom);
    const i2 = i3 >= 0 ? -1 : buf.indexOf('TEXS0002\0', scanFrom);
    idx = i3 >= 0 ? i3 : i2;
  }
  if (idx < 0 || idx + 13 > buf.length) return null;
  const ver = buf.toString('ascii', idx, idx + 8);
  let pos = idx + 9;
  const frameCount = buf.readInt32LE(pos); pos += 4;
  if (frameCount < 1 || frameCount > 4096) return null;
  let gifWidth = 0, gifHeight = 0;
  if (ver === 'TEXS0003') {
    if (pos + 8 > buf.length) return null;
    gifWidth = buf.readInt32LE(pos); gifHeight = buf.readInt32LE(pos + 4); pos += 8;
  }
  const rem = buf.length - pos;
  const stride = rem >= frameCount * 32 ? 32 : (ver === 'TEXS0002' && rem >= frameCount * 24 ? 24 : 0);
  if (!stride) return null;
  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    const o = pos + i * stride;
    const imageId = buf.readInt32LE(o);
    const frametime = Math.max(0.01, buf.readFloatLE(o + 4) || 0.1);
    const x = buf.readFloatLE(o + 8), y = buf.readFloatLE(o + 12);
    let widthX, widthY = 0, heightX = 0, heightY;
    if (stride === 32) {
      widthX = buf.readFloatLE(o + 16); widthY = buf.readFloatLE(o + 20);
      heightX = buf.readFloatLE(o + 24); heightY = buf.readFloatLE(o + 28);
    } else {
      widthX = buf.readFloatLE(o + 16); heightY = buf.readFloatLE(o + 20);
    }
    const width = Math.abs(widthX) > 0.001 ? Math.abs(widthX) : Math.abs(widthY);
    const height = Math.abs(heightY) > 0.001 ? Math.abs(heightY) : Math.abs(heightX);
    frames.push({ imageId, frametime, x, y, width, height, widthX, widthY, heightX, heightY });
  }
  return { version: ver, frameCount, gifWidth, gifHeight, frames };
}

function pickBestMip(mips, targetDim) {
  for (let i = 0; i < mips.length; i++) {
    if (mips[i].mw <= targetDim && mips[i].mh <= targetDim) return { mip: mips[i], mipIndex: i };
  }
  // 全都超标时选最小的一级 mip（通常是最后一级）
  let best = mips[0], bestIdx = 0;
  for (let i = 1; i < mips.length; i++) {
    if (mips[i].mw * mips[i].mh < best.mw * best.mh) { best = mips[i]; bestIdx = i; }
  }
  return { mip: best, mipIndex: bestIdx };
}

export function decodeTexBuffer(buf, opts = {}) {
  const raw = toBuf(buf);
  if (!raw || raw.length < 48) return fail('INVALID_TEX', 'TEX buffer too short');
  const maxTexDim = Math.min(MAX_TEX_DIM, posInt(opts.maxTexDim, MAX_TEX_PIXEL_DIM));
  const reqMaxDim = posInt(opts.maxDim, 0);
  const targetDim = reqMaxDim > 0 ? Math.min(maxTexDim, reqMaxDim) : maxTexDim;
  const maxRgba = Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(opts.maxRgbaBytes, MAX_SCENE_DECODE_RGBA_BYTES));

  const v1 = readNullAscii(raw, 0);
  if (!v1 || !/^TEXV000[1-5]$/.test(v1.str)) return fail('INVALID_TEX_MAGIC', 'Invalid TEXV magic');
  const v2 = readNullAscii(raw, v1.next);
  if (!v2 || !/^TEXI000\d$/.test(v2.str) || v2.next + 28 > raw.length) return fail('INVALID_TEXI', 'Invalid TEXI header');
  const format = raw.readInt32LE(v2.next);
  const flags = raw.readInt32LE(v2.next + 4);
  const texWidth = raw.readInt32LE(v2.next + 8), texHeight = raw.readInt32LE(v2.next + 12);
  const imageWidth = raw.readInt32LE(v2.next + 16), imageHeight = raw.readInt32LE(v2.next + 20);
  if (texWidth > MAX_TEX_DIM || texHeight > MAX_TEX_DIM || imageWidth > MAX_TEX_DIM || imageHeight > MAX_TEX_DIM) {
    return fail('TEX_DIM_EXCEEDED', `Texture ${Math.max(texWidth, imageWidth)}x${Math.max(texHeight, imageHeight)} > ${MAX_TEX_DIM}`);
  }
  const v3 = readNullAscii(raw, v2.next + 28);
  if (!v3 || !/^TEXB000[1-4]$/.test(v3.str)) return fail('INVALID_TEXB', 'Invalid TEXB header');
  const parsedMips = parseTexAllMips(raw, v3.next, v3.str);
  if (!parsedMips || !parsedMips.images.length || !parsedMips.images[0].length) {
    return fail('INVALID_TEX_MIP', `Invalid ${v3.str} mip`);
  }
  const mips = parsedMips.images[0];
  const mip0 = mips[0];
  const { mip, mipIndex } = pickBestMip(mips, targetDim);
  const spritesheet = parseTexSpritesheet(raw, parsedMips.endPos);
  const texFlags = {
    raw: flags,
    noInterpolation: Boolean(flags & TEX_FLAG_NO_INTERPOLATION),
    clampUVs: Boolean(flags & TEX_FLAG_CLAMP_UVS),
    isGif: Boolean(flags & TEX_FLAG_IS_GIF),
    isVideoMp4: Boolean(flags & TEX_FLAG_IS_VIDEO_MP4),
  };

  let payload = raw.subarray(mip.dataOff, mip.dataOff + mip.byteSize);
  if (mip.lz4Flag === 1) {
    try { payload = decompressLz4Block(payload, mip.uncompressedSize); } catch (e) { return fail('LZ4_DECODE_FAILED', e.message); }
  }
  const texVersion = `${v1.str}/${v3.str}`;
  const origWidth = imageWidth > 0 && imageWidth <= mip0.mw ? imageWidth : mip0.mw;
  const origHeight = imageHeight > 0 && imageHeight <= mip0.mh ? imageHeight : mip0.mh;

  const emb = detectEmbedded(payload);
  if (emb) {
    let w = mipIndex === 0 ? origWidth : mip.mw;
    let h = mipIndex === 0 ? origHeight : mip.mh;
    if (emb.ext === '.png' && payload.length >= 24) {
      const pw = payload.readUInt32BE(16), ph = payload.readUInt32BE(20);
      if (pw > 0 && pw <= MAX_TEX_DIM && ph > 0 && ph <= MAX_TEX_DIM) { w = pw; h = ph; }
    }
    const isVideo = emb.ext === '.mp4' || texFlags.isVideoMp4;
    const rgbaBytes = isVideo ? 0 : w * h * 4;
    if (!isVideo && rgbaBytes > maxRgba) return fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${rgbaBytes} > ${maxRgba}`);
    return {
      ok: true, texVersion, format, flags, texFlags, texWidth, texHeight, width: w, height: h, origWidth, origHeight,
      ext: emb.ext, mimeType: emb.mimeType, data: Buffer.from(payload), isEmbedded: true, isVideo,
      decodedRgbaBytes: rgbaBytes, mipIndex, mipCount: mips.length, spritesheet,
    };
  }

  const { mw, mh } = mip;
  let shift = 0;
  while ((mw >> shift) > targetDim || (mh >> shift) > targetDim) shift++;
  const estOutW = Math.max(1, mw >> shift), estOutH = Math.max(1, mh >> shift);
  const estRgbaBytes = estOutW * estOutH * 4;
  if (estRgbaBytes > maxRgba) return fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${estRgbaBytes} > ${maxRgba}`);

  let rgba, curW = mw, curH = mh;
  try {
    if (format === 0 || format === 8 || format === 9) {
      const dec = decodeRawToRgba(payload, mw, mh, format, shift);
      rgba = dec.rgba; curW = dec.width; curH = dec.height;
    } else if (format === 7 || format === 6 || format === 4) {
      const dec = decodeDxtToRgba(payload, mw, mh, format === 7 ? 1 : (format === 6 ? 3 : 5), shift);
      rgba = dec.rgba; curW = dec.width; curH = dec.height;
    } else {
      return fail('UNSUPPORTED_TEX_FORMAT', `Unsupported format ${format}`);
    }
  } catch (e) {
    return fail('TEX_PIXEL_DECODE_FAILED', e.message);
  }

  let outW = mipIndex === 0 && curW === mw
    ? (imageWidth > 0 && imageWidth <= curW ? imageWidth : curW)
    : Math.min(curW, Math.max(1, Math.round(origWidth * (curW / Math.max(1, mip0.mw)))));
  let outH = mipIndex === 0 && curH === mh
    ? (imageHeight > 0 && imageHeight <= curH ? imageHeight : curH)
    : Math.min(curH, Math.max(1, Math.round(origHeight * (curH / Math.max(1, mip0.mh)))));
  rgba = cropRgba(rgba, curW, curH, outW, outH);
  while ((outW > targetDim || outH > targetDim) && (outW > 2 || outH > 2)) {
    ({ rgba, width: outW, height: outH } = downsampleRgba2x(rgba, outW, outH));
  }
  const finalRgbaBytes = outW * outH * 4;
  if (finalRgbaBytes > maxRgba) return fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${finalRgbaBytes} > ${maxRgba}`);
  return {
    ok: true, texVersion, format, flags, texFlags, texWidth, texHeight, width: outW, height: outH, origWidth, origHeight,
    ext: '.png', mimeType: 'image/png', data: encodeRgbaToPng(rgba, outW, outH), isEmbedded: false, isVideo: false,
    decodedRgbaBytes: finalRgbaBytes, mipIndex, mipCount: mips.length, spritesheet,
  };
}
