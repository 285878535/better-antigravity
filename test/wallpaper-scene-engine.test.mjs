// Obsidian Prism — Wave B2 Steam Scene 引擎全链路测试（PKGV/TEX/缓存/Steam/回环路由/Ch21/WebGL2/粒子/实机冒烟）
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import {
  parsePkgBuffer, openPkgIndex, decompressLz4Block, decodeTexBuffer, buildSceneBundleFromPkg,
  buildSceneBundleFromPkgAsync, prepareSceneBundle, enforceSceneCacheLru, clearSceneCache,
  SCENE_BUNDLE_SCHEMA_VERSION,
} from '../src/daemon/wallpaper-scene-pkg.mjs';
import { parseMdlBuffer } from '../src/daemon/wallpaper-scene-mdl.mjs';
import {
  MAX_PKG_STREAM_BYTES, MAX_PKG_ENTRIES, MAX_PKG_ENTRY_BYTES,
} from '../src/daemon/wallpaper-scene-tex.mjs';
import { scanSteamWorkshopDir } from '../vendor/wallpaper/steam-connector.mjs';
import { createWallpaperService } from '../vendor/wallpaper/wallpaper-service.mjs';
import { WallpaperStudioServer, isEffectiveSceneSlot, broadcastWallpaperConfigToWindows, executeWallpaperRpc } from '../src/daemon/wallpaper-studio-server.mjs';
import { planChannelsForHeal, healSecondaryChannels } from '../src/daemon/session-heal-channels.mjs';
import { disableModule } from '../src/daemon/module-lifecycle-service.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const { CHANNEL_TEARDOWN_MAP } = require(path.join(ROOT, 'src', 'channels', 'channel-teardowns.cjs'));
const sceneStageMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'scene-stage-webgl.js'));
const sceneParticlesMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'scene-particles.js'));
const sceneWeGlslMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'scene-we-glsl.js'));
const sceneFboMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'scene-fbo-effects.js'));
const runtimeCuratorMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'runtime-curator.js'));
const opticsVisionMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'optics-vision.js'));
const admireMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'wallpaper-admire.js'));

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG_SAMPLE = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const MP4_SAMPLE = Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00]);
const mkTmpDir = (prefix = 'prism-scene-') => fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), prefix));
const rmSafe = (dir) => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} };

// 构造标准 PKG 二进制包（PKGV0002 / PKGV0018 / PKGV0022）
function buildPkg(version, entries) {
  const verBuf = Buffer.from(version, 'utf8');
  const header = Buffer.alloc(4 + verBuf.length + 4);
  header.writeInt32LE(verBuf.length, 0);
  verBuf.copy(header, 4);
  header.writeInt32LE(entries.length, 4 + verBuf.length);
  const metaChunks = [], dataChunks = [];
  let offset = 0;
  for (const ent of entries) {
    const nameBuf = Buffer.from(ent.name, 'utf8');
    const dataBuf = Buffer.isBuffer(ent.data) ? ent.data : Buffer.from(String(ent.data), 'utf8');
    const rec = Buffer.alloc(4 + nameBuf.length + 8);
    rec.writeInt32LE(nameBuf.length, 0);
    nameBuf.copy(rec, 4);
    rec.writeInt32LE(ent.offset ?? offset, 4 + nameBuf.length);
    rec.writeInt32LE(ent.length ?? dataBuf.length, 8 + nameBuf.length);
    metaChunks.push(rec);
    if (ent.skipData !== true) { dataChunks.push(dataBuf); offset += dataBuf.length; }
  }
  return Buffer.concat([header, ...metaChunks, ...dataChunks]);
}

// 纯 JS LZ4 Block 编码器（含 literal 与回溯 match）
function lz4EncodeBlock(raw) {
  const src = Buffer.from(raw), out = [];
  const emit = (litStart, litLen, mLen, mOff) => {
    out.push((Math.min(15, litLen) << 4) | (mLen > 0 ? Math.min(15, mLen - 4) : 0));
    if (litLen >= 15) { let r = litLen - 15; while (r >= 255) { out.push(255); r -= 255; } out.push(r); }
    for (let i = 0; i < litLen; i++) out.push(src[litStart + i]);
    if (mLen > 0) {
      out.push(mOff & 0xff, (mOff >>> 8) & 0xff);
      if (mLen - 4 >= 15) { let r = mLen - 19; while (r >= 255) { out.push(255); r -= 255; } out.push(r); }
    }
  };
  let anchor = 0, i = 4;
  while (i + 4 <= src.length) {
    let mOff = 0, mLen = 0;
    for (let p = i - 1, minP = Math.max(0, i - 1024); p >= minP; p--) {
      if (src[p] === src[i] && src[p + 1] === src[i + 1] && src[p + 2] === src[i + 2] && src[p + 3] === src[i + 3]) {
        let len = 4;
        while (i + len < src.length && src[p + len] === src[i + len]) len++;
        mOff = i - p; mLen = len; break;
      }
    }
    if (mLen >= 4) { emit(anchor, i - anchor, mLen, mOff); i += mLen; anchor = i; } else i += 1;
  }
  if (anchor < src.length || out.length === 0) emit(anchor, src.length - anchor, 0, 0);
  return Buffer.from(out);
}

// 构造合成 TEXV0005 / TEXI0001 / TEXB0003 二进制缓冲
function buildTexV5B3({ format = 0, texWidth = 4, texHeight = 4, imageWidth = 4, imageHeight = 4, lz4 = false, payload }) {
  const rawPayload = Buffer.from(payload);
  const stored = lz4 ? lz4EncodeBlock(rawPayload) : rawPayload;
  const texi = Buffer.alloc(28);
  texi.writeInt32LE(format, 0); texi.writeInt32LE(texWidth, 8); texi.writeInt32LE(texHeight, 12);
  texi.writeInt32LE(imageWidth, 16); texi.writeInt32LE(imageHeight, 20);
  const texb = Buffer.alloc(32);
  texb.writeInt32LE(1, 0); texb.writeInt32LE(0, 4); texb.writeInt32LE(1, 8);
  texb.writeInt32LE(texWidth, 12); texb.writeInt32LE(texHeight, 16);
  texb.writeInt32LE(lz4 ? 1 : 0, 20); texb.writeInt32LE(lz4 ? rawPayload.length : 0, 24); texb.writeInt32LE(stored.length, 28);
  return Buffer.concat([Buffer.from('TEXV0005\0', 'ascii'), Buffer.from('TEXI0001\0', 'ascii'), texi, Buffer.from('TEXB0003\0', 'ascii'), texb, stored]);
}

// 解析无损 RGBA PNG 并用 zlib.inflateSync 还原像素矩阵
function decodePngToRgba(pngBuf) {
  assert.ok(Buffer.isBuffer(pngBuf) && pngBuf.length >= 33);
  assert.deepEqual(pngBuf.subarray(0, 8), PNG_SIG);
  let pos = 8, width = 0, height = 0;
  const idat = [];
  while (pos + 12 <= pngBuf.length) {
    const len = pngBuf.readUInt32BE(pos), type = pngBuf.toString('ascii', pos + 4, pos + 8);
    const data = pngBuf.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); assert.equal(data[8], 8); assert.equal(data[9], 6); }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = width * 4;
  assert.equal(raw.length, (stride + 1) * height);
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    assert.equal(raw[y * (stride + 1)], 0);
    raw.copy(rgba, y * stride, y * (stride + 1) + 1, (y + 1) * (stride + 1));
  }
  return { width, height, rgba };
}

function makeTinyPng(r = 32, g = 140, b = 220, a = 255) {
  const rgba = Buffer.alloc(64);
  for (let i = 0; i < 16; i++) { rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = a; }
  const dec = decodeTexBuffer(buildTexV5B3({ format: 0, payload: rgba }));
  assert.equal(dec.ok, true);
  return dec.data;
}

// 构造综合 scene.pkg（4 混合模式、视差、8 受支持特效 + 1 未支持特效、粒子、音频与脚本）
function buildSyntheticRichScenePkg() {
  const mkRgbaTex = (r, g, b, a) => {
    const px = Buffer.alloc(64);
    for (let i = 0; i < 16; i++) { px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; px[i * 4 + 3] = a; }
    return buildTexV5B3({ format: 0, lz4: true, payload: px });
  };
  const maskTex = buildTexV5B3({ format: 9, lz4: true, payload: Buffer.alloc(16, 200) });
  const normalRg = Buffer.alloc(32);
  for (let i = 0; i < 16; i++) { normalRg[i * 2] = 140; normalRg[i * 2 + 1] = 110; }
  const normalTex = buildTexV5B3({ format: 8, lz4: true, payload: normalRg });
  const fx = (k, vals, textures) => ({ file: `effects/${k}/effect.json`, name: k, visible: true, passes: [{ constantshadervalues: vals, ...(textures ? { textures } : {}) }] });
  const sceneJson = {
    general: { orthogonalprojection: { width: 1920, height: 1080 }, clearcolor: '0.05 0.08 0.12' },
    objects: [
      {
        id: 10, name: 'BackgroundHero', visible: { value: true, script: 'evilScript()' },
        image: 'models/hero.json', origin: '960 540 0', size: '1920 1080', scale: '1 1 1', angles: '0 0 0',
        alpha: { value: 1, script: 'return 0;', scriptproperties: { hack: 'x' } }, parallaxDepth: '0.2 0.15',
        effects: [
          fx('shake', { speed: { value: 2.2, script: 'bad()' }, strength: 0.02 }, [null, 'masks/fx_mask']),
          fx('sway', { speed: 1.5, amount: 0.01 }), fx('foliage', { speed: 1.8 }),
          fx('waterwaves', { speed: 1.3, scale: 0.015 }, [null, 'normals/water_normal']),
          fx('waterripple', { speed: 1.1 }), fx('scroll', { speedx: 0.05, speedy: -0.02 }),
          fx('pulse', { amplitude: 0.15, speed: 1.4 }), fx('tint', { color: '#66aaff', mix: 0.35 }),
          { file: 'effects/custom_unsupported_fx/effect.json', name: 'AlienFx', visible: true, passes: [] },
        ],
      },
      { id: 11, name: 'GlowOverlay', visible: true, image: 'models/glow.json', origin: '960 540 0', size: '800 600', scale: '1 1 1', alpha: 0.7, parallaxDepth: '0.5 0.4' },
      { id: 12, name: 'ScreenMist', visible: true, image: 'models/mist.json', origin: '960 540 0', size: '640 360', scale: '1 1 1', alpha: 0.6, parallaxDepth: '0.3 0.2' },
      { id: 13, name: 'ShadowMul', visible: true, image: 'models/shadow.json', origin: '960 540 0', size: '500 300', scale: '1 1 1', alpha: 0.5, parallaxDepth: '0.1 0.1' },
      { id: 14, name: 'HiddenLayer', visible: { value: false }, image: 'models/glow.json', origin: '960 540 0', size: '400 400' },
      { id: 15, name: 'BgmTrack', sound: ['sounds/bgm.mp3'], visible: true },
      { id: 16, name: 'SnowParticles', particle: 'particles/snow_flake.json', visible: true, origin: '960 200 0', parallaxDepth: '0.4 0.3' },
    ],
  };
  const files = [{ name: 'scene.json', data: JSON.stringify(sceneJson) }];
  for (const [k, blend, c] of [['hero', 'normal', [24, 96, 180, 255]], ['glow', 'additive', [255, 200, 120, 255]], ['mist', 'screen', [180, 220, 255, 255]], ['shadow', 'multiply', [40, 40, 60, 255]]]) {
    files.push(
      { name: `models/${k}.json`, data: JSON.stringify({ material: `materials/${k}.json` }) },
      { name: `materials/${k}.json`, data: JSON.stringify({ passes: [{ blending: blend, textures: [`${k}_tex`] }] }) },
      { name: `materials/${k}_tex.tex`, data: mkRgbaTex(...c) }
    );
  }
  files.push(
    { name: 'materials/masks/fx_mask.tex', data: maskTex },
    { name: 'materials/normals/water_normal.tex', data: normalTex },
    { name: 'particles/snow_flake.json', data: JSON.stringify({
      maxcount: 150, starttime: 1, material: 'materials/p_snow.json', renderer: [{ name: 'sprite' }],
      emitter: [{ name: 'boxrandom', rate: 28, distancemax: '512 256 0' }],
      initializer: [{ name: 'lifetimerandom', min: 3, max: 6 }, { name: 'sizerandom', min: 3, max: 8 }],
      operator: [{ name: 'movement', gravity: '0 22 0', drag: 0.1 }, { name: 'alphafade', fadeintime: 0.15, fadeouttime: 0.8 }],
    }) },
    { name: 'materials/p_snow.json', data: JSON.stringify({ passes: [{ blending: 'additive', textures: ['p_snow_tex'] }] }) },
    { name: 'materials/p_snow_tex.tex', data: mkRgbaTex(255, 255, 255, 255) },
    { name: 'sounds/bgm.mp3', data: Buffer.from('ID3FAKE_MP3_AUDIO_STREAM') }
  );
  return buildPkg('PKGV0018', files);
}

function writeSceneWorkshopItem(workshopRoot, id, title = 'Aurora Scene') {
  const dir = path.join(workshopRoot, id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify({ title, type: 'scene', preview: 'preview.jpg' }));
  fs.writeFileSync(path.join(dir, 'preview.jpg'), JPG_SAMPLE);
  fs.writeFileSync(path.join(dir, 'scene.pkg'), buildSyntheticRichScenePkg());
  return dir;
}

