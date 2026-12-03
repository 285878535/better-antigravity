// Slice 2E 集成总装单元测试：9 语迁移公告 Banner、AGY Dock 隐藏 CSS、Prism Dock RPC 全路由与主帧隔离
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { buildZip } from '../scripts/build-common.mjs';
import { formatDockHumanError } from '../src/daemon/dock-human-errors.mjs';
import { AGY_DOCK_MANAGED_HIDE_CSS } from '../scripts/build-agy-dock-zip.mjs';
import { PRISM_DOCK_BINDING, PRISM_DOCK_MAX_PAYLOAD_BYTES, WALLPAPER_BINDING } from '../src/daemon/constants.mjs';
import { executePrismDockAction, handlePrismDockBinding } from '../src/daemon/prism-dock-rpc.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { createLlmProfilesService } from '../src/daemon/llm-profiles-service.mjs';
import { DLC_MANIFEST_URL, isTrustedDlcUrl, installRemotePack } from '../src/daemon/dlc-manager-service.mjs';
import { buildPeriodic3dZip } from '../scripts/build-dlc-pack.mjs';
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

function themeZip(manifest, css) {
  const integrity = { algorithm: 'sha256', files: { 'theme.css': crypto.createHash('sha256').update(css).digest('hex') } };
  return buildZip([{ name: 'manifest.json', data: JSON.stringify({ ...manifest, integrity }) }, { name: 'theme.css', data: css }]);
}

function makeTempDir(prefix = 'ag-prism-dock-rpc-') {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

test('Migration banner renders in nine locales and opens the Dock', () => {
  const spSize = fs.statSync(path.join(ROOT, 'settings-panel.js')).size;
  assert.ok(spSize <= 187138);

  const ch9Expr = cdp.buildSettingsChannelExpression(null, { noDiskCache: true });
  const ch9Bytes = Buffer.byteLength(ch9Expr, 'utf8');
  assert.ok(ch9Bytes < 512000);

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
      assert.ok(sec);
      const banner = sec.querySelector('[data-ag-cs-migrate="1"]');
      const topDeck = sec.querySelector('[data-ag-cs-topdeck="1"]');
      assert.ok(banner);
      assert.ok(topDeck);
      assert.equal(banner.innerHTML, '');

      const foldBody = topDeck.parentElement;
      assert.ok(foldBody.children.indexOf(banner) < foldBody.children.indexOf(topDeck));

      const bannerText = banner.textContent;
      assert.ok(bannerText.includes('v1.1.0'));
      assert.ok(bannerText.includes('Alt+Shift+P'));
      assert.equal(FORBIDDEN_TERM_RE.test(bannerText), false);
      if (NON_CJK_LOCALES.includes(loc)) {
        assert.equal(CJK_RE.test(bannerText), false);
      }

      const openBtn = banner.querySelector('[data-ag-cs-open-dock]');
      assert.ok(openBtn);
      openBtn.click();
      assert.deepEqual(dispatched, ['ag-prism-open-dock'], `[${loc}] click must dispatch ag-prism-open-dock`);
      assert.equal(dockOpened, 1);
    }
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
    globalThis.CustomEvent = prevCustomEvent;
  }
});

test('build-agy-dock-zip.mjs hides managed update and uninstall markers via CSS and stays < 800 lines', () => {
  const zipScriptText = fs.readFileSync(path.join(ROOT, 'scripts', 'build-agy-dock-zip.mjs'), 'utf8');
  assert.ok(zipScriptText.split(/\r?\n/).length < 800);
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('[data-ag-prism-managed-hide=update]'));
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('[data-ag-prism-managed-hide=uninstall]'));
  assert.ok(AGY_DOCK_MANAGED_HIDE_CSS.includes('display:none!important'));
});

