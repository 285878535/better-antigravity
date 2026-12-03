// Channel 19 native xterm.js terminal font synchronizer (PR #209 absorbed cleanly into Ch19)
// Syncs terminal fonts solely via xterm.options.fontFamily (never emits .xterm font-family CSS)
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismTerminalFontSync = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismTerminalFontSync = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const MAX_CUSTOM_LEN = 160;
  const MAX_FAMILY_ITEMS = 8;
  const MAX_FAMILY_NAME_LEN = 64;
  const XTERM_DEFAULT_FONT = 'monospace';

  const DEFAULT_UI_FALLBACK =
    "'Google Sans Flex', 'Google Sans', 'Google Sans Text', 'Inter', 'Segoe UI Variable', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const DEFAULT_CODE_FALLBACK =
    "'Cascadia Code', 'JetBrains Mono', 'SF Mono', SFMono-Regular, Menlo, Monaco, Consolas, ui-monospace, monospace";

  const TERMINAL_FONT_PRESETS = Object.freeze({
    default: '',
    jetbrains: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', Consolas, ui-monospace, monospace",
    cascadia: "'Cascadia Code', 'Cascadia Mono', 'Fira Code', Consolas, ui-monospace, monospace",
    sfmono: "'SF Mono', SFMono-Regular, Menlo, Monaco, Consolas, ui-monospace, monospace",
    'nerd-mono':
      "'Symbols Nerd Font Mono', 'JetBrainsMono Nerd Font Mono', 'CaskaydiaCove Nerd Font Mono', 'Cascadia Code', Consolas, ui-monospace, monospace",
  });

  const DANGEROUS_TOKEN_RE =
    /[;{}()\\<>`$\r\n\0\x01-\x1f\x7f]|url\s*\(|expression\s*\(|@import|@charset|@font-face|@media|@layer|javascript:|data:/i;
  const SAFE_FAMILY_NAME_RE = /^[\p{L}\p{N} ._-]+$/u;
  const RESERVED_CSS_KEYWORDS = new Set([
    'inherit',
    'initial',
    'unset',
    'revert',
    'revert-layer',
    'default',
    'none',
    'auto',
  ]);

  const xtermOriginals = new WeakMap();
  const xtermApplied = new WeakMap();
  const xtermNudging = new WeakSet();
  const xtermTracked = new Set();
  const xtermPendingRafs = new Set();
  let xtermDesiredFont = '';
  let xtermGeneration = 0;
  let xtermUnsub = null;
  let xtermFallbackMo = null;
  let xtermSyncTimer = 0;
  let xtermObservedDoc = null;
  let xtermFontsReadyHooked = false;

  function sanitizeFontFamilyList(raw) {
    if (typeof raw !== 'string') return { families: [], hadRejected: false };
    const clipped = raw.slice(0, MAX_CUSTOM_LEN);
    if (!clipped.trim()) return { families: [], hadRejected: false };

    const segments = clipped.split(',');
    const families = [];
    const seen = new Set();
    let hadRejected = false;

    for (let i = 0; i < segments.length; i++) {
      const trimmedRaw = segments[i].trim();
      if (!trimmedRaw) continue;

      if (DANGEROUS_TOKEN_RE.test(trimmedRaw)) {
        hadRejected = true;
        continue;
      }

      let unwrapped = trimmedRaw;
      while (
        unwrapped.length >= 2 &&
        ((unwrapped[0] === '"' && unwrapped[unwrapped.length - 1] === '"') ||
          (unwrapped[0] === "'" && unwrapped[unwrapped.length - 1] === "'"))
      ) {
        unwrapped = unwrapped.slice(1, -1).trim();
      }
      if (/['"]/.test(unwrapped)) {
        hadRejected = true;
        continue;
      }

      const collapsed = unwrapped.replace(/\s+/g, ' ').trim();
      if (!collapsed || collapsed.length > MAX_FAMILY_NAME_LEN || !SAFE_FAMILY_NAME_RE.test(collapsed)) {
        hadRejected = true;
        continue;
      }
      const lower = collapsed.toLowerCase();
      if (RESERVED_CSS_KEYWORDS.has(lower)) {
        hadRejected = true;
        continue;
      }
      if (seen.has(lower)) continue;
      seen.add(lower);
      families.push(collapsed);
      if (families.length >= MAX_FAMILY_ITEMS) break;
    }

    return { families, hadRejected };
  }

  function sanitizeFontFamilyInput(raw, kind = 'code') {
    const { families } = sanitizeFontFamilyList(raw);
    if (families.length === 0) return '';
    const quoted = families.map((name) => JSON.stringify(name)).join(', ');
    if (kind === 'none') return quoted;
    const fallback = kind === 'ui' || kind === 'chat' ? DEFAULT_UI_FALLBACK : DEFAULT_CODE_FALLBACK;
    return `${quoted}, ${fallback}`;
  }

  function resolveTerminalFontStack(cfg) {
    const conf = cfg && typeof cfg === 'object' ? cfg : {};
    const mode = typeof conf.terminalFont === 'string' ? conf.terminalFont.trim() : 'default';
    if (!mode || mode === 'default') return '';
    if (mode === 'custom') return sanitizeFontFamilyInput(conf.terminalFontCustom, 'code');
    return Object.prototype.hasOwnProperty.call(TERMINAL_FONT_PRESETS, mode) ? TERMINAL_FONT_PRESETS[mode] : '';
  }

  // Only emits the negative letter-spacing glyph stacking fix (never sets font-family on .xterm / .xterm-rows)
  function buildTerminalGlyphStackCss(active) {
    if (!active) return '';
    return 'html[data-ag-cs-style] .xterm-rows span:is([style*="letter-spacing:-"],[style*="letter-spacing: -"]){position:relative;z-index:1}';
  }

  function isXtermInstance(obj, xtermEl) {
    if (!obj || typeof obj !== 'object') return false;
    const opts = obj.options;
    if (!opts || typeof opts !== 'object') return false;
    if (typeof obj.resize !== 'function' || typeof obj.refresh !== 'function') return false;
    const el = obj.element;
    if (!el || typeof el !== 'object') return false;
    if (xtermEl && el !== xtermEl) return false;
    return true;
  }

  function getReactFiber(node) {
    if (!node || typeof node !== 'object') return null;
    try {
      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
          return node[k] || null;
        }
      }
    } catch {}
    return null;
  }

  function findXtermFromFiber(startFiber, xtermEl) {
    let fiber = startFiber;
    for (let depth = 0; fiber && depth < 10; depth++, fiber = fiber.return) {
      if (isXtermInstance(fiber.stateNode, xtermEl)) return fiber.stateNode;
      let hook = fiber.memoizedState;
      for (let step = 0; hook && step < 32; step++, hook = hook.next) {
        const val = hook.memoizedState;
        if (isXtermInstance(val, xtermEl)) return val;
        if (val && typeof val === 'object' && isXtermInstance(val.current, xtermEl)) {
          return val.current;
        }
      }
    }
    return null;
  }

  function findXtermInstances(doc) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    let xtermEls;
    try {
      xtermEls = doc.querySelectorAll('.xterm');
    } catch {
      return [];
    }
    if (!xtermEls || !xtermEls.length) return [];
    const found = new Set();
    for (let i = 0; i < xtermEls.length; i++) {
      const xtermEl = xtermEls[i];
      let cur = xtermEl;
      let matched = null;
      for (let up = 0; cur && up < 5 && !matched; up++, cur = cur.parentElement) {
        const fiber = getReactFiber(cur);
        if (fiber) matched = findXtermFromFiber(fiber, xtermEl);
      }
      if (matched) found.add(matched);
    }
    return Array.from(found);
  }

  function cancelAllPendingNudges(win) {
    const cxl =
      (win && typeof win.cancelAnimationFrame === 'function' && win.cancelAnimationFrame.bind(win)) ||
      (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
    for (const entry of xtermPendingRafs) {
      if (cxl && entry.id !== null) {
        try { cxl(entry.id); } catch {}
      }
      if (entry.host) {
        try {
          if (entry.host.style && entry.host.style.width === 'calc(100% - 1px)') {
            entry.host.style.width = entry.prevWidth;
          }
        } catch {}
        xtermNudging.delete(entry.host);
      }
    }
    xtermPendingRafs.clear();
  }

  function nudgeTerminalResize(term, win) {
    const host = term && term.element && term.element.parentElement;
    if (!host || !host.style || xtermNudging.has(host)) return;
    const raf =
      (win && typeof win.requestAnimationFrame === 'function' && win.requestAnimationFrame.bind(win)) ||
      (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    if (!raf) return;
    xtermNudging.add(host);
    const prevWidth = host.style.width || '';
    const gen = xtermGeneration;
    const entry = { id: null, host, prevWidth };
    xtermPendingRafs.add(entry);
    entry.id = raf(() => {
      if (gen !== xtermGeneration) {
        xtermPendingRafs.delete(entry);
        xtermNudging.delete(host);
        return;
      }
      try {
        host.style.width = 'calc(100% - 1px)';
      } catch {
        xtermPendingRafs.delete(entry);
        xtermNudging.delete(host);
        return;
      }
      entry.id = raf(() => {
        xtermPendingRafs.delete(entry);
        try {
          if (host.style.width === 'calc(100% - 1px)') {
            host.style.width = prevWidth;
          }
        } catch {}
        xtermNudging.delete(host);
      });
    });
  }

  function applyFontToTerminal(term, targetFont, win) {
    if (!term || !term.options) return false;
    if (targetFont) {
      if (!xtermOriginals.has(term)) {
        xtermOriginals.set(
          term,
          typeof term.options.fontFamily === 'string' && term.options.fontFamily
            ? term.options.fontFamily
            : XTERM_DEFAULT_FONT
        );
      }
      xtermTracked.add(term);
      if (term.options.fontFamily === targetFont && xtermApplied.get(term) === targetFont) {
        return false;
      }
      try {
        term.options.fontFamily = targetFont;
        xtermApplied.set(term, targetFont);
        nudgeTerminalResize(term, win);
        return true;
      } catch {
        return false;
      }
    }
    if (!xtermOriginals.has(term)) {
      xtermTracked.delete(term);
      return false;
    }
    const orig = xtermOriginals.get(term) || XTERM_DEFAULT_FONT;
    const lastSet = xtermApplied.get(term);
    try {
      const changedByUs = !lastSet || term.options.fontFamily === lastSet;
      if (changedByUs && term.options.fontFamily !== orig) {
        term.options.fontFamily = orig;
        nudgeTerminalResize(term, win);
      }
      xtermOriginals.delete(term);
      xtermApplied.delete(term);
      xtermTracked.delete(term);
      return changedByUs;
    } catch {
      return false;
    }
  }

  function stopXtermWatcher() {
    if (xtermSyncTimer) {
      try {
        clearTimeout(xtermSyncTimer);
      } catch {}
      xtermSyncTimer = 0;
    }
    if (typeof xtermUnsub === 'function') {
      try {
        xtermUnsub();
      } catch {}
      xtermUnsub = null;
    }
    if (xtermFallbackMo) {
      try {
        xtermFallbackMo.disconnect();
      } catch {}
      xtermFallbackMo = null;
    }
    xtermObservedDoc = null;
  }

  function hasAddedXtermNode(records) {
    if (!records || !records.length) return false;
    for (let i = 0; i < records.length; i++) {
      const added = records[i] && records[i].addedNodes;
      if (!added || !added.length) continue;
      for (let j = 0; j < added.length; j++) {
        const n = added[j];
        if (!n || n.nodeType !== 1) continue;
        try {
          if (
            n.classList?.contains?.('xterm') ||
            n.getAttribute?.('data-testid') === 'terminal-active' ||
            (typeof n.querySelector === 'function' && n.querySelector('.xterm'))
          ) {
            return true;
          }
        } catch {}
      }
    }
    return false;
  }

  function scheduleXtermSync(doc) {
    if (xtermSyncTimer || !xtermDesiredFont) return;
    xtermSyncTimer = setTimeout(() => {
      xtermSyncTimer = 0;
      if (!xtermDesiredFont) return;
      syncTerminalFonts(doc, xtermDesiredFont);
    }, 60);
  }

  function ensureXtermWatcher(doc) {
    if (!doc || !xtermDesiredFont) return;
    if (xtermObservedDoc === doc && (xtermUnsub || xtermFallbackMo)) return;
    stopXtermWatcher();
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : G);
    const onMut = (records) => {
      if (xtermDesiredFont && hasAddedXtermNode(records)) {
        scheduleXtermSync(doc);
      }
    };
    const bus = (win && win.__agPrismDomBus) || (G && G.__agPrismDomBus);
    if (bus && typeof bus.subscribe === 'function') {
      try {
        xtermUnsub = bus.subscribe('custom-assets-xterm', onMut, {
          priority: 'low',
          throttleMs: 80,
          doc,
        });
        xtermObservedDoc = doc;
        return;
      } catch {}
    }
    const MO =
      (win && win.MutationObserver) || (typeof MutationObserver === 'function' ? MutationObserver : null);
    const rootNode = doc.body || doc.documentElement;
    if (MO && rootNode && typeof rootNode === 'object') {
      try {
        const mo = new MO(onMut);
        mo.observe(rootNode, { childList: true, subtree: true });
        xtermFallbackMo = mo;
        xtermObservedDoc = doc;
      } catch {}
    }
  }

  function syncTerminalFonts(doc, targetFont) {
    if (!doc) return 0;
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : G);
    const terms = findXtermInstances(doc);
    let updated = 0;
    const seen = new Set();
    for (let i = 0; i < terms.length; i++) {
      seen.add(terms[i]);
      if (applyFontToTerminal(terms[i], targetFont, win)) updated++;
    }
    if (!targetFont && xtermTracked.size > 0) {
      for (const t of Array.from(xtermTracked)) {
        if (seen.has(t)) continue;
        if (applyFontToTerminal(t, '', win)) updated++;
      }
    }
    if (
      targetFont &&
      !xtermFontsReadyHooked &&
      doc.fonts &&
      doc.fonts.status !== 'loaded' &&
      typeof doc.fonts.ready?.then === 'function'
    ) {
      xtermFontsReadyHooked = true;
      const expected = targetFont;
      const gen = xtermGeneration;
      doc.fonts.ready
        .then(() => {
          xtermFontsReadyHooked = false;
          if (gen !== xtermGeneration || xtermDesiredFont !== expected) return;
          const liveTerms = findXtermInstances(doc);
          for (let i = 0; i < liveTerms.length; i++) {
            const t = liveTerms[i];
            if (t && t.options && t.options.fontFamily === expected) {
              try {
                t.options.fontFamily = XTERM_DEFAULT_FONT;
                t.options.fontFamily = expected;
                nudgeTerminalResize(t, win);
              } catch {}
            }
          }
        })
        .catch(() => {
          xtermFontsReadyHooked = false;
        });
    }
    return updated;
  }

  function sync(cfg, docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    const targetFont = resolveTerminalFontStack(cfg);
    if (targetFont !== xtermDesiredFont) xtermGeneration += 1;
    xtermDesiredFont = targetFont;
    if (!doc) {
      if (!targetFont) stopXtermWatcher();
      return { ok: false, active: Boolean(targetFont), font: targetFont, updated: 0 };
    }
    if (targetFont) {
      ensureXtermWatcher(doc);
      const updated = syncTerminalFonts(doc, targetFont);
      return { ok: true, active: true, font: targetFont, updated };
    }
    stopXtermWatcher();
    const updated = syncTerminalFonts(doc, '');
    return { ok: true, active: false, font: '', updated };
  }

  function dispose(docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    const win = doc?.defaultView || (typeof window !== 'undefined' ? window : G);
    xtermGeneration += 1;
    xtermDesiredFont = '';
    xtermFontsReadyHooked = false;
    stopXtermWatcher();
    if (doc) syncTerminalFonts(doc, '');
    cancelAllPendingNudges(win);
  }

  return {
    MAX_CUSTOM_LEN,
    MAX_FAMILY_ITEMS,
    DEFAULT_CODE_FALLBACK,
    TERMINAL_FONT_PRESETS,
    sanitizeFontFamilyList,
    sanitizeFontFamilyInput,
    resolveTerminalFontStack,
    buildTerminalGlyphStackCss,
    isXtermInstance,
    findXtermInstances,
    applyFontToTerminal,
    nudgeTerminalResize,
    syncTerminalFonts,
    ensureXtermWatcher,
    stopXtermWatcher,
    sync,
    dispose,
  };
});
