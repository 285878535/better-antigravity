// Obsidian Prism — Wave K2 实时零遮挡 WGC 采集桥子进程生命周期运行器（0 外部依赖 ESM）
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { getDefaultDlcBaseDir } from './dlc-manager-service.mjs';
import {
  DEFAULT_WE_WINDOW_TITLE,
  assertSafeWeArgs,
  assertValidWorkshopId,
  buildApplyPropertiesArgs,
  buildCloseWallpaperArgs,
  buildOpenWallpaperArgs,
  execWeCommand,
  sanitizeWindowTitle,
} from './wallpaper-we-bridge.mjs';

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const DEFAULT_READY_TIMEOUT_MS = 25000;
const DEFAULT_WAIT_WINDOW_MS = 18000;
const DEFAULT_OPEN_WAIT_MS = 800;
const DEFAULT_STOP_GRACE_MS = 600;
const DEFAULT_WS_CONNECT_TIMEOUT_MS = 5000;
const MAX_WS_FRAME_BYTES = 16 * 1024 * 1024;

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clampInt = (val, min, max, fb) => (Number.isFinite(Number(val)) ? Math.max(min, Math.min(max, Math.round(Number(val)))) : fb);
const safeExists = (fn, p) => { try { return Boolean(p && fn(p)); } catch { return false; } };

/** 解析 WGC 伴生采集桥二进制绝对路径，与 dlc-manager-service / channel-services 同源。 */
export function resolveWgcBridgeExePath({ rootDir, baseDir, dlcDir, wgcBridgeExe, homeDir } = {}) {
  if (typeof wgcBridgeExe === 'string' && wgcBridgeExe.trim()) return path.resolve(wgcBridgeExe.trim());
  const resolvedDlcDir = typeof dlcDir === 'string' && dlcDir.trim()
    ? path.resolve(dlcDir.trim())
    : path.join(
      typeof rootDir === 'string' && rootDir.trim()
        ? path.resolve(rootDir.trim())
        : (typeof baseDir === 'string' && baseDir.trim() ? path.resolve(baseDir.trim()) : getDefaultDlcBaseDir(homeDir || os.homedir())),
      'dlc'
    );
  return path.join(resolvedDlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe');
}

function encodeClientWsFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(String(payloadBuf || ''), 'utf8');
  const len = payload.length;
  const mask = crypto.randomBytes(4);
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | (opcode & 0x0f), 0x80 | len]);
  } else if (len <= 0xffff) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i += 1) masked[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([header, mask, masked]);
}

