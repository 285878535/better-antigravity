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
  const expanded = [];
  for (const name of files) {
    if (name === 'dock-wp-gallery.js' && !files.includes('dock-wp-gallery-filter.js') && !expanded.includes('dock-wp-gallery-filter.js')) {
      expanded.push('dock-wp-gallery-filter.js');
    }
    if (name === 'dock-we-props.js' && !files.includes('dock-we-props-parser.js') && !expanded.includes('dock-we-props-parser.js')) {
      expanded.push('dock-we-props-parser.js');
    }
    if (name === 'dock-i18n-latin.js' && !files.includes('dock-i18n-v2-cjk.js') && !expanded.includes('dock-i18n-v2-cjk.js')) {
      expanded.push(name, 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js');
      continue;
    }
    expanded.push(name);
  }
  for (const name of expanded) {
    const fp = path.join(DOCK_DIR, name);
    vm.runInContext(fs.readFileSync(fp, 'utf8'), vmCtx, { filename: fp });
  }
  return { doc, sandbox };
}

test('1. dock-shell.js, dock-host-trigger.js and dock-bridges.js unify on data-ag-cs-theme-override with zero data-ag-theme-override', () => {
  const shellSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-shell.js'), 'utf8');
  const trigSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-host-trigger.js'), 'utf8');
  const bridgesSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-bridges.js'), 'utf8');

  assert.equal(shellSrc.includes('data-ag-theme-override'), false, 'dock-shell.js must contain 0 data-ag-theme-override');
  assert.equal(trigSrc.includes('data-ag-theme-override'), false, 'dock-host-trigger.js must contain 0 data-ag-theme-override');
  assert.equal(bridgesSrc.includes('data-ag-theme-override'), false, 'dock-bridges.js must contain 0 data-ag-theme-override');
  assert.equal(shellSrc.includes('data-ag-cs-theme-override') || trigSrc.includes('data-ag-cs-theme-override'), true, 'trigger host module must use data-ag-cs-theme-override');
  assert.equal(trigSrc.includes('data-ag-cs-theme-override'), true, 'dock-host-trigger.js must use data-ag-cs-theme-override');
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
  assert.equal(store.getDefaultValue('wp.opacity', 'light'), 0.36);
  assert.equal(store.getDefaultValue('wp.blurPx', 'dark'), 0);
  assert.equal(store.getDefaultValue('wp.convOverlay', 'light'), undefined);
  assert.equal(store.getDefaultValue('wp.dimOverlay', 'dark'), undefined);
  assert.equal(store.getDefaultValue('wp.scale', 'dark'), undefined);
  assert.equal(store.getDefaultValue('wp.sat', 'dark'), undefined);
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
    activeSlotKey: 'light',
    preWallpaperTheme: 'light',
    slots: {
      dark: { exposure: 0.55, directorMood: 'editorial' },
    },
    mediaPresets: [{ id: 'p1', name: 'Sample' }],
  });
  const wp = store.getState().wallpaper;
  assert.equal(wp.effectiveSlotKey, 'dark');
  assert.equal(wp.preWallpaperTheme, 'light');
  assert.equal(wp.mediaPresets.length, 1);
  assert.equal(store.isModified('wp.opacity', 'dark'), true);
  assert.equal(store.isModified('wp.directorMood', 'dark'), true);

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
    { cfg: { enabled: true, fit: 'cover' }, slotKey: 'dark', slotCfg: { directorMood: 'editorial', stage: 'melt', source: { kind: 'local', path: 'C:/bg.jpg' } } },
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

test('6. Wave O single-slot wallpaper tab: removes dual slot switcher & sync toggle, Steam scene badge localized, and optics sliders update in-place without refresh', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
  ], {
    Image: class MockImage {
      set src(_v) { setTimeout(() => this.onload?.(), 0); }
    },
  });
  const wpCalls = [];
  let refreshCount = 0;
  const wpState = {
    enabled: true,
    activeSlotKey: 'dark',
    studioBaseUrl: 'http://127.0.0.1:4567',
    studioToken: 'tok-test',
    config: {
      enabled: true,
      adaptiveTint: true,
      slots: {
        dark: { source: { kind: 'steam', steamId: '2860663011' }, blurPx: 0, exposure: 0.36 },
        light: { source: { kind: 'builtin', builtinId: 'daylight-blinds' } },
      },
      library: { recent: [], favorites: [] },
    },
    steam: {
      authorizedRoot: 'D:/Steam/workshop/content/431960',
      items: [{ id: '2860663011', title: 'Cyber Scene', type: 'scene', hasPreview: true }],
    },
  };
  const bridges = sandbox.__agPrismDockBridges;
  const makeCtx = (subtab = 'gallery') => {
    const state = { config: { language: 'zh-CN' }, resolvedTheme: 'dark', activeSubtab: subtab, wallpaper: wpState };
    return {
      doc,
      win: sandbox,
      lang: 'zh-CN',
      el: bridges.createEl(doc),
      t: bridges.createTranslator(state, { doc, win: sandbox }),
      state,
      callWallpaper: async (action, payload) => {
        wpCalls.push({ action, payload });
        return { ok: true, candidates: ['D:/Steam/workshop/content/431960'] };
      },
      refresh: () => { refreshCount += 1; },
      toast: () => {},
    };
  };

  // Gallery subtab checks: single-slot removes dark/light switcher, sync toggle & editing badge
  const galHost = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(galHost, makeCtx('gallery'));
  assert.equal(galHost.querySelector('[data-testid="prism-wp-slot-dark"]'), null, 'dual slot switcher dark button must be removed');
  assert.equal(galHost.querySelector('[data-testid="prism-wp-slot-light"]'), null, 'dual slot switcher light button must be removed');
  assert.equal(galHost.querySelector('[data-testid="prism-wp-sync-slots"]'), null, 'syncLightDarkSlot toggle must be removed');
  assert.equal(galHost.querySelector('[data-testid="prism-wp-editing-label"]'), null, 'dual slot editing label must be removed');
  assert.equal(galHost.querySelector('[data-testid="prism-wp-current-strip"]')?.getAttribute('data-slot'), 'dark');
  assert.ok(galHost.querySelector('[data-testid="prism-wp-path-fold"]')?.tagName.toLowerCase() === 'details', 'manual path input must be tucked into a collapsed details element');
  const sceneCard = galHost.querySelector('[data-testid="prism-wp-steam-item-2860663011"]');
  assert.ok(sceneCard && sceneCard.textContent.includes('场景'), 'Steam scene card must render localized scene badge');
  assert.equal(sceneCard.textContent.includes('Cover'), false, 'Steam card must not hardcode English Cover');

  // Optics subtab checks: adaptiveTint, reset-media-preset, set-peek & in-place slider reset without refresh()
  const optHost = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(optHost, makeCtx('optics'));
  const blurSlider = optHost.querySelector('[data-testid="prism-wp-slider-blurPx"]');
  const blurReset = optHost.querySelectorAll('button').find((b) => b.getAttribute('data-reset-key') === 'wp.blurPx');
  assert.ok(blurSlider, 'blur slider must render');
  assert.ok(blurReset, 'wp.blurPx reset button must render');
  assert.equal(blurReset.hidden, true, 'default blurPx must keep reset button hidden');
  const prevRefresh = refreshCount;
  blurSlider.value = '8';
  blurSlider.dispatchEvent({ type: 'input', target: blurSlider });
  blurSlider.dispatchEvent({ type: 'change', target: blurSlider });
  assert.equal(blurReset.hidden, false, 'modified wp.blurPx slider must reveal reset glyph in-place');
  assert.equal(refreshCount, prevRefresh, 'slider adjustment must NOT call ctx.refresh()');
  optHost.querySelector('[data-testid="prism-wp-reset-media-preset"]')?.click();
  optHost.querySelector('[data-testid="prism-wp-peek-btn"]')?.click();
  assert.ok(wpCalls.some((c) => c.action === 'reset-media-preset'), 'clicking reset media preset must invoke reset-media-preset RPC');
  assert.ok(wpCalls.some((c) => c.action === 'dispatch-ui' && c.payload?.command === 'set-peek'), 'clicking peek button must invoke set-peek command');

  // Host resolvedTheme='light' still stays on single dark workspace
  const lightCtx = makeCtx('gallery');
  lightCtx.state.resolvedTheme = 'light';
  const lightGal = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(lightGal, lightCtx);
  assert.equal(lightGal.querySelector('[data-testid="prism-wp-current-strip"]')?.getAttribute('data-slot'), 'dark', 'single-slot wallpaper workspace must stay on dark');
});

test('7. Wave C2 mascot Star Tavern on-demand stage & zero raw roster code exposure, plus Wave C3 consumer i18n check', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-mascot.js',
  ], {
    Image: class MockImage {
      set src(_v) { setTimeout(() => this.onload?.(), 0); }
    },
  });
  const mascotMod = sandbox.__agPrismDockModules.mascot;
  const dockCalls = [];
  const patches = [];
  const host = doc.createElement('div');
  doc.body.appendChild(host);
  const ctx = {
    doc,
    win: sandbox,
    el: (tag) => doc.createElement(tag),
    t: (k) => sandbox.__agPrismDockI18n.packs['zh-CN']?.[k] ?? k,
    state: { config: { language: 'zh-CN', mascot: 'r:c1,k1+m' } },
    patchConfig: (p) => { patches.push(p); Object.assign(ctx.state.config, p); },
    callDock: async (action, payload) => {
      dockCalls.push({ action, payload });
      if (action === 'mascot-stage-open') {
        const stagePath = path.join(DOCK_DIR, 'dock-mascot-stage.js');
        vm.runInContext(fs.readFileSync(stagePath, 'utf8'), vm.createContext(sandbox));
        return { ok: true, injected: true, hasStageEngine: true };
      }
      return { ok: true };
    },
    toast: () => {},
  };
  mascotMod.render(host, ctx);
  assert.equal(host.textContent.includes('r:c1,k1+m'), false, 'mascot tab must never expose raw r:c1,k1+m roster code');
  const lineup = host.querySelector('[data-testid="prism-mascot-lineup"]');
  assert.ok(lineup && lineup.textContent.includes('火蟹') && lineup.textContent.includes('迷你蟹'), 'lineup chips must show consumer role names');
  assert.equal(host.querySelector('[data-testid="prism-mascot-tavern-toggle"]'), null, 'fake Star Tavern toggle must be removed');
  const openBtn = host.querySelector('[data-testid="prism-mascot-tavern-open"]');
  assert.ok(openBtn, 'Star Tavern open button must render in mascot tab');
  assert.equal(openBtn.textContent, '打开酒馆');
  await openBtn.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(dockCalls.some((c) => c.action === 'mascot-stage-open'), 'opening tavern stage must request mascot-stage-open RPC on demand');
  assert.equal(openBtn.textContent, '关闭酒馆', 'button must switch to close label while stage is open');
  assert.equal(openBtn.classList.contains('is-active'), true, 'button must mark active while stage is open');
  const slotD = host.querySelector('[data-testid="prism-tavern-slot-d"]');
  assert.ok(slotD, 'inline fallback stage must render 5 interactive role slots');
  slotD.click();
  assert.ok(patches.some((p) => typeof p.mascot === 'string' && p.mascot.includes('d1')), 'clicking tavern slot must update mascot config live');
  await openBtn.click();
  const inlineHost = host.querySelector('[data-testid="prism-mascot-tavern-inline"]');
  assert.equal(inlineHost?.hidden, true, 'clicking close button must collapse and dispose stage cleanly');
  assert.equal(openBtn.textContent, '打开酒馆', 'button must reset to open label after closing stage');

  // Wave C3 i18n check: zero engineering jargon in 9-locale consumer packs
  const cjk = fs.readFileSync(path.join(DOCK_DIR, 'dock-i18n-cjk.js'), 'utf8');
  const lat = fs.readFileSync(path.join(DOCK_DIR, 'dock-i18n-latin.js'), 'utf8');
  for (const bad of ['裸启', '轮询间隔', '配置档', '宿主原生桥接', '状态栏遥测', '黑曜焦散', '晴昼百叶', '子午光晷', 'Ch21']) {
    assert.equal(cjk.includes(bad), false, `dock-i18n-cjk.js must not contain jargon: ${bad}`);
    assert.equal(lat.includes(bad), false, `dock-i18n-latin.js must not contain jargon: ${bad}`);
  }
});

test('8. Single-slot wallpaper optics: mediaPresets supports object map & array, optics always writes canonical dark slot', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
  ]);
  const store = sandbox.__agPrismDockStore.createDockStore({
    resolvedTheme: 'light',
    wallpaper: {
      activeSlotKey: 'light',
      slots: { dark: { blurPx: 2, exposure: 0.36 } },
      mediaPresets: { 'local:hero': { exposure: 0.5, blurPx: 3 } },
    },
  });

  // Object map mediaPresets must be preserved & cloned, never discarded
  const wp0 = store.getState().wallpaper;
  assert.deepEqual(JSON.parse(JSON.stringify(wp0.mediaPresets)), { 'local:hero': { exposure: 0.5, blurPx: 3 } });
  wp0.mediaPresets['local:hero'].blurPx = 99;
  assert.equal(store.getState().wallpaper.mediaPresets['local:hero'].blurPx, 3, 'object map presets must be cloned');

  // Optics subtab always resolves single canonical dark slot
  const optPatches = [];
  const host = doc.createElement('div');
  const bridges = sandbox.__agPrismDockBridges;
  const ctx = {
    doc, win: sandbox, store, el: bridges.createEl(doc),
    t: (k, fb) => fb || k,
    state: { resolvedTheme: 'light', wallpaper: store.getState().wallpaper },
    callWallpaper: async (action, payload) => { optPatches.push({ action, payload }); return { ok: true }; },
    toast: () => {},
  };
  sandbox.__agPrismDockWallpaperOptics.renderOptics(
    host,
    ctx,
    { cfg: { activeSlotKey: 'light', slots: store.getState().wallpaper.slots }, slotKey: 'light' },
    (p) => { optPatches.push({ action: 'save', payload: p }); return Promise.resolve({ ok: true }); }
  );
  assert.equal(store.getState().wallpaper.effectiveSlotKey, 'dark', 'single-slot optics must always resolve effectiveSlotKey to dark');
  const blurSlider = host.querySelector('[data-testid="prism-wp-slider-blurPx"]');
  blurSlider.value = '14';
  blurSlider.dispatchEvent({ type: 'change', target: blurSlider });
  assert.equal(store.getState().wallpaper.slots.dark.blurPx, 14, 'single-slot dark blurPx must update');
  const saveEntry = optPatches.find((x) => x.action === 'save');
  assert.equal(saveEntry?.payload?.slot, 'dark');
  assert.equal(saveEntry?.payload?.slotKey, 'dark');

  store.setWallpaperState({ mediaPresets: [{ id: 'arr-1' }] });
  assert.deepEqual(JSON.parse(JSON.stringify(store.getState().wallpaper.mediaPresets)), [{ id: 'arr-1' }]);
});

test('9. Wave D-Fix P2-3: dock-shell patchConfig sends only incremental patch to __agPrism.sync', () => {
  const syncCalls = [];
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-appearance.js',
    'dock-host-trigger.js',
    'dock-shell.js',
  ], {
    navigator: { language: 'zh-CN' },
    MutationObserver: class { observe() {} disconnect() {} },
    addEventListener() {},
    removeEventListener() {},
    __agPrism: { sync(p) { syncCalls.push({ ...p }); } },
  });
  const dock = sandbox.__agPrismDock;
  dock.open({ tab: 'appearance' });
  const hostEl = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  const cobaltBtn = hostEl.querySelector('[data-testid="prism-dock-accentTone-cobalt"]');
  assert.ok(cobaltBtn, 'appearance accentTone cobalt button must render');
  syncCalls.length = 0;
  cobaltBtn.click();
  assert.equal(syncCalls.length, 1, 'clicking a setting must call __agPrism.sync once');
  assert.deepEqual(syncCalls[0], { accentTone: 'cobalt' }, '__agPrism.sync must receive only incremental patch, not full S.config');
  dock.destroy();
});