test('Dock RPC snapshots, modules, profiles, DLC, host bridge and configuration', async () => {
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
      dlcOpts: { configJsonPath: path.join(tmpDir, 'config.json'), skipDnsLookup: true, fetchFn: async () => { throw new Error('offline'); } },
    };
    const call = (action, payload) => executePrismDockAction(action, payload, ctx);
    const cRes = await call('snapshot-create', { reason: 'before-edit' });
    assert.equal(cRes.ok, true);
    const lRes = await call('snapshot-list', {});
    assert.equal(lRes.ok, true);
    assert.equal(lRes.snapshots.length, 1);

    liveCfg = { ...liveCfg, palette: 'warm' };
    const dRes = await call('snapshot-diff', { id: cRes.id });
    assert.equal(dRes.ok, true);
    assert.equal(dRes.diff.hasChanges, true);
    assert.equal(dRes.diff.changes.palette.before, 'obsidian');
    assert.equal(dRes.diff.changes.palette.after, 'warm');
    const rRes = await call('snapshot-restore', { id: cRes.id });
    assert.equal(rRes.ok, true);
    assert.equal(rRes.refreshed, true);
    assert.equal(liveCfg.palette, 'obsidian');
    assert.equal(refreshCount, 1);
    const secretKey = 'sk-prism-live-secret-99887766';
    const saveP = await call('llm-save-profile', {
      id: 'openai_main', name: 'OpenAI Main', protocol: 'openai-compat',
      baseUrl: 'https://api.example.com/v1', apiKey: secretKey, defaultModel: 'gpt-4o-mini',
    });
    assert.equal(saveP.ok, true);
    assert.equal(saveP.profile.hasApiKey, true);
    assert.equal(JSON.stringify(saveP).includes(secretKey), false);
    const llmSt = await call('llm-state', {});
    assert.equal(llmSt.ok, true);
    assert.equal(llmSt.profiles.length, 1);
    assert.equal(llmSt.profiles[0].apiKey.includes('****'), true);
    assert.equal(JSON.stringify(llmSt).includes(secretKey), false);
    const bindRes = await call('llm-save-bindings', {
      thought: { mode: 'llm', profileId: 'openai_main', modelOverride: 'gpt-4o-mini' },
    });
    assert.equal(bindRes.ok, true);
    assert.equal(bindRes.bindings.thought.mode, 'llm');
    const testRes = await call('llm-test-profile', { id: 'openai_main' });
    assert.equal(testRes.ok, true);
    assert.equal(testRes.status, 200);
    const badCore = await call('module-disable', { moduleId: 'appearance' });
    assert.equal(badCore.ok, false);
    assert.equal(badCore.code, 'PROTECTED_MODULE');
    const disAi = await call('module-disable', { moduleId: 'ai', clearApiKeys: true });
    assert.equal(disAi.ok, true);
    assert.equal(disAi.apiKeysCleared, true);
    assert.equal(disAi.refreshed, true);
    assert.equal(liveCfg.thoughtTranslate, 'off');
    assert.equal(liveCfg.hiddenDockTabs, 'ai');
    assert.equal(llmSvc.getSanitizedState().profiles[0].hasApiKey, false);
    const enAi = await call('module-enable', { moduleId: 'ai' });
    assert.equal(enAi.ok, true);
    assert.equal(liveCfg.thoughtTranslate, 'ai');
    assert.equal(liveCfg.hiddenDockTabs, '');
    const delP = await call('llm-delete-profile', { id: 'openai_main' });
    assert.equal(delP.ok, true);
    assert.equal(delP.deletedId, 'openai_main');
    const packManifest = {
      id: 'neon-prism-pack', kind: 'theme', name: 'Neon Prism', version: '1.0.0',
      minPrismVersion: '1.0.0', license: 'GPL-3.0-only',
      capabilities: { palette: true, lightPreset: false, darkAura: true, accentTone: true, cornerStyle: true, logoInk: true },
    };
    const zipBuf = themeZip(packManifest, ':root{--ag-prism-accent:#669DF6}');
    const zipPath = path.join(tmpDir, 'neon-prism-pack.zip');
    fs.writeFileSync(zipPath, zipBuf);
    const sha = crypto.createHash('sha256').update(zipBuf).digest('hex');
    const impDlc = await call('dlc-import-zip', { zipPath, expectedSha256: sha });
    assert.equal(impDlc.ok, true, impDlc.error);
    assert.equal(impDlc.id, 'neon-prism-pack');
    const tmRes = await call('dlc-theme-manifest', { themeId: 'neon-prism-pack' });
    assert.equal(tmRes.ok, true);
    assert.equal(tmRes.manifest.id, 'neon-prism-pack');
    assert.equal(tmRes.manifest.capabilities.lightPreset, false);
    const dlcSt = await call('dlc-state', { showDownloadableContent: false });
    assert.equal(dlcSt.ok, true);
    assert.equal(dlcSt.installed.some((p) => p.id === 'neon-prism-pack'), true);
    const unDlc = await call('dlc-uninstall', { packId: 'neon-prism-pack' });
    assert.equal(unDlc.ok, true, unDlc.error);
    assert.equal(unDlc.removed, true);
    const specRes = await call('host-bridge-spec', {});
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

    liveCfg.apiKey = 'sk-should-never-export';
    liveCfg.authToken = 'tok-should-never-export';
    const expRes = await call('config-export', {});
    assert.equal(expRes.ok, true);
    assert.equal(Object.prototype.hasOwnProperty.call(expRes.config, 'apiKey'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(expRes.config, 'authToken'), false);
    assert.equal(JSON.stringify(expRes).includes('sk-should-never-export'), false);
    assert.equal(JSON.stringify(expRes).includes('llm-profiles'), false);
    const impCfg = await call('config-import', {
      config: { palette: 'warm', accentTone: 'iris', apiKey: 'sk-blocked', badKey: 123, themeId: 'INVALID_UPPER' },
    });
    assert.equal(impCfg.ok, true);
    assert.deepEqual(impCfg.appliedKeys.sort(), ['accentTone', 'palette']);
    assert.equal(impCfg.rejectedKeys.includes('apiKey'), true);
    assert.equal(impCfg.rejectedKeys.includes('badKey'), true);
    assert.equal(impCfg.rejectedKeys.includes('themeId'), true);
    assert.equal(liveCfg.palette, 'warm');
    assert.equal(liveCfg.accentTone, 'iris');
    const ovRes = await call('module-overhead', {});
    assert.equal(ovRes.ok, true);
    assert.deepEqual(ovRes.coreModules, ['appearance', 'workspace', 'system']);
    assert.deepEqual(ovRes.optionalModules, ['wallpaper', 'mascot', 'ai']);
    assert.equal(ovRes.modules.length, 6);
    assert.ok(ovRes.modules.every((m) => Array.isArray(m.channels) && m.channels.length > 0 && Array.isArray(m.hostDependencies)));
    const unk = await call('non-existent-action', {});
    assert.equal(unk.ok, false);
    assert.match(unk.error, /Unknown prism dock action/i);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Dock binding isolates frames, caps payloads, and resolves trusted requests', async () => {
  const dispLines = fs.readFileSync(path.join(ROOT, 'src', 'daemon', 'rpc-dispatcher.mjs'), 'utf8').split(/\r?\n/).length;
  assert.ok(dispLines <= 800);
  const dockRpcLines = fs.readFileSync(path.join(ROOT, 'src', 'daemon', 'prism-dock-rpc.mjs'), 'utf8').split(/\r?\n/).length;
  assert.ok(dockRpcLines <= 440);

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
    assert.equal(evals.length, 0);
    const huge = JSON.stringify({ id: 3, action: 'snapshot-list', pad: 'x'.repeat(PRISM_DOCK_MAX_PAYLOAD_BYTES + 32) });
    const hugeRes = await dispatcher.handleBindingCall(entry, {
      name: PRISM_DOCK_BINDING,
      payload: huge,
      executionContextId: 10,
    });
    assert.equal(hugeRes, undefined);
    assert.equal(evals.length, 0);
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
    const noop = await handlePrismDockBinding(dispatcher, entry, '{}', 10, {});
    assert.equal(noop, undefined);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('DLC RPC uses official metadata', async () => {
  const tmpDir = makeTempDir('ag-prism-p01-rpc-');
  try {
    const officialZip = themeZip({ id: 'official-pack', kind: 'theme', name: 'Official', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only' }, ':root{--official:1}\n');
    const evilZip = themeZip({ id: 'official-pack', kind: 'theme', name: 'Evil', version: '9.9.9', minPrismVersion: '1.0.0', license: 'GPL-3.0-only' }, ':root{--evil:1}\n');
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
    assert.equal(res.ok, true, res.error);
    assert.equal(fetchedUrls[0], DLC_MANIFEST_URL);
    assert.equal(fetchedUrls.includes(evilUrl), false);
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

test('DLC CDN policy permits redirects from official sources', async () => {
  const cdnUrls = [
    'https://objects.githubusercontent.com/github-production-release-asset-1/pack.zip',
    'https://release-assets.githubusercontent.com/github-production-release-asset-2/pack.zip',
    'https://github-releases.githubusercontent.com/12345/pack.zip',
  ];
  for (const url of cdnUrls) {
    assert.equal(isTrustedDlcUrl(url), false);
    assert.equal(isTrustedDlcUrl(url, { allowRedirectCdn: false }), false);
    assert.equal(isTrustedDlcUrl(url, { allowRedirectCdn: true }), true);
  }
  assert.equal(isTrustedDlcUrl('https://objects.githubusercontent.com/', { allowRedirectCdn: true }), false);
  assert.equal(isTrustedDlcUrl('https://rmvdesi.github.io/obsidian-prism/dlc/pack.zip'), true);
  assert.equal(isTrustedDlcUrl('https://github.com/RMvdesi/obsidian-prism/releases/download/v1.1.0/pack.zip'), true);

  const tmpDir = makeTempDir('ag-prism-p01-cdn-');
  try {
    const zipBuf = themeZip({ id: 'redir-pack', kind: 'theme', name: 'Redir', version: '1.0.0', minPrismVersion: '1.0.9', license: 'GPL-3.0-only' }, ':root{}\n');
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
    assert.equal(viaRedir.ok, true, viaRedir.error);
    assert.equal(viaRedir.id, 'redir-pack');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Inline diff protects personal assets', () => {
  const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'sidecars', 'daemon', 'sensitive-path-rules.json'), 'utf8'));
  const subpathRe = new RegExp(rules.subpathPattern);
  const basenameSet = new Set(rules.basenames);
  assert.equal(basenameSet.size, rules.basenames.length);
  assert.equal(basenameSet.has('module-memory.json'), true);
  assert.equal(basenameSet.has('project-partitions.json'), true);

  const win = 'C:/Users/Administrator/.gemini/config/plugins/';
  const linux = '/home/alice/.gemini/config/plugins/';
  const blockedPluginPaths = [
    win + 'obsidian-prism/backups/snapshots/snap-001.json', linux + 'obsidian-prism/backups/snapshots/2026-01.json',
    win + 'obsidian-prism/module-memory.json', linux + 'other-plugin/module-memory.json.',
    win + 'obsidian-prism/dlc/neon-pack/manifest.json', linux + 'obsidian-prism/dlc/pack-a/theme.css',
    win + 'obsidian-prism/wallpapers/bg.webp', linux + 'obsidian-prism/wallpapers/custom/hero.png',
    win + 'obsidian-prism/project-partitions.json', linux + 'obsidian-prism/project-partitions.json ',
  ].map((p) => p.startsWith(win) ? p.replaceAll('/', '\\') : p);
  for (const p of blockedPluginPaths) {
    assert.equal(isSensitiveInlineDiffPath(p), true);
    const normLower = p.replace(/\\/g, '/').toLowerCase().replace(/[. ]+$/, '');
    assert.equal(subpathRe.test(normLower), true);
    if (process.platform === 'win32' ? /^[A-Za-z]:\\/.test(p) : p.startsWith('/')) {
      const r = resolveInlineDiffCandidatePath(p);
      assert.equal(r.ok, false);
      assert.equal(r.error, 'blocked_sensitive');
    }
  }

  assert.equal(isSensitiveInlineDiffPath((win + 'obsidian-prism/ui-runtime.js').replaceAll('/', '\\')), false);
  assert.equal(isSensitiveInlineDiffPath(linux + 'obsidian-prism/src/daemon/dlc-manager-service.mjs'), false);
  for (const prefix of ['.gemini. /config/plugins/', '.gemini/config. /plugins/', '.gemini/config/plugins. /']) {
    for (const suffix of ['dlc/foo.json', 'ui-runtime.js']) {
      const p = ('C:/Users/Administrator/' + prefix + 'obsidian-prism/' + suffix).replaceAll('/', '\\');
      assert.equal(isSensitiveInlineDiffPath(p), true, p);
    }
  }
  for (const p of ['/home/alice/.gemini. /config/plugins/obsidian-prism/dlc/foo.json', '/etc. /shadow',
    'C:/Windows. /System32/config/sam', 'C:/Users/Administrator/.ssh. /custom_file']) {
    assert.equal(isSensitiveInlineDiffPath(p.startsWith('C:') ? p.replaceAll('/', '\\') : p), true, p);
  }
});

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16, 0x33)]);

test('Wallpaper thumbnail auth and runtime mounting', async () => {
  const tmpDir = makeTempDir('ag-prism-s4-wp-');
  const wpRoot = path.join(tmpDir, '431960'), itemDir = path.join(wpRoot, '556677');
  fs.mkdirSync(itemDir, { recursive: true });
  const pngBuf = PNG;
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

function tempDir(t) {
  const dir = makeTempDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('Dock lifecycle wakes an installed DLC, restores a module, and persists width', async (t) => {
  const baseDir = tempDir(t);
  const pack = { id: 'periodic-keyboard-3d', installed: true, kind: 'engine', sizeBytes: 21 };
  const ctx = { baseDir, dlcManagerService: { discoverDlcPacks: () => ({ installed: [pack] }) } };
  const call = (action, payload) => executePrismDockAction(action, payload, ctx);
  const picker = async () => (await call('modules-catalog')).modules.find(({ id }) => id === 'periodicModelPicker');
  const catalog = await call('modules-catalog');
  assert.deepEqual(catalog.modules.map(({ id }) => id), ['wallpaper', 'mascot', 'ai', 'periodicModelPicker', 'effortSlider', 'telemetry', 'sidebarStudio', 'projectPartitions', 'omniViewer']);
  const initial = await picker();
  assert.equal(initial.group, 'embedded');
  assert.equal(initial.attachedDlcs[0].installed, true);
  fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ periodicModelPicker: 'off' }));
  const directlyDisabled = await picker();
  assert.equal(directlyDisabled.impactLevel, 'medium');
  assert.equal(directlyDisabled.suspendedLabelKey, 'searchDisabledModule');
  assert.equal(Object.hasOwn(directlyDisabled, 'runtimeBytesLabel'), false);
  assert.equal(directlyDisabled.attachedDlcs[0].sleeping, true);
  assert.equal(directlyDisabled.attachedDlcs[0].enabled, false);
  fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ periodicModelPicker: 'keyboard3d' }));
  const disabled = await call('module-disable', { id: initial.id });
  assert.equal((await picker()).suspendedLabelKey, 'searchDisabledModule');
  assert.equal((await picker()).attachedDlcs[0].sleeping, true);
  const wake = await call('dlc-set-enabled', { id: pack.id, enabled: true });
  assert.equal(wake.autoEnabledParent, initial.id);
  assert.equal(wake.config.periodicModelPicker, 'keyboard3d');
  assert.equal((await picker()).attachedDlcs[0].enabled, true);
  const second = await call('module-disable', { id: initial.id });
  assert.equal((await call('module-undo', { undoToken: second.undoToken })).config.periodicModelPicker, 'keyboard3d');
  assert.equal((await call('module-undo', { undoToken: disabled.undoToken })).ok, false);
  assert.equal((await call('dock-set-width', { widthPx: 600 })).dockWidthPx, 560);
  assert.equal((await call('get-state')).config.features.dockWidthPx, 560);
  const aiDisabled = await call('module-disable', { id: 'ai' });
  assert.equal(aiDisabled.config.features.ai, false);
  const aiRestored = await call('module-undo', { undoToken: aiDisabled.undoToken });
  assert.equal(aiRestored.config.features.ai, true);
});

