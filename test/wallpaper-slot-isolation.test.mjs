import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { installLocalEngineDlc } from '../src/daemon/dlc-manager-service.mjs';
import { createWallpaperService } from '../vendor/wallpaper/wallpaper-service.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeTmp(prefix = 'prism-wp-slot-iso-') {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

function makeJpg(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]));
}

function makeMp4(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const buf = Buffer.alloc(64, 0);
  buf.writeUInt32BE(24, 0);
  buf.write('ftypmp42', 4, 'ascii');
  fs.writeFileSync(filePath, buf);
}

function createFakeEnv(tmp) {
  const steamRoot = path.join(tmp, 'steam', '431960');
  const dlcDir = path.join(tmp, 'dlc');
  const configPath = path.join(tmp, 'wallpaper.json');
  const sidecarDataDir = path.join(tmp, 'sidecar');
  const weExe = path.join(tmp, 'WE', 'wallpaper64.exe');
  fs.mkdirSync(path.dirname(weExe), { recursive: true });
  fs.writeFileSync(weExe, 'stub');

  const sceneADir = path.join(steamRoot, '3462279189');
  makeJpg(path.join(sceneADir, 'preview.jpg'));
  fs.writeFileSync(path.join(sceneADir, 'project.json'), JSON.stringify({
    title: 'Scene A',
    type: 'scene',
    preview: 'preview.jpg',
    general: { properties: { speed: { type: 'slider', value: 1 } } },
  }));

  const sceneBDir = path.join(steamRoot, '3632513108');
  makeJpg(path.join(sceneBDir, 'preview.jpg'));
  fs.writeFileSync(path.join(sceneBDir, 'project.json'), JSON.stringify({
    title: 'Scene B',
    type: 'scene',
    preview: 'preview.jpg',
    general: { properties: { speed: { type: 'slider', value: 2 } } },
  }));

  const videoDir = path.join(steamRoot, '998877');
  makeMp4(path.join(videoDir, 'light-loop.mp4'));
  makeJpg(path.join(videoDir, 'preview.jpg'));
  fs.writeFileSync(path.join(videoDir, 'project.json'), JSON.stringify({
    title: 'Light Silent Video',
    type: 'video',
    file: 'light-loop.mp4',
    preview: 'preview.jpg',
  }));

  const localVideo = path.join(tmp, 'local-calm.mp4');
  makeMp4(localVideo);

  assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, dlcDir, platform: 'win32' }).ok, true);

  let active = null;
  let seq = 0;
  const startCalls = [];
  const stopCalls = [];
  const standbyCalls = [];
  const wgcRunner = {
    startCalls,
    stopCalls,
    standbyCalls,
    isWgcBridgeReady: () => true,
    getActiveBridge: () => active,
    getState: () => ({ state: active ? 'ACTIVE_STREAMING' : 'IDLE', starting: false, baking: false, activeBridge: active }),
    startLiveBridge: async (params) => {
      seq += 1;
      const reusedBridge = Boolean(active);
      startCalls.push({ workshopId: params.workshopId, switchSeq: seq, reusedBridge });
      active = {
        workshopId: params.workshopId,
        port: 58000 + seq,
        token: `${seq}`.padStart(48, 'a'),
        width: 1920,
        height: 1080,
        fps: 30,
        switchSeq: seq,
        state: 'ACTIVE_STREAMING',
      };
      return { ok: true, ...active, reusedBridge };
    },
    enterWarmStandby: async (opts) => {
      standbyCalls.push(opts);
      active = null;
      return { ok: true, standby: true };
    },
    stopLiveBridge: async (opts = {}) => {
      stopCalls.push(opts);
      active = null;
      return { ok: true, stopped: true, closedWeWindow: Boolean(opts.closeWeWindow) };
    },
    dispose: async () => { active = null; },
  };

  return { tmp, steamRoot, dlcDir, configPath, sidecarDataDir, weExe, localVideo, wgcRunner };
}

