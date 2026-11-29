// Obsidian Prism Steam Scene 声明式解析辅助与缓存工具（虚拟模型/特效分类/音频黑方片/关键帧/静态文本/Shader只读提取/原子缓存）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { assertNotSymlinkSync, canonicalRealpathSync, isPathWithinRoot } from './fs-atomic.mjs';

export const AUDIO_EXT_RE = /\.(?:mp3|wav|ogg|flac)$/i;
export const MAX_SHADER_SRC_BYTES = 12288;
export const WORKSHOP_ID_RE = /^\d{1,20}$/;

const VIRTUAL_MODEL_KINDS = Object.freeze({
  'models/util/fullscreenlayer.json': 'fullscreen',
  'models/util/composelayer.json': 'compose',
  'models/util/solidlayer.json': 'solid',
  'models/util/projectlayer.json': 'compose',
});

const BUILTIN_TEX_MAP = Object.freeze({
  'util/white': 'white', 'materials/util/white': 'white',
  'util/black': 'black', 'materials/util/black': 'black',
  'util/noise': 'noise', 'materials/util/noise': 'noise',
  'effects/waterripplenormal': 'waterripplenormal', 'materials/effects/waterripplenormal': 'waterripplenormal',
  'effects/waterflowphase': 'waterflowphase', 'materials/effects/waterflowphase': 'waterflowphase',
});

const AUDIO_VIS_RE = /(?:audio_?bars|audio_?spectrum|audio_?visualiz|mediaintegration|vu_?meter|equalizer|sound_?bar)/i;

// 解包动态属性对象并严格丢弃 script / scriptproperties
export const unwrapProp = (v, fb = undefined) => (
  v == null ? fb : (typeof v === 'object' && !Array.isArray(v) && Object.prototype.hasOwnProperty.call(v, 'value') ? (v.value ?? fb) : v)
);

export const parseNum = (v, fb) => { const n = Number(unwrapProp(v)); return Number.isFinite(n) ? n : fb; };

export function parseVec(val, len, fb) {
  const v = unwrapProp(val);
  if (Array.isArray(v)) { const ns = v.slice(0, len).map(Number); return ns.length === len && ns.every(Number.isFinite) ? ns : fb; }
  if (typeof v === 'string') { const ns = v.trim().split(/\s+/).slice(0, len).map(Number); return ns.length === len && ns.every(Number.isFinite) ? ns : fb; }
  return typeof v === 'number' && Number.isFinite(v) ? Array(len).fill(v) : fb;
}

export const normalizeBlending = (raw) => {
  const u = unwrapProp(raw);
  if (typeof u === 'number' && Number.isFinite(u)) {
    const n = Math.round(u);
    if (n === 9 || n === 31) return 'additive';
    if (n === 7) return 'screen';
    if (n === 2) return 'multiply';
    return 'normal';
  }
  const s = String(u || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (s === 'additive' || s === 'add' || s === 'lighter' || s === 'linear_dodge' || s === 'lineardodge' || s === 'glow') return 'additive';
  return (s === 'screen' || s === 'lighten') ? 'screen' : ((s === 'multiply' || s === 'mul' || s === 'darken') ? 'multiply' : 'normal');
};

export function parseColorBlendMode(raw, matBlend, comboBlend) {
  const c = parseNum(comboBlend, NaN);
  if (Number.isFinite(c) && c >= 0 && c <= 32) return Math.round(c);
  const n = parseNum(raw, NaN);
  if (Number.isFinite(n) && n >= 0 && n <= 32) return Math.round(n);
  const nb = normalizeBlending(matBlend);
  return nb === 'additive' ? 9 : (nb === 'screen' ? 7 : (nb === 'multiply' ? 2 : 0));
}

export function detectVirtualModelKind(relPath) {
  if (typeof relPath !== 'string' || !relPath) return null;
  return VIRTUAL_MODEL_KINDS[relPath.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase()] || null;
}

export function detectBuiltinTex(texRef) {
  if (typeof texRef !== 'string' || !texRef.trim()) return null;
  return BUILTIN_TEX_MAP[texRef.replace(/\\/g, '/').replace(/^\/+/, '').replace(/\.tex$/i, '').toLowerCase()] || null;
}

export function makeBuiltinTexMeta(builtin) {
  return {
    assetName: `__builtin:${builtin}`, builtinTex: builtin, isBuiltin: true,
    width: 256, height: 256, origWidth: 256, origHeight: 256, texWidth: 256, texHeight: 256,
    format: 0, ext: '.png', isEmbedded: false, isVideo: false,
    texFlags: { raw: 0, noInterpolation: false, clampUVs: false, isGif: false, isVideoMp4: false },
    spritesheet: null, isMaskOrNormal: false,
  };
}

export function makeFlatAssetName(texPath, ext) {
  const base = path.posix.basename(texPath, path.posix.extname(texPath))
    .replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '').slice(0, 48) || 'tex';
  return `tex_${base}_${crypto.createHash('sha1').update(texPath.toLowerCase()).digest('hex').slice(0, 8)}${ext}`;
}

