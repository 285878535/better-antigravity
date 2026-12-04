import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

function createMiniDom() {
  const matchOne = (el, rawSel) => {
    const s = rawSel.trim();
    if (!s) return false;
    if (s.startsWith('#')) return el.id === s.slice(1);
    let rest = s;
    const tm = rest.match(/^[a-zA-Z0-9-]+/);
    if (tm) {
      if (el.tagName !== tm[0].toUpperCase()) return false;
      rest = rest.slice(tm[0].length);
    }
    for (const m of rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
      const cls = String(el.className || '').split(/\s+/);
      if (!cls.includes(m[1])) return false;
    }
    for (const m of rest.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
      if (!el.hasAttribute(m[1])) return false;
      if (m[2] !== undefined && el.getAttribute(m[1]) !== m[2]) return false;
    }
    return true;
  };
  const walk = (root, fn) => {
    for (const ch of root.children || []) {
      fn(ch);
      walk(ch, fn);
    }
  };
  const makeNode = (tag) => {
    const attrs = new Map();
    const el = {
      tagName: String(tag).toUpperCase(),
      nodeType: 1,
      id: '',
      className: '',
      dataset: {},
      style: {},
      children: [],
      parentElement: null,
      parentNode: null,
      isConnected: true,
      ownerDocument: null,
      get firstChild() { return this.children[0] || null; },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      appendChild(c) {
        c.parentElement = c.parentNode = this;
        c.ownerDocument = this.ownerDocument;
        c.isConnected = this.isConnected;
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        const i = this.children.indexOf(c);
        if (i >= 0) {
          this.children.splice(i, 1);
          c.parentElement = c.parentNode = null;
          c.isConnected = false;
        }
        return c;
      },
      remove() { this.parentNode?.removeChild?.(this); },
      contains(target) {
        let cur = target;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      querySelectorAll(sel) {
        const parts = sel.split(',');
        const out = [];
        walk(this, (n) => {
          if (parts.some((p) => matchOne(n, p))) out.push(n);
        });
        return out;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
    };
    return el;
  };
  const html = makeNode('html');
  const head = makeNode('head');
  const body = makeNode('body');
  const doc = {
    hidden: false,
    documentElement: html,
    head,
    body,
    createElement: (tag) => { const n = makeNode(tag); n.ownerDocument = doc; return n; },
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    querySelector: (sel) => html.querySelector(sel),
    getElementById: (id) => {
      let found = null;
      walk(html, (n) => { if (!found && n.id === id) found = n; });
      return found;
    },
  };
  html.ownerDocument = head.ownerDocument = body.ownerDocument = doc;
  html.appendChild(head);
  html.appendChild(body);
  return { doc, html, head, body, makeNode };
}

function setupSnowHarness({ dpr = 2, theme = 'dark' } = {}) {
  const snowEnh = require(path.join(ROOT, 'src', 'runtime', 'holiday-snow-enhancer.js'));
  const { doc, html, body, makeNode } = createMiniDom();
  html.setAttribute('data-ag-cs-theme', theme);

  const shell = makeNode('div');
  shell.id = 'antigravity.agentSidePanelInputBox';
  const inputBox = makeNode('div');
  inputBox.setAttribute('data-testid', 'agent-input-box');
  const snowEl = makeNode('div');
  snowEl.setAttribute('data-testid', 'holiday-snow-overlay');
  const card = makeNode('div');
  card.className = 'surface-composer-card';
  const ed = makeNode('div');
  ed.setAttribute('contenteditable', 'true');
  card.appendChild(ed);
  shell.appendChild(snowEl);
  shell.appendChild(card);
  inputBox.appendChild(shell);
  body.appendChild(inputBox);

  snowEl.getBoundingClientRect = () => ({ left: 0, top: 0, width: 520, height: 180 });

  let nowMs = 5000;
  let rafSeq = 1;
  let timerSeq = 1;
  const rafs = new Map();
  const timers = new Map();
  const winLs = new Map();
  const createdCanvases = [];
  const drawColors = new Set();
  let drawCalls = 0;

  const origRaf = (fn) => { const id = rafSeq++; rafs.set(id, fn); return id; };
  const origCaf = (id) => { rafs.delete(id); };
  const origCreateEl = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreateEl(tag);
    if (String(tag).toLowerCase() === 'canvas') {
      createdCanvases.push(el);
      const ctx = {
        fillStyle: '',
        globalAlpha: 1,
        setTransform() {},
        scale() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {
          drawCalls += 1;
          if (this.fillStyle) drawColors.add(this.fillStyle);
        },
      };
      el.getContext = () => ctx;
    }
    return el;
  };

  const win = {
    document: doc,
    devicePixelRatio: dpr,
    performance: { now: () => nowMs },
    requestAnimationFrame: origRaf,
    cancelAnimationFrame: origCaf,
    setTimeout: (fn, ms) => { const id = timerSeq++; timers.set(id, { fn, ms, due: nowMs + (ms || 0) }); return id; },
    clearTimeout: (id) => timers.delete(id),
    addEventListener: (t, fn) => { if (!winLs.has(t)) winLs.set(t, new Set()); winLs.get(t).add(fn); },
    removeEventListener: (t, fn) => winLs.get(t)?.delete(fn),
    dispatch: (t) => { for (const fn of [...(winLs.get(t) || [])]) fn({ type: t }); },
  };

  const stepTimers = (deltaMs) => {
    nowMs += deltaMs;
    for (const [id, t] of [...timers]) {
      if (t.due <= nowMs) {
        timers.delete(id);
        t.fn();
      }
    }
  };
  const stepRaf = (deltaMs = 16) => {
    nowMs += deltaMs;
    const batch = [...rafs.entries()];
    rafs.clear();
    for (const [, fn] of batch) fn(nowMs);
  };

  const ctl = snowEnh.mountHolidaySnowEnhancer({ root: win, doc });
  return {
    snowEnh, ctl, doc, html, body, shell, snowEl, card, ed, win,
    rafs, timers, winLs, createdCanvases, drawColors,
    getDrawCalls: () => drawCalls,
    getNow: () => nowMs,
    advanceNow: (ms) => { nowMs += ms; },
    stepTimers,
    stepRaf,
  };
}

test('W1: window blur freezes host snow rAF at 0fps (blur event + data-ag-cs-win-blur) and auto-resumes on focus', () => {
  const env = setupSnowHarness();
  let snowTicks = 0;
  const hostSnowLoop = () => {
    const s = { hasActivePuffs: () => true, stepAndDraw: () => { snowTicks += 1; } };
    if (s.hasActivePuffs()) s.stepAndDraw();
  };

  // Native blur event -> 0fps hold
  env.win.dispatch('blur');
  env.win.requestAnimationFrame(hostSnowLoop);
  assert.equal(env.timers.size, 0, 'blur event must hold snow loop with 0 timers');
  assert.equal(env.rafs.size, 0, 'blur event must hold snow loop with 0 rAF');
  assert.equal(env.ctl.getStatus().heldSlots, 1);

  // Focus event -> auto-resume
  env.win.dispatch('focus');
  assert.equal(env.rafs.size, 1, 'focus event must immediately resume held snow loop');
  env.stepRaf(16);
  assert.equal(snowTicks, 1);

  // Root attribute data-ag-cs-win-blur="1" -> 0fps hold + active shed cleared
  env.ctl.triggerTypingShed(env.ed, { caretRatio: 0.4 });
  assert.equal(env.ctl.getStatus().shedActive, true);
  env.html.setAttribute('data-ag-cs-win-blur', '1');
  env.ctl.syncState();
  assert.equal(env.ctl.getStatus().shedActive, false, 'blur must immediately clear active shed canvas');
  env.win.requestAnimationFrame(hostSnowLoop);
  assert.equal(env.timers.size, 0);
  assert.equal(env.ctl.getStatus().heldSlots, 1);

  env.html.removeAttribute('data-ag-cs-win-blur');
  env.ctl.syncState();
  assert.equal(env.rafs.size, 1);
  env.stepRaf(16);
  assert.equal(snowTicks, 2);

  env.ctl.destroy();
  assert.equal(env.winLs.get('blur')?.size || 0, 0, 'destroy() must remove blur listener');
  assert.equal(env.winLs.get('focus')?.size || 0, 0, 'destroy() must remove focus listener');
});

test('W1: streaming lowers snow rAF cadence to 66ms (~15fps) and restores 34ms when idle', () => {
  const env = setupSnowHarness();
  let runs = 0;
  const hostSnowLoop = () => {
    const h = { hasActivePuffs: () => false, stepAndDraw: () => { runs += 1; } };
    h.stepAndDraw();
  };

  env.html.setAttribute('data-ag-cs-thought-streaming', '1');
  env.win.requestAnimationFrame(hostSnowLoop);
  assert.equal(env.ctl.getStatus().streamingThrottled, true);
  env.stepTimers(50);
  assert.equal(env.rafs.size, 0, 'During thought streaming snow loop must wait until 66ms');
  env.stepTimers(16);
  assert.equal(env.rafs.size, 1, 'After 66ms streaming snow loop fires 1 rAF');
  env.stepRaf(16);
  assert.equal(runs, 1);

  env.html.removeAttribute('data-ag-cs-thought-streaming');
  env.html.setAttribute('data-ag-cs-stream-active', '1');
  env.win.requestAnimationFrame(hostSnowLoop);
  env.stepTimers(50);
  assert.equal(env.rafs.size, 0, 'data-ag-cs-stream-active="1" also throttles snow to 66ms');
  env.stepTimers(16);
  assert.equal(env.rafs.size, 1);
  env.stepRaf(16);
  assert.equal(runs, 2);

  env.html.removeAttribute('data-ag-cs-stream-active');
  env.ctl.syncState();
  env.win.requestAnimationFrame(hostSnowLoop);
  env.stepTimers(30);
  assert.equal(env.rafs.size, 0);
  env.stepTimers(4);
  assert.equal(env.rafs.size, 1, 'Idle state restores 34ms snow cadence');
  env.ctl.destroy();
});

test('W1: tightened isSnowRafCallback matches official/strong snow fingerprints without touching generic canvas or Prism rAF callbacks', () => {
  const snowEnh = require(path.join(ROOT, 'src', 'runtime', 'holiday-snow-enhancer.js'));

  const officialHost = (T) => { const x = { hasActivePuffs: () => true, stepAndDraw: () => T }; return x.hasActivePuffs() && x.stepAndDraw(); };
  const strongVariantA = function () { const holidaySnow = 1; return holidaySnow; };
  const strongVariantB = function () { const snowFlake = 1, snowRidge = 2; return snowFlake + snowRidge; };
  const unrelatedSnowCanvas = function (ctx) { const snowBg = 2; ctx.clearRect(0, 0, 10, 10); return snowBg; };
  const normal300Hz = () => 42;
  const prismConvAura = function () { const convAura = 1; return convAura; };
  const prismMascot = function () { const mascot = { snow: true }; return mascot; };
  const prismShed = function stepShed() { return 'ag-cs-snow-shed-cv'; };

  assert.equal(snowEnh.isSnowRafCallback(officialHost), true);
  assert.equal(snowEnh.isSnowRafCallback(strongVariantA), true);
  assert.equal(snowEnh.isSnowRafCallback(strongVariantB), true);
  assert.equal(snowEnh.isSnowRafCallback(unrelatedSnowCanvas), false, 'Generic canvas animation mentioning snow + clearRect must pass through');
  assert.equal(snowEnh.isSnowRafCallback(normal300Hz), false);
  assert.equal(snowEnh.isSnowRafCallback(prismConvAura), false);
  assert.equal(snowEnh.isSnowRafCallback(prismMascot), false);
  assert.equal(snowEnh.isSnowRafCallback(prismShed), false);
});

test('W1/W3: removing last overlay cancels active shed rAF safely and triggerShed never falls back to another pane shell', () => {
  const env = setupSnowHarness({ dpr: 1, theme: 'dark' });
  const otherEd = env.doc.createElement('div');
  env.body.appendChild(otherEd);

  // Scoped editor outside snowEl parent shell must NOT trigger shed on unrelated pane
  assert.equal(env.ctl.triggerTypingShed(otherEd, { caretRatio: 0.5 }), false, 'Must never fall back to unrelated pane shell');
  assert.equal(env.ctl.getStatus().shedActive, false);

  // Start active shed on owning shell, then disconnect overlay & syncOverlays() -> must clear shed rAF/DOM before unguarding
  assert.equal(env.ctl.triggerTypingShed(env.ed, { caretRatio: 0.5 }), true);
  assert.equal(env.ctl.getStatus().shedActive, true);
  assert.equal(env.rafs.size, 1);

  env.snowEl.remove();
  env.ctl.syncOverlays();
  assert.equal(env.ctl.getStatus().wrappedOverlays, 0);
  assert.equal(env.ctl.getStatus().shedActive, false, 'Unmounting last overlay must clear active shed canvas');
  assert.equal(env.rafs.size, 0, 'Unmounting last overlay must cancel active shed rAF before clearing oR');
  env.ctl.destroy();
});

test('W1: composer="off" still mounts SnowEnhancer in ui-runtime.js and emits GPU isolation CSS', () => {
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  assert.ok(
    uiSrc.includes("if (destroyed || getMotLvl() === 'off') return cur && (dstr(cur), delete W.__agPrismSnowEnhancer);"),
    'syncSnowEnh must guard holiday snow even when composer="off"'
  );
  assert.equal(
    uiSrc.includes("if (destroyed || !isCompOn() || getMotLvl() === 'off')"),
    false,
    'syncSnowEnh must no longer skip when composer="off"'
  );

  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const cssFlatten = require(path.join(ROOT, 'src', 'compiler', 'css-flatten.cjs'));
  const cssPack = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));
  const flat = cssPack.minifyCss(cssFlatten.flattenNestedCss(cssPack.minifyCss(css)));
  assert.ok(
    flat.includes('html[data-ag-cs-style][data-ag-cs-composer="off"] :is([data-testid="holiday-snow-overlay"]>canvas,.surface-composer-card>[data-testid="holiday-frost-overlay"]){contain:strict;transform:translateZ(0)}'),
    'composer="off" must isolate holiday-snow-overlay canvas and holiday-frost-overlay GPU layers'
  );
  assert.ok(
    flat.includes('html[data-ag-cs-style] .ag-cs-snow-shed-cv{position:absolute!important;left:0!important;top:var(--ag-cs-snow-top,0px)!important;margin-top:-16px!important;width:100%!important;height:112px!important;pointer-events:none!important;z-index:6!important;contain:strict;transform:translateZ(0)}'),
    '.ag-cs-snow-shed-cv must work for both composer=on/off and stay below peek/dual mascots (z-index 8/22)'
  );
});