function createDispatcherHarness(svc, initialCfg) {
  let hostCfg = { ...initialCfg };
  const events = [];
  const evals = [];
  const entry = {
    id: 'host-win-1',
    sidebarHostVerified: true,
    session: {
      closed: false,
      send: async (method, params) => {
        if (method === 'Runtime.evaluate') evals.push(String(params?.expression || ''));
        return { result: { value: { ok: true } } };
      },
    },
  };
  const rpc = new RpcDispatcher({
    getCdp: () => ({
      SETTING_BINDING: cdp.SETTING_BINDING,
      LEGACY_SETTING_BINDING: cdp.LEGACY_SETTING_BINDING,
      readConfig: () => ({ ...hostCfg }),
      writeConfig: (next) => { hostCfg = { ...next }; },
      invalidateConfigCache: () => {},
    }),
    sessionRegistry: { sessions: new Map([['host-win-1', entry]]) },
    channelOrchestrator: {
      services: { _lazyWallpaperService: svc, _wallpaperStopped: false },
      updateConfigSetting: (k, v) => { hostCfg = { ...hostCfg, [k]: v }; return true; },
      updateConfigBatch: (entries) => { hostCfg = { ...hostCfg, ...entries }; return true; },
      ensureWallpaperService: async () => svc,
    },
    invokeBroadcastConfigRefresh: async () => { events.push(`refresh:${hostCfg.themeOverride}:${hostCfg.skin}`); },
  });
  return {
    rpc,
    entry,
    events,
    evals,
    getHostCfg: () => hostCfg,
    sendSetting: (obj) => rpc.handleBindingCall(entry, { name: cdp.SETTING_BINDING, payload: JSON.stringify(obj) }),
  };
}

test('Track 2 #1: 顶栏/Dock 经 SETTING_BINDING 切离 live-scene 立即真关窗(0 standby)并广播清零，切回即拉起并推最新 liveScene', async () => {
  const env = createFakeEnv(makeTmp());
  let hostCfgRef = { themeOverride: 'dark', skin: 'prism-obsidian' };
  const svc = createWallpaperService({
    baseDir: env.tmp,
    configPath: env.configPath,
    sidecarDataDir: env.sidecarDataDir,
    dlcDir: env.dlcDir,
    platform: 'win32',
    wgcRunner: env.wgcRunner,
    getActiveTheme: () => (hostCfgRef.themeOverride === 'light' ? 'light' : 'dark'),
    detectEnvironmentImpl: async () => ({
      ok: true, supported: true, weExe: env.weExe, ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'libx264', wgcAvailable: true, engineMode: 'live-wgc',
    }),
    execFileImpl: (_f, _a, _o, cb) => cb(null, '', ''),
  });
  const harness = createDispatcherHarness(svc, hostCfgRef);
  hostCfgRef = harness.getHostCfg();

  // Keep getActiveTheme synchronized with dispatcher's hostCfg
  const origUpdate = harness.rpc.channelOrchestrator.updateConfigSetting;
  harness.rpc.channelOrchestrator.updateConfigSetting = (k, v) => {
    const ok = origUpdate(k, v);
    hostCfgRef = harness.getHostCfg();
    return ok;
  };
  const origBatch = harness.rpc.channelOrchestrator.updateConfigBatch;
  harness.rpc.channelOrchestrator.updateConfigBatch = (entries) => {
    const ok = origBatch(entries);
    hostCfgRef = harness.getHostCfg();
    return ok;
  };

  try {
    await svc.handleRpc('authorize-steam', { path: env.steamRoot });
    await svc.handleRpc('scan-steam');

    // 1) Dark 槽选 live-scene A，Light 槽选普通静默视频 998877
    const selDark = await svc.handleRpc('select-steam', { workshopId: '3462279189', slot: 'dark' });
    assert.equal(selDark.ok, true);
    assert.equal(selDark.liveScene.workshopId, '3462279189');
    const selLight = await svc.handleRpc('select-steam', { workshopId: '998877', slot: 'light' });
    assert.equal(selLight.ok, true);
    // Editing inactive light slot must NOT kill active dark live-scene!
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    assert.equal(env.wgcRunner.stopCalls.length, 0);

    // 2) 模拟顶栏太阳/月亮图标通过 SETTING_BINDING 切到浅色普通视频 -> refresh 立即执行，随后真关窗 (standby=0!) 且广播清零 liveScene
    harness.evals.length = 0;
    await harness.sendSetting({ key: 'themeOverride', value: 'light' });
    assert.equal(harness.events[0], 'refresh:light:prism-obsidian');
    assert.equal(env.wgcRunner.standbyCalls.length, 0, '切离场景绝不可进入 45s WARM_STANDBY');
    assert.equal(env.wgcRunner.stopCalls.length, 1, '切到浅色普通视频必须立即 stopLiveBridge');
    assert.equal(env.wgcRunner.stopCalls[0].closeWeWindow, true, '必须传 closeWeWindow: true 真关 WE 窗口');
    assert.equal(env.wgcRunner.getActiveBridge(), null);
    assert.equal(svc.getConfigSync('light').liveScene, undefined);
    assert.equal(harness.evals.some((e) => e.includes('__agPrismWallpaper?.applyConfig?.') && !e.includes('"liveScene"')), true);

    // 3) 模拟切回深色 live-scene A -> 自动自愈拉起并向前端广播新 port/token
    harness.evals.length = 0;
    await harness.sendSetting({ action: 'patch-batch', entries: { themeOverride: 'dark' } });
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    const darkCfg = svc.getConfigSync('dark');
    assert.equal(darkCfg.liveScene.workshopId, '3462279189');
    assert.equal(darkCfg.liveScene.port, 58002);
    assert.equal(harness.evals.some((e) => e.includes('__agPrismWallpaper?.applyConfig?.') && e.includes('"workshopId":"3462279189"') && e.includes('"port":58002')), true);

    // 4) 模拟 themeOverride='auto' 下切 skin -> prism-crystal（亮色）同样触发真关窗
    await harness.sendSetting({ action: 'patch-batch', entries: { themeOverride: 'auto', skin: 'prism-crystal' } });
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.stopCalls.length, 2);
    assert.equal(env.wgcRunner.getActiveBridge(), null);
  } finally {
    await svc.dispose();
    fs.rmSync(env.tmp, { recursive: true, force: true });
  }
});

