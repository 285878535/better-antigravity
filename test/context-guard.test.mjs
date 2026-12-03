import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

const builders = require('../src/channels/builders-ch23-ch24.cjs');
const cgI18n = require('../vendor/context-guard/context-guard-i18n.js');
const cgShield = require('../vendor/context-guard/context-guard-shield.js');
const cgClient = require('../vendor/context-guard/context-guard-client.js');

function createMockCgEnv({ cascadeId = 'cid-guard-1', language = 'en' } = {}) {
  let listenerBalance = 0;

  function makeEl(tagName = 'div') {
    const attrs = new Map();
    const handlers = new Map();
    const children = [];
    let _text = '';
    const el = {
      tagName: tagName.toUpperCase(),
      nodeType: 1,
      id: '',
      className: '',
      children,
      childNodes: children,
      parentNode: null,
      hidden: false,
      disabled: false,
      isConnected: true,
      value: '',
      style: {},
      shadowRoot: null,
      get textContent() { return _text || children.map((c) => c.textContent).join(''); },
      set textContent(v) { _text = String(v ?? ''); },
      setAttribute(k, v) {
        attrs.set(String(k), String(v));
        if (k === 'id') el.id = String(v);
      },
      getAttribute(k) { return attrs.has(String(k)) ? attrs.get(String(k)) : null; },
      hasAttribute(k) { return attrs.has(String(k)); },
      removeAttribute(k) { attrs.delete(String(k)); },
      appendChild(c) {
        if (!c) return c;
        c.parentNode = el;
        c.isConnected = el.isConnected;
        children.push(c);
        return c;
      },
      append(...nodes) { for (const n of nodes) el.appendChild(n); },
      insertBefore(n, ref) {
        n.parentNode = el;
        n.isConnected = el.isConnected;
        const idx = children.indexOf(ref);
        if (idx >= 0) children.splice(idx, 0, n);
        else children.push(n);
        return n;
      },
      remove() {
        if (el.parentNode) {
          const i = el.parentNode.children.indexOf(el);
          if (i >= 0) el.parentNode.children.splice(i, 1);
          el.parentNode = null;
        }
        el.isConnected = false;
      },
      contains(node) { return node === el || children.some((c) => c === node || c.contains?.(node)); },
      matches(sel) {
        return String(sel).split(',').map((s) => s.trim()).filter(Boolean).some((p) => {
          if (p.startsWith('#')) return el.id === p.slice(1);
          if (p.startsWith('.')) return el.className.split(/\s+/).includes(p.slice(1));
          const ma = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(p);
          if (ma) return ma[2] !== undefined ? el.getAttribute(ma[1]) === ma[2] : el.hasAttribute(ma[1]);
          const mp = /^\[([a-zA-Z0-9_-]+)\*="([^"]*)"\]$/.exec(p);
          if (mp) return String(el.getAttribute(mp[1]) || '').includes(mp[2]);
          const ms = /^\[([a-zA-Z0-9_-]+)\^="([^"]*)"\]$/.exec(p);
          if (ms) return String(el.getAttribute(ms[1]) || '').startsWith(ms[2]);
          const mb = /^([a-zA-Z0-9]+)\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(p);
          if (mb) return el.tagName.toLowerCase() === mb[1].toLowerCase() && (mb[3] !== undefined ? el.getAttribute(mb[2]) === mb[3] : el.hasAttribute(mb[2]));
          return el.tagName.toLowerCase() === p.toLowerCase();
        });
      },
      closest(sel) {
        let cur = el;
        while (cur) {
          if (cur.matches?.(sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            if (c.matches?.(sel)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      addEventListener(ev, fn, opts) {
        if (!handlers.has(ev)) handlers.set(ev, []);
        handlers.get(ev).push({ fn, opts });
        listenerBalance += 1;
      },
      removeEventListener(ev, fn) {
        const arr = handlers.get(ev);
        if (!arr) return;
        const i = arr.findIndex((x) => x.fn === fn);
        if (i >= 0) { arr.splice(i, 1); listenerBalance -= 1; }
      },
      dispatchEvent(ev) {
        const evt = typeof ev === 'object' ? ev : { type: String(ev) };
        if (!evt.target) evt.target = el;
        evt.preventDefault = evt.preventDefault || (() => {});
        evt.stopPropagation = evt.stopPropagation || (() => {});
        for (const h of [...(handlers.get(evt.type) || [])]) h.fn(evt);
        return true;
      },
      click() { el.dispatchEvent({ type: 'click', target: el }); },
      focus() {},
      blur() {},
    };
    return el;
  }

  class ViewportProto {
    constructor() { this._scrollTop = 180; this.scrollHeight = 2000; this.clientHeight = 500; }
    get scrollTop() { return this._scrollTop; }
    set scrollTop(v) { this._scrollTop = Math.max(0, Number(v) || 0); }
    scrollTo(_x, y) { this._scrollTop = Number(y) || 0; }
    scroll(_x, y) { this._scrollTop = Number(y) || 0; }
    scrollBy(_x, y) { this._scrollTop += Number(y) || 0; }
  }

  const html = makeEl('html');
  html.setAttribute('data-ag-cs-lang', language);
  const head = makeEl('head');
  const body = makeEl('body');
  html.appendChild(head);
  html.appendChild(body);

  const convView = makeEl('div');
  convView.setAttribute('data-testid', 'conversation-view');
  convView.setAttribute('data-cascade-id', cascadeId);

  const viewport = Object.assign(Object.create(ViewportProto.prototype), makeEl('div'), { _scrollTop: 180, scrollHeight: 2000, clientHeight: 500 });
  viewport.setAttribute('data-testid', 'autoscroll-viewport');
  convView.appendChild(viewport);

  const uBubble = makeEl('div');
  uBubble.setAttribute('data-testid', 'user-message-bubble');
  uBubble.textContent = 'Refactor scheduler with secret sk-abcdefghijklmnopqrstuvwxyz1234 and Bearer token_secret_value_123';
  convView.appendChild(uBubble);

  const aBubble = makeEl('div');
  aBubble.setAttribute('data-testid', 'planner-response-text');
  aBubble.textContent = 'Finished step 1.';
  convView.appendChild(aBubble);

  const inputBox = makeEl('div');
  inputBox.setAttribute('data-testid', 'agent-input-box');
  const editor = makeEl('textarea');
  editor.setAttribute('data-testid', 'composer-editor-input');
  inputBox.appendChild(editor);
  convView.appendChild(inputBox);
  body.appendChild(convView);

  // Pulse bar + Shadow DOM #context-card
  const pulseHost = makeEl('div');
  pulseHost.setAttribute('id', 'ag-prism-pulse-bar');
  const shadow = makeEl('shadow-root');
  const ctxCard = makeEl('div');
  ctxCard.setAttribute('id', 'context-card');
  const ctxNote = makeEl('div');
  ctxNote.setAttribute('id', 'context-note');
  ctxCard.appendChild(ctxNote);
  shadow.appendChild(ctxCard);
  shadow.getElementById = (id) => shadow.querySelector(`#${id}`);
  pulseHost.shadowRoot = shadow;
  body.appendChild(pulseHost);

  const ssMap = new Map();
  const ss = {
    getItem: (k) => (ssMap.has(k) ? ssMap.get(k) : null),
    setItem: (k, v) => ssMap.set(k, String(v)),
    removeItem: (k) => ssMap.delete(k),
  };

  const doc = {
    documentElement: html,
    head,
    body,
    title: 'Antigravity',
    createElement: (t) => makeEl(t),
    querySelector: (s) => html.querySelector(s),
    querySelectorAll: (s) => html.querySelectorAll(s),
    getElementById: (id) => html.querySelector(`#${id}`),
    addEventListener: (ev, fn, o) => html.addEventListener(ev, fn, o),
    removeEventListener: (ev, fn, o) => html.removeEventListener(ev, fn, o),
    dispatchEvent: (ev) => html.dispatchEvent(ev),
  };

  const domBusSubs = new Set();
  const win = {
    document: doc,
    location: { protocol: 'https:', href: 'https://127.0.0.1/?project=p1', search: '?project=p1' },
    navigator: { language },
    sessionStorage: ss,
    top: null,
    self: null,
    Event: class MockEvent { constructor(type) { this.type = type; } },
    __agPrismDomBus: {
      subscribe(_name, cb) { domBusSubs.add(cb); return () => domBusSubs.delete(cb); },
    },
    get domBusCount() { return domBusSubs.size; },
    get listenerBalance() { return listenerBalance; },
  };
  win.top = win;
  win.self = win;
  return { win, doc, editor, convView, viewport, shadow, ctxCard, body, makeEl, sessionStorage: ss };
}

test('Ch24 builder defaults off to 0B, mounts as Ch24 with compactThreshold, and cleans up cleanly', () => {
  assert.equal(builders.buildContextGuardChannel({}), '');
  assert.equal(builders.buildContextGuardChannel({ contextGuard: 'off' }), '');

  const code = builders.buildContextGuardChannel({ contextGuard: 'on', compactThreshold: '85', language: 'en' }, { noCache: true });
  assert.ok(code.length > 1000);
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(code), false);
  assert.equal(/:has\(/.test(code), false);

  const clientSrc = fs.readFileSync(path.join(ROOT, 'vendor/context-guard/context-guard-client.js'), 'utf8');
  assert.equal(/new\s+(?:win\.)?MutationObserver\b/.test(clientSrc), false);

  const { win, doc, sessionStorage, ctxCard } = createMockCgEnv();
  const ctx = vm.createContext({
    globalThis: null, window: win, document: doc, sessionStorage,
    setTimeout, clearTimeout, setInterval, clearInterval, URL, Map, Set, Promise, Object, Array, JSON, Error, Date, Number, String, Boolean, RegExp, Math,
  });
  ctx.globalThis = ctx;
  ctx.window = win;
  win.globalThis = ctx;

  const res = vm.runInContext(code, ctx);
  assert.equal(res.ok, true);
  assert.equal(res.status, 'mounted');
  assert.ok(ctx.__agPrismContextGuard);
  assert.equal(ctx.__agPrismContextGuard.getDebugState().threshold, '85');
  assert.ok(ctxCard.querySelector('[data-testid="ag-prism-context-guard-sec"]'));
  assert.equal(win.domBusCount, 1);

  const rmRes = vm.runInContext(builders.CONTEXT_GUARD_REMOVE_EXPRESSION, ctx);
  assert.equal(rmRes.ok, true);
  assert.equal(ctx.__agPrismContextGuard, undefined);
  assert.equal(ctx.__agPrismContextGuardShield, undefined);
  assert.equal(ctx.__agPrismContextGuardFactory, undefined);
  assert.equal(ctx.__agPrismContextGuardI18n, undefined);
  assert.equal(ctxCard.querySelector('[data-testid="ag-prism-context-guard-sec"]'), null);
  assert.equal(win.domBusCount, 0);
});

test('Ch24 Grill-Me Round 2 countdown floating banner supports Cancel, Snooze 2m, Compact Now, and auto-trigger', async () => {
  let pct = 0.84;
  let compactCalls = 0;
  let now = 10000;
  const { win, doc } = createMockCgEnv();

  const ctrl = cgClient.createContextGuardController({
    win, doc, enabled: true, compactThreshold: '80', lang: 'en',
    now: () => now,
    countdownMs: 60,
    scrollSettleMs: 0,
    snoozeMs: 120000,
    getContextSnapshot: async ({ cascadeId }) => ({ cascadeId, usedFraction: pct, compactedCount: 0, streaming: false, draft: '', pendingApproval: false }),
    onSubmitCompact: () => { compactCalls += 1; },
  });

  // 1. Triggers countdown banner instead of jumping straight into /compact
  await ctrl.evaluateNow();
  const banner = doc.querySelector('[data-testid="ag-prism-context-guard-countdown"]');
  assert.ok(banner);
  assert.equal(compactCalls, 0);
  assert.equal(ctrl.getDebugState().countdownActive, true);

  // 2. Snooze button cancels current countdown & prevents re-trigger until snoozeMs expires
  banner.querySelector('[data-ag-pcg-act="snooze-countdown"]').click();
  assert.equal(doc.querySelector('[data-testid="ag-prism-context-guard-countdown"]'), null);
  assert.equal(compactCalls, 0);

  await ctrl.evaluateNow();
  assert.equal(doc.querySelector('[data-testid="ag-prism-context-guard-countdown"]'), null);

  // Advance clock past snooze duration -> countdown reappears -> Cancel permanently suppresses this session
  now += 125000;
  await ctrl.evaluateNow();
  const banner2 = doc.querySelector('[data-testid="ag-prism-context-guard-countdown"]');
  assert.ok(banner2);
  banner2.querySelector('[data-ag-pcg-act="cancel-countdown"]').click();
  assert.equal(ctrl.getDebugState().countdownActive, false);
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().countdownActive, false);

  // Switch threshold via Shadow DOM card pill -> clears cancel state -> Compact Now fires immediately
  doc.querySelector('#ag-prism-pulse-bar').shadowRoot.querySelector('button[data-ag-pcg-th="75"]').click();
  await ctrl.evaluateNow();
  const banner3 = doc.querySelector('[data-testid="ag-prism-context-guard-countdown"]');
  assert.ok(banner3);
  banner3.querySelector('[data-ag-pcg-act="compact-now"]').click();
  assert.equal(compactCalls, 1);

  // New session + natural countdown expiry triggers /compact automatically
  const { win: w2, doc: d2 } = createMockCgEnv({ cascadeId: 'cid-auto-2' });
  let autoCount = 0;
  const ctrl2 = cgClient.createContextGuardController({
    win: w2, doc: d2, enabled: true, compactThreshold: '80', lang: 'en',
    countdownMs: 35, scrollSettleMs: 0,
    getContextSnapshot: async ({ cascadeId }) => ({ cascadeId, usedFraction: 0.88, compactedCount: 0, streaming: false, draft: '', pendingApproval: false }),
    onSubmitCompact: () => { autoCount += 1; },
  });
  await ctrl2.evaluateNow();
  assert.equal(autoCount, 0);
  await new Promise((r) => setTimeout(r, 75));
  assert.equal(autoCount, 1);

  ctrl.destroy();
  ctrl2.destroy();
});

test('Ch24 3 absolute safety guards (unsent draft, pending approval, streaming) block and abort countdown mid-flight', async () => {
  const { win, doc, editor, convView, makeEl } = createMockCgEnv();
  const snapState = { usedFraction: 0.9, compactedCount: 0 };
  let compactCalls = 0;

  const ctrl = cgClient.createContextGuardController({
    win, doc, enabled: true, compactThreshold: '80',
    countdownMs: 70, scrollSettleMs: 0,
    getContextSnapshot: async ({ cascadeId }) => ({ cascadeId, ...snapState }),
    onSubmitCompact: () => { compactCalls += 1; },
  });

  // Guard 1: Unsent draft blocks start
  editor.value = 'unsent user prompt';
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().blockedReason, 'draft-present');
  assert.equal(ctrl.getDebugState().countdownActive, false);
  editor.value = '';

  // Guard 2: Pending tool approval card in DOM blocks start (and ignores disabled/readonly cards)
  const roCard = makeEl('div');
  roCard.setAttribute('data-testid', 'ask-question-entry-readonly');
  const disBtn = makeEl('button');
  disBtn.setAttribute('aria-disabled', 'true');
  disBtn.setAttribute('data-testid', 'run-command-button');
  roCard.appendChild(disBtn);
  convView.appendChild(roCard);
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().countdownActive, true);
  ctrl.cancelCountdown();
  doc.querySelector('#ag-prism-pulse-bar').shadowRoot.querySelector('button[data-ag-pcg-th="80"]').click();

  const liveApproval = makeEl('div');
  liveApproval.setAttribute('data-testid', 'run-command-confirm-button');
  convView.appendChild(liveApproval);
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().blockedReason, 'pending-approval');
  assert.equal(ctrl.getDebugState().countdownActive, false);
  liveApproval.remove();

  // Guard 3: Agent streaming blocks start
  const cancelBtn = makeEl('button');
  cancelBtn.setAttribute('data-testid', 'cancel-button');
  convView.appendChild(cancelBtn);
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().blockedReason, 'streaming');
  assert.equal(ctrl.getDebugState().countdownActive, false);
  cancelBtn.remove();

  // Mid-countdown abort: start safely, then user starts typing draft -> countdown MUST abort before firing!
  await ctrl.evaluateNow();
  assert.equal(ctrl.getDebugState().countdownActive, true);
  editor.value = 'started typing mid-countdown';
  await new Promise((r) => setTimeout(r, 110));
  assert.equal(compactCalls, 0);
  assert.equal(ctrl.getDebugState().countdownActive, false);
  assert.equal(ctrl.getDebugState().blockedReason, 'draft-present');

  // Guard 4: Lexical delayed option poll aborts & rolls back /compact if approval appears before click
  const { win: wLex, doc: dLex, convView: cvLex, makeEl: mkLex } = createMockCgEnv({ cascadeId: 'cid-lex-abort' });
  const lexBox = dLex.querySelector('[data-testid="agent-input-box"]');
  const oldEd = dLex.querySelector('[data-testid="composer-editor-input"]');
  oldEd.remove();
  const lexEd = mkLex('div');
  lexEd.setAttribute('data-lexical-editor', 'true');
  lexEd.setAttribute('contenteditable', 'true');
  lexBox.appendChild(lexEd);
  let lexSendClicks = 0;
  const sendBtn = mkLex('button');
  sendBtn.setAttribute('data-testid', 'input-send-button');
  sendBtn.click = () => { lexSendClicks += 1; };
  lexBox.appendChild(sendBtn);

  const ctrlLex = cgClient.createContextGuardController({
    win: wLex, doc: dLex, enabled: true, compactThreshold: '80',
    countdownMs: 0, scrollSettleMs: 0, slashPollMs: 15, slashSubmitDelayMs: 25,
    getContextSnapshot: async ({ cascadeId }) => ({ cascadeId, usedFraction: 0.9, compactedCount: 0 }),
  });
  await ctrlLex.evaluateNow();
  // Inject pending approval while Lexical slash poll is waiting -> must abort, rollback /compact, never click Send!
  const apprLate = mkLex('div');
  apprLate.setAttribute('data-testid', 'command-approval-card');
  cvLex.appendChild(apprLate);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(lexSendClicks, 0);
  assert.equal(lexEd.textContent, '');

  ctrlLex.destroy();
  ctrl.destroy();
});

