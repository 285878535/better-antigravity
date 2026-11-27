import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PP_DIR = path.join(ROOT_DIR, 'vendor', 'periodic-picker');

const NEW_SOURCE_FILES = [
  path.join(PP_DIR, 'periodic-2d-style.js'),
  path.join(PP_DIR, 'periodic-2d-view.js'),
  path.join(PP_DIR, 'periodic-2d-picker.js'),
];
const LOAD_ORDER_2D = [
  path.join(PP_DIR, 'model-catalog.js'),
  path.join(PP_DIR, 'host-bridge.js'),
  path.join(PP_DIR, 'periodic-2d-style.js'),
  path.join(PP_DIR, 'periodic-2d-view.js'),
  path.join(PP_DIR, 'periodic-2d-picker.js'),
];

const CANONICAL_9_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
const NON_CJK_LOCALES = ['en', 'ko', 'es', 'fr', 'de', 'tr'];
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const FORBIDDEN_TERM_RE = /八方旅人|octopath/i;

function createDomSandbox({ width = 1024, height = 800, lang = 'en' } = {}) {
  let now = 10000;
  let nextTimerId = 1;
  const timers = new Map();
  const intervals = new Map();
  const rafs = new Map();
  const storage = new Map();
  const docListenerCount = { active: 0 };
  const winListenerCount = { active: 0 };
  const activeObservers = new Set();
  const forbiddenCalls = { webgl2: 0, audioContext: 0, canvasCreated: 0 };

  const matchesSelector = (el, selList) =>
    String(selList || '')
      .split(',')
      .some((raw) => {
        const s = raw.trim();
        if (!s || !el || el.nodeType !== 1) return false;
        let rest = s;
        const idM = rest.match(/#([A-Za-z0-9_-]+)/);
        if (idM) {
          if (el.id !== idM[1]) return false;
          rest = rest.replace(idM[0], '');
        }
        const tagM = rest.match(/^([A-Za-z0-9-]+)/);
        if (tagM) {
          if (el.tagName !== tagM[1].toUpperCase()) return false;
          rest = rest.slice(tagM[0].length);
        }
        for (const cm of rest.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
          if (!el.classList.contains(cm[1])) return false;
        }
        for (const am of rest.matchAll(/\[([^\]=]+)(?:="([^"]*)")?\]/g)) {
          if (!el.hasAttribute(am[1])) return false;
          if (am[2] !== undefined && el.getAttribute(am[1]) !== am[2]) return false;
        }
        return true;
      });

  const makeBus = (counter) => {
    const map = new Map();
    return {
      add(type, fn, capture = false) {
        const key = `${type}:${capture ? 1 : 0}`;
        if (!map.has(key)) map.set(key, new Set());
        const set = map.get(key);
        if (!set.has(fn)) {
          set.add(fn);
          if (counter) counter.active += 1;
        }
      },
      remove(type, fn, capture = false) {
        const key = `${type}:${capture ? 1 : 0}`;
        const set = map.get(key);
        if (set && set.delete(fn) && counter) counter.active -= 1;
      },
      dispatch(type, ev, capture) {
        const key = `${type}:${capture ? 1 : 0}`;
        const set = map.get(key);
        if (!set) return;
        for (const fn of [...set]) {
          fn(ev);
          if (ev.immediatePropagationStopped) break;
        }
      },
    };
  };

  const docBus = makeBus(docListenerCount);
  const winBus = makeBus(winListenerCount);

  const makeEl = (tag, docRef) => {
    if (String(tag).toLowerCase() === 'canvas') forbiddenCalls.canvasCreated += 1;
    const attrs = new Map();
    const bus = makeBus(null);
    const styleObj = {
      setProperty(k, v) { this[k] = String(v); },
      removeProperty(k) { delete this[k]; },
    };
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      id: '',
      className: '',
      type: '',
      hidden: false,
      disabled: false,
      clientWidth: width,
      clientHeight: height,
      ownerDocument: docRef,
      parentNode: null,
      parentElement: null,
      children: [],
      childNodes: [],
      _text: '',
      style: styleObj,
      classList: {
        add(c) {
          const list = el.className ? el.className.split(/\s+/) : [];
          if (!list.includes(c)) el.className = [...list, c].join(' ').trim();
        },
        remove(c) {
          el.className = (el.className || '').split(/\s+/).filter((x) => x && x !== c).join(' ');
        },
        contains(c) {
          return (el.className || '').split(/\s+/).includes(c);
        },
      },
      get firstChild() { return el.children[0] || null; },
      get nextSibling() {
        if (!el.parentNode) return null;
        const i = el.parentNode.children.indexOf(el);
        return i >= 0 ? el.parentNode.children[i + 1] || null : null;
      },
      get isConnected() {
        let p = el;
        while (p) {
          if (p === docRef.documentElement) return true;
          p = p.parentNode;
        }
        return false;
      },
      get textContent() {
        return el.children.length ? el._text + el.children.map((c) => c.textContent).join('') : el._text;
      },
      set textContent(v) {
        el._text = String(v ?? '');
        for (const c of el.children) { c.parentNode = null; c.parentElement = null; }
        el.children.length = 0;
        el.childNodes.length = 0;
      },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k === 'id') el.id = String(v);
        if (k === 'disabled') el.disabled = true;
        if (el === docRef.documentElement) {
          for (const obs of activeObservers) {
            if (obs.target === el) obs.cb([{ attributeName: k }]);
          }
        }
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) {
        attrs.delete(k);
        if (k === 'disabled') el.disabled = false;
      },
      appendChild(c) {
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = el;
        c.parentElement = el;
        el.children.push(c);
        el.childNodes.push(c);
        return c;
      },
      insertBefore(c, ref) {
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = el;
        c.parentElement = el;
        const idx = ref ? el.children.indexOf(ref) : -1;
        if (idx >= 0) {
          el.children.splice(idx, 0, c);
          el.childNodes.splice(idx, 0, c);
        } else {
          el.children.push(c);
          el.childNodes.push(c);
        }
        return c;
      },
      removeChild(c) {
        const i = el.children.indexOf(c);
        if (i >= 0) {
          el.children.splice(i, 1);
          el.childNodes.splice(i, 1);
        }
        c.parentNode = null;
        c.parentElement = null;
        return c;
      },
      remove() {
        if (el.parentNode) el.parentNode.removeChild(el);
      },
      contains(other) {
        let p = other;
        while (p) {
          if (p === el) return true;
          p = p.parentNode;
        }
        return false;
      },
      matches(sel) { return matchesSelector(el, sel); },
      closest(sel) {
        let cur = el;
        while (cur) {
          if (matchesSelector(cur, sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const ch of n.children || []) {
            if (matchesSelector(ch, sel)) out.push(ch);
            walk(ch);
          }
        };
        walk(el);
        return out;
      },
      addEventListener(t, fn, cap) { bus.add(t, fn, Boolean(cap)); },
      removeEventListener(t, fn, cap) { bus.remove(t, fn, Boolean(cap)); },
      dispatchEvent(ev) {
        const e = Object.assign(
          {
            target: el,
            bubbles: true,
            cancelable: true,
            defaultPrevented: false,
            propagationStopped: false,
            immediatePropagationStopped: false,
            preventDefault() { this.defaultPrevented = true; },
            stopPropagation() { this.propagationStopped = true; },
            stopImmediatePropagation() { this.immediatePropagationStopped = true; this.propagationStopped = true; },
          },
          ev
        );
        const pathNodes = [];
        let cur = el;
        while (cur) { pathNodes.push(cur); cur = cur.parentNode; }
        docBus.dispatch(e.type, e, true);
        if (!e.propagationStopped) {
          for (let i = pathNodes.length - 1; i >= 0; i -= 1) {
            pathNodes[i]._bus.dispatch(e.type, e, true);
            if (e.propagationStopped) break;
          }
        }
        if (!e.propagationStopped) {
          for (let i = 0; i < pathNodes.length; i += 1) {
            pathNodes[i]._bus.dispatch(e.type, e, false);
            if (e.propagationStopped || !e.bubbles) break;
          }
        }
        if (!e.propagationStopped && e.bubbles) docBus.dispatch(e.type, e, false);
        return !e.defaultPrevented;
      },
      click() {
        return el.dispatchEvent({ type: 'click', button: 0 });
      },
      getBoundingClientRect() {
        return { left: 100, top: 680, width: 160, height: 28, right: 260, bottom: 708 };
      },
      getContext(kind) {
        if (kind === 'webgl2' || kind === 'webgl') forbiddenCalls.webgl2 += 1;
        return null;
      },
      blur() {},
      focus() { docRef.activeElement = el; },
      _bus: bus,
    };
    return el;
  };

  const doc = {
    activeElement: null,
    head: null,
    body: null,
    documentElement: null,
    createElement(tag) { return makeEl(tag, doc); },
    createElementNS(_ns, tag) { return makeEl(tag, doc); },
    getElementById(id) { return doc.documentElement.querySelector('#' + id); },
    querySelector(sel) { return doc.documentElement.querySelector(sel); },
    querySelectorAll(sel) { return doc.documentElement.querySelectorAll(sel); },
    addEventListener(t, fn, cap) { docBus.add(t, fn, Boolean(cap)); },
    removeEventListener(t, fn, cap) { docBus.remove(t, fn, Boolean(cap)); },
    dispatchDocEvent(type, init = {}) {
      const ev = Object.assign(
        {
          type,
          target: init.target || doc.body,
          defaultPrevented: false,
          propagationStopped: false,
          immediatePropagationStopped: false,
          preventDefault() { this.defaultPrevented = true; },
          stopPropagation() { this.propagationStopped = true; },
          stopImmediatePropagation() { this.immediatePropagationStopped = true; this.propagationStopped = true; },
        },
        init
      );
      docBus.dispatch(type, ev, true);
      if (!ev.propagationStopped) docBus.dispatch(type, ev, false);
      return ev;
    },
  };
  doc.documentElement = makeEl('html', doc);
  doc.head = makeEl('head', doc);
  doc.body = makeEl('body', doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  doc.documentElement.setAttribute('data-ag-cs-lang', lang);

  const convView = makeEl('div', doc);
  convView.setAttribute('data-testid', 'conversation-view');
  const inputBox = makeEl('div', doc);
  inputBox.setAttribute('data-testid', 'agent-input-box');
  const textInput = makeEl('textarea', doc);
  const triggerBtn = makeEl('button', doc);
  triggerBtn.setAttribute('data-testid', 'model-selector-trigger');
  triggerBtn.textContent = 'Gemini 4 Carbon (High)';
  inputBox.appendChild(textInput);
  inputBox.appendChild(triggerBtn);
  convView.appendChild(inputBox);
  doc.body.appendChild(convView);

  const win = {
    document: doc,
    innerWidth: width,
    innerHeight: height,
    navigator: { language: lang },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: (k) => { storage.delete(k); },
    },
    performance: { now: () => now },
    Date: Object.assign(function (...a) { return new Date(...a); }, Date, { now: () => now }),
    setTimeout(fn, ms = 0) {
      const id = nextTimerId++;
      timers.set(id, { fn, due: now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    setInterval(fn, ms = 100) {
      const id = nextTimerId++;
      const step = Math.max(10, Number(ms) || 100);
      intervals.set(id, { fn, step, due: now + step });
      return id;
    },
    clearInterval(id) { intervals.delete(id); },
    requestAnimationFrame(fn) {
      const id = nextTimerId++;
      rafs.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) { rafs.delete(id); },
    addEventListener(t, fn, cap) { winBus.add(t, fn, Boolean(cap)); },
    removeEventListener(t, fn, cap) { winBus.remove(t, fn, Boolean(cap)); },
    matchMedia: () => ({ matches: false }),
    getComputedStyle: () => ({ backgroundColor: 'rgb(18, 20, 25)', borderRadius: '6px' }),
    MutationObserver: class {
      constructor(cb) { this.cb = cb; this.target = null; }
      observe(target) { this.target = target; activeObservers.add(this); }
      disconnect() { activeObservers.delete(this); }
    },
    AudioContext: function () { forbiddenCalls.audioContext += 1; throw new Error('AudioContext forbidden in 2D mode'); },
    webkitAudioContext: function () { forbiddenCalls.audioContext += 1; throw new Error('webkitAudioContext forbidden in 2D mode'); },
    Map, Set, WeakMap, WeakSet, Array, Object, Number, String, Boolean, Math, RegExp, JSON, Error, Promise,
  };
  win.window = win;
  win.globalThis = win;
  doc.defaultView = win;

  const advance = (ms) => {
    const end = now + ms;
    while (now < end) {
      let nextDue = end;
      for (const t of timers.values()) if (t.due < nextDue) nextDue = t.due;
      for (const iv of intervals.values()) if (iv.due < nextDue) nextDue = iv.due;
      now = nextDue;
      for (const [id, t] of [...timers.entries()]) {
        if (t.due <= now) { timers.delete(id); t.fn(); }
      }
      for (const [id, iv] of [...intervals.entries()]) {
        if (intervals.has(id) && iv.due <= now) { iv.due = now + iv.step; iv.fn(); }
      }
    }
  };

  for (const fp of LOAD_ORDER_2D) {
    vm.runInNewContext(fs.readFileSync(fp, 'utf8'), win, { filename: path.basename(fp) });
  }

  return {
    win, doc, convView, inputBox, textInput, triggerBtn,
    timers, intervals, rafs, activeObservers, docListenerCount, winListenerCount, forbiddenCalls,
    advance,
    getNow: () => now,
  };
}

function attachMockHost(win, triggerBtn) {
  const modelOptions = [
    { label: 'Gemini 4 Hydrogen (Low)', modelId: 'gemini-4-hydrogen-low' },
    { label: 'Gemini 4 Hydrogen (Medium)', modelId: 'gemini-4-hydrogen-medium' },
    { label: 'Gemini 4 Hydrogen (High)', modelId: 'gemini-4-hydrogen-high' },
    { label: 'Gemini 4 Hydrogen (Extra)', modelId: 'gemini-4-hydrogen-xhigh' },
    { label: 'Gemini 4 Carbon (Low)', modelId: 'gemini-4-carbon-low' },
    { label: 'Gemini 4 Carbon (Medium)', modelId: 'gemini-4-carbon-medium' },
    { label: 'Gemini 4 Carbon (High)', modelId: 'gemini-4-carbon-high' },
    { label: 'Gemini 4 Neon (Low)', modelId: 'gemini-4-neon-low' },
    { label: 'Gemini 4 Neon (Medium)', modelId: 'gemini-4-neon-medium' },
    { label: 'Gemini 4 Neon (High)', modelId: 'gemini-4-neon-high' },
    { label: 'Gemini 4 Neon (Extra)', modelId: 'gemini-4-neon-xhigh' },
    { label: 'Gemini 4 Argon (Low)', modelId: 'gemini-4-argon-low' },
    { label: 'Gemini 4 Argon (Medium)', modelId: 'gemini-4-argon-medium' },
    { label: 'Gemini 4 Argon (High)', modelId: 'gemini-4-argon-high' },
    { label: 'Orchestrator', modelId: 'orchestrator' },
    { label: 'Gemini 3.8 Flash', modelId: 'gemini-3.8-flash' },
    { label: 'Claude Opus 5.5 (High)', modelId: 'claude-opus-5.5-high' },
    { label: 'Claude Opus 5.5 (Medium)', modelId: 'claude-opus-5.5-medium' },
    { label: 'Claude Sonnet 5.5', modelId: 'claude-sonnet-5.5' },
    { label: 'GPT-OSS 120B', modelId: 'gpt-oss-120b' },
  ];
  const commits = [];
  const plannerPicks = [];
  const host = {
    modelOptions,
    selectedModel: modelOptions[6],
    orchestratorPlanners: [modelOptions[6], modelOptions[9], modelOptions[13], modelOptions[16]],
    orchestratorDefaultPlanner: modelOptions[6],
    orchestratorPick: {
      model: modelOptions[6],
      select(val, opt) {
        plannerPicks.push(opt ? opt.label : String(val));
        host.orchestratorPick.model = opt;
      },
    },
    onSelectModel(opt) {
      commits.push(opt.label);
      host.selectedModel = opt;
      triggerBtn.textContent = opt.label;
    },
  };
  win.__agPeriodicMockHost = host;
  return { host, commits, plannerPicks };
}

test('Static Hygiene: <= 800 lines, <= 40 KB, UTF-8 no BOM, LF, 0 innerHTML, 0 :has(, pure ASCII CSS, 0 WebGL2/Audio', () => {
  assertFileHygiene([...NEW_SOURCE_FILES, __filename]);
  for (const fp of NEW_SOURCE_FILES) {
    const buf = fs.readFileSync(fp);
    const src = buf.toString('utf8');
    const lines = src.split(/\n/).length;
    assert.ok(lines <= 800, `${path.basename(fp)} exceeds 800 lines: ${lines}`);
    assert.ok(buf.length <= 40960, `${path.basename(fp)} exceeds 40,960 B: ${buf.length}`);
    assert.equal(/\.(?:innerHTML|outerHTML)\s*[+]?=|\.\s*insertAdjacentHTML\s*\(/.test(src), false, `${path.basename(fp)} must have 0 HTML sinks`);
    assert.equal(FORBIDDEN_TERM_RE.test(src), false, `${path.basename(fp)} must have 0 forbidden terms`);
    assert.equal(/\b(?:getContext\s*\(\s*['"]webgl2?['"]|AudioContext|webkitAudioContext)\b/.test(src), false, `${path.basename(fp)} must have 0 WebGL/AudioContext`);
  }
  const sb = createDomSandbox();
  assertCssHygiene(sb.win.__agPeriodic2dStyle.buildPicker2dCss(), 'periodic-2d-style CSS');
});

test('9-Locale I18N completeness: non-CJK 0 CJK chars, 0 standalone yue, legacy yue -> zh-CN', () => {
  const sb = createDomSandbox();
  const viewApi = sb.win.__agPeriodic2dView;
  assert.equal(viewApi.I18N_PACKS.yue, undefined, 'Must not declare standalone yue dictionary');
  assert.equal(viewApi.normalizePeriodicLang('yue'), 'zh-CN');
  assert.equal(viewApi.normalizePeriodicLang('zh-yue'), 'zh-CN');
  assert.equal(viewApi.normalizePeriodicLang('tr-TR'), 'tr');

  const enKeys = Object.keys(viewApi.I18N_PACKS.en);
  for (const loc of CANONICAL_9_LOCALES) {
    const pack = viewApi.I18N_PACKS[loc];
    assert.ok(pack, `Missing locale pack: ${loc}`);
    for (const k of enKeys) {
      const val = pack[k];
      assert.ok(val !== undefined, `Missing key ${k} in ${loc}`);
      if (k !== 'grpPre' && k !== 'grpSuf') assert.ok(val !== '', `Empty key ${k} in ${loc}`);
      if (NON_CJK_LOCALES.includes(loc)) {
        const serialized = typeof val === 'string' ? val : JSON.stringify(val);
        assert.equal(CJK_RE.test(serialized), false, `CJK char leaked into ${loc}.${k}: ${serialized}`);
      }
    }
  }
});

test('90-slot 118-element rendering, 4 themes x 5 accents, 0 WebGL2 / 0 AudioContext / 0 canvas', () => {
  const sb = createDomSandbox();
  attachMockHost(sb.win, sb.triggerBtn);
  const ctrl = sb.win.__agPrismPeriodicPickerFactory.mountPeriodicPicker({ root: sb.win, doc: sb.doc, mode: 'on' });
  assert.equal(ctrl.open(sb.triggerBtn), true);

  const rootEl = sb.doc.getElementById('ag-prism-periodic-picker-root');
  assert.ok(rootEl);
  assert.equal(sb.doc.getElementById('ag-prism-periodic-picker-css') !== null, true);

  const cells = rootEl.querySelectorAll('.ag-pp2d-cell');
  assert.equal(cells.length, 90, 'Must render all 90 main periodic table slots covering 118 elements');
  assert.equal(rootEl.querySelector('[data-z="57"]').querySelector('.ag-pp2d-num').textContent, '57-71');
  assert.equal(rootEl.querySelector('[data-z="89"]').querySelector('.ag-pp2d-num').textContent, '89-103');
  assert.equal(rootEl.querySelector('[data-z="118"]').querySelector('.ag-pp2d-sym').textContent, 'Og');

  const availCells = rootEl.querySelectorAll('.ag-pp2d-cell[data-available="1"]');
  assert.equal(availCells.length, 4);
  assert.equal(rootEl.querySelectorAll('.ag-pp2d-cell.is-blind').length, 86);

  const themes = [
    { theme: 'dark', palette: 'obsidian', lightPreset: 'crystal', kit: 'obsidian-dark' },
    { theme: 'dark', palette: 'warm', lightPreset: 'crystal', kit: 'warm-dark' },
    { theme: 'light', palette: 'obsidian', lightPreset: 'crystal', kit: 'crystal-light' },
    { theme: 'light', palette: 'obsidian', lightPreset: 'alabaster', kit: 'alabaster-light' },
  ];
  const accents = ['follow', 'cobalt', 'iris', 'amber', 'mono'];
  for (const t of themes) {
    sb.doc.documentElement.setAttribute('data-ag-cs-theme', t.theme);
    sb.doc.documentElement.setAttribute('data-ag-cs-palette', t.palette);
    sb.doc.documentElement.setAttribute('data-ag-cs-light-preset', t.lightPreset);
    for (const acc of accents) {
      sb.doc.documentElement.setAttribute('data-ag-cs-accent', acc);
      assert.equal(rootEl.getAttribute('data-kit'), t.kit);
      assert.equal(rootEl.getAttribute('data-accent'), acc);
      assert.equal(rootEl.getAttribute('data-mono'), acc === 'mono' ? '1' : '0');
    }
  }

  assert.equal(sb.forbiddenCalls.webgl2, 0);
  assert.equal(sb.forbiddenCalls.audioContext, 0);
  assert.equal(sb.forbiddenCalls.canvasCreated, 0);
  assert.equal(sb.rafs.size, 0, 'Must run 0 continuous rAF loops');
  ctrl.destroy();
});

test('Click-to-switch keeps open for Thinking tier adjustment, re-click selected closes, blind hover shows real atomic mass', () => {
  const sb = createDomSandbox({ lang: 'en' });
  const { commits } = attachMockHost(sb.win, sb.triggerBtn);
  const ctrl = sb.win.__agPrismPeriodicPickerFactory.mountPeriodicPicker({ root: sb.win, doc: sb.doc, mode: 'on' });
  ctrl.open(sb.triggerBtn);

  const rootEl = sb.doc.getElementById('ag-prism-periodic-picker-root');
  const titleEl = rootEl.querySelector('[data-testid="ag-pp-well-title"]');
  const subEl = rootEl.querySelector('[data-testid="ag-pp-well-sub"]');

  /* Initially 6C selected */
  assert.ok(titleEl.textContent.includes('6C'));
  assert.ok(subEl.textContent.includes('512K'));

  /* Click 10Ne -> commits immediately AND stays open */
  const neBtn = rootEl.querySelector('[data-z="10"]');
  neBtn.click();
  assert.equal(ctrl.isOpen(), true, 'Panel must stay open after switching model so user can adjust Thinking level');
  assert.ok(commits[commits.length - 1].includes('Neon'));
  assert.equal(ctrl.getStatus().selectedZ, 10);

  /* Switch Thinking tier to Extra while panel stays open */
  const extraBtn = rootEl.querySelector('[data-ag-pp-effort="xhigh"]');
  assert.ok(extraBtn, '10Ne should expose Extra thinking level');
  extraBtn.click();
  assert.equal(ctrl.isOpen(), true);
  assert.equal(commits[commits.length - 1], 'Gemini 4 Neon (Extra)');

  /* Hover blind element 79Au -> displays element symbol, name and real atomic mass 196.97 */
  const auBtn = rootEl.querySelector('[data-z="79"]');
  auBtn.dispatchEvent({ type: 'pointerenter' });
  assert.ok(titleEl.textContent.includes('79Au'), `Expected 79Au in title, got ${titleEl.textContent}`);
  assert.ok(titleEl.textContent.includes('Gold'));
  assert.ok(titleEl.textContent.includes('196.97'));

  /* Pointer leave restores current active model 10Ne */
  rootEl.querySelector('.ag-pp2d-grid').dispatchEvent({ type: 'pointerleave' });
  assert.ok(titleEl.textContent.includes('10Ne'));

  /* Re-click currently selected 10Ne -> cleanly closes */
  neBtn.click();
  assert.equal(ctrl.isOpen(), false);
  ctrl.destroy();
});

test('#0 Orch latching locks non-planners (1H, Flash, Sonnet, GPT) with static dashed lock state', () => {
  const sb = createDomSandbox({ lang: 'en' });
  const { commits } = attachMockHost(sb.win, sb.triggerBtn);
  const ctrl = sb.win.__agPrismPeriodicPickerFactory.mountPeriodicPicker({ root: sb.win, doc: sb.doc, mode: 'on' });
  ctrl.open(sb.triggerBtn);

  const rootEl = sb.doc.getElementById('ag-prism-periodic-picker-root');
  const orchBtn = rootEl.querySelector('[data-aux-id="orchestrator"]');
  assert.ok(orchBtn);
  orchBtn.click();

  assert.equal(ctrl.getStatus().orchLatched, true);
  assert.equal(rootEl.getAttribute('data-orch-latched'), '1');
  const hCell = rootEl.querySelector('[data-z="1"]');
  assert.equal(hCell.getAttribute('data-orch-locked'), '1');
  assert.equal(hCell.classList.contains('is-orch-locked'), true);
  const flashBtn = rootEl.querySelector('[data-aux-id="flash"]');
  assert.equal(flashBtn.getAttribute('data-orch-locked'), '1');
  assert.equal(flashBtn.classList.contains('is-orch-locked'), true);
  const opusBtn = rootEl.querySelector('[data-aux-id="claude-opus"]');
  assert.equal(opusBtn.getAttribute('data-orch-locked'), '0');

  /* Clicking locked 1H must not switch away from planner */
  const commitsBefore = commits.length;
  hCell.click();
  assert.equal(commits.length, commitsBefore);
  assert.equal(ctrl.getStatus().selectedZ, 6);

  /* Unlatch #0 Orch restores 1H */
  rootEl.querySelector('[data-aux-id="orchestrator"]').click();
  assert.equal(ctrl.getStatus().orchLatched, false);
  assert.equal(hCell.getAttribute('data-orch-locked'), '0');
  assert.equal(hCell.getAttribute('data-available'), '1');
  ctrl.destroy();
});

test('Micro-badge tap toggle, 420ms hold ring, short click native replay, stub consumePendingOpen, input zero-hijack, lock guard & 0-leak destroy', () => {
  const sb = createDomSandbox({ lang: 'en' });
  attachMockHost(sb.win, sb.triggerBtn);

  /* Stub handoff via __agPeriodicPendingOpen */
  sb.win.__agPeriodicPendingOpen = {
    trigger: sb.triggerBtn,
    pointerDownAt: sb.getNow() - 320,
    autoOpen: true,
    releasedEarly: false,
  };
  const ctrl = sb.win.__agPrismPeriodicPickerFactory.mountPeriodicPicker({ root: sb.win, doc: sb.doc, mode: 'on' });
  assert.equal(ctrl.isOpen(), true, 'Must consume pending open from periodic-picker-stub');

  /* Non-modal typing inside composer textarea: f / r / Space / Enter must NOT be intercepted */
  sb.textInput.focus();
  for (const key of ['f', 'r', ' ', 'Enter']) {
    const ev = sb.doc.dispatchDocEvent('keydown', { key, target: sb.textInput });
    assert.equal(ev.defaultPrevented, false, `Key "${key}" in input must not be hijacked`);
    assert.equal(ctrl.isOpen(), true, `Key "${key}" in input must not close non-modal drawer`);
  }

  /* Esc closes cleanly */
  const escEv = sb.doc.dispatchDocEvent('keydown', { key: 'Escape', target: sb.doc.body });
  assert.equal(escEv.defaultPrevented, true);
  assert.equal(ctrl.isOpen(), false);

  /* Left micro-badge click opens and closes instantly */
  const badge = sb.triggerBtn.querySelector('.ag-pp-mini-keycap');
  assert.ok(badge, 'Left micro-badge must be mounted inside model trigger');
  badge.dispatchEvent({ type: 'pointerdown', button: 0, clientX: 110, clientY: 690 });
  assert.equal(ctrl.isOpen(), true, 'Clicking micro-badge must open immediately');
  badge.dispatchEvent({ type: 'pointerdown', button: 0, clientX: 110, clientY: 690 });
  assert.equal(ctrl.isOpen(), false, 'Clicking micro-badge again must close immediately');

  /* Short click on trigger text replays native click to host dropdown */
  let nativeClicks = 0;
  sb.triggerBtn.addEventListener('click', () => { nativeClicks += 1; });
  sb.triggerBtn.dispatchEvent({ type: 'pointerdown', button: 0, clientX: 140, clientY: 690 });
  sb.advance(80);
  sb.triggerBtn.dispatchEvent({ type: 'pointerup', button: 0, clientX: 140, clientY: 690 });
  assert.equal(ctrl.isOpen(), false);
  assert.equal(nativeClicks, 1, 'Short click on trigger text must replay to native dropdown');

  /* Long press 420ms spawns hold ring at 110ms and opens at 420ms */
  sb.triggerBtn.dispatchEvent({ type: 'pointerdown', button: 0, clientX: 140, clientY: 690 });
  sb.advance(140);
  assert.ok(sb.doc.querySelector('.ag-pp-hold-ring'), 'Hold ring must appear after 110ms');
  sb.advance(300);
  assert.equal(ctrl.isOpen(), true, 'Long press 420ms must open 2D picker');
  assert.equal(sb.doc.querySelector('.ag-pp-hold-ring'), null, 'Hold ring must clean up upon open');
  sb.doc.dispatchDocEvent('pointerup', { button: 0, target: sb.triggerBtn });

  /* Round lock guard auto-closes when trigger becomes disabled */
  sb.triggerBtn.setAttribute('disabled', 'true');
  sb.advance(320);
  assert.equal(ctrl.isOpen(), false, 'Locked model trigger must auto-close open picker');
  sb.triggerBtn.removeAttribute('disabled');

  /* Symmetric destroy() leaves 0 DOM, 0 CSS, 0 listeners, 0 timers, 0 observers */
  ctrl.open(sb.triggerBtn);
  assert.equal(ctrl.isOpen(), true);
  ctrl.destroy();
  assert.equal(ctrl.getStatus().status, 'destroyed');
  assert.equal(sb.doc.getElementById('ag-prism-periodic-picker-root'), null);
  assert.equal(sb.doc.getElementById('ag-prism-periodic-picker-css'), null);
  assert.equal(sb.doc.querySelector('.ag-pp-mini-keycap'), null);
  assert.equal(sb.doc.documentElement.hasAttribute('data-ag-prism-periodic-picker'), false);
  assert.equal(sb.docListenerCount.active, 0, 'Must remove all document listeners');
  assert.equal(sb.winListenerCount.active, 0, 'Must remove all window listeners');
  assert.equal(sb.timers.size, 0, 'Must clear all timers');
  assert.equal(sb.intervals.size, 0, 'Must clear all intervals');
  assert.equal(sb.activeObservers.size, 0, 'Must disconnect all observers');
});