export function extractSafeParams(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const u = unwrapProp(v);
    if ((typeof u === 'number' && Number.isFinite(u)) || typeof u === 'boolean' || (typeof u === 'string' && u.length <= 128)) out[k] = u;
    else if (Array.isArray(u) && u.length <= 4 && u.every((x) => typeof x === 'number' && Number.isFinite(x))) out[k] = u.slice();
  }
  return out;
}

const EFFECT_CLASSIFIERS = [
  ['waterwaves', /(?:^|\/|_)waterwaves(?:\/|_|$)/], ['waterripple', /(?:^|\/|_)waterripple(?:\/|_|$)/],
  ['waterflow', /(?:^|\/|_)waterflow(?:\/|_|$)/], ['foliagesway', /(?:^|\/|_)(?:foliagesway|auto_sway|foliage_?sway)(?:\/|_|$)/],
  ['foliage', /(?:^|\/|_)foliage(?:\/|_|$)/], ['sway', /(?:^|\/|_)(?:sway|swing)(?:\/|_|$)/],
  ['shake', /(?:^|\/|_)shake(?:\/|_|$)/], ['scroll', /(?:^|\/|_)scroll(?:\/|_|$)/],
  ['opacity', /(?:^|\/|_)(?:opacity|alpha_overwrite)(?:\/|_|$)/], ['rounded_mask', /(?:^|\/|_)rounded_?mask(?:\/|_|$)/],
  ['blurprecise', /(?:^|\/|_)blurprecise(?:\/|_|$)/], ['blur', /(?:^|\/|_)blur(?:\/|_|$)/],
  ['color_grading', /(?:^|\/|_)(?:color_?grading|hue_?shift)(?:\/|_|$)/], ['tint', /(?:^|\/|_)tint(?:\/|_|$)/],
  ['blendgradient', /(?:^|\/|_)blendgradient(?:\/|_|$)/], ['blend', /(?:^|\/|_)blend(?:\/|_|$)/],
  ['godrays', /(?:^|\/|_)(?:godrays|lightshafts|shine)(?:\/|_|$)/], ['pulse', /(?:^|\/|_)pulse(?:\/|_|$)/],
  ['depthparallax', /(?:^|\/|_)depthparallax(?:\/|_|$)/], ['time_switching', /(?:^|\/|_)time_?switching(?:\/|_|$)/],
  ['vhs', /(?:^|\/|_)vhs(?:\/|_|$)/], ['iris', /(?:^|\/|_)iris(?:\/|_|$)/], ['visible_area', /(?:^|\/|_)visible_?area(?:\/|_|$)/],
];

export function classifyEffectType(fp, name = '') {
  const s = `${String(fp || '')} ${String(name || '')}`.toLowerCase();
  for (const [kind, re] of EFFECT_CLASSIFIERS) if (re.test(s)) return kind;
  return null;
}

export function isAudioVisualizerLayer(obj, layerKind, effectsList) {
  const name = String(obj?.name || '');
  const effFiles = (Array.isArray(effectsList) ? effectsList : []).map((e) => String(e?.file || e?.name || '')).join(' ');
  const matRef = String(obj?.material || obj?.image || '');
  if (!AUDIO_VIS_RE.test(`${name} ${effFiles} ${matRef}`)) return false;
  return layerKind === 'solid' || AUDIO_VIS_RE.test(effFiles);
}

