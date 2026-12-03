// Antigravity 宿主设置桥接契约与前端安全探针回归测试
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runSnapshotProbe, formatCompatReport } from '../scripts/probe-host-compat.mjs';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..');
const BRIDGE_PATH = path.join(ROOT_DIR, 'src', 'compat', 'host-settings-bridge.cjs');
const bridge = require(BRIDGE_PATH);
const selectorsMod = require(path.join(ROOT_DIR, 'src', 'compat', 'host-selectors.cjs'));

function createMockDoc() {
  const all = [];
  const doc = {
    querySelectorAll(sel) {
      const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
      return all.filter((el) => parts.some((p) => matchSimple(el, p)));
    },
    querySelector(sel) {
      return doc.querySelectorAll(sel)[0] || null;
    },
    createElement(tag) {
      const attrs = new Map();
      const el = {
        tagName: String(tag).toUpperCase(),
        id: '',
        className: '',
        textContent: '',
        hidden: false,
        disabled: false,
        checked: undefined,
        style: {},
        parentElement: null,
        children: [],
        _onClick: null,
        setAttribute(k, v) {
          attrs.set(String(k).toLowerCase(), String(v));
          if (k === 'id') el.id = String(v);
        },
        getAttribute(k) {
          const key = String(k).toLowerCase();
          return attrs.has(key) ? attrs.get(key) : null;
        },
        hasAttribute(k) {
          return attrs.has(String(k).toLowerCase());
        },
        appendChild(child) {
          child.parentElement = el;
          el.children.push(child);
          return child;
        },
        click() {
          if (typeof el._onClick === 'function') el._onClick(el);
        },
      };
      all.push(el);
      return el;
    },
  };

  function matchSimple(el, sel) {
    if (sel.startsWith('#')) return el.id === sel.slice(1);
    let rest = sel;
    const tm = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(rest);
    if (tm) {
      if (el.tagName !== tm[0].toUpperCase()) return false;
      rest = rest.slice(tm[0].length);
    }
    for (const cm of rest.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
      if (!String(el.className || '').split(/\s+/).includes(cm[1])) return false;
    }
    for (const am of rest.matchAll(/\[([^\]=*^$~]+)(?:([*^$~]?=)"([^"]*)"(?:\s+([iI]))?)?\]/g)) {
      const attrName = am[1].toLowerCase();
      if (!el.hasAttribute(attrName)) return false;
      if (am[2]) {
        let actual = String(el.getAttribute(attrName) || '');
        let expected = am[3] || '';
        if (am[4]) {
          actual = actual.toLowerCase();
          expected = expected.toLowerCase();
        }
        if (am[2] === '=' && actual !== expected) return false;
        if (am[2] === '*=' && !actual.includes(expected)) return false;
      }
    }
    return true;
  }

  return doc;
}

test('host-settings-bridge.cjs 满足 <= 320 行、0 :has(、0 innerHTML、0 禁区路径及 UMD/Browser 加载契约', () => {
  const raw = fs.readFileSync(BRIDGE_PATH, 'utf8');
  const lines = raw.split(/\r?\n/).length;
  assert.ok(lines <= 320, `host-settings-bridge.cjs must be <= 320 lines, got ${lines}`);
  assert.ok(Buffer.byteLength(raw, 'utf8') <= 40960, 'must stay <= 40 KB');

  for (const forbidden of [':has(', 'innerHTML', 'outerHTML', 'insertAdjacentHTML', 'state.' + 'vscdb', 'app.' + 'asar']) {
    assert.equal(raw.includes(forbidden), false, `Forbidden pattern found: ${forbidden}`);
  }

  const sandbox = { window: {}, globalThis: null };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(raw, sandbox);
  assert.ok(sandbox.__agPrismHostSettingsBridge, 'UMD wrapper must expose __agPrismHostSettingsBridge in browser global');
  assert.equal(typeof sandbox.__agPrismHostSettingsBridge.detectShowThinking, 'function');
  assert.equal(typeof sandbox.__agPrismHostSettingsBridge.toggleShowThinking, 'function');
  assert.equal(typeof sandbox.__agPrismHostSettingsBridge.openNativeSettings, 'function');

  const spec = bridge.HOST_SETTINGS_BRIDGE_SPEC;
  const expectedLocales = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
  assert.deepEqual([...spec.locales], expectedLocales);
  const nonCjk = new Set(['en', 'ko', 'es', 'fr', 'de', 'tr']);
  const cjkRe = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  for (const group of [spec.showThinking.labelKeywords, spec.openNativeSettings.labelKeywords]) {
    for (const loc of expectedLocales) {
      assert.ok(Array.isArray(group[loc]) && group[loc].length > 0, `Missing keywords for ${loc}`);
      if (nonCjk.has(loc)) {
        for (const kw of group[loc]) assert.equal(cjkRe.test(kw), false, `Non-CJK locale ${loc} has CJK keyword: ${kw}`);
      }
    }
  }
});

