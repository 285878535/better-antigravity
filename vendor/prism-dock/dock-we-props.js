// Obsidian Prism Dock -- WE Scene DLC Banner, Properties Editor & Render Loop
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const DLC_ID = 'wallpaper-scene-engine', BAD = new Set(['__proto__', 'constructor', 'prototype']);
  const HEX = /^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, HAN = /[\u3400-\u9fff]/, Q = { skipRefresh: true, silentError: true };
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const A = Array.isArray, N = Number.isFinite, S = String, B = Boolean;
  const obj = (v) => B(v && typeof v === 'object' && !A(v)), fn = (v) => typeof v === 'function', own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const h3 = (h) => (h.length === 3 ? h[0] + h[0] + h[1] + h[1] + h[2] + h[2] : h);
  const tx = (c, k, fb) => { try { const r = c?.t?.(k); if (typeof r === 'string' && r.trim() && r !== k) return r; } catch {} return fb || k; };
  const clr = (n) => { while (n?.firstChild) n.removeChild(n.firstChild); };
  const _st = (f, ms) => G?.setTimeout?.(f, ms), _ct = (t) => { try { G?.clearTimeout?.(t); } catch {} };
  const mk = (c, t, a, ch) => {
    const o = obj(a) ? a : {};
    let n = fn(c?.el) ? c.el(t, o) : null;
    if (!n) {
      n = (c?.doc || document).createElement(t);
      for (const [k, v] of Object.entries(o)) if (v != null) {
        if (k === 'text') n.textContent = S(v);
        else if (k === 'class') n.className = S(v);
        else if (k === 'style') Object.assign(n.style, v);
        else if (k === 'value' || k === 'disabled' || k === 'hidden' || k === 'open') n[k] = k === 'value' ? S(v) : B(v);
        else n.setAttribute(k, S(v));
      }
    }
    if (o.class && n.className !== o.class) n.className = o.class;
    if (A(ch)) for (const x of ch) if (x) n.appendChild(x);
    return n;
  };
  const dv = (c, cl, ch, ex) => mk(c, 'div', ex ? { class: cl, ...ex } : { class: cl }, ch);
  const sp = (c, cl, text) => mk(c, 'span', cl ? { class: cl, text } : { text });
  const bt = (c, cl, text, cb, ex) => { const b = mk(c, 'button', { type: 'button', class: cl, text, ...ex }); if (cb) b.addEventListener('click', cb); return b; };
  const isWin = (c) => { const p = S(c?.state?.platform || c?.platform || (typeof process !== 'undefined' ? process.platform : '') || c?.win?.navigator?.platform || (typeof navigator !== 'undefined' ? navigator.platform : '') || ''); return !p || /^win/i.test(p); };

  const weRgbToHex = (v, fb = '#000000') => {
    if (typeof v !== 'string') return fb;
    const s = v.trim();
    if (HEX.test(s)) return '#' + h3(s.replace(/^#/, '')).toLowerCase();
    const p = s.split(/[\s,]+/).filter(Boolean).map(Number);
    return p.length === 3 && p.every(N) ? '#' + p.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('') : fb;
  };
  const hexToWeRgb = (hx, fb = '0 0 0') => {
    if (typeof hx !== 'string' || !HEX.test(hx.trim())) return fb;
    const h = h3(hx.trim().replace(/^#/, '')), f = (b) => (b <= 0 ? '0' : b >= 255 ? '1' : S(Number((b / 255).toFixed(6))));
    return `${f(parseInt(h.slice(0, 2), 16))} ${f(parseInt(h.slice(2, 4), 16))} ${f(parseInt(h.slice(4, 6), 16))}`;
  };
  const normCol = (v) => (typeof v === 'string' && v.includes(' ') ? v : hexToWeRgb(weRgbToHex(v)));

  function extractSafeText(raw, lang) {
    if (typeof raw !== 'string' || !raw) return { label: '', text: '', isDivider: false };
    let s = raw.slice(0, 8192);
    const isDivider = /<\s*hr\b/i.test(s);
    s = s.replace(/<!--[\s\S]*?-->|<\s*(script|style|svg|iframe)\b[\s\S]*?(?:<\/\s*\1\s*>|$)/gi, '')
      .replace(/<\s*(?:br|hr)\b[^>]*\/?>|<\/\s*(?:p|div|h[1-6]|li)\s*>/gi, '\n')
      .replace(/<[a-zA-Z/!?][^>]*>/g, '').replace(/<[a-zA-Z/!?][^>]*>/g, '').replace(/<[a-zA-Z/!?][\s\S]*$/, '');
    const sg = s.split(/\r?\n/).map((l) => l.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,6}));/gi, (m, x, d, nm) => {
      if (nm) return ENT[nm.toLowerCase()] || m;
      const cp = x ? parseInt(x, 16) : parseInt(d, 10);
      return cp >= 32 && cp <= 0x10ffff && (cp < 0xd800 || cp > 0xdfff) ? (cp === 160 ? ' ' : String.fromCodePoint(cp)) : '';
    }).replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!sg.length) return { label: '', text: '', isDivider };
    const zh = sg.filter((x) => HAN.test(x)).join(' '), en = sg.filter((x) => !HAN.test(x)).join(' ');
    return { label: /^zh/i.test(S(lang || 'zh-CN')) ? (zh || en || sg[0]) : (en || zh || sg[0]), text: sg.join('\n'), isDivider };
  }

  function evalWeCondition(expr, values) {
    if (typeof expr !== 'string' || !expr.trim() || expr.length > 512) return true;
    const ts = [], re = /\s*(===|!==|&&|\|\||==|!=|<=|>=|[()!<>+-]|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\d+(?:\.\d+)?|\.\d+|[A-Za-z_$][\w$-]*|\.)/g;
    let m, ix = 0;
    while ((m = re.exec(expr)) && ts.length < 256) {
      if (m.index !== ix) return true;
      ix = re.lastIndex;
      const v = m[1];
      if (v[0] === '"' || v[0] === "'") ts.push(['l', v.slice(1, -1).replace(/\\(.)/g, '$1')]);
      else if (v !== '.' && /^[0-9.]/.test(v)) ts.push(['l', +v]);
      else if (v === 'true' || v === 'false' || v === 'null') ts.push(['l', v === 'true' ? true : v === 'false' ? false : null]);
      else ts.push([/^[A-Za-z_$]/.test(v) ? 'i' : v === '.' ? 'd' : v === '(' || v === ')' ? 'p' : 'o', v]);
    }
    if (ix !== expr.trimEnd().length || !ts.length) return true;
    const vs = obj(values) ? values : {}, PREC = { '||': 1, '&&': 2, '==': 3, '!=': 3, '===': 3, '!==': 3, '<': 4, '<=': 4, '>': 4, '>=': 4 };
    let p = 0, d = 0;
    const pk = () => ts[p], tk = () => ts[p++];
    const pv = (sg) => {
      if (!sg.length || BAD.has(sg[0]) || !own(vs, sg[0])) return undefined;
      let c = vs[sg[0]];
      if (sg.length === 1) return obj(c) && own(c, 'value') ? c.value : c;
      for (let k = 1; k < sg.length; k++) {
        if (BAD.has(sg[k])) return undefined;
        if (sg[k] === 'value' && k === 1 && !obj(c)) return c;
        if (!obj(c) || !own(c, sg[k])) return undefined;
        c = c[sg[k]];
      }
      return c;
    };
    const atom = () => {
      if (++d > 32) throw 0;
      try {
        const t = pk(); if (!t) throw 0;
        if (t[0] === 'o' && '!-+'.includes(t[1])) { tk(); const v = atom(); return t[1] === '!' ? !v : t[1] === '-' ? -v : +v; }
        if (t[0] === 'l') return tk()[1];
        if (t[1] === '(') { tk(); const v = climb(1); if (tk()?.[1] !== ')') throw 0; return v; }
        if (t[0] === 'i') { const sg = [tk()[1]]; while (pk()?.[0] === 'd') { tk(); const nx = tk(); if (nx?.[0] !== 'i') throw 0; sg.push(nx[1]); } return pv(sg); }
        throw 0;
      } finally { d--; }
    };
    const climb = (minP) => {
      let l = atom();
      while (pk()?.[0] === 'o' && (PREC[pk()[1]] || 0) >= minP) {
        const op = tk()[1], r = climb(PREC[op] + 1);
        l = op === '||' ? B(l || r) : op === '&&' ? B(l && r) : op === '===' ? l === r : op === '!==' ? l !== r
          : op === '==' ? l == r : op === '!=' ? l != r : op === '<' ? +l < +r : op === '<=' ? +l <= +r : op === '>' ? +l > +r : +l >= +r;
      }
      return l;
    };
    try { const r = climb(1); return p === ts.length ? B(r) : true; } catch { return true; }
  }

  const isDisp = (p) => p.isDisplayOnly || p.isDivider || p.type === 'text' || p.type === 'group';
  const normSchema = (raw, defs, lang) => {
    const list = A(raw) ? raw.map((p, i) => [p?.key, p, i]) : (obj(raw) ? (A(raw.properties) ? raw.properties.map((p, i) => [p?.key, p, i]) : Object.entries(raw).map(([k, r], i) => [k, r, i])) : []);
    return list.filter(([k, r]) => typeof k === 'string' && !BAD.has(k) && obj(r)).map(([key, r, i]) => {
      const tr = S(r.type || '').trim().toLowerCase(), type = tr === 'boolean' ? 'bool' : (tr || (A(r.options) ? 'combo' : typeof r.value === 'boolean' ? 'bool' : typeof r.value === 'number' ? 'slider' : 'textinput'));
      const c = r.label !== undefined ? { label: S(r.label), isDivider: B(r.isDivider) } : extractSafeText(S(r.text || ''), lang);
      return {
        i, o: N(+r.order) ? +r.order : Infinity,
        p: {
          ...r, key, type, label: c.label || (c.isDivider || type === 'text' || type === 'group' ? '' : key), isDivider: c.isDivider,
          value: defs && own(defs, key) ? defs[key] : r.value,
          options: A(r.options) ? r.options.filter((o) => obj(o) && 'value' in o).map((o) => ({ value: o.value, label: extractSafeText(S(o.label ?? o.value ?? ''), lang).label || S(o.value ?? '') })) : null,
          condition: typeof r.condition === 'string' ? r.condition.trim() : '', isDisplayOnly: type === 'group' || type === 'text' || type === 'usershortcut',
        },
      };
    }).sort((a, b) => (a.o !== b.o ? a.o - b.o : a.i - b.i)).map((x) => x.p);
  };

  function renderSceneDlcBanner(container, ctx, opts) {
    if (!container || !ctx) return null;
    const o = obj(opts) ? opts : {}, winOk = o.isWindows !== undefined ? B(o.isWindows) : isWin(ctx), acts = dv(ctx, 'dock-btn-row');
    if (winOk) {
      const b = bt(ctx, 'btn-primary', tx(ctx, 'wpSceneDlcInstall', 'Install'), async () => {
        if (b.disabled) return;
        if (!fn(ctx.callDock)) return void ctx.switchTab?.('system', 'about');
        b.disabled = true; b.classList?.add?.('is-loading');
        try {
          const r = await ctx.callDock('dlc-install', { packId: DLC_ID, localBridge: true }), ok = r && r.ok !== false;
          ctx.toast?.(ok ? tx(ctx, 'dock.sys.dlcInstalledToast') : S(r?.error || tx(ctx, 'dock.sys.dlcInstallFail')), ok ? 'ok' : 'err');
          if (ok) { o.onInstalled?.(r); ctx.refresh?.(); }
        } catch (e) { ctx.toast?.(S(e?.message || 'Error'), 'err'); } finally { b.disabled = false; b.classList?.remove?.('is-loading'); }
      }, { 'data-testid': 'prism-wp-scene-dlc-install' });
      acts.appendChild(b);
      if (fn(ctx.switchTab)) acts.appendChild(bt(ctx, 'btn-subtle', tx(ctx, 'sysDlcTitle', 'DLC'), () => ctx.switchTab('system', 'about')));
    }
    if (fn(o.onDismiss)) acts.appendChild(bt(ctx, 'btn-ghost', tx(ctx, 'actClose', 'Close'), () => o.onDismiss()));
    const box = dv(ctx, 'we-dlc-banner', [
      dv(ctx, 'we-dlc-banner-head', [sp(ctx, 'we-dlc-banner-title', `${o.steamItem?.title ? o.steamItem.title + ' · ' : ''}${tx(ctx, 'wpSceneDlcTitle')}`), sp(ctx, 'micro-badge is-warn', tx(ctx, 'wpSceneNeedDlc'))]),
      mk(ctx, 'p', { class: 'ctrl-desc', text: tx(ctx, winOk ? 'wpSceneDlcDesc' : 'wpSceneDlcWinOnly') }),
      acts.firstChild ? acts : null,
    ], { 'data-testid': 'prism-wp-scene-dlc-banner' });
    container.appendChild(box);
    return box;
  }

  function renderWePropsPanel(container, ctx, opts) {
    if (!container || !ctx || !opts?.steamItem) return null;
    const { steamItem, slotKey, callWp } = opts, wid = S(steamItem.id || '');
    const activeSlotMediaType = S(opts.activeSlotMediaType || '');
    const activeLiveScene = obj(opts.activeLiveScene) ? opts.activeLiveScene : null;
    if (!wid || !fn(callWp)) return null;
    try { container.__agWePropsDispose?.(); } catch {}
    let dead = false, saveT = null, pollT = null;
    container.__agWePropsDispose = () => { dead = true; _ct(saveT); _ct(pollT); };

    const wp = (act, ex, o) => callWp(act, { workshopId: wid, ...ex }, o);
    const vis = (el, on) => { if (!el) return; el.hidden = !on; if (el.style) el.style.display = on ? '' : 'none'; };
    const mb = sp(ctx, 'micro-badge is-accent', tx(ctx, 'wpSceneModeLoop'));
    const cb = sp(ctx, 'micro-badge is-muted', '');
    const wh = sp(ctx, 'ctrl-desc we-wgc-hint', tx(ctx, 'wpSceneWgcHint'));
    vis(cb, false);
    const rst = bt(ctx, 'btn-subtle dock-btn-sm', tx(ctx, 'btnResetDefault', 'Reset'), null, { disabled: true, 'data-testid': 'prism-wp-we-reset' });
    const body = dv(ctx, 'we-props-body', [dv(ctx, 'ctrl-desc', null, { text: '...' })]);
    const modeLbl = dv(ctx, 'ctrl-desc we-mode-label', null, { text: '', 'data-testid': 'prism-wp-we-mode-label' });
    const pf = dv(ctx, 'telemetry-bar-fill we-prog-fill', null, { style: { width: '0%' } }), pt = dv(ctx, 'ctrl-desc we-prog-text', null, { text: '' });
    const pb = dv(ctx, 'we-render-prog', [dv(ctx, 'telemetry-bar-track', [pf]), pt], { 'data-testid': 'prism-wp-we-progress' });
    const swLiveBtn = bt(ctx, 'btn-primary we-render-btn', tx(ctx, 'wpSceneSwitchToLive', 'Switch to Live Scene'), null, { 'data-testid': 'prism-wp-we-switch-live' });
    const swBakedBtn = bt(ctx, 'btn-subtle we-render-btn', tx(ctx, 'wpSceneSwitchToBaked', 'Bake to Eco Loop Video'), null, { 'data-testid': 'prism-wp-we-switch-baked' });
    const rb = bt(ctx, 'btn-primary we-render-btn', tx(ctx, 'wpSceneRenderBtn'), null, { 'data-testid': 'prism-wp-we-render-btn' });
    vis(modeLbl, false); vis(pb, false); vis(swLiveBtn, false); vis(swBakedBtn, false);
    const panel = dv(ctx, 'we-props-panel', [
      dv(ctx, 'we-props-head', [dv(ctx, 'we-props-title-wrap', [sp(ctx, 'we-props-title', steamItem.title || `Steam #${wid}`), dv(ctx, 'we-props-badges', [mb, cb]), wh]), rst]),
      body, dv(ctx, 'we-props-foot', [modeLbl, pb, swLiveBtn, swBakedBtn, rb]),
    ], { 'data-testid': 'prism-wp-we-props', 'data-workshop-id': wid });
    container.appendChild(panel);

    const st = { props: [], values: {}, defaults: {}, dirty: {}, conds: [], groups: [], ctrls: new Map(), mode: 'baked-loop', wgcReady: false, cached: false };
    const lang = ctx.lang || ctx.state?.config?.language || 'zh-CN';
    const save = () => {
      _ct(saveT);
      const isLive = st.mode === 'live-wgc';
      saveT = _st(() => {
        if (dead) return;
        const sn = { ...st.values }, dp = { ...st.dirty };
        st.dirty = {};
        void wp('we-scene-props-set', isLive ? { values: sn, properties: sn, liveProps: dp, livePreview: true, delayMs: 100 } : { values: sn, properties: sn }, Q);
      }, isLive ? 100 : 320);
    };
    const syncModeUi = () => {
      const live = st.mode === 'live-wgc';
      panel.setAttribute('data-scene-mode', st.mode);
      panel.setAttribute('data-wgc-ready', st.wgcReady ? '1' : '0');
      if (live) {
        mb.textContent = tx(ctx, 'wpSceneLiveRunning', 'Live scene running');
        mb.className = 'micro-badge is-ok';
        vis(cb, false); vis(wh, false);
        vis(modeLbl, true); modeLbl.textContent = tx(ctx, 'wpSceneModeNowLive', 'Current: Live Scene');
        vis(swBakedBtn, true); vis(swLiveBtn, false); vis(rb, false);
        rb.removeAttribute?.('data-needs-bake');
        return;
      }
      mb.textContent = tx(ctx, 'wpSceneModeLoop');
      mb.className = 'micro-badge is-accent';
      vis(cb, true);
      if (st.cached) {
        cb.textContent = tx(ctx, 'wpSceneCachedBadge', 'Baked · Ready');
        cb.className = 'micro-badge is-ok';
        rb.removeAttribute?.('data-needs-bake');
      } else {
        cb.textContent = tx(ctx, 'wpScenePendingBadge', 'Needs Render');
        cb.className = 'micro-badge is-warn';
        rb.setAttribute?.('data-needs-bake', '1');
      }
      if (st.wgcReady) {
        vis(wh, false);
        vis(modeLbl, true); modeLbl.textContent = tx(ctx, 'wpSceneModeNowBaked', 'Current: Eco HD Loop Video');
        vis(swLiveBtn, true); vis(swBakedBtn, false);
        vis(rb, true); rb.className = 'btn-subtle we-render-btn';
      } else {
        vis(wh, true); vis(modeLbl, false);
        vis(swLiveBtn, false); vis(swBakedBtn, false);
        vis(rb, true); rb.className = 'btn-primary we-render-btn';
      }
    };
    const refC = () => {
      for (const c of st.conds) vis(c.node, evalWeCondition(c.cond, st.values));
      for (const g of st.groups) vis(g.el, (!g.cond || evalWeCondition(g.cond, st.values)) && (!g.rows.length || g.rows.some((r) => !r.hidden)));
    };
    const setV = (k, v) => { st.values[k] = v; st.dirty[k] = v; refC(); save(); };
    const rw = (l, c, sk) => dv(ctx, sk ? 'ctrl-row is-stacked we-prop-row' : 'ctrl-row we-prop-row', l ? [sp(ctx, 'ctrl-label', l), c] : c);

    const row = (p) => {
      if (p.isDivider || p.type === 'text') return dv(ctx, 'we-prop-divider-wrap', [p.isDivider ? mk(ctx, 'hr', { class: 'we-prop-hr' }) : null, p.label ? dv(ctx, 'ctrl-desc we-prop-note', null, { text: p.label }) : null]);
      const cv = own(st.values, p.key) ? st.values[p.key] : p.value, lb = p.label || p.key, t = p.type, ba = { 'aria-label': lb, 'data-we-prop': p.key };
      if (t === 'bool') {
        let on = B(cv);
        const sy = (v) => { on = B(v); sw.setAttribute('aria-checked', S(on)); sw.classList?.toggle?.('is-on', on); };
        const sw = bt(ctx, on ? 'dock-switch is-on' : 'dock-switch', '', () => { sy(!on); setV(p.key, on); }, { role: 'switch', 'aria-checked': S(on), ...ba });
        st.ctrls.set(p.key, sy);
        return rw(lb, sw);
      }
      if (t === 'slider') {
        const mn = N(+p.min) ? +p.min : 0, mx = N(+p.max) ? +p.max : 100, sv = +p.step > 0 ? +p.step : (p.fraction ? 0.01 : 1), pr = N(+p.precision) ? +p.precision : (p.fraction ? 2 : 0);
        const nv = N(+cv) ? +cv : mn, fm = (n) => (pr > 0 ? (+n).toFixed(pr) : S(Math.round(+n))), vl = sp(ctx, 'slider-val', fm(nv));
        const ip = mk(ctx, 'input', { type: 'range', class: 'prism-range', min: S(mn), max: S(mx), step: S(sv), value: S(nv), ...ba });
        ip.addEventListener('input', () => { const n = pr > 0 ? Number((+ip.value).toFixed(pr)) : Math.round(+ip.value); vl.textContent = fm(n); setV(p.key, n); });
        st.ctrls.set(p.key, (v) => { const n = N(+v) ? +v : mn; ip.value = S(n); vl.textContent = fm(n); });
        return rw('', [dv(ctx, 'slider-head', [sp(ctx, 'ctrl-label', lb), vl]), ip], true);
      }
      if (t === 'combo') {
        const ol = A(p.options) ? p.options : [], sel = mk(ctx, 'select', { class: 'prism-select', ...ba });
        let si = 0;
        ol.forEach((o, i) => { sel.appendChild(mk(ctx, 'option', { value: S(i), text: o.label || S(o.value) })); if (o.value === cv || (si === 0 && S(o.value) === S(cv))) si = i; });
        sel.value = S(si);
        sel.addEventListener('change', () => { const pk = ol[+sel.value]; if (pk) setV(p.key, pk.value); });
        st.ctrls.set(p.key, (v) => { let ix = ol.findIndex((o) => o.value === v); if (ix < 0) ix = ol.findIndex((o) => S(o.value) === S(v)); sel.value = S(ix >= 0 ? ix : 0); });
        return rw(lb, sel);
      }
      if (t === 'color') {
        const h0 = weRgbToHex(cv), hl = sp(ctx, 'dock-mono we-color-hex', h0), ip = mk(ctx, 'input', { type: 'color', class: 'we-color-pick', value: h0, ...ba });
        ip.addEventListener('input', () => { const hx = S(ip.value || '#000000').toLowerCase(); hl.textContent = hx; setV(p.key, hexToWeRgb(hx)); });
        st.ctrls.set(p.key, (v) => { const hx = weRgbToHex(v); ip.value = hx; hl.textContent = hx; });
        return rw(lb, dv(ctx, 'ctrl-action', [hl, ip]));
      }
      const ip = mk(ctx, 'input', { type: 'text', class: 'prism-input is-full', value: cv == null ? '' : S(cv), autocomplete: 'off', spellcheck: 'false', ...ba });
      ip.addEventListener('input', () => setV(p.key, S(ip.value || '')));
      st.ctrls.set(p.key, (v) => { ip.value = v == null ? '' : S(v); });
      return rw(lb, ip, true);
    };

    const draw = () => {
      clr(body); st.conds.length = st.groups.length = 0; st.ctrls.clear();
      if (!st.props.length) return void body.appendChild(dv(ctx, 'ctrl-desc', null, { text: tx(ctx, 'wpSceneNoProps') }));
      const fold = st.props.filter((p) => !isDisp(p)).length > 30;
      let cg = null, gi = 0;
      for (const p of st.props) {
        if (p.type === 'group') {
          const isOpen = !fold || gi === 0, gb = dv(ctx, 'we-prop-group-body');
          const dt = mk(ctx, 'details', { class: 'we-prop-group' }, [mk(ctx, 'summary', { class: 'we-prop-group-sum' }, [sp(ctx, '', p.label || p.key), sp(ctx, 'wp-path-fold-chevron', '\u25b8')]), gb]);
          dt.open = isOpen; if (isOpen) dt.setAttribute?.('open', ''); else dt.removeAttribute?.('open');
          gi++; cg = { el: dt, body: gb, cond: p.condition || '', rows: [] }; st.groups.push(cg); body.appendChild(dt); continue;
        }
        const r = row(p); if (!r) continue;
        if (p.condition) st.conds.push({ node: r, cond: p.condition });
        if (cg) { cg.body.appendChild(r); cg.rows.push(r); } else body.appendChild(r);
      }
      refC();
    };

    rst.addEventListener('click', () => {
      for (const p of st.props) { if (isDisp(p)) continue; const d0 = own(st.defaults, p.key) ? st.defaults[p.key] : p.value, nv = p.type === 'color' ? normCol(d0) : d0; st.values[p.key] = st.dirty[p.key] = nv; st.ctrls.get(p.key)?.(nv); }
      refC(); save(); ctx.toast?.(tx(ctx, 'statusSaved'), 'ok');
    });

    const setP = (pct, stg) => { vis(pb, true); const v = Math.max(0, Math.min(100, Math.round(+pct || 0))); if (pf?.style) pf.style.width = `${v}%`; pt.textContent = `${tx(ctx, 'wpSceneRendering')}${stg ? ' · ' + stg : ''} (${v}%)`; };
    const setBusy = (btn, on) => { if (!btn) return; btn.disabled = on; btn.classList?.toggle?.('is-loading', on); };
    const doneBake = (ok, err, btn) => {
      setBusy(btn, false);
      if (ok) {
        st.mode = 'baked-loop'; st.cached = true; syncModeUi();
        setP(100, ''); ctx.toast?.(tx(ctx, 'wpSceneRenderDone'), 'ok'); ctx.refresh?.();
      } else {
        vis(pb, false); ctx.toast?.(S(err || tx(ctx, 'wpSceneRenderFail')), 'err');
      }
    };
    const poll = (jid, btn) => {
      if (dead) return;
      pollT = _st(async () => {
        if (dead) return;
        const r = await wp('we-scene-render-status', { jobId: jid }, Q);
        if (dead) return;
        const s = r?.status || r?.job?.status || '';
        if (r && r.ok !== false && (s === 'completed' || r.done)) doneBake(true, '', btn);
        else if (!r || r.ok === false || s === 'failed' || s === 'cancelled') doneBake(false, r?.error || r?.job?.error, btn);
        else { setP(r.progress ?? r.job?.progress ?? 0, r.stage || r.job?.stage || ''); poll(jid, btn); }
      }, 500);
    };
    const triggerBake = async (btn, action, extra) => {
      if (btn.disabled) return;
      setBusy(btn, true); setP(5, 'opening');
      try {
        const sn = { ...st.values };
        const r = await wp(action, { slot: slotKey || 'dark', values: sn, properties: sn, autoEnable: true, ...extra }, { skipRefresh: true });
        if (dead) return;
        if (!r || r.ok === false) doneBake(false, r?.error, btn);
        else if (r.cached || r.status === 'completed' || r.applied) doneBake(true, '', btn);
        else { setP(r.progress || 10, r.stage || 'opening'); poll(r.jobId || 'latest', btn); }
      } catch (e) { if (!dead) doneBake(false, e?.message, btn); }
    };
    rb.addEventListener('click', () => void triggerBake(rb, 'we-scene-render', {}));
    swBakedBtn.addEventListener('click', () => void triggerBake(swBakedBtn, 'we-scene-switch-mode', { mode: 'baked-loop' }));
    swLiveBtn.addEventListener('click', async () => {
      if (swLiveBtn.disabled) return;
      setBusy(swLiveBtn, true);
      try {
        const r = await wp('we-scene-switch-mode', { mode: 'live-wgc', slot: slotKey || 'dark', autoEnable: true }, { skipRefresh: true });
        if (dead) return;
        if (r && r.ok !== false) {
          st.mode = 'live-wgc'; st.wgcReady = true; vis(pb, false); syncModeUi();
          ctx.toast?.(tx(ctx, 'wpSceneLiveStarted', 'Live scene started'), 'ok');
          ctx.refresh?.();
        } else {
          ctx.toast?.(S(r?.error || tx(ctx, 'wpSceneRenderFail')), 'err');
        }
      } catch (e) { if (!dead) ctx.toast?.(S(e?.message || tx(ctx, 'wpSceneRenderFail')), 'err'); }
      finally { if (!dead) setBusy(swLiveBtn, false); }
    });

    const envP = Promise.resolve(wp('we-scene-env', {}, Q)).catch(() => null);
    void Promise.all([wp('we-scene-props-get', { lang }, Q), envP]).then(([r, envRes]) => {
      if (dead) return;
      if (!r || r.ok === false) { clr(body); return void body.appendChild(dv(ctx, 'ctrl-desc', null, { text: S(r?.error || tx(ctx, 'wpSceneNoProps')) })); }
      const env = obj(envRes) ? envRes : {};
      const slotLiveMatch = activeSlotMediaType === 'live-scene' && (!activeLiveScene?.workshopId || S(activeLiveScene.workshopId) === wid);
      const envLiveMatch = S(env.liveActiveWorkshopId || '') === wid;
      const wgcReady = B(env.wgcBridgeReady || env.wgcAvailable || r.wgcBridgeReady || r.wgcAvailable || slotLiveMatch || envLiveMatch);
      const live = B(slotLiveMatch || envLiveMatch || r.engineMode === 'live-wgc');
      st.wgcReady = wgcReady;
      st.mode = live ? 'live-wgc' : 'baked-loop';
      st.cached = B(r.cached);
      syncModeUi();
      st.defaults = obj(r.defaults) ? { ...r.defaults } : {};
      st.props = normSchema(r.schema || r.properties, st.defaults, lang);
      const rv = obj(r.values) ? r.values : (obj(r.properties) ? r.properties : {});
      st.values = {};
      for (const p of st.props) { if (isDisp(p)) continue; const v = own(rv, p.key) ? rv[p.key] : (own(st.defaults, p.key) ? st.defaults[p.key] : p.value); st.values[p.key] = p.type === 'color' ? normCol(v) : v; }
      rst.disabled = !st.props.length; draw();
    });
    return panel;
  }

  const hasSceneDlc = (r) => B(r && ((A(r.installed) && r.installed.some((p) => p?.id === DLC_ID)) || (A(r.packs) && r.packs.some((p) => p?.id === DLC_ID && p.installed))));
  const syncSceneDlc = (ctx, ui, onChg) => {
    if (!fn(ctx?.callDock)) return;
    void Promise.resolve(ctx.callDock('dlc-state', {})).then((r) => {
      const nx = hasSceneDlc(r), ch = ui.sceneDlcInstalled !== nx || !ui.sceneDlcChecked;
      ui.sceneDlcInstalled = nx; ui.sceneDlcChecked = true; if (nx) ui.sceneBannerItem = null; if (ch && onChg) onChg();
    }).catch(() => {});
  };
  function mountSceneSlot(ctx, sec, o) {
    if (!sec || !ctx) return null;
    const old = sec.querySelector?.('[data-testid="prism-wp-we-slot"]');
    if (old) { try { old.__agWePropsDispose?.(); } catch {} old.parentNode?.removeChild?.(old); }
    const host = dv(ctx, 'we-slot-host', null, { 'data-testid': 'prism-wp-we-slot' });
    if (!o.installed && o.bannerItem) renderSceneDlcBanner(host, ctx, { steamItem: o.bannerItem, onInstalled: o.onInstalled, onDismiss: o.onDismiss });
    else if (o.installed) {
      const sid = o.selectedSceneId || (o.src?.kind === 'steam' ? S(o.src.steamId || '') : '');
      const it = sid && A(o.items) ? o.items.find((x) => S(x?.id) === sid && x?.type === 'scene') : null;
      if (it) renderWePropsPanel(host, ctx, { steamItem: it, slotKey: o.slotKey, callWp: o.callWp, activeSlotMediaType: o.activeSlotMediaType, activeLiveScene: o.activeLiveScene });
    }
    if (host.firstChild) {
      sec.appendChild(host);
      if (o.scroll && fn(host.scrollIntoView)) { try { host.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch {} }
    }
    return host.firstChild ? host : null;
  }

  const api = Object.freeze({ DLC_ID, hasSceneDlc, syncSceneDlc, evalWeCondition, extractSafeText, hexToWeRgb, weRgbToHex, renderSceneDlcBanner, renderWePropsPanel, mountSceneSlot });
  G.__agPrismDockWeProps = api;
  if (typeof window !== 'undefined' && window && window !== G) window.__agPrismDockWeProps = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
