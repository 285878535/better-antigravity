// Ch1/Ch26 宿主 GPU 空转抑制（雪花/结霜行为级归因与静止停刷）+ 离屏/隐藏大图 GIF 解码降载回归单测
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const snowEnh = require(path.join(ROOT, 'src', 'runtime', 'holiday-snow-enhancer.js'));
const mediaReclaim = require(path.join(ROOT, 'src', 'runtime', 'host-media-reclaim.js'));
const hostPerf = require(path.join(ROOT, 'src', 'runtime', 'host-perf-accelerator.js'));

function createMockHostEnv() {
  const observerRecords = { ioOpts: null, unobserved: [], disconnected: false };
  function createStyleObj() {
    const map = new Map();
    const s = {
      setProperty(k, v, p = '') {
        map.set(k, { val: String(v), prio: String(p || '') });
        const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        s[camel] = String(v);
      },
      removeProperty(k) {
        map.delete(k);
        const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        s[camel] = '';
      },
      getPropertyValue(k) { return map.get(k)?.val || ''; },
      getPropertyPriority(k) { return map.get(k)?.prio || ''; },
      minWidth: '', minHeight: '', aspectRatio: '', backgroundColor: '',
    };
    return s;
  }
  function makeEl(tagName) {
    const attrs = new Map();
    const children = [];
    const el = {
      nodeType: 1,
      tagName: String(tagName || 'div').toUpperCase(),
      id: '', className: '', src: '', srcset: '',
      complete: true, naturalWidth: 0, naturalHeight: 0, clientWidth: 0, clientHeight: 0, width: 0, height: 0,
      parentNode: null, parentElement: null, children, childNodes: children, isConnected: true,
      style: createStyleObj(),
      classList: { contains: (cls) => String(el.className || '').split(/\s+/).filter(Boolean).includes(cls) },
      setAttribute(k, v) {
        const val = String(v);
        attrs.set(k, val);
        if (k === 'id') el.id = val;
        if (k === 'class') el.className = val;
        if (k === 'src') el.src = val;
        if (k === 'srcset') el.srcset = val;
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) {
        attrs.delete(k);
        if (k === 'id') el.id = '';
        if (k === 'class') el.className = '';
        if (k === 'src') el.src = '';
        if (k === 'srcset') el.srcset = '';
      },
      appendChild(child) {
        if (!child) return child;
        if (child.parentNode && typeof child.remove === 'function') child.remove();
        child.parentNode = el; child.parentElement = el;
        const setConn = (n, val) => { n.isConnected = val; for (const c of n.children || []) setConn(c, val); };
        setConn(child, el.isConnected);
        children.push(child);
        return child;
      },
      remove() {
        if (el.parentNode) {
          const i = el.parentNode.children.indexOf(el);
          if (i >= 0) el.parentNode.children.splice(i, 1);
        }
        el.parentNode = el.parentElement = null;
        const setDis = (n) => { n.isConnected = false; for (const c of n.children || []) setDis(c); };
        setDis(el);
      },
      closest(sel) {
        for (let cur = el; cur; cur = cur.parentElement) if (matchOne(cur, sel)) return cur;
        return null;
      },
      querySelector(sel) { return walkAll(el, sel)[0] || null; },
      querySelectorAll(sel) { return walkAll(el, sel); },
      getBoundingClientRect() {
        return { width: el.clientWidth || el.naturalWidth || 512, height: el.clientHeight || el.naturalHeight || 512, top: 0, left: 0 };
      },
    };
    return el;
  }
  function matchOne(el, rawSel) {
    return String(rawSel || '').split(',').some((raw) => {
      const part = raw.trim();
      if (!part) return false;
      const segs = part.split(/\s+/).filter(Boolean);
      const last = segs[segs.length - 1];
      if (!matchSimple(el, last)) return false;
      if (segs.length === 1) return true;
      let cur = el.parentElement;
      for (let i = segs.length - 2; i >= 0; i--) {
        while (cur && !matchSimple(cur, segs[i])) cur = cur.parentElement;
        if (!cur) return false;
        cur = cur.parentElement;
      }
      return true;
    });
  }
  function matchSimple(el, sel) {
    let rest = sel;
    if (rest.includes(':not(.ag-cs-snow-shed-cv)')) {
      if (el.classList?.contains('ag-cs-snow-shed-cv')) return false;
      rest = rest.replace(':not(.ag-cs-snow-shed-cv)', '');
    }
    const tm = rest.match(/^[a-zA-Z0-9-]+/);
    if (tm) {
      if (el.tagName !== tm[0].toUpperCase()) return false;
      rest = rest.slice(tm[0].length);
    }
    for (const m of rest.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
      if (!el.hasAttribute(m[1])) return false;
      if (m[2] !== undefined && el.getAttribute(m[1]) !== m[2]) return false;
    }
    return true;
  }
  function walkAll(root, sel) {
    const out = [];
    const visit = (n) => {
      for (const ch of n.children || []) {
        if (matchOne(ch, sel)) out.push(ch);
        visit(ch);
      }
    };
    visit(root);
    return out;
  }

  const docLs = new Map();
  const html = makeEl('html'), head = makeEl('head'), body = makeEl('body');
  html.appendChild(head); html.appendChild(body);
  const doc = {
    hidden: false, documentElement: html, head, body, createElement: makeEl,
    getElementById: (id) => walkAll(html, `#${id}`)[0] || html.children.find((c) => c.id === id) || head.children.find((c) => c.id === id) || null,
    querySelector: (sel) => walkAll(html, sel)[0] || null,
    querySelectorAll: (sel) => walkAll(html, sel),
    addEventListener: (t, fn) => { if (!docLs.has(t)) docLs.set(t, new Set()); docLs.get(t).add(fn); },
    removeEventListener: (t, fn) => docLs.get(t)?.delete(fn),
    dispatch: (t, ev = {}) => { for (const fn of [...(docLs.get(t) || [])]) fn({ type: t, ...ev }); },
  };
  class MockIO {
    constructor(cb, opts) { this.cb = cb; this.observed = new Set(); observerRecords.ioOpts = opts; }
    observe(el) { this.observed.add(el); }
    unobserve(el) { this.observed.delete(el); observerRecords.unobserved.push(el); }
    disconnect() { observerRecords.disconnected = true; this.observed.clear(); }
  }
  return { doc, html, body, makeEl, MockIO, observerRecords, docLs };
}

