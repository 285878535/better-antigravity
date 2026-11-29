// Obsidian Prism Dock — Wallpaper Tab (Sticky Strip, Gallery/Steam/Recent, Optics Ghost Sliders, Lifecycle)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const GOLDEN_WORLDS = Object.freeze([
    Object.freeze({ id: 'obsidian-caustics', tKey: 'wpWorldCaustics', fb: 'Obsidian Caustics', grad: 'linear-gradient(135deg,#0f1628 0%,#23498f 55%,#5b8ff9 100%)' }),
    Object.freeze({ id: 'daylight-blinds', tKey: 'wpWorldBlinds', fb: 'Daylight Blinds', grad: 'linear-gradient(135deg,#e5ecf6 0%,#c7d6ec 52%,#f4e6d2 100%)' }),
    Object.freeze({ id: 'liquid-mica', tKey: 'wpWorldMica', fb: 'Liquid Mica', grad: 'linear-gradient(135deg,#171c2b 0%,#3c4d73 50%,#8fa8d8 100%)' }),
    Object.freeze({ id: 'obsidian-facets', tKey: 'wpWorldFacets', fb: 'Obsidian Facets', grad: 'linear-gradient(135deg,#12131c 0%,#2b2f45 55%,#626c94 100%)' }),
    Object.freeze({ id: 'monolith-meridian', tKey: 'wpWorldMeridian', fb: 'Monolith Meridian', grad: 'linear-gradient(135deg,#161b26 0%,#36425c 50%,#c49a6c 100%)' }),
  ]);

  const MAX_CONCURRENT_THUMBS = 4;
  const THUMB_TIMEOUT_MS = 8000;
  const LOOPBACK_RE = /^(http:\/\/127\.0\.0\.1:\d{1,5})(?:\/|$)/i;

  const ui = { subtab: 'gallery', activeSlotKey: '', localFilter: 'all', steamCandidates: [], steamItems: [], hydrated: false, hydrating: false };
  const pool = { activeCount: 0, queue: [], queuedSet: new Set(), activeTasks: new Set(), observer: null, gen: 0 };

  function tx(ctx, key, fb) {
    if (ctx && typeof ctx.t === 'function') {
      try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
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

  function clamp(v, lo, hi, fb) { const n = Number(v); return !Number.isFinite(n) ? fb : n < lo ? lo : n > hi ? hi : n; }
  function baseName(p) { const s = String(p || '').trim(); const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\')); return i >= 0 ? s.slice(i + 1) : s; }

  function getWp(ctx) {
    const st = ctx?.state && typeof ctx.state === 'object' ? ctx.state : {};
    const wp = (st.wallpaper && typeof st.wallpaper === 'object') ? st.wallpaper
      : (st.wallpaperState && typeof st.wallpaperState === 'object' ? st.wallpaperState : {});
    return { st, wp, cfg: wp.config && typeof wp.config === 'object' ? wp.config : wp };
  }

  function resolveSlotKey(ctx, wp, cfg) {
    if (ui.activeSlotKey === 'dark' || ui.activeSlotKey === 'light') return ui.activeSlotKey;
    return (wp.activeSlotKey || cfg.activeSlotKey || ctx?.state?.resolvedTheme || ctx?.state?.theme) === 'light' ? 'light' : 'dark';
  }

  function getSlotCfg(cfg, slotKey) {
    const slots = cfg?.slots && typeof cfg.slots === 'object' ? cfg.slots : {};
    const raw = slots[cfg.syncLightDarkSlot && slots.dark ? 'dark' : slotKey] || slots[slotKey] || cfg.activeSlot || {};
    return raw && typeof raw === 'object' ? raw : {};
  }

  function resolveLoopbackBase(wp, cfg) {
    for (const raw of [wp.studioBaseUrl, cfg.studioBaseUrl, wp.mediaUrl, cfg.mediaUrl, cfg.slotMediaUrls?.dark, cfg.slotMediaUrls?.light]) {
      if (typeof raw !== 'string') continue;
      const s = raw.trim();
      if (!s || /^plugin:/i.test(s)) continue;
      const m = LOOPBACK_RE.exec(s);
      if (m && m[1]) return m[1];
    }
    const port = Number(wp.studioPort || cfg.studioPort || wp.diagnostics?.serverPort || 0);
    return Number.isInteger(port) && port > 0 && port <= 65535 ? `http://127.0.0.1:${port}` : '';
  }

  function buildThumbUrl(ctx, wp, cfg, route) {
    const base = resolveLoopbackBase(wp, cfg);
    if (!base || !LOOPBACK_RE.test(base)) return '';
    const rel = route.startsWith('/') ? route : `/${route}`;
    const tok = String(wp.uiToken || cfg.uiToken || ctx?.state?.uiToken || G.__SIDECAR_UI_TOKEN__ || '').trim();
    return tok ? `${base}${rel}${rel.includes('?') ? '&' : '?'}token=${encodeURIComponent(tok)}` : `${base}${rel}`;
  }

  function buildMasterUrl(wp, cfg, worldId) {
    const beauty = wp.masterAssets?.[worldId]?.beauty || cfg.masterAssets?.[worldId]?.beauty || '';
    if (typeof beauty === 'string' && LOOPBACK_RE.test(beauty.trim())) return beauty.trim();
    if (worldId === 'daylight-blinds') {
      const base = resolveLoopbackBase(wp, cfg);
      if (base) return `${base}/masters/daylight-blinds.avif`;
    }
    return '';
  }

  // IntersectionObserver lazy loader strictly capped at 4 concurrent image loads (zero hover video elements)
  function resetPool() {
    pool.gen += 1;
    if (pool.observer) try { pool.observer.disconnect(); } catch {}
    for (const t of pool.queue) t.cancelled = true;
    pool.queue.length = 0; pool.queuedSet.clear();
    for (const t of pool.activeTasks) {
      t.cancelled = true; t.settled = true;
      if (t.timerId !== null) { try { clearTimeout(t.timerId); } catch {} t.timerId = null; }
      if (t.img) try { t.img.removeAttribute('src'); } catch {}
    }
    pool.activeTasks.clear(); pool.activeCount = 0;
  }

  function finishTask(t) {
    if (!t || t.settled) return;
    t.settled = true;
    if (t.timerId !== null) { try { clearTimeout(t.timerId); } catch {} t.timerId = null; }
    if (pool.activeTasks.delete(t)) pool.activeCount = Math.max(0, pool.activeCount - 1);
    pumpQueue();
  }

  function pumpQueue() {
    while (pool.activeCount < MAX_CONCURRENT_THUMBS && pool.queue.length > 0) {
      const t = pool.queue.shift();
      pool.queuedSet.delete(t);
      if (!t || t.cancelled || t.started || t.settled || t.gen !== pool.gen) continue;
      if (t.card && !t.card.parentNode) { t.cancelled = true; continue; }
      t.started = true; pool.activeCount += 1; pool.activeTasks.add(t);
      t.timerId = setTimeout(() => { if (!t.settled && !t.cancelled) t.onFail(); }, THUMB_TIMEOUT_MS);
      t.img.src = t.url;
    }
  }

  function getObserver(scrollRoot) {
    if (typeof IntersectionObserver !== 'function') return null;
    if (pool.observer) return pool.observer;
    pool.observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const t = e.target?._prismThumbTask;
        if (!t || t.settled || t.cancelled || t.gen !== pool.gen) continue;
        if (e.isIntersecting) { if (!t.started && !pool.queuedSet.has(t)) { pool.queue.push(t); pool.queuedSet.add(t); } }
        else if (!t.started && pool.queuedSet.has(t)) { pool.queuedSet.delete(t); const i = pool.queue.indexOf(t); if (i >= 0) pool.queue.splice(i, 1); }
      }
      pumpQueue();
    }, { root: scrollRoot || null, rootMargin: '120px 0px', threshold: 0.01 });
    return pool.observer;
  }

  function attachThumb(ctx, host, url, cardEl, scrollRoot) {
    if (!url || !LOOPBACK_RE.test(url)) return;
    const img = mk(ctx, 'img', { class: 'wp-card-canvas', alt: '', decoding: 'async', loading: 'lazy', style: { objectFit: 'cover' } });
    const t = { card: cardEl || host, img, url, gen: pool.gen, started: false, settled: false, cancelled: false, timerId: null, onFail: null };
    const onFail = () => { finishTask(t); if (img.parentNode) img.parentNode.removeChild(img); };
    t.onFail = onFail;
    img.addEventListener('load', () => finishTask(t));
    img.addEventListener('error', onFail);
    host.appendChild(img);
    if (cardEl) cardEl._prismThumbTask = t;
    const obs = getObserver(scrollRoot);
    if (obs && cardEl) obs.observe(cardEl);
    else { pool.queue.push(t); pool.queuedSet.add(t); setTimeout(pumpQueue, 0); }
  }

  function syncResp(ctx, res) {
    if (!res || typeof res !== 'object') return;
    if (ctx?.state && typeof ctx.state === 'object') {
      const next = { ...(ctx.state.wallpaper && typeof ctx.state.wallpaper === 'object' ? ctx.state.wallpaper : {}) };
      if (res.config && typeof res.config === 'object') { next.config = res.config; Object.assign(next, res.config); }
      if (res.steam && typeof res.steam === 'object') next.steam = res.steam;
      if (res.diagnostics && typeof res.diagnostics === 'object') next.diagnostics = res.diagnostics;
      if (typeof res.studioBaseUrl === 'string' && res.studioBaseUrl) next.studioBaseUrl = res.studioBaseUrl;
      if (res.masterAssets && typeof res.masterAssets === 'object') next.masterAssets = res.masterAssets;
      ctx.state.wallpaper = next;
    }
    if (Array.isArray(res.items)) ui.steamItems = res.items;
    else if (Array.isArray(res.steam?.items)) ui.steamItems = res.steam.items;
    if (Array.isArray(res.candidates)) ui.steamCandidates = res.candidates;
    else if (Array.isArray(res.roots)) ui.steamCandidates = res.roots;
  }

  async function callWp(ctx, action, payload, opts) {
    if (typeof ctx?.callWallpaper !== 'function') return { ok: false, error: 'wallpaper_rpc_unavailable' };
    try {
      const res = await ctx.callWallpaper(action, payload || {});
      if (res && res.ok !== false) syncResp(ctx, res);
      else if (res?.error && !opts?.silentError) ctx.toast?.(String(res.error), 'err');
      if (!opts?.skipRefresh) ctx.refresh?.();
      return res;
    } catch (err) {
      if (!opts?.silentError) ctx.toast?.(tx(ctx, 'statusOffline', 'Wallpaper action failed'), 'err');
      return { ok: false, error: String(err?.message || err) };
    }
  }

  function hydrateOnce(ctx, wp) {
    if (ui.hydrated || ui.hydrating || typeof ctx?.callWallpaper !== 'function') return;
    if (wp && (wp.slots || wp.config)) { ui.hydrated = true; return; }
    ui.hydrating = true;
    void callWp(ctx, 'get-state', {}, { silentError: true }).finally(() => { ui.hydrating = false; ui.hydrated = true; });
  }

  function activeTitle(ctx, slotCfg, cfg, steamItems) {
    const src = slotCfg?.source || {};
    if (src.kind === 'steam' && src.steamId) return steamItems.find((it) => String(it.id) === String(src.steamId))?.title || `Steam #${src.steamId}`;
    if (src.kind === 'local' && src.path) return baseName(src.path);
    const w = GOLDEN_WORLDS.find((x) => x.id === src.builtinId) || GOLDEN_WORLDS[0];
    return (src.kind === 'builtin' || !cfg.mediaPath) ? tx(ctx, w.tKey, w.fb) : (baseName(cfg.mediaPath) || tx(ctx, w.tKey, w.fb));
  }

  function makeSeg(ctx, pfx, cur, opts, onPick, compact) {
    return mk(ctx, 'div', { class: compact ? 'seg-group is-compact' : 'seg-group', role: 'group' }, opts.map(([v, lbl]) => {
      const active = String(cur) === String(v);
      const b = mk(ctx, 'button', {
        type: 'button', class: active ? 'seg-btn is-active' : 'seg-btn', text: lbl,
        'aria-pressed': active ? 'true' : 'false', 'data-value': String(v), 'data-testid': `prism-wp-${pfx}-${v}`,
      });
      b.addEventListener('click', () => onPick(v));
      return b;
    }));
  }

  function makeSwitch(ctx, tid, checked, onToggle) {
    const on = Boolean(checked);
    const b = mk(ctx, 'button', { type: 'button', class: 'prism-switch', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'data-testid': tid });
    b.addEventListener('click', () => onToggle(!on));
    return b;
  }

  function buildStickyTop(ctx, cfg, slotKey, slotCfg, steamItems) {
    const w = GOLDEN_WORLDS.find((x) => x.id === slotCfg?.source?.builtinId) || GOLDEN_WORLDS[0];
    const name = activeTitle(ctx, slotCfg, cfg, steamItems);
    const slotSeg = makeSeg(ctx, 'slot', slotKey, [['dark', tx(ctx, 'wpSlotDark', 'Dark')], ['light', tx(ctx, 'wpSlotLight', 'Light')]], (v) => {
      ui.activeSlotKey = v;
      if (ctx.state?.wallpaper) ctx.state.wallpaper.activeSlotKey = v;
      ctx.refresh?.();
    }, true);
    return mk(ctx, 'div', { class: 'dock-group is-subdominant', 'data-testid': 'prism-wp-sticky', style: { position: 'sticky', top: '0', zIndex: '4' } }, [
      mk(ctx, 'div', { class: 'ctrl-row', 'data-prism-control': 'wp.enabled' }, [
        mk(ctx, 'div', { class: 'ctrl-label-wrap' }, [mk(ctx, 'span', { class: 'ctrl-label', text: tx(ctx, 'wpMasterEnable', 'Enable Wallpaper') })]),
        mk(ctx, 'div', { class: 'ctrl-action' }, [makeSwitch(ctx, 'prism-wp-master-enabled', Boolean(cfg.enabled), (v) => void callWp(ctx, 'save-config', { enabled: v }))]),
      ]),
      mk(ctx, 'div', { class: 'wp-current-strip', 'data-testid': 'prism-wp-current-strip', 'data-slot': slotKey }, [
        mk(ctx, 'div', { class: 'wp-thumb-mini', style: { backgroundImage: w.grad }, 'aria-hidden': 'true' }),
        mk(ctx, 'div', { class: 'wp-strip-meta' }, [
          mk(ctx, 'div', { class: 'wp-strip-top' }, [mk(ctx, 'span', { class: 'wp-strip-name', text: name, title: name }), slotSeg]),
          mk(ctx, 'div', { class: 'ctrl-row', 'data-prism-control': 'wp.syncLightDarkSlot' }, [
            mk(ctx, 'span', { class: 'ctrl-desc', text: tx(ctx, 'wpSlotSync', 'Sync Dark / Light Slot') }),
            makeSwitch(ctx, 'prism-wp-sync-slots', Boolean(cfg.syncLightDarkSlot), (v) => void callWp(ctx, 'save-config', { syncLightDarkSlot: v })),
          ]),
        ]),
      ]),
      mk(ctx, 'div', { class: 'dock-subtabs', 'data-testid': 'prism-wp-subtabs' }, [
        makeSeg(ctx, 'subtab', ui.subtab, [['gallery', tx(ctx, 'wpSubGallery', 'Gallery')], ['optics', tx(ctx, 'wpSubOptics', 'Optics')]], (v) => {
          if (ui.subtab !== v) { ui.subtab = v; ctx.refresh?.(); }
        }),
      ]),
    ]);
  }

  function buildCard(ctx, o, scrollRoot) {
    const btn = mk(ctx, 'button', {
      type: 'button', class: o.selected ? 'wp-card is-selected' : 'wp-card',
      'aria-pressed': o.selected ? 'true' : 'false', 'aria-label': o.title,
      'data-wp-kind': o.kind || '', 'data-wp-id': String(o.id || ''), 'data-testid': o.testId || '',
      style: o.grad ? { backgroundImage: o.grad } : null,
    });
    btn.addEventListener('click', o.onSelect);
    if (o.thumbUrl) attachThumb(ctx, btn, o.thumbUrl, btn, scrollRoot);
    const tags = [];
    if (o.badge) tags.push(mk(ctx, 'span', { class: 'wp-card-tag', text: o.badge }));
    if (typeof o.onFav === 'function') {
      const f = mk(ctx, 'button', { type: 'button', class: 'wp-card-tag', text: o.fav ? '★' : '☆', 'aria-label': 'Favorite', 'aria-pressed': o.fav ? 'true' : 'false' });
      f.addEventListener('click', (ev) => { ev.stopPropagation?.(); o.onFav(); });
      tags.push(f);
    }
    if (typeof o.onRemove === 'function') {
      const r = mk(ctx, 'button', { type: 'button', class: 'wp-card-tag', text: '×', 'aria-label': 'Remove' });
      r.addEventListener('click', (ev) => { ev.stopPropagation?.(); o.onRemove(); });
      tags.push(r);
    }
    btn.appendChild(mk(ctx, 'div', { class: 'wp-card-overlay' }, [
      mk(ctx, 'span', { class: 'wp-card-title', text: o.title, title: o.title }),
      mk(ctx, 'div', { style: { display: 'flex', gap: '3px', flexShrink: '0' } }, tags),
    ]));
    return btn;
  }

  function buildGallery(ctx, wp, cfg, slotKey, slotCfg, steamItems, scrollRoot) {
    const src = slotCfg?.source || {};
    const favSet = new Set(Array.isArray(cfg.library?.favorites) ? cfg.library.favorites : []);
    const recent = Array.isArray(cfg.library?.recent) ? cfg.library.recent : [];

    const worldCard = (w, tid) => buildCard(ctx, {
      kind: 'builtin', id: w.id, title: tx(ctx, w.tKey, w.fb), grad: w.grad, thumbUrl: buildMasterUrl(wp, cfg, w.id),
      selected: src.kind === 'builtin' && src.builtinId === w.id, fav: favSet.has(`builtin:${w.id}`), testId: tid || '',
      onSelect: () => void callWp(ctx, 'save-config', { enabled: true, activeSlotKey: slotKey, slot: slotKey, source: { kind: 'builtin', builtinId: w.id } }),
      onFav: () => void callWp(ctx, 'toggle-favorite', { key: `builtin:${w.id}` }),
    }, scrollRoot);

    const recentCard = (it, allowRemove) => buildCard(ctx, {
      kind: 'recent', id: it.id, title: it.name || baseName(it.path),
      thumbUrl: it.kind === 'video' ? '' : buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/recent/${encodeURIComponent(it.id)}`),
      badge: it.kind === 'video' ? 'Video' : 'Image', selected: src.kind === 'local' && src.path === it.path,
      fav: favSet.has(`recent:${it.id}`), testId: allowRemove ? `prism-wp-recent-${it.id}` : '',
      onSelect: () => void callWp(ctx, 'select-recent', { id: it.id, slot: slotKey, autoEnable: true }),
      onFav: () => void callWp(ctx, 'toggle-favorite', { key: `recent:${it.id}` }),
      ...(allowRemove ? { onRemove: () => void callWp(ctx, 'remove-recent', { id: it.id }) } : {}),
    }, scrollRoot);

    const steamCard = (it, tid) => {
      const id = String(it.id || '');
      return buildCard(ctx, {
        kind: 'steam', id, title: it.title || `Steam #${id}`,
        thumbUrl: it.hasPreview !== false ? buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/steam-thumb/${encodeURIComponent(id)}`) : '',
        badge: (it.type === 'video' || it.playable) ? 'Video' : 'Cover',
        selected: src.kind === 'steam' && String(src.steamId) === id, fav: favSet.has(`steam:${id}`), testId: tid || '',
        onSelect: () => void callWp(ctx, 'select-steam', { workshopId: id, id, slot: slotKey, autoEnable: true }),
        onFav: () => void callWp(ctx, 'toggle-favorite', { key: `steam:${id}` }),
      }, scrollRoot);
    };

    const worldsGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-worlds', 'data-prism-control': 'wp.gallery' }, [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpCuratedWorlds', 'Curated Golden Worlds') })]),
      mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-worlds-grid' }, GOLDEN_WORLDS.map((w) => worldCard(w, `prism-wp-world-${w.id}`))),
    ]);

    const pathInp = mk(ctx, 'input', {
      type: 'text', class: 'prism-input is-full', value: src.kind === 'local' ? String(src.path || '') : '',
      placeholder: tx(ctx, 'wpPathPlaceholder', 'Paste local image or video path...'), autocomplete: 'off', spellcheck: 'false', 'data-testid': 'prism-wp-local-path',
    });
    const applyPath = () => {
      const p = String(pathInp.value || '').trim();
      if (!p) { ctx.toast?.(tx(ctx, 'wpPathPlaceholder', 'Enter a media path first'), 'warn'); return; }
      void callWp(ctx, 'save-config', { enabled: true, activeSlotKey: slotKey, slot: slotKey, source: { kind: 'local', path: p } });
    };
    pathInp.addEventListener('keydown', (ev) => { if (ev?.key === 'Enter') { ev.preventDefault?.(); applyPath(); } });
    const pickBtn = mk(ctx, 'button', { type: 'button', class: 'btn-primary', text: tx(ctx, 'wpPickFile', 'Pick Local File'), 'data-testid': 'prism-wp-pick-btn' });
    pickBtn.addEventListener('click', () => void callWp(ctx, 'pick-media', { autoEnable: true, slot: slotKey }));
    const applyBtn = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, 'wpApplyPath', 'Apply'), 'data-testid': 'prism-wp-apply-path-btn' });
    applyBtn.addEventListener('click', applyPath);
    const localGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-local', 'data-prism-control': 'wp.local' }, [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpLocalImport', 'Local Media') }), pickBtn]),
      mk(ctx, 'div', { style: { display: 'flex', gap: '6px' } }, [pathInp, applyBtn]),
    ]);

    const steamInp = mk(ctx, 'input', {
      type: 'text', class: 'prism-input is-full', value: String(cfg.steam?.authorizedRoot || wp.steam?.authorizedRoot || ''),
      placeholder: 'Steam workshop/content/431960...', autocomplete: 'off', spellcheck: 'false', 'data-testid': 'prism-wp-steam-root',
    });
    const sBtn = (tid, tKey, fb, fn) => { const b = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, tKey, fb), 'data-testid': tid }); b.addEventListener('click', fn); return b; };
    const steamKids = [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpSteamTitle', 'Steam Workshop') })]),
      steamInp,
      mk(ctx, 'div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, [
        sBtn('prism-wp-steam-detect', 'wpSteamDetect', 'Detect Steam', () => void callWp(ctx, 'detect-steam', {}).then((res) => {
          const cands = res?.candidates || res?.roots || [];
          ui.steamCandidates = Array.isArray(cands) ? cands : [];
          if (!ui.steamCandidates.length) ctx.toast?.(tx(ctx, 'wpSteamEmpty', 'No Steam library found'), 'warn');
          ctx.refresh?.();
        })),
        sBtn('prism-wp-steam-authorize', 'wpSteamAuth', 'Authorize', () => void callWp(ctx, 'authorize-steam', { path: String(steamInp.value || '').trim() })),
        sBtn('prism-wp-steam-scan', 'wpSteamScan', 'Scan', () => void callWp(ctx, 'scan-steam', {})),
      ]),
    ];
    for (const cand of ui.steamCandidates) {
      const rp = typeof cand === 'string' ? cand : String(cand?.root || cand?.path || '');
      if (!rp) continue;
      const u = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, 'wpSteamAuth', 'Authorize') });
      u.addEventListener('click', () => void callWp(ctx, 'authorize-steam', { path: rp }));
      steamKids.push(mk(ctx, 'div', { class: 'ctrl-row' }, [mk(ctx, 'span', { class: 'ctrl-desc', text: rp, title: rp }), u]));
    }
    if (steamItems.length) {
      steamKids.push(mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-steam-grid' }, steamItems.slice(0, 60).map((it) => steamCard(it, `prism-wp-steam-item-${it.id}`))));
    }
    const steamGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-steam', 'data-prism-control': 'wp.steam' }, steamKids);

    const listCards = ui.localFilter === 'favorites'
      ? [
          ...GOLDEN_WORLDS.filter((w) => favSet.has(`builtin:${w.id}`)).map((w) => worldCard(w)),
          ...recent.filter((it) => favSet.has(`recent:${it.id}`)).map((it) => recentCard(it, false)),
          ...steamItems.filter((it) => favSet.has(`steam:${it.id}`)).map((it) => steamCard(it)),
        ]
      : recent.map((it) => recentCard(it, true));

    const recentGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-recent', 'data-prism-control': 'wp.recent' }, [
      mk(ctx, 'div', { class: 'group-head' }, [
        mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpRecentTitle', 'Recent & Favorites') }),
        makeSeg(ctx, 'recent-filter', ui.localFilter, [['all', tx(ctx, 'wpRecentTitle', 'Recent')], ['favorites', '★']], (v) => { ui.localFilter = v; ctx.refresh?.(); }, true),
      ]),
      listCards.length
        ? mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-recent-grid' }, listCards)
        : mk(ctx, 'div', { class: 'empty-state-muted', text: ui.localFilter === 'favorites' ? 'No favorites yet.' : 'No recent wallpapers yet.' }),
    ]);

    return [worldsGroup, localGroup, steamGroup, recentGroup];
  }

  function buildGhostSlider(ctx, sp, slotKey) {
    const valEl = mk(ctx, 'span', { class: 'slider-val', text: sp.fmt(sp.val) });
    const lblLine = mk(ctx, 'div', { class: 'ctrl-label-line' }, [mk(ctx, 'span', { class: 'ctrl-label', text: sp.label })]);
    const rangeEl = mk(ctx, 'input', {
      type: 'range', class: 'prism-slider', min: String(sp.min), max: String(sp.max), step: String(sp.step), value: String(sp.val),
      'aria-label': sp.label, 'data-testid': `prism-wp-slider-${sp.key}`,
    });
    if (typeof ctx.renderResetDot === 'function') {
      try {
        const dot = ctx.renderResetDot(sp.key, sp.defVal, (v) => {
          rangeEl.value = String(v); valEl.textContent = sp.fmt(v);
          void callWp(ctx, 'save-config', sp.patch(v, slotKey), { skipRefresh: true });
        });
        if (dot && typeof dot === 'object') lblLine.appendChild(dot);
      } catch {}
    }
    const rowEl = mk(ctx, 'div', { class: 'ctrl-row is-stacked', 'data-prism-control': `wp.${sp.key}`, 'data-testid': `prism-dock-ctrl-wp-${sp.key}` }, [
      mk(ctx, 'div', { class: 'slider-head' }, [lblLine, valEl]), rangeEl,
    ]);
    let lastSent = Number(sp.val);
    const commit = (raw) => {
      const next = clamp(raw !== undefined ? raw : rangeEl.value, sp.min, sp.max, sp.defVal);
      valEl.textContent = sp.fmt(next);
      if (next === lastSent) return;
      lastSent = next;
      void callWp(ctx, 'save-config', sp.patch(next, slotKey), { skipRefresh: true });
    };
    rangeEl.addEventListener('input', () => {
      const next = clamp(rangeEl.value, sp.min, sp.max, sp.defVal);
      valEl.textContent = sp.fmt(next);
      try { G.__agPrismWallpaper?.previewVisualVars?.({ [sp.key]: next }); } catch {}
    });
    if (typeof ctx.bindGhostSlider === 'function') ctx.bindGhostSlider(rowEl, rangeEl, (v) => commit(v));
    else rangeEl.addEventListener('change', () => commit(rangeEl.value));
    return rowEl;
  }

  function buildOptics(ctx, cfg, slotKey, slotCfg) {
    const mood = ['auto', 'editorial', 'focus', 'immersive'].includes(slotCfg.directorMood) ? slotCfg.directorMood : 'auto';
    const stage = ['melt', 'island', 'aperture'].includes(slotCfg.stage) ? slotCfg.stage : 'melt';
    const fit = (slotCfg.fit || cfg.fit) === 'contain' ? 'contain' : 'cover';
    const coDef = slotKey === 'light' ? 0.66 : 0.52;
    const pct = (v) => `${Math.round(v * 100)}%`;

    const dirGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-director' }, [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpOpticsMood', 'Director & Stage') })]),
      mk(ctx, 'div', { class: 'ctrl-row is-stacked', 'data-prism-control': 'wp.directorMood' }, [
        mk(ctx, 'span', { class: 'ctrl-label', text: tx(ctx, 'wpOpticsMood', 'Director Mood') }),
        makeSeg(ctx, 'mood', mood, [['auto', tx(ctx, 'wpMoodAuto', 'Auto')], ['editorial', tx(ctx, 'wpMoodEditorial', 'Editorial')], ['focus', tx(ctx, 'wpMoodFocus', 'Focus')], ['immersive', tx(ctx, 'wpMoodImmersive', 'Immersive')]], (v) => void callWp(ctx, 'save-config', { enabled: true, activeSlotKey: slotKey, slot: slotKey, directorMood: v })),
      ]),
      mk(ctx, 'div', { class: 'ctrl-row is-stacked', 'data-prism-control': 'wp.stage' }, [
        mk(ctx, 'span', { class: 'ctrl-label', text: tx(ctx, 'wpOpticsStage', 'Stage') }),
        makeSeg(ctx, 'stage', stage, [['melt', tx(ctx, 'wpStageMelt', 'Melt')], ['island', tx(ctx, 'wpStageIsland', 'Island')], ['aperture', tx(ctx, 'wpStageAperture', 'Aperture')]], (v) => void callWp(ctx, 'save-config', { enabled: true, activeSlotKey: slotKey, slot: slotKey, stage: v })),
      ]),
    ]);

    const sliders = [
      { key: 'opacity', label: tx(ctx, 'wpOpacity', 'Opacity'), min: 0.05, max: 0.95, step: 0.01, defVal: slotKey === 'light' ? 0.3 : 0.36, val: clamp(slotCfg.exposure ?? cfg.opacity, 0.05, 0.95, 0.36), fmt: pct, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, opacity: v, exposure: v }) },
      { key: 'blurPx', label: tx(ctx, 'wpBlur', 'Blur'), min: 0, max: 24, step: 1, defVal: 0, val: Math.round(clamp(slotCfg.blurPx ?? cfg.blurPx, 0, 24, 0)), fmt: (v) => `${Math.round(v)}px`, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, blurPx: Math.round(v) }) },
      { key: 'dimOverlay', label: tx(ctx, 'wpDim', 'Dim Overlay'), min: 0, max: 0.85, step: 0.01, defVal: 0.45, val: clamp(cfg.dimOverlay, 0, 0.85, 0.45), fmt: pct, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, dimOverlay: v }) },
      { key: 'convOverlay', label: tx(ctx, 'wpConvOverlay', 'Conversation Scrim'), min: 0, max: 1, step: 0.01, defVal: coDef, val: cfg.convOverlay == null ? coDef : clamp(cfg.convOverlay, 0, 1, coDef), fmt: pct, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, convOverlay: v }) },
      { key: 'scale', label: tx(ctx, 'wpScale', 'Scale'), min: 1, max: 1.25, step: 0.01, defVal: 1, val: clamp(slotCfg.scale ?? cfg.scale, 1, 1.25, 1), fmt: pct, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, scale: Number(v.toFixed(2)) }) },
      { key: 'sat', label: tx(ctx, 'wpSaturation', 'Saturation'), min: 0.5, max: 1.6, step: 0.05, defVal: 1, val: clamp(slotCfg.sat ?? cfg.sat, 0.5, 1.6, 1), fmt: pct, patch: (v, sk) => ({ activeSlotKey: sk, slot: sk, sat: Number(v.toFixed(2)) }) },
    ];

    const sliderGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-optics' }, [
      mk(ctx, 'div', { class: 'group-head' }, [mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpSubOptics', 'Optics') })]),
      ...sliders.map((s) => buildGhostSlider(ctx, s, slotKey)),
    ]);

    const playGroup = mk(ctx, 'section', { class: 'dock-group', 'data-dock-section': 'wp-playback' }, [
      mk(ctx, 'div', { class: 'ctrl-row is-stacked', 'data-prism-control': 'wp.fit' }, [
        mk(ctx, 'span', { class: 'ctrl-label', text: tx(ctx, 'wpFit', 'Fit') }),
        makeSeg(ctx, 'fit', fit, [['cover', tx(ctx, 'wpFitCover', 'Cover')], ['contain', tx(ctx, 'wpFitContain', 'Contain')]], (v) => void callWp(ctx, 'save-config', { activeSlotKey: slotKey, slot: slotKey, fit: v })),
      ]),
      mk(ctx, 'div', { class: 'ctrl-row', 'data-prism-control': 'wp.pauseOnBlur' }, [
        mk(ctx, 'span', { class: 'ctrl-label', text: tx(ctx, 'wpPauseBlur', 'Pause on Window Blur') }),
        makeSwitch(ctx, 'prism-wp-pause-blur', cfg.pauseOnBlur !== false, (v) => void callWp(ctx, 'save-config', { pauseOnBlur: v })),
      ]),
    ]);

    return [dirGroup, sliderGroup, playGroup];
  }

  function openDisableModal(ctx) {
    const cb = mk(ctx, 'input', { type: 'checkbox', checked: false, 'data-testid': 'prism-wp-disable-clear-cache' });
    const desc = tx(ctx, 'wpDisableDesc', 'Disabling Wallpaper releases media streams and hides this tab. You can re-enable it anytime in System.');
    const content = mk(ctx, 'div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, [
      mk(ctx, 'p', { class: 'modal-desc', text: desc }),
      mk(ctx, 'label', { class: 'modal-check-row' }, [cb, mk(ctx, 'span', { text: tx(ctx, 'wpDisableClearCache', 'Also clear local thumbnail & media cache') })]),
    ]);
    const onConfirm = async () => {
      if (typeof ctx.callDock !== 'function') return;
      const res = await ctx.callDock('module-disable', { moduleId: 'wallpaper', clearCache: Boolean(cb.checked) });
      if (res && res.ok !== false) { ctx.toast?.(tx(ctx, 'statusSaved', 'Wallpaper disabled and tab hidden'), 'ok'); ctx.switchTab?.('appearance'); ctx.refresh?.(); }
      else ctx.toast?.(String(res?.error || tx(ctx, 'statusOffline', 'Failed to disable module')), 'err');
    };
    if (typeof ctx.openModal === 'function') {
      ctx.openModal({ title: tx(ctx, 'wpDisableTitle', 'Disable Wallpaper & Hide Tab'), content, body: desc, confirmText: tx(ctx, 'wpDisableBtn', 'Disable Wallpaper & Hide Tab'), cancelText: tx(ctx, 'confirmCancel', 'Cancel'), danger: true, onConfirm });
    } else void onConfirm();
  }

  function buildFooter(ctx) {
    const btn = mk(ctx, 'button', { type: 'button', class: 'btn-danger-quiet', text: tx(ctx, 'wpDisableBtn', 'Disable Wallpaper & Hide Tab'), 'data-testid': 'prism-wp-disable-btn' });
    btn.addEventListener('click', () => openDisableModal(ctx));
    return mk(ctx, 'footer', { class: 'dock-footer-note', 'data-prism-control': 'wp.disableModule', 'data-testid': 'prism-wp-quiet-footer' }, [
      mk(ctx, 'span', { class: 'dock-footer-text', text: tx(ctx, 'wpDisableDesc', 'Wallpaper is an optional module. Disable to hide this tab and free resources.') }),
      btn,
    ]);
  }

  function render(container, ctx) {
    if (!container || !ctx) return;
    resetPool();
    clearNode(container);
    const { wp, cfg } = getWp(ctx);
    hydrateOnce(ctx, wp);
    if (ctx.state?.activeSubtab === 'gallery' || ctx.state?.activeSubtab === 'optics') ui.subtab = ctx.state.activeSubtab;
    const slotKey = resolveSlotKey(ctx, wp, cfg);
    const slotCfg = getSlotCfg(cfg, slotKey);
    const steamItems = Array.isArray(wp.steam?.items) && wp.steam.items.length ? wp.steam.items : ui.steamItems;
    const scrollRoot = container.closest ? container.closest('.dock-main') : null;
    container.appendChild(buildStickyTop(ctx, cfg, slotKey, slotCfg, steamItems));
    for (const sec of (ui.subtab === 'optics' ? buildOptics(ctx, cfg, slotKey, slotCfg) : buildGallery(ctx, wp, cfg, slotKey, slotCfg, steamItems, scrollRoot))) {
      if (sec) container.appendChild(sec);
    }
    container.appendChild(buildFooter(ctx));
  }

  function getSearchItems(ctx) {
    const gGal = tx(ctx, 'wpSubGallery', 'Gallery'), gOpt = tx(ctx, 'wpSubOptics', 'Optics');
    const it = (key, subtab, section, tKey, fb, keywords) => {
      const title = tx(ctx, tKey, fb);
      return { id: `wallpaper:${key}`, key, tab: 'wallpaper', subtab, section, title, label: title, keywords };
    };
    return [
      it('wp.enabled', 'gallery', gGal, 'wpMasterEnable', 'Enable Wallpaper', ['wallpaper', 'enable', 'background']),
      it('wp.syncLightDarkSlot', 'gallery', gGal, 'wpSlotSync', 'Sync Dark / Light Slot', ['wallpaper', 'slot', 'dark', 'light', 'sync']),
      it('wp.gallery', 'gallery', gGal, 'wpCuratedWorlds', 'Curated Golden Worlds', ['caustics', 'daylight', 'blinds', 'mica', 'facets', 'monolith', 'meridian']),
      it('wp.local', 'gallery', gGal, 'wpLocalImport', 'Local Media', ['local', 'pick', 'file', 'image', 'video', 'path']),
      it('wp.steam', 'gallery', gGal, 'wpSteamTitle', 'Steam Workshop', ['steam', 'workshop', 'detect', 'authorize', 'scan']),
      it('wp.recent', 'gallery', gGal, 'wpRecentTitle', 'Recent & Favorites', ['recent', 'favorites', 'star', 'history']),
      it('wp.directorMood', 'optics', gOpt, 'wpOpticsMood', 'Director Mood', ['mood', 'auto', 'editorial', 'focus', 'immersive']),
      it('wp.stage', 'optics', gOpt, 'wpOpticsStage', 'Stage', ['stage', 'melt', 'island', 'aperture']),
      it('wp.opacity', 'optics', gOpt, 'wpOpacity', 'Opacity', ['opacity', 'exposure', 'slider']),
      it('wp.blurPx', 'optics', gOpt, 'wpBlur', 'Blur', ['blur', 'px', 'slider']),
      it('wp.dimOverlay', 'optics', gOpt, 'wpDim', 'Dim Overlay', ['dim', 'overlay', 'scrim', 'slider']),
      it('wp.convOverlay', 'optics', gOpt, 'wpConvOverlay', 'Conversation Scrim', ['conversation', 'overlay', 'scrim', 'slider']),
      it('wp.scale', 'optics', gOpt, 'wpScale', 'Scale', ['scale', 'zoom', 'slider']),
      it('wp.sat', 'optics', gOpt, 'wpSaturation', 'Saturation', ['saturation', 'sat', 'color', 'slider']),
      it('wp.fit', 'optics', gOpt, 'wpFit', 'Fit', ['fit', 'cover', 'contain']),
      it('wp.pauseOnBlur', 'optics', gOpt, 'wpPauseBlur', 'Pause on Window Blur', ['pause', 'blur', 'video']),
      it('wp.disableModule', 'gallery', gGal, 'wpDisableBtn', 'Disable Wallpaper & Hide Tab', ['disable', 'hide', 'cache', 'module']),
    ];
  }

  const mod = { render, getSearchItems };
  G.__agPrismDockModules = G.__agPrismDockModules || {};
  G.__agPrismDockModules.wallpaper = mod;
  if (typeof module === 'object' && module && module.exports) module.exports = mod;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
