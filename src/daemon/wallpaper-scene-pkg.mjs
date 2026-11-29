// Obsidian Prism 纯 Node 零依赖 Steam Wallpaper Engine scene.pkg 解包与私有缓存器
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { assertNotSymlinkSync, canonicalRealpathSync, hasSymlinkSegment, isPathWithinRoot } from './fs-atomic.mjs';
import {
  MAX_PKG_BYTES, MAX_TEX_PIXEL_DIM, MAX_SCENE_DECODE_RGBA_BYTES,
  parsePkgBuffer, decompressLz4Block, decodeTexBuffer,
} from './wallpaper-scene-tex.mjs';

export { parsePkgBuffer, decompressLz4Block, decodeTexBuffer };
export const SCENE_CACHE_MAX_BYTES = 512 * 1024 * 1024;

const WORKSHOP_ID_RE = /^\d{1,20}$/, SAFE_ASSET_RE = /^[A-Za-z0-9._-]{1,128}$/, AUDIO_EXT_RE = /\.(?:mp3|wav|ogg)$/i;
const ALLOWED_EXTS = new Set(['.json', '.png', '.jpg', '.jpeg', '.mp4']);
const MIME_BY_EXT = Object.freeze({ '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4' });
const fail = (code, error) => ({ ok: false, code, error });
const posInt = (v, fb) => (Number.isFinite(v) && v > 0 ? v : fb);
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
  const s = String(unwrapProp(raw) || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'additive' || s === 'add' || s === 'lighter' || s === 'linear_dodge' || s === 'lineardodge' || s === 'glow') return 'additive';
  return (s === 'screen' || s === 'lighten') ? 'screen' : ((s === 'multiply' || s === 'mul' || s === 'darken') ? 'multiply' : 'normal');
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

function collectSceneObjectsFlat(rawObjects) {
  const flat = [], objById = new Map();
  const visit = (list, pId) => {
    if (!Array.isArray(list)) return;
    for (const obj of list) {
      if (!obj || typeof obj !== 'object') continue;
      const parentId = obj.parent ?? pId, item = { obj, parentId };
      flat.push(item);
      if (obj.id != null) objById.set(String(obj.id), item);
      if (Array.isArray(obj.children) && obj.children.length) visit(obj.children, obj.id ?? pId);
    }
  };
  visit(rawObjects, null);
  return { flat, objById };
}