function httpGetRaw({ port, path: reqPath, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method: 'GET', path: reqPath, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

// 1. PKGV0002 / PKGV0018 / PKGV0022 解析与 Zip-Slip 防护
test('1. PKGV0002 / PKGV0018 / PKGV0022 解析与 Zip-Slip / 越界 / 超大 entryCount 防护', () => {
  for (const ver of ['PKGV0002', 'PKGV0018', 'PKGV0022']) {
    const pA = Buffer.from(`{"ok":true,"ver":"${ver}"}`, 'utf8'), pB = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
    const parsed = parsePkgBuffer(buildPkg(ver, [{ name: 'scene.json', data: pA }, { name: 'materials/hero.tex', data: pB }]));
    assert.equal(parsed.ok, true);
    assert.equal(parsed.version, ver);
    assert.equal(parsed.entries.length, 2);
    assert.deepEqual(parsed.entries[0].data, pA);
    assert.deepEqual(parsed.entries[1].data, pB);
  }
  for (const badPath of ['../evil.json', 'a/../../evil.json', '/etc/passwd', 'C:\\evil', 'D:/evil.png']) {
    const res = parsePkgBuffer(buildPkg('PKGV0018', [{ name: badPath, data: 'x' }]));
    assert.equal(res.ok, false, `应拒绝路径: ${badPath}`);
    assert.equal(res.code, 'UNSAFE_ENTRY_PATH');
  }
  assert.equal(parsePkgBuffer(buildPkg('PKGV0018', [{ name: '', data: 'x' }])).code, 'INVALID_ENTRY_META');
  assert.equal(parsePkgBuffer(buildPkg('PKGV0018', [{ name: 'a.json', data: 'abc', offset: -4, length: 3 }])).code, 'INVALID_ENTRY_BOUNDS');
  assert.equal(parsePkgBuffer(buildPkg('PKGV0018', [{ name: 'a.json', data: 'abc', offset: 0, length: 999 }])).code, 'ENTRY_OUT_OF_BOUNDS');

  const verBuf = Buffer.from('PKGV0022', 'utf8'), hugeCnt = Buffer.alloc(8 + verBuf.length);
  hugeCnt.writeInt32LE(verBuf.length, 0); verBuf.copy(hugeCnt, 4); hugeCnt.writeInt32LE(10001, 4 + verBuf.length);
  assert.equal(parsePkgBuffer(hugeCnt).code, 'INVALID_ENTRY_COUNT');
});

// 2. TEXV0005 / TEXB0003 解码（内嵌直出 + 纯 JS LZ4 + RGBA/RG88/R8/DXT1/DXT5）
test('2. TEXV0005 / TEXB0003 解码：内嵌直出 + LZ4 压缩 RGBA/RG88/R8/DXT1/DXT5 转码 PNG 像素核验', () => {
  const embPng = makeTinyPng(10, 20, 30, 255);
  for (const [payload, ext, mime, lz4] of [[embPng, '.png', 'image/png', false], [JPG_SAMPLE, '.jpg', 'image/jpeg', true], [MP4_SAMPLE, '.mp4', 'video/mp4', false]]) {
    const dec = decodeTexBuffer(buildTexV5B3({ format: 0, texWidth: 16, texHeight: 16, imageWidth: 16, imageHeight: 16, lz4, payload }));
    assert.equal(dec.ok, true); assert.equal(dec.isEmbedded, true); assert.equal(dec.ext, ext); assert.equal(dec.mimeType, mime); assert.deepEqual(dec.data, payload);
  }

  // LZ4 RGBA8888 (fmt=0) 含 tex 4x4 -> image 3x2 裁剪
  const rgbaRaw = Buffer.alloc(64);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const o = (y * 4 + x) * 4; rgbaRaw[o] = 10 + x * 40; rgbaRaw[o + 1] = 20 + y * 50; rgbaRaw[o + 2] = 200; rgbaRaw[o + 3] = 240;
  }
  const r0 = decodeTexBuffer(buildTexV5B3({ format: 0, imageWidth: 3, imageHeight: 2, lz4: true, payload: rgbaRaw }));
  assert.equal(r0.ok, true);
  const p0 = decodePngToRgba(r0.data);
  assert.deepEqual([p0.width, p0.height], [3, 2]);
  assert.deepEqual([...p0.rgba.subarray(0, 4)], [10, 20, 200, 240]);
  assert.deepEqual([...p0.rgba.subarray((1 * 3 + 2) * 4, (1 * 3 + 2) * 4 + 4)], [90, 70, 200, 240]);

  // LZ4 RG88 (fmt=8) -> [R, G, 128, 255]
  const rgRaw = Buffer.alloc(32);
  for (let i = 0; i < 16; i++) { rgRaw[i * 2] = 77; rgRaw[i * 2 + 1] = 188; }
  const p8 = decodePngToRgba(decodeTexBuffer(buildTexV5B3({ format: 8, lz4: true, payload: rgRaw })).data);
  assert.deepEqual([p8.width, p8.height], [4, 4]);
  assert.deepEqual([...p8.rgba.subarray(0, 4)], [77, 188, 128, 255]);

  // LZ4 R8 (fmt=9) -> [V, V, V, 255]
  const r8Raw = Buffer.alloc(16, 155); r8Raw[1] = 42;
  const p9 = decodePngToRgba(decodeTexBuffer(buildTexV5B3({ format: 9, lz4: true, payload: r8Raw })).data);
  assert.deepEqual([...p9.rgba.subarray(0, 4)], [155, 155, 155, 255]);
  assert.deepEqual([...p9.rgba.subarray(4, 8)], [42, 42, 42, 255]);

  // LZ4 DXT1 (fmt=7): c0=红(0xF800), c1=蓝(0x001F), p0=c0, p1=c1, p2=2/3 c0 + 1/3 c1
  const dxt1 = Buffer.alloc(8);
  dxt1.writeUInt16LE(0xf800, 0); dxt1.writeUInt16LE(0x001f, 2); dxt1.writeUInt32LE((0) | (1 << 2) | (2 << 4), 4);
  const p7 = decodePngToRgba(decodeTexBuffer(buildTexV5B3({ format: 7, lz4: true, payload: dxt1 })).data);
  assert.deepEqual([...p7.rgba.subarray(0, 4)], [255, 0, 0, 255]);
  assert.deepEqual([...p7.rgba.subarray(4, 8)], [0, 0, 255, 255]);
  assert.deepEqual([...p7.rgba.subarray(8, 12)], [170, 0, 85, 255]);

  // LZ4 DXT5 (fmt=4): alpha a0=200, a1=100; color c0=绿(0x07E0)
  const dxt5 = Buffer.alloc(16);
  dxt5[0] = 200; dxt5[1] = 100; dxt5[2] = (0) | (1 << 3);
  dxt5.writeUInt16LE(0x07e0, 8); dxt5.writeUInt16LE(0x0000, 10); dxt5.writeUInt32LE(0, 12);
  const p4 = decodePngToRgba(decodeTexBuffer(buildTexV5B3({ format: 4, lz4: true, payload: dxt5 })).data);
  assert.deepEqual([...p4.rgba.subarray(0, 4)], [0, 255, 0, 200]);
  assert.deepEqual([...p4.rgba.subarray(4, 8)], [0, 255, 0, 100]);

  assert.throws(() => decompressLz4Block(Buffer.from([0x10, 0x41, 0x00, 0x00]), 8), /invalid match offset/i);
});

// 3. 声明式 scene.json 提取 + 忽略 .mp3 与脚本 + 私有缓存热命中 / LRU / 一键清理
test('3. 声明式 scene.json 提取、静音防脚本与私有缓存热命中 / LRU / 一键清理', async () => {
  const tmp = mkTmpDir('prism-scene-b3-');
  try {
    const itemDir = path.join(tmp, 'workshop', '777001');
    const baseDir = path.join(tmp, 'base');
    const cacheDir = path.join(baseDir, '.cache', 'scene');
    fs.mkdirSync(itemDir, { recursive: true });
    fs.writeFileSync(path.join(itemDir, 'scene.pkg'), buildSyntheticRichScenePkg());

    const prep1 = await prepareSceneBundle({ workshopId: '777001', itemDir, cacheDir });
    assert.equal(prep1.ok, true); assert.equal(prep1.cached, false);
    assert.ok(prep1.primaryImageAsset && fs.existsSync(prep1.primaryImagePath));
    const bundleText = fs.readFileSync(prep1.bundlePath, 'utf8');
    assert.equal(/\.mp3|evilScript|scriptproperties|bad\(\)/i.test(bundleText), false, '产物不得含音频或脚本');

    const { bundle } = prep1;
    assert.deepEqual(bundle.ortho, { width: 1920, height: 1080 });
    assert.equal(bundle.layers.length, 4);
    assert.deepEqual(bundle.layers.map((l) => l.blending), ['normal', 'additive', 'screen', 'multiply']);
    assert.deepEqual(bundle.layers[0].parallaxDepth, [0.2, 0.15]);
    assert.deepEqual(bundle.layers[0].effects.map((e) => e.type), ['shake', 'sway', 'foliage', 'waterwaves', 'waterripple', 'scroll', 'pulse', 'tint']);
    assert.ok(bundle.layers[0].effects[0].maskAsset && bundle.layers[0].effects[3].normalAsset);
    assert.deepEqual(bundle.unsupportedEffects, ['effects/custom_unsupported_fx/effect.json']);
    assert.equal(bundle.particles.length, 1); assert.equal(bundle.particles[0].maxCount, 150);
    assert.equal(bundle.stats.skippedAudio, 1);
    assert.equal(bundle.primaryImageAsset, bundle.layers[0].asset);

    // 二次热命中
    const prep2 = await prepareSceneBundle({ workshopId: '777001', itemDir, cacheDir });
    assert.equal(prep2.ok, true); assert.equal(prep2.cached, true);

    // LRU 淘汰最旧目录并保护受保护当前 ID
    const oldDir = path.join(cacheDir, '777002'), midDir = path.join(cacheDir, '777003');
    fs.mkdirSync(oldDir, { recursive: true }); fs.mkdirSync(midDir, { recursive: true });
    fs.writeFileSync(path.join(oldDir, 'blob.png'), Buffer.alloc(4096, 1));
    fs.writeFileSync(path.join(midDir, 'blob.png'), Buffer.alloc(4096, 2));
    const now = Date.now();
    fs.utimesSync(path.join(cacheDir, '777001'), new Date(now - 240000), new Date(now - 240000));
    fs.utimesSync(oldDir, new Date(now - 120000), new Date(now - 120000));
    fs.utimesSync(midDir, new Date(now - 60000), new Date(now - 60000));
    const lruRes = enforceSceneCacheLru(cacheDir, 6000, '777001');
    assert.equal(lruRes.ok, true);
    assert.ok(lruRes.evicted.includes('777002'), '最旧非受保护目录应被淘汰');
    assert.equal(fs.existsSync(path.join(cacheDir, '777001')), true, '受保护当前 ID 必须保留');

    // clearSceneCache 与 disableModule(..., 'wallpaper', ..., { clearCache: true })
    const clrRes = clearSceneCache(cacheDir);
    assert.equal(clrRes.ok, true); assert.ok(clrRes.removed.includes('777001') && clrRes.freedBytes > 0);
    assert.equal(fs.existsSync(path.join(cacheDir, '777001')), false);

    fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ hiddenDockTabs: '' }), 'utf8');
    await prepareSceneBundle({ workshopId: '777001', itemDir, cacheDir });
    const disRes = disableModule(baseDir, 'wallpaper', { hiddenDockTabs: '' }, { clearCache: true });
    assert.equal(disRes.ok, true); assert.equal(disRes.cacheCleared, true);
    assert.equal(fs.existsSync(cacheDir), false, '停用壁纸并清理缓存应删除 .cache/scene');
    assert.equal(fs.existsSync(path.join(itemDir, 'scene.pkg')), true, '严禁触碰 Steam 源目录');
  } finally { rmSafe(tmp); }
});

// 4. Steam 扫描与 select-steam 集成（放行 scene / 拒绝 web）
test('4. Steam 扫描与 select-steam 集成：放行 scene 并生成缓存，拒绝 web', async () => {
  const tmp = mkTmpDir('prism-scene-b4-');
  let svc = null;
  try {
    const workshopRoot = path.join(tmp, 'steamapps', 'workshop', 'content', '431960');
    writeSceneWorkshopItem(workshopRoot, '9000001', 'Aurora Scene');
    const webDir = path.join(workshopRoot, '9000002');
    fs.mkdirSync(webDir, { recursive: true });
    fs.writeFileSync(path.join(webDir, 'project.json'), JSON.stringify({ title: 'Evil Web', type: 'web', file: 'index.html', preview: 'preview.jpg' }));
    fs.writeFileSync(path.join(webDir, 'preview.jpg'), JPG_SAMPLE);
    fs.writeFileSync(path.join(webDir, 'index.html'), '<html></html>');

    const scanned = scanSteamWorkshopDir(workshopRoot);
    assert.equal(scanned.ok, true);
    const sceneItem = scanned.items.find((it) => it.id === '9000001');
    const webItem = scanned.items.find((it) => it.id === '9000002');
    assert.ok(sceneItem && webItem);
    assert.deepEqual(
      { kind: sceneItem.kind, supported: sceneItem.supported, playable: sceneItem.playable, mediaType: sceneItem.mediaType, coverOnly: sceneItem.coverOnly },
      { kind: 'scene', supported: true, playable: true, mediaType: 'scene', coverOnly: false }
    );
    assert.equal(webItem.supported, false); assert.equal(webItem.playable, false);

    const sceneCacheDir = path.join(tmp, 'cache', 'scene');
    svc = createWallpaperService({ configPath: path.join(tmp, 'obsidian-prism-wallpaper.json'), sceneCacheDir });
    assert.equal((await svc.handleRpc('authorize-steam', { path: workshopRoot })).ok, true);
    assert.equal((await svc.handleRpc('scan-steam', {})).ok, true);

    const webSel = await svc.handleRpc('select-steam', { workshopId: '9000002' });
    assert.equal(webSel.ok, false); assert.equal(webSel.code, 'steam-web-unsupported');

    const sceneSel = await svc.handleRpc('select-steam', { workshopId: '9000001', slot: 'dark' });
    assert.equal(sceneSel.ok, true); assert.equal(sceneSel.config.mediaType, 'scene');
    assert.equal(sceneSel.config.sceneId, '9000001'); assert.equal(sceneSel.config.mediaKey, 'steam-scene:9000001');
    assert.match(sceneSel.config.sceneBundleUrl, /^http:\/\/127\.0\.0\.1:\d+\/wallpaper\/[a-f0-9]+\/\d+\/scene\/9000001\/bundle\.json$/);
    assert.equal(fs.existsSync(path.join(sceneCacheDir, '9000001', 'scene-bundle.json')), true);
  } finally { if (svc) await svc.dispose(); rmSafe(tmp); }
});

// 5. 回环安全路由 GET /api/wallpaper/scene/<id>/* 鉴权与路径白名单
test('5. 回环安全路由 GET /api/wallpaper/scene/<id>/* 鉴权、Host/Origin 与路径白名单', async () => {
  const tmp = mkTmpDir('prism-scene-b5-');
  let svc = null, studio = null;
  try {
    const workshopRoot = path.join(tmp, 'workshop'), sceneCacheDir = path.join(tmp, 'scene-cache');
    writeSceneWorkshopItem(workshopRoot, '9000011', 'Route Test');
    svc = createWallpaperService({ configPath: path.join(tmp, 'wp.json'), sceneCacheDir });
    await svc.handleRpc('authorize-steam', { path: workshopRoot });
    await svc.handleRpc('scan-steam', {});
    assert.equal((await svc.handleRpc('select-steam', { workshopId: '9000011', slot: 'dark' })).ok, true);

    const token = 'test-studio-secret-token-2026';
    studio = new WallpaperStudioServer({ rootDir: ROOT, studioWebPort: 0, studioUiToken: token, ensureWallpaperService: async () => svc });
    const started = await studio.start();
    assert.equal(started.started, true);
    const port = started.port, pfx = '/api/wallpaper/scene/9000011/';
    const hdr = { Host: `127.0.0.1:${port}`, Origin: `http://127.0.0.1:${port}`, 'X-Sidecar-Token': token };

    const rBundle = await httpGetRaw({ port, path: `${pfx}bundle.json`, headers: hdr });
    assert.equal(rBundle.status, 200);
    const parsedBundle = JSON.parse(rBundle.body.toString('utf8'));
    assert.equal(parsedBundle.workshopId, '9000011'); assert.ok(parsedBundle.primaryImageAsset);

    const rPng = await httpGetRaw({ port, path: `${pfx}${parsedBundle.primaryImageAsset}`, headers: hdr });
    assert.equal(rPng.status, 200);
    assert.match(String(rPng.headers['content-type'] || ''), /^image\/png/i);
    assert.deepEqual(rPng.body.subarray(0, 8), PNG_SIG);

    assert.equal((await httpGetRaw({ port, path: `${pfx}bundle.json`, headers: { ...hdr, 'X-Sidecar-Token': 'wrong' } })).status, 403);
    assert.equal((await httpGetRaw({ port, path: `${pfx}bundle.json`, headers: { Host: 'evil.example.com', 'X-Sidecar-Token': token } })).status, 403);
    assert.ok([400, 403, 404].includes((await httpGetRaw({ port, path: `${pfx}..secret.json`, headers: hdr })).status));
    assert.ok([400, 403, 404].includes((await httpGetRaw({ port, path: `${pfx}../../etc/passwd`, headers: hdr })).status));
    assert.equal((await httpGetRaw({ port, path: `${pfx}payload.mjs`, headers: hdr })).status, 403);
  } finally { if (studio) await studio.stop(); if (svc) await svc.dispose(); rmSafe(tmp); }
});

