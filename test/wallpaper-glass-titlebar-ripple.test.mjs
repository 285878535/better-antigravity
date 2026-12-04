import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const WP_DIR = path.join(ROOT, 'vendor', 'wallpaper');

const colorMod = require(path.join(WP_DIR, 'optics-color.js'));
const dnaMod = require(path.join(WP_DIR, 'optics-dna.js'));
const tokensMod = require(path.join(WP_DIR, 'optics-tokens.js'));
const opticsCss = require(path.join(WP_DIR, 'optics-css.js'));
const opticsStages = require(path.join(WP_DIR, 'optics-css-stages.js'));
const opticsTheater = require(path.join(WP_DIR, 'optics-css-theater.js'));
const micaMod = require(path.join(WP_DIR, 'mica-sampler.js'));
const livingStageMod = require(path.join(WP_DIR, 'living-stage.js'));
const runtimeDomMod = require(path.join(WP_DIR, 'runtime-dom.js'));
const homeRippleMod = require(path.join(ROOT, 'home-ripple-host.js'));
const { minifyCss, flattenNestedCss } = require(path.join(ROOT, 'src', 'compiler', 'css-flatten.cjs'));
const { minifyCss: packMinify } = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));

function makeMiniDom() {
  const listeners = new Map();
  const observers = [];
  const notifyAttr = (target, attrName) => {
    for (const obs of observers) {
      if (!obs.active || obs.target !== target) continue;
      if (Array.isArray(obs.filter) && !obs.filter.includes(attrName)) continue;
      obs.cb([{ type: 'attributes', target, attributeName: attrName }]);
    }
  };
  const mk = (tag, init = {}) => {
    const attrs = new Map(Object.entries(init).map(([k, v]) => [k, String(v)]));
    const props = new Map();
    const cls = new Set(String(init.class || '').split(/\s+/).filter(Boolean));
    const elListeners = new Map();
    const children = [];
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      parentElement: null,
      parentNode: null,
      ownerDocument: null,
      children,
      childNodes: children,
      hidden: false,
      width: 0,
      height: 0,
      clientWidth: 1280,
      clientHeight: 720,
      dataset: {},
      style: {
        display: '',
        setProperty(k, v) { props.set(String(k), String(v)); this[String(k)] = String(v); },
        getPropertyValue(k) { return props.get(String(k)) || ''; },
        removeProperty(k) { props.delete(String(k)); delete this[String(k)]; },
      },
      get firstChild() { return children[0] || null; },
      get firstElementChild() { return children[0] || null; },
      get lastElementChild() { return children[children.length - 1] || null; },
      get isConnected() { let c = this; while (c) { if (c === html) return true; c = c.parentNode; } return false; },
      get id() { return attrs.get('id') || ''; },
      set id(v) { if (v) attrs.set('id', String(v)); else attrs.delete('id'); },
      get className() { return [...cls].join(' '); },
      set className(v) {
        cls.clear();
        for (const c of String(v || '').split(/\s+/).filter(Boolean)) cls.add(c);
        if (cls.size) attrs.set('class', [...cls].join(' '));
        else attrs.delete('class');
      },
      classList: {
        add(...cs) { for (const c of cs) if (c) cls.add(c); attrs.set('class', [...cls].join(' ')); },
        remove(...cs) { for (const c of cs) cls.delete(c); attrs.set('class', [...cls].join(' ')); },
        contains: (c) => cls.has(c),
      },
      setAttribute(k, v) {
        const key = String(k), val = String(v);
        attrs.set(key, val);
        if (key === 'class') this.className = val;
        notifyAttr(this, key);
      },
      getAttribute: (k) => (attrs.has(String(k)) ? attrs.get(String(k)) : null),
      hasAttribute: (k) => attrs.has(String(k)),
      removeAttribute(k) { attrs.delete(String(k)); notifyAttr(this, String(k)); },
      appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = c.parentElement = this; c.ownerDocument = doc; children.push(c); return c; },
      insertBefore(c, ref) {
        if (c.parentNode) c.remove();
        c.parentNode = c.parentElement = this; c.ownerDocument = doc;
        const idx = ref ? children.indexOf(ref) : -1;
        if (idx >= 0) children.splice(idx, 0, c); else children.unshift(c);
        return c;
      },
      removeChild(c) { const idx = children.indexOf(c); if (idx >= 0) children.splice(idx, 1); c.parentNode = c.parentElement = null; return c; },
      remove() { if (this.parentNode) this.parentNode.removeChild(this); },
      addEventListener(t, fn) { if (!elListeners.has(t)) elListeners.set(t, new Set()); elListeners.get(t).add(fn); },
      removeEventListener(t, fn) { elListeners.get(t)?.delete(fn); },
      dispatchEvent(ev) { const e = typeof ev === 'string' ? { type: ev } : { ...ev }; e.target = e.target || this; for (const fn of [...(elListeners.get(e.type) || [])]) fn(e); },
      contains(other) { let c = other; while (c) { if (c === this) return true; c = c.parentNode; } return false; },
      closest: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: el.clientWidth, height: el.clientHeight }),
      getContext(kind) {
        if (el.tagName !== 'CANVAS' || kind !== '2d') return null;
        return {
          imageSmoothingEnabled: true,
          clearRect() {},
          drawImage() {},
          getImageData: (_x, _y, w, h) => {
            const buf = new Uint8ClampedArray(w * h * 4);
            for (let i = 0; i < buf.length; i += 4) { buf[i] = 240; buf[i + 1] = 215; buf[i + 2] = 195; buf[i + 3] = 255; }
            return { width: w, height: h, data: buf };
          },
        };
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const matchOne = (n, s) => {
          const t = s.trim();
          if (t === '.agy-home') return n.classList.contains('agy-home');
          if (t === '.ag-cs-ripple-host') return n.classList.contains('ag-cs-ripple-host');
          if (t === '.surface-composer-card') return n.classList.contains('surface-composer-card');
          if (t === '.ag-cs-home-panel') return n.classList.contains('ag-cs-home-panel');
          if (t === '.agy-shell>div.shrink-0.flex') return n.parentElement?.classList.contains('agy-shell') && n.classList.contains('shrink-0') && n.classList.contains('flex');
          const tidM = /^\[data-testid="([^"]+)"\]$/.exec(t);
          if (tidM) return n.getAttribute('data-testid') === tidM[1];
          const attrM = /^\[([^\]=]+)="([^"]+)"\]$/.exec(t);
          if (attrM) return n.getAttribute(attrM[1]) === attrM[2];
          if (t === '[data-split-panes]') return n.hasAttribute('data-split-panes');
          if (t === '[data-main-content-body]') return n.hasAttribute('data-main-content-body');
          return false;
        };
        const parts = String(sel || '').split(',');
        const walk = (n) => {
          for (const c of n.children) {
            if (parts.some((p) => matchOne(c, p))) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
    };
    return el;
  };
  const html = mk('html');
  const head = mk('head');
  const body = mk('body');
  const doc = {
    hidden: false,
    activeElement: null,
    documentElement: html,
    head,
    body,
    hasFocus: () => true,
    createElement: (t) => { const n = mk(t); n.ownerDocument = doc; return n; },
    getElementById: (id) => {
      const walk = (n) => { if (n.id === id) return n; for (const c of n.children) { const r = walk(c); if (r) return r; } return null; };
      return walk(html);
    },
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    addEventListener(t, fn) { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t).add(fn); },
    removeEventListener(t, fn) { listeners.get(t)?.delete(fn); },
  };
  html.appendChild(head);
  html.appendChild(body);
  class MockMO {
    constructor(cb) { this.cb = cb; this.active = false; this.target = null; this.filter = null; observers.push(this); }
    observe(target, cfg = {}) { this.active = true; this.target = target; this.filter = cfg.attributeFilter || null; }
    disconnect() { this.active = false; }
  }
  return { doc, html, head, body, mk, MockMO };
}

