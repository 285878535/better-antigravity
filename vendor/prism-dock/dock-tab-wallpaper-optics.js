// Obsidian Prism Dock — Wallpaper Optics Subtab Module (Dynamic Dark/Light Slot, In-Place Reset & Live Preview)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';

  function tx(ctx, key, fb) {
    if (isFn(ctx?.t)) try { const r = ctx.t(key, fb); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    return fb || key;
  }

  const clampNum = (v, lo, hi, fb) => { const n = Number(v); return !Number.isFinite(n) ? fb : n < lo ? lo : n > hi ? hi : n; };
  function eqVal(a, b) {
    if (a === b) return true;
    if (typeof a === 'boolean' || typeof b === 'boolean') return Boolean(a) === Boolean(b);
    if (a !== '' && b !== '' && a != null && b != null) {
      const na = Number(a), nb = Number(b);
      if (Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) <= 1e-6;
    }
    return String(a) === String(b);
  }

  const pickG = (ctx, ck, gk) => ctx?.[ck] || G[gk] || (typeof window !== 'undefined' ? window[gk] : null) || null;
  const getUiKit = (ctx) => pickG(ctx, 'uiKit', '__agPrismDockUiKit');
  const getStore = (ctx) => pickG(ctx, 'store', '__agPrismDockStore');
  const getWpRuntime = (ctx) => ctx?.win?.__agPrismWallpaper || pickG(null, '', '__agPrismWallpaper');
  const showErr = (ctx, err) => {
    if (isFn(ctx?.showHumanError)) return ctx.showHumanError(err);
    const br = pickG(ctx, 'bridges', '__agPrismDockBridges');
    if (isFn(br?.showHumanError)) return br.showHumanError(err, { ctx });
    const he = isFn(br?.formatClientHumanError) ? br.formatClientHumanError(ctx, err) : null;
    ctx?.toast?.(he?.what || tx(ctx, 'er.gen.w'), 'err');
    return null;
  };

  function makeNode(ctx, tag, opts = {}, ch = []) {
    const d = ctx?.doc || ctx?.win?.document || (typeof document !== 'undefined' ? document : null);
    const n = isFn(ctx?.el) ? ctx.el(tag) : d?.createElement?.(tag) || null;
    if (!n) return null;
    if (opts.class) n.className = opts.class;
    if (opts.text != null && opts.text !== '') n.textContent = String(opts.text);
    if (isObj(opts.attrs)) for (const [k, v] of Object.entries(opts.attrs)) if (v != null && v !== false) n.setAttribute?.(k, v === true ? '' : String(v));
    if (Array.isArray(ch)) for (const c of ch) if (c && typeof c === 'object') n.appendChild(c);
    return n;
  }
  function syncResetBtn(r, cur, def) {
    const b = r?.querySelector?.('[data-reset-key]'); if (!b) return;
    const m = !eqVal(cur, def); b.hidden = !m; m ? b.removeAttribute?.('hidden') : b.setAttribute?.('hidden', ''); b.classList?.toggle?.('is-modified', m);
  }
  function resolveSlotKey(c, raw, cfg) {
    const pk = (v) => (v === 'light' || v === 'dark' ? v : '');
    const ex = pk(raw?.effectiveSlotKey) || pk(raw?.slotKey) || pk(raw?.activeSlotKey) || pk(cfg?.effectiveSlotKey) || pk(cfg?.activeSlotKey);
    if (ex) return ex;
    const sy = cfg?.syncLightDarkSlot !== undefined ? cfg.syncLightDarkSlot : raw?.syncLightDarkSlot;
    const br = pickG(c, 'bridges', '__agPrismDockBridges');
    return (c?.state?.resolvedTheme || c?.state?.theme || (isFn(br?.resolveHostTheme) ? br.resolveHostTheme(c?.doc) : 'dark')) === 'light' && sy === false ? 'light' : 'dark';
  }
  function normalizeWpState(c, ws) {
    const r = isObj(ws) ? ws : {}, cfg = isObj(r.cfg) ? r.cfg : (isObj(r.config) ? r.config : r), sk = resolveSlotKey(c, r, cfg);
    const sl = isObj(cfg.slots) ? cfg.slots : {}, pk = isObj(r.slotCfg) ? r.slotCfg : (isObj(sl[sk]) ? sl[sk] : (isObj(cfg.activeSlot) ? cfg.activeSlot : (sl.dark || sl.light || {})));
    return { cfg, activeSlotKey: sk, slotKey: sk, slotCfg: isObj(pk) ? pk : {} };
  }
  function extractOpticsValues(cfg, sk, sc) {
    return {
      directorMood: ['auto', 'editorial', 'focus', 'immersive'].includes(sc.directorMood) ? sc.directorMood : 'auto',
      stage: ['melt', 'island', 'aperture'].includes(sc.stage) ? sc.stage : 'melt',
      adaptiveTint: cfg.adaptiveTint !== false, bottomAura: sc?.advanced?.bottomAura !== false,
      opacity: clampNum(sc.exposure ?? sc.opacity ?? cfg.opacity, 0.10, 0.95, sk === 'light' ? 0.30 : 0.36),
      blurPx: Math.round(clampNum(sc.blurPx ?? cfg.blurPx, 0, 18, 0)),
      fit: (sc.fit || cfg.fit) === 'contain' ? 'contain' : 'cover', pauseOnBlur: cfg.pauseOnBlur !== false,
    };
  }
  const hasCustomMedia = (sc) => Boolean(sc?.source?.kind && sc.source.kind !== 'builtin');

  function renderOptics(ct, x, ws, svW) {
    if (!x) return null;
    const k = getUiKit(x), st = getStore(x);
    if (!k) return null;
    const { cfg, slotKey: sk, slotCfg: sc } = normalizeWpState(x, ws), v = extractOpticsValues(cfg, sk, sc);
    const opD = sk === 'light' ? 0.30 : 0.36, showFit = hasCustomMedia(sc), pct = (n) => `${Math.round(n * 100)}%`, sm = { slot: sk, slotKey: sk };
    const pub = (p) => { if (isFn(st?.setWallpaperState)) try { st.setWallpaperState({ effectiveSlotKey: sk, activeSlotKey: sk, ...p }); } catch {} };
    pub({ slots: { [sk]: { ...sc, opacity: v.opacity, exposure: v.opacity } }, config: { ...cfg, adaptiveTint: v.adaptiveTint, pauseOnBlur: v.pauseOnBlur } });
    const syS = (f, nv, p0) => {
      const p = isObj(p0) ? p0 : {};
      if (f === 'bottomAura') {
        const b = Boolean(nv), sA = (t) => { if (isObj(t)) t.advanced = { ...(isObj(t.advanced) ? t.advanced : {}), bottomAura: b }; };
        sA(sc);
        for (const r of [cfg.slots, x.state?.wallpaper?.slots]) if (isObj(r)) sA(isObj(r[sk]) ? r[sk] : (r[sk] = {}));
        const h = (x.doc || x.win?.document || G.document)?.documentElement;
        if (h?.getAttribute?.('data-ag-wp-live')) try { h.setAttribute('data-ag-wp-bottom-aura', b ? '1' : '0'); } catch {}
        pub({ slots: { [sk]: { advanced: { bottomAura: b } } } }); return p;
      }
      const sp = f === 'opacity' ? { opacity: nv, exposure: nv } : { [f]: nv };
      Object.assign(sc, sp); Object.assign(cfg, sp);
      for (const sl of [cfg.slots, x.state?.wallpaper?.slots]) if (isObj(sl)) Object.assign(isObj(sl[sk]) ? sl[sk] : (sl[sk] = {}), sp);
      if (isObj(x.state?.wallpaper)) { const w = x.state.wallpaper; if (isObj(w.config)) Object.assign(w.config, sp); Object.assign(w, sp); }
      pub({ slots: { [sk]: sp }, config: sp }); return p;
    };
    const svK = (ky, nv, p) => {
      syS(ky.startsWith('wp.') ? ky.slice(3) : ky, nv, p);
      if (isFn(svW)) return Promise.resolve(svW(p, { silentBusy: true, skipRefresh: true }));
      if (isFn(st?.setConfigKey)) return Promise.resolve(st.setConfigKey(ky, nv, x));
      return isFn(x.callWallpaper) ? Promise.resolve(x.callWallpaper('save-config', p)) : Promise.resolve(null);
    };
    const rstF = async (ky, f, dv, bp) => {
      syS(f, dv, bp(dv));
      if (isFn(x.callWallpaper)) {
        try {
          const r = await x.callWallpaper('reset-optics-field', { field: f === 'bottomAura' ? 'advanced.bottomAura' : f, slot: sk, slotKey: sk });
          if (r && r.ok !== false) return r;
          if (r?.code && r.code !== 'unknown_action') { showErr(x, r); return r; }
        } catch (e) { showErr(x, e); return null; }
      }
      return svK(ky, dv, bp(dv));
    };
    const up = {};
    const mC = (kd, s) => {
      const iT = kd === 'toggle'; let cur = iT ? Boolean(s.value) : s.value, sup = 0, rw = null;
      const ap = (nx) => {
        cur = iT ? Boolean(nx) : String(nx); if (!rw) return;
        const el = iT ? ((sw) => (sw && (sw.getAttribute?.('aria-checked') === 'true') !== cur ? sw : null))(rw.querySelector?.('.prism-switch'))
          : Array.from(rw.querySelectorAll?.('.seg-btn') || []).find((b) => b.getAttribute?.('data-value') === cur);
        if (el) { sup = 1; try { el.click(); } finally { sup = 0; } }
        syncResetBtn(rw, cur, s.defVal);
      };
      const bs = { key: s.key, title: s.label, defaultValue: s.defVal, slotKey: sk, onChange: (n) => { if (!sup) { cur = iT ? Boolean(n) : String(n); syncResetBtn(rw, cur, s.defVal); void svK(s.key, cur, s.bp(cur)); } }, onReset: (d) => { ap(iT ? Boolean(d) : d); void rstF(s.key, s.f, cur, s.bp); } };
      rw = iT ? k.toggleRow(x, { ...bs, checked: cur, testId: s.tid }) : k.segmentRow(x, { ...bs, value: cur, stacked: true, rowClass: 'ctrl-row prism-row', segClass: 'seg-group prism-seg', btnClass: 'seg-btn', testIdPrefix: s.tp, options: s.opts });
      syncResetBtn(rw, cur, s.defVal); up[s.f] = ap; return rw;
    };
    const mS = (s) => {
      let last = Number(s.value), rw = null;
      const pv = (n) => { try { getWpRuntime(x)?.previewVisualVars?.({ [s.f]: n }); } catch {} };
      const nv = (r) => { const n = clampNum(r, s.min, s.max, s.defVal); return s.step >= 1 ? Math.round(n) : Number(n.toFixed(2)); };
      const ap = (r) => { const n = nv(r); last = n; if (rw) { const re = rw.querySelector?.('.prism-range'), ve = rw.querySelector?.('.prism-slider-val'); if (re) re.value = String(n); if (ve) ve.textContent = s.fmt(n); syncResetBtn(rw, n, s.defVal); } pv(n); };
      rw = k.sliderRow(x, {
        key: s.key, controlAttr: s.key, title: s.label, min: s.min, max: s.max, step: s.step, value: s.value, defaultValue: s.defVal, slotKey: sk, format: s.fmt, bindGhost: true,
        rowClass: 'ctrl-row prism-slider-row', testId: `prism-wp-slider-${s.f}`, attrs: { 'data-testid': `prism-dock-ctrl-wp-${s.f}` },
        onInput: (n) => { const c = clampNum(n, s.min, s.max, s.defVal); syncResetBtn(rw, c, s.defVal); pv(c); },
        onCommit: (r) => { const n = nv(r); syncResetBtn(rw, n, s.defVal); if (!eqVal(n, last)) { last = n; void svK(s.key, n, s.bp(n)); } },
        onReset: (d) => { ap(d); void rstF(s.key, s.f, d, s.bp); },
      });
      syncResetBtn(rw, s.value, s.defVal); up[s.f] = ap; return rw;
    };
    const mdR = mC('seg', { key: 'wp.directorMood', f: 'directorMood', value: v.directorMood, defVal: 'auto', label: tx(x, 'wpOpticsMood'), tp: 'prism-wp-mood', opts: [['auto', 'wpMoodAuto'], ['editorial', 'wpMoodEditorial'], ['focus', 'wpMoodFocus'], ['immersive', 'wpMoodImmersive']].map(([value, lk]) => ({ value, label: tx(x, lk) })), bp: (n) => ({ enabled: true, ...sm, directorMood: n }) });
    const stR = mC('seg', { key: 'wp.stage', f: 'stage', value: v.stage, defVal: 'melt', label: tx(x, 'wpOpticsStage'), tp: 'prism-wp-stage', opts: [['melt', 'wpStageMelt'], ['island', 'wpStageIsland'], ['aperture', 'wpStageAperture']].map(([value, lk]) => ({ value, label: tx(x, lk) })), bp: (n) => ({ enabled: true, ...sm, stage: n }) });
    const atR = mC('toggle', { key: 'wp.adaptiveTint', f: 'adaptiveTint', value: v.adaptiveTint, defVal: true, label: tx(x, 'wpAdaptiveTint'), tid: 'prism-wp-adaptive-tint', bp: (n) => ({ adaptiveTint: n }) });
    const baR = mC('toggle', { key: 'wp.bottomAura', f: 'bottomAura', value: v.bottomAura, defVal: true, label: tx(x, 'wpBottomAura'), tid: 'prism-wp-bottom-aura', bp: (n) => ({ ...sm, advanced: { bottomAura: n } }) });
    const sls = [
      ['opacity', 'wpOpacity', 0.10, 0.95, 0.01, opD, pct, (n) => ({ ...sm, opacity: n, exposure: n })],
      ['blurPx', 'wpBlur', 0, 18, 1, 0, (n) => `${Math.round(n)}px`, (n) => ({ ...sm, blurPx: Math.round(n) })],
    ].map(([f, tk, min, max, step, defVal, fmt, bp]) => mS({ key: 'wp.' + f, f, label: tx(x, tk), min, max, step, defVal, value: v[f], fmt, bp }));
    const ftR = showFit ? mC('seg', { key: 'wp.fit', f: 'fit', value: v.fit, defVal: 'cover', label: tx(x, 'wpFit'), tp: 'prism-wp-fit', opts: [{ value: 'cover', label: tx(x, 'wpFitCover') }, { value: 'contain', label: tx(x, 'wpFitContain') }], bp: (n) => ({ ...sm, fit: n }) }) : null;
    const psR = mC('toggle', { key: 'wp.pauseOnBlur', f: 'pauseOnBlur', value: v.pauseOnBlur, defVal: true, label: tx(x, 'wpPauseBlur'), tid: 'prism-wp-pause-blur', bp: (n) => ({ pauseOnBlur: n }) });
    const rpR = k.actionRow(x, {
      key: 'wp.resetMediaPreset', title: tx(x, 'wpResetMediaPreset'), buttonLabel: tx(x, 'btnResetDefault'), buttonClass: 'btn-subtle', testId: 'prism-wp-reset-media-preset',
      onClick: async (_e, b) => {
        if (!isFn(x.callWallpaper) || b?.disabled) return;
        if (b) { b.disabled = true; b.classList?.add('is-loading'); }
        try {
          const r = await x.callWallpaper('reset-media-preset', { slot: sk, slotKey: sk });
          if (r && r.ok !== false) {
            const nc = isObj(r.config) ? r.config : { ...cfg, slots: { ...(cfg.slots || {}), [sk]: {} } }, ns = isObj(nc.slots?.[sk]) ? nc.slots[sk] : {}, nv = extractOpticsValues(nc, sk, ns);
            Object.assign(cfg, nc); Object.assign(sc, ns);
            if (isObj(x.state?.wallpaper)) x.state.wallpaper = { ...x.state.wallpaper, config: nc, ...nc };
            pub({ config: nc, slots: nc.slots });
            for (const [fk, fn] of Object.entries(up)) if (nv[fk] !== undefined) fn(nv[fk]);
            x.toast?.(tx(x, 'statusSaved'), 'ok');
          } else showErr(x, r || { error: 'config_write_failed' });
        } catch (e) { showErr(x, e || { offline: true }); }
        finally { if (b) { b.disabled = false; b.classList?.remove('is-loading'); } }
      },
    });
    const pkR = k.actionRow(x, { key: 'wp.peek', title: tx(x, 'wpPeekBtn'), buttonLabel: tx(x, 'actPeek'), buttonClass: 'btn-subtle', testId: 'prism-wp-peek-btn', onClick: () => { try { getWpRuntime(x)?.setPeek?.(true); } catch {} if (isFn(x.callWallpaper)) void Promise.resolve(x.callWallpaper('dispatch-ui', { command: 'set-peek', active: true })).catch(() => {}); } });
    const sec = (id, tk, ch) => k.section(x, { id, title: tx(x, tk), children: ch.filter(Boolean) });
    const body = makeNode(x, 'div', { class: 'wp-subtab-body', attrs: { 'data-subtab': 'optics', 'data-slot': sk } }, [
      sec('wp-optics-director', 'wallpaper.opticsDirectorTitle', [mdR, stR, ...sls, ftR]),
      sec('wp-optics-playback', 'wallpaper.opticsPlaybackTitle', [atR, baR, psR, rpR, pkR]),
    ]);
    ct?.appendChild?.(body);
    return body;
  }

  function getOpticsSearchItems(ctx){
    const gOpt=tx(ctx,'wpSubOptics'),wpRaw=ctx?.state?.wallpaper||ctx?.state?.wallpaperState||getStore(ctx)?.getState?.()?.wallpaper;
    const showFit=hasCustomMedia(normalizeWpState(ctx,wpRaw).slotCfg);
    const items=[
      ['wp.directorMood','wpOpticsMood','director mood auto editorial focus immersive'],
      ['wp.stage','wpOpticsStage','stage melt island aperture'],
      ['wp.opacity','wpOpacity','opacity exposure brightness clarity reveal slider'],
      ['wp.blurPx','wpBlur','blur gaussian softness px slider'],
    ];
    if(showFit)items.push(['wp.fit','wpFit','fit cover contain aspect']);
    items.push(
      ['wp.adaptiveTint','wpAdaptiveTint','adaptive tint color wallpaper follow theme'],
      ['wp.bottomAura','wpBottomAura','bottom aura ambient glow horizon wallpaper light'],
      ['wp.pauseOnBlur','wpPauseBlur','pause blur video battery performance'],
      ['wp.resetMediaPreset','wpResetMediaPreset','reset media preset default optics'],
      ['wp.peek','wpPeekBtn','peek preview wallpaper alt shift v']
    );
    return items.map(([key,lk,kw])=>{const title=tx(ctx,lk);return{id:`wallpaper:${key}`,key,tab:'wallpaper',subtab:'optics',subTab:'optics',fieldId:key,controlKey:key,selector:`[data-prism-control="${key}"]`,section:gOpt,group:gOpt,title,label:title,keywords:kw};});
  }

  const api = { renderOptics, getOpticsSearchItems, resolveSlotKey };
  G.__agPrismDockWallpaperOptics = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== G) globalThis.__agPrismDockWallpaperOptics = api;
  if (typeof window !== 'undefined' && window && window !== G) window.__agPrismDockWallpaperOptics = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
