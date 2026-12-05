import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const upstreamLib = require(path.join(ROOT, 'vendor', 'effort-slider', 'upstream-client.js'));

class FakePointerEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.kind = 'pointer';
    this._stopped = false;
    this.defaultPrevented = false;
    Object.assign(this, init);
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this._stopped = true; }
  stopImmediatePropagation() { this._stopped = true; }
}

class FakeMouseEvent extends FakePointerEvent {
  constructor(type, init = {}) {
    super(type, init);
    this.kind = 'mouse';
  }
}

function createDomEnv() {
  const docListeners = new Map();
  const makeNode = (tag, { attrs = {}, text = '', className = '', rect = null } = {}) => {
    const attrMap = new Map(Object.entries(attrs));
    const listeners = new Map();
    const node = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      className,
      children: [],
      parentElement: null,
      parentNode: null,
      isConnected: true,
      _text: text,
      style: {
        setProperty(k, v) { node.style[k] = v; },
        removeProperty(k) { delete node.style[k]; },
      },
      classList: {
        add(c) { if (!node.className.split(/\s+/).includes(c)) node.className = (node.className + ' ' + c).trim(); },
        remove(c) { node.className = node.className.split(/\s+/).filter((x) => x && x !== c).join(' '); },
        toggle(c, on) { const has = node.classList.contains(c); const next = on === undefined ? !has : !!on; if (next) node.classList.add(c); else node.classList.remove(c); return next; },
        contains(c) { return node.className.split(/\s+/).includes(c); },
      },
      get textContent() {
        return node._text + node.children.map((c) => c.textContent).join('');
      },
      set textContent(v) { node._text = String(v); node.children = []; },
      getAttribute(k) { return attrMap.has(k) ? attrMap.get(k) : null; },
      setAttribute(k, v) { attrMap.set(k, String(v)); },
      removeAttribute(k) { attrMap.delete(k); },
      hasAttribute(k) { return attrMap.has(k); },
      getBoundingClientRect() { return rect || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
      appendChild(c) { c.parentElement = node; c.parentNode = node; node.children.push(c); return c; },
      removeChild(c) { node.children = node.children.filter((x) => x !== c); c.parentElement = c.parentNode = null; return c; },
      remove() { if (node.parentNode) node.parentNode.removeChild(node); node.isConnected = false; },
      contains(target) {
        for (let cur = target; cur; cur = cur.parentElement) if (cur === node) return true;
        return false;
      },
      matches(sel) {
        return sel.split(',').some((part) => {
          const s = part.trim();
          if (!s) return false;
          if (s.startsWith('.')) return node.classList.contains(s.slice(1));
          const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(s);
          if (m) return m[2] === undefined ? node.hasAttribute(m[1]) : node.getAttribute(m[1]) === m[2];
          if (/^\[role\^="menuitem"\]$/.test(s)) return String(node.getAttribute('role') || '').startsWith('menuitem');
          if (/^[a-z]+$/i.test(s)) return node.tagName.toLowerCase() === s.toLowerCase();
          return false;
        });
      },
      closest(sel) {
        for (let cur = node; cur; cur = cur.parentElement) if (cur.matches?.(sel)) return cur;
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children) {
            if (c.matches(sel)) out.push(c);
            walk(c);
          }
        };
        walk(node);
        return out;
      },
      querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
      addEventListener(type, fn, cap = false) {
        const key = `${type}|${cap ? 1 : 0}`;
        if (!listeners.has(key)) listeners.set(key, []);
        listeners.get(key).push(fn);
      },
      removeEventListener(type, fn, cap = false) {
        const key = `${type}|${cap ? 1 : 0}`;
        if (listeners.has(key)) listeners.set(key, listeners.get(key).filter((f) => f !== fn));
      },
      dispatchEvent(ev) {
        if (!ev.target) ev.target = node;
        const chain = [];
        for (let cur = node; cur; cur = cur.parentElement) chain.unshift(cur);
        // Document capture
        for (const fn of [...(docListeners.get(`${ev.type}|1`) || [])]) {
          if (ev._stopped) break;
          fn.call(doc, ev);
        }
        // Ancestor capture
        for (const el of chain) {
          if (ev._stopped) break;
          for (const fn of [...(el._listeners.get(`${ev.type}|1`) || [])]) {
            if (ev._stopped) break;
            fn.call(el, ev);
          }
        }
        // Target & bubble
        for (let i = chain.length - 1; i >= 0; i--) {
          if (ev._stopped) break;
          const el = chain[i];
          if (i < chain.length - 1 && !ev.bubbles) break;
          for (const fn of [...(el._listeners.get(`${ev.type}|0`) || [])]) {
            if (ev._stopped) break;
            fn.call(el, ev);
          }
        }
        return !ev.defaultPrevented;
      },
      _listeners: listeners,
    };
    return node;
  };

  const html = makeNode('html');
  const body = makeNode('body');
  html.appendChild(body);
  const doc = {
    documentElement: html,
    body,
    createElement: (tag) => makeNode(tag),
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    getElementById: (id) => html.querySelectorAll('div').find((n) => n.getAttribute('id') === id) || null,
    addEventListener(type, fn, cap = false) {
      const key = `${type}|${cap ? 1 : 0}`;
      if (!docListeners.has(key)) docListeners.set(key, []);
      docListeners.get(key).push(fn);
    },
    removeEventListener(type, fn, cap = false) {
      const key = `${type}|${cap ? 1 : 0}`;
      if (docListeners.has(key)) docListeners.set(key, docListeners.get(key).filter((f) => f !== fn));
    },
    dispatchEvent(ev) {
      for (const fn of [...(docListeners.get(`${ev.type}|1`) || [])]) fn.call(doc, ev);
      for (const fn of [...(docListeners.get(`${ev.type}|0`) || [])]) fn.call(doc, ev);
      return true;
    },
    _docListeners: docListeners,
  };

  class MockMO {
    constructor(cb) { this.cb = cb; }
    observe() {}
    disconnect() {}
  }

  const win = {
    document: doc,
    PointerEvent: FakePointerEvent,
    MouseEvent: FakeMouseEvent,
    MutationObserver: MockMO,
    requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    getComputedStyle: () => ({}),
  };

  return { doc, win, body, makeNode };
}