test('Fix 1: Mica never stamps data-ag-wp-mica before first frame, samples initial frame during streaming/sidecar focus, reapplies on remount, and keeps deep dark luminance', () => {
  const { doc, html, body, mk } = makeMiniDom();
  const shell = mk('div', { class: 'agy-shell' });
  const topBar = mk('div', { class: 'shrink-0 flex' });
  const sideSplit = mk('div', { 'data-testid': 'sidebar-split' });
  const sideChild = mk('div'); sideSplit.appendChild(sideChild);
  const auxSplit = mk('div', { 'data-testid': 'aux-pane-split' });
  const auxChild = mk('div'); auxSplit.appendChild(auxChild);
  const comp1 = mk('div', { class: 'surface-composer-card' });
  const seat = mk('div', { 'data-ag-cs-conv-seat': '1' });
  const dockIframe = mk('iframe', { 'data-testid': 'sidecar-iframe', src: 'plugin://obsidian-prism/dock' });
  shell.appendChild(topBar);
  shell.appendChild(sideSplit);
  shell.appendChild(auxSplit);
  shell.appendChild(comp1);
  shell.appendChild(seat);
  body.appendChild(shell);
  body.appendChild(dockIframe);

  const video = mk('video');
  video.readyState = 0; // not decoded yet
  video.paused = false;

  let streaming = true; // active stream right at wallpaper enable (Fig 1 trigger!)
  doc.hasFocus = () => false;
  doc.activeElement = dockIframe; // user clicked wallpaper inside Prism Dock sidecar iframe

  const ctl = micaMod.createMicaSamplerController({
    win: { document: doc }, doc,
    isDestroyed: () => false, isEnabled: () => true, isBrowserHoleActive: () => false,
    getActiveSlot: () => ({ vibe: 'ambient', advanced: {} }),
    getMediaEl: () => video, getMediaTag: () => 'VIDEO', getRenderMode: () => 'http',
    getIsLivePaused: () => false, isLiveSceneWorkerMica: () => false,
    isPeekOrSplitActive: () => false, isReducedMotion: () => false, isEcoMode: () => false,
    isStreamActive: () => streaming, getLastInputAt: () => ({ scrollAt: 0, keyAt: 0 }),
    ensureScrollListener: () => {}, scheduleRvfcFrame: () => {}, cancelRvfcLoop: () => {},
    isAmbilightActive: () => false, getRvfcHandle: () => 0, getRvfcVideoEl: () => null,
  });

  try {
    // 1) Before video frame 0 decodes (readyState=0): MUST NOT stamp data-ag-wp-mica="1" (prevents unblurred milky Fig 1!)
    ctl.syncMicaLoop();
    assert.equal(html.getAttribute('data-ag-wp-mica'), null, 'Must never stamp data-ag-wp-mica="1" before first Mica sample succeeds');

    // 2) Once readyState=2 arrives EVEN while streaming=true and Dock sidecar holds focus: first sample MUST succeed immediately!
    video.readyState = 2;
    ctl.syncMicaLoop();
    assert.equal(html.getAttribute('data-ag-wp-mica'), '1', 'Must stamp data-ag-wp-mica="1" once initial sample succeeds');
    assert.ok(topBar.style.getPropertyValue('--ag-wp-mica-top').includes('linear-gradient('), 'Full-width Antigravity 2.38 top bar must receive --ag-wp-mica-top');
    assert.ok(sideChild.style.getPropertyValue('--ag-wp-mica-side').includes('linear-gradient('), 'Sidebar must receive --ag-wp-mica-side');
    assert.ok(comp1.style.getPropertyValue('--ag-wp-mica-input').includes('linear-gradient('), 'Composer must receive --ag-wp-mica-input');

    // 3) Conversation switch remounts .surface-composer-card while streaming freeze is active -> syncMicaLoop reapplies cached var immediately!
    comp1.remove();
    const comp2 = mk('div', { class: 'surface-composer-card' });
    shell.appendChild(comp2);
    assert.equal(ctl.sampleMicaFrame(false), false, 'Subsequent frames during active streaming must remain frozen');
    ctl.syncMicaLoop();
    assert.ok(comp2.style.getPropertyValue('--ag-wp-mica-input').includes('linear-gradient('), 'Remounted composer must immediately receive cached --ag-wp-mica-input');

    // 4) Pure white sky softens to deep dark obsidian luminance (top strictly deeper than sidebar)
    const whiteTop = colorMod.rgbToOklch(micaMod.softenMicaRgb([255, 255, 255], true));
    const whiteSide = colorMod.rgbToOklch(micaMod.softenMicaRgb([255, 255, 255], false));
    assert.ok(whiteTop.L <= 0.17, `Topbar Mica L must stay deep obsidian <= 0.17 (got ${whiteTop.L})`);
    assert.ok(whiteSide.L <= 0.22, `Sidebar Mica L must stay dark obsidian <= 0.22 (got ${whiteSide.L})`);
    assert.ok(whiteTop.L < whiteSide.L, `Topbar Mica L (${whiteTop.L}) must stay strictly darker than sidebar Mica L (${whiteSide.L})`);
  } finally {
    ctl.stopMica(true);
  }
});

