import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { installLocalEngineDlc, getDlcState } from '../src/daemon/dlc-manager-service.mjs';
import { executePrismDockAction } from '../src/daemon/prism-dock-rpc.mjs';
import { ChannelServiceManager } from '../src/daemon/channel-services.mjs';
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

test('ChannelServiceManager + createWallpaperService(rootDir) 共享插件 dlc 目录，已装 DLC 可立即选中 scene', async () => {
  const tmp = makeTmp('prism-we-rootdir-sync-');
  const vendorWpDir = path.join(tmp, 'vendor', 'wallpaper');
  const steamRoot = path.join(tmp, 'workshop', '431960');
  const sceneDir = path.join(steamRoot, '889900');
  const cfgPath = path.join(tmp, 'obsidian-prism-wallpaper.json');

  try {
    // 1) 通过 rootDir/baseDir 安装 DLC（模拟 Prism Dock dlc-install 落盘路径）
    assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, platform: 'win32' }).ok, true);
    fs.mkdirSync(sceneDir, { recursive: true });
    fs.writeFileSync(path.join(sceneDir, 'project.json'), JSON.stringify({
      title: 'RootDir Scene',
      type: 'scene',
      preview: 'preview.jpg',
      general: { properties: { speed: { type: 'slider', value: 1, min: 0, max: 5 } } },
    }));
    fs.writeFileSync(path.join(sceneDir, 'preview.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]));

    // 2) 直接传 rootDir 给 createWallpaperService（模拟旧调用方式）也必须复用 rootDir/dlc
    const directSvc = createWallpaperService({
      rootDir: tmp,
      configPath: cfgPath,
      platform: 'win32',
      execFileImpl: (_f, _a, _o, cb) => cb(new Error('mock'), '', ''),
    });
    const envRes = await directSvc.handleRpc('we-scene-env', {});
    assert.equal(envRes.dlcInstalled, true);
    assert.equal(envRes.renderedCacheDir, path.join(tmp, 'dlc', 'wallpaper-scene-engine', 'rendered-cache'));
    await directSvc.handleRpc('authorize-steam', { path: steamRoot });
    await directSvc.handleRpc('scan-steam');
    const selRes = await directSvc.handleRpc('select-steam', { workshopId: '889900', slot: 'dark', autoEnable: true });
    assert.equal(selRes.ok, true);
    assert.equal(selRes.sceneSelected, true);
    assert.equal(selRes.config.slots.dark.source.steamId, '889900');
    await directSvc.dispose();

    // 3) 验证 ChannelServiceManager.ensureWallpaperService() 显式透传 baseDir 与 dlcDir
    fs.mkdirSync(vendorWpDir, { recursive: true });
    const markerFile = path.join(tmp, 'captured-opts.json');
    fs.writeFileSync(path.join(vendorWpDir, 'wallpaper-service.mjs'), [
      "import fs from 'node:fs';",
      `export function createWallpaperService(o) { fs.writeFileSync(${JSON.stringify(markerFile)}, JSON.stringify({ rootDir: o.rootDir, baseDir: o.baseDir, dlcDir: o.dlcDir })); return { async handleRpc() { return { ok: true }; }, async dispose() {} }; }`,
    ].join('\n'));
    const mgr = new ChannelServiceManager({ rootDir: tmp });
    await mgr.ensureWallpaperService();
    const captured = JSON.parse(fs.readFileSync(markerFile, 'utf8'));
    assert.equal(captured.rootDir, tmp);
    assert.equal(captured.baseDir, tmp);
    assert.equal(captured.dlcDir, path.join(tmp, 'dlc'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Dock 跨页签 DLC 同步、扩展包文案防误解、scene 卡片点击立即选中/滚动展开属性面板及已录制与未录制分支', async () => {
  const { doc } = createSettingsMiniDom();
  const origCreate = doc.createElement.bind(doc);
  const scrolledTargets = [];
  const patchEl = (node) => {
    if (!node || node.__agTestPatched) return node;
    node.__agTestPatched = true;
    const cl = node.classList;
    node.classList = {
      add: (...cs) => { for (const c of cs) if (c) cl.add(String(c)); },
      remove: (...cs) => { for (const c of cs) if (c) cl.remove(String(c)); },
      contains: (c) => cl.contains(String(c)),
      toggle(c, f) { const on = f === undefined ? !cl.contains(String(c)) : Boolean(f); if (on) cl.add(String(c)); else cl.remove(String(c)); return on; },
    };
    node.scrollIntoView = (opts) => { scrolledTargets.push({ testId: node.getAttribute?.('data-testid') || '', opts }); };
    node.replaceChildren = (...next) => { while (node.children.length) node.removeChild(node.children[0]); for (const ch of next) if (ch) node.appendChild(ch); };
    return node;
  };
  doc.createElement = (tag) => patchEl(origCreate(tag));
  doc.createTextNode = (text) => ({
    nodeType: 3, tagName: '#TEXT', textContent: String(text ?? ''), children: [],
    parentElement: null, parentNode: null, classList: { contains: () => false }, hasAttribute: () => false, getAttribute: () => null,
  });
  patchEl(doc.documentElement); patchEl(doc.head); patchEl(doc.body);

  let dlcInstalled = false;
  const dockCalls = [];
  const wpCalls = [];
  const steamItems = [
    { id: '1001', title: 'Unbaked Scene', type: 'scene', hasPreview: true },
    { id: '1002', title: 'Baked Scene', type: 'scene', hasPreview: true },
  ];
  const wpConfig = {
    enabled: false,
    syncLightDarkSlot: false,
    slots: { dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' } }, light: { source: { kind: 'builtin', builtinId: 'daylight-blinds' } } },
    library: { recent: [], favorites: [] },
    steam: { authorized: true, authorizedRoot: 'D:/Steam/431960', scanned: true, items: steamItems },
  };

  const sandbox = {
    document: doc,
    console,
    setTimeout,
    clearTimeout,
    navigator: { language: 'zh-CN' },
    MutationObserver: class { observe() {} disconnect() {} },
    __agPrismDockCall: (raw) => {
      const msg = JSON.parse(raw);
      dockCalls.push(msg);
      if (msg.action === 'dlc-state') {
        const pack = { id: 'wallpaper-scene-engine', name: 'Wallpaper 场景引擎', version: '1.0.0', installed: dlcInstalled };
        return Promise.resolve({ ok: true, showDownloadableContent: true, packs: [pack], installed: dlcInstalled ? [pack] : [] });
      }
      if (msg.action === 'dlc-install') {
        dlcInstalled = true;
        return Promise.resolve({ ok: true, id: 'wallpaper-scene-engine' });
      }
      if (msg.action === 'we-scene-env') return Promise.resolve({ ok: true, supported: true, weFound: true, ffmpegFound: true });
      if (msg.action === 'module-overhead') return Promise.resolve({ ok: true, modules: [] });
      return Promise.resolve({ ok: true });
    },
    __agPrismWallpaperCall: (raw) => {
      const msg = JSON.parse(raw);
      wpCalls.push(msg);
      if (msg.action === 'get-state') {
        return Promise.resolve({ ok: true, config: JSON.parse(JSON.stringify(wpConfig)), steam: wpConfig.steam });
      }
      if (msg.action === 'select-steam') {
        const wid = String(msg.payload?.workshopId || '');
        if (!dlcInstalled) return Promise.resolve({ ok: false, code: 'scene-dlc-required', requiresSceneDlc: true });
        wpConfig.enabled = true;
        const isBaked = wid === '1002';
        wpConfig.slots.dark.source = { kind: 'steam', steamId: wid, path: `D:/mock/${wid}`, bakedScene: isBaked, scenePendingBake: !isBaked };
        return Promise.resolve({
          ok: true,
          steamId: wid,
          slot: 'dark',
          bakedScene: isBaked,
          needsBake: !isBaked,
          cached: isBaked,
          config: JSON.parse(JSON.stringify(wpConfig)),
        });
      }
      if (msg.action === 'we-scene-props-get') {
        const wid = String(msg.payload?.workshopId || '');
        return Promise.resolve({
          ok: true,
          engineMode: 'baked-loop',
          cached: wid === '1002',
          defaults: { bloom: true },
          values: { bloom: true },
          schema: [{ key: 'bloom', type: 'bool', label: '泛光', value: true }],
        });
      }
      return Promise.resolve({ ok: true });
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const vmCtx = vm.createContext(sandbox);
  for (const name of [
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-bridges.js', 'dock-store.js',
    'dock-ui-kit.js', 'dock-tab-wallpaper-optics.js', 'dock-tab-wallpaper.js',
    'dock-we-props.js', 'dock-tab-system-about.js', 'dock-tab-system.js', 'dock-shell.js',
  ]) {
    const fp = path.join(ROOT, 'vendor', 'prism-dock', name);
    vm.runInContext(fs.readFileSync(fp, 'utf8'), vmCtx, { filename: fp });
  }

  const dock = sandbox.__agPrismDock;
  const hostEl = doc.querySelector('[data-testid="ag-prism-dock-host"]');

  // 1) 未装 DLC 时在壁纸页点击 scene 卡片 -> 弹出安装横幅并滚动定位
  dock.open({ tab: 'wallpaper' });
  await new Promise((r) => setTimeout(r, 20));
  hostEl.querySelector('[data-testid="prism-wp-steam-item-1001"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(hostEl.querySelector('[data-testid="prism-wp-scene-dlc-banner"]'), '未装 DLC 点击 scene 必须展开安装横幅');
  assert.ok(scrolledTargets.some((s) => s.testId === 'prism-wp-we-slot'), '展开横幅后应平滑滚动定位');

  // 2) 切到系统 -> 关于，检查扩展包文案防误解并点击「一键安装并启用」
  dock.switchTab('system', 'about');
  await new Promise((r) => setTimeout(r, 20));
  const dlcCard = hostEl.querySelector('[data-dock-section="dlc"]');
  assert.ok(dlcCard.textContent.includes('显示扩展目录'), '扩展包总开关旁必须明确标注“显示扩展目录”防误解');
  const instBtn = dlcCard.querySelector('[data-dock-action="dlc-install"][data-dlc-id="wallpaper-scene-engine"]');
  assert.ok(instBtn, '扩展包行必须存在安装按钮');
  instBtn.click();
  await new Promise((r) => setTimeout(r, 25));
  assert.equal(dock.getState().dlcEpoch >= 1, true, '安装 DLC 后必须递增 dlcEpoch 失效壁纸页缓存');
  assert.ok(dlcCard.textContent.includes('已安装并启用'), '已安装 DLC 行必须展示“已安装并启用”绿标');

  // 3) 切回壁纸页 -> 立即同步 DLC 状态，点击未录制 scene 卡片 1001：高亮 + 展开属性面板 + 标出待生成
  scrolledTargets.length = 0;
  dock.switchTab('wallpaper');
  await new Promise((r) => setTimeout(r, 25));
  const card1001 = hostEl.querySelector('[data-testid="prism-wp-steam-item-1001"]');
  assert.ok(card1001.textContent.includes('场景'), 'DLC 就绪后标签应切回“场景”');
  card1001.click();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(hostEl.querySelector('[data-testid="prism-wp-steam-item-1001"]').classList.contains('is-selected'), true, '点击 scene 卡片必须高亮选中');
  const propsPanel1 = hostEl.querySelector('[data-testid="prism-wp-we-props"]');
  assert.ok(propsPanel1 && propsPanel1.getAttribute('data-workshop-id') === '1001', '必须立即展开 WE 原版属性面板');
  assert.equal(hostEl.querySelector('[data-testid="prism-wp-we-render-btn"]').getAttribute('data-needs-bake'), '1', '未录制 scene 必须高亮一键生成主按钮');
  assert.ok(scrolledTargets.some((s) => s.testId === 'prism-wp-we-slot'), '展开属性面板后必须滚动到面板位置');

  // 4) 点击已录制过的 scene 卡片 1002：直接应用 bakedScene 播放并显示“已录制 · 可直接播放”
  hostEl.querySelector('[data-testid="prism-wp-steam-item-1002"]').click();
  await new Promise((r) => setTimeout(r, 30));
  const propsPanel2 = hostEl.querySelector('[data-testid="prism-wp-we-props"]');
  assert.ok(propsPanel2 && propsPanel2.getAttribute('data-workshop-id') === '1002');
  assert.ok(propsPanel2.textContent.includes('已录制 · 可直接播放'));
  assert.equal(hostEl.querySelector('[data-testid="prism-wp-we-render-btn"]').getAttribute('data-needs-bake'), null);
  dock.destroy();
});
