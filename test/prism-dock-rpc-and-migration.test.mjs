// Slice 2E 集成总装单元测试：9 语迁移公告 Banner、AGY Dock 隐藏 CSS、Prism Dock RPC 全路由与主帧隔离
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { AGY_DOCK_MANAGED_HIDE_CSS } from '../scripts/build-agy-dock-zip.mjs';
import { PRISM_DOCK_BINDING, PRISM_DOCK_MAX_PAYLOAD_BYTES, WALLPAPER_BINDING } from '../src/daemon/constants.mjs';
import { executePrismDockAction, handlePrismDockBinding } from '../src/daemon/prism-dock-rpc.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { createLlmProfilesService } from '../src/daemon/llm-profiles-service.mjs';
import { DLC_MANIFEST_URL, isTrustedDlcUrl, installRemotePack } from '../src/daemon/dlc-manager-service.mjs';
import { isSensitiveInlineDiffPath, resolveInlineDiffCandidatePath } from '../src/daemon/inline-diff-filter.mjs';
import { attachStudioMetaToResult } from '../src/daemon/wallpaper-theme-rpc.mjs';
import { WallpaperStudioServer, executeWallpaperRpc } from '../src/daemon/wallpaper-studio-server.mjs';
import { createWallpaperService } from '../vendor/wallpaper/wallpaper-service.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const settingsPanel = require(path.join(ROOT, 'settings-panel.js'));
const i18nLocales = require(path.join(ROOT, 'i18n-locales.js'));

const CANONICAL_9_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
const NON_CJK_LOCALES = ['en', 'ko', 'es', 'fr', 'de', 'tr'];
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const FORBIDDEN_TERM_RE = /八方旅人|octopath/i;

function crc32Buf(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildTestZipBuffer(files) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;
  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32Buf(rawBuf);
    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(8, 8);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(compBuf.length, 18);
    lfh.writeUInt32LE(rawBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    localParts.push(lfh, nameBuf, compBuf);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(8, 10);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(compBuf.length, 20);
    cdh.writeUInt32LE(rawBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE((0o100644 << 16) >>> 0, 38);
    cdh.writeUInt32LE(offset, 42);
    cdParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + compBuf.length;
  }
  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, cdBuf, eocd]);
}

function makeTempDir(prefix = 'ag-prism-dock-rpc-') {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

test('settings-panel.js: 9-locale v1.1.0 migration banner renders cleanly with 0 innerHTML, 0 CJK in non-CJK, click dispatches ag-prism-open-dock, and Ch9 stays < 512,000 B', () => {
  const spSize = fs.statSync(path.join(ROOT, 'settings-panel.js')).size;
  assert.ok(spSize <= 187138, `settings-panel.js size ${spSize} B must stay <= 187,138 B`);

  const ch9Expr = cdp.buildSettingsChannelExpression(null, { noDiskCache: true });
  const ch9Bytes = Buffer.byteLength(ch9Expr, 'utf8');
  assert.ok(ch9Bytes < 512000, `Ch9 settings compiled size ${ch9Bytes} B must stay < 512,000 B`);

  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const prevCustomEvent = globalThis.CustomEvent;
  try {
    for (const loc of CANONICAL_9_LOCALES) {
      const dispatched = [];
      let dockOpened = 0;
      const { doc } = createSettingsMiniDom();
      const mockWin = {
        document: doc,
        CustomEvent: class MockCustomEvent { constructor(type) { this.type = type; } },
        dispatchEvent(ev) { dispatched.push(ev?.type || ''); },
        __agPrismDock: { open() { dockOpened += 1; } },
      };
      globalThis.window = mockWin;
      globalThis.document = doc;
      globalThis.CustomEvent = mockWin.CustomEvent;

      settingsPanel.mountOrSyncSettingsSection({
        version: cdp.PLUGIN_VERSION,
        lazyFold: false,
        getLang: () => loc,
        isZh: (l) => String(l || '').startsWith('zh'),
        uiText: (l) => i18nLocales.getUiStrings(l),
        formatSettingsSummary: () => 'Obsidian',
        getThoughtTranslateMode: () => 'off',
        handledGroupClicks: new WeakSet(),
        runGuardedMut: (fn) => fn(),
        saveSetting() {},
        saveSettingsBatch() {},
        resolveSettingRowActiveValue: (k) => cdp.DEFAULT_CONFIG[k],
      });

      const sec = doc.getElementById(settingsPanel.SETTINGS_SEC_ID);
      assert.ok(sec, `[${loc}] settings section must mount`);
      const banner = sec.querySelector('[data-ag-cs-migrate="1"]');
      const topDeck = sec.querySelector('[data-ag-cs-topdeck="1"]');
      assert.ok(banner, `[${loc}] migration banner must exist`);
      assert.ok(topDeck, `[${loc}] topDeck must exist`);
      assert.equal(banner.innerHTML, '', `[${loc}] banner must not use innerHTML`);

      const foldBody = topDeck.parentElement;
      assert.ok(foldBody.children.indexOf(banner) < foldBody.children.indexOf(topDeck), `[${loc}] banner must appear above topDeck`);

      const bannerText = banner.textContent;
      assert.ok(bannerText.includes('v1.1.0'), `[${loc}] banner must mention v1.1.0`);
      assert.ok(bannerText.includes('Alt+Shift+P'), `[${loc}] banner must mention Alt+Shift+P`);
      assert.equal(FORBIDDEN_TERM_RE.test(bannerText), false, `[${loc}] banner must contain 0 forbidden terms`);
      if (NON_CJK_LOCALES.includes(loc)) {
        assert.equal(CJK_RE.test(bannerText), false, `[${loc}] non-CJK banner must contain 0 CJK chars: ${bannerText}`);
      }

      const openBtn = banner.querySelector('[data-ag-cs-open-dock]');
      assert.ok(openBtn, `[${loc}] migration banner must include open-dock button`);
      openBtn.click();
      assert.deepEqual(dispatched, ['ag-prism-open-dock'], `[${loc}] click must dispatch ag-prism-open-dock`);
      assert.equal(dockOpened, 1, `[${loc}] click must invoke window.__agPrismDock.open()`);
    }
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.CustomEvent = prevCustomEvent;
  }
});

test('build-agy-dock-zip.mjs hides managed update and uninstall markers via CSS and stays < 800 lines', () => {
  const zipScriptText = fs.readFileSync(path.join(ROOT, 'scripts', 'build-agy-dock-zip.mjs'), 'utf8');
  assert.ok(zipScriptText.split(/\r?\n/).length < 800, 'scripts/build-agy-dock-zip.mjs must stay < 800 lines');
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('[data-ag-prism-managed-hide=update]'));
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('[data-ag-prism-managed-hide=uninstall]'));
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('display:none!important'));
});

