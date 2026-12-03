import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const clipMod = require(path.join(ROOT, 'vendor/workbench/overlay-scrollbar-clip.js'));
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeMockEl(tag, opts = {}) {
  const attrs = new Map();
  if (opts.testid) attrs.set('data-testid', opts.testid);
  if (opts.orientation) attrs.set('data-orientation', opts.orientation);
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) attrs.set(k, v);
  const classes = new Set(opts.classes || []);
  let rect = opts.rect || { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 };
  const children = [];
  const el = {
    nodeType: 1,
    tagName: String(tag || 'div').toUpperCase(),
    style: { ...(opts.style || {}) },
    children,
    parentNode: null,
    parentElement: null,
    isConnected: opts.isConnected ?? true,
    classList: { contains: (c) => classes.has(c), add: (c) => classes.add(c), remove: (c) => classes.delete(c) },
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    hasAttribute: (k) => attrs.has(k),
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: (k) => attrs.delete(k),
    getBoundingClientRect: () => rect,
    setRect: (next) => { rect = next; },
    appendChild: (ch) => { ch.parentNode = el; ch.parentElement = el; children.push(ch); return ch; },
    contains: (target) => {
      if (target === el) return true;
      return children.some((c) => c === target || c.contains?.(target));
    },
    closest: (sel) => {
      const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
      let cur = el;
      while (cur) {
        for (const p of parts) {
          if (p.startsWith('[') && p.endsWith(']')) {
            const m = p.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
            if (m && (m[2] !== undefined ? cur.getAttribute?.(m[1]) === m[2] : cur.hasAttribute?.(m[1]))) return cur;
          } else if (p.startsWith('.') && cur.classList?.contains?.(p.slice(1))) {
            return cur;
          }
        }
        cur = cur.parentNode;
      }
      return null;
    },
  };
  return el;
}

function makeEnv(opts = {}) {
  const docListeners = new Map();
  const winListeners = new Map();
  const body = makeMockEl('body');
  const vps = [];
  const clipped = [];
  let efpResult = opts.efpResult;

  const collectAttr = (el, out) => {
    if (el.hasAttribute?.('data-ag-sb-clip')) out.push(el);
    for (const c of el.children || []) collectAttr(c, out);
  };

  const doc = {
    body,
    documentElement: makeMockEl('html'),
    addEventListener: (ev, fn) => {
      if (!docListeners.has(ev)) docListeners.set(ev, new Set());
      docListeners.get(ev).add(fn);
    },
    removeEventListener: (ev, fn) => docListeners.get(ev)?.delete(fn),
    querySelectorAll: (sel) => {
      if (sel === '[data-testid="autoscroll-viewport"]') return vps;
      if (sel === `[${clipMod.ATTR_CLIP}]`) {
        const out = [];
        collectAttr(body, out);
        return out;
      }
      return [];
    },
    ...(opts.disableEfp ? {} : {
      elementsFromPoint: (x, y) => (typeof efpResult === 'function' ? efpResult(x, y) : (efpResult || [])),
    }),
  };

  const moCalls = [];
  class MockMO {
    constructor(cb) { this.cb = cb; this.disconnected = false; moCalls.push(this); }
    observe(target, config) { this.observed = this.observed || []; this.observed.push({ target, config }); }
    disconnect() { this.disconnected = true; }
    trigger(muts) { this.cb(muts); }
  }

  let nowMs = 1000;
  const win = {
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, new Set());
      winListeners.get(ev).add(fn);
    },
    removeEventListener: (ev, fn) => winListeners.get(ev)?.delete(fn),
    requestAnimationFrame: (fn) => { fn(); return 1; },
    cancelAnimationFrame: () => {},
    MutationObserver: MockMO,
  };

  return {
    doc, win, body, vps, docListeners, winListeners, moCalls, clipped,
    setNow: (ms) => { nowMs = ms; },
    now: () => nowMs,
    setEfp: (fn) => { efpResult = fn; },
    addVp: (rect, opts2 = {}) => {
      const vp = makeMockEl('div', { testid: 'autoscroll-viewport', rect, ...opts2 });
      body.appendChild(vp);
      vps.push(vp);
      return vp;
    },
    addFixedBar: (rect, opts2 = {}) => {
      const bar = makeMockEl('div', { testid: 'overlay-scrollbar', classes: ['fixed'], rect, ...opts2 });
      body.appendChild(bar);
      return bar;
    },
  };
}

