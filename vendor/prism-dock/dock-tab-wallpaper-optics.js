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

  function makeNode(ctx, tag, opts = {}, children = []) {
    const doc = ctx?.doc || ctx?.win?.document || (typeof document !== 'undefined' ? document : null);
    const node = isFn(ctx?.el) ? ctx.el(tag) : doc?.createElement?.(tag) || null;
    if (!node) return null;
    if (opts.class) node.className = opts.class;
    if (opts.text != null && opts.text !== '') node.textContent = String(opts.text);
    if (isObj(opts.attrs)) for (const [k, v] of Object.entries(opts.attrs)) if (v !== undefined && v !== null && v !== false) node.setAttribute?.(k, v === true ? '' : String(v));
    if (Array.isArray(children)) for (const ch of children) if (ch && typeof ch === 'object') node.appendChild(ch);
    return node;
  }

  function syncResetBtn(rowEl, curVal, defVal) {
    const btn = rowEl?.querySelector?.('[data-reset-key]');
    if (!btn) return;
    const mod = !eqVal(curVal, defVal);
    btn.hidden = !mod;
    if (mod) btn.removeAttribute?.('hidden');
    else btn.setAttribute?.('hidden', '');
    btn.classList?.toggle?.('is-modified', mod);
  }

  function resolveSlotKey(c, raw, cfg) {
    const pk = (v) => (v === 'light' || v === 'dark' ? v : '');
    const ex = pk(raw?.effectiveSlotKey) || pk(raw?.slotKey) || pk(raw?.activeSlotKey) || pk(cfg?.effectiveSlotKey) || pk(cfg?.activeSlotKey);
    if (ex) return ex;
    const sy = cfg?.syncLightDarkSlot !== undefined ? cfg.syncLightDarkSlot : raw?.syncLightDarkSlot;
    const br = pickG(c, 'bridges', '__agPrismDockBridges');
    const ht = c?.state?.resolvedTheme || c?.state?.theme || (isFn(br?.resolveHostTheme) ? br.resolveHostTheme(c?.doc) : 'dark');
    return ht === 'light' && sy === false ? 'light' : 'dark';
  }
  function normalizeWpState(c, ws) {
    const r = isObj(ws) ? ws : {}, cfg = isObj(r.cfg) ? r.cfg : (isObj(r.config) ? r.config : r), sk = resolveSlotKey(c, r, cfg);
    const sl = isObj(cfg.slots) ? cfg.slots : {}, pk = isObj(r.slotCfg) ? r.slotCfg : (isObj(sl[sk]) ? sl[sk] : (isObj(cfg.activeSlot) ? cfg.activeSlot : (sl.dark || sl.light || {})));
    return { cfg, activeSlotKey: sk, slotKey: sk, slotCfg: isObj(pk) ? pk : {} };
  }
  function extractOpticsValues(cfg, sk, sc) {
    const lt = sk === 'light', coD = lt ? 0.66 : 0.52, opD = lt ? 0.30 : 0.36;
    const rCo = sc.convOverlay !== undefined && sc.convOverlay !== null ? sc.convOverlay : cfg.convOverlay;
    return {
      directorMood: ['auto', 'editorial', 'focus', 'immersive'].includes(sc.directorMood) ? sc.directorMood : 'auto',
      stage: ['melt', 'island', 'aperture'].includes(sc.stage) ? sc.stage : 'melt',
      adaptiveTint: cfg.adaptiveTint !== false, bottomAura: sc?.advanced?.bottomAura !== false,
      opacity: clampNum(sc.exposure ?? sc.opacity ?? cfg.opacity, 0.05, 0.95, opD),
      blurPx: Math.round(clampNum(sc.blurPx ?? cfg.blurPx, 0, 24, 0)),
      dimOverlay: clampNum(sc.dimOverlay ?? cfg.dimOverlay, 0, 0.85, 0.45),
      convOverlay: rCo === null || rCo === undefined ? coD : clampNum(rCo, 0, 1, coD),
      scale: Number(clampNum(sc.scale ?? cfg.scale, 1, 1.25, 1).toFixed(2)),
      sat: Number(clampNum(sc.sat ?? cfg.sat, 0.5, 1.6, 1).toFixed(2)),
      fit: (sc.fit || cfg.fit) === 'contain' ? 'contain' : 'cover', pauseOnBlur: cfg.pauseOnBlur !== false,
    };
  }

  function renderOptics(container, ctx, wpState, saveWpConfig) {
    if (!ctx) return null;
    const kit = getUiKit(ctx), store = getStore(ctx);
    if (!kit) return null;

    const { cfg, slotKey, slotCfg } = normalizeWpState(ctx, wpState);
    const vals = extractOpticsValues(cfg, slotKey, slotCfg);
    const isLight = slotKey === 'light';
    const coDef = isLight ? 0.66 : 0.52, opDef = isLight ? 0.30 : 0.36;
    const pct = (v) => `${Math.round(v * 100)}%`, slotMeta = { slot: slotKey, slotKey };
    const pubSt = (patch) => { if (isFn(store?.setWallpaperState)) try { store.setWallpaperState({ effectiveSlotKey: slotKey, activeSlotKey: slotKey, ...patch }); } catch {} };
    pubSt({
      slots: { [slotKey]: { ...slotCfg, opacity: vals.opacity, exposure: vals.opacity, convOverlay: vals.convOverlay } },
      config: { ...cfg, adaptiveTint: vals.adaptiveTint, pauseOnBlur: vals.pauseOnBlur },
    });

    const syncSt = (k, nv, p0) => {
      const p = isObj(p0) ? p0 : {};
      if (k === 'bottomAura') {
        const b = Boolean(nv), sA = (t) => { if (isObj(t)) t.advanced = { ...(isObj(t.advanced) ? t.advanced : {}), bottomAura: b }; };
        sA(slotCfg);
        for (const r of [cfg.slots, ctx.state?.wallpaper?.slots]) if (isObj(r)) sA(isObj(r[slotKey]) ? r[slotKey] : (r[slotKey] = {}));
        const h = (ctx.doc || ctx.win?.document || G.document)?.documentElement;
        if (h?.getAttribute?.('data-ag-wp-live')) try { h.setAttribute('data-ag-wp-bottom-aura', b ? '1' : '0'); } catch {}
        pubSt({ slots: { [slotKey]: { advanced: { bottomAura: b } } } }); return p;
      }
      const sp = k === 'opacity' ? { opacity: nv, exposure: nv } : { [k]: nv };
      Object.assign(slotCfg, sp); Object.assign(cfg, sp);
      for (const sl of [cfg.slots, ctx.state?.wallpaper?.slots]) if (isObj(sl)) Object.assign(isObj(sl[slotKey]) ? sl[slotKey] : (sl[slotKey] = {}), sp);
      if (isObj(ctx.state?.wallpaper)) { const w = ctx.state.wallpaper; if (isObj(w.config)) Object.assign(w.config, sp); Object.assign(w, sp); }
      pubSt({ slots: { [slotKey]: sp }, config: sp }); return p;
    };
    const saveK = (k, nv, p) => {
      syncSt(k.startsWith('wp.') ? k.slice(3) : k, nv, p);
      if (isFn(saveWpConfig)) return Promise.resolve(saveWpConfig(p, { silentBusy: true, skipRefresh: true }));
      if (isFn(store?.setConfigKey)) return Promise.resolve(store.setConfigKey(k, nv, ctx));
      return isFn(ctx.callWallpaper) ? Promise.resolve(ctx.callWallpaper('save-config', p)) : Promise.resolve(null);
    };
    const resetF = async (k, f, dv, bp) => {
      syncSt(f, dv, bp(dv));
      if (isFn(ctx.callWallpaper)) {
        try {
          const r = await ctx.callWallpaper('reset-optics-field', { field: f === 'bottomAura' ? 'advanced.bottomAura' : f, slot: slotKey, slotKey });
          if (r && r.ok !== false) return r;
          if (r?.code && r.code !== 'unknown_action') { showErr(ctx, r); return r; }
        } catch (e) { showErr(ctx, e); return null; }
      }
      return saveK(k, dv, bp(dv));
    };
    const updaters = {};
    function mCtrl(kind, s) {
      const isT = kind === 'toggle'; let cur = isT ? Boolean(s.value) : s.value, sup = false, rowEl = null;
      const ap = (nx) => {
        cur = isT ? Boolean(nx) : String(nx); if (!rowEl) return;
        const el = isT ? ((sw) => (sw && (sw.getAttribute?.('aria-checked') === 'true') !== cur ? sw : null))(rowEl.querySelector?.('.prism-switch'))
          : Array.from(rowEl.querySelectorAll?.('.seg-btn') || []).find((b) => b.getAttribute?.('data-value') === cur);
        if (el) { sup = true; try { el.click(); } finally { sup = false; } }
        syncResetBtn(rowEl, cur, s.defVal);
      };
      const base = { key: s.key, title: s.label, defaultValue: s.defVal, slotKey, onChange: (v) => { if (!sup) { cur = isT ? Boolean(v) : String(v); syncResetBtn(rowEl, cur, s.defVal); void saveK(s.key, cur, s.buildPatch(cur)); } }, onReset: (d) => { ap(isT ? Boolean(d) : d); void resetF(s.key, s.field, cur, s.buildPatch); } };
      rowEl = isT ? kit.toggleRow(ctx, { ...base, checked: cur, testId: s.testId }) : kit.segmentRow(ctx, { ...base, value: cur, stacked: true, rowClass: 'ctrl-row prism-row', segClass: 'seg-group prism-seg', btnClass: 'seg-btn', testIdPrefix: s.testIdPrefix, options: s.options });
      syncResetBtn(rowEl, cur, s.defVal); updaters[s.field] = ap; return rowEl;
    }
    function mSlider(s) {
      let last = Number(s.value), rowEl = null;
      const pv = (v) => { try { getWpRuntime(ctx)?.previewVisualVars?.({ [s.field]: v }); } catch {} };
      const nv = (r) => { const n = clampNum(r, s.min, s.max, s.defVal); return s.step >= 1 ? Math.round(n) : Number(n.toFixed(2)); };
      const ap = (r) => {
        const n = nv(r); last = n;
        if (rowEl) { const re = rowEl.querySelector?.('.prism-range'), ve = rowEl.querySelector?.('.prism-slider-val'); if (re) re.value = String(n); if (ve) ve.textContent = s.fmt(n); syncResetBtn(rowEl, n, s.defVal); }
        pv(n);
      };
      rowEl = kit.sliderRow(ctx, {
        key: s.key, controlAttr: s.key, title: s.label, min: s.min, max: s.max, step: s.step, value: s.value, defaultValue: s.defVal, slotKey, format: s.fmt, bindGhost: true,
        rowClass: 'ctrl-row prism-slider-row', testId: `prism-wp-slider-${s.field}`, attrs: { 'data-testid': `prism-dock-ctrl-wp-${s.field}` },
        onInput: (n) => { const c = clampNum(n, s.min, s.max, s.defVal); syncResetBtn(rowEl, c, s.defVal); pv(c); },
        onCommit: (r) => { const n = nv(r); syncResetBtn(rowEl, n, s.defVal); if (!eqVal(n, last)) { last = n; void saveK(s.key, n, s.buildPatch(n)); } },
        onReset: (def) => { ap(def); void resetF(s.key, s.field, def, s.buildPatch); },
      });
      syncResetBtn(rowEl, s.value, s.defVal); updaters[s.field] = ap; return rowEl;
    }
    const mountControl = mCtrl, mountSliderControl = mSlider;

    const moodRow = mountControl('seg', {
      key: 'wp.directorMood', field: 'directorMood', value: vals.directorMood, defVal: 'auto',
      label: tx(ctx, 'wpOpticsMood'), testIdPrefix: 'prism-wp-mood',
      options: [['auto', 'wpMoodAuto'], ['editorial', 'wpMoodEditorial'], ['focus', 'wpMoodFocus'], ['immersive', 'wpMoodImmersive']].map(([value, k]) => ({ value, label: tx(ctx, k) })),
      buildPatch: (v) => ({ enabled: true, ...slotMeta, directorMood: v }),
    });

    const stageRow = mountControl('seg', {
      key: 'wp.stage', field: 'stage', value: vals.stage, defVal: 'melt',
      label: tx(ctx, 'wpOpticsStage'), testIdPrefix: 'prism-wp-stage',
      options: [['melt', 'wpStageMelt'], ['island', 'wpStageIsland'], ['aperture', 'wpStageAperture']].map(([value, k]) => ({ value, label: tx(ctx, k) })),
      buildPatch: (v) => ({ enabled: true, ...slotMeta, stage: v }),
    });

    const adaptiveTintRow = mountControl('toggle', {
      key: 'wp.adaptiveTint', field: 'adaptiveTint', value: vals.adaptiveTint, defVal: true,
      label: tx(ctx, 'wpAdaptiveTint'), testId: 'prism-wp-adaptive-tint',
      buildPatch: (v) => ({ adaptiveTint: v }),
    });

    const bottomAuraRow = mountControl('toggle', {
      key: 'wp.bottomAura', field: 'bottomAura', value: vals.bottomAura, defVal: true,
      label: tx(ctx, 'wpBottomAura'), testId: 'prism-wp-bottom-aura',
      buildPatch: (v) => ({ ...slotMeta, advanced: { bottomAura: v } }),
    });

    const sliderSpecs = [
      ['opacity', 'wpOpacity', 0.05, 0.95, 0.01, opDef, pct, (v) => ({ ...slotMeta, opacity: v, exposure: v })],
      ['blurPx', 'wpBlur', 0, 24, 1, 0, (v) => `${Math.round(v)}px`, (v) => ({ ...slotMeta, blurPx: Math.round(v) })],
      ['dimOverlay', 'wpDim', 0, 0.85, 0.01, 0.45, pct, (v) => ({ ...slotMeta, dimOverlay: v })],
      ['convOverlay', 'wpConvOverlay', 0, 1, 0.01, coDef, pct, (v) => ({ ...slotMeta, convOverlay: v })],
      ['scale', 'wpScale', 1, 1.25, 0.01, 1, pct, (v) => ({ ...slotMeta, scale: Number(v.toFixed(2)) })],
      ['sat', 'wpSaturation', 0.5, 1.6, 0.05, 1, pct, (v) => ({ ...slotMeta, sat: Number(v.toFixed(2)) })],
    ].map(([field, tk, min, max, step, defVal, fmt, buildPatch]) => ({ key: 'wp.' + field, field, label: tx(ctx, tk), min, max, step, defVal, value: vals[field], fmt, buildPatch }));

    const fitRow = mountControl('seg', {
      key: 'wp.fit', field: 'fit', value: vals.fit, defVal: 'cover',
      label: tx(ctx, 'wpFit'), testIdPrefix: 'prism-wp-fit',
      options: [{ value: 'cover', label: tx(ctx, 'wpFitCover') }, { value: 'contain', label: tx(ctx, 'wpFitContain') }],
      buildPatch: (v) => ({ ...slotMeta, fit: v }),
    });

    const pauseRow = mountControl('toggle', {
      key: 'wp.pauseOnBlur', field: 'pauseOnBlur', value: vals.pauseOnBlur, defVal: true,
      label: tx(ctx, 'wpPauseBlur'), testId: 'prism-wp-pause-blur',
      buildPatch: (v) => ({ pauseOnBlur: v }),
    });

    const resetPresetRow = kit.actionRow(ctx, {
      key: 'wp.resetMediaPreset', title: tx(ctx, 'wpResetMediaPreset'),
      buttonLabel: tx(ctx, 'btnResetDefault'), buttonClass: 'btn-subtle', testId: 'prism-wp-reset-media-preset',
      onClick: async (_ev, b) => {
        if (!isFn(ctx.callWallpaper) || b?.disabled) return;
        if (b) { b.disabled = true; b.classList?.add('is-loading'); }
        try {
          const r = await ctx.callWallpaper('reset-media-preset', { slot: slotKey, slotKey });
          if (r && r.ok !== false) {
            const nc = isObj(r.config) ? r.config : { ...cfg, slots: { ...(cfg.slots || {}), [slotKey]: {} } };
            const ns = isObj(nc.slots?.[slotKey]) ? nc.slots[slotKey] : {}, nv = extractOpticsValues(nc, slotKey, ns);
            Object.assign(cfg, nc); Object.assign(slotCfg, ns);
            if (isObj(ctx.state?.wallpaper)) ctx.state.wallpaper = { ...ctx.state.wallpaper, config: nc, ...nc };
            pubSt({ config: nc, slots: nc.slots });
            for (const [k, fn] of Object.entries(updaters)) if (nv[k] !== undefined) fn(nv[k]);
            ctx.toast?.(tx(ctx, 'statusSaved'), 'ok');
          } else { showErr(ctx, r || { error: 'config_write_failed' }); }
        } catch (e) { showErr(ctx, e || { offline: true }); }
        finally { if (b) { b.disabled = false; b.classList?.remove('is-loading'); } }
      },
    });

    const peekRow=kit.actionRow(ctx,{key:'wp.peek',title:tx(ctx,'wpPeekBtn'),buttonLabel:tx(ctx,'actPeek'),buttonClass:'btn-subtle',testId:'prism-wp-peek-btn',onClick:()=>{try{getWpRuntime(ctx)?.setPeek?.(true);}catch{}if(isFn(ctx.callWallpaper))void Promise.resolve(ctx.callWallpaper('dispatch-ui',{command:'set-peek',active:true})).catch(()=>{});}});
    const sec=(id,tk,children)=>kit.section(ctx,{id,title:tx(ctx,tk),children});
    const body=makeNode(ctx,'div',{class:'wp-subtab-body',attrs:{'data-subtab':'optics','data-slot':slotKey}},[
      sec('wp-optics-director','wallpaper.opticsDirectorTitle',[moodRow,stageRow,adaptiveTintRow,bottomAuraRow]),
      sec('wp-optics-sliders','wallpaper.opticsSlidersTitle',sliderSpecs.map(mountSliderControl)),
      sec('wp-optics-playback','wallpaper.opticsPlaybackTitle',[fitRow,pauseRow,resetPresetRow,peekRow]),
    ]);
    container?.appendChild?.(body);
    return body;
  }

  function getOpticsSearchItems(ctx){
    const gOpt=tx(ctx,'wpSubOptics');
    return[
      ['wp.directorMood','wpOpticsMood','director mood auto editorial focus immersive'],
      ['wp.stage','wpOpticsStage','stage melt island aperture'],
      ['wp.adaptiveTint','wpAdaptiveTint','adaptive tint color wallpaper follow theme'],
      ['wp.bottomAura','wpBottomAura','bottom aura ambient glow horizon wallpaper light'],
      ['wp.opacity','wpOpacity','opacity exposure brightness reveal slider'],
      ['wp.blurPx','wpBlur','blur gaussian softness px slider'],
      ['wp.dimOverlay','wpDim','dim scrim shield overlay darkness slider'],
      ['wp.convOverlay','wpConvOverlay','conversation scrim readability overlay slider'],
      ['wp.scale','wpScale','scale zoom framing slider'],
      ['wp.sat','wpSaturation','saturation sat vivid color slider'],
      ['wp.fit','wpFit','fit cover contain aspect'],
      ['wp.pauseOnBlur','wpPauseBlur','pause blur video battery performance'],
      ['wp.resetMediaPreset','wpResetMediaPreset','reset media preset default optics'],
      ['wp.peek','wpPeekBtn','peek preview wallpaper alt shift v'],
    ].map(([key,lk,kw])=>{const title=tx(ctx,lk);return{id:`wallpaper:${key}`,key,tab:'wallpaper',subtab:'optics',subTab:'optics',fieldId:key,controlKey:key,selector:`[data-prism-control="${key}"]`,section:gOpt,group:gOpt,title,label:title,keywords:kw};});
  }

  const api = { renderOptics, getOpticsSearchItems, resolveSlotKey };
  G.__agPrismDockWallpaperOptics = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== G) globalThis.__agPrismDockWallpaperOptics = api;
  if (typeof window !== 'undefined' && window && window !== G) window.__agPrismDockWallpaperOptics = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