test('B6-H1: holiday-snow-enhancer forwards first getContext opts without eager call, protects shared rAF, and quiesces GPU canvas draws', () => {
  const { doc, html, body, makeEl } = createMockHostEnv();
  const snowOv = makeEl('div');
  snowOv.setAttribute('data-testid', 'holiday-snow-overlay');
  const snowCv = makeEl('canvas');
  snowCv.width = 800; snowCv.height = 124;
  let snowClears = 0, snowFills = 0, getCtxCalls = 0, capturedCtxOpts = null;
  const snowCtx = { clearRect() { snowClears += 1; }, fillRect() { snowFills += 1; }, getImageData: () => ({ data: new Uint8ClampedArray(16) }) };
  const origSnowGetCtx = (type, opts) => {
    getCtxCalls += 1;
    capturedCtxOpts = { type, opts };
    return snowCtx;
  };
  snowCv.getContext = origSnowGetCtx;
  snowOv.appendChild(snowCv);

  const frostOv = makeEl('div');
  frostOv.setAttribute('data-testid', 'holiday-frost-overlay');
  const frostCv = makeEl('canvas');
  frostCv.width = 766; frostCv.height = 161;
  let frostClears = 0, frostDraws = 0;
  const frostCtx = { clearRect() { frostClears += 1; }, fill() { frostDraws += 1; } };
  frostCv.getContext = () => frostCtx;
  frostOv.appendChild(frostCv);

  body.appendChild(snowOv);
  body.appendChild(frostOv);

  let nowMs = 1000, rafSeq = 1, timerSeq = 1;
  const rafs = new Map(), timers = new Map(), winLs = new Map();
  const origRaf = (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; };
  const origCaf = (id) => rafs.delete(id);
  const win = {
    document: doc, innerHeight: 1000, devicePixelRatio: 1,
    performance: { now: () => nowMs },
    requestAnimationFrame: origRaf, cancelAnimationFrame: origCaf,
    setTimeout: (fn, ms) => { const id = timerSeq++; timers.set(id, { fn, due: nowMs + (ms || 0) }); return id; },
    clearTimeout: (id) => timers.delete(id),
    addEventListener: (t, fn) => { if (!winLs.has(t)) winLs.set(t, new Set()); winLs.get(t).add(fn); },
    removeEventListener: (t, fn) => winLs.get(t)?.delete(fn),
  };

  const ctl = snowEnh.mountHolidaySnowEnhancer({ root: win, doc });
  assert.equal(getCtxCalls, 0, 'Mount must NEVER eagerly call canvas.getContext(2d)');
  assert.equal(ctl.getStatus().wrappedCanvases, 2, 'Must wrap both snow (800x124) and frost (766x161) host canvases');

  // Shared minified rAF loop that touches snow/frost canvases AND advances an unrelated UI animation
  let unrelatedAnimTicks = 0;
  let c1 = null, c2 = null;
  const sharedMinifiedLoop = () => {
    unrelatedAnimTicks += 1;
    if (!c1) c1 = snowCv.getContext('2d', { alpha: true, willReadFrequently: true });
    c1.clearRect(0, 0, 800, 124);
    c1.fillRect(0, 80, 800, 44);
    if (!c2) c2 = frostCv.getContext('2d', { alpha: true });
    c2.clearRect(0, 0, 766, 161);
    c2.fill();
  };
  assert.equal(snowEnh.isSnowRafCallback(sharedMinifiedLoop), false);

  // Frame 1 & Frame 2 render cleanly so snow & frost stay visible, forwarding getContext options verbatim
  win.requestAnimationFrame(sharedMinifiedLoop);
  nowMs += 60;
  for (const [, f] of [...rafs]) { rafs.clear(); f(nowMs); }
  assert.deepEqual(capturedCtxOpts, { type: '2d', opts: { alpha: true, willReadFrequently: true } });
  assert.equal(snowClears, 1);
  assert.equal(frostClears, 1);
  assert.equal(ctl.getStatus().observedSnowRafCount, 1);

  win.requestAnimationFrame(sharedMinifiedLoop);
  nowMs += 60;
  for (const [, f] of [...rafs]) { rafs.clear(); f(nowMs); }
  assert.equal(snowClears, 2);
  assert.equal(frostClears, 2);

  // Advance > 2500ms stationary idle -> snow & frost canvas draws drop to 0, while unrelated shared rAF still runs!
  nowMs += 3000;
  assert.equal(ctl.getStatus().idleQuiesced, true);
  win.requestAnimationFrame(sharedMinifiedLoop);
  assert.equal(rafs.size, 1, 'Shared rAF callback must NOT be swallowed whole');
  nowMs += 16;
  for (const [, f] of [...rafs]) { rafs.clear(); f(nowMs); }
  assert.equal(unrelatedAnimTicks, 3, 'Unrelated animation work in shared rAF keeps advancing');
  assert.equal(snowClears, 2, 'Idle quiesce atomically skips snow clearRect/fillRect GPU mutations');
  assert.equal(snowFills, 2);
  assert.equal(frostClears, 2, 'Idle quiesce atomically skips frost clearRect/fill GPU mutations');
  assert.equal(frostDraws, 2);
  assert.ok(ctl.getStatus().skippedCanvasFrames >= 2);

  // Synchronous (non-rAF, tid===0) draw passes through atomically with no 4ms partial cut
  c1.clearRect(0, 0, 800, 124);
  assert.equal(snowClears, 3);

  // User interaction wakes canvas drawing on next rAF immediately
  ctl.markInteraction();
  win.requestAnimationFrame(sharedMinifiedLoop);
  nowMs += 16;
  for (const [, f] of [...rafs]) { rafs.clear(); f(nowMs); }
  assert.equal(snowClears, 4);
  assert.equal(frostClears, 3);

  // Hidden enforces 0fps inside rAF
  doc.hidden = true;
  win.requestAnimationFrame(sharedMinifiedLoop);
  nowMs += 16;
  for (const [, f] of [...rafs]) { rafs.clear(); f(nowMs); }
  assert.equal(snowClears, 4);
  assert.equal(frostClears, 3);

  ctl.destroy();
  assert.equal(snowCv.getContext, origSnowGetCtx, 'destroy() must restore original canvas.getContext');
  assert.equal(win.requestAnimationFrame, origRaf, 'destroy() must restore window.requestAnimationFrame');
  assert.equal(html.getAttribute('data-ag-host-perf'), null);
});

