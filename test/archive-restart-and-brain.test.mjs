import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

import * as arch from '../sidecars/daemon/conversation-archive.mjs';
import {
  decodeWindowsConsoleOutput,
  evaluateWindowsHostExitGateAsync,
  evaluateWindowsHostExitGateSync,
  probeWindowsLockfileReleasedSync,
  parseCsvFields,
  isWindowlessTasklistTitle,
} from '../sidecars/daemon/archive-process-gate.mjs';
import {
  scanBrainStorageAsync,
  clearBrainScanCache,
  safeMoveBrainDirSync,
  computeMemoryPressureReport,
} from '../sidecars/daemon/brain-archive.mjs';
import { DaemonLoop } from '../src/daemon/daemon-loop.mjs';
import { PrismDaemon } from '../sidecars/daemon/main.mjs';
import { handleDockActions } from '../src/daemon/prism-dock-actions.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const makeGuid = (n) => `10900000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function mkTmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('5-signal Windows host exit gate ignores windowless sidecar_sdk Antigravity.exe and blocks on any live signal', async () => {
  const tmpRoot = mkTmp('prism-gate-5sig-');
  let liveServer = null;
  try {
    const convDir = path.join(tmpRoot, 'conversations');
    const archiveDir = path.join(tmpRoot, 'conversations_archive');
    const lockfile = path.join(tmpRoot, 'lockfile');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });
    fs.writeFileSync(lockfile, '');

    const csvWindowlessSidecar = [
      '"Antigravity.exe","41001","Console","1","112,248 K","Unknown","HOST\\User","0:00:00","N/A"',
      '"Antigravity.exe","41002","Console","1","115,748 K","Unknown","HOST\\User","0:00:00","暂缺"',
    ].join('\n');

    assert.deepEqual(parseCsvFields(csvWindowlessSidecar.split('\n')[0]), [
      'Antigravity.exe', '41001', 'Console', '1', '112,248 K', 'Unknown', 'HOST\\User', '0:00:00', 'N/A',
    ]);
    assert.equal(isWindowlessTasklistTitle('N/A'), true);
    assert.equal(isWindowlessTasklistTitle('暂缺'), true);
    assert.equal(isWindowlessTasklistTitle('暫缺'), true);
    assert.equal(isWindowlessTasklistTitle('該当なし'), true);
    assert.equal(isWindowlessTasklistTitle('н/д'), true);
    assert.equal(isWindowlessTasklistTitle('OleMainThreadWndName'), true);
    assert.equal(isWindowlessTasklistTitle('Default IME'), true);
    assert.equal(isWindowlessTasklistTitle('MSCTFIME UI'), true);
    assert.equal(isWindowlessTasklistTitle('GDI+ Window'), true);
    assert.equal(isWindowlessTasklistTitle('DWM Notification Window'), true);
    assert.equal(isWindowlessTasklistTitle('Google design theme - obsidian-prism - Antigravity'), false);

    // 1) All 5 signals clean (known exited hostPid, CDP ECONNREFUSED, lockfile absent, 0 LS, windowless) -> running=false
    const missingLockfile = path.join(tmpRoot, 'missing-lockfile');
    const passGate = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      cdpPort: 59999,
      lockfilePath: missingLockfile,
      tasklistCsv: csvWindowlessSidecar,
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeCdpPortFn: async () => ({ status: 'refused' }),
      probeLockfileFn: () => ({ released: true, existed: false, status: 'absent' }),
    });
    assert.equal(passGate.running, false);
    assert.equal(passGate.blockers.length, 0);
    assert.equal(passGate.ignoredSidecars.length, 2);
    assert.equal(passGate.signals.hostPidStatus, 'knownExited');
    assert.equal(passGate.signals.cdpStatus, 'refused');

    // 1b) Strict unknowns & timeout: unknown hostPid/cdpPort or TCP timeout MUST NOT pass windowless sidecar gate
    const unknownPidGate = await evaluateWindowsHostExitGateAsync({
      hostPid: 0,
      cdpPort: 59999,
      lockfilePath: missingLockfile,
      tasklistCsv: csvWindowlessSidecar,
      probeCdpPortFn: async () => ({ status: 'refused' }),
    });
    assert.equal(unknownPidGate.running, true);
    assert.equal(unknownPidGate.signals.hostPidStatus, 'unknown');

    const timeoutCdpGate = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      cdpPort: 59999,
      lockfilePath: missingLockfile,
      tasklistCsv: csvWindowlessSidecar,
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeCdpPortFn: async () => ({ status: 'timeout' }),
    });
    assert.equal(timeoutCdpGate.running, true);
    assert.equal(timeoutCdpGate.signals.cdpStatus, 'timeout');

    // Real existing lockfile on disk MUST NOT pass via shared r+ alone
    assert.equal(probeWindowsLockfileReleasedSync(lockfile).released, false);
    assert.equal(probeWindowsLockfileReleasedSync(missingLockfile).released, true);

    // First iteration of createLoopRunningChecker MUST NOT skip probe due to throttle
    let firstCalls = 0;
    const rawFirst = () => { firstCalls += 1; return false; };
    rawFirst.__allowLoopThrottle = true;
    const firstChecker = arch.createLoopRunningChecker(rawFirst, rawFirst, 500, () => 10000);
    assert.equal(firstChecker(), false);
    assert.equal(firstCalls, 1);

    // 2) Signal 1 fail: language_server alive
    const lsFail = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      lockfilePath: lockfile,
      tasklistCsv: `${csvWindowlessSidecar}\n"language_server_windows_x64.exe","5888","Console","1","1,600,000 K","Unknown","HOST\\\\User","0:02:00","N/A"`,
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeLockfileFn: () => ({ released: true, existed: true }),
    });
    assert.equal(lsFail.running, true);
    assert.equal(lsFail.signals.lsCount, 1);

    // 3) Signal 2 fail: hostPid alive
    const pidFail = await evaluateWindowsHostExitGateAsync({
      hostPid: 5876,
      lockfilePath: lockfile,
      tasklistCsv: csvWindowlessSidecar,
      killFn: () => true,
      probeLockfileFn: () => ({ released: true, existed: true }),
    });
    assert.equal(pidFail.running, true);
    assert.equal(pidFail.signals.hostPidDead, false);

    // 4) Signal 3 fail: loopback CDP port reachable -> closes when server shuts down
    liveServer = net.createServer((sock) => sock.end());
    await new Promise((resolve) => liveServer.listen(0, '127.0.0.1', resolve));
    const livePort = liveServer.address().port;
    const cdpFail = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      cdpPort: livePort,
      lockfilePath: lockfile,
      tasklistCsv: csvWindowlessSidecar,
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeLockfileFn: () => ({ released: true, existed: true }),
    });
    assert.equal(cdpFail.running, true);
    assert.equal(cdpFail.signals.cdpUnreachable, false);
    await new Promise((resolve) => liveServer.close(resolve));
    liveServer = null;

    // 5) Signal 4 fail: lockfile busy
    const lockFail = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      lockfilePath: lockfile,
      tasklistCsv: csvWindowlessSidecar,
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeLockfileFn: () => ({ released: false, existed: true, reason: 'EBUSY' }),
    });
    assert.equal(lockFail.running, true);
    assert.equal(lockFail.signals.lockfileReleased, false);

    // 6) Signal 5 fail: Antigravity.exe has visible window title
    const winFail = await evaluateWindowsHostExitGateAsync({
      hostPid: 999999,
      lockfilePath: lockfile,
      tasklistCsv: '"Antigravity.exe","5876","Console","1","168,000 K","Running","HOST\\\\User","0:00:41","Google design theme"',
      killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
      probeLockfileFn: () => ({ released: true, existed: true }),
    });
    assert.equal(winFail.running, true);
    assert.equal(winFail.signals.allWindowless, false);

    // 7) Full executeArchiveTaskSequence with windowless sidecar passes & traces ignoredSidecars
    const subId = makeGuid(1);
    const mainId = makeGuid(2);
    const oldTime = new Date(Date.now() - 4 * 3600000);
    fs.writeFileSync(path.join(convDir, `${mainId}.db`), 'main');
    fs.writeFileSync(path.join(convDir, `${subId}.db`), 'sub');
    fs.utimesSync(path.join(convDir, `${subId}.db`), oldTime, oldTime);
    arch.saveCatalogIndex(archiveDir, {
      [mainId]: { summary: 'Main', status: 'IDLE', lastModifiedTime: oldTime.toISOString() },
      [subId]: { summary: 'Sub', status: 'IDLE', parentConversationId: mainId, lastModifiedTime: oldTime.toISOString() },
    });

    const seqRes = await arch.executeArchiveTaskSequence(
      {
        action: 'archive-and-restart',
        convDir,
        archiveDir,
        hostPid: 999999,
        gracefulQuit: false,
        relaunch: false,
        settleMs: 0,
        recheckGapMs: 0,
      },
      {
        platform: 'win32',
        sleep: async () => {},
        evaluateExitGate: async () => passGate,
      }
    );
    assert.equal(seqRes.ok, true);
    assert.equal(seqRes.movedCount, 1);
    const trace = fs.readFileSync(path.join(archiveDir, 'archive-trace.log'), 'utf8');
    assert.ok(trace.includes('HOST_EXITED'));
    assert.ok(trace.includes('ignoredSidecars'));
    assert.ok(trace.includes('41001'));
  } finally {
    if (liveServer) try { liveServer.close(); } catch {}
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Windows exit gate decodes real GBK CP936 tasklist /V bytes ("暂缺") and tolerates hidden Windows system windows', async () => {
  const gbkZanQue = Buffer.from([0xD4, 0xDD, 0xC8, 0xB1]); // "暂缺" in CP936 / GBK
  assert.equal(decodeWindowsConsoleOutput(gbkZanQue), '暂缺');

  const linePrefix = Buffer.from('"Antigravity.exe","52001","Console","1","112,248 K","Unknown","HOST\\User","0:00:00","', 'ascii');
  const lineSuffix = Buffer.from('"\r\n', 'ascii');
  const gbkRow = Buffer.concat([linePrefix, gbkZanQue, lineSuffix]);
  const hiddenRows = Buffer.from([
    '"Antigravity.exe","52002","Console","1","115,748 K","Unknown","HOST\\User","0:00:00","OleMainThreadWndName"',
    '"Antigravity.exe","52003","Console","1","96,000 K","Unknown","HOST\\User","0:00:00","Default IME"',
    '"Antigravity.exe","52004","Console","1","98,000 K","Unknown","HOST\\User","0:00:00","MSCTFIME UI"',
    '"Antigravity.exe","52005","Console","1","99,000 K","Unknown","HOST\\User","0:00:00","GDI+ Window"',
    '"Antigravity.exe","52006","Console","1","101,000 K","Unknown","HOST\\User","0:00:00","DWM Notification Window"',
  ].join('\r\n'), 'ascii');
  const rawTasklistBuf = Buffer.concat([gbkRow, hiddenRows]);

  let asyncEncoding = null;
  const asyncGate = await evaluateWindowsHostExitGateAsync({
    hostPid: 999999,
    cdpPort: 59999,
    lockfilePath: path.join(os.tmpdir(), `nonexistent-lock-${process.pid}`),
    execAsync: async (_bin, _args, opts) => {
      asyncEncoding = opts?.encoding;
      return rawTasklistBuf;
    },
    killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
    probeCdpPortFn: async () => ({ status: 'refused' }),
    probeLockfileFn: () => ({ released: true, existed: false, status: 'absent' }),
  });

  assert.equal(asyncEncoding, 'buffer');
  assert.equal(asyncGate.running, false);
  assert.equal(asyncGate.blockers.length, 0);
  assert.equal(asyncGate.ignoredSidecars.length, 6);
  const decodedRow = asyncGate.ignoredSidecars.find((s) => s.pid === 52001);
  assert.ok(decodedRow, 'GBK row must appear in ignoredSidecars');
  assert.equal(decodedRow.windowTitle, '暂缺');

  let syncEncoding = null;
  const syncGate = evaluateWindowsHostExitGateSync({
    hostPid: 999999,
    cdpAlreadyRefused: true,
    lockfilePath: path.join(os.tmpdir(), `nonexistent-lock-${process.pid}`),
    exec: (_bin, _args, opts) => {
      syncEncoding = opts?.encoding;
      return rawTasklistBuf;
    },
    killFn: () => { const e = new Error('ESRCH'); e.code = 'ESRCH'; throw e; },
    probeLockfileFn: () => ({ released: true, existed: false, status: 'absent' }),
  });

  assert.equal(syncEncoding, 'buffer');
  assert.equal(syncGate.running, false);
  assert.equal(syncGate.blockers.length, 0);
  assert.equal(syncGate.ignoredSidecars.length, 6);
  assert.equal(syncGate.ignoredSidecars.find((s) => s.pid === 52001)?.windowTitle, '暂缺');
});

