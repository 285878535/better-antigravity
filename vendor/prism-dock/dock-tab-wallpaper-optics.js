// Obsidian Prism Dock — Wallpaper Optics Subtab Module (uiKit + dock-store, In-Place Reset & Live Preview)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';

  const BOTTOM_AURA_L10N = {
    'zh-CN': '底部环境氛围光', 'zh-TW': '底部環境氛圍光', en: 'Bottom Ambient Glow', ja: '下部アンビエント光',
    ko: '하단 앰비언트 광채', es: 'Resplandor ambiental inferior', fr: 'Lueur ambiante inférieure', de: 'Unteres Umgebungslicht', tr: 'Alt Ortam Işığı',
  };

  function resolveDockLocale(ctx) {
    const lo = String(ctx?.lang || ctx?.state?.lang || ctx?.doc?.documentElement?.getAttribute?.('lang') || 'en').trim().toLowerCase().replace(/_/g, '-');
    if (/^zh-(?:tw|hk|mo|hant)/.test(lo)) return 'zh-TW';
    if (lo.startsWith('zh')) return 'zh-CN';
    return ['ja', 'ko', 'es', 'fr', 'de', 'tr'].find((k) => lo.startsWith(k)) || 'en';
  }

  function tx(ctx, key, fb) {
    if (isFn(ctx?.t)) try { const r = ctx.t(key, isObj(fb) ? '' : fb); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    return isObj(fb) ? (fb[resolveDockLocale(ctx)] || fb.en) : fb;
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

  function normalizeWpState(_ctx, wpState) {
    const raw = isObj(wpState) ? wpState : {}, cfg = isObj(raw.cfg) ? raw.cfg : (isObj(raw.config) ? raw.config : raw);
    let slotCfg = isObj(raw.slotCfg) ? raw.slotCfg : null;
    if (!slotCfg) {
      const sl = isObj(cfg.slots) ? cfg.slots : {}, pk = sl.dark || cfg.activeSlot || sl.light || {};
      slotCfg = isObj(pk) ? pk : {};
    }
    return { cfg, activeSlotKey: 'dark', slotKey: 'dark', slotCfg };
  }

  function extractOpticsValues(cfg, _slotKey, slotCfg) {
    const coDef = 0.52, opDef = 0.36;
    const rawCo = slotCfg.convOverlay !== undefined && slotCfg.convOverlay !== null ? slotCfg.convOverlay : cfg.convOverlay;
    return {
      directorMood: ['auto', 'editorial', 'focus', 'immersive'].includes(slotCfg.directorMood) ? slotCfg.directorMood : 'auto',
      stage: ['melt', 'island', 'aperture'].includes(slotCfg.stage) ? slotCfg.stage : 'melt',
      adaptiveTint: cfg.adaptiveTint !== false,
      bottomAura: slotCfg?.advanced?.bottomAura !== false,
      opacity: clampNum(slotCfg.exposure ?? slotCfg.opacity ?? cfg.opacity, 0.05, 0.95, opDef),
      blurPx: Math.round(clampNum(slotCfg.blurPx ?? cfg.blurPx, 0, 24, 0)),
      dimOverlay: clampNum(slotCfg.dimOverlay ?? cfg.dimOverlay, 0, 0.85, 0.45),
      convOverlay: rawCo === null || rawCo === undefined ? coDef : clampNum(rawCo, 0, 1, coDef),
      scale: Number(clampNum(slotCfg.scale ?? cfg.scale, 1, 1.25, 1).toFixed(2)),
      sat: Number(clampNum(slotCfg.sat ?? cfg.sat, 0.5, 1.6, 1).toFixed(2)),
      fit: (slotCfg.fit || cfg.fit) === 'contain' ? 'contain' : 'cover',
      pauseOnBlur: cfg.pauseOnBlur !== false,
    };
  }

  function renderOptics(container, ctx, wpState, saveWpConfig) {
    if (!ctx) return null;
    const kit = getUiKit(ctx), store = getStore(ctx);
    if (!kit) return null;

    const { cfg, slotKey, slotCfg } = normalizeWpState(ctx, wpState);
    const vals = extractOpticsValues(cfg, slotKey, slotCfg);
    const coDef = 0.52, opDef = 0.36, pct = (v) => `${Math.round(v * 100)}%`, slotMeta = { slot: slotKey };
    const pubSt = (patch) => { if (isFn(store?.setWallpaperState)) try { store.setWallpaperState({ effectiveSlotKey: slotKey, activeSlotKey: slotKey, ...patch }); } catch {} };
    pubSt({
      slots: { [slotKey]: { ...slotCfg, opacity: vals.opacity, exposure: vals.opacity, convOverlay: vals.convOverlay } },
      config: { ...cfg, adaptiveTint: vals.adaptiveTint, pauseOnBlur: vals.pauseOnBlur },
    });

    const syncLocalAndStore = (subKey, nextVal, patchObj) => {
      const p = isObj(patchObj) ? patchObj : {};
      if (subKey === 'bottomAura') {
        const b = Boolean(nextVal), setA = (t) => { if (isObj(t)) t.advanced = { ...(isObj(t.advanced) ? t.advanced : {}), bottomAura: b }; };
        setA(slotCfg);
        for (const r of [cfg.slots, ctx.state?.wallpaper?.slots]) if (isObj(r)) setA(isObj(r[slotKey]) ? r[slotKey] : (r[slotKey] = {}));
        const h = (ctx.doc || ctx.win?.document || G.document)?.documentElement;
        if (h?.getAttribute?.('data-ag-wp-live')) try { h.setAttribute('data-ag-wp-bottom-aura', b ? '1' : '0'); } catch {}
        pubSt({ slots: { [slotKey]: { advanced: { bottomAura: b } } } });
        return p;
      }
      const sp = subKey === 'opacity' ? { opacity: nextVal, exposure: nextVal } : { [subKey]: nextVal };
      Object.assign(slotCfg, sp); Object.assign(cfg, sp);
      for (const sl of [cfg.slots, ctx.state?.wallpaper?.slots]) if (isObj(sl)) Object.assign(isObj(sl[slotKey]) ? sl[slotKey] : (sl[slotKey] = {}), sp);
      if (isObj(ctx.state?.wallpaper)) {
        const w = ctx.state.wallpaper;
        if (isObj(w.config)) Object.assign(w.config, sp);
        Object.assign(w, sp);
      }
      pubSt({ slots: { [slotKey]: sp }, config: sp });
      return p;
    };

    const persistKey = (key, nextVal, patch) => {
      syncLocalAndStore(key.startsWith('wp.') ? key.slice(3) : key, nextVal, patch);
      if (isFn(saveWpConfig)) return Promise.resolve(saveWpConfig(patch, { silentBusy: true, skipRefresh: true }));
      if (isFn(store?.setConfigKey)) return Promise.resolve(store.setConfigKey(key, nextVal, ctx));
      return isFn(ctx.callWallpaper) ? Promise.resolve(ctx.callWallpaper('save-config', patch)) : Promise.resolve(null);
    };

    const updaters = {};

    function mountControl(kind, s) {
      const isT = kind === 'toggle';
      let cur = isT ? Boolean(s.value) : s.value, sup = false, rowEl = null;
      const applyUi = (next) => {
        cur = isT ? Boolean(next) : String(next);
        if (!rowEl) return;
        const el = isT
          ? ((sw) => (sw && (sw.getAttribute?.('aria-checked') === 'true') !== cur ? sw : null))(rowEl.querySelector?.('.prism-switch'))
          : Array.from(rowEl.querySelectorAll?.('.seg-btn') || []).find((b) => b.getAttribute?.('data-value') === cur);
        if (el) { sup = true; try { el.click(); } finally { sup = false; } }
        syncResetBtn(rowEl, cur, s.defVal);
      };
      const setV = (v) => { cur = isT ? Boolean(v) : String(v); syncResetBtn(rowEl, cur, s.defVal); void persistKey(s.key, cur, s.buildPatch(cur)); };
      const base = { key: s.key, title: s.label, defaultValue: s.defVal, slotKey, onChange: (v) => { if (!sup) setV(v); }, onReset: (d) => { applyUi(isT ? Boolean(d) : d); void persistKey(s.key, cur, s.buildPatch(cur)); } };
      rowEl = isT
        ? kit.toggleRow(ctx, { ...base, checked: cur, testId: s.testId })
        : kit.segmentRow(ctx, { ...base, value: cur, stacked: true, rowClass: 'ctrl-row prism-row', segClass: 'seg-group prism-seg', btnClass: 'seg-btn', testIdPrefix: s.testIdPrefix, options: s.options });
      syncResetBtn(rowEl, cur, s.defVal);
      updaters[s.field] = applyUi;
      return rowEl;
    }

    function mountSliderControl(s) {
      let lastCommitted = Number(s.value), rowEl = null;
      const preview = (v) => { try { getWpRuntime(ctx)?.previewVisualVars?.({ [s.field]: v }); } catch {} };
      const normV = (raw) => { const n = clampNum(raw, s.min, s.max, s.defVal); return s.step >= 1 ? Math.round(n) : Number(n.toFixed(2)); };
      const commit = (raw) => {
        const norm = normV(raw);
        syncResetBtn(rowEl, norm, s.defVal);
        if (eqVal(norm, lastCommitted)) return;
        lastCommitted = norm;
        void persistKey(s.key, norm, s.buildPatch(norm));
      };
      const applyUi = (raw) => {
        const norm = normV(raw);
        lastCommitted = norm;
        if (rowEl) {
          const rEl = rowEl.querySelector?.('.prism-range'), vEl = rowEl.querySelector?.('.prism-slider-val');
          if (rEl) rEl.value = String(norm);
          if (vEl) vEl.textContent = s.fmt(norm);
          syncResetBtn(rowEl, norm, s.defVal);
        }
        preview(norm);
      };
      rowEl = kit.sliderRow(ctx, {
        key: s.key, controlAttr: s.key, title: s.label, min: s.min, max: s.max, step: s.step, value: s.value,
        defaultValue: s.defVal, slotKey, format: s.fmt, bindGhost: true, rowClass: 'ctrl-row prism-slider-row',
        testId: `prism-wp-slider-${s.field}`, attrs: { 'data-testid': `prism-dock-ctrl-wp-${s.field}` },
        onInput: (n) => { const c = clampNum(n, s.min, s.max, s.defVal); syncResetBtn(rowEl, c, s.defVal); preview(c); },
        onCommit: commit,
        onReset: (def) => { applyUi(def); void persistKey(s.key, def, s.buildPatch(def)); },
      });
      syncResetBtn(rowEl, s.value, s.defVal);
      updaters[s.field] = applyUi;
      return rowEl;
    }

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
      label: tx(ctx, 'wpBottomAura', BOTTOM_AURA_L10N), testId: 'prism-wp-bottom-aura',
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
          const r = await ctx.callWallpaper('reset-media-preset', { slot: slotKey });
          if (r && r.ok !== false) {
            const nc = isObj(r.config) ? r.config : { ...cfg, slots: { ...(cfg.slots || {}), [slotKey]: {} } };
            const ns = isObj(nc.slots?.[slotKey]) ? nc.slots[slotKey] : {}, nv = extractOpticsValues(nc, slotKey, ns);
            Object.assign(cfg, nc); Object.assign(slotCfg, ns);
            if (isObj(ctx.state?.wallpaper)) ctx.state.wallpaper = { ...ctx.state.wallpaper, config: nc, ...nc };
            pubSt({ config: nc, slots: nc.slots });
            for (const [k, fn] of Object.entries(updaters)) if (nv[k] !== undefined) fn(nv[k]);
            ctx.toast?.(tx(ctx, 'statusSaved'), 'ok');
          } else if (r?.error) ctx.toast?.(String(r.error), 'err');
        } catch { ctx.toast?.(tx(ctx, 'statusOffline'), 'err'); }
        finally { if (b) { b.disabled = false; b.classList?.remove('is-loading'); } }
      },
    });

    const peekRow = kit.actionRow(ctx, {
      key: 'wp.peek', title: tx(ctx, 'wpPeekBtn'),
      buttonLabel: tx(ctx, 'actPeek'), buttonClass: 'btn-subtle', testId: 'prism-wp-peek-btn',
      onClick: () => {
        try { getWpRuntime(ctx)?.setPeek?.(true); } catch {}
        if (isFn(ctx.callWallpaper)) void Promise.resolve(ctx.callWallpaper('dispatch-ui', { command: 'set-peek', active: true })).catch(() => {});
      },
    });

    const sec = (id, tk, children) => kit.section(ctx, { id, title: tx(ctx, tk), children });
    const body = makeNode(ctx, 'div', { class: 'wp-subtab-body', attrs: { 'data-subtab': 'optics' } }, [
      sec('wp-optics-director', 'wallpaper.opticsDirectorTitle', [moodRow, stageRow, adaptiveTintRow, bottomAuraRow]),
      sec('wp-optics-sliders', 'wallpaper.opticsSlidersTitle', sliderSpecs.map(mountSliderControl)),
      sec('wp-optics-playback', 'wallpaper.opticsPlaybackTitle', [fitRow, pauseRow, resetPresetRow, peekRow]),
    ]);
    container?.appendChild?.(body);
    return body;
  }

  function getOpticsSearchItems(ctx) {
    const gOpt = tx(ctx, 'wpSubOptics', 'Optics & Tuning');
    return [
      ['wp.directorMood', 'wpOpticsMood', 'Optics Mood', 'director mood auto editorial focus immersive'],
      ['wp.stage', 'wpOpticsStage', 'Stage Composition', 'stage melt island aperture'],
      ['wp.adaptiveTint', 'wpAdaptiveTint', 'Adaptive UI Tint', 'adaptive tint color wallpaper follow theme'],
      ['wp.bottomAura', 'wpBottomAura', BOTTOM_AURA_L10N, 'bottom aura ambient glow horizon wallpaper light'],
      ['wp.opacity', 'wpOpacity', 'Reveal', 'opacity exposure brightness reveal slider'],
      ['wp.blurPx', 'wpBlur', 'Softness', 'blur gaussian softness px slider'],
      ['wp.dimOverlay', 'wpDim', 'Shield', 'dim scrim shield overlay darkness slider'],
      ['wp.convOverlay', 'wpConvOverlay', 'Chat Scrim', 'conversation scrim readability overlay slider'],
      ['wp.scale', 'wpScale', 'Scale', 'scale zoom framing slider'],
      ['wp.sat', 'wpSaturation', 'Saturation', 'saturation sat vivid color slider'],
      ['wp.fit', 'wpFit', 'Image Fit', 'fit cover contain aspect'],
      ['wp.pauseOnBlur', 'wpPauseBlur', 'Pause on Blur', 'pause blur video battery performance'],
      ['wp.resetMediaPreset', 'wpResetMediaPreset', 'Reset Wallpaper Preset', 'reset media preset default optics'],
      ['wp.peek', 'wpPeekBtn', 'Peek Wallpaper (Alt+Shift+V)', 'peek preview wallpaper alt shift v'],
    ].map(([key, lk, fb, kw]) => {
      const title = tx(ctx, lk, fb);
      return { id: `wallpaper:${key}`, key, tab: 'wallpaper', subtab: 'optics', controlKey: key, selector: `[data-prism-control="${key}"]`, section: gOpt, group: gOpt, title, label: title, keywords: kw };
    });
  }

  const api = { renderOptics, getOpticsSearchItems };
  G.__agPrismDockWallpaperOptics = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== G) globalThis.__agPrismDockWallpaperOptics = api;
  if (typeof window !== 'undefined' && window && window !== G) window.__agPrismDockWallpaperOptics = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