test('B6-H2: host-media-reclaim stops load decode loop, protects React src swap, skips srcset/picture, locks layout until load/400ms, and scopes IO root', () => {
  const mediaPath = path.join(ROOT, 'src', 'runtime', 'host-media-reclaim.js');
  const mediaSrc = fs.readFileSync(mediaPath, 'utf8');
  assert.equal(mediaSrc.charCodeAt(0) === 0xfeff, false);
  assert.equal(mediaSrc.includes('\r\n'), false);
  assert.ok(mediaSrc.split('\n').length <= 800);
  assert.ok(Buffer.byteLength(mediaSrc, 'utf8') <= 16384, `host-media-reclaim.js (${Buffer.byteLength(mediaSrc, 'utf8')} B) must remain <= 16 KiB`);
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(mediaSrc), false);
  assert.equal(mediaSrc.includes(':has('), false);

  const offExpr = cdp.buildHostPerfChannel({ ...cdp.DEFAULT_CONFIG, hostPerf: 'off' }, { noDiskCache: true });
  assert.equal(offExpr, '');
  const onExpr = cdp.buildHostPerfChannel(cdp.DEFAULT_CONFIG, { noDiskCache: true });
  assert.ok(Buffer.byteLength(onExpr, 'utf8') <= 32768);
  assert.doesNotThrow(() => new vm.Script(onExpr));

  const { doc, html, body, makeEl, MockIO, observerRecords } = createMockHostEnv();
  const convView = makeEl('div');
  convView.setAttribute('data-testid', 'conversation-view');
  const viewport = makeEl('div');
  viewport.setAttribute('data-testid', 'autoscroll-viewport');
  convView.appendChild(viewport);

  const gifImg = makeEl('img');
  const gifOrigSrc = 'data:image/gif;base64,R0lGODlhAgACAPAAAP///wAAACH5BAAAAAAALAAAAAACAAIAAAIChFEAOw==';
  gifImg.setAttribute('src', gifOrigSrc);
  gifImg.naturalWidth = 512; gifImg.naturalHeight = 512;
  gifImg.clientWidth = 512; gifImg.clientHeight = 512;
  gifImg.style.setProperty('min-height', '12px', 'important');

  const bigShot = makeEl('img');
  const bigOrigSrc = `data:image/png;base64,${'A'.repeat(120500)}`;
  bigShot.setAttribute('src', bigOrigSrc);
  bigShot.naturalWidth = 800; bigShot.naturalHeight = 600;
  bigShot.clientWidth = 400; bigShot.clientHeight = 300;

  const srcsetImg = makeEl('img');
  srcsetImg.setAttribute('src', 'https://example.com/big.jpg');
  srcsetImg.setAttribute('srcset', 'https://example.com/big-2x.jpg 2x');
  srcsetImg.naturalWidth = 800; srcsetImg.naturalHeight = 600;

  const picEl = makeEl('picture');
  const picImg = makeEl('img');
  picImg.setAttribute('src', 'https://example.com/pic.jpg');
  picImg.naturalWidth = 800; picImg.naturalHeight = 600;
  picEl.appendChild(picImg);

  viewport.appendChild(gifImg);
  viewport.appendChild(bigShot);
  viewport.appendChild(srcsetImg);
  viewport.appendChild(picEl);
  body.appendChild(convView);

  let busHandler = null;
  const timers = new Map();
  let tSeq = 1;
  const win = {
    document: doc,
    IntersectionObserver: MockIO,
    setTimeout: (fn, ms) => { const id = tSeq++; timers.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => timers.delete(id),
    __agPrismDomBus: { subscribe(_id, cb) { busHandler = cb; return () => { busHandler = null; }; } },
  };

  const perfCtl = hostPerf.mountHostPerfAccelerator({ doc, root: win, config: cdp.DEFAULT_CONFIG });
  assert.equal(html.getAttribute('data-ag-host-perf'), '1');

  const mediaCtl = mediaReclaim.mountHostMediaReclaim({ doc, root: win, config: cdp.DEFAULT_CONFIG });
  assert.equal(observerRecords.ioOpts.root, viewport, 'IO must scope root to actual conversation scroll viewport');
  assert.equal(observerRecords.ioOpts.rootMargin, '400px 0px');
  assert.equal(mediaCtl.getStatus().observedCount, 2, 'Responsive srcset and <picture> images must be excluded');

  // Offload gifImg & simulate placeholder 1x1 load event -> MUST NOT self-trigger re-track/re-decode!
  mediaCtl._onIntersect([{ target: gifImg, isIntersecting: false }, { target: bigShot, isIntersecting: false }]);
  assert.equal(gifImg.getAttribute('src'), mediaReclaim.TRANSPARENT_1PX_GIF);
  assert.equal(gifImg.getAttribute(mediaReclaim.ATTR_OFFLOADED), '1');
  gifImg.naturalWidth = 1; gifImg.naturalHeight = 1;
  doc.dispatch('load', { target: gifImg });
  assert.equal(gifImg.getAttribute('src'), mediaReclaim.TRANSPARENT_1PX_GIF);
  assert.equal(mediaCtl.getStatus().observedCount, 2, '1x1 placeholder load event must be ignored (0 self-decode loop)');

  // Restore gifImg -> keeps minWidth/minHeight locked while restoring, unlocks on original load & preserves prior min-height !important!
  mediaCtl._onIntersect([{ target: gifImg, isIntersecting: true }]);
  assert.equal(gifImg.getAttribute('src'), gifOrigSrc);
  assert.equal(gifImg.style.minHeight, '512px', 'Lock height must remain active until original image finishes decoding');
  gifImg.naturalWidth = 512; gifImg.naturalHeight = 512;
  doc.dispatch('load', { target: gifImg });
  assert.equal(gifImg.style.getPropertyValue('min-height'), '12px', 'Must restore prior inline style value after load');
  assert.equal(gifImg.style.getPropertyPriority('min-height'), 'important', 'Must restore prior inline style priority');
  assert.equal(timers.size, 0, '400ms fallback timer must clear once load event unlocks layout');

  // React src swap while bigShot is offloaded -> old origSrc must NEVER overwrite new React src!
  const newReactSrc = `data:image/png;base64,${'B'.repeat(120500)}`;
  bigShot.setAttribute('src', newReactSrc);
  busHandler([{ type: 'attributes', target: bigShot, attributeName: 'src' }]);
  assert.equal(bigShot.getAttribute('src'), newReactSrc, 'Old origSrc must never clobber new React image src');
  assert.equal(bigShot.getAttribute(mediaReclaim.ATTR_OFFLOADED), null);

  mediaCtl.destroy();
  perfCtl.destroy();
  assert.equal(html.getAttribute('data-ag-host-perf'), null);
});