test('Track 2 #2: 双槽均配 live-scene (A <-> B) 互切复用常驻桥零关窗；非活跃槽配场景不后台偷跑', async () => {
  const env = createFakeEnv(makeTmp());
  let theme = 'light';
  const svc = createWallpaperService({
    baseDir: env.tmp,
    configPath: env.configPath,
    sidecarDataDir: env.sidecarDataDir,
    dlcDir: env.dlcDir,
    platform: 'win32',
    wgcRunner: env.wgcRunner,
    getActiveTheme: () => theme,
    detectEnvironmentImpl: async () => ({
      ok: true, supported: true, weExe: env.weExe, ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'libx264', wgcAvailable: true, engineMode: 'live-wgc',
    }),
    execFileImpl: (_f, _a, _o, cb) => cb(null, '', ''),
  });
  const harness = createDispatcherHarness(svc, { themeOverride: 'light', skin: 'prism-crystal' });

  try {
    await svc.handleRpc('authorize-steam', { path: env.steamRoot });
    await svc.handleRpc('scan-steam');

    // 1) 当前在浅色普通视频模式，用户仅在 Dock 预览 Tab 给“深色槽”配置场景 A -> 绝不能在后台偷跑拉起 WE 窗口！
    await svc.handleRpc('select-steam', { workshopId: '998877', slot: 'light' });
    const bgDark = await svc.handleRpc('select-steam', { workshopId: '3462279189', slot: 'dark' });
    assert.equal(bgDark.ok, true);
    assert.equal(bgDark.deferredUntilSlotActive, true);
    assert.equal(env.wgcRunner.startCalls.length, 0, '非活跃槽配置场景绝不可在后台偷跑启动');
    assert.equal(env.wgcRunner.getActiveBridge(), null);

    // 2) 给浅色槽也选中场景 B -> 立即拉起 B
    const fgLight = await svc.handleRpc('select-steam', { workshopId: '3632513108', slot: 'light' });
    assert.equal(fgLight.ok, true);
    assert.equal(fgLight.liveScene.workshopId, '3632513108');
    assert.equal(env.wgcRunner.startCalls.length, 1);

    // 3) 从浅色场景 B 切向深色场景 A -> 复用常驻桥零关窗热切！
    theme = 'dark';
    await harness.sendSetting({ key: 'themeOverride', value: 'dark' });
    assert.equal(env.wgcRunner.stopCalls.length, 0, '场景 A <-> 场景 B 互切不应关窗');
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.startCalls.length, 2);
    assert.equal(env.wgcRunner.startCalls[1].reusedBridge, true);
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
  } finally {
    await svc.dispose();
    fs.rmSync(env.tmp, { recursive: true, force: true });
  }
});

