// Obsidian Prism — 常驻零闪 WGC 采集桥生命周期运行器（四态机 + 热切复用 + 温热待命，0 外部依赖 ESM）
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import {
  DEFAULT_WE_WINDOW_TITLE, assertValidWorkshopId, sanitizeWindowTitle,
} from './wallpaper-we-bridge.mjs';
import { connectLoopbackWebSocket } from './wallpaper-wgc-ws.mjs';
import {
  applyWeScenePropsTransport,
  attachBridgeEventListener as attachTransportEventListener,
  closeWeSceneWindowSafeTransport,
  connectWs as connectTransportWebSocket,
  killChildSync,
  openWeSceneWindowTransport,
  resolveWgcBridgeExePath,
  resolveWgcDlcDir,
  sendBridgeControl as sendTransportBridgeControl,
  terminateChildAndAwaitExit,
  verifyTrustedBridgeExeTransport,
  waitBridgeReady as waitTransportBridgeReady,
  waitSwitchAck,
} from './wgc-transport.mjs';
import { cleanupAllSceneWindows, cleanupLedgerSyncBestEffort, recordSceneWindow, removeSceneWindow } from './wallpaper-scene-ledger.mjs';
import { createWgcBakeController } from './wgc-bake-controller.mjs';
import {
  canReuseBridgeSize, clampInt, computeAspectMatchedSceneSize, isPidAlive, isPlainObject,
  normalizeRetryDelays, resolveEffectiveProps, resolveSceneBridgeSize, safeExists, trimStr,
} from './wgc-scene-sizing.mjs';

export { connectLoopbackWebSocket, resolveWgcBridgeExePath };
export { computeAspectMatchedSceneSize, resolveSceneBridgeSize };

export const WGC_RUNNER_STATES = Object.freeze({
  IDLE: 'IDLE', ACTIVE_STREAMING: 'ACTIVE_STREAMING', WARM_STANDBY: 'WARM_STANDBY', PAUSED_THROTTLED: 'PAUSED_THROTTLED',
});

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const DEFAULT_READY_TIMEOUT_MS = 25000, DEFAULT_WAIT_WINDOW_MS = 18000, DEFAULT_OPEN_WAIT_MS = 300;
const DEFAULT_STOP_GRACE_MS = 600, DEFAULT_STANDBY_MS = 45000;