// 6. 按需通道 Ch21 = wallpaperScene 预算与 0 B 关闭态
test('6. 按需通道 Ch21 = wallpaperScene 注册元数据、<=80KB 预算、0B 关闭态与清理表达式', () => {
  const ch = cdp.findChannel('wallpaperScene');
  assert.ok(ch);
  assert.equal(ch.channelNumber, 21);
  assert.equal(ch.injectMode, 'on-demand-rpc');
  assert.equal(ch.budgetBytes, 80 * 1024);

  const enabledExpr = cdp.buildWallpaperSceneExpression({ wallpaperScene: 'on' }, { noDiskCache: true });
  assert.ok(typeof enabledExpr === 'string' && enabledExpr.length > 0);
  assert.ok(Buffer.byteLength(enabledExpr, 'utf8') <= 80 * 1024);
  assert.doesNotThrow(() => new vm.Script(enabledExpr));

  assert.equal(ch.shouldEnable({ wallpaperScene: 'off' }), false);
  const offExpr = cdp.buildWallpaperSceneExpression({ wallpaperScene: 'off' }, { noDiskCache: true });
  assert.equal(offExpr, ''); assert.equal(Buffer.byteLength(offExpr, 'utf8'), 0);

  let stageDestroyed = false;
  const removedIds = [];
  const fakeNodes = new Map([
    ['ag-prism-wp-scene-canvas', { width: 100, height: 100, remove() { removedIds.push('ag-prism-wp-scene-canvas'); } }],
    ['ag-prism-wp-scene-particles', { width: 100, height: 100, remove() { removedIds.push('ag-prism-wp-scene-particles'); } }],
  ]);
  const sandbox = { document: { getElementById: (id) => fakeNodes.get(id) || null } };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  sandbox.__agPrismSceneStage = { destroy() { stageDestroyed = true; } };
  sandbox.__agPrismSceneParticles = { marker: 1 };
  sandbox.__agPrismSceneStageFactory = () => {};

  const tdRes = vm.runInNewContext(CHANNEL_TEARDOWN_MAP.wallpaperScene, sandbox);
  assert.equal(tdRes?.ok, true);
  assert.equal(tdRes?.status, 'off');
  assert.equal(stageDestroyed, true);
  assert.deepEqual(removedIds, ['ag-prism-wp-scene-canvas', 'ag-prism-wp-scene-particles']);
  assert.equal(sandbox.__agPrismSceneStage, undefined);
  assert.equal(sandbox.__agPrismSceneParticles, undefined);
  assert.equal(sandbox.__agPrismSceneStageFactory, undefined);
});

// 7. scene-stage-webgl.js & scene-particles.js 双层渲染器与 optics-vision 共振
function createMockWebgl2() {
  let loseContextCalled = false, drawCalls = 0, nextId = 1;
  const noop = () => {}, mkObj = () => ({ id: nextId++ }), okTrue = () => true;
  const gl = {
    VERTEX_SHADER: 0x8b31, FRAGMENT_SHADER: 0x8b30, COMPILE_STATUS: 0x8b81, LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892, STATIC_DRAW: 0x88e4, FLOAT: 0x1406, TEXTURE_2D: 0x0de1, RGBA: 0x1908, UNSIGNED_BYTE: 0x1401,
    TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803, TEXTURE_MIN_FILTER: 0x2801, TEXTURE_MAG_FILTER: 0x2800,
    CLAMP_TO_EDGE: 0x812f, REPEAT: 0x2901, LINEAR: 0x2601, COLOR_BUFFER_BIT: 0x4000, BLEND: 0x0be2,
    SRC_ALPHA: 0x0302, ONE: 1, ZERO: 0, ONE_MINUS_SRC_ALPHA: 0x0303, ONE_MINUS_SRC_COLOR: 0x0301, DST_COLOR: 0x0306,
    TEXTURE0: 0x84c0, TEXTURE1: 0x84c1, TEXTURE2: 0x84c2, TRIANGLE_STRIP: 5,
    createShader: mkObj, createProgram: mkObj, createBuffer: mkObj, createVertexArray: mkObj, createTexture: mkObj,
    getShaderParameter: okTrue, getProgramParameter: okTrue,
    getAttribLocation: (_p, n) => (n === 'aPos' ? 0 : 1), getUniformLocation: (_p, n) => ({ name: n }),
    drawArrays() { drawCalls += 1; },
    getExtension: (n) => (n === 'WEBGL_lose_context' ? { loseContext() { loseContextCalled = true; } } : null),
    _stats: () => ({ loseContextCalled, drawCalls }),
  };
  for (const m of 'shaderSource,compileShader,deleteShader,attachShader,linkProgram,deleteProgram,bindBuffer,bufferData,deleteBuffer,bindVertexArray,deleteVertexArray,enableVertexAttribArray,vertexAttribPointer,bindTexture,texParameteri,texImage2D,deleteTexture,viewport,clearColor,clear,useProgram,enable,blendFuncSeparate,activeTexture,uniform1f,uniform1i,uniform2f,uniform3f,uniform4f'.split(',')) gl[m] = noop;
  return gl;
}

function createMockCanvas(ctxKind, ctxObj) {
  return {
    id: '', className: '', width: 0, height: 0, clientWidth: 1280, clientHeight: 720, style: {},
    setAttribute() {}, addEventListener() {}, removeEventListener() {}, remove() {},
    getContext: (kind) => (kind === ctxKind ? ctxObj : null),
  };
}

test('7. scene-stage-webgl.js & scene-particles.js 双层渲染器与 optics-vision 共振', async () => {
  assert.equal(sceneStageMod.WEBGL_CONTEXT_OPTS.preserveDrawingBuffer, false);
  for (const rel of ['vendor/wallpaper/scene-stage-webgl.js', 'vendor/wallpaper/scene-particles.js', 'vendor/wallpaper/scene-we-glsl.js', 'vendor/wallpaper/scene-fbo-effects.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/innerHTML/i.test(src), false, `${rel} 严禁使用 innerHTML`);
    assert.equal(/AudioContext|<audio\b/i.test(src), false, `${rel} 严禁引入音频上下文或 <audio>`);
    assert.equal(/\beval\s*\(|\bnew\s+Function\b/.test(src), false, `${rel} 严禁动态执行 JS`);
  }

  const built = buildSceneBundleFromPkg(parsePkgBuffer(buildSyntheticRichScenePkg()), '888001');
  assert.equal(built.ok, true);
  const gl = createMockWebgl2();
  const noop = () => {};
  const ctx2dStub = {
    globalCompositeOperation: 'source-over', globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    setTransform: noop, clearRect: noop, save: noop, restore: noop, translate: noop, rotate: noop,
    beginPath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, fill: noop, stroke: noop, drawImage: noop,
  };
  let canvasCount = 0, rafSeq = 1;
  const pendingRaf = new Map();
  class SyncMockImage {
    set src(u) { this._src = u; if (typeof this.onload === 'function') this.onload(); }
    get src() { return this._src || ''; }
  }
  const fakeDoc = {
    documentElement: { getAttribute: () => '', style: { getPropertyValue: () => '' } },
    createElement: (tag) => (tag === 'canvas' ? (++canvasCount === 1 ? createMockCanvas('webgl2', gl) : createMockCanvas('2d', ctx2dStub)) : { style: {}, setAttribute: noop, remove: noop }),
  };
  const fakeWin = {
    document: fakeDoc, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Image: SyncMockImage,
    __agPrismSceneParticles: sceneParticlesMod, performance: { now: () => 5000 },
    requestAnimationFrame: (cb) => { const id = rafSeq++; pendingRaf.set(id, cb); return id; },
    cancelAnimationFrame: (id) => { pendingRaf.delete(id); },
  };
  const stageEl = { clientWidth: 1280, clientHeight: 720, firstChild: null, appendChild: noop, insertBefore: noop };

  const stage = sceneStageMod.createSceneStage({ window: fakeWin, document: fakeDoc, stageEl });
  const loadRes = await stage.loadBundle({ sceneId: '888001', sceneBundle: built.bundle, sceneAssetBaseUrl: 'http://127.0.0.1:43210/wallpaper/tok/1/scene/888001', fit: 'cover', vibe: 'ambient' });
  assert.equal(loadRes.ok, true); assert.equal(loadRes.layers, 4);

  stage.setPointer(0.5, -0.3);
  assert.equal(stage.renderFrame(5100, true), true);
  const dbg = stage.getDebugState();
  assert.equal(dbg.mode, 'webgl2'); assert.equal(dbg.layerCount, 4);
  assert.equal(dbg.unsupportedCount, 1); assert.equal(dbg.sleeping, false);
  assert.ok(dbg.drawnFrames >= 1 && gl._stats().drawCalls >= 4);

  stage.syncLifecycle({ paused: true }); assert.equal(stage.getDebugState().sleeping, true); assert.equal(stage.getDebugState().rafActive, false);
  stage.syncLifecycle({ paused: false, eco: true }); assert.equal(stage.getDebugState().sleeping, true);
  stage.syncLifecycle({ eco: false, reducedMotion: true }); assert.equal(stage.getDebugState().sleeping, true);
  stage.syncLifecycle({ reducedMotion: false }); assert.equal(stage.getDebugState().sleeping, false);
  stage.destroy();
  assert.equal(stage.getDebugState().destroyed, true);
  assert.equal(gl._stats().loseContextCalled, true);

  // Canvas2D 降级路径
  const stage2d = sceneStageMod.createSceneStage({ window: fakeWin, document: fakeDoc, canvas: createMockCanvas('2d', ctx2dStub) });
  await stage2d.loadBundle({ sceneId: '888001', sceneBundle: built.bundle, sceneAssetBaseUrl: 'http://127.0.0.1:43210/scene/888001' });
  assert.equal(stage2d.getDebugState().mode, '2d'); assert.equal(stage2d.renderFrame(5200, true), true);
  stage2d.destroy();

  // scene-particles.js 硬封顶 <= 240、休眠停帧、destroy 清零
  const pLayer = sceneParticlesMod.createSceneParticleLayer({ window: fakeWin, document: fakeDoc, canvas: createMockCanvas('2d', ctx2dStub), width: 1280, height: 720 });
  pLayer.configure({ ortho: { width: 1920, height: 1080 }, particles: [{ preset: 'snow', maxCount: 600, rate: 180 }, { preset: 'sakura', maxCount: 600, rate: 180 }, { preset: 'rain', maxCount: 600, rate: 180 }] });
  for (let t = 1000; t <= 2000; t += 50) assert.ok(pLayer.stepAndRender(t) <= 240);
  assert.equal(pLayer.getStats().maxParticles, 240); assert.ok(pLayer.getStats().activeCount <= 240);
  pLayer.configure({ paused: true }); assert.equal(pLayer.stepAndRender(2100), 0);
  pLayer.destroy(); assert.equal(pLayer.getStats().activeCount, 0); assert.equal(pLayer.getStats().destroyed, true);

  // runtime-curator.js 识别 scene 并通过主底图驱动 sampleSourceDna + 4 区明暗场与全域光色共振
  const rgba64x36 = new Uint8ClampedArray(64 * 36 * 4);
  for (let y = 0; y < 36; y++) for (let x = 0; x < 64; x++) {
    const o = (y * 64 + x) * 4;
    if (y < 6) { rgba64x36[o] = 245; rgba64x36[o + 1] = 210; rgba64x36[o + 2] = 140; rgba64x36[o + 3] = 255; }
    else { rgba64x36[o] = 18; rgba64x36[o + 1] = 36; rgba64x36[o + 2] = 74; rgba64x36[o + 3] = 255; }
  }
  let seededDna = null;
  const dnaDoc = {
    documentElement: { getAttribute: (k) => (k === 'data-ag-cs-theme' ? 'dark' : '') },
    body: { getAttribute: () => '', classList: { contains: () => false } },
    querySelector: () => null, querySelectorAll: () => [],
    createElement: (tag) => (tag === 'canvas' ? { width: 64, height: 36, getContext: () => ({ clearRect: noop, drawImage: noop, getImageData: () => ({ data: rgba64x36, width: 64, height: 36 }) }) } : null),
  };
  const BASE = 'http://127.0.0.1:43210/wallpaper/tok/1', SC_BASE = `${BASE}/scene/888001`;
  const mkSlot = (source) => ({ stage: 'melt', directorMood: 'auto', exposure: 0.4, blurPx: 0, advanced: { focalMode: 'auto', depthSandwich: 'auto', selectedSwatchIndex: 0 }, source });
  const rt = {
    destroyed: false, renderMode: 'scene', lastError: '', mediaTag: 'SCENE', activeObjectUrl: '',
    activeRimRgb: [91, 137, 214], currentContrast: 8, lowContrastWarning: false, highlightRolloff: 0,
    focalPoint: { fx: 0.5, fy: 0.42 }, layoutMetrics: { scene: 'chat', narrow: false, plaqueLeft: 260, viewportW: 1440, seatLeft: 257, seatWidth: 1183 },
    livingStage: { seedAmbilightFromDna(d) { seededDna = d; }, getStatus: () => ({ currentAct: 'focus-coding', ambilightActive: true }) },
    state: {
      _hasV2: true, enabled: true, syncLightDarkSlot: false, adaptiveTint: true, opacity: 0.4, blurPx: 0,
      slotMediaUrls: { dark: `${BASE}?slot=dark`, light: '' },
      slotMediaMeta: { dark: { mediaType: 'scene', sceneId: '888001', sceneBundleUrl: `${SC_BASE}/bundle.json`, sceneAssetBaseUrl: SC_BASE }, light: null },
      slots: { dark: mkSlot({ kind: 'steam', steamId: '888001', mediaType: 'scene', sceneId: '888001' }), light: mkSlot({ kind: 'builtin', builtinId: 'daylight-blinds', path: '', steamId: '' }) },
      mediaRecipes: {},
    },
  };
  const curator = runtimeCuratorMod.createCuratorHelpers({ win: fakeWin, doc: dnaDoc, bridge: { isOnline: () => false }, rt, notify: noop, getProceduralMod: () => null, isBrowserHoleActive: () => false, refreshLayout: noop, styleId: 'ag-test' });
  const spec = curator.resolveActiveMediaSpec();
  assert.equal(spec.kind, 'scene'); assert.equal(spec.mediaType, 'scene');
  assert.equal(spec.sceneBundleUrl, `${SC_BASE}/bundle.json`);
  assert.equal(spec.mediaUrl, `${BASE}?slot=dark`);

  const dna = curator.sampleSourceDna({ tagName: 'IMG', naturalWidth: 64, naturalHeight: 36 }, { forceResample: true });
  assert.ok(dna && dna.pixelCount >= 64 && Array.isArray(dna.swatches) && dna.swatches.length >= 1);
  assert.equal(seededDna, dna);

  const zones = opticsVisionMod.analyzeSpatialLuminanceField(rgba64x36, 64, 36, { isLight: false });
  assert.ok(zones.top && zones.left && zones.center && zones.bottom);
  assert.ok(zones.top.luma > zones.bottom.luma && zones.top.alpha > zones.bottom.alpha);
});

// 8. 条件实机冒烟测试（3 代真实 Steam Scene 包：PKGV0018 / PKGV0002 / PKGV0022）
test('8. 条件实机冒烟测试：只读解包本地 3 代真实 Steam Scene 包到临时目录', async (t) => {
  const steamRoot = 'D:\\Game\\SteamLibrary\\steamapps\\workshop\\content\\431960';
  const samples = [
    { id: '2860663011', expectedVer: 'PKGV0018' },
    { id: '1636692287', expectedVer: 'PKGV0002' },
    { id: '3047405322', expectedVer: 'PKGV0022' },
  ];
  if (!samples.every((s) => fs.existsSync(path.join(steamRoot, s.id, 'scene.pkg')))) {
    t.skip('Local Steam workshop scene samples not present');
    return;
  }
  const tmpCache = mkTmpDir('prism-real-steam-scene-');
  try {
    for (const sample of samples) {
      const res = await prepareSceneBundle({ workshopId: sample.id, itemDir: path.join(steamRoot, sample.id), cacheDir: tmpCache });
      assert.equal(res.ok, true, `${sample.id} (${sample.expectedVer}) 解包失败: ${res.error || res.code}`);
      assert.equal(res.bundle.pkgVersion, sample.expectedVer);
      assert.ok(res.bundle.ortho.width > 0 && res.bundle.ortho.height > 0);
      assert.ok(res.bundle.layers.length >= 1);
      assert.ok(res.primaryImageAsset && res.primaryImagePath && fs.existsSync(res.primaryImagePath));
      const fd = fs.openSync(res.primaryImagePath, 'r'), head = Buffer.alloc(8);
      try { fs.readSync(fd, head, 0, 8, 0); } finally { fs.closeSync(fd); }
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      assert.ok(isPng || isJpg, `${sample.id} 主底图魔数应为 PNG 或 JPG`);
    }
  } finally { rmSafe(tmpCache); }
});

// 9. P1-1: 读前 stat.size 拦截超大 PKG、单张 >16384 纹理硬拦截（<=16384 自动 mipmap/降采样）与全场景累计解码 RGBA 内存封顶
test('9. P1-1: 读前 stat.size 拦截超大 PKG、>16384 纹理拒绝与全场景累计 RGBA 内存封顶', async () => {
  const tmp = mkTmpDir('prism-scene-p11-');
  try {
    const itemDir = path.join(tmp, 'item'), cacheDir = path.join(tmp, 'cache');
    fs.mkdirSync(itemDir, { recursive: true });
    fs.writeFileSync(path.join(itemDir, 'scene.pkg'), buildSyntheticRichScenePkg());
    const tooBig = await prepareSceneBundle({ workshopId: '777101', itemDir, cacheDir, maxPkgBytes: 128 });
    assert.equal(tooBig.ok, false); assert.equal(tooBig.code, 'PKG_TOO_LARGE'); assert.equal(fs.existsSync(path.join(cacheDir, '777101')), false);
    const dimErr = decodeTexBuffer(buildTexV5B3({ format: 7, texWidth: 20000, texHeight: 20000, imageWidth: 20000, imageHeight: 20000, payload: Buffer.alloc(16) }));
    assert.equal(dimErr.ok, false); assert.equal(dimErr.code, 'TEX_DIM_EXCEEDED');
    const memErr = await prepareSceneBundle({ workshopId: '777102', itemDir, cacheDir, maxTotalDecodeBytes: 128 });
    assert.equal(memErr.ok, false); assert.equal(memErr.code, 'SCENE_MEMORY_LIMIT_EXCEEDED'); assert.equal(fs.existsSync(path.join(cacheDir, '777102')), false);
  } finally { rmSafe(tmp); }
});

// 10. P1-2: 多图层 parent 递归变换、可见性传递、多 pass 全有效贴图与非标准混合模式
test('10. P1-2: parent 递归位移/缩放/可见性传递、多 pass 贴图提取与非标准混合模式兼容', () => {
  const mkTex = (r) => { const b = Buffer.alloc(64); for (let i = 0; i < 16; i++) { b[i * 4] = r; b[i * 4 + 3] = 255; } return buildTexV5B3({ format: 0, payload: b }); };
  const sceneJson = {
    general: { orthogonalprojection: { width: 1920, height: 1080 } },
    objects: [
      { id: 1, name: 'GroupRoot', origin: '100 200 0', scale: '2 3 1', visible: true },
      { id: 2, name: 'ChildMultiPass', parent: 1, origin: '10 20 0', scale: '0.5 0.5 1', image: 'models/multi.json', visible: true },
      { id: 3, name: 'HiddenGroup', origin: '0 0 0', visible: false },
      { id: 4, name: 'HiddenChild', parent: 3, origin: '10 10 0', image: 'models/multi.json', visible: true },
    ],
  };
  const pkg = buildPkg('PKGV0022', [
    { name: 'scene.json', data: JSON.stringify(sceneJson) },
    { name: 'models/multi.json', data: JSON.stringify({ material: 'materials/multi.json' }) },
    { name: 'materials/multi.json', data: JSON.stringify({ passes: [{ blending: 'translucent', textures: [null, 'base_a'] }, { blending: 'linear_dodge', textures: ['glow_b'] }] }) },
    { name: 'materials/base_a.tex', data: mkTex(40) }, { name: 'materials/glow_b.tex', data: mkTex(220) },
  ]);
  const built = buildSceneBundleFromPkg(parsePkgBuffer(pkg), '888201');
  assert.equal(built.ok, true); assert.equal(built.bundle.layers.length, 2);
  assert.deepEqual(built.bundle.layers[0].origin, [120, 260, 0]); assert.deepEqual(built.bundle.layers[0].scale, [1, 1.5, 1]);
  assert.deepEqual(built.bundle.layers.map((l) => l.blending), ['normal', 'additive']);
});

// 11. P1-3: LRU 双槽保护 + media-stream 404/preview + scene-stage-webgl 404 封面降级与重解通知
test('11. P1-3: LRU 同时保护 dark/light 双槽，404 优雅降级 Steam preview 并通知重解', async () => {
  const tmp = mkTmpDir('prism-scene-p13-'); let svc = null;
  try {
    const cacheDir = path.join(tmp, 'lru');
    for (const [id, age] of [['1001', 300000], ['1002', 200000], ['1003', 100000]]) {
      const d = path.join(cacheDir, id); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'blob.png'), Buffer.alloc(4096, 1));
      const t = new Date(Date.now() - age); fs.utimesSync(d, t, t);
    }
    const lru = enforceSceneCacheLru(cacheDir, 9000, new Set(['1001', '1002']));
    assert.equal(lru.ok, true); assert.deepEqual(lru.evicted, ['1003']);
    assert.ok(fs.existsSync(path.join(cacheDir, '1001')) && fs.existsSync(path.join(cacheDir, '1002')));

    const workshopRoot = path.join(tmp, 'workshop'), sceneCacheDir = path.join(tmp, 'svc-cache');
    writeSceneWorkshopItem(workshopRoot, '910001', 'Dark Scene'); writeSceneWorkshopItem(workshopRoot, '910002', 'Light Scene');
    svc = createWallpaperService({ configPath: path.join(tmp, 'wp.json'), sceneCacheDir });
    await svc.handleRpc('authorize-steam', { path: workshopRoot }); await svc.handleRpc('scan-steam', {});
    const sDark = await svc.handleRpc('select-steam', { workshopId: '910001', slot: 'dark' });
    const sLight = await svc.handleRpc('select-steam', { workshopId: '910002', slot: 'light' });
    assert.equal(sDark.ok, true); assert.equal(sLight.ok, true);
    const previewUrl = sLight.config.slotMediaMeta.light.previewUrl, u = new URL(previewUrl);
    assert.match(previewUrl, /\/scene\/910002\/preview$/);
    assert.equal((await httpGetRaw({ port: Number(u.port), path: u.pathname, headers: { Host: u.host } })).status, 200);
    const r404 = await httpGetRaw({ port: Number(u.port), path: u.pathname.replace(/\/preview$/, '/missing.png'), headers: { Host: u.host } });
    assert.equal(r404.status, 404); assert.equal(r404.headers['x-prism-scene-missing'], '1');

    const gl = createMockWebgl2(), loadedSrcs = []; let missingNotified = null;
    class MockImg { set src(v) { this._src = v; loadedSrcs.push(v); this.onload?.(); } get src() { return this._src || ''; } }
    const fakeDoc = { documentElement: { getAttribute: () => '', style: { getPropertyValue: () => '' } }, createElement: () => createMockCanvas('webgl2', gl) };
    const fakeWin = { document: fakeDoc, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Image: MockImg, performance: { now: () => 1000 }, fetch: async () => ({ ok: false, status: 404 }) };
    const stage = sceneStageMod.createSceneStage({ window: fakeWin, document: fakeDoc, stageEl: { clientWidth: 1280, clientHeight: 720, appendChild() {} } });
    const res = await stage.loadBundle({ sceneId: '910002', sceneBundleUrl: 'http://127.0.0.1:43210/wallpaper/tok/1/scene/910002/bundle.json', previewUrl, onAssetMissing: (d) => { missingNotified = d; } });
    assert.equal(res.fallback, 'preview'); assert.equal(missingNotified?.sceneId, '910002');
    assert.ok(loadedSrcs.includes(previewUrl) && stage.getDebugState().drawnFrames >= 1);
    stage.destroy();
  } finally { if (svc) await svc.dispose(); rmSafe(tmp); }
});