test('Ch26 compiled mount mounts both hostPerf + hostMediaReclaim and HOST_PERF_REMOVE_EXPRESSION removes both cleanly', () => {
  const { doc, html, body, makeEl, MockIO } = createMockHostEnv();
  const convView = makeEl('div');
  convView.setAttribute('data-testid', 'conversation-view');
  const gifImg = makeEl('img');
  const orig = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7x';
  gifImg.setAttribute('src', orig);
  gifImg.naturalWidth = 256; gifImg.naturalHeight = 256;
  convView.appendChild(gifImg);
  body.appendChild(convView);

  const ctxObj = {
    window: null, globalThis: null, document: doc, IntersectionObserver: MockIO,
    MutationObserver: class { observe() {} disconnect() {} }, setTimeout, clearTimeout,
  };
  ctxObj.window = ctxObj; ctxObj.globalThis = ctxObj;
  const ctx = vm.createContext(ctxObj);
  doc.title = 'Antigravity';

  const res = vm.runInContext(cdp.buildHostPerfChannel(cdp.DEFAULT_CONFIG, { noDiskCache: true }), ctx);
  assert.equal(res.ok, true);
  assert.equal(html.getAttribute('data-ag-host-perf'), '1');
  assert.ok(ctxObj.__agPrismHostPerf && ctxObj.__agPrismHostMediaReclaim);

  doc.hidden = true;
  doc.dispatch('visibilitychange');
  assert.equal(gifImg.getAttribute('data-ag-hp-media-offloaded'), '1');

  const rem = vm.runInContext(cdp.HOST_PERF_REMOVE_EXPRESSION, ctx);
  assert.equal(rem.ok, true);
  assert.equal(html.getAttribute('data-ag-host-perf'), null);
  assert.equal(gifImg.getAttribute('src'), orig);
  assert.equal(gifImg.getAttribute('data-ag-hp-media-offloaded'), null);
  assert.equal(ctxObj.__agPrismHostMediaReclaim, undefined);
});
