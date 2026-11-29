// Theme Toggle Controller: inner .dark sync, Windows TitleBarOverlay IPC sync & titlebar icon CSS regression tests
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createSettingsMiniDom, assertCssHygiene } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const { createThemeToggleController } = require(path.join(ROOT, 'src', 'runtime', 'theme-toggle.js'));

function makeControllerHarness({
  initialOverride = 'auto',
  initialClass = 'theme-dark',
  isD = () => false,
  computedVars = {},
  electronNative = null,
  titlebarRect = { height: 30 },
  canvasPixel = null,
} = {}) {
  const { doc } = createSettingsMiniDom();
  const inner = doc.createElement('div');
  inner.className = 'h-full w-full dark';
  let innerToggleCalls = 0;
  const origAdd = inner.classList.add.bind(inner.classList);
  const origRemove = inner.classList.remove.bind(inner.classList);
  const origContains = inner.classList.contains.bind(inner.classList);
  inner.classList = {
    add(...cs) { if (cs.includes('dark')) innerToggleCalls += 1; for (const c of cs) origAdd(c); },
    remove(...cs) { if (cs.includes('dark')) innerToggleCalls += 1; for (const c of cs) origRemove(c); },
    contains(c) { return origContains(c); },
    toggle(c, force) {
      if (c === 'dark') innerToggleCalls += 1;
      const on = force === undefined ? !origContains(c) : Boolean(force);
      if (on) origAdd(c);
      else origRemove(c);
      return on;
    },
  };
  doc.body.className = initialClass;
  if (initialClass.includes('dark')) doc.body.appendChild(inner);

  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    if (typeof el.append !== 'function') el.append = (...ns) => { for (const n of ns) if (n) el.appendChild(n); };
    if (String(tag).toLowerCase() === 'canvas' && canvasPixel) {
      el.getContext = () => ({
        fillStyle: '',
        clearRect() {},
        fillRect() {},
        getImageData() {
          return { data: canvasPixel(this.fillStyle) };
        },
      });
    }
    return el;
  };
  doc.createElementNS = (_ns, tag) => doc.createElement(tag);

  let curVars = { ...computedVars };
  const cfg = { themeOverride: initialOverride, language: 'zh-CN', performanceMode: 'balanced' };
  const W = {
    innerWidth: 1280,
    innerHeight: 800,
    electronNative,
    navigator: titlebarRect ? { windowControlsOverlay: { getTitlebarAreaRect: () => titlebarRect } } : {},
    getComputedStyle: () => ({
      getPropertyValue: (k) => curVars[k] || '',
    }),
    dispatchEvent() {},
  };

  const ctl = createThemeToggleController({
    W,
    D: doc,
    gC: () => cfg,
    sO: (v) => { cfg.themeOverride = v; },
    gL: () => cfg.language,
    isD,
    mR: () => true,
    aR: () => {},
    eO: () => {},
    oT: () => {},
    gM: (fn) => fn(),
    sA: (el, k, v) => {
      if (el.getAttribute(k) !== String(v)) el.setAttribute(k, String(v));
    },
  });

  return {
    doc,
    W,
    cfg,
    ctl,
    inner,
    getInnerToggleCalls: () => innerToggleCalls,
    setComputedVars: (next) => { curVars = { ...next }; },
  };
}

test('1. dom() synchronizes inner div.h-full.w-full.dark across light/dark/auto without redundant mutations and restores on dispose', () => {
  const { doc, ctl, inner, getInnerToggleCalls } = makeControllerHarness();

  // Auto before any override is a no-op
  ctl.dom('auto', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), true);
  assert.equal(getInnerToggleCalls(), 0);

  // Switch to light: removes .dark once
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false, 'light mode must remove .dark from inner host root');
  assert.equal(getInnerToggleCalls(), 1);

  // Repeated light call must NOT mutate classList again
  ctl.dom('light', doc.documentElement);
  assert.equal(getInnerToggleCalls(), 1, 'repeated light dom() must skip redundant mutation');

  // Switch to dark: restores .dark once
  ctl.dom('dark', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), true, 'dark mode must re-add .dark to inner host root');
  assert.equal(getInnerToggleCalls(), 2);

  // Repeated dark call must NOT mutate classList again
  ctl.dom('dark', doc.documentElement);
  assert.equal(getInnerToggleCalls(), 2, 'repeated dark dom() must skip redundant mutation');

  // Switch back to light, then auto: restores initial .dark=true
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false);
  ctl.dom('auto', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), true, 'auto mode must restore initial inner .dark state');

  // Switch to light then dispose(): stop(true) must restore initial .dark state cleanly
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false);
  ctl.dispose();
  assert.equal(inner.classList.contains('dark'), true, 'dispose() must restore inner .dark state');
});