// 12. P1-4 & P1-5: webglcontextrestored 完整重建 GL 资源 + 休眠/省电强制绘静态首帧后冻结 0fps
test('12. P1-4 & P1-5: webglcontextrestored 完整重建 GL 资源，休眠/省电强制绘静态首帧冻结 0fps', async () => {
  const gl = createMockWebgl2(); let progBuilds = 0, texCreates = 0, rafCalls = 0;
  const origP = gl.createProgram, origT = gl.createTexture;
  gl.createProgram = () => (++progBuilds, origP()); gl.createTexture = () => (++texCreates, origT());
  const listeners = new Map();
  const mockCanvas = { ...createMockCanvas('webgl2', gl), addEventListener: (e, f) => listeners.set(e, f), removeEventListener: (e) => listeners.delete(e) };
  class SyncImg { set src(v) { this._src = v; this.onload?.(); } get src() { return this._src || ''; } }
  const fakeDoc = { documentElement: { getAttribute: () => '', style: { getPropertyValue: () => '' } }, createElement: () => mockCanvas };
  const fakeWin = { document: fakeDoc, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Image: SyncImg, performance: { now: () => 2000 }, requestAnimationFrame: () => ++rafCalls, cancelAnimationFrame: () => {} };

  const built = buildSceneBundleFromPkg(parsePkgBuffer(buildSyntheticRichScenePkg()), '888401');
  const stage = sceneStageMod.createSceneStage({ window: fakeWin, document: fakeDoc, canvas: mockCanvas });
  stage.syncLifecycle({ eco: true, reducedMotion: true, paused: true });
  await stage.loadBundle({ sceneId: '888401', sceneBundle: built.bundle, sceneAssetBaseUrl: 'http://127.0.0.1:43210/wallpaper/tok/1/scene/888401' });
  const dSleep = stage.getDebugState();
  assert.equal(dSleep.sleeping, true); assert.equal(dSleep.rafActive, false); assert.equal(rafCalls, 0);
  assert.ok(dSleep.initialFrameDrawn && dSleep.drawnFrames >= 1 && gl._stats().drawCalls >= 4);

  const progBefore = progBuilds, texBefore = texCreates, drawsBefore = gl._stats().drawCalls;
  listeners.get('webglcontextlost')?.({ preventDefault() {} }); listeners.get('webglcontextrestored')?.();
  assert.ok(progBuilds > progBefore && texCreates >= texBefore + 6 && gl._stats().drawCalls > drawsBefore && stage.getDebugState().glRestores === 1);
  stage.destroy();
});

// 13. P1-6 & P2-10: Ch21 按有效槽按需注入与卸载、registry configKeys、Admire blur 退出与纯背景双击防护
test('13. P1-6 & P2-10: Ch21 有效槽判定与清理、自愈清理、configKeys 与 Admire blur/双击选区防护', async () => {
  const ch21 = cdp.findChannel('wallpaperScene'); assert.ok(ch21.configKeys.length >= 1);
  for (const k of ch21.configKeys) assert.equal(Object.prototype.hasOwnProperty.call(cdp.CONFIG_SCHEMA, k), true);

  const dualCfg = { enabled: true, syncLightDarkSlot: false, effectiveSlotKey: 'light', slotMediaMeta: { dark: { mediaType: 'scene' }, light: { mediaType: 'image' } } };
  assert.equal(isEffectiveSceneSlot(dualCfg), false);
  assert.equal(isEffectiveSceneSlot({ ...dualCfg, syncLightDarkSlot: true }), true);
  assert.equal(isEffectiveSceneSlot({ ...dualCfg, enabled: false }), false);

  const evals = [];
  const fakeEntry = { wallpaperSceneMounted: true, wallpaperRuntimeMounted: true, sidebarHostVerified: true, session: { closed: false, send: async (_m, p) => (evals.push(p.expression), { result: { value: { ok: true } } }) } };
  const fakeRpc = {
    getCdp: () => ({ WALLPAPER_SCENE_REMOVE_EXPRESSION: CHANNEL_TEARDOWN_MAP.wallpaperScene, readConfig: () => ({}) }),
    resolveTrustedBroadcastContextId: () => ({ ok: true, contextId: 1 }),
    sessionRegistry: { sessions: new Map([['w1', fakeEntry]]) },
    channelOrchestrator: { ensureWallpaperService: async () => ({ handleAction: async () => ({ ok: true, config: dualCfg }) }) },
  };
  await executeWallpaperRpc(fakeRpc, 'set-config', { enabled: true }, { entry: fakeEntry, broadcastAll: true });
  assert.equal(fakeEntry.wallpaperSceneMounted, false); assert.ok(evals.some((e) => e.includes('__agPrismSceneStage')));

  let cleaned = false;
  const healEntry = { wallpaperSceneMounted: true, session: { closed: false, evaluate: async () => ({ ok: true }) } };
  const healOrch = {
    isChannelEnabled: () => true, hasChannelFile: () => true, buildChannelExpr: () => '', ensureChannelExpr: () => '',
    ensureSettingsExpr: () => '', getChannelExpr: () => '', getChannelExprHash: () => '', getChannelCfgSig: () => 'on',
    replaceEntryNewDocScript: async () => '', healSingleChannelOnEntry: async () => false,
    swarmManager: { getMainFrameIsolatedContextIds: () => [], syncIsolatedHostI18n: async () => null, forceMainWorldHostI18nOffRescan: async () => null },
    services: { _lazyWallpaperService: { getConfigSync: () => dualCfg } },
    cleanupChannelOnEntry: async (e, sp) => { if (sp.id === 'wallpaperScene') { cleaned = true; e.wallpaperSceneMounted = false; } },
  };
  const plan = planChannelsForHeal(healOrch, healEntry, {}, { hasWallpaperScene: true }, Date.now());
  assert.equal(plan.items.find((i) => i.spec.id === 'wallpaperScene').needsCleanup, true);
  await healSecondaryChannels(healOrch, healEntry, {}, { hasWallpaperScene: true }, plan, { afterCh1Heal: false, now: Date.now() });
  assert.equal(cleaned, true); assert.equal(healEntry.wallpaperSceneMounted, false);

  let selText = '', attrVal = null;
  const rt = { destroyed: false, state: { enabled: true }, admireActive: false, admireKeyHeld: false, admireEnteredAt: 0, admireKeyDownAt: 0, lastRefractAt: 0 };
  const ctl = admireMod.createAdmireController({
    win: { getSelection: () => ({ toString: () => selText }) },
    doc: { activeElement: null, documentElement: { setAttribute: (_k, v) => { attrVal = v; }, removeAttribute: () => { attrVal = null; } } },
    rt, alive: () => true, clearT: () => {}, notify: () => {},
    isBrowserHoleActive: () => false, isReducedMotionActive: () => false, isPerformanceEcoMode: () => false, isEditableTarget: () => false,
  });
  const mkTarget = (tag, text, isHost) => ({ tagName: tag, textContent: text, childNodes: text ? [{ nodeType: 3, nodeValue: text }] : [], matches: () => isHost, closest: (s) => (s.includes('agy-shell') ? {} : null) });
  selText = ' '; ctl.onDocDblClick({ target: mkTarget('DIV', '', true) }); assert.equal(rt.admireActive, false);
  selText = ''; ctl.onDocDblClick({ target: mkTarget('P', 'Hello', false) }); assert.equal(rt.admireActive, false);
  ctl.onDocDblClick({ target: mkTarget('DIV', '', true) }); assert.equal(rt.admireActive, true); assert.equal(attrVal, '1');
  rt.admireKeyHeld = true; ctl.handleWindowBlur();
  assert.equal(rt.admireActive, false); assert.equal(rt.admireKeyHeld, false); assert.equal(attrVal, null);
});

