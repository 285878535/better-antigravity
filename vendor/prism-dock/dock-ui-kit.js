// Obsidian Prism Dock — 消费级原语组件库（纯 DOM 构造、无蓝点、安全分段堆叠与柔和复位按钮）
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (root) root.__agPrismDockUiKit = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== root) globalThis.__agPrismDockUiKit = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismDockUiKit = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function (G) {
  'use strict';

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';
  const getDoc = (ctx) => ctx?.doc || ctx?.win?.document || (typeof document !== 'undefined' ? document : null);
  const getStore = (ctx) => ctx?.store || G?.__agPrismDockStore || (typeof window !== 'undefined' ? window.__agPrismDockStore : null) || null;

  function tx(ctx, key, fb) {
    if (ctx && isFn(ctx.t)) {
      try { const res = ctx.t(key, fb); if (typeof res === 'string' && res.trim() && res !== key) return res; } catch {}
    }
    return fb;
  }

  function makeNode(ctx, tag, opts = {}, children = []) {
    const o = isObj(opts) ? opts : {};
    const doc = getDoc(ctx);
    const node = isFn(ctx?.el) ? ctx.el(tag) : (doc && isFn(doc.createElement) ? doc.createElement(tag) : null);
    if (!node) return null;
    const cls = typeof o.class === 'string' ? o.class : (typeof o.className === 'string' ? o.className : '');
    if (cls) node.className = cls;
    if (o.text !== undefined && o.text !== null && o.text !== '') node.textContent = String(o.text);
    if (o.hidden === true) { node.hidden = true; node.setAttribute?.('hidden', ''); }
    else if (o.hidden === false) { node.hidden = false; node.removeAttribute?.('hidden'); }
    if (o.disabled !== undefined) { node.disabled = Boolean(o.disabled); if (o.disabled) node.setAttribute?.('disabled', ''); }
    if (o.title != null) { node.title = String(o.title); node.setAttribute?.('title', String(o.title)); }
    if (o.type !== undefined) { node.type = String(o.type); node.setAttribute?.('type', String(o.type)); }
    if (isObj(o.attrs)) {
      for (const [k, v] of Object.entries(o.attrs)) {
        if (v !== undefined && v !== null && v !== false) node.setAttribute?.(k, v === true ? '' : String(v));
      }
    }
    if (isObj(o.props)) for (const [k, v] of Object.entries(o.props)) if (v !== undefined) node[k] = v;
    if (isObj(o.on)) for (const [ev, fn] of Object.entries(o.on)) if (isFn(fn)) node.addEventListener?.(ev, fn);
    if (Array.isArray(children)) for (const ch of children) if (ch && typeof ch === 'object') node.appendChild(ch);
    return node;
  }

  function normOpts(options) {
    if (!Array.isArray(options)) return [];
    const out = [];
    for (const it of options) {
      if (Array.isArray(it)) out.push({ value: String(it[0] ?? ''), label: String(it[1] ?? it[0] ?? '') });
      else if (isObj(it)) out.push({ value: String(it.value ?? ''), label: String(it.label ?? it.value ?? '') });
    }
    return out;
  }

  function shouldStackSegment(options) {
    const list = normOpts(options);
    if (!list.length) return false;
    if (list.length >= 3) return true;
    let maxW = 0, totalW = 0, totalLen = 0, hasWide = false;
    for (const opt of list) {
      let w = 0;
      const s = opt.label;
      for (let i = 0; i < s.length; i += 1) {
        if (s.charCodeAt(i) > 0x7f) { w += 2; hasWide = true; } else w += 1;
      }
      if (w > maxW) maxW = w;
      totalW += w;
      totalLen += s.length;
    }
    return maxW >= 8 || totalW >= 12 || (hasWide && totalLen >= 6);
  }

  function eqVal(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number') return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6;
    if (typeof a === 'boolean' || typeof b === 'boolean') return Boolean(a) === Boolean(b);
    if (a !== '' && b !== '' && a != null && b != null && (typeof a === 'number' || typeof b === 'number')) {
      const na = Number(a), nb = Number(b);
      if (Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) <= 1e-6;
    }
    return String(a) === String(b);
  }

  function resolveResetState(ctx, opts) {
    const key = opts.key || '', store = getStore(ctx);
    const defVal = opts.defaultValue !== undefined ? opts.defaultValue
      : (opts.defVal !== undefined ? opts.defVal : (store && key ? store.getDefaultValue(key, opts.slotKey) : undefined));
    if (typeof opts.modified === 'boolean') return { defVal, modified: opts.modified };
    if (opts.value !== undefined && defVal !== undefined) return { defVal, modified: !eqVal(opts.value, defVal) };
    const cfg = ctx?.state?.config || ctx?.state?.cfg || null;
    if (key && !key.startsWith('wp.') && isObj(cfg) && cfg[key] !== undefined && defVal !== undefined) {
      return { defVal, modified: !eqVal(cfg[key], defVal) };
    }
    if (store && key) return { defVal, modified: Boolean(store.isModified(key, opts.slotKey)) };
    return { defVal, modified: false };
  }

  function resetButton(ctx, keyOrOpts, defValArg, onResetArg) {
    const opts = isObj(keyOrOpts) ? keyOrOpts : { key: String(keyOrOpts || ''), defaultValue: defValArg, onReset: onResetArg };
    const key = String(opts.key || '');
    const { defVal, modified } = resolveResetState(ctx, opts);
    const label = opts.label || tx(ctx, 'btnResetDefault', '恢复默认');
    const title = opts.title || label;
    const onReset = isFn(opts.onReset) ? opts.onReset : null;
    return makeNode(ctx, 'button', {
      type: 'button',
      class: modified ? 'dock-reset-btn dock-reset-dot reset-dot-btn is-modified' : 'dock-reset-btn dock-reset-dot reset-dot-btn',
      text: '\u21ba',
      hidden: !modified,
      title,
      attrs: { 'aria-label': key ? `${label} ${key}` : label, 'data-reset-key': key || null, 'data-testid': key ? `prism-dock-reset-${key}` : null },
      on: {
        click(ev) {
          ev?.stopPropagation?.();
          if (onReset) { onReset(defVal, key); return; }
          const store = getStore(ctx);
          if (key === 'themeOverride') {
            if (isFn(ctx?.setThemeMode)) { ctx.setThemeMode(defVal); return; }
            if (store && isFn(store.setThemeMode)) { store.setThemeMode(defVal, ctx); return; }
          }
          if (isFn(ctx?.patchConfig) && key && !key.startsWith('wp.')) { ctx.patchConfig({ [key]: defVal }); return; }
          if (store && key) store.setConfigKey(key, defVal, ctx);
        },
      },
    });
  }

  function buildLabelBlock(ctx, opts) {
    const lineKids = [makeNode(ctx, 'span', { class: opts.labelClass || 'ctrl-label', text: opts.title || opts.label || '' })];
    if (opts.reset !== false && (opts.key || opts.resetKey || opts.resetOpts)) {
      const rOpts = isObj(opts.resetOpts) ? opts.resetOpts : {
        key: opts.resetKey || opts.key, defaultValue: opts.defaultValue, value: opts.value,
        modified: opts.modified, slotKey: opts.slotKey, onReset: opts.onReset,
      };
      const btn = resetButton(ctx, rOpts);
      if (btn) lineKids.push(btn);
    }
    const wrapKids = [makeNode(ctx, 'div', { class: opts.labelLineClass || 'ctrl-label-line' }, lineKids)];
    if (opts.desc) wrapKids.push(makeNode(ctx, 'div', { class: opts.descClass || 'ctrl-desc', text: opts.desc }));
    return makeNode(ctx, 'div', { class: opts.labelWrapClass || 'ctrl-label-wrap' }, wrapKids);
  }

  function section(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    const kids = [];
    if (o.title) {
      const hk = [makeNode(ctx, 'h3', { class: o.titleClass || 'group-title', text: o.title })];
      if (o.meta) hk.push(makeNode(ctx, 'span', { class: 'group-meta', text: o.meta }));
      kids.push(makeNode(ctx, 'div', { class: 'group-head' }, hk));
    }
    if (o.notice) kids.push(makeNode(ctx, 'div', { class: 'group-notice', text: o.notice }));
    if (Array.isArray(o.children)) for (const ch of o.children) if (ch && typeof ch === 'object') kids.push(ch);
    return makeNode(ctx, 'section', {
      class: o.className || (o.featured ? 'dock-group prism-card-featured' : 'dock-group'),
      attrs: { 'data-dock-section': o.id || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, kids);
  }

  function toggleRow(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    let checked = Boolean(o.checked);
    const swCls = o.switchClass || 'prism-switch';
    const sw = makeNode(ctx, 'button', {
      type: 'button',
      class: checked ? `${swCls} is-on` : swCls,
      attrs: { role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': o.title || o.label || o.key || '', 'data-testid': o.testId || (o.key ? `prism-dock-${o.key}-switch` : null) },
    });
    sw.addEventListener?.('click', (ev) => {
      ev?.stopPropagation?.();
      const cur = sw.getAttribute?.('aria-checked');
      checked = !(cur === 'true' || (cur !== 'false' && checked));
      sw.setAttribute?.('aria-checked', checked ? 'true' : 'false');
      sw.classList?.toggle?.('is-on', checked);
      if (isFn(o.onChange)) o.onChange(checked, sw);
    });
    return makeNode(ctx, 'div', {
      class: o.rowClass || 'ctrl-row',
      attrs: { 'data-prism-control': o.key || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, [buildLabelBlock(ctx, { ...o, value: checked }), makeNode(ctx, 'div', { class: o.ctrlClass || 'ctrl-action' }, [sw])]);
  }

  function segmentRow(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    const list = normOpts(o.options);
    let current = String(o.value ?? '');
    const stacked = o.stacked !== undefined ? Boolean(o.stacked) : (o.autoStack ? shouldStackSegment(list) : true);
    const baseCls = o.rowClass || 'ctrl-row';
    const rowCls = stacked && !baseCls.split(/\s+/).includes('is-stacked') ? `${baseCls} is-stacked` : baseCls;
    const btnBase = o.btnClass || 'seg-btn', itemRole = o.itemRole || '', btns = [];
    const syncBtns = (val) => {
      current = String(val);
      for (const b of btns) {
        const a = b.getAttribute?.('data-value') === current;
        b.classList?.toggle?.('is-active', a);
        b.setAttribute?.(itemRole === 'radio' ? 'aria-checked' : 'aria-pressed', a ? 'true' : 'false');
        if (a) b.setAttribute?.('data-active', '1'); else b.removeAttribute?.('data-active');
      }
    };
    const seg = makeNode(ctx, 'div', {
      class: o.segClass || 'seg-group',
      attrs: { role: o.role || 'group', 'aria-label': o.title || o.label || o.key || '', 'data-dock-setting': o.settingAttr || null },
    });
    for (const opt of list) {
      const active = opt.value === current;
      const attrs = { 'data-value': opt.value, 'data-testid': o.testIdPrefix ? `${o.testIdPrefix}-${opt.value}` : (o.key ? `prism-dock-${o.key}-${opt.value}` : null) };
      if (itemRole === 'radio') { attrs.role = 'radio'; attrs['aria-checked'] = active ? 'true' : 'false'; }
      else attrs['aria-pressed'] = active ? 'true' : 'false';
      if (active) attrs['data-active'] = '1';
      const btn = makeNode(ctx, 'button', {
        type: 'button', class: active ? `${btnBase} is-active` : btnBase, text: opt.label, attrs,
        on: { click(ev) { ev?.stopPropagation?.(); if (o.skipSame && opt.value === current) return; syncBtns(opt.value); if (isFn(o.onChange)) o.onChange(opt.value, btn); } },
      });
      btns.push(btn); seg.appendChild(btn);
    }
    const ctrlNode = o.ctrlClass ? makeNode(ctx, 'div', { class: o.ctrlClass }, [seg]) : seg;
    return makeNode(ctx, 'div', {
      class: rowCls,
      attrs: { 'data-prism-control': o.key || null, 'data-prism-key': o.prismKey || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, [buildLabelBlock(ctx, { ...o, value: current }), ctrlNode]);
  }

  function sliderRow(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    const fmt = isFn(o.format) ? o.format : (v) => String(v);
    const valEl = makeNode(ctx, 'span', { class: 'prism-slider-val', text: fmt(o.value) });
    const titleWrap = buildLabelBlock(ctx, { ...o, labelWrapClass: 'prism-row-title-wrap', labelLineClass: 'prism-row-title-line', labelClass: 'prism-row-label' });
    const rangeEl = makeNode(ctx, 'input', {
      class: 'prism-range',
      props: { type: 'range', min: String(o.min ?? 0), max: String(o.max ?? 100), step: String(o.step ?? 1), value: String(o.value ?? 0) },
      attrs: { 'aria-label': o.title || o.label || o.key || '', 'data-testid': o.testId || (o.key ? `prism-slider-${o.key}` : null) },
    });
    rangeEl.addEventListener?.('input', () => { const n = Number(rangeEl.value); valEl.textContent = fmt(n); if (isFn(o.onInput)) o.onInput(n, rangeEl); });
    rangeEl.addEventListener?.('change', () => { const n = Number(rangeEl.value); valEl.textContent = fmt(n); if (isFn(o.onCommit)) o.onCommit(n, rangeEl); });
    const row = makeNode(ctx, 'div', {
      class: o.rowClass || 'prism-row prism-slider-row',
      attrs: { 'data-prism-control': o.controlAttr || o.key || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, [makeNode(ctx, 'div', { class: 'prism-slider-head' }, [titleWrap, valEl]), rangeEl]);
    if (o.bindGhost && isFn(ctx?.bindGhostSlider)) ctx.bindGhostSlider(row, rangeEl, (v) => { if (isFn(o.onCommit)) o.onCommit(Number(v), rangeEl); });
    return row;
  }

  function selectRow(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    const list = normOpts(o.options), cur = String(o.value ?? '');
    const sel = makeNode(ctx, 'select', {
      class: o.selectClass || 'prism-select',
      attrs: { 'aria-label': o.title || o.label || o.key || '', 'data-testid': o.testId || (o.key ? `prism-dock-${o.key}-select` : null) },
    }, list.map((it) => makeNode(ctx, 'option', { text: it.label, props: { value: it.value, selected: it.value === cur }, attrs: { value: it.value } })));
    sel.value = cur;
    sel.addEventListener?.('change', (ev) => { const next = ev?.target ? String(ev.target.value) : String(sel.value); if (isFn(o.onChange)) o.onChange(next, sel); });
    const stacked = Boolean(o.stacked);
    const ctrl = stacked ? sel : makeNode(ctx, 'div', { class: o.ctrlClass || 'ctrl-action' }, [sel]);
    return makeNode(ctx, 'div', {
      class: stacked ? `${o.rowClass || 'ctrl-row'} is-stacked` : (o.rowClass || 'ctrl-row'),
      attrs: { 'data-prism-control': o.key || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, [buildLabelBlock(ctx, { ...o, value: cur }), ctrl]);
  }

  function actionRow(ctx, opts = {}) {
    const o = isObj(opts) ? opts : {};
    const btn = makeNode(ctx, 'button', {
      type: 'button', class: o.buttonClass || 'btn-subtle', text: o.buttonLabel || '',
      attrs: { 'data-dock-action': o.action || null, 'data-testid': o.testId || null },
      on: { click: (ev) => { if (isFn(o.onClick)) o.onClick(ev, btn); } },
    });
    return makeNode(ctx, 'div', {
      class: o.rowClass || 'ctrl-row',
      attrs: { 'data-prism-control': o.key || null, ...(isObj(o.attrs) ? o.attrs : null) },
    }, [buildLabelBlock(ctx, { ...o, reset: false }), makeNode(ctx, 'div', { class: o.ctrlClass || 'ctrl-action' }, [btn])]);
  }

  return Object.freeze({ section, toggleRow, segmentRow, sliderRow, selectRow, actionRow, resetButton, shouldStackSegment });
});