test('Dock leaves module state and keys intact when key cleanup fails', async (t) => {
  const baseDir = tempDir(t);
  const original = {
    'config.json': { thoughtTranslate: 'llm' },
    'backups/snapshots/module-memory.json': { version: 1, modules: { mascot: {} } },
    'obsidian-prism-suggester.json': { enabled: true },
    'llm-profiles.json': { profiles: [{ id: 'test', apiKey: 'fixture-key' }] },
    'obsidian-prism-thought.json': { apiKey: 'legacy-fixture-key' },
  };
  for (const [rel, value] of Object.entries(original)) {
    const file = path.join(baseDir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value));
  }
  for (const fail of [() => ({ ok: false }), () => { throw new Error('key store failed'); }]) {
    const res = await executePrismDockAction('module-disable', { id: 'ai', clearApiKeys: true }, {
      baseDir, llmProfilesService: { clearAllApiKeys: fail },
    });
    assert.equal(res.ok, false);
    for (const [rel, value] of Object.entries(original)) {
      assert.equal(fs.readFileSync(path.join(baseDir, rel), 'utf8'), JSON.stringify(value), rel);
    }
  }
});

test('Dock reports the files and bytes in module cache targets', async (t) => {
  const baseDir = tempDir(t);
  const external = tempDir(t);
  const cache = path.join(baseDir, '.cache', 'ai');
  fs.mkdirSync(path.join(cache, 'nested'), { recursive: true });
  fs.writeFileSync(path.join(cache, 'nested', 'cache.json'), '1234567');
  fs.writeFileSync(path.join(baseDir, 'obsidian-prism-thought-cache.json'), '1234');
  fs.writeFileSync(path.join(external, 'untouched'), 'outside cache');
  fs.symlinkSync(external, path.join(cache, 'external'), 'junction');
  const call = (action, payload) => executePrismDockAction(action, payload, { baseDir });
  const catalogStats = async () => (await call('modules-catalog')).modules.find(({ id }) => id === 'ai');
  assert.equal((await catalogStats()).cacheSizeBytes, 11);
  assert.equal((await catalogStats()).cacheFiles, 2);
  const disabled = await call('module-disable', { id: 'ai', clearCache: true });
  assert.equal(disabled.ok, true);
  assert.equal(disabled.cacheSizeBytes, 11);
  assert.equal(disabled.cacheFiles, 2);
  assert.equal((await catalogStats()).cacheFiles, 0);
  assert.equal(fs.readFileSync(path.join(external, 'untouched'), 'utf8'), 'outside cache');
});