// 14. Wave F: 流式 openPkgIndex 按需切片读取 + 多级 Mipmap / 单级超 4096 降采样 + TexFlags / TEXS0003
test('14. Wave F: 流式 openPkgIndex 按需切片、超 maxTexDim 多级 Mipmap / 单级降采样、TexFlags 与 TEXS0003 精灵帧表', async () => {
  const tmp = mkTmpDir('prism-scene-wf14-');
  try {
    const pkgPath = path.join(tmp, 'scene.pkg');
    const pkgBuf = buildSyntheticRichScenePkg();
    fs.writeFileSync(pkgPath, pkgBuf);
    const idx = await openPkgIndex(pkgPath);
    assert.equal(idx.ok, true);
    assert.equal(idx.version, 'PKGV0018');
    const sceneEnt = idx.entries.find((e) => e.name === 'scene.json');
    assert.ok(sceneEnt);
    const sceneRaw = await idx.readEntry(sceneEnt);
    assert.ok(Buffer.isBuffer(sceneRaw) && JSON.parse(sceneRaw.toString('utf8')).objects.length >= 4);
    await idx.close();

    // 构造多级 mipmap + TexFlags(NoInterpolation=1|ClampUVs=2|IsGif=4) + TEXS0003 精灵表
    const mip0Buf = Buffer.alloc(64 * 64 * 4, 100);
    const mip1Buf = Buffer.alloc(32 * 32 * 4, 210);
    const texi = Buffer.alloc(28);
    texi.writeInt32LE(0, 0); texi.writeInt32LE(1 | 2 | 4, 4);
    texi.writeInt32LE(64, 8); texi.writeInt32LE(64, 12); texi.writeInt32LE(64, 16); texi.writeInt32LE(64, 20);
    const texbHead = Buffer.alloc(12);
    texbHead.writeInt32LE(1, 0); texbHead.writeInt32LE(0, 4); texbHead.writeInt32LE(2, 8);
    const mkMip = (w, h, data) => {
      const hBuf = Buffer.alloc(20);
      hBuf.writeInt32LE(w, 0); hBuf.writeInt32LE(h, 4); hBuf.writeInt32LE(0, 8); hBuf.writeInt32LE(0, 12); hBuf.writeInt32LE(data.length, 16);
      return Buffer.concat([hBuf, data]);
    };
    const texsHead = Buffer.alloc(12);
    texsHead.writeInt32LE(2, 0); texsHead.writeInt32LE(32, 4); texsHead.writeInt32LE(32, 8);
    const mkFrame = (id, ft, x, y, w, h) => {
      const f = Buffer.alloc(32);
      f.writeInt32LE(id, 0); f.writeFloatLE(ft, 4); f.writeFloatLE(x, 8); f.writeFloatLE(y, 12);
      f.writeFloatLE(w, 16); f.writeFloatLE(0, 20); f.writeFloatLE(0, 24); f.writeFloatLE(h, 28);
      return f;
    };
    const multiMipTex = Buffer.concat([
      Buffer.from('TEXV0005\0', 'ascii'), Buffer.from('TEXI0001\0', 'ascii'), texi,
      Buffer.from('TEXB0003\0', 'ascii'), texbHead, mkMip(64, 64, mip0Buf), mkMip(32, 32, mip1Buf),
      Buffer.from('TEXS0003\0', 'ascii'), texsHead, mkFrame(0, 0.2, 0, 0, 32, 32), mkFrame(0, 0.2, 32, 0, 32, 32),
    ]);
    // 设 maxTexDim=48 触发自动选 mip1 (32x32)
    const decMip = decodeTexBuffer(multiMipTex, { maxTexDim: 48 });
    assert.equal(decMip.ok, true);
    assert.equal(decMip.mipIndex, 1); assert.equal(decMip.mipCount, 2);
    assert.deepEqual([decMip.width, decMip.height, decMip.origWidth, decMip.origHeight], [32, 32, 64, 64]);
    assert.deepEqual(decMip.texFlags, { raw: 7, noInterpolation: true, clampUVs: true, isGif: true, isVideoMp4: false });
    assert.equal(decMip.spritesheet?.version, 'TEXS0003');
    assert.equal(decMip.spritesheet?.frames.length, 2);

    // 单级 DXT1 超限 (16x16, maxTexDim=8) 走块内 2x 降采样不报 TEX_DIM_EXCEEDED
    const dxt16 = Buffer.alloc((16 / 4) * (16 / 4) * 8);
    for (let i = 0; i < 16; i++) { dxt16.writeUInt16LE(0xf800, i * 8); dxt16.writeUInt16LE(0xf800, i * 8 + 2); }
    const decSingle = decodeTexBuffer(buildTexV5B3({ format: 7, texWidth: 16, texHeight: 16, imageWidth: 16, imageHeight: 16, payload: dxt16 }), { maxTexDim: 8 });
    assert.equal(decSingle.ok, true);
    assert.deepEqual([decSingle.width, decSingle.height], [8, 8]);
  } finally { rmSafe(tmp); }
});

// 15. Wave F: 虚拟模型 / 内置纹理 / 静音黑方片过滤 / 多纹理防污染 / 关键帧 / 静态文本 / 负 scale 与 camera/bloom 透传
test('15. Wave F: 虚拟模型、内置纹理、静音黑方片过滤、多纹理防污染、关键帧、静态文本与完整元数据透传', () => {
  const mkTex = (r) => { const b = Buffer.alloc(64); for (let i = 0; i < 16; i++) { b[i * 4] = r; b[i * 4 + 3] = 255; } return buildTexV5B3({ format: 0, payload: b }); };
  const maskTex = buildTexV5B3({ format: 9, payload: Buffer.alloc(16, 180) });
  const sceneJson = {
    camera: { eye: '10 20 1', center: '10 20 0', up: '0 1 0' },
    general: { orthogonalprojection: { width: 1920, height: 1080 }, bloom: true, bloomstrength: 0.8 },
    objects: [
      {
        id: 1, name: 'MainFlipped', image: 'models/main.json', origin: '960 540 0', size: '1920 1080',
        scale: '-1 1 1', angles: '0 0 0.5', alignment: 'topleft', colorBlendMode: 11, visible: true,
        alpha: { value: 0.9, script: 'badScript()', animation: { options: { fps: 30, length: 60, mode: 'loop' }, c0: [{ frame: 0, value: 0.2 }, { frame: 60, value: 1.0 }] } },
        effects: [{ file: 'effects/opacity/effect.json', name: 'opacity', visible: true, passes: [{ constantshadervalues: { alpha: 0.8 }, textures: [null, 'masks/cutout_mask'] }] }],
      },
      { id: 2, name: 'AudioBarsSolid', image: 'models/util/solidlayer.json', visible: true, effects: [{ file: 'effects/workshop/123/simple_audio_bars/effect.json', visible: true }] },
      { id: 3, name: 'ComposeGroup', image: 'models/util/composelayer.json', size: '1920 1080', visible: true, effects: [{ file: 'effects/blurprecise/effect.json', visible: true, passes: [{ constantshadervalues: { scale: 2.0 } }] }] },
      { id: 4, name: 'FullscreenPost', image: 'models/util/fullscreenlayer.json', visible: true },
      { id: 5, name: 'StaticLabel', text: { value: 'Prism Title', script: 'return Date.now()' }, pointsize: 42, color: '1 0.9 0.8', origin: '500 300 0', visible: true },
    ],
  };
  const pkg = buildPkg('PKGV0022', [
    { name: 'scene.json', data: JSON.stringify(sceneJson) },
    { name: 'models/main.json', data: JSON.stringify({ material: 'materials/main.json' }) },
    // 同一 pass 含主贴图 + 副 mask 贴图，绝不能生成两个独立图层
    { name: 'materials/main.json', data: JSON.stringify({ passes: [{ blending: 'normal', textures: ['main_albedo', 'masks/cutout_mask', 'util/white'] }] }) },
    { name: 'materials/main_albedo.tex', data: mkTex(120) },
    { name: 'materials/masks/cutout_mask.tex', data: maskTex },
  ]);
  const built = buildSceneBundleFromPkg(parsePkgBuffer(pkg), '889001');
  assert.equal(built.ok, true);
  const { bundle } = built;
  assert.deepEqual(bundle.camera.eye, [10, 20, 1]);
  assert.equal(bundle.bloom.enabled, true);
  assert.equal(bundle.stats.skippedAudioVis, 1, '静音音频频谱 solidlayer 必须过滤');
  assert.equal(bundle.layers.filter((l) => l.name === 'MainFlipped').length, 1, '副贴图不得污染为独立图层');
  const mainL = bundle.layers.find((l) => l.name === 'MainFlipped');
  assert.deepEqual(mainL.scale, [-1, 1, 1], '必须保留负 scale 镜像符号');
  assert.equal(mainL.alignment, 'topleft');
  assert.equal(mainL.colorBlendMode, 11);
  assert.ok(mainL.maskAsset && mainL.extraAssets.length === 2);
  assert.equal(mainL.effects[0].type, 'opacity');
  assert.ok(mainL.animations?.alpha?.channels?.c0?.length === 2);
  assert.equal(JSON.stringify(bundle).includes('badScript'), false);
  assert.ok(bundle.layers.some((l) => l.layerKind === 'compose'));
  assert.ok(bundle.layers.some((l) => l.layerKind === 'fullscreen'));
  const txtL = bundle.layers.find((l) => l.layerKind === 'text');
  assert.equal(txtL?.text, 'Prism Title');
});

// 16. Wave F: WE .frag 安全宏转译 + 32 种混合模式 + Y-up 投影 + Ping-Pong FBO 特效链与安全回退
test('16. Wave F: WE .frag 转译与失败回退、32 种混合模式、Y-up 投影、关键帧/精灵 UV 与 FBO 特效管线', async () => {
  // 验证 Y-up 正交投影无 -ndc.y 翻转
  assert.equal(sceneWeGlslMod.STAGE_VERT_300.includes('gl_Position=vec4(ndc.x,ndc.y,0.0,1.0)'), true);
  assert.equal(sceneWeGlslMod.STAGE_VERT_300.includes('-ndc.y'), false);
  assert.equal(sceneWeGlslMod.BLEND_MODE_NAMES.length, 32);
  assert.ok(sceneWeGlslMod.BLEND_GLSL_FN.includes('applyColorBlend') && sceneWeGlslMod.BLEND_GLSL_FN.includes('m==22'));

  // WE .frag 宏转译验证（0 eval）
  const tr = sceneWeGlslMod.transpileWeFragToGlsl300(`
    // [COMBO] {"material":"ui_editor_properties_mode","combo":"MODE","type":"options"}
    varying vec2 v_TexCoord;
    void main() {
      float4 c = texSample2D(g_Texture0, v_TexCoord);
      float k = saturate(frac(g_Time));
      gl_FragColor = lerp(c, float4(1.0), k);
    }
  `, { MODE: 2, ENABLE_GLOW: true }, { uStrength: 0.5 });
  assert.ok(tr && tr.glsl300.includes('#version 300 es') && tr.glsl300.includes('#define MODE 2') && tr.glsl300.includes('#define ENABLE_GLOW 1'));
  assert.ok(tr.glsl300.includes('texture(g_Texture0') && tr.glsl300.includes('fract(g_Time)') && tr.glsl300.includes('mix(c, vec4(1.0), k)'));

  // 关键帧与精灵 UV 计算验证
  const kfVal = sceneStageMod.evalKeyframes({ fps: 30, length: 60, mode: 'loop', channels: { c0: [{ f: 0, v: 0 }, { f: 60, v: 100 }] } }, 1.0);
  assert.ok(Math.abs(kfVal.c0 - 50) < 0.01);
  const uv0 = sceneStageMod.calcSpriteUvRect({ frames: [{ x: 0, y: 0, width: 64, height: 64, frametime: 0.5 }, { x: 64, y: 0, width: 64, height: 64, frametime: 0.5 }] }, 128, 64, 0.75);
  assert.deepEqual(uv0, [0.5, 0, 0.5, 1]);

  // 完整 FBO Mock WebGL2：验证 Ping-Pong FBO 特效链 + 独立遮罩 + 自定义 Shader 编译失败静默跳过 + 32 混合 dst 拷贝
  const gl = createMockWebgl2();
  let fboBinds = 0, copyTexCalls = 0, failNextCustom = false;
  gl.FRAMEBUFFER = 0x8d40; gl.COLOR_ATTACHMENT0 = 0x8ce0; gl.UNPACK_FLIP_Y_WEBGL = 0x9240; gl.NEAREST = 0x2600;
  gl.createFramebuffer = () => ({ id: 99 });
  gl.deleteFramebuffer = () => {};
  gl.bindFramebuffer = () => { fboBinds++; };
  gl.framebufferTexture2D = () => {};
  gl.pixelStorei = () => {};
  gl.disable = () => {};
  gl.copyTexSubImage2D = () => { copyTexCalls++; };
  gl.shaderSource = (sh, src) => { sh._src = src; };
  gl.getShaderParameter = (sh) => !(failNextCustom && sh?._src?.includes('BROKEN_SYNTAX'));

  const pipe = sceneFboMod.createFboEffectsPipeline(gl, 2, () => gl.drawArrays(5, 0, 4), { id: 1 }, { id: 2 }, sceneWeGlslMod);
  assert.equal(pipe.supported, true);
  assert.equal(pipe.needsDstCopy(11), true, 'Overlay (11) 需要读取 dst 混合');
  assert.equal(pipe.needsDstCopy(0), false, 'Normal (0) 不需要 dst 拷贝');

  failNextCustom = true;
  const outTex = pipe.runEffects({ id: 10 }, [
    { type: 'opacity', _maskTex: { id: 21 }, passes: [{ params: { alpha: 0.9 }, combos: {} }] },
    { type: 'blurprecise', passes: [{ params: { scale: 2 }, combos: {} }] },
    { type: 'custom_shader', file: 'effects/broken/effect.json', fragSrc: 'void main(){ BROKEN_SYNTAX }', passes: [{ params: {}, combos: {} }] },
  ], 640, 360, 1.2, [0, 0], 'full');
  assert.ok(outTex && fboBinds >= 4, 'Ping-Pong FBO 应执行 opacity + 2-pass blur 且静默跳过损坏自定义 shader');
  assert.ok(pipe.copySceneToDst(640, 360) && copyTexCalls === 1);
  pipe.destroy();
});

