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
    const raw = String(ctx?.lang || ctx?.state?.lang || ctx?.doc?.documentElement?.getAttribute?.('lang') || 'en').trim();
    const lo = raw.toLowerCase().replace(/_/g, '-');
    if (lo === 'zh-tw' || lo === 'zh-hk' || lo === 'zh-mo' || lo.startsWith('zh-hant')) return 'zh-TW';
    if (lo.startsWith('zh')) return 'zh-CN';
    if (lo.startsWith('ja')) return 'ja';
    if (lo.startsWith('ko')) return 'ko';
    if (lo.startsWith('es')) return 'es';
    if (lo.startsWith('fr')) return 'fr';
    if (lo.startsWith('de')) return 'de';
    if (lo.startsWith('tr')) return 'tr';
    return 'en';
  }

  function tx9(ctx, key, map) {
    if (ctx && isFn(ctx.t)) {
      try {
        const res = ctx.t(key, '');
        if (typeof res === 'string' && res.trim() && res !== key) return res;
      } catch {}
    }
    const loc = resolveDockLocale(ctx);
    return map[loc] || map.en;
  }

  function tx(ctx, key, fallback) {
    if (ctx && isFn(ctx.t)) {
      try {
        const res = ctx.t(key, fallback);
        if (typeof res === 'string' && res.trim() && res !== key) return res;
      } catch {}
    }
    return fallback;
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

  function getUiKit(ctx) {
    return ctx?.uiKit || G.__agPrismDockUiKit || (typeof window !== 'undefined' ? window.__agPrismDockUiKit : null) || null;
  }

  function getStore(ctx) {
    return ctx?.store || G.__agPrismDockStore || (typeof window !== 'undefined' ? window.__agPrismDockStore : null) || null;
  }

  function getWpRuntime(ctx) {
    return ctx?.win?.__agPrismWallpaper || G.__agPrismWallpaper || (typeof window !== 'undefined' ? window.__agPrismWallpaper : null) || null;
  }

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

    if (store && isFn(store.setWallpaperState)) {
      try {
        const initState = {
          effectiveSlotKey: slotKey,
          syncLightDarkSlot: isSynced,
          slots: { [slotKey]: { ...slotCfg, opacity: vals.opacity, exposure: vals.opacity, convOverlay: vals.convOverlay } },
          config: { ...cfg, adaptiveTint: vals.adaptiveTint, pauseOnBlur: vals.pauseOnBlur },
        };
        if (!isSynced) initState.activeSlotKey = activeSlotKey;
        store.setWallpaperState(initState);
      } catch {}
    }

    const syncLocalAndStore = (subKey, nextVal, patchObj) => {
      const p = isObj(patchObj) ? patchObj : {};
      if (subKey === 'bottomAura') {
        const nextBool = Boolean(nextVal);
        const mergeAdv = (target) => {
          if (!isObj(target)) return;
          target.advanced = { ...(isObj(target.advanced) ? target.advanced : {}), bottomAura: nextBool };
        };
        mergeAdv(slotCfg);
        if (isObj(cfg.slots)) {
          if (!isObj(cfg.slots[slotKey])) cfg.slots[slotKey] = {};
          mergeAdv(cfg.slots[slotKey]);
        }
        if (isObj(ctx.state?.wallpaper?.slots)) {
          if (!isObj(ctx.state.wallpaper.slots[slotKey])) ctx.state.wallpaper.slots[slotKey] = {};
          mergeAdv(ctx.state.wallpaper.slots[slotKey]);
        }
        const h = (ctx.doc || ctx.win?.document || (typeof document !== 'undefined' ? document : null))?.documentElement;
        if (h?.getAttribute?.('data-ag-wp-live')) {
          try { h.setAttribute('data-ag-wp-bottom-aura', nextBool ? '1' : '0'); } catch {}
        }
        if (store && isFn(store.setWallpaperState)) {
          try {
            const nextSt = { effectiveSlotKey: slotKey, slots: { [slotKey]: { advanced: { bottomAura: nextBool } } } };
            if (!isSynced) nextSt.activeSlotKey = activeSlotKey;
            store.setWallpaperState(nextSt);
          } catch {}
        }
        return p;
      }
      const slotPatch = subKey === 'opacity' ? { opacity: nextVal, exposure: nextVal } : { [subKey]: nextVal };
      Object.assign(slotCfg, slotPatch);
      Object.assign(cfg, slotPatch);
      if (isObj(cfg.slots)) {
        if (!isObj(cfg.slots[slotKey])) cfg.slots[slotKey] = {};
        Object.assign(cfg.slots[slotKey], slotPatch);
      }
      if (isObj(ctx.state?.wallpaper)) {
        const w = ctx.state.wallpaper;
        if (isObj(w.config)) Object.assign(w.config, slotPatch);
        if (isObj(w.slots)) {
          if (!isObj(w.slots[slotKey])) w.slots[slotKey] = {};
          Object.assign(w.slots[slotKey], slotPatch);
        }
        Object.assign(w, slotPatch);
      }
      if (store && isFn(store.setWallpaperState)) {
        try {
          const nextSt = { effectiveSlotKey: slotKey, slots: { [slotKey]: slotPatch }, config: slotPatch };
          if (!isSynced) nextSt.activeSlotKey = activeSlotKey;
          store.setWallpaperState(nextSt);
        } catch {}
      }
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

    function mountSegControl(spec) {
      let curVal = spec.value;
      let suppress = false;
      let rowEl = null;
      const applyUi = (next) => {
        curVal = String(next);
        if (rowEl) {
          const btns = rowEl.querySelectorAll?.('.seg-btn') || [];
          const btn = Array.from(btns).find((b) => b.getAttribute?.('data-value') === curVal);
          if (btn) {
            suppress = true;
            try { btn.click(); } finally { suppress = false; }
          }
          syncResetBtn(rowEl, curVal, spec.defVal);
        }
      };
      rowEl = kit.segmentRow(ctx, {
        key: spec.key,
        title: spec.label,
        value: curVal,
        defaultValue: spec.defVal,
        slotKey,
        stacked: true,
        rowClass: 'ctrl-row prism-row',
        segClass: 'seg-group prism-seg',
        btnClass: 'seg-btn',
        testIdPrefix: spec.testIdPrefix,
        options: spec.options,
        onChange: (v) => {
          if (suppress) return;
          curVal = String(v);
          syncResetBtn(rowEl, curVal, spec.defVal);
          void persistKey(spec.key, curVal, spec.buildPatch(curVal));
        },
        onReset: (def) => {
          applyUi(def);
          void persistKey(spec.key, def, spec.buildPatch(def));
        },
      });
      syncResetBtn(rowEl, curVal, spec.defVal);
      updaters[spec.field] = applyUi;
      return rowEl;
    }

    function mountToggleControl(spec) {
      let curVal = Boolean(spec.value);
      let suppress = false;
      let rowEl = null;
      const applyUi = (next) => {
        const target = Boolean(next);
        curVal = target;
        if (rowEl) {
          const sw = rowEl.querySelector?.('.prism-switch');
          const domOn = sw?.getAttribute?.('aria-checked') === 'true';
          if (sw && domOn !== target) {
            suppress = true;
            try { sw.click(); } finally { suppress = false; }
          }
          syncResetBtn(rowEl, target, spec.defVal);
        }
      };
      rowEl = kit.toggleRow(ctx, {
        key: spec.key,
        title: spec.label,
        checked: curVal,
        defaultValue: spec.defVal,
        slotKey,
        testId: spec.testId,
        onChange: (next) => {
          if (suppress) return;
          curVal = Boolean(next);
          syncResetBtn(rowEl, curVal, spec.defVal);
          void persistKey(spec.key, curVal, spec.buildPatch(curVal));
        },
        onReset: (def) => {
          applyUi(def);
          void persistKey(spec.key, Boolean(def), spec.buildPatch(Boolean(def)));
        },
      });
      syncResetBtn(rowEl, curVal, spec.defVal);
      updaters[spec.field] = applyUi;
      return rowEl;
    }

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
      label: tx9(ctx, 'wpBottomAura', BOTTOM_AURA_L10N), testId: 'prism-wp-bottom-aura',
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
            if (store && isFn(store.setWallpaperState)) {
              try {
                const nextSt = { effectiveSlotKey: slotKey, config: nextCfg, slots: nextCfg.slots };
                if (!isSynced) nextSt.activeSlotKey = activeSlotKey;
                store.setWallpaperState(nextSt);
              } catch {}
            }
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
      {
        id: 'wallpaper:wp.bottomAura',
        key: 'wp.bottomAura',
        tab: 'wallpaper',
        subtab: 'optics',
        controlKey: 'wp.bottomAura',
        selector: '[data-prism-control="wp.bottomAura"]',
        section: gOpt,
        group: gOpt,
        title: tx9(ctx, 'wpBottomAura', BOTTOM_AURA_L10N),
        label: tx9(ctx, 'wpBottomAura', BOTTOM_AURA_L10N),
        keywords: 'bottom aura ambient glow horizon wallpaper light',
      },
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