/** 创建 WGC 实时采集桥子进程运行器。 */
export function createWgcRunner(opts = {}) {
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const spawnImpl = typeof opts.spawnImpl === 'function' ? opts.spawnImpl : spawn;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const weBridge = opts.weBridge || null;
  const resolvedDlcDir = resolveWgcDlcDir(opts);
  const shouldVerifyBinary = (typeof opts.existsSync !== 'function' && !(typeof opts.wgcBridgeExe === 'string' && opts.wgcBridgeExe.trim()))
    || opts.strictBinaryVerify === true;
  const readyTimeoutMs = clampInt(opts.readyTimeoutMs ?? opts.timeoutMs, 100, 60000, DEFAULT_READY_TIMEOUT_MS);
  const waitWindowMs = clampInt(opts.waitWindowMs, 500, 60000, DEFAULT_WAIT_WINDOW_MS);
  const openWaitMs = clampInt(opts.openWaitMs, 0, 5000, DEFAULT_OPEN_WAIT_MS);
  const stopGraceMs = clampInt(opts.stopGraceMs, 0, 5000, DEFAULT_STOP_GRACE_MS);
  const defaultPropRetryDelaysMs = normalizeRetryDelays(opts.propRetryDelaysMs);
  const defaultTitle = sanitizeWindowTitle(opts.windowTitle || DEFAULT_WE_WINDOW_TITLE);
  const onBridgeExit = typeof opts.onBridgeExit === 'function' ? opts.onBridgeExit : null;

  const resolveExePath = () => resolveWgcBridgeExePath({
    rootDir: opts.rootDir, baseDir: opts.baseDir, sidecarDataDir: opts.sidecarDataDir, dlcDir: opts.dlcDir, wgcBridgeExe: opts.wgcBridgeExe, homeDir: opts.homeDir,
  });

  const verifyTrustedBridgeExe = (wgcExe) => verifyTrustedBridgeExeTransport(wgcExe, { shouldVerifyBinary, resolvedDlcDir, opts });

  let opQueue = Promise.resolve(), sessionEpoch = 0, switchSeq = 0, coldStartSeq = 0, activeBridge = null, unreapedBridge = null;
  const log = typeof opts.log === 'function' ? opts.log : null;
  const logBridgeStderr = (chunk) => {
    if (!log) return;
    for (const ln of String(chunk || '').split(/\r?\n/)) if (ln.trim()) log(`[wgc-bridge] ${ln.trim()}`);
  };
  let runnerState = WGC_RUNNER_STATES.IDLE, isPaused = false, throttledFps = null, hostAutoPaused = false;
  let controlSeq = 0, latestPauseSeq = 0, latestHostVisSeq = 0, latestThrottleSeq = 0;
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
  const sceneLedgerOptions = {
    ...(typeof opts.sceneLedgerPath === 'string' ? { ledgerPath: opts.sceneLedgerPath } : {}),
    ...(typeof opts.sidecarDataDir === 'string' ? { sidecarDataDir: opts.sidecarDataDir } : {}),
    ...(opts.enableSceneLedger === true ? { enableSceneLedger: true } : {}),
  };
  const resetToIdleState = () => { clearStandbyTimer(); clearPropRetryTimers(); runnerState = WGC_RUNNER_STATES.IDLE; isPaused = false; hostAutoPaused = false; throttledFps = null; standbyReason = null; };
  const onProcessExit = () => {
    clearStandbyTimer(); clearPropRetryTimers();
    if (activeBridge && !activeBridge.exited) { activeBridge.exited = true; killChildSync(activeBridge.child); activeBridge = null; }
    if (unreapedBridge && !unreapedBridge.exited) { unreapedBridge.exited = true; killChildSync(unreapedBridge.child, 'SIGKILL'); unreapedBridge = null; }
    cleanupLedgerSyncBestEffort({ ledgerPath: opts.sceneLedgerPath, sidecarDataDir: opts.sidecarDataDir });
    runnerState = WGC_RUNNER_STATES.IDLE;
  };
  const onProcessSignal = () => { onProcessExit(); };
  const bindWatchdog = () => {
    if (watchdogBound || disposed) return; watchdogBound = true;
    process.once('SIGTERM', onProcessSignal); process.once('SIGINT', onProcessSignal); process.once('exit', onProcessExit);
  };
  const unbindWatchdog = () => {
    if (!watchdogBound) return; watchdogBound = false;
    try { process.removeListener('SIGTERM', onProcessSignal); } catch {}
    try { process.removeListener('SIGINT', onProcessSignal); } catch {}
    try { process.removeListener('exit', onProcessExit); } catch {}
  };

  const openWeSceneWindow = (args) => openWeSceneWindowTransport({ weBridge, spawnImpl, openWaitMs, ...args });
  const applyWeSceneProps = (args) => applyWeScenePropsTransport({ weBridge, execFileImpl, ...args });
  const closeWeSceneWindowSafe = (windowTitle, weExe = '', bridge = null, { force = false } = {}) =>
    closeWeSceneWindowSafeTransport({ weBridge, execFileImpl, isPidAlive, defaultTitle, windowTitle, weExe, bridge, force });

  function schedulePropsReplay({ bridge, weExe, workshopId, windowTitle, props, retryDelaysMs }) {
    clearPropRetryTimers();
    if (!isPlainObject(props) || !bridge) return;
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

  const connectWs = (bridge, handlers = {}, connectOpts = {}) => connectTransportWebSocket(
    bridge, handlers, connectOpts, { wsConnectImpl: opts.wsConnectImpl }
  );
  const sendBridgeControl = (bridge, payload, timeoutMs = Math.min(400, stopGraceMs || 250)) =>
    sendTransportBridgeControl(bridge, payload, timeoutMs, { wsConnectImpl: opts.wsConnectImpl });
  const { requestBakeViaWgc, cancelBake } = createWgcBakeController({
    runSerialized,
    getRuntime: () => ({ disposed, activeBridge, runnerState, isPaused, sessionEpoch }),
    getActiveBake: () => activeBake,
    setActiveBake: (value) => { activeBake = value; },
    connectWs,
    sendBridgeControl,
    defaultTimeoutMs: opts.bakeTimeoutMs,
  });

  async function _stopUnlocked({ closeWeWindow = true, forceCloseWeWindow = false, weExe = '' } = {}) {
    sessionEpoch += 1;
    const prev = activeBridge; activeBridge = null; resetToIdleState();
    const targetBridge = prev || (unreapedBridge && !unreapedBridge.exited ? unreapedBridge : null);
    let terminated = true;
    if (targetBridge && !targetBridge.exited) {
      try { targetBridge.cleanupStdout?.(); } catch {}
      const child = targetBridge.child;
      await sendBridgeControl(targetBridge, { type: 'shutdown' }, Math.min(400, stopGraceMs || 200));
      try { if (child?.stdin && typeof child.stdin.end === 'function' && !child.stdin.destroyed) child.stdin.end(); } catch {}
      terminated = await terminateChildAndAwaitExit(child, { graceMs: stopGraceMs, waitExitTimeoutMs: Math.max(500, stopGraceMs) });
      if (terminated) {
        targetBridge.exited = true;
        targetBridge.unreaped = false;
        if (unreapedBridge === targetBridge) unreapedBridge = null;
      } else {
        targetBridge.unreaped = true;
        unreapedBridge = targetBridge;
      }
    }
    const shouldCloseWe = closeWeWindow !== false && (Boolean(targetBridge) || forceCloseWeWindow === true);
    if (shouldCloseWe) {
      const title = targetBridge?.windowTitle || defaultTitle;
      const resolvedWeExe = targetBridge?.weExe || trimStr(weExe);
      await closeWeSceneWindowSafe(title, resolvedWeExe, targetBridge, { force: forceCloseWeWindow });
      removeSceneWindow(title, sceneLedgerOptions);
      await cleanupAllSceneWindows({ keepTitle: '', weExe: resolvedWeExe, ...sceneLedgerOptions }).catch(() => {});
    }
    if (!terminated) {
      return {
        ok: false, code: 'wgc_stop_failed', error: 'WGC bridge process failed to exit cleanly',
        stopped: false, unreaped: true, closedWeWindow: shouldCloseWe, state: runnerState,
      };
    }
    return { ok: true, stopped: Boolean(targetBridge), unreaped: false, closedWeWindow: shouldCloseWe, state: runnerState };
  }

  const bridgeCapabilities = (b) => ({
    captureBackend: b.captureBackend ?? null,
    encoderBackend: b.encoderBackend ?? null,
    borderDisabled: b.borderDisabled ?? null,
  });

  function formatBridgeResult(bridge, reused) {
    return {
      ok: true, port: bridge.port, token: bridge.token, width: bridge.width, height: bridge.height,
      fps: bridge.fps, workshopId: bridge.workshopId, previewUrl: bridge.previewUrl,
      engineMode: 'live-wgc', reused, reusedBridge: reused, switchSeq: bridge.switchSeq, state: runnerState,
      ...bridgeCapabilities(bridge),
    };
  }

  function startLiveBridge(params = {}) {
    const startSeq = ++controlSeq;
    latestPauseSeq = Math.max(latestPauseSeq, startSeq);
    latestHostVisSeq = Math.max(latestHostVisSeq, startSeq);
    latestThrottleSeq = Math.max(latestThrottleSeq, startSeq);
    return runSerialized(async () => {
      const failS = (code, error, extra) => ({ ok: false, code, error, ...extra });
      if (disposed) return failS('runner_disposed', 'WGC runner is disposed');
      const hasExplicitTitle = typeof params.windowTitle === 'string' && Boolean(params.windowTitle.trim());
      let { width: w, height: h } = resolveSceneBridgeSize(params, activeBridge);
      // 微抖动/拖拽视口变化直接复用现有桥尺寸，避免无谓冷重启 wallpaper64.exe
      if (canReuseBridgeSize(activeBridge, w, h, params)) { w = activeBridge.width; h = activeBridge.height; }
      const safeFps = clampInt(params.fps, 1, 60, 30);
      let id, safeTitle;
      try {
        id = assertValidWorkshopId(params.workshopId);
        const canReuseAutoTitle = !hasExplicitTitle && activeBridge && !activeBridge.exited
          && activeBridge.width === w && activeBridge.height === h
          && (activeBridge.fps === safeFps || activeBridge.requestedFps === safeFps) && activeBridge.autoTitle === true;
        const rawTitle = hasExplicitTitle
          ? params.windowTitle
          : (canReuseAutoTitle ? activeBridge.windowTitle : `${defaultTitle}_${Date.now().toString(36)}_${++coldStartSeq}`);
        safeTitle = sanitizeWindowTitle(rawTitle);
      } catch (err) {
        return failS('invalid_params', String(err?.message || err));
      }

      const effectiveProps = resolveEffectiveProps(params);
      const previewUrl = trimStr(params.previewUrl);
      const projectDir = trimStr(params.projectDir);

      // 1) 兼容桥热切复用
      if (activeBridge && !activeBridge.exited && activeBridge.width === w
        && activeBridge.height === h && (activeBridge.fps === safeFps || activeBridge.requestedFps === safeFps) && activeBridge.windowTitle === safeTitle) {
        const bridge = activeBridge, sameWorkshop = bridge.workshopId === id;
        const wasPausedOrStandby = runnerState === WGC_RUNNER_STATES.WARM_STANDBY || runnerState === WGC_RUNNER_STATES.PAUSED_THROTTLED || isPaused;
        clearStandbyTimer(); clearPropRetryTimers(); standbyReason = null;
        if (!sameWorkshop && activeBake) activeBake.cancel('scene_switched');

        const nextWeExe = trimStr(params.weExe, bridge.weExe);
        const prevWorkshopId = bridge.workshopId, prevPreviewUrl = bridge.previewUrl, prevProjectDir = bridge.projectDir;
        if (previewUrl) bridge.previewUrl = previewUrl;
        if (projectDir) bridge.projectDir = projectDir;

        if (sameWorkshop && !wasPausedOrStandby) {
          if (effectiveProps) {
            schedulePropsReplay({ bridge, weExe: nextWeExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps, retryDelaysMs: params.propRetryDelaysMs });
          }
          return formatBridgeResult(bridge, true);
        }

        const projectJsonPath = trimStr(params.projectJsonPath);
        if (!sameWorkshop) {
          if (!projectJsonPath || CONTROL_CHAR_RE.test(projectJsonPath)) return failS('invalid_project_json_path', 'projectJsonPath is required');
          if (!nextWeExe || CONTROL_CHAR_RE.test(nextWeExe)) return failS('we_not_found', 'Wallpaper Engine executable is missing');
        }

        const rollbackSwitchMeta = () => {
          bridge.workshopId = prevWorkshopId; bridge.previewUrl = prevPreviewUrl; bridge.projectDir = prevProjectDir;
        };

        switchSeq += 1; bridge.switchSeq = switchSeq;
        const prepOk = await sendBridgeControl(bridge, { type: 'prepare_switch', switchSeq, workshopId: id, previewUrl: bridge.previewUrl, windowTitle: safeTitle });
        if (!prepOk) { rollbackSwitchMeta(); return failS('wgc_prepare_switch_failed', 'Failed to send prepare_switch command'); }
        if (!sameWorkshop) {
          try {
            await openWeSceneWindow({ weExe: nextWeExe, projectJsonPath, windowTitle: safeTitle, width: w, height: h, x: params.x, y: params.y, edgePosition: params.edgePosition, waitMs: params.openWaitMs });
          } catch (err) {
            await sendBridgeControl(bridge, { type: 'rebind', switchSeq, workshopId: prevWorkshopId, previewUrl: prevPreviewUrl, windowTitle: safeTitle }).catch(() => {});
            rollbackSwitchMeta();
            await cleanupAllSceneWindows({ keepTitle: safeTitle, weExe: nextWeExe, ...sceneLedgerOptions }).catch(() => {});
            return failS('we_open_failed', String(err?.message || err));
          }
        }
        const ackTimeoutMs = clampInt(params.switchAckTimeoutMs, 200, 15000, 6500);
        const ackPromise = waitSwitchAck(bridge, switchSeq, ackTimeoutMs);
        const rebindOk = await sendBridgeControl(bridge, { type: 'rebind', switchSeq, workshopId: id, previewUrl: bridge.previewUrl, windowTitle: safeTitle });
        if (!rebindOk) {
          bridge.switchWaiters?.get?.(switchSeq)?.({ ok: false, code: 'wgc_rebind_send_failed' });
          rollbackSwitchMeta();
          if (!sameWorkshop) await cleanupAllSceneWindows({ keepTitle: safeTitle, weExe: nextWeExe, ...sceneLedgerOptions }).catch(() => {});
          return failS('wgc_rebind_send_failed', 'Failed to send rebind command');
        }
        const ack = await ackPromise;
        if (!ack.ok) {
          rollbackSwitchMeta();
          if (!sameWorkshop) await cleanupAllSceneWindows({ keepTitle: safeTitle, weExe: nextWeExe, ...sceneLedgerOptions }).catch(() => {});
          return failS(ack.code || 'wgc_rebind_failed', ack.error || 'Native WGC rebind failed');
        }
        bridge.workshopId = id; bridge.weExe = nextWeExe;
        recordSceneWindow(safeTitle, { workshopId: id, weExe: nextWeExe, pid: process.pid, wePid: bridge.wePid }, sceneLedgerOptions);
        if (wasPausedOrStandby) await sendBridgeControl(bridge, { type: 'resume', switchSeq });
        if (throttledFps !== null) await sendBridgeControl(bridge, { type: 'throttle', fps: bridge.fps });
        bridge.currentThrottleFps = bridge.fps;

        isPaused = false; hostAutoPaused = false; throttledFps = null; runnerState = WGC_RUNNER_STATES.ACTIVE_STREAMING;
        schedulePropsReplay({ bridge, weExe: nextWeExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps || {}, retryDelaysMs: params.propRetryDelaysMs });
        return formatBridgeResult(bridge, true);
      }

      // 2) 冷启动新桥
      if (activeBridge || (unreapedBridge && !unreapedBridge.exited)) {
        const stopRes = await _stopUnlocked({ closeWeWindow: true });
        if (!stopRes.ok) {
          return failS(stopRes.code || 'wgc_stop_failed', stopRes.error || 'Previous WGC bridge process is still alive', { unreaped: true });
        }
      }

      const wgcExe = resolveExePath();
      if (!safeExists(existsFn, wgcExe)) return { ok: false, code: 'wgc_bridge_missing', error: 'WGC bridge executable not found', wgcBridgeExe: wgcExe };
      const trust = verifyTrustedBridgeExe(wgcExe);
      if (!trust.ok) return { ok: false, code: 'wgc_bridge_untrusted', error: 'WGC bridge binary failed trust verification', wgcBridgeExe: wgcExe };
      const projectJsonPath = trimStr(params.projectJsonPath);
      const weExe = trimStr(params.weExe);
      const ffmpegExe = trimStr(params.ffmpegExe);
      const preferredEncoder = trimStr(params.preferredEncoder, 'libx264');
      if (!projectJsonPath || CONTROL_CHAR_RE.test(projectJsonPath)) return { ok: false, code: 'invalid_project_json_path', error: 'projectJsonPath is required' };
      if (!weExe || CONTROL_CHAR_RE.test(weExe)) return { ok: false, code: 'we_not_found', error: 'Wallpaper Engine executable is missing' };
      if (!ffmpegExe || CONTROL_CHAR_RE.test(ffmpegExe)) return { ok: false, code: 'ffmpeg_not_found', error: 'ffmpeg executable is missing' };
      recordSceneWindow(safeTitle, { workshopId: id, weExe, pid: process.pid }, sceneLedgerOptions);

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
      let openPromise = null;
      let child = null;
      const triggerOpenWe = () => {
        if (disposed || startOp.cancelled) return Promise.resolve();
        if (!openPromise) {
          openPromise = openWeSceneWindow({
            weExe, projectJsonPath, windowTitle: safeTitle, width: w, height: h,
            x: params.x, y: params.y, edgePosition: params.edgePosition, waitMs: params.openWaitMs ?? 0,
          });
        }
        return openPromise;
      };
      try {
        // 先拉起采集桥进入监听，再开 WE 窗口压底拦截
        const token = crypto.randomBytes(24).toString('hex');
        const controlToken = trust.supportsControlToken ? crypto.randomBytes(24).toString('hex') : '';
        const captureMode = typeof params.captureMode === 'string' && /^(?:auto|wgc|printwindow)$/.test(params.captureMode.trim()) ? params.captureMode.trim() : '';
        const spawnArgs = [
          '--window-title', safeTitle, '--port', '0', '--token', token,
          ...(controlToken ? ['--control-token', controlToken] : []),
          '--fps', String(safeFps), '--width', String(w), '--height', String(h),
          '--ffmpeg', ffmpegExe, '--encoder', preferredEncoder,
          '--parent-pid', String(process.pid), '--wait-ms', String(waitWindowMs),
        ];
        if (trust.supportsControlToken && resolvedDlcDir && typeof opts.existsSync !== 'function') {
          spawnArgs.push('--bake-dir', path.join(resolvedDlcDir, 'wallpaper-scene-engine', 'rendered-cache'));
        }
        if (captureMode) spawnArgs.push('--capture', captureMode);
        const hostProc = trimStr(params.hostProcessName ?? opts.hostProcessName, trust.supportsControlToken ? 'Antigravity' : '');
        if (hostProc && !CONTROL_CHAR_RE.test(hostProc)) spawnArgs.push('--host-process', hostProc);
        try { child = spawnImpl(wgcExe, spawnArgs, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }); }
        catch (err) {
          removeSceneWindow(safeTitle, sceneLedgerOptions);
          return { ok: false, code: 'wgc_spawn_failed', error: String(err?.message || err) };
        }

        const trackUnreapedOnExit = (targetChild, title, execWe) => {
          const entry = { child: targetChild, windowTitle: title, weExe: execWe, exited: false, unreaped: true, targetClosed: true };
          unreapedBridge = entry;
          const clear = () => {
            entry.exited = true;
            entry.unreaped = false;
            if (unreapedBridge === entry) unreapedBridge = null;
          };
          targetChild?.once?.('exit', clear);
          targetChild?.once?.('close', clear);
        };
        const cleanupFailedStart = async (shouldCloseWe) => {
          const termOk = await terminateChildAndAwaitExit(child, { graceMs: 0, waitExitTimeoutMs: Math.max(500, stopGraceMs) });
          if (!termOk) trackUnreapedOnExit(child, safeTitle, weExe);
          if (shouldCloseWe) await closeWeSceneWindowSafe(safeTitle, weExe, null, { force: true });
          removeSceneWindow(safeTitle, sceneLedgerOptions);
          await cleanupAllSceneWindows({ keepTitle: '', weExe, ...sceneLedgerOptions }).catch(() => {});
          return termOk;
        };
        const handshake = await waitTransportBridgeReady(child, readyTimeoutMs, startOp, triggerOpenWe, logBridgeStderr);
        if (openPromise) {
          try { await openPromise; } catch (err) {
            const termOk = await cleanupFailedStart(true);
            return { ok: false, code: termOk ? 'we_open_failed' : 'wgc_stop_failed', unreaped: !termOk, error: String(err?.message || err) };
          }
        }
        if (disposed || startOp.cancelled || !handshake.ok) {
          const termOk = await cleanupFailedStart(Boolean(openPromise));
          return {
            ok: false,
            unreaped: !termOk,
            code: !termOk && !disposed && !startOp.cancelled ? 'wgc_stop_failed' : ((disposed || startOp.cancelled) ? 'wgc_start_cancelled' : (handshake.code || 'wgc_start_failed')),
            error: (disposed || startOp.cancelled) ? 'WGC bridge start cancelled' : (handshake.error || 'WGC bridge failed to start'),
          };
        }

        const readyCaps = Array.isArray(handshake.readyMsg?.capabilities) ? handshake.readyMsg.capabilities : [];
        const effectiveFps = clampInt(handshake.readyMsg?.fps, 1, 60, safeFps);
        switchSeq += 1;
        const bridge = {
          epoch: startOp.epoch, switchSeq, workshopId: id, port: handshake.port, token, controlToken, width: w, height: h, fps: effectiveFps, requestedFps: safeFps,
          windowTitle: safeTitle, autoTitle: !hasExplicitTitle, weExe, previewUrl, projectDir, child, exited: false, targetClosed: false,
          wePid: clampInt(handshake.readyMsg?.wePid, 0, 0x7fffffff, 0), startedAt: Date.now(),
          captureBackend: trimStr(handshake.readyMsg?.captureBackend, null),
          encoderBackend: trimStr(handshake.readyMsg?.encoderBackend, null),
          borderDisabled: typeof handshake.readyMsg?.borderDisabled === 'boolean' ? handshake.readyMsg.borderDisabled : null,
          supportsSwitchAck: readyCaps.includes('switch_ack'), switchWaiters: new Map(), cleanupStdout: null,
        };
        attachTransportEventListener(bridge, {
          logStderr: logBridgeStderr,
          onSwitchAck: (target, message) => {
            if (Number(message.wePid) > 0) target.wePid = clampInt(message.wePid, 0, 0x7fffffff, target.wePid || 0);
          },
          onHostVisibility: (t, m) => {
            if (t === activeBridge && !disposed) void syncHostVisibility({ minimized: m.minimized === true, hidden: m.hidden === true, standbyOnMinimize: m.standby === true, reason: m.reason || 'host-minimized' });
          },
          onTargetClosed: (target, message) => {
            if (activeBake?.bridge === target) activeBake.cancel('we_target_closed');
            if (!target.exited) {
              target.unreaped = true;
              unreapedBridge = target;
            }
            if (activeBridge === target) { activeBridge = null; resetToIdleState(); }
            try { onBridgeExit?.({ workshopId: target.workshopId, port: target.port, epoch: target.epoch, reason: message.reason || 'target_closed' }); } catch {}
          },
        });
        activeBridge = bridge; isPaused = false; hostAutoPaused = false; throttledFps = null; standbyReason = null;
        runnerState = WGC_RUNNER_STATES.ACTIVE_STREAMING;
        bindWatchdog();

        schedulePropsReplay({ bridge, weExe, workshopId: id, windowTitle: safeTitle, props: effectiveProps || {}, retryDelaysMs: params.propRetryDelaysMs });
        recordSceneWindow(safeTitle, { workshopId: id, weExe, pid: process.pid, wePid: bridge.wePid }, sceneLedgerOptions);
        await cleanupAllSceneWindows({ keepTitle: safeTitle, weExe, ...sceneLedgerOptions }).catch(() => {});

        const markExited = () => {
          if (bridge.exited) return; bridge.exited = true; bridge.unreaped = false;
          if (unreapedBridge === bridge) unreapedBridge = null;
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

  const notRunningRes = () => ({ ok: false, reason: 'wgc_not_running', state: runnerState });
  const checkControlTarget = (optsArg = {}) => {
    if (disposed || !activeBridge || activeBridge.exited) return notRunningRes();
    const reqWid = trimStr(optsArg.workshopId);
    if (reqWid && activeBridge.workshopId && reqWid !== String(activeBridge.workshopId)) {
      return {
        ok: false, stale: true, code: 'stale_scene_control', reason: 'workshop_id_mismatch',
        activeWorkshopId: activeBridge.workshopId, state: runnerState,
      };
    }
    const rawSeq = optsArg.switchSeq;
    const reqSeq = rawSeq !== undefined && rawSeq !== null && rawSeq !== '' ? Number(rawSeq) : NaN;
    if (Number.isFinite(reqSeq) && reqSeq > 0 && Number(activeBridge.switchSeq) > 0 && reqSeq < Number(activeBridge.switchSeq)) {
      return {
        ok: false, stale: true, code: 'stale_scene_control', reason: 'switch_seq_stale',
        activeSwitchSeq: activeBridge.switchSeq, state: runnerState,
      };
    }
    return null;
  };
  const syncNonStandbyState = () => {
    if (runnerState !== WGC_RUNNER_STATES.WARM_STANDBY || !isPaused) {
      runnerState = (isPaused || throttledFps !== null) ? WGC_RUNNER_STATES.PAUSED_THROTTLED : WGC_RUNNER_STATES.ACTIVE_STREAMING;
    }
  };

  async function _enterWarmStandbyUnlocked({ standbyMs = DEFAULT_STANDBY_MS, reason = 'switch-away', hostAuto = false } = {}, mySeq = latestPauseSeq) {
    if (disposed || !activeBridge || activeBridge.exited) return { ok: true, standby: false, state: runnerState };
    const seqCeiling = hostAuto ? Math.max(latestPauseSeq, latestHostVisSeq) : latestPauseSeq;
    if (mySeq < seqCeiling) return { ok: false, stale: true, code: 'stale_scene_control', reason: 'superseded_by_newer_control', state: runnerState };
    const bridge = activeBridge;
    const expectedEpoch = sessionEpoch, expectedBridgeEpoch = bridge.epoch, expectedSeq = bridge.switchSeq;
    clearStandbyTimer(); clearPropRetryTimers();
    standbyReason = String(reason || 'switch-away'); isPaused = true; runnerState = WGC_RUNNER_STATES.WARM_STANDBY;
    await sendBridgeControl(bridge, { type: 'standby', pause: true, reason: standbyReason, ...(hostAuto ? { hostAuto: true } : {}) });
    const postCeiling = hostAuto ? Math.max(latestPauseSeq, latestHostVisSeq) : latestPauseSeq;
    if (disposed || sessionEpoch !== expectedEpoch || activeBridge !== bridge || bridge.exited || bridge.switchSeq !== expectedSeq || mySeq < postCeiling) {
      return { ok: false, stale: true, code: 'stale_scene_control', reason: 'bridge_changed_during_control', state: runnerState };
    }

    const safeStandbyMs = clampInt(standbyMs, 0, 3600000, DEFAULT_STANDBY_MS);
    if (safeStandbyMs === 0) {
      const stopRes = await _stopUnlocked({ closeWeWindow: true });
      if (!stopRes.ok) return { ...stopRes, standby: false, recycled: false };
      return { ok: true, standby: false, recycled: true, state: runnerState };
    }
    standbyDeadlineAt = Date.now() + safeStandbyMs;
    standbyTimer = setTimeout(() => {
      standbyTimer = null; standbyDeadlineAt = 0;
      void runSerialized(async () => {
        if (disposed || activeBridge !== bridge || bridge.exited || runnerState !== WGC_RUNNER_STATES.WARM_STANDBY) return;
        if (sessionEpoch !== expectedEpoch || bridge.epoch !== expectedBridgeEpoch || bridge.switchSeq !== expectedSeq) return;
        await _stopUnlocked({ closeWeWindow: true });
      });
    }, safeStandbyMs);
    standbyTimer.unref?.();
    return { ok: true, standby: true, standbyMs: safeStandbyMs, reason: standbyReason, state: runnerState };
  }

  function enterWarmStandby(optsArg = {}) {
    const mySeq = ++controlSeq;
    latestPauseSeq = mySeq;
    if (activeBake) activeBake.cancel('standby');
    return runSerialized(() => _enterWarmStandbyUnlocked(optsArg, mySeq));
  }

  async function _setPausedUnlocked(paused, optsArg = {}, mySeq = latestPauseSeq) {
    const targetErr = checkControlTarget(optsArg);
    if (targetErr) return targetErr;
    const isHostAuto = optsArg.hostAuto === true;
    const seqCeiling = isHostAuto ? Math.max(latestPauseSeq, latestHostVisSeq) : latestPauseSeq;
    if (mySeq < seqCeiling) {
      return { ok: false, stale: true, code: 'stale_scene_control', reason: 'superseded_by_newer_control', state: runnerState };
    }
    const wantPaused = Boolean(paused);
    if (wantPaused && optsArg.standby === true) {
      return _enterWarmStandbyUnlocked({ standbyMs: optsArg.standbyMs ?? DEFAULT_STANDBY_MS, reason: optsArg.reason || 'rpc-standby', hostAuto: isHostAuto }, mySeq);
    }
    const bridge = activeBridge, expectedEpoch = sessionEpoch, expectedBridgeSeq = bridge.switchSeq;
    if (wantPaused && isPaused && runnerState !== WGC_RUNNER_STATES.IDLE) {
      if (!isHostAuto) hostAutoPaused = false;
      syncNonStandbyState();
      return { ok: true, paused: true, deduped: true, state: runnerState };
    }
    if (!wantPaused && !isPaused && runnerState !== WGC_RUNNER_STATES.WARM_STANDBY) {
      hostAutoPaused = false;
      syncNonStandbyState();
      return { ok: true, paused: false, deduped: true, state: runnerState };
    }
    const sent = await sendBridgeControl(bridge, {
      type: wantPaused ? 'pause' : 'resume',
      ...(isHostAuto ? { hostAuto: true, reason: wantPaused ? 'host_minimized' : 'host_restored' } : {}),
    });
    const postCeiling = isHostAuto ? Math.max(latestPauseSeq, latestHostVisSeq) : latestPauseSeq;
    if (disposed || sessionEpoch !== expectedEpoch || activeBridge !== bridge || bridge.exited || bridge.switchSeq !== expectedBridgeSeq || mySeq < postCeiling) {
      return { ok: false, stale: true, code: 'stale_scene_control', reason: 'bridge_changed_during_control', state: runnerState };
    }
    isPaused = wantPaused;
    if (!isPaused) {
      hostAutoPaused = false;
      if (runnerState === WGC_RUNNER_STATES.WARM_STANDBY) { clearStandbyTimer(); standbyReason = null; throttledFps = null; }
    } else if (!isHostAuto) hostAutoPaused = false;
    else hostAutoPaused = true;
    syncNonStandbyState();
    return { ok: true, paused: isPaused, sent, state: runnerState };
  }
  const setPaused = (paused, optsArg = {}) => {
    const mySeq = ++controlSeq;
    latestPauseSeq = mySeq;
    return runSerialized(() => _setPausedUnlocked(paused, { ...(isPlainObject(optsArg) ? optsArg : {}), hostAuto: false }, mySeq));
  };

  function syncHostVisibility({ minimized = false, hidden = false, standbyOnMinimize = false, standbyMs = DEFAULT_STANDBY_MS, reason = 'host-minimized' } = {}) {
    const mySeq = ++controlSeq;
    latestHostVisSeq = mySeq;
    return runSerialized(async () => {
      if (disposed || !activeBridge || activeBridge.exited) return { ok: true, paused: false, standby: false, state: runnerState };
      if (mySeq < Math.max(latestHostVisSeq, latestPauseSeq)) {
        return { ok: true, stale: true, paused: isPaused, standby: runnerState === WGC_RUNNER_STATES.WARM_STANDBY, state: runnerState };
      }
      if (minimized || hidden) {
        if (standbyOnMinimize === true) { hostAutoPaused = true; return _enterWarmStandbyUnlocked({ standbyMs, reason, hostAuto: true }, mySeq); }
        if (!isPaused && runnerState === WGC_RUNNER_STATES.ACTIVE_STREAMING) { hostAutoPaused = true; return _setPausedUnlocked(true, { hostAuto: true }, mySeq); }
        return { ok: true, paused: isPaused, standby: runnerState === WGC_RUNNER_STATES.WARM_STANDBY, state: runnerState };
      }
      if (hostAutoPaused && (isPaused || runnerState === WGC_RUNNER_STATES.WARM_STANDBY)) return _setPausedUnlocked(false, { hostAuto: true }, mySeq);
      hostAutoPaused = false;
      return { ok: true, paused: isPaused, standby: false, state: runnerState };
    });
  }

  function setThrottle(arg, extraOpts = {}) {
    const isObj = isPlainObject(arg);
    const optsArg = isObj ? arg : (isPlainObject(extraOpts) ? extraOpts : {});
    const rawFps = isObj ? arg.fps : arg;
    const explicitThrottled = optsArg.throttled;
    const mySeq = ++controlSeq;
    const isZeroPause = isObj && Number(rawFps) === 0 && explicitThrottled !== false;
    if (isZeroPause) latestPauseSeq = mySeq;
    else latestThrottleSeq = mySeq;
    return runSerialized(async () => {
      const targetErr = checkControlTarget(optsArg);
      if (targetErr) return targetErr;
      if (isZeroPause) {
        const pRes = await _setPausedUnlocked(true, { ...optsArg, hostAuto: false, reason: optsArg.reason || 'throttle_zero_fps' }, mySeq);
        return pRes.ok ? { ...pRes, fps: 0, throttled: true } : pRes;
      }
      if (mySeq < latestThrottleSeq) {
        return { ok: false, stale: true, code: 'stale_scene_control', reason: 'superseded_by_newer_control', state: runnerState };
      }
      const bridge = activeBridge, expectedEpoch = sessionEpoch, expectedBridgeSeq = bridge.switchSeq;
      const baseFps = bridge.fps || 30;
      const isEmptyRestore = rawFps === null || rawFps === undefined || rawFps === false || Number(rawFps) <= 0;
      const targetFps = isEmptyRestore ? baseFps : clampInt(rawFps, 1, 60, baseFps);
      const shouldRestore = explicitThrottled === false || isEmptyRestore || targetFps >= baseFps;
      const nextThrottledFps = (!shouldRestore && targetFps < baseFps) ? targetFps : null;
      const prevEffectiveFps = throttledFps !== null ? throttledFps : (bridge.currentThrottleFps || baseFps);
      if (throttledFps === nextThrottledFps && prevEffectiveFps === targetFps) {
        syncNonStandbyState();
        return { ok: true, fps: targetFps, throttled: nextThrottledFps !== null, deduped: true, state: runnerState };
      }
      await sendBridgeControl(bridge, { type: 'throttle', fps: targetFps });
      if (disposed || sessionEpoch !== expectedEpoch || activeBridge !== bridge || bridge.exited || bridge.switchSeq !== expectedBridgeSeq || mySeq < latestThrottleSeq) {
        return { ok: false, stale: true, code: 'stale_scene_control', reason: 'bridge_changed_during_control', state: runnerState };
      }
      bridge.currentThrottleFps = targetFps;
      throttledFps = nextThrottledFps;
      syncNonStandbyState();
      return { ok: true, fps: targetFps, throttled: throttledFps !== null, state: runnerState };
    });
  }

  function stopLiveBridge({ closeWeWindow = true, forceCloseWeWindow = false, weExe = '' } = {}) {
    clearStandbyTimer(); clearPropRetryTimers();
    sessionEpoch += 1;
    const stopSeq = ++controlSeq;
    latestPauseSeq = Math.max(latestPauseSeq, stopSeq);
    latestHostVisSeq = Math.max(latestHostVisSeq, stopSeq);
    latestThrottleSeq = Math.max(latestThrottleSeq, stopSeq);
    if (activeStartOp) activeStartOp.cancel('stopped');
    if (activeBake) activeBake.cancel('stopped');
    if (!activeBridge && !(unreapedBridge && !unreapedBridge.exited) && !activeStartOp && forceCloseWeWindow !== true) {
      resetToIdleState(); return Promise.resolve({ ok: true, stopped: false, unreaped: false, closedWeWindow: false, state: runnerState });
    }
    return runSerialized(() => _stopUnlocked({ closeWeWindow, forceCloseWeWindow, weExe }));
  }

  function getActiveBridge() {
    if (!activeBridge || activeBridge.exited) return null;
    return {
      workshopId: activeBridge.workshopId, port: activeBridge.port, token: activeBridge.token,
      width: activeBridge.width, height: activeBridge.height, fps: activeBridge.fps,
      windowTitle: activeBridge.windowTitle, previewUrl: activeBridge.previewUrl,
      switchSeq: activeBridge.switchSeq, state: runnerState, engineMode: 'live-wgc', startedAt: activeBridge.startedAt,
      ...bridgeCapabilities(activeBridge),
    };
  }

  function getState() {
    return {
      state: runnerState, sessionEpoch, switchSeq, controlSeq, paused: isPaused, throttledFps, standbyReason,
      standbyUntil: standbyDeadlineAt, hasStandbyTimer: Boolean(standbyTimer), starting: Boolean(activeStartOp),
      baking: Boolean(activeBake), unreaped: Boolean(unreapedBridge && !unreapedBridge.exited),
      pendingPropTimers: propRetryTimers.size, activeBridge: getActiveBridge(),
    };
  }

  const isWgcBridgeReady = () => {
    const wgcExe = resolveExePath();
    return safeExists(existsFn, wgcExe) && verifyTrustedBridgeExe(wgcExe).ok;
  };

  function dispose() {
    disposed = true; sessionEpoch += 1;
    clearStandbyTimer(); clearPropRetryTimers(); unbindWatchdog();
    if (activeStartOp) activeStartOp.cancel('disposed');
    if (activeBake) activeBake.cancel('disposed');
    if (!activeBridge && !(unreapedBridge && !unreapedBridge.exited) && !activeStartOp) {
      resetToIdleState(); return Promise.resolve({ ok: true, stopped: false, closedWeWindow: false, state: runnerState });
    }
    return runSerialized(() => _stopUnlocked({ closeWeWindow: true }));
  }

  return {
    resolveExePath, startLiveBridge, enterWarmStandby, setPaused, setThrottle, syncHostVisibility,
    requestBakeViaWgc, cancelBake, stopLiveBridge, getActiveBridge, getState, isWgcBridgeReady, dispose,
  };
}