test('10. Wave D-Fix P2-4: mascot openStage aborts if Dock closes or hides during async RPC', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-mascot.js',
  ]);
  const mascotMod = sandbox.__agPrismDockModules.mascot;
  let panelOpens = 0;
  let modalOpens = 0;
  let rafCalls = 0;
  sandbox.requestAnimationFrame = () => { rafCalls += 1; return 1; };
  sandbox.__agStarTavernPanel = { openStage() { panelOpens += 1; return { dispose() {} }; } };

  // Case A: .prism-dock gains .is-closed while mascot-stage-open RPC is in flight
  const hostAttrEl = doc.createElement('div');
  hostAttrEl.setAttribute('data-dock-open', '1');
  const dockAside = doc.createElement('aside');
  dockAside.className = 'prism-dock is-open';
  const tabHost = doc.createElement('div');
  dockAside.appendChild(tabHost);
  hostAttrEl.appendChild(dockAside);
  doc.body.appendChild(hostAttrEl);

  let resolveRpcA = null;
  const ctxA = {
    doc, win: sandbox, hostEl: hostAttrEl,
    el: (tag) => doc.createElement(tag),
    t: (k) => k,
    state: { open: true, config: { language: 'en', mascot: 'crab' } },
    callDock: () => new Promise((r) => { resolveRpcA = r; }),
    openModal: () => { modalOpens += 1; return { close() {} }; },
    toast: () => {},
  };
  mascotMod.render(tabHost, ctxA);
  tabHost.querySelector('[data-testid="prism-mascot-tavern-open"]').click();
  dockAside.classList.add('is-closed');
  resolveRpcA({ ok: true });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(panelOpens, 0, 'closed .prism-dock must abort stage creation after RPC');
  assert.equal(modalOpens, 0);
  assert.equal(rafCalls, 0);

  // Case B: host data-dock-open="0" while RPC is in flight (even without .is-closed)
  dockAside.classList.remove('is-closed');
  let resolveRpcB = null;
  ctxA.callDock = () => new Promise((r) => { resolveRpcB = r; });
  mascotMod.render(tabHost, ctxA);
  tabHost.querySelector('[data-testid="prism-mascot-tavern-open"]').click();
  hostAttrEl.setAttribute('data-dock-open', '0');
  resolveRpcB({ ok: true });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(panelOpens, 0, 'data-dock-open="0" must abort stage creation after RPC');
  assert.equal(modalOpens, 0);
});

test('11. Wave D-Fix P2-6: IME composing / keyCode 229 Enter guard on wallpaper & appearance inputs', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
    'dock-tab-appearance.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const wpCalls = [];
  const wpHost = doc.createElement('div');
  const wpState = { config: { enabled: true, slots: { dark: {}, light: {} }, library: { recent: [], favorites: [] } } };
  const wpCtx = {
    doc, win: sandbox, lang: 'zh-CN',
    el: bridges.createEl(doc),
    t: (k) => k,
    state: { config: { language: 'zh-CN' }, resolvedTheme: 'dark', activeSubtab: 'gallery', wallpaper: wpState },
    callWallpaper: async (action, payload) => { wpCalls.push({ action, payload }); return { ok: true }; },
    refresh: () => {},
    toast: () => {},
  };
  sandbox.__agPrismDockModules.wallpaper.render(wpHost, wpCtx);

  const pathInp = wpHost.querySelector('[data-testid="prism-wp-local-path"]');
  pathInp.value = 'D:/wallpapers/test.jpg';
  pathInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: true });
  pathInp.dispatchEvent({ type: 'keydown', key: 'Enter', keyCode: 229 });
  assert.equal(wpCalls.length, 0, 'IME Enter in path input must not submit');
  pathInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13 });
  assert.equal(wpCalls.filter((c) => c.action === 'save-config').length, 1, 'plain Enter in path input must submit');

  const steamInp = wpHost.querySelector('[data-testid="prism-wp-steam-root"]');
  steamInp.value = 'D:/Steam/workshop/content/431960';
  steamInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: true });
  steamInp.dispatchEvent({ type: 'keydown', key: 'Enter', keyCode: 229 });
  assert.equal(wpCalls.filter((c) => c.action === 'authorize-steam').length, 0, 'IME Enter in Steam input must not submit');
  steamInp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13 });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(wpCalls.filter((c) => c.action === 'authorize-steam').length, 1, 'plain Enter in Steam input must trigger authorize-steam');

  const appPatches = [];
  const appHost = doc.createElement('div');
  const appCtx = {
    doc, win: sandbox, lang: 'zh-CN',
    el: bridges.createEl(doc),
    t: (k) => k,
    state: { config: { language: 'zh-CN', chatFont: 'custom', codeFont: 'custom', chatFontCustom: '', codeFontCustom: '' }, resolvedTheme: 'dark' },
    patchConfig: (p) => { appPatches.push({ ...p }); return Promise.resolve({ ok: true }); },
    toast: () => {},
    refresh: () => {},
  };
  sandbox.__agPrismDockModules.appearance.render(appHost, appCtx);
  for (const [key, val] of [['chatFontCustom', 'Noto Sans SC'], ['codeFontCustom', 'JetBrains Mono']]) {
    const inp = appHost.querySelector(`[data-testid="prism-dock-${key}-input"]`);
    assert.ok(inp, `${key} input must render`);
    inp.value = val;
    const before = appPatches.length;
    inp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: true });
    inp.dispatchEvent({ type: 'keydown', key: 'Enter', keyCode: 229 });
    assert.equal(appPatches.length, before, `IME Enter in ${key} must not commit`);
    inp.dispatchEvent({ type: 'keydown', key: 'Enter', isComposing: false, keyCode: 13 });
    assert.equal(appPatches.length, before + 1, `plain Enter in ${key} must commit`);
    assert.deepEqual(appPatches.at(-1), { [key]: val });
  }
});