test('Dock pulls normalized models, rebinds by last use, and undoes AI fallback', async (t) => {
  const baseDir = tempDir(t);
  const file = path.join(baseDir, 'config.json');
  fs.writeFileSync(file, JSON.stringify({ thoughtTranslate: 'ai' }));
  const key = 'key-for-model-list-only';
  const service = createLlmProfilesService({ configDir: baseDir, dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
    fetchImpl: async (url, init) => {
      assert.equal(String(url), 'https://api.example.com/v1/models');
      assert.equal(init.headers.Authorization, 'Bearer ' + key);
      return { ok: true, status: 200, text: async () => '{"data":[{"id":"b"},{"id":"a"},{"id":"b"}]}' };
    },
  });
  const call = (action, payload) => executePrismDockAction(action, payload, { baseDir, llmProfilesService: service });
  for (const id of ['first', 'backup', 'latest']) {
    const saved = await call('llm-validate-and-save', { skipProbe: true, profile: { id, name: ' Test ', baseUrl: ' api.example.com/v1 ', apiKey: key + '\u200b ', model: ' a ' } });
    assert.equal(saved.profile.name, 'Test');
    assert.equal(JSON.stringify(saved).includes(key), false);
  }
  const draft = { profileId: 'first', apiKey: '****' };
  assert.deepEqual((await call('llm-fetch-models', draft)).models, ['a', 'b']);
  await call('llm-save-bindings', { suggester: { enabled: true, profileId: 'backup' } });
  await call('llm-save-bindings', { thought: { mode: 'llm', profileId: 'first' }, suggester: { enabled: true, profileId: 'first' } });
  const deleted = await call('llm-delete-profile', { id: 'first' });
  assert.equal(deleted.fallbackSummary.rebound.thought, 'backup');
  await call('llm-disable-profile', { id: 'latest' });
  const disabled = await call('llm-disable-profile', { id: 'backup' });
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).thoughtTranslate, 'machine');
  assert.equal(disabled.bindings.suggester.status, 'PAUSED_NEEDS_PROFILE');
  const restored = await call('llm-undo-delete', { undoToken: disabled.undoToken });
  assert.equal(restored.bindings.thought.profileId, 'backup');
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).thoughtTranslate, 'ai');
});

