import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

import {
  connectLoopbackWebSocket,
  createWgcRunner,
  resolveWgcBridgeExePath,
} from '../src/daemon/wallpaper-wgc-runner.mjs';
import { detectWeEnvironment, computePropertiesHash } from '../src/daemon/wallpaper-we-bridge.mjs';
import { installLocalEngineDlc } from '../src/daemon/dlc-manager-service.mjs';
import { executePrismDockAction } from '../src/daemon/prism-dock-rpc.mjs';
import { createWallpaperService } from '../vendor/wallpaper/wallpaper-service.mjs';

function makeTmp(prefix = 'prism-wgc-runner-') {
  return fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

function makeSampleMp4(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const buf = Buffer.alloc(64, 0);
  buf.writeUInt32BE(24, 0);
  buf.write('ftypmp42', 4, 'ascii');
  fs.writeFileSync(filePath, buf);
}

function makeSampleJpg(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]));
}

function createFakeWgcChild({ autoReadyPort = 54321, readyDelayMs = 15, splitChunks = false, failEvent = null, exitOnStdinEnd = false } = {}) {
  const proc = new EventEmitter();
  proc.stdout = new EventEmitter();
  proc.stderr = new EventEmitter();
  proc.stdinWrites = [];
  proc.stdin = {
    destroyed: false,
    write(chunk) { proc.stdinWrites.push(String(chunk)); return true; },
    end() {
      proc.stdin.destroyed = true;
      if (exitOnStdinEnd && !proc.killed) {
        proc.killed = true;
        queueMicrotask(() => { proc.emit('exit', 0, null); proc.emit('close', 0, null); });
      }
    },
  };
  proc.killed = false;
  proc.kill = (sig) => {
    proc.killed = true;
    proc.killSignal = sig || 'SIGTERM';
    queueMicrotask(() => { proc.emit('exit', null, proc.killSignal); proc.emit('close', null, proc.killSignal); });
    return true;
  };
  if (autoReadyPort || failEvent) {
    setTimeout(() => {
      if (proc.killed) return;
      const line = failEvent
        ? `${JSON.stringify(failEvent)}\n`
        : `${JSON.stringify({ event: 'ready', port: autoReadyPort, width: 1920, height: 1080, fps: 30 })}\n`;
      if (splitChunks) {
        const mid = Math.floor(line.length / 2);
        proc.stdout.emit('data', Buffer.from(line.slice(0, mid)));
        setTimeout(() => proc.stdout.emit('data', Buffer.from(line.slice(mid))), 5);
      } else {
        proc.stdout.emit('data', Buffer.from(line));
      }
    }, readyDelayMs);
  }
  return proc;
}

function encodeServerTextFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  if (payload.length < 126) {
    return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  }
  const hdr = Buffer.allocUnsafe(4);
  hdr[0] = 0x81;
  hdr[1] = 126;
  hdr.writeUInt16BE(payload.length, 2);
  return Buffer.concat([hdr, payload]);
}

function decodeFirstClientFrame(buf) {
  if (buf.length < 6) return null;
  const opcode = buf[0] & 0x0f;
  if (opcode !== 0x1) return null;
  const masked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f;
  let off = 2;
  if (len === 126) { len = buf.readUInt16BE(2); off = 4; }
  const mask = masked ? buf.subarray(off, off + 4) : null;
  const start = off + (masked ? 4 : 0);
  if (buf.length < start + len) return null;
  const out = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i += 1) out[i] = masked ? (buf[start + i] ^ mask[i & 3]) : buf[start + i];
  return out.toString('utf8');
}

