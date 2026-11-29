// Slice 2E 集成总装单元测试：9 语迁移公告 Banner、AGY Dock 隐藏 CSS、Prism Dock RPC 全路由与主帧隔离
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { AGY_DOCK_MANAGED_HIDE_CSS } from '../scripts/build-agy-dock-zip.mjs';
import { PRISM_DOCK_BINDING, PRISM_DOCK_MAX_PAYLOAD_BYTES } from '../src/daemon/constants.mjs';
import { executePrismDockAction, handlePrismDockBinding } from '../src/daemon/prism-dock-rpc.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { createLlmProfilesService } from '../src/daemon/llm-profiles-service.mjs';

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