test('2. syncOverlay() normalizes hex/rgb/fallback colors, deduplicates IPC, and respects customWindowControls', () => {
  const overlayCalls = [];
  const { ctl, setComputedVars } = makeControllerHarness({
    computedVars: { '--sidebar': '#e8eef6', '--secondary-foreground': 'rgb(51, 65, 85)' },
    electronNative: {
      customWindowControls: false,
      setTitleBarOverlay(opts) { overlayCalls.push(opts); },
    },
  });

  // 1) Light theme with hex + rgb
  ctl.syncOverlay(false);
  assert.deepEqual(overlayCalls, [{ color: '#e8eef6', symbolColor: '#334155' }]);

  // 2) Deduplication: identical values must NOT trigger another IPC call
  ctl.syncOverlay(false);
  assert.equal(overlayCalls.length, 1, 'identical color/symbolColor must be deduplicated');

  // 3) rgba solid + transparent alpha fallback
  setComputedVars({ '--sidebar': 'rgba(16, 16, 15, 1)', '--secondary-foreground': 'rgba(0, 0, 0, 0)' });
  ctl.syncOverlay(true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#10100f', symbolColor: '#FAFAFA' });

  // 4) Empty / transparent values use exact light & dark fallbacks
  setComputedVars({ '--sidebar': 'transparent', '--secondary-foreground': '' });
  ctl.syncOverlay(false);
  assert.deepEqual(overlayCalls.at(-1), { color: '#E8EEF6', symbolColor: '#18181B' });
  ctl.syncOverlay(true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#09090B', symbolColor: '#FAFAFA' });

  // 5) dispose() clears dedup cache key so a subsequent call writes again
  const prevLen = overlayCalls.length;
  ctl.dispose();
  ctl.syncOverlay(true);
  assert.equal(overlayCalls.length, prevLen + 1, 'stop(true)/dispose() must reset overlay dedup cache');

  // 6) customWindowControls === true must skip setTitleBarOverlay completely
  const skippedCalls = [];
  const customHarness = makeControllerHarness({
    computedVars: { '--sidebar': '#09090B', '--secondary-foreground': '#C4C4CE' },
    electronNative: {
      customWindowControls: true,
      setTitleBarOverlay(opts) { skippedCalls.push(opts); },
    },
  });
  customHarness.ctl.syncOverlay(true);
  assert.equal(skippedCalls.length, 0, 'customWindowControls === true must skip setTitleBarOverlay');

  // 7) Destroyed / post-dispose force=true restores host overlay while unforced sync stays gated
  const destroyCalls = [];
  let destroyed = false;
  const destroyHarness = makeControllerHarness({
    initialClass: 'theme-light',
    computedVars: { '--sidebar': '#E8EEF6', '--secondary-foreground': '#18181B' },
    isD: () => destroyed,
    electronNative: {
      setTitleBarOverlay(opts) { destroyCalls.push(opts); },
    },
  });
  destroyHarness.ctl.dom('dark', destroyHarness.doc.documentElement);
  destroyed = true;
  destroyHarness.ctl.dispose();
  destroyHarness.ctl.syncOverlay(true);
  assert.equal(destroyCalls.length, 0, 'unforced syncOverlay must remain skipped after destroyed=true');
  destroyHarness.ctl.syncOverlay(null, true);
  assert.deepEqual(destroyCalls, [{ color: '#E8EEF6', symbolColor: '#18181B' }], 'force=true after dispose() must restore host overlay from restored DOM/theme');
});

test('3. style.css removes blue dot pseudo-element and aligns #ag-prism-theme-toggle, while dock-shell hosts ag-prism-dock-trigger CSS', () => {
  const styleCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const shellSrc = fs.readFileSync(path.join(ROOT, 'vendor', 'prism-dock', 'dock-shell.js'), 'utf8');
  const uiRuntimeSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');

  assertCssHygiene(styleCss, 'style.css');
  assert.equal(styleCss.includes('[data-override]:not([data-override="auto"])::after'), false, 'style.css must remove the misleading blue dot pseudo-element');
  assert.equal(styleCss.includes('ag-prism-dock-trigger'), false, 'style.css must offload dock-trigger rules to Ch20 dock-shell.js');
  assert.match(styleCss, /\[data-testid="pane-titlebar-toolbar"\]\{[^}]*gap:4px!important\}/, 'style.css must enforce 4px gap on pane-titlebar-toolbar');
  assert.match(
    styleCss,
    /#ag-prism-theme-toggle\{[^\n]*width:28px;height:28px;[^\n]*border-radius:6px!important;[^\n]*color:var\(--secondary-foreground,var\(--muted-foreground\)\)/,
    'style.css must style #ag-prism-theme-toggle with 28x28, 6px radius and secondary-foreground color'
  );
  assert.match(
    styleCss,
    /#ag-prism-theme-toggle\{[^\n]*& svg\{[^}]*width:18px;height:18px;[^}]*stroke-width:1\.8/,
    'style.css must style #ag-prism-theme-toggle svg with 18x18 and 1.8 stroke-width'
  );
  assert.match(
    shellSrc,
    /ag-prism-dock-trigger-css[\s\S]*\.ag-prism-dock-trigger\[data-testid="ag-prism-dock-trigger"\][\s\S]*width:28px;height:28px;[\s\S]*border-radius:6px!important;[\s\S]*width:18px;height:18px;[\s\S]*stroke-width:1\.8/,
    'dock-shell.js must inject unified 28x28, 6px radius, 18x18 SVG styles for ag-prism-dock-trigger'
  );
  assert.ok(uiRuntimeSrc.includes('th.syncOverlay?.(dk);'), 'ui-runtime.js applyRootAttrs must invoke th.syncOverlay?.(dk)');
  assert.ok(uiRuntimeSrc.includes("'ag-prism-wp-vars-updated'"), 'ui-runtime.js must bind ag-prism-wp-vars-updated listener');
});

test('4. Wave F: 24x24 optically aligned SVG paths & wallpaper-aware TitleBarOverlay with hole/off/destroy fallback', () => {
  const overlayCalls = [];
  let destroyed = false;
  const { doc, ctl, setComputedVars } = makeControllerHarness({
    initialClass: 'theme-dark',
    isD: () => destroyed,
    computedVars: {
      '--sidebar': '#0B0D14',
      '--secondary-foreground': '#C4C8D4',
      '--ag-wp-titlebar-overlay-bg': '#1F2A38',
      '--ag-wp-titlebar-overlay-fg': '#F8FAFC',
    },
    electronNative: {
      customWindowControls: false,
      setTitleBarOverlay(opts) { overlayCalls.push(opts); },
    },
  });

  // 1) Mount SVG uses 24x24 viewBox and optically centered moon/sun paths
  const toolbar = doc.createElement('div');
  toolbar.setAttribute('data-testid', 'pane-titlebar-toolbar');
  doc.body.appendChild(toolbar);
  ctl.mount();
  const btn = toolbar.querySelector('#ag-prism-theme-toggle');
  assert.ok(btn, '#ag-prism-theme-toggle must mount into pane-titlebar-toolbar');
  const svg = btn.querySelector('svg');
  assert.equal(svg?.getAttribute('viewBox'), '0 0 24 24', 'theme toggle SVG must use 0 0 24 24 viewBox');
  const moon = svg?.children?.find((n) => n.getAttribute('class') === 'ag-th-moon');
  const sun = svg?.children?.find((n) => n.getAttribute('class') === 'ag-th-sun');
  assert.ok(moon && sun, 'theme toggle SVG must render both moon and sun paths');
  assert.ok(moon.getAttribute('d')?.includes('20.2 12') && moon.getAttribute('d')?.includes('4.2'), 'moon path must be calibrated to 24x24 optical center');
  assert.ok(sun.getAttribute('d')?.includes('M16 12a4 4') && sun.getAttribute('d')?.includes('V20'), 'sun path must be calibrated to 24x24 optical center');

  // 2) Wallpaper on (no hole) prefers --ag-wp-titlebar-overlay-bg/fg
  const h = doc.documentElement;
  h.setAttribute('data-ag-prism-wallpaper', 'on');
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#1F2A38', symbolColor: '#F8FAFC' });

  // 3) Missing --ag-wp-titlebar-overlay-fg falls back to dark/light default symbol color (not --secondary-foreground)
  setComputedVars({
    '--sidebar': '#0B0D14',
    '--secondary-foreground': '#C4C8D4',
    '--ag-wp-titlebar-overlay-bg': '#223344',
    '--ag-wp-titlebar-overlay-fg': '',
  });
  ctl.syncOverlay(false, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#223344', symbolColor: '#18181B' });
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#223344', symbolColor: '#FAFAFA' });

  // 4) Hole state immediately reverts to native --sidebar / --secondary-foreground
  h.setAttribute('data-ag-prism-wallpaper-hole', '1');
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#0B0D14', symbolColor: '#C4C8D4' });

  // 5) Clearing hole restores wallpaper overlay, turning wallpaper off reverts cleanly
  h.removeAttribute('data-ag-prism-wallpaper-hole');
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#223344', symbolColor: '#FAFAFA' });
  h.removeAttribute('data-ag-prism-wallpaper');
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#0B0D14', symbolColor: '#C4C8D4' });

  // 6) Destroyed + force=true ignores lingering wallpaper attrs and restores native host overlay
  h.setAttribute('data-ag-prism-wallpaper', 'on');
  ctl.syncOverlay(true, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#223344', symbolColor: '#FAFAFA' });
  destroyed = true;
  ctl.dispose();
  ctl.syncOverlay(null, true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#0B0D14', symbolColor: '#C4C8D4' });
});