test('detectShowThinking 支持主选择器、Radix data-state、9 语语义兜底及缺失降级', () => {
  const emptyDoc = createMockDoc();
  assert.deepEqual(bridge.detectShowThinking(emptyDoc), { found: false, checked: null, fallbackToNative: true });

  const doc = createMockDoc();
  const prismOwn = doc.createElement('div');
  prismOwn.setAttribute('id', 'ag-cs-settings-sec');
  const ignoredBtn = doc.createElement('button');
  ignoredBtn.setAttribute('data-testid', 'show-thinking-toggle');
  ignoredBtn.setAttribute('aria-checked', 'true');
  prismOwn.appendChild(ignoredBtn);

  const hostBtn = doc.createElement('button');
  hostBtn.setAttribute('role', 'switch');
  hostBtn.setAttribute('data-state', 'unchecked');
  hostBtn.setAttribute('aria-label', '开启深度思考');

  const resSemantic = bridge.detectShowThinking(doc);
  assert.equal(resSemantic.found, true);
  assert.equal(resSemantic.checked, false);
  assert.equal(resSemantic.selector, 'semantic:showThinking');
  assert.equal(resSemantic.fallbackToNative, false);

  const primaryToggle = doc.createElement('button');
  primaryToggle.setAttribute('data-testid', 'show-thinking-toggle');
  primaryToggle.setAttribute('aria-checked', 'true');
  const resPrimary = bridge.detectShowThinking(doc);
  assert.equal(resPrimary.found, true);
  assert.equal(resPrimary.checked, true);
  assert.equal(resPrimary.selector, '[data-testid="show-thinking-toggle"]');
  assert.equal(resPrimary.fallbackToNative, false);
});

test('toggleShowThinking 诚实降级（缺失/禁用/点击无效）与成功切换行为验证', () => {
  // 1) 锚点缺失 -> 诚实返回 fallbackToNative: true, reason: 'anchor_missing'
  const missingRes = bridge.toggleShowThinking(createMockDoc(), true);
  assert.deepEqual(missingRes, { ok: false, fallbackToNative: true, reason: 'anchor_missing' });

  // 2) 禁用态 -> fallbackToNative: true
  const disabledDoc = createMockDoc();
  const disabledBtn = disabledDoc.createElement('button');
  disabledBtn.setAttribute('data-testid', 'show-thinking-toggle');
  disabledBtn.setAttribute('aria-checked', 'false');
  disabledBtn.disabled = true;
  const disRes = bridge.toggleShowThinking(disabledDoc, true);
  assert.equal(disRes.ok, false);
  assert.equal(disRes.fallbackToNative, true);
  assert.equal(disRes.reason, 'anchor_disabled');

  // 3) 死控件（点击后状态不变）-> 绝不假成功
  const inertDoc = createMockDoc();
  const inertBtn = inertDoc.createElement('button');
  inertBtn.setAttribute('data-testid', 'show-thinking-toggle');
  inertBtn.setAttribute('aria-checked', 'false');
  const inertRes = bridge.toggleShowThinking(inertDoc, true);
  assert.equal(inertRes.ok, false);
  assert.equal(inertRes.fallbackToNative, true);
  assert.equal(inertRes.reason, 'state_unchanged');

  // 4) 真实可切换控件 -> 成功切换且同态幂等不重复点击
  const liveDoc = createMockDoc();
  let clickCount = 0;
  const sw = liveDoc.createElement('button');
  sw.setAttribute('data-testid', 'show-thinking-toggle');
  sw.setAttribute('aria-checked', 'false');
  sw._onClick = () => {
    clickCount += 1;
    sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
  };

  const r1 = bridge.toggleShowThinking(liveDoc, true);
  assert.deepEqual(r1, { ok: true, checked: true, fallbackToNative: false, selector: '[data-testid="show-thinking-toggle"]' });
  assert.equal(clickCount, 1);

  const rIdem = bridge.toggleShowThinking(liveDoc, true);
  assert.deepEqual(rIdem, { ok: true, checked: true, fallbackToNative: false, selector: '[data-testid="show-thinking-toggle"]' });
  assert.equal(clickCount, 1);

  const r2 = bridge.toggleShowThinking(liveDoc);
  assert.deepEqual(r2, { ok: true, checked: false, fallbackToNative: false, selector: '[data-testid="show-thinking-toggle"]' });
  assert.equal(clickCount, 2);
});

