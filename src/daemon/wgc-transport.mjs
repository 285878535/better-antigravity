import { connectLoopbackWebSocket, sendWsMessage } from './wallpaper-wgc-ws.mjs';

const isPlainObject = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value));

function waitForExit(child, timeoutMs) {
  if (!child || typeof child.once !== 'function' || typeof child.exitCode === 'number' || typeof child.signalCode === 'string') {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (exited) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.removeListener?.('exit', onExit);
      child.removeListener?.('close', onExit);
      resolve(exited);
    };
    const onExit = () => finish(true);
    const timer = setTimeout(() => finish(false), Math.max(0, timeoutMs));
    timer.unref?.();
    child.once('exit', onExit);
    child.once('close', onExit);
  });
}

export function killChildSync(child, signal = 'SIGTERM') {
  if (!child || (signal === 'SIGTERM' && child.killed)) return;
  try {
    if (typeof child.kill === 'function') child.kill(signal);
  } catch {
    try { child.kill?.(); } catch {}
  }
}

export async function terminateChildAndAwaitExit(child, { graceMs = 600, waitExitTimeoutMs = 1500 } = {}) {
  if (await waitForExit(child, graceMs)) return true;
  killChildSync(child, 'SIGTERM');
  if (await waitForExit(child, Math.max(500, waitExitTimeoutMs))) return true;
  killChildSync(child, 'SIGKILL');
  return waitForExit(child, Math.max(250, Math.min(500, waitExitTimeoutMs)));
}

export async function connectWs(bridge, handlers = {}, connectOpts = {}, { wsConnectImpl } = {}) {
  const useControl = connectOpts?.control === true && Boolean(bridge.controlToken);
  const activeToken = useControl ? bridge.controlToken : bridge.token;
  const endpoint = useControl ? '/control' : '/stream';
  const wsUrl = `ws://127.0.0.1:${bridge.port}${endpoint}?token=${encodeURIComponent(activeToken)}`;
  if (typeof wsConnectImpl === 'function') return Promise.resolve(wsConnectImpl(wsUrl, handlers, connectOpts));
  return connectLoopbackWebSocket(wsUrl, handlers, connectOpts);
}

export async function sendBridgeControl(bridge, payload, timeoutMs = 250, opts = {}) {
  if (!bridge || bridge.exited) return false;
  const stdin = bridge.child?.stdin;
  if (stdin && typeof stdin.write === 'function' && !stdin.destroyed) {
    try { stdin.write(`${JSON.stringify(payload)}\n`); return true; } catch {}
  }
  if (bridge.port > 0 && (bridge.controlToken || bridge.token)) {
    try {
      const ws = await connectWs(bridge, {}, { connectTimeoutMs: timeoutMs, control: true }, opts);
      const sent = sendWsMessage(ws, payload);
      try { ws?.close?.(1000); } catch {}
      return sent;
    } catch {}
  }
  return false;
}

export function drainJsonLines(buffer, onMessage) {
  let remaining = String(buffer || '');
  for (let newline = remaining.indexOf('\n'); newline >= 0; newline = remaining.indexOf('\n')) {
    const line = remaining.slice(0, newline).trim();
    remaining = remaining.slice(newline + 1);
    if (!line || !line.startsWith('{')) continue;
    try {
      const message = JSON.parse(line);
      if (isPlainObject(message)) onMessage(message);
    } catch {}
  }
  return remaining;
}