test('PR #248: vertical & horizontal scrollbar clipping + in-bounds restore', () => {
  const env = makeEnv({ disableEfp: true });
  const vp = env.addVp({ left: 100, top: 80, right: 500, bottom: 400, width: 400, height: 320 });
  const vBar = env.addFixedBar({ left: 492, top: 60, right: 500, bottom: 430, width: 8, height: 370 });
  const hBar = env.addFixedBar({ left: 80, top: 392, right: 520, bottom: 400, width: 440, height: 8 }, { orientation: 'horizontal' });

  const guard = clipMod.createOverlayScrollbarClipGuard({ doc: env.doc, win: env.win, useDomBus: false });
  const st1 = guard.sync();
  assert.equal(st1.clippedScrollbars, 2);
  assert.equal(st1.trackedBars, 2);
  assert.equal(vBar.style.clipPath, 'inset(20px 0px 30px 0px)');
  assert.equal(vBar.getAttribute('data-ag-sb-clip'), '1');
  assert.equal(hBar.style.clipPath, 'inset(0px 20px 0px 20px)');
  assert.equal(hBar.getAttribute('data-ag-sb-clip'), '1');

  // Fully clipped when completely scrolled past viewport height
  vBar.setRect({ left: 492, top: 410, right: 500, bottom: 450, width: 8, height: 40 });
  // Simulate scroll event inside vp so recentVp resolves owner even when completely outside
  const inner = makeMockEl('div');
  vp.appendChild(inner);
  for (const fn of env.docListeners.get('scroll') || []) fn({ target: inner });
  vBar.setRect({ left: 492, top: 410, right: 500, bottom: 450, width: 8, height: 40 });
  // Trigger sync with cached owner -> full clip
  const st2 = guard.sync();
  assert.equal(vBar.style.clipPath, 'inset(100% 0 0 0)');
  assert.equal(st2.clippedScrollbars, 2);

  // Restore when moved inside viewport bounds
  vBar.setRect({ left: 492, top: 100, right: 500, bottom: 380, width: 8, height: 280 });
  hBar.setRect({ left: 120, top: 392, right: 480, bottom: 400, width: 360, height: 8 });
  const st3 = guard.sync();
  assert.equal(st3.clippedScrollbars, 0);
  assert.equal(vBar.style.clipPath, '');
  assert.equal(vBar.hasAttribute('data-ag-sb-clip'), false);
  assert.equal(hBar.style.clipPath, '');
  assert.equal(hBar.hasAttribute('data-ag-sb-clip'), false);

  guard.destroy();
  assert.equal(guard.getStats().destroyed, true);
});

test('PR #248: popup/sidebar isolation skips bars owned by or behind popup overlays', () => {
  const env = makeEnv();
  const vp = env.addVp({ left: 50, top: 50, right: 500, bottom: 500, width: 450, height: 450 });
  const dialog = makeMockEl('div', { attrs: { role: 'dialog' } });
  const dialogVp = makeMockEl('div', { testid: 'autoscroll-viewport', rect: { left: 100, top: 100, right: 400, bottom: 400, width: 300, height: 300 } });
  dialog.appendChild(dialogVp);
  env.body.appendChild(dialog);
  env.vps.push(dialogVp);

  const popupChild = makeMockEl('div', { testid: 'side-question-panel' });
  env.body.appendChild(popupChild);
  env.setEfp(() => [popupChild]);

  const bar = env.addFixedBar({ left: 490, top: 30, right: 498, bottom: 200, width: 8, height: 170 });
  const guard = clipMod.createOverlayScrollbarClipGuard({ doc: env.doc, win: env.win, useDomBus: false });
  const st = guard.sync();
  assert.equal(st.clippedScrollbars, 0);
  assert.equal(bar.hasAttribute('data-ag-sb-clip'), false);
  assert.ok(clipMod.POPUP_BAR_SEL.includes('[role="dialog"]'));
  assert.ok(clipMod.POPUP_BAR_SEL.includes('[data-testid="bottom-terminal-panel"]'));

  // Now elementsFromPoint returns main vp -> clipping engages
  env.setEfp(() => [vp]);
  const st2 = guard.sync();
  assert.equal(st2.clippedScrollbars, 1);
  assert.equal(bar.style.clipPath, 'inset(20px 0px 0px 0px)');
  guard.destroy();
});