test('Track 2 #3: 关闭总开关、切回本地视频/builtin、clear-media、we-scene-switch-mode(baked-loop) 一律真关窗零 standby', async () => {
  const env = createFakeEnv(makeTmp());
  const bakedCacheFile = path.join(env.dlcDir, 'wallpaper-scene-engine', 'rendered-cache', '3462279189_0123456789ab.mp4');
  makeMp4(bakedCacheFile);

  let theme = 'dark';
  const svc = createWallpaperService({
    baseDir: env.tmp,
    configPath: env.configPath,
    sidecarDataDir: env.sidecarDataDir,
    dlcDir: env.dlcDir,
    platform: 'win32',
    wgcRunner: env.wgcRunner,
    getActiveTheme: () => theme,
    detectEnvironmentImpl: async () => ({
      ok: true, supported: true, weExe: env.weExe, ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'libx264', wgcAvailable: true, engineMode: 'live-wgc',
    }),
    execFileImpl: (_f, _a, _o, cb) => cb(null, '', ''),
  });

  try {
    await svc.handleRpc('authorize-steam', { path: env.steamRoot });
    await svc.handleRpc('scan-steam');

    // 1) 开启 live-scene 后关闭总开关 enabled: false -> 立即 stopLiveBridge({ closeWeWindow: true })
    await svc.handleRpc('select-steam', { workshopId: '3462279189', slot: 'dark' });
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    await svc.handleRpc('save-config', { enabled: false });
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.stopCalls.length, 1);
    assert.equal(env.wgcRunner.stopCalls[0].closeWeWindow, true);
    assert.equal(env.wgcRunner.getActiveBridge(), null);

    // 2) 复开 enabled: true 自动拉起 -> 双槽都曾有同场景时把当前 dark 槽改为本地视频 -> 必须立即真关窗（不可被惰性 light 槽串音保活）
    await svc.handleRpc('save-config', { enabled: true });
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    await svc.handleRpc('save-config', {
      slots: { light: { mediaType: 'live-scene', source: { kind: 'steam', steamId: '3462279189', mediaType: 'scene', sceneId: '3462279189' } } },
    });
    await svc.handleRpc('save-config', { slot: 'dark', mediaPath: env.localVideo });
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.stopCalls.length, 2);
    assert.equal(env.wgcRunner.getActiveBridge(), null);

    // 3) 切回场景后走 clear-media -> 真关窗
    await svc.handleRpc('select-steam', { workshopId: '3462279189', slot: 'dark' });
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    await svc.handleRpc('clear-media', { slot: 'dark' });
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.stopCalls.length, 3);
    assert.equal(env.wgcRunner.getActiveBridge(), null);

    // 4) 切回场景后走 we-scene-switch-mode -> baked-loop -> 真关窗
    await svc.handleRpc('select-steam', { workshopId: '3462279189', slot: 'dark' });
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');
    const propsInfo = await svc.handleRpc('we-scene-props-get', { workshopId: '3462279189' });
    const bakedPath = path.join(env.dlcDir, 'wallpaper-scene-engine', 'rendered-cache', `3462279189_${propsInfo.propsHash}.mp4`);
    makeMp4(bakedPath);

    // Codex P1 回归：非活跃 light 槽应用烘焙或无效路径，以及非活跃 light 槽 pick-media / select-recent，绝不误杀 dark 正在运行的 live-scene 桥
    const stopsBeforeInactive = env.wgcRunner.stopCalls.length;
    const badApply = await svc.handleRpc('we-scene-apply-baked', { workshopId: '3462279189', bakedPath: path.join(env.tmp, 'missing.mp4'), slot: 'dark' }, { getActiveTheme: () => theme });
    assert.equal(badApply.ok, false);
    assert.equal(env.wgcRunner.stopCalls.length, stopsBeforeInactive, '校验失败前绝不可先杀桥');
    const inactiveBaked = await svc.handleRpc('we-scene-apply-baked', { workshopId: '3462279189', bakedPath, slot: 'light' }, { getActiveTheme: () => theme });
    assert.equal(inactiveBaked.ok, true);
    assert.equal(env.wgcRunner.stopCalls.length, stopsBeforeInactive, '编辑非活跃 light 槽应用烘焙绝不可杀 dark 桥');
    const pickInactive = await svc.handleRpc('pick-media', { slot: 'light', autoEnable: true }, { getActiveTheme: () => theme });
    // pick-media without mock falls back to manual-input-required; test select-recent instead after saving localVideo to light via save-config
    assert.ok(pickInactive);
    await svc.handleRpc('save-config', { slot: 'light', mediaPath: env.localVideo }, { getActiveTheme: () => theme });
    const lightCfg = svc.getConfigSync('dark');
    const recId = lightCfg.library?.recent?.[0]?.id;
    assert.ok(recId);
    await svc.handleRpc('select-recent', { id: recId, slot: 'light' }, { getActiveTheme: () => theme });
    assert.equal(env.wgcRunner.stopCalls.length, stopsBeforeInactive, '非活跃 light 槽 select-recent 绝不可杀 dark 桥');
    assert.equal(env.wgcRunner.getActiveBridge()?.workshopId, '3462279189');

    const baked = await svc.handleRpc('we-scene-switch-mode', { mode: 'baked-loop', workshopId: '3462279189', slot: 'dark' }, { getActiveTheme: () => theme });
    assert.equal(baked.ok, true);
    assert.equal(baked.cached, true);
    assert.equal(env.wgcRunner.standbyCalls.length, 0);
    assert.equal(env.wgcRunner.stopCalls.length, stopsBeforeInactive + 1);
    assert.equal(env.wgcRunner.getActiveBridge(), null);
  } finally {
    await svc.dispose();
    fs.rmSync(env.tmp, { recursive: true, force: true });
  }
});