test('W3: continuous typing appends to persistent DPR particle pool (<= 140), adapts dark/light themes, and cleans up to 0 DOM / 0 rAF', () => {
  const env = setupSnowHarness({ dpr: 2, theme: 'light' });
  const countShed = () => env.shell.children.filter((c) => String(c.className || '').includes('ag-cs-snow-shed-cv')).length;

  // Rapid 10 keystrokes spaced 90ms apart must reuse 1 canvas & accumulate particles without clearing prior wave
  let prevCount = 0;
  for (let i = 0; i < 10; i++) {
    const ok = env.ctl.triggerTypingShed(env.ed, { caretRatio: 0.1 + i * 0.08 });
    assert.equal(ok, true, `keystroke ${i} at 90ms cadence must emit snow`);
    const st = env.ctl.getStatus();
    assert.equal(countShed(), 1, 'Must keep single persistent canvas without DOM thrashing');
    assert.equal(env.createdCanvases.length, 1, 'Must reuse existing .ag-cs-snow-shed-cv across keystrokes');
    assert.ok(st.particleCount <= 140, `Particle pool must stay <= 140 (got ${st.particleCount})`);
    if (i > 0) assert.ok(st.particleCount >= prevCount || st.particleCount >= 100, 'Must accumulate particles instead of wiping previous wave');
    prevCount = st.particleCount;
    env.stepRaf(16);
    env.advanceNow(74);
  }

  // DPR 2x canvas sizing check (520 * 2 = 1040, 112 * 2 = 224)
  const cv = env.createdCanvases[0];
  assert.equal(cv.width, 1040);
  assert.equal(cv.height, 224);
  assert.ok(env.drawColors.has('#ffffff') && env.drawColors.has('#69a5fc'), 'Light theme must draw crisp white snow + ice-blue outline');

  // Switch to dark theme + trigger burst (must NOT be blocked by recent typing cooldown)
  env.html.setAttribute('data-ag-cs-theme', 'dark');
  assert.equal(env.ctl.triggerShed(env.ed, { mode: 'burst' }), true, 'Burst shed must fire immediately on send/clear');
  env.stepRaf(16);
  assert.ok(env.drawColors.has('#eef6ff'), 'Dark theme must draw luminous cool-white snow clumps');
  assert.ok(env.ctl.getStatus().particleCount <= 140, 'Pool cap 140 holds even after burst');

  // Drain all particles within <= 0.92s back to 0 DOM / 0 rAF
  for (let f = 0; f < 60 && env.rafs.size > 0; f++) env.stepRaf(16);
  assert.equal(countShed(), 0, 'Canvas must auto-remove after particles settle');
  assert.equal(env.rafs.size, 0, 'Must leave 0 active rAF when idle');
  assert.equal(env.ctl.getStatus().particleCount, 0);
  env.ctl.destroy();
});