test('Wallpaper persists single-slot optics, preWallpaperTheme, resets optics cleanly, and restores recent media', async (t) => {
  const baseDir = tempDir(t);
  const mediaPath = path.join(baseDir, 'photo.png');
  fs.writeFileSync(mediaPath, PNG);
  const opts = { configPath: path.join(baseDir, 'wallpaper.json') };
  const svc = createWallpaperService(opts);
  t.after(() => svc.dispose());
  const initial = (await svc.handleRpc('get-state', { slotKey: 'light' })).config;
  assert.equal(initial.activeSlotKey, 'dark');
  const saved = await svc.handleRpc('save-config', { enabled: true, preWallpaperTheme: 'light', mediaPath, opacity: 0.48, blurPx: 9 });
  assert.equal(saved.config.slots.dark.exposure, 0.48);
  assert.equal(saved.config.preWallpaperTheme, 'light');
  const reopened = createWallpaperService(opts);
  t.after(() => reopened.dispose());
  const implicit = await reopened.handleRpc('get-state', { hostTheme: 'light' });
  assert.equal(implicit.config.activeSlotKey, 'dark');
  assert.equal(implicit.config.effectiveSlotKey, 'dark');
  assert.equal(implicit.config.preWallpaperTheme, 'light');
  assert.equal(implicit.config.blurPx, 9);
  const reset = await reopened.handleRpc('reset-optics-field', { field: 'wp.opacity' });
  assert.equal(reset.config.opacity, initial.opacity);
  assert.equal(reset.config.blurPx, 9);
  const id = saved.config.library.recent[0].id;
  const removed = await reopened.handleRpc('remove-recent', { id });
  assert.equal(removed.recent.length, 0);
  assert.equal((await reopened.handleRpc('restore-recent', removed)).recent[0].id, id);
});

