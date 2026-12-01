// Obsidian Prism — Wave L 常驻零闪 WGC 采集桥生命周期运行器（四态机 + 热切复用 + 温热待命，0 外部依赖 ESM）
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { getDefaultDlcBaseDir } from './dlc-manager-service.mjs';
import {
  DEFAULT_WE_WINDOW_TITLE, assertSafeWeArgs, assertValidWorkshopId, buildApplyPropertiesArgs,
  buildCloseWallpaperArgs, buildOpenWallpaperArgs, execWeCommand, sanitizeWindowTitle,
} from './wallpaper-we-bridge.mjs';
import { connectLoopbackWebSocket, sendWsMessage } from './wallpaper-wgc-ws.mjs';

export { connectLoopbackWebSocket };

export const WGC_RUNNER_STATES = Object.freeze({
  IDLE: 'IDLE', ACTIVE_STREAMING: 'ACTIVE_STREAMING', WARM_STANDBY: 'WARM_STANDBY', PAUSED_THROTTLED: 'PAUSED_THROTTLED',
});

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const DEFAULT_READY_TIMEOUT_MS = 25000, DEFAULT_WAIT_WINDOW_MS = 18000, DEFAULT_OPEN_WAIT_MS = 300;
const DEFAULT_STOP_GRACE_MS = 600, DEFAULT_STANDBY_MS = 45000;
const DEFAULT_PROP_RETRY_DELAYS_MS = Object.freeze([650]);

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clampInt = (val, min, max, fb) => (Number.isFinite(Number(val)) ? Math.max(min, Math.min(max, Math.round(Number(val)))) : fb);
const safeExists = (fn, p) => { try { return Boolean(p && fn(p)); } catch { return false; } };
const isPidAlive = (pid) => {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try { process.kill(n, 0); return true; } catch (err) { return err?.code === 'EPERM'; }
};

function normalizeRetryDelays(rawDelays) {
  if (!Array.isArray(rawDelays)) return [...DEFAULT_PROP_RETRY_DELAYS_MS];
  const out = [];
  for (const item of rawDelays) {
    const n = Number(item);
    if (Number.isFinite(n) && n >= 0) out.push(Math.min(30000, Math.round(n)));
  }
  return out;
}

function resolveEffectiveProps(params) {
  if (isPlainObject(params?.wePayload)) return Object.keys(params.wePayload).length > 0 ? params.wePayload : null;
  if (isPlainObject(params?.savedProps)) return Object.keys(params.savedProps).length > 0 ? params.savedProps : null;
  return null;
}

/** 解析 WGC 伴生采集桥二进制绝对路径。 */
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

