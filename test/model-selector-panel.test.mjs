import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');

function readSliderCss() {
  const source = fs.readFileSync(path.join(ROOT, 'vendor/effort-slider/upstream-client.js'), 'utf8');
  const literal = source.match(/var SLIDER_CSS = ("(?:\\.|[^"\\])*");/);
  assert.ok(literal, 'SLIDER_CSS string literal must remain readable');
  return JSON.parse(literal[1]);
}

test('Issue #257 / beta.4: outer glass shell & inner model panel share unified 368px width without protruding overflow', () => {
  const css = readSliderCss();

  // 1. Outer visible glass overlay shell owns the fixed compact width via min/max clamp (defeats Tailwind v4 @layer utilities !w-max & max-w-80)
  const shellRule = css.match(
    /html \[data-ces-panel-shell='1'\],html \.agy-overlay\[data-ag-cs-model-overlay='1'\]\{([^}]+)\}/
  );
  assert.ok(shellRule, 'outer model overlay shell width rule must exist');
  const shellDecls = shellRule[1];
  assert.match(shellDecls, /(?:^|;)width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(shellDecls, /(?:^|;)min-width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(shellDecls, /(?:^|;)max-width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(shellDecls, /(?:^|;)box-sizing:border-box!important(?:;|$)/);
  assert.match(shellDecls, /(?:^|;)overflow-x:clip!important(?:;|$)/);

  // 2. Standalone panel fallback keeps the same compact 368px clamp when no separate shell exists
  const panelRule = css.match(/\[data-testid='model-selector-panel'\]\.ces-ag-panel-enhanced\{([^}]+)\}/);
  assert.ok(panelRule, 'enhanced model panel rule must exist');
  const panelDecls = panelRule[1];
  assert.match(panelDecls, /(?:^|;)width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(panelDecls, /(?:^|;)min-width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(panelDecls, /(?:^|;)max-width:min\(368px,calc\(100vw - 24px\)\)!important(?:;|$)/);
  assert.match(panelDecls, /(?:^|;)box-sizing:border-box!important(?:;|$)/);
  assert.match(panelDecls, /(?:^|;)overflow-x:hidden!important(?:;|$)/);
  assert.match(panelDecls, /(?:^|;)max-height:26rem!important(?:;|$)/);

  // 3. Nested panel inside outer shell strictly fills 100% of shell content-box (0px protrusion)
  const nestedPanelRule = css.match(
    /html \[data-ces-panel-shell='1'\] \[data-testid='model-selector-panel'\]\.ces-ag-panel-enhanced,html \.agy-overlay\[data-ag-cs-model-overlay='1'\] \[data-testid='model-selector-panel'\]\.ces-ag-panel-enhanced\{([^}]+)\}/
  );
  assert.ok(nestedPanelRule, 'nested model-selector-panel must clamp to 100% of outer shell');
  assert.match(nestedPanelRule[1], /(?:^|;)width:100%!important(?:;|$)/);
  assert.match(nestedPanelRule[1], /(?:^|;)min-width:0!important(?:;|$)/);
  assert.match(nestedPanelRule[1], /(?:^|;)max-width:100%!important(?:;|$)/);

  // Must never revert to the 478px mismatch that protruded past host max-w-80
  assert.equal(css.includes('478px'), false, 'SLIDER_CSS must not hardcode 478px width');

  // 4. Menuitem rows, inner model-name containers & effort row stay clamped within 100% width
  const rowRule = css.match(/\[data-testid='model-selector-panel'\] \[role='menuitem'\]\{([^}]+)\}/);
  assert.ok(rowRule, 'model-selector-panel menuitem clamping rule must exist');
  assert.match(rowRule[1], /(?:^|;)max-width:100%(?:;|$)/);
  assert.match(rowRule[1], /(?:^|;)min-width:0(?:;|$)/);
  assert.match(rowRule[1], /(?:^|;)box-sizing:border-box(?:;|$)/);

  const labelRule = css.match(
    /\[data-testid='model-selector-panel'\] \[role='menuitem'\]>:is\(div,span\):not\(\.shrink-0\):not\(\.rounded-full\):not\(\[data-ces-has-icon='1'\]\),\[data-testid='model-selector-panel'\] \[role='menuitem'\] \[data-testid='model-selector-effort-group'\]\{([^}]+)\}/
  );
  assert.ok(labelRule, 'model-selector-panel menuitem label truncation rule must exist');
  assert.match(labelRule[1], /(?:^|;)min-width:0(?:;|$)/);
  assert.match(labelRule[1], /(?:^|;)overflow:hidden(?:;|$)/);
  assert.match(labelRule[1], /(?:^|;)text-overflow:ellipsis(?:;|$)/);

  const sectionFlexRule = css.match(/(?:^|\})\.ces-ag-section,\.ces-ag-effort-row\{([^}]+)\}/);
  assert.ok(sectionFlexRule, '.ces-ag-section,.ces-ag-effort-row layout rule must exist');
  assert.match(sectionFlexRule[1], /(?:^|;)width:100%(?:;|$)/);
  assert.match(sectionFlexRule[1], /(?:^|;)max-width:100%(?:;|$)/);
  assert.match(sectionFlexRule[1], /(?:^|;)min-width:0(?:;|$)/);

  // Preserve Antigravity 2.38.0 pointer-events, effort title ellipsis, and effort value flex-shrink:0
  const sectionRule = css.match(/(?:^|\})\.ces-ag-section\{([^}]+)\}/);
  assert.ok(sectionRule && /(?:^|;)pointer-events:auto!important(?:;|$)/.test(sectionRule[1]), '.ces-ag-section must keep pointer-events:auto!important');
  const titleRule = css.match(/\.ces-ag-effort-title\{([^}]+)\}/);
  assert.ok(
    titleRule &&
      /(?:^|;)min-width:0(?:;|$)/.test(titleRule[1]) &&
      /(?:^|;)overflow:hidden(?:;|$)/.test(titleRule[1]) &&
      /(?:^|;)text-overflow:ellipsis(?:;|$)/.test(titleRule[1]),
    '.ces-ag-effort-title must keep ellipsis truncation'
  );
  const valueRule = css.match(/\.ces-ag-effort-value\{([^}]+)\}/);
  assert.ok(valueRule && /(?:^|;)flex-shrink:0(?:;|$)/.test(valueRule[1]), '.ces-ag-effort-value must keep flex-shrink:0');

  // CSS hygiene: 0 :has(, 0 [class*=], pure ASCII
  assert.equal(css.includes(':has('), false, 'SLIDER_CSS must contain 0 :has(');
  assert.equal(/\[class[\*\^\$]=/.test(css), false, 'SLIDER_CSS must contain 0 [class*=] triggers');
  assert.equal(/[^\x00-\x7F]/.test(css), false, 'SLIDER_CSS must stay pure ASCII');
});

