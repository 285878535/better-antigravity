import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function withCaretEnv({ padLeft = '6px', padRight = '6px', padTop = '8px', clientWidth, edRect, hostRect } = {}, fn) {
  require(path.join(ROOT_DIR, 'smooth-caret.js'));
  const mod = globalThis.__agPrismSmoothCaret;
  assert.ok(mod && typeof mod.createSmoothCaretController === 'function');

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevGetCs = globalThis.getComputedStyle;
  const prevRaf = globalThis.requestAnimationFrame;

  const hostKids = [];
  const makeEl = (tag) => {
    const attrs = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      nodeName: tag.toUpperCase(),
      nodeType: 1,
      className: '',
      style: {},
      isConnected: true,
      parentNode: null,
      parentElement: null,
      childNodes: [],
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      remove() { this.isConnected = false; },
      appendChild(c) {
        c.parentNode = el;
        c.parentElement = el;
        el.childNodes.push(c);
        return c;
      },
      matches(sel) {
        return String(sel).split(',').map((s) => s.trim()).some((tok) => {
          if (tok === '[contenteditable="false"]') return attrs.get('contenteditable') === 'false';
          if (tok === '[data-lexical-decorator]') return attrs.has('data-lexical-decorator');
          return false;
        });
      },
      closest(sel) {
        for (let c = el; c && c.nodeType === 1; c = c.parentElement || c.parentNode) {
          if (c.matches?.(sel)) return c;
        }
        return null;
      },
      querySelectorAll: () => [],
    };
    return el;
  };
  const makeTxt = (v) => ({ nodeType: 3, nodeValue: v, data: v, parentNode: null, parentElement: null });

  const hRect = hostRect || { left: 100, top: 400, right: 500, bottom: 460, width: 400, height: 60 };
  const eRect = edRect || { left: 100, top: 400, right: 500, bottom: 460, width: 400, height: 60 };

  const host = makeEl('div');
  host.clientLeft = 0;
  host.clientTop = 0;
  host.scrollLeft = 0;
  host.scrollTop = 0;
  host.getBoundingClientRect = () => ({ ...hRect });
  host.appendChild = (ch) => { ch.isConnected = true; ch.parentElement = host; hostKids.push(ch); return ch; };
  host.querySelector = (sel) => (sel.startsWith('.ag-cs-smooth-caret') ? hostKids.find((c) => c.className === 'ag-cs-smooth-caret') || null : null);

  const ed = makeEl('div');
  ed.setAttribute('contenteditable', 'true');
  ed.parentElement = host;
  ed.scrollLeft = 0;
  ed.scrollTop = 0;
  ed.scrollHeight = eRect.height;
  ed.clientHeight = eRect.height;
  if (clientWidth !== undefined) ed.clientWidth = clientWidth;
  ed.getBoundingClientRect = () => ({ ...eRect });
  ed.contains = (n) => { for (let c = n; c; c = c.parentNode) if (c === ed) return true; return false; };

  let selState = { rangeCount: 0, isCollapsed: true };
  const setSel = (container, offset, rects = []) => {
    selState = {
      rangeCount: 1,
      isCollapsed: true,
      focusNode: container,
      focusOffset: offset,
      getRangeAt: () => ({
        collapsed: true,
        startContainer: container,
        startOffset: offset,
        endContainer: container,
        endOffset: offset,
        getClientRects: () => rects,
        getBoundingClientRect: () => (rects.length ? rects[rects.length - 1] : { left: 0, top: 0, height: 0 }),
      }),
    };
  };

  globalThis.window = { devicePixelRatio: 1 };
  globalThis.getComputedStyle = () => ({
    paddingLeft: padLeft,
    paddingRight: padRight,
    paddingTop: padTop,
    fontSize: '14px',
    lineHeight: '22px',
  });
  globalThis.requestAnimationFrame = (cb) => { cb(); return 1; };
  globalThis.document = {
    activeElement: ed,
    createElement: (tag) => makeEl(tag),
    getSelection: () => selState,
    querySelectorAll: (sel) => {
      if (sel.includes('[contenteditable="true"]')) return [ed];
      if (sel === '.ag-cs-smooth-caret') return hostKids;
      return [];
    },
  };

  const ctl = mod.createSmoothCaretController({
    isDestroyed: () => false,
    isEnabled: () => true,
    setAttrIfChanged(el, k, v) { if (el.getAttribute(k) !== v) el.setAttribute(k, v); },
    runGuardedMut: (fn) => fn(),
  });

  try {
    return fn({ ctl, host, ed, makeEl, makeTxt, setSel, clearSel: () => { selState = { rangeCount: 0, isCollapsed: true }; } });
  } finally {
    ctl.teardown();
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
    globalThis.getComputedStyle = prevGetCs;
    globalThis.requestAnimationFrame = prevRaf;
  }
}