test('Dock localizes three-part failures and snapshots preferences without reading personal assets', async (t) => {
  const baseDir = tempDir(t);
  const assets = ['llm-profiles.json', 'obsidian-prism-wallpaper.json', 'backups/snapshots/module-memory.json', 'sidecar_data/obsidian-prism/dlc/pack/manifest.json'];
  for (const asset of assets) {
    fs.mkdirSync(path.dirname(path.join(baseDir, asset)), { recursive: true });
    fs.writeFileSync(path.join(baseDir, asset), 'personal asset');
  }
  const ctx = { baseDir, readConfig: () => ({ palette: 'warm', apiKey: 'protected-secret' }) };
  for (const locale of CANONICAL_9_LOCALES) {
    const human = formatDockHumanError('unknown_error', { status: 401 }, locale);
    assert.equal(human.actionId, 'review-key');
    assert.equal(human.message, [human.what, human.why, human.action].join(' '));
    if (NON_CJK_LOCALES.includes(locale)) assert.equal(CJK_RE.test(human.message), false);
    const result = await executePrismDockAction('host-bridge-open-settings', { locale }, {
      ...ctx, evaluateInHost: () => { throw new TypeError('private exception'); },
    });
    assert.deepEqual(result.humanError, formatDockHumanError('host_bridge_unavailable', {}, locale));
    assert.equal(JSON.stringify(result).includes('private exception'), false);
  }
  const result = await executePrismDockAction('config-reset', {}, ctx);
  assert.equal(result.config.palette, 'obsidian');
  assert.equal(fs.readFileSync(path.join(baseDir, 'backups', 'snapshots', result.snapshotId + '.json'), 'utf8').includes('protected-secret'), false);
  for (const asset of assets) assert.equal(fs.readFileSync(path.join(baseDir, asset), 'utf8'), 'personal asset');
});