test('resolveWgcBridgeExePath 与 detectWeEnvironment 优先匹配 bin/obsidian-prism-wgc-bridge.exe', async () => {
  const dlcDir = path.resolve('/tmp/prism-dlc-root');
  assert.equal(
    resolveWgcBridgeExePath({ dlcDir }),
    path.join(dlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe')
  );
  const rootDir = path.resolve('/tmp/prism-root');
  assert.equal(
    resolveWgcBridgeExePath({ rootDir }),
    path.join(rootDir, 'dlc', 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe')
  );
  const explicitExe = path.resolve('/tmp/custom-wgc.exe');
  assert.equal(resolveWgcBridgeExePath({ wgcBridgeExe: explicitExe }), explicitExe);

  const binExe = path.join(dlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe');
  const res = await detectWeEnvironment({
    platform: 'win32',
    dlcDir,
    execFileImpl: (_f, _a, _o, cb) => cb(new Error('skip'), '', ''),
    existsSync: (p) => String(p).toLowerCase() === binExe.toLowerCase(),
    env: { PATH: '' },
  });
  assert.equal(res.wgcAvailable, true);
  assert.equal(res.wgcBridgeExe, binExe);
  assert.equal(res.engineMode, 'live-wgc');
});

test('startLiveBridge 互斥锁防并发双击、CLI 传参规范、stdout 分片握手与失败清理', async () => {
  const execCalls = [];
  const weSpawnCalls = [];
  const spawnCalls = [];
  let closeWindowCalls = 0;
  let portSeq = 55000;

  const runner = createWgcRunner({
    dlcDir: 'C:\\PrismTest\\dlc',
    existsSync: () => true,
    stopGraceMs: 20,
    openWaitMs: 5,
    readyTimeoutMs: 200,
    weBridge: {
      closeSceneWindow: async () => { closeWindowCalls += 1; return { ok: true, closed: true }; },
    },
    execFileImpl: (file, args, _opts, cb) => {
      execCalls.push({ file, args });
      cb(null, '', '');
    },
    spawnImpl: (file, args, spawnOpts) => {
      if (Array.isArray(args) && args.includes('openWallpaper')) {
        const weChild = new EventEmitter();
        weChild.killed = false;
        weChild.unrefCalled = false;
        weChild.unref = () => { weChild.unrefCalled = true; };
        weChild.kill = () => { weChild.killed = true; };
        weSpawnCalls.push({ file, args, spawnOpts, child: weChild });
        return weChild;
      }
      const child = createFakeWgcChild({ autoReadyPort: ++portSeq, readyDelayMs: 20, splitChunks: true });
      spawnCalls.push({ file, args, spawnOpts, child });
      return child;
    },
  });

  const sigtermBefore = process.listenerCount('SIGTERM');
  const exitBefore = process.listenerCount('exit');
  try {
    assert.equal(runner.isWgcBridgeReady(), true);
    const params = {
      workshopId: '112233',
      projectJsonPath: 'D:\\Workshop\\112233\\project.json',
      weExe: 'C:\\WE\\wallpaper64.exe',
      ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'h264_nvenc',
      width: 1920,
      height: 1080,
      fps: 30,
      savedProps: { bloom: true, speed: 1.5 },
    };

    // 并发双击同一场景 -> 串行互斥，仅拉起 1 次 WGC 桥，第二次复用
    const [r1, r2] = await Promise.all([runner.startLiveBridge(params), runner.startLiveBridge(params)]);
    await new Promise((r) => setTimeout(r, 15));
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(r2.reused, true);
    assert.equal(r1.port, r2.port);
    assert.equal(r1.token, r2.token);
    assert.match(r1.token, /^[0-9a-f]{48}$/);
    assert.equal(spawnCalls.length, 1);

    // 验证冷启动 openWallpaper 走 detached + unref（永不因驻留不退出而被 SIGTERM 强杀）+ ready 后下发 applyProperties
    assert.equal(weSpawnCalls.length, 1);
    const weSp = weSpawnCalls[0];
    assert.equal(weSp.spawnOpts.detached, true);
    assert.equal(weSp.spawnOpts.stdio, 'ignore');
    assert.equal(weSp.spawnOpts.windowsHide, false);
    assert.equal(weSp.child.unrefCalled, true);
    assert.equal(weSp.child.killed, false);
    assert.ok(weSp.args.includes('openWallpaper'));
    assert.ok(weSp.args.includes('-playInWindow'));
    assert.ok(weSp.args.includes('ObsidianPrismScene'));
    const propsCall = execCalls.find((c) => c.args.includes('applyProperties'));
    assert.ok(propsCall);
    assert.ok(propsCall.args.includes('-location'));

    // 验证 WGC 桥 spawn 数组参数与 0 shell（含 --wait-ms 18000）
    const sp = spawnCalls[0];
    assert.equal(sp.spawnOpts.windowsHide, true);
    assert.equal(sp.spawnOpts.shell, undefined);
    assert.ok(sp.args.includes('--window-title'));
    assert.ok(sp.args.includes('--port'));
    assert.ok(sp.args.includes('--token'));
    assert.ok(sp.args.includes('--encoder'));
    assert.ok(sp.args.includes('h264_nvenc'));
    assert.ok(sp.args.includes('--wait-ms'));
    assert.ok(sp.args.includes('18000'));
    assert.ok(sp.args.includes('--parent-pid'));
    assert.ok(sp.args.includes(String(process.pid)));

    // 切换到新场景 -> 先停旧桥关旧窗再启新桥
    const r3 = await runner.startLiveBridge({ ...params, workshopId: '445566', projectJsonPath: 'D:\\Workshop\\445566\\project.json' });
    assert.equal(r3.ok, true);
    assert.equal(r3.workshopId, '445566');
    assert.equal(spawnCalls.length, 2);
    assert.equal(spawnCalls[0].child.killed, true);
    assert.ok(closeWindowCalls >= 1);

    // 停止桥并验证关闭窗口与清空活跃态
    const stopRes = await runner.stopLiveBridge({ closeWeWindow: true });
    assert.equal(stopRes.ok, true);
    assert.equal(stopRes.stopped, true);
    assert.equal(runner.getActiveBridge(), null);
    assert.equal(spawnCalls[1].child.killed, true);
  } finally {
    await runner.dispose();
  }
  assert.equal(process.listenerCount('SIGTERM'), sigtermBefore, 'dispose 后必须解绑 SIGTERM 看门狗');
  assert.equal(process.listenerCount('exit'), exitBefore, 'dispose 后必须解绑 exit 看门狗');

  // 握手返回 error 事件 -> 自动清理子进程与 WE 窗
  let errCleanupClosed = 0;
  let errChild = null;
  const failRunner = createWgcRunner({
    dlcDir: 'C:\\PrismTest\\dlc',
    existsSync: () => true,
    openWaitMs: 5,
    readyTimeoutMs: 200,
    weBridge: { closeSceneWindow: async () => { errCleanupClosed += 1; } },
    execFileImpl: (_f, _a, _o, cb) => cb(null, '', ''),
    spawnImpl: (_f, args) => {
      if (Array.isArray(args) && args.includes('openWallpaper')) {
        const w = new EventEmitter();
        w.unref = () => {};
        return w;
      }
      errChild = createFakeWgcChild({ autoReadyPort: 0, readyDelayMs: 10, failEvent: { event: 'error', code: 'hwnd_not_found', message: 'window missing' } });
      return errChild;
    },
  });
  try {
    const failRes = await failRunner.startLiveBridge({
      workshopId: '998877',
      projectJsonPath: 'D:\\Workshop\\998877\\project.json',
      weExe: 'C:\\WE\\wallpaper64.exe',
      ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
    });
    assert.equal(failRes.ok, false);
    assert.equal(failRes.code, 'hwnd_not_found');
    assert.equal(errChild.killed, true);
    assert.equal(errCleanupClosed, 1);
  } finally {
    await failRunner.dispose();
  }
});

test('requestBakeViaWgc Mock WS、真实 127.0.0.1 RFC6455 回环 WS 与 fallbackToGdigrab', async () => {
  // 1) 未运行桥 -> 回落 gdigrab
  const idleRunner = createWgcRunner({ existsSync: () => false });
  const idleBake = await idleRunner.requestBakeViaWgc({ outputPath: 'C:\\out\\a.mp4' });
  assert.equal(idleBake.ok, false);
  assert.equal(idleBake.fallbackToGdigrab, true);
  assert.equal(idleBake.reason, 'wgc_not_running');

  // 2) DI wsConnectImpl Mock 成功与进度回调
  const progressEvents = [];
  const sentPayloads = [];
  const mockRunner = createWgcRunner({
    dlcDir: 'C:\\PrismTest\\dlc',
    existsSync: () => true,
    openWaitMs: 5,
    stopGraceMs: 10,
    weBridge: { closeSceneWindow: async () => ({ ok: true }) },
    execFileImpl: (_f, _a, _o, cb) => cb(null, '', ''),
    spawnImpl: (_f, args) => {
      if (Array.isArray(args) && args.includes('openWallpaper')) {
        const w = new EventEmitter();
        w.unref = () => {};
        return w;
      }
      return createFakeWgcChild({ autoReadyPort: 56123, readyDelayMs: 5 });
    },
    wsConnectImpl: async (_url, handlers) => ({
      send(raw) {
        const msg = JSON.parse(raw);
        sentPayloads.push(msg);
        if (msg.type === 'bake') {
          queueMicrotask(() => {
            handlers.onMessage?.(JSON.stringify({ type: 'bake_progress', pct: 50 }));
            handlers.onMessage?.(JSON.stringify({ type: 'bake_done', ok: true, outputPath: msg.outputPath, bytes: 204800 }));
          });
        }
      },
      close() {},
    }),
  });
  try {
    const started = await mockRunner.startLiveBridge({
      workshopId: '223344',
      projectJsonPath: 'D:\\Workshop\\223344\\project.json',
      weExe: 'C:\\WE\\wallpaper64.exe',
      ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
    });
    assert.equal(started.ok, true);
    const bakeRes = await mockRunner.requestBakeViaWgc({
      outputPath: 'C:\\cache\\223344_abcdef012345.mp4',
      durationSec: 12,
      onProgress: (p) => progressEvents.push(p.pct),
    });
    assert.equal(bakeRes.ok, true);
    assert.equal(bakeRes.via, 'wgc');
    assert.equal(bakeRes.bytes, 204800);
    assert.deepEqual(progressEvents, [50]);
    assert.equal(sentPayloads[0].type, 'bake');
    assert.equal(sentPayloads[0].durationSec, 12);
  } finally {
    await mockRunner.dispose();
  }

  // 3) 真实 127.0.0.1 RFC 6455 WebSocket 服务端验证零依赖内置客户端
  let serverReceivedText = '';
  const wsServer = http.createServer();
  wsServer.on('upgrade', (req, socket) => {
    socket.on('error', () => {});
    const key = req.headers['sec-websocket-key'];
    const accept = crypto.createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`
    );
    socket.on('data', (chunk) => {
      if ((chunk[0] & 0x0f) === 0x8) { try { socket.end(); } catch {} return; }
      const text = decodeFirstClientFrame(chunk);
      if (text && !socket.destroyed) {
        serverReceivedText = text;
        socket.write(encodeServerTextFrame(JSON.stringify({ type: 'bake_progress', pct: 80 })));
        socket.write(encodeServerTextFrame(JSON.stringify({ type: 'bake_done', ok: true, bytes: 98765 })));
      }
    });
  });
  await new Promise((r) => wsServer.listen(0, '127.0.0.1', r));
  const wsPort = wsServer.address().port;
  try {
    const msgs = [];
    let resolveDone;
    const donePromise = new Promise((r) => { resolveDone = r; });
    const client = await connectLoopbackWebSocket(`ws://127.0.0.1:${wsPort}/stream?token=abc`, {
      onMessage: (t) => {
        msgs.push(JSON.parse(t));
        if (msgs.length >= 2) resolveDone();
      },
    });
    client.sendJson({ type: 'bake', outputPath: 'C:\\x.mp4', durationSec: 10 });
    await Promise.race([donePromise, new Promise((r) => setTimeout(r, 1500))]);
    client.close();
    assert.equal(JSON.parse(serverReceivedText).type, 'bake');
    assert.equal(msgs.length, 2);
    assert.equal(msgs[0].pct, 80);
    assert.equal(msgs[1].bytes, 98765);
  } finally {
    await new Promise((r) => wsServer.close(r));
  }
});

test('WallpaperService + PrismDock RPC: select-steam live-wgc、不落盘 token、切离清理与 we-scene-switch-mode 双向切换', async () => {
  const tmp = makeTmp('prism-wgc-svc-');
  const dlcDir = path.join(tmp, 'dlc');
  const configPath = path.join(tmp, 'obsidian-prism-wallpaper.json');
  const steamRoot = path.join(tmp, 'workshop', '431960');
  const sceneDir = path.join(steamRoot, '667788');
  const videoDir = path.join(steamRoot, '667799');
  const wgcBinExe = path.join(dlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe');

  fs.mkdirSync(sceneDir, { recursive: true });
  fs.writeFileSync(path.join(sceneDir, 'project.json'), JSON.stringify({
    title: 'Live Neon Scene',
    type: 'scene',
    preview: 'preview.jpg',
    general: { properties: { bloom: { type: 'bool', value: true } } },
  }));
  makeSampleJpg(path.join(sceneDir, 'preview.jpg'));

  fs.mkdirSync(videoDir, { recursive: true });
  fs.writeFileSync(path.join(videoDir, 'project.json'), JSON.stringify({
    title: 'Normal Video',
    type: 'video',
    file: 'loop.mp4',
    preview: 'preview.jpg',
  }));
  makeSampleMp4(path.join(videoDir, 'loop.mp4'));
  makeSampleJpg(path.join(videoDir, 'preview.jpg'));

  assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, dlcDir, platform: 'win32' }).ok, true);
  fs.mkdirSync(path.dirname(wgcBinExe), { recursive: true });
  fs.writeFileSync(wgcBinExe, Buffer.from('MZ-mock-wgc-bridge'));

  let spawnCount = 0;
  let lastChild = null;
  let closeCalls = 0;
  let refreshCount = 0;

  const svc = createWallpaperService({
    baseDir: tmp,
    configPath,
    dlcDir,
    platform: 'win32',
    openWaitMs: 5,
    stopGraceMs: 10,
    readyTimeoutMs: 250,
    detectEnvironmentImpl: async () => ({
      ok: true,
      supported: true,
      weExe: 'C:\\WE\\wallpaper64.exe',
      ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'h264_nvenc',
      encoders: { h264_nvenc: true, libx264: true, nvenc: true },
      captureModes: { gdigrab: true, ddagrab: false },
      wgcAvailable: true,
      wgcBridgeExe: wgcBinExe,
      engineMode: 'live-wgc',
    }),
    execFileImpl: (_file, args, _opts, cb) => {
      if (Array.isArray(args) && args.includes('closeWallpaper')) closeCalls += 1;
      cb(null, '', '');
    },
    spawnImpl: (_file, args) => {
      if (Array.isArray(args) && args.includes('openWallpaper')) {
        const w = new EventEmitter();
        w.unref = () => {};
        return w;
      }
      spawnCount += 1;
      lastChild = createFakeWgcChild({ autoReadyPort: 57000 + spawnCount, readyDelayMs: 5 });
      return lastChild;
    },
    wsConnectImpl: async (_url, handlers) => ({
      send(raw) {
        const msg = JSON.parse(raw);
        if (msg.type === 'bake') {
          makeSampleMp4(msg.outputPath);
          queueMicrotask(() => {
            handlers.onMessage?.(JSON.stringify({ type: 'bake_progress', pct: 100 }));
            handlers.onMessage?.(JSON.stringify({ type: 'bake_done', ok: true, outputPath: msg.outputPath, bytes: 64 }));
          });
        }
      },
      close() {},
    }),
  });

  try {
    await svc.handleRpc('authorize-steam', { path: steamRoot });
    await svc.handleRpc('scan-steam');

    // 1) we-scene-env 报告 wgcBridgeReady + engineMode
    const envRes = await svc.handleRpc('we-scene-env', {});
    assert.equal(envRes.wgcBridgeReady, true);
    assert.equal(envRes.wgcBridgePath, wgcBinExe);
    assert.equal(envRes.engineMode, 'live-wgc');
    assert.equal(envRes.liveActiveWorkshopId, '');

    // 2) select-steam 自动启动 live-wgc，内存注入 liveScene，磁盘 0 token / port
    const selRes = await svc.handleRpc('select-steam', { workshopId: '667788', slot: 'dark' });
    assert.equal(selRes.ok, true);
    assert.equal(selRes.engineMode, 'live-wgc');
    assert.equal(selRes.liveScene.workshopId, '667788');
    assert.equal(selRes.liveScene.port, 57001);
    assert.match(selRes.liveScene.token, /^[0-9a-f]{48}$/);
    assert.equal(selRes.config.slots.dark.mediaType, 'live-scene');
    assert.equal(selRes.config.liveScene.port, 57001);
    assert.equal(selRes.config.slotMediaMeta.dark.liveScene.token, selRes.liveScene.token);
    assert.ok(selRes.config.slotMediaMeta.dark.previewUrl.includes('/wallpaper/'));

    const diskText = fs.readFileSync(configPath, 'utf8');
    assert.equal(diskText.includes(selRes.liveScene.token), false, 'WGC token 绝不可写入磁盘配置');
    assert.equal(diskText.includes('"liveScene"'), false, 'volatile liveScene 绝不可写入磁盘配置');
    assert.equal(diskText.includes('57001'), false, 'volatile port 绝不可写入磁盘配置');

    const envActive = await svc.handleRpc('we-scene-env', {});
    assert.equal(envActive.liveActiveWorkshopId, '667788');

    // 3) 通过 Prism Dock RPC we-scene-switch-mode 切到 baked-loop（经 WGC 录播固化并自动停桥 + 触发广播）
    const dockCtx = {
      baseDir: tmp,
      configDir: tmp,
      dlcDir,
      rpc: { channelOrchestrator: { ensureWallpaperService: async () => svc } },
      broadcastConfigRefresh: async () => { refreshCount += 1; },
    };
    const toBaked = await executePrismDockAction('we-scene-switch-mode', { mode: 'baked-loop', workshopId: '667788', slot: 'dark' }, dockCtx);
    assert.equal(toBaked.ok, true);
    assert.equal(toBaked.mode, 'baked-loop');
    assert.equal(toBaked.via, 'wgc');
    assert.equal(toBaked.bakedScene, true);
    assert.equal(svc.wgcRunner.getActiveBridge(), null);
    assert.equal(svc.getConfigSync('dark').liveScene, undefined);
    assert.ok(refreshCount >= 1);

    // 4) 再切回 live-wgc
    const toLive = await executePrismDockAction('we-scene-switch-mode', { mode: 'live-wgc', workshopId: '667788', slot: 'dark' }, dockCtx);
    assert.equal(toLive.ok, true);
    assert.equal(toLive.mode, 'live-wgc');
    assert.equal(toLive.liveScene.workshopId, '667788');
    assert.equal(svc.getConfigSync('dark').slots.dark.mediaType, 'live-scene');

    // 5) 再切到 cached baked-loop（命中缓存 0 录制）
    const toBakedCached = await executePrismDockAction('we-scene-switch-mode', { mode: 'baked-loop', workshopId: '667788', slot: 'dark' }, dockCtx);
    assert.equal(toBakedCached.ok, true);
    assert.equal(toBakedCached.cached, true);
    assert.equal(svc.wgcRunner.getActiveBridge(), null);

    // 6) 切回 live-wgc 后切到普通视频壁纸 -> 必须停桥回收 WE 窗
    await svc.handleRpc('select-steam', { workshopId: '667788', slot: 'dark' });
    assert.ok(svc.wgcRunner.getActiveBridge());
    const childBeforeSwitch = lastChild;
    const videoSel = await svc.handleRpc('select-steam', { workshopId: '667799', slot: 'dark' });
    assert.equal(videoSel.ok, true);
    assert.equal(svc.wgcRunner.getActiveBridge(), null);
    assert.equal(childBeforeSwitch.killed, true);
    assert.equal(svc.getConfigSync('dark').liveScene, undefined);

    // 7) 开启 live-wgc 后关闭壁纸总开关 enabled:false -> 自动停桥
    await svc.handleRpc('select-steam', { workshopId: '667788', slot: 'dark' });
    assert.ok(svc.wgcRunner.getActiveBridge());
    await svc.handleRpc('save-config', { enabled: false });
    assert.equal(svc.wgcRunner.getActiveBridge(), null);
    assert.ok(closeCalls >= 1);
  } finally {
    await svc.dispose();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('live-wgc 启动仅下发偏离默认值的增量覆盖属性，we-scene-props-set 自动提取增量键', async () => {
  const tmp = makeTmp('prism-wgc-delta-');
  const steamRoot = path.join(tmp, 'steam', '431960');
  const dlcDir = path.join(tmp, 'dlc');
  const configPath = path.join(tmp, 'wallpaper.json');
  const sceneDir = path.join(steamRoot, '778899');
  const wgcBinExe = path.join(dlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe');

  fs.mkdirSync(sceneDir, { recursive: true });
  fs.writeFileSync(path.join(sceneDir, 'project.json'), JSON.stringify({
    title: 'Delta Scene',
    type: 'scene',
    preview: 'preview.jpg',
    general: {
      properties: {
        bloom: { type: 'bool', value: true },
        speed: { type: 'slider', value: 1 },
        mode: { type: 'combo', value: '0', options: [{ label: 'A', value: '0' }, { label: 'B', value: '1' }] },
      },
    },
  }));
  makeSampleJpg(path.join(sceneDir, 'preview.jpg'));
  assert.equal(installLocalEngineDlc('wallpaper-scene-engine', { baseDir: tmp, dlcDir, platform: 'win32' }).ok, true);
  fs.mkdirSync(path.dirname(wgcBinExe), { recursive: true });
  fs.writeFileSync(wgcBinExe, Buffer.from('MZ-mock-wgc-bridge'));

  const applyPayloads = [];
  let spawnSeq = 0;
  const svc = createWallpaperService({
    baseDir: tmp,
    configPath,
    dlcDir,
    platform: 'win32',
    openWaitMs: 5,
    stopGraceMs: 10,
    readyTimeoutMs: 250,
    detectEnvironmentImpl: async () => ({
      ok: true, supported: true, weExe: 'C:\\WE\\wallpaper64.exe', ffmpegExe: 'C:\\ffmpeg\\ffmpeg.exe',
      preferredEncoder: 'h264_nvenc', encoders: { h264_nvenc: true, libx264: true },
      captureModes: { gdigrab: true, ddagrab: false }, wgcAvailable: true, wgcBridgeExe: wgcBinExe, engineMode: 'live-wgc',
    }),
    execFileImpl: (_file, args, _opts, cb) => {
      if (Array.isArray(args) && args.includes('applyProperties')) {
        const pIdx = args.indexOf('-properties');
        applyPayloads.push(String(args[pIdx + 1] || ''));
      }
      cb(null, '', '');
    },
    spawnImpl: (_file, args) => {
      if (Array.isArray(args) && args.includes('openWallpaper')) { const w = new EventEmitter(); w.unref = () => {}; return w; }
      spawnSeq += 1;
      return createFakeWgcChild({ autoReadyPort: 58000 + spawnSeq, readyDelayMs: 5 });
    },
  });

  try {
    await svc.handleRpc('authorize-steam', { path: steamRoot });
    await svc.handleRpc('scan-steam');

    // 1) 未修改任何默认属性时，启动 live-wgc 不得调用全量 applyProperties
    const sel1 = await svc.handleRpc('select-steam', { workshopId: '778899', slot: 'dark' });
    assert.equal(sel1.ok, true);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(applyPayloads.length, 0, '全默认属性启动时应跳过 applyProperties');

    // 2) 通过 we-scene-props-set 提交全量表单（仅 mode 改为 "1"），只应下发增量 { mode: "1" }
    const setRes = await svc.handleRpc('we-scene-props-set', {
      workshopId: '778899',
      properties: { bloom: true, speed: 1, mode: '1' },
      livePreview: true,
      delayMs: 0,
    });
    assert.equal(setRes.livePreviewApplied, true);
    assert.equal(applyPayloads.length, 1);
    assert.deepEqual(JSON.parse(applyPayloads[0].slice(5, -5)), { mode: '1' });

    // 3) 切出再重进 live-wgc，启动只应下发偏离默认值的 { mode: "1" }
    await svc.handleRpc('we-scene-close', {});
    applyPayloads.length = 0;
    const sw2 = await svc.handleRpc('we-scene-switch-mode', { mode: 'live-wgc', workshopId: '778899', slot: 'dark' });
    assert.equal(sw2.ok, true);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(applyPayloads.length, 1);
    assert.deepEqual(JSON.parse(applyPayloads[0].slice(5, -5)), { mode: '1' });
  } finally {
    await svc.dispose();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
