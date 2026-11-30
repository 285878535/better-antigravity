import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { getDlcState, installLocalEngineDlc } from '../src/daemon/dlc-manager-service.mjs';
import { executePrismDockAction } from '../src/daemon/prism-dock-rpc.mjs';
import { createWallpaperService } from '../vendor/wallpaper/wallpaper-service.mjs';
import { validateBakedSceneVideoPath } from '../vendor/wallpaper/media-stream.mjs';
import { buildWeApplyPropertiesPayload, parseWeProjectProperties } from '../src/daemon/wallpaper-we-properties.mjs';
import { computePropertiesHash } from '../src/daemon/wallpaper-we-bridge.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const { buildWePropsBundleExpression } = require(path.join(ROOT, 'src', 'channels', 'builders-prism-dock.cjs'));

function makeTmp(prefix = 'prism-we-dlc-') {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

function makeSampleMp4(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const buf = Buffer.alloc(64, 0);
  buf.writeUInt32BE(24, 0);
  buf.write('ftypmp42', 4, 'ascii');
  fs.writeFileSync(filePath, buf);
}

test('installLocalEngineDlc 零网络本地安装 + non-win32/非法ID拦截', async () => {
  const tmp = makeTmp();
  try {
    assert.equal(installLocalEngineDlc('unknown-pack', { baseDir: tmp, platform: 'win32' }).ok, false);
    assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, platform: 'darwin' }).error, 'unsupported_platform');

    const res = installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, platform: 'win32' });
    assert.equal(res.ok, true);
    assert.equal(res.id, 'wallpaper-scene-engine');
    assert.equal(fs.existsSync(path.join(tmp, 'dlc', 'wallpaper-scene-engine', 'manifest.json')), true);

    const state = await getDlcState({ baseDir: tmp, showDownloadableContent: false });
    assert.equal(state.installed.some((p) => p.id === 'wallpaper-scene-engine' && p.kind === 'engine-dlc'), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Prism Dock RPC: dlc-install / we-scene-props-open / dlc-uninstall 全链路与回退 obsidian-caustics', async () => {
  const tmp = makeTmp('prism-dock-we-dlc-');
  const dlcDir = path.join(tmp, 'dlc');
  const wpCfgPath = path.join(tmp, 'obsidian-prism-wallpaper.json');
  const renderedDir = path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache');
  const cachedMp4 = path.join(renderedDir, '778899_abc123.mp4');
  makeSampleMp4(cachedMp4);
  fs.writeFileSync(wpCfgPath, JSON.stringify({
    enabled: true,
    mediaType: 'scene',
    mediaPath: cachedMp4,
    bakedScene: true,
    slots: {
      dark: { source: { kind: 'steam', steamId: '778899' }, mediaType: 'scene', bakedScene: true },
      light: { source: { kind: 'builtin', builtinId: 'daylight-blinds' } },
    },
  }, null, 2));

  const dom = createSettingsMiniDom();
  const sandbox = { window: null, globalThis: null, document: dom.doc };
  sandbox.window = sandbox.globalThis = sandbox;
  let refreshCount = 0;

  const ctx = {
    baseDir: tmp,
    configDir: tmp,
    dlcDir,
    dlcOpts: { baseDir: tmp, dlcDir, platform: 'win32' },
    weBridgeOpts: { platform: 'win32', execFileImpl: (_f, _a, _o, cb) => cb(new Error('mock'), '', '') },
    readConfig: () => ({ language: 'zh-CN', showDownloadableContent: true }),
    broadcastConfigRefresh: async () => { refreshCount += 1; },
    evaluateInHost: async (expr) => vm.runInNewContext(expr, sandbox),
  };

  try {
    const inst = await executePrismDockAction('dlc-install', { packId: 'wallpaper-scene-engine', localBridge: true }, ctx);
    assert.equal(inst.ok, true);
    assert.ok(refreshCount >= 1);

    const open1 = await executePrismDockAction('we-scene-props-open', {}, ctx);
    assert.equal(open1.ok, true);
    assert.equal(open1.injected, true);
    assert.equal(open1.hasWeProps, true);
    assert.equal(typeof sandbox.__agPrismDockWeProps?.mountSceneSlot, 'function');

    const open2 = await executePrismDockAction('we-scene-props-open', {}, ctx);
    assert.equal(open2.ok, true);
    assert.equal(open2.reused, true);

    const uninst = await executePrismDockAction('dlc-uninstall', { packId: 'wallpaper-scene-engine' }, ctx);
    assert.equal(uninst.ok, true);
    assert.equal(fs.existsSync(path.join(dlcDir, 'wallpaper-scene-engine')), false);
    assert.equal(fs.existsSync(renderedDir), false);
    assert.deepEqual(uninst.lifecycleCleanup?.revertedSlots, ['dark']);

    const afterWp = JSON.parse(fs.readFileSync(wpCfgPath, 'utf8'));
    assert.deepEqual(afterWp.slots.dark.source, { kind: 'builtin', builtinId: 'obsidian-caustics' });
    assert.deepEqual(afterWp.slots.light.source, { kind: 'builtin', builtinId: 'daylight-blinds' });
    assert.equal(afterWp.bakedScene, undefined);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('WallpaperService + media-stream: DLC 拦截、WE 属性读写、缓存命中 baked-loop 切换与严格路径隔离', async () => {
  const tmp = makeTmp('prism-wp-we-rpc-');
  const dlcDir = path.join(tmp, 'dlc');
  const configPath = path.join(tmp, 'obsidian-prism-wallpaper.json');
  const steamRoot = path.join(tmp, 'workshop', '431960');
  const itemDir = path.join(steamRoot, '556677');
  fs.mkdirSync(itemDir, { recursive: true });
  fs.writeFileSync(path.join(itemDir, 'project.json'), JSON.stringify({
    title: 'Neon City Scene',
    type: 'scene',
    general: {
      properties: {
        bloom: { type: 'bool', text: 'Bloom | 泛光', value: true, order: 1 },
        speed: { type: 'slider', text: 'Speed | 速率', value: 1.5, min: 0, max: 3, step: 0.1, fraction: true, order: 2 },
        preset: { type: 'combo', text: 'Preset | 预设', value: 1, options: [{ label: 'Low', value: 1 }, { label: 'Ultra', value: 2 }], order: 3 },
      },
    },
  }));

  const svc = createWallpaperService({
    baseDir: tmp,
    configPath,
    dlcDir,
    platform: 'win32',
    execFileImpl: (_f, _a, _o, cb) => cb(new Error('mock'), '', ''),
  });
  try {
    await svc.handleRpc('authorize-steam', { path: steamRoot });
    await svc.handleRpc('scan-steam');

    const blockedSel = await svc.handleRpc('select-steam', { workshopId: '556677', slot: 'dark' });
    assert.equal(blockedSel.ok, false);
    assert.equal(blockedSel.code, 'scene-dlc-required');

    const blockedRender = await svc.handleRpc('we-scene-render', { workshopId: '556677', slot: 'dark' });
    assert.equal(blockedRender.ok, false);
    assert.equal(blockedRender.code, 'scene-dlc-required');

    assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, dlcDir, platform: 'win32' }).ok, true);

    const getRes = await svc.handleRpc('we-scene-props-get', { workshopId: '556677', lang: 'zh-CN' });
    assert.equal(getRes.ok, true);
    assert.equal(getRes.schema.length, 3);
    assert.equal(getRes.properties.length, 3);
    assert.equal(getRes.values.preset, 1);

    const setRes = await svc.handleRpc('we-scene-props-set', { workshopId: '556677', values: { preset: 2 } });
    assert.equal(setRes.ok, true);
    assert.equal(setRes.values.preset, 2);

    const parsed = parseWeProjectProperties(path.join(itemDir, 'project.json'), { lang: 'zh-CN' });
    const wePayload = buildWeApplyPropertiesPayload(parsed, setRes.values);
    const propsHash = computePropertiesHash(wePayload);
    const bakedFile = path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache', `556677_${propsHash}.mp4`);
    makeSampleMp4(bakedFile);

    const checkGood = validateBakedSceneVideoPath(bakedFile, path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache'));
    assert.equal(checkGood.ok, true);
    const checkEscape = validateBakedSceneVideoPath(path.join(tmp, 'evil.mp4'), path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache'));
    assert.equal(checkEscape.ok, false);

    const renderHit = await svc.handleRpc('we-scene-render', { workshopId: '556677', slot: 'dark' });
    assert.equal(renderHit.ok, true);
    assert.equal(renderHit.cached, true);
    assert.equal(renderHit.applied, true);
    assert.equal(renderHit.bakedScene, true);
    assert.equal(renderHit.config.slots.dark.source.kind, 'steam');
    assert.equal(renderHit.config.slots.dark.source.bakedScene, true);
  } finally {
    await svc.dispose();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('dock-we-props MiniDOM: DLC 横幅、combo 数字类型保留、condition 实时显隐与录播轮询', async () => {
  const dom = createSettingsMiniDom();
  const expr = buildWePropsBundleExpression({ rootDir: ROOT });
  assert.ok(expr.length > 0);

  const sandbox = { window: null, globalThis: null, document: dom.doc, setTimeout, clearTimeout };
  sandbox.window = sandbox.globalThis = sandbox;
  vm.runInNewContext(expr, sandbox);
  const weProps = sandbox.__agPrismDockWeProps;
  assert.ok(weProps);

  const calls = [];
  const ctx = {
    doc: dom.doc,
    lang: 'zh-CN',
    platform: 'win32',
    el: (tag, attrs) => {
      const node = dom.doc.createElement(tag);
      if (attrs) {
        for (const [k, v] of Object.entries(attrs)) {
          if (v == null) continue;
          if (k === 'text') node.textContent = String(v);
          else if (k === 'class') node.className = String(v);
          else if (k === 'hidden') node.hidden = Boolean(v);
          else if (k === 'disabled') node.disabled = Boolean(v);
          else if (k === 'value') node.value = String(v);
          else node.setAttribute(k, String(v));
        }
      }
      return node;
    },
    t: (k) => k,
    toast: () => {},
    refresh: () => {},
    callDock: async (action, payload) => { calls.push({ action, payload }); return { ok: true }; },
  };

  // 1) 未装 DLC 时挂载横幅；非 Windows 无安装按钮
  const macHost = dom.doc.createElement('div');
  weProps.renderSceneDlcBanner(macHost, { ...ctx, platform: 'darwin' }, { steamItem: { id: '123', title: 'MacTest' } });
  assert.equal(Boolean(macHost.querySelector('[data-testid="prism-wp-scene-dlc-install"]')), false);

  const winSec = dom.doc.createElement('section');
  weProps.mountSceneSlot(ctx, winSec, {
    installed: false,
    bannerItem: { id: '123', title: 'WinScene', type: 'scene' },
  });
  const installBtn = winSec.querySelector('[data-testid="prism-wp-scene-dlc-install"]');
  assert.ok(installBtn);
  installBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(calls.some((c) => c.action === 'dlc-install' && c.payload.packId === 'wallpaper-scene-engine'), true);

  // 2) 已装 DLC 时渲染属性编辑器：验证 combo 原类型保留 + condition 显隐 + render 按钮
  const panelHost = dom.doc.createElement('section');
  let pollStep = 0;
  const wpCalls = [];
  const callWp = async (action, payload) => {
    wpCalls.push({ action, payload });
    if (action === 'we-scene-props-get') {
      return {
        ok: true,
        engineMode: 'baked-loop',
        defaults: { enableGlow: false, glowPower: 5, qualityMode: 1 },
        values: { enableGlow: false, glowPower: 5, qualityMode: 1 },
        schema: [
          { key: 'enableGlow', type: 'bool', label: 'Enable Glow', value: false },
          { key: 'glowPower', type: 'slider', label: 'Glow Power', value: 5, min: 0, max: 10, step: 1, condition: 'enableGlow.value === true' },
          { key: 'qualityMode', type: 'combo', label: 'Quality', value: 1, options: [{ value: 1, label: 'Med' }, { value: 2, label: 'High' }] },
        ],
      };
    }
    if (action === 'we-scene-render') return { ok: true, jobId: 'job-1', status: 'recording', progress: 30, stage: 'recording' };
    if (action === 'we-scene-render-status') {
      pollStep += 1;
      return pollStep >= 1 ? { ok: true, jobId: 'job-1', status: 'completed', done: true } : { ok: true, status: 'recording', progress: 60 };
    }
    return { ok: true };
  };

  weProps.mountSceneSlot(ctx, panelHost, {
    installed: true,
    selectedSceneId: '9988',
    items: [{ id: '9988', title: 'PropsScene', type: 'scene' }],
    slotKey: 'dark',
    callWp,
  });
  await new Promise((r) => setTimeout(r, 20));

  const sliderInput = panelHost.querySelector('[data-we-prop="glowPower"]');
  assert.ok(sliderInput);
  assert.equal(sliderInput.parentElement.parentElement.hidden || sliderInput.parentElement.hidden, true);

  const toggleBtn = panelHost.querySelector('[data-we-prop="enableGlow"]');
  toggleBtn.click();
  assert.equal(sliderInput.parentElement.hidden, false);

  const comboSel = panelHost.querySelector('[data-we-prop="qualityMode"]');
  comboSel.value = '1';
  comboSel.dispatchEvent({ type: 'change' });

  const renderBtn = panelHost.querySelector('[data-testid="prism-wp-we-render-btn"]');
  renderBtn.click();
  await new Promise((r) => setTimeout(r, 600));

  const renderCall = wpCalls.find((c) => c.action === 'we-scene-render');
  assert.ok(renderCall);
  assert.strictEqual(renderCall.payload.values.qualityMode, 2, 'combo value must preserve numeric type 2');
  assert.equal(wpCalls.some((c) => c.action === 'we-scene-render-status'), true);
  panelHost.__agWePropsDispose?.();
});

test('P1-1 & P1-4 安全门禁：we-scene RPC 无 wpSvc 时 fail-closed，且卸载中止活跃录播并阻断迟到回写', async () => {
  const tmp = makeTmp('prism-we-p1-gate-');
  const dlcDir = path.join(tmp, 'dlc');
  const configPath = path.join(tmp, 'obsidian-prism-wallpaper.json');
  const steamRoot = path.join(tmp, 'workshop', '431960');
  const itemDir = path.join(steamRoot, '556699');
  fs.mkdirSync(itemDir, { recursive: true });
  fs.writeFileSync(path.join(itemDir, 'project.json'), JSON.stringify({ title: 'Race Scene', type: 'scene', general: { properties: { speed: { type: 'slider', value: 1 } } } }));

  try {
    // 1) P1-4: 无 wallpaperService 时 fail-closed，严禁直接消费客户端传入的 projectJsonPath
    const blocked = await executePrismDockAction('we-scene-props-get', {
      workshopId: '556699',
      projectJsonPath: path.join(itemDir, 'project.json'),
    }, { baseDir: tmp, configDir: tmp, dlcDir });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.code, 'wallpaper_service_unavailable');

    // 2) P1-1: dlc-uninstall 通过真实 wpSvc.cleanupSceneDlc 中止活跃 ffmpeg 并阻断 waitForRender 迟到写回
    assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, dlcDir, platform: 'win32' }).ok, true);
    let activeChild = null;
    let closeCalls = 0;
    const svc = createWallpaperService({
      baseDir: tmp,
      configPath,
      dlcDir,
      platform: 'win32',
      warmupMs: 0,
      detectEnvironmentImpl: async () => ({
        ok: true, supported: true, weExe: 'C:\\WE\\wallpaper64.exe', ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
        encoders: { h264_nvenc: false, libx264: true }, captureModes: { gdigrab: true, ddagrab: false },
      }),
      execFileImpl: (_file, args, _opts, cb) => {
        if (Array.isArray(args) && args.includes('closeWallpaper')) closeCalls += 1;
        cb(null, '', '');
      },
      spawnImpl: (_file, args) => {
        const outTmp = args[args.length - 1];
        const ev = { stdout: { on() {} }, stderr: { on() {} }, handlers: {}, killed: false };
        ev.on = (k, fn) => { ev.handlers[k] = ev.handlers[k] || []; ev.handlers[k].push(fn); };
        ev.emit = (k, ...a) => { for (const fn of ev.handlers[k] || []) fn(...a); };
        ev.kill = () => {
          ev.killed = true;
          // 即使模拟子进程临终写出 tmp 并返回 0，卸载后的回调也绝不可写回 bakedScene
          makeSampleMp4(outTmp);
          queueMicrotask(() => ev.emit('close', 0, null));
          return true;
        };
        activeChild = ev;
        return ev;
      },
    });
    await svc.handleRpc('authorize-steam', { path: steamRoot });
    await svc.handleRpc('scan-steam');

    const ctx = {
      baseDir: tmp,
      configDir: tmp,
      dlcDir,
      dlcOpts: { baseDir: tmp, dlcDir, platform: 'win32' },
      readConfig: () => ({ language: 'zh-CN', showDownloadableContent: true }),
      rpc: { channelOrchestrator: { ensureWallpaperService: async () => svc } },
    };

    const startRes = await executePrismDockAction('we-scene-render', { workshopId: '556699', slot: 'dark' }, ctx);
    assert.equal(startRes.ok, true);
    await new Promise((r) => setTimeout(r, 25));
    assert.ok(activeChild);

    const uninst = await executePrismDockAction('dlc-uninstall', { packId: 'wallpaper-scene-engine' }, ctx);
    assert.equal(uninst.ok, true);
    assert.equal(activeChild.killed, true);
    assert.ok(closeCalls >= 1);
    assert.equal(svc.getConfigSync('dark').slots.dark.source.bakedScene, undefined);
    await svc.dispose();
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