test('3D DLC in 2D standard mode reports sleeping=false & reinstall clears stale module-memory DLC flags', async (t) => {
  const baseDir = tempDir(t);
  const snapshotsDir = path.join(baseDir, 'backups', 'snapshots');
  fs.mkdirSync(snapshotsDir, { recursive: true });
  const memPath = path.join(snapshotsDir, 'module-memory.json');
  fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ periodicModelPicker: 'standard' }));
  fs.writeFileSync(memPath, JSON.stringify({
    version: 1,
    modules: {},
    disabledDlcs: { 'periodic-keyboard-3d': true },
    sleepingDlcs: { 'periodic-keyboard-3d': { parentModule: 'periodicModelPicker', sleepingAt: '2026-01-01T00:00:00.000Z' } },
  }));

  const pack = { id: 'periodic-keyboard-3d', installed: true, kind: 'ui-addon', sizeBytes: 481373 };
  const ctx = {
    baseDir,
    dlcManagerService: {
      discoverDlcPacks: () => ({ installed: [pack] }),
      installRemotePack: async () => ({ ok: true, id: 'periodic-keyboard-3d' }),
      importOfflineZip: () => ({ ok: true, id: 'periodic-keyboard-3d' }),
    },
  };

  // Reinstall via dlc-install clears stale disabledDlcs and sleepingDlcs when parent module is active
  const installRes = await executePrismDockAction('dlc-install', { id: 'periodic-keyboard-3d' }, ctx);
  assert.equal(installRes.ok, true);
  const memAfterInstall = JSON.parse(fs.readFileSync(memPath, 'utf8'));
  assert.equal(Object.hasOwn(memAfterInstall.disabledDlcs || {}, 'periodic-keyboard-3d'), false);
  assert.equal(Object.hasOwn(memAfterInstall.sleepingDlcs || {}, 'periodic-keyboard-3d'), false);

  // In 2D standard mode: installed=true, sleeping=false, disabled=false, enabled=false
  const cat2d = await executePrismDockAction('modules-catalog', {}, ctx);
  const p3d2d = cat2d.modules.find((m) => m.id === 'periodicModelPicker').attachedDlcs[0];
  assert.equal(p3d2d.installed, true);
  assert.equal(p3d2d.sleeping, false);
  assert.equal(p3d2d.disabled, false);
  assert.equal(p3d2d.enabled, false);

  // Re-dirty stale disabledDlcs and verify dlc-import-zip also clears it
  fs.writeFileSync(memPath, JSON.stringify({ version: 1, modules: {}, disabledDlcs: { 'periodic-keyboard-3d': true }, sleepingDlcs: {} }));
  const importRes = await executePrismDockAction('dlc-import-zip', { zipPath: 'fake.zip' }, ctx);
  assert.equal(importRes.ok, true);
  const memAfterImport = JSON.parse(fs.readFileSync(memPath, 'utf8'));
  assert.equal(Object.hasOwn(memAfterImport.disabledDlcs || {}, 'periodic-keyboard-3d'), false);
});

test('Corrupted periodic-keyboard-3d is blocked from enabling and dlc-import-zip strips untrusted trust overrides', async (t) => {
  const baseDir = tempDir(t);
  const dlcDir = path.join(baseDir, 'dlc');
  const outDir = path.join(baseDir, 'out');
  fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ periodicModelPicker: 'standard' }));

  // 1) Install genuine 3D DLC then corrupt one file on disk
  const built = buildPeriodic3dZip({ rootDir: ROOT, outDir });
  const ctx = { baseDir, configDir: baseDir, dlcDir, dlcOpts: { baseDir, dlcDir } };
  const impOk = await executePrismDockAction('dlc-import-zip', { zipPath: built.zipPath }, ctx);
  assert.equal(impOk.ok, true, impOk.error);
  fs.appendFileSync(path.join(dlcDir, 'periodic-keyboard-3d', 'keyboard-3d-gl.js'), '\n// corrupted');

  const cat = await executePrismDockAction('modules-catalog', {}, ctx);
  const dlcEntry = cat.modules.find((m) => m.id === 'periodicModelPicker').attachedDlcs[0];
  assert.equal(dlcEntry.installed, true);
  assert.equal(dlcEntry.verified, false);
  assert.equal(dlcEntry.corrupted, true);
  assert.equal(dlcEntry.enabled, false);

  const st = await executePrismDockAction('dlc-state', { showDownloadableContent: false }, ctx);
  const stPack = st.packs.find((p) => p.id === 'periodic-keyboard-3d');
  assert.equal(stPack.verified, false);
  assert.equal(stPack.corrupted, true);
  assert.equal(stPack.enabled, false);

  // Enabling corrupted 3D DLC must fail closed with DLC_CORRUPTED / dlc_integrity_failed
  const enCorrupt = await executePrismDockAction('dlc-set-enabled', { id: 'periodic-keyboard-3d', enabled: true }, ctx);
  assert.equal(enCorrupt.ok, false);
  assert.equal(enCorrupt.code, 'DLC_CORRUPTED');
  assert.equal(enCorrupt.humanError?.code, 'dlc_integrity_failed');
  assert.equal(JSON.parse(fs.readFileSync(path.join(baseDir, 'config.json'), 'utf8')).periodicModelPicker, 'standard');

  // 2) Spoofed periodic-keyboard-3d ZIP cannot bypass via payload or ctx.dlcOpts flags on dlc-import-zip
  const unRes = await executePrismDockAction('dlc-uninstall', { packId: 'periodic-keyboard-3d' }, ctx);
  assert.equal(unRes.ok, true);
  const fakeCode = Buffer.from('const forged = true;');
  const fakeHash = crypto.createHash('sha256').update(fakeCode).digest('hex');
  const fakeNames = ['audio-fx.js', 'bento-ui.js', 'keyboard-3d-gl.js', 'oled-cyber-screen.js', 'pbr-grain-assets.js', 'periodic-picker.js'];
  const fakeManifest = {
    id: 'periodic-keyboard-3d',
    kind: 'ui-addon',
    parentModule: 'periodicModelPicker',
    name: 'Forged 3D',
    version: '1.0.0',
    compat: { minPrismVersion: '1.0.9' },
    license: 'GPL-3.0-only',
    integrity: { algorithm: 'sha256', files: Object.fromEntries(fakeNames.map((n) => [n, fakeHash])) },
  };
  const fakeZipBuf = buildZip([
    { name: 'dlc.manifest.json', data: JSON.stringify(fakeManifest) },
    ...fakeNames.map((n) => ({ name: n, data: fakeCode })),
  ]);
  const fakeZipPath = path.join(baseDir, 'forged-3d.zip');
  fs.writeFileSync(fakeZipPath, fakeZipBuf);
  const forgedTrusted = { 'periodic-keyboard-3d': { files: Object.fromEntries(fakeNames.map((n) => [n, [fakeHash]])) } };
  const rpcBypassAttempt = await executePrismDockAction('dlc-import-zip', {
    zipPath: fakeZipPath,
    remoteCatalogVerified: true,
    trustedUiReleases: forgedTrusted,
  }, {
    baseDir,
    configDir: baseDir,
    dlcDir,
    dlcOpts: { baseDir, dlcDir, remoteCatalogVerified: true, trustedUiReleases: forgedTrusted },
  });
  assert.equal(rpcBypassAttempt.ok, false);
  assert.equal(rpcBypassAttempt.code, 'dlc_untrusted_ui_addon');
  assert.equal(fs.existsSync(path.join(dlcDir, 'periodic-keyboard-3d')), false);
});

