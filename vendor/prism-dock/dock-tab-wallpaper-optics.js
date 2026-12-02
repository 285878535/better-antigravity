// Obsidian Prism Dock — Wallpaper Optics Subtab Module (uiKit + dock-store, In-Place Reset & Live Preview)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';

  const BOTTOM_AURA_L10N = Object.freeze({
    'zh-CN': '底部环境氛围光',
    'zh-TW': '底部環境氛圍光',
    en: 'Bottom Ambient Glow',
    ja: '下部アンビエント光',
    ko: '하단 앰비언트 광채',
    es: 'Resplandor ambiental inferior',
    fr: 'Lueur ambiante inférieure',
    de: 'Unteres Umgebungslicht',
    tr: 'Alt Ortam Işığı',
  });

  function resolveDockLocale(ctx) {
    const lo = String(ctx?.lang || ctx?.state?.lang || ctx?.doc?.documentElement?.getAttribute?.('lang') || 'en').trim().toLowerCase().replace(/_/g, '-');
    if (/^zh-(?:tw|hk|mo|hant)/.test(lo)) return 'zh-TW';
    if (lo.startsWith('zh')) return 'zh-CN';
    const hit = ['ja', 'ko', 'es', 'fr', 'de', 'tr'].find((k) => lo.startsWith(k));
    return hit || 'en';
  }

  function tx(ctx, key, fallback) {
    if (ctx && isFn(ctx.t)) {
      try {
        const res = ctx.t(key, isObj(fallback) ? '' : fallback);
        if (typeof res === 'string' && res.trim() && res !== key) return res;
      } catch {}
    }
    return isObj(fallback) ? (fallback[resolveDockLocale(ctx)] || fallback.en) : fallback;
  }

  function clampNum(val, lo, hi, fb) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fb;
    return n < lo ? lo : n > hi ? hi : n;
  }

  function eqVal(a, b) {
    if (a === b) return true;
    if (typeof a === 'boolean' || typeof b === 'boolean') return Boolean(a) === Boolean(b);
    if (a !== '' && b !== '' && a != null && b != null) {
      const na = Number(a);
      const nb = Number(b);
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
    const node = isFn(ctx?.el) ? ctx.el(tag) : (doc && isFn(doc.createElement) ? doc.createElement(tag) : null);
    if (!node) return null;
    if (opts.class) node.className = opts.class;
    if (opts.text != null && opts.text !== '') node.textContent = String(opts.text);
    if (isObj(opts.attrs)) {
      for (const [k, v] of Object.entries(opts.attrs)) {
        if (v !== undefined && v !== null && v !== false) node.setAttribute?.(k, v === true ? '' : String(v));
      }
    }
    if (Array.isArray(children)) {
      for (const ch of children) if (ch && typeof ch === 'object') node.appendChild(ch);
    }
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

  function normalizeWpState(ctx, wpState) {
    const raw = isObj(wpState) ? wpState : {};
    const cfg = isObj(raw.cfg) ? raw.cfg : (isObj(raw.config) ? raw.config : raw);
    const isSynced = Boolean(raw.syncLightDarkSlot !== undefined ? raw.syncLightDarkSlot : cfg.syncLightDarkSlot);
    const storeWp = getStore(ctx)?.getState?.()?.wallpaper || null;
    const rawActive = (raw.activeSlotKey === 'light' || raw.activeSlotKey === 'dark')
      ? raw.activeSlotKey
      : ((raw.slotKey === 'light' || raw.slotKey === 'dark')
        ? raw.slotKey
        : (cfg.activeSlotKey || storeWp?.activeSlotKey || ctx?.state?.wallpaper?.activeSlotKey || ctx?.state?.resolvedTheme));
    const activeSlotKey = rawActive === 'light' ? 'light' : 'dark';
    const effSlot = isSynced ? 'dark' : activeSlotKey;
    let slotCfg = isObj(raw.slotCfg) ? raw.slotCfg : null;
    if (!slotCfg) {
      const slots = isObj(cfg.slots) ? cfg.slots : {};
      const picked = slots[effSlot] || (!isSynced ? slots[activeSlotKey] : null) || cfg.activeSlot || {};
      slotCfg = isObj(picked) ? picked : {};
    }
    return { cfg, activeSlotKey, slotKey: effSlot, isSynced, slotCfg };
  }

  function extractOpticsValues(cfg, slotKey, slotCfg) {
    const coDef = slotKey === 'light' ? 0.66 : 0.52;
    const opDef = slotKey === 'light' ? 0.3 : 0.36;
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
    const kit = getUiKit(ctx);
    const store = getStore(ctx);
    if (!kit) return null;

    const { cfg, activeSlotKey, slotKey, isSynced, slotCfg } = normalizeWpState(ctx, wpState);
    const vals = extractOpticsValues(cfg, slotKey, slotCfg);
    const coDef = slotKey === 'light' ? 0.66 : 0.52;
    const opDef = slotKey === 'light' ? 0.3 : 0.36;
    const pct = (v) => `${Math.round(v * 100)}%`;
    const slotMeta = isSynced ? { slot: slotKey } : { activeSlotKey: slotKey, slot: slotKey };

    const pubSt = (patch) => {
      if (store && isFn(store.setWallpaperState)) {
        try { store.setWallpaperState({ effectiveSlotKey: slotKey, ...(isSynced ? {} : { activeSlotKey }), ...patch }); } catch {}
      }
    };
    pubSt({
      syncLightDarkSlot: isSynced,
      slots: { [slotKey]: { ...slotCfg, opacity: vals.opacity, exposure: vals.opacity, convOverlay: vals.convOverlay } },
      config: { ...cfg, adaptiveTint: vals.adaptiveTint, pauseOnBlur: vals.pauseOnBlur },
    });

    const syncLocalAndStore = (subKey, nextVal, patchObj) => {
      const p = isObj(patchObj) ? patchObj : {};
      if (subKey === 'bottomAura') {
        const b = Boolean(nextVal), setA = (t) => { if (isObj(t)) t.advanced = { ...(isObj(t.advanced) ? t.advanced : {}), bottomAura: b }; };
        setA(slotCfg);
        for (const r of [cfg.slots, ctx.state?.wallpaper?.slots]) { if (isObj(r)) { if (!isObj(r[slotKey])) r[slotKey] = {}; setA(r[slotKey]); } }
        const h = (ctx.doc || ctx.win?.document || (typeof document !== 'undefined' ? document : null))?.documentElement;
        if (h?.getAttribute?.('data-ag-wp-live')) { try { h.setAttribute('data-ag-wp-bottom-aura', b ? '1' : '0'); } catch {} }
        pubSt({ slots: { [slotKey]: { advanced: { bottomAura: b } } } });
        return p;
      }
      const sp = subKey === 'opacity' ? { opacity: nextVal, exposure: nextVal } : { [subKey]: nextVal };
      Object.assign(slotCfg, sp); Object.assign(cfg, sp);
      if (isObj(cfg.slots)) { if (!isObj(cfg.slots[slotKey])) cfg.slots[slotKey] = {}; Object.assign(cfg.slots[slotKey], sp); }
      if (isObj(ctx.state?.wallpaper)) {
        const w = ctx.state.wallpaper;
        if (isObj(w.config)) Object.assign(w.config, sp);
        if (isObj(w.slots)) { if (!isObj(w.slots[slotKey])) w.slots[slotKey] = {}; Object.assign(w.slots[slotKey], sp); }
        Object.assign(w, sp);
      }
      pubSt({ slots: { [slotKey]: sp }, config: sp });
      return p;
    };

    const persistKey = (key, nextVal, patch) => {
      const subKey = key.startsWith('wp.') ? key.slice(3) : key;
      syncLocalAndStore(subKey, nextVal, patch);
      if (isFn(saveWpConfig)) {
        return Promise.resolve(saveWpConfig(patch, { silentBusy: true, skipRefresh: true }));
      }
      if (store && isFn(store.setConfigKey)) {
        return Promise.resolve(store.setConfigKey(key, nextVal, ctx));
      }
      if (isFn(ctx.callWallpaper)) {
        return Promise.resolve(ctx.callWallpaper('save-config', patch));
      }
      return Promise.resolve(null);
    };

    const updaters = {};

    function mountControl(kind, spec) {
      const isT = kind === 'toggle';
      let cur = isT ? Boolean(spec.value) : spec.value, sup = false, rowEl = null;
      const applyUi = (next) => {
        cur = isT ? Boolean(next) : String(next);
        if (rowEl) {
          const el = isT
            ? ((sw) => (sw && (sw.getAttribute?.('aria-checked') === 'true') !== cur ? sw : null))(rowEl.querySelector?.('.prism-switch'))
            : Array.from(rowEl.querySelectorAll?.('.seg-btn') || []).find((b) => b.getAttribute?.('data-value') === cur);
          if (el) { sup = true; try { el.click(); } finally { sup = false; } }
          syncResetBtn(rowEl, cur, spec.defVal);
        }
      };
      const base = {
        key: spec.key, title: spec.label, defaultValue: spec.defVal, slotKey,
        onChange: (v) => { if (sup) return; cur = isT ? Boolean(v) : String(v); syncResetBtn(rowEl, cur, spec.defVal); void persistKey(spec.key, cur, spec.buildPatch(cur)); },
        onReset: (def) => { const d = isT ? Boolean(def) : def; applyUi(d); void persistKey(spec.key, d, spec.buildPatch(d)); },
      };
      rowEl = isT
        ? kit.toggleRow(ctx, { ...base, checked: cur, testId: spec.testId })
        : kit.segmentRow(ctx, { ...base, value: cur, stacked: true, rowClass: 'ctrl-row prism-row', segClass: 'seg-group prism-seg', btnClass: 'seg-btn', testIdPrefix: spec.testIdPrefix, options: spec.options });
      syncResetBtn(rowEl, cur, spec.defVal);
      updaters[spec.field] = applyUi;
      return rowEl;
    }
    const mountSegControl = (s) => mountControl('seg', s), mountToggleControl = (s) => mountControl('toggle', s);

    function mountSliderControl(spec) {
      let lastCommitted = Number(spec.value);
      let rowEl = null;
      const preview = (v) => {
        try { getWpRuntime(ctx)?.previewVisualVars?.({ [spec.field]: v }); } catch {}
      };
      const commit = (rawVal) => {
        const next = clampNum(rawVal, spec.min, spec.max, spec.defVal);
        const norm = spec.step >= 1 ? Math.round(next) : Number(next.toFixed(2));
        syncResetBtn(rowEl, norm, spec.defVal);
        if (eqVal(norm, lastCommitted)) return;
        lastCommitted = norm;
        void persistKey(spec.key, norm, spec.buildPatch(norm));
      };
      const applyUi = (rawVal) => {
        const next = clampNum(rawVal, spec.min, spec.max, spec.defVal);
        const norm = spec.step >= 1 ? Math.round(next) : Number(next.toFixed(2));
        lastCommitted = norm;
        if (rowEl) {
          const rangeEl = rowEl.querySelector?.('.prism-range');
          const valEl = rowEl.querySelector?.('.prism-slider-val');
          if (rangeEl) rangeEl.value = String(norm);
          if (valEl) valEl.textContent = spec.fmt(norm);
          syncResetBtn(rowEl, norm, spec.defVal);
        }
        preview(norm);
      };
      rowEl = kit.sliderRow(ctx, {
        key: spec.key,
        controlAttr: spec.key,
        title: spec.label,
        min: spec.min,
        max: spec.max,
        step: spec.step,
        value: spec.value,
        defaultValue: spec.defVal,
        slotKey,
        format: spec.fmt,
        bindGhost: true,
        rowClass: 'ctrl-row prism-slider-row',
        testId: `prism-wp-slider-${spec.field}`,
        attrs: { 'data-testid': `prism-dock-ctrl-wp-${spec.field}` },
        onInput: (n) => {
          const clamped = clampNum(n, spec.min, spec.max, spec.defVal);
          syncResetBtn(rowEl, clamped, spec.defVal);
          preview(clamped);
        },
        onCommit: (n) => commit(n),
        onReset: (def) => {
          applyUi(def);
          void persistKey(spec.key, def, spec.buildPatch(def));
        },
      });
      syncResetBtn(rowEl, spec.value, spec.defVal);
      updaters[spec.field] = applyUi;
      return rowEl;
    }

    const moodRow = mountSegControl({
      key: 'wp.directorMood', field: 'directorMood', value: vals.directorMood, defVal: 'auto',
      label: tx(ctx, 'wpOpticsMood', 'Director Mood'), testIdPrefix: 'prism-wp-mood',
      options: [
        { value: 'auto', label: tx(ctx, 'wpMoodAuto', 'Auto') },
        { value: 'editorial', label: tx(ctx, 'wpMoodEditorial', 'Editorial') },
        { value: 'focus', label: tx(ctx, 'wpMoodFocus', 'Focus') },
        { value: 'immersive', label: tx(ctx, 'wpMoodImmersive', 'Immersive') },
      ],
      buildPatch: (v) => ({ enabled: true, ...slotMeta, directorMood: v }),
    });

    const stageRow = mountSegControl({
      key: 'wp.stage', field: 'stage', value: vals.stage, defVal: 'melt',
      label: tx(ctx, 'wpOpticsStage', 'Stage Composition'), testIdPrefix: 'prism-wp-stage',
      options: [
        { value: 'melt', label: tx(ctx, 'wpStageMelt', 'Melt') },
        { value: 'island', label: tx(ctx, 'wpStageIsland', 'Island') },
        { value: 'aperture', label: tx(ctx, 'wpStageAperture', 'Aperture') },
      ],
      buildPatch: (v) => ({ enabled: true, ...slotMeta, stage: v }),
    });

    const adaptiveTintRow = mountToggleControl({
      key: 'wp.adaptiveTint', field: 'adaptiveTint', value: vals.adaptiveTint, defVal: true,
      label: tx(ctx, 'wpAdaptiveTint', 'Adaptive UI Tint'), testId: 'prism-wp-adaptive-tint',
      buildPatch: (v) => ({ adaptiveTint: v }),
    });

    const bottomAuraRow = mountToggleControl({
      key: 'wp.bottomAura', field: 'bottomAura', value: vals.bottomAura, defVal: true,
      label: tx(ctx, 'wpBottomAura', BOTTOM_AURA_L10N), testId: 'prism-wp-bottom-aura',
      buildPatch: (v) => ({ ...slotMeta, advanced: { bottomAura: v } }),
    });

    const sliderSpecs = [
      {
        key: 'wp.opacity', field: 'opacity', label: tx(ctx, 'wpOpacity', 'Reveal'),
        min: 0.05, max: 0.95, step: 0.01, defVal: opDef, value: vals.opacity, fmt: pct,
        buildPatch: (v) => ({ ...slotMeta, opacity: v, exposure: v }),
      },
      {
        key: 'wp.blurPx', field: 'blurPx', label: tx(ctx, 'wpBlur', 'Softness'),
        min: 0, max: 24, step: 1, defVal: 0, value: vals.blurPx, fmt: (v) => `${Math.round(v)}px`,
        buildPatch: (v) => ({ ...slotMeta, blurPx: Math.round(v) }),
      },
      {
        key: 'wp.dimOverlay', field: 'dimOverlay', label: tx(ctx, 'wpDim', 'Shield'),
        min: 0, max: 0.85, step: 0.01, defVal: 0.45, value: vals.dimOverlay, fmt: pct,
        buildPatch: (v) => ({ ...slotMeta, dimOverlay: v }),
      },
      {
        key: 'wp.convOverlay', field: 'convOverlay', label: tx(ctx, 'wpConvOverlay', 'Chat Scrim'),
        min: 0, max: 1, step: 0.01, defVal: coDef, value: vals.convOverlay, fmt: pct,
        buildPatch: (v) => ({ ...slotMeta, convOverlay: v }),
      },
      {
        key: 'wp.scale', field: 'scale', label: tx(ctx, 'wpScale', 'Scale'),
        min: 1, max: 1.25, step: 0.01, defVal: 1, value: vals.scale, fmt: pct,
        buildPatch: (v) => ({ ...slotMeta, scale: Number(v.toFixed(2)) }),
      },
      {
        key: 'wp.sat', field: 'sat', label: tx(ctx, 'wpSaturation', 'Saturation'),
        min: 0.5, max: 1.6, step: 0.05, defVal: 1, value: vals.sat, fmt: pct,
        buildPatch: (v) => ({ ...slotMeta, sat: Number(v.toFixed(2)) }),
      },
    ];

    const fitRow = mountSegControl({
      key: 'wp.fit', field: 'fit', value: vals.fit, defVal: 'cover',
      label: tx(ctx, 'wpFit', 'Image Fit'), testIdPrefix: 'prism-wp-fit',
      options: [
        { value: 'cover', label: tx(ctx, 'wpFitCover', 'Fill Crop') },
        { value: 'contain', label: tx(ctx, 'wpFitContain', 'Fit Whole') },
      ],
      buildPatch: (v) => ({ ...slotMeta, fit: v }),
    });

    const pauseRow = mountToggleControl({
      key: 'wp.pauseOnBlur', field: 'pauseOnBlur', value: vals.pauseOnBlur, defVal: true,
      label: tx(ctx, 'wpPauseBlur', 'Pause on Blur'), testId: 'prism-wp-pause-blur',
      buildPatch: (v) => ({ pauseOnBlur: v }),
    });

    const resetPresetRow = kit.actionRow(ctx, {
      key: 'wp.resetMediaPreset',
      title: tx(ctx, 'wpResetMediaPreset', 'Reset Wallpaper Preset'),
      buttonLabel: tx(ctx, 'btnResetDefault', 'Reset default'),
      buttonClass: 'btn-subtle',
      testId: 'prism-wp-reset-media-preset',
      onClick: async (_ev, btn) => {
        if (!isFn(ctx.callWallpaper) || btn?.disabled) return;
        if (btn) { btn.disabled = true; btn.classList?.add('is-loading'); }
        try {
          const res = await ctx.callWallpaper('reset-media-preset', { slot: slotKey });
          if (res && res.ok !== false) {
            const nextCfg = isObj(res.config) ? res.config : { ...cfg, slots: { ...(cfg.slots || {}), [slotKey]: {} } };
            const nextSlot = isObj(nextCfg.slots?.[slotKey]) ? nextCfg.slots[slotKey] : {};
            const nextVals = extractOpticsValues(nextCfg, slotKey, nextSlot);
            Object.assign(cfg, nextCfg);
            Object.assign(slotCfg, nextSlot);
            if (isObj(ctx.state?.wallpaper)) {
              ctx.state.wallpaper = { ...ctx.state.wallpaper, config: nextCfg, ...nextCfg };
            }
            pubSt({ config: nextCfg, slots: nextCfg.slots });
            for (const [k, fn] of Object.entries(updaters)) {
              if (nextVals[k] !== undefined) fn(nextVals[k]);
            }
            ctx.toast?.(tx(ctx, 'statusSaved', 'Saved and applied live'), 'ok');
          } else if (res?.error) {
            ctx.toast?.(String(res.error), 'err');
          }
        } catch {
          ctx.toast?.(tx(ctx, 'statusOffline', 'Daemon offline; unavailable'), 'err');
        } finally {
          if (btn) { btn.disabled = false; btn.classList?.remove('is-loading'); }
        }
      },
    });

    const peekRow = kit.actionRow(ctx, {
      key: 'wp.peek',
      title: tx(ctx, 'wpPeekBtn', 'Peek Wallpaper (Alt+Shift+V)'),
      buttonLabel: tx(ctx, 'actPeek', 'Hold to peek'),
      buttonClass: 'btn-subtle',
      testId: 'prism-wp-peek-btn',
      onClick: () => {
        try { getWpRuntime(ctx)?.setPeek?.(true); } catch {}
        if (isFn(ctx.callWallpaper)) {
          void Promise.resolve(ctx.callWallpaper('dispatch-ui', { command: 'set-peek', active: true })).catch(() => {});
        }
      },
    });

    const secDirector = kit.section(ctx, {
      id: 'wp-optics-director',
      title: tx(ctx, 'wallpaper.opticsDirectorTitle', 'Director & Stage'),
      children: [moodRow, stageRow, adaptiveTintRow, bottomAuraRow],
    });
    const secSliders = kit.section(ctx, {
      id: 'wp-optics-sliders',
      title: tx(ctx, 'wallpaper.opticsSlidersTitle', 'Optical Fine-Tuning'),
      children: sliderSpecs.map((sp) => mountSliderControl(sp)),
    });
    const secPlayback = kit.section(ctx, {
      id: 'wp-optics-playback',
      title: tx(ctx, 'wallpaper.opticsPlaybackTitle', 'Framing & Playback'),
      children: [fitRow, pauseRow, resetPresetRow, peekRow],
    });

    const body = makeNode(ctx, 'div', { class: 'wp-subtab-body', attrs: { 'data-subtab': 'optics' } }, [secDirector, secSliders, secPlayback]);
    if (container && isFn(container.appendChild) && body) container.appendChild(body);
    return body;
  }

  function getOpticsSearchItems(ctx) {
    const gOpt = tx(ctx, 'wpSubOptics', 'Optics & Tuning');
    const item = (key, labelKey, fb, kw) => ({
      id: `wallpaper:${key}`,
      key,
      tab: 'wallpaper',
      subtab: 'optics',
      controlKey: key,
      selector: `[data-prism-control="${key}"]`,
      section: gOpt,
      group: gOpt,
      title: tx(ctx, labelKey, fb),
      label: tx(ctx, labelKey, fb),
      keywords: kw,
    });
    return [
      item('wp.directorMood', 'wpOpticsMood', 'Optics Mood', 'director mood auto editorial focus immersive'),
      item('wp.stage', 'wpOpticsStage', 'Stage Composition', 'stage melt island aperture'),
      item('wp.adaptiveTint', 'wpAdaptiveTint', 'Adaptive UI Tint', 'adaptive tint color wallpaper follow theme'),
      item('wp.bottomAura', 'wpBottomAura', BOTTOM_AURA_L10N, 'bottom aura ambient glow horizon wallpaper light'),
      item('wp.opacity', 'wpOpacity', 'Reveal', 'opacity exposure brightness reveal slider'),
      item('wp.blurPx', 'wpBlur', 'Softness', 'blur gaussian softness px slider'),
      item('wp.dimOverlay', 'wpDim', 'Shield', 'dim scrim shield overlay darkness slider'),
      item('wp.convOverlay', 'wpConvOverlay', 'Chat Scrim', 'conversation scrim readability overlay slider'),
      item('wp.scale', 'wpScale', 'Scale', 'scale zoom framing slider'),
      item('wp.sat', 'wpSaturation', 'Saturation', 'saturation sat vivid color slider'),
      item('wp.fit', 'wpFit', 'Image Fit', 'fit cover contain aspect'),
      item('wp.pauseOnBlur', 'wpPauseBlur', 'Pause on Blur', 'pause blur video battery performance'),
      item('wp.resetMediaPreset', 'wpResetMediaPreset', 'Reset Wallpaper Preset', 'reset media preset default optics'),
      item('wp.peek', 'wpPeekBtn', 'Peek Wallpaper (Alt+Shift+V)', 'peek preview wallpaper alt shift v'),
    ];
  }

  const api = { renderOptics, getOpticsSearchItems };
  G.__agPrismDockWallpaperOptics = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== G) globalThis.__agPrismDockWallpaperOptics = api;
  if (typeof window !== 'undefined' && window && window !== G) window.__agPrismDockWallpaperOptics = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
