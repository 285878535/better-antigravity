// Obsidian Prism 纯 Node 零依赖 Steam Wallpaper Engine scene.pkg 解包与私有缓存器
import fs from 'node:fs';
import path from 'node:path';
import { assertNotSymlinkSync, canonicalRealpathSync, hasSymlinkSegment, isPathWithinRoot } from './fs-atomic.mjs';
import {
  MAX_PKG_STREAM_BYTES, MAX_TEX_PIXEL_DIM, MAX_TEX_DIM, MAX_SCENE_DECODE_RGBA_BYTES,
  parsePkgBuffer, openPkgIndex, decompressLz4Block, decodeTexBuffer,
} from './wallpaper-scene-tex.mjs';
import { parseMdlBuffer } from './wallpaper-scene-mdl.mjs';
import {
  AUDIO_EXT_RE, WORKSHOP_ID_RE, unwrapProp, parseNum, parseVec, normalizeBlending, parseColorBlendMode,
  detectVirtualModelKind, detectBuiltinTex, makeBuiltinTexMeta, makeFlatAssetName, extractSafeParams,
  classifyEffectType, isAudioVisualizerLayer, extractPropertyAnimations, extractTextLayerSpec,
  buildParticleRecord, resolveEffectFragSource, collectSceneObjectsFlat, buildWorldResolver,
  buildVirtualLayerRecord, buildImageLayerRecord, finalizeSceneBundle,
  writeBufferAtomicSync, calcDirBytesSync, listCacheItemDirs, normalizeProtectedIdSet,
} from './wallpaper-scene-util.mjs';

export { parsePkgBuffer, openPkgIndex, decompressLz4Block, decodeTexBuffer, parseMdlBuffer };
export const SCENE_CACHE_MAX_BYTES = 512 * 1024 * 1024;
export const SCENE_BUNDLE_SCHEMA_VERSION = 3;

const SAFE_ASSET_RE = /^[A-Za-z0-9._-]{1,128}$/;
const ALLOWED_EXTS = new Set(['.json', '.png', '.jpg', '.jpeg', '.mp4']);
const MIME_BY_EXT = Object.freeze({
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4',
});
const fail = (code, error) => ({ ok: false, code, error });
const posInt = (v, fb) => (Number.isFinite(v) && v > 0 ? v : fb);

function extractSceneGlobals(scene) {
  const orthoObj = scene.general?.orthogonalprojection || {};
  const ortho = { width: Math.max(1, parseNum(orthoObj.width, 1920)), height: Math.max(1, parseNum(orthoObj.height, 1080)) };
  const clearColor = parseVec(scene.general?.clearcolor, 3, [0, 0, 0]);
  const camera = scene.camera && typeof scene.camera === 'object'
    ? { eye: parseVec(scene.camera.eye, 3, [0, 0, 1]), center: parseVec(scene.camera.center, 3, [0, 0, 0]), up: parseVec(scene.camera.up, 3, [0, 1, 0]) }
    : { eye: [0, 0, 1], center: [0, 0, 0], up: [0, 1, 0] };
  const bloom = {
    enabled: Boolean(unwrapProp(scene.general?.bloom, false)),
    strength: parseNum(scene.general?.bloomstrength, 0),
    threshold: parseNum(scene.general?.bloomthreshold, 0.65),
  };
  return { ortho, clearColor, camera, bloom };
}

function makeStats() {
  return {
    totalObjects: 0, decodedTextures: 0, failedTextures: 0, skippedAudio: 0,
    skippedAudioVis: 0, decodedRgbaBytes: 0, videoCount: 0, spritesheetCount: 0,
    effectCount: 0, textLayerCount: 0, virtualLayerCount: 0,
    puppetMeshCount: 0, puppetFallbackCount: 0,
  };
}