function trimString(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

export function waitBridgeReady(child, timeoutMs, startOp = null, onListening = null, logStderr = null) {
  return new Promise((resolve) => {
    let settled = false;
    let stdoutBuffer = '';
    let stderrTail = '';
    let listeningFired = false;
    let timer;
    let listenFallbackTimer;
    const fireListening = () => {
      if (listeningFired) return;
      listeningFired = true;
      try { return typeof onListening === 'function' ? onListening() : null; } catch { return null; }
    };
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(listenFallbackTimer);
      if (startOp && startOp.abortFn === onAbort) startOp.abortFn = null;
      child?.stdout?.removeListener?.('data', onStdout);
      child?.stderr?.removeListener?.('data', onStderr);
      child?.removeListener?.('error', onError);
      child?.removeListener?.('exit', onExit);
      child?.removeListener?.('close', onExit);
      resolve(value);
    };
    const onAbort = () => finish({ ok: false, code: 'wgc_start_cancelled', error: 'WGC bridge start cancelled' });
    if (startOp) {
      if (startOp.cancelled) { onAbort(); return; }
      startOp.abortFn = onAbort;
    }
    const handleMessage = (message) => {
      if (settled) return;
      if (message.event === 'listening') {
        clearTimeout(listenFallbackTimer);
        void Promise.resolve(fireListening()).catch(() => {});
      } else if (message.event === 'ready') {
        clearTimeout(listenFallbackTimer);
        const port = Number(message.port);
        const finishReady = () => finish(Number.isInteger(port) && port >= 1 && port <= 65535
          ? { ok: true, port, readyMsg: message }
          : { ok: false, code: 'wgc_invalid_port', error: 'WGC bridge reported invalid port' });
        Promise.resolve(fireListening()).then(finishReady, (error) => finish({
          ok: false, code: 'we_open_failed', error: String(error?.message || error),
        }));
      } else if (message.event === 'error') {
        finish({ ok: false, code: trimString(message.code, 'wgc_bridge_error'), error: trimString(message.message, 'WGC bridge error') });
      }
    };
    const onStdout = (chunk) => { stdoutBuffer = drainJsonLines(stdoutBuffer + String(chunk || ''), handleMessage); };
    const onStderr = (chunk) => {
      const text = String(chunk || '');
      stderrTail = (stderrTail + text).slice(-1024);
      logStderr?.(text);
    };
    const onError = (error) => finish({ ok: false, code: 'wgc_spawn_error', error: String(error?.message || error || 'spawn failed') });
    const onExit = (code, signal) => {
      if (stdoutBuffer.trim()) drainJsonLines(`${stdoutBuffer}\n`, handleMessage);
      if (settled) return;
      const tail = stderrTail.trim();
      finish({
        ok: false,
        code: 'wgc_premature_exit',
        error: `WGC bridge exited before ready (code=${code ?? 'null'}, signal=${signal ?? 'none'})${tail ? `: ${tail}` : ''}`,
      });
    };
    listenFallbackTimer = setTimeout(() => { void Promise.resolve(fireListening()).catch(() => {}); }, Math.min(180, timeoutMs));
    listenFallbackTimer.unref?.();
    timer = setTimeout(() => finish({ ok: false, code: 'wgc_ready_timeout', error: `WGC bridge ready handshake timed out after ${timeoutMs}ms` }), timeoutMs);
    timer.unref?.();
    child?.stdout?.on?.('data', onStdout);
    child?.stderr?.on?.('data', onStderr);
    child?.on?.('error', onError);
    child?.on?.('exit', onExit);
    child?.on?.('close', onExit);
  });
}

export function attachBridgeEventListener(bridge, { logStderr, onSwitchAck, onTargetClosed } = {}) {
  let stdoutBuffer = '';
  const settleWaiter = (sequence, result) => {
    const waiter = bridge.switchWaiters?.get(sequence);
    if (waiter) {
      bridge.switchWaiters.delete(sequence);
      waiter(result);
    }
  };
  const onStdout = (chunk) => {
    stdoutBuffer = drainJsonLines(stdoutBuffer + String(chunk || ''), (message) => {
      if (message.event === 'scene_switched' && Number.isFinite(Number(message.switchSeq))) {
        onSwitchAck?.(bridge, message);
        settleWaiter(Number(message.switchSeq), {
          ok: message.ok === true,
          code: message.ok === true ? undefined : (typeof message.error === 'string' && message.error ? message.error : 'wgc_rebind_failed'),
          error: typeof message.error === 'string' ? message.error : '',
          workshopId: typeof message.workshopId === 'string' ? message.workshopId : '',
        });
      } else if (message.event === 'target_closed') {
        bridge.targetClosed = true;
        try { bridge.cleanupStdout?.(); } catch {}
        for (const [sequence, waiter] of bridge.switchWaiters?.entries?.() || []) {
          bridge.switchWaiters.delete(sequence);
          try { waiter({ ok: false, code: 'wgc_bridge_exited', error: 'WGC bridge target closed' }); } catch {}
        }
        onTargetClosed?.(bridge, message);
      }
    });
  };
  bridge.child?.stdout?.on?.('data', onStdout);
  bridge.child?.stderr?.on?.('data', logStderr);
  bridge.cleanupStdout = () => {
    bridge.child?.stdout?.removeListener?.('data', onStdout);
    bridge.child?.stderr?.removeListener?.('data', logStderr);
    for (const [sequence, waiter] of bridge.switchWaiters?.entries?.() || []) {
      bridge.switchWaiters.delete(sequence);
      try { waiter({ ok: false, code: 'wgc_bridge_exited', error: 'WGC bridge exited before switch ack' }); } catch {}
    }
  };
}

export function waitSwitchAck(bridge, sequence, timeoutMs = 4500) {
  if (!bridge?.supportsSwitchAck) return Promise.resolve({ ok: true });
  if (bridge.exited) return Promise.resolve({ ok: false, code: 'wgc_bridge_exited', error: 'WGC bridge exited' });
  return new Promise((resolve) => {
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      bridge.switchWaiters.delete(sequence);
      resolve(result);
    };
    const timer = setTimeout(() => finish({ ok: false, code: 'wgc_rebind_timeout', error: `Timed out waiting for switchSeq=${sequence}` }), timeoutMs);
    timer.unref?.();
    bridge.switchWaiters.set(sequence, finish);
  });
}