test('openNativeSettings 匹配选择器/图标/9 语关键词触发器及缺失降级', () => {
  assert.deepEqual(bridge.openNativeSettings(createMockDoc()), { ok: false, fallbackToNative: true, reason: 'trigger_missing' });

  // 1) 图标兜底（无 :has(）
  const iconDoc = createMockDoc();
  let opened = 0;
  const iconBtn = iconDoc.createElement('button');
  const svg = iconDoc.createElement('svg');
  svg.className = 'lucide lucide-settings';
  iconBtn.appendChild(svg);
  iconBtn._onClick = () => { opened += 1; };
  const iconRes = bridge.openNativeSettings(iconDoc);
  assert.equal(iconRes.ok, true);
  assert.equal(iconRes.method, 'icon');
  assert.equal(iconRes.fallbackToNative, false);
  assert.equal(opened, 1);

  // 2) 土耳其语语义标签触发器（跳过非精确匹配如 Privacy Settings）
  const trDoc = createMockDoc();
  let trOpened = 0;
  const unrelated = trDoc.createElement('button');
  unrelated.textContent = 'Privacy Settings';
  const trBtn = trDoc.createElement('button');
  trBtn.textContent = 'Ayarları Aç';
  trBtn._onClick = () => { trOpened += 1; };
  const trRes = bridge.openNativeSettings(trDoc);
  assert.equal(trRes.ok, true);
  assert.equal(trRes.method, 'semantic-label');
  assert.equal(trOpened, 1);
});

test('probe-host-compat.mjs 集成 settingsBridge 建议项且不破坏 brokenCritical=0 与 CLI 契约', () => {
  const liveExpr = bridge.buildLiveBridgeProbeExpression();
  assert.doesNotThrow(() => new vm.Script(liveExpr));
  for (const bad of ['.click(', 'innerHTML', ':has(']) {
    assert.equal(liveExpr.includes(bad), false, `Live bridge probe must stay read-only without ${bad}`);
  }

  const replicaPath = path.join(ROOT_DIR, 'workbench', 'replica.html');
  const rep = runSnapshotProbe(replicaPath);
  assert.equal(rep.overallStatus, 'OK');
  assert.equal(rep.counts.brokenCritical, 0);
  assert.equal(rep.results.length, selectorsMod.HOST_SELECTOR_CONTRACTS.length);
  assert.ok(rep.settingsBridge && rep.settingsBridge.advisory === true && rep.settingsBridge.nonGating === true);
  assert.equal(rep.settingsBridge.status, 'PARTIAL');

  const openEntry = rep.settingsBridge.entries.find((e) => e.id === 'openNativeSettings');
  const thinkEntry = rep.settingsBridge.entries.find((e) => e.id === 'showThinking');
  assert.equal(openEntry.found, true);
  assert.equal(openEntry.status, 'READY');
  assert.equal(thinkEntry.found, false);
  assert.equal(thinkEntry.fallbackToNative, true);

  const formatted = formatCompatReport(rep);
  assert.ok(formatted.includes('Settings Bridge (Advisory / Non-gating)'));
  assert.ok(formatted.includes('openNativeSettings'));
  assert.ok(formatted.includes('showThinking'));

  const helpOut = execFileSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'probe-host-compat.mjs'), '--help'], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.ok(helpOut.includes('--snapshot'));

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-bridge-probe-'));
  try {
    const brokenPath = path.join(tmpDir, 'broken.html');
    fs.writeFileSync(brokenPath, '<!doctype html><html><body><div>empty</div></body></html>\n', 'utf8');
    let code = 0;
    let out = '';
    try {
      execFileSync(process.execPath, [path.join(ROOT_DIR, 'scripts', 'probe-host-compat.mjs'), '--snapshot', brokenPath, '--json'], {
        cwd: ROOT_DIR,
        encoding: 'utf8',
        windowsHide: true,
      });
    } catch (err) {
      code = err.status;
      out = String(err.stdout || '');
    }
    assert.equal(code, 2);
    const parsed = JSON.parse(out);
    assert.equal(parsed.overallStatus, 'BROKEN_CRITICAL');
    assert.equal(parsed.settingsBridge.status, 'UNAVAILABLE');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