/** 零依赖最小 RFC 6455 127.0.0.1 回环 WebSocket 客户端（仅用于与本机 WGC 桥通信）。 */
export function connectLoopbackWebSocket(urlStr, handlers = {}, opts = {}) {
  return new Promise((resolve, reject) => {
    let parsed;
    try { parsed = new URL(String(urlStr || '')); } catch { reject(new Error('invalid_ws_url')); return; }
    const port = Number(parsed.port);
    if (parsed.protocol !== 'ws:' || parsed.hostname !== '127.0.0.1' || !Number.isInteger(port) || port < 1 || port > 65535) {
      reject(new Error('non_loopback_ws_url'));
      return;
    }
    const wsKey = crypto.randomBytes(16).toString('base64');
    const expectedAccept = crypto.createHash('sha1').update(`${wsKey}${WS_GUID}`).digest('base64');
    const connectTimeoutMs = clampInt(opts.connectTimeoutMs, 200, 30000, DEFAULT_WS_CONNECT_TIMEOUT_MS);

    let settled = false, closed = false, socket = null, rxBuf = Buffer.alloc(0), fragOpcode = 0, fragChunks = [];

    const req = http.request({
      host: '127.0.0.1', port, method: 'GET', path: `${parsed.pathname || '/'}${parsed.search || ''}`,
      headers: {
        Host: `127.0.0.1:${port}`, Upgrade: 'websocket', Connection: 'Upgrade',
        'Sec-WebSocket-Key': wsKey, 'Sec-WebSocket-Version': '13', Origin: `http://127.0.0.1:${port}`,
      },
    });

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { req.destroy(); } catch {}
      reject(new Error('ws_connect_timeout'));
    }, connectTimeoutMs);
    timer.unref?.();
    const clearTimer = () => { try { clearTimeout(timer); } catch {} };

    const closeSocket = (code = 1000) => {
      if (closed) return;
      closed = true;
      if (socket && !socket.destroyed) {
        try {
          const payload = Buffer.allocUnsafe(2);
          payload.writeUInt16BE(code, 0);
          socket.write(encodeClientWsFrame(0x8, payload));
        } catch {}
        try { socket.end(); } catch {}
        try { socket.destroy(); } catch {}
      }
    };

    const sendRaw = (opcode, data) => {
      if (closed || !socket || socket.destroyed) return false;
      try { socket.write(encodeClientWsFrame(opcode, data)); return true; } catch { return false; }
    };

    const client = {
      send: (data) => sendRaw(0x1, typeof data === 'string' ? data : JSON.stringify(data)),
      sendJson: (obj) => sendRaw(0x1, JSON.stringify(obj)),
      close: closeSocket,
      isClosed: () => closed,
    };

    const dispatchPayload = (opcode, payload) => {
      if (opcode === 0x1) {
        const text = payload.toString('utf8');
        if (typeof handlers.onMessage === 'function') { try { handlers.onMessage(text); } catch {} }
        else if (typeof handlers.onJson === 'function') { try { handlers.onJson(JSON.parse(text)); } catch {} }
      } else if (opcode === 0x2) { try { handlers.onBinary?.(payload); } catch {} }
      else if (opcode === 0x9) sendRaw(0xA, payload);
      else if (opcode === 0x8) closeSocket(1000);
    };

    const drainFrames = () => {
      while (rxBuf.length >= 2) {
        const b0 = rxBuf[0], b1 = rxBuf[1];
        const fin = (b0 & 0x80) !== 0, opcode = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
        let payloadLen = b1 & 0x7f, offset = 2;
        if (payloadLen === 126) {
          if (rxBuf.length < 4) return;
          payloadLen = rxBuf.readUInt16BE(2); offset = 4;
        } else if (payloadLen === 127) {
          if (rxBuf.length < 10) return;
          const bigLen = rxBuf.readBigUInt64BE(2);
          if (bigLen > BigInt(MAX_WS_FRAME_BYTES)) { closeSocket(1009); return; }
          payloadLen = Number(bigLen); offset = 10;
        }
        if (payloadLen > MAX_WS_FRAME_BYTES) { closeSocket(1009); return; }
        const maskLen = masked ? 4 : 0;
        if (rxBuf.length < offset + maskLen + payloadLen) return;
        let payload = rxBuf.subarray(offset + maskLen, offset + maskLen + payloadLen);
        if (masked) {
          const maskKey = rxBuf.subarray(offset, offset + 4);
          const unmasked = Buffer.allocUnsafe(payloadLen);
          for (let i = 0; i < payloadLen; i += 1) unmasked[i] = payload[i] ^ maskKey[i & 3];
          payload = unmasked;
        } else {
          payload = Buffer.from(payload);
        }
        rxBuf = rxBuf.subarray(offset + maskLen + payloadLen);
        if (opcode >= 0x8) { dispatchPayload(opcode, payload); continue; }
        if (opcode !== 0x0) {
          if (fin) dispatchPayload(opcode, payload);
          else { fragOpcode = opcode; fragChunks = [payload]; }
        } else if (fragOpcode !== 0) {
          fragChunks.push(payload);
          if (fin) {
            const full = Buffer.concat(fragChunks), op = fragOpcode;
            fragOpcode = 0; fragChunks = [];
            dispatchPayload(op, full);
          }
        }
      }
    };

    req.on('upgrade', (res, sock, head) => {
      clearTimer();
      const accept = String(res.headers?.['sec-websocket-accept'] || '').trim();
      if (res.statusCode !== 101 || accept !== expectedAccept) {
        try { sock.destroy(); } catch {}
        if (!settled) { settled = true; reject(new Error('ws_handshake_failed')); }
        return;
      }
      socket = sock;
      sock.on('data', (chunk) => {
        if (closed) return;
        rxBuf = rxBuf.length > 0 ? Buffer.concat([rxBuf, chunk]) : Buffer.from(chunk);
        drainFrames();
      });
      sock.on('error', (err) => { if (!closed) { closed = true; try { handlers.onError?.(err); } catch {} } });
      sock.on('close', () => { const wasClosed = closed; closed = true; if (!wasClosed) { try { handlers.onClose?.(); } catch {} } });
      if (head && head.length > 0) { rxBuf = Buffer.from(head); drainFrames(); }
      if (!settled) { settled = true; try { handlers.onOpen?.(client); } catch {} resolve(client); }
    });

    req.on('response', (res) => { clearTimer(); res.resume?.(); if (!settled) { settled = true; reject(new Error(`ws_unexpected_http_${res.statusCode || 0}`)); } });
    req.on('error', (err) => { clearTimer(); if (!settled) { settled = true; reject(err); } });
    req.end();
  });
}

