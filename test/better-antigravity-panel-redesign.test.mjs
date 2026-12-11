import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { createSettingsMiniDom } from './helpers/mini-dom.mjs';
import { detectLocalProxies, probeProxyConnectivity } from '../src/daemon/network-proxy-probe.mjs';
import { handleCustomCssApplyPreset } from '../src/daemon/custom-css-loader.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);

function loadRedesignedDock(extraSetup) {
  const { doc } = createSettingsMiniDom();
  const winLs = new Map();
  const win = {
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', language: 'zh-CN' },
    addEventListener(t, fn) { if (!winLs.has(t)) winLs.set(t, []); winLs.get(t).push(fn); },
    removeEventListener(t, fn) { const a = winLs.get(t); if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } },
  };
  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    if (!el.attachShadow) {
      el.attachShadow = () => {
        const sr = origCreate('shadow-root');
        el.shadowRoot = sr;
        return sr;
      };
    }
    const origSetProp = el.style.setProperty?.bind(el.style);
    const origRemProp = el.style.removeProperty?.bind(el.style);
    el.style.setProperty = (k, v) => { el.style[k] = String(v); origSetProp?.(k, v); };
    el.style.removeProperty = (k) => { delete el.style[k]; origRemProp?.(k); };
    el.style.getPropertyValue = (k) => el.style[k] || '';
    if (!el.contains) {
      el.contains = (node) => { for (let c = node; c; c = c.parentNode) if (c === el) return true; return false; };
    }
    if (!el.click) {
      el.click = () => el.dispatchEvent?.({ type: 'click', target: el, preventDefault() {}, stopPropagation() {} });
    }
    return el;
  };
  doc.createElementNS = (_ns, tag) => doc.createElement(tag);
  const docLs = new Map();
  doc.addEventListener = (t, fn) => { if (!docLs.has(t)) docLs.set(t, []); docLs.get(t).push(fn); };
  doc.removeEventListener = (t, fn) => { const a = docLs.get(t); if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } };
  doc.dispatchEvent = (ev) => { for (const fn of [...(docLs.get(ev.type) || [])]) fn(ev); };

  const titlebar = doc.createElement('div');
  titlebar.setAttribute('data-testid', 'pane-titlebar-toolbar');
  doc.body.appendChild(titlebar);

  const sidebar = doc.createElement('div');
  sidebar.setAttribute('data-testid', 'conversation-list-sidebar');
  sidebar.getBoundingClientRect = () => ({ left: 0, top: 0, right: 260, bottom: 800, width: 260, height: 800 });
  const convItem = doc.createElement('button');
  convItem.setAttribute('data-testid', 'conv-item-1');
  sidebar.appendChild(convItem);
  doc.body.appendChild(sidebar);

  if (typeof extraSetup === 'function') extraSetup({ doc, win, titlebar, sidebar, convItem });

  const sandbox = {
    window: win,
    document: doc,
    globalThis: win,
    console,
    setTimeout,
    clearTimeout,
    Promise,
    Object,
    Array,
    Map,
    Set,
    WeakMap,
    Number,
    String,
    Boolean,
    Math,
    JSON,
    RegExp,
    Error,
    URL,
    Blob,
  };
  sandbox.self = win;
  win.document = doc;
  win.window = win;
  win.innerWidth = 1280;
  win.innerHeight = 800;
  win.requestAnimationFrame = (fn) => { fn(); return 1; };
  win.cancelAnimationFrame = () => {};

  const ctx = vm.createContext(sandbox);
  const files = [
    'vendor/prism-dock/dock-i18n-cjk.js',
    'vendor/prism-dock/dock-i18n-latin.js',
    'vendor/prism-dock/dock-i18n-v2-cjk.js',
    'vendor/prism-dock/dock-i18n-v2-latin.js',
    'vendor/prism-dock/dock-bridges.js',
    'vendor/prism-dock/dock-store.js',
    'vendor/prism-dock/dock-ui-kit.js',
    'vendor/prism-dock/dock-tab-appearance.js',
    'vendor/prism-dock/dock-tab-workspace.js',
    'vendor/prism-dock/dock-tab-system-modules.js',
    'vendor/prism-dock/dock-tab-system-about.js',
    'vendor/prism-dock/dock-tab-system.js',
    'vendor/prism-dock/dock-host-trigger.js',
    'vendor/prism-dock/dock-shell.js',
  ];
  for (const rel of files) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, ctx, { filename: rel });
  }
  return { dock: win.__agPrismDock, doc, win, titlebar, sidebar, convItem };
}