test('Ch24 Scroll Pin Shield leaves 0 own-property residue & /clear builds redacted brief', () => {
  const { win, doc, viewport, editor } = createMockCgEnv();
  const hadOwnBefore = Object.prototype.hasOwnProperty.call(viewport, 'scrollTop');

  let activeShield = null;
  const shield = cgShield.engageScrollShield({
    doc, nowFn: () => Date.now(), shieldMs: 500, maxMs: 2000,
    getStartCid: () => 'cid-guard-1', detectCascadeId: () => 'cid-guard-1',
    isStreaming: () => false, isDestroyed: () => false,
    onUserScrollAt: () => {}, getActiveShield: () => activeShield, setActiveShield: (h) => { activeShield = h; },
    findConvView: () => doc.querySelector('[data-testid="conversation-view"]'),
  });
  assert.equal(shield.active, true);
  // Programmatic scrollTo/setter is blocked during shield
  viewport.scrollTop = 9999;
  viewport.scrollTo(0, 9999);
  assert.equal(viewport.scrollTop, 180);

  shield.release();
  assert.equal(shield.active, false);
  assert.equal(Object.prototype.hasOwnProperty.call(viewport, 'scrollTop'), hadOwnBefore);
  assert.equal(Object.prototype.hasOwnProperty.call(Object.prototype, 'scrollTop'), false);

  // Host-replaced scrollTo mid-shield is NOT clobbered on release
  const sh2 = cgShield.engageScrollShield({
    doc, nowFn: () => Date.now(), shieldMs: 500, maxMs: 2000,
    getStartCid: () => 'cid-guard-1', detectCascadeId: () => 'cid-guard-1',
    isStreaming: () => false, isDestroyed: () => false,
    onUserScrollAt: () => {}, getActiveShield: () => activeShield, setActiveShield: (h) => { activeShield = h; },
    findConvView: () => doc.querySelector('[data-testid="conversation-view"]'),
  });
  const hostScrollTo = () => 'host-owned';
  Object.defineProperty(viewport, 'scrollTo', { configurable: true, writable: true, value: hostScrollTo });
  sh2.release();
  assert.equal(viewport.scrollTo, hostScrollTo);
  delete viewport.scrollTo;

  // /clear command parsing, secret redaction before truncation, & keyboard Enter dispatch (0 ReferenceError)
  assert.deepEqual(cgShield.parseClearCommand('/clear'), { mode: 'keep', focus: '' });
  assert.deepEqual(cgShield.parseClearCommand('/clear blank'), { mode: 'blank', focus: '' });
  assert.deepEqual(cgShield.parseClearCommand('/clear focus on tests'), { mode: 'keep', focus: 'focus on tests' });
  const redCmd = cgShield.parseClearCommand(`/clear check api_key=my_secret_value_123 and https://alice:pass123@example.com/?token=tok_abc`);
  assert.equal(redCmd.focus.includes('my_secret_value_123'), false);
  assert.equal(redCmd.focus.includes('pass123'), false);
  assert.equal(redCmd.focus.includes('tok_abc'), false);

  let navPayload = null;
  const ctrl = cgClient.createContextGuardController({
    win, doc, enabled: true, lang: 'en',
    onNavigateNewConversation: (p) => { navPayload = p; },
  });
  editor.value = '/clear finish Ch24';
  doc.dispatchEvent({ type: 'keydown', key: 'Enter', target: editor });
  assert.equal(editor.value, '');
  assert.ok(navPayload?.prompt.includes('[Clean Restart]'));
  assert.equal(navPayload.prompt.includes('sk-abcdefghijklmnopqrstuvwxyz1234'), false);
  assert.equal(navPayload.prompt.includes('token_secret_value_123'), false);
  assert.match(navPayload.prompt, /\[REDACTED_TOKEN\]/);
  assert.match(navPayload.prompt, /Bearer \[REDACTED\]/);
  editor.value = '';
  ctrl.destroy();
});

