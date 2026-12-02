// 字体排版与 RGB/拾色器精细颜色设置扩展（挂载于 Ch9 设置面板「字体排版」分页，0 innerHTML）
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSettingsTypoExt = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismSettingsTypoExt = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-settings-typo-ext-css';
  const COLOR_SPECS = Object.freeze([
    { key: 'chatTextColor', anchor: 'chatLineHeight', titleKey: 'setChatTextColorTitle', descKey: 'setChatTextColorDesc', fallbackHex: '#E5E7EB', ph: '#E5E7EB / rgb(...)' },
    { key: 'inlineCodeBg', anchor: 'inlineCodeStyle', titleKey: 'setInlineCodeBgTitle', descKey: 'setInlineCodeBgDesc', fallbackHex: '#252B36', ph: 'rgba(102,157,246,0.14)' },
    { key: 'inlineCodeColor', anchor: 'inlineCodeStyle', titleKey: 'setInlineCodeColorTitle', descKey: 'setInlineCodeColorDesc', fallbackHex: '#9EC5FF', ph: '#9EC5FF / rgb(...)' },
    { key: 'codeBlockBg', anchor: 'codeWrap', titleKey: 'setCodeBlockBgTitle', descKey: 'setCodeBlockBgDesc', fallbackHex: '#11141B', ph: '#11141B / rgb(...)' },
    { key: 'codeBlockColor', anchor: 'codeWrap', titleKey: 'setCodeBlockColorTitle', descKey: 'setCodeBlockColorDesc', fallbackHex: '#E4E6EC', ph: '#E4E6EC / rgb(...)' },
    { key: 'sidebarTextColor', anchor: 'sidebarFontSize', titleKey: 'setSidebarTextColorTitle', descKey: 'setSidebarTextColorDesc', fallbackHex: '#D6D8DA', ph: '#D6D8DA / rgb(...)' },
  ]);

  const CSS = [
    '.ag-cs-color-ctrl{display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;}',
    '.ag-cs-color-swatch{width:28px;height:28px;padding:2px;border-radius:6px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.28));background:var(--ag-cs-tonal-2,#13161E);cursor:pointer;flex-shrink:0;}',
    '.ag-cs-color-swatch::-webkit-color-swatch-wrapper{padding:0;}',
    '.ag-cs-color-swatch::-webkit-color-swatch{border:0;border-radius:4px;}',
    '.ag-cs-color-text{width:146px;height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.28));background:var(--ag-cs-tonal-0,rgba(0,0,0,.22));color:var(--foreground,#F2F2F5);font-family:var(--ag-cs-mono-stack,ui-monospace,monospace);font-size:11.5px;outline:0;}',
    '.ag-cs-color-text:focus{border-color:var(--primary,#669DF6);}',
    'html[data-ag-cs-theme="light"] .ag-cs-color-swatch,html[data-ag-cs-theme="light"] .ag-cs-color-text{background:#FFFFFF;color:#0F172A;border-color:rgba(15,23,42,.18);}',
    '.ag-cs-color-reset{height:28px;padding:0 8px;border-radius:6px;border:1px solid var(--ag-cs-border-1,rgba(148,163,184,.26));background:var(--ag-cs-tonal-3,rgba(148,163,184,.12));color:var(--foreground,#F2F2F5);font-size:11px;cursor:pointer;white-space:nowrap;}',
    'html[data-ag-cs-theme="light"] .ag-cs-color-reset{background:#F1F5F9;color:#0F172A;border-color:rgba(15,23,42,.16);}',
    '.ag-cs-color-reset:hover{border-color:var(--primary,#669DF6);}',
  ].join('\n');

  const sa = (el, k, v = '') => el && el.setAttribute && el.setAttribute(k, String(v));
  const qs = (el, s) => (el && el.querySelector ? el.querySelector(s) : null);
  const mk = (doc, tag, cls, txt) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined && txt !== null) el.textContent = String(txt);
    return el;
  };

  function ensureStyle(doc) {
    if (!doc || !doc.head) return;
    let st = doc.getElementById ? doc.getElementById(STYLE_ID) : null;
    if (!st) {
      st = mk(doc, 'style');
      st.id = STYLE_ID;
      st.textContent = CSS;
      doc.head.appendChild(st);
    } else if (st.textContent !== CSS) {
      st.textContent = CSS;
    }
  }

  function applyLivePreview(win, doc, patch) {
    const fc = (win && win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
    if (!fc || typeof fc.applyCustomFonts !== 'function') return;
    let cur = {};
    try { cur = (win || G).__agPrism?.getState?.()?.cfg || {}; } catch {}
    fc.applyCustomFonts(Object.assign({}, cur, patch), doc);
  }

  function readCfgVal(ctx, key) {
    try {
      if (typeof ctx.effVal === 'function') {
        const v = ctx.effVal(key, ctx.lang);
        if (typeof v === 'string') return v;
      }
    } catch {}
    try {
      const cfg = (ctx.win || G).__agPrism?.getState?.()?.cfg;
      if (cfg && typeof cfg[key] === 'string') return cfg[key];
    } catch {}
    return '';
  }

  function ensureColorRow(rootEl, doc, ctx, spec) {
    let row = qs(rootEl, `[data-ag-cs-row="${spec.key}"]`);
    if (row) return row;
    const anchor = qs(rootEl, `[data-ag-cs-row="${spec.anchor}"]`);
    if (!anchor || !anchor.parentElement) return null;

    const ctrl = mk(doc, 'div', 'ag-cs-color-ctrl');
    const picker = mk(doc, 'input', 'ag-cs-color-swatch');
    picker.type = 'color';
    sa(picker, 'type', 'color');
    sa(picker, 'data-ag-cs-color-picker', spec.key);

    const inp = mk(doc, 'input', 'ag-cs-color-text');
    inp.type = 'text';
    inp.maxLength = 48;
    sa(inp, 'type', 'text');
    sa(inp, 'maxlength', '48');
    sa(inp, 'placeholder', spec.ph);
    sa(inp, 'data-ag-cs-color-input', spec.key);

    const resetBtn = mk(doc, 'button', 'ag-cs-color-reset');
    resetBtn.type = 'button';
    sa(resetBtn, 'type', 'button');
    sa(resetBtn, 'data-ag-cs-color-reset', spec.key);

    ctrl.appendChild(picker);
    ctrl.appendChild(inp);
    ctrl.appendChild(resetBtn);

    row = mk(doc, 'div');
    sa(row, 'data-ag-cs-row', spec.key);
    sa(row, 'data-ag-cs-ext-owned', '1');
    const inner = mk(doc, 'div', 'py-2');
    const textCol = mk(doc, 'div', 'flex-1');
    const titleLine = mk(doc, 'div', 'ag-cs-settings-title-line');
    const tSpan = mk(doc, 'span'); sa(tSpan, 'data-k', 't');
    const dSpan = mk(doc, 'span', 'whitespace-pre-wrap'); sa(dSpan, 'data-k', 'd');
    titleLine.appendChild(tSpan); textCol.appendChild(titleLine); textCol.appendChild(dSpan);
    const ctrlWrap = mk(doc, 'div', 'shrink-0');
    ctrlWrap.appendChild(ctrl);
    inner.appendChild(textCol); inner.appendChild(ctrlWrap); row.appendChild(inner);

    const parent = anchor.parentElement;
    if (anchor.nextSibling && typeof parent.insertBefore === 'function') parent.insertBefore(row, anchor.nextSibling);
    else parent.appendChild(row);

    let timer = null;
    const commit = (raw, immediate) => {
      const val = String(raw || '').trim().slice(0, 48);
      const fc = (ctx.win && ctx.win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
      const clean = !val ? '' : (fc && typeof fc.sanitizeColorInput === 'function' ? fc.sanitizeColorInput(val) : val);
      if (val && !clean) return;
      if (clean && fc && typeof fc.colorToHexForPicker === 'function') {
        picker.value = fc.colorToHexForPicker(clean, spec.fallbackHex);
      }
      applyLivePreview(ctx.win, doc, { [spec.key]: clean });
      const persist = () => { ctx.saveSetting?.(spec.key, clean); };
      if (timer) { clearTimeout(timer); timer = null; }
      if (immediate) persist();
      else timer = setTimeout(persist, 160);
    };

    picker.addEventListener('input', () => { inp.value = picker.value; commit(picker.value, false); });
    picker.addEventListener('change', () => { inp.value = picker.value; commit(picker.value, true); });
    inp.addEventListener('input', () => commit(inp.value, false));
    inp.addEventListener('change', () => commit(inp.value, true));
    resetBtn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      if (timer) { clearTimeout(timer); timer = null; }
      inp.value = '';
      picker.value = spec.fallbackHex;
      applyLivePreview(ctx.win, doc, { [spec.key]: '' });
      ctx.saveSetting?.(spec.key, '');
      row.__extResync?.();
    });

    row.__colorUi = { picker, inp, resetBtn };
    return row;
  }

  function sync(rootEl, ctx, extUi, resyncNow) {
    if (!rootEl || !ctx || !ctx.doc) return false;
    const doc = ctx.doc;
    ensureStyle(doc);

    // 同步独立「字体排版」分页按钮与分组标题的 9 语种文案
    const tabBtn = qs(rootEl, '.ag-cs-subtab-btn[data-ag-cs-subtab="typography"]');
    if (tabBtn && extUi?.subTabTypography && tabBtn.textContent !== extUi.subTabTypography) {
      tabBtn.textContent = extUi.subTabTypography;
    }
    const grpTitle = qs(rootEl, '.ag-cs-settings-group[data-ag-cs-group="typography"] .ag-cs-settings-group-title');
    if (grpTitle && extUi?.grpTypography && grpTitle.textContent !== extUi.grpTypography) {
      grpTitle.textContent = extUi.grpTypography;
    }

    const fc = (ctx.win && ctx.win.__agPrismFontCustomizer) || G.__agPrismFontCustomizer;
    const resetLbl = extUi?.btnResetFontDefault || 'Reset';
    for (const spec of COLOR_SPECS) {
      const row = ensureColorRow(rootEl, doc, ctx, spec);
      if (!row) continue;
      row.__extResync = resyncNow;
      const tEl = qs(row, '[data-k="t"]'), dEl = qs(row, '[data-k="d"]');
      if (tEl && extUi?.[spec.titleKey]) tEl.textContent = extUi[spec.titleKey];
      if (dEl && extUi?.[spec.descKey]) dEl.textContent = extUi[spec.descKey];
      const val = readCfgVal(ctx, spec.key);
      const ui = row.__colorUi;
      if (ui) {
        if (doc.activeElement !== ui.inp && ui.inp.value !== val) ui.inp.value = val;
        const hex = fc && typeof fc.colorToHexForPicker === 'function' ? fc.colorToHexForPicker(val, spec.fallbackHex) : spec.fallbackHex;
        if (doc.activeElement !== ui.picker && ui.picker.value !== hex) ui.picker.value = hex;
        if (ui.resetBtn.textContent !== resetLbl) ui.resetBtn.textContent = resetLbl;
      }
    }
    return true;
  }

  function dispose(docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;
    try { doc.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
  }

  return { STYLE_ID, COLOR_SPECS, sync, dispose };
});
