// Prism Dock UI 原语库、唯一状态总线、布局安全区、主题属性统一与全 15 处分段堆叠回归测试
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createSettingsMiniDom, assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCK_DIR = path.join(ROOT, 'vendor', 'prism-dock');
const DOM_SINK_RE = /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/;

function loadDockScripts(files, extraGlobals = {}) {
  const { doc } = createSettingsMiniDom();
  const origCreate = doc.createElement.bind(doc);
  const patchEl = (node) => {
    if (!node || node.__agUiTestPatched) return node;
    node.__agUiTestPatched = true;
    const origClassList = node.classList;
    node.classList = {
      add: (...cs) => { for (const c of cs) if (c) origClassList.add(String(c)); },
      remove: (...cs) => { for (const c of cs) if (c) origClassList.remove(String(c)); },
      contains: (c) => origClassList.contains(String(c)),
      toggle(c, force) {
        const on = force === undefined ? !origClassList.contains(String(c)) : Boolean(force);
        if (on) origClassList.add(String(c));
        else origClassList.remove(String(c));
        return on;
      },
    };
    node.replaceChildren = (...next) => {
      while (node.children.length) node.removeChild(node.children[0]);
      for (const ch of next) {
        if (typeof ch === 'string') node.appendChild(doc.createTextNode(ch));
        else if (ch) node.appendChild(ch);
      }
    };
    return node;
  };
  doc.createElement = (tag) => patchEl(origCreate(tag));
  doc.createTextNode = (text) => ({
    nodeType: 3,
    tagName: '#TEXT',
    textContent: String(text ?? ''),
    children: [],
    parentElement: null,
    parentNode: null,
    classList: { contains: () => false },
    hasAttribute: () => false,
    getAttribute: () => null,
  });
  patchEl(doc.documentElement);
  patchEl(doc.head);
  patchEl(doc.body);

  const sandbox = {
    document: doc,
    console,
    setTimeout,
    clearTimeout,
    ...extraGlobals,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const vmCtx = vm.createContext(sandbox);
  for (const name of files) {
    const fp = path.join(DOCK_DIR, name);
    vm.runInContext(fs.readFileSync(fp, 'utf8'), vmCtx, { filename: fp });
  }
  return { doc, sandbox };
}

test('1. dock-shell.js and dock-bridges.js unify on data-ag-cs-theme-override with zero data-ag-theme-override', () => {
  const shellSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-shell.js'), 'utf8');
  const bridgesSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-bridges.js'), 'utf8');

  assert.equal(shellSrc.includes('data-ag-theme-override'), false, 'dock-shell.js must contain 0 data-ag-theme-override');
  assert.equal(bridgesSrc.includes('data-ag-theme-override'), false, 'dock-bridges.js must contain 0 data-ag-theme-override');
  assert.equal(shellSrc.includes('data-ag-cs-theme-override'), true, 'dock-shell.js must use data-ag-cs-theme-override');
  assert.equal(bridgesSrc.includes('data-ag-cs-theme-override'), true, 'dock-bridges.js must use data-ag-cs-theme-override');
});

test('2. dock-layout.css overlay/pinned geometry and dock-components.css stacked & reset styles', () => {
  const layoutCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-layout.css'), 'utf8');
  const compCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-components.css'), 'utf8');

  assertCssHygiene(layoutCss, 'dock-layout.css');
  assertCssHygiene(compCss, 'dock-components.css');

  assert.match(layoutCss, /top:\s*var\(--dock-titlebar-inset\b/, 'Overlay .prism-dock must offset top by var(--dock-titlebar-inset)');
  assert.match(layoutCss, /data-dock-layout="pinned"[\s\S]*?grid-template-rows\s*:/, 'Pinned .prism-dock must configure grid-template-rows');

  assert.equal(compCss.includes('.dot-core'), false, 'dock-components.css must remove all .dot-core rules');
  assert.ok(compCss.includes('.prism-row.is-stacked') && compCss.includes('.dock-row.is-stacked'), 'dock-components.css must style .prism-row.is-stacked and .dock-row.is-stacked');
  assert.match(compCss, /\.seg-btn,\s*\.prism-seg-btn,\s*\.dock-seg-btn[\s\S]*?white-space:\s*nowrap/, 'segment buttons must enforce white-space: nowrap');
  assert.ok(compCss.includes('.dock-reset-btn'), 'dock-components.css must style .dock-reset-btn');
});

test('3. dock-store.js state bus: subscription, defaults, per-slot wallpaper state, and theme toggle priority', async () => {
  const toggleCalls = [];
  const patches = [];
  const { sandbox } = loadDockScripts(['dock-store.js'], {
    __agPrismToggleTheme(mode) {
      toggleCalls.push(mode);
      return { ok: true, themeOverride: mode, effectiveTheme: mode === 'light' ? 'light' : 'dark' };
    },
  });

  const storeMod = sandbox.__agPrismDockStore;
  assert.ok(storeMod && typeof storeMod.createDockStore === 'function', '__agPrismDockStore must export createDockStore');
  const store = storeMod.createDockStore({ config: { palette: 'obsidian', themeOverride: 'auto' }, lang: 'zh-CN' });

  const events = [];
  const unsub = store.subscribe((snap, meta) => events.push({ snap, meta }));

  assert.equal(store.getDefaultValue('palette'), 'obsidian');
  assert.equal(store.getDefaultValue('themeOverride'), 'auto');
  assert.equal(store.getDefaultValue('wp.opacity', 'dark'), 0.36);
  assert.equal(store.getDefaultValue('wp.opacity', 'light'), 0.3);
  assert.equal(store.getDefaultValue('wp.convOverlay', 'light'), 0.66);
  assert.equal(store.isModified('palette'), false);

  await store.setConfigKey('palette', 'warm', { patchConfig: (p) => patches.push({ ...p }) });
  assert.equal(store.getState().config.palette, 'warm');
  assert.equal(store.isModified('palette'), true);
  assert.deepEqual(patches, [{ palette: 'warm' }]);

  await store.setThemeMode('light', { win: sandbox });
  assert.deepEqual(toggleCalls, ['light']);
  assert.equal(store.getState().themeOverride, 'light');
  assert.equal(store.getState().resolvedTheme, 'light');
  assert.equal(store.isModified('themeOverride'), true);

  await store.setThemeMode('auto', { win: sandbox });
  assert.deepEqual(toggleCalls, ['light', 'auto']);
  assert.equal(store.getState().themeOverride, 'auto');
  assert.equal(store.isModified('themeOverride'), false);

  store.setWallpaperState({
    syncLightDarkSlot: false,
    activeSlotKey: 'light',
    slots: {
      dark: { exposure: 0.36, directorMood: 'auto' },
      light: { exposure: 0.55, directorMood: 'editorial' },
    },
    mediaPresets: [{ id: 'p1', name: 'Sample' }],
  });
  const wp = store.getState().wallpaper;
  assert.equal(wp.effectiveSlotKey, 'light');
  assert.equal(wp.mediaPresets.length, 1);
  assert.equal(store.isModified('wp.opacity', 'dark'), false);
  assert.equal(store.isModified('wp.opacity', 'light'), true);
  assert.equal(store.isModified('wp.directorMood', 'light'), true);

  store.syncFromShell({ config: { palette: 'obsidian' }, resolvedTheme: 'dark', lang: 'en' });
  assert.equal(store.getState().lang, 'en');
  assert.equal(store.isModified('palette'), false);

  const countBeforeUnsub = events.length;
  assert.ok(countBeforeUnsub >= 4, 'subscribe must receive state updates');
  unsub();
  await store.setConfigKey('palette', 'host');
  assert.equal(events.length, countBeforeUnsub, 'unsubscribe must stop delivering updates');
});

test('4. dock-ui-kit.js zero innerHTML, no .dot-core, resetButton visibility, and shouldStackSegment', () => {
  const storeSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-store.js'), 'utf8');
  const kitSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-ui-kit.js'), 'utf8');
  assertFileHygiene([path.join(DOCK_DIR, 'dock-store.js'), path.join(DOCK_DIR, 'dock-ui-kit.js')]);
  assert.equal(DOM_SINK_RE.test(storeSrc), false, 'dock-store.js must contain 0 innerHTML sinks');
  assert.equal(DOM_SINK_RE.test(kitSrc), false, 'dock-ui-kit.js must contain 0 innerHTML sinks');
  assert.ok(Buffer.byteLength(storeSrc, 'utf8') <= 20 * 1024, 'dock-store.js must stay <= 20 KB');
  assert.ok(Buffer.byteLength(kitSrc, 'utf8') <= 24 * 1024, 'dock-ui-kit.js must stay <= 24 KB');
  assert.ok(storeSrc.trimEnd().split('\n').length <= 360, 'dock-store.js must stay <= 360 lines');
  assert.ok(kitSrc.trimEnd().split('\n').length <= 440, 'dock-ui-kit.js must stay <= 440 lines');

  const { doc, sandbox } = loadDockScripts(['dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js']);
  const kit = sandbox.__agPrismDockUiKit;
  const bridges = sandbox.__agPrismDockBridges;
  assert.ok(kit, '__agPrismDockUiKit must mount on sandbox');

  assert.equal(kit.shouldStackSegment([['a', 'On'], ['b', 'Off']]), false);
  assert.equal(kit.shouldStackSegment([['a', 'Auto'], ['b', 'On'], ['c', 'Off']]), true);
  assert.equal(kit.shouldStackSegment([['a', '高速惯性'], ['b', '原生瞬移']]), true);

  const resetCalls = [];
  const ctx = {
    doc,
    win: sandbox,
    el: bridges.createEl(doc),
    t: (k) => (k === 'btnResetDefault' ? '恢复默认' : k),
    state: { config: { palette: 'obsidian', accentTone: 'cobalt' } },
    patchConfig: (p) => resetCalls.push({ ...p }),
  };

  const defaultReset = kit.resetButton(ctx, { key: 'palette', defaultValue: 'obsidian' });
  assert.equal(defaultReset.hidden, true, 'unchanged setting reset button must be hidden');
  assert.equal(defaultReset.querySelector('.dot-core'), null, 'resetButton must never create .dot-core');
  assert.equal(defaultReset.textContent, '\u21ba');
  assert.equal(defaultReset.getAttribute('title'), '恢复默认');

  const modifiedReset = kit.resetButton(ctx, { key: 'accentTone', defaultValue: 'follow' });
  assert.equal(modifiedReset.hidden, false, 'modified setting reset button must appear');
  assert.equal(modifiedReset.querySelector('.dot-core'), null);
  assert.equal(modifiedReset.textContent, '\u21ba');
  modifiedReset.click();
  assert.deepEqual(resetCalls, [{ accentTone: 'follow' }]);

  let wpResetArg = null;
  const wpReset = kit.resetButton(ctx, {
    key: 'wp.opacity',
    defaultValue: 0.36,
    value: 0.72,
    slotKey: 'dark',
    onReset: (def) => { wpResetArg = def; },
  });
  assert.equal(wpReset.hidden, false, 'modified wallpaper slot setting must show reset button');
  wpReset.click();
  assert.equal(wpResetArg, 0.36);

  const seg = kit.segmentRow(ctx, {
    key: 'demo',
    title: 'Demo Segment',
    value: 'a',
    options: [['a', 'Alpha'], ['b', 'Beta']],
  });
  assert.equal(seg.classList.contains('is-stacked'), true, 'segmentRow must apply .is-stacked by default');
});

test('5. All 15 segmented rows across workspace(7), wallpaper-optics(3), ai(3), system(2) render with .is-stacked & appearance themeMode syncs', () => {
  const toggleCalls = [];
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-appearance.js',
    'dock-tab-workspace.js',
    'dock-tab-wallpaper-optics.js',
    'dock-tab-ai.js',
    'dock-tab-system.js',
  ], {
    __agPrismToggleTheme(mode) {
      toggleCalls.push(mode);
      return { ok: true, themeOverride: mode, effectiveTheme: mode === 'light' ? 'light' : 'dark' };
    },
  });

  const bridges = sandbox.__agPrismDockBridges;
  const makeCtx = (cfg = {}) => {
    const state = {
      lang: 'zh-CN',
      theme: 'dark',
      resolvedTheme: 'dark',
      activeSubtab: 'manage',
      config: {
        telemetryModule: 'auto',
        telemetryQuotaMode: 'compact',
        periodicModelPicker: 'standard',
        effortSliderModule: 'auto',
        placeholderStyle: 'studio',
        omniModule: 'on',
        linkTarget: 'builtin',
        scrollBottomMotion: 'smooth',
        thoughtTranslate: 'ai',
        thoughtTrigger: 'preload',
        thoughtView: 'immersive',
        hostLocalization: 'auto',
        updateChannel: 'stable',
        themeOverride: 'dark',
        ...cfg,
      },
    };
    return {
      doc,
      win: sandbox,
      lang: 'zh-CN',
      state,
      el: bridges.createEl(doc),
      t: bridges.createTranslator(state, { doc, win: sandbox }),
      patchConfig(p) { Object.assign(state.config, p); return Promise.resolve({ ok: true }); },
      callDock() { return Promise.resolve({ ok: true, snapshots: [], installed: [], packs: [], profiles: [], bindings: {} }); },
      callRepo() { return Promise.resolve({ ok: true }); },
      callWallpaper() { return Promise.resolve({ ok: true }); },
      toast() {},
      refresh() {},
    };
  };

  // 1) Workspace: 7 segmented rows
  const wsHost = doc.createElement('div');
  sandbox.__agPrismDockModules.workspace.render(wsHost, makeCtx());
  const wsSegs = wsHost.querySelectorAll('.prism-seg');
  assert.equal(wsSegs.length, 7, 'workspace tab must render 7 segmented controls');
  for (const seg of wsSegs) {
    const row = seg.closest('.prism-row');
    assert.ok(row && row.classList.contains('is-stacked'), 'every workspace segmented row must carry .is-stacked');
  }
  assert.equal(wsHost.querySelector('.dot-core'), null, 'workspace tab must render 0 .dot-core nodes');

  // 2) Wallpaper Optics: 3 segmented rows
  const wpHost = doc.createElement('div');
  sandbox.__agPrismDockWallpaperOptics.renderOptics(
    wpHost,
    makeCtx(),
    { cfg: { enabled: true, fit: 'cover' }, slotKey: 'dark', slotCfg: { directorMood: 'editorial', stage: 'melt' } },
    () => Promise.resolve({ ok: true })
  );
  const wpSegs = wpHost.querySelectorAll('.prism-seg');
  assert.equal(wpSegs.length, 3, 'wallpaper optics tab must render 3 segmented controls');
  for (const seg of wpSegs) {
    const row = seg.closest('.prism-row');
    assert.ok(row && row.classList.contains('is-stacked'), 'every wallpaper optics segmented row must carry .is-stacked');
  }
  assert.equal(wpHost.querySelector('.dot-core'), null, 'wallpaper optics tab must render 0 .dot-core nodes');

  // 3) AI: 3 segmented rows (when thoughtTranslate === 'ai')
  const aiHost = doc.createElement('div');
  sandbox.__agPrismDockModules.ai.render(aiHost, makeCtx({ thoughtTranslate: 'ai' }));
  const aiSegs = aiHost.querySelectorAll('.dock-segment');
  assert.equal(aiSegs.length, 3, 'ai tab must render 3 segmented controls when thoughtTranslate is ai');
  for (const seg of aiSegs) {
    const row = seg.closest('.dock-row');
    assert.ok(row && row.classList.contains('is-stacked'), 'every ai segmented row must carry .is-stacked');
  }

  // 4) System: 2 segmented rows (hostLocalization + updateChannel)
  const sysHost = doc.createElement('div');
  sandbox.__agPrismDockModules.system.render(sysHost, makeCtx());
  const sysSegs = sysHost.querySelectorAll('.dock-segment');
  assert.equal(sysSegs.length, 2, 'system tab must render 2 segmented controls');
  for (const seg of sysSegs) {
    const row = seg.closest('.dock-row');
    assert.ok(row && row.classList.contains('is-stacked'), 'every system segmented row must carry .is-stacked');
  }

  assert.equal(wsSegs.length + wpSegs.length + aiSegs.length + sysSegs.length, 15, 'total stacked segmented rows must equal 15');

  // 5) Appearance: themeOverride clicks & reset prefer __agPrismToggleTheme and preserve 'auto'
  const appHost = doc.createElement('div');
  sandbox.__agPrismDockModules.appearance.render(appHost, makeCtx({ themeOverride: 'dark' }));
  assert.equal(appHost.querySelector('.dot-core'), null, 'appearance tab must render 0 .dot-core nodes');
  const lightBtn = appHost.querySelector('[data-testid="prism-dock-themeOverride-light"]');
  const autoBtn = appHost.querySelector('[data-testid="prism-dock-themeOverride-auto"]');
  const resetThemeBtn = appHost.querySelector('[data-reset-key="themeOverride"]');
  assert.ok(lightBtn && autoBtn && resetThemeBtn, 'appearance themeOverride controls and reset button must exist');
  assert.equal(resetThemeBtn.hidden, false, 'modified themeOverride must show subtle reset glyph');
  lightBtn.click();
  autoBtn.click();
  resetThemeBtn.click();
  assert.deepEqual(toggleCalls, ['light', 'auto', 'auto'], 'themeOverride segment and reset must route through __agPrismToggleTheme and preserve auto');
});
