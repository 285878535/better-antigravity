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
    add(...cs) { for (const c of cs) origAdd(c); },
    remove(...cs) { for (const c of cs) origRemove(c); },
    contains(c) { return origContains(c); },
    toggle(c, force) {
      innerToggleCalls += 1;
      const on = force === undefined ? !origContains(c) : Boolean(force);
      if (on) origAdd(c);
      else origRemove(c);
      return on;
    },
  };
  doc.body.className = 'theme-dark';
  doc.body.appendChild(inner);

  const origCreate = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreate(tag);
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
    getCfg: () => cfg,
    setThemeOverride: (v) => { cfg.themeOverride = v; },
    getLang: () => cfg.language,
    isDestroyed: () => false,
    motionReduced: () => true,
    applyRootAttrs: () => {},
    emitThemeOverride: () => {},
    onThemeChange: () => {},
    runGuardedMut: (fn) => fn(),
    setAttrIfChanged: (el, k, v) => {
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
  assert.equal(inner.hasAttribute('data-ag-prism-inner-dark'), false);
  assert.equal(getInnerToggleCalls(), 0);

  // Switch to light: removes .dark once and tags node
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false, 'light mode must remove .dark from inner host root');
  assert.equal(inner.getAttribute('data-ag-prism-inner-dark'), '1');
  assert.equal(getInnerToggleCalls(), 1);

  // Repeated light call must NOT mutate classList again
  ctl.dom('light', doc.documentElement);
  assert.equal(getInnerToggleCalls(), 1, 'repeated light dom() must skip redundant toggle');

  // Switch to dark: restores .dark once
  ctl.dom('dark', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), true, 'dark mode must re-add .dark to inner host root');
  assert.equal(getInnerToggleCalls(), 2);

  // Repeated dark call must NOT mutate classList again
  ctl.dom('dark', doc.documentElement);
  assert.equal(getInnerToggleCalls(), 2, 'repeated dark dom() must skip redundant toggle');

  // Switch back to light, then auto: restores initial .dark=true and removes tag
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false);
  ctl.dom('auto', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), true, 'auto mode must restore initial inner .dark state');
  assert.equal(inner.hasAttribute('data-ag-prism-inner-dark'), false, 'auto mode must remove marker attribute');

  // Switch to light then dispose(): stop(true) must restore initial .dark state cleanly
  ctl.dom('light', doc.documentElement);
  assert.equal(inner.classList.contains('dark'), false);
  ctl.dispose();
  assert.equal(inner.classList.contains('dark'), true, 'dispose() must restore inner .dark state');
  assert.equal(inner.hasAttribute('data-ag-prism-inner-dark'), false);
});

test('2. syncOverlay() normalizes hex/rgb/oklch/fallback colors, attaches titlebar height, deduplicates IPC, and respects customWindowControls', () => {
  const overlayCalls = [];
  const { ctl, setComputedVars } = makeControllerHarness({
    computedVars: { '--sidebar': '#e8eef6', '--secondary-foreground': 'rgb(51, 65, 85)' },
    electronNative: {
      customWindowControls: false,
      setTitleBarOverlay(opts) { overlayCalls.push(opts); },
    },
    titlebarRect: { height: 30.4 },
    canvasPixel: (fill) => (fill.startsWith('oklch') ? [16, 16, 15, 255] : [0, 0, 0, 0]),
  });

  // 1) Light theme with hex + rgb
  ctl.syncOverlay(false);
  assert.deepEqual(overlayCalls, [{ color: '#E8EEF6', symbolColor: '#334155', height: 30 }]);

  // 2) Deduplication: identical values must NOT trigger another IPC call
  ctl.syncOverlay(false);
  assert.equal(overlayCalls.length, 1, 'identical color/symbolColor/height must be deduplicated');

  // 3) oklch normalization via 1x1 canvas + transparent alpha fallback
  setComputedVars({ '--sidebar': 'oklch(0.18 0.005 90)', '--secondary-foreground': 'rgba(0, 0, 0, 0)' });
  ctl.syncOverlay(true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#10100F', symbolColor: '#FAFAFA', height: 30 });

  // 4) Empty / transparent values use exact light & dark fallbacks
  setComputedVars({ '--sidebar': 'transparent', '--secondary-foreground': '' });
  ctl.syncOverlay(false);
  assert.deepEqual(overlayCalls.at(-1), { color: '#E8EEF6', symbolColor: '#18181B', height: 30 });
  ctl.syncOverlay(true);
  assert.deepEqual(overlayCalls.at(-1), { color: '#09090B', symbolColor: '#FAFAFA', height: 30 });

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
});

test('3. style.css removes blue dot pseudo-element and unifies titlebar theme-toggle & dock-trigger geometry, and ui-runtime wires syncOverlay', () => {
  const styleCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const uiRuntimeSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');

  assertCssHygiene(styleCss, 'style.css');
  assert.equal(styleCss.includes('[data-override]:not([data-override="auto"])::after'), false, 'style.css must remove the misleading blue dot pseudo-element');
  assert.match(styleCss, /\[data-testid="pane-titlebar-toolbar"\]\{display:inline-flex;align-items:center;gap:4px!important\}/, 'style.css must enforce 4px gap on pane-titlebar-toolbar');
  assert.match(
    styleCss,
    /#ag-prism-theme-toggle,html\[data-ag-cs-style="1"\] \[data-testid="ag-prism-dock-trigger"\]\.ag-prism-dock-trigger\{[^}]*width:28px;height:28px;[^}]*border-radius:6px!important;[^}]*color:var\(--secondary-foreground,var\(--muted-foreground\)\)/,
    'style.css must unify 28x28, 6px radius and secondary-foreground color for both titlebar buttons'
  );
  assert.match(
    styleCss,
    /#ag-prism-theme-toggle svg,html\[data-ag-cs-style="1"\] \[data-testid="ag-prism-dock-trigger"\]\.ag-prism-dock-trigger svg\{[^}]*width:16px;height:16px;[^}]*stroke-width:1\.65/,
    'style.css must unify 16x16 SVG and 1.65 stroke-width for both titlebar buttons'
  );
  assert.ok(uiRuntimeSrc.includes('th.syncOverlay?.(dk);'), 'ui-runtime.js applyRootAttrs must invoke th.syncOverlay?.(dk)');
});