// 17. Wave F: 粒子 Y-up 坐标翻转、spritetrail 拖尾、controlpointattract、oscillatealpha 与 TEXS 序列帧
test('17. Wave F: scene-particles.js Y-up 重力/速度翻转、拖尾、控制点吸引与 TEXS 序列帧', () => {
  const defs = sceneParticlesMod.normalizeParticlePresets([{
    name: 'WeSnow', source: 'particles/snow.json', origin: [960, 900, 0],
    renderer: { type: 'spritetrail', maxLength: 6, textureAsset: 'p.png', spritesheet: { frames: [{ x: 0, y: 0, width: 32, height: 32, frametime: 0.1 }] } },
    controlPoints: [{ id: 0, offset: [0, 0, 0] }],
    initializers: [{ name: 'velocityrandom', min: [-10, -80, 0], max: [10, -40, 0] }],
    operators: [
      { name: 'movement', gravity: [0, -30, 0], drag: 0.1 },
      { name: 'controlpointattract', controlPoint: 0, scale: 50, threshold: 400 },
      { name: 'oscillatealpha', frequencyMin: 1, frequencyMax: 2, scaleMin: 0.2, scaleMax: 1 },
      { name: 'oscillateposition', frequencyMin: 1, frequencyMax: 2, scaleMax: 12 },
    ],
  }], { width: 1920, height: 1080 });
  assert.equal(defs.length, 1);
  // WE Y-up 下负重力 -30 与负速度 -80..-40 翻转到 Canvas Y-down 后必须为正（向下坠落！）
  assert.equal(defs[0].gy, 30);
  assert.equal(defs[0].vyMin, 40);
  assert.equal(defs[0].vyMax, 80);
  assert.ok(defs[0].spawnBox.cy < 0.2, 'Y-up origin.y=900 应映射到屏幕上边缘附近');
  assert.equal(defs[0].isTrail, true);
  assert.ok(defs[0].attract && defs[0].oscAlpha && defs[0].oscPos);

  let strokeCalls = 0;
  const noop = () => {};
  const ctx2d = { globalCompositeOperation: 'source-over', globalAlpha: 1, strokeStyle: '', lineWidth: 1, setTransform: noop, clearRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, stroke: () => { strokeCalls++; } };
  const pLayer = sceneParticlesMod.createSceneParticleLayer({ canvas: createMockCanvas('2d', ctx2d), width: 1280, height: 720 });
  pLayer.configure({ ortho: { width: 1920, height: 1080 }, particles: [{
    name: 'WeTrail', source: 'particles/trail.json', origin: [960, 540, 0], maxCount: 20,
    renderer: { type: 'spritetrail', maxLength: 5 },
    initializers: [{ name: 'velocityrandom', min: [20, 20, 0], max: [40, 40, 0] }],
    operators: [{ name: 'movement', gravity: [0, -10, 0] }],
  }] });
  pLayer.stepAndRender(1000);
  pLayer.stepAndRender(1040);
  assert.ok(strokeCalls > 0, 'spritetrail 应绘制拖尾线段');
  pLayer.destroy();
});

// 18. Wave F 线 3 收口：openPkgIndex 硬常量钳制 + 超 4K R8/RG88/RGBA8888 边解码边盒式降采样
test('18. Wave F 收口: openPkgIndex/readEntry 硬上限钳制与超 4K R8/RG88/RGBA8888 边解码边盒式降采样', async () => {
  const tmp = mkTmpDir('prism-scene-wf18-');
  try {
    // 18A: openPkgIndex 与 readEntry 外部传入超大参数必须受硬常量钳制
    const verBuf = Buffer.from('PKGV0022', 'utf8');
    const hugeEntPkg = Buffer.alloc(8 + verBuf.length);
    hugeEntPkg.writeInt32LE(verBuf.length, 0);
    verBuf.copy(hugeEntPkg, 4);
    hugeEntPkg.writeInt32LE(MAX_PKG_ENTRIES + 1, 4 + verBuf.length);
    const hugeEntPath = path.join(tmp, 'huge-entries.pkg');
    fs.writeFileSync(hugeEntPath, hugeEntPkg);
    const rEnt = await openPkgIndex(hugeEntPath, {
      maxBytes: MAX_PKG_STREAM_BYTES * 10,
      maxEntries: MAX_PKG_ENTRIES * 10,
      maxEntryBytes: MAX_PKG_ENTRY_BYTES * 10,
    });
    assert.equal(rEnt.ok, false);
    assert.equal(rEnt.code, 'INVALID_ENTRY_COUNT');

    const okPath = path.join(tmp, 'ok.pkg');
    fs.writeFileSync(okPath, buildPkg('PKGV0022', [{ name: 'scene.json', data: '{"general":{},"objects":[]}' }]));
    const idx1 = await openPkgIndex(okPath, { maxEntryBytes: MAX_PKG_ENTRY_BYTES * 10 });
    assert.equal(idx1.ok, true);
    const overHard = await idx1.readEntry({ name: 'fake.bin', offset: 0, length: MAX_PKG_ENTRY_BYTES + 1 }, MAX_PKG_ENTRY_BYTES * 10);
    assert.equal(overHard.ok, false);
    assert.equal(overHard.code, 'PKG_ENTRY_TOO_LARGE');
    await idx1.close();

    const idx2 = await openPkgIndex(okPath, { maxEntryBytes: 8 });
    assert.equal(idx2.ok, true);
    const overOpt = await idx2.readEntry(idx2.entries[0], MAX_PKG_ENTRY_BYTES * 10);
    assert.equal(overOpt.ok, false);
    assert.equal(overOpt.code, 'PKG_ENTRY_TOO_LARGE');
    await idx2.close();

    // 18B: 超 4K (8192x8192) 单级 R8 边解码边盒式降采样（禁止分配 8192*8192*4=256MiB 全尺寸缓冲）
    const r8Payload = Buffer.alloc(8192 * 8192, 40);
    for (let y = 0; y < 128; y++) r8Payload.fill(200, y * 8192, y * 8192 + 64);
    const r8Tex = buildTexV5B3({ format: 9, texWidth: 8192, texHeight: 8192, imageWidth: 8192, imageHeight: 8192, payload: r8Payload });
    let maxAllocSeen = 0;
    const origAllocUnsafe = Buffer.allocUnsafe;
    Buffer.allocUnsafe = function patchedAllocUnsafe(size) {
      if (typeof size === 'number' && size > maxAllocSeen) maxAllocSeen = size;
      return origAllocUnsafe.call(Buffer, size);
    };
    let decR8, decRg88, decRgba;
    try {
      decR8 = decodeTexBuffer(r8Tex, { maxTexDim: 64, maxRgbaBytes: 1024 * 1024 });
      assert.equal(decR8.ok, true);
      assert.deepEqual([decR8.width, decR8.height, decR8.origWidth, decR8.origHeight], [64, 64, 8192, 8192]);
      assert.ok(maxAllocSeen <= 64 * 64 * 4 + 4096, `R8 8K 降采样不应分配全尺寸缓冲，实测最大分配=${maxAllocSeen}`);
      const pR8 = decodePngToRgba(decR8.data);
      // 左上 128x128 块左半(64列)=200、右半(64列)=40 => 均值 120
      assert.deepEqual([...pR8.rgba.subarray(0, 4)], [120, 120, 120, 255]);
      assert.deepEqual([...pR8.rgba.subarray(4, 8)], [40, 40, 40, 255]);

      // 超 4K 单级 RG88 (8192x8 -> shift=1 -> 4096x4，按 imageWidth=6000 等比裁为 3000x4)
      maxAllocSeen = 0;
      const rgPayload = Buffer.alloc(8192 * 8 * 2);
      const setRg = (x, y, r, g) => { const o = (y * 8192 + x) * 2; rgPayload[o] = r; rgPayload[o + 1] = g; };
      setRg(0, 0, 10, 20); setRg(1, 0, 30, 40); setRg(0, 1, 50, 60); setRg(1, 1, 70, 80);
      decRg88 = decodeTexBuffer(buildTexV5B3({ format: 8, texWidth: 8192, texHeight: 8, imageWidth: 6000, imageHeight: 8, payload: rgPayload }), { maxTexDim: 4096 });
      assert.equal(decRg88.ok, true);
      assert.deepEqual([decRg88.width, decRg88.height], [3000, 4]);
      assert.ok(maxAllocSeen <= 4096 * 4 * 4 + 4096, `RG88 超 4K 不应分配全尺寸 8192x8x4 缓冲，实测=${maxAllocSeen}`);
      const pRg = decodePngToRgba(decRg88.data);
      assert.deepEqual([...pRg.rgba.subarray(0, 4)], [40, 50, 128, 255]);

      // 超 4K 单级 RGBA8888 (8192x8 -> shift=1 -> 4096x4)
      maxAllocSeen = 0;
      const rgbaPayload = Buffer.alloc(8192 * 8 * 4);
      const setRgba = (x, y, r, g, b, a) => {
        const o = (y * 8192 + x) * 4;
        rgbaPayload[o] = r; rgbaPayload[o + 1] = g; rgbaPayload[o + 2] = b; rgbaPayload[o + 3] = a;
      };
      setRgba(0, 0, 20, 40, 60, 80); setRgba(1, 0, 60, 80, 100, 120);
      setRgba(0, 1, 100, 120, 140, 160); setRgba(1, 1, 140, 160, 180, 200);
      decRgba = decodeTexBuffer(buildTexV5B3({ format: 0, texWidth: 8192, texHeight: 8, imageWidth: 8192, imageHeight: 8, payload: rgbaPayload }), { maxTexDim: 4096 });
      assert.equal(decRgba.ok, true);
      assert.deepEqual([decRgba.width, decRgba.height], [4096, 4]);
      assert.ok(maxAllocSeen <= 4096 * 4 * 4 + 4096, `RGBA8888 超 4K 不应分配全尺寸缓冲，实测=${maxAllocSeen}`);
      const pRgba = decodePngToRgba(decRgba.data);
      assert.deepEqual([...pRgba.rgba.subarray(0, 4)], [80, 100, 120, 140]);
    } finally {
      Buffer.allocUnsafe = origAllocUnsafe;
    }
  } finally { rmSafe(tmp); }
});

