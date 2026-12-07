import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const { HOST_INTERACTION_SELECTORS } = require('../src/compat/host-selectors.cjs');

test('B10-6: host-selectors, style.css, and wallpaper optics register real Antigravity 2.38 composer-top Hook/approval/notification cards & .agy-scroll-bottom inset rainbow rim', () => {
  assert.equal(HOST_INTERACTION_SELECTORS.inputBoxNotificationCard, '[data-testid="input-box-notification-card"]');
  assert.equal(HOST_INTERACTION_SELECTORS.inlinePermissionCard, '[data-testid="inline-permission-card"]');
  assert.equal(HOST_INTERACTION_SELECTORS.computerConfirmationCard, '[data-testid="computer-confirmation-card"]');
  assert.equal(HOST_INTERACTION_SELECTORS.computerPermissionsCard, '[data-testid="computer-permissions-card"]');

  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  assert.ok(css.split(/\r?\n/).length <= 800, 'style.css must remain <= 800 lines');
  // Pure ASCII & zero :has(
  assert.equal(/[^\x09\x0a\x0d\x20-\x7e]/.test(css), false, 'style.css must stay pure ASCII');
  assert.equal(/:has\(/i.test(css), false, 'style.css must contain zero :has(');

  // Composer-top cards styled via shared rule preserving native padding (padding:0 only on takeover frame/card)
  assert.match(css, /& \[data-ag-cs-top-card="1"\],& :is\(\[data-testid="queued-messages-card"\],\[data-testid="interaction-takeover-card"\],\.agy-takeover-frame\)\{[^}]*border-radius:var\(--ag-cs-r-lg\)!important;/);
  assert.equal(/& \[data-ag-cs-top-card="1"\],& :is\(\[data-testid="queued-messages-card"\],\[data-testid="interaction-takeover-card"\],\.agy-takeover-frame\)\{[^}]*padding\s*:\s*0/.test(css), false, 'top cards must preserve native padding');

  // .agy-scroll-bottom hard redlines: contain:layout style paint preserved, z-index:24 preserved, NEVER position:relative, inset:0 rim canvas, ::after hidden under prism-cv="1"
  const sbMatch = css.match(/&\s*\.agy-scroll-bottom\{([^\n]+)\}/);
  assert.ok(sbMatch, '.agy-scroll-bottom rule must exist in style.css');
  const sbRule = sbMatch[1];
  assert.match(sbRule, /contain:layout style paint;/, '.agy-scroll-bottom must preserve contain:layout style paint');
  assert.match(sbRule, /z-index:24!important;/, '.agy-scroll-bottom must preserve z-index:24!important');
  assert.equal(/position\s*:\s*relative/i.test(sbRule), false, '.agy-scroll-bottom must NEVER set position:relative');
  assert.match(css, /\.agy-scroll-bottom>\.ag-cs-prism-rim-cv\{[^}]*inset:0!important;/, '.agy-scroll-bottom prism rim canvas must use inset:0!important');
  assert.match(sbRule, /&\[data-ag-cs-prism-cv="1"\]::after\{display:none!important\}/, '.agy-scroll-bottom must suppress static ::after when live prism canvas is active');

  const wpCss = fs.readFileSync(path.join(ROOT, 'vendor/wallpaper/optics-css.js'), 'utf8');
  const wpSurf = fs.readFileSync(path.join(ROOT, 'vendor/wallpaper/optics-css-surfaces.js'), 'utf8');
  assert.match(wpCss, /data-ag-cs-top-card="1"/);
  assert.match(wpSurf, /data-ag-cs-top-card="1"/);
});

test('B10-6: prism-rim-canvas uses ip=0 inset full rainbow prism (not mirror, not bottom reflect) for .agy-scroll-bottom', () => {
  const src = fs.readFileSync(path.join(ROOT, 'prism-rim-canvas.js'), 'utf8');
  const mod = { exports: {} };
  const strokeRects = [];
  const makeStyle = () => {
    const m = new Map();
    return {
      setProperty: (k, v) => m.set(k, String(v)),
      removeProperty: (k) => m.delete(k),
      getPropertyValue: (k) => m.get(k) || '',
    };
  };
  const cvEl = {
    tagName: 'CANVAS',
    nodeType: 1,
    isConnected: true,
    width: 0,
    height: 0,
    style: makeStyle(),
    dataset: {},
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    remove() { this.isConnected = false; },
    getContext: (t) => (t === '2d' ? {
      clearRect() {},
      save() {},
      restore() {},
      beginPath() {},
      roundRect(x, y, w, h, r) { strokeRects.push({ x, y, w, h, r }); },
      stroke() {},
      createRadialGradient: () => ({ addColorStop() {} }),
      setTransform() {},
      scale() {},
    } : null),
  };

  const sbBtn = {
    tagName: 'BUTTON',
    nodeType: 1,
    isConnected: true,
    style: makeStyle(),
    attrs: { 'data-ag-cs-prism-box': '1' },
    classList: { contains: (c) => c === 'agy-scroll-bottom', add() {}, remove() {} },
    getAttribute(k) { return this.attrs[k] ?? null; },
    hasAttribute(k) { return k in this.attrs; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    removeAttribute(k) { delete this.attrs[k]; },
    appendChild() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    getBoundingClientRect: () => ({ left: 500, top: 600, width: 32, height: 32, right: 532, bottom: 632 }),
  };

  let pendingRaf = null;
  const doc = {
    hidden: false,
    documentElement: {
      attrs: { 'data-ag-cs-composer': 'on', 'data-ag-cs-ambient': '100', 'data-ag-cs-motion': 'ultra' },
      getAttribute(k) { return this.attrs[k] ?? null; },
      hasAttribute(k) { return k in this.attrs; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      removeAttribute(k) { delete this.attrs[k]; },
      addEventListener() {},
      removeEventListener() {},
    },
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: (sel) => (sel.includes('data-ag-cs-prism-box') ? [sbBtn] : []),
    getElementById: () => null,
    createElement: () => cvEl,
  };
  const win = {
    addEventListener() {},
    removeEventListener() {},
    getComputedStyle: () => ({ borderTopLeftRadius: '9px' }),
    devicePixelRatio: 1,
  };
  doc.defaultView = win;

  const ctx = vm.createContext({
    console, Math, Date, Number, String, Boolean, Array, Object, Set, Map, WeakMap, WeakSet,
    document: doc, window: win, performance: { now: () => 1000 },
    requestAnimationFrame: (fn) => { pendingRaf = fn; return 1; },
    cancelAnimationFrame: () => { pendingRaf = null; },
    getComputedStyle: win.getComputedStyle,
    setTimeout, clearTimeout, module: mod, exports: mod.exports,
  });
  ctx.globalThis = ctx;
  vm.runInContext(src, ctx, { filename: 'prism-rim-canvas.js' });

  const ctl = ctx.__agPrismRimCanvas.createPrismRimCanvasController({
    doc,
    isDestroyed: () => false,
    isDarkTheme: () => true,
    isComposerRestyleEnabled: () => true,
    motionReduced: () => false,
    canMountRealCanvas: () => true,
    setAttrIfChanged: (el, k, v) => el.setAttribute(k, v),
    runGuardedMut: (fn) => fn(),
  });

  ctl.onPointerMove({ clientX: 516, clientY: 616 });
  assert.ok(pendingRaf);
  pendingRaf(1016);
  // With ip=0 on 32x32 button, canvas width/height must be 32 (not 32 + 2*ip = 34!) so contain:paint never clips
  assert.equal(cvEl.width, 32, '.agy-scroll-bottom canvas width must stay strictly inside 32px (ip=0)');
  assert.equal(cvEl.height, 32, '.agy-scroll-bottom canvas height must stay strictly inside 32px (ip=0)');
  assert.equal(sbBtn.getAttribute('data-ag-cs-prism-cv'), '1');
  assert.equal(sbBtn.getAttribute('data-ag-cs-prism-reflect'), null, '.agy-scroll-bottom must NOT be restricted to reflect="bottom"');
  assert.equal(sbBtn.getAttribute('data-ag-cs-prism-mirror'), null, '.agy-scroll-bottom must NOT use silver-white prism-mirror');
  ctl.teardown();
});

test('B10-6: ui-runtime wires all composer-top cards (skipping inline-permission-card inside takeover-frame) and .agy-scroll-bottom', () => {
  const src = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  assert.match(src, /T_IN\s*=\s*'input-box-notification-card'/);
  assert.match(src, /T_IP\s*=\s*'inline-permission-card'/);
  assert.match(src, /T_CC\s*=\s*'computer-confirmation-card'/);
  assert.match(src, /T_CP\s*=\s*'computer-permissions-card'/);
  assert.match(src, /const sbBtns = qaD\('\.agy-scroll-bottom'\);/);
  // Anti-double-prism guard stays intact for nested inline-permission-card inside takeover-frame
  assert.match(src, /if\s*\(q\[K_PE\]\s*&&\s*cl\(q\[K_PE\],\s*`\$\{_ts\(T_TK\)\},\.agy-takeover-frame`\)\)\s*\{\s*if\s*\(ha\(q,\s*A_TC\)\)\s*ra\(q,\s*A_TC\);\s*continue;\s*\}/);
});