// 仅提取纯数值关键帧曲线，严格丢弃 script / scriptproperties
export function extractPropertyAnimations(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const anims = {};
  let count = 0;
  for (const prop of ['origin', 'scale', 'angles', 'alpha', 'color']) {
    const raw = obj[prop];
    if (!raw || typeof raw !== 'object' || !raw.animation || typeof raw.animation !== 'object') continue;
    const anim = raw.animation, opt = anim.options && typeof anim.options === 'object' ? anim.options : {};
    const fps = Math.max(1, Math.min(120, parseNum(opt.fps, 30)));
    const length = Math.max(1, parseNum(opt.length, 60));
    const mode = ['loop', 'mirror', 'single'].includes(String(opt.mode || '').toLowerCase()) ? String(opt.mode).toLowerCase() : 'loop';
    const channels = {};
    let chCount = 0;
    for (const chKey of ['c0', 'c1', 'c2', 'c3']) {
      if (!Array.isArray(anim[chKey]) || !anim[chKey].length) continue;
      const keys = [];
      for (const kf of anim[chKey].slice(0, 256)) {
        const f = Number(kf?.frame), v = Number(kf?.value);
        if (Number.isFinite(f) && Number.isFinite(v)) keys.push({ f, v });
      }
      if (keys.length) { keys.sort((a, b) => a.f - b.f); channels[chKey] = keys; chCount++; }
    }
    if (chCount > 0) { anims[prop] = { fps, length, mode, channels }; count++; }
  }
  return count > 0 ? anims : null;
}

export function extractTextLayerSpec(obj, world, item) {
  if (!obj || obj.text === undefined) return null;
  const rawText = unwrapProp(obj.text, '');
  if (typeof rawText !== 'string') return null;
  const text = rawText.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').slice(0, 512);
  if (!text.trim()) return null;
  const pointsize = Math.max(6, Math.min(256, parseNum(obj.pointsize, 32)));
  const size = parseVec(obj.size, 2, [Math.max(128, Math.round(text.length * pointsize * 0.72)), Math.max(48, Math.round(pointsize * 1.8))]);
  return {
    id: obj.id ?? null, parent: item.parentId ?? null, name: String(obj.name || ''), layerKind: 'text',
    asset: '', text, font: String(unwrapProp(obj.font, '') || 'sans-serif').slice(0, 96), pointsize,
    horizontalAlign: String(unwrapProp(obj.horizontalalign, 'center') || 'center').toLowerCase(),
    verticalAlign: String(unwrapProp(obj.verticalalign, 'center') || 'center').toLowerCase(),
    opaqueBackground: Boolean(unwrapProp(obj.opaquebackground, false)),
    backgroundColor: parseVec(obj.backgroundcolor, 3, [0, 0, 0]),
    color: parseVec(obj.color, 3, [1, 1, 1]),
    alignment: String(unwrapProp(obj.alignment ?? obj.anchor, 'center') || 'center').toLowerCase(),
    origin: world.origin, size, scale: world.scale, angles: world.angles, alpha: world.alpha,
    blending: normalizeBlending(obj.colorBlendMode),
    colorBlendMode: parseColorBlendMode(obj.colorBlendMode, null, null),
    parallaxDepth: world.parallaxDepth, visible: true, isMaskOrNormal: false, effects: [],
  };
}