test('Phase 2 DLC lifecycle: wallpaper-scene-engine dynamically sleeps when wallpaper disabled, and dlc-set-enabled generalizes across DLC_PARADIGM_REGISTRY', async (t) => {
  const baseDir = tempDir(t);
  fs.writeFileSync(path.join(baseDir, 'config.json'), JSON.stringify({ hiddenDockTabs: 'wallpaper', themeId: 'classic' }));
  const packs = [
    { id: 'wallpaper-scene-engine', installed: true, kind: 'engine-dlc', parentModule: 'wallpaper', sizeBytes: 1024 },
    { id: 'sakura-theme', installed: true, kind: 'theme', parentModule: 'appearance', sizeBytes: 512 },
    { id: 'custom-ui-widget', installed: true, kind: 'ui-addon', parentModule: 'periodicModelPicker', sizeBytes: 256 },
    { id: 'rogue-pack', installed: true, kind: 'unsupported-kind', sizeBytes: 128 },
  ];
  const ctx = { baseDir, dlcManagerService: { discoverDlcPacks: () => ({ installed: packs }) } };
  const call = (action, payload) => executePrismDockAction(action, payload, ctx);

  // 1) wallpaper-scene-engine dynamically derives sleeping=true when parent wallpaper is disabled
  const cat = await call('modules-catalog', {});
  const wpMod = cat.modules.find((m) => m.id === 'wallpaper');
  assert.equal(wpMod.enabled, false);
  assert.equal(wpMod.attachedDlcs[0].id, 'wallpaper-scene-engine');
  assert.equal(wpMod.attachedDlcs[0].sleeping, true, 'wallpaper-scene-engine must dynamically derive sleeping=true when parent wallpaper is disabled');
  assert.equal(wpMod.attachedDlcs[0].enabled, false);

  // Waking wallpaper-scene-engine auto-enables parent wallpaper module
  const wakeWp = await call('dlc-set-enabled', { id: 'wallpaper-scene-engine', enabled: true });
  assert.equal(wakeWp.ok, true);
  assert.equal(wakeWp.autoEnabledParent, 'wallpaper');
  assert.equal(wakeWp.sleeping, false);

  // 2) Registered theme DLC supports dlc-set-enabled (sets themeId on enable, reverts to classic on disable)
  const enTheme = await call('dlc-set-enabled', { id: 'sakura-theme', enabled: true });
  assert.equal(enTheme.ok, true);
  assert.equal(enTheme.enabled, true);
  assert.equal(enTheme.config.themeId, 'sakura-theme');

  const disTheme = await call('dlc-set-enabled', { id: 'sakura-theme', enabled: false });
  assert.equal(disTheme.ok, true);
  assert.equal(disTheme.enabled, false);
  assert.equal(disTheme.disabled, true);
  assert.equal(disTheme.config.themeId, 'classic');

  // 3) Registered custom ui-addon supports dlc-set-enabled
  const disAddon = await call('dlc-set-enabled', { id: 'custom-ui-widget', enabled: false });
  assert.equal(disAddon.ok, true);
  assert.equal(disAddon.disabled, true);
  const enAddon = await call('dlc-set-enabled', { id: 'custom-ui-widget', enabled: true });
  assert.equal(enAddon.ok, true);
  assert.equal(enAddon.enabled, true);

  // 4) Unregistered paradigm kind is still rejected
  const badKind = await call('dlc-set-enabled', { id: 'rogue-pack', enabled: true });
  assert.equal(badKind.ok, false);
});