test('Fix 1: fallback DNA is flagged, real DNA persists to localStorage, protective provisional alphas block milky flash, and runtime-dom setAD/setSD heal external clears', () => {
  const fb = dnaMod.buildFallbackDna([91, 137, 214], false);
  assert.equal(fb.isFallbackDna, true, 'buildFallbackDna must tag isFallbackDna:true');
  assert.equal(fb.pixelCount, 0);

  // localStorage DNA persistence across fresh module reload
  const store = new Map();
  const fakeLs = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
  const loadDnaInVm = () => {
    const sb = { localStorage: fakeLs, Float32Array, Uint8Array, Uint8ClampedArray, Math, Number, String, Boolean, Array, Object, Map, Set, JSON };
    sb.globalThis = sb.window = sb;
    vm.runInNewContext(fs.readFileSync(path.join(WP_DIR, 'optics-color.js'), 'utf8'), sb);
    vm.runInNewContext(fs.readFileSync(path.join(WP_DIR, 'optics-vision.js'), 'utf8'), sb);
    vm.runInNewContext(fs.readFileSync(path.join(WP_DIR, 'optics-dna.js'), 'utf8'), sb);
    return sb.__agPrismWpOpticsDna;
  };
  const dna1 = loadDnaInVm();
  const warmPx = new Uint8ClampedArray(64 * 36 * 4);
  for (let i = 0; i < warmPx.length; i += 4) { warmPx[i] = 228; warmPx[i + 1] = 166; warmPx[i + 2] = 112; warmPx[i + 3] = 255; }
  const sampled = dna1.analyzeArtworkDna(warmPx, 64, 36, { isLight: false });
  assert.ok(sampled.pixelCount >= 4 && !sampled.isFallbackDna);
  dna1.setCachedDna('steam:2113428103', 'dark', sampled);
  const dna2 = loadDnaInVm();
  const hydrated = dna2.getCachedDna('steam:2113428103', 'dark');
  assert.ok(hydrated && hydrated.pixelCount >= 4 && hydrated.archetype === sampled.archetype, 'Fresh reload must hydrate cached real DNA synchronously from localStorage');
  dna2.clearDnaCache();
  assert.equal(loadDnaInVm().getCachedDna('steam:2113428103', 'dark'), null, 'clearDnaCache must also clear localStorage entry');

  // runtime-dom setAD/setSD verify real DOM state (recover from external attribute/property removal)
  const { doc, html, body } = makeMiniDom();
  const rt = {
    destroyed: false, peekActive: false, splitPct: 50, focalPoint: { fx: 0.5, fy: 0.42 },
    rootEl: doc.createElement('div'), state: { enabled: true, _hasV2: true, adaptiveTint: true },
    mediaTag: 'VIDEO', dnaData: null, paletteData: null,
    layoutMetrics: { scene: 'conv', narrow: false, colLeft: 96, colRight: 864, colWidth: 768, seatWidth: 1180, apL: 0, apT: 0, apR: 0, apB: 0, apW: 0, apH: 0, sbApT: 0, sbApB: 0, sbApH: 0, plaqueLeft: 272 },
    curator: {
      getThemeProfile: () => colorMod.DEFAULT_THEME_PROFILES['obsidian-dark'],
      getActiveSlot: () => ({ stage: 'melt', directorMood: 'auto', exposure: 0.62, blurPx: 0, vibe: 'static', advanced: {} }),
      detectHostThemeMeta: () => ({ theme: 'dark', motion: 'standard' }),
      getCurrentMediaKey: () => 'steam:never-seen',
      isMediaCustomized: () => false,
    },
    homePlaque: { sync() {}, unmount() {} },
    livingStage: { syncTheaterAct() {}, syncMicaLoop() {}, stopMica() {}, teardownAll() {} },
  };
  body.appendChild(rt.rootEl);
  const dom = runtimeDomMod.createRuntimeDomHelpers({
    win: { innerWidth: 1920, innerHeight: 1080, dispatchEvent() {}, addEventListener() {}, removeEventListener() {} },
    doc, bridge: {}, rt, notify() {}, getProceduralMod: () => null, isBrowserHoleActive: () => false, shouldPauseDynamic: () => false,
  });
  dom.applyCssVars({ forceSync: true });
  // Protective neutral provisional dark-glass alphas prevent pale Fig 1 while video frame 0 decodes
  const sideA = parseFloat(html.style.getPropertyValue('--ag-wp-glass-side-a'));
  const topA = parseFloat(html.style.getPropertyValue('--ag-wp-glass-top-a'));
  assert.ok(sideA >= 0.58, `Provisional fallback video sidebarAlpha must stay protective dark glass >= 0.58 (got ${sideA})`);
  assert.ok(topA >= sideA, `Provisional topbarAlpha (${topA}) must stay >= sidebarAlpha (${sideA})`);

  // Externally clear attr & CSS var -> next applyCssVars must restore both instead of skipping on stale cache
  html.removeAttribute('data-ag-wp-live');
  html.style.removeProperty('--ag-wp-glass-side-a');
  dom.applyCssVars({ forceSync: true });
  assert.equal(html.getAttribute('data-ag-wp-live'), 'dark', 'setAD must heal externally cleared attribute');
  assert.ok(parseFloat(html.style.getPropertyValue('--ag-wp-glass-side-a')) >= 0.58, 'setSD must heal externally cleared CSS variable');
});