test('W3: ui-runtime.js triggers typing shed on input + compositionend and burst on clear/submit', () => {
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  assert.ok(uiSrc.includes("if ((type === 'input' || type === 'compositionend') && cl(tg, S_IB)) queueMascotUserType(ev, tg);"));
  assert.ok(uiSrc.includes('triggerTypingShed'));
  assert.ok(uiSrc.includes("triggerShed?.(scopeEl, { mode: 'burst' })"));
  assert.ok(uiSrc.includes("triggerShed?.(ed, { mode: 'burst' })"));
});

test('W2: Clawd winter pixel decor aligns to PX=3 grid, preserves winter=false baseline, adapts poses, clears 0-residue on winter=false, and adds 0 config keys', () => {
  const winterDecor = require(path.join(ROOT, 'src', 'runtime', 'mascot-winter-decor.js'));
  const rig = require(path.join(ROOT, 'dual-mascot-rig.js'));
  const schema = require(path.join(ROOT, 'src', 'config', 'schema.cjs'));
  const exampleCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.example.json'), 'utf8'));

  // 1) Absolute product rule: 0 new winter config keys in schema or config.example.json
  for (const k of Object.keys(schema.DEFAULT_CONFIG)) {
    assert.equal(/winter|christmas|santa|holiday/i.test(k), false, `Must NOT add winter config key: ${k}`);
  }
  for (const k of Object.keys(exampleCfg)) {
    assert.equal(/winter|christmas|santa|holiday/i.test(k), false, `Must NOT add winter key in config.example.json: ${k}`);
  }

  // 2) winter=false baseline is byte-identical to standard Clawd layers
  const baseIdle = rig.buildClipLayers('clawd', 'idle', 0, {});
  const offIdle = rig.buildClipLayers('clawd', 'idle', 0, { winter: false });
  assert.deepEqual(offIdle, baseIdle, 'winter=false must not alter Clawd layers');

  // 3) winter=true adds Santa hat + shell/claw snow + red-gold scarf strictly for Clawd (not cat)
  const onIdle = rig.buildClipLayers('clawd', 'idle', 0, { winter: true });
  assert.ok(onIdle.length > baseIdle.length, 'winter=true must append winter decor layers to Clawd');
  const catWinter = rig.buildClipLayers('cat', 'idle', 0, { winter: true });
  const catBase = rig.buildClipLayers('cat', 'idle', 0, { winter: false });
  assert.deepEqual(catWinter, catBase, 'Winter decor applies to Clawd without altering other species');

  // Verify hat sits above shell (oy < 0), and no winter pixel overwrites Clawd eyes (gx=4,11 gy=2..3)
  const winterOnly = onIdle.filter((l) => !baseIdle.includes(l));
  assert.ok(winterOnly.some((l) => l.oy === -4 && l.rows.some((r) => r.includes('R') && r.includes('w'))), 'Santa hat must sit at oy=-4 with red/white pixels');
  assert.ok(winterOnly.some((l) => l.oy === 6 && l.rows.some((r) => r.includes('r') && r.includes('y'))), 'Scarf must sit below eyes/mouth with red & gold accent');
  for (const l of winterOnly) {
    l.rows.forEach((row, ry) => {
      const gy = l.oy + ry;
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '.') continue;
        const gx = l.ox + rx;
        assert.equal(gy >= 2 && gy <= 3 && (gx === 4 || gx === 11), false, `Winter layer pixel (${gx},${gy}) must never cover Clawd eyes`);
      }
    });
  }

  // 4) Dynamic poses animate pom-pom/scarf tail; sleep/idle stay static for 0fps cache
  const walkA = rig.buildClipLayers('clawd', 'walk', 0, { winter: true });
  const walkB = rig.buildClipLayers('clawd', 'walk', 2, { winter: true });
  assert.notDeepEqual(walkA, walkB, 'Walking Clawd winter hat/scarf must subtly sway');
  const sleepA = rig.buildClipLayers('clawd', 'sleep', 0, { winter: true });
  const sleepB = rig.buildClipLayers('clawd', 'sleep', 4, { winter: true });
  assert.deepEqual(sleepA, sleepB, 'Sleeping Clawd winter layers must stay static for 0fps frame cache');

  // 5) Flat & crystal pose adaptation
  const flatW = winterDecor.buildWinterLayers({ kind: 'clawd', poseKey: 'flat', bodyKey: 'flat', body: { oy: 7, rows: ['############', '############', '############'] } });
  assert.equal(flatW.some((l) => l.oy < 7), false, 'Flat pose hides tall Santa hat');
  const crystalW = winterDecor.buildWinterLayers({ kind: 'clawd', poseKey: 'idle', bodyKey: 'stand', body: { oy: 0, rows: Array(8).fill('############') }, crystal: true });
  assert.ok(crystalW.some((l) => l.oy === -2), 'Crystal pose switches to compact hat avoiding floating ice crystal');

  // 6) Stage setState({ winter: true -> false }) immediately redraws & leaves 0 residue without waking doze
  const { doc, body } = createMiniDom();
  const host = doc.createElement('div');
  body.appendChild(host);
  host.clientWidth = 420;
  let clearCount = 0;
  const origCreateEl = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreateEl(tag);
    el.addEventListener = () => {};
    el.removeEventListener = () => {};
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 420, height: 84, right: 420, bottom: 84 });
    if (String(tag).toLowerCase() === 'canvas') {
      el.getContext = () => ({
        imageSmoothingEnabled: false,
        fillStyle: '',
        setTransform() {},
        clearRect() { clearCount += 1; },
        fillRect() {},
        save() {},
        restore() {},
        translate() {},
        scale() {},
        rotate() {},
        beginPath() {},
        rect() {},
        clip() {},
      });
    }
    return el;
  };
  doc.addEventListener = () => {};
  doc.removeEventListener = () => {};
  let timerCreates = 0;
  const stage = rig.mountDualMascotStage(host, {
    mascot: 'crab',
    camp: 'claude',
    reducedMotion: true,
    winter: false,
    window: {
      document: doc,
      devicePixelRatio: 1,
      addEventListener() {},
      removeEventListener() {},
      setTimeout: () => { timerCreates += 1; return timerCreates; },
      clearTimeout() {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
    },
    document: doc,
  });
  const drawsBefore = clearCount;
  const timersBefore = timerCreates;
  stage.setState({ winter: true });
  assert.ok(clearCount > drawsBefore, 'Enabling winter must invalidate ek cache and redraw Clawd immediately');
  const drawsWinter = clearCount;
  stage.setState({ winter: false });
  assert.ok(clearCount > drawsWinter, 'Disabling winter must invalidate ek cache and clear decor with 0 residue');
  assert.equal(timerCreates, timersBefore, 'Toggling winter under reducedMotion/doze must keep 0fps (no extra timers)');
  stage.dispose();
});