function makeTexMeta(hitName, res, assetName) {
  return {
    assetName, builtinTex: null, isBuiltin: false,
    width: res.width, height: res.height, origWidth: res.origWidth, origHeight: res.origHeight,
    texWidth: res.texWidth, texHeight: res.texHeight, format: res.format, ext: res.ext,
    isEmbedded: res.isEmbedded, isVideo: Boolean(res.isVideo), texFlags: res.texFlags,
    spritesheet: res.spritesheet || null,
    isMaskOrNormal: /(?:^|\/)(?:masks?|normal)|_(?:mask|normal)\b/i.test(hitName) || res.format === 8 || res.format === 9,
  };
}

// 异步按需流式构建（供 prepareSceneBundle 走 openPkgIndex，支持 >256MB 超大包）
export async function buildSceneBundleFromPkgAsync(pkgSource, workshopId, opts = {}) {
  if (!WORKSHOP_ID_RE.test(String(workshopId || ''))) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!pkgSource?.ok || !Array.isArray(pkgSource.entries)) return fail('INVALID_PARSED_PKG', 'Invalid parsed PKG');

  const maxTexDim = Math.min(MAX_TEX_DIM, posInt(opts.maxTexDim, MAX_TEX_PIXEL_DIM));
  const maxTotalRgba = Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(opts.maxTotalDecodeBytes, MAX_SCENE_DECODE_RGBA_BYTES));
  const entryMap = new Map();
  for (const e of pkgSource.entries) if (!AUDIO_EXT_RE.test(e.name)) entryMap.set(e.name.toLowerCase(), e);

  const entryBufCache = new Map();
  const readEntryBuf = async (relOrEntry) => {
    const hit = typeof relOrEntry === 'string'
      ? entryMap.get(relOrEntry.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()) : relOrEntry;
    if (!hit) return null;
    if (hit.data) return hit.data;
    const key = hit.name.toLowerCase();
    if (entryBufCache.has(key)) return entryBufCache.get(key);
    const data = typeof pkgSource.readEntry === 'function' ? await pkgSource.readEntry(hit) : null;
    if (!Buffer.isBuffer(data)) return null;
    if (data.length <= 2 * 1024 * 1024) entryBufCache.set(key, data);
    return data;
  };
  const readText = async (rel) => { const b = await readEntryBuf(rel); return b ? b.toString('utf8') : null; };
  const getJson = async (rel) => {
    if (typeof rel !== 'string' || !rel) return null;
    const txt = await readText(rel);
    if (!txt) return null;
    try { return JSON.parse(txt); } catch { return null; }
  };

  const scene = await getJson('scene.json');
  if (!scene || typeof scene !== 'object') return fail('MISSING_SCENE_JSON', 'scene.json not found');
  const { ortho, clearColor, camera, bloom } = extractSceneGlobals(scene);
  const assets = new Map(), decodedCache = new Map(), unsupportedEffects = [], stats = makeStats();
  let totalRgba = 0, memErr = null, puppetFallback = false, fallbackReason = null;

  const resolveTexAsset = async (texRef, decodeOpts = {}) => {
    if (memErr || typeof texRef !== 'string' || !texRef.trim()) return null;
    const builtin = detectBuiltinTex(texRef);
    const norm = texRef.replace(/\\/g, '/').replace(/^\/+/, ''), withExt = norm.endsWith('.tex') ? norm : `${norm}.tex`;
    const hit = entryMap.get(withExt.toLowerCase()) || entryMap.get(`materials/${withExt}`.toLowerCase());
    if (!hit) return builtin ? makeBuiltinTexMeta(builtin) : null;
    const key = hit.name.toLowerCase();
    if (decodedCache.has(key)) return decodedCache.get(key);
    const rem = maxTotalRgba - totalRgba;
    if (rem <= 0) { memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA limit ${maxTotalRgba}`); return null; }
    const buf = await readEntryBuf(hit);
    if (!buf) { stats.failedTextures += 1; decodedCache.set(key, null); return null; }
    const res = decodeTexBuffer(buf, { maxTexDim, ...decodeOpts, maxRgbaBytes: rem });
    if (!res.ok) {
      if (res.code === 'SCENE_MEMORY_LIMIT_EXCEEDED') { memErr = res; return null; }
      stats.failedTextures += 1; decodedCache.set(key, null); return null;
    }
    const used = res.isVideo ? 0 : (Number.isFinite(res.decodedRgbaBytes) ? res.decodedRgbaBytes : res.width * res.height * 4);
    if (!res.isVideo && totalRgba + used > maxTotalRgba) {
      memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${totalRgba + used} > ${maxTotalRgba}`); return null;
    }
    totalRgba += used; stats.decodedRgbaBytes = totalRgba;
    const assetName = makeFlatAssetName(hit.name, res.ext);
    assets.set(assetName, res.data); stats.decodedTextures += 1;
    if (res.isVideo) stats.videoCount += 1;
    if (res.spritesheet) stats.spritesheetCount += 1;
    const meta = makeTexMeta(hit.name, res, assetName);
    decodedCache.set(key, meta);
    return meta;
  };

  const { flat, objById } = collectSceneObjectsFlat(scene.objects);
  stats.totalObjects = flat.length;
  const resolveWorld = buildWorldResolver(objById, ortho);
  const layers = [], particles = [], hiddenImageFallback = [];

  const extractEffects = async (rawEffects) => {
    const out = [];
    for (const eff of Array.isArray(rawEffects) ? rawEffects : []) {
      if (memErr) break;
      if (!eff || unwrapProp(eff.visible, true) === false) continue;
      const effJson = typeof eff.file === 'string' ? await getJson(eff.file) : null;
      const type = classifyEffectType(eff.file, eff.name);
      let fragSrc = '';
      if (!type) {
        fragSrc = await resolveEffectFragSource(eff, effJson, readText);
        if (!fragSrc) { if (eff.file && !unsupportedEffects.includes(eff.file)) unsupportedEffects.push(eff.file); continue; }
      }
      let maskAsset = null, normalAsset = null;
      const effPasses = [];
      for (const ep of Array.isArray(eff.passes) ? eff.passes : []) {
        if (memErr) break;
        const texList = [];
        for (let idx = 0; idx < (Array.isArray(ep?.textures) ? ep.textures.length : 0); idx++) {
          const t = ep.textures[idx];
          if (!t || memErr) { texList.push(null); continue; }
          const tm = await resolveTexAsset(t, { maxDim: 1024 });
          if (tm) {
            if (!normalAsset && (/normal|flow/i.test(t) || tm.format === 8)) normalAsset = tm.assetName;
            else if (!maskAsset && (/mask|opacity/i.test(t) || tm.format === 9 || idx === 1)) maskAsset = tm.assetName;
          }
          texList.push(tm ? tm.assetName : null);
        }
        effPasses.push({ params: extractSafeParams(ep?.constantshadervalues), combos: extractSafeParams(ep?.combos), textures: texList });
      }
      stats.effectCount += 1;
      out.push({ type: type || 'custom_shader', file: String(eff.file || ''), name: String(eff.name || ''), maskAsset, normalAsset, passes: effPasses, ...(fragSrc ? { fragSrc } : {}) });
    }
    return out;
  };

  const processImageItem = async (item, world) => {
    const obj = item.obj, virtualKind = detectVirtualModelKind(obj.image);
    const isDirectMdl = /\.mdl$/i.test(obj.image);
    const model = isDirectMdl ? null : await getJson(obj.image);
    if (isAudioVisualizerLayer(obj, virtualKind || 'image', obj.effects)) { stats.skippedAudioVis += 1; return; }

    // 骨骼模型（.mdl）Bind Pose 网格提取 + 零散架硬门禁
    const puppetRef = (typeof model?.puppet === 'string' && model.puppet.trim()) ? model.puppet.trim() : (isDirectMdl ? obj.image.trim() : '');
    let mesh = null, mdlMatPath = '';
    if (puppetRef) {
      const normP = puppetRef.replace(/\\/g, '/').replace(/^\/+/, '');
      const mdlBuf = (await readEntryBuf(normP)) || (await readEntryBuf(`models/${normP}`));
      const mdlRes = mdlBuf ? parseMdlBuffer(mdlBuf) : fail('MDL_NOT_FOUND', `Missing MDL: ${puppetRef}`);
      if (!mdlRes.ok) {
        stats.puppetFallbackCount += 1;
        puppetFallback = true;
        if (!fallbackReason) fallbackReason = mdlRes.code || 'MDL_PARSE_FAILED';
        return;
      }
      stats.puppetMeshCount += 1;
      mesh = { vc: mdlRes.vertexCount, ic: mdlRes.indexCount, vb64: mdlRes.vb64, ib64: mdlRes.ib64 };
      mdlMatPath = mdlRes.materialPath || '';
    }

    const mat = model?.material
      ? await getJson(model.material)
      : (typeof obj.material === 'string' ? await getJson(obj.material) : (mdlMatPath ? await getJson(mdlMatPath) : null));
    const passes = Array.isArray(mat?.passes) && mat.passes.length ? mat.passes : (Array.isArray(model?.passes) ? model.passes : []);
    const passEntries = [], seenPk = new Set();
    for (const ps of passes) {
      if (memErr) break;
      const blend = normalizeBlending(ps?.blending ?? obj.colorBlendMode);
      const colorBlendMode = parseColorBlendMode(obj.colorBlendMode, ps?.blending, ps?.combos?.BLENDMODE);
      let primaryTm = null, passNormal = null, passMask = null;
      const extraAssets = [];
      for (const tRef of Array.isArray(ps?.textures) ? ps.textures : []) {
        if (memErr || !tRef) continue;
        const tm = await resolveTexAsset(tRef, opts.maxDim ? { maxDim: opts.maxDim } : {});
        if (!tm) continue;
        if (!primaryTm) primaryTm = tm;
        else {
          extraAssets.push(tm.assetName);
          if (!passNormal && (/normal|flow/i.test(tRef) || tm.format === 8)) passNormal = tm.assetName;
          else if (!passMask && (/mask|opacity/i.test(tRef) || tm.format === 9)) passMask = tm.assetName;
        }
      }
      if (primaryTm && !seenPk.has(`${primaryTm.assetName}:${blend}:${colorBlendMode}`)) {
        seenPk.add(`${primaryTm.assetName}:${blend}:${colorBlendMode}`);
        passEntries.push({ texMeta: primaryTm, blending: blend, colorBlendMode, extraAssets, normalAsset: passNormal, maskAsset: passMask });
      }
    }
    if (!memErr && !passEntries.length && /\.tex$/i.test(obj.image)) {
      const direct = await resolveTexAsset(obj.image, opts.maxDim ? { maxDim: opts.maxDim } : {});
      if (direct) passEntries.push({ texMeta: direct, blending: normalizeBlending(obj.colorBlendMode), colorBlendMode: parseColorBlendMode(obj.colorBlendMode, null, null), extraAssets: [], normalAsset: null, maskAsset: null });
    }
    const effects = await extractEffects(obj.effects);
    if (memErr) return;
    const alignment = String(unwrapProp(obj.alignment, 'center') || 'center').toLowerCase();
    const color = parseVec(obj.color, 3, [1, 1, 1]), autosize = Boolean(model?.autosize || unwrapProp(obj.autosize, false));
    const animations = extractPropertyAnimations(obj);
    if (!passEntries.length && virtualKind) {
      stats.virtualLayerCount += 1;
      layers.push(buildVirtualLayerRecord(obj, item, world, virtualKind, ortho, alignment, color, effects, animations, autosize));
      return;
    }
    for (let pi = 0; pi < passEntries.length; pi++) {
      layers.push(buildImageLayerRecord(obj, item, world, pi, passEntries[pi], virtualKind, alignment, color, effects, animations, autosize, mesh));
    }
  };

  for (const item of flat) {
    if (memErr) break;
    const obj = item.obj;
    if (obj.sound || AUDIO_EXT_RE.test(String(obj.name || ''))) { stats.skippedAudio += 1; continue; }
    const world = resolveWorld(item);
    if (!world.visible) {
      if (typeof obj.image === 'string' && obj.image && !detectVirtualModelKind(obj.image)) hiddenImageFallback.push({ item, world });
      continue;
    }
    if (typeof obj.image === 'string' && obj.image) await processImageItem(item, world);
    else if (typeof obj.particle === 'string' && obj.particle) {
      const pJson = await getJson(obj.particle);
      if (!pJson || typeof pJson !== 'object') continue;
      const pMat = pJson.material ? await getJson(pJson.material) : null;
      const pPasses = Array.isArray(pMat?.passes) ? pMat.passes : [];
      let pTex = null, pBlend = 'normal';
      for (const ps of pPasses) {
        if (memErr || pTex) break;
        for (const tRef of Array.isArray(ps?.textures) ? ps.textures : []) {
          const tm = await resolveTexAsset(tRef, { maxDim: 512 });
          if (tm) { pTex = tm; pBlend = normalizeBlending(ps?.blending); break; }
        }
      }
      if (memErr) break;
      if (!pTex && pPasses[0]) pBlend = normalizeBlending(pPasses[0]?.blending);
      particles.push(buildParticleRecord(obj, pJson, world, pTex, pBlend));
    } else if (obj.text !== undefined) {
      const txtLayer = extractTextLayerSpec(obj, world, item);
      if (txtLayer) { stats.textLayerCount += 1; layers.push(txtLayer); }
    }
  }

  // 多时段/脚本控显隐兜底：可见图像为空时激活首张有效图像/视频防黑屏（骨骼降级时不强拉隐藏层）
  if (!memErr && !puppetFallback && !layers.some((l) => l.asset && !l.builtinTex) && hiddenImageFallback.length) {
    for (const cand of hiddenImageFallback) {
      if (memErr) break;
      await processImageItem(cand.item, { ...cand.world, visible: true });
      if (layers.some((l) => l.asset && !l.builtinTex)) break;
    }
  }

  if (memErr) { assets.clear(); decodedCache.clear(); return memErr; }
  return finalizeSceneBundle({
    schemaVersion: SCENE_BUNDLE_SCHEMA_VERSION, workshopId, pkgVersion: pkgSource.version, opts,
    ortho, clearColor, camera, bloom, layers, particles, unsupportedEffects, stats, assets, decodedCache,
    puppetFallback, fallbackReason,
  });
}