test('Fix 2 & Fix 3: floating frosted session titlebar (with Overview open & Mica active) and anchored dark topmost menu bar hierarchy in both wallpaper and normal modes', () => {
  const { WALLPAPER_CSS } = opticsCss;
  const { STAGE_CSS_RULES } = opticsStages;
  const stageCss = STAGE_CSS_RULES.join('\n');

  // 1) Wallpaper mode: Overview open does NOT disable header bleed; Mica does NOT strip HDR::before blur
  assert.equal(WALLPAPER_CSS.includes('not([data-ag-wp-split-panes="1"],[data-ag-wp-overview="1"]'), false, 'WP_BLEED_CLEAR must NOT exclude open Overview panel');
  assert.equal(
    STAGE_CSS_RULES.some((r) => r.includes('[data-ag-wp-mica="1"]') && r.includes('[data-main-content-header="true"]::before')),
    false,
    'Mica mode must NEVER strip backdrop-filter from floating session titlebar ::before'
  );
  assert.ok(stageCss.includes('[data-testid="overview-panel-host-gutter"]{top:calc(40px + 0.75rem) !important;max-height:calc(100% - 94px) !important;}'));
  assert.ok(stageCss.includes('[data-testid="overview-panel-host-sibling"]{padding-top:40px !important;}'));
  assert.ok(stageCss.includes('[data-main-content-body] pre>div>:is([data-ag-cs-code-sticky="1"],div.border-b:first-child){top:40px !important;}'));

  // 2) Wallpaper mode: topmost 30px menu bar strictly deeper than sidebar across all 4 moods & bright/dark DNA, and custom window controls suppress native feather
  const brightDna = { meanLuma: 0.62, p85Luma: 0.86, topRowGlare: 0.74, gridLuma: [[0.72, 0.74, 0.76, 0.70], [0.58, 0.62, 0.60, 0.55], [0.46, 0.50, 0.48, 0.45]] };
  const darkDna = { meanLuma: 0.14, p85Luma: 0.24, topRowGlare: 0.16, gridLuma: [[0.14, 0.16, 0.15, 0.14], [0.12, 0.14, 0.13, 0.12], [0.10, 0.12, 0.11, 0.10]] };
  for (const dna of [brightDna, darkDna]) {
    for (const mood of ['immersive', 'editorial', 'auto', 'focus']) {
      const z = tokensMod.computeZonalSmokedGlassAlphas(dna, mood, 0.62, false, true);
      assert.ok(z.topbarAlpha >= z.sidebarAlpha + 0.015, `${mood}: topbarAlpha (${z.topbarAlpha}) must be strictly >= sidebarAlpha (${z.sidebarAlpha})`);
      assert.ok(z.topbarAlpha <= 0.85, `${mood}: topbarAlpha (${z.topbarAlpha}) must stay <= 0.85`);
    }
  }
  assert.ok(stageCss.includes(':is(.agy-shell,.agy-inset-shell)>div.shrink-0.flex'), 'TOP_ROW_CORE must cover full-width Antigravity 2.38 top menu bar');
  assert.ok(stageCss.includes('&[data-ag-custom-win-controls="1"]{--ag-wp-top-f:linear-gradient(#0000,#0000);}'), 'Custom HTML window controls must suppress native caption overlay feather');

  // 3) Normal dark mode style.css: topmost menu bar tonal-0 anchor + 0 :has( + 0 [class*=] + shimmer-text-track pair (#1819)
  const rawCss = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  assertFileHygiene([path.join(ROOT, 'style.css')]);
  const flatCss = packMinify(flattenNestedCss(packMinify(rawCss)));
  assertCssHygiene(rawCss, 'style.css');
  assertCssHygiene(flatCss, 'flattened style.css');
  assert.ok(flatCss.includes('--shell-canvas:var(--ag-cs-tonal-0,var(--sidebar))!important'), 'Normal dark mode must anchor .agy-shell --shell-canvas to deeper tonal-0');
  assert.equal(rawCss.includes('[class*='), false, 'style.css must contain 0 [class*=] selectors');
  assert.equal(rawCss.includes(':has('), false, 'style.css must contain 0 :has( selectors');

  // #1819: blur-p pause rule must pair .shimmer-text-mask with .shimmer-text-track so inner track cannot fly sideways on blur
  const blurPauseLine = rawCss.split('\n').find((l) => l.includes('data-ag-cs-blur-p="1"')) || '';
  assert.ok(
    blurPauseLine.includes('.shimmer-text-mask') && blurPauseLine.includes('.shimmer-text-track') && blurPauseLine.includes('.shimmer-text-content'),
    'style.css blur-p pause rule must include .shimmer-text-mask, .shimmer-text-track, and .shimmer-text-content as a matched pair'
  );
  assert.equal(WALLPAPER_CSS.includes('animate-shimmer-text'), false, 'Wallpaper CSS must never stamp a solid dark box onto .animate-shimmer-text');
});

