// Obsidian Prism — Wallpaper Studio 无框画廊、IntersectionObserver 4路并发懒加载、零视频悬停与增量选中态同步（挂载 window.__prismStudio.gallery）
(function () {
  'use strict';
  const PS = (window.__prismStudio = window.__prismStudio || {});

  const THUMB_MAX_CONCURRENT = 4;
  const THUMB_LOAD_TIMEOUT_MS = 8000;
  const thumbLoader = { activeCount: 0, queue: [], queuedSet: new Set(), activeTasks: new Set(), observer: null, sessionGen: 0 };
  let lastRenderedSig = '';

  function clearChildren(el) { if (!el) return; while (el.firstChild) el.removeChild(el.firstChild); }

  // 彻底移除悬停 <video> 拉取大流预览，保留空操作兼容旧调用方
  function clearHoverPreview() {}
  function scheduleHoverPreview() {}

  function finishThumbTask(task) {
    if (!task || task.settled) return;
    task.settled = true;
    if (task.timerId !== null) { window.clearTimeout(task.timerId); task.timerId = null; }
    if (thumbLoader.activeTasks.delete(task)) thumbLoader.activeCount = Math.max(0, thumbLoader.activeCount - 1);
    pumpThumbQueue();
  }

  function resetThumbQueue() {
    thumbLoader.sessionGen += 1;
    if (thumbLoader.observer) { try { thumbLoader.observer.disconnect(); } catch {} }
    for (const task of thumbLoader.queue) task.cancelled = true;
    thumbLoader.queue.length = 0;
    thumbLoader.queuedSet.clear();
    for (const task of thumbLoader.activeTasks) {
      task.cancelled = true;
      task.settled = true;
      if (task.timerId !== null) { window.clearTimeout(task.timerId); task.timerId = null; }
      if (task.img) { try { task.img.removeAttribute('src'); } catch {} }
    }
    thumbLoader.activeTasks.clear();
    thumbLoader.activeCount = 0;
  }

  function removeTaskFromQueue(task) {
    if (!task || !thumbLoader.queuedSet.has(task)) return;
    thumbLoader.queuedSet.delete(task);
    const idx = thumbLoader.queue.indexOf(task);
    if (idx >= 0) thumbLoader.queue.splice(idx, 1);
  }

  function pumpThumbQueue() {
    while (thumbLoader.activeCount < THUMB_MAX_CONCURRENT && thumbLoader.queue.length > 0) {
      const task = thumbLoader.queue.shift();
      thumbLoader.queuedSet.delete(task);
      if (!task || task.cancelled || task.started || task.settled || task.gen !== thumbLoader.sessionGen) continue;
      if (!task.card || !task.card.isConnected) { task.cancelled = true; continue; }
      task.started = true;
      thumbLoader.activeCount += 1;
      thumbLoader.activeTasks.add(task);
      task.timerId = window.setTimeout(() => { if (!task.settled && !task.cancelled) task.triggerFallback(); }, THUMB_LOAD_TIMEOUT_MS);
      if (task.isGif) task.img.crossOrigin = 'anonymous';
      task.img.src = task.url;
    }
  }

  function getThumbObserver() {
    if (thumbLoader.observer || typeof IntersectionObserver !== 'function') return thumbLoader.observer;
    thumbLoader.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const task = entry.target && entry.target._thumbTask;
        if (!task || task.settled || task.cancelled || task.gen !== thumbLoader.sessionGen) continue;
        if (entry.isIntersecting) {
          if (!task.started && !thumbLoader.queuedSet.has(task)) { thumbLoader.queue.push(task); thumbLoader.queuedSet.add(task); }
        } else if (!task.started) {
          removeTaskFromQueue(task);
        }
      }
      pumpThumbQueue();
    }, { root: document.querySelector('.studio-scroll') || null, rootMargin: '120px 0px', threshold: 0.01 });
    return thumbLoader.observer;
  }

  function mountFallbackThumb(box, opts) {
    if (opts && typeof opts.fallbackCanvasPainter === 'function') {
      const cv = document.createElement('canvas');
      cv.className = 'media-thumb-canvas';
      opts.fallbackCanvasPainter(cv);
      box.appendChild(cv);
      return;
    }
    const ph = document.createElement('div');
    ph.className = 'media-thumb-placeholder';
    if (opts && opts.fallbackIcon) PS.pad.setNodeIcon(ph, opts.fallbackIcon, 20);
    box.appendChild(ph);
  }

  function attachStaticThumb(box, imgUrl, opts, cardEl) {
    const isGif = Boolean(opts && opts.isGif);
    const img = document.createElement('img');
    img.className = 'media-thumb-img';
    img.alt = '';
    img.decoding = 'async';
    let frozenCanvas = null, settledFallback = false;
    const task = {
      card: cardEl || box, img, url: imgUrl, isGif, gen: thumbLoader.sessionGen,
      started: false, settled: false, cancelled: false, timerId: null, triggerFallback: null,
    };
    const triggerFallback = () => {
      if (settledFallback || task.cancelled) { finishThumbTask(task); return; }
      settledFallback = true;
      finishThumbTask(task);
      if (img.parentNode) img.parentNode.removeChild(img);
      if (frozenCanvas && frozenCanvas.parentNode) frozenCanvas.parentNode.removeChild(frozenCanvas);
      mountFallbackThumb(box, opts);
    };
    task.triggerFallback = triggerFallback;

    if (isGif) {
      frozenCanvas = document.createElement('canvas');
      frozenCanvas.className = 'media-thumb-canvas';
      box.appendChild(frozenCanvas);
      img.style.opacity = '0';
      img.style.pointerEvents = 'none';
      img.addEventListener('load', () => {
        if (task.cancelled) { finishThumbTask(task); return; }
        if (!img.naturalWidth) { triggerFallback(); return; }
        try {
          const nw = img.naturalWidth || 240, nh = img.naturalHeight || 150, scale = Math.min(1, 320 / Math.max(nw, nh));
          frozenCanvas.width = Math.max(1, Math.round(nw * scale));
          frozenCanvas.height = Math.max(1, Math.round(nh * scale));
          const ctx = frozenCanvas.getContext('2d');
          if (ctx) ctx.drawImage(img, 0, 0, frozenCanvas.width, frozenCanvas.height);
          img.removeAttribute('src');
          if (img.parentNode) img.parentNode.removeChild(img);
          finishThumbTask(task);
        } catch { triggerFallback(); }
      });
    } else {
      img.addEventListener('load', () => {
        if (task.cancelled) { finishThumbTask(task); return; }
        if (!img.naturalWidth) { triggerFallback(); return; }
        finishThumbTask(task);
      });
    }

    img.addEventListener('error', triggerFallback);
    box.appendChild(img);
    if (cardEl) cardEl._thumbTask = task;
    const obs = getThumbObserver();
    if (obs && cardEl) obs.observe(cardEl);
    else { thumbLoader.queue.push(task); thumbLoader.queuedSet.add(task); window.setTimeout(pumpThumbQueue, 0); }
    return { frozenCanvas };
  }

  function paintProceduralWorld(canvas, worldId) {
    const isLight = PS.state.isSlotLight();
    if (worldId === 'daylight-blinds') PS.pad.drawDaylightBlindsStatic(canvas, isLight);
    else if (worldId === 'liquid-mica' || worldId === 'monolith-meridian') PS.pad.drawLiquidMicaStatic(canvas, isLight);
    else PS.pad.drawObsidianCausticsStatic(canvas, isLight);
  }

  function buildGalleryCard(opts) {
    const { t } = PS.i18n;
    const card = document.createElement('article');
    card.className = 'media-card' + (opts.selected ? ' is-selected' : '');
    if (opts.cardKind) card.setAttribute('data-card-kind', opts.cardKind);
    if (opts.cardId !== undefined) card.setAttribute('data-card-id', String(opts.cardId));
    if (opts.cardPath) card.setAttribute('data-card-path', String(opts.cardPath));
    if (opts.badgeBaseText) card.setAttribute('data-badge-label', String(opts.badgeBaseText));
    if (opts.isVideo) card.setAttribute('data-badge-video', '1');

    const selectBtn = document.createElement('button');
    selectBtn.type = 'button';
    selectBtn.className = 'media-card-btn';
    selectBtn.setAttribute('aria-pressed', opts.selected ? 'true' : 'false');
    selectBtn.setAttribute('aria-label', opts.title);
    if (opts.loading) {
      card.setAttribute('aria-busy', 'true');
      selectBtn.style.opacity = '0.72';
      selectBtn.style.cursor = 'wait';
    }

    const box = document.createElement('div');
    box.className = 'media-thumb-box';
    selectBtn.appendChild(box);

    if (opts.thumbUrl) {
      attachStaticThumb(box, opts.thumbUrl, {
        isGif: opts.isGif,
        fallbackIcon: opts.isVideo ? 'film' : null,
        fallbackCanvasPainter: opts.proceduralId ? (cv) => paintProceduralWorld(cv, opts.proceduralId) : null,
      }, card);
    } else if (opts.proceduralId) {
      const canvas = document.createElement('canvas');
      canvas.className = 'media-thumb-canvas';
      paintProceduralWorld(canvas, opts.proceduralId);
      box.appendChild(canvas);
    } else {
      mountFallbackThumb(box, { fallbackIcon: 'film' });
    }

    if (opts.badgeText) {
      const badge = document.createElement('span');
      badge.className = 'media-badge' + (opts.badgeVideo ? ' is-video' : '');
      badge.textContent = opts.badgeText;
      box.appendChild(badge);
    }

    const meta = document.createElement('div');
    meta.className = 'media-card-meta';
    const titleEl = document.createElement('span');
    titleEl.className = 'media-card-title';
    titleEl.textContent = opts.title;
    titleEl.title = opts.title;
    meta.appendChild(titleEl);
    selectBtn.appendChild(meta);
    card.appendChild(selectBtn);

    const actions = document.createElement('div');
    actions.className = 'media-card-actions';
    if (typeof opts.onToggleFav === 'function') {
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'card-icon-btn' + (opts.favorited ? ' is-starred' : '');
      favBtn.title = opts.favorited ? t('unstarTip') : t('starTip');
      favBtn.setAttribute('aria-label', favBtn.title);
      PS.pad.setNodeIcon(favBtn, opts.favorited ? 'starFilled' : 'starOutline', 12);
      favBtn.addEventListener('click', (ev) => { ev.stopPropagation(); opts.onToggleFav(); });
      actions.appendChild(favBtn);
    }
    if (typeof opts.onRemove === 'function') {
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'card-icon-btn is-remove';
      rmBtn.title = t('removeTip');
      rmBtn.setAttribute('aria-label', rmBtn.title);
      PS.pad.setNodeIcon(rmBtn, 'close', 12);
      rmBtn.addEventListener('click', (ev) => { ev.stopPropagation(); opts.onRemove(); });
      actions.appendChild(rmBtn);
    }
    if (actions.childNodes.length > 0) card.appendChild(actions);

    selectBtn.addEventListener('click', () => {
      if (typeof opts.onSelect === 'function') opts.onSelect();
    });
    return card;
  }

  function getActiveSourceName() {
    const { state, getActiveSlot } = PS.state;
    const { t } = PS.i18n;
    const src = getActiveSlot().source || {};
    if (src.kind === 'steam' && src.steamId) {
      const found = state.steamItems.find((it) => String(it.id) === String(src.steamId));
      return found ? found.title : `Steam #${src.steamId}`;
    }
    if (src.kind === 'local' && (src.path || src.assetId)) {
      const found = state.config.library.recent.find((it) => it.id === src.assetId || (src.path && it.path === src.path));
      if (found) return found.name;
      return String(src.path || '').split(/[\\/]/).pop() || t('badgeImage');
    }
    const id = src.builtinId;
    if (id === 'daylight-blinds') return t('builtinBlinds');
    if (id === 'liquid-mica') return t('builtinMica');
    if (id === 'monolith-meridian') return t('builtinMeridian');
    if (id === 'obsidian-facets') return t('builtinFacets');
    return t('builtinCaustics');
  }

  function renderActiveSourcePill() {
    const dom = PS.app.dom;
    const src = PS.state.getActiveSlot().source;
    if (dom['active-source-pill']) dom['active-source-pill'].textContent = getActiveSourceName();
    if (dom['btn-clear-media']) dom['btn-clear-media'].classList.toggle('is-hidden', !(src && (src.kind === 'local' || src.kind === 'steam')));
  }

  const isSlotSelectedBuiltin = (id) => {
    const s = PS.state.getActiveSlot().source;
    if (s.kind !== 'builtin') return false;
    if (s.builtinId === id) return true;
    if (id === 'obsidian-caustics' && s.builtinId === 'obsidian-facets') return true;
    if (id === 'liquid-mica' && s.builtinId === 'monolith-meridian') return true;
    return false;
  };
  const isSlotSelectedRecent = (it) => { const s = PS.state.getActiveSlot().source; return s.kind === 'local' && ((s.assetId && s.assetId === it.id) || Boolean(s.path && it.path && s.path === it.path)); };
  const isSlotSelectedSteam = (id) => { const s = PS.state.getActiveSlot().source; return s.kind === 'steam' && String(s.steamId) === String(id); };

  function makeBuiltinCardOpts(world) {
    const rawThumb = world.id === 'daylight-blinds' ? '/masters/daylight-blinds.avif' : PS.state.getMasterBeautyUrl(world.id);
    return {
      cardKind: 'builtin', cardId: world.id, title: PS.i18n.t(world.key), proceduralId: world.id,
      thumbUrl: rawThumb ? PS.api.buildStudioUrl(rawThumb) : '', badgeText: PS.i18n.t('badgeBuiltin'),
      selected: isSlotSelectedBuiltin(world.id), favorited: PS.state.isFavorited('builtin', world.id),
      onSelect: () => { void selectBuiltinWorld(world.id); }, onToggleFav: () => handleToggleFavorite('builtin', world.id),
    };
  }

  function makeRecentCardOpts(item, favOnly) {
    const { t } = PS.i18n;
    const url = PS.api.buildMediaUrl('recent', item.id), isVideo = item.kind === 'video';
    return {
      cardKind: 'recent', cardId: item.id, cardPath: item.path || '', title: item.name,
      thumbUrl: isVideo ? '' : url, isVideo, isGif: !isVideo && /\.gif$/i.test(item.name || item.path || ''),
      badgeText: isVideo ? t('badgeVideo') : t('badgeImage'), badgeVideo: isVideo,
      selected: isSlotSelectedRecent(item), favorited: favOnly ? true : PS.state.isFavorited('recent', item.id),
      onSelect: () => handleSelectRecent(item), onToggleFav: () => handleToggleFavorite('recent', item.id),
      ...(favOnly ? {} : { onRemove: () => handleRemoveRecent(item.id) }),
    };
  }

  function makeSteamCardOpts(item, favOnly) {
    const { t } = PS.i18n;
    const isScene = item.type === 'scene' && Boolean(item.supported);
    const isVideo = !isScene && Boolean(item.type === 'video' || item.playable);
    const loading = Boolean(PS.state.state.pendingSteamId && String(PS.state.state.pendingSteamId) === String(item.id));
    const baseBadge = isScene ? 'Scene' : isVideo ? t('badgeSteamVideo') : (item.type === 'web' || item.sandboxPending) && !favOnly ? t('badgeSteamWeb') : t('badgeSteamCover');
    return {
      cardKind: 'steam', cardId: String(item.id), title: item.title || `#${item.id}`,
      thumbUrl: item.hasPreview !== false ? PS.api.buildMediaUrl('steam-thumb', item.id) : '',
      isVideo, isGif: String(item.previewExt || '').toLowerCase() === '.gif',
      badgeBaseText: baseBadge, badgeText: loading ? '…' : baseBadge, badgeVideo: (isVideo || isScene) && !loading, loading,
      selected: isSlotSelectedSteam(item.id), favorited: favOnly ? true : PS.state.isFavorited('steam', item.id),
      onSelect: () => handleSelectSteam(item), onToggleFav: () => handleToggleFavorite('steam', item.id),
    };
  }

  function getGalleryDataSignature() {
    const st = PS.state.state;
    const recentIds = (st.config.library.recent || []).map((r) => r.id).join(',');
    const favs = (st.config.library.favorites || []).join(',');
    const steamKey = `${st.config.steam.authorizedRoot || ''}|${st.config.steam.filter || 'all'}|${st.steamItems.length}|${st.steamCandidates.length}`;
    const builtinKey = st.activeTab === 'builtin' ? `${st.activeSlot}|${st.skin}` : '';
    return `${st.activeTab}|${st.localFilter}|${st.lang}|${builtinKey}|${recentIds}|${favs}|${steamKey}`;
  }

  function syncSelectionClasses() {
    const dom = PS.app.dom, st = PS.state.state;
    const pendingSteam = st.pendingSteamId ? String(st.pendingSteamId) : '';
    for (const grid of [dom['builtin-grid'], dom['recent-grid'], dom['steam-grid']]) {
      if (!grid) continue;
      for (const card of grid.querySelectorAll('.media-card[data-card-kind]')) {
        const kind = card.getAttribute('data-card-kind'), id = card.getAttribute('data-card-id') || '';
        const selected = kind === 'builtin' ? isSlotSelectedBuiltin(id)
          : kind === 'recent' ? isSlotSelectedRecent({ id, path: card.getAttribute('data-card-path') || '' })
          : kind === 'steam' ? isSlotSelectedSteam(id) : false;
        card.classList.toggle('is-selected', selected);
        const btn = card.querySelector('.media-card-btn');
        if (btn) btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        if (kind === 'steam') {
          const loading = Boolean(pendingSteam && pendingSteam === id);
          if (loading) { card.setAttribute('aria-busy', 'true'); if (btn) { btn.style.opacity = '0.72'; btn.style.cursor = 'wait'; } }
          else { card.removeAttribute('aria-busy'); if (btn) { btn.style.opacity = ''; btn.style.cursor = ''; } }
          const badge = card.querySelector('.media-badge');
          if (badge) {
            badge.textContent = loading ? '…' : (card.getAttribute('data-badge-label') || '');
            badge.classList.toggle('is-video', card.getAttribute('data-badge-video') === '1' && !loading);
          }
        }
      }
    }
    renderActiveSourcePill();
  }

  function renderBuiltinCards() {
    const dom = PS.app.dom;
    clearChildren(dom['builtin-grid']);
    if (PS.state.state.activeTab !== 'builtin') return;
    for (const world of PS.state.BUILTIN_WORLDS) dom['builtin-grid'].appendChild(buildGalleryCard(makeBuiltinCardOpts(world)));
  }

  function renderRecentCards() {
    const dom = PS.app.dom, st = PS.state.state;
    clearChildren(dom['recent-grid']);
    if (st.activeTab !== 'local') return;
    const filter = st.localFilter === 'favorites' ? 'favorites' : 'all';
    if (dom['local-filter-bar']) {
      dom['local-filter-bar'].querySelectorAll('[data-local-filter]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-local-filter') === filter));
    }
    let count = 0;
    if (filter === 'favorites') {
      for (const world of PS.state.BUILTIN_WORLDS) if (PS.state.isFavorited('builtin', world.id)) { count += 1; dom['recent-grid'].appendChild(buildGalleryCard(makeBuiltinCardOpts(world))); }
      for (const item of st.config.library.recent || []) if (PS.state.isFavorited('recent', item.id)) { count += 1; dom['recent-grid'].appendChild(buildGalleryCard(makeRecentCardOpts(item, true))); }
      for (const item of st.steamItems) if (PS.state.isFavorited('steam', item.id)) { count += 1; dom['recent-grid'].appendChild(buildGalleryCard(makeSteamCardOpts(item, true))); }
      dom['recent-empty'].textContent = PS.i18n.t('favoritesEmpty');
    } else {
      const items = st.config.library.recent || [];
      count = items.length;
      for (const item of items) dom['recent-grid'].appendChild(buildGalleryCard(makeRecentCardOpts(item, false)));
      dom['recent-empty'].textContent = PS.i18n.t('recentEmpty');
    }
    dom['recent-count'].textContent = String(count);
    dom['recent-empty'].classList.toggle('is-hidden', count > 0);
  }

  function renderSteamCandidates() {
    const wrap = PS.app.dom['steam-candidates'];
    clearChildren(wrap);
    if (!PS.state.state.steamCandidates.length) { wrap.classList.add('is-hidden'); return; }
    wrap.classList.remove('is-hidden');
    for (const cand of PS.state.state.steamCandidates) {
      const rootPath = cand.root || cand.path || '';
      if (!rootPath) continue;
      const itemEl = document.createElement('div'); itemEl.className = 'steam-cand-item';
      const pathEl = document.createElement('div'); pathEl.className = 'steam-cand-path'; pathEl.textContent = rootPath; itemEl.appendChild(pathEl);
      const foot = document.createElement('div'); foot.className = 'steam-cand-foot';
      const meta = document.createElement('span'); meta.className = 'steam-cand-meta tabular';
      meta.textContent = PS.i18n.t('steamCandMeta', {
        total: Number(cand.totalDirs ?? cand.itemCount ?? cand.total ?? 0),
        video: Number(cand.videoEstimate ?? cand.videoCount ?? cand.video ?? 0),
      });
      foot.appendChild(meta);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'compact-action-btn';
      btn.textContent = PS.i18n.t('steamConfirmBtn'); btn.addEventListener('click', () => handleAuthorizeSteam(rootPath));
      foot.appendChild(btn); itemEl.appendChild(foot); wrap.appendChild(itemEl);
    }
  }

  function renderSteamSection() {
    const dom = PS.app.dom, st = PS.state.state;
    clearChildren(dom['steam-grid']);
    if (st.activeTab !== 'steam') return;
    const connected = Boolean(st.config.steam && st.config.steam.authorizedRoot);
    dom['steam-onboard'].classList.toggle('is-hidden', connected);
    dom['steam-connected'].classList.toggle('is-hidden', !connected);
    if (!connected) { renderSteamCandidates(); return; }
    const filter = st.config.steam.filter || 'all';
    dom['steam-filter-bar'].querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-filter') === filter));
    const stats = st.steamStats || {}, totalUsable = st.steamItems.length;
    const videoCount = typeof stats.video === 'number' ? stats.video : st.steamItems.filter((it) => it.type === 'video').length;
    const sceneCount = typeof stats.scene === 'number' ? stats.scene : Math.max(0, totalUsable - videoCount);
    dom['steam-stats-text'].textContent = PS.i18n.t('steamStats', { total: totalUsable, video: videoCount, scene: sceneCount });
    const visible = st.steamItems.filter((it) => filter === 'video' ? it.type === 'video' : filter === 'scene' ? it.type === 'scene' : true);
    dom['steam-empty'].classList.toggle('is-hidden', visible.length > 0);
    for (const item of visible) dom['steam-grid'].appendChild(buildGalleryCard(makeSteamCardOpts(item, false)));
  }

  // 按需渲染当前激活 Tab 并清理隐藏 Tab 的缩略图 DOM，切换或重建前先取消旧批次排队
  function renderActiveGalleryTab() {
    resetThumbQueue();
    renderBuiltinCards();
    renderRecentCards();
    renderSteamSection();
    lastRenderedSig = getGalleryDataSignature();
  }

  function renderTabs(opts) {
    const dom = PS.app.dom;
    const st = PS.state.state;
    const force = Boolean(opts && opts.force);
    for (const tab of ['builtin', 'local', 'steam']) {
      const active = st.activeTab === tab;
      const btn = dom[`tab-btn-${tab}`];
      const panel = dom[`panel-${tab}`];
      if (btn) { btn.classList.toggle('is-active', active); btn.setAttribute('aria-selected', active ? 'true' : 'false'); }
      if (panel) { panel.classList.toggle('is-active', active); panel.hidden = !active; }
    }
    const nextSig = getGalleryDataSignature();
    if (!force && lastRenderedSig && lastRenderedSig === nextSig) {
      syncSelectionClasses();
      return;
    }
    renderActiveGalleryTab();
  }

  function applyActionError(err, fallbackRollback) {
    const st = PS.state.state;
    st.offlineMode = Boolean(!err || err.isNetworkError !== false);
    const prevSig = getGalleryDataSignature();
    if (err && err.responseBody && err.responseBody.config) PS.state.applyServerConfig(err.responseBody.config);
    else if (typeof fallbackRollback === 'function') fallbackRollback();
    const nextSig = getGalleryDataSignature();
    PS.app.renderAll({ force: prevSig !== nextSig });
    PS.app.showToast((err && err.responseBody && err.responseBody.error) || PS.i18n.t('toastActionFailed'));
  }

  async function selectBuiltinWorld(builtinId) {
    const { state, wakeIfDisabled, applyStoredRecipeToSlot, ensureFreshStageOnPick } = PS.state;
    const seq = PS.api.nextMutationSeq();
    const targetSlotKey = state.activeSlot;
    const prevEnabled = Boolean(state.config.enabled);
    const prevSlot = JSON.parse(JSON.stringify(state.config.slots[targetSlotKey]));
    state.pendingSteamId = '';
    wakeIfDisabled();
    state.config.slots[targetSlotKey].source = { kind: 'builtin', builtinId, path: '', steamId: '', assetId: '' };
    if (!applyStoredRecipeToSlot(targetSlotKey)) ensureFreshStageOnPick(targetSlotKey);
    PS.app.renderTopbar();
    PS.app.renderMoodBar();
    PS.app.renderDarkroom();
    syncSelectionClasses();

    const slotPatch = JSON.parse(JSON.stringify(state.config.slots[targetSlotKey]));
    const ok = await PS.api.commitConfigImmediate(
      { enabled: true, slots: { [targetSlotKey]: slotPatch } },
      {
        mutationSeq: seq,
        rollbackEnabled: prevEnabled,
        rollbackFn: () => {
          if (!PS.api.isLatestMutationSeq(seq)) return;
          state.config.enabled = prevEnabled;
          state.config.slots[targetSlotKey] = prevSlot;
        },
      }
    );
    if (!PS.api.isLatestMutationSeq(seq)) return;
    if (!ok) { PS.app.renderAll(); return; }
    PS.app.notifyParentStudioReady();
  }

  async function handlePickMedia() {
    const { state, getActiveSlot, getSlotMeta, applyServerConfig, applyStoredRecipeToSlot, ensureFreshStageOnPick } = PS.state;
    const seq = PS.api.nextMutationSeq();
    state.pendingSteamId = '';
    const targetSlotKey = state.activeSlot;
    const wasLegacySlot = !getSlotMeta(targetSlotKey).hasExplicitStage;
    try {
      const res = await PS.api.apiAction('pick-media', { slot: targetSlotKey, autoEnable: true }, { mutationSeq: seq });
      if (!res || res.aborted || res.stale || !PS.api.isLatestMutationSeq(seq)) return;
      state.offlineMode = false;
      state.lastFullSyncAt = Date.now();
      if (res.canceled || res.cancelled) return;
      if (res.manualRequired) { PS.app.showToast(PS.i18n.t('toastManualPathHint')); return; }
      if (res.ok === false) {
        if (res.config) applyServerConfig(res.config);
        PS.app.renderAll(); renderActiveGalleryTab();
        PS.app.showToast(res.error || PS.i18n.t('toastActionFailed'));
        return;
      }
      let needCommit = false;
      if (res.config) {
        applyServerConfig(res.config);
        const restored = applyStoredRecipeToSlot(targetSlotKey);
        if (!state.config.enabled) { state.config.enabled = true; needCommit = true; }
        if (!restored && wasLegacySlot) {
          const slot = state.config.slots[targetSlotKey] || getActiveSlot();
          slot.stage = 'melt'; slot.blurPx = 0;
          getSlotMeta(targetSlotKey).hasExplicitStage = true;
          getSlotMeta(targetSlotKey).userAdjustedBlur = false;
          needCommit = true;
        }
        if (needCommit) {
          void PS.api.commitConfigImmediate(
            { enabled: true, slots: { [targetSlotKey]: state.config.slots[targetSlotKey] } },
            { mutationSeq: seq }
          );
        }
      } else {
        await PS.api.refreshFullState({ resetRetries: true });
        if (!PS.api.isLatestMutationSeq(seq)) return;
        if (!applyStoredRecipeToSlot(targetSlotKey) && wasLegacySlot && ensureFreshStageOnPick(targetSlotKey)) {
          void PS.api.commitConfigImmediate();
        }
      }
      PS.app.renderAll();
      PS.app.notifyParentStudioReady();
    } catch (err) {
      if (PS.api.isLatestMutationSeq(seq)) applyActionError(err);
    }
  }

  async function handleClearMedia() {
    const { state, applyServerConfig, applyStoredRecipeToSlot } = PS.state;
    const seq = PS.api.nextMutationSeq();
    state.pendingSteamId = '';
    const targetSlotKey = state.activeSlot;
    const prevSlot = JSON.parse(JSON.stringify(state.config.slots[targetSlotKey]));
    state.config.slots[targetSlotKey].source = {
      kind: 'builtin', builtinId: targetSlotKey === 'light' ? 'daylight-blinds' : 'obsidian-caustics', path: '', steamId: '', assetId: '',
    };
    applyStoredRecipeToSlot(targetSlotKey);
    PS.app.renderAll();
    try {
      const res = await PS.api.apiAction('clear-media', { slot: targetSlotKey }, { mutationSeq: seq });
      if (!res || res.aborted || res.stale || !PS.api.isLatestMutationSeq(seq)) return;
      state.offlineMode = false;
      if (res.ok === false) {
        if (res.config) applyServerConfig(res.config);
        else state.config.slots[targetSlotKey] = prevSlot;
        PS.app.renderAll(); renderActiveGalleryTab();
        PS.app.showToast(res.error || PS.i18n.t('toastActionFailed'));
        return;
      }
      state.lastFullSyncAt = Date.now();
      if (res.config) { applyServerConfig(res.config); applyStoredRecipeToSlot(targetSlotKey); }
      PS.app.renderAll();
      PS.app.notifyParentStudioReady();
      PS.app.showToast(PS.i18n.t('toastCleared'));
    } catch (err) {
      if (!PS.api.isLatestMutationSeq(seq)) return;
      if (err && err.isNetworkError === false) {
        applyActionError(err, () => { state.config.slots[targetSlotKey] = prevSlot; });
        return;
      }
      const slotPatch = JSON.parse(JSON.stringify(state.config.slots[targetSlotKey]));
      void PS.api.commitConfigImmediate(
        { slots: { [targetSlotKey]: slotPatch } },
        { mutationSeq: seq, rollbackFn: () => { if (PS.api.isLatestMutationSeq(seq)) state.config.slots[targetSlotKey] = prevSlot; } }
      );
    }
  }

  async function handleDeferredSelect(action, payload, opts) {
    const { state, getSlotMeta, applyServerConfig, applyStoredRecipeToSlot } = PS.state;
    const seq = PS.api.nextMutationSeq();
    const targetSlotKey = state.activeSlot;
    const wasLegacySlot = !getSlotMeta(targetSlotKey).hasExplicitStage;
    const loadingSteamId = opts && opts.steamId ? String(opts.steamId) : '';
    state.pendingSteamId = loadingSteamId;
    if (loadingSteamId) syncSelectionClasses();
    try {
      const res = await PS.api.apiAction(action, payload, { abortable: true, mutationSeq: seq });
      if (loadingSteamId && state.pendingSteamId === loadingSteamId) state.pendingSteamId = '';
      if (!res || res.aborted || res.stale || !PS.api.isLatestMutationSeq(seq)) {
        if (loadingSteamId) syncSelectionClasses();
        return;
      }
      state.offlineMode = false;
      if (res.ok === false) {
        if (res.config) applyServerConfig(res.config);
        if (res.diagnostics) state.diagnostics = { ...state.diagnostics, ...res.diagnostics };
        PS.app.renderAll(); PS.app.notifyParentStudioReady();
        PS.app.showToast(res.error || PS.i18n.t('toastActionFailed'));
        return;
      }
      state.lastFullSyncAt = Date.now();
      const prevSig = getGalleryDataSignature();
      if (res.config) {
        applyServerConfig(res.config);
        if (!applyStoredRecipeToSlot(targetSlotKey) && wasLegacySlot) {
          const ts = state.config.slots[targetSlotKey];
          if (ts) { ts.stage = 'melt'; ts.blurPx = 0; }
          void PS.api.commitConfigImmediate({ slots: { [targetSlotKey]: ts } }, { mutationSeq: seq });
        }
      }
      if (res.diagnostics) state.diagnostics = { ...state.diagnostics, ...res.diagnostics };
      const nextSig = getGalleryDataSignature();
      PS.app.renderAll({ force: prevSig !== nextSig });
      PS.app.notifyParentStudioReady();
    } catch (err) {
      if (loadingSteamId && state.pendingSteamId === loadingSteamId) state.pendingSteamId = '';
      if (!PS.api.isLatestMutationSeq(seq)) { if (loadingSteamId) syncSelectionClasses(); return; }
      applyActionError(err);
    }
  }

  function handleSelectRecent(item) {
    const { state } = PS.state;
    return handleDeferredSelect('select-recent', { id: item.id, slot: state.activeSlot, autoEnable: true }, {});
  }

  function handleSelectSteam(item) {
    const { state } = PS.state;
    const id = String(item.id);
    return handleDeferredSelect('select-steam', { id, workshopId: id, steamId: id, slot: state.activeSlot, autoEnable: true }, { steamId: id });
  }

  async function handleRemoveRecent(id) {
    const st = PS.state.state;
    st.config.library.recent = st.config.library.recent.filter((it) => it.id !== id);
    renderActiveGalleryTab();
    try {
      const res = await PS.api.apiAction('remove-recent', { id });
      if (res && res.ok !== false) { st.offlineMode = false; st.lastFullSyncAt = Date.now(); }
      if (res && res.config) st.config = PS.state.normalizeConfig(res.config);
      PS.app.renderAll();
    } catch {
      PS.app.showToast(PS.i18n.t('toastActionFailed'));
    }
  }

  async function handleToggleFavorite(type, id) {
    const st = PS.state.state;
    const key = PS.state.makeFavKey(type, id);
    const favs = st.config.library.favorites;
    const idx = favs.indexOf(key);
    const rawIdx = favs.indexOf(String(id));
    if (idx >= 0) favs.splice(idx, 1);
    else if (rawIdx >= 0) favs.splice(rawIdx, 1);
    else favs.push(key);
    renderActiveGalleryTab();
    try {
      const res = await PS.api.apiAction('toggle-favorite', { key, id: String(id), kind: type });
      if (res && res.ok !== false) { st.offlineMode = false; st.lastFullSyncAt = Date.now(); }
      if (res && res.config) {
        st.config = PS.state.normalizeConfig(res.config);
        renderActiveGalleryTab();
      }
    } catch {
      void PS.api.commitConfigImmediate();
    }
  }

  async function handleDetectSteam() {
    const dom = PS.app.dom;
    const st = PS.state.state;
    dom['btn-detect-steam'].disabled = true;
    dom['detect-steam-label'].textContent = PS.i18n.t('steamDetecting');
    try {
      const res = await PS.api.apiAction('detect-steam', {});
      st.offlineMode = false;
      st.lastFullSyncAt = Date.now();
      const list = Array.isArray(res?.libraries) ? res.libraries : Array.isArray(res?.candidates) ? res.candidates : Array.isArray(res?.paths) ? res.paths.map((p) => typeof p === 'string' ? { root: p } : p) : [];
      st.steamCandidates = list;
      renderSteamCandidates();
      if (!list.length) { dom['steam-manual-form'].classList.remove('is-hidden'); PS.app.showToast(PS.i18n.t('steamNoFound')); }
    } catch {
      PS.app.showToast(PS.i18n.t('toastActionFailed'));
    } finally {
      dom['btn-detect-steam'].disabled = false;
      dom['detect-steam-label'].textContent = PS.i18n.t('steamDetectBtn');
    }
  }

  async function handleAuthorizeSteam(rootPath) {
    const st = PS.state.state;
    const cleanRoot = String(rootPath || '').trim();
    try {
      const authRes = await PS.api.apiAction('authorize-steam', { path: cleanRoot, authorizedRoot: cleanRoot, root: cleanRoot });
      if (authRes && authRes.ok === false) { PS.app.showToast(authRes.error || PS.i18n.t('toastActionFailed')); return; }
      st.offlineMode = false;
      st.lastFullSyncAt = Date.now();
      if (authRes && authRes.config) st.config = PS.state.normalizeConfig(authRes.config);
      else st.config.steam.authorizedRoot = cleanRoot;
      if (!cleanRoot) {
        st.steamItems = []; st.steamCandidates = []; st.steamStats = { total: 0, video: 0, scene: 0, web: 0, filtered: 0 };
        renderActiveGalleryTab(); PS.app.showToast(PS.i18n.t('toastDisconnected'));
        return;
      }
      await handleScanSteam(true);
      PS.app.showToast(PS.i18n.t('toastConnected'));
    } catch {
      PS.app.showToast(PS.i18n.t('toastActionFailed'));
    }
  }

  async function handleScanSteam(force) {
    const dom = PS.app.dom;
    const st = PS.state.state;
    if (!st.config.steam.authorizedRoot) return;
    dom['btn-rescan-steam'].disabled = true;
    dom['btn-rescan-steam'].textContent = PS.i18n.t('steamScanning');
    try {
      const res = await PS.api.apiAction('scan-steam', { force: Boolean(force) });
      st.offlineMode = false;
      st.lastFullSyncAt = Date.now();
      if (res && Array.isArray(res.items)) st.steamItems = res.items;
      if (res && res.stats && typeof res.stats === 'object') st.steamStats = res.stats;
      renderActiveGalleryTab(); renderActiveSourcePill();
    } catch {
      PS.app.showToast(PS.i18n.t('toastActionFailed'));
    } finally {
      dom['btn-rescan-steam'].disabled = false;
      dom['btn-rescan-steam'].textContent = PS.i18n.t('steamRescan');
    }
  }

  PS.gallery = {
    clearChildren, clearHoverPreview, scheduleHoverPreview, attachStaticThumb, buildGalleryCard, resetThumbQueue,
    getActiveSourceName, renderActiveSourcePill, isSlotSelectedBuiltin, isSlotSelectedRecent, isSlotSelectedSteam,
    getGalleryDataSignature, syncSelectionClasses,
    renderBuiltinCards, renderRecentCards, renderSteamCandidates, renderSteamSection, renderActiveGalleryTab, renderTabs,
    selectBuiltinWorld, handlePickMedia, handleClearMedia, handleSelectRecent, handleRemoveRecent,
    handleToggleFavorite, handleDetectSteam, handleAuthorizeSteam, handleScanSteam, handleSelectSteam,
  };
})();