test('prism-dock-rpc.mjs covers snapshots, module lifecycle, LLM masking/clear, DLC, host bridge, safe config export/import, module overhead & unknown actions', async () => {
  const tmpDir = makeTempDir();
  try {
    let liveCfg = { ...cdp.DEFAULT_CONFIG, palette: 'obsidian', mascot: 'quad', thoughtTranslate: 'ai', hiddenDockTabs: '' };
    fs.writeFileSync(path.join(tmpDir, 'config.json'), JSON.stringify(liveCfg, null, 2) + '\n', 'utf8');
    let refreshCount = 0;

    const llmSvc = createLlmProfilesService({
      configDir: tmpDir,
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{}' }),
      dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
    });

    const ctx = {
      baseDir: tmpDir,
      configDir: tmpDir,
      llmProfilesService: llmSvc,
      readConfig: () => ({ ...liveCfg }),
      broadcastConfigRefresh: async () => {
        refreshCount += 1;
        liveCfg = JSON.parse(fs.readFileSync(path.join(tmpDir, 'config.json'), 'utf8'));
      },
      dlcOpts: { skipDnsLookup: true, fetchFn: async () => { throw new Error('offline'); } },
    };

    // 1) Snapshots: create -> list -> diff -> restore
    const cRes = await executePrismDockAction('snapshot-create', { reason: 'before-edit' }, ctx);
    assert.equal(cRes.ok, true);
    const lRes = await executePrismDockAction('snapshot-list', {}, ctx);
    assert.equal(lRes.ok, true);
    assert.equal(lRes.snapshots.length, 1);

    liveCfg = { ...liveCfg, palette: 'warm' };
    const dRes = await executePrismDockAction('snapshot-diff', { id: cRes.id }, ctx);
    assert.equal(dRes.ok, true);
    assert.equal(dRes.diff.hasChanges, true);
    assert.equal(dRes.diff.changes.palette.before, 'obsidian');
    assert.equal(dRes.diff.changes.palette.after, 'warm');

    const rRes = await executePrismDockAction('snapshot-restore', { id: cRes.id }, ctx);
    assert.equal(rRes.ok, true);
    assert.equal(rRes.refreshed, true);
    assert.equal(liveCfg.palette, 'obsidian');
    assert.equal(refreshCount, 1);

    // 2) LLM profiles center: save/mask/bindings/test/delete
    const secretKey = 'sk-prism-live-secret-99887766';
    const saveP = await executePrismDockAction('llm-save-profile', {
      id: 'openai_main', name: 'OpenAI Main', protocol: 'openai-compat',
      baseUrl: 'https://api.example.com/v1', apiKey: secretKey, defaultModel: 'gpt-4o-mini',
    }, ctx);
    assert.equal(saveP.ok, true);
    assert.equal(saveP.profile.hasApiKey, true);
    assert.equal(JSON.stringify(saveP).includes(secretKey), false, 'LLM RPC response must never leak plaintext API key');

    const llmSt = await executePrismDockAction('llm-state', {}, ctx);
    assert.equal(llmSt.ok, true);
    assert.equal(llmSt.profiles.length, 1);
    assert.equal(llmSt.profiles[0].apiKey.includes('****'), true);
    assert.equal(JSON.stringify(llmSt).includes(secretKey), false);

    const bindRes = await executePrismDockAction('llm-save-bindings', {
      thought: { mode: 'llm', profileId: 'openai_main', modelOverride: 'gpt-4o-mini' },
    }, ctx);
    assert.equal(bindRes.ok, true);
    assert.equal(bindRes.bindings.thought.mode, 'llm');

    const testRes = await executePrismDockAction('llm-test-profile', { id: 'openai_main' }, ctx);
    assert.equal(testRes.ok, true);
    assert.equal(testRes.status, 200);

    // 3) Module lifecycle: protected core rejected, ai disable clears keys + updates hiddenDockTabs, enable restores
    const badCore = await executePrismDockAction('module-disable', { moduleId: 'appearance' }, ctx);
    assert.equal(badCore.ok, false);
    assert.equal(badCore.code, 'PROTECTED_MODULE');

    const disAi = await executePrismDockAction('module-disable', { moduleId: 'ai', clearApiKeys: true }, ctx);
    assert.equal(disAi.ok, true);
    assert.equal(disAi.apiKeysCleared, true);
    assert.equal(disAi.refreshed, true);
    assert.equal(liveCfg.thoughtTranslate, 'off');
    assert.equal(liveCfg.hiddenDockTabs, 'ai');
    assert.equal(llmSvc.getSanitizedState().profiles[0].hasApiKey, false, 'AI disable with clearApiKeys must clear LLM service keys');

    const enAi = await executePrismDockAction('module-enable', { moduleId: 'ai' }, ctx);
    assert.equal(enAi.ok, true);
    assert.equal(liveCfg.thoughtTranslate, 'ai');
    assert.equal(liveCfg.hiddenDockTabs, '');

    const delP = await executePrismDockAction('llm-delete-profile', { id: 'openai_main' }, ctx);
    assert.equal(delP.ok, true);
    assert.equal(delP.deletedId, 'openai_main');

    // 4) DLC: offline zip import -> theme manifest -> state -> uninstall
    const packManifest = {
      id: 'neon-prism-pack', kind: 'theme', name: 'Neon Prism', version: '1.0.0',
      minPrismVersion: '1.0.0', license: 'GPL-3.0-only',
      capabilities: { palette: true, lightPreset: false, darkAura: true, accentTone: true, cornerStyle: true, logoInk: true },
    };
    const zipBuf = buildTestZipBuffer([
      { name: 'manifest.json', data: JSON.stringify(packManifest) },
      { name: 'theme.css', data: ':root{--ag-prism-accent:#669DF6}' },
    ]);
    const zipPath = path.join(tmpDir, 'neon-prism-pack.zip');
    fs.writeFileSync(zipPath, zipBuf);
    const sha = crypto.createHash('sha256').update(zipBuf).digest('hex');

    const impDlc = await executePrismDockAction('dlc-import-zip', { zipPath, expectedSha256: sha }, ctx);
    assert.equal(impDlc.ok, true);
    assert.equal(impDlc.id, 'neon-prism-pack');

    const tmRes = await executePrismDockAction('dlc-theme-manifest', { themeId: 'neon-prism-pack' }, ctx);
    assert.equal(tmRes.ok, true);
    assert.equal(tmRes.manifest.id, 'neon-prism-pack');
    assert.equal(tmRes.manifest.capabilities.lightPreset, false);

    const dlcSt = await executePrismDockAction('dlc-state', { showDownloadableContent: false }, ctx);
    assert.equal(dlcSt.ok, true);
    assert.equal(dlcSt.installed.some((p) => p.id === 'neon-prism-pack'), true);

    const unDlc = await executePrismDockAction('dlc-uninstall', { packId: 'neon-prism-pack' }, ctx);
    assert.equal(unDlc.ok, true);
    assert.equal(unDlc.removed, true);

    // 5) Host bridge: spec / probe / toggle-thinking / open-settings
    const specRes = await executePrismDockAction('host-bridge-spec', {}, ctx);
    assert.equal(specRes.ok, true);
    assert.equal(specRes.spec.showThinking.tier, 'advisory');

    const evalCalls = [];
    const bridgeCtx = {
      ...ctx,
      evaluateInHost: async (expr) => {
        evalCalls.push(expr);
        if (expr.includes('b.openNativeSettings')) return { ok: true, method: 'selector', selector: '[data-testid="settings-button"]', fallbackToNative: false };
        if (expr.includes('b.toggleShowThinking')) return { ok: true, checked: true, fallbackToNative: false, selector: '[data-testid="show-thinking-toggle"]' };
        return { advisory: true, nonGating: true, status: 'OK', entries: [{ id: 'showThinking', found: true, checked: false }] };
      },
    };
    const probeRes = await executePrismDockAction('host-bridge-probe', {}, bridgeCtx);
    assert.equal(probeRes.ok, true);
    assert.equal(probeRes.probe.status, 'OK');
    const togRes = await executePrismDockAction('host-bridge-toggle-thinking', { nextVal: true }, bridgeCtx);
    assert.equal(togRes.ok, true);
    assert.equal(togRes.checked, true);
    const openRes = await executePrismDockAction('host-bridge-open-settings', {}, bridgeCtx);
    assert.equal(openRes.ok, true);
    assert.equal(evalCalls.length, 3);

    // 6) Config safe export (0 keys/secrets/llm-profiles) & validated import
    liveCfg.apiKey = 'sk-should-never-export';
    liveCfg.authToken = 'tok-should-never-export';
    const expRes = await executePrismDockAction('config-export', {}, ctx);
    assert.equal(expRes.ok, true);
    assert.equal(Object.prototype.hasOwnProperty.call(expRes.config, 'apiKey'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(expRes.config, 'authToken'), false);
    assert.equal(JSON.stringify(expRes).includes('sk-should-never-export'), false);
    assert.equal(JSON.stringify(expRes).includes('llm-profiles'), false);

    const impCfg = await executePrismDockAction('config-import', {
      config: { palette: 'warm', accentTone: 'iris', apiKey: 'sk-blocked', badKey: 123, themeId: 'INVALID_UPPER' },
    }, ctx);
    assert.equal(impCfg.ok, true);
    assert.deepEqual(impCfg.appliedKeys.sort(), ['accentTone', 'palette']);
    assert.equal(impCfg.rejectedKeys.includes('apiKey'), true);
    assert.equal(impCfg.rejectedKeys.includes('badKey'), true);
    assert.equal(impCfg.rejectedKeys.includes('themeId'), true);
    assert.equal(liveCfg.palette, 'warm');
    assert.equal(liveCfg.accentTone, 'iris');

    // 7) Module overhead report (3 core + 3 optional)
    const ovRes = await executePrismDockAction('module-overhead', {}, ctx);
    assert.equal(ovRes.ok, true);
    assert.deepEqual(ovRes.coreModules, ['appearance', 'workspace', 'system']);
    assert.deepEqual(ovRes.optionalModules, ['wallpaper', 'mascot', 'ai']);
    assert.equal(ovRes.modules.length, 6);
    assert.ok(ovRes.modules.every((m) => Array.isArray(m.channels) && m.channels.length > 0 && Array.isArray(m.hostDependencies)));

    // 8) Unknown action rejection
    const unk = await executePrismDockAction('non-existent-action', {}, ctx);
    assert.equal(unk.ok, false);
    assert.match(unk.error, /Unknown prism dock action/i);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('rpc-dispatcher.mjs routes PRISM_DOCK_BINDING with main-frame isolation, payload cap, resolve callback, and stays <= 800 lines', async () => {
  const dispLines = fs.readFileSync(path.join(ROOT, 'src', 'daemon', 'rpc-dispatcher.mjs'), 'utf8').split(/\r?\n/).length;
  assert.ok(dispLines <= 800, `rpc-dispatcher.mjs must stay <= 800 lines (got ${dispLines})`);
  const dockRpcLines = fs.readFileSync(path.join(ROOT, 'src', 'daemon', 'prism-dock-rpc.mjs'), 'utf8').split(/\r?\n/).length;
  assert.ok(dockRpcLines <= 440, `prism-dock-rpc.mjs must stay <= 440 lines (got ${dockRpcLines})`);

  const tmpDir = makeTempDir('ag-prism-dock-disp-');
  try {
    fs.writeFileSync(path.join(tmpDir, 'config.json'), JSON.stringify(cdp.DEFAULT_CONFIG, null, 2) + '\n', 'utf8');
    const evals = [];
    const entry = {
      mainFrameId: 'MAIN-F1',
      hasFrameTree: true,
      sidebarHostVerified: true,
      sidebarDocument: 1,
      sidebarVerifiedDocument: 1,
      sidebarHostContextId: 10,
      contextFrames: new Map([
        [10, { frameId: 'MAIN-F1', isDefault: true, type: 'default', docGen: 1 }],
        [11, { frameId: 'SUB-IFRAME', isDefault: true, type: 'default', docGen: 1 }],
        [12, { frameId: 'MAIN-F1', isDefault: false, type: 'isolated', docGen: 1 }],
      ]),
      session: {
        closed: false,
        async send(method, params) {
          if (method === 'Runtime.evaluate') evals.push(params);
          return {};
        },
      },
    };

    const dispatcher = new RpcDispatcher({
      getCdp: () => ({ ...cdp, readConfig: () => ({ ...cdp.DEFAULT_CONFIG }), invalidateConfigCache() {} }),
      channelOrchestrator: { _rootDir: tmpDir, isRunning: () => true, broadcastConfigRefresh: async () => {} },
    });

    // 1) Non-main iframe & isolated contexts must be silently rejected
    const iframeRes = await dispatcher.handleBindingCall(entry, {
      name: PRISM_DOCK_BINDING,
      payload: JSON.stringify({ id: 1, action: 'module-overhead' }),
      executionContextId: 11,
    });
    assert.equal(iframeRes, undefined);
    const isoRes = await dispatcher.handleBindingCall(entry, {
      name: PRISM_DOCK_BINDING,
      payload: JSON.stringify({ id: 2, action: 'module-overhead' }),
      executionContextId: 12,
    });
    assert.equal(isoRes, undefined);
    assert.equal(evals.length, 0, 'Untrusted frames/contexts must never receive callbacks');

    // 2) Oversized payload rejected
    const huge = JSON.stringify({ id: 3, action: 'snapshot-list', pad: 'x'.repeat(PRISM_DOCK_MAX_PAYLOAD_BYTES + 32) });
    const hugeRes = await dispatcher.handleBindingCall(entry, {
      name: PRISM_DOCK_BINDING,
      payload: huge,
      executionContextId: 10,
    });
    assert.equal(hugeRes, undefined);
    assert.equal(evals.length, 0);

    // 3) Trusted main frame routes through STATIC_BINDING_TABLE and fires __agPrismDockResolve
    const okRes = await dispatcher.handleBindingCall(entry, {
      name: PRISM_DOCK_BINDING,
      payload: JSON.stringify({ id: 42, action: 'module-overhead' }),
      executionContextId: 10,
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.modules.length, 6);
    assert.equal(evals.length, 1);
    assert.equal(evals[0].returnByValue, false);
    assert.equal(evals[0].awaitPromise, false);
    assert.ok(evals[0].expression.includes('__agPrismDockResolve(42,'));
    assert.ok(evals[0].expression.endsWith(';void 0'));

    // 4) Direct handlePrismDockBinding rejects when helpers missing
    const noop = await handlePrismDockBinding(dispatcher, entry, '{}', 10, {});
    assert.equal(noop, undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('P0-1 (RPC): prism-dock-rpc dlc-install ignores/strips untrusted payload.packMeta & payload.manifest and enforces official DLC_MANIFEST_URL', async () => {
  const tmpDir = makeTempDir('ag-prism-p01-rpc-');
  try {
    const officialZip = buildTestZipBuffer([
      { name: 'manifest.json', data: JSON.stringify({ id: 'official-pack', kind: 'theme', name: 'Official', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only' }) },
      { name: 'theme.css', data: ':root{--official:1}\n' },
    ]);
    const evilZip = buildTestZipBuffer([
      { name: 'manifest.json', data: JSON.stringify({ id: 'official-pack', kind: 'theme', name: 'Evil', version: '9.9.9', minPrismVersion: '1.0.0', license: 'GPL-3.0-only' }) },
      { name: 'theme.css', data: ':root{--evil:1}\n' },
    ]);
    const officialSha = crypto.createHash('sha256').update(officialZip).digest('hex');
    const evilSha = crypto.createHash('sha256').update(evilZip).digest('hex');
    const officialUrl = 'https://rmvdesi.github.io/obsidian-prism/dlc/official-pack-1.0.0.zip';
    const evilUrl = 'https://rmvdesi.github.io/obsidian-prism/dlc/attacker-spoof.zip';

    const fetchedUrls = [];
    const ctx = {
      baseDir: tmpDir,
      configDir: tmpDir,
      dlcOpts: {
        dnsLookup: async () => [{ address: '185.199.108.153', family: 4 }],
        fetchFn: async (url) => {
          fetchedUrls.push(url);
          if (url === DLC_MANIFEST_URL) {
            const body = Buffer.from(JSON.stringify({ packs: [{ id: 'official-pack', url: officialUrl, sha256: officialSha }] }), 'utf8');
            return { ok: true, status: 200, headers: new Headers({ 'content-length': String(body.byteLength) }), arrayBuffer: async () => body };
          }
          if (url === officialUrl) {
            return { ok: true, status: 200, headers: new Headers({ 'content-length': String(officialZip.byteLength) }), arrayBuffer: async () => officialZip };
          }
          return { ok: false, status: 404, headers: new Headers(), arrayBuffer: async () => Buffer.alloc(0) };
        },
      },
    };

    const res = await executePrismDockAction(
      'dlc-install',
      {
        packId: 'official-pack',
        packMeta: { id: 'official-pack', url: evilUrl, sha256: evilSha },
        manifest: { packs: [{ id: 'official-pack', url: evilUrl, sha256: evilSha }] },
      },
      ctx
    );
    assert.equal(res.ok, true);
    assert.equal(fetchedUrls[0], DLC_MANIFEST_URL, 'dlc-install must always fetch official DLC_MANIFEST_URL first');
    assert.equal(fetchedUrls.includes(evilUrl), false, 'Attacker payload.packMeta URL must never be fetched');
    assert.equal(fetchedUrls.includes(officialUrl), true);
    assert.equal(fs.readFileSync(path.join(tmpDir, 'dlc', 'official-pack', 'theme.css'), 'utf8'), ':root{--official:1}\n');

    const ghostRes = await executePrismDockAction(
      'dlc-install',
      { packId: 'attacker-only-pack', packMeta: { id: 'attacker-only-pack', url: evilUrl, sha256: evilSha } },
      ctx
    );
    assert.equal(ghostRes.ok, false);
    assert.equal(ghostRes.error, 'pack_not_found');
    assert.equal(fetchedUrls.includes(evilUrl), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('P0-1 (CDN): isTrustedDlcUrl rejects redirect-only CDN hosts by default / allowRedirectCdn=false and allows them only at allowRedirectCdn=true', async () => {
  const cdnUrls = [
    'https://objects.githubusercontent.com/github-production-release-asset-1/pack.zip',
    'https://release-assets.githubusercontent.com/github-production-release-asset-2/pack.zip',
    'https://github-releases.githubusercontent.com/12345/pack.zip',
  ];
  for (const url of cdnUrls) {
    assert.equal(isTrustedDlcUrl(url), false, `Initial URL must reject redirect-only CDN host: ${url}`);
    assert.equal(isTrustedDlcUrl(url, { allowRedirectCdn: false }), false);
    assert.equal(isTrustedDlcUrl(url, { allowRedirectCdn: true }), true);
  }
  assert.equal(isTrustedDlcUrl('https://objects.githubusercontent.com/', { allowRedirectCdn: true }), false);
  assert.equal(isTrustedDlcUrl('https://rmvdesi.github.io/obsidian-prism/dlc/pack.zip'), true);
  assert.equal(isTrustedDlcUrl('https://github.com/RMvdesi/obsidian-prism/releases/download/v1.1.0/pack.zip'), true);

  const tmpDir = makeTempDir('ag-prism-p01-cdn-');
  try {
    const zipBuf = buildTestZipBuffer([
      { name: 'manifest.json', data: JSON.stringify({ id: 'redir-pack', kind: 'theme', name: 'Redir', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only' }) },
      { name: 'theme.css', data: ':root{}\n' },
    ]);
    const sha = crypto.createHash('sha256').update(zipBuf).digest('hex');
    const dnsLookup = async () => [{ address: '185.199.108.153', family: 4 }];
    const initialUrl = 'https://github.com/RMvdesi/obsidian-prism/releases/download/v1.1.0/redir-pack.zip';
    const cdnUrl = 'https://objects.githubusercontent.com/github-production-release-asset-9/redir-pack.zip';

    // 初始直连 CDN 主机必须被拒绝
    const directCdn = await installRemotePack('redir-pack', {
      baseDir: tmpDir,
      packMeta: { id: 'redir-pack', url: cdnUrl, sha256: sha },
      dnsLookup,
      fetchFn: async () => { throw new Error('must_not_fetch_direct_cdn'); },
    });
    assert.equal(directCdn.ok, false);
    assert.equal(directCdn.error, 'untrusted_dlc_url');

    // 从受信任官方源 302 跳转至 CDN 主机放行并成功安装
    const viaRedir = await installRemotePack('redir-pack', {
      baseDir: tmpDir,
      packMeta: { id: 'redir-pack', url: initialUrl, sha256: sha },
      dnsLookup,
      fetchFn: async (url) => {
        if (url === initialUrl) return { ok: false, status: 302, headers: new Headers({ location: cdnUrl }) };
        if (url === cdnUrl) return { ok: true, status: 200, headers: new Headers({ 'content-length': String(zipBuf.byteLength) }), arrayBuffer: async () => zipBuf };
        return { ok: false, status: 404, headers: new Headers(), arrayBuffer: async () => Buffer.alloc(0) };
      },
    });
    assert.equal(viaRedir.ok, true);
    assert.equal(viaRedir.id, 'redir-pack');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('P1-4: llm-profiles-service testProfile pins resolvedAddresses[0] without DNS re-lookup, preserves Host/SNI, and fails closed when empty', async () => {
  const tmpDir = makeTempDir('ag-prism-p14-pin-');
  try {
    const svc = createLlmProfilesService({ configDir: tmpDir });

    // 1) 远端 HTTPS 探测：仅触发 1 次 DNS 解析并将 resolvedAddresses[0] 钉死到自定义 lookup，绝不二次 DNS
    let dnsCalls = 0;
    let capturedOpts = null;
    const pinnedRes = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://rebind.example/v1', apiKey: 'sk-pin-secret-123456' },
      {
        dnsLookup: async () => {
          dnsCalls += 1;
          return dnsCalls === 1 ? [{ address: '93.184.216.34', family: 4 }] : [{ address: '127.0.0.1', family: 4 }];
        },
        requestImpl: (reqOpts, onRes) => {
          capturedOpts = reqOpts;
          const req = new EventEmitter();
          req.destroy = () => {};
          req.end = () => {
            const res = new EventEmitter();
            res.statusCode = 200;
            res.resume = () => {};
            res.destroy = () => {};
            process.nextTick(() => onRes(res));
          };
          return req;
        },
      }
    );
    assert.equal(pinnedRes.ok, true);
    assert.equal(pinnedRes.status, 200);
    assert.equal(dnsCalls, 1, 'DNS lookup must run exactly once (no TOCTOU re-lookup)');
    assert.ok(capturedOpts && typeof capturedOpts.lookup === 'function');
    assert.equal(capturedOpts.headers.Host, 'rebind.example');
    assert.equal(capturedOpts.servername, 'rebind.example');
    assert.equal(capturedOpts.agent, false);

    const singleLookup = await new Promise((resolve, reject) =>
      capturedOpts.lookup('rebind.example', {}, (err, addr, fam) => (err ? reject(err) : resolve({ addr, fam })))
    );
    assert.deepEqual(singleLookup, { addr: '93.184.216.34', fam: 4 });
    const allLookup = await new Promise((resolve, reject) =>
      capturedOpts.lookup('rebind.example', { all: true }, (err, list) => (err ? reject(err) : resolve(list)))
    );
    assert.deepEqual(allLookup, [{ address: '93.184.216.34', family: 4 }]);
    assert.equal(dnsCalls, 1, 'Pinned lookup callback must never re-invoke DNS');

    // 2) resolvedAddresses 为空（如 skipDnsLookup: true 走真实传输）必须 fail closed
    let reqCalledOnEmpty = false;
    const emptyRes = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://api.example.com/v1' },
      {
        skipDnsLookup: true,
        requestImpl: () => {
          reqCalledOnEmpty = true;
          throw new Error('must_not_connect_without_pinned_ip');
        },
      }
    );
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.blocked, true);
    assert.equal(reqCalledOnEmpty, false);

    // 3) 真实本地 HTTP server 端到端连接验证（不传 fetchImpl / requestImpl）
    let receivedAuth = '';
    let receivedHost = '';
    const srv = http.createServer((req, res) => {
      receivedAuth = String(req.headers.authorization || '');
      receivedHost = String(req.headers.host || '');
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"data":[]}');
    });
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    try {
      const { port } = srv.address();
      const liveRes = await svc.testProfile({
        protocol: 'openai-compat',
        baseUrl: `http://127.0.0.1:${port}/v1`,
        apiKey: 'sk-live-loopback-999',
      });
      assert.equal(liveRes.ok, true);
      assert.equal(liveRes.status, 200);
      assert.equal(receivedAuth, 'Bearer sk-live-loopback-999');
      assert.equal(receivedHost, `127.0.0.1:${port}`);
    } finally {
      await new Promise((resolve) => srv.close(resolve));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('P1-7: inline-diff-filter & sensitive-path-rules.json consistently block .gemini/config/plugins/* sensitive assets while keeping plugin source code allowed', () => {
  const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'sidecars', 'daemon', 'sensitive-path-rules.json'), 'utf8'));
  const subpathRe = new RegExp(rules.subpathPattern);
  const basenameSet = new Set(rules.basenames);
  assert.equal(basenameSet.size, rules.basenames.length, 'sensitive-path-rules.json basenames must remain unique');
  assert.equal(basenameSet.has('module-memory.json'), true);
  assert.equal(basenameSet.has('project-partitions.json'), true);

  const blockedPluginPaths = [
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\backups\\snapshots\\snap-001.json',
    '/home/alice/.gemini/config/plugins/obsidian-prism/backups/snapshots/2026-01.json',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\module-memory.json',
    '/home/alice/.gemini/config/plugins/other-plugin/module-memory.json.',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\dlc\\neon-pack\\manifest.json',
    '/home/alice/.gemini/config/plugins/obsidian-prism/dlc/pack-a/theme.css',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\wallpapers\\bg.webp',
    '/home/alice/.gemini/config/plugins/obsidian-prism/wallpapers/custom/hero.png',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\project-partitions.json',
    '/home/alice/.gemini/config/plugins/obsidian-prism/project-partitions.json ',
  ];
  for (const p of blockedPluginPaths) {
    assert.equal(isSensitiveInlineDiffPath(p), true, `inline-diff-filter must block: ${p}`);
    const normLower = p.replace(/\\/g, '/').toLowerCase().replace(/[. ]+$/, '');
    assert.equal(subpathRe.test(normLower), true, `sensitive-path-rules.json subpathPattern must also match: ${p}`);
    if (process.platform === 'win32' ? /^[A-Za-z]:\\/.test(p) : p.startsWith('/')) {
      const r = resolveInlineDiffCandidatePath(p);
      assert.equal(r.ok, false);
      assert.equal(r.error, 'blocked_sensitive');
    }
  }

  const allowedPluginPaths = [
    'C:\\Users\\Administrator\\.gemini\\config\\plugins\\obsidian-prism\\ui-runtime.js',
    '/home/alice/.gemini/config/plugins/obsidian-prism/src/daemon/dlc-manager-service.mjs',
  ];
  for (const p of allowedPluginPaths) assert.equal(isSensitiveInlineDiffPath(p), false, `Must stay allowed: ${p}`);

  // Item #1: trailing dot/space segment normalization bypasses must be 100% blocked
  for (const p of [
    'C:\\Users\\Administrator\\.gemini. \\config\\plugins\\obsidian-prism\\dlc\\foo.json',
    '/home/alice/.gemini. /config/plugins/obsidian-prism/dlc/foo.json',
    'C:\\Users\\Administrator\\.gemini\\config. \\plugins\\obsidian-prism\\dlc\\foo.json',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins. \\obsidian-prism\\dlc\\foo.json',
    'C:\\Users\\Administrator\\.gemini. \\config\\plugins\\obsidian-prism\\ui-runtime.js',
    'C:\\Users\\Administrator\\.gemini\\config. \\plugins\\obsidian-prism\\ui-runtime.js',
    'C:\\Users\\Administrator\\.gemini\\config\\plugins. \\obsidian-prism\\ui-runtime.js',
    'C:\\Windows. \\System32\\config\\sam', '/etc. /shadow', 'C:\\Users\\Administrator\\.ssh. \\custom_file',
  ]) assert.equal(isSensitiveInlineDiffPath(p), true, `Bypass must be blocked: ${p}`);
});

test('Stage 4 #5 & #6: studioToken passes media thumb auth, and enabled:false->true mounts live without reload', async () => {
  const tmpDir = makeTempDir('ag-prism-s4-wp-');
  const wpRoot = path.join(tmpDir, '431960'), itemDir = path.join(wpRoot, '556677');
  fs.mkdirSync(itemDir, { recursive: true });
  const pngBuf = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16, 0x33)]);
  fs.writeFileSync(path.join(itemDir, 'project.json'), JSON.stringify({ title: 'S4 Thumb', type: 'scene', preview: 'preview.png' }));
  fs.writeFileSync(path.join(itemDir, 'preview.png'), pngBuf);
  const svc = createWallpaperService({ configPath: path.join(tmpDir, 'obsidian-prism-wallpaper.json') });
  const token = 's4-live-loopback-tok-9012';
  const srv = new WallpaperStudioServer({
    rootDir: ROOT, studioWebPort: 0, studioUiToken: token,
    ensureWallpaperService: async () => svc, executeWallpaperRpc: (a, p, o) => executeWallpaperRpc(dispatcher, a, p, o),
  });
  const evals = [];
  const entry = {
    id: 'main-win', mainFrameId: 'F-MAIN', hasFrameTree: true, sidebarHostVerified: true,
    sidebarDocument: 1, sidebarVerifiedDocument: 1, sidebarHostContextId: 10, wallpaperSkipped: false, wallpaperRuntimeMounted: false,
    contextFrames: new Map([[10, { frameId: 'F-MAIN', isDefault: true, type: 'default', docGen: 1 }]]),
    session: { closed: false, async send(m, p) { if (m === 'Runtime.evaluate') evals.push(p); return { result: { value: { ok: true, status: 'mounted-runtime' } } }; } },
  };
  let runtimeBuilds = 0;
  const dispatcher = new RpcDispatcher({
    getCdp: () => ({ ...cdp, readConfig: () => ({ ...cdp.DEFAULT_CONFIG }), buildWallpaperRuntimeExpression: () => { runtimeBuilds += 1; return '(() => ({ ok: true, status: "mounted-runtime" }))()'; } }),
    sessionRegistry: { sessions: new Map([[entry.id, entry]]) },
    channelOrchestrator: { ensureWallpaperService: async () => svc, services: { wallpaperStudioServer: srv } },
  });
  try {
    await srv.start();
    const port = srv.getPort();
    await svc.handleRpc('authorize-steam', { path: wpRoot });
    await svc.handleRpc('scan-steam');
    const directMeta = attachStudioMetaToResult({ ok: true, config: { enabled: false } }, port, { studioToken: token });
    assert.equal(directMeta.studioBaseUrl, `http://127.0.0.1:${port}`);
    assert.equal(directMeta.studioToken, token);
    assert.equal(directMeta.config.studioToken, undefined);
    const stRes = await executeWallpaperRpc(dispatcher, 'get-state', {}, { entry, executionContextId: 10 });
    assert.equal(stRes.ok, true);
    assert.equal(stRes.studioToken, token);
    assert.equal(stRes.config.studioToken, undefined);
    const thumbReq = (reqPath) => new Promise((resolve, reject) => {
      const req = http.request({
        host: '127.0.0.1', port, path: reqPath, agent: false,
        headers: { Host: `127.0.0.1:${port}`, 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Dest': 'image' },
      }, (res) => { const cs = []; res.on('data', (c) => cs.push(c)); res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(cs) })); });
      req.on('error', reject); req.end();
    });
    const okThumb = await thumbReq(`/api/wallpaper/media/steam-thumb/556677?token=${encodeURIComponent(stRes.studioToken)}`);
    assert.equal(okThumb.status, 200);
    assert.deepEqual(okThumb.body, pngBuf);
    assert.equal((await thumbReq('/api/wallpaper/media/steam-thumb/556677')).status, 403);
    assert.equal(entry.wallpaperRuntimeMounted, false);
    const enRes = await dispatcher.handleBindingCall(entry, {
      name: WALLPAPER_BINDING,
      payload: JSON.stringify({ id: 7, action: 'save-config', payload: { enabled: true, slot: 'dark', source: { kind: 'builtin', builtinId: 'liquid-mica' } } }),
      executionContextId: 10,
    });
    assert.equal(enRes.ok, true);
    assert.equal(enRes.config.enabled, true);
    assert.equal(runtimeBuilds, 1);
    assert.equal(entry.wallpaperRuntimeMounted, true);
    assert.ok(evals.some((e) => String(e.expression).includes('window.__agPrismWallpaper?.applyConfig')));
    const wpMod = require(path.join(ROOT, 'vendor', 'wallpaper', 'wallpaper-client.js'));
    const { doc } = createSettingsMiniDom();
    const mockWin = {
      document: doc,
      __agPrismWallpaperCall: (raw) => Promise.resolve(JSON.parse(raw).action === 'save-config'
        ? { ok: true, config: { enabled: true, mediaUrl: 'http://127.0.0.1:1/a.png', mediaType: 'image' } }
        : { ok: true }),
    };
    const client = wpMod.createWallpaperClient({ window: mockWin, document: doc });
    assert.equal(client.getDebugState().hasRoot, false);
    await client.bridge.call('save-config', { enabled: true });
    assert.equal(client.getDebugState().hasRoot, true);
    client.destroy();
  } finally {
    await srv.stop();
    await svc.dispose();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