function sendWsMessage(ws, payload) {
  if (!ws) return false;
  if (typeof ws.sendJson === 'function') return ws.sendJson(payload) !== false;
  if (typeof ws.send === 'function') { ws.send(JSON.stringify(payload)); return true; }
  return false;
}

/** 创建 WGC 实时采集桥子进程运行器（内置互斥队列、epoch 隔离、WS 固化录制与进程看门狗）。 */
export function createWgcRunner(opts = {}) {
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const spawnImpl = typeof opts.spawnImpl === 'function' ? opts.spawnImpl : spawn;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const weBridge = opts.weBridge || null;
  const readyTimeoutMs = clampInt(opts.readyTimeoutMs ?? opts.timeoutMs, 100, 60000, DEFAULT_READY_TIMEOUT_MS);
  const waitWindowMs = clampInt(opts.waitWindowMs, 500, 60000, DEFAULT_WAIT_WINDOW_MS);
  const openWaitMs = clampInt(opts.openWaitMs, 0, 5000, DEFAULT_OPEN_WAIT_MS);
  const stopGraceMs = clampInt(opts.stopGraceMs, 0, 5000, DEFAULT_STOP_GRACE_MS);
  const defaultTitle = sanitizeWindowTitle(opts.windowTitle || DEFAULT_WE_WINDOW_TITLE);
  const onBridgeExit = typeof opts.onBridgeExit === 'function' ? opts.onBridgeExit : null;

  const resolveExePath = () => resolveWgcBridgeExePath({
    rootDir: opts.rootDir, baseDir: opts.baseDir, dlcDir: opts.dlcDir, wgcBridgeExe: opts.wgcBridgeExe, homeDir: opts.homeDir,
  });

  let opQueue = Promise.resolve(), sessionEpoch = 0, activeBridge = null, disposed = false, watchdogBound = false;
  const runSerialized = (task) => {
    const next = opQueue.then(task, task);
    opQueue = next.then(() => undefined, () => undefined);
    return next;
  };

  function killChildSync(child) {
    if (!child || child.killed) return;
    try { if (typeof child.kill === 'function') child.kill('SIGTERM'); } catch {
      try { if (typeof child.kill === 'function') child.kill(); } catch {}
    }
  }

  const onProcessExit = () => {
    if (activeBridge && !activeBridge.exited) {
      activeBridge.exited = true;
      killChildSync(activeBridge.child);
      activeBridge = null;
    }
  };
  const onProcessSignal = () => { onProcessExit(); };

  function bindWatchdog() {
    if (watchdogBound || disposed) return;
    watchdogBound = true;
    process.once('SIGTERM', onProcessSignal);
    process.once('SIGINT', onProcessSignal);
    process.once('exit', onProcessExit);
  }
  function unbindWatchdog() {
    if (!watchdogBound) return;
    watchdogBound = false;
    try { process.removeListener('SIGTERM', onProcessSignal); } catch {}
    try { process.removeListener('SIGINT', onProcessSignal); } catch {}
    try { process.removeListener('exit', onProcessExit); } catch {}
  }

  async function openWeSceneWindow({ weExe, projectJsonPath, windowTitle, width, height }) {
    if (typeof weBridge?.openSceneWindow === 'function') {
      await weBridge.openSceneWindow({ projectJsonPath, windowTitle, width, height, borderless: true, activate: false });
      return;
    }
    const openArgs = buildOpenWallpaperArgs({ projectJsonPath, windowTitle, width, height, borderless: true, activate: false });
    assertSafeWeArgs(openArgs);
    let spawnErr = null;
    const weChild = spawnImpl(weExe, openArgs, { detached: true, stdio: 'ignore', windowsHide: false });
    weChild?.once?.('error', (err) => { spawnErr = err; });
    try { weChild?.unref?.(); } catch {}
    if (openWaitMs > 0) await new Promise((r) => setTimeout(r, openWaitMs));
    if (spawnErr) throw spawnErr;
  }

  async function applyWeSceneProps({ weExe, workshopId, windowTitle, savedProps }) {
    if (!isPlainObject(savedProps) || Object.keys(savedProps).length === 0) return;
    if (typeof weBridge?.execWeCommand === 'function') {
      await weBridge.execWeCommand(weExe, buildApplyPropertiesArgs({ windowTitle, properties: savedProps }), { execFileImpl });
      return;
    }
    if (weExe) {
      await execWeCommand(weExe, buildApplyPropertiesArgs({ windowTitle, properties: savedProps }), { execFileImpl });
      return;
    }
    if (typeof weBridge?.applyPropertiesDebounced === 'function') {
      await weBridge.applyPropertiesDebounced(workshopId, savedProps, { delayMs: 0, persist: false, windowTitle });
    }
  }

  async function closeWeSceneWindowSafe(windowTitle, weExe = '') {
    const safeTitle = sanitizeWindowTitle(windowTitle || defaultTitle);
    try {
      if (typeof weBridge?.closeSceneWindow === 'function') { await weBridge.closeSceneWindow(safeTitle); return; }
      if (weExe) await execWeCommand(weExe, buildCloseWallpaperArgs({ windowTitle: safeTitle }), { execFileImpl });
    } catch {}
  }

  async function connectWs(bridge, handlers = {}, connectOpts = {}) {
    const wsUrl = `ws://127.0.0.1:${bridge.port}/stream?token=${encodeURIComponent(bridge.token)}`;
    if (typeof opts.wsConnectImpl === 'function') return await Promise.resolve(opts.wsConnectImpl(wsUrl, handlers, connectOpts));
    return await connectLoopbackWebSocket(wsUrl, handlers, connectOpts);
  }

  async function _stopUnlocked({ closeWeWindow = true, forceCloseWeWindow = false } = {}) {
    sessionEpoch += 1;
    const prev = activeBridge;
    activeBridge = null;

    if (prev && !prev.exited) {
      const child = prev.child;
      const waitExit = new Promise((resolve) => {
        if (!child || typeof child.once !== 'function') { resolve(); return; }
        let done = false;
        const finish = () => { if (!done) { done = true; clearTimeout(t); resolve(); } };
        const t = setTimeout(finish, stopGraceMs);
        t.unref?.();
        child.once('exit', finish);
        child.once('close', finish);
      });
      let wsSent = false;
      if (prev.port > 0 && prev.token) {
        try {
          const ws = await connectWs(prev, {}, { connectTimeoutMs: Math.min(400, stopGraceMs || 200) });
          wsSent = sendWsMessage(ws, { type: 'shutdown' });
          try { ws?.close?.(1000); } catch {}
        } catch {}
      }
      if (!wsSent && child?.stdin && typeof child.stdin.write === 'function' && !child.stdin.destroyed) {
        try { child.stdin.write(`${JSON.stringify({ type: 'shutdown' })}\n`); } catch {}
      }
      try { if (child?.stdin && typeof child.stdin.end === 'function' && !child.stdin.destroyed) child.stdin.end(); } catch {}
      if (stopGraceMs > 0) await waitExit;
      if (!prev.exited) { prev.exited = true; killChildSync(child); }
    }

    const shouldCloseWe = closeWeWindow !== false && (Boolean(prev) || forceCloseWeWindow === true);
    if (shouldCloseWe) await closeWeSceneWindowSafe(prev?.windowTitle || defaultTitle, prev?.weExe || '');
    return { ok: true, stopped: Boolean(prev), closedWeWindow: shouldCloseWe };
  }

  function waitBridgeReady(child, timeoutMs) {
    return new Promise((resolve) => {
      let settled = false, stdoutBuf = '', stderrTail = '';
      const finish = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        child?.stdout?.removeListener?.('data', onStdout);
        child?.stderr?.removeListener?.('data', onStderr);
        child?.removeListener?.('error', onError);
        child?.removeListener?.('exit', onExit);
        child?.removeListener?.('close', onExit);
        resolve(val);
      };
      const processLine = (rawLine) => {
        const line = String(rawLine || '').trim();
        if (!line || !line.startsWith('{')) return;
        let msg;
        try { msg = JSON.parse(line); } catch { return; }
        if (!isPlainObject(msg)) return;
        if (msg.event === 'ready') {
          const port = Number(msg.port);
          if (Number.isInteger(port) && port >= 1 && port <= 65535) finish({ ok: true, port, readyMsg: msg });
          else finish({ ok: false, code: 'wgc_invalid_port', error: 'WGC bridge reported invalid port' });
        } else if (msg.event === 'error') {
          finish({
            ok: false,
            code: typeof msg.code === 'string' && msg.code.trim() ? msg.code.trim() : 'wgc_bridge_error',
            error: typeof msg.message === 'string' && msg.message.trim() ? msg.message.trim() : 'WGC bridge error',
          });
        }
      };
      const onStdout = (chunk) => {
        stdoutBuf += String(chunk || '');
        let nlIdx = stdoutBuf.indexOf('\n');
        while (nlIdx >= 0) {
          const line = stdoutBuf.slice(0, nlIdx);
          stdoutBuf = stdoutBuf.slice(nlIdx + 1);
          processLine(line);
          if (settled) return;
          nlIdx = stdoutBuf.indexOf('\n');
        }
      };
      const onStderr = (chunk) => { stderrTail = (stderrTail + String(chunk || '')).slice(-1024); };
      const onError = (err) => finish({ ok: false, code: 'wgc_spawn_error', error: String(err?.message || err || 'spawn failed') });
      const onExit = (code, signal) => {
        if (stdoutBuf.trim()) processLine(stdoutBuf);
        if (settled) return;
        const tail = stderrTail.trim();
        finish({ ok: false, code: 'wgc_premature_exit', error: `WGC bridge exited before ready (code=${code ?? 'null'}, signal=${signal ?? 'none'})${tail ? `: ${tail}` : ''}` });
      };
      const timer = setTimeout(() => finish({ ok: false, code: 'wgc_ready_timeout', error: `WGC bridge ready handshake timed out after ${timeoutMs}ms` }), timeoutMs);
      timer.unref?.();
      child?.stdout?.on?.('data', onStdout);
      child?.stderr?.on?.('data', onStderr);
      child?.on?.('error', onError);
      child?.on?.('exit', onExit);
      child?.on?.('close', onExit);
    });
  }

  function startLiveBridge(params = {}) {
    return runSerialized(async () => {
      if (disposed) return { ok: false, code: 'runner_disposed', error: 'WGC runner is disposed' };
      let id, safeTitle;
      try {
        id = assertValidWorkshopId(params.workshopId);
        safeTitle = sanitizeWindowTitle(params.windowTitle || defaultTitle);
      } catch (err) {
        return { ok: false, code: 'invalid_params', error: String(err?.message || err) };
      }

      const w = clampInt(params.width, 160, 7680, 1920);
      const h = clampInt(params.height, 90, 4320, 1080);
      const safeFps = clampInt(params.fps, 1, 120, 30);
      const savedProps = isPlainObject(params.savedProps) ? params.savedProps : null;

      // 1) 同场景且尺寸/帧率一致且子进程存活 -> 直接复用并按需刷新属性
      if (activeBridge && !activeBridge.exited && activeBridge.workshopId === id && activeBridge.width === w
        && activeBridge.height === h && activeBridge.fps === safeFps && activeBridge.windowTitle === safeTitle) {
        if (savedProps && Object.keys(savedProps).length > 0) {
          try { await applyWeSceneProps({ weExe: params.weExe || activeBridge.weExe, workshopId: id, windowTitle: safeTitle, savedProps }); } catch {}
        }
        return {
          ok: true, port: activeBridge.port, token: activeBridge.token, width: activeBridge.width, height: activeBridge.height,
          fps: activeBridge.fps, workshopId: activeBridge.workshopId, engineMode: 'live-wgc', reused: true,
        };
      }

      // 2) 先清理旧桥与旧场景窗
      if (activeBridge) await _stopUnlocked({ closeWeWindow: true });

      const wgcExe = resolveExePath();
      if (!safeExists(existsFn, wgcExe)) return { ok: false, code: 'wgc_bridge_missing', error: 'WGC bridge executable not found', wgcBridgeExe: wgcExe };
      const projectJsonPath = typeof params.projectJsonPath === 'string' ? params.projectJsonPath.trim() : '';
      const weExe = typeof params.weExe === 'string' ? params.weExe.trim() : '';
      const ffmpegExe = typeof params.ffmpegExe === 'string' ? params.ffmpegExe.trim() : '';
      const preferredEncoder = typeof params.preferredEncoder === 'string' && params.preferredEncoder.trim() ? params.preferredEncoder.trim() : 'libx264';
      if (!projectJsonPath || CONTROL_CHAR_RE.test(projectJsonPath)) return { ok: false, code: 'invalid_project_json_path', error: 'projectJsonPath is required' };
      if (!weExe || CONTROL_CHAR_RE.test(weExe)) return { ok: false, code: 'we_not_found', error: 'Wallpaper Engine executable is missing' };
      if (!ffmpegExe || CONTROL_CHAR_RE.test(ffmpegExe)) return { ok: false, code: 'ffmpeg_not_found', error: 'ffmpeg executable is missing' };

      // 3) 异步 detached 拉起独立无边框场景窗口（绝不因冷启动常驻被 10s 超时强杀）
      try { await openWeSceneWindow({ weExe, projectJsonPath, windowTitle: safeTitle, width: w, height: h }); }
      catch (err) { return { ok: false, code: 'we_open_failed', error: String(err?.message || err) }; }

      // 4) 生成 48 字符随机 hex token 并以数组参数无 shell 拉起 WGC 桥（轮询最多 18s 等窗出现）
      const token = crypto.randomBytes(24).toString('hex');
      const spawnArgs = [
        '--window-title', safeTitle, '--port', '0', '--token', token, '--fps', String(safeFps),
        '--width', String(w), '--height', String(h), '--ffmpeg', ffmpegExe, '--encoder', preferredEncoder,
        '--parent-pid', String(process.pid), '--wait-ms', String(waitWindowMs),
      ];

      let child;
      try { child = spawnImpl(wgcExe, spawnArgs, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }); }
      catch (err) {
        await closeWeSceneWindowSafe(safeTitle, weExe);
        return { ok: false, code: 'wgc_spawn_failed', error: String(err?.message || err) };
      }

      // 5) 逐行解析 stdout 握手就绪事件
      const handshake = await waitBridgeReady(child, readyTimeoutMs);
      if (!handshake.ok) {
        killChildSync(child);
        await closeWeSceneWindowSafe(safeTitle, weExe);
        return { ok: false, code: handshake.code || 'wgc_start_failed', error: handshake.error || 'WGC bridge failed to start' };
      }

      // 6) 桥就绪后再异步下发已保存属性（不阻塞启动返回）
      if (savedProps && Object.keys(savedProps).length > 0) {
        void applyWeSceneProps({ weExe, workshopId: id, windowTitle: safeTitle, savedProps }).catch(() => {});
      }

      // 6) 记录活跃桥并绑定进程退出看门狗
      const epoch = ++sessionEpoch;
      const bridge = {
        epoch, workshopId: id, port: handshake.port, token, width: w, height: h, fps: safeFps,
        windowTitle: safeTitle, weExe, child, exited: false, startedAt: Date.now(),
      };
      activeBridge = bridge;
      bindWatchdog();

      const markExited = () => {
        if (bridge.exited) return;
        bridge.exited = true;
        if (activeBridge === bridge) activeBridge = null;
        try { onBridgeExit?.({ workshopId: bridge.workshopId, port: bridge.port, epoch: bridge.epoch }); } catch {}
      };
      child?.once?.('exit', markExited);
      child?.once?.('close', markExited);

      return {
        ok: true, port: bridge.port, token: bridge.token, width: bridge.width, height: bridge.height,
        fps: bridge.fps, workshopId: bridge.workshopId, engineMode: 'live-wgc',
      };
    });
  }

  function requestBakeViaWgc({ outputPath, durationSec = 15, onProgress, timeoutMs } = {}) {
    return runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: false, fallbackToGdigrab: true, reason: 'wgc_not_running' };
      const targetOut = typeof outputPath === 'string' ? outputPath.trim() : '';
      if (!targetOut || CONTROL_CHAR_RE.test(targetOut)) return { ok: false, fallbackToGdigrab: true, error: 'invalid_output_path' };
      const safeDuration = clampInt(durationSec, 1, 300, 15);
      const bridge = activeBridge;
      const bakeTimeoutMs = clampInt(timeoutMs ?? opts.bakeTimeoutMs, 1000, 600000, Math.max(30000, (safeDuration + 30) * 1000));

      return await new Promise((resolve) => {
        let settled = false, wsClient = null;
        const finish = (res) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          try { wsClient?.close?.(1000); } catch {}
          resolve(res);
        };
        const timer = setTimeout(() => finish({ ok: false, fallbackToGdigrab: true, error: 'wgc_bake_timeout' }), bakeTimeoutMs);
        timer.unref?.();

        const handleJson = (msg) => {
          if (!isPlainObject(msg) || settled) return;
          if (msg.type === 'bake_progress') { try { onProgress?.({ pct: clampInt(msg.pct, 0, 100, 0), ...msg }); } catch {} }
          else if (msg.type === 'bake_done') {
            if (msg.ok === true) {
              finish({
                ok: true, via: 'wgc',
                outputPath: typeof msg.outputPath === 'string' && msg.outputPath.trim() ? msg.outputPath.trim() : targetOut,
                bytes: Number.isFinite(Number(msg.bytes)) ? Number(msg.bytes) : 0,
              });
            } else {
              finish({ ok: false, fallbackToGdigrab: true, error: typeof msg.error === 'string' && msg.error.trim() ? msg.error.trim() : 'wgc_bake_failed' });
            }
          }
        };

        const handlers = {
          onMessage: (text) => { try { handleJson(JSON.parse(String(text || ''))); } catch {} },
          onJson: handleJson,
          onError: (err) => finish({ ok: false, fallbackToGdigrab: true, error: String(err?.message || err || 'ws_error') }),
          onClose: () => finish({ ok: false, fallbackToGdigrab: true, error: 'ws_closed_before_bake_done' }),
        };

        connectWs(bridge, handlers, { connectTimeoutMs: Math.min(5000, bakeTimeoutMs) })
          .then((ws) => {
            wsClient = ws;
            if (settled) { try { ws?.close?.(1000); } catch {} return; }
            if (!sendWsMessage(ws, { type: 'bake', outputPath: targetOut, durationSec: safeDuration })) {
              finish({ ok: false, fallbackToGdigrab: true, error: 'ws_send_failed' });
            }
          })
          .catch((err) => finish({ ok: false, fallbackToGdigrab: true, error: String(err?.message || err || 'ws_connect_failed') }));
      });
    });
  }

  function stopLiveBridge({ closeWeWindow = true, forceCloseWeWindow = false } = {}) {
    if (!activeBridge && forceCloseWeWindow !== true) return Promise.resolve({ ok: true, stopped: false, closedWeWindow: false });
    return runSerialized(() => _stopUnlocked({ closeWeWindow, forceCloseWeWindow }));
  }

  function getActiveBridge() {
    if (!activeBridge || activeBridge.exited) return null;
    return {
      workshopId: activeBridge.workshopId, port: activeBridge.port, token: activeBridge.token,
      width: activeBridge.width, height: activeBridge.height, fps: activeBridge.fps,
      windowTitle: activeBridge.windowTitle, engineMode: 'live-wgc', startedAt: activeBridge.startedAt,
    };
  }

  function isWgcBridgeReady() { return safeExists(existsFn, resolveExePath()); }

  function dispose() {
    disposed = true;
    unbindWatchdog();
    if (!activeBridge) return Promise.resolve({ ok: true, stopped: false, closedWeWindow: false });
    return runSerialized(() => _stopUnlocked({ closeWeWindow: true }));
  }

  return { resolveExePath, startLiveBridge, requestBakeViaWgc, stopLiveBridge, getActiveBridge, isWgcBridgeReady, dispose };
}