// 同步构建（保留兼容单测与内存小包调用）
export function buildSceneBundleFromPkg(parsedPkg, workshopId, opts = {}) {
  if (!WORKSHOP_ID_RE.test(String(workshopId || ''))) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!parsedPkg?.ok || !Array.isArray(parsedPkg.entries)) return fail('INVALID_PARSED_PKG', 'Invalid parsed PKG');

  const maxTexDim = Math.min(MAX_TEX_DIM, posInt(opts.maxTexDim, MAX_TEX_PIXEL_DIM));
  const maxTotalRgba = Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(opts.maxTotalDecodeBytes, MAX_SCENE_DECODE_RGBA_BYTES));
  const entryMap = new Map();
  for (const e of parsedPkg.entries) if (!AUDIO_EXT_RE.test(e.name)) entryMap.set(e.name.toLowerCase(), e);
  const getJson = (rel) => {
    const hit = typeof rel === 'string' && rel ? entryMap.get(rel.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()) : null;
    if (!hit?.data) return null;
    try { return JSON.parse(hit.data.toString('utf8')); } catch { return null; }
  };
  const scene = getJson('scene.json');
  if (!scene || typeof scene !== 'object') return fail('MISSING_SCENE_JSON', 'scene.json not found');
  const { ortho, clearColor, camera, bloom } = extractSceneGlobals(scene);
  const assets = new Map(), decodedCache = new Map(), unsupportedEffects = [], stats = makeStats();
  let totalRgba = 0, memErr = null, puppetFallback = false, fallbackReason = null;
  const getBuf = (rel) => {
    const hit = typeof rel === 'string' && rel ? entryMap.get(rel.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()) : null;
    return hit?.data || null;
  };

  const resolveTexAsset = (texRef, decodeOpts = {}) => {
    if (memErr || typeof texRef !== 'string' || !texRef.trim()) return null;
    const builtin = detectBuiltinTex(texRef);
    const norm = texRef.replace(/\\/g, '/').replace(/^\/+/, ''), withExt = norm.endsWith('.tex') ? norm : `${norm}.tex`;
    const hit = entryMap.get(withExt.toLowerCase()) || entryMap.get(`materials/${withExt}`.toLowerCase());
    if (!hit) return builtin ? makeBuiltinTexMeta(builtin) : null;
    const key = hit.name.toLowerCase();
    if (decodedCache.has(key)) return decodedCache.get(key);
    const rem = maxTotalRgba - totalRgba;
    if (rem <= 0) { memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA limit ${maxTotalRgba}`); return null; }
    const res = decodeTexBuffer(hit.data, { maxTexDim, ...decodeOpts, maxRgbaBytes: rem });
    if (!res.ok) {
      if (res.code === 'SCENE_MEMORY_LIMIT_EXCEEDED') { memErr = res; return null; }
      stats.failedTextures += 1; decodedCache.set(key, null); return null;
    }
    const used = res.isVideo ? 0 : (Number.isFinite(res.decodedRgbaBytes) ? res.decodedRgbaBytes : res.width * res.height * 4);
    if (!res.isVideo && totalRgba + used > maxTotalRgba) {
      memErr = fail('SCENE_MEMORY_LIMIT_EXCEEDED', `RGBA ${totalRgba + used} > ${maxTotalRgba}`); return null;
    }
    totalRgba += used; stats.decodedRgbaBytes = totalRgba;
    const assetName = makeFlatAssetName(hit.name, res.ext);
    assets.set(assetName, res.data); stats.decodedTextures += 1;
    if (res.isVideo) stats.videoCount += 1;
    if (res.spritesheet) stats.spritesheetCount += 1;
    const meta = makeTexMeta(hit.name, res, assetName);
    decodedCache.set(key, meta);
    return meta;
  };

  const { flat, objById } = collectSceneObjectsFlat(scene.objects);
  stats.totalObjects = flat.length;
  const resolveWorld = buildWorldResolver(objById, ortho);
  const layers = [], particles = [];

  for (const item of flat) {
    if (memErr) break;
    const obj = item.obj;
    if (obj.sound || AUDIO_EXT_RE.test(String(obj.name || ''))) { stats.skippedAudio += 1; continue; }
    const world = resolveWorld(item);
    if (!world.visible) continue;

    if (typeof obj.image === 'string' && obj.image) {
      const virtualKind = detectVirtualModelKind(obj.image), isDirectMdl = /\.mdl$/i.test(obj.image);
      const model = isDirectMdl ? null : getJson(obj.image);
      if (isAudioVisualizerLayer(obj, virtualKind || 'image', obj.effects)) { stats.skippedAudioVis += 1; continue; }

      const puppetRef = (typeof model?.puppet === 'string' && model.puppet.trim()) ? model.puppet.trim() : (isDirectMdl ? obj.image.trim() : '');
      let mesh = null, mdlMatPath = '';
      if (puppetRef) {
        const normP = puppetRef.replace(/\\/g, '/').replace(/^\/+/, '');
        const mdlBuf = getBuf(normP) || getBuf(`models/${normP}`);
        const mdlRes = mdlBuf ? parseMdlBuffer(mdlBuf) : fail('MDL_NOT_FOUND', `Missing MDL: ${puppetRef}`);
        if (!mdlRes.ok) {
          stats.puppetFallbackCount += 1;
          puppetFallback = true;
          if (!fallbackReason) fallbackReason = mdlRes.code || 'MDL_PARSE_FAILED';
          continue;
        }
        stats.puppetMeshCount += 1;
        mesh = { vc: mdlRes.vertexCount, ic: mdlRes.indexCount, vb64: mdlRes.vb64, ib64: mdlRes.ib64 };
        mdlMatPath = mdlRes.materialPath || '';
      }

      const mat = model?.material
        ? getJson(model.material)
        : (typeof obj.material === 'string' ? getJson(obj.material) : (mdlMatPath ? getJson(mdlMatPath) : null));
      const passes = Array.isArray(mat?.passes) && mat.passes.length ? mat.passes : (Array.isArray(model?.passes) ? model.passes : []);
      const passEntries = [], seenPk = new Set();
      for (const ps of passes) {
        if (memErr) break;
        const blend = normalizeBlending(ps?.blending ?? obj.colorBlendMode);
        const colorBlendMode = parseColorBlendMode(obj.colorBlendMode, ps?.blending, ps?.combos?.BLENDMODE);
        let primaryTm = null, passNormal = null, passMask = null;
        const extraAssets = [];
        for (const tRef of Array.isArray(ps?.textures) ? ps.textures : []) {
          if (memErr || !tRef) continue;
          const tm = resolveTexAsset(tRef, opts.maxDim ? { maxDim: opts.maxDim } : {});
          if (!tm) continue;
          if (!primaryTm) primaryTm = tm;
          else {
            extraAssets.push(tm.assetName);
            if (!passNormal && (/normal|flow/i.test(tRef) || tm.format === 8)) passNormal = tm.assetName;
            else if (!passMask && (/mask|opacity/i.test(tRef) || tm.format === 9)) passMask = tm.assetName;
          }
        }
        if (primaryTm && !seenPk.has(`${primaryTm.assetName}:${blend}:${colorBlendMode}`)) {
          seenPk.add(`${primaryTm.assetName}:${blend}:${colorBlendMode}`);
          passEntries.push({ texMeta: primaryTm, blending: blend, colorBlendMode, extraAssets, normalAsset: passNormal, maskAsset: passMask });
        }
      }
      if (!memErr && !passEntries.length && /\.tex$/i.test(obj.image)) {
        const direct = resolveTexAsset(obj.image, opts.maxDim ? { maxDim: opts.maxDim } : {});
        if (direct) passEntries.push({ texMeta: direct, blending: normalizeBlending(obj.colorBlendMode), colorBlendMode: parseColorBlendMode(obj.colorBlendMode, null, null), extraAssets: [], normalAsset: null, maskAsset: null });
      }
      const effects = [];
      for (const eff of Array.isArray(obj.effects) ? obj.effects : []) {
        if (memErr) break;
        if (!eff || unwrapProp(eff.visible, true) === false) continue;
        const type = classifyEffectType(eff.file, eff.name);
        if (!type) { if (eff.file && !unsupportedEffects.includes(eff.file)) unsupportedEffects.push(eff.file); continue; }
        let maskAsset = null, normalAsset = null;
        const effPasses = (Array.isArray(eff.passes) ? eff.passes : []).map((ep) => ({
          params: extractSafeParams(ep?.constantshadervalues), combos: extractSafeParams(ep?.combos),
          textures: (Array.isArray(ep?.textures) ? ep.textures : []).map((t, idx) => {
            if (!t || memErr) return null;
            const tm = resolveTexAsset(t, { maxDim: 1024 });
            if (tm) {
              if (!normalAsset && (/normal|flow/i.test(t) || tm.format === 8)) normalAsset = tm.assetName;
              else if (!maskAsset && (/mask|opacity/i.test(t) || tm.format === 9 || idx === 1)) maskAsset = tm.assetName;
            }
            return tm ? tm.assetName : null;
          }),
        }));
        stats.effectCount += 1;
        effects.push({ type, file: String(eff.file || ''), name: String(eff.name || ''), maskAsset, normalAsset, passes: effPasses });
      }
      if (memErr) break;
      const alignment = String(unwrapProp(obj.alignment, 'center') || 'center').toLowerCase();
      const color = parseVec(obj.color, 3, [1, 1, 1]), autosize = Boolean(model?.autosize || unwrapProp(obj.autosize, false));
      const animations = extractPropertyAnimations(obj);
      if (!passEntries.length && virtualKind) {
        stats.virtualLayerCount += 1;
        layers.push(buildVirtualLayerRecord(obj, item, world, virtualKind, ortho, alignment, color, effects, animations, autosize));
        continue;
      }
      for (let pi = 0; pi < passEntries.length; pi++) {
        layers.push(buildImageLayerRecord(obj, item, world, pi, passEntries[pi], virtualKind, alignment, color, effects, animations, autosize, mesh));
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
      particles.push(buildParticleRecord(obj, pJson, world, pTex, pBlend));
    } else if (obj.text !== undefined) {
      const txtLayer = extractTextLayerSpec(obj, world, item);
      if (txtLayer) { stats.textLayerCount += 1; layers.push(txtLayer); }
    }
  }

  if (memErr) { assets.clear(); decodedCache.clear(); return memErr; }
  return finalizeSceneBundle({
    schemaVersion: SCENE_BUNDLE_SCHEMA_VERSION, workshopId, pkgVersion: parsedPkg.version, opts,
    ortho, clearColor, camera, bloom, layers, particles, unsupportedEffects, stats, assets, decodedCache,
    puppetFallback, fallbackReason,
  });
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
  maxPkgBytes = MAX_PKG_STREAM_BYTES, maxTexDim = MAX_TEX_PIXEL_DIM, maxTotalDecodeBytes = MAX_SCENE_DECODE_RGBA_BYTES,
} = {}) {
  const idStr = String(workshopId || '');
  if (!WORKSHOP_ID_RE.test(idStr)) return fail('INVALID_WORKSHOP_ID', 'Invalid workshopId');
  if (!itemDir || !cacheDir) return fail('MISSING_ARGS', 'itemDir and cacheDir required');
  const pkgLimit = Math.min(MAX_PKG_STREAM_BYTES, posInt(maxPkgBytes, MAX_PKG_STREAM_BYTES));
  const pkgPath = path.join(itemDir, 'scene.pkg');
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
      if (bundle?.schemaVersion === SCENE_BUNDLE_SCHEMA_VERSION && bundle?.sourceMtimeMs === pkgStat.mtimeMs && bundle?.sourceSize === pkgStat.size && primaryOk) {
        const now = new Date(); try { fs.utimesSync(itemCacheDir, now, now); } catch {}
        return { ok: true, cached: true, bundlePath, itemCacheDir, bundle, primaryImageAsset: primary, primaryImagePath: primaryPath };
      }
    }
  } catch {}

  const pkgIndex = await openPkgIndex(pkgPath, { maxBytes: pkgLimit });
  if (!pkgIndex.ok) return pkgIndex;
  let built;
  try {
    built = await buildSceneBundleFromPkgAsync(pkgIndex, idStr, {
      sourceMtimeMs: pkgStat.mtimeMs, sourceSize: pkgStat.size,
      maxTexDim: Math.min(MAX_TEX_DIM, posInt(maxTexDim, MAX_TEX_PIXEL_DIM)),
      maxTotalDecodeBytes: Math.min(MAX_SCENE_DECODE_RGBA_BYTES, posInt(maxTotalDecodeBytes, MAX_SCENE_DECODE_RGBA_BYTES)),
    });
  } finally { await pkgIndex.close(); }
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