test('CSS redesign files stay pure ASCII, zero :has(), zero universal selector, and define dual-mode & pill tokens', () => {
  const files = [
    'vendor/prism-dock/dock-tokens.css',
    'vendor/prism-dock/dock-layout.css',
    'vendor/prism-dock/dock-components.css',
  ];
  for (const rel of files) {
    const css = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal(/[^\x00-\x7F]/.test(css), false, `${rel} must be pure ASCII`);
    assert.equal(stripped.includes(':has('), false, `${rel} must not use :has()`);
    assert.equal(/(?:^|[\s,{>])\*[\s,{:.]/.test(stripped), false, `${rel} must not use universal * selector`);
  }
  const layoutCss = fs.readFileSync(path.join(ROOT, 'vendor/prism-dock/dock-layout.css'), 'utf8');
  assert.ok(layoutCss.includes(':host([data-dock-layout="page"])'), 'page mode layout rules present');
  assert.ok(layoutCss.includes('.rail-top-group[data-tab-indicator="1"]::before'), 'sliding pill tab indicator present');
  assert.ok(layoutCss.includes('.dock-brand-badge'), 'brand badge styling present');
});

test('Unified top-right Bento-Spark trigger opens Floating Studio panel with zero left sidebar entry and supports Drawer <-> Wide Page', () => {
  const { dock, doc, titlebar, sidebar, convItem } = loadRedesignedDock();
  assert.ok(dock, 'dock mounted');

  // Zero left sidebar entry
  assert.equal(sidebar.querySelector('[data-testid="ag-prism-sidebar-entry"]'), null, 'no left sidebar entry');

  // Unified top-right trigger with new Bento-Spark icon (4 SVG paths, not old triangle prism)
  const trigger = titlebar.querySelector('[data-testid="ag-prism-dock-trigger"]');
  assert.ok(trigger, 'top-right unified trigger mounted');
  const paths = trigger.querySelectorAll('path');
  assert.equal(paths.length, 4, 'new Bento-Spark icon has 4 distinct paths');
  assert.equal(paths[0].getAttribute('d').includes('M12 4.2L3.2 19.8'), false, 'old triangle prism path replaced');

  // Clicking top-right trigger opens floating drawer
  trigger.click();
  assert.equal(dock.getState().open, true);
  assert.equal(dock.getState().viewMode, 'drawer');
  assert.equal(dock.getState().layout, 'overlay');

  const host = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  assert.equal(host.getAttribute('data-dock-layout'), 'overlay');

  // Clicking expand-page toggle switches seamlessly to Wide Page mode
  const expandBtn = host.shadowRoot.querySelector('[data-dock-action="expand-page"]');
  assert.ok(expandBtn, 'expand/drawer header button exists');
  expandBtn.click();
  assert.equal(dock.getState().open, true);
  assert.equal(dock.getState().viewMode, 'page');
  assert.equal(dock.getState().layout, 'page');
  assert.equal(host.getAttribute('data-dock-layout'), 'page');
  assert.equal(host.style.getPropertyValue('--dock-sidebar-inset'), '260px');

  // Clicking a sidebar conversation auto-closes Wide Page
  doc.dispatchEvent({ type: 'click', target: convItem, composedPath: () => [convItem, sidebar, doc.body] });
  assert.equal(dock.getState().open, false);

  dock.destroy();
  assert.equal(titlebar.querySelector('[data-testid="ag-prism-dock-trigger"]'), null, 'trigger cleaned up on destroy');
});

test('Workspace defaults to Better Antigravity sidebar subtab and System defaults to General subtab', () => {
  const { dock, doc } = loadRedesignedDock();
  dock.open({ tab: 'workspace' });
  const host = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  assert.equal(dock.getState().activeSubtab, 'sidebar');
  assert.ok(host.shadowRoot.querySelector('[data-dock-section="better-antigravity"]'), 'Better Antigravity workbench card visible by default');

  dock.switchTab('system');
  assert.equal(dock.getState().activeSubtab, 'general');
  assert.ok(host.shadowRoot.querySelector('[data-dock-section="language"]'), 'System general settings visible by default');

  dock.destroy();
});

test('Ch20 prismDock bundle builds cleanly within budget after redesign', () => {
  const { createPrismDockChannelBuilders } = require('../src/channels/builders-prism-dock.cjs');
  const { buildPrismDockExpression } = createPrismDockChannelBuilders({ rootDir: ROOT });
  const expr = buildPrismDockExpression({ language: 'zh-CN' });
  assert.equal(typeof expr, 'string');
  const bytes = Buffer.byteLength(expr, 'utf8');
  assert.ok(bytes > 20000 && bytes < 294912, `prismDock bundle ${bytes} B must be within 294912 B budget`);
});

test('Phase 2 UI controls render CSS theme presets, proxy detect/test, and workbench active badge', () => {
  const { dock, doc } = loadRedesignedDock();
  const host = doc.querySelector('[data-testid="ag-prism-dock-host"]');

  dock.open({ tab: 'appearance' });
  assert.ok(host.shadowRoot.querySelector('[data-testid="prism-css-preset-warm-paper"]'), 'Warm Paper preset button rendered');
  assert.ok(host.shadowRoot.querySelector('[data-testid="prism-css-preset-morandi"]'), 'Morandi preset button rendered');
  assert.ok(host.shadowRoot.querySelector('[data-testid="prism-css-preset-clear"]'), 'Clear CSS preset button rendered');

  dock.switchTab('workspace');
  const badge = host.shadowRoot.querySelector('[data-testid="prism-ba-active-badge"]');
  assert.ok(badge && /4\/4/.test(badge.textContent), 'Better Antigravity active count badge rendered');

  dock.switchTab('system');
  assert.ok(host.shadowRoot.querySelector('[data-testid="prism-proxy-detect"]'), 'Proxy Auto-Detect button rendered');
  assert.ok(host.shadowRoot.querySelector('[data-testid="prism-proxy-test"]'), 'Proxy Test button rendered');

  dock.destroy();
});

test('Phase 2 backend: detectLocalProxies and probeProxyConnectivity work against local TCP listener', async () => {
  const srv = net.createServer((s) => s.end());
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const { port } = srv.address();
  try {
    const det = await detectLocalProxies({ env: {}, ports: [port], timeoutMs: 500 });
    assert.equal(det.ok, true);
    assert.equal(det.best?.port, port);
    assert.equal(det.best?.url, `http://127.0.0.1:${port}`);

    const okProbe = await probeProxyConnectivity(`http://127.0.0.1:${port}`, { timeoutMs: 800 });
    assert.equal(okProbe.ok, true);
    assert.equal(okProbe.reachable, true);
    assert.ok(okProbe.latencyMs >= 1);

    const badProbe = await probeProxyConnectivity('ftp://127.0.0.1:21');
    assert.equal(badProbe.ok, false);
    assert.equal(badProbe.code, 'invalid_proxy_url');
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('Phase 2 backend: handleCustomCssApplyPreset writes curated theme presets and rejects unknown ids', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ba-css-preset-'));
  try {
    let refreshed = 0;
    const rpc = {
      rootDir: tmpDir,
      channelOrchestrator: { refreshCustomAssetsChannel: async () => { refreshed++; return { ok: true }; } },
    };
    const r1 = await handleCustomCssApplyPreset(rpc, 'warm-paper', { pluginRoot: tmpDir });
    assert.equal(r1.ok, true);
    assert.equal(r1.presetId, 'warm-paper');
    assert.ok(fs.readFileSync(r1.filePath, 'utf8').includes('#FAF7F2'));
    assert.equal(refreshed, 1);

    const r2 = await handleCustomCssApplyPreset(rpc, 'morandi', { pluginRoot: tmpDir });
    assert.equal(r2.ok, true);
    assert.ok(fs.readFileSync(r2.filePath, 'utf8').includes('#EFF3F1'));

    const r3 = await handleCustomCssApplyPreset(rpc, 'clear', { pluginRoot: tmpDir });
    assert.equal(r3.ok, true);
    assert.ok(fs.readFileSync(r3.filePath, 'utf8').includes('cleared to default'));

    const rBad = await handleCustomCssApplyPreset(rpc, 'nonexistent', { pluginRoot: tmpDir });
    assert.equal(rBad.ok, false);
    assert.equal(rBad.code, 'invalid_css_preset');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