/** 创建 WGC 实时采集桥子进程运行器。 */
export function createWgcRunner(opts = {}) {
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const spawnImpl = typeof opts.spawnImpl === 'function' ? opts.spawnImpl : spawn;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const weBridge = opts.weBridge || null;
  const readyTimeoutMs = clampInt(opts.readyTimeoutMs ?? opts.timeoutMs, 100, 60000, DEFAULT_READY_TIMEOUT_MS);
  const waitWindowMs = clampInt(opts.waitWindowMs, 500, 60000, DEFAULT_WAIT_WINDOW_MS);
  const openWaitMs = clampInt(opts.openWaitMs, 0, 5000, DEFAULT_OPEN_WAIT_MS);
  const stopGraceMs = clampInt(opts.stopGraceMs, 0, 5000, DEFAULT_STOP_GRACE_MS);
  const defaultPropRetryDelaysMs = normalizeRetryDelays(opts.propRetryDelaysMs);
  const defaultTitle = sanitizeWindowTitle(opts.windowTitle || DEFAULT_WE_WINDOW_TITLE);
  const onBridgeExit = typeof opts.onBridgeExit === 'function' ? opts.onBridgeExit : null;

  const resolveExePath = () => resolveWgcBridgeExePath({
    rootDir: opts.rootDir, baseDir: opts.baseDir, dlcDir: opts.dlcDir, wgcBridgeExe: opts.wgcBridgeExe, homeDir: opts.homeDir,
  });

  let opQueue = Promise.resolve(), sessionEpoch = 0, switchSeq = 0, coldStartSeq = 0, activeBridge = null;
  const log = typeof opts.log === 'function' ? opts.log : null;
  const logBridgeStderr = (chunk) => {
    if (!log) return;
    for (const ln of String(chunk || '').split(/\r?\n/)) if (ln.trim()) log(`[wgc-bridge] ${ln.trim()}`);
  };
  let runnerState = WGC_RUNNER_STATES.IDLE, isPaused = false, throttledFps = null;
  let standbyTimer = null, standbyReason = null, standbyDeadlineAt = 0, disposed = false, watchdogBound = false;
  let activeStartOp = null, activeBake = null;
  const propRetryTimers = new Set();

  const runSerialized = (task) => {
    const next = opQueue.then(task, task);
    opQueue = next.then(() => undefined, () => undefined);
    return next;
  };
  const clearStandbyTimer = () => {
    if (standbyTimer) { try { clearTimeout(standbyTimer); } catch {} standbyTimer = null; }
    standbyDeadlineAt = 0;
  };
  const clearPropRetryTimers = () => {
    for (const t of propRetryTimers) { try { clearTimeout(t); } catch {} }
    propRetryTimers.clear();
  };
  const resetToIdleState = () => {
    clearStandbyTimer(); clearPropRetryTimers();
    runnerState = WGC_RUNNER_STATES.IDLE; isPaused = false; throttledFps = null; standbyReason = null;
  };
  const killChildSync = (child) => {
    if (!child || child.killed) return;
    try { if (typeof child.kill === 'function') child.kill('SIGTERM'); } catch {
      try { if (typeof child.kill === 'function') child.kill(); } catch {}
    }
  };
  const onProcessExit = () => {
    clearStandbyTimer(); clearPropRetryTimers();
    if (activeBridge && !activeBridge.exited) { activeBridge.exited = true; killChildSync(activeBridge.child); activeBridge = null; }
    runnerState = WGC_RUNNER_STATES.IDLE;
  };
  const onProcessSignal = () => { onProcessExit(); };
  const bindWatchdog = () => {
    if (watchdogBound || disposed) return;
    watchdogBound = true;
    process.once('SIGTERM', onProcessSignal); process.once('SIGINT', onProcessSignal); process.once('exit', onProcessExit);
  };
  const unbindWatchdog = () => {
    if (!watchdogBound) return;
    watchdogBound = false;
    try { process.removeListener('SIGTERM', onProcessSignal); } catch {}
    try { process.removeListener('SIGINT', onProcessSignal); } catch {}
    try { process.removeListener('exit', onProcessExit); } catch {}
  };

  async function openWeSceneWindow({ weExe, projectJsonPath, windowTitle, width, height, x, y, edgePosition = false, waitMs }) {
    const settleWaitMs = waitMs !== undefined ? clampInt(waitMs, 0, 5000, openWaitMs) : openWaitMs;
    if (typeof weBridge?.openSceneWindow === 'function') {
      await weBridge.openSceneWindow({ projectJsonPath, windowTitle, width, height, borderless: true, activate: false, edgePosition, x, y });
      if (settleWaitMs > 0) await new Promise((r) => { const t = setTimeout(r, settleWaitMs); t.unref?.(); });
      return;
    }
    const openArgs = buildOpenWallpaperArgs({ projectJsonPath, windowTitle, width, height, borderless: true, activate: false, edgePosition, x, y });
    assertSafeWeArgs(openArgs);
    let spawnErr = null;
    const weChild = spawnImpl(weExe, openArgs, { detached: true, stdio: 'ignore', windowsHide: true });
    weChild?.once?.('error', (err) => { spawnErr = err; });
    try { weChild?.unref?.(); } catch {}
    if (settleWaitMs > 0) await new Promise((r) => { const t = setTimeout(r, settleWaitMs); t.unref?.(); });
    if (spawnErr) throw spawnErr;
  }

  async function applyWeSceneProps({ weExe, workshopId, windowTitle, savedProps }) {
    if (!isPlainObject(savedProps) || Object.keys(savedProps).length === 0) return;
    if (typeof weBridge?.execWeCommand === 'function') {
      await weBridge.execWeCommand(weExe, buildApplyPropertiesArgs({ windowTitle, properties: savedProps }), { execFileImpl }); return;
    }
    if (weExe) { await execWeCommand(weExe, buildApplyPropertiesArgs({ windowTitle, properties: savedProps }), { execFileImpl }); return; }
    if (typeof weBridge?.applyPropertiesDebounced === 'function') {
      await weBridge.applyPropertiesDebounced(workshopId, savedProps, { delayMs: 0, persist: false, windowTitle });
    }
  }

  function schedulePropsReplay({ bridge, weExe, workshopId, windowTitle, props, retryDelaysMs }) {
    clearPropRetryTimers();
    if (!isPlainObject(props) || Object.keys(props).length === 0 || !bridge) return;
    const expectedEpoch = bridge.epoch, expectedSeq = bridge.switchSeq;
    const delays = retryDelaysMs !== undefined ? normalizeRetryDelays(retryDelaysMs) : defaultPropRetryDelaysMs;
    const isStillValid = () => !disposed && activeBridge === bridge && !bridge.exited && !bridge.targetClosed
      && sessionEpoch === expectedEpoch && bridge.switchSeq === expectedSeq && bridge.workshopId === String(workshopId)
      && (!bridge.wePid || isPidAlive(bridge.wePid))
      && runnerState !== WGC_RUNNER_STATES.IDLE && runnerState !== WGC_RUNNER_STATES.WARM_STANDBY;
    for (const delayMs of delays) {
      if (delayMs <= 0) {
        if (isStillValid()) void applyWeSceneProps({ weExe, workshopId, windowTitle, savedProps: props }).catch(() => {});
        continue;
      }
      const timer = setTimeout(() => {
        propRetryTimers.delete(timer);
        if (isStillValid()) void applyWeSceneProps({ weExe, workshopId, windowTitle, savedProps: props }).catch(() => {});
      }, delayMs);
      timer.unref?.();
      propRetryTimers.add(timer);
    }
  }

  async function closeWeSceneWindowSafe(windowTitle, weExe = '', bridge = null) {
    if (bridge?.targetClosed === true) return;
    if (Number(bridge?.wePid) > 0 && !isPidAlive(bridge.wePid)) return;
    const safeTitle = sanitizeWindowTitle(windowTitle || defaultTitle);
    try {
      if (typeof weBridge?.closeSceneWindow === 'function') { await weBridge.closeSceneWindow(safeTitle, { timeoutMs: 2500 }); return; }
      if (weExe) await execWeCommand(weExe, buildCloseWallpaperArgs({ windowTitle: safeTitle }), { execFileImpl, timeoutMs: 2500 });
    } catch {}
  }

  async function connectWs(bridge, handlers = {}, connectOpts = {}) {
    const wsUrl = `ws://127.0.0.1:${bridge.port}/stream?token=${encodeURIComponent(bridge.token)}`;
    if (typeof opts.wsConnectImpl === 'function') return await Promise.resolve(opts.wsConnectImpl(wsUrl, handlers, connectOpts));
    return await connectLoopbackWebSocket(wsUrl, handlers, connectOpts);
  }

  async function sendBridgeControl(bridge, payload) {
    if (!bridge || bridge.exited) return false;
    const stdin = bridge.child?.stdin;
    if (stdin && typeof stdin.write === 'function' && !stdin.destroyed) {
      try { stdin.write(`${JSON.stringify(payload)}\n`); return true; } catch {}
    }
    if (bridge.port > 0 && bridge.token) {
      try {
        const ws = await connectWs(bridge, {}, { connectTimeoutMs: Math.min(400, stopGraceMs || 250) });
        const sent = sendWsMessage(ws, payload);
        try { ws?.close?.(1000); } catch {}
        return sent;
      } catch {}
    }
    return false;
  }

  async function _stopUnlocked({ closeWeWindow = true, forceCloseWeWindow = false } = {}) {
    sessionEpoch += 1;
    const prev = activeBridge;
    activeBridge = null;
    resetToIdleState();
    if (prev && !prev.exited) {
      try { prev.cleanupStdout?.(); } catch {}
      const child = prev.child;
      const waitExit = new Promise((resolve) => {
        if (!child || typeof child.once !== 'function') { resolve(); return; }
        let done = false;
        const finish = () => { if (!done) { done = true; clearTimeout(t); resolve(); } };
        const t = setTimeout(finish, stopGraceMs); t.unref?.();
        child.once('exit', finish); child.once('close', finish);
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
    if (shouldCloseWe) await closeWeSceneWindowSafe(prev?.windowTitle || defaultTitle, prev?.weExe || '', prev);
    return { ok: true, stopped: Boolean(prev), closedWeWindow: shouldCloseWe, state: runnerState };
  }

  function waitBridgeReady(child, timeoutMs, startOp = null, onListening = null) {
    return new Promise((resolve) => {
      let settled = false, stdoutBuf = '', stderrTail = '', listeningFired = false;
      const fireListening = () => {
        if (listeningFired) return;
        listeningFired = true;
        try { return typeof onListening === 'function' ? onListening() : null; } catch { return null; }
      };
      const finish = (val) => {
        if (settled) return; settled = true; clearTimeout(timer); clearTimeout(listenFallbackTimer);
        if (startOp && startOp.abortFn === onAbort) startOp.abortFn = null;
        child?.stdout?.removeListener?.('data', onStdout); child?.stderr?.removeListener?.('data', onStderr);
        child?.removeListener?.('error', onError); child?.removeListener?.('exit', onExit); child?.removeListener?.('close', onExit);
        resolve(val);
      };
      const onAbort = () => finish({ ok: false, code: 'wgc_start_cancelled', error: 'WGC bridge start cancelled' });
      if (startOp) {
        if (startOp.cancelled) { onAbort(); return; }
        startOp.abortFn = onAbort;
      }
      const processLine = (rawLine) => {
        const line = String(rawLine || '').trim();
        if (!line || !line.startsWith('{')) return;
        let msg; try { msg = JSON.parse(line); } catch { return; }
        if (!isPlainObject(msg)) return;
        if (msg.event === 'listening') {
          clearTimeout(listenFallbackTimer);
          void Promise.resolve(fireListening()).catch(() => {});
        } else if (msg.event === 'ready') {
          clearTimeout(listenFallbackTimer);
          const port = Number(msg.port);
          const done = () => {
            if (Number.isInteger(port) && port >= 1 && port <= 65535) finish({ ok: true, port, readyMsg: msg });
            else finish({ ok: false, code: 'wgc_invalid_port', error: 'WGC bridge reported invalid port' });
          };
          Promise.resolve(fireListening()).then(done, (err) => finish({ ok: false, code: 'we_open_failed', error: String(err?.message || err) }));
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
        for (let nlIdx = stdoutBuf.indexOf('\n'); nlIdx >= 0; nlIdx = stdoutBuf.indexOf('\n')) {
          const line = stdoutBuf.slice(0, nlIdx); stdoutBuf = stdoutBuf.slice(nlIdx + 1);
          processLine(line); if (settled) return;
        }
      };
      const onStderr = (chunk) => {
        const txt = String(chunk || '');
        stderrTail = (stderrTail + txt).slice(-1024);
        logBridgeStderr(txt);
      };
      const onError = (err) => finish({ ok: false, code: 'wgc_spawn_error', error: String(err?.message || err || 'spawn failed') });
      const onExit = (code, signal) => {
        if (stdoutBuf.trim()) processLine(stdoutBuf);
        if (settled) return;
        const tail = stderrTail.trim();
        finish({ ok: false, code: 'wgc_premature_exit', error: `WGC bridge exited before ready (code=${code ?? 'null'}, signal=${signal ?? 'none'})${tail ? `: ${tail}` : ''}` });
      };
      const listenFallbackTimer = setTimeout(() => { void Promise.resolve(fireListening()).catch(() => {}); }, Math.min(180, timeoutMs));
      listenFallbackTimer.unref?.();
      const timer = setTimeout(() => finish({ ok: false, code: 'wgc_ready_timeout', error: `WGC bridge ready handshake timed out after ${timeoutMs}ms` }), timeoutMs);
      timer.unref?.();
      child?.stdout?.on?.('data', onStdout); child?.stderr?.on?.('data', onStderr);
      child?.on?.('error', onError); child?.on?.('exit', onExit); child?.on?.('close', onExit);
    });
  }

  function attachBridgeEventListener(bridge) {
    let stdoutBuf = '';
    const settleWaiter = (seq, res) => {
      const waiter = bridge.switchWaiters?.get(seq);
      if (waiter) { bridge.switchWaiters.delete(seq); waiter(res); }
    };
    const onStdout = (chunk) => {
      stdoutBuf += String(chunk || '');
      for (let nlIdx = stdoutBuf.indexOf('\n'); nlIdx >= 0; nlIdx = stdoutBuf.indexOf('\n')) {
        const line = stdoutBuf.slice(0, nlIdx).trim(); stdoutBuf = stdoutBuf.slice(nlIdx + 1);
        if (!line || !line.startsWith('{')) continue;
        let msg; try { msg = JSON.parse(line); } catch { continue; }
        if (msg?.event === 'scene_switched' && Number.isFinite(Number(msg.switchSeq))) {
          if (Number(msg.wePid) > 0) bridge.wePid = clampInt(msg.wePid, 0, 0x7fffffff, bridge.wePid || 0);
          settleWaiter(Number(msg.switchSeq), {
            ok: msg.ok === true,
            code: msg.ok === true ? undefined : (typeof msg.error === 'string' && msg.error ? msg.error : 'wgc_rebind_failed'),
            error: typeof msg.error === 'string' ? msg.error : '',
            workshopId: typeof msg.workshopId === 'string' ? msg.workshopId : '',
          });
        } else if (msg?.event === 'target_closed') {
          bridge.targetClosed = true;
          bridge.exited = true;
          try { bridge.cleanupStdout?.(); } catch {}
          if (activeBake?.bridge === bridge) activeBake.cancel('we_target_closed');
          if (activeBridge === bridge) { activeBridge = null; resetToIdleState(); }
          try { onBridgeExit?.({ workshopId: bridge.workshopId, port: bridge.port, epoch: bridge.epoch, reason: msg.reason || 'target_closed' }); } catch {}
        }
      }
    };
    bridge.child?.stdout?.on?.('data', onStdout);
    bridge.child?.stderr?.on?.('data', logBridgeStderr);
    bridge.cleanupStdout = () => {
      bridge.child?.stdout?.removeListener?.('data', onStdout);
      bridge.child?.stderr?.removeListener?.('data', logBridgeStderr);
      for (const [seq, fn] of bridge.switchWaiters?.entries?.() || []) {
        bridge.switchWaiters.delete(seq);
        try { fn({ ok: false, code: 'wgc_bridge_exited', error: 'WGC bridge exited before switch ack' }); } catch {}
      }
    };
  }

  function waitSwitchAck(bridge, seq, timeoutMs = 4500) {
    if (!bridge?.supportsSwitchAck) return Promise.resolve({ ok: true });
    if (bridge.exited) return Promise.resolve({ ok: false, code: 'wgc_bridge_exited', error: 'WGC bridge exited' });
    return new Promise((resolve) => {
      let done = false;
      const finish = (res) => { if (done) return; done = true; clearTimeout(t); bridge.switchWaiters.delete(seq); resolve(res); };
      const t = setTimeout(() => finish({ ok: false, code: 'wgc_rebind_timeout', error: `Timed out waiting for switchSeq=${seq}` }), timeoutMs);
      t.unref?.();
      bridge.switchWaiters.set(seq, finish);
    });
  }

  function formatBridgeResult(bridge, reused) {
    return {
      ok: true, port: bridge.port, token: bridge.token, width: bridge.width, height: bridge.height,
      fps: bridge.fps, workshopId: bridge.workshopId, previewUrl: bridge.previewUrl,
      engineMode: 'live-wgc', reused, reusedBridge: reused, switchSeq: bridge.switchSeq, state: runnerState,
    };
  }

  function startLiveBridge(params = {}) {
    return runSerialized(async () => {
      if (disposed) return { ok: false, code: 'runner_disposed', error: 'WGC runner is disposed' };
      const hasExplicitTitle = typeof params.windowTitle === 'string' && Boolean(params.windowTitle.trim());
      const w = clampInt(params.width, 160, 7680, 1920), h = clampInt(params.height, 90, 4320, 1080);
      const safeFps = clampInt(params.fps, 1, 60, 30);
      let id, safeTitle;
      try {
        id = assertValidWorkshopId(params.workshopId);
        const canReuseAutoTitle = !hasExplicitTitle && activeBridge && !activeBridge.exited
          && activeBridge.width === w && activeBridge.height === h && activeBridge.fps === safeFps && activeBridge.autoTitle === true;
        const rawTitle = hasExplicitTitle
          ? params.windowTitle
          : (canReuseAutoTitle ? activeBridge.windowTitle : `${defaultTitle}_${Date.now().toString(36)}_${++coldStartSeq}`);
        safeTitle = sanitizeWindowTitle(rawTitle);
      } catch (err) {
        return { ok: false, code: 'invalid_params', error: String(err?.message || err) };
      }

      const effectiveProps = resolveEffectiveProps(params);
      const previewUrl = typeof params.previewUrl === 'string' ? params.previewUrl.trim() : '';
      const projectDir = typeof params.projectDir === 'string' ? params.projectDir.trim() : '';

      // 1) 已有兼容活跃/温备桥（宽高/fps/windowTitle 匹配）-> 零杀桥热切复用
      if (activeBridge && !activeBridge.exited && activeBridge.width === w
        && activeBridge.height === h && activeBridge.fps === safeFps && activeBridge.windowTitle === safeTitle) {
        const bridge = activeBridge, sameWorkshop = bridge.workshopId === id;
        const wasPausedOrStandby = runnerState === WGC_RUNNER_STATES.WARM_STANDBY || runnerState === WGC_RUNNER_STATES.PAUSED_THROTTLED || isPaused;
        clearStandbyTimer(); clearPropRetryTimers(); standbyReason = null;
        if (!sameWorkshop && activeBake) activeBake.cancel('scene_switched');

        const nextWeExe = (typeof params.weExe === 'string' && params.weExe.trim()) ? params.weExe.trim() : bridge.weExe;
        const prevWorkshopId = bridge.workshopId, prevPreviewUrl = bridge.previewUrl, prevProjectDir = bridge.projectDir;
        if (previewUrl) bridge.previewUrl = previewUrl;
        if (projectDir) bridge.projectDir = projectDir;

        if (sameWorkshop && !wasPausedOrStandby) {
          if (effectiveProps) {
            schedulePropsReplay({ bridge, weExe: nextWeExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps, retryDelaysMs: params.propRetryDelaysMs });
          }
          return formatBridgeResult(bridge, true);
        }

        const projectJsonPath = typeof params.projectJsonPath === 'string' ? params.projectJsonPath.trim() : '';
        if (!sameWorkshop) {
          if (!projectJsonPath || CONTROL_CHAR_RE.test(projectJsonPath)) return { ok: false, code: 'invalid_project_json_path', error: 'projectJsonPath is required' };
          if (!nextWeExe || CONTROL_CHAR_RE.test(nextWeExe)) return { ok: false, code: 'we_not_found', error: 'Wallpaper Engine executable is missing' };
        }

        const rollbackSwitchMeta = () => {
          bridge.workshopId = prevWorkshopId;
          bridge.previewUrl = prevPreviewUrl;
          bridge.projectDir = prevProjectDir;
        };

        switchSeq += 1; bridge.switchSeq = switchSeq;
        const prepOk = await sendBridgeControl(bridge, { type: 'prepare_switch', switchSeq, workshopId: id, previewUrl: bridge.previewUrl, windowTitle: safeTitle });
        if (!prepOk) {
          rollbackSwitchMeta();
          return { ok: false, code: 'wgc_prepare_switch_failed', error: 'Failed to send prepare_switch command' };
        }
        if (!sameWorkshop) {
          try {
            await openWeSceneWindow({ weExe: nextWeExe, projectJsonPath, windowTitle: safeTitle, width: w, height: h, x: params.x, y: params.y, edgePosition: params.edgePosition, waitMs: params.openWaitMs });
          } catch (err) {
            await sendBridgeControl(bridge, { type: 'rebind', switchSeq, workshopId: prevWorkshopId, previewUrl: prevPreviewUrl, windowTitle: safeTitle }).catch(() => {});
            rollbackSwitchMeta();
            return { ok: false, code: 'we_open_failed', error: String(err?.message || err) };
          }
        }
        const ackTimeoutMs = clampInt(params.switchAckTimeoutMs, 200, 15000, 4500);
        const ackPromise = waitSwitchAck(bridge, switchSeq, ackTimeoutMs);
        const rebindOk = await sendBridgeControl(bridge, { type: 'rebind', switchSeq, workshopId: id, previewUrl: bridge.previewUrl, windowTitle: safeTitle });
        if (!rebindOk) {
          bridge.switchWaiters?.get?.(switchSeq)?.({ ok: false, code: 'wgc_rebind_send_failed' });
          rollbackSwitchMeta();
          return { ok: false, code: 'wgc_rebind_send_failed', error: 'Failed to send rebind command' };
        }
        const ack = await ackPromise;
        if (!ack.ok) {
          rollbackSwitchMeta();
          return { ok: false, code: ack.code || 'wgc_rebind_failed', error: ack.error || 'Native WGC rebind failed' };
        }
        bridge.workshopId = id; bridge.weExe = nextWeExe;
        if (wasPausedOrStandby) await sendBridgeControl(bridge, { type: 'resume', switchSeq });

        isPaused = false; throttledFps = null; runnerState = WGC_RUNNER_STATES.ACTIVE_STREAMING;
        if (effectiveProps) {
          schedulePropsReplay({ bridge, weExe: nextWeExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps, retryDelaysMs: params.propRetryDelaysMs });
        }
        return formatBridgeResult(bridge, true);
      }

      // 2) 尺寸/fps/windowTitle 不兼容或无桥 -> 清理旧桥再冷启动（启动操作全程可取消）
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

      const startOp = {
        epoch: ++sessionEpoch,
        cancelled: false,
        abortFn: null,
        cancel() {
          this.cancelled = true;
          try { this.abortFn?.(); } catch {}
        },
      };
      activeStartOp = startOp;
      let weOpened = false;
      let openPromise = null;
      let child = null;
      const triggerOpenWe = () => {
        if (disposed || startOp.cancelled) return Promise.resolve();
        if (!openPromise) {
          openPromise = openWeSceneWindow({
            weExe, projectJsonPath, windowTitle: safeTitle, width: w, height: h,
            x: params.x, y: params.y, edgePosition: params.edgePosition, waitMs: params.openWaitMs ?? 0,
          }).then(() => { weOpened = true; });
        }
        return openPromise;
      };
      try {
        // 先拉起 WGC 桥进入 WinEventWatcher 监听并输出 listening，再开 WE 窗口，保证第 1 毫秒零真空压底拦截
        const token = crypto.randomBytes(24).toString('hex');
        const spawnArgs = [
          '--window-title', safeTitle, '--port', '0', '--token', token, '--fps', String(safeFps),
          '--width', String(w), '--height', String(h), '--ffmpeg', ffmpegExe, '--encoder', preferredEncoder,
          '--parent-pid', String(process.pid), '--wait-ms', String(waitWindowMs),
        ];
        try { child = spawnImpl(wgcExe, spawnArgs, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }); }
        catch (err) { return { ok: false, code: 'wgc_spawn_failed', error: String(err?.message || err) }; }

        const handshake = await waitBridgeReady(child, readyTimeoutMs, startOp, triggerOpenWe);
        if (openPromise) {
          try { await openPromise; } catch (err) {
            killChildSync(child);
            return { ok: false, code: 'we_open_failed', error: String(err?.message || err) };
          }
        }
        if (disposed || startOp.cancelled || !handshake.ok) {
          killChildSync(child);
          if (weOpened) await closeWeSceneWindowSafe(safeTitle, weExe);
          return {
            ok: false,
            code: (disposed || startOp.cancelled) ? 'wgc_start_cancelled' : (handshake.code || 'wgc_start_failed'),
            error: (disposed || startOp.cancelled) ? 'WGC bridge start cancelled' : (handshake.error || 'WGC bridge failed to start'),
          };
        }

        const readyCaps = Array.isArray(handshake.readyMsg?.capabilities) ? handshake.readyMsg.capabilities : [];
        const effectiveFps = clampInt(handshake.readyMsg?.fps, 1, 60, safeFps);
        switchSeq += 1;
        const bridge = {
          epoch: startOp.epoch, switchSeq, workshopId: id, port: handshake.port, token, width: w, height: h, fps: effectiveFps,
          windowTitle: safeTitle, autoTitle: !hasExplicitTitle, weExe, previewUrl, projectDir, child, exited: false, targetClosed: false,
          wePid: clampInt(handshake.readyMsg?.wePid, 0, 0x7fffffff, 0), startedAt: Date.now(),
          supportsSwitchAck: readyCaps.includes('switch_ack'),
          switchWaiters: new Map(),
          cleanupStdout: null,
        };
        attachBridgeEventListener(bridge);
        activeBridge = bridge; isPaused = false; throttledFps = null; standbyReason = null;
        runnerState = WGC_RUNNER_STATES.ACTIVE_STREAMING;
        bindWatchdog();

        if (effectiveProps) {
          schedulePropsReplay({ bridge, weExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps, retryDelaysMs: params.propRetryDelaysMs });
        }

        const markExited = () => {
          if (bridge.exited) return; bridge.exited = true;
          try { bridge.cleanupStdout?.(); } catch {}
          if (activeBake?.bridge === bridge) activeBake.cancel('wgc_bridge_exited');
          if (activeBridge === bridge) { activeBridge = null; resetToIdleState(); }
          try { onBridgeExit?.({ workshopId: bridge.workshopId, port: bridge.port, epoch: bridge.epoch }); } catch {}
        };
        child?.once?.('exit', markExited); child?.once?.('close', markExited);
        return formatBridgeResult(bridge, false);
      } finally {
        if (activeStartOp === startOp) activeStartOp = null;
      }
    });
  }

  function enterWarmStandby({ standbyMs = DEFAULT_STANDBY_MS, reason = 'switch-away' } = {}) {
    if (activeBake) activeBake.cancel('standby');
    return runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: true, standby: false, state: runnerState };
      const bridge = activeBridge;
      clearStandbyTimer(); clearPropRetryTimers();
      standbyReason = String(reason || 'switch-away'); isPaused = true; runnerState = WGC_RUNNER_STATES.WARM_STANDBY;
      await sendBridgeControl(bridge, { type: 'standby', pause: true, reason: standbyReason });

      const safeStandbyMs = clampInt(standbyMs, 0, 3600000, DEFAULT_STANDBY_MS);
      if (safeStandbyMs === 0) {
        await _stopUnlocked({ closeWeWindow: true });
        return { ok: true, standby: false, recycled: true, state: runnerState };
      }
      const expectedEpoch = bridge.epoch, expectedSeq = bridge.switchSeq;
      standbyDeadlineAt = Date.now() + safeStandbyMs;
      standbyTimer = setTimeout(() => {
        standbyTimer = null; standbyDeadlineAt = 0;
        void runSerialized(async () => {
          if (disposed || activeBridge !== bridge || bridge.exited || runnerState !== WGC_RUNNER_STATES.WARM_STANDBY) return;
          if (sessionEpoch !== expectedEpoch || bridge.switchSeq !== expectedSeq) return;
          await _stopUnlocked({ closeWeWindow: true });
        });
      }, safeStandbyMs);
      standbyTimer.unref?.();
      return { ok: true, standby: true, standbyMs: safeStandbyMs, reason: standbyReason, state: runnerState };
    });
  }

  function setPaused(paused) {
    return runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: false, reason: 'wgc_not_running', state: runnerState };
      isPaused = Boolean(paused);
      if (!isPaused && runnerState === WGC_RUNNER_STATES.WARM_STANDBY) { clearStandbyTimer(); standbyReason = null; }
      await sendBridgeControl(activeBridge, { type: isPaused ? 'pause' : 'resume' });
      if (runnerState !== WGC_RUNNER_STATES.WARM_STANDBY) {
        runnerState = (isPaused || throttledFps !== null) ? WGC_RUNNER_STATES.PAUSED_THROTTLED : WGC_RUNNER_STATES.ACTIVE_STREAMING;
      }
      return { ok: true, paused: isPaused, state: runnerState };
    });
  }

  function setThrottle(fps) {
    return runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: false, reason: 'wgc_not_running', state: runnerState };
      const shouldRestore = fps === null || fps === undefined || fps === false || Number(fps) <= 0;
      const targetFps = shouldRestore ? activeBridge.fps : clampInt(fps, 1, 60, activeBridge.fps);
      throttledFps = (!shouldRestore && targetFps < activeBridge.fps) ? targetFps : null;
      await sendBridgeControl(activeBridge, { type: 'throttle', fps: targetFps });
      if (runnerState !== WGC_RUNNER_STATES.WARM_STANDBY) {
        runnerState = (isPaused || throttledFps !== null) ? WGC_RUNNER_STATES.PAUSED_THROTTLED : WGC_RUNNER_STATES.ACTIVE_STREAMING;
      }
      return { ok: true, fps: targetFps, throttled: throttledFps !== null, state: runnerState };
    });
  }

  async function requestBakeViaWgc({ outputPath, durationSec = 15, onProgress, timeoutMs } = {}) {
    const targetOut = typeof outputPath === 'string' ? outputPath.trim() : '';
    if (!targetOut || CONTROL_CHAR_RE.test(targetOut)) return { ok: false, fallbackToGdigrab: true, error: 'invalid_output_path' };

    const snap = await runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: false, reason: 'wgc_not_running' };
      if (runnerState === WGC_RUNNER_STATES.WARM_STANDBY || isPaused) return { ok: false, reason: 'wgc_paused_or_standby' };
      if (activeBake) return { ok: false, reason: 'bake_already_running' };
      return { ok: true, bridge: activeBridge, epoch: activeBridge.epoch, switchSeq: activeBridge.switchSeq };
    });
    if (!snap.ok) return { ok: false, fallbackToGdigrab: true, error: snap.reason, reason: snap.reason };

    const safeDuration = clampInt(durationSec, 1, 300, 15);
    const bridge = snap.bridge;
    const bakeTimeoutMs = clampInt(timeoutMs ?? opts.bakeTimeoutMs, 1000, 600000, Math.max(30000, (safeDuration + 30) * 1000));

    return await new Promise((resolve) => {
      let settled = false, wsClient = null;
      const finish = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (activeBake === bakeHandle) activeBake = null;
        try { wsClient?.close?.(1000); } catch {}
        resolve(res);
      };
      const bakeHandle = {
        bridge,
        cancel(reason = 'bake_cancelled') {
          try { if (wsClient) sendWsMessage(wsClient, { type: 'cancel_bake' }); } catch {}
          void sendBridgeControl(bridge, { type: 'cancel_bake' }).catch(() => {});
          finish({ ok: false, fallbackToGdigrab: true, cancelled: true, error: String(reason || 'bake_cancelled') });
        },
      };
      activeBake = bakeHandle;

      const timer = setTimeout(() => bakeHandle.cancel('wgc_bake_timeout'), bakeTimeoutMs);
      timer.unref?.();
      const handleJson = (msg) => {
        if (!isPlainObject(msg) || settled) return;
        if (msg.type === 'bake_progress') { try { onProgress?.({ pct: clampInt(msg.pct, 0, 100, 0), ...msg }); } catch {} }
        else if (msg.type === 'bake_done') {
          if (msg.ok === true && !disposed && activeBridge === bridge && sessionEpoch === snap.epoch && bridge.switchSeq === snap.switchSeq) {
            finish({
              ok: true, via: 'wgc',
              outputPath: typeof msg.outputPath === 'string' && msg.outputPath.trim() ? msg.outputPath.trim() : targetOut,
              bytes: Number.isFinite(Number(msg.bytes)) ? Number(msg.bytes) : 0,
            });
          } else {
            finish({
              ok: false,
              fallbackToGdigrab: true,
              error: typeof msg.error === 'string' && msg.error.trim() ? msg.error.trim() : 'wgc_bake_failed',
            });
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
  }

  function cancelBake(reason = 'bake_cancelled') {
    if (!activeBake) return false;
    activeBake.cancel(reason);
    return true;
  }

  function stopLiveBridge({ closeWeWindow = true, forceCloseWeWindow = false } = {}) {
    clearStandbyTimer(); clearPropRetryTimers();
    sessionEpoch += 1;
    if (activeStartOp) activeStartOp.cancel('stopped');
    if (activeBake) activeBake.cancel('stopped');
    if (!activeBridge && !activeStartOp && forceCloseWeWindow !== true) {
      resetToIdleState(); return Promise.resolve({ ok: true, stopped: false, closedWeWindow: false, state: runnerState });
    }
    return runSerialized(() => _stopUnlocked({ closeWeWindow, forceCloseWeWindow }));
  }

  function getActiveBridge() {
    if (!activeBridge || activeBridge.exited) return null;
    return {
      workshopId: activeBridge.workshopId, port: activeBridge.port, token: activeBridge.token,
      width: activeBridge.width, height: activeBridge.height, fps: activeBridge.fps,
      windowTitle: activeBridge.windowTitle, previewUrl: activeBridge.previewUrl,
      switchSeq: activeBridge.switchSeq, state: runnerState, engineMode: 'live-wgc', startedAt: activeBridge.startedAt,
    };
  }

  function getState() {
    return {
      state: runnerState, sessionEpoch, switchSeq, paused: isPaused, throttledFps, standbyReason,
      standbyUntil: standbyDeadlineAt, hasStandbyTimer: Boolean(standbyTimer), starting: Boolean(activeStartOp),
      baking: Boolean(activeBake), pendingPropTimers: propRetryTimers.size, activeBridge: getActiveBridge(),
    };
  }

  const isWgcBridgeReady = () => safeExists(existsFn, resolveExePath());

  function dispose() {
    disposed = true; sessionEpoch += 1;
    clearStandbyTimer(); clearPropRetryTimers(); unbindWatchdog();
    if (activeStartOp) activeStartOp.cancel('disposed');
    if (activeBake) activeBake.cancel('disposed');
    if (!activeBridge && !activeStartOp) { resetToIdleState(); return Promise.resolve({ ok: true, stopped: false, closedWeWindow: false, state: runnerState }); }
    return runSerialized(() => _stopUnlocked({ closeWeWindow: true }));
  }

  return {
    resolveExePath, startLiveBridge, enterWarmStandby, setPaused, setThrottle,
    requestBakeViaWgc, cancelBake, stopLiveBridge, getActiveBridge, getState, isWgcBridgeReady, dispose,
  };
}