test('Issue #257 / beta.4 runtime: installAntigravityObserver marks and cleanly unmarks outer .agy-overlay shell', () => {
  globalThis.__agCodexEffortSliderDisableAutoBoot = true;
  const upstream = require(path.join(ROOT, 'vendor/effort-slider/upstream-client.js'));

  const nodes = [];
  function createEl(tag, opts = {}) {
    const attrs = new Map(Object.entries(opts.attrs || {}));
    const classes = new Set(String(opts.className || '').split(/\s+/).filter(Boolean));
    const children = [];
    const styleProps = new Map();
    const style = {
      setProperty: (k, v) => styleProps.set(String(k), String(v)),
      removeProperty: (k) => styleProps.delete(String(k)),
      getPropertyValue: (k) => styleProps.get(String(k)) || '',
    };
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      style,
      children,
      childNodes: children,
      parentNode: null,
      parentElement: null,
      isConnected: true,
      get firstChild() { return children[0] || null; },
      get firstElementChild() { return children.find((c) => c.nodeType === 1) || null; },
      get lastElementChild() { for (let i = children.length - 1; i >= 0; i--) if (children[i].nodeType === 1) return children[i]; return null; },
      get nextSibling() {
        const sibs = el.parentNode?.children || [];
        const idx = sibs.indexOf(el);
        return idx >= 0 ? sibs[idx + 1] || null : null;
      },
      get nextElementSibling() { return el.nextSibling; },
      get className() { return Array.from(classes).join(' '); },
      set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
      classList: {
        add: (...ks) => ks.forEach((k) => classes.add(k)),
        remove: (...ks) => ks.forEach((k) => classes.delete(k)),
        contains: (k) => classes.has(k),
        toggle: (k, force) => (force === undefined ? (classes.has(k) ? classes.delete(k) : classes.add(k)) : force ? classes.add(k) : classes.delete(k)),
      },
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => { attrs.set(k, String(v)); },
      removeAttribute: (k) => { attrs.delete(k); },
      hasAttribute: (k) => attrs.has(k),
      appendChild(ch) {
        if (ch.parentNode) ch.parentNode.removeChild(ch);
        ch.parentNode = ch.parentElement = el;
        children.push(ch);
        return ch;
      },
      insertBefore(ch, ref) {
        if (ch.parentNode) ch.parentNode.removeChild(ch);
        ch.parentNode = ch.parentElement = el;
        const idx = children.indexOf(ref);
        if (idx >= 0) children.splice(idx, 0, ch);
        else children.push(ch);
        return ch;
      },
      removeChild(ch) {
        const idx = children.indexOf(ch);
        if (idx >= 0) children.splice(idx, 1);
        ch.parentNode = ch.parentElement = null;
        return ch;
      },
      contains(other) {
        let cur = other;
        while (cur) { if (cur === el) return true; cur = cur.parentNode; }
        return false;
      },
      matches(sel) {
        return sel.split(',').map((s) => s.trim()).some((part) => {
          if (part === '.agy-overlay') return classes.has('agy-overlay');
          if (part === '.ces-ag-panel-enhanced') return classes.has('ces-ag-panel-enhanced');
          if (part === '.ces-ag-effort-title') return classes.has('ces-ag-effort-title');
          if (part === '[role="menu"]') return attrs.get('role') === 'menu';
          const attrM = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(part);
          if (attrM) return attrM[2] === undefined ? attrs.has(attrM[1]) : attrs.get(attrM[1]) === attrM[2];
          return false;
        });
      },
      closest(sel) {
        let cur = el;
        while (cur) { if (cur.matches && cur.matches(sel)) return cur; cur = cur.parentElement; }
        return null;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const ch of n.children || []) {
            if (ch.nodeType === 1) {
              if (ch.matches(sel)) out.push(ch);
              walk(ch);
            }
          }
        };
        walk(el);
        return out;
      },
      addEventListener() {},
      removeEventListener() {},
      getBoundingClientRect() { return { left: 0, top: 0, width: 356, height: 28, right: 356, bottom: 28 }; },
    };
    nodes.push(el);
    return el;
  }

  const head = createEl('head');
  const body = createEl('body');
  const html = createEl('html');
  html.appendChild(head);
  html.appendChild(body);

  const shell = createEl('div', {
    className: 'agy-overlay surface-glass min-w-64 max-w-80 !w-max',
    attrs: { role: 'menu' },
  });
  const panel = createEl('div', { attrs: { 'data-testid': 'model-selector-panel' } });
  const listWrap = createEl('div');
  panel.appendChild(listWrap);
  shell.appendChild(panel);
  body.appendChild(shell);

  const subMenuOverlay = createEl('div', {
    className: 'agy-overlay surface-glass',
    attrs: { role: 'menu', 'data-testid': 'context-menu-submenu-popup' },
  });
  body.appendChild(subMenuOverlay);

  const opts = [
    { label: 'Gemini 4 Neon (Low)', modelId: 'gemini-4-neon-low', value: 1534 },
    { label: 'Gemini 4 Neon (Medium)', modelId: 'gemini-4-neon-medium', value: 1533 },
    { label: 'Gemini 4 Neon (High)', modelId: 'gemini-4-neon-high', value: 1532 },
    { label: 'Gemini 4 Neon (Extra High)', modelId: 'gemini-4-neon-xhigh', value: 1535 },
  ];
  const effortIndex = new Map([
    ['gemini-4-neon', new Map([['low', opts[0]], ['medium', opts[1]], ['high', opts[2]], ['xhigh', opts[3]]])],
  ]);
  panel.__reactFiber$test = {
    memoizedProps: {
      value: {
        effortIndex,
        modelOptions: opts,
        selectedModel: opts[2],
        setSelectedModel() {},
      },
    },
    return: {
      memoizedProps: {
        open: true,
        modelOptions: opts,
        selectedModel: opts[2],
        setIsOpen() {},
        setSelectedModel() {},
      },
      return: null,
    },
  };

  const doc = {
    documentElement: html,
    head,
    body,
    createElement: (t) => createEl(t),
    createTextNode: (t) => ({ nodeType: 3, nodeValue: String(t), textContent: String(t) }),
    getElementById: (id) => nodes.find((n) => n.getAttribute('id') === id || n.id === id) || null,
    querySelector: (sel) => html.querySelector(sel),
    querySelectorAll: (sel) => html.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {},
  };
  const win = {
    document: doc,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    getComputedStyle: () => ({ backgroundColor: 'rgb(11, 11, 14)' }),
  };

  const observer = upstream.installAntigravityObserver({ document: doc, window: win, MutationObserver: null });
  assert.equal(panel.classList.contains('ces-ag-panel-enhanced'), true, 'panel must get .ces-ag-panel-enhanced');
  assert.equal(shell.getAttribute('data-ces-panel-shell'), '1', 'outer .agy-overlay shell must get data-ces-panel-shell="1"');
  assert.equal(subMenuOverlay.getAttribute('data-ces-panel-shell'), null, 'sibling submenu overlay must never be marked as panel shell');
  assert.equal(body.getAttribute('data-ces-panel-shell'), null, 'body must never be marked as panel shell');

  // Stopping must remove both outer shell marker and inner enhanced class with zero leftovers
  observer.stop();
  assert.equal(shell.getAttribute('data-ces-panel-shell'), null, 'stop() must clear data-ces-panel-shell on outer shell');
  assert.equal(panel.classList.contains('ces-ag-panel-enhanced'), false, 'stop() must clear .ces-ag-panel-enhanced on panel');
});