test('12. Wave O Dock dark stage lock without themeOverride mutation + wallpaper tab single-slot + sticky header shield + 18px dock trigger icon', () => {
  const listeners = new Map();
  let curTheme = 'light';
  const wpCalls = [];
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
    'dock-host-trigger.js',
    'dock-shell.js',
  ], {
    navigator: { language: 'zh-CN' },
    MutationObserver: class { observe() {} disconnect() {} },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    __agPrismWallpaperCall(raw) {
      wpCalls.push(JSON.parse(raw));
      return Promise.resolve({ ok: true });
    },
  });
  doc.documentElement.setAttribute('data-ag-cs-theme', 'dark');
  doc.documentElement.setAttribute('data-ag-cs-theme-override', 'light');
  doc.documentElement.setAttribute('data-ag-prism-wallpaper', 'on');

  const dock = sandbox.__agPrismDock;
  dock.sync({ themeOverride: 'light' });
  dock.open({ tab: 'wallpaper' });
  const hostEl = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  assert.equal(hostEl.getAttribute('data-theme'), 'dark', 'wallpaper active must force Dock presentation theme to dark');
  assert.equal(dock.getState().config.themeOverride, 'light', 'wallpaper active must preserve themeOverride="light"');
  assert.equal(hostEl.querySelector('[data-testid="prism-wp-current-strip"]')?.getAttribute('data-slot'), 'dark', 'single-slot wallpaper must use dark slot');

  // Clicking Dock header theme button while wallpaper active pauses wallpaper and switches to light
  const themeBtn = hostEl.querySelector('[data-dock-action="theme"]');
  assert.ok(themeBtn, 'dock header theme button must exist');
  themeBtn.click();
  assert.ok(wpCalls.some((c) => c.action === 'save-config' && c.payload?.enabled === false), 'clicking Dock theme button while wallpaper is on must save-config enabled:false');
  assert.equal(doc.documentElement.getAttribute('data-ag-prism-wallpaper'), null);
  assert.equal(hostEl.getAttribute('data-theme'), 'light', 'after pausing wallpaper Dock must revert to light theme');
  assert.equal(hostEl.querySelector('[data-testid="prism-wp-current-strip"]')?.getAttribute('data-slot'), 'dark', 'single-slot wallpaper must remain on dark slot');

  // Re-enabling wallpaper restores dark stage without touching themeOverride
  doc.documentElement.setAttribute('data-ag-prism-wallpaper', 'on');
  for (const fn of listeners.get('ag-prism-theme-switch') || []) {
    fn({ detail: { mode: 'light', resolvedTheme: 'dark' } });
  }
  assert.equal(hostEl.getAttribute('data-theme'), 'dark', 're-enabling wallpaper must restore dark Dock presentation');
  assert.equal(dock.getState().config.themeOverride, 'light');
  dock.destroy();

  // 3) CSS sticky shield & Wave F 18px optically aligned dock trigger icon contract
  const compCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-components.css'), 'utf8');
  const shellPath = path.join(DOCK_DIR, 'dock-shell.js');
  const shellSrc = fs.readFileSync(shellPath, 'utf8');
  const trigPath = path.join(DOCK_DIR, 'dock-host-trigger.js');
  const trigSrc = fs.readFileSync(trigPath, 'utf8');
  const wpSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-tab-wallpaper.js'), 'utf8');
  assertCssHygiene(compCss, 'dock-components.css');
  assert.match(compCss, /\.wp-sticky-card\s*\{[^}]*position:\s*sticky;[^}]*top:\s*0;[^}]*z-index:\s*6;[^}]*background:\s*linear-gradient\(var\(--group-bg\),\s*var\(--group-bg\)\),\s*var\(--dock-solid\);/, 'dock-components.css must define opaque .wp-sticky-card at z-index 6');
  assert.match(compCss, /\.wp-sticky-card::before\s*\{[^}]*top:\s*-14px;[^}]*height:\s*28px;[^}]*background:\s*var\(--dock-solid\);[^}]*z-index:\s*-1;/, 'dock-components.css must define .wp-sticky-card::before top mask');
  assert.ok(trigSrc.includes("ic('prism',18)"), 'dock-host-trigger.js must render 18px prism icon in titlebar trigger');
  assert.ok(trigSrc.includes("prism:'M12 4.2L3.2 19.8h17.6L12 4.2z|M12 4.2v15.6|M7.6 12h8.8'"), 'dock-host-trigger.js ICONS.prism must use y=4.2..19.8 optical alignment path');
  assert.match(shellSrc, /& svg\{width:18px;height:18px;[^}]*stroke-width:1\.8;/, 'dock-shell.js TRIG_CSS must use 18x18 SVG with 1.8 stroke-width');
  assert.ok(Buffer.byteLength(shellSrc, 'utf8') <= 32768, 'dock-shell.js must remain <= 32,768 B after dock-host-trigger split');
  assert.ok(shellSrc.trimEnd().split('\n').length <= 800, 'dock-shell.js must remain <= 800 lines');
  assert.ok(Buffer.byteLength(trigSrc, 'utf8') <= 40960, 'dock-host-trigger.js must remain <= 40,960 B');
  assert.ok(trigSrc.trimEnd().split('\n').length <= 800, 'dock-host-trigger.js must remain <= 800 lines');
  assert.match(wpSrc, /zIndex:\s*['"]6['"]/, 'dock-tab-wallpaper.js must align inline sticky zIndex to 6');

  // 4) Live mounted titlebar trigger SVG attributes check (viewBox 0 0 24 24, 18x18)
  const bar = doc.createElement('div');
  bar.setAttribute('data-testid', 'pane-titlebar-toolbar');
  doc.body.appendChild(bar);
  const dock2 = sandbox.__agPrismDock.createDockShell({ window: sandbox, document: doc });
  const trigBtn = bar.querySelector('[data-testid="ag-prism-dock-trigger"]');
  const trigSvg = trigBtn?.querySelector('svg');
  assert.ok(trigSvg, 'titlebar trigger must mount an SVG inside pane-titlebar-toolbar');
  assert.equal(trigSvg.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(trigSvg.getAttribute('width'), '18');
  assert.equal(trigSvg.getAttribute('height'), '18');
  dock2.destroy();
});

test('13. Wallpaper tab auto-scans authorized unscanned Steam library once, renders cards in-place, and selects card when disabled', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const store = sandbox.__agPrismDockStore;
  const wpCalls = [];
  const steamItems = [
    { id: '2860663011', title: 'Auto Scene 1', type: 'scene', hasPreview: true },
    { id: '2999888777', title: 'Auto Video 2', type: 'video', playable: true, hasPreview: true },
  ];
  const state = {
    config: { language: 'zh-CN' },
    resolvedTheme: 'dark',
    activeSubtab: 'gallery',
  };
  const ctx = {
    doc,
    win: sandbox,
    lang: 'zh-CN',
    store,
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    state,
    callWallpaper: async (action, payload) => {
      wpCalls.push({ action, payload });
      if (action === 'get-state') {
        return {
          ok: true,
          studioBaseUrl: 'http://127.0.0.1:4567',
          studioToken: 'tok-auto',
          serverRunning: true,
          diagnostics: { serverRunning: true },
          config: { enabled: false, syncLightDarkSlot: false, slots: { dark: {}, light: {} }, library: { recent: [], favorites: [] } },
          steam: { authorized: true, authorizedRoot: 'D:/Steam/workshop/content/431960', scanned: false, items: [] },
        };
      }
      if (action === 'scan-steam') {
        return { ok: true, root: 'D:/Steam/workshop/content/431960', items: steamItems, stats: { total: 2, video: 1, scene: 1, web: 0, filtered: 0 } };
      }
      return { ok: true };
    },
    refresh: () => {},
    toast: () => {},
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(wpCalls.filter((c) => c.action === 'get-state').length, 1, 'hydrateOnce must fetch get-state');
  assert.equal(wpCalls.filter((c) => c.action === 'scan-steam').length, 1, 'authorized && !scanned must auto-trigger scan-steam once');
  const steamGrid = host.querySelector('[data-testid="prism-wp-steam-grid"]');
  assert.ok(steamGrid, 'Steam gallery grid must render in-place after auto scan-steam');
  assert.ok(host.querySelector('[data-testid="prism-wp-steam-item-2860663011"]'), 'Steam item 2860663011 card must render in-place');
  assert.ok(host.querySelector('[data-testid="prism-wp-steam-item-2999888777"]'), 'Steam item 2999888777 card must render in-place');
  assert.equal(store.getState().wallpaper.steam?.scanned, true, 'dock-store wallpaper.steam.scanned must update to true');
  assert.equal(store.getState().wallpaper.steam?.items?.length, 2, 'dock-store wallpaper.steam.items must populate');

  // Re-rendering must NOT trigger duplicate scan-steam
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(wpCalls.filter((c) => c.action === 'scan-steam').length, 1, 're-render must not duplicate scan-steam');

  // Clicking a Steam card while wallpaper is disabled must call select-steam with autoEnable: true
  host.querySelector('[data-testid="prism-wp-steam-item-2860663011"]')?.click();
  await new Promise((r) => setTimeout(r, 0));
  const selCall = wpCalls.find((c) => c.action === 'select-steam');
  assert.ok(selCall, 'clicking Steam card while disabled must invoke select-steam');
  assert.equal(selCall.payload.autoEnable, true);
  assert.equal(selCall.payload.workshopId, '2860663011');
});

test('14. Wave J: dock-tokens.css & dock-layout.css separate light-mode readable --accent from high-luminance prism blade/sheen tokens', () => {
  const tokensCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-tokens.css'), 'utf8');
  const layoutCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-layout.css'), 'utf8');
  assertCssHygiene(tokensCss, 'dock-tokens.css');
  assertCssHygiene(layoutCss, 'dock-layout.css');

  const extractBlock = (css, selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
    assert.ok(m, `Expected CSS block for ${selector}`);
    return m[1];
  };

  // Base :host declares the separated blade/glow/top-sheen token interface
  const hostBlock = extractBlock(tokensCss, ':host');
  assert.match(hostBlock, /--prism-blade:\s*var\(--accent\);/, ':host must declare --prism-blade');
  assert.match(hostBlock, /--prism-blade-glow:\s*var\(--accent-edge\);/, ':host must declare --prism-blade-glow');
  assert.match(hostBlock, /--prism-top-sheen:\s*linear-gradient\(/, ':host must declare --prism-top-sheen');

  // Light base & every light accent/skin override must keep low-L readable --accent
  // while supplying high-luminance white-core --prism-blade / --prism-blade-glow / --prism-top-sheen
  const lightSelectors = [
    ':host([data-theme="light"])',
    ':host([data-theme="light"][data-accent="prism"])',
    ':host([data-theme="light"][data-accent="glacier"])',
    ':host([data-theme="light"][data-accent="amber"])',
    ':host([data-theme="light"][data-accent="moss"])',
    ':host([data-theme="light"][data-accent="dusk"])',
    ':host([data-theme="light"][data-skin="lithos-demo"])',
  ];

  for (const sel of lightSelectors) {
    const body = extractBlock(tokensCss, sel);
    const accentL = body.match(/--accent:\s*oklch\((0\.\d+)/);
    assert.ok(accentL && Number(accentL[1]) <= 0.48, `${sel} --accent must stay readable low-luminance ink/fill (L <= 0.48)`);

    const blade = body.match(/--prism-blade:\s*([^;]+);/);
    assert.ok(blade, `${sel} must define dedicated --prism-blade`);
    assert.ok(blade[1].includes('rgba(255, 255, 255, 0.94)'), `${sel} --prism-blade must include white specular core`);
    const bladeLs = [...blade[1].matchAll(/oklch\((0\.\d+)/g)].map((m) => Number(m[1]));
    assert.ok(bladeLs.length >= 2 && bladeLs.every((l) => l >= 0.65), `${sel} --prism-blade color stops must remain high-luminance (L >= 0.65)`);

    const glowL = body.match(/--prism-blade-glow:\s*oklch\((0\.\d+)/);
    assert.ok(glowL && Number(glowL[1]) >= 0.65, `${sel} --prism-blade-glow must remain high-luminance (L >= 0.65)`);

    const sheen = body.match(/--prism-top-sheen:\s*([^;]+);/);
    assert.ok(sheen, `${sel} must define dedicated --prism-top-sheen`);
    assert.ok(sheen[1].includes('rgba(255, 255, 255, 0.95)'), `${sel} --prism-top-sheen must include white specular core`);
    const sheenLs = [...sheen[1].matchAll(/oklch\((0\.\d+)/g)].map((m) => Number(m[1]));
    assert.ok(sheenLs.length >= 2 && sheenLs.every((l) => l >= 0.65), `${sel} --prism-top-sheen prism stops must remain high-luminance (L >= 0.65)`);
  }

  // Layout pseudo-elements consume --prism-top-sheen and --prism-blade / --prism-blade-glow
  const topSheenRule = extractBlock(layoutCss, '.prism-dock::before');
  assert.match(topSheenRule, /background:\s*var\(--prism-top-sheen\);/, '.prism-dock::before must consume --prism-top-sheen');
  assert.match(topSheenRule, /opacity:\s*var\(--sheen-opacity\);/, '.prism-dock::before must consume --sheen-opacity');

  const railBladeRule = extractBlock(layoutCss, '.rail-btn.is-active::before');
  assert.match(railBladeRule, /background:\s*var\(--prism-blade\b/, '.rail-btn.is-active::before must consume --prism-blade');
  assert.match(railBladeRule, /box-shadow:\s*[^;]*var\(--prism-blade-glow\b/, '.rail-btn.is-active::before must consume --prism-blade-glow');
});

test('15. Wave M dual-zone gallery IA: Zone 1 light media & Zone 2 >65 scenes without 60-cap truncation, plus unsupported Steam web cards', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const wpCalls = [];
  const toasts = [];
  const steamItems = [];
  for (let i = 1; i <= 66; i += 1) {
    steamItems.push({ id: `v${i}`, title: `Light Video ${i}`, type: i % 2 === 0 ? 'video' : 'image', playable: i % 2 === 0, hasPreview: true });
  }
  for (let i = 1; i <= 67; i += 1) {
    steamItems.push({ id: `s${i}`, title: `Engine Scene ${i}`, type: 'scene', hasPreview: true });
  }
  steamItems.push({ id: 'w9001', title: 'Clock Web Wallpaper', type: 'web', hasPreview: true });

  const state = {
    config: { language: 'zh-CN' },
    resolvedTheme: 'dark',
    activeSubtab: 'gallery',
    wallpaper: {
      enabled: true,
      syncLightDarkSlot: false,
      studioBaseUrl: 'http://127.0.0.1:4567',
      studioToken: 'tok-m',
      config: {
        enabled: true,
        syncLightDarkSlot: false,
        slots: { dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' } }, light: {} },
        library: { recent: [], favorites: [] },
      },
      steam: {
        authorized: true,
        authorizedRoot: 'D:/Steam/workshop/content/431960',
        scanned: true,
        items: steamItems,
      },
    },
  };
  const ctx = {
    doc,
    win: sandbox,
    lang: 'zh-CN',
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    state,
    callWallpaper: async (action, payload) => { wpCalls.push({ action, payload }); return { ok: true }; },
    toast: (msg, tone) => toasts.push({ msg, tone }),
    refresh: () => {},
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);

  // Zone 1 hosts builtin worlds, local import, and ALL 66 Steam lightweight items (0 truncation)
  const zone1 = host.querySelector('[data-testid="prism-wp-zone-light"]');
  assert.ok(zone1, 'Zone 1 (lightweight) must render');
  assert.ok(zone1.querySelector('[data-testid="prism-wp-worlds-grid"]'), 'Zone 1 must include builtin worlds');
  assert.ok(zone1.querySelector('[data-testid="prism-wp-pick-btn"]'), 'Zone 1 must include local import');
  const lightGrid = zone1.querySelector('[data-testid="prism-wp-steam-light-grid"]');
  assert.ok(lightGrid, 'Zone 1 must render Steam lightweight media grid');
  assert.equal(lightGrid.querySelectorAll('.wp-card').length, 66, 'Zone 1 must render all 66 lightweight Steam items without 60-item cap');
  assert.ok(lightGrid.querySelector('[data-testid="prism-wp-steam-item-v66"]'), '66th lightweight Steam item must be present');

  // Zone 2 hosts ALL 67 Steam scene items (0 truncation) + unsupported web block at bottom
  const zone2 = host.querySelector('[data-testid="prism-wp-zone-engine"]');
  assert.ok(zone2, 'Zone 2 (Wallpaper Engine) must render');
  const sceneGrid = zone2.querySelector('[data-testid="prism-wp-steam-grid"]');
  assert.ok(sceneGrid, 'Zone 2 must render Steam scene grid');
  assert.equal(sceneGrid.querySelectorAll('.wp-card').length, 67, 'Zone 2 must render all 67 scene items without 60-item cap');
  assert.ok(sceneGrid.querySelector('[data-testid="prism-wp-steam-item-s67"]'), '67th scene item must be present');
  assert.equal(zone2.querySelector('[data-testid="prism-wp-steam-item-v1"]'), null, 'lightweight video items must NOT mix into Zone 2');

  // Steam web item renders in Zone 2 bottom block, explicitly marked unsupported & never mislabeled Image
  const webBlock = zone2.querySelector('[data-testid="prism-wp-steam-web-block"]');
  assert.ok(webBlock, 'Zone 2 must render Steam web unsupported block');
  const webCard = webBlock.querySelector('[data-testid="prism-wp-steam-item-w9001"]');
  assert.ok(webCard, 'Steam web card must render inside web block');
  assert.equal(webCard.classList.contains('is-unsupported'), true, 'web card must carry .is-unsupported');
  assert.equal(webCard.getAttribute('data-wp-unsupported'), 'web', 'web card must carry data-wp-unsupported="web"');
  assert.ok(webCard.textContent.includes('网页 · 暂不支持'), 'web card badge must explicitly say 网页 · 暂不支持');
  assert.equal(/图片|\bImage\b/.test(webCard.textContent), false, 'web card must NEVER be mislabeled as Image/图片');

  // Clicking web card must NOT call select-steam, only emit gentle warning toast
  webCard.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(wpCalls.filter((c) => c.action === 'select-steam').length, 0, 'clicking web card must not call select-steam');
  assert.ok(toasts.some((x) => x.tone === 'warn' && x.msg.includes('网页')), 'clicking web card must show gentle warning toast');

  // Clicking a lightweight Steam video card in Zone 1 immediately calls select-steam (no DLC required)
  lightGrid.querySelector('[data-testid="prism-wp-steam-item-v2"]').click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(wpCalls.filter((c) => c.action === 'select-steam' && c.payload?.workshopId === 'v2').length, 1);
  sandbox.__agPrismDockWpGallery?.disposeActive?.('test-cleanup');
});

test('16. Wave R Track 3: wallpaper tab incremental syncActiveSelection preserves .wp-card and <img> DOM nodes without rebuild', async () => {
  const wpCalls = [];
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
  ], {
    navigator: { language: 'zh-CN' },
  });

  const bridges = sandbox.__agPrismDockBridges;
  const uiKit = sandbox.__agPrismDockUiKit;
  const store = sandbox.__agPrismDockStore;
  const state = {
    open: true,
    activeTab: 'wallpaper',
    activeSubtab: 'gallery',
    lang: 'zh-CN',
    config: { language: 'zh-CN' },
    wallpaper: {
      enabled: true,
      studioBaseUrl: 'http://127.0.0.1:4567',
      studioToken: 'tok-inc',
      masterAssets: {
        'obsidian-caustics': { beauty: 'http://127.0.0.1:4567/masters/caustics.jpg' },
        'daylight-blinds': { beauty: 'http://127.0.0.1:4567/masters/daylight-blinds.avif' },
      },
      config: {
        enabled: true,
        slots: { dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' } }, light: {} },
        library: { recent: [], favorites: [] },
      },
      steam: { authorized: true, authorizedRoot: 'D:/Steam/431960', scanned: true, items: [{ id: 's1', title: 'Scene 1', type: 'scene', hasPreview: true }] },
    },
  };
  const ctx = {
    doc,
    win: sandbox,
    lang: 'zh-CN',
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    store,
    uiKit,
    state,
    callWallpaper: async (action, payload) => {
      wpCalls.push({ action, payload });
      if (action === 'save-config' && payload?.source) {
        state.wallpaper.config.slots.dark.source = payload.source;
        state.wallpaper.slots = state.wallpaper.config.slots;
      }
      if (action === 'save-config' && payload?.enabled !== undefined) {
        state.wallpaper.config.enabled = !!payload.enabled;
        state.wallpaper.enabled = !!payload.enabled;
      }
      return { ok: true, config: state.wallpaper.config };
    },
    refresh: () => {},
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);

  const stickyBefore = host.querySelector('[data-testid="prism-wp-sticky"]');
  assert.equal(stickyBefore.style.zIndex, '6', 'Mounted sticky card must align zIndex to 6');
  const cardCausticsBefore = host.querySelector('[data-testid="prism-wp-world-obsidian-caustics"]');
  const cardBlindsBefore = host.querySelector('[data-testid="prism-wp-world-daylight-blinds"]');
  const imgBlindsBefore = cardBlindsBefore.querySelector('img.wp-card-canvas');
  assert.ok(cardCausticsBefore && cardBlindsBefore && imgBlindsBefore, 'Builtin cards and <img> thumb must mount');
  assert.equal(cardCausticsBefore.classList.contains('is-selected'), true);
  assert.equal(cardBlindsBefore.getAttribute('aria-pressed'), 'false');

  // Switch selection to daylight-blinds: click triggers save-config + syncActiveSelection without tearing down DOM
  cardBlindsBefore.click();
  await new Promise((r) => setTimeout(r, 0));

  // Re-render with identical gallery topology signature must hit incremental fast path (0 DOM node replacement)
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  assert.strictEqual(host.querySelector('[data-testid="prism-wp-sticky"]'), stickyBefore, 'Sticky section must stay identical DOM node');
  assert.strictEqual(host.querySelector('[data-testid="prism-wp-world-obsidian-caustics"]'), cardCausticsBefore, '.wp-card node must be preserved across selection');
  assert.strictEqual(host.querySelector('[data-testid="prism-wp-world-daylight-blinds"]'), cardBlindsBefore, '.wp-card node must be preserved across selection');
  assert.strictEqual(cardBlindsBefore.querySelector('img.wp-card-canvas'), imgBlindsBefore, '<img> thumbnail node must NOT be destroyed/re-created on switch');
  assert.equal(cardCausticsBefore.classList.contains('is-selected'), false);
  assert.equal(cardCausticsBefore.getAttribute('aria-pressed'), 'false');
  assert.equal(cardBlindsBefore.classList.contains('is-selected'), true);
  assert.equal(cardBlindsBefore.getAttribute('aria-pressed'), 'true');

  // Toggle master off -> updates aria-checked & reset button in-place without rebuilding gallery cards
  const masterBtn = host.querySelector('[data-testid="prism-wp-master-enabled"]');
  const resetBtn = host.querySelector('.dock-reset-btn');
  assert.ok(resetBtn, 'Master reset button must mount');
  assert.equal(resetBtn.getAttribute('data-testid'), 'prism-dock-reset-wp.enabled');
  assert.equal(masterBtn.getAttribute('aria-checked'), 'true');
  assert.equal(resetBtn.hidden, false);
  masterBtn.click();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(masterBtn.getAttribute('aria-checked'), 'false');
  assert.equal(masterBtn.classList.contains('is-on'), false);
  assert.equal(resetBtn.hidden, true);
  assert.strictEqual(host.querySelector('[data-testid="prism-wp-world-daylight-blinds"]'), cardBlindsBefore);

  sandbox.__agPrismDockWpGallery?.disposeActive?.('test-cleanup');
});

test('17. Wave R Track 3: openDlcUninstallModal purgePrefs, 9-locale dlcUninstPurge hygiene, and pure-DOM humanError rendering', async () => {
  const dockCalls = [];
  const modalOpens = [];
  const toasts = [];
  let innerHtmlWrites = 0;

  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery.js',
    'dock-tab-wallpaper.js',
  ], {
    navigator: { language: 'zh-CN' },
  });

  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const n = origCreate(tag);
    Object.defineProperty(n, 'innerHTML', {
      configurable: true,
      get() { return ''; },
      set() { innerHtmlWrites += 1; },
    });
    return n;
  };

  const bridges = sandbox.__agPrismDockBridges;
  const uiKit = sandbox.__agPrismDockUiKit;
  const store = sandbox.__agPrismDockStore;
  const state = {
    open: true,
    activeTab: 'wallpaper',
    activeSubtab: 'gallery',
    lang: 'zh-CN',
    config: { language: 'zh-CN' },
    wallpaper: {
      enabled: true,
      studioBaseUrl: 'http://127.0.0.1:4567',
      studioToken: 'tok-dlc',
      config: { enabled: true, slots: { dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' } }, light: {} }, library: { recent: [], favorites: [] } },
      steam: { authorized: true, authorizedRoot: 'D:/Steam/431960', scanned: true, items: [{ id: 's1', title: 'Scene 1', type: 'scene', hasPreview: true }] },
    },
  };
  let nextUninstResp = { ok: true };
  let nextInstallResp = {
    ok: false,
    humanError: { what: '下载源连接失败', why: '本地代理拒绝连接', action: '检查代理或导入离线 ZIP' },
  };
  const ctx = {
    doc,
    win: sandbox,
    lang: 'zh-CN',
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    store,
    uiKit,
    state,
    toast: (msg, tone) => toasts.push({ msg, tone }),
    openModal: (cfg) => { modalOpens.push(cfg); return { close() {} }; },
    switchTab: () => {},
    refresh: () => {},
    callWallpaper: async () => ({ ok: true }),
    callDock: async (action, payload) => {
      dockCalls.push({ action, payload });
      if (action === 'dlc-status') return { ok: true, installed: false };
      if (action === 'dlc-uninstall') return nextUninstResp;
      if (action === 'dlc-install') return nextInstallResp;
      return { ok: true };
    },
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  const gal = sandbox.__agPrismDockWpGallery;

  // 1) Uninstall modal default purgePrefs === false
  const br = {
    GOLDEN_WORLDS: [],
    state,
    tx: (c, k, fb) => ctx.t(k) || fb || k,
    mk: (c, t, a, ch) => { const n = ctx.el(t, a || {}); if (a?.class) n.className = a.class; if (Array.isArray(ch)) for (const x of ch) if (x && typeof x === 'object') n.appendChild(x); return n; },
    clearNode: (e) => { while (e?.firstChild) e.removeChild(e.firstChild); },
    baseName: (p) => String(p || '').split(/[/\\]/).pop() || '',
    normPath: (p) => String(p || '').trim().replace(/\\/g, '/').toLowerCase(),
    buildThumbUrl: () => '',
    getWp: () => ({ wp: state.wallpaper, cfg: state.wallpaper.config }),
    getSlotCfg: (c) => c.slots.dark,
    onDlcStateChanged: () => {},
  };
  gal.openDlcUninstallModal(ctx, br);
  assert.equal(modalOpens.length, 1);
  const cb1 = modalOpens[0].content.querySelector('[data-testid="prism-wp-dlc-purge-prefs"]');
  assert.ok(cb1, 'openDlcUninstallModal must render purgePrefs checkbox');
  assert.equal(cb1.checked, false, 'purgePrefs checkbox must default to unchecked');
  assert.equal(await modalOpens[0].onConfirm(), true);
  assert.deepEqual({ ...(dockCalls.find((x) => x.action === 'dlc-uninstall')?.payload) }, {
    packId: 'wallpaper-scene-engine',
    id: 'wallpaper-scene-engine',
    purgePrefs: false,
  });

  // 2) Checked purgePrefs=true + humanError { what, why, action } pure-DOM failure banner
  dockCalls.length = 0;
  nextUninstResp = {
    ok: false,
    humanError: { what: '卸载未完成', why: '场景扩展目录被占用', action: '先停止活跃场景后重试' },
  };
  gal.openDlcUninstallModal(ctx, br);
  const m2 = modalOpens[1];
  const cb2 = m2.content.querySelector('[data-testid="prism-wp-dlc-purge-prefs"]');
  cb2.checked = true;
  assert.equal(await m2.onConfirm(), false, 'Failed dlc-uninstall must return false to keep modal open');
  assert.equal(dockCalls[0].payload.purgePrefs, true, 'purgePrefs=true must pass through to callDock');
  const errBox = m2.content.querySelector('.dock-form-error');
  assert.equal(errBox.querySelector('.err-what')?.textContent, '卸载未完成');
  assert.equal(errBox.querySelector('.err-why')?.textContent, '场景扩展目录被占用');
  assert.equal(errBox.querySelector('.err-action')?.textContent, '先停止活跃场景后重试');

  // 3) Install banner failure humanError rendering in Zone 2
  const instBtn = host.querySelector('[data-testid="prism-wp-scene-dlc-install"]');
  assert.ok(instBtn);
  instBtn.click();
  await new Promise((r) => setTimeout(r, 20));
  const dlcErr = host.querySelector('[data-testid="prism-wp-dlc-error"]');
  assert.ok(dlcErr, 'Failed dlc-install must render pure-DOM humanError block');
  assert.equal(dlcErr.querySelector('.err-what')?.textContent, '下载源连接失败');
  assert.equal(dlcErr.querySelector('.err-why')?.textContent, '本地代理拒绝连接');
  assert.equal(dlcErr.querySelector('.err-action')?.textContent, '检查代理或导入离线 ZIP');
  assert.equal(innerHtmlWrites, 0, 'Must have 0 innerHTML writes across humanError and modal DOM');

  // 4) Verify 9-locale dlcUninstPurge completeness & hygiene in dock-wp-gallery.js
  const galSrc = fs.readFileSync(path.join(DOCK_DIR, 'dock-wp-gallery.js'), 'utf8');
  const CANON9 = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
  const NON_CJK = ['en', 'ko', 'es', 'fr', 'de', 'tr'];
  assert.ok(galSrc.includes('同时清除个人场景调参偏好'), 'zh-CN dlcUninstPurge copy must match spec');
  assert.ok(galSrc.includes('同時清除個人場景調參偏好'), 'zh-TW dlcUninstPurge copy must match spec');
  for (const loc of CANON9) {
    const m = galSrc.match(new RegExp(`['"]?${loc}['"]?\\s*:\\s*'((?:\\\\.|[^'\\\\])*)'`));
    assert.ok(m, `Missing locale row for ${loc} in dock-wp-gallery.js`);
    const cols = m[1].replace(/\\'/g, "'").split('|');
    assert.equal(cols.length, 35, `Locale row ${loc} must match 35 pipe-delimited keys`);
    const purgeText = cols[29];
    assert.ok(purgeText && purgeText.trim().length > 0, `${loc} dlcUninstPurge must be non-empty`);
    if (NON_CJK.includes(loc)) {
      assert.equal(/[\u3400-\u9FFF\uF900-\uFAFF]/.test(purgeText), false, `CJK Hanzi leaked in ${loc} dlcUninstPurge`);
    }
    assert.equal(/octopath|八方旅人/i.test(m[1]), false, `Forbidden game term found in ${loc}`);
  }

  sandbox.__agPrismDockWpGallery?.disposeActive?.('test-cleanup');
});

test('18. F1 v2.1 UI/UX: resize handle width persistence, 9-locale seg reflow, undo-first module tree & shuttle', async () => {
  const dockCalls = [];
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-appearance.js',
    'dock-tab-workspace.js',
    'dock-tab-system-modules.js',
    'dock-tab-system-about.js',
    'dock-tab-system.js',
    'dock-host-trigger.js',
    'dock-shell.js',
  ], {
    navigator: { language: 'zh-CN' },
    MutationObserver: class { observe() {} disconnect() {} },
    addEventListener() {},
    removeEventListener() {},
    __agPrismDockCall(raw) {
      const req = JSON.parse(raw);
      dockCalls.push(req);
      if (req.action === 'dock-set-width') {
        sandbox.__agPrismDockResolve?.(req.id, { ok: true, dockWidthPx: req.payload.widthPx, config: { features: { dockWidthPx: req.payload.widthPx } } });
      } else if (req.action === 'modules-catalog') {
        sandbox.__agPrismDockResolve?.(req.id, {
          ok: true,
          modules: [
            { id: 'wallpaper', group: 'standalone', enabled: false, tags: ['zero', 'gpu'], attachedDlcs: [{ id: 'wallpaper-scene-engine', parentModule: 'wallpaper', installed: true, enabled: false, sleeping: true, sizeBytes: 26214400 }] },
            { id: 'telemetry', group: 'embedded', enabled: true, tags: ['dom'], attachedDlcs: [] },
          ],
        });
      } else if (req.action === 'dlc-state') {
        sandbox.__agPrismDockResolve?.(req.id, { ok: true, showDownloadableContent: false, installed: [{ id: 'wallpaper-scene-engine', installed: true, sleeping: true }], packs: [{ id: 'wallpaper-scene-engine', installed: true, sleeping: true }, { id: 'periodic-keyboard-3d', installed: false }] });
      } else if (req.action === 'dlc-set-enabled') {
        sandbox.__agPrismDockResolve?.(req.id, { ok: true, id: req.payload.packId, autoEnabledParent: 'wallpaper', config: { hiddenDockTabs: '' } });
      } else {
        sandbox.__agPrismDockResolve?.(req.id, { ok: true });
      }
    },
  });

  const compCss = fs.readFileSync(path.join(DOCK_DIR, 'dock-components.css'), 'utf8');
  assert.ok(compCss.includes('@container dock-main (max-width: 440px)'), 'dock-components.css must include @container dock-main narrow reflow rule');
  assert.ok(compCss.includes('.dock-human-error') && compCss.includes('.prism-shuttle-pulse'), 'dock-components.css must style humanError and shuttle pulse');

  const dock = sandbox.__agPrismDock;
  dock.open({ tab: 'appearance' });
  const hostEl = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  const shadow = hostEl.shadowRoot || hostEl;
  assert.ok(shadow.querySelector('.dock-resize-handle'), 'Dock must mount .dock-resize-handle');

  assert.equal(typeof sandbox.__agPrismDockShuttle?.open, 'function', '__agPrismDockShuttle.open must exist');
  sandbox.__agPrismDockShuttle.open({ tab: 'workspace', subTab: 'models', fieldId: 'effortMemory' });
  assert.equal(dock.getState().activeTab, 'workspace');
  assert.equal(dock.getState().activeSubtab, 'models');
  const modPanel = shadow.querySelector('[data-ws-subtab="models"]');
  assert.ok(modPanel && !modPanel.hidden, 'shuttle must activate workspace models subtab');

  dock.switchTab('system', 'modules');
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(dockCalls.some((c) => c.action === 'modules-catalog' || c.action === 'dlc-state'), 'Modules tab must query catalog/DLC state');

  const errCard = sandbox.__agPrismDockUiKit.createHumanErrorCard(
    { doc, win: sandbox, el: sandbox.__agPrismDockBridges.createEl(doc), bridges: sandbox.__agPrismDockBridges, state: { lang: 'zh-CN' } },
    { humanError: { code: 'auth_invalid', what: '认证失败', why: 'API Key 无效', action: '请检查密钥', actionId: 'review-key' } }
  );
  assert.equal(errCard.querySelector('.err-what')?.textContent, '认证失败');
  assert.equal(errCard.querySelector('.err-why')?.textContent, 'API Key 无效');
  assert.equal(errCard.querySelector('.err-action')?.textContent, '请检查密钥');
  assert.ok(errCard.querySelector('[data-error-action="review-key"]'), 'human error card must render action button');
  dock.destroy();
});

test('19. F2 Item 4: Wallpaper 3 flat subtabs (conditional Scene), local search + source pills + clear, remove-recent 6s Undo, light-slot optics reset & showDownloadableContent gate', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js',
    'dock-wp-gallery-filter.js',
    'dock-wp-gallery.js',
    'dock-we-props.js',
    'dock-tab-wallpaper.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const wpCalls = [];
  const dockCalls = [];
  const toasts = [];
  const state = {
    open: true,
    activeTab: 'wallpaper',
    activeSubtab: 'gallery',
    lang: 'zh-CN',
    resolvedTheme: 'light',
    config: { language: 'zh-CN', showDownloadableContent: false },
    wallpaper: {
      enabled: true,
      syncLightDarkSlot: false,
      studioBaseUrl: 'http://127.0.0.1:4567',
      studioToken: 'tok-f2',
      config: {
        enabled: true,
        syncLightDarkSlot: false,
        showDownloadableContent: false,
        slots: {
          dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' }, blurPx: 10, exposure: 0.48 },
        },
        library: {
          recent: [{ id: 'rec-1', name: 'Sunset Local.jpg', path: 'D:/wp/sunset.jpg', kind: 'image' }],
          favorites: ['builtin:daylight-blinds'],
        },
      },
      steam: {
        authorized: true,
        authorizedRoot: 'D:/Steam/431960',
        scanned: true,
        items: [
          { id: 'v101', title: 'Ocean Wave Video', type: 'video', playable: true, hasPreview: true },
          { id: 's202', title: 'Cyber City Scene', type: 'scene', hasPreview: true },
        ],
      },
    },
  };
  let subtabSeen = 'gallery';
  const ctx = {
    doc,
    win: sandbox,
    lang: 'zh-CN',
    store: sandbox.__agPrismDockStore,
    uiKit: sandbox.__agPrismDockUiKit,
    bridges,
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    state,
    onSubtabChange: (s) => { subtabSeen = s; state.activeSubtab = s; },
    toast: (msg, opts) => toasts.push({ msg, opts }),
    showHumanError: (err, o) => bridges.showHumanError(err, { ctx, ...o }),
    disableModuleWithUndo: (o) => bridges.disableModuleWithUndo({ ctx, ...o }),
    refresh: () => {},
    switchTab: () => {},
    callDock: async (action, payload) => {
      dockCalls.push({ action, payload });
      if (action === 'dlc-state') return { ok: true, installed: [], packs: [{ id: 'wallpaper-scene-engine', installed: false }] };
      if (action === 'module-disable') return { ok: true, moduleId: payload.moduleId, undoToken: 'undo-wp-1', config: { hiddenDockTabs: 'wallpaper' } };
      if (action === 'module-undo') return { ok: true, moduleId: 'wallpaper', enabled: true, config: { hiddenDockTabs: '' } };
      return { ok: true };
    },
    callWallpaper: async (action, payload) => {
      wpCalls.push({ action, payload });
      if (action === 'remove-recent') return { ok: true, id: payload.id, removed: true, undoToken: 'undo-rec-1', recent: [] };
      if (action === 'restore-recent') return { ok: true, restored: true, id: 'rec-1', recent: state.wallpaper.config.library.recent };
      if (action === 'reset-optics-field') return { ok: true, config: state.wallpaper.config };
      return { ok: true, config: state.wallpaper.config };
    },
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  await new Promise((r) => setTimeout(r, 15));

  assert.equal(host.querySelector('[data-testid="prism-wp-current-strip"]')?.getAttribute('data-slot'), 'dark');
  assert.equal(host.querySelector('[data-testid="prism-wp-subtab-scene"]'), null, 'Scene subtab must stay hidden for non-scene wallpaper');
  assert.equal(host.querySelector('[data-testid="prism-wp-dlc-strip"]'), null, 'showDownloadableContent=false must suppress promo DLC strip in Gallery');

  const searchInp = host.querySelector('[data-testid="prism-wp-gallery-search"]');
  assert.ok(searchInp, 'Gallery local search input must render');
  searchInp.value = 'Ocean Wave';
  searchInp.dispatchEvent({ type: 'input', target: searchInp });
  assert.equal(host.querySelector('[data-testid="prism-wp-steam-item-v101"]').hidden, false);
  assert.equal(host.querySelector('[data-testid="prism-wp-world-obsidian-caustics"]').hidden, true);

  searchInp.value = 'NoSuchWallpaperXYZ';
  searchInp.dispatchEvent({ type: 'input', target: searchInp });
  const clearBtn = host.querySelector('[data-testid="prism-wp-filter-clear"]');
  assert.ok(clearBtn, 'Zero-result filter must render Clear Filters button');
  clearBtn.click();
  assert.equal(searchInp.value, '', 'Clear Filters must reset search query');
  assert.equal(host.querySelector('[data-testid="prism-wp-world-obsidian-caustics"]').hidden, false);

  host.querySelector('[data-testid="prism-wp-filter-fav"]').click();
  assert.equal(host.querySelector('[data-testid="prism-wp-world-daylight-blinds"]').hidden, false);
  assert.equal(host.querySelector('[data-testid="prism-wp-world-obsidian-caustics"]').hidden, true);
  host.querySelector('[data-testid="prism-wp-filter-all"]').click();

  const rmBtn = host.querySelector('[data-testid="prism-wp-remove-recent-rec-1"]');
  assert.ok(rmBtn, 'Recent card remove button must render');
  rmBtn.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(wpCalls.some((c) => c.action === 'remove-recent' && c.payload.id === 'rec-1'));
  const recToast = toasts.find((t) => Array.isArray(t.opts?.actions) && t.opts.durationMs === 6000);
  assert.ok(recToast, 'remove-recent must emit 6s Undo Toast');
  await recToast.opts.actions[0].onClick();
  assert.ok(wpCalls.some((c) => c.action === 'restore-recent' && c.payload.undoToken === 'undo-rec-1'));

  host.querySelector('[data-testid="prism-wp-subtab-optics"]').click();
  const blurReset = host.querySelectorAll('button').find((b) => b.getAttribute('data-reset-key') === 'wp.blurPx');
  assert.ok(blurReset && !blurReset.hidden, 'single-slot modified blurPx=10 must show reset glyph');
  blurReset.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(wpCalls.some((c) => c.action === 'reset-optics-field' && c.payload.field === 'blurPx' && c.payload.slotKey === 'dark'));

  state.wallpaper.config.slots.dark.source = { kind: 'steam', steamId: 's202' };
  state.activeSubtab = 'scene';
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  assert.ok(host.querySelector('[data-testid="prism-wp-subtab-scene"]'), 'Scene subtab must appear when scene wallpaper is active');
  assert.ok(host.querySelector('[data-testid="prism-wp-scene-dlc-hidden"]'), 'Scene tab must show gentle hidden-DLC hint when showDownloadableContent=false');
  assert.ok(host.querySelector('[data-testid="prism-wp-scene-zip-input"]'), 'Scene tab must still allow offline ZIP import');

  state.wallpaper.config.slots.dark.source = { kind: 'builtin', builtinId: 'obsidian-caustics' };
  sandbox.__agPrismDockModules.wallpaper.render(host, ctx);
  assert.equal(subtabSeen, 'gallery', 'Switching active wallpaper to non-scene must auto-fallback from Scene to Gallery');
  assert.equal(host.querySelector('[data-testid="prism-wp-subtab-scene"]'), null);

  host.querySelector('[data-testid="prism-wp-disable-btn"]').click();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(dockCalls.some((c) => c.action === 'module-disable' && c.payload.moduleId === 'wallpaper'));
  sandbox.__agPrismDockWpGallery?.disposeActive?.('test-cleanup');
});

test('20. F2 Item 5: Workspace 3 scenario subtabs, smooth .ws-subparams collapse, sleeping 3D DLC wake & search subTab/fieldId parity', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-workspace.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const dockCalls = [];
  const state = {
    lang: 'zh-CN',
    activeSubtab: 'telemetry',
    dlcState: {
      packs: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: true }],
      installed: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: true }],
    },
    config: {
      language: 'zh-CN',
      showDownloadableContent: false,
      telemetryModule: 'auto',
      telemetryQuotaMode: 'compact',
      periodicModelPicker: 'standard',
      effortSliderModule: 'auto',
      effortMemory: 'on',
      sidebarRestyle: true,
      sidebarCompact: false,
      projectPartitions: 'on',
      omniModule: 'on',
      linkTarget: 'builtin',
      sidebarStudio: 'on',
    },
  };
  const ctx = {
    doc, win: sandbox, lang: 'zh-CN',
    uiKit: sandbox.__agPrismDockUiKit,
    bridges,
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    state,
    onSubtabChange: (s) => { state.activeSubtab = s; },
    patchConfig: (p) => { Object.assign(state.config, p); return Promise.resolve({ ok: true }); },
    callDock: async (action, payload) => { dockCalls.push({ action, payload }); return { ok: true }; },
    toast: () => {},
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.workspace.render(host, ctx);

  const bTel = host.querySelector('[data-testid="prism-ws-subtab-telemetry"]');
  const bMod = host.querySelector('[data-testid="prism-ws-subtab-models"]');
  const bSide = host.querySelector('[data-testid="prism-ws-subtab-sidebar"]');
  assert.ok(bTel && bMod && bSide, 'Workspace must render 3 scenario subtabs');
  assert.equal(host.querySelector('[data-ws-subtab="telemetry"]').hidden, false);
  assert.equal(host.querySelector('[data-ws-subtab="models"]').hidden, true);
  assert.equal(host.querySelector('[data-ws-subtab="sidebar"]').hidden, true);

  host.querySelector('[data-prism-key="telemetryModule"]').querySelector('[data-value="off"]').click();
  assert.equal(host.querySelector('[data-ws-subparams="telemetry"]').getAttribute('data-collapsed'), '1');

  bMod.click();
  assert.equal(host.querySelector('[data-ws-subtab="models"]').hidden, false);
  const wakeBtn = host.querySelector('[data-prism-action="dlc-wake"]');
  assert.ok(wakeBtn, 'Sleeping installed 3D DLC must expose Wake button even when showDownloadableContent=false');
  wakeBtn.click();
  await new Promise((r) => setTimeout(r, 10));
  assert.ok(dockCalls.some((c) => c.action === 'dlc-set-enabled' && c.payload.packId === 'periodic-keyboard-3d' && c.payload.enabled === true));

  host.querySelector('[data-prism-key="effortSliderModule"]').querySelector('[data-value="off"]').click();
  assert.equal(host.querySelector('[data-ws-subparams="effortSliderModule"]').getAttribute('data-collapsed'), '1');

  bSide.click();
  assert.equal(host.querySelector('[data-ws-subtab="sidebar"]').hidden, false);
  host.querySelector('[data-prism-key="omniModule"]').querySelector('.prism-switch').click();
  assert.equal(host.querySelector('[data-ws-subparams="omniModule"]').getAttribute('data-collapsed'), '1');

  const items = sandbox.__agPrismDockModules.workspace.getSearchItems(ctx);
  assert.ok(items.length >= 17);
  for (const it of items) {
    assert.ok(['telemetry', 'models', 'sidebar'].includes(it.subTab), `search item ${it.key} must specify valid subTab`);
    assert.equal(it.subtab, it.subTab);
    assert.equal(it.fieldId, it.key);
  }
});

test('21. F2 Item 6: AI isolated draft + sanitizer + fetch-models race + key mask/eye/copy + Ctrl+S validate-and-save + Frecency rebound/degraded Undo + Clear Keys count', async () => {
  const { doc, sandbox } = loadDockScripts([
    'dock-i18n-cjk.js',
    'dock-i18n-latin.js',
    'dock-bridges.js',
    'dock-store.js',
    'dock-ui-kit.js',
    'dock-tab-ai-profiles.js',
    'dock-tab-ai.js',
  ]);
  const bridges = sandbox.__agPrismDockBridges;
  const profMod = sandbox.__agPrismDockAiProfiles;

  assert.equal(profMod.stripZeroWidth(' \u200Bsk-test\uFEFF '), 'sk-test');
  assert.equal(profMod.normalizeBaseUrl(' \u200Bapi.openai.com/v1 '), 'https://api.openai.com/v1');
  assert.equal(profMod.normalizeBaseUrl('localhost:11434/v1'), 'http://localhost:11434/v1');
  assert.equal(profMod.normalizeBaseUrl('127.0.0.1:8080'), 'http://127.0.0.1:8080');
  assert.equal(profMod.maskApiKey('sk-1234567890abcdef9f2a'), 'sk-...9f2a');

  const dockCalls = [];
  const toasts = [];
  const modals = [];
  const dirtyGuards = new Map();
  let copiedText = '';
  sandbox.navigator = { clipboard: { writeText: async (s) => { copiedText = s; } } };

  let profiles = [
    { id: 'p1', name: 'Primary DeepSeek', protocol: 'openai-compat', baseUrl: 'https://api.deepseek.com/v1', apiKey: 'sk-...1111', hasApiKey: true, defaultModel: 'deepseek-chat', enabled: true, usedBy: ['thought', 'suggester', 'promptEnhancer'] },
    { id: 'p2', name: 'Backup Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com', apiKey: 'AIz...2222', hasApiKey: true, defaultModel: 'gemini-2.5-flash', enabled: true, usedBy: [] },
  ];
  let bindings = {
    thought: { mode: 'llm', profileId: 'p1', modelOverride: '' },
    suggester: { enabled: true, profileId: 'p1', modelOverride: '' },
    promptEnhancer: { enabled: true, profileId: 'p1', modelOverride: '' },
  };
  let validateShouldFail = true;
  const fetchResolvers = [];

  const state = { lang: 'zh-CN', config: { language: 'zh-CN', thoughtTranslate: 'ai' } };
  const ctx = {
    doc, win: sandbox, lang: 'zh-CN',
    uiKit: sandbox.__agPrismDockUiKit,
    bridges,
    el: bridges.createEl(doc),
    t: bridges.createTranslator(state, { doc, win: sandbox }),
    state,
    toast: (msg, opts) => toasts.push({ msg, opts }),
    showHumanError: (err, o) => bridges.showHumanError(err, { ctx, ...o }),
    disableModuleWithUndo: (o) => bridges.disableModuleWithUndo({ ctx, ...o }),
    openModal: (cfg) => { modals.push(cfg); return { close() {} }; },
    registerDirtyGuard: (tab, fn) => { dirtyGuards.set(tab, fn); return () => dirtyGuards.delete(tab); },
    patchConfig: (p) => { Object.assign(state.config, p); return Promise.resolve({ ok: true }); },
    refresh: () => {},
    callDock: async (action, payload) => {
      dockCalls.push({ action, payload });
      if (action === 'host-bridge-probe') return { ok: true, probe: { entries: [{ id: 'showThinking', found: true, status: 'READY', checked: true }] } };
      if (action === 'llm-state') return { ok: true, profiles, bindings };
      if (action === 'llm-fetch-models') return new Promise((resolve) => { fetchResolvers.push(resolve); });
      if (action === 'llm-validate-and-save') {
        if (validateShouldFail) return { ok: false, humanError: { code: 'auth_invalid', what: '认证失败', why: 'API Key 无效', action: '请检查密钥', actionId: 'review-key' } };
        const saved = { ...payload.profile, id: payload.profile.id || 'p3', hasApiKey: true, enabled: true };
        profiles = [...profiles, saved];
        return { ok: true, profile: saved, state: { profiles, bindings } };
      }
      if (action === 'llm-delete-profile') {
        const rem = profiles.filter((p) => p.id !== payload.id);
        profiles = rem;
        if (rem.length > 0) {
          bindings = {
            thought: { mode: 'llm', profileId: rem[0].id, modelOverride: '' },
            suggester: { enabled: true, profileId: rem[0].id, modelOverride: '' },
            promptEnhancer: { enabled: true, profileId: rem[0].id, modelOverride: '' },
          };
          return { ok: true, deletedId: payload.id, undoToken: 'undo-rebound-1', fallbackSummary: { rebound: { thought: rem[0].id, suggester: rem[0].id, promptEnhancer: rem[0].id }, degraded: {} }, state: { profiles, bindings } };
        }
        bindings = {
          thought: { mode: 'machine', profileId: '', modelOverride: '' },
          suggester: { enabled: false, profileId: '', modelOverride: '', status: 'PAUSED_NEEDS_PROFILE' },
          promptEnhancer: { enabled: false, profileId: '', modelOverride: '', status: 'PAUSED_NEEDS_PROFILE' },
        };
        return { ok: true, deletedId: payload.id, undoToken: 'undo-degrade-1', fallbackSummary: { rebound: {}, degraded: { thought: 'machine', suggester: 'PAUSED_NEEDS_PROFILE', promptEnhancer: 'PAUSED_NEEDS_PROFILE' } }, state: { profiles, bindings } };
      }
      if (action === 'llm-undo-delete') {
        profiles = [{ id: 'p2', name: 'Backup Gemini', protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com', apiKey: 'AIz...2222', hasApiKey: true, defaultModel: 'gemini-2.5-flash', enabled: true }];
        bindings = {
          thought: { mode: 'llm', profileId: 'p2', modelOverride: '' },
          suggester: { enabled: true, profileId: 'p2', modelOverride: '' },
          promptEnhancer: { enabled: true, profileId: 'p2', modelOverride: '' },
        };
        return { ok: true, restoredId: 'p2', state: { profiles, bindings } };
      }
      return { ok: true };
    },
  };

  const host = doc.createElement('div');
  sandbox.__agPrismDockModules.ai.render(host, ctx);
  await new Promise((r) => setTimeout(r, 20));

  host.querySelector('[data-dock-action="llm-add-profile"]').click();
  const editor = host.querySelector('[data-testid="prism-ai-profile-editor"]');
  assert.ok(editor, 'Inline draft editor must mount');
  assert.equal(host.querySelector('[data-testid="prism-ai-unsaved-badge"]').hidden, true, 'Clean draft hides Unsaved badge');

  const nameInp = editor.querySelector('[data-dock-field="name"]');
  const urlInp = editor.querySelector('[data-dock-field="baseUrl"]');
  const keyInp = editor.querySelector('[data-dock-field="apiKey"]');
  const modelInp = editor.querySelector('[data-dock-field="defaultModel"]');

  nameInp.value = ' \u200BMy OpenAI\uFEFF ';
  nameInp.dispatchEvent({ type: 'blur' });
  assert.equal(nameInp.value, 'My OpenAI');
  urlInp.value = ' \u200Bapi.example.com/v1 ';
  urlInp.dispatchEvent({ type: 'blur' });
  assert.equal(urlInp.value, 'https://api.example.com/v1');
  keyInp.value = 'sk-abcdef1234569f2a';
  keyInp.dispatchEvent({ type: 'input' });
  assert.equal(host.querySelector('[data-testid="prism-ai-unsaved-badge"]').hidden, false, 'Dirty draft must display Unsaved badge');
  assert.equal(dirtyGuards.get('ai')?.(), true, 'registerDirtyGuard("ai") must report dirty=true');

  assert.equal(editor.querySelector('[data-testid="prism-ai-key-mask"]').textContent, 'sk-...9f2a');
  const eyeBtn = editor.querySelector('[data-dock-action="toggle-key-visibility"]');
  eyeBtn.click();
  assert.equal(keyInp.type, 'text');
  eyeBtn.click();
  assert.equal(keyInp.type, 'password');
  editor.querySelector('[data-dock-action="copy-api-key"]').click();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(copiedText, 'sk-abcdef1234569f2a');

  const fetchBtn = editor.querySelector('[data-dock-action="llm-fetch-models"]');
  fetchBtn.click();
  fetchBtn.click();
  await Promise.resolve();
  assert.equal(fetchResolvers.length, 1, 'In-flight double-click lock must block duplicate llm-fetch-models');
  fetchResolvers[0]({ ok: true, models: ['gpt-4o-mini', 'o3-mini'] });
  await new Promise((r) => setTimeout(r, 10));
  const modelSel = editor.querySelector('[data-testid="prism-ai-model-select"]');
  assert.ok(modelSel && modelSel.querySelectorAll('option').length === 2);
  assert.equal(modelInp.value, 'gpt-4o-mini', 'Auto-selects first fetched model while keeping manual input editable');

  editor.dispatchEvent({ type: 'keydown', key: 'Escape', code: 'Escape' });
  assert.equal(modals.length, 1, 'Dirty Esc must open retention guard modal');
  assert.equal(modals[0].actions.length, 3, 'Retention guard must expose Stay / Discard / Verify, Save & Leave');

  editor.dispatchEvent({ type: 'keydown', key: 's', ctrlKey: true });
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(dockCalls.some((c) => c.action === 'llm-validate-and-save'));
  assert.equal(nameInp.value, 'My OpenAI', 'Failed validation must NEVER clear draft');
  assert.equal(editor.querySelector('[data-testid="prism-ai-editor-error"]')?.querySelector('.err-what')?.textContent, '认证失败');

  validateShouldFail = false;
  editor.querySelector('[data-dock-action="llm-validate-and-save"]').click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(host.querySelector('[data-testid="prism-ai-profile-editor"]'), null, 'Successful save must close editor');
  assert.equal(dirtyGuards.has('ai'), false, 'Successful save must unregister dirty guard');

  host.querySelector('[data-dock-action="clear-all-api-keys"]').click();
  const clearModal = modals.at(-1);
  assert.ok(clearModal && clearModal.confirmText.includes('3'), 'Clear All API Keys confirm button must state exact profile count (3)');

  const modalsBeforeDel = modals.length;
  host.querySelector('[data-dock-action="llm-delete-profile"][data-profile-id="p1"]').click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(modals.length, modalsBeforeDel, 'Deleting profile must NOT block with a modal');
  const reboundToast = toasts.at(-1);
  assert.ok(reboundToast.msg.includes('Backup Gemini'), 'Rebound toast must name the fallback profile');
  assert.equal(reboundToast.opts.durationMs, 6000);

  profiles = [profiles[0]];
  host.querySelector('[data-dock-action="llm-delete-profile"][data-profile-id="p2"]').click();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(host.querySelector('[data-testid="prism-ai-thought-fallback"]'), 'Thought must display free local fallback badge');
  assert.ok(host.querySelector('[data-paused-feature="suggester"]')?.querySelector('[data-dock-action="choose-profile-cta"]'), 'Suggester must render paused Choose Account CTA');
  assert.equal(host.querySelector('[data-dock-feature="promptEnhancer"]'), null, 'Unimplemented Prompt Enhancer placeholder must be hidden');
  assert.equal(host.querySelector('[data-paused-feature="promptEnhancer"]'), null, 'Prompt Enhancer paused banner must not render');

  const degToast = toasts.at(-1);
  await degToast.opts.actions[0].onClick();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(dockCalls.some((c) => c.action === 'llm-undo-delete' && c.payload.undoToken === 'undo-degrade-1'));
  assert.equal(host.querySelector('[data-paused-feature="suggester"]'), null, 'Undo must clear paused state');
});

test('22. H2 Audit-Zero regressions: AI modal inline dirty confirm & copy guard, decouple redraw, WP card role/dedupe/slot isolation, Appearance dlcEpoch, WS 3D modal, System routing & real actions', async () => {
  const { doc, sandbox: win } = loadDockScripts([
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js',
    'dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js',
    'dock-tab-appearance.js', 'dock-tab-wallpaper-optics.js', 'dock-wp-gallery-filter.js',
    'dock-wp-gallery.js', 'dock-tab-wallpaper.js', 'dock-we-props-parser.js', 'dock-we-props.js',
    'dock-tab-workspace.js', 'dock-tab-ai-profiles.js', 'dock-tab-ai.js',
    'dock-tab-system-modules.js', 'dock-tab-system-about.js', 'dock-tab-system.js',
    'dock-host-trigger.js', 'dock-shell.js',
  ]);

  const bridges = win.__agPrismDockBridges;
  const profilesMod = win.__agPrismDockAiProfiles;
  const aiMod = win.__agPrismDockModules.ai;
  const wpMod = win.__agPrismDockModules.wallpaper;
  const filterMod = win.__agPrismDockWpGalleryFilter;
  const appMod = win.__agPrismDockModules.appearance;
  const wsMod = win.__agPrismDockModules.workspace;
  const sysMod = win.__agPrismDockModules.system;

  // 1) AI modal dirty cancel renders inline confirm bar instead of opening a second overlapping modal,
  //    and copy button is disabled when editing saved profile without newly typed plaintext
  let copiedText = '';
  win.navigator = { ...(win.navigator || {}), clipboard: { writeText: async (txt) => { copiedText = txt; } } };
  const openedModals = [];
  const baseCtx = {
    doc, win, lang: 'zh-CN', state: { lang: 'zh-CN', config: { language: 'zh-CN' } },
    el: bridges.createEl(doc), t: bridges.createTranslator({ lang: 'zh-CN' }),
    bridges, uiKit: win.__agPrismDockUiKit, store: win.__agPrismDockStore,
    toast() {}, showHumanError() {}, registerDirtyGuard: () => () => {}, onTabCleanup: () => () => {},
    openModal(o) { openedModals.push(o); return { close() {} }; },
    callDock: async () => ({ ok: true }),
  };
  profilesMod.openProfileModal(baseCtx, { id: 'p1', name: 'Saved', protocol: 'openai-compat', baseUrl: 'https://api.example.com/v1', apiKey: 'sk-...9f2a', hasApiKey: true }, () => {});
  assert.equal(openedModals.length, 1);
  const modalBody = openedModals[0].content;
  const copyBtn = modalBody.querySelector('[data-dock-action="copy-api-key"]');
  assert.equal(copyBtn.disabled, true, 'Copy button must be disabled when only masked server key exists');
  copyBtn.click();
  assert.equal(copiedText, '', 'Masked API key must never be copied to clipboard');

  const nameInput = modalBody.querySelector('[data-dock-field="name"]');
  nameInput.value = 'Edited Name';
  nameInput.dispatchEvent({ type: 'input', target: nameInput });
  openedModals[0].actions[0].onClick(() => {});
  assert.equal(openedModals.length, 1, 'Dirty cancel inside modal must NOT call openModal again');
  const dirtyBar = modalBody.querySelector('[data-testid="prism-ai-modal-dirty-confirm"]');
  assert.ok(dirtyBar && !dirtyBar.hidden, 'Inline dirty confirm bar must become visible inside modal');

  // 2) AI tab decouples rFeat from rProf: active inline editor survives binding toggle
  const aiHost = doc.createElement('div');
  const aiState = {
    profiles: [{ id: 'p1', name: 'Primary', protocol: 'openai-compat', baseUrl: 'https://api.example.com/v1', hasApiKey: true, enabled: true }],
    bindings: { thought: { mode: 'off', profileId: '' }, suggester: { enabled: false, profileId: '' }, promptEnhancer: { enabled: false, profileId: '' } },
  };
  const aiCtx = {
    ...baseCtx,
    patchConfig: () => {},
    callDock: async (act) => {
      if (act === 'llm-state') return { ok: true, ...aiState };
      if (act === 'llm-save-bindings') return { ok: true, state: { ...aiState, bindings: { ...aiState.bindings, suggester: { enabled: true, profileId: 'p1' } } } };
      return { ok: true, fallbackToNative: true };
    },
  };
  aiMod.render(aiHost, aiCtx);
  await new Promise((r) => setTimeout(r, 15));
  aiHost.querySelector('[data-dock-action="llm-add-profile"]').click();
  const inlineEd = aiHost.querySelector('[data-testid="prism-ai-profile-editor"]');
  assert.ok(inlineEd, 'Inline editor should mount');
  inlineEd.querySelector('[data-dock-field="name"]').value = 'Draft In Progress';
  aiHost.querySelector('[data-dock-action="toggle-suggester"]').click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(aiHost.querySelector('[data-testid="prism-ai-profile-editor"]')?.querySelector('[data-dock-field="name"]')?.value, 'Draft In Progress', 'Binding toggle must not wipe active draft editor');

  // 3) Wallpaper card uses <div role="button"> (no nested <button>) & Scene tab isolated per slot
  const card = filterMod.buildCard(baseCtx, { mk: (c, t, a, ch) => { const n = c.el(t, a); if (Array.isArray(ch)) for (const x of ch) if (x) n.appendChild(x); return n; } }, {
    kind: 'builtin', id: 'obsidian-caustics', title: 'Caustics', fav: true, onSel() {}, onFav() {},
  });
  assert.equal(card.tagName.toUpperCase(), 'DIV');
  assert.equal(card.getAttribute('role'), 'button');
  assert.equal(card.getAttribute('tabindex'), '0');

  const wpNonSceneCtx = {
    ...baseCtx,
    state: {
      lang: 'zh-CN', config: { language: 'zh-CN' }, resolvedTheme: 'light',
      wallpaper: {
        effectiveSlotKey: 'dark', activeSlotKey: 'dark',
        config: {
          slots: {
            dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' }, mediaType: 'image' },
          },
        },
        steam: { items: [{ id: '999', title: 'Scene 999', type: 'scene' }] },
      },
    },
  };
  const nonSceneItems = wpMod.getSearchItems(wpNonSceneCtx);
  assert.equal(nonSceneItems.some((i) => i.key === 'wp.sceneProps'), false, 'Non-scene active wallpaper must not expose wp.sceneProps');

  // 4) Appearance strict kind==='theme' + dlcEpoch invalidation
  const appHost = doc.createElement('div');
  const appCtx = {
    ...baseCtx,
    state: { lang: 'zh-CN', dlcEpoch: 1, config: { language: 'zh-CN', themeId: 'classic' }, dlcState: { installed: [{ id: 'misc-addon', name: 'Misc' }, { id: 'custom-theme', name: 'Aurora', kind: 'theme', installed: true }] } },
  };
  appMod.render(appHost, appCtx);
  const themeSel = appHost.querySelector('[data-testid="prism-dock-themeId-select"]');
  assert.ok(themeSel, 'Theme selector must render when a kind==="theme" pack is installed');
  const themeOpts = Array.from(themeSel.querySelectorAll('option')).map((o) => o.value);
  assert.deepEqual(themeOpts, ['classic', 'custom-theme'], 'Only strict kind==="theme" packs may appear in theme selector');

  appCtx.state.dlcEpoch = 2;
  appCtx.state.dlcState = { installed: [] };
  appMod.render(appHost, appCtx);
  assert.equal(appHost.querySelector('[data-testid="prism-dock-themeId-select"]'), null, 'Uninstalling last theme pack must hide selector immediately');

  // 5) Workspace 3D DLC inline uninstall requires modal confirmation with freed size
  const wsHost = doc.createElement('div');
  const wsModals = [];
  const wsCalls = [];
  const wsCtx = {
    ...baseCtx,
    state: {
      lang: 'zh-CN', activeSubtab: 'models', config: { language: 'zh-CN', periodicModelPicker: 'keyboard3d', showDownloadableContent: true },
      dlcState: { installed: [{ id: 'periodic-keyboard-3d', installed: true, enabled: true, sizeBytes: 2 * 1024 * 1024 }] },
    },
    openModal(o) { wsModals.push(o); return { close() {} }; },
    callDock: async (a, p) => { wsCalls.push({ a, p }); return { ok: true }; },
  };
  wsMod.render(wsHost, wsCtx);
  wsHost.querySelector('[data-prism-action="dlc-uninstall"]').click();
  assert.equal(wsModals.length, 1, 'Workspace 3D DLC uninstall must open confirmation modal');
  assert.ok(wsModals[0].confirmText.includes('2.0 MB'), 'Confirm button must state exact freed size');
  assert.equal(wsCalls.some((x) => x.a === 'dlc-uninstall'), false, 'Must not uninstall before confirmation');

  // 6) System highlightSection auto-routes general keys and never calls fake proxy-set / storage-archive actions
  const sysHost = doc.createElement('div');
  const repoCalls = [];
  const sysCtx = {
    ...baseCtx,
    state: { lang: 'zh-CN', activeSubtab: '', highlightSection: 'pollIntervalMs', config: { language: 'zh-CN' } },
    callRepo: async (a, p) => { repoCalls.push({ a, p }); return { ok: true, archiveDir: 'C:/tmp/archive' }; },
    callDock: async () => ({ ok: true, snapshots: [] }),
  };
  sysMod.render(sysHost, sysCtx);
  assert.equal(sysCtx.state.activeSubtab, 'general', 'pollIntervalMs highlightSection must auto-switch to general subtab');
  sysHost.querySelector('[data-dock-action="prepare-archive"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(repoCalls.some((c) => c.a === 'storage-archive' || c.a === 'proxy-set'), false, 'Must never call nonexistent repo actions');
  assert.equal(repoCalls.some((c) => c.a === 'prepare-archive'), true, 'Must call real prepare-archive action');

  // 7) disableModuleWithUndo clear-cache modal uses module-specific title and size
  const cacheModals = [];
  const cacheToasts = [];
  await bridges.disableModuleWithUndo({
    ctx: {
      ...baseCtx,
      openModal(o) { cacheModals.push(o); return { close() {} }; },
      toast(m, o) { cacheToasts.push({ m, o }); },
      callDock: async () => ({ ok: true, undoToken: 'u-1', cacheSizeBytes: 512000, cacheFiles: 4 }),
    },
    moduleId: 'mascot',
    moduleLabel: '桌宠',
  });
  cacheToasts[0].o.actions[1].onClick();
  assert.equal(cacheModals.length, 1);
  assert.ok(cacheModals[0].title.includes('桌宠'), 'Clear cache modal title must reflect current module label');
  assert.ok(cacheModals[0].confirmText.includes('500.0 KB / 4'), 'Clear cache confirm button must include exact size and file count');
});

test('23. Wave U4 consumer polish: dismissible errors/toasts, 6-param wallpaper optics, 3D hard-lock loop, AI legacy sync & zero-jargon modules', async () => {
  const { doc, sandbox: win } = loadDockScripts([
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js',
    'dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js',
    'dock-tab-wallpaper-optics.js', 'dock-tab-workspace.js', 'dock-tab-ai-profiles.js', 'dock-tab-ai.js',
    'dock-tab-system-modules.js', 'dock-host-trigger.js',
  ]);
  const bridges = win.__agPrismDockBridges;
  const kit = win.__agPrismDockUiKit;
  const optMod = win.__agPrismDockWallpaperOptics;
  const wsMod = win.__agPrismDockModules.workspace;
  const aiMod = win.__agPrismDockModules.ai;
  const sysMod = win.__agPrismDockSystemModules;
  const makeCtx = (extra = {}) => ({
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator({ lang: 'zh-CN' }),
    state: { lang: 'zh-CN', config: { language: 'zh-CN' } },
    toast: () => {}, patchConfig: () => Promise.resolve({ ok: true }),
    callDock: async () => ({ ok: true }), callWallpaper: async () => ({ ok: true }),
    ...extra,
  });

  // 1) createHumanErrorCard [x] dismiss + dual signature & showToast [x] dismiss
  const errHost = doc.createElement('div');
  let dismissed1 = 0, dismissed2 = 0;
  const card1 = kit.createHumanErrorCard(makeCtx(), { code: 'network_unreachable' }, null, { onDismiss: () => { dismissed1 += 1; } });
  errHost.appendChild(card1);
  const close1 = card1.querySelector('.dock-human-error-close');
  assert.ok(close1, 'createHumanErrorCard must render .dock-human-error-close');
  close1.click();
  assert.equal(dismissed1, 1);
  assert.equal(errHost.children.length, 0);

  const card2 = kit.createHumanErrorCard({ code: 'dlc_download_failed' }, null, makeCtx(), { onDismiss: () => { dismissed2 += 1; } });
  errHost.appendChild(card2);
  card2.querySelector('.dock-human-error-close').click();
  assert.equal(dismissed2, 1);

  const toastLayer = doc.createElement('div');
  const timers = new Set();
  const tEl = bridges.showToast(toastLayer, 'Hello', { tone: 'info', durationMs: 5000 }, { doc, win, el: bridges.createEl(doc), toastTimers: timers, t: bridges.createTranslator({ lang: 'zh-CN' }) });
  const tClose = tEl.querySelector('.dock-toast-close');
  assert.ok(tClose, 'showToast must render .dock-toast-close');
  tClose.click();
  assert.equal(toastLayer.children.length, 0, 'clicking toast close button must immediately remove toast');
  assert.equal(timers.size, 0, 'clicking toast close button must clear pending timer');

  // 2) Wallpaper optics: 6 golden params only, fit hidden on builtin, shown on local
  const optBuiltinHost = doc.createElement('div');
  const wpBuiltin = { cfg: { slots: { dark: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' }, exposure: 0.36, blurPx: 0 } } }, slotKey: 'dark' };
  optMod.renderOptics(optBuiltinHost, makeCtx({ state: { lang: 'zh-CN', config: {}, wallpaper: wpBuiltin.cfg } }), wpBuiltin);
  assert.ok(optBuiltinHost.querySelector('[data-testid="prism-wp-slider-opacity"]'));
  assert.ok(optBuiltinHost.querySelector('[data-testid="prism-wp-slider-blurPx"]'));
  assert.equal(optBuiltinHost.querySelector('[data-testid="prism-wp-slider-opacity"]').min, '0.1');
  assert.equal(optBuiltinHost.querySelector('[data-testid="prism-wp-slider-blurPx"]').max, '18');
  for (const dead of ['scale', 'sat', 'dimOverlay', 'convOverlay']) {
    assert.equal(optBuiltinHost.querySelector(`[data-testid="prism-wp-slider-${dead}"]`), null, `removed control ${dead} must not render`);
  }
  assert.equal(optBuiltinHost.querySelector('[data-testid="prism-wp-fit-cover"]'), null, 'fit must stay hidden for builtin shader');
  assert.equal(optMod.getOpticsSearchItems(makeCtx({ state: { lang: 'zh-CN', wallpaper: wpBuiltin.cfg } })).some((i) => i.key === 'wp.fit'), false);

  const optLocalHost = doc.createElement('div');
  const wpLocal = { cfg: { slots: { dark: { source: { kind: 'local', path: 'C:/bg.jpg' }, exposure: 0.4, blurPx: 2 } } }, slotKey: 'dark' };
  optMod.renderOptics(optLocalHost, makeCtx({ state: { lang: 'zh-CN', config: {}, wallpaper: wpLocal.cfg } }), wpLocal);
  assert.ok(optLocalHost.querySelector('[data-testid="prism-wp-fit-cover"]'), 'fit must render for non-builtin local media');
  assert.equal(optMod.getOpticsSearchItems(makeCtx({ state: { lang: 'zh-CN', wallpaper: wpLocal.cfg } })).some((i) => i.key === 'wp.fit'), true);

  // 3) Workspace 3D periodic keyboard hard-lock + install failure dismissible card + uninstall relock
  const wsHost = doc.createElement('div');
  const wsPatches = [], wsToasts = [], wsModals = [];
  let wsInstallShouldFail = true;
  const wsState = { lang: 'zh-CN', activeSubtab: 'models', config: { language: 'zh-CN', periodicModelPicker: 'standard', showDownloadableContent: true }, dlcState: { packs: [{ id: 'periodic-keyboard-3d', installed: false }], installed: [] } };
  const wsCtx = makeCtx({
    state: wsState,
    toast: (m, o) => wsToasts.push({ m, o }),
    patchConfig: (p) => { wsPatches.push(p); Object.assign(wsState.config, p); return Promise.resolve({ ok: true }); },
    openModal: (o) => { wsModals.push(o); return { close() {} }; },
    callDock: async (a) => {
      if (a === 'dlc-install') return wsInstallShouldFail ? { ok: false, code: 'dlc_download_failed' } : { ok: true, id: 'periodic-keyboard-3d' };
      if (a === 'dlc-uninstall') return { ok: true, id: 'periodic-keyboard-3d' };
      return { ok: true };
    },
  });
  wsMod.render(wsHost, wsCtx);
  const k3dLocked = wsHost.querySelector('[data-prism-key="periodicModelPicker"]').querySelector('[data-value="keyboard3d"]');
  assert.ok(k3dLocked, '3D keyboard button must stay visible in locked state');
  assert.equal(k3dLocked.getAttribute('data-locked'), '1');
  assert.equal(k3dLocked.getAttribute('aria-disabled'), 'true');
  assert.equal(k3dLocked.classList.contains('is-locked'), true);
  k3dLocked.click();
  assert.equal(wsPatches.some((p) => p.periodicModelPicker === 'keyboard3d'), false, 'clicking locked 3D button must NEVER patch keyboard3d');
  assert.ok(wsToasts.some((t) => t.m.includes('3D')), 'clicking locked 3D button must toast install guidance');

  wsHost.querySelector('[data-prism-action="dlc-install"]').click();
  await new Promise((r) => setTimeout(r, 15));
  const wsErrSlot = wsHost.querySelector('[data-testid="prism-ws-dlc-error"]');
  assert.ok(wsErrSlot.querySelector('.dock-human-error-close'), 'install failure must render dismissible human error card');
  wsErrSlot.querySelector('.dock-human-error-close').click();
  assert.equal(wsErrSlot.children.length, 0, 'dismissing workspace DLC error card must clear slot completely');

  // Install succeeds -> unlocks; then uninstall -> reverts to standard and relocks
  wsInstallShouldFail = false;
  wsHost.querySelector('[data-prism-action="dlc-install"]').click();
  await new Promise((r) => setTimeout(r, 15));
  const k3dUnlocked = wsHost.querySelector('[data-prism-key="periodicModelPicker"]').querySelector('[data-value="keyboard3d"]');
  assert.equal(k3dUnlocked.getAttribute('data-locked'), null, 'installed 3D keyboard must unlock');
  wsHost.querySelector('[data-prism-action="dlc-uninstall"]').click();
  assert.equal(wsModals.length, 1);
  await wsModals[0].onConfirm();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(wsState.config.periodicModelPicker, 'standard', 'uninstall must revert picker to standard');
  assert.equal(wsHost.querySelector('[data-prism-key="periodicModelPicker"]').querySelector('[data-value="keyboard3d"]').getAttribute('data-locked'), '1', 'uninstall must immediately re-lock 3D keyboard');

  // 4) AI legacy sync auto-surfaces 'ai' mode when cfg.thoughtTranslate is still 'off' & hides promptEnhancer
  const aiHost = doc.createElement('div');
  aiMod.render(aiHost, makeCtx({
    state: { lang: 'zh-CN', config: { language: 'zh-CN', thoughtTranslate: 'off' } },
    callDock: async (a) => {
      if (a === 'llm-state') {
        return {
          ok: true,
          profiles: [{ id: 'leg-1', name: 'Legacy DeepSeek', protocol: 'openai-compat', baseUrl: 'https://api.deepseek.com/v1', apiKey: 'sk-****9999', hasApiKey: true, defaultModel: 'deepseek-chat', enabled: true, usedBy: ['thought', 'promptEnhancer'] }],
          bindings: { thought: { mode: 'llm', profileId: 'leg-1', modelOverride: '' }, suggester: { enabled: false, profileId: '', modelOverride: '' }, promptEnhancer: { enabled: true, profileId: 'leg-1', modelOverride: '' } },
        };
      }
      return { ok: true };
    },
  }));
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(aiHost.querySelector('[data-dock-setting="thoughtTranslate"]').querySelector('[data-value="ai"]')?.getAttribute('aria-checked'), 'true', 'legacy llm thought binding must surface AI mode');
  assert.equal(aiHost.querySelector('[data-dock-feature="promptEnhancer"]'), null);
  assert.equal(aiHost.textContent.includes('提示词增强'), false, 'profile badges must not leak promptEnhancer');
  assert.equal(aiMod.getSearchItems(makeCtx()).some((i) => i.id === 'ai-prompt-enhancer'), false);

  // 5) System Modules: 7-item consumer groups & impactLevel badges with zero programmer jargon
  const modHost = doc.createElement('div');
  sysMod.renderModules(modHost, makeCtx({
    state: { lang: 'zh-CN', activeSubtab: 'modules', config: { language: 'zh-CN', showDownloadableContent: true } },
    callDock: async (a) => {
      if (a === 'modules-catalog') {
        return {
          ok: true,
          modules: [
            { id: 'wallpaper', group: 'standalone', category: 'visual', enabled: true, impactLevel: 'high-gpu', attachedDlcs: [] },
            { id: 'mascot', group: 'standalone', category: 'visual', enabled: false, impactLevel: 'medium', attachedDlcs: [] },
            { id: 'omniViewer', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'light', attachedDlcs: [] },
            { id: 'telemetry', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'medium', attachedDlcs: [] },
          ],
        };
      }
      if (a === 'dlc-state') return { ok: true, packs: [], installed: [] };
      return { ok: true };
    },
  }));
  await new Promise((r) => setTimeout(r, 15));
  const modTxt = modHost.textContent;
  assert.ok(modTxt.includes('视觉与互动') && modTxt.includes('工作台组件'));
  assert.ok(modTxt.includes('高显存') && modTxt.includes('中占用') && modTxt.includes('轻量') && modTxt.includes('已停用 · 不加载'));
  for (const jargon of ['0 B', '纯 CSS', 'Canvas/GPU', 'Host-DOM', '宿主 DOM', '独立栏目', '嵌入式模块', '遥测']) {
    assert.equal(modTxt.includes(jargon), false, `Modules tab must contain zero jargon: ${jargon}`);
  }
});

test('24. Wave U regression: installed 3D DLC in 2D standard mode never shows sleeping/disabled in Workspace or System Modules', async () => {
  const { doc, sandbox: win } = loadDockScripts([
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js',
    'dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js',
    'dock-tab-workspace.js', 'dock-tab-system-modules.js', 'dock-host-trigger.js',
  ]);
  const bridges = win.__agPrismDockBridges;
  const kit = win.__agPrismDockUiKit;
  const wsMod = win.__agPrismDockModules.workspace;
  const sysMod = win.__agPrismDockSystemModules;
  const calls = [];
  const patches = [];
  const mkCtx = (state, extra = {}) => ({
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator(state),
    state, toast: () => {},
    patchConfig: (p) => { patches.push(p); Object.assign(state.config, p); return Promise.resolve({ ok: true }); },
    callDock: async (action, payload) => { calls.push({ action, payload }); return { ok: true }; },
    ...extra,
  });

  // 1) Installed 3D DLC + periodicModelPicker='standard' -> sleeping=false, no Wake button, no sleeping copy, unlocked 3D
  const st2d = {
    lang: 'zh-CN',
    activeSubtab: 'models',
    config: { language: 'zh-CN', periodicModelPicker: 'standard', showDownloadableContent: true },
    dlcState: {
      packs: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: false, disabled: false, sizeBytes: 1510000 }],
      installed: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: false, disabled: false, sizeBytes: 1510000 }],
    },
  };
  const wsHost = doc.createElement('div');
  wsMod.render(wsHost, mkCtx(st2d));
  const btn3d = wsHost.querySelector('[data-prism-key="periodicModelPicker"]').querySelector('[data-value="keyboard3d"]');
  assert.equal(btn3d.getAttribute('data-locked'), null, 'installed 3D button must have zero lock attribute in 2D mode');
  assert.equal(wsHost.querySelector('[data-prism-action="dlc-wake"]'), null, 'installed 3D in 2D mode must NOT show Wake button');
  assert.equal(wsHost.querySelector('[data-prism-action="dlc-uninstall"]') !== null, true);
  assert.equal(wsHost.textContent.includes('已休眠'), false, 'installed 3D in 2D mode must NEVER say 已休眠');
  assert.equal(wsHost.querySelector('.prism-dlc-status').textContent, '3D 扩展已安装');

  btn3d.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(patches.some((p) => p.periodicModelPicker === 'keyboard3d'), true, 'clicking 3D must switch periodicModelPicker to keyboard3d');
  assert.equal(calls.some((c) => c.action === 'dlc-set-enabled' && c.payload?.id === 'periodic-keyboard-3d' && c.payload?.enabled === true), true, 'clicking 3D clears any stale disabledDlcs flag');

  // 2) System -> Modules: installed 3D DLC in 2D standard mode shows 已安装 (never 已休眠 or 已停用)
  const modHost = doc.createElement('div');
  const stMod = { lang: 'zh-CN', activeSubtab: 'modules', config: { language: 'zh-CN', periodicModelPicker: 'standard', showDownloadableContent: true } };
  const p3dPack = { id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: false, disabled: false, sizeBytes: 1510000 };
  sysMod.renderModules(modHost, mkCtx(stMod, {
    callDock: async (a) => a === 'modules-catalog'
      ? { ok: true, modules: [{ id: 'periodicModelPicker', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'medium', attachedDlcs: [p3dPack] }] }
      : a === 'dlc-state' ? { ok: true, packs: [p3dPack], installed: [p3dPack] } : { ok: true },
  }));
  await new Promise((r) => setTimeout(r, 15));
  const dlcNode = modHost.querySelector('[data-dlc-id="periodic-keyboard-3d"]');
  assert.ok(dlcNode, 'System -> Modules must render periodic-keyboard-3d DLC row');
  assert.equal(dlcNode.getAttribute('data-dlc-sleeping'), '0');
  assert.equal(dlcNode.querySelector('.dock-mod-tags').textContent.includes('已安装'), true, 'System -> Modules must show 已安装 in 2D mode');
  assert.equal(dlcNode.querySelector('.dock-mod-tags').textContent.includes('已休眠'), false);
  assert.equal(dlcNode.querySelector('.dock-mod-tags').textContent.includes('已停用'), false);

  // 3) Parent periodicModelPicker='off' (sleeping=true) -> Workspace shows sleeping status & Wake button
  const stOff = {
    lang: 'zh-CN',
    activeSubtab: 'models',
    config: { language: 'zh-CN', periodicModelPicker: 'off', showDownloadableContent: true },
    dlcState: {
      packs: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: true, sizeBytes: 1510000 }],
      installed: [{ id: 'periodic-keyboard-3d', installed: true, enabled: false, sleeping: true, sizeBytes: 1510000 }],
    },
  };
  const wsOffHost = doc.createElement('div');
  wsMod.render(wsOffHost, mkCtx(stOff));
  assert.ok(wsOffHost.querySelector('[data-prism-action="dlc-wake"]'), 'sleeping 3D DLC when parent=off must show Wake button');
  assert.equal(wsOffHost.textContent.includes('已休眠'), true);
});

test('25. Corrupted 3D DLC keeps Workspace keyboard3d locked, blocks enable, and hides Enable button in System Modules', async () => {
  const { doc, sandbox: win } = loadDockScripts([
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js',
    'dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js',
    'dock-tab-workspace.js', 'dock-tab-system-modules.js', 'dock-host-trigger.js',
  ]);
  const bridges = win.__agPrismDockBridges;
  const kit = win.__agPrismDockUiKit;
  const wsMod = win.__agPrismDockModules.workspace;
  const sysMod = win.__agPrismDockSystemModules;
  const patches = [];
  const toasts = [];
  const calls = [];
  const corruptPack = { id: 'periodic-keyboard-3d', installed: true, verified: false, corrupted: true, enabled: false, sleeping: false, sizeBytes: 1510000 };

  const wsState = {
    lang: 'zh-CN',
    activeSubtab: 'models',
    config: { language: 'zh-CN', periodicModelPicker: 'keyboard3d', showDownloadableContent: true },
    dlcState: { packs: [corruptPack], installed: [corruptPack] },
  };
  const wsCtx = {
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator(wsState),
    state: wsState,
    toast: (m, o) => toasts.push({ m, o }),
    patchConfig: (p) => { patches.push(p); Object.assign(wsState.config, p); return Promise.resolve({ ok: true }); },
    callDock: async (action, payload) => { calls.push({ action, payload }); return { ok: true }; },
  };

  const wsHost = doc.createElement('div');
  wsMod.render(wsHost, wsCtx);
  const segGroup = wsHost.querySelector('[data-prism-key="periodicModelPicker"]');
  const btn2d = segGroup.querySelector('[data-value="standard"]');
  const btn3d = segGroup.querySelector('[data-value="keyboard3d"]');
  assert.equal(btn3d.getAttribute('data-locked'), '1', 'Corrupted 3D DLC must keep keyboard3d locked');
  assert.equal(btn3d.getAttribute('aria-disabled'), 'true');
  assert.equal(btn2d.getAttribute('aria-pressed'), 'true', 'Active segment must fall back to 2D standard when 3D is corrupted');
  assert.equal(btn3d.getAttribute('aria-pressed'), 'false');

  const bar = wsHost.querySelector('[data-prism-dlc="periodic-keyboard-3d"]');
  assert.equal(bar.getAttribute('data-dlc-corrupted'), '1');
  assert.equal(wsHost.querySelector('[data-prism-action="dlc-wake"]'), null, 'Corrupted DLC must not show Wake button');
  assert.ok(wsHost.querySelector('[data-prism-action="dlc-uninstall"]'), 'Corrupted DLC must retain Uninstall button');
  assert.ok(bar.textContent.includes('损坏'), 'Corrupted DLC bar must indicate corruption');

  btn3d.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(patches.some((p) => p.periodicModelPicker === 'keyboard3d'), false, 'Clicking locked corrupted 3D must never patch keyboard3d');
  assert.equal(calls.some((c) => c.action === 'dlc-set-enabled'), false, 'Clicking locked corrupted 3D must not call dlc-set-enabled');
  assert.ok(toasts.some((t) => t.o === 'error' && t.m.includes('损坏')), 'Clicking locked corrupted 3D must show error toast');
  assert.ok(wsHost.querySelector('[data-testid="prism-ws-dlc-error"]')?.querySelector('.dock-human-error'), 'Clicking locked corrupted 3D must render human error card');

  // System -> Modules view: badge shows corrupted state, no Enable/Disable button, Uninstall & Reinstall kept
  const modHost = doc.createElement('div');
  const sysState = { lang: 'zh-CN', activeSubtab: 'modules', config: { language: 'zh-CN', periodicModelPicker: 'standard', showDownloadableContent: true } };
  sysMod.renderModules(modHost, {
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator(sysState),
    state: sysState, toast: () => {},
    callDock: async (a) => a === 'modules-catalog'
      ? { ok: true, modules: [{ id: 'periodicModelPicker', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'medium', attachedDlcs: [corruptPack] }] }
      : a === 'dlc-state' ? { ok: true, packs: [corruptPack], installed: [corruptPack] } : { ok: true },
  });
  await new Promise((r) => setTimeout(r, 15));
  const dlcNode = modHost.querySelector('[data-dlc-id="periodic-keyboard-3d"]');
  assert.ok(dlcNode, 'System -> Modules must render corrupted 3D DLC row');
  assert.equal(dlcNode.getAttribute('data-dlc-corrupted'), '1');
  assert.ok(dlcNode.querySelector('.micro-badge.is-danger')?.textContent.includes('损坏'), 'Corrupted DLC badge must show error state');
  assert.equal(dlcNode.querySelector('[data-dock-action="dlc-enable"]'), null, 'System Modules must NOT render Enable button for corrupted DLC');
  assert.equal(dlcNode.querySelector('[data-dock-action="dlc-disable"]'), null, 'System Modules must NOT render Disable button for corrupted DLC');
  assert.ok(dlcNode.querySelector('[data-dock-action="dlc-uninstall"]'), 'System Modules must keep Uninstall button');
  assert.ok(dlcNode.querySelector('[data-dock-action="dlc-install"]'), 'System Modules must keep Reinstall capability');
});

test('26. Phase 2 UI/UX closure: Ch22 Appearance controls, stale themeId fallback, Wallpaper Mode 3-state & single-slot collectMods, IME & focusFieldIn uncollapse, AI dirty openEd & binding error, WE 3-part error, 9-module tree', async () => {
  const vaSyncs = [];
  const wpCalls = [];
  const winListeners = new Map();
  const { doc, sandbox: win } = loadDockScripts([
    'dock-i18n-cjk.js', 'dock-i18n-latin.js', 'dock-i18n-v2-cjk.js', 'dock-i18n-v2-latin.js',
    'dock-bridges.js', 'dock-store.js', 'dock-ui-kit.js',
    'dock-tab-appearance.js', 'dock-tab-wallpaper-optics.js', 'dock-wp-gallery-filter.js',
    'dock-wp-gallery.js', 'dock-tab-wallpaper.js', 'dock-we-props-parser.js', 'dock-we-props.js',
    'dock-tab-workspace.js', 'dock-tab-ai-profiles.js', 'dock-tab-ai.js',
    'dock-tab-system-modules.js', 'dock-tab-system-about.js', 'dock-tab-system.js',
    'dock-host-trigger.js', 'dock-shell.js',
  ], {
    navigator: { language: 'zh-CN' },
    MutationObserver: class { observe() {} disconnect() {} },
    addEventListener(type, fn) { if (!winListeners.has(type)) winListeners.set(type, new Set()); winListeners.get(type).add(fn); },
    removeEventListener(type, fn) { winListeners.get(type)?.delete(fn); },
    __agPrismVisualAccents: { sync: (cfg) => vaSyncs.push({ ...cfg }) },
    __agPrismWallpaperCall: (raw) => { wpCalls.push(JSON.parse(raw)); return Promise.resolve({ ok: true }); },
  });

  const bridges = win.__agPrismDockBridges;
  const kit = win.__agPrismDockUiKit;
  const ht = win.__agPrismDockHostTrigger;
  const dock = win.__agPrismDock;
  const appMod = win.__agPrismDockModules.appearance;
  const aiMod = win.__agPrismDockModules.ai;
  const sysMod = win.__agPrismDockSystemModules;
  const weMod = win.__agPrismDockWeProps;

  // 1) Ch22 visualAccents in Appearance -> Color & Atmosphere + hot-apply + search + modified pill + stale themeId zero-exposure
  dock.sync({ language: 'zh-CN', themeId: 'removed-stale-theme', userBubbleStyle: 'classic', permissionIconTone: 'off' });
  dock.open({ tab: 'appearance' });
  const hostEl = doc.querySelector('[data-testid="ag-prism-dock-host"]');
  assert.equal(hostEl.querySelector('[data-testid="prism-dock-themeId-select"]'), null, 'Stale/uninstalled themeId must smoothly fall back to classic without exposing theme dropdown');
  const bubCtrl = hostEl.querySelector('[data-testid="prism-dock-ctrl-userBubbleStyle"]');
  const permCtrl = hostEl.querySelector('[data-testid="prism-dock-ctrl-permissionIconTone"]');
  assert.ok(bubCtrl && permCtrl, 'Appearance Color & Atmosphere must render userBubbleStyle and permissionIconTone');
  assert.ok(bubCtrl.textContent.includes('用户气泡材质'));
  assert.ok(permCtrl.textContent.includes('权限图标双色语义') && !permCtrl.textContent.includes('135°'));

  hostEl.querySelector('[data-testid="prism-dock-userBubbleStyle-aura"]').click();
  hostEl.querySelector('[data-testid="prism-dock-permissionIconTone-duotone"]').click();
  assert.equal(dock.getState().config.userBubbleStyle, 'aura');
  assert.equal(dock.getState().config.permissionIconTone, 'duotone');
  assert.ok(vaSyncs.some((c) => c.userBubbleStyle === 'aura' && c.permissionIconTone === 'duotone'), 'patchConfig must hot-apply __agPrismVisualAccents.sync');
  assert.equal(hostEl.querySelector('[data-testid="prism-dock-reset-userBubbleStyle"]').hidden, false, 'Modified userBubbleStyle must reveal reset glyph');
  assert.equal(hostEl.querySelector('[data-testid="prism-dock-reset-permissionIconTone"]').hidden, false, 'Modified permissionIconTone must reveal reset glyph');
  assert.ok(dock.getState().modifiedCount >= 2, 'Topbar modified pill must count userBubbleStyle & permissionIconTone');

  const appSearch = appMod.getSearchItems({ state: { lang: 'zh-CN', config: dock.getState().config }, t: bridges.createTranslator({ lang: 'zh-CN' }) });
  assert.ok(appSearch.some((i) => i.key === 'userBubbleStyle'), 'userBubbleStyle must be searchable');
  assert.ok(appSearch.some((i) => i.key === 'permissionIconTone'), 'permissionIconTone must be searchable');
  assert.equal(appSearch.some((i) => i.key === 'themeId'), false, 'Stale themeId must not appear in search when <=1 theme installed');

  // 2) Dock shell IME guard: isComposing=true / keyCode=229 must ignore Escape, '/', and 1-6
  for (const fn of winListeners.get('keydown') || []) {
    fn({ key: 'Escape', code: 'Escape', isComposing: true, keyCode: 229, preventDefault() {} });
  }
  assert.equal(dock.getState().open, true, 'IME composing Escape must NOT close Dock');

  // 3) Wallpaper Mode 3-state in Dock: Light -> Wallpaper Mode (remembers preWallpaperTheme='light') -> Light (6s undo toast) -> Back to Wallpaper -> Disable restores 'light'
  doc.documentElement.setAttribute('data-ag-cs-theme', 'light');
  dock.sync({ themeOverride: 'light' });
  dock.open({ tab: 'wallpaper' });
  const wpSwitch = hostEl.querySelector('[data-testid="prism-wp-master-enabled"]');
  wpSwitch.click();
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(wpCalls.some((c) => c.action === 'save-config' && c.payload?.enabled === true && c.payload?.preWallpaperTheme === 'light'), 'Enabling Wallpaper Mode must save preWallpaperTheme="light"');
  assert.equal(doc.documentElement.getAttribute('data-ag-prism-wallpaper'), 'on');

  // Clicking header theme button while in Wallpaper Mode switches to light & emits 6s undo toast with Back to Wallpaper
  hostEl.querySelector('[data-dock-action="theme"]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(doc.documentElement.getAttribute('data-ag-prism-wallpaper'), null);
  const undoToast = hostEl.querySelector('.dock-toast');
  assert.ok(undoToast && undoToast.textContent.includes('已切换浅色模式，壁纸已暂停'), 'Exiting Wallpaper Mode to Light in Dock must show pause toast');
  const backBtn = Array.from(undoToast.querySelectorAll('button')).find((b) => b.textContent.includes('切回壁纸模式'));
  assert.ok(backBtn, 'Pause toast must include [切回壁纸模式] undo button');
  backBtn.click();
  assert.equal(doc.documentElement.getAttribute('data-ag-prism-wallpaper'), 'on', 'Clicking undo must restore Wallpaper Mode');

  // collectMods counts single-slot dark wallpaper optics cleanly without dual-slot drift
  win.__agPrismDockStore.setWallpaperState({ activeSlotKey: 'light', slots: { dark: { blurPx: 8 } } });
  const mods = ht.collectMods(dock.getState(), win.__agPrismDockStore.DEFAULT_CONFIG, new Set(), win.__agPrismDockStore);
  assert.ok(mods.some((m) => m.key === 'wp.blurPx' && m.slotKey === 'dark' && m.current === 8), 'collectMods must track single canonical dark wallpaper slot');
  dock.destroy();

  // 4) focusFieldIn must automatically expand collapsed .ws-subparams[data-collapsed="1"][inert]
  const fakeMain = doc.createElement('div');
  const subWrap = doc.createElement('div');
  subWrap.className = 'ws-subparams';
  subWrap.setAttribute('data-collapsed', '1');
  subWrap.setAttribute('inert', '');
  subWrap.inert = true;
  const targetRow = doc.createElement('div');
  targetRow.setAttribute('data-prism-control', 'telemetryQuotaMode');
  subWrap.appendChild(targetRow);
  fakeMain.appendChild(subWrap);
  const focused = ht.focusFieldIn(fakeMain, 'telemetryQuotaMode', 'prism-shuttle-pulse', new Set(), () => false);
  assert.equal(focused, targetRow);
  assert.equal(subWrap.getAttribute('data-collapsed'), '0', 'focusFieldIn must uncollapse .ws-subparams');
  assert.equal(subWrap.getAttribute('inert'), null, 'focusFieldIn must remove inert attribute');
  assert.equal(subWrap.inert, false);

  // 5) AI Profiles: openEd dirty guard on switching profiles + IME guard on Ctrl+S/Esc + llm-save-bindings failure error (no false success toast)
  const aiHost = doc.createElement('div');
  const aiModals = [], aiToasts = [], aiErrs = [];
  let bindingShouldFail = true;
  const aiState = {
    profiles: [
      { id: 'p1', name: 'Alpha', protocol: 'openai-compat', baseUrl: 'https://a.example.com/v1', hasApiKey: true, enabled: true },
      { id: 'p2', name: 'Beta', protocol: 'openai-compat', baseUrl: 'https://b.example.com/v1', hasApiKey: true, enabled: true },
    ],
    bindings: { thought: { mode: 'off', profileId: '' }, suggester: { enabled: false, profileId: '' }, promptEnhancer: { enabled: false, profileId: '' } },
  };
  const aiCtx = {
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator({ lang: 'zh-CN' }),
    state: { lang: 'zh-CN', config: { language: 'zh-CN', thoughtTranslate: 'off' } },
    toast: (m, o) => aiToasts.push({ m, o }),
    showHumanError: (e) => aiErrs.push(e),
    openModal: (o) => { aiModals.push(o); return { close() {} }; },
    registerDirtyGuard: () => () => {}, onTabCleanup: () => () => {}, patchConfig: () => {},
    callDock: async (act) => {
      if (act === 'llm-state') return { ok: true, ...aiState };
      if (act === 'llm-validate-and-save') return { ok: true, profile: { id: 'p3', name: 'Gamma' }, state: { ...aiState, profiles: [...aiState.profiles, { id: 'p3', name: 'Gamma', enabled: true }] } };
      if (act === 'llm-save-bindings') return bindingShouldFail ? { ok: false, code: 'config_write_failed' } : { ok: true, state: aiState };
      return { ok: true, fallbackToNative: true };
    },
  };
  aiMod.render(aiHost, aiCtx);
  await new Promise((r) => setTimeout(r, 15));
  aiHost.querySelector('[data-dock-action="llm-edit-profile"][data-profile-id="p1"]').click();
  const edForm = aiHost.querySelector('[data-testid="prism-ai-profile-editor"]');
  const nameIp = edForm.querySelector('[data-dock-field="name"]');
  nameIp.value = 'Alpha Unsaved';
  nameIp.dispatchEvent({ type: 'input', target: nameIp });
  // IME composing Escape must NOT trigger askClose
  edForm.dispatchEvent({ type: 'keydown', key: 'Escape', isComposing: true, keyCode: 229, preventDefault() {}, stopPropagation() {} });
  assert.equal(aiModals.length, 0, 'IME composing Escape inside AI profile editor must be ignored');
  // Switching to edit p2 while p1 draft is dirty must open dirty-leave modal
  aiHost.querySelector('[data-dock-action="llm-edit-profile"][data-profile-id="p2"]').click();
  assert.equal(aiModals.length, 1, 'openEd must trigger dirty-draft confirmation modal before replacing dirty inline editor');
  // Discard switch, then test llm-save-bindings failure inside openBind
  aiModals[0].actions[1].onClick(() => {});
  const bindHost = doc.createElement('div');
  const bindCtx = { ...aiCtx, callDock: async (act) => act === 'llm-state' ? { ok: true, profiles: [], bindings: aiState.bindings } : aiCtx.callDock(act) };
  aiMod.render(bindHost, bindCtx);
  await new Promise((r) => setTimeout(r, 15));
  bindHost.querySelector('[data-dock-action="toggle-suggester"]').click();
  await new Promise((r) => setTimeout(r, 15));
  const bindEd = bindHost.querySelector('[data-testid="prism-ai-profile-editor"]');
  bindEd.querySelector('[data-dock-field="name"]').value = 'Gamma';
  bindEd.querySelector('[data-dock-field="baseUrl"]').value = 'https://c.example.com/v1';
  bindEd.querySelector('[data-dock-field="apiKey"]').value = 'sk-test-123';
  bindEd.querySelector('[data-dock-action="llm-validate-and-save"]').click();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(aiToasts.some((x) => x.o === 'ok' && x.m.includes('绑定')), false, 'Failed llm-save-bindings must NEVER toast profileSavedBound success');
  assert.ok(aiErrs.length >= 1, 'Failed llm-save-bindings must report unified 3-part human error');

  // 6) dock-we-props runPropsAct failure shows 3-part .dock-human-error card + showHumanError
  const weHost = doc.createElement('div');
  const weErrs = [];
  weMod.renderWePropsPanel(weHost, {
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, el: bridges.createEl(doc), t: bridges.createTranslator({ lang: 'zh-CN' }),
    state: { lang: 'zh-CN', config: {} }, toast: () => {}, showHumanError: (e) => weErrs.push(e),
  }, {
    steamItem: { id: '42', title: 'Demo Scene' }, slotKey: 'dark',
    callWp: async (act) => act === 'we-scene-props-get'
      ? { ok: true, hasWeNativeOverrides: true, properties: [{ key: 'speed', type: 'slider', label: 'Speed', value: 1, min: 0, max: 2 }], values: { speed: 1 } }
      : { ok: false, code: 'config_write_failed' },
  });
  await new Promise((r) => setTimeout(r, 20));
  weHost.querySelector('[data-testid="prism-wp-we-sync-btn"]').click();
  await new Promise((r) => setTimeout(r, 20));
  const weErrBox = weHost.querySelector('[data-testid="prism-wp-we-save-error"]');
  assert.equal(weErrBox.hidden, false, 'runPropsAct failure must reveal 3-part .dock-human-error card');
  assert.ok(weErrs.length >= 1, 'runPropsAct failure must route through showHumanError');

  // 7) System -> Modules renders effortSlider & projectPartitions and removes hardcoded width:68% progress bar
  const modHost = doc.createElement('div');
  const sysSt = { lang: 'zh-CN', activeSubtab: 'modules', config: { language: 'zh-CN', showDownloadableContent: true } };
  sysMod.renderModules(modHost, {
    doc, win, lang: 'zh-CN', uiKit: kit, bridges, store: win.__agPrismDockStore,
    el: bridges.createEl(doc), t: bridges.createTranslator(sysSt), state: sysSt, toast: () => {},
    callDock: async (a) => a === 'modules-catalog' ? {
      ok: true,
      modules: [
        { id: 'wallpaper', group: 'standalone', category: 'visual', enabled: false, impactLevel: 'high-gpu', attachedDlcs: [{ id: 'wallpaper-scene-engine', installed: true, enabled: false, sleeping: true }] },
        { id: 'effortSlider', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'light', attachedDlcs: [] },
        { id: 'projectPartitions', group: 'embedded', category: 'tools', enabled: true, impactLevel: 'light', attachedDlcs: [] },
      ],
    } : { ok: true, packs: [], installed: [] },
  });
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(modHost.querySelector('[data-module-id="effortSlider"]'), 'System Modules must render effortSlider');
  assert.ok(modHost.querySelector('[data-module-id="projectPartitions"]'), 'System Modules must render projectPartitions');
  const wpSceneDlc = modHost.querySelector('[data-dlc-id="wallpaper-scene-engine"]');
  assert.equal(wpSceneDlc.getAttribute('data-dlc-sleeping'), '1', 'wallpaper-scene-engine must display sleeping state when parent wallpaper disabled');
  assert.equal(fs.readFileSync(path.join(DOCK_DIR, 'dock-tab-system-modules.js'), 'utf8').includes('width:68%'), false, 'System Modules must not hardcode fake width:68% progress');
});