test('W2: Ch10 mascot channel compiles mascot-winter-decor.js, tears down global cleanly, and ui-runtime links winter solely to visible host holiday-snow-overlay', () => {
  const cdp = require(path.join(ROOT, 'cdp.js'));
  const { MASCOT_REMOVE_EXPRESSION } = require(path.join(ROOT, 'src', 'channels', 'channel-teardowns.cjs'));

  const expr = cdp.buildMascotChannelExpression({ ...cdp.DEFAULT_CONFIG, mascot: 'crab' }, { noDiskCache: true });
  assert.ok(expr.includes('__agPrismMascotWinterDecor'), 'Compiled Ch10 mascot bundle must include __agPrismMascotWinterDecor');
  assert.ok(MASCOT_REMOVE_EXPRESSION.includes('__agPrismMascotWinterDecor'), 'Ch10 teardown must clean up __agPrismMascotWinterDecor');

  // Verify live Ch10 bundle executes cleanly in isolated VM and binds both globals
  const sandbox = { window: null, document: null };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(expr, sandbox);
  assert.equal(typeof sandbox.__agPrismMascotWinterDecor?.buildWinterLayers, 'function');
  assert.equal(typeof sandbox.__agDualMascotRig?.buildClipLayers, 'function');

  // Verify ui-runtime visibility check ignores display:none / opacity:0 / canvas-less Hide-snow state
  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  assert.ok(uiSrc.includes('const isHostWinterVisible = () =>'), 'ui-runtime must derive winter strictly from visible holiday-snow-overlay');
  assert.ok(uiSrc.includes('winter: isHostWinterVisible()'), 'ui-runtime must pass winter flag to mascot rig');
  assert.ok(uiSrc.includes("holiday-frost-dismiss-button"), 'ui-runtime must resync when user toggles host Hide/Show snow button');
});