export function buildParticleRecord(obj, pJson, world, pTex, pBlend) {
  const rend0 = Array.isArray(pJson.renderer) ? pJson.renderer[0] : null;
  return {
    id: obj.id ?? null, name: String(obj.name || ''), source: obj.particle,
    origin: world.origin, scale: world.scale, angles: world.angles, parallaxDepth: world.parallaxDepth,
    maxCount: Math.min(2000, Math.max(1, parseNum(pJson.maxcount, 100))), startTime: parseNum(pJson.starttime, 0),
    renderer: {
      type: String(rend0?.name || 'sprite'), length: parseNum(rend0?.length, 0.2),
      maxLength: parseNum(rend0?.maxlength, 8), subdivision: parseNum(rend0?.subdivision, 2),
      textureAsset: pTex ? pTex.assetName : null, texWidth: pTex?.texWidth || pTex?.width || 0,
      texHeight: pTex?.texHeight || pTex?.height || 0, spritesheet: pTex?.spritesheet || null, blending: pBlend,
    },
    controlPoints: (Array.isArray(pJson.controlpoint) ? pJson.controlpoint : []).map((cp) => ({
      id: parseNum(cp?.id, 0), offset: parseVec(cp?.offset, 3, [0, 0, 0]), flags: parseNum(cp?.flags, 0),
    })),
    emitters: (Array.isArray(pJson.emitter) ? pJson.emitter : []).map((em) => ({
      name: String(em?.name || ''), rate: parseNum(em?.rate, 10), instantaneous: parseNum(em?.instantaneous, 0),
      distanceMax: parseVec(em?.distancemax, 3, [256, 256, 0]), distanceMin: parseVec(em?.distancemin, 3, [0, 0, 0]),
      origin: parseVec(em?.origin, 3, [0, 0, 0]),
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
      startValue: op?.startvalue !== undefined ? (typeof op.startvalue === 'string' ? parseVec(op.startvalue, 3, [1, 1, 1]) : parseNum(op.startvalue, 1)) : undefined,
      endValue: op?.endvalue !== undefined ? (typeof op.endvalue === 'string' ? parseVec(op.endvalue, 3, [1, 1, 1]) : parseNum(op.endvalue, 1)) : undefined,
      frequencyMin: op?.frequencymin !== undefined ? parseNum(op.frequencymin, 1) : undefined,
      frequencyMax: op?.frequencymax !== undefined ? parseNum(op.frequencymax, 2) : undefined,
      scaleMin: op?.scalemin !== undefined ? parseNum(op.scalemin, 0.2) : undefined,
      scaleMax: op?.scalemax !== undefined ? parseNum(op.scalemax, 1) : undefined,
      controlPoint: op?.controlpoint !== undefined ? parseNum(op.controlpoint, 0) : undefined,
      threshold: op?.threshold !== undefined ? parseNum(op.threshold, 500) : undefined,
      origin: op?.origin !== undefined ? parseVec(op.origin, 3, [0, 0, 0]) : undefined,
    })),
  };
}

export async function resolveEffectFragSource(eff, effJson, readTextByPath) {
  const candidates = [];
  for (const p of Array.isArray(effJson?.passes) ? effJson.passes : []) {
    if (typeof p?.material === 'string' && p.material) {
      const mTxt = await readTextByPath(p.material);
      if (mTxt) {
        try {
          const mObj = JSON.parse(mTxt);
          for (const mp of Array.isArray(mObj?.passes) ? mObj.passes : []) {
            if (typeof mp?.shader === 'string' && mp.shader) {
              candidates.push(`shaders/${mp.shader}.frag`, `shaders/${mp.shader.replace(/^shaders\//i, '')}.frag`);
            }
          }
        } catch {}
      }
    }
  }
  if (typeof eff?.file === 'string' && eff.file) {
    const dir = path.posix.dirname(eff.file.replace(/\\/g, '/')), base = path.posix.basename(dir);
    candidates.push(`shaders/effects/${base}.frag`, `${dir}/${base}.frag`);
  }
  for (const c of candidates) {
    const src = await readTextByPath(c);
    if (src && src.length > 16) return src.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '').slice(0, MAX_SHADER_SRC_BYTES);
  }
  return '';
}