test('Fix 4: fullscreen ripple is 100% disabled on Home, Conv, and Wallpaper Theater while wallpaper is active (0 draw, 0 rAF, 0 overlay), and restores cleanly when wallpaper turns off', () => {
  const { doc, html, body, mk, MockMO } = makeMiniDom();
  const home = mk('div', { class: 'agy-home' });
  body.appendChild(home);

  let rafSeq = 1;
  const rafs = new Map();
  let fieldCreates = 0, fieldDraws = 0, fieldReleases = 0, glowCreates = 0, glowDraws = 0, glowReleases = 0, burstCalls = 0, swellCalls = 0;

  const prevDoc = globalThis.document, prevWin = globalThis.window, prevRaf = globalThis.requestAnimationFrame, prevCaf = globalThis.cancelAnimationFrame;
  const prevMO = globalThis.MutationObserver, prevRO = globalThis.ResizeObserver, prevPerf = globalThis.performance, prevGCS = globalThis.getComputedStyle;
  try {
    const fakeWin = {
      document: doc, devicePixelRatio: 1,
      addEventListener() {}, removeEventListener() {},
      getComputedStyle: () => ({ getPropertyValue: () => '' }),
    };
    globalThis.document = doc;
    globalThis.window = fakeWin;
    globalThis.requestAnimationFrame = (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; };
    globalThis.cancelAnimationFrame = (id) => { rafs.delete(id); };
    globalThis.MutationObserver = MockMO;
    globalThis.ResizeObserver = class { observe() {} disconnect() {} };
    globalThis.performance = { now: () => 2000 };
    globalThis.getComputedStyle = fakeWin.getComputedStyle;

    const fakeRippleCore = {
      RIPPLE: { cellWidth: 16, cellHeight: 24 },
      parseCssColorToRgb: () => null,
      createWaveField: () => ({ advance() {}, active: () => false, disturb() {}, skimmer() {} }),
      createGlyphField: () => {
        fieldCreates += 1;
        return {
          mode: 'webgl2', busy: () => false, needsDraw: () => false,
          draw() { fieldDraws += 1; }, invalidate() {}, setCalmZones() {},
          releaseBackingStore() { fieldReleases += 1; },
          triggerLiftoffBurst() { burstCalls += 1; },
          triggerTideSwell() { swellCalls += 1; },
          dispose() {},
        };
      },
      mountBrandHorizonGlow: () => {
        glowCreates += 1;
        return {
          mode: 'webgl2', resize() {}, draw() { glowDraws += 1; }, clear() {}, invalidate() {},
          releaseBackingStore() { glowReleases += 1; }, dispose() {},
        };
      },
    };

    const ctl = homeRippleMod.createHomeRippleController({
      rippleCore: fakeRippleCore,
      isDestroyed: () => false, isAllowed: () => true, isGlowAllowed: () => true,
      isConvAllowed: () => true, getConvLevel: () => 'full', isConvRunning: () => false,
      isDarkTheme: () => true, motionReduced: () => false, getMinFrameGapMs: () => 0,
      getAmbientIntensity: () => 1, getAccentTone: () => 'cobalt',
      setAttrIfChanged: (el, k, v) => el.setAttribute(k, v),
      onPointerPressMascot: () => {},
    });

    // 1) Cold boot on Home while wallpaper is already ON -> 0 mount, 0 canvas, 0 rAF, 0 draw
    html.setAttribute('data-ag-wp-live', 'dark');
    ctl.sync();
    ctl.triggerLiftoffBurst({ left: 100, top: 200, width: 400, height: 80 });
    ctl.triggerTideSwell();
    assert.equal(ctl.getMount(), null, 'Home ripple must never mount while wallpaper is active');
    assert.equal(home.querySelector('.ag-cs-ripple-host'), null);
    assert.equal(fieldCreates, 0);
    assert.equal(glowCreates, 0);
    assert.equal(rafs.size, 0);
    assert.equal(fieldDraws + glowDraws, 0);

    // 2) Turn wallpaper OFF -> Home ripple mounts & draws cleanly
    html.removeAttribute('data-ag-wp-live');
    ctl.sync();
    assert.ok(ctl.getMount() && home.querySelector('.ag-cs-ripple-host'), 'Turning wallpaper OFF must restore Home ripple');
    for (const [, fn] of [...rafs.entries()]) { rafs.clear(); fn(2016); }
    assert.ok(fieldDraws >= 1 && glowDraws >= 1);

    // 3) Turn wallpaper ON via attribute mutation -> immediately parks, detaches DOM host, stops rAF, releases GPU backing store!
    const drawsBefore = fieldDraws + glowDraws;
    html.setAttribute('data-ag-prism-wallpaper', 'on');
    assert.equal(ctl.getMount().parked, true, 'Enabling wallpaper must immediately park Home ripple');
    assert.equal(home.querySelector('.ag-cs-ripple-host'), null, 'Enabling wallpaper must detach .ag-cs-ripple-host overlay');
    assert.equal(rafs.size, 0, 'Enabling wallpaper must cancel all pending rAF');
    assert.ok(fieldReleases >= 1 && glowReleases >= 1, 'Enabling wallpaper must release WebGL backing stores');
    ctl.triggerLiftoffBurst({ left: 100, top: 200, width: 400, height: 80 });
    ctl.triggerTideSwell();
    assert.equal(burstCalls + swellCalls, 0, 'Liftoff burst & tide swell must be blocked while wallpaper is active');
    assert.equal(fieldDraws + glowDraws, drawsBefore, '0 ripple draws allowed while wallpaper is active');

    // 4) Turn wallpaper OFF again via attribute mutation -> auto-restores Home ripple without manual sync()!
    html.removeAttribute('data-ag-prism-wallpaper');
    assert.equal(ctl.getMount().parked, false, 'Disabling wallpaper must automatically unpark Home ripple');
    assert.ok(home.querySelector('.ag-cs-ripple-host'), 'Disabling wallpaper must reattach .ag-cs-ripple-host');
    ctl.unmount();

    // 5) Wallpaper Living Stage completion ripple is permanently suppressed (0 overlay, 0 timers)
    const ls = livingStageMod.createLivingStageController({
      win: fakeWin, doc, markNoTrOwned: (e) => e,
      isDestroyed: () => false, isEnabled: () => true, isBrowserHoleActive: () => false,
      shouldPauseDynamic: () => false, getActiveSlot: () => ({ vibe: 'ambient', advanced: {} }),
      getThemeProfile: () => ({ isLight: false, accentRgb: [91, 137, 214] }),
      getLayoutMetrics: () => ({ scene: 'conv' }),
      getMediaEl: () => null, getMediaTag: () => 'IMG', getRenderMode: () => 'http',
      getRootEl: () => null, getAmbientEl: () => null, isPeekOrSplitActive: () => false,
      readAgentSignals: () => ({ phase: 'done', streaming: false }),
      onReapplyVars: () => {}, onCuratorSync: () => {},
    });
    ls.syncAgentBreathing({ phase: 'thinking', streaming: true });
    ls.syncAgentBreathing({ phase: 'done', streaming: false });
    assert.equal(ls.triggerCompletionRipple(600), false);
    assert.equal(doc.getElementById('ag-prism-wp-ripple-ring'), null);
    assert.equal(html.getAttribute('data-ag-wp-ripple'), null);
    assert.equal(ls.getStatus().rippleActive, false);
    assert.ok(opticsTheater.THEATER_CSS_RULES.includes('#ag-prism-wp-ripple-ring{display:none !important;'));
    ls.teardownAll(true);
  } finally {
    if (prevDoc === undefined) delete globalThis.document; else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = prevRaf;
    if (prevCaf === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = prevCaf;
    if (prevMO === undefined) delete globalThis.MutationObserver; else globalThis.MutationObserver = prevMO;
    if (prevRO === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = prevRO;
    if (prevPerf === undefined) delete globalThis.performance; else globalThis.performance = prevPerf;
    if (prevGCS === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = prevGCS;
  }
});