test('W11-U1: View Usage hover uses 150ms intent delay, stays open inside trigger+popup+bridge, and cleanly closes on exit without sticking over model list', async () => {
  const { doc, win, body, makeNode } = createDomEnv();
  const neonHigh = { label: 'Gemini 4 Neon (High)', modelId: 'gemini-4-neon-high', value: 1532 };
  const neonMed = { label: 'Gemini 4 Neon (Medium)', modelId: 'gemini-4-neon-medium', value: 1533 };
  const selectorCtx = {
    effortIndex: new Map([['gemini-4-neon', new Map([['medium', neonMed], ['high', neonHigh]])]]),
    modelOptions: [neonMed, neonHigh],
    selectedModel: neonHigh,
  };

  const triggerBtn = makeNode('button', { attrs: { 'data-testid': 'model-selector-trigger' }, text: 'Gemini 4 Neon High' });
  body.appendChild(triggerBtn);

  const panel = makeNode('div', {
    attrs: { 'data-testid': 'model-selector-panel', role: 'menu' },
    className: 'agy-overlay',
    rect: { left: 700, top: 760, right: 1050, bottom: 1100, width: 350, height: 340 },
  });
  const modelRow = makeNode('div', {
    attrs: { role: 'menuitem', 'data-testid': 'model-selector-effort-group-row' },
    className: 'agy-overlay-item',
    rect: { left: 710, top: 780, right: 1040, bottom: 816, width: 330, height: 36 },
  });
  modelRow.appendChild(makeNode('span', { attrs: { 'data-testid': 'model-selector-effort-group', 'data-model-base': 'Gemini 4 Neon' }, text: 'Gemini 4 Neon' }));
  panel.appendChild(modelRow);

  const viewUsageRow = makeNode('div', {
    attrs: { role: 'menuitem', 'data-testid': 'model-selector-view-usage', 'aria-haspopup': 'menu', 'aria-controls': 'usage-pop-1' },
    className: 'agy-overlay-item',
    text: 'View Usage',
    rect: { left: 710, top: 1050, right: 1040, bottom: 1086, width: 330, height: 36 },
  });
  panel.appendChild(viewUsageRow);
  body.appendChild(panel);

  // Attach React fiber so upstream-client mounts on panel
  panel.__reactFiber$test = {
    memoizedProps: { value: selectorCtx },
    return: { memoizedProps: { value: { setModelConfigByLabelForConversation() {} } }, return: null },
  };

  const usagePop = makeNode('div', {
    attrs: { id: 'usage-pop-1', role: 'menu', 'data-side': 'top', 'data-nested': '' },
    className: 'agy-overlay',
    text: 'Usage Weekly limit 65% left',
    rect: { left: 742, top: 828, right: 1046, bottom: 1040, width: 304, height: 212 },
  });

  const triggerEvents = [];
  const popEvents = [];
  let popupOpen = false;
  viewUsageRow.addEventListener('pointerenter', () => {
    triggerEvents.push('enter');
    popupOpen = true;
    viewUsageRow.setAttribute('aria-expanded', 'true');
    viewUsageRow.setAttribute('data-popup-open', '');
    if (!usagePop.parentNode) {
      usagePop.isConnected = true;
      body.appendChild(usagePop);
    }
  });
  viewUsageRow.addEventListener('pointerleave', () => {
    triggerEvents.push('leave');
    popupOpen = false;
    viewUsageRow.setAttribute('aria-expanded', 'false');
    viewUsageRow.removeAttribute('data-popup-open');
    if (usagePop.parentNode) usagePop.remove();
  });
  usagePop.addEventListener('pointerleave', () => {
    popEvents.push('leave');
  });

  const agObs = upstreamLib.installAntigravityObserver({ document: doc, window: win, MutationObserver: win.MutationObserver });

  // 1) Fast pass-through (< 150ms) cancels timer and does NOT open usage popup
  viewUsageRow.dispatchEvent(new FakePointerEvent('pointerenter', { clientX: 800, clientY: 1068, pointerId: 1, pointerType: 'mouse' }));
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(popupOpen, false, 'Must hold popup before 150ms hover intent delay');
  viewUsageRow.dispatchEvent(new FakePointerEvent('pointerout', { bubbles: true, clientX: 800, clientY: 800, relatedTarget: modelRow }));
  modelRow.dispatchEvent(new FakePointerEvent('pointerenter', { clientX: 800, clientY: 800 }));
  await new Promise((r) => setTimeout(r, 140));
  assert.equal(popupOpen, false, 'Fast swipe off View Usage before 150ms must cancel popup completely');
  assert.equal(triggerEvents.length, 0);

  // 2) Dwelling >= 150ms opens usage popup in original place
  viewUsageRow.dispatchEvent(new FakePointerEvent('pointerenter', { clientX: 800, clientY: 1068, pointerId: 1, pointerType: 'mouse' }));
  await new Promise((r) => setTimeout(r, 185));
  assert.equal(popupOpen, true, 'Dwelling >= 150ms on View Usage must open popup');
  assert.equal(triggerEvents.includes('enter'), true);

  // 3) Moving across narrow gap bridge (y=1044 between pop bottom 1040 and trigger top 1050) and into popup keeps it open
  doc.dispatchEvent(new FakePointerEvent('pointermove', { clientX: 820, clientY: 1044, target: panel }));
  assert.equal(popupOpen, true, 'Moving across narrow bridge gap between trigger and popup must keep popup open');
  doc.dispatchEvent(new FakePointerEvent('pointermove', { clientX: 860, clientY: 920, target: usagePop }));
  assert.equal(popupOpen, true, 'Hovering inside Usage popup must keep popup open');

  // 4) Moving onto exposed model row above popup (y=795 < 828) immediately dismisses Usage popup without closing model panel
  modelRow.dispatchEvent(new FakePointerEvent('pointermove', { bubbles: true, clientX: 820, clientY: 795 }));
  assert.equal(popupOpen, false, 'Moving onto exposed model row outside trigger+popup must close Usage popup immediately');
  assert.equal(triggerEvents.includes('leave'), true, 'Must dispatch pointerleave to View Usage trigger');
  assert.equal(popEvents.includes('leave'), true, 'Must dispatch pointerleave to Usage popup');
  assert.equal(panel.isConnected, true, 'Parent model dropdown must remain open');

  // 5) Re-open and leave horizontally outside menu -> closes immediately and detaches doc listeners cleanly
  viewUsageRow.dispatchEvent(new FakePointerEvent('pointerenter', { clientX: 800, clientY: 1068, pointerId: 1, pointerType: 'mouse' }));
  await new Promise((r) => setTimeout(r, 185));
  assert.equal(popupOpen, true);
  doc.dispatchEvent(new FakePointerEvent('pointermove', { clientX: 400, clientY: 900, target: body }));
  assert.equal(popupOpen, false, 'Moving pointer outside menu horizontally must dismiss Usage popup');
  assert.equal((doc._docListeners.get('pointermove|1') || []).length, 0, 'Doc pointermove tracker must detach immediately after close');

  agObs.stop();
  assert.equal((doc._docListeners.get('pointermove|1') || []).length, 0, 'Teardown must leave 0 doc pointermove listeners');
});
