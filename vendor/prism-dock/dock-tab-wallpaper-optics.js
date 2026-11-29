// Obsidian Prism Dock — Wallpaper Optics Subtab Module (Director, Stage, 6 Ghost Sliders, Fit, Playback)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  function tx(ctx, key, fallback) {
    if (ctx && typeof ctx.t === 'function') {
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

  function makeEl(ctx, tag, opts, children) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const cls = typeof o.className === 'string' ? o.className : (typeof o.class === 'string' ? o.class : '');
    const node = typeof ctx?.el === 'function' ? ctx.el(tag, cls ? { class: cls } : {}) : null;
    if (!node) return null;
    if (cls && node.className !== cls) node.className = cls;
    if (o.text !== undefined && o.text !== null) node.textContent = String(o.text);
    if (o.attrs && typeof o.attrs === 'object') {
      for (const [k, v] of Object.entries(o.attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (o.props && typeof o.props === 'object') {
      for (const [k, v] of Object.entries(o.props)) {
        if (v !== undefined) node[k] = v;
      }
    }
    if (o.on && typeof o.on === 'object') {
      for (const [ev, fn] of Object.entries(o.on)) {
        if (typeof fn === 'function') node.addEventListener(ev, fn);
      }
    }
    if (Array.isArray(children)) {
      for (const ch of children) {
        if (ch && typeof ch === 'object') node.appendChild(ch);
      }
    }
    return node;
  }

  function buildSeg(ctx, testPrefix, currentVal, options, onPick) {
    return makeEl(ctx, 'div', { class: 'prism-seg', attrs: { role: 'group' } }, options.map((opt) => {
      const active = String(currentVal) === String(opt.value);
      return makeEl(ctx, 'button', {
        class: `prism-seg-btn${active ? ' is-active' : ''}`,
        text: opt.label,
        props: { type: 'button' },
        attrs: {
          'aria-pressed': active ? 'true' : 'false',
          'data-value': String(opt.value),
          'data-testid': `prism-wp-${testPrefix}-${opt.value}`,
          ...(active ? { 'data-pressed': '' } : {}),
        },
        on: { click: () => onPick(opt.value) },
      });
    }));
  }

  function buildSwitch(ctx, tid, checked, onToggle) {
    const isOn = Boolean(checked);
    return makeEl(ctx, 'button', {
      class: `prism-switch${isOn ? ' is-on' : ''}`,
      props: { type: 'button' },
      attrs: {
        role: 'switch',
        'aria-checked': isOn ? 'true' : 'false',
        'data-checked': isOn ? 'true' : 'false',
        'data-testid': tid,
      },
      on: { click: () => onToggle(!isOn) },
    }, [makeEl(ctx, 'span', { class: 'prism-switch-thumb', attrs: { 'aria-hidden': 'true' } })]);
  }

  function normalizeWpState(ctx, wpState) {
    const raw = wpState && typeof wpState === 'object' ? wpState : {};
    const cfg = (raw.cfg && typeof raw.cfg === 'object')
      ? raw.cfg
      : (raw.config && typeof raw.config === 'object' ? raw.config : raw);
    const slotKey = (raw.slotKey === 'light' || raw.slotKey === 'dark')
      ? raw.slotKey
      : ((raw.activeSlotKey || cfg.activeSlotKey || ctx?.state?.resolvedTheme) === 'light' ? 'light' : 'dark');
    let slotCfg = raw.slotCfg && typeof raw.slotCfg === 'object' ? raw.slotCfg : null;
    if (!slotCfg) {
      const slots = cfg.slots && typeof cfg.slots === 'object' ? cfg.slots : {};
      const effKey = cfg.syncLightDarkSlot && slots.dark ? 'dark' : slotKey;
      const picked = slots[effKey] || slots[slotKey] || cfg.activeSlot || {};
      slotCfg = picked && typeof picked === 'object' ? picked : {};
    }
    return { cfg, slotKey, slotCfg };
  }

  function getUiKit(ctx) {
    return ctx?.uiKit || G.__agPrismDockUiKit || (typeof window !== 'undefined' ? window.__agPrismDockUiKit : null) || null;
  }

  function makeResetEl(ctx, key, defVal, curVal, slotKey, onReset) {
    const kit = getUiKit(ctx);
    if (kit && typeof kit.resetButton === 'function') {
      try {
        return kit.resetButton(ctx, { key, defaultValue: defVal, value: curVal, slotKey, onReset });
      } catch {}
    }
    if (typeof ctx?.renderResetDot === 'function') {
      try { return ctx.renderResetDot(key, defVal, onReset); } catch {}
    }
    return null;
  }

  function buildGhostSliderRow(ctx, spec, slotKey, persist) {
    const valEl = makeEl(ctx, 'span', { class: 'prism-slider-val', text: spec.fmt(spec.value) });
    const titleWrap = makeEl(ctx, 'div', { class: 'prism-row-title-wrap' }, [
      makeEl(ctx, 'span', { class: 'prism-row-label', text: spec.label }),
    ]);

    const rangeEl = makeEl(ctx, 'input', {
      class: 'prism-range',
      props: {
        type: 'range',
        min: String(spec.min),
        max: String(spec.max),
        step: String(spec.step),
        value: String(spec.value),
      },
      attrs: { 'aria-label': spec.label, 'data-testid': `prism-wp-slider-${spec.key}` },
    });

    let lastCommitted = Number(spec.value);
    const commit = (rawVal) => {
      const next = clampNum(rawVal !== undefined ? rawVal : rangeEl.value, spec.min, spec.max, spec.defVal);
      valEl.textContent = spec.fmt(next);
      if (next === lastCommitted) return;
      lastCommitted = next;
      persist(spec.buildPatch(next, slotKey), { silentBusy: true, skipRefresh: true });
    };

    const resetBtn = makeResetEl(ctx, spec.resetKey, spec.defVal, spec.value, slotKey, () => {
      rangeEl.value = String(spec.defVal);
      commit(spec.defVal);
    });
    if (resetBtn && typeof resetBtn === 'object') titleWrap.appendChild(resetBtn);

    const rowEl = makeEl(ctx, 'div', {
      class: 'prism-row prism-slider-row',
      attrs: { 'data-prism-control': `wp.${spec.key}`, 'data-testid': `prism-dock-ctrl-wp-${spec.key}` },
    }, [
      makeEl(ctx, 'div', { class: 'prism-slider-head' }, [titleWrap, valEl]),
      rangeEl,
    ]);

    rangeEl.addEventListener('input', () => {
      const next = clampNum(rangeEl.value, spec.min, spec.max, spec.defVal);
      valEl.textContent = spec.fmt(next);
      try { G.__agPrismWallpaper?.previewVisualVars?.({ [spec.key]: next }); } catch {}
    });

    if (typeof ctx?.bindGhostSlider === 'function') {
      ctx.bindGhostSlider(rowEl, rangeEl, (committedVal) => commit(committedVal));
    }
    rangeEl.addEventListener('change', () => commit(rangeEl.value));
    return rowEl;
  }

  function renderOptics(container, ctx, wpState, saveWpConfig) {
    if (!ctx) return null;
    const { cfg, slotKey, slotCfg } = normalizeWpState(ctx, wpState);
    const persist = (patch, opts) => {
      if (typeof saveWpConfig === 'function') return saveWpConfig(patch, opts);
      if (typeof ctx.callWallpaper === 'function') return ctx.callWallpaper('save-config', patch);
      return null;
    };

    const mood = ['auto', 'editorial', 'focus', 'immersive'].includes(slotCfg.directorMood) ? slotCfg.directorMood : 'auto';
    const stage = ['melt', 'island', 'aperture'].includes(slotCfg.stage) ? slotCfg.stage : 'melt';
    const fit = (slotCfg.fit || cfg.fit) === 'contain' ? 'contain' : 'cover';
    const pauseOnBlur = cfg.pauseOnBlur !== false;

    const moodRow = makeEl(ctx, 'div', { class: 'prism-row is-stacked', attrs: { 'data-prism-control': 'wp.directorMood' } }, [
      makeEl(ctx, 'div', { class: 'prism-row-title-line' }, [
        makeEl(ctx, 'span', { class: 'prism-row-label', text: tx(ctx, 'wallpaper.directorMood', 'Director Mood') }),
        makeResetEl(ctx, 'wp.directorMood', 'auto', mood, slotKey, () => void persist({ enabled: true, activeSlotKey: slotKey, slot: slotKey, directorMood: 'auto' })),
      ]),
      buildSeg(ctx, 'mood', mood, [
        { value: 'auto', label: tx(ctx, 'wallpaper.moodAuto', 'Auto') },
        { value: 'editorial', label: tx(ctx, 'wallpaper.moodEditorial', 'Editorial') },
        { value: 'focus', label: tx(ctx, 'wallpaper.moodFocus', 'Focus') },
        { value: 'immersive', label: tx(ctx, 'wallpaper.moodImmersive', 'Immersive') },
      ], (v) => void persist({ enabled: true, activeSlotKey: slotKey, slot: slotKey, directorMood: v })),
    ]);

    const stageRow = makeEl(ctx, 'div', { class: 'prism-row is-stacked', attrs: { 'data-prism-control': 'wp.stage' } }, [
      makeEl(ctx, 'div', { class: 'prism-row-title-line' }, [
        makeEl(ctx, 'span', { class: 'prism-row-label', text: tx(ctx, 'wallpaper.stage', 'Stage Composition') }),
        makeResetEl(ctx, 'wp.stage', 'melt', stage, slotKey, () => void persist({ enabled: true, activeSlotKey: slotKey, slot: slotKey, stage: 'melt' })),
      ]),
      buildSeg(ctx, 'stage', stage, [
        { value: 'melt', label: tx(ctx, 'wallpaper.stageMelt', 'Melt') },
        { value: 'island', label: tx(ctx, 'wallpaper.stageIsland', 'Island') },
        { value: 'aperture', label: tx(ctx, 'wallpaper.stageAperture', 'Aperture') },
      ], (v) => void persist({ enabled: true, activeSlotKey: slotKey, slot: slotKey, stage: v })),
    ]);

    const coDef = slotKey === 'light' ? 0.66 : 0.52;
    const pct = (v) => `${Math.round(v * 100)}%`;
    const sliders = [
      {
        key: 'opacity', resetKey: 'wp.opacity', label: tx(ctx, 'wallpaper.opacity', 'Opacity / Exposure'),
        min: 0.05, max: 0.95, step: 0.01, defVal: slotKey === 'light' ? 0.3 : 0.36,
        value: clampNum(slotCfg.exposure ?? cfg.opacity, 0.05, 0.95, 0.36), fmt: pct,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, opacity: v, exposure: v }),
      },
      {
        key: 'blurPx', resetKey: 'wp.blurPx', label: tx(ctx, 'wallpaper.blurPx', 'Optical Blur'),
        min: 0, max: 24, step: 1, defVal: 0,
        value: Math.round(clampNum(slotCfg.blurPx ?? cfg.blurPx, 0, 24, 0)), fmt: (v) => `${Math.round(v)}px`,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, blurPx: Math.round(v) }),
      },
      {
        key: 'dimOverlay', resetKey: 'wp.dimOverlay', label: tx(ctx, 'wallpaper.dimOverlay', 'Dim Overlay'),
        min: 0, max: 0.85, step: 0.01, defVal: 0.45,
        value: clampNum(cfg.dimOverlay, 0, 0.85, 0.45), fmt: pct,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, dimOverlay: v }),
      },
      {
        key: 'convOverlay', resetKey: 'wp.convOverlay', label: tx(ctx, 'wallpaper.convOverlay', 'Conversation Scrim'),
        min: 0, max: 1, step: 0.01, defVal: coDef,
        value: cfg.convOverlay === null || cfg.convOverlay === undefined ? coDef : clampNum(cfg.convOverlay, 0, 1, coDef), fmt: pct,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, convOverlay: v }),
      },
      {
        key: 'scale', resetKey: 'wp.scale', label: tx(ctx, 'wallpaper.scale', 'Framing Scale'),
        min: 1, max: 1.25, step: 0.01, defVal: 1,
        value: clampNum(slotCfg.scale ?? cfg.scale, 1, 1.25, 1), fmt: pct,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, scale: Number(v.toFixed(2)) }),
      },
      {
        key: 'sat', resetKey: 'wp.sat', label: tx(ctx, 'wallpaper.sat', 'Color Saturation'),
        min: 0.5, max: 1.6, step: 0.05, defVal: 1,
        value: clampNum(slotCfg.sat ?? cfg.sat, 0.5, 1.6, 1), fmt: pct,
        buildPatch: (v, sk) => ({ activeSlotKey: sk, slot: sk, sat: Number(v.toFixed(2)) }),
      },
    ];

    const fitRow = makeEl(ctx, 'div', { class: 'prism-row is-stacked', attrs: { 'data-prism-control': 'wp.fit' } }, [
      makeEl(ctx, 'div', { class: 'prism-row-title-line' }, [
        makeEl(ctx, 'span', { class: 'prism-row-label', text: tx(ctx, 'wallpaper.fit', 'Media Fit') }),
        makeResetEl(ctx, 'wp.fit', 'cover', fit, slotKey, () => void persist({ activeSlotKey: slotKey, slot: slotKey, fit: 'cover' })),
      ]),
      buildSeg(ctx, 'fit', fit, [
        { value: 'cover', label: tx(ctx, 'wallpaper.fitCover', 'Cover') },
        { value: 'contain', label: tx(ctx, 'wallpaper.fitContain', 'Contain') },
      ], (v) => void persist({ activeSlotKey: slotKey, slot: slotKey, fit: v })),
    ]);

    const pauseRow = makeEl(ctx, 'div', { class: 'prism-row', attrs: { 'data-prism-control': 'wp.pauseOnBlur' } }, [
      makeEl(ctx, 'span', { class: 'prism-row-label', text: tx(ctx, 'wallpaper.pauseOnBlur', 'Pause Video on Window Blur') }),
      buildSwitch(ctx, 'prism-wp-pause-blur', pauseOnBlur, (nextVal) => {
        void persist({ pauseOnBlur: nextVal });
      }),
    ]);

    const body = makeEl(ctx, 'div', { class: 'wp-subtab-body', attrs: { 'data-subtab': 'optics' } }, [
      makeEl(ctx, 'section', { class: 'prism-group' }, [
        makeEl(ctx, 'h3', { class: 'prism-group-title', text: tx(ctx, 'wallpaper.opticsDirectorTitle', 'Director & Stage') }),
        moodRow,
        stageRow,
      ]),
      makeEl(ctx, 'section', { class: 'prism-group' }, [
        makeEl(ctx, 'h3', { class: 'prism-group-title', text: tx(ctx, 'wallpaper.opticsSlidersTitle', 'Optical Fine-Tuning') }),
        ...sliders.map((sp) => buildGhostSliderRow(ctx, sp, slotKey, persist)),
      ]),
      makeEl(ctx, 'section', { class: 'prism-group' }, [
        makeEl(ctx, 'h3', { class: 'prism-group-title', text: tx(ctx, 'wallpaper.opticsPlaybackTitle', 'Framing & Playback') }),
        fitRow,
        pauseRow,
      ]),
    ]);

    if (container && typeof container.appendChild === 'function' && body) {
      container.appendChild(body);
    }
    return body;
  }

  function getOpticsSearchItems(ctx) {
    const gOpt = tx(ctx, 'wallpaper.subtabOptics', 'Optics');
    const item = (key, labelKey, fb, kw) => ({
      id: `wallpaper:${key}`,
      tab: 'wallpaper',
      controlKey: key,
      selector: `[data-prism-control="${key}"]`,
      group: gOpt,
      label: tx(ctx, labelKey, fb),
      keywords: kw,
    });
    return [
      item('wp.directorMood', 'wallpaper.directorMood', 'Director Mood', 'director mood auto editorial focus immersive'),
      item('wp.stage', 'wallpaper.stage', 'Stage Composition', 'stage melt island aperture'),
      item('wp.opacity', 'wallpaper.opacity', 'Opacity / Exposure', 'opacity exposure brightness slider'),
      item('wp.blurPx', 'wallpaper.blurPx', 'Optical Blur', 'blur gaussian px slider'),
      item('wp.dimOverlay', 'wallpaper.dimOverlay', 'Dim Overlay', 'dim scrim overlay darkness slider'),
      item('wp.convOverlay', 'wallpaper.convOverlay', 'Conversation Scrim', 'conversation scrim readability overlay slider'),
      item('wp.scale', 'wallpaper.scale', 'Framing Scale', 'scale zoom framing slider'),
      item('wp.sat', 'wallpaper.sat', 'Color Saturation', 'saturation sat vivid color slider'),
      item('wp.fit', 'wallpaper.fit', 'Media Fit', 'fit cover contain aspect'),
      item('wp.pauseOnBlur', 'wallpaper.pauseOnBlur', 'Pause Video on Window Blur', 'pause blur video battery performance'),
    ];
  }

  const api = { renderOptics, getOpticsSearchItems };
  G.__agPrismDockWallpaperOptics = api;
  if (typeof globalThis !== 'undefined' && globalThis && globalThis !== G) {
    globalThis.__agPrismDockWallpaperOptics = api;
  }
  if (typeof window !== 'undefined' && window && window !== G) {
    window.__agPrismDockWallpaperOptics = api;
  }
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