export function collectSceneObjectsFlat(rawObjects) {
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

export function buildWorldResolver(objById, ortho) {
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
  return resolveWorld;
}

export function buildVirtualLayerRecord(obj, item, world, virtualKind, ortho, alignment, color, effects, animations, autosize) {
  const vSize = virtualKind === 'fullscreen' ? [ortho.width, ortho.height] : parseVec(obj.size, 2, [ortho.width, ortho.height]);
  return {
    id: obj.id ?? null, parent: item.parentId ?? null, name: String(obj.name || ''), layerKind: virtualKind,
    asset: virtualKind === 'solid' ? '__builtin:white' : '', builtinTex: virtualKind === 'solid' ? 'white' : null,
    width: Math.round(vSize[0]), height: Math.round(vSize[1]),
    origin: virtualKind === 'fullscreen' ? [ortho.width / 2, ortho.height / 2, 0] : world.origin,
    size: vSize, autosize: virtualKind === 'fullscreen' || Boolean(autosize), alignment,
    scale: world.scale, angles: world.angles, alpha: world.alpha, color,
    blending: normalizeBlending(obj.colorBlendMode),
    colorBlendMode: parseColorBlendMode(obj.colorBlendMode, null, null),
    parallaxDepth: world.parallaxDepth, visible: true, isVideo: false, isMaskOrNormal: false,
    effects, ...(animations ? { animations } : {}),
  };
}

export function buildImageLayerRecord(obj, item, world, pi, entry, virtualKind, alignment, color, effects, animations, autosize, mesh = null) {
  const { texMeta, blending, colorBlendMode, extraAssets, normalAsset, maskAsset } = entry;
  return {
    id: pi === 0 ? (obj.id ?? null) : `${obj.id ?? obj.name ?? 'layer'}:p${pi}`,
    parent: item.parentId ?? null, name: String(obj.name || ''),
    layerKind: texMeta.isVideo ? 'video' : (virtualKind || 'image'),
    asset: texMeta.assetName, ...(texMeta.builtinTex ? { builtinTex: texMeta.builtinTex } : {}),
    width: texMeta.width, height: texMeta.height, origWidth: texMeta.origWidth, origHeight: texMeta.origHeight,
    texWidth: texMeta.texWidth || texMeta.width, texHeight: texMeta.texHeight || texMeta.height,
    texFlags: texMeta.texFlags || null, spritesheet: texMeta.spritesheet || null, isVideo: Boolean(texMeta.isVideo),
    origin: world.origin, size: parseVec(obj.size, 2, [texMeta.origWidth || texMeta.width, texMeta.origHeight || texMeta.height]),
    autosize: Boolean(autosize), alignment, scale: world.scale, angles: world.angles, alpha: world.alpha, color,
    blending, colorBlendMode, parallaxDepth: world.parallaxDepth, visible: true, isMaskOrNormal: texMeta.isMaskOrNormal,
    ...(extraAssets.length ? { extraAssets } : {}), ...(normalAsset ? { normalAsset } : {}), ...(maskAsset ? { maskAsset } : {}),
    ...(mesh ? { mesh } : {}),
    effects: pi === 0 ? effects : [], ...(pi === 0 && animations ? { animations } : {}),
  };
}

export function finalizeSceneBundle({
  schemaVersion, workshopId, pkgVersion, opts, ortho, clearColor, camera, bloom,
  layers, particles, unsupportedEffects, stats, assets, decodedCache,
  puppetFallback = false, fallbackReason = null,
}) {
  let primaryImageAsset = null, bestArea = -1;
  for (const l of layers) {
    if (l.isMaskOrNormal || l.alpha <= 0 || !l.asset || l.isVideo || l.builtinTex || l.layerKind === 'text') continue;
    const area = Math.abs((l.size[0] || l.width) * (l.scale[0] || 1) * (l.size[1] || l.height) * (l.scale[1] || 1));
    if (area > bestArea) { bestArea = area; primaryImageAsset = l.asset; }
  }
  if (!primaryImageAsset) {
    for (const m of decodedCache.values()) {
      if (m && !m.isMaskOrNormal && !m.isVideo && !m.isBuiltin && m.width * m.height > bestArea) {
        bestArea = m.width * m.height; primaryImageAsset = m.assetName;
      }
    }
  }
  const bundle = {
    schemaVersion, workshopId: String(workshopId), pkgVersion,
    sourceMtimeMs: opts.sourceMtimeMs ?? 0, sourceSize: opts.sourceSize ?? 0,
    ortho, clearColor, camera, bloom, primaryImageAsset, layers, particles, unsupportedEffects,
    puppetFallback: Boolean(puppetFallback),
    ...(puppetFallback && fallbackReason ? { fallbackReason: String(fallbackReason) } : {}),
    stats: { ...stats, layerCount: layers.length, particleCount: particles.length, assetCount: assets.size },
  };
  return { ok: true, bundle, assets, primaryImageAsset };
}

export function writeBufferAtomicSync(targetPath, data, mode = 0o600) {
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

export function calcDirBytesSync(dirPath) {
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

export function listCacheItemDirs(realRoot) {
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

export function normalizeProtectedIdSet(ids) {
  const out = new Set();
  if (!ids) return out;
  for (const id of (ids instanceof Set || Array.isArray(ids) ? ids : [ids])) {
    const s = String(id || '').trim();
    if (WORKSHOP_ID_RE.test(s)) out.add(s);
  }
  return out;
}
