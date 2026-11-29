// Obsidian Prism Dock — Appearance Tab (Theme & Skin, Color & Atmosphere, Typography, Home & Motion)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const CLASSIC_CAPS = Object.freeze({
    palette: true, lightPreset: true, darkAura: true, accentTone: true, cornerStyle: true, logoInk: true,
  });

  const DEFAULTS = Object.freeze({
    themeOverride: 'auto', themeId: 'classic', palette: 'obsidian', darkAuraStyle: 'prism', darkAura: 'balanced',
    lightPreset: 'crystal', accentTone: 'follow', ambientIntensity: '100', cornerStyle: 'balanced', logoInk: 'accent',
    chatFont: 'default', chatFontCustom: '', codeFont: 'default', codeFontCustom: '',
    homeLayout: 'studio', homeGlow: true, homeRipple: true, convRipple: 'off',
    motionLevel: 'ultra', performanceMode: 'balanced', targetFps: '180',
    codeLigatures: false, ignoreReducedMotion: false,
  });

  const LEGACY_MAP = Object.freeze({
    palette: Object.freeze({ claude: 'warm' }),
    performanceMode: Object.freeze({ auto: 'balanced', eco: 'performance' }),
  });

  const cache = { manifestThemeId: '', manifest: null, manifestPendingId: '', dlcLoaded: false, dlcPending: false, dlcPacks: [] };

  function tx(ctx, key, fb) {
    if (ctx && typeof ctx.t === 'function') {
      try {
        const res = ctx.t(key);
        if (typeof res === 'string' && res.trim() && res !== key) return res;
      } catch {}
    }
    return fb;
  }

  function clearNode(el) { if (el) while (el.firstChild) el.removeChild(el.firstChild); }

  function mk(ctx, tag, attrs, children) {
    const a = attrs && typeof attrs === 'object' ? attrs : {};
    const node = typeof ctx?.el === 'function' ? ctx.el(tag, a) : null;
    if (!node) return null;
    if (a.class && node.className !== a.class) node.className = a.class;
    if (Array.isArray(children)) for (const ch of children) if (ch && typeof ch === 'object') node.appendChild(ch);
    return node;
  }

  function getCfg(ctx) {
    const st = ctx?.state && typeof ctx.state === 'object' ? ctx.state : {};
    return st.config && typeof st.config === 'object' ? st.config : st;
  }

  function valOf(cfg, key) {
    const raw = cfg[key];
    if (raw === undefined || raw === null) return DEFAULTS[key];
    if (typeof DEFAULTS[key] === 'boolean') return typeof raw === 'boolean' ? raw : raw === 'on' || raw === 'true' || raw === '1';
    const s = String(raw);
    const map = LEGACY_MAP[key];
    return map && Object.prototype.hasOwnProperty.call(map, s) ? map[s] : s;
  }

  function resolveTheme(ctx, cfg) {
    const ov = valOf(cfg, 'themeOverride');
    if (ov === 'dark' || ov === 'light') return ov;
    const st = ctx?.state || {};
    const cand = st.resolvedTheme || st.effectiveTheme || st.hostTheme || st.activeTheme || st.theme;
    if (cand === 'light' || cand === 'dark') return cand;
    try {
      const attr = typeof document !== 'undefined' ? document.documentElement?.getAttribute?.('data-ag-cs-theme') : '';
      if (attr === 'light' || attr === 'dark') return attr;
    } catch {}
    return 'dark';
  }

  function getManifest(ctx, themeId) {
    if (themeId === 'classic') return { id: 'classic', name: 'Obsidian Classic', capabilities: { ...CLASSIC_CAPS } };
    const st = ctx?.state;
    if (st?.themeManifest && typeof st.themeManifest === 'object' && (!st.themeManifest.id || st.themeManifest.id === themeId)) {
      return st.themeManifest;
    }
    if (cache.manifest && cache.manifestThemeId === themeId) return cache.manifest;
    return { id: themeId, name: themeId, capabilities: { ...CLASSIC_CAPS } };
  }

  function hasCap(themeId, manifest, capKey) {
    if (themeId === 'classic') return true;
    const caps = manifest?.capabilities;
    return !caps || typeof caps !== 'object' || !Object.prototype.hasOwnProperty.call(caps, capKey) || caps[capKey] !== false;
  }

  function listThemes(ctx, currentId) {
    const list = [{ value: 'classic', label: tx(ctx, 'appThemeClassic', 'Obsidian Classic') }];
    const seen = new Set(['classic']);
    const dlc = ctx?.state?.dlcState || ctx?.state?.dlc;
    const pool = [...(dlc?.installed || []), ...(dlc?.packs || []), ...cache.dlcPacks];
    for (const p of pool) {
      const id = typeof p?.id === 'string' ? p.id.trim() : '';
      if (!id || seen.has(id) || (p.kind && p.kind !== 'theme') || p.installed === false) continue;
      seen.add(id);
      list.push({ value: id, label: (typeof p.name === 'string' && p.name.trim()) ? p.name.trim() : id });
    }
    if (currentId && !seen.has(currentId)) list.push({ value: currentId, label: currentId });
    return list;
  }

  function patch(ctx, obj) {
    if (!ctx || typeof ctx.patchConfig !== 'function') return Promise.resolve(null);
    return Promise.resolve(ctx.patchConfig(obj)).catch(() => {
      ctx.toast?.(tx(ctx, 'statusOffline', 'Failed to save setting'), 'err');
      return null;
    });
  }

  function getUiKit(ctx) {
    return ctx?.uiKit || G.__agPrismDockUiKit || (typeof window !== 'undefined' ? window.__agPrismDockUiKit : null) || null;
  }

  function setThemeMode(ctx, v) {
    const mode = (v === 'dark' || v === 'light' || v === 'auto') ? v : 'auto';
    if (typeof ctx?.setThemeMode === 'function') {
      return Promise.resolve(ctx.setThemeMode(mode));
    }
    const win = ctx?.win || (typeof window !== 'undefined' ? window : G);
    if (typeof win?.__agPrismToggleTheme === 'function') {
      try {
        const res = win.__agPrismToggleTheme(mode);
        const store = G.__agPrismDockStore || win?.__agPrismDockStore;
        store?.syncFromShell?.({
          config: { ...getCfg(ctx), themeOverride: res?.themeOverride || mode },
          themeOverride: res?.themeOverride || mode,
          resolvedTheme: res?.effectiveTheme,
        });
        return Promise.resolve(res);
      } catch {}
    }
    return patch(ctx, { themeOverride: mode });
  }

  function syncAsync(ctx, themeId) {
    if (typeof ctx?.callDock !== 'function') return;
    const st = ctx.state && typeof ctx.state === 'object' ? ctx.state : null;
    if (themeId === 'classic') {
      cache.manifestThemeId = 'classic';
      cache.manifest = { id: 'classic', name: 'Obsidian Classic', capabilities: { ...CLASSIC_CAPS } };
    } else if (st?.themeManifest?.id === themeId) {
      cache.manifestThemeId = themeId;
      cache.manifest = st.themeManifest;
    } else if (cache.manifestThemeId !== themeId && cache.manifestPendingId !== themeId) {
      cache.manifestPendingId = themeId;
      void Promise.resolve(ctx.callDock('dlc-theme-manifest', { themeId })).then((res) => {
        if (cache.manifestPendingId === themeId) cache.manifestPendingId = '';
        if (res?.ok && res.manifest && typeof res.manifest === 'object') {
          cache.manifestThemeId = themeId; cache.manifest = res.manifest;
          if (st) st.themeManifest = res.manifest;
          ctx.refresh?.();
        }
      }).catch(() => { if (cache.manifestPendingId === themeId) cache.manifestPendingId = ''; });
    }
    if (!st?.dlcState && !st?.dlc && !cache.dlcLoaded && !cache.dlcPending) {
      cache.dlcPending = true;
      void Promise.resolve(ctx.callDock('dlc-state', {})).then((res) => {
        cache.dlcPending = false; cache.dlcLoaded = true;
        if (res?.ok) {
          const packs = Array.isArray(res.installed) ? res.installed : (Array.isArray(res.packs) ? res.packs : []);
          cache.dlcPacks = packs;
          if (st && !st.dlcState) st.dlcState = res;
          if (packs.some((p) => p?.kind === 'theme')) ctx.refresh?.();
        }
      }).catch(() => { cache.dlcPending = false; });
    }
  }

  function makeRow(ctx, key, label, ctrl, stacked, onReset) {
    const labelLine = mk(ctx, 'div', { class: 'ctrl-label-line' }, [mk(ctx, 'span', { class: 'ctrl-label', text: label })]);
    const kit = getUiKit(ctx);
    const resetCb = typeof onReset === 'function'
      ? onReset
      : (key === 'themeOverride' ? () => void setThemeMode(ctx, DEFAULTS.themeOverride) : undefined);
    if (kit && typeof kit.resetButton === 'function') {
      try {
        const btn = kit.resetButton(ctx, { key, defaultValue: DEFAULTS[key], value: valOf(getCfg(ctx), key), onReset: resetCb });
        if (btn && typeof btn === 'object') labelLine.appendChild(btn);
      } catch {}
    } else if (typeof ctx.renderResetDot === 'function') {
      try { const dot = ctx.renderResetDot(key, DEFAULTS[key], resetCb); if (dot && typeof dot === 'object') labelLine.appendChild(dot); } catch {}
    }
    return mk(ctx, 'div', { class: stacked ? 'ctrl-row is-stacked' : 'ctrl-row', 'data-prism-control': key, 'data-testid': `prism-dock-ctrl-${key}` }, [
      mk(ctx, 'div', { class: 'ctrl-label-wrap' }, [labelLine]),
      stacked ? ctrl : mk(ctx, 'div', { class: 'ctrl-action' }, ctrl ? [ctrl] : []),
    ]);
  }

  function makeSeg(ctx, key, cur, opts, onPick) {
    return mk(ctx, 'div', { class: 'seg-group', role: 'group', 'aria-label': key }, opts.map(([v, lbl]) => {
      const active = String(cur) === String(v);
      const b = mk(ctx, 'button', {
        type: 'button', class: active ? 'seg-btn is-active' : 'seg-btn', text: lbl,
        'aria-pressed': active ? 'true' : 'false', 'data-value': String(v), 'data-testid': `prism-dock-${key}-${v}`,
      });
      b.addEventListener('click', () => {
        if (typeof onPick === 'function') onPick(v);
        else void patch(ctx, { [key]: v });
      });
      return b;
    }));
  }

  function makeSwitch(ctx, key, checked) {
    const on = Boolean(checked);
    const b = mk(ctx, 'button', { type: 'button', class: 'prism-switch', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'data-testid': `prism-dock-${key}-switch` });
    b.addEventListener('click', () => void patch(ctx, { [key]: !on }));
    return b;
  }

  function makeSelect(ctx, key, cur, items, onPick) {
    const sel = mk(ctx, 'select', { class: 'prism-select', 'aria-label': key, 'data-testid': `prism-dock-${key}-select` }, items.map((it) => {
      const v = Array.isArray(it) ? it[0] : it.value;
      const l = Array.isArray(it) ? it[1] : it.label;
      return mk(ctx, 'option', { value: String(v), selected: String(v) === String(cur), text: l });
    }));
    sel.value = String(cur);
    sel.addEventListener('change', (ev) => {
      const next = ev?.target ? String(ev.target.value) : String(sel.value);
      if (typeof onPick === 'function') onPick(next);
      else void patch(ctx, { [key]: next });
    });
    return sel;
  }

  function makeCustomFont(ctx, key, cur, label, ph) {
    let last = String(cur || '');
    const inp = mk(ctx, 'input', {
      type: 'text', class: 'prism-input is-full', value: last, placeholder: ph, maxlength: '160',
      autocomplete: 'off', spellcheck: 'false', 'data-testid': `prism-dock-${key}-input`,
    });
    const commit = () => { const next = String(inp.value || '').trim().slice(0, 160); if (next !== last) { last = next; void patch(ctx, { [key]: next }); } };
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', (ev) => { if (ev?.key === 'Enter') { ev.preventDefault?.(); commit(); } });
    const btn = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, 'confirmOk', 'Apply'), 'data-testid': `prism-dock-${key}-apply` });
    btn.addEventListener('click', commit);
    return makeRow(ctx, key, label, mk(ctx, 'div', { style: { display: 'flex', gap: '6px', width: '100%' } }, [inp, btn]), true);
  }

  function makeGroup(ctx, secId, title, rows) {
    const kids = rows.filter(Boolean);
    if (!kids.length) return null;
    return mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': secId }, [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: title })]),
      ...kids,
    ]);
  }

  function render(container, ctx) {
    if (!container || !ctx) return;
    clearNode(container);
    const cfg = getCfg(ctx);
    const resolvedTheme = resolveTheme(ctx, cfg);
    const themeId = valOf(cfg, 'themeId') || 'classic';
    const manifest = getManifest(ctx, themeId);
    syncAsync(ctx, themeId);

    const onThemeChange = (nextId) => void patch(ctx, { themeId: nextId }).then(() => {
      if (nextId === 'classic') {
        cache.manifestThemeId = 'classic';
        cache.manifest = { id: 'classic', name: 'Obsidian Classic', capabilities: { ...CLASSIC_CAPS } };
        if (ctx.state) ctx.state.themeManifest = cache.manifest;
        ctx.refresh?.();
        return;
      }
      if (typeof ctx.callDock === 'function') {
        void Promise.resolve(ctx.callDock('dlc-theme-manifest', { themeId: nextId })).then((res) => {
          if (res?.ok && res.manifest) { cache.manifestThemeId = nextId; cache.manifest = res.manifest; if (ctx.state) ctx.state.themeManifest = res.manifest; }
          ctx.refresh?.();
        }).catch(() => ctx.refresh?.());
      }
    });

    const g1 = makeGroup(ctx, 'appearance-theme', tx(ctx, 'appGrpTheme', 'Theme & Skin'), [
      makeRow(ctx, 'themeOverride', tx(ctx, 'appThemeMode', 'Theme Mode'), makeSeg(ctx, 'themeOverride', valOf(cfg, 'themeOverride'), [
        ['auto', tx(ctx, 'appThemeAuto', 'Auto')], ['dark', tx(ctx, 'appThemeDark', 'Dark')], ['light', tx(ctx, 'appThemeLight', 'Light')],
      ], (v) => void setThemeMode(ctx, v)), true, () => void setThemeMode(ctx, DEFAULTS.themeOverride)),
      makeRow(ctx, 'themeId', tx(ctx, 'appThemeId', 'Theme Skin'), makeSelect(ctx, 'themeId', themeId, listThemes(ctx, themeId), onThemeChange)),
    ]);

    const opt = (id, fb) => tx(ctx, `ao.${id}`, fb);
    const colorRows = [];
    let hidden = 0;
    if (resolvedTheme === 'dark') {
      if (hasCap(themeId, manifest, 'palette')) {
        colorRows.push(makeRow(ctx, 'palette', tx(ctx, 'appPalette', 'Dark Palette'), makeSeg(ctx, 'palette', valOf(cfg, 'palette'), [['host', opt('host', 'Host')], ['obsidian', opt('obs', 'Obsidian')], ['warm', opt('warm', 'Warm')]]), true));
      } else hidden += 1;
      if (hasCap(themeId, manifest, 'darkAura')) {
        colorRows.push(makeRow(ctx, 'darkAuraStyle', tx(ctx, 'appDarkAuraStyle', 'Dark Aura Style'), makeSeg(ctx, 'darkAuraStyle', valOf(cfg, 'darkAuraStyle'), [['prism', opt('prism', 'Prism')], ['neon', opt('neon', 'Neon')]]), true));
        colorRows.push(makeRow(ctx, 'darkAura', tx(ctx, 'appDarkAura', 'Dark Aura'), makeSeg(ctx, 'darkAura', valOf(cfg, 'darkAura'), [['subtle', opt('subtle', 'Subtle')], ['balanced', opt('bal', 'Balanced')], ['vivid', opt('vivid', 'Vivid')]]), true));
      } else hidden += 2;
    } else if (hasCap(themeId, manifest, 'lightPreset')) {
      colorRows.push(makeRow(ctx, 'lightPreset', tx(ctx, 'appLightPreset', 'Light Preset'), makeSeg(ctx, 'lightPreset', valOf(cfg, 'lightPreset'), [['crystal', opt('crys', 'Crystal')], ['alabaster', opt('alab', 'Alabaster')]]), true));
    } else hidden += 1;

    if (hasCap(themeId, manifest, 'accentTone')) {
      colorRows.push(makeRow(ctx, 'accentTone', tx(ctx, 'appAccentTone', 'Accent Tone'), makeSeg(ctx, 'accentTone', valOf(cfg, 'accentTone'), [['follow', opt('follow', 'Follow')], ['cobalt', opt('cobalt', 'Cobalt')], ['iris', opt('iris', 'Iris')], ['amber', opt('amber', 'Amber')], ['mono', opt('mono', 'Mono')]]), true));
    } else hidden += 1;
    colorRows.push(makeRow(ctx, 'ambientIntensity', tx(ctx, 'appAmbient', 'Ambient Intensity'), makeSeg(ctx, 'ambientIntensity', valOf(cfg, 'ambientIntensity'), [['0', '0%'], ['35', '35%'], ['70', '70%'], ['100', '100%']]), true));
    if (hasCap(themeId, manifest, 'cornerStyle')) {
      colorRows.push(makeRow(ctx, 'cornerStyle', tx(ctx, 'appCornerStyle', 'Corner Style'), makeSeg(ctx, 'cornerStyle', valOf(cfg, 'cornerStyle'), [['sharp', opt('sharp', 'Sharp')], ['balanced', opt('bal', 'Balanced')], ['soft', opt('soft', 'Soft')]]), true));
    } else hidden += 1;
    if (hasCap(themeId, manifest, 'logoInk')) {
      colorRows.push(makeRow(ctx, 'logoInk', tx(ctx, 'appLogoInk', 'Logo Ink'), makeSeg(ctx, 'logoInk', valOf(cfg, 'logoInk'), [['accent', opt('accent', 'Accent')], ['foreground', opt('fg', 'Foreground')]]), true));
    } else hidden += 1;
    if (themeId !== 'classic' && hidden > 0) {
      colorRows.unshift(mk(ctx, 'div', { class: 'group-notice', text: tx(ctx, 'appThemeHiddenNote', 'Some classic color options are managed by the active theme pack; classic values are preserved.'), 'data-testid': 'prism-dock-theme-cap-notice' }));
    }
    const g2 = makeGroup(ctx, 'appearance-atmosphere', tx(ctx, 'appGrpAtmosphere', 'Color & Atmosphere'), colorRows);

    const chatFontVal = valOf(cfg, 'chatFont');
    const codeFontVal = valOf(cfg, 'codeFont');
    const g3 = makeGroup(ctx, 'appearance-typo', tx(ctx, 'appGrpTypo', 'Typography'), [
      makeRow(ctx, 'chatFont', tx(ctx, 'appChatFont', 'Chat Font'), makeSelect(ctx, 'chatFont', chatFontVal, [['default', opt('def', 'Default')], ['system-sans', opt('sysSans', 'System Sans')], ['noto-sans', 'Noto Sans'], ['inter', 'Inter'], ['harmony', 'HarmonyOS Sans'], ['custom', opt('custom', 'Custom')]])),
      chatFontVal === 'custom' ? makeCustomFont(ctx, 'chatFontCustom', valOf(cfg, 'chatFontCustom'), tx(ctx, 'appChatFontCustom', 'Custom Chat Font'), 'e.g. "Inter", "Noto Sans"') : null,
      makeRow(ctx, 'codeFont', tx(ctx, 'appCodeFont', 'Code Font'), makeSelect(ctx, 'codeFont', codeFontVal, [['default', opt('def', 'Default')], ['jetbrains', 'JetBrains Mono'], ['cascadia', 'Cascadia Code'], ['sfmono', 'SF Mono'], ['custom', opt('custom', 'Custom')]])),
      codeFontVal === 'custom' ? makeCustomFont(ctx, 'codeFontCustom', valOf(cfg, 'codeFontCustom'), tx(ctx, 'appCodeFontCustom', 'Custom Code Font'), 'e.g. "JetBrains Mono", "Fira Code"') : null,
    ]);

    const g4 = makeGroup(ctx, 'appearance-motion', tx(ctx, 'appGrpMotion', 'Home & Motion'), [
      makeRow(ctx, 'homeLayout', tx(ctx, 'appHomeLayout', 'Home Layout'), makeSeg(ctx, 'homeLayout', valOf(cfg, 'homeLayout'), [['studio', opt('studio', 'Studio')], ['classic', opt('classic', 'Classic')], ['off', opt('off', 'Off')]]), true),
      makeRow(ctx, 'homeGlow', tx(ctx, 'appHomeGlow', 'Home Glow'), makeSwitch(ctx, 'homeGlow', valOf(cfg, 'homeGlow'))),
      makeRow(ctx, 'homeRipple', tx(ctx, 'appHomeRipple', 'Home Ripple'), makeSwitch(ctx, 'homeRipple', valOf(cfg, 'homeRipple'))),
      makeRow(ctx, 'convRipple', tx(ctx, 'appConvRipple', 'Conversation Ripple'), makeSeg(ctx, 'convRipple', valOf(cfg, 'convRipple'), [['off', opt('off', 'Off')], ['subtle', opt('subtle', 'Subtle')], ['medium', opt('med', 'Medium')], ['full', opt('full', 'Full')]]), true),
      makeRow(ctx, 'motionLevel', tx(ctx, 'appMotionLevel', 'Motion Level'), makeSeg(ctx, 'motionLevel', valOf(cfg, 'motionLevel'), [['off', opt('off', 'Off')], ['subtle', opt('subtle', 'Subtle')], ['standard', opt('std', 'Standard')], ['ultra', opt('ultra', 'Ultra')]]), true),
      makeRow(ctx, 'performanceMode', tx(ctx, 'appPerfMode', 'Performance Mode'), makeSeg(ctx, 'performanceMode', valOf(cfg, 'performanceMode'), [['balanced', opt('bal', 'Balanced')], ['performance', opt('perf', 'Performance')], ['quality', opt('qual', 'Quality')]]), true),
      makeRow(ctx, 'targetFps', tx(ctx, 'appTargetFps', 'Target FPS'), makeSeg(ctx, 'targetFps', valOf(cfg, 'targetFps'), [['60', '60'], ['120', '120'], ['180', '180'], ['native', opt('native', 'Native')]]), true),
    ]);

    const adv = mk(ctx, 'details', { class: 'prism-fold', 'data-dock-section': 'appearance-advanced', 'data-testid': 'prism-dock-appearance-advanced' }, [
      mk(ctx, 'summary', { class: 'prism-fold-summary' }, [mk(ctx, 'span', { text: tx(ctx, 'appAdvTitle', 'Advanced') }), mk(ctx, 'span', { class: 'prism-fold-chevron', text: '▸', 'aria-hidden': 'true' })]),
      mk(ctx, 'div', { class: 'prism-fold-body' }, [
        makeRow(ctx, 'codeLigatures', tx(ctx, 'appCodeLigatures', 'Code Ligatures'), makeSwitch(ctx, 'codeLigatures', valOf(cfg, 'codeLigatures'))),
        makeRow(ctx, 'ignoreReducedMotion', tx(ctx, 'appIgnoreReducedMotion', 'Ignore Reduced Motion'), makeSwitch(ctx, 'ignoreReducedMotion', valOf(cfg, 'ignoreReducedMotion'))),
      ]),
    ]);

    for (const node of [g1, g2, g3, g4, adv]) if (node) container.appendChild(node);
  }

  function getSearchItems(ctx) {
    const s1 = tx(ctx, 'appGrpTheme', 'Theme & Skin'), s2 = tx(ctx, 'appGrpAtmosphere', 'Color & Atmosphere');
    const s3 = tx(ctx, 'appGrpTypo', 'Typography'), s4 = tx(ctx, 'appGrpMotion', 'Home & Motion'), s5 = tx(ctx, 'appAdvTitle', 'Advanced');
    const it = (key, section, tKey, fb, keywords) => {
      const title = tx(ctx, tKey, fb);
      return { id: `appearance:${key}`, key, tab: 'appearance', section, title, label: title, keywords };
    };
    return [
      it('themeOverride', s1, 'appThemeMode', 'Theme Mode', ['theme', 'dark', 'light', 'auto', 'override']),
      it('themeId', s1, 'appThemeId', 'Theme Skin', ['theme', 'skin', 'dlc', 'classic', 'pack']),
      it('palette', s2, 'appPalette', 'Dark Palette', ['palette', 'obsidian', 'warm', 'host', 'dark']),
      it('darkAuraStyle', s2, 'appDarkAuraStyle', 'Dark Aura Style', ['aura', 'prism', 'neon', 'glow']),
      it('darkAura', s2, 'appDarkAura', 'Dark Aura', ['aura', 'subtle', 'balanced', 'vivid']),
      it('lightPreset', s2, 'appLightPreset', 'Light Preset', ['light', 'crystal', 'alabaster']),
      it('accentTone', s2, 'appAccentTone', 'Accent Tone', ['accent', 'follow', 'cobalt', 'iris', 'amber', 'mono']),
      it('ambientIntensity', s2, 'appAmbient', 'Ambient Intensity', ['ambient', 'glow', '0', '35', '70', '100']),
      it('cornerStyle', s2, 'appCornerStyle', 'Corner Style', ['corner', 'radius', 'sharp', 'balanced', 'soft']),
      it('logoInk', s2, 'appLogoInk', 'Logo Ink', ['logo', 'ink', 'accent', 'foreground']),
      it('chatFont', s3, 'appChatFont', 'Chat Font', ['font', 'chat', 'typography', 'sans', 'noto', 'inter', 'harmony', 'custom']),
      it('chatFontCustom', s3, 'appChatFontCustom', 'Custom Chat Font', ['font', 'chat', 'custom']),
      it('codeFont', s3, 'appCodeFont', 'Code Font', ['font', 'code', 'jetbrains', 'cascadia', 'sfmono', 'custom']),
      it('codeFontCustom', s3, 'appCodeFontCustom', 'Custom Code Font', ['font', 'code', 'custom']),
      it('homeLayout', s4, 'appHomeLayout', 'Home Layout', ['home', 'layout', 'studio', 'classic', 'off']),
      it('homeGlow', s4, 'appHomeGlow', 'Home Glow', ['home', 'glow', 'halo']),
      it('homeRipple', s4, 'appHomeRipple', 'Home Ripple', ['home', 'ripple', 'water']),
      it('convRipple', s4, 'appConvRipple', 'Conversation Ripple', ['conversation', 'ripple', 'subtle', 'medium', 'full']),
      it('motionLevel', s4, 'appMotionLevel', 'Motion Level', ['motion', 'animation', 'off', 'subtle', 'standard', 'ultra']),
      it('performanceMode', s4, 'appPerfMode', 'Performance Mode', ['performance', 'balanced', 'quality', 'eco']),
      it('targetFps', s4, 'appTargetFps', 'Target FPS', ['fps', '60', '120', '180', 'native', 'refresh']),
      it('codeLigatures', s5, 'appCodeLigatures', 'Code Ligatures', ['ligatures', 'code', 'font', 'advanced']),
      it('ignoreReducedMotion', s5, 'appIgnoreReducedMotion', 'Ignore Reduced Motion', ['reduced', 'motion', 'accessibility', 'advanced']),
    ];
  }

  const mod = { render, getSearchItems };
  G.__agPrismDockModules = G.__agPrismDockModules || {};
  G.__agPrismDockModules.appearance = mod;
  if (typeof module === 'object' && module && module.exports) module.exports = mod;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