test('daemon-loop typo fix + requestCdpBrowserClose post-send WS error/close both return true', async () => {
  const tmpRoot = mkTmp('prism-daemon-cdp-');
  try {
    // 1) daemon-loop recoverPendingRunInBackgroundOnBoot passes valid getDefaultWindowsAppStoragePath & restores marker
    const runInBgRecovery = require('../src/platform/run-in-bg-recovery.cjs');
    const fakeAppStorage = path.join(tmpRoot, 'app_storage.json');
    const fakePending = path.join(tmpRoot, 'pending-run-in-bg.json');
    fs.writeFileSync(fakeAppStorage, JSON.stringify({ runInBackground: false }), 'utf8');
    runInBgRecovery.writePendingRunInBgRestoreMarker(fakeAppStorage, true, { markerPath: fakePending });
    const daemonLoopSrc = fs.readFileSync(path.join(ROOT, 'src/daemon/daemon-loop.mjs'), 'utf8');
    assert.ok(daemonLoopSrc.includes('conversationArchive.getDefaultWindowsAppStoragePath'));
    assert.equal(daemonLoopSrc.includes('getDefaultAntigravityAppStoragePath'), false);
    const loop = new DaemonLoop({
      rootDir: ROOT,
      pendingRunInBgMarkerPath: fakePending,
      log: () => {},
    });
    assert.equal(typeof arch.getDefaultWindowsAppStoragePath, 'function');
    loop.recoverPendingRunInBackgroundOnBoot();
    const recovered = JSON.parse(fs.readFileSync(fakeAppStorage, 'utf8'));
    assert.equal(recovered.runInBackground, true);
    assert.equal(fs.existsSync(fakePending), false);

    // 2) requestCdpBrowserClose: post-send error resolves true; pre-send error resolves false
    const fakeFetch = async (url) => {
      if (url.endsWith('/json/version')) {
        return {
          ok: true,
          json: async () => ({
            Browser: 'Antigravity/2.38',
            webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/browser/test-ws',
          }),
        };
      }
      return {
        ok: true,
        json: async () => [{ type: 'page', title: 'Antigravity - Workspace', url: 'vscode-file://vscode-app/workbench.html', webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/page/1' }],
      };
    };

    const makeMockWs = (behavior) =>
      class MockWs {
        constructor() {
          this.listeners = new Map();
          queueMicrotask(() => {
            if (behavior === 'error-before-open') {
              this._emit('error', new Error('ECONNREFUSED'));
              return;
            }
            this._emit('open');
            queueMicrotask(() => {
              if (behavior === 'error-after-send') this._emit('error', new Error('ECONNRESET'));
              else if (behavior === 'close-after-send') this._emit('close');
            });
          });
        }
        addEventListener(ev, fn) {
          if (!this.listeners.has(ev)) this.listeners.set(ev, []);
          this.listeners.get(ev).push(fn);
        }
        send() {}
        close() {}
        _emit(ev, arg) {
          for (const fn of this.listeners.get(ev) || []) fn(arg);
        }
      };

    assert.equal(await arch.requestCdpBrowserClose(9222, { fetchImpl: fakeFetch, WebSocketCtor: makeMockWs('error-after-send') }), true);
    assert.equal(await arch.requestCdpBrowserClose(9222, { fetchImpl: fakeFetch, WebSocketCtor: makeMockWs('close-after-send') }), true);
    assert.equal(await arch.requestCdpBrowserClose(9222, { fetchImpl: fakeFetch, WebSocketCtor: makeMockWs('error-before-open') }), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Exit auto-archive Win32 Watcher handoff + Watcher Claim ACK & WATCHER_HANDOFF_UNCLAIMED timeout', async () => {
  const tmpRoot = mkTmp('prism-watcher-ack-');
  try {
    const convDir = path.join(tmpRoot, 'conversations');
    const archiveDir = path.join(tmpRoot, 'conversations_archive');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });

    const daemon = new PrismDaemon({
      rootDir: ROOT,
      enableStorageGuardTimer: false,
      enableAutoUpdateTimer: false,
      silent: true,
    });
    daemon._sawLiveHost = true;
    daemon._autoArchiveExitRan = false;

    // 1) Win32 exit auto-archive with live Watcher routes via .archive-task-pending.json instead of spawning in Job Object
    let detachedSpawnCount = 0;
    const exitHandoffOk = daemon.updateStorageSubsystem.triggerDetachedExitArchiveSync(arch, false, {
      platform: 'win32',
      watcherAlive: true,
      autoArchiveOnExit: true,
      convDir,
      archiveDir,
      spawnHook: () => { detachedSpawnCount += 1; return { spawned: true }; },
    });
    assert.equal(exitHandoffOk, true);
    assert.equal(detachedSpawnCount, 0);
    const pendingExit = arch.readPendingArchiveTask(archiveDir);
    assert.equal(pendingExit?.action, 'auto-exit-archive');
    arch.clearPendingArchiveTask(archiveDir);

    // 2) archive-and-restart Claim ACK succeeds when Watcher moves pending -> .archive-task-claimed-* (not mere unlink)
    const claimedRes = await daemon.executeRepoAction({
      action: 'archive-and-restart',
      confirm: true,
      _testOverrides: {
        convDir,
        archiveDir,
        skipUsageSnapshot: true,
        watcherAlive: true,
        verifyWatcherClaim: true,
        watcherClaimTimeoutMs: 400,
        watcherClaimPollMs: 25,
        onPendingWritten: async ({ pendingFile, taskId }) => {
          setTimeout(() => {
            try {
              const claimedPath = path.join(archiveDir, `.archive-task-claimed-test-${taskId}.json`);
              fs.renameSync(pendingFile, claimedPath);
            } catch {}
          }, 40);
        },
        checkIdle: async () => ({ idle: true }),
        detectHost: async () => ({ pid: 7777, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
      },
    });
    assert.equal(claimedRes.ok, true);
    assert.equal(claimedRes.scheduled, true);
    assert.equal(claimedRes.method, 'watcher-handoff');
    for (const f of fs.readdirSync(archiveDir)) {
      if (f.startsWith('.archive-task-claimed-')) fs.unlinkSync(path.join(archiveDir, f));
    }
    arch.clearActiveArchiveTask(archiveDir);

    // 2b) Mere unlink of pending without active/claimed record MUST NOT falsely report claimed
    const falseUnlinkRes = await daemon.executeRepoAction({
      action: 'archive-and-restart',
      confirm: true,
      _testOverrides: {
        convDir,
        archiveDir,
        skipUsageSnapshot: true,
        watcherAlive: true,
        verifyWatcherClaim: true,
        watcherClaimTimeoutMs: 120,
        watcherClaimPollMs: 25,
        onPendingWritten: async ({ pendingFile }) => {
          setTimeout(() => { try { fs.unlinkSync(pendingFile); } catch {} }, 25);
        },
        checkIdle: async () => ({ idle: true }),
        detectHost: async () => ({ pid: 7777, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
      },
    });
    assert.equal(falseUnlinkRes.ok, false);
    assert.equal(falseUnlinkRes.code, 'WATCHER_HANDOFF_UNCLAIMED');

    // 3) WATCHER_HANDOFF_UNCLAIMED when Watcher never claims within timeout, cleaning up stale pending
    const unclaimedRes = await daemon.executeRepoAction({
      action: 'archive-and-restart',
      confirm: true,
      _testOverrides: {
        convDir,
        archiveDir,
        skipUsageSnapshot: true,
        watcherAlive: true,
        verifyWatcherClaim: true,
        watcherClaimTimeoutMs: 120,
        watcherClaimPollMs: 25,
        checkIdle: async () => ({ idle: true }),
        detectHost: async () => ({ pid: 7777, exePath: 'C:\\Antigravity\\Antigravity.exe' }),
      },
    });
    assert.equal(unclaimedRes.ok, false);
    assert.equal(unclaimedRes.scheduled, false);
    assert.equal(unclaimedRes.code, 'WATCHER_HANDOFF_UNCLAIMED');
    assert.ok(unclaimedRes.error.length > 10);
    assert.equal(arch.readPendingArchiveTask(archiveDir), null, 'Unclaimed timeout must clean orphaned pending file');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('C# CdpClient.cs & Watcher Program.cs anti-dual-boot, <8s .daemon.pid grace, windowless sidecar tolerance & /warnaserror compile', () => {
  const cdpCs = fs.readFileSync(path.join(ROOT, 'installer/common/CdpClient.cs'), 'utf8');
  const watcherCs = fs.readFileSync(path.join(ROOT, 'installer/watcher/Program.cs'), 'utf8');

  const nodeIdx = cdpCs.indexOf('string nodeExe = FindFallbackNodeExecutable();');
  const agyIdx = cdpCs.indexOf('string agExe = FindAntigravityExecutable(preferredAgExe);');
  assert.ok(nodeIdx > 0 && agyIdx > nodeIdx, 'EnsureNativeDaemonRunning must prefer FindFallbackNodeExecutable before Antigravity');
  assert.ok(cdpCs.includes('IsNodeMajorAtLeast(nodeExe, 22)'), 'EnsureNativeDaemonRunning must enforce Node >= 22');
  assert.ok(cdpCs.includes('ObsPrismDaemon_') && cdpCs.includes('if (!own || IsNativeDaemonAlive(pluginDir))'), 'EnsureNativeDaemonRunning must serialize via per-root Mutex and abort spawn when !own');
  assert.ok(cdpCs.includes('TimeSpan.FromSeconds(8).Ticks'), 'IsNativeDaemonAlive must protect <8s alive daemon PID files');

  assert.ok(watcherCs.includes('MainWindowHandle') && watcherCs.includes('MainWindowTitle'));
  assert.ok(watcherCs.includes('WATCHER_EXIT_FALLBACK_START') && watcherCs.includes('archive-trace.log'));
  assert.equal(/Win32_Process|Get-CimInstance|Add-Type|taskkill/i.test(watcherCs), false, 'Watcher C# must have 0 WMI/AV-redline patterns');

  if (process.platform === 'win32') {
    const cscPath = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe');
    if (fs.existsSync(cscPath)) {
      const tmpOut = path.join(os.tmpdir(), `prism-w1a-test-${process.pid}.dll`);
      try {
        execFileSync(
          cscPath,
          [
            '/nologo', '/warnaserror', '/target:library',
            '/r:System.dll', '/r:System.Core.dll', '/r:System.Net.Http.dll', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll',
            `/out:${tmpOut}`,
            path.join(ROOT, 'installer/common/MiniJson.cs'),
            path.join(ROOT, 'installer/common/CdpClient.cs'),
            path.join(ROOT, 'installer/common/RuntimeChannels.cs'),
            path.join(ROOT, 'installer/watcher/Program.cs'),
            path.join(ROOT, 'installer/watcher/FilePicker.cs'),
          ],
          { windowsHide: true, stdio: 'pipe' }
        );
      } finally {
        try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
      }
    }
  }
});

test('brain/ co-archival, EXDEV 4-step rollback, conflict preflight, allowlist, async scan cache & atomic restore', async () => {
  const tmpRoot = mkTmp('prism-brain-coarchive-');
  try {
    const convDir = path.join(tmpRoot, 'conversations');
    const brainDir = path.join(tmpRoot, 'brain');
    const archiveDir = path.join(tmpRoot, 'conversations_archive');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(brainDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });

    const now = Date.now();
    const oldSubTime = new Date(now - 6 * 3600000);
    const oldMainTime = new Date(now - 30 * 86400000);
    const mainActiveId = makeGuid(500);
    const oldMainId = makeGuid(501);
    const subId = makeGuid(502);
    const protectedOldMainId = makeGuid(503);

    fs.writeFileSync(path.join(convDir, `${mainActiveId}.db`), 'active-main');
    fs.writeFileSync(path.join(convDir, `${oldMainId}.db`), 'old-main');
    fs.utimesSync(path.join(convDir, `${oldMainId}.db`), oldMainTime, oldMainTime);
    fs.writeFileSync(path.join(convDir, `${protectedOldMainId}.db`), 'protected-old-main');
    fs.utimesSync(path.join(convDir, `${protectedOldMainId}.db`), oldMainTime, oldMainTime);
    fs.writeFileSync(path.join(convDir, `${subId}.db`), 'sub-db');
    fs.writeFileSync(path.join(convDir, `${subId}.db-wal`), 'sub-wal');
    fs.utimesSync(path.join(convDir, `${subId}.db`), oldSubTime, oldSubTime);

    for (const [id, payload] of [[subId, 'sub-artifact'], [oldMainId, 'old-main-artifact'], [mainActiveId, 'active-artifact']]) {
      const d = path.join(brainDir, id);
      fs.mkdirSync(path.join(d, 'scratch'), { recursive: true });
      fs.writeFileSync(path.join(d, 'scratch', 'notes.md'), payload);
    }

    clearBrainScanCache();
    const preBrain = await scanBrainStorageAsync(brainDir, { force: true });
    assert.equal(preBrain.brainCount, 3);
    assert.ok(preBrain.brainBytes > 0);
    assert.equal(preBrain.partial, false);
    const cachedBrain = await scanBrainStorageAsync(brainDir);
    assert.equal(cachedBrain.brainCount, 3);

    arch.saveCatalogIndex(archiveDir, {
      [mainActiveId]: { summary: 'Recent Main', status: 'IDLE', lastModifiedTime: new Date(now - 60000).toISOString() },
      [oldMainId]: { summary: 'Legacy Main', status: 'IDLE', lastModifiedTime: oldMainTime.toISOString() },
      [protectedOldMainId]: { summary: 'Visible Old Main', status: 'IDLE', lastModifiedTime: oldMainTime.toISOString() },
      [subId]: { summary: 'Sub Worker', status: 'IDLE', parentConversationId: mainActiveId, lastModifiedTime: oldSubTime.toISOString() },
    }, { extraSignals: { protectedMainIds: [protectedOldMainId] } });

    const archRes = arch.archiveConversations({
      convDir,
      archiveDir,
      brainDir,
      mode: 'subagents+old-main',
      subagentMaxAgeHours: 2,
      mainMaxAgeDays: 14,
      keepRecentMain: 1,
      now,
      checkRunning: () => false,
    });
    assert.equal(archRes.ok, true);
    assert.equal(archRes.movedCount, 2);
    assert.equal(archRes.movedBrainCount, 2);
    assert.equal(fs.existsSync(path.join(convDir, `${protectedOldMainId}.db`)), true, 'protectedMainIds must protect visible old main');
    assert.equal(fs.existsSync(path.join(brainDir, mainActiveId)), true);
    assert.equal(fs.existsSync(path.join(brainDir, subId)), false);
    assert.equal(fs.existsSync(path.join(archRes.batchDir, 'brain', subId, 'scratch', 'notes.md')), true);
    assert.equal(fs.existsSync(path.join(archRes.batchDir, 'brain', oldMainId, 'scratch', 'notes.md')), true);

    const manifest = JSON.parse(fs.readFileSync(path.join(archRes.batchDir, 'manifest.json'), 'utf8'));
    assert.equal(manifest.movedBrainCount, 2);
    assert.ok(manifest.items.every((it) => it.brainArchived === true));

    // Atomic restore restores both .db and brain/<uuid>
    const restoreRes = arch.restoreArchiveBatch({ convDir, archiveDir, brainDir, batchName: archRes.batchName, checkRunning: () => false });
    assert.equal(restoreRes.ok, true);
    assert.equal(restoreRes.restoredCount, 2);
    assert.equal(restoreRes.restoredBrainCount, 2);
    assert.equal(fs.readFileSync(path.join(brainDir, subId, 'scratch', 'notes.md'), 'utf8'), 'sub-artifact');
    assert.equal(fs.readFileSync(path.join(convDir, `${subId}.db-wal`), 'utf8'), 'sub-wal');

    // Unified activeAllowlist protects oldMainId from BOTH DB archival and brain archival
    const archAgain = arch.archiveConversations({
      convDir,
      archiveDir,
      brainDir,
      activeAllowlist: [oldMainId],
      mode: 'subagents+old-main',
      subagentMaxAgeHours: 2,
      mainMaxAgeDays: 14,
      keepRecentMain: 1,
      now,
      checkRunning: () => false,
    });
    assert.equal(archAgain.ok, true);
    assert.equal(archAgain.movedCount, 1);
    assert.equal(archAgain.movedBrainCount, 1);
    assert.equal(fs.existsSync(path.join(convDir, `${oldMainId}.db`)), true, 'activeAllowlist must protect DB as well as brain');
    assert.equal(fs.existsSync(path.join(brainDir, oldMainId, 'scratch', 'notes.md')), true);
    assert.equal(fs.existsSync(path.join(convDir, `${subId}.db`)), false);

    // Preflight skip check: seed batch where brain conflict exists -> skips without partial DB restore
    const pfConv = path.join(tmpRoot, 'pf-conv');
    const pfBrain = path.join(tmpRoot, 'pf-brain');
    const pfArch = path.join(tmpRoot, 'pf-arch');
    fs.mkdirSync(pfConv, { recursive: true });
    fs.mkdirSync(path.join(pfBrain, subId), { recursive: true });
    fs.writeFileSync(path.join(pfBrain, subId, 'note.md'), 'archived-note');
    fs.writeFileSync(path.join(pfConv, `${subId}.db`), 'pf-sub');
    fs.utimesSync(path.join(pfConv, `${subId}.db`), oldSubTime, oldSubTime);
    arch.saveCatalogIndex(pfArch, {
      [subId]: { summary: 'Sub', status: 'IDLE', parentConversationId: mainActiveId, lastModifiedTime: oldSubTime.toISOString() },
    });
    const pfArchRes = arch.archiveConversations({ convDir: pfConv, archiveDir: pfArch, brainDir: pfBrain, mode: 'subagents', subagentMaxAgeHours: 2, now, checkRunning: () => false });
    fs.mkdirSync(path.join(pfBrain, subId), { recursive: true });
    fs.writeFileSync(path.join(pfBrain, subId, 'live.md'), 'conflict');
    const pfRestore = arch.restoreArchiveBatch({ convDir: pfConv, archiveDir: pfArch, brainDir: pfBrain, batchName: pfArchRes.batchName, checkRunning: () => false });
    assert.equal(pfRestore.ok, true);
    assert.equal(pfRestore.skippedCount, 1);
    assert.equal(pfRestore.restoredCount, 0);
    assert.equal(fs.existsSync(path.join(pfConv, `${subId}.db`)), false, 'Conflicting brain must prevent DB restore');

    // Rollback check: if restoring brain/ fails (e.g. brainDir parent blocked by file), .db files roll back atomically to batchDir
    const rbConv = path.join(tmpRoot, 'rb-conv');
    const rbBrainSource = path.join(tmpRoot, 'rb-brain-src');
    const rbArch = path.join(tmpRoot, 'rb-arch');
    fs.mkdirSync(rbConv, { recursive: true });
    fs.mkdirSync(path.join(rbBrainSource, subId), { recursive: true });
    fs.writeFileSync(path.join(rbBrainSource, subId, 'a.txt'), 'ok');
    fs.writeFileSync(path.join(rbConv, `${subId}.db`), 'rb-sub');
    fs.utimesSync(path.join(rbConv, `${subId}.db`), oldSubTime, oldSubTime);
    arch.saveCatalogIndex(rbArch, {
      [subId]: { summary: 'Sub', status: 'IDLE', parentConversationId: mainActiveId, lastModifiedTime: oldSubTime.toISOString() },
    });
    const rbArchRes = arch.archiveConversations({ convDir: rbConv, archiveDir: rbArch, brainDir: rbBrainSource, mode: 'subagents', subagentMaxAgeHours: 2, now, checkRunning: () => false });
    assert.equal(rbArchRes.movedBrainCount, 1);
    const badBrainFile = path.join(tmpRoot, 'not-a-dir-brain');
    fs.writeFileSync(badBrainFile, 'blocker');
    const rbFail = arch.restoreArchiveBatch({ convDir: rbConv, archiveDir: rbArch, brainDir: badBrainFile, batchName: rbArchRes.batchName, checkRunning: () => false });
    assert.equal(rbFail.ok, false);
    assert.equal(rbFail.failed.length, 1);
    assert.equal(fs.existsSync(path.join(rbConv, `${subId}.db`)), false, 'Failed brain restore must roll back .db file out of convDir');
    assert.equal(fs.existsSync(path.join(rbArchRes.batchDir, `${subId}.db`)), true, 'Rolled-back .db file must remain safely in batchDir');

    // EXDEV cross-volume copy-verify-delete fallback preserves all content
    const exdevSrc = path.join(tmpRoot, 'exdev-src');
    const exdevDst = path.join(tmpRoot, 'exdev-dst');
    fs.mkdirSync(path.join(exdevSrc, 'nested'), { recursive: true });
    fs.writeFileSync(path.join(exdevSrc, 'nested', 'data.bin'), 'cross-volume-payload');
    const proxyFs = {
      ...fs,
      renameSync(a, b) {
        if (a === path.resolve(exdevSrc) && b === path.resolve(exdevDst)) {
          const e = new Error('EXDEV'); e.code = 'EXDEV'; throw e;
        }
        return fs.renameSync(a, b);
      },
    };
    const mvRes = safeMoveBrainDirSync(exdevSrc, exdevDst, { fsImpl: proxyFs });
    assert.equal(mvRes.method, 'copy-verify-delete');
    assert.equal(fs.existsSync(exdevSrc), false);
    assert.equal(fs.readFileSync(path.join(exdevDst, 'nested', 'data.bin'), 'utf8'), 'cross-volume-payload');

    // EXDEV Step-3 failure must atomically roll back .removing back to safeSrc (no split brain)
    const rbExSrc = path.join(tmpRoot, 'rbex-src');
    const rbExDst = path.join(tmpRoot, 'rbex-dst');
    fs.mkdirSync(rbExSrc, { recursive: true });
    fs.writeFileSync(path.join(rbExSrc, 'keep.txt'), 'intact');
    const failStep3Fs = {
      ...fs,
      renameSync(a, b) {
        if (a === path.resolve(rbExSrc) && b === path.resolve(rbExDst)) {
          const e = new Error('EXDEV'); e.code = 'EXDEV'; throw e;
        }
        if (b === path.resolve(rbExDst)) {
          throw new Error('Injected destination publish failure');
        }
        return fs.renameSync(a, b);
      },
    };
    assert.throws(() => safeMoveBrainDirSync(rbExSrc, rbExDst, { fsImpl: failStep3Fs }), /Injected destination publish failure/);
    assert.equal(fs.existsSync(rbExDst), false);
    assert.equal(fs.readFileSync(path.join(rbExSrc, 'keep.txt'), 'utf8'), 'intact');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('3-tier memory pressure + StorageGuard 5GB blindspot fix + gomemlimit-apply + memory-flush-cache RPCs', async () => {
  const tmpRoot = mkTmp('prism-pressure-rpc-');
  try {
    const convDir = path.join(tmpRoot, 'conversations');
    const brainDir = path.join(tmpRoot, 'brain');
    const archiveDir = path.join(tmpRoot, 'conversations_archive');
    fs.mkdirSync(convDir, { recursive: true });
    fs.mkdirSync(brainDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });

    // 1) Pure 3-tier classifier checks
    assert.equal(computeMemoryPressureReport({ totalMb: 1600, brainMb: 0, lsMemoryMb: 933, agyFamilyMb: null, osFreeMb: null }).memoryPressureLevel, 0);
    assert.equal(computeMemoryPressureReport({ totalMb: 2500, brainMb: 0, osFreeMb: 8192 }).memoryPressureLevel, 1);
    assert.equal(computeMemoryPressureReport({ totalMb: 500, brainMb: 5000, osFreeMb: 8192 }).memoryPressureLevel, 1);
    assert.equal(computeMemoryPressureReport({ totalMb: 4000, brainMb: 0, osFreeMb: 8192 }).memoryPressureLevel, 2);
    assert.equal(computeMemoryPressureReport({ totalMb: 500, agyFamilyMb: 5000, osFreeMb: 8192 }).memoryPressureLevel, 2);
    assert.equal(computeMemoryPressureReport({ totalMb: 500, osFreeMb: 1200 }).memoryPressureLevel, 3);

    // 2) StorageGuard 5GB blindspot: 0 subagents & LS < 4GB, but brainMb >= 5GB triggers idle banner with full #109 payload
    const daemon = new PrismDaemon({
      rootDir: ROOT,
      storageGuardStatePath: path.join(tmpRoot, 'sg-state.json'),
      enableStorageGuardTimer: false,
      enableAutoUpdateTimer: false,
      silent: true,
    });
    let sentBannerExpr = '';
    daemon.sessions.set('ws://local-pressure', {
      scopeKey: 'local',
      session: {
        closed: false,
        send: async (_m, p) => {
          if (typeof p?.expression === 'string' && p.expression.includes('data-ag-cs-lang') && p.expression.length < 1500) {
            return { result: { value: 'zh-CN' } };
          }
          sentBannerExpr = p.expression;
          return { result: { value: { mounted: true } } };
        },
        evaluate: async () => ({ dismissed: true }),
      },
    });
    const mainId = makeGuid(901);
    fs.writeFileSync(path.join(convDir, `${mainId}.db`), 'main-ok');
    const notifyRes = await daemon._checkStorageGuardAndNotify({
      convDir,
      archiveDir,
      brainMb: 19700,
      brainCount: 85,
      osFreeMb: 3800,
      osTotalMb: 16384,
      agyFamilyMb: 2100,
      lsMemoryMb: 900,
      gomemlimitCurrent: '',
      summaries: new Map([[mainId, { title: 'Main', status: 'IDLE', lastModifiedMs: Date.now() - 10000 }]]),
      checkIdle: async () => ({ idle: true }),
    });
    assert.equal(notifyRes.shown, true);
    assert.equal(notifyRes.health.memoryPressureLevel, 1);
    assert.equal(notifyRes.health.brainMb, 19700);
    assert.equal(notifyRes.health.osFreeMb, 3800);
    assert.ok(sentBannerExpr.includes('19700'));
    assert.ok(sentBannerExpr.includes('"gomemlimitRecommended":"2GiB"'));

    // 3) gomemlimit-apply & memory-flush-cache via both executeRepoAction and handleDockAction
    const execCalls = [];
    const gmRes = await daemon.executeRepoAction({
      action: 'gomemlimit-apply',
      _testOverrides: {
        platform: 'win32',
        execAsync: async (file, args) => { execCalls.push([file, args]); return ''; },
        env: {},
      },
    });
    assert.equal(gmRes.ok, true);
    assert.equal(gmRes.action, 'gomemlimit-apply');
    assert.equal(gmRes.appliedValue, '2GiB');
    assert.equal(execCalls[0][0], 'reg.exe');

    let idleReleased = false;
    daemon.telemetrySubsystem.releaseIdle = (force) => { idleReleased = Boolean(force); return true; };
    const flushRes = await handleDockActions(
      'memory-flush-cache',
      {},
      {
        baseDir: ROOT,
        configDir: tmpRoot,
        ctx: { executeRepoAction: (req) => daemon.executeRepoAction(req) },
      }
    );
    assert.equal(flushRes.ok, true);
    assert.equal(flushRes.action, 'memory-flush-cache');
    assert.equal(flushRes.released, true);
    assert.equal(flushRes.releasedTelemetry, true);
    assert.equal(flushRes.busy, false);
    assert.equal(idleReleased, true);
    assert.ok(typeof flushRes.beforeMb === 'number' && flushRes.beforeMb > 0);
    assert.ok(typeof flushRes.afterMb === 'number' && flushRes.afterMb > 0);

    // Busy telemetry state must truthfully report busy=true & released=false
    daemon.telemetrySubsystem._telemetryInFlight = 1;
    daemon.telemetrySubsystem.releaseIdle = () => false;
    const busyFlushRes = await daemon.executeRepoAction({ action: 'memory-flush-cache' });
    assert.equal(busyFlushRes.released, false);
    assert.equal(busyFlushRes.busy, true);
    daemon.telemetrySubsystem._telemetryInFlight = 0;

    // Both storage-snooze and storage-guard-snooze route cleanly
    const snooze1 = await daemon.executeRepoAction({ action: 'storage-snooze', hours: 24 });
    const snooze2 = await daemon.executeRepoAction({ action: 'storage-guard-snooze', hours: 24 });
    assert.equal(snooze1.ok, true);
    assert.equal(snooze1.action, 'storage-snooze');
    assert.equal(snooze2.ok, true);
    assert.equal(snooze2.action, 'storage-guard-snooze');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