// 19. Wave F 线 3 收口：>2048 FBO + LRU 6 对池淘汰 + fragSrc 哈希防碰撞 + compose 全屏回贴 + spritesheet 前置裁切 + 粒子圆头拖尾
test('19. Wave F 收口: >2048 FBO/LRU 池/fragSrc 哈希/Alpha 模糊/waterwaves/compose 回贴/spritesheet 裁切与圆头拖尾', async () => {
  const gl = createMockWebgl2();
  const texSizes = [], deletedFbos = [], deletedTexs = [], compiledFrags = [];
  let createdFbos = 0, createdProgs = 0;
  gl.FRAMEBUFFER = 0x8d40; gl.COLOR_ATTACHMENT0 = 0x8ce0; gl.UNPACK_FLIP_Y_WEBGL = 0x9240;
  gl.NEAREST = 0x2600; gl.MAX_TEXTURE_SIZE = 0x0d33;
  gl.getParameter = (p) => (p === gl.MAX_TEXTURE_SIZE ? 8192 : 0);
  const origCreateProg = gl.createProgram;
  gl.createProgram = () => (++createdProgs, origCreateProg());
  gl.createFramebuffer = () => ({ id: ++createdFbos });
  gl.deleteFramebuffer = (f) => { deletedFbos.push(f); };
  gl.deleteTexture = (t) => { deletedTexs.push(t); };
  gl.bindFramebuffer = () => {};
  gl.framebufferTexture2D = () => {};
  gl.pixelStorei = () => {};
  gl.disable = () => {};
  gl.copyTexSubImage2D = () => {};
  gl.texImage2D = (_t, _l, _i, w, h) => { if (typeof w === 'number' && typeof h === 'number') texSizes.push([w, h]); };
  gl.shaderSource = (sh, src) => { sh._src = src; if (src.includes('fragColor')) compiledFrags.push(src); };

  const pipe = sceneFboMod.createFboEffectsPipeline(gl, 2, () => gl.drawArrays(5, 0, 4), { id: 1 }, { id: 2 }, sceneWeGlslMod);
  // 验证 FX_FRAG_300 修复：Alpha 加权模糊、waterwaves 柔和位移 + tx.a 高光保护、color_grading 透明早退、kind==15 裁切 pass
  const fxFrag = compiledFrags.find((s) => s.includes('uFxKind==15'));
  assert.ok(fxFrag, 'FX_FRAG_300 必须包含 uFxKind==15 精灵单帧裁切 pass');
  assert.ok(fxFrag.includes('uP0.x*0.16') && fxFrag.includes('uP0.x*0.35*mask)*tx.a'), 'waterwaves 必须柔和位移且透明区不染灰白');
  assert.ok(fxFrag.includes('src.a<=0.002'), 'color_grading 必须对透明像素早退');
  assert.ok(fxFrag.includes('sumRgb/sumA'), 'blur 必须做 Alpha 加权模糊消除黑边');

  // 验证 >2048px（最高 4096）sceneDst / compose FBO 不再被 2048 截断；>maxTexSize（5K/超宽屏）sceneDst 安全跳过防边缘拉伸，compose 等比缩放保宽高比
  texSizes.length = 0;
  assert.ok(pipe.copySceneToDst(3840, 2160));
  assert.equal(pipe.beginCompose(3000, 2200), true);
  pipe.endCompose();
  assert.ok(pipe.copySceneToDst(4096, 2160));
  assert.equal(pipe.copySceneToDst(5120, 2880), null, '>maxTexSize (5120x2880) sceneDst 必须安全跳过，避免 copyTexSubImage2D 截断后边缘拉伸');
  assert.equal(pipe.needsDstCopy(11, 5120, 2880), false, '>maxTexSize 时 needsDstCopy(mode, w, h) 必须返回 false');
  assert.equal(pipe.beginCompose(5120, 2880), true);
  pipe.endCompose();
  assert.deepEqual(texSizes, [[3840, 2160], [3000, 2200], [4096, 2160], [4096, 2304]]);

  // 验证 Ping-Pong FBO LRU 池（上限 6 对=12 FBO，命中复用，第 7 种尺寸淘汰最久未用一对）
  const fxOpacity = [{ type: 'opacity', passes: [{ params: { alpha: 0.9 }, combos: {} }] }];
  const fboBase = createdFbos, delBase = deletedFbos.length;
  for (let i = 1; i <= 6; i++) pipe.runEffects({ id: 10 }, fxOpacity, 100 * i, 100, 0.5, [0, 0], 'full');
  assert.equal(createdFbos - fboBase, 12, '6 种不同分辨率应创建 6 对共 12 个 FBO');
  assert.equal(deletedFbos.length, delBase, '未超 6 对不应淘汰');
  // 再次访问第 1 种分辨率 (100x100) 应命中缓存且刷新 lastUsed，使 (200x100) 成为最久未用
  pipe.runEffects({ id: 10 }, fxOpacity, 100, 100, 0.6, [0, 0], 'full');
  assert.equal(createdFbos - fboBase, 12, '命中 LRU 池不得新建 FBO');
  // 加入第 7 种分辨率 (700x100) 应淘汰 (200x100) 一对并新建一对
  pipe.runEffects({ id: 10 }, fxOpacity, 700, 100, 0.7, [0, 0], 'full');
  assert.equal(deletedFbos.length - delBase, 2, '超出 6 对上限必须立即释放最久未用的一对 FBO');
  assert.equal(createdFbos - fboBase, 14);
  // 验证第 1 种 (100x100) 仍在池中未淘汰
  pipe.runEffects({ id: 10 }, fxOpacity, 100, 100, 0.8, [0, 0], 'full');
  assert.equal(createdFbos - fboBase, 14, '刷新过 lastUsed 的槽位应保留在池中');

  // 验证 getCustomProgram 缓存键加入 fragSrc 哈希，同 combos 不同源码不碰撞
  const progsBefore = createdProgs;
  const customA = { type: 'custom_shader', file: 'effects/shared/effect.json', fragSrc: 'void main(){ gl_FragColor=vec4(1.0,0.0,0.0,1.0); }', passes: [{ params: {}, combos: { MODE: 1 } }] };
  const customB = { type: 'custom_shader', file: 'effects/shared/effect.json', fragSrc: 'void main(){ gl_FragColor=vec4(0.0,1.0,0.0,1.0); }', passes: [{ params: {}, combos: { MODE: 1 } }] };
  pipe.runEffects({ id: 10 }, [customA], 100, 100, 0.9, [0, 0], 'full');
  pipe.runEffects({ id: 10 }, [customB], 100, 100, 1.0, [0, 0], 'full');
  assert.equal(createdProgs - progsBefore, 2, '同 file/combos 不同 fragSrc 必须编译为不同 Program');
  pipe.runEffects({ id: 10 }, [customA], 100, 100, 1.1, [0, 0], 'full');
  assert.equal(createdProgs - progsBefore, 2, '相同 fragSrc 应命中 Program 缓存');

  const delBeforeResize = deletedFbos.length;
  pipe.resize();
  assert.ok(deletedFbos.length - delBeforeResize >= 12, 'resize() 必须释放池中全部 FBO');
  pipe.destroy();

  // 验证 scene-stage-webgl.js：compose 全屏回贴 ortho 尺寸 + spritesheet 前置裁切 + onLost 释放 FBO 池
  const gl2 = createMockWebgl2();
  const draws = [], curU = {};
  let activeProg = null, stageDelFbos = 0;
  const listeners = new Map();
  gl2.FRAMEBUFFER = 0x8d40; gl2.COLOR_ATTACHMENT0 = 0x8ce0; gl2.UNPACK_FLIP_Y_WEBGL = 0x9240;
  gl2.NEAREST = 0x2600; gl2.MAX_TEXTURE_SIZE = 0x0d33;
  gl2.getParameter = (p) => (p === gl2.MAX_TEXTURE_SIZE ? 4096 : 0);
  gl2.createFramebuffer = () => ({ id: ++createdFbos });
  gl2.deleteFramebuffer = () => { stageDelFbos++; };
  gl2.bindFramebuffer = () => {};
  gl2.framebufferTexture2D = () => {};
  gl2.pixelStorei = () => {};
  gl2.disable = () => {};
  gl2.copyTexSubImage2D = () => {};
  gl2.useProgram = (p) => { activeProg = p; };
  gl2.uniform1i = (loc, v) => { if (loc?.name) curU[loc.name] = v; };
  gl2.uniform2f = (loc, a, b) => { if (loc?.name) curU[loc.name] = [a, b]; };
  gl2.uniform4f = (loc, a, b, c, d) => { if (loc?.name) curU[loc.name] = [a, b, c, d]; };
  gl2.drawArrays = () => { draws.push({ prog: activeProg, u: { ...curU } }); };
  const mockCanvas = { ...createMockCanvas('webgl2', gl2), addEventListener: (e, f) => listeners.set(e, f), removeEventListener: (e) => listeners.delete(e) };
  class SyncImg2 { set src(v) { this._src = v; this.onload?.(); } get src() { return this._src || ''; } }
  const fakeDoc = { documentElement: { getAttribute: () => '', style: { getPropertyValue: () => '' } }, createElement: () => mockCanvas };
  const fakeWin = { document: fakeDoc, innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 1, Image: SyncImg2, performance: { now: () => 3000 } };

  const stage = sceneStageMod.createSceneStage({ window: fakeWin, document: fakeDoc, canvas: mockCanvas });
  await stage.loadBundle({
    sceneId: '999001',
    sceneAssetBaseUrl: 'http://127.0.0.1:43210/scene/999001',
    sceneBundle: {
      ortho: { width: 1920, height: 1080 },
      layers: [
        { id: 'comp1', layerKind: 'compose', size: [320, 180], alignment: 'topleft', alpha: 1 },
        { id: 'kid1', parent: 'comp1', asset: 'kid.png', origin: [400, 300], size: [200, 200], alpha: 1 },
        {
          id: 'sp1', asset: 'sheet.png', origin: [960, 540], size: [128, 128], texWidth: 128, texHeight: 64, alpha: 1,
          spritesheet: { frames: [{ x: 0, y: 0, width: 64, height: 64, frametime: 1 }, { x: 64, y: 0, width: 64, height: 64, frametime: 1 }] },
          effects: [{ type: 'opacity', passes: [{ params: { alpha: 0.8 }, combos: {} }] }],
        },
      ],
      particles: [],
    },
  });
  draws.length = 0;
  stage.renderFrame(3100, true);
  // compose 回贴必须使用 ortho 全屏尺寸 [1920, 1080] 与居中 alignOff [0, 0]
  assert.ok(draws.some((d) => Array.isArray(d.u.uSize) && d.u.uSize[0] === 1920 && d.u.uSize[1] === 1080 && d.u.uAlignOff?.[0] === 0 && d.u.uAlignOff?.[1] === 0), 'compose 回贴必须使用 ortho 全屏尺寸而非 l.size 小方块');
  // spritesheet + effects 必须先执行 uFxKind==15 单帧裁切 pass，再执行 opacity，最终主屏绘制传 [0,0,1,1]
  const cropIdx = draws.findIndex((d) => d.u.uFxKind === 15);
  const opIdx = draws.findIndex((d, idx) => idx > cropIdx && d.u.uFxKind === 1);
  assert.ok(cropIdx >= 0 && opIdx > cropIdx, 'spritesheet + effects 必须先跑 uFxKind==15 前置裁切再跑特效');
  assert.deepEqual(draws[cropIdx].u.uP0, [0, 0, 0.5, 1]);
  const finalDraw = draws[draws.length - 1];
  assert.deepEqual(finalDraw.u.uUvRect, [0, 0, 1, 1], '裁切后回贴主屏 uUvRect 必须为 [0,0,1,1]');

  // onLost 清理 FBO 池资源
  stageDelFbos = 0;
  listeners.get('webglcontextlost')?.({ preventDefault() {} });
  assert.ok(stageDelFbos >= 2, 'webglcontextlost 必须释放 FBO 池资源');
  stage.destroy();

  // 验证 scene-particles.js：大尺寸 spritetrail 拖尾使用 lineCap='round'、lineJoin='round' 且线宽严格 <= 8
  const trailStrokes = [];
  const noop = () => {};
  const ctxTrail = {
    globalCompositeOperation: 'source-over', globalAlpha: 1, strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter',
    setTransform: noop, clearRect: noop, save: noop, restore: noop, beginPath: noop, moveTo: noop, lineTo: noop,
    stroke() { trailStrokes.push({ cap: this.lineCap, join: this.lineJoin, width: this.lineWidth, style: this.strokeStyle }); },
  };
  const pTrail = sceneParticlesMod.createSceneParticleLayer({ canvas: createMockCanvas('2d', ctxTrail), width: 1280, height: 720 });
  pTrail.configure({ ortho: { width: 1920, height: 1080 }, particles: [{
    name: 'YellowTrail', source: 'particles/trail.json', origin: [1600, 900, 0], maxCount: 8,
    renderer: { type: 'spritetrail', maxLength: 5 },
    initializers: [{ name: 'sizerandom', min: 64, max: 96 }, { name: 'velocityrandom', min: [30, 30, 0], max: [50, 50, 0] }],
    operators: [{ name: 'movement', gravity: [0, -10, 0] }],
  }] });
  pTrail.stepAndRender(1000);
  pTrail.stepAndRender(1040);
  assert.ok(trailStrokes.length >= 2, 'spritetrail 应绘制外晕+亮芯双层拖尾');
  for (const s of trailStrokes) {
    assert.equal(s.cap, 'round', '拖尾必须设置 lineCap=round 防纯色方块');
    assert.equal(s.join, 'round', '拖尾必须设置 lineJoin=round');
    assert.ok(s.width >= 1 && s.width <= 8, `拖尾线宽必须被钳制在 [1, 8]，实测=${s.width}`);
  }
  pTrail.destroy();
});

// 构造合成 MDLV 二进制网格（80B 顶点步长 + uint16 索引）
function buildSyntheticMdl({ version = 'MDLV0023', materialPath = 'materials/puppet.json', padBytes = 28, vertices, indices }) {
  const verBuf = Buffer.from(`${version}\0`, 'ascii');
  const hdr = Buffer.alloc(12);
  hdr.writeUInt32LE(0x01800009, 0); hdr.writeUInt32LE(1, 4); hdr.writeUInt32LE(1, 8);
  const matBuf = Buffer.from(`${materialPath}\0`, 'utf8');
  const pad = Buffer.alloc(padBytes, 0);
  const vb = Buffer.alloc(vertices.length * 80, 0);
  for (let i = 0; i < vertices.length; i++) {
    const [x, y, z, u, v] = vertices[i];
    const o = i * 80;
    vb.writeFloatLE(x, o); vb.writeFloatLE(y, o + 4); vb.writeFloatLE(z || 0, o + 8);
    vb.writeUInt32LE(0, o + 40); vb.writeFloatLE(1, o + 56);
    vb.writeFloatLE(u, o + 72); vb.writeFloatLE(v, o + 76);
  }
  const vHead = Buffer.alloc(8);
  vHead.writeUInt32LE(0x0180000f, 0); vHead.writeUInt32LE(vb.length, 4);
  const ib = Buffer.alloc(indices.length * 2);
  for (let i = 0; i < indices.length; i++) ib.writeUInt16LE(indices[i], i * 2);
  const iHead = Buffer.alloc(4);
  iHead.writeUInt32LE(ib.length, 0);
  return Buffer.concat([verBuf, hdr, matBuf, pad, vHead, vb, iHead, ib]);
}

// 20. Wave G: parseMdlBuffer 真实 80B 顶点/UV Y 翻转与严格越界/版本/上限拒收
test('20. Wave G: parseMdlBuffer 80B 顶点步长、UV Y 翻转及未知版本/越界索引/超限顶点拒收', () => {
  const verts = [[-100, -50, 0, 0.0, 0.25], [100, -50, 0, 1.0, 0.25], [0, 80, 0, 0.5, 0.75]];
  const idxs = [0, 1, 2];
  for (const version of ['MDLV0021', 'MDLV0023']) {
    const mdl = parseMdlBuffer(buildSyntheticMdl({ version, vertices: verts, indices: idxs }));
    assert.equal(mdl.ok, true, `${version} 应解析成功`);
    assert.equal(mdl.version, version);
    assert.equal(mdl.vertexCount, 3);
    assert.equal(mdl.indexCount, 3);
    assert.deepEqual(mdl.bounds, { minX: -100, minY: -50, maxX: 100, maxY: 80 });
    const vbRaw = Buffer.from(mdl.vb64, 'base64');
    assert.equal(vbRaw.length, 3 * 16);
    assert.ok(Math.abs(vbRaw.readFloatLE(0) - (-100)) < 1e-4);
    assert.ok(Math.abs(vbRaw.readFloatLE(4) - (-50)) < 1e-4);
    assert.ok(Math.abs(vbRaw.readFloatLE(8) - 0.0) < 1e-4);
    assert.ok(Math.abs(vbRaw.readFloatLE(12) - 0.75) < 1e-4, 'v=0.25 经 1-v 翻转应为 0.75');
    assert.ok(Math.abs(vbRaw.readFloatLE(2 * 16 + 12) - 0.25) < 1e-4, 'v=0.75 经 1-v 翻转应为 0.25');
    const ibRaw = Buffer.from(mdl.ib64, 'base64');
    assert.deepEqual([ibRaw.readUInt16LE(0), ibRaw.readUInt16LE(2), ibRaw.readUInt16LE(4)], [0, 1, 2]);
  }
  assert.equal(parseMdlBuffer(buildSyntheticMdl({ version: 'MDLV0099', vertices: verts, indices: idxs })).code, 'MDL_UNSUPPORTED_VERSION');
  assert.equal(parseMdlBuffer(buildSyntheticMdl({ vertices: verts, indices: [0, 1, 3] })).code, 'MDL_INDEX_OUT_OF_RANGE');
  assert.equal(parseMdlBuffer(buildSyntheticMdl({ vertices: verts.slice(0, 2), indices: [0, 1, 0] })).code, 'MDL_VERTEX_LIMIT_EXCEEDED');
  assert.equal(parseMdlBuffer(buildSyntheticMdl({ vertices: verts, indices: idxs }), { maxVertices: 2 }).code, 'MDL_VERTEX_LIMIT_EXCEEDED');
  assert.equal(parseMdlBuffer(buildSyntheticMdl({ vertices: [[NaN, 0, 0, 0, 0], [1, 0, 0, 1, 0], [0, 1, 0, 0.5, 1]], indices: idxs })).code, 'MDL_NON_FINITE_VERTEX');
});

// 21. Wave G: buildSceneBundleFromPkg(.Async) .mdl Bind Pose 提取与零散架硬门禁
test('21. Wave G: .mdl Bind Pose 网格提取、schemaVersion=3 与坏 .mdl 零散架硬门禁', async () => {
  assert.equal(SCENE_BUNDLE_SCHEMA_VERSION, 3);
  const mkTex = (r) => { const b = Buffer.alloc(64); for (let i = 0; i < 16; i++) { b[i * 4] = r; b[i * 4 + 3] = 255; } return buildTexV5B3({ format: 0, payload: b }); };
  const goodMdl = buildSyntheticMdl({ vertices: [[-50, -50, 0, 0, 0], [50, -50, 0, 1, 0], [0, 50, 0, 0.5, 1]], indices: [0, 1, 2] });
  const badMdl = buildSyntheticMdl({ version: 'MDLV0099', vertices: [[-50, -50, 0, 0, 0], [50, -50, 0, 1, 0], [0, 50, 0, 0.5, 1]], indices: [0, 1, 2] });

  const makePuppetPkg = (mdlData) => buildPkg('PKGV0022', [
    { name: 'scene.json', data: JSON.stringify({ general: { orthogonalprojection: { width: 1920, height: 1080 } }, objects: [{ id: 1, name: 'CharPuppet', image: 'models/char.json', origin: '960 540 0', scale: '1 1 1', visible: true }] }) },
    { name: 'models/char.json', data: JSON.stringify({ material: 'materials/char.json', puppet: 'models/char.mdl' }) },
    { name: 'materials/char.json', data: JSON.stringify({ passes: [{ blending: 'normal', textures: ['char_atlas'] }] }) },
    { name: 'materials/char_atlas.tex', data: mkTex(180) },
    ...(mdlData ? [{ name: 'models/char.mdl', data: mdlData }] : []),
  ]);

  // 正常 .mdl（同步 & 异步双路径）
  const parsedGood = parsePkgBuffer(makePuppetPkg(goodMdl));
  for (const res of [buildSceneBundleFromPkg(parsedGood, '950001'), await buildSceneBundleFromPkgAsync(parsedGood, '950001')]) {
    assert.equal(res.ok, true);
    assert.equal(res.bundle.schemaVersion, 3);
    assert.equal(res.bundle.puppetFallback, false);
    assert.equal(res.bundle.stats.puppetMeshCount, 1);
    assert.equal(res.bundle.stats.puppetFallbackCount, 0);
    assert.equal(res.bundle.layers.length, 1);
    assert.equal(res.bundle.layers[0].mesh?.vc, 3);
    assert.equal(res.bundle.layers[0].mesh?.ic, 3);
    assert.ok(res.bundle.layers[0].mesh?.vb64 && res.bundle.layers[0].mesh?.ib64);
  }

  // 坏 .mdl 与缺失 .mdl：绝不输出散件矩形，置 puppetFallback=true
  for (const rawPkg of [makePuppetPkg(badMdl), makePuppetPkg(null)]) {
    const parsedBad = parsePkgBuffer(rawPkg);
    for (const res of [buildSceneBundleFromPkg(parsedBad, '950002'), await buildSceneBundleFromPkgAsync(parsedBad, '950002')]) {
      assert.equal(res.ok, true);
      assert.equal(res.bundle.puppetFallback, true);
      assert.ok(res.bundle.fallbackReason);
      assert.equal(res.bundle.stats.puppetFallbackCount, 1);
      assert.equal(res.bundle.stats.puppetMeshCount, 0);
      assert.equal(res.bundle.layers.length, 0, '损坏/缺失 .mdl 严禁将散件图集作为普通矩形推入 layers');
    }
  }
});