test('Ch24 9 locales complete, non-CJK zero Han chars, yue mapped cleanly, files obey <=800 lines / 40KB / LF', () => {
  const expectedIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual([...new Set(Object.values(cgI18n.LOCALE_MAP))].sort((a, b) => a - b), expectedIndices);
  for (const tag of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']) {
    const idx = cgI18n.resolveLocaleIdx(tag);
    assert.ok(idx >= 0 && idx < 9, `Unresolved locale ${tag}`);
  }
  assert.equal(cgI18n.resolveLocaleIdx('yue-HK'), 0);
  for (const [key, vals] of Object.entries(cgI18n.COPY)) {
    assert.equal(vals.length, 9, `COPY.${key} missing locales`);
    for (const i of [2, 5, 6, 7, 8]) {
      assert.equal(/[\u4e00-\u9fff]/.test(vals[i]), false, `Han char leaked in COPY.${key}[${i}]`);
    }
  }

  for (const rel of [
    'vendor/context-guard/context-guard-i18n.js',
    'vendor/context-guard/context-guard-shield.js',
    'vendor/context-guard/context-guard-client.js',
  ]) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    const txt = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${rel} exceeds 40KB (${buf.length})`);
    assert.ok(txt.split('\n').length <= 800, `${rel} exceeds 800 lines`);
    assert.equal(txt.includes('\r'), false, `${rel} contains CRLF`);
    assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel} has BOM`);
  }
});
