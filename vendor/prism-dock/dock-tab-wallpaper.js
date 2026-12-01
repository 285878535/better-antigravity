// Obsidian Prism Dock — Wallpaper Tab (uiKit + dock-store, Real Thumb, Steam Scene/Loading, Optics)
(function (root) {
  'use strict';

  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const LG = (s) => `linear-gradient(135deg,${s})`;
  const GOLDEN_WORLDS = [
    { id: 'obsidian-caustics', tKey: 'wpWorldCaustics', fb: 'Caustics', grad: LG('#0f1628 0%,#23498f 55%,#5b8ff9 100%') },
    { id: 'daylight-blinds', tKey: 'wpWorldBlinds', fb: 'Blinds', grad: LG('#e5ecf6 0%,#c7d6ec 52%,#f4e6d2 100%') },
    { id: 'liquid-mica', tKey: 'wpWorldMica', fb: 'Mica', grad: LG('#171c2b 0%,#3c4d73 50%,#8fa8d8 100%') },
    { id: 'obsidian-facets', tKey: 'wpWorldFacets', fb: 'Facets', grad: LG('#12131c 0%,#2b2f45 55%,#626c94 100%') },
    { id: 'monolith-meridian', tKey: 'wpWorldMeridian', fb: 'Meridian', grad: LG('#161b26 0%,#36425c 50%,#c49a6c 100%') },
  ];

  const MAX_CONCURRENT_THUMBS = 4, THUMB_TIMEOUT_MS = 8000;
  const LOOPBACK_RE = /^(http:\/\/127\.0\.0\.1:\d{1,5})(?:\/|$)/i;
  const VIDEO_EXT_RE = /\.(?:mp4|webm|mov|mkv|m4v)(?:[?#]|$)/i;
  const ui = {
    subtab: 'gallery', activeSlotKey: '', lastHostTheme: '', localFilter: 'all',
    steamCandidates: [], steamItems: [], hydrated: false, hydrating: false,
    autoScanTried: false, autoScanRoot: '', steamBusy: false, studioToken: '', box: null,
    dlcOk: false, dlcChk: false, selSc: '', banIt: null, weLd: false, ep: -1, scr: false,
  };
  const pool = { activeCount: 0, queue: [], queuedSet: new Set(), activeTasks: new Set(), observer: null, gen: 0 };
  const A = Array.isArray, isObj = (v) => Boolean(v && typeof v === 'object' && !A(v)), isFn = (v) => typeof v === 'function';
  const gw = (k) => G[k] || (typeof window !== 'undefined' ? window[k] : null) || null;
  const getWeProps = () => gw('__agPrismDockWeProps');
  const syncSceneDlc = (c) => {
    const ep = Number(c?.state?.dlcEpoch || 0);
    if (ui.ep !== ep) { ui.ep = ep; ui.dlcChk = false; }
    if (!isFn(c?.callDock)) return null;
    return Promise.resolve(c.callDock('dlc-state', {})).then((r) => {
      const ok = Boolean(r && ((r.installed || []).some((p) => p?.id === 'wallpaper-scene-engine') || (r.packs || []).some((p) => p?.id === 'wallpaper-scene-engine' && p.installed)));
      const was = ui.dlcOk, ch = was !== ok || !ui.dlcChk;
      ui.dlcOk = ok; ui.dlcChk = true;
      if (ok) ui.banIt = null; else if (was) ui.selSc = '';
      if (ch && ui.box) updSteam(c, ui.box);
    }).catch(() => {});
  };

  function tx(ctx, key, fb) {
    if (ctx && isFn(ctx.t)) {
      try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    }
    return fb;
  }

  function getUiKit(ctx) { return ctx?.uiKit || gw('__agPrismDockUiKit'); }
  function getStore(ctx) { return ctx?.store || gw('__agPrismDockStore'); }
  const clearNode = (el) => { while (el?.firstChild) el.removeChild(el.firstChild); };
  function mk(ctx, tag, attrs, children) {
    const a = isObj(attrs) ? attrs : {}, node = isFn(ctx?.el) ? ctx.el(tag, a) : null;
    if (!node) return null;
    if (a.class && node.className !== a.class) node.className = a.class;
    if (A(children)) for (const ch of children) if (ch && typeof ch === 'object') node.appendChild(ch);
    return node;
  }
  const baseName = (p) => { const s = String(p || '').trim(), i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\')); return i >= 0 ? s.slice(i + 1) : s; };
  const normPath = (p) => String(p || '').trim().replace(/\\/g, '/').toLowerCase();
  function getWp(ctx) {
    const st = isObj(ctx?.state) ? ctx.state : {}, wp = isObj(st.wallpaper) ? st.wallpaper : (isObj(st.wallpaperState) ? st.wallpaperState : {});
    return { st, wp, cfg: isObj(wp.config) ? wp.config : wp };
  }

  function resolveSlotKey(ctx, wp, cfg) {
    const rawTheme = ctx?.state?.resolvedTheme || ctx?.state?.theme || wp.effectiveSlotKey || wp.activeSlotKey || cfg.activeSlotKey;
    const curTheme = rawTheme === 'light' ? 'light' : 'dark';
    if (ui.lastHostTheme && ui.lastHostTheme !== curTheme) ui.activeSlotKey = ui.selSc = '';
    ui.lastHostTheme = curTheme;
    if (cfg.syncLightDarkSlot) return 'dark';
    if (ui.activeSlotKey === 'dark' || ui.activeSlotKey === 'light') return ui.activeSlotKey;
    return curTheme;
  }

  function getSlotCfg(cfg, slotKey) {
    const slots = isObj(cfg?.slots) ? cfg.slots : {};
    const raw = slots[cfg.syncLightDarkSlot && slots.dark ? 'dark' : slotKey] || slots[slotKey] || cfg.activeSlot || {};
    return isObj(raw) ? raw : {};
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

  function resolveStudioToken(ctx, wp, cfg) {
    const winObj = ctx?.win || (typeof window !== 'undefined' ? window : null);
    const d = wp?.studioToken || cfg?.studioToken || ctx?.state?.studioToken || wp?.uiToken || cfg?.uiToken || ctx?.state?.uiToken || '';
    if (typeof d === 'string' && d.trim()) return (ui.studioToken = d.trim());
    const fb = winObj?.__SIDECAR_UI_TOKEN__ || G?.__SIDECAR_UI_TOKEN__ || ui.studioToken || '';
    return typeof fb === 'string' ? fb.trim() : '';
  }

  function buildThumbUrl(ctx, wp, cfg, route) {
    const base = resolveLoopbackBase(wp, cfg);
    if (!base || !LOOPBACK_RE.test(base)) return '';
    const rel = route.startsWith('/') ? route : `/${route}`;
    const tok = resolveStudioToken(ctx, wp, cfg);
    if (!tok || /[?&]token=/.test(rel)) return `${base}${rel}`;
    const sep = rel.includes('?') ? (rel.endsWith('?') || rel.endsWith('&') ? '' : '&') : '?';
    return `${base}${rel}${sep}token=${encodeURIComponent(tok)}`;
  }

  function buildMasterUrl(wp, cfg, worldId) {
    const b = wp.masterAssets?.[worldId]?.beauty || cfg.masterAssets?.[worldId]?.beauty || '';
    if (typeof b === 'string' && LOOPBACK_RE.test(b.trim())) return b.trim();
    const base = worldId === 'daylight-blinds' ? resolveLoopbackBase(wp, cfg) : '';
    return base ? `${base}/masters/daylight-blinds.avif` : '';
  }

  function resolveActiveThumb(ctx, wp, cfg, effSlot, slotCfg) {
    const src = isObj(slotCfg?.source) ? slotCfg.source : {}, w = GOLDEN_WORLDS.find((x) => x.id === src.builtinId) || GOLDEN_WORLDS[0];
    if (src.kind === 'steam' && src.steamId) return { grad: w.grad, url: buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/steam-thumb/${encodeURIComponent(String(src.steamId))}`) };
    if (src.kind === 'local' && src.path) {
      const rec = A(cfg.library?.recent) ? cfg.library.recent : [], t = normPath(src.path), hit = rec.find((it) => it && normPath(it.path) === t);
      if (hit?.id && hit.kind !== 'video') return { grad: w.grad, url: buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/recent/${encodeURIComponent(String(hit.id))}`) };
      const u = cfg.slotMediaUrls?.[effSlot] || wp.slotMediaUrls?.[effSlot] || wp.mediaUrl || cfg.mediaUrl || '';
      const isVid = hit?.kind === 'video' || cfg.mediaType === 'video' || VIDEO_EXT_RE.test(src.path) || VIDEO_EXT_RE.test(u);
      return { grad: w.grad, url: !isVid && typeof u === 'string' && LOOPBACK_RE.test(u.trim()) ? u.trim() : '' };
    }
    return { grad: w.grad, url: buildMasterUrl(wp, cfg, w.id) };
  }

  function resetPool() {
    pool.gen += 1;
    if (pool.observer) try { pool.observer.disconnect(); } catch {}
    for (const t of pool.queue) t.cancelled = true;
    pool.queue.length = 0; pool.queuedSet.clear();
    for (const t of pool.activeTasks) {
      t.cancelled = t.settled = true;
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
      const t = pool.queue.shift(); pool.queuedSet.delete(t);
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
    if (!host || !url || !LOOPBACK_RE.test(url)) return;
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

  function syncStoreWp(ctx, wpObj) {
    const store = getStore(ctx);
    if (store && isFn(store.setWallpaperState) && isObj(wpObj)) {
      try { store.setWallpaperState(wpObj); } catch {}
    }
  }

  function syncResp(ctx, res) {
    if (!isObj(res)) return;
    const tok = (typeof res.studioToken === 'string' && res.studioToken.trim()) || (typeof res.config?.studioToken === 'string' && res.config.studioToken.trim()) || (typeof res.uiToken === 'string' && res.uiToken.trim()) || '';
    if (tok) ui.studioToken = tok;
    if (Array.isArray(res.items)) ui.steamItems = res.items;
    else if (Array.isArray(res.steam?.items)) ui.steamItems = res.steam.items;
    else if (res.authorizedRoot === '') ui.steamItems = [];
    if (isObj(ctx?.state)) {
      const next = { ...(isObj(ctx.state.wallpaper) ? ctx.state.wallpaper : {}) };
      if (isObj(res.config)) { next.config = res.config; Object.assign(next, res.config); }
      const st0 = isObj(next.steam) ? next.steam : {};
      if (isObj(res.steam)) next.steam = { ...st0, ...res.steam };
      if (typeof res.authorizedRoot === 'string') next.steam = { ...(isObj(next.steam) ? next.steam : st0), authorized: Boolean(res.authorizedRoot), authorizedRoot: res.authorizedRoot };
      if (Array.isArray(res.items)) {
        const root = res.root || next.steam?.authorizedRoot || next.config?.steam?.authorizedRoot || '';
        next.steam = { ...(isObj(next.steam) ? next.steam : st0), authorized: Boolean(root || next.steam?.authorized), authorizedRoot: root, scanned: true, items: res.items, ...(isObj(res.stats) ? { stats: res.stats } : {}) };
      }
      if (isObj(res.diagnostics)) next.diagnostics = res.diagnostics;
      if (res.serverRunning !== undefined) next.serverRunning = Boolean(res.serverRunning);
      if (typeof res.studioPort === 'number' && res.studioPort > 0) next.studioPort = res.studioPort;
      if (typeof res.studioBaseUrl === 'string' && res.studioBaseUrl) next.studioBaseUrl = res.studioBaseUrl;
      if (tok) { next.studioToken = tok; ctx.state.studioToken = tok; }
      if (isObj(res.masterAssets)) next.masterAssets = res.masterAssets;
      ctx.state.wallpaper = next; syncStoreWp(ctx, next);
    }
    if (Array.isArray(res.candidates)) ui.steamCandidates = res.candidates;
    else if (Array.isArray(res.roots)) ui.steamCandidates = res.roots;
  }

  async function callWp(ctx, action, payload, opts) {
    if (!isFn(ctx?.callWallpaper)) return { ok: false, error: 'wallpaper_rpc_unavailable' };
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

  function needsAutoSteamScan(wp) {
    const st = wp?.steam;
    return Boolean(isObj(st) && st.authorized && st.authorizedRoot && !st.scanned && !(Array.isArray(st.items) && st.items.length) && !ui.steamItems.length);
  }
  function steamStatusLabel(ctx, wp, items) {
    if (ui.steamBusy) return tx(ctx, 'wpScanning', 'Scanning...');
    if (items.length) return `${items.length}`;
    if (wp?.steam?.authorized && wp?.steam?.authorizedRoot) return wp.steam.scanned ? '0' : tx(ctx, 'wpSteamScan', 'Scan');
    return '';
  }
  function hydrateOnce(ctx, wp, container) {
    if (ui.hydrated || ui.hydrating || !isFn(ctx?.callWallpaper)) return;
    if (wp && (wp.slots || wp.config)) { ui.hydrated = true; return; }
    ui.hydrating = true;
    const done = () => { ui.hydrating = false; ui.hydrated = true; maybeAutoSteamScan(ctx, getWp(ctx).wp, container || ui.box); };
    void callWp(ctx, 'get-state', {}, { silentError: true }).then(done, done);
  }
  function activeTitle(ctx, slotCfg, cfg, steamItems) {
    const src = isObj(slotCfg?.source) ? slotCfg.source : {};
    if (src.kind === 'steam' && src.steamId) return steamItems.find((it) => String(it.id) === String(src.steamId))?.title || `Steam #${src.steamId}`;
    if (src.kind === 'local' && src.path) return baseName(src.path);
    const w = GOLDEN_WORLDS.find((x) => x.id === src.builtinId) || GOLDEN_WORLDS[0];
    return (src.kind === 'builtin' || !cfg.mediaPath) ? tx(ctx, w.tKey, w.fb) : (baseName(cfg.mediaPath) || tx(ctx, w.tKey, w.fb));
  }
  function makeSeg(ctx, pfx, cur, opts, onPick, compact, extraCls) {
    const cls = [compact ? 'seg-group is-compact' : 'seg-group', extraCls || ''].filter(Boolean).join(' ');
    return mk(ctx, 'div', { class: cls, role: 'group' }, opts.map(([v, lbl]) => {
      const active = String(cur) === String(v);
      const b = mk(ctx, 'button', { type: 'button', class: active ? 'seg-btn is-active' : 'seg-btn', text: lbl, 'aria-pressed': active ? 'true' : 'false', 'data-value': String(v), 'data-testid': `prism-wp-${pfx}-${v}` });
      b.addEventListener('click', () => onPick(v));
      return b;
    }));
  }
  async function runWithLoading(btn, loadingText, fn) {
    if (!btn || btn.disabled) return null;
    const orig = btn.textContent;
    btn.disabled = true; btn.setAttribute?.('disabled', ''); btn.classList?.add?.('is-loading');
    if (loadingText) btn.textContent = loadingText;
    try { return await fn((lbl) => { if (lbl) btn.textContent = lbl; }); }
    finally { btn.disabled = false; btn.removeAttribute?.('disabled'); btn.classList?.remove?.('is-loading'); btn.textContent = orig; }
  }

  function buildStickyTop(ctx, kit, wp, cfg, slotKey, slotCfg, steamItems) {
    const isSynced = Boolean(cfg.syncLightDarkSlot);
    const effSlot = isSynced ? 'dark' : slotKey;
    const thumb = resolveActiveThumb(ctx, wp, cfg, effSlot, slotCfg);
    const name = activeTitle(ctx, slotCfg, cfg, steamItems);
    const editingText = effSlot === 'light'
      ? tx(ctx, 'wpEditingLight', '正在编辑：浅色壁纸')
      : tx(ctx, 'wpEditingDark', '正在编辑：深色壁纸');

    const thumbMini = mk(ctx, 'div', { class: 'wp-thumb-mini', style: { backgroundImage: thumb.grad }, 'aria-hidden': 'true' });
    if (thumb.url) attachThumb(ctx, thumbMini, thumb.url, null, null);

    const slotSeg = makeSeg(ctx, 'slot', slotKey, [['dark', tx(ctx, 'wpSlotDark', 'Dark')], ['light', tx(ctx, 'wpSlotLight', 'Light')]], (v) => {
      ui.activeSlotKey = v; ui.selSc = '';
      if (isObj(ctx.state?.wallpaper)) ctx.state.wallpaper.activeSlotKey = v;
      syncStoreWp(ctx, { activeSlotKey: v });
      ctx.refresh?.();
    }, true, 'wp-slot-seg');
    if (isSynced) {
      slotSeg.hidden = true;
      slotSeg.setAttribute?.('hidden', '');
    }

    const masterRow = kit.toggleRow(ctx, {
      key: 'wp.enabled', title: tx(ctx, 'wpMasterEnable', 'Enable Wallpaper'),
      checked: Boolean(cfg.enabled), defaultValue: false, slotKey: effSlot, testId: 'prism-wp-master-enabled',
      onChange: (v) => void callWp(ctx, 'save-config', { enabled: v }),
      onReset: (def) => void callWp(ctx, 'save-config', { enabled: Boolean(def) }),
    });
    const syncRow = kit.toggleRow(ctx, {
      key: 'wp.syncLightDarkSlot', title: tx(ctx, 'wpSlotSync', 'Sync Dark / Light Slot'),
      checked: isSynced, defaultValue: false, slotKey: effSlot, rowClass: 'ctrl-row wp-sync-row', testId: 'prism-wp-sync-slots',
      onChange: (v) => void callWp(ctx, 'save-config', { syncLightDarkSlot: v }),
      onReset: (def) => void callWp(ctx, 'save-config', { syncLightDarkSlot: Boolean(def) }),
    });
    const strip = mk(ctx, 'div', { class: 'wp-current-strip', 'data-testid': 'prism-wp-current-strip', 'data-slot': effSlot }, [
      thumbMini,
      mk(ctx, 'div', { class: 'wp-strip-meta' }, [
        mk(ctx, 'div', { class: 'wp-strip-top' }, [
          mk(ctx, 'div', { class: 'wp-strip-titles wp-strip-info' }, [
            mk(ctx, 'span', { class: 'wp-strip-name', text: name, title: name }),
            mk(ctx, 'span', { class: 'wp-strip-editing', text: editingText, 'data-testid': 'prism-wp-editing-label' }),
          ]),
          slotSeg,
        ]),
      ]),
    ]);
    const subtabs = mk(ctx, 'div', { class: 'dock-subtabs', 'data-testid': 'prism-wp-subtabs' }, [
      makeSeg(ctx, 'subtab', ui.subtab, [['gallery', tx(ctx, 'wpSubGallery', 'Gallery')], ['optics', tx(ctx, 'wpSubOptics', 'Optics')]], (v) => {
        if (ui.subtab !== v) { ui.subtab = v; ctx.refresh?.(); }
      }),
    ]);
    const stickySec = kit.section(ctx, {
      id: 'wp-sticky', className: 'dock-group is-subdominant wp-sticky-card',
      attrs: { 'data-testid': 'prism-wp-sticky' }, children: [masterRow, strip, syncRow, subtabs],
    });
    if (stickySec?.style) { stickySec.style.position = 'sticky'; stickySec.style.top = '0'; stickySec.style.zIndex = '6'; }
    return stickySec;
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
    if (isFn(o.onFav)) {
      const favLabel = o.fav ? tx(ctx, 'wpFavRemove', 'Remove from favorites') : tx(ctx, 'wpFavAdd', 'Add to favorites');
      const f = mk(ctx, 'button', { type: 'button', class: 'wp-card-tag', text: o.fav ? '\u2605' : '\u2606', title: favLabel, 'aria-label': favLabel, 'aria-pressed': o.fav ? 'true' : 'false' });
      f.addEventListener('click', (ev) => { ev.stopPropagation?.(); o.onFav(); });
      tags.push(f);
    }
    if (isFn(o.onRemove)) {
      const remLabel = tx(ctx, 'wpFavRemove', 'Remove');
      const r = mk(ctx, 'button', { type: 'button', class: 'wp-card-tag', text: '\u00d7', title: remLabel, 'aria-label': remLabel });
      r.addEventListener('click', (ev) => { ev.stopPropagation?.(); o.onRemove(); });
      tags.push(r);
    }
    btn.appendChild(mk(ctx, 'div', { class: 'wp-card-overlay' }, [
      mk(ctx, 'span', { class: 'wp-card-title', text: o.title, title: o.title }),
      mk(ctx, 'div', { class: 'wp-card-tags' }, tags),
    ]));
    return btn;
  }

  function steamBadge(ctx, it) {
    if (it?.type === 'scene') return !ui.dlcOk ? tx(ctx, 'wpSceneNeedDlc', 'Scene · DLC Required') : tx(ctx, 'wpTypeScene', 'Scene');
    if (it?.type === 'video' || it?.playable) return tx(ctx, 'wpTypeVideo', 'Video');
    return tx(ctx, 'wpTypeImage', 'Image');
  }

  function mountWeSceneSlot(ctx, sec, effSlot, src, items) {
    const wpProps = getWeProps(), sid = ui.selSc || (src?.kind === 'steam' ? String(src.steamId || '') : '');
    const need = Boolean((!ui.dlcOk && ui.banIt) || (ui.dlcOk && sid && A(items) && items.some((x) => String(x?.id) === sid && x?.type === 'scene')));
    if (need && !wpProps) {
      if (!ui.weLd && isFn(ctx?.callDock)) {
        ui.weLd = true;
        void Promise.resolve(ctx.callDock('we-scene-props-open', {})).finally(() => { ui.weLd = false; if (ui.box) updSteam(ctx, ui.box); });
      }
      return;
    }
    const { cfg } = getWp(ctx), sm = cfg.slotMediaMeta?.[effSlot];
    const mounted = wpProps?.mountSceneSlot?.(ctx, sec, {
      installed: ui.dlcOk, bannerItem: ui.banIt, selectedSceneId: ui.selSc,
      src, items, slotKey: effSlot, scroll: ui.scr, callWp: (a, p, o) => callWp(ctx, a, p, o),
      activeSlotMediaType: sm?.mediaType || cfg.slots?.[effSlot]?.mediaType || cfg.mediaType || '',
      activeLiveScene: sm?.liveScene || cfg.liveScene || null,
      onInstalled: () => { ui.dlcOk = ui.dlcChk = true; const it = ui.banIt; ui.banIt = null; if (it?.id) ui.selSc = String(it.id); },
      onDismiss: () => { ui.banIt = null; updSteam(ctx, ui.box); },
    });
    if (mounted) ui.scr = false;
  }

  function makeSteamCard(ctx, wp, cfg, effSlot, src, favSet, scrollRoot, it, tid) {
    const id = String(it.id || ''), isSc = it.type === 'scene';
    return buildCard(ctx, {
      kind: 'steam', id, title: it.title || `Steam #${id}`,
      thumbUrl: it.hasPreview !== false ? buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/steam-thumb/${encodeURIComponent(id)}`) : '',
      badge: steamBadge(ctx, it),
      selected: (src.kind === 'steam' && String(src.steamId) === id) || (isSc && ui.dlcOk && ui.selSc === id),
      fav: favSet.has(`steam:${id}`), testId: tid || '',
      onSelect: async () => {
        if (isSc && !ui.dlcChk && isFn(ctx?.callDock)) await syncSceneDlc(ctx);
        if (isSc && !ui.dlcOk && (getWeProps() || isFn(ctx?.callDock))) {
          ui.banIt = it; ui.selSc = ''; ui.scr = true; updSteam(ctx, ui.box); return;
        }
        ui.autoScanTried = false; ui.banIt = null; ui.selSc = isSc ? id : ''; ui.scr = isSc;
        const r = await callWp(ctx, 'select-steam', { workshopId: id, id, slot: effSlot, autoEnable: true });
        if (r?.requiresSceneDlc) {
          ui.dlcOk = false; ui.dlcChk = true; ui.selSc = ''; ui.banIt = it; ui.scr = true;
          updSteam(ctx, ui.box); return;
        }
        if (isSc && r && r.ok !== false) {
          if (r.liveScene || r.engineMode === 'live-wgc') { ctx.toast?.(tx(ctx, 'wpSceneLiveStarted', 'Live scene started'), 'ok'); updSteam(ctx, ui.box); }
          else if (r.needsBake && !r.bakedScene) ctx.toast?.(tx(ctx, 'wpSceneApplied', 'Scene selected'), 'ok');
        } else if (isSc && r?.ok === false) ui.selSc = '';
      },
      onFav: () => void callWp(ctx, 'toggle-favorite', { key: `steam:${id}` }),
    }, scrollRoot);
  }

  function updSteam(ctx, container) {
    const sec = container?.querySelector?.('[data-dock-section="wp-steam"]') || container?.querySelector?.('[data-prism-control="wp.steam"]');
    if (!sec) return;
    const { wp, cfg } = getWp(ctx), slotKey = resolveSlotKey(ctx, wp, cfg), effSlot = cfg.syncLightDarkSlot ? 'dark' : slotKey;
    const src = isObj(getSlotCfg(cfg, slotKey)?.source) ? getSlotCfg(cfg, slotKey).source : {};
    const favSet = new Set(A(cfg.library?.favorites) ? cfg.library.favorites : []);
    const items = A(wp.steam?.items) && wp.steam.items.length ? wp.steam.items : ui.steamItems;
    const statusEl = sec.querySelector?.('[data-testid="prism-wp-steam-status"]');
    if (statusEl) statusEl.textContent = steamStatusLabel(ctx, wp, items);
    sec.querySelector?.('[data-testid="prism-wp-steam-grid"]')?.remove?.();
    if (items.length) {
      const scrollRoot = isFn(container.closest) ? container.closest('.dock-main') : null;
      sec.appendChild(mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-steam-grid' },
        items.slice(0, 60).map((it) => makeSteamCard(ctx, wp, cfg, effSlot, src, favSet, scrollRoot, it, `prism-wp-steam-item-${it.id}`))));
    }
    mountWeSceneSlot(ctx, sec, effSlot, src, items);
  }

  function maybeAutoSteamScan(ctx, wp, container) {
    if (!isFn(ctx?.callWallpaper) || ui.steamBusy) return;
    const rootPath = String(wp?.steam?.authorizedRoot || '').trim();
    if (rootPath && ui.autoScanRoot && ui.autoScanRoot !== rootPath) ui.autoScanTried = false;
    if (ui.autoScanTried || !needsAutoSteamScan(wp)) return;
    ui.autoScanTried = true; ui.autoScanRoot = rootPath; ui.steamBusy = true;
    const target = container || ui.box;
    updSteam(ctx, target);
    void callWp(ctx, 'scan-steam', {}, { silentError: true, skipRefresh: true }).then(() => {
      ui.steamBusy = false; updSteam(ctx, target); ctx.refresh?.();
    }, () => { ui.steamBusy = false; updSteam(ctx, target); });
  }

  function buildGallery(ctx, kit, wp, cfg, slotKey, slotCfg, steamItems, scrollRoot) {
    const effSlot = cfg.syncLightDarkSlot ? 'dark' : slotKey;
    const src = isObj(slotCfg?.source) ? slotCfg.source : {};
    const favSet = new Set(A(cfg.library?.favorites) ? cfg.library.favorites : []);
    const recent = A(cfg.library?.recent) ? cfg.library.recent : [];

    const slotPatchMeta = cfg.syncLightDarkSlot ? { slot: effSlot } : { activeSlotKey: effSlot, slot: effSlot };
    const saveSrc = (source) => { ui.autoScanTried = false; ui.selSc = ''; void callWp(ctx, 'save-config', { enabled: true, ...slotPatchMeta, source }); };
    const worldCard = (w, tid) => buildCard(ctx, {
      kind: 'builtin', id: w.id, title: tx(ctx, w.tKey, w.fb), grad: w.grad, thumbUrl: buildMasterUrl(wp, cfg, w.id),
      selected: src.kind === 'builtin' && src.builtinId === w.id, fav: favSet.has(`builtin:${w.id}`), testId: tid || '',
      onSelect: () => saveSrc({ kind: 'builtin', builtinId: w.id }),
      onFav: () => void callWp(ctx, 'toggle-favorite', { key: `builtin:${w.id}` }),
    }, scrollRoot);

    const recentCard = (it, allowRemove) => buildCard(ctx, {
      kind: 'recent', id: it.id, title: it.name || baseName(it.path),
      thumbUrl: it.kind === 'video' ? '' : buildThumbUrl(ctx, wp, cfg, `/api/wallpaper/media/recent/${encodeURIComponent(it.id)}`),
      badge: it.kind === 'video' ? tx(ctx, 'wpTypeVideo', 'Video') : tx(ctx, 'wpTypeImage', 'Image'),
      selected: src.kind === 'local' && src.path === it.path,
      fav: favSet.has(`recent:${it.id}`), testId: allowRemove ? `prism-wp-recent-${it.id}` : '',
      onSelect: () => { ui.autoScanTried = false; ui.selSc = ''; void callWp(ctx, 'select-recent', { id: it.id, slot: effSlot, autoEnable: true }); },
      onFav: () => void callWp(ctx, 'toggle-favorite', { key: `recent:${it.id}` }),
      ...(allowRemove ? { onRemove: () => void callWp(ctx, 'remove-recent', { id: it.id }) } : {}),
    }, scrollRoot);

    const steamCard = (it, tid) => makeSteamCard(ctx, wp, cfg, effSlot, src, favSet, scrollRoot, it, tid);

    const worldsGroup = kit.section(ctx, {
      id: 'wp-worlds', title: tx(ctx, 'wpCuratedWorlds', 'Curated Golden Worlds'), attrs: { 'data-prism-control': 'wp.gallery' },
      children: [mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-worlds-grid' }, GOLDEN_WORLDS.map((w) => worldCard(w, `prism-wp-world-${w.id}`)))],
    });
    const pickBtn = mk(ctx, 'button', { type: 'button', class: 'btn-primary wp-pick-primary', text: tx(ctx, 'wpPickFile', 'Choose Media'), 'data-testid': 'prism-wp-pick-btn' });
    pickBtn.addEventListener('click', () => { ui.selSc = ''; void callWp(ctx, 'pick-media', { autoEnable: true, slot: effSlot }); });
    const pathInp = mk(ctx, 'input', { type: 'text', class: 'prism-input is-full', value: src.kind === 'local' ? String(src.path || '') : '', placeholder: tx(ctx, 'wpPathPlaceholder', 'Paste path...'), autocomplete: 'off', spellcheck: 'false', 'data-testid': 'prism-wp-local-path' });
    const applyPath = () => { const p = String(pathInp.value || '').trim(); if (!p) return void ctx.toast?.(tx(ctx, 'wpPathPlaceholder', 'Enter path'), 'warn'); saveSrc({ kind: 'local', path: p }); };
    pathInp.addEventListener('keydown', (ev) => { if (!ev?.isComposing && ev?.keyCode !== 229 && ev?.key === 'Enter') { ev.preventDefault?.(); applyPath(); } });
    const applyBtn = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, 'wpApplyPath', 'Apply'), 'data-testid': 'prism-wp-apply-path-btn' });
    applyBtn.addEventListener('click', applyPath);
    const pathFold = mk(ctx, 'details', { class: 'wp-path-fold', 'data-testid': 'prism-wp-path-fold' }, [
      mk(ctx, 'summary', { class: 'wp-path-fold-summary' }, [mk(ctx, 'span', { text: tx(ctx, 'wpManualPathToggle', 'Manual path...') }), mk(ctx, 'span', { class: 'wp-path-fold-chevron', text: '\u25b8', 'aria-hidden': 'true' })]),
      mk(ctx, 'div', { class: 'wp-path-fold-body' }, [pathInp, applyBtn]),
    ]);
    const localGroup = kit.section(ctx, { id: 'wp-local', title: tx(ctx, 'wpLocalImport', 'Local Media'), attrs: { 'data-prism-control': 'wp.local' }, children: [pickBtn, pathFold] });
    const steamInp = mk(ctx, 'input', { type: 'text', class: 'prism-input is-full', value: String(cfg.steam?.authorizedRoot || wp.steam?.authorizedRoot || ''), placeholder: 'Steam workshop/content/431960...', autocomplete: 'off', spellcheck: 'false', 'data-testid': 'prism-wp-steam-root' });
    const mkSB = (tid, tKey, fb, lk, lfb, fn) => { const b = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, tKey, fb), 'data-testid': tid }); b.addEventListener('click', () => void runWithLoading(b, tx(ctx, lk, lfb), fn)); return b; };
    const authBtn = mkSB('prism-wp-steam-authorize', 'wpSteamAuth', 'Authorize', 'wpAuthorizing', 'Authorizing...', async () => { ui.autoScanTried = false; await callWp(ctx, 'authorize-steam', { path: String(steamInp.value || '').trim() }); });
    steamInp.addEventListener('keydown', (ev) => { if (!ev?.isComposing && ev?.keyCode !== 229 && ev?.key === 'Enter') { ev.preventDefault?.(); authBtn.click(); } });
    const steamKids = [
      steamInp,
      mk(ctx, 'div', { class: 'dock-btn-row' }, [
        mkSB('prism-wp-steam-detect', 'wpSteamDetect', 'Detect', 'wpDetecting', 'Detecting...', async () => {
          const res = await callWp(ctx, 'detect-steam', {}, { skipRefresh: true }), cands = res?.candidates || res?.roots || [];
          ui.steamCandidates = Array.isArray(cands) ? cands : [];
          if (!ui.steamCandidates.length) ctx.toast?.(tx(ctx, 'wpSteamEmpty', 'No Steam library'), 'warn');
          ctx.refresh?.();
        }),
        authBtn,
        mkSB('prism-wp-steam-scan', 'wpSteamScan', 'Scan', 'wpScanning', 'Scanning...', async () => {
          ui.autoScanTried = false; ui.steamBusy = true;
          try { await callWp(ctx, 'scan-steam', {}); } finally { ui.steamBusy = false; }
        }),
      ]),
      mk(ctx, 'div', { class: 'ctrl-desc', 'data-testid': 'prism-wp-steam-status', text: steamStatusLabel(ctx, wp, steamItems) }),
    ];
    for (const cand of ui.steamCandidates) {
      const rp = typeof cand === 'string' ? cand : String(cand?.root || cand?.path || '');
      if (!rp) continue;
      const u = mk(ctx, 'button', { type: 'button', class: 'btn-subtle', text: tx(ctx, 'wpSteamAuth', 'Authorize') });
      u.addEventListener('click', () => void runWithLoading(u, tx(ctx, 'wpAuthorizing', 'Authorizing...'), async (setLbl) => {
        steamInp.value = rp;
        const r = await callWp(ctx, 'authorize-steam', { path: rp }, { skipRefresh: true });
        if (r && r.ok !== false) { setLbl(tx(ctx, 'wpScanning', 'Scanning...')); await callWp(ctx, 'scan-steam', {}); }
      }));
      steamKids.push(mk(ctx, 'div', { class: 'ctrl-row' }, [mk(ctx, 'span', { class: 'ctrl-desc', text: rp, title: rp }), u]));
    }
    if (steamItems.length) {
      steamKids.push(mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-steam-grid' }, steamItems.slice(0, 60).map((it) => steamCard(it, `prism-wp-steam-item-${it.id}`))));
    }
    const steamGroup = kit.section(ctx, {
      id: 'wp-steam', title: tx(ctx, 'wpSteamTitle', 'Steam Workshop'),
      attrs: { 'data-prism-control': 'wp.steam' }, children: steamKids,
    });
    mountWeSceneSlot(ctx, steamGroup, effSlot, src, steamItems);

    const listCards = ui.localFilter === 'favorites'
      ? [
          ...GOLDEN_WORLDS.filter((w) => favSet.has(`builtin:${w.id}`)).map((w) => worldCard(w)),
          ...recent.filter((it) => favSet.has(`recent:${it.id}`)).map((it) => recentCard(it, false)),
          ...steamItems.filter((it) => favSet.has(`steam:${it.id}`)).map((it) => steamCard(it)),
        ]
      : recent.map((it) => recentCard(it, true));

    const recentHead = mk(ctx, 'div', { class: 'group-head' }, [
      mk(ctx, 'h3', { class: 'group-title', text: tx(ctx, 'wpRecentTitle', 'Recent Media') }),
      makeSeg(ctx, 'recent-filter', ui.localFilter, [['all', tx(ctx, 'wpRecentTitle', 'Recent')], ['favorites', '\u2605']], (v) => { ui.localFilter = v; ctx.refresh?.(); }, true),
    ]);
    const recentEmptyText = ui.localFilter === 'favorites'
      ? tx(ctx, 'wpEmptyFav', 'No favorites yet')
      : tx(ctx, 'wpEmptyRecent', 'No recent wallpapers yet');
    const recentGroup = kit.section(ctx, {
      id: 'wp-recent', attrs: { 'data-prism-control': 'wp.recent' },
      children: [
        recentHead,
        listCards.length
          ? mk(ctx, 'div', { class: 'wp-gallery-grid', 'data-testid': 'prism-wp-recent-grid' }, listCards)
          : mk(ctx, 'div', { class: 'empty-state-muted', text: recentEmptyText }),
      ],
    });
    return [worldsGroup, localGroup, steamGroup, recentGroup];
  }

  function getOpticsMod() {
    const m = G.__agPrismDockWallpaperOptics || (typeof window !== 'undefined' ? window.__agPrismDockWallpaperOptics : null);
    if (m && isFn(m.renderOptics)) return m;
    if (typeof require === 'function') { try { return require('./dock-tab-wallpaper-optics.js'); } catch {} }
    return null;
  }

  function openDisableModal(ctx) {
    const cb = mk(ctx, 'input', { type: 'checkbox', checked: false, 'data-testid': 'prism-wp-disable-clear-cache' });
    const errEl = mk(ctx, 'div', { class: 'dock-form-error' });
    const desc = tx(ctx, 'wpDisableDesc', 'Disable wallpaper module');
    const content = mk(ctx, 'div', { class: 'dock-modal-stack' }, [
      mk(ctx, 'p', { class: 'modal-desc', text: desc }),
      mk(ctx, 'label', { class: 'modal-check-row' }, [cb, mk(ctx, 'span', { text: tx(ctx, 'wpDisableClearCache', 'Clear cache') })]),
      errEl,
    ]);
    const onConfirm = async () => {
      if (!isFn(ctx.callDock)) return false;
      errEl.textContent = '';
      const fail = (m) => { const s = String(m || tx(ctx, 'statusOffline', 'Offline')); errEl.textContent = s; ctx.toast?.(s, 'err'); return false; };
      try {
        const res = await ctx.callDock('module-disable', { moduleId: 'wallpaper', clearCache: Boolean(cb.checked) });
        if (!res || res.ok === false) return fail(res?.error);
        ctx.toast?.(tx(ctx, 'statusSaved', 'Saved'), 'ok');
        await ctx.refresh?.(res.config ? { config: res.config, activeTab: 'appearance' } : { activeTab: 'appearance' });
        if (ctx.state?.activeTab !== 'appearance') ctx.switchTab?.('appearance');
        return true;
      } catch (err) { return fail(err?.message); }
    };
    if (isFn(ctx.openModal)) ctx.openModal({ title: tx(ctx, 'wpDisableTitle', 'Disable Wallpaper'), content, body: desc, confirmText: tx(ctx, 'wpDisableBtn', 'Disable'), cancelText: tx(ctx, 'confirmCancel', 'Cancel'), danger: true, onConfirm });
    else void onConfirm();
  }

  function buildFooter(ctx) {
    const btn = mk(ctx, 'button', { type: 'button', class: 'btn-danger-quiet', text: tx(ctx, 'wpDisableBtn', 'Disable'), 'data-testid': 'prism-wp-disable-btn' });
    btn.addEventListener('click', () => openDisableModal(ctx));
    return mk(ctx, 'footer', { class: 'dock-footer-note', 'data-prism-control': 'wp.disableModule', 'data-testid': 'prism-wp-quiet-footer' }, [
      mk(ctx, 'span', { class: 'dock-footer-text', text: tx(ctx, 'wpDisableDesc', 'Disable wallpaper module') }), btn,
    ]);
  }

  function render(container, ctx) {
    if (!container || !ctx) return;
    const kit = getUiKit(ctx); if (!kit) return;
    getWeProps()?.disposeActive?.(); resetPool(); clearNode(container); ui.box = container;
    const { wp, cfg } = getWp(ctx);
    hydrateOnce(ctx, wp, container); syncSceneDlc(ctx);
    if (ctx.state?.activeSubtab === 'gallery' || ctx.state?.activeSubtab === 'optics') ui.subtab = ctx.state.activeSubtab;
    const slotKey = resolveSlotKey(ctx, wp, cfg), slotCfg = getSlotCfg(cfg, slotKey);
    syncStoreWp(ctx, { activeSlotKey: slotKey, syncLightDarkSlot: Boolean(cfg.syncLightDarkSlot), config: cfg, slots: cfg.slots });
    const steamItems = A(wp.steam?.items) && wp.steam.items.length ? wp.steam.items : ui.steamItems;
    const scrollRoot = isFn(container.closest) ? container.closest('.dock-main') : null;
    container.appendChild(buildStickyTop(ctx, kit, wp, cfg, slotKey, slotCfg, steamItems));
    if (ui.subtab === 'optics') {
      const om = getOpticsMod();
      if (om && isFn(om.renderOptics)) om.renderOptics(container, ctx, { cfg, slotKey, slotCfg }, (p, o) => callWp(ctx, 'save-config', p, o));
    } else {
      for (const sec of buildGallery(ctx, kit, wp, cfg, slotKey, slotCfg, steamItems, scrollRoot)) if (sec) container.appendChild(sec);
      maybeAutoSteamScan(ctx, wp, container);
    }
    container.appendChild(buildFooter(ctx));
  }

  function getSearchItems(ctx) {
    const gGal = tx(ctx, 'wpSubGallery', 'Gallery'), gOpt = tx(ctx, 'wpSubOptics', 'Optics');
    const it = (k, tk, fb, kw) => { const t = tx(ctx, tk, fb); return { id: `wallpaper:${k}`, key: k, tab: 'wallpaper', subtab: 'gallery', section: gGal, title: t, label: t, keywords: kw }; };
    const om = getOpticsMod(), rawO = om && isFn(om.getOpticsSearchItems) ? om.getOpticsSearchItems(ctx) : [];
    const oItems = Array.isArray(rawO) ? rawO.map((o) => ({ ...o, key: o.key || o.controlKey, tab: o.tab || 'wallpaper', subtab: o.subtab || 'optics', section: o.section || o.group || gOpt, title: o.title || o.label })) : [];
    return [
      it('wp.enabled', 'wpMasterEnable', 'Enable Wallpaper', ['wallpaper', 'enable']),
      it('wp.syncLightDarkSlot', 'wpSlotSync', 'Sync Slots', ['wallpaper', 'slot', 'sync']),
      it('wp.gallery', 'wpCuratedWorlds', 'Golden Worlds', ['caustics', 'blinds', 'mica', 'facets', 'meridian']),
      it('wp.local', 'wpLocalImport', 'Local Media', ['local', 'pick', 'image', 'video']),
      it('wp.steam', 'wpSteamTitle', 'Steam Workshop', ['steam', 'workshop', 'scene']),
      it('wp.recent', 'wpRecentTitle', 'Recent', ['recent', 'favorites', 'star']),
      ...oItems,
      it('wp.disableModule', 'wpDisableBtn', 'Disable Wallpaper', ['disable', 'cache']),
    ];
  }

  const mod = { render, getSearchItems };
  G.__agPrismDockModules = G.__agPrismDockModules || {};
  G.__agPrismDockModules.wallpaper = mod;
  if (typeof module === 'object' && module && module.exports) module.exports = mod;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