// 22. Wave G: foliagesway/waterripple 原版公式 + colorkey 注释 material 绑定 + camOffset 保护 + 粒子缩放柔化 + WebGL2 drawElements & puppetFallback
test('22. Wave G: 原版公式校准、colorkey 注释映射、camOffset 护栏、粒子缩放柔化与 Indexed Mesh 绘制', async () => {
  // 22A: foliagesway 二次方标度 & waterripple 优先 ripplestrength 二次方 & camOffset 背景余量钳制
  const normA = sceneWeGlslMod.normalizeSceneBundle({
    ortho: { width: 3840, height: 2160 },
    camera: { eye: [111.65, -87.54, 0], center: [111.65, -87.54, -1], up: [0, 1, 0] },
    layers: [{
      id: 'bg', asset: 'bg.png', origin: [1920, 1080], size: [3840, 2160], scale: [1, 1], alpha: 1,
      effects: [
        { type: 'foliagesway', passes: [{ params: { strength: 0.4, speed: 1.2 }, combos: {} }] },
        { type: 'waterripple', passes: [{ params: { ripplestrength: 0.1, scale: 1.0, animationspeed: 0.15 }, combos: {} }] },
      ],
    }],
  }, 'http://127.0.0.1:43210/scene/1');
  assert.deepEqual(normA.camOffset, [0, 0], '铺满背景余量不足时 camOffset 必须钳制归零防露灰边');
  assert.deepEqual(normA.camera.eye, [111.65, -87.54, 0], '原始 camera.eye 元数据必须透传保留');
  assert.ok(Math.abs(normA.layers[0].fx.shake[0] - 0.0008) < 1e-6, `foliagesway 0.4^2*0.005 应为 0.0008，实测=${normA.layers[0].fx.shake[0]}`);
  assert.ok(Math.abs(normA.layers[0].fx.water[0] - 0.01) < 1e-6, `waterripple 0.1^2 应为 0.01，实测=${normA.layers[0].fx.water[0]}`);

  // 有足够背景覆盖余量时保留合理 camOffset 并钳制超限分量
  const normB = sceneWeGlslMod.normalizeSceneBundle({
    ortho: { width: 1920, height: 1080 },
    camera: { eye: [300, -50, 1] },
    layers: [{ id: 'bg', asset: 'bg.png', origin: [960, 540], size: [2320, 1280], scale: [1, 1], alpha: 1 }],
  }, 'http://127.0.0.1:43210/scene/2');
  assert.deepEqual(normB.camOffset, [200, -50], '背景余量 [200,100] 应钳制 X 到 200 并保留 Y=-50');

  // 22B: colorkey.frag 注释 material 映射与 default 回落
  const colorkeySrc = `
    varying vec2 v_TexCoord;
    uniform sampler2D g_Texture0; // {"hidden":true}
    uniform float g_KeyAlpha; // {"material":"alpha","default":0}
    uniform float g_KeyFuzz; // {"material":"fuzziness","default":0}
    uniform float g_KeyTolerance; // {"material":"tolerance","default":0.1}
    uniform vec3 g_KeyColor; // {"material":"color","type":"color","default":"1 1 1"}
    void main() { gl_FragColor = texSample2D(g_Texture0, v_TexCoord); }
  `;
  const trCk = sceneWeGlslMod.transpileWeFragToGlsl300(colorkeySrc, { FLATTEN: 1 }, { alpha: 0.32, fuzziness: 0.02, color: '0.5 0.6 0.7' });
  assert.ok(trCk);
  assert.equal(trCk.boundParams.g_KeyAlpha, 0.32);
  assert.equal(trCk.boundParams.g_KeyFuzz, 0.02);
  assert.equal(trCk.boundParams.g_KeyTolerance, 0.1, '缺失的 tolerance 应回落至注释 default=0.1');
  assert.deepEqual(trCk.boundParams.g_KeyColor, [0.5, 0.6, 0.7]);

  // 22C: scene-fbo-effects.js waterripple 宽高比与 0.35 高光 + foliagesway/waterripple uniform 实测
  const glFbo = createMockWebgl2();
  const fboFrags = [], fboU = {}, fboDraws = [];
  glFbo.FRAMEBUFFER = 0x8d40; glFbo.COLOR_ATTACHMENT0 = 0x8ce0; glFbo.MAX_TEXTURE_SIZE = 0x0d33;
  glFbo.getParameter = () => 4096;
  glFbo.createFramebuffer = () => ({ id: 1 }); glFbo.deleteFramebuffer = () => {};
  glFbo.bindFramebuffer = () => {}; glFbo.framebufferTexture2D = () => {}; glFbo.disable = () => {};
  glFbo.shaderSource = (s, src) => { s._src = src; if (src.includes('uFxKind==5')) fboFrags.push(src); };
  glFbo.uniform1i = (l, v) => { if (l?.name) fboU[l.name] = v; };
  glFbo.uniform4f = (l, a, b, c, d) => { if (l?.name) fboU[l.name] = [a, b, c, d]; };
  glFbo.drawArrays = () => { fboDraws.push({ kind: fboU.uFxKind, p0: fboU.uP0?.slice() }); };
  const fboPipe = sceneFboMod.createFboEffectsPipeline(glFbo, 2, () => glFbo.drawArrays(), { id: 1 }, { id: 2 }, sceneWeGlslMod);
  assert.ok(fboFrags[0]?.includes('vec2(uRes.y/max(uRes.x,1.0),1.0)'), 'waterripple 必须含宽高比校正');
  assert.ok(fboFrags[0]?.includes('no.x+no.y)*uP0.x*0.35*mask'), 'waterripple 高光系数必须降至 0.35');
  fboPipe.runEffects({ id: 9 }, [
    { type: 'foliagesway', passes: [{ params: { strength: 0.4 }, combos: {} }] },
    { type: 'waterripple', passes: [{ params: { ripplestrength: 0.1, scale: 1.0 }, combos: {} }] },
  ], 1280, 720, 1.0, [0, 0], 'full');
  assert.ok(Math.abs(fboDraws[0].p0[0] - 0.0008) < 1e-6);
  assert.ok(Math.abs(fboDraws[1].p0[0] - 0.01) < 1e-6);
  fboPipe.destroy();

  // 22D: 粒子 orthoScale 缩放与无贴图 soft 柔和化
  const gradCalls = [], stopAlphas = [];
  const noop = () => {};
  const ctxSoft = {
    globalCompositeOperation: 'source-over', globalAlpha: 1, fillStyle: '',
    setTransform: noop, clearRect: noop, beginPath: noop, arc: noop, fill: noop,
    createRadialGradient(_x0, _y0, _r0, _x1, _y1, r1) {
      gradCalls.push(r1);
      return { addColorStop(t, s) { if (t === 0) { const m = /,([0-9.]+)\)$/.exec(s); if (m) stopAlphas.push(Number(m[1])); } } };
    },
  };
  const pSoft = sceneParticlesMod.createSceneParticleLayer({ canvas: createMockCanvas('2d', ctxSoft), width: 1280, height: 720 });
  pSoft.configure({
    ortho: { width: 3840, height: 2160 },
    particles: [{
      name: 'CyanHalo', source: 'particles/halo.json', maxCount: 10, origin: [1920, 1080, 0],
      renderer: { type: 'sprite', textureAsset: null },
      initializers: [{ name: 'sizerandom', min: 60, max: 60 }, { name: 'alpharandom', min: 1, max: 1 }, { name: 'lifetimerandom', min: 10, max: 10 }],
      operators: [{ name: 'alphafade', fadeInTime: 0, fadeOutTime: 1 }],
    }],
  });
  assert.ok(Math.abs(pSoft.getStats().orthoScale - 1 / 3) < 1e-4, '3840x2160 -> 1280x720 的 orthoScale 应为 1/3');
  pSoft.stepAndRender(1000);
  assert.ok(gradCalls.length > 0 && gradCalls.every((r) => r <= 12.5), `无贴图 soft 粒子经 orthoScale(1/3)*0.55 缩放后半径应 <= 12.5，实测最大=${Math.max(...gradCalls)}`);
  assert.ok(stopAlphas.length > 0 && stopAlphas.every((a) => a <= 0.46), `无贴图 soft 粒子透明度应柔和至 <= 0.45，实测最大=${Math.max(...stopAlphas)}`);
  pSoft.destroy();

  // 22E: scene-stage-webgl.js WebGL2 drawElements 网格绘制 + VAO/EBO 状态隔离 + 释放 _vbo/_ibo + puppetFallback 预览兜底
  const glMesh = createMockWebgl2();
  const elemCalls = [], arrDraws = [], delBufs = [], uLog = {}, glState = { vao: null, ab: null, eab: null };
  const qVao = { id: 'quad-vao' };
  glMesh.ARRAY_BUFFER = 0x8892; glMesh.ELEMENT_ARRAY_BUFFER = 0x8893; glMesh.TRIANGLES = 4; glMesh.TRIANGLE_STRIP = 5; glMesh.UNSIGNED_SHORT = 0x1403;
  glMesh.createVertexArray = () => qVao;
  glMesh.bindVertexArray = (v) => { glState.vao = v; };
  glMesh.bindBuffer = (t, b) => { if (t === glMesh.ARRAY_BUFFER) glState.ab = b; else if (t === glMesh.ELEMENT_ARRAY_BUFFER) glState.eab = b; };
  glMesh.uniform1f = (l, v) => { if (l?.name) uLog[l.name] = v; };
  glMesh.deleteBuffer = (b) => { delBufs.push(b); };
  glMesh.drawArrays = (mode, first, count) => { arrDraws.push({ mode, first, count, vao: glState.vao, meshMode: uLog.uMeshMode }); };
  glMesh.drawElements = (mode, count, type, off) => { elemCalls.push({ mode, count, type, off, vao: glState.vao, ab: glState.ab, eab: glState.eab, meshMode: uLog.uMeshMode }); };
  class SyncImg3 { set src(v) { this._src = v; this.onload?.(); } get src() { return this._src || ''; } }
  const fakeDoc3 = { documentElement: { getAttribute: () => '', style: { getPropertyValue: () => '' } }, createElement: () => createMockCanvas('2d', ctxSoft) };
  const fakeWin3 = { document: fakeDoc3, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, Image: SyncImg3, __agPrismSceneParticles: sceneParticlesMod, performance: { now: () => 4000 } };
  const stageMesh = sceneStageMod.createSceneStage({ window: fakeWin3, document: fakeDoc3, canvas: createMockCanvas('webgl2', glMesh) });
  const mdlParsed = parseMdlBuffer(buildSyntheticMdl({ vertices: [[-80, -80, 0, 0, 0], [80, -80, 0, 1, 0], [0, 80, 0, 0.5, 1]], indices: [0, 1, 2] }));
  await stageMesh.loadBundle({
    sceneId: '950010', sceneAssetBaseUrl: 'http://127.0.0.1:43210/scene/950010',
    sceneBundle: {
      ortho: { width: 1920, height: 1080 },
      layers: [
        { id: 'puppet1', asset: 'atlas1.png', origin: [960, 540], size: [256, 256], scale: [1, 1], alpha: 1, mesh: { vc: mdlParsed.vertexCount, ic: mdlParsed.indexCount, vb64: mdlParsed.vb64, ib64: mdlParsed.ib64 } },
        { id: 'quad1', asset: 'bg.png', origin: [960, 540], size: [1920, 1080], scale: [1, 1], alpha: 1 },
        { id: 'puppet2', asset: 'atlas2.png', origin: [960, 540], size: [256, 256], scale: [1, 1], alpha: 1, mesh: { vc: mdlParsed.vertexCount, ic: mdlParsed.indexCount, vb64: mdlParsed.vb64, ib64: mdlParsed.ib64 } },
      ],
      particles: [],
    },
  });
  elemCalls.length = 0; arrDraws.length = 0;
  stageMesh.renderFrame(4100, true);
  assert.equal(elemCalls.length, 2, '两个 mesh 图层应各调用一次 drawElements');
  assert.equal(arrDraws.length, 1, '中间 quad 图层应调用 drawArrays');
  assert.equal(elemCalls[0].vao, null, 'drawMesh 必须解绑 quad VAO');
  assert.ok(elemCalls[0].ab && elemCalls[0].eab && elemCalls[0].meshMode === 1);
  assert.equal(arrDraws[0].vao, qVao, 'mesh -> quad 必须恢复绑定 quad VAO 且 uMeshMode=0');
  assert.equal(arrDraws[0].meshMode, 0);
  assert.equal(elemCalls[1].vao, null, 'quad -> mesh 必须再次解绑 VAO 且 uMeshMode=1');
  assert.equal(elemCalls[1].meshMode, 1);

  // 客户端 decodeMesh 越界/NaN 拦截（禁止回退平铺 Quad，直接置 puppetFallback）
  for (const badMesh of [
    { v: [0, 0, 0, 0, 10, 0, 1, 0, 0, 10, 0.5, 1], i: [0, 1, 65536] },
    { v: [NaN, 0, 0, 0, 10, 0, 1, 0, 0, 10, 0.5, 1], i: [0, 1, 2] },
  ]) {
    const nb = sceneWeGlslMod.normalizeSceneBundle({
      ortho: { width: 1920, height: 1080 },
      layers: [{ id: 'badMesh', asset: 'atlas.png', origin: [960, 540], size: [256, 256], mesh: badMesh }],
    }, 'http://127.0.0.1:43210/scene/bad');
    assert.equal(nb.layers.length, 0, '非法 mesh 绝不能回退为普通 Quad');
    assert.equal(nb.puppetFallback, true);
  }

  // puppetFallback=true 时仅加载预览图并保留原版粒子层，绝不渲染残缺骨架
  const previewUrl = 'http://127.0.0.1:43210/scene/950011/preview';
  const loadedUrls = [];
  class TrackImg { set src(v) { this._src = v; loadedUrls.push(v); this.onload?.(); } get src() { return this._src || ''; } }
  fakeWin3.Image = TrackImg;
  const delBeforeFb = delBufs.length;
  await stageMesh.loadBundle({
    sceneId: '950011', sceneAssetBaseUrl: 'http://127.0.0.1:43210/scene/950011', previewUrl,
    sceneBundle: {
      ortho: { width: 1920, height: 1080 }, puppetFallback: true, fallbackReason: 'MDL_UNSUPPORTED_VERSION',
      layers: [{ id: 'broken-atlas', asset: 'broken.png', origin: [960, 540], size: [512, 512], alpha: 1 }],
      particles: [{ preset: 'snow', maxCount: 12 }],
    },
  });
  assert.ok(delBufs.length - delBeforeFb >= 2, '切换/释放场景时必须 deleteBuffer 清理 mesh _vbo/_ibo');
  assert.deepEqual(loadedUrls, [previewUrl], 'puppetFallback 必须仅加载 previewUrl 而绝不加载散件图集');
  assert.equal(stageMesh.getDebugState().fallbackActive, true);
  assert.equal(stageMesh.getDebugState().layerCount, 1);
  assert.ok(stageMesh.getDebugState().particles && stageMesh.getDebugState().particles.emitterCount === 1, 'puppetFallback 必须保留原版粒子层');
  stageMesh.destroy();
});