test('smooth-caret clamps trailing-space horizontal overflow to visible editor right edge while preserving normal typing, multi-line wrap, and empty editor', () => {
  // 1) Continuous spaces push range.getClientRects().left past edR.right (e.g. 542 > 500) -> clamps to 500 - 6(padR) - 2(caretW) = 492 -> x = 392px
  withCaretEnv({ padLeft: '6px', padRight: '6px', clientWidth: 400 }, ({ ctl, host, ed, makeEl, makeTxt, setSel, clearSel }) => {
    const p = makeEl('p');
    const txt = makeTxt('hello' + ' '.repeat(40));
    p.appendChild(txt);
    ed.appendChild(p);

    // Normal mid-line position within bounds (left=184 -> x=84px) is untouched
    setSel(txt, 10, [{ left: 184, top: 410, height: 18 }]);
    ctl.sync(true, false);
    const caret = host.querySelector('.ag-cs-smooth-caret');
    assert.ok(caret);
    assert.equal(caret.style.transform, 'translate3d(84px, 10px, 0)');

    // Trailing spaces overflow right boundary (left=542 > 500) -> clamped inside [100, 492] -> x = 392px
    setSel(txt, 45, [{ left: 542, top: 410, height: 18 }]);
    ctl.invalidateSelection();
    ctl.sync(true, false);
    assert.equal(caret.style.transform, 'translate3d(392px, 10px, 0)', 'Overflowing spaces must clamp to editor right edge minus paddingRight and caretW');

    // Multi-line wrapped caret on line 2 within normal bounds stays untouched
    setSel(txt, 45, [{ left: 106, top: 432, height: 18 }]);
    ctl.invalidateSelection();
    ctl.sync(true, false);
    assert.equal(caret.style.transform, 'translate3d(6px, 32px, 0)');

    // Empty editor fallback (<p><br></p>) stays at padL=6px, emptyTop=10px
    ed.childNodes = [];
    const emptyP = makeEl('p');
    emptyP.appendChild(makeEl('br'));
    ed.appendChild(emptyP);
    clearSel();
    ctl.invalidateSelection();
    ctl.sync(false, false);
    assert.equal(caret.style.transform, 'translate3d(6px, 10px, 0)');
  });

  // 2) Vertical scrollbar reduces ed.clientWidth (394 < 400) -> clamps before scrollbar & paddingRight (494 - 6 - 2 = 486 -> x = 386px)
  withCaretEnv({ padLeft: '6px', padRight: '6px', clientWidth: 394 }, ({ ctl, host, ed, makeEl, makeTxt, setSel }) => {
    const p = makeEl('p');
    const txt = makeTxt(' '.repeat(60));
    p.appendChild(txt);
    ed.appendChild(p);
    setSel(txt, 60, [{ left: 580, top: 410, height: 18 }]);
    ctl.sync(true, false);
    const caret = host.querySelector('.ag-cs-smooth-caret');
    assert.equal(caret.style.transform, 'translate3d(386px, 10px, 0)');
  });

  // 3) Horizontal scroll + overflow, and left-boundary protection (both left < edR.left and narrow box where padR exceeds width)
  withCaretEnv({ padLeft: '6px', padRight: '12px', edRect: { left: 100, top: 400, right: 110, bottom: 460, width: 10, height: 60 }, hostRect: { left: 100, top: 400, right: 110, bottom: 460, width: 10, height: 60 } }, ({ ctl, host, ed, makeEl, makeTxt, setSel }) => {
    const p = makeEl('p');
    const txt = makeTxt('   ');
    p.appendChild(txt);
    ed.appendChild(p);
    setSel(txt, 3, [{ left: 150, top: 410, height: 18 }]);
    ctl.sync(true, false);
    const caret = host.querySelector('.ag-cs-smooth-caret');
    assert.equal(caret.style.transform, 'translate3d(0px, 10px, 0)', 'Narrow box with large paddingRight must clamp safely to left edge (0px) without inverting bounds');

    setSel(txt, 0, [{ left: 72, top: 410, height: 18 }]);
    ctl.invalidateSelection();
    ctl.sync(false, false);
    assert.equal(caret.style.transform, 'translate3d(0px, 10px, 0)', 'Out-of-bounds left coordinate must clamp to edR.left');
  });
});

test('smooth-caret preserves Issue #210 inline quote chip alignment and clamps only when spaces overflow editor right edge', () => {
  withCaretEnv({ padLeft: '6px', padRight: '6px', clientWidth: 400 }, ({ ctl, host, ed, makeEl, makeTxt, setSel }) => {
    const p = makeEl('p');
    const chip = makeEl('div');
    chip.setAttribute('contenteditable', 'false');
    chip.setAttribute('data-lexical-decorator', 'true');
    chip.getBoundingClientRect = () => ({ left: 106, right: 276, top: 410, bottom: 430, width: 170, height: 20 });
    const zwsp = makeTxt('\u200b');
    p.appendChild(chip);
    p.appendChild(zwsp);
    ed.appendChild(p);

    // #210: ZWSP right after inline quote chip stays aligned to chip.right (276 - 100 = 176px)
    setSel(zwsp, 1, []);
    ctl.sync(false, false);
    const caret = host.querySelector('.ag-cs-smooth-caret');
    assert.equal(caret.style.transform, 'translate3d(176px, 11px, 0)');

    // Typing spaces after the quote chip that overflow past edR.right clamps to 492 -> x = 392px
    const spacesAfterChip = makeTxt(' '.repeat(45));
    p.appendChild(spacesAfterChip);
    setSel(spacesAfterChip, 45, [{ left: 530, top: 411, height: 18 }]);
    ctl.invalidateSelection();
    ctl.sync(true, false);
    assert.equal(caret.style.transform, 'translate3d(392px, 11px, 0)');
  });
});