export function buildSceneBundleFromPkg(parsedPkg, workshopId, opts = {}) {
  if (!WORKSHOP_ID_RE.test(String(workshopId || ''))) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!parsedPkg?.ok || !Array.isArray(parsedPkg.entries)) return fail('INVALID_PARSED_PKG', 'Invalid parsed PKG');
  const maxTexDim = Math.min(MAX_TEX_PIXEL_DIM, posInt(opts.maxTexDim, MAX_TEX_PIXEL_DIM));
  const maxTotalRgba = Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(opts.maxTotalDecodeBytes, MAX_SCENE_DECODE_RGBA_BYTES));
  const entryMap = new Map();
  for (const e of parsedPkg.entries) { if (!AUDIO_EXT_RE.test(e.name)) entryMap.set(e.name.toLowerCase(), e); }
  const getJson = (rel) => {
    const hit = typeof rel === 'string' && rel ? entryMap.get(rel.replace(/\\/g, '/').toLowerCase()) : null;
    if (!hit) return null;
    try { return JSON.parse(hit.data.toString('utf8')); } catch { return null; }
  };
  const scene = getJson('scene.json');
  if (!scene || typeof scene !== 'object') return fail('MISSING_SCENE_JSON', 'scene.json not found');

  const orthoObj = scene.general?.orthogonalprojection || {};
  const ortho = { width: Math.max(1, parseNum(orthoObj.width, 1920)), height: Math.max(1, parseNum(orthoObj.height, 1080)) };
  const clearColor = parseVec(scene.general?.clearcolor, 3, [0, 0, 0]);
  const assets = new Map(), decodedCache = new Map(), unsupportedEffects = [];
  const stats = { totalObjects: 0, decodedTextures: 0, failedTextures: 0, skippedAudio: 0, decodedRgbaBytes: 0 };
  let totalRgba = 0, memErr = null;

  const resolveTexAsset = (texRef, decodeOpts = {}) => {
    if (memErr || typeof texRef !== 'string' || !texRef.trim()) return null;
    const norm = texRef.replace(/\\/g, '/').replace(/^\/+/, ''), withExt = norm.endsWith('.tex') ? norm : `${norm}.tex`;
    const hit = entryMap.get(withExt.toLowerCase()) || entryMap.get(`materials/${withExt}`.toLowerCase());
    if (!hit) return null;
    const key = hit.name.toLowerCase();
    if (decodedCache.has(key)) return decodedCache.get(key);
    const rem = maxTotalRgba - totalRgba;
    if (rem <= 0) { memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA limit ${maxTotalRgba}`); return null; }
    const res = decodeTexBuffer(hit.data, { maxTexDim, ...decodeOpts, maxRgbaBytes: rem });
    if (!res.ok) {
      if (res.code === 'SCENE_MEMORY_LIMIT_EXCEEDED') { memErr = res; return null; }
      stats.failedTextures += 1; decodedCache.set(key, null); return null;
    }
    const used = Number.isFinite(res.decodedRgbaBytes) ? res.decodedRgbaBytes : res.width * res.height * 4;
    if (totalRgba + used > maxTotalRgba) { memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${totalRgba + used} > ${maxTotalRgba}`); return null; }
    totalRgba += used; stats.decodedRgbaBytes = totalRgba;
    const assetName = makeFlatAssetName(hit.name, res.ext);
    assets.set(assetName, res.data); stats.decodedTextures += 1;
    const meta = {
      assetName, width: res.width, height: res.height, origWidth: res.origWidth, origHeight: res.origHeight,
      format: res.format, ext: res.ext, isEmbedded: res.isEmbedded,
      isMaskOrNormal: /(?:^|\/)(?:masks?|normal)|_(?:mask|normal)\b/i.test(hit.name) || res.format === 8 || res.format === 9,
    };
    decodedCache.set(key, meta);
    return meta;
  };

  const { flat, objById } = collectSceneObjectsFlat(scene.objects);
  stats.totalObjects = flat.length;
  const worldMemo = new Map();
  const resolveWorld = (item, trail = new Set()) => {
    if (worldMemo.has(item)) return worldMemo.get(item);
    const o = item.obj, pItem = item.parentId != null ? objById.get(String(item.parentId)) : null;
    const lVis = unwrapProp(o.visible, true) !== false;
    const lOrg = parseVec(o.origin, 3, pItem ? [0, 0, 0] : [ortho.width / 2, ortho.height / 2, 0]);
    const lScl = parseVec(o.scale, 3, [1, 1, 1]), lAng = parseVec(o.angles, 3, [0, 0, 0]);
    const lAlp = Math.max(0, Math.min(1, parseNum(o.alpha, 1))), lPar = parseVec(o.parallaxDepth, 2, [1, 1]);
    let w = { visible: lVis, origin: lOrg, scale: lScl, angles: lAng, alpha: lAlp, parallaxDepth: lPar };
    if (pItem && pItem !== item && !trail.has(pItem)) {
      trail.add(item); const p = resolveWorld(pItem, trail); trail.delete(item);
      const rad = Math.abs(p.angles[2]) > 6.3 ? (p.angles[2] * Math.PI) / 180 : p.angles[2], c = Math.cos(rad), s = Math.sin(rad);
      const sx = lOrg[0] * p.scale[0], sy = lOrg[1] * p.scale[1];
      w = {
        visible: p.visible && lVis,
        origin: [p.origin[0] + sx * c - sy * s, p.origin[1] + sx * s + sy * c, p.origin[2] + lOrg[2] * p.scale[2]],
        scale: [p.scale[0] * lScl[0], p.scale[1] * lScl[1], p.scale[2] * lScl[2]],
        angles: [p.angles[0] + lAng[0], p.angles[1] + lAng[1], p.angles[2] + lAng[2]],
        alpha: p.alpha * lAlp, parallaxDepth: o.parallaxDepth != null ? lPar : p.parallaxDepth,
      };
    }
    worldMemo.set(item, w);
    return w;
  };

  const layers = [], particles = [];
  for (const item of flat) {
    if (memErr) break;
    const obj = item.obj;
    if (obj.sound || AUDIO_EXT_RE.test(String(obj.name || ''))) { stats.skippedAudio += 1; continue; }
    const world = resolveWorld(item);
    if (!world.visible) continue;
    const { origin, scale, angles, parallaxDepth, alpha } = world;

    if (typeof obj.image === 'string' && obj.image) {
      const model = getJson(obj.image), mat = model?.material ? getJson(model.material) : (typeof obj.material === 'string' ? getJson(obj.material) : null);
      const passes = Array.isArray(mat?.passes) && mat.passes.length ? mat.passes : (Array.isArray(model?.passes) ? model.passes : []);
      const passEntries = [], seenPk = new Set();
      for (const ps of passes) {
        if (memErr) break;
        const blend = normalizeBlending(ps?.blending ?? obj.colorBlendMode);
        for (const tRef of Array.isArray(ps?.textures) ? ps.textures : []) {
          if (memErr) break;
          const tm = resolveTexAsset(tRef, opts.maxDim ? { maxDim: opts.maxDim } : {});
          if (tm && !seenPk.has(`${tm.assetName}:${blend}`)) { seenPk.add(`${tm.assetName}:${blend}`); passEntries.push({ texMeta: tm, blending: blend }); }
        }
      }
      if (!memErr && !passEntries.length && /\.tex$/i.test(obj.image)) {
        const direct = resolveTexAsset(obj.image, opts.maxDim ? { maxDim: opts.maxDim } : {});
        if (direct) passEntries.push({ texMeta: direct, blending: normalizeBlending(obj.colorBlendMode) });
      }
      if (memErr || !passEntries.length) continue;
      const effects = [];
      for (const eff of Array.isArray(obj.effects) ? obj.effects : []) {
        if (memErr) break;
        if (!eff || unwrapProp(eff.visible, true) === false) continue;
        const type = classifyEffectType(eff.file);
        if (!type) { if (eff.file && !unsupportedEffects.includes(eff.file)) unsupportedEffects.push(eff.file); continue; }
        let maskAsset = null, normalAsset = null;
        const effPasses = (Array.isArray(eff.passes) ? eff.passes : []).map((ep) => ({
          params: extractSafeParams(ep?.constantshadervalues), combos: extractSafeParams(ep?.combos),
          textures: (Array.isArray(ep?.textures) ? ep.textures : []).map((t, idx) => {
            if (!t || memErr) return null;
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
      if (memErr) break;
      for (let pi = 0; pi < passEntries.length; pi++) {
        const { texMeta, blending } = passEntries[pi];
        layers.push({
          id: pi === 0 ? (obj.id ?? null) : `${obj.id ?? obj.name ?? 'layer'}:p${pi}`,
          parent: item.parentId ?? null, name: String(obj.name || ''), asset: texMeta.assetName,
          width: texMeta.width, height: texMeta.height, origin,
          size: parseVec(obj.size, 2, [texMeta.origWidth, texMeta.origHeight]), scale, angles,
          alpha, blending, parallaxDepth, visible: true, isMaskOrNormal: texMeta.isMaskOrNormal, effects: pi === 0 ? effects : [],
        });
      }
    } else if (typeof obj.particle === 'string' && obj.particle) {
      const pJson = getJson(obj.particle);
      if (!pJson || typeof pJson !== 'object') continue;
      const pPasses = Array.isArray(pJson.material ? getJson(pJson.material)?.passes : null) ? getJson(pJson.material).passes : [];
      let pTex = null, pBlend = 'normal';
      for (const ps of pPasses) {
        if (memErr || pTex) break;
        for (const tRef of Array.isArray(ps?.textures) ? ps.textures : []) {
          const tm = resolveTexAsset(tRef, { maxDim: 512 });
          if (tm) { pTex = tm; pBlend = normalizeBlending(ps?.blending); break; }
        }
      }
      if (memErr) break;
      if (!pTex && pPasses[0]) pBlend = normalizeBlending(pPasses[0]?.blending);
      particles.push({
        id: obj.id ?? null, name: String(obj.name || ''), source: obj.particle, origin, scale, angles, parallaxDepth,
        maxCount: Math.min(2000, Math.max(1, parseNum(pJson.maxcount, 100))), startTime: parseNum(pJson.starttime, 0),
        renderer: { type: String(pJson.renderer?.[0]?.name || 'sprite'), textureAsset: pTex ? pTex.assetName : null, blending: pBlend },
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

  if (memErr) { assets.clear(); decodedCache.clear(); return memErr; }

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
  assertNotSymlinkSync(dir, 'cache dir'); assertNotSymlinkSync(resolved, 'cache file');
  const tmpPath = path.join(dir, `.${path.basename(resolved)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  let fd = null;
  try {
    fd = fs.openSync(tmpPath, 'wx', mode); fs.writeFileSync(fd, data); fs.closeSync(fd); fd = null;
    try { fs.renameSync(tmpPath, resolved); } catch (err) {
      if (process.platform === 'win32' && ['EBUSY', 'EPERM', 'EACCES', 'EEXIST'].includes(err?.code)) {
        assertNotSymlinkSync(resolved, 'cache file'); fs.copyFileSync(tmpPath, resolved); try { fs.unlinkSync(tmpPath); } catch {}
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
    else if (ent.isFile()) try { total += fs.lstatSync(p).size; } catch {}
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

function normalizeProtectedIdSet(ids) {
  const out = new Set();
  if (!ids) return out;
  for (const id of (ids instanceof Set || Array.isArray(ids) ? ids : [ids])) {
    const s = String(id || '').trim();
    if (WORKSHOP_ID_RE.test(s)) out.add(s);
  }
  return out;
}

export function enforceSceneCacheLru(cacheDir, maxCacheBytes = SCENE_CACHE_MAX_BYTES, protectedIds = null) {
  if (!cacheDir || !fs.existsSync(cacheDir)) return { ok: true, totalBytes: 0, evicted: [] };
  const dirStat = assertNotSymlinkSync(cacheDir, 'cache root');
  if (!dirStat || !dirStat.isDirectory()) return fail('INVALID_CACHE_DIR', 'Invalid cacheDir');
  const realRoot = canonicalRealpathSync(cacheDir), limit = posInt(maxCacheBytes, SCENE_CACHE_MAX_BYTES);
  const items = listCacheItemDirs(realRoot).sort((a, b) => a.mtimeMs - b.mtimeMs);
  let totalBytes = items.reduce((s, it) => s + it.bytes, 0);
  const evicted = [], pSet = normalizeProtectedIdSet(protectedIds);
  for (const it of items) {
    if (totalBytes <= limit) break;
    if (pSet.has(it.id)) continue;
    try { fs.rmSync(it.realItem, { recursive: true, force: true }); totalBytes = Math.max(0, totalBytes - it.bytes); evicted.push(it.id); } catch {}
  }
  return { ok: true, totalBytes, evicted };
}

export async function prepareSceneBundle({
  workshopId, itemDir, cacheDir, maxCacheBytes = SCENE_CACHE_MAX_BYTES, protectedIds = null,
  maxPkgBytes = MAX_PKG_BYTES, maxTexDim = MAX_TEX_PIXEL_DIM, maxTotalDecodeBytes = MAX_SCENE_DECODE_RGBA_BYTES,
} = {}) {
  const idStr = String(workshopId || '');
  if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!itemDir || !cacheDir) return fail('MISSING_ARGS', 'itemDir and cacheDir required');
  const pkgLimit = Math.min(MAX_PKG_BYTES, posInt(maxPkgBytes, MAX_PKG_BYTES)), pkgPath = path.join(itemDir, 'scene.pkg');
  let pkgStat;
  try { assertNotSymlinkSync(itemDir, 'item dir'); assertNotSymlinkSync(pkgPath, 'scene.pkg'); pkgStat = await fs.promises.stat(pkgPath); }
  catch (e) { return fail(e?.code === 'ENOENT' ? 'PKG_NOT_FOUND' : 'UNSAFE_PKG_PATH', e.message); }
  if (!pkgStat || !pkgStat.isFile()) return fail('PKG_NOT_FOUND', 'scene.pkg not found');
  if (pkgStat.size > pkgLimit) return fail('PKG_TOO_LARGE', `scene.pkg ${pkgStat.size} > ${pkgLimit}`);
  const itemCacheDir = path.join(cacheDir, idStr), bundlePath = path.join(itemCacheDir, 'scene-bundle.json');
  try {
    if (fs.existsSync(bundlePath) && !hasSymlinkSegment(cacheDir, bundlePath)) {
      const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
      const primary = bundle?.primaryImageAsset || null, primaryPath = primary ? path.join(itemCacheDir, primary) : null;
      const primaryOk = !primary || (SAFE_ASSET_RE.test(primary) && fs.existsSync(primaryPath) && !hasSymlinkSegment(itemCacheDir, primaryPath));
      if (bundle?.sourceMtimeMs === pkgStat.mtimeMs && bundle?.sourceSize === pkgStat.size && primaryOk) {
        const now = new Date(); try { fs.utimesSync(itemCacheDir, now, now); } catch {}
        return { ok: true, cached: true, bundlePath, itemCacheDir, bundle, primaryImageAsset: primary, primaryImagePath: primaryPath };
      }
    }
  } catch {}
  const parsed = parsePkgBuffer(await fs.promises.readFile(pkgPath), { maxBytes: pkgLimit });
  if (!parsed.ok) return parsed;
  const built = buildSceneBundleFromPkg(parsed, idStr, {
    sourceMtimeMs: pkgStat.mtimeMs,
    sourceSize: pkgStat.size,
    maxTexDim: Math.min(MAX_TEX_PIXEL_DIM, posInt(maxTexDim, MAX_TEX_PIXEL_DIM)),
    maxTotalDecodeBytes: Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(maxTotalDecodeBytes, MAX_SCENE_DECODE_RGBA_BYTES)),
  });
  if (!built.ok) return built;
  const existed = fs.existsSync(itemCacheDir);
  try {
    fs.mkdirSync(cacheDir, { recursive: true }); assertNotSymlinkSync(cacheDir, 'cache root');
    fs.mkdirSync(itemCacheDir, { recursive: true }); assertNotSymlinkSync(itemCacheDir, 'item cache dir');
    for (const [n, d] of built.assets.entries()) if (SAFE_ASSET_RE.test(n)) writeBufferAtomicSync(path.join(itemCacheDir, n), d);
    writeBufferAtomicSync(bundlePath, Buffer.from(JSON.stringify(built.bundle), 'utf8'));
  } catch (err) {
    if (!existed) try { fs.rmSync(itemCacheDir, { recursive: true, force: true }); } catch {}
    return fail('SCENE_CACHE_WRITE_FAILED', String(err?.message || err));
  }
  const now = new Date(); try { fs.utimesSync(itemCacheDir, now, now); } catch {}
  const pSet = normalizeProtectedIdSet(protectedIds); pSet.add(idStr);
  enforceSceneCacheLru(cacheDir, maxCacheBytes, pSet);
  const primaryImagePath = built.primaryImageAsset ? path.join(itemCacheDir, built.primaryImageAsset) : null;
  return { ok: true, cached: false, bundlePath, itemCacheDir, bundle: built.bundle, primaryImageAsset: built.primaryImageAsset, primaryImagePath };
}

export function resolveSceneCacheFile(cacheDir, workshopId, assetName) {
  const idStr = String(workshopId || ''), rawName = String(assetName || '');
  if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!SAFE_ASSET_RE.test(rawName) || rawName.startsWith('.') || rawName.includes('..')) return fail('INVALID_ASSET_NAME', 'Invalid assetName');
  const mappedName = rawName === 'bundle.json' ? 'scene-bundle.json' : rawName, ext = path.extname(mappedName).toLowerCase();
  if (!ALLOWED_EXTS.has(ext)) return fail('DISALLOWED_ASSET_EXT', `Disallowed ext: ${ext}`);
  try {
    const realRoot = canonicalRealpathSync(cacheDir), itemDir = path.join(realRoot, idStr);
    if (hasSymlinkSegment(realRoot, itemDir)) return fail('SYMLINK_REJECTED', 'Refusing symlink');
    const realItemDir = canonicalRealpathSync(itemDir);
    if (!isPathWithinRoot(realRoot, realItemDir, false)) return fail('PATH_ESCAPE', 'Item escapes root');
    const candidate = path.join(realItemDir, mappedName), st = fs.lstatSync(candidate);
    if (st.isSymbolicLink() || !st.isFile()) return fail('NOT_REGULAR_FILE', 'Not a file');
    const realFile = canonicalRealpathSync(candidate);
    if (!isPathWithinRoot(realItemDir, realFile, false)) return fail('PATH_ESCAPE', 'File escapes dir');
    return { ok: true, filePath: realFile, assetName: mappedName, mimeType: MIME_BY_EXT[ext] || 'application/octet-stream', size: st.size };
  } catch (e) { return fail(e?.code === 'ENOENT' ? 'NOT_FOUND' : 'RESOLVE_FAILED', e.message); }
}

export function clearSceneCache(cacheDir, workshopId = null) {
  if (!cacheDir || !fs.existsSync(cacheDir)) return { ok: true, removed: [], freedBytes: 0 };
  const rootStat = assertNotSymlinkSync(cacheDir, 'cache root');
  if (!rootStat || !rootStat.isDirectory()) return fail('INVALID_CACHE_DIR', 'Invalid cacheDir');
  const realRoot = canonicalRealpathSync(cacheDir);
  if (workshopId != null) {
    const idStr = String(workshopId);
    if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
    const target = path.join(realRoot, idStr);
    if (!fs.existsSync(target)) return { ok: true, removed: [], freedBytes: 0 };
    assertNotSymlinkSync(target, 'item cache dir');
    const realTarget = canonicalRealpathSync(target);
    if (!isPathWithinRoot(realRoot, realTarget, false)) return fail('PATH_ESCAPE', 'Target escapes root');
    const freedBytes = calcDirBytesSync(realTarget);
    fs.rmSync(realTarget, { recursive: true, force: true });
    return { ok: true, removed: [idStr], freedBytes };
  }
  const removed = []; let freedBytes = 0;
  for (const it of listCacheItemDirs(realRoot)) try { fs.rmSync(it.realItem, { recursive: true, force: true }); freedBytes += it.bytes; removed.push(it.id); } catch {}
  return { ok: true, removed, freedBytes };
}