test('PR #248: dom-bus integration, MutationObserver fallback, and destroy cleanup', () => {
  const env = makeEnv({ disableEfp: true });
  env.addVp({ left: 0, top: 40, right: 300, bottom: 300, width: 300, height: 260 });
  const bar = env.addFixedBar({ left: 292, top: 20, right: 300, bottom: 250, width: 8, height: 230 });

  let unsubCalled = false;
  let busSubArgs = null;
  const domBus = {
    subscribe: (name, cb, opts) => {
      busSubArgs = { name, cb, opts };
      return () => { unsubCalled = true; };
    },
  };

  const guardBus = clipMod.createOverlayScrollbarClipGuard({ doc: env.doc, win: env.win, domBus });
  assert.equal(guardBus.getStats().usingDomBus, true);
  assert.equal(env.moCalls.length, 0);
  assert.equal(busSubArgs.name, 'overlay-scrollbar-clip');
  assert.equal(busSubArgs.opts.observeOptions.childList, true);
  assert.ok(busSubArgs.opts.filter({ type: 'childList', target: env.body, addedNodes: [bar], removedNodes: [] }));
  assert.ok(!busSubArgs.opts.filter({ type: 'childList', target: makeMockEl('div'), addedNodes: [bar], removedNodes: [] }));

  guardBus.sync();
  assert.equal(bar.style.clipPath, 'inset(20px 0px 0px 0px)');
  guardBus.destroy();
  assert.equal(unsubCalled, true);
  assert.equal(bar.style.clipPath, '');
  assert.equal(bar.hasAttribute('data-ag-sb-clip'), false);
  assert.equal(env.docListeners.get('scroll')?.size ?? 0, 0);
  assert.equal(env.winListeners.get('resize')?.size ?? 0, 0);

  // Fallback MutationObserver without domBus
  const guardMo = clipMod.createOverlayScrollbarClipGuard({ doc: env.doc, win: env.win, useDomBus: false });
  assert.equal(guardMo.getStats().usingDomBus, false);
  assert.equal(env.moCalls.length, 1);
  assert.deepEqual(env.moCalls[0].observed[0].config, { childList: true });
  guardMo.sync();
  assert.equal(bar.style.clipPath, 'inset(20px 0px 0px 0px)');
  guardMo.destroy();
  assert.equal(env.moCalls[0].disconnected, true);
  assert.equal(bar.style.clipPath, '');
});

test('PR #248: Ch15 workbenchEnhancer budget <= 57344 B, off=0 B, and wrapper controller hooks', () => {
  const clipSrc = fs.readFileSync(path.join(ROOT, 'vendor/workbench/overlay-scrollbar-clip.js'), 'utf8');
  assert.ok(clipSrc.split('\n').length <= 400);
  assert.equal(clipSrc.includes('innerHTML'), false);

  const ch15 = cdp.CHANNEL_REGISTRY.find((c) => c.id === 'workbenchEnhancer');
  assert.ok(ch15);
  const offPayload = ch15.build({ ...cdp.DEFAULT_CONFIG, sidebarRestyle: false, sidebarNavFold: false, scrollBottomMotion: 'off', workbenchEnhancer: false }, { noDiskCache: true });
  assert.equal(offPayload, '');

  const onPayload = ch15.build({ ...cdp.DEFAULT_CONFIG, sidebarRestyle: true }, { noDiskCache: true });
  const byteLen = Buffer.byteLength(onPayload, 'utf8');
  assert.ok(byteLen > 0 && byteLen <= ch15.budgetBytes, `Ch15 ${byteLen} B > ${ch15.budgetBytes} B`);

  // Verify wrap() integrates cleanly with createHostEnhancerController
  const sandbox = { window: {}, globalThis: null, document: makeEnv().doc };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(clipSrc, sandbox);

  let origSyncCount = 0;
  let origDestroyCount = 0;
  const mockMod = {
    createHostEnhancerController: () => ({
      sync: () => { origSyncCount += 1; return 'synced'; },
      destroy: () => { origDestroyCount += 1; return 'destroyed'; },
      getDebugState: () => ({ hostKey: 42 }),
    }),
  };
  sandbox.__agPrismScrollbarClip.w(mockMod);
  const env = makeEnv({ disableEfp: true });
  env.addVp({ left: 0, top: 30, right: 300, bottom: 300, width: 300, height: 270 });
  env.addFixedBar({ left: 292, top: 10, right: 300, bottom: 250, width: 8, height: 240 });

  const ctl = mockMod.createHostEnhancerController({ doc: env.doc, win: env.win, useDomBus: false });
  assert.equal(ctl.sync(), 'synced');
  assert.equal(origSyncCount, 1);
  const dbg = ctl.getDebugState();
  assert.equal(dbg.hostKey, 42);
  assert.equal(dbg.clippedScrollbars, 1);
  assert.equal(ctl.destroy(), 'destroyed');
  assert.equal(origDestroyCount, 1);
  assert.equal(sandbox.__agPrismScrollbarClip.__activeGuard, null);
});
