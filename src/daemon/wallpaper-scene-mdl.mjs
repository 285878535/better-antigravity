// Obsidian Prism 纯 Node 零依赖 Steam Wallpaper Engine .mdl (MDLV) 骨骼 Bind Pose 网格解析器
export const MDL_VERTEX_STRIDE = 80;
export const MAX_MDL_VERTICES = 16384;
export const MAX_MDL_INDICES = 65536;

const MDL_VERSION_RE = /^MDLV002[0-9]$/;
const MDL_VTX_TYPE = 0x0180000f;
const fail = (code, error) => ({ ok: false, code, error });
const posInt = (v, fb) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : fb);

function readNullStr(buf, start, maxLen) {
  const end = Math.min(buf.length, start + maxLen);
  for (let i = start; i < end; i++) {
    if (buf[i] === 0) return { str: buf.toString('utf8', start, i), next: i + 1 };
  }
  return null;
}

function locateVertexBlock(buf, pos) {
  // 实测全部 34 个真实 .mdl 在 materialPath\0 后固定隔 28 字节到达 vtxType=0x0180000f
  const fixedPos = pos + 28;
  if (fixedPos + 8 <= buf.length && buf.readUInt32LE(fixedPos) === MDL_VTX_TYPE) return fixedPos;
  const maxScan = Math.min(64, buf.length - pos - 8);
  for (let off = 0; off <= maxScan; off++) {
    if (buf.readUInt32LE(pos + off) === MDL_VTX_TYPE) {
      const vbBytes = buf.readUInt32LE(pos + off + 4);
      if (vbBytes > 0 && vbBytes % MDL_VERTEX_STRIDE === 0) return pos + off;
    }
  }
  return -1;
}

export function parseMdlBuffer(rawBuf, opts = {}) {
  const buf = Buffer.isBuffer(rawBuf)
    ? rawBuf
    : (ArrayBuffer.isView(rawBuf) ? Buffer.from(rawBuf.buffer, rawBuf.byteOffset, rawBuf.byteLength) : null);
  if (!buf || buf.length < 48) return fail('MDL_TOO_SHORT', 'MDL buffer too short');

  const verTok = readNullStr(buf, 0, 16);
  if (!verTok || !MDL_VERSION_RE.test(verTok.str)) {
    return fail('MDL_UNSUPPORTED_VERSION', `Unsupported MDL version: ${verTok ? verTok.str : 'unknown'}`);
  }
  const version = verTok.str;
  let pos = verTok.next;
  if (pos + 16 > buf.length) return fail('MDL_TRUNCATED_HEADER', 'Truncated MDL header');

  const mdlFlags = buf.readUInt32LE(pos);
  pos += 12; // mdlFlags + u1 + u2

  const matTok = readNullStr(buf, pos, 512);
  if (!matTok) return fail('MDL_INVALID_MATERIAL_PATH', 'Unterminated materialPath in MDL');
  const materialPath = matTok.str.replace(/\\/g, '/').replace(/^\/+/, '');
  pos = matTok.next;

  const vtxPos = locateVertexBlock(buf, pos);
  if (vtxPos < 0) return fail('MDL_MISSING_VERTEX_BLOCK', 'MDL vertex block 0x0180000f not found');

  const vbBytes = buf.readUInt32LE(vtxPos + 4);
  if (vbBytes < MDL_VERTEX_STRIDE || vbBytes % MDL_VERTEX_STRIDE !== 0) {
    return fail('MDL_INVALID_VERTEX_SIZE', `Invalid MDL vertex buffer byte length: ${vbBytes}`);
  }
  const vertexCount = vbBytes / MDL_VERTEX_STRIDE;
  const maxVertices = Math.min(MAX_MDL_VERTICES, posInt(opts.maxVertices, MAX_MDL_VERTICES));
  if (vertexCount < 1 || vertexCount > maxVertices) {
    return fail('MDL_VERTEX_LIMIT_EXCEEDED', `MDL vertexCount ${vertexCount} exceeds limit ${maxVertices}`);
  }

  const vbStart = vtxPos + 8;
  const ibPos = vbStart + vbBytes;
  if (ibPos + 4 > buf.length) return fail('MDL_TRUNCATED_VERTEX_BUFFER', 'Truncated MDL vertex buffer');

  const ibBytes = buf.readUInt32LE(ibPos);
  if (ibBytes < 6 || ibBytes % 6 !== 0) {
    return fail('MDL_INVALID_INDEX_SIZE', `Invalid MDL index buffer byte length: ${ibBytes}`);
  }
  const indexCount = ibBytes / 2;
  const maxIndices = Math.min(MAX_MDL_INDICES, posInt(opts.maxIndices, MAX_MDL_INDICES));
  if (indexCount < 3 || indexCount > maxIndices) {
    return fail('MDL_INDEX_LIMIT_EXCEEDED', `MDL indexCount ${indexCount} exceeds limit ${maxIndices}`);
  }

  const ibStart = ibPos + 4;
  if (ibStart + ibBytes > buf.length) return fail('MDL_TRUNCATED_INDEX_BUFFER', 'Truncated MDL index buffer');

  const vbOut = Buffer.allocUnsafe(vertexCount * 16);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < vertexCount; i++) {
    const o = vbStart + i * MDL_VERTEX_STRIDE;
    const x = buf.readFloatLE(o);
    const y = buf.readFloatLE(o + 4);
    const u = buf.readFloatLE(o + 72);
    const v = buf.readFloatLE(o + 76);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(u) || !Number.isFinite(v)) {
      return fail('MDL_NON_FINITE_VERTEX', `Non-finite vertex attribute at index ${i}`);
    }
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    const wo = i * 16;
    vbOut.writeFloatLE(x, wo);
    vbOut.writeFloatLE(y, wo + 4);
    vbOut.writeFloatLE(u, wo + 8);
    // WE/DX v=0 在图顶，前端 uploadTex 开启 UNPACK_FLIP_Y_WEBGL=1，需转为 1 - v
    vbOut.writeFloatLE(1.0 - v, wo + 12);
  }

  const ibOut = Buffer.allocUnsafe(indexCount * 2);
  for (let i = 0; i < indexCount; i++) {
    const idx = buf.readUInt16LE(ibStart + i * 2);
    if (idx >= vertexCount) {
      return fail('MDL_INDEX_OUT_OF_RANGE', `MDL index ${idx} >= vertexCount ${vertexCount}`);
    }
    ibOut.writeUInt16LE(idx, i * 2);
  }

  return {
    ok: true,
    version,
    mdlFlags,
    materialPath,
    vertexCount,
    indexCount,
    bounds: { minX, minY, maxX, maxY },
    vb64: vbOut.toString('base64'),
    ib64: ibOut.toString('base64'),
  };
}
