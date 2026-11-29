// Obsidian Prism — Wallpaper Studio v5 主应用编排（极简三层策展、4 档导演气质、平滑暗房抽屉与零回弹重置）
(function () {
  'use strict';
  const PS = (window.__prismStudio = window.__prismStudio || {});
  const dom = {};

  const TEXT_BINDINGS = (
    'brand-title:title|hud-cta-label:floatingHud|slot-label-dark:slotDark|slot-label-light:slotLight|' +
    'wake-banner-text:wakeText|btn-wake-enable:wakeBtn|gallery-heading:galleryTitle|' +
    'tab-btn-builtin:tabBuiltin|tab-btn-local:tabLocal|tab-btn-steam:tabSteam|' +
    'local-filter-all:localFilterAll|local-filter-fav:localFilterFav|' +
    'pick-media-title:addLocalTitle|pick-media-sub:addLocalSub|recent-subhead:recentSubhead|recent-empty:recentEmpty|' +
    'steam-onboard-title:steamOnboardTitle|steam-onboard-desc:steamOnboardDesc|detect-steam-label:steamDetectBtn|' +
    'btn-toggle-manual-steam:steamManualToggle|btn-authorize-manual:steamManualConnect|' +
    'filter-btn-all:filterAll|filter-btn-video:filterVideo|filter-btn-scene:filterScene|' +
    'steam-empty:steamEmpty|btn-rescan-steam:steamRescan|btn-disconnect-steam:steamDisconnect|' +
    'mood-heading:moodTitle|mood-auto:moodAuto|mood-editorial:moodEditorial|mood-focus:moodFocus|mood-immersive:moodImmersive|' +
    'peek-label:peekBtn|split-label:splitBtn|contrast-hint-text:contrastHint|btn-fix-contrast:contrastFixBtn|' +
    'darkroom-title:darkroomTitle|curator-reset-label:curatorResetTip|darkroom-more-summary:darkroomMore|' +
    'console-heading:consoleTitle|stage-label-melt:stageMelt|stage-label-island:stageIsland|stage-label-aperture:stageAperture|' +
    'xy-x-label:xyExposure|xy-y-label:xySoftness|xy-corner-bl:xyCornerCrisp|xy-corner-br:xyCornerHigh|' +
    'xy-corner-tl:xyCornerBlur|xy-guard-pill:xyGuardBadge|xy-pad-hint:xyHint|' +
    'adv-depth-label:advDepthLabel|adv-depth-sub:advDepthSub|depth-auto:depthAuto|depth-off:depthOff|' +
    'vibe-label:vibeLabel|vibe-static:vibeStatic|vibe-ambient:vibeAmbient|vibe-reactive:vibeReactive|' +
    'adv-focal-label:advFocalLabel|focal-auto:focalAuto|focal-left:focalLeft|focal-center:focalCenter|focal-right:focalRight|' +
    'adv-fit-label:advFitLabel|fit-cover:fitCover|fit-contain:fitContain|' +
    'slider-cohesion-label:advCohesionLabel|slider-reading-label:advReadingLabel|slider-sidebar-label:advSidebarLabel|' +
    'adv-guard-label:advGuardLabel|adv-guard-sub:advGuardSub|' +
    'adv-brand-resonance-label:advBrandResonanceLabel|adv-brand-resonance-sub:advBrandResonanceSub|' +
    'adv-ambilight-label:advAmbilightLabel|adv-ambilight-sub:advAmbilightSub|' +
    'adv-gallery-curtain-label:advGalleryCurtainLabel|adv-gallery-curtain-sub:advGalleryCurtainSub|' +
    'adv-focus-sink-label:advFocusSinkLabel|adv-focus-sink-sub:advFocusSinkSub|' +
    'adv-home-plaque-label:advHomePlaqueLabel|adv-home-plaque-sub:advHomePlaqueSub|' +
    'adv-grain-label:advGrainLabel|adv-grain-sub:advGrainSub|' +
    'adv-sync-label:advSyncLabel|adv-mascot-label:advMascotLabel|adv-blur-pause-label:advPauseBlurLabel'
  ).split('|').map((s) => s.split(':'));

  const EXTRA_DOM_IDS = (
    'studio-app|btn-theme-toggle|theme-toggle-icon|theme-toggle-label|power-label|master-toggle|' +
    'btn-floating-hud|hud-cta-icon|slot-btn-dark|slot-btn-light|polarity-nudge-bar|polarity-nudge-text|' +
    'btn-nudge-preview|btn-nudge-dismiss|wake-banner|active-source-pill|panel-builtin|panel-local|panel-steam|' +
    'builtin-grid|btn-pick-media|pick-media-icon|btn-clear-media|clear-media-icon|local-filter-bar|' +
    'recent-count|recent-grid|steam-onboard|steam-brand-icon|btn-detect-steam|steam-candidates|' +
    'steam-manual-form|steam-manual-input|steam-connected|steam-stats-text|steam-filter-bar|steam-grid|' +
    'curator-badge-text|director-mood-bar|btn-peek|peek-icon|btn-split|split-icon|contrast-hint-bar|' +
    'btn-darkroom-toggle|darkroom-chevron|darkroom-drawer|curator-gene-strip|curator-swatches|' +
    'darkroom-diag-badge|btn-curator-reset|curator-reset-icon|xy-x-value|xy-y-value|xy-pad-frame|' +
    'xy-pad-canvas|depth-sandwich-bar|stage-bar|stage-icon-melt|stage-icon-island|stage-icon-aperture|' +
    'vibe-bar|focal-bar|fit-bar|slider-cohesion-val|slider-cohesion|slider-reading-val|slider-reading|' +
    'slider-sidebar-val|slider-sidebar|toggle-wcag-lock|toggle-brand-resonance|toggle-ambilight|' +
    'toggle-gallery-curtain|toggle-focus-sink|toggle-home-plaque|toggle-film-grain|toggle-sync-slots|' +
    'toggle-mascot-res|toggle-pause-blur|studio-toast'
  ).split('|');

  function cacheDom() {
    for (const id of EXTRA_DOM_IDS) dom[id] = document.getElementById(id);
    for (const [id] of TEXT_BINDINGS) dom[id] = document.getElementById(id);
  }

  function showToast(message) {
    const st = PS.state.state;
    if (!dom['studio-toast'] || !message) return;
    dom['studio-toast'].textContent = String(message);
    dom['studio-toast'].classList.remove('is-hidden');
    if (st.toastTimer) window.clearTimeout(st.toastTimer);
    st.toastTimer = window.setTimeout(() => {
      st.toastTimer = null;
      dom['studio-toast'].classList.add('is-hidden');
    }, 2400);
  }

  function notifyParentStudioReady() {
    try {
      if (window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
        window.parent.postMessage({ type: 'wallpaper-studio-ready' }, '*');
      }
    } catch {}
  }

  function renderSlotButtons() {
    const st = PS.state.state;
    const isDark = st.activeSlot === 'dark';
    dom['slot-btn-dark'].classList.toggle('is-active', isDark);
    dom['slot-btn-dark'].setAttribute('aria-selected', isDark ? 'true' : 'false');
    dom['slot-btn-light'].classList.toggle('is-active', !isDark);
    dom['slot-btn-light'].setAttribute('aria-selected', !isDark ? 'true' : 'false');
  }

  function renderPolarityNudge() {
    const bar = dom['polarity-nudge-bar'];
    if (!bar) return;
    const st = PS.state.state;
    const snap = PS.state.getActiveCuratorSnapshot();
    const pressure = snap.polarityPressure;
    const key = `${snap.mediaKey}|${st.hostTheme}`;
    const show = Boolean(st.config.enabled && pressure && pressure.shouldNudge && st.nudgeDismissedKey !== key);
    bar.classList.toggle('is-hidden', !show);
    if (!show) return;
    const recLight = pressure.recommendedPolarity === 'light';
    dom['polarity-nudge-text'].textContent = PS.i18n.t(recLight ? 'nudgeBrightForDark' : 'nudgeDarkForLight');
    dom['btn-nudge-preview'].textContent = PS.i18n.t(recLight ? 'nudgePreviewLight' : 'nudgePreviewDark');
    dom['btn-nudge-preview'].setAttribute('data-target-slot', recLight ? 'light' : 'dark');
    dom['btn-nudge-dismiss'].textContent = PS.i18n.t('nudgeDismiss');
  }

  function setThemeToggleIcon(container, isLight) {
    if (!container) return;
    while (container.firstChild) container.removeChild(container.firstChild);
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    for (const [k, v] of [['width', '13'], ['height', '13'], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round'], ['aria-hidden', 'true']]) svg.setAttribute(k, v);
    if (isLight) {
      const c = document.createElementNS(ns, 'circle'), p = document.createElementNS(ns, 'path');
      c.setAttribute('cx', '12'); c.setAttribute('cy', '12'); c.setAttribute('r', '4.2');
      p.setAttribute('d', 'M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6');
      svg.appendChild(c); svg.appendChild(p);
    } else {
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z');
      svg.appendChild(p);
    }
    container.appendChild(svg);
  }

  function renderThemeToggle() {
    const btn = dom['btn-theme-toggle'];
    if (!btn) return;
    const st = PS.state.state, isLight = st.hostTheme === 'light';
    const ov = PS.state.normalizeThemeOverride(st.themeOverride), isAuto = ov === 'auto';
    setThemeToggleIcon(dom['theme-toggle-icon'], isLight);
    if (dom['theme-toggle-label']) dom['theme-toggle-label'].textContent = PS.i18n.t(isLight ? 'themeLight' : 'themeDark');
    const tip = PS.i18n.t(isAuto ? (isLight ? 'themeTipAutoLight' : 'themeTipAutoDark') : (isLight ? 'themeTipManualLight' : 'themeTipManualDark'));
    btn.title = tip; btn.setAttribute('aria-label', tip); btn.setAttribute('data-theme-mode', ov);
    btn.setAttribute('aria-pressed', isAuto ? 'false' : 'true'); btn.classList.toggle('is-manual', !isAuto);
  }

  function renderTopbar() {
    const enabled = Boolean(PS.state.state.config.enabled);
    dom['studio-app'].setAttribute('data-enabled', enabled ? 'true' : 'false');
    dom['master-toggle'].setAttribute('aria-checked', enabled ? 'true' : 'false');
    dom['power-label'].textContent = PS.i18n.t(enabled ? 'on' : 'off');
    dom['wake-banner'].classList.toggle('is-hidden', enabled);
    if (!enabled) PS.gallery.clearHoverPreview();
    renderThemeToggle();
    renderSlotButtons();
    renderPolarityNudge();
    PS.gallery.renderActiveSourcePill();
  }

  function renderContrastHint() {
    dom['contrast-hint-bar'].classList.toggle('is-hidden', !PS.state.isReadingContrastLow());
  }

  function handleSelectSwatch(idx) {
    const { clamp, wakeIfDisabled, getActiveSlot, recordCurrentMediaRecipe } = PS.state;
    const cleanIdx = Math.round(clamp(idx, 0, 3));
    wakeIfDisabled();
    getActiveSlot().advanced.selectedSwatchIndex = cleanIdx;
    recordCurrentMediaRecipe();
    renderTopbar();
    renderMoodBar();
    renderDarkroom();
    void PS.api.dispatchUiCommand({ command: 'select-swatch', index: cleanIdx });
    void PS.api.commitConfigImmediate();
  }

  function renderCuratorSwatches() {
    const wrap = dom['curator-swatches'];
    if (!wrap) return;
    const { getActiveSlot, getEffectiveSwatches, normalizeSwatchColor } = PS.state;
    const { t } = PS.i18n;
    const slot = getActiveSlot();
    PS.gallery.clearChildren(wrap);
    getEffectiveSwatches().forEach((colorVal, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = slot.advanced.selectedSwatchIndex === idx;
      btn.className = 'curator-swatch' + (active ? ' is-active' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      const swLabel = t('curatorSwatchSelect', { n: idx + 1 });
      btn.setAttribute('aria-label', swLabel);
      btn.title = swLabel;
      btn.style.backgroundColor = normalizeSwatchColor(colorVal);
      btn.addEventListener('click', () => handleSelectSwatch(idx));
      wrap.appendChild(btn);
    });
  }

  function renderMoodBar() {
    const st = PS.state.state;
    const slot = PS.state.getActiveSlot();
    const snap = PS.state.getActiveCuratorSnapshot();
    const { t, formatCuratorStyleLabel } = PS.i18n;
    const mood = PS.state.isValidDirectorMood(slot.directorMood) ? slot.directorMood : 'auto';
    const prefix = snap.customized ? t('curatorCustom') : t('curatorAuto');
    dom['curator-badge-text'].textContent = `${prefix} · ${formatCuratorStyleLabel(snap.archetype, snap.toneKey)}`;

    dom['director-mood-bar'].querySelectorAll('[data-mood]').forEach((btn) => {
      const active = btn.getAttribute('data-mood') === mood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    dom['btn-split'].setAttribute('aria-pressed', st.splitActive ? 'true' : 'false');
    dom['btn-peek'].classList.toggle('is-active', st.peekActive);
    renderContrastHint();
  }

  function renderDarkroom() {
    const st = PS.state.state;
    const slot = PS.state.getActiveSlot();
    const adv = slot.advanced;
    const snap = PS.state.getActiveCuratorSnapshot();
    const { t } = PS.i18n;

    dom['curator-gene-strip'].setAttribute('data-customized', snap.customized ? 'true' : 'false');
    renderCuratorSwatches();

    const rawLc = snap.apcaLc ?? st.diagnostics.apcaLc;
    const lcVal = rawLc != null && Number.isFinite(Number(rawLc)) && Math.abs(Number(rawLc)) > 0
      ? Math.round(Math.abs(Number(rawLc)))
      : (adv.wcagLock ? 90 : 72);
    const framingTag = adv.focalMode === 'auto' ? (snap.objectPositionCss || t('diagFramingAuto')) : t('diagFramingManual');
    dom['darkroom-diag-badge'].textContent = `Lc ${lcVal} · ${framingTag}`;

    const blurInt = Math.round(slot.blurPx);
    dom['xy-x-value'].textContent = `${Math.round(slot.exposure * 100)}%`;
    dom['xy-y-value'].textContent = blurInt === 0 ? t('xyCrispReadout') : `${blurInt}px`;
    dom['xy-y-value'].classList.toggle('is-crisp', blurInt === 0);

    const depthMode = PS.state.normalizeDepthSandwich(adv.depthSandwich);
    dom['depth-sandwich-bar'].querySelectorAll('[data-depth]').forEach((btn) => {
      const active = btn.getAttribute('data-depth') === depthMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    dom['stage-bar'].querySelectorAll('[data-stage]').forEach((btn) => {
      const active = btn.getAttribute('data-stage') === slot.stage;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    dom['vibe-bar'].querySelectorAll('[data-vibe]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-vibe') === slot.vibe);
    });
    dom['focal-bar'].querySelectorAll('[data-focal]').forEach((btn) => {
      const active = btn.getAttribute('data-focal') === adv.focalMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    dom['fit-bar'].querySelectorAll('[data-fit]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-fit') === slot.fit);
    });

    PS.pad.renderVernierSlider(dom['slider-cohesion'], Math.round(adv.surfaceCohesion * 100), 0, 100, dom['slider-cohesion-val']);
    PS.pad.renderVernierSlider(dom['slider-reading'], Math.round(adv.zonalReadingMask * 100), 35, 96, dom['slider-reading-val']);
    PS.pad.renderVernierSlider(dom['slider-sidebar'], Math.round(adv.zonalSidebarTrans * 100), 15, 95, dom['slider-sidebar-val']);

    dom['toggle-wcag-lock'].setAttribute('aria-checked', adv.wcagLock ? 'true' : 'false');
    for (const [id, k] of [
      ['toggle-brand-resonance', 'brandResonance'], ['toggle-ambilight', 'ambilight'],
      ['toggle-gallery-curtain', 'galleryCurtain'], ['toggle-focus-sink', 'focusSink'], ['toggle-home-plaque', 'homePlaque'],
    ]) if (dom[id]) dom[id].setAttribute('aria-checked', adv[k] !== false ? 'true' : 'false');
    dom['toggle-film-grain'].setAttribute('aria-checked', adv.filmGrain ? 'true' : 'false');
    dom['toggle-sync-slots'].setAttribute('aria-checked', st.config.syncLightDarkSlot ? 'true' : 'false');
    dom['toggle-mascot-res'].setAttribute('aria-checked', adv.mascotResonance ? 'true' : 'false');
    dom['toggle-pause-blur'].setAttribute('aria-checked', st.config.pauseOnBlur ? 'true' : 'false');

    if (!dom['darkroom-drawer'].hidden) PS.pad.drawXYPad();
  }

  function renderAll(opts) {
    renderTopbar();
    PS.gallery.renderTabs(opts);
    renderMoodBar();
    renderDarkroom();
  }

  function toggleDarkroomDrawer() {
    const btn = dom['btn-darkroom-toggle'];
    const drawer = dom['darkroom-drawer'];
    const willOpen = btn.getAttribute('aria-expanded') !== 'true';
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

    if (willOpen) {
      drawer.hidden = false;
      if (reduce) {
        drawer.classList.remove('is-collapsing');
        PS.pad.drawXYPad();
        return;
      }
      drawer.classList.add('is-collapsing');
      window.requestAnimationFrame(() => {
        drawer.classList.remove('is-collapsing');
        window.setTimeout(() => PS.pad.drawXYPad(), 60);
      });
    } else {
      if (reduce) {
        drawer.classList.remove('is-collapsing');
        drawer.hidden = true;
        return;
      }
      drawer.classList.add('is-collapsing');
      const finishClose = () => {
        if (btn.getAttribute('aria-expanded') === 'false') {
          drawer.hidden = true;
          drawer.classList.remove('is-collapsing');
        }
      };
      drawer.addEventListener('transitionend', finishClose, { once: true });
      window.setTimeout(finishClose, 260);
    }
  }

  async function handleResetCurator() {
    const {
      state, getActiveSlot, getCurrentMediaKey, getActiveCuratorSnapshot,
      getSlotMeta, isValidStage, isValidFocalMode, isSafeRecipeKey, clamp, normalizeConfig,
    } = PS.state;
    const slotKey = state.activeSlot;
    const slot = getActiveSlot();
    const mediaKey = getCurrentMediaKey();
    const snap = getActiveCuratorSnapshot();
    if (state.syncTimer) { window.clearTimeout(state.syncTimer); state.syncTimer = null; }
    state.pendingConfigSync = false;
    state.syncQueued = false;
    const mySeq = ++state.syncSeq;

    const recStage = isValidStage(snap.recommendedStage) ? snap.recommendedStage : '';
    const recExposure = Number.isFinite(Number(snap.recommendedExposure)) ? Math.round(clamp(snap.recommendedExposure, 0.05, 0.95) * 100) / 100 : null;
    const recFocal = isValidFocalMode(snap.recommendedFocal) ? snap.recommendedFocal : 'auto';

    if (state.config.mediaRecipes && isSafeRecipeKey(mediaKey)) delete state.config.mediaRecipes[mediaKey];
    state.curator.customized = false;
    if (isSafeRecipeKey(mediaKey) && state.curatorByMediaKey[mediaKey]) state.curatorByMediaKey[mediaKey].customized = false;
    if (recStage) slot.stage = recStage;
    if (recExposure !== null) slot.exposure = recExposure;
    slot.directorMood = 'auto';
    slot.blurPx = 0;
    slot.advanced.depthSandwich = 'auto';
    slot.advanced.focalMode = recFocal;
    slot.advanced.selectedSwatchIndex = 0;
    getSlotMeta(slotKey).userAdjustedBlur = false;

    renderMoodBar();
    renderDarkroom();
    showToast(PS.i18n.t('toastCuratorReset'));

    const common = {
      ...(recStage ? { stage: recStage } : {}),
      ...(recExposure !== null ? { exposure: recExposure } : {}),
      directorMood: 'auto',
      blurPx: 0,
    };
    try {
      const res = await PS.api.apiAction('set-config', {
        resetRecipeKey: mediaKey,
        resetSlotValues: { ...common, depthSandwich: 'auto', focalMode: recFocal, selectedSwatchIndex: 0 },
        slot: slotKey,
        slots: { [slotKey]: { ...common, advanced: { depthSandwich: 'auto', focalMode: recFocal, selectedSwatchIndex: 0 } } },
      });
      if (res && res.ok && mySeq === state.syncSeq) {
        state.offlineMode = false;
        state.lastFullSyncAt = Date.now();
        if (res.config) {
          const norm = normalizeConfig(res.config);
          state.config.mediaRecipes = norm.mediaRecipes;
          if (!state.isDragging && norm.slots && norm.slots[slotKey]) state.config.slots[slotKey] = norm.slots[slotKey];
        }
      }
    } catch {}
    await PS.api.dispatchUiCommand({ command: 'reset-curator' });
    renderMoodBar();
    renderDarkroom();
  }

  function applyLocalization() {
    const { t } = PS.i18n;
    document.documentElement.lang = PS.state.state.lang;
    for (const [id, key] of TEXT_BINDINGS) if (dom[id]) dom[id].textContent = t(key);
    dom['btn-clear-media'].title = t('clearMediaTip');
    dom['btn-clear-media'].setAttribute('aria-label', t('clearMediaTip'));
    dom['curator-swatches'].setAttribute('aria-label', t('curatorSwatchesLabel'));
    renderAll({ force: true });
  }

  function mountStaticIcons() {
    const { setNodeIcon } = PS.pad;
    setNodeIcon(dom['hud-cta-icon'], 'hud', 14);
    setNodeIcon(dom['pick-media-icon'], 'plus', 15);
    setNodeIcon(dom['clear-media-icon'], 'trash', 14);
    setNodeIcon(dom['steam-brand-icon'], 'steam', 16);
    setNodeIcon(dom['stage-icon-melt'], 'stageMelt', 14);
    setNodeIcon(dom['stage-icon-island'], 'stageIsland', 14);
    setNodeIcon(dom['stage-icon-aperture'], 'stageAperture', 14);
    setNodeIcon(dom['peek-icon'], 'eye', 14);
    setNodeIcon(dom['split-icon'], 'split', 14);
    setNodeIcon(dom['darkroom-chevron'], 'chevron', 14);
    setNodeIcon(dom['curator-reset-icon'], 'reset', 12);
  }

  function bindEvents() {
    const {
      state, clamp, getActiveSlot, getSlotMeta, isSlotLight, isValidStage, isValidFocalMode, isValidDirectorMood,
      normalizeDepthSandwich, maxSafeExposureForBlur, minSafeReadingMask, applyStoredRecipeToSlot, recordCurrentMediaRecipe, wakeIfDisabled,
    } = PS.state;

    const toggleEnabled = (nextVal) => {
      const prev = Boolean(state.config.enabled);
      const target = nextVal === undefined ? !prev : Boolean(nextVal);
      if (state.syncTimer) { window.clearTimeout(state.syncTimer); state.syncTimer = null; }
      state.pendingConfigSync = false;
      const seq = PS.api.bumpMutationSeq();
      state.pendingSteamId = '';
      state.config.enabled = target;
      renderTopbar();
      PS.gallery.syncSelectionClasses();
      void PS.api.commitConfigImmediate({ enabled: target }, { mutationSeq: seq, rollbackEnabled: prev });
    };
    dom['master-toggle'].addEventListener('click', () => toggleEnabled());
    dom['btn-wake-enable'].addEventListener('click', () => toggleEnabled(true));
    dom['btn-floating-hud'].addEventListener('click', () => void PS.api.dispatchUiCommand({ command: 'toggle-hud' }));

    const themeBtn = dom['btn-theme-toggle'];
    if (themeBtn) {
      let lpTimer = null, lpFired = false, themeSeq = 0;
      const clearLp = () => { if (lpTimer) { window.clearTimeout(lpTimer); lpTimer = null; } };
      const runThemeMode = async (mode) => {
        const seq = ++themeSeq, prev = { th: state.hostTheme, ov: state.themeOverride, sk: state.skin, sl: state.activeSlot };
        if (mode === 'toggle') {
          const nextTh = state.hostTheme === 'light' ? 'dark' : 'light';
          PS.state.applyThemeOverrideLocal(nextTh, nextTh);
          PS.gallery.clearHoverPreview(); renderAll();
        } else if (mode === 'auto') {
          state.themeOverride = 'auto'; renderThemeToggle(); showToast(PS.i18n.t('toastThemeAuto'));
        }
        try {
          const res = await PS.api.apiAction('set-theme', { mode });
          if (seq !== themeSeq) return;
          if (res && res.ok !== false) {
            state.offlineMode = false;
            const eff = res.effectiveTheme || res.hostTheme || res.activeTheme;
            const ov = res.themeOverride || (mode === 'auto' ? 'auto' : eff);
            if (eff === 'dark' || eff === 'light') { PS.state.applyThemeOverrideLocal(eff, ov); renderAll(); }
            else { state.themeOverride = PS.state.normalizeThemeOverride(ov); renderThemeToggle(); }
            return;
          }
        } catch {}
        if (seq !== themeSeq) return;
        if (mode === 'toggle') { state.skin = prev.sk; PS.state.applyThemeOverrideLocal(prev.th, prev.ov); state.activeSlot = prev.sl; renderAll(); }
        showToast(PS.i18n.t('toastActionFailed'));
      };
      themeBtn.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        lpFired = false; clearLp();
        lpTimer = window.setTimeout(() => { lpTimer = null; lpFired = true; void runThemeMode('auto'); }, 550);
      });
      for (const evName of ['pointerup', 'pointerleave', 'pointercancel']) themeBtn.addEventListener(evName, clearLp);
      themeBtn.addEventListener('click', () => { clearLp(); if (lpFired) { lpFired = false; return; } void runThemeMode('toggle'); });
      themeBtn.addEventListener('contextmenu', (ev) => { ev.preventDefault(); clearLp(); lpFired = false; void runThemeMode('auto'); });
    }

    const switchSlot = (nextSlot) => {
      const target = nextSlot === 'light' ? 'light' : 'dark';
      if (target === state.activeSlot) return;
      state.activeSlot = target;
      state.slotManualOverride = true;
      applyStoredRecipeToSlot(target);
      PS.gallery.clearHoverPreview();
      renderAll();
    };
    dom['slot-btn-dark'].addEventListener('click', () => switchSlot('dark'));
    dom['slot-btn-light'].addEventListener('click', () => switchSlot('light'));

    dom['btn-nudge-preview'].addEventListener('click', () => {
      const target = dom['btn-nudge-preview'].getAttribute('data-target-slot') === 'light' ? 'light' : 'dark';
      state.nudgeDismissedKey = `${PS.state.getCurrentMediaKey()}|${state.hostTheme}`;
      switchSlot(target);
      renderPolarityNudge();
    });
    dom['btn-nudge-dismiss'].addEventListener('click', () => {
      state.nudgeDismissedKey = `${PS.state.getCurrentMediaKey()}|${state.hostTheme}`;
      renderPolarityNudge();
    });

    ['builtin', 'local', 'steam'].forEach((tab) => {
      dom[`tab-btn-${tab}`].addEventListener('click', () => {
        if (state.activeTab === tab) return;
        state.activeTab = tab;
        PS.gallery.clearHoverPreview();
        PS.gallery.renderTabs();
        if (tab === 'steam' && state.config.steam.authorizedRoot && !state.steamItems.length) void PS.gallery.handleScanSteam(false);
      });
    });

    dom['local-filter-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-local-filter]');
      if (!btn) return;
      state.localFilter = btn.getAttribute('data-local-filter') === 'favorites' ? 'favorites' : 'all';
      PS.gallery.renderRecentCards();
    });

    dom['btn-pick-media'].addEventListener('click', () => void PS.gallery.handlePickMedia());
    dom['btn-clear-media'].addEventListener('click', () => void PS.gallery.handleClearMedia());
    dom['btn-detect-steam'].addEventListener('click', () => void PS.gallery.handleDetectSteam());
    dom['btn-toggle-manual-steam'].addEventListener('click', () => {
      dom['steam-manual-form'].classList.toggle('is-hidden');
      if (!dom['steam-manual-form'].classList.contains('is-hidden')) dom['steam-manual-input'].focus();
    });
    const submitManualSteam = () => { const v = dom['steam-manual-input'].value.trim(); if (v) void PS.gallery.handleAuthorizeSteam(v); };
    dom['btn-authorize-manual'].addEventListener('click', submitManualSteam);
    dom['steam-manual-input'].addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submitManualSteam(); });
    dom['steam-filter-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-filter]');
      if (!btn) return;
      const next = btn.getAttribute('data-filter');
      if (next !== 'all' && next !== 'video' && next !== 'scene') return;
      state.config.steam.filter = next;
      PS.gallery.clearHoverPreview();
      PS.gallery.renderSteamSection();
      void PS.api.commitConfigImmediate();
    });
    dom['btn-rescan-steam'].addEventListener('click', () => void PS.gallery.handleScanSteam(true));
    dom['btn-disconnect-steam'].addEventListener('click', () => void PS.gallery.handleAuthorizeSteam(''));

    // Layer 2: 4-Mood Director Capsule
    dom['director-mood-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-mood]');
      if (!btn) return;
      const mood = btn.getAttribute('data-mood');
      if (!isValidDirectorMood(mood)) return;
      wakeIfDisabled();
      const slot = getActiveSlot();
      slot.directorMood = mood;
      recordCurrentMediaRecipe();
      renderTopbar(); renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    const setPeek = (active) => {
      if (state.peekActive === active) return;
      state.peekActive = active;
      dom['btn-peek'].classList.toggle('is-active', active);
      void PS.api.dispatchUiCommand({ command: 'set-peek', active });
    };
    dom['btn-peek'].addEventListener('pointerdown', (ev) => { if (ev.button === 0) { dom['btn-peek'].setPointerCapture(ev.pointerId); setPeek(true); } });
    const endPeek = () => setPeek(false);
    dom['btn-peek'].addEventListener('pointerup', endPeek);
    dom['btn-peek'].addEventListener('pointercancel', endPeek);
    dom['btn-peek'].addEventListener('lostpointercapture', endPeek);
    dom['btn-peek'].addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); setPeek(true); } });
    dom['btn-peek'].addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); setPeek(false); } });

    dom['btn-split'].addEventListener('click', () => {
      state.splitActive = !state.splitActive;
      dom['btn-split'].setAttribute('aria-pressed', state.splitActive ? 'true' : 'false');
      void PS.api.dispatchUiCommand({ command: 'toggle-split' });
    });

    dom['btn-fix-contrast'].addEventListener('click', () => {
      const slot = getActiveSlot();
      slot.advanced.wcagLock = true;
      const maxSafe = maxSafeExposureForBlur(slot.blurPx, isSlotLight());
      if (slot.exposure > maxSafe) slot.exposure = Math.round(maxSafe * 100) / 100;
      const minMask = minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight());
      if (slot.advanced.zonalReadingMask < minMask) slot.advanced.zonalReadingMask = Math.round(minMask * 100) / 100;
      state.diagnostics.lowContrast = false;
      state.diagnostics.apcaLc = 90;
      renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
      showToast(PS.i18n.t('toastRestoredClarity'));
    });

    // Layer 3: Darkroom Drawer
    dom['btn-darkroom-toggle'].addEventListener('click', toggleDarkroomDrawer);
    dom['btn-curator-reset'].addEventListener('click', () => void handleResetCurator());
    PS.pad.bindXYPad();

    dom['depth-sandwich-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-depth]');
      if (!btn) return;
      wakeIfDisabled();
      getActiveSlot().advanced.depthSandwich = normalizeDepthSandwich(btn.getAttribute('data-depth'));
      recordCurrentMediaRecipe();
      renderTopbar(); renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    dom['stage-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-stage]');
      if (!btn) return;
      const nextStage = btn.getAttribute('data-stage');
      if (!isValidStage(nextStage)) return;
      wakeIfDisabled();
      const slot = getActiveSlot();
      const meta = getSlotMeta(state.activeSlot);
      slot.stage = nextStage;
      meta.hasExplicitStage = true;
      if (!meta.userAdjustedBlur && slot.blurPx > 0) slot.blurPx = 0;
      if (slot.advanced.wcagLock) {
        const maxSafe = maxSafeExposureForBlur(slot.blurPx, isSlotLight());
        if (slot.exposure > maxSafe) slot.exposure = Math.round(maxSafe * 100) / 100;
        const minMask = minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight());
        if (slot.advanced.zonalReadingMask < minMask) slot.advanced.zonalReadingMask = Math.round(minMask * 100) / 100;
      }
      recordCurrentMediaRecipe();
      renderTopbar(); renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    dom['vibe-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-vibe]');
      if (!btn) return;
      const vibe = btn.getAttribute('data-vibe');
      if (vibe !== 'static' && vibe !== 'ambient' && vibe !== 'reactive') return;
      wakeIfDisabled();
      getActiveSlot().vibe = vibe;
      renderTopbar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    dom['focal-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-focal]');
      if (!btn) return;
      const mode = btn.getAttribute('data-focal');
      if (!isValidFocalMode(mode)) return;
      getActiveSlot().advanced.focalMode = mode;
      recordCurrentMediaRecipe();
      renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    dom['fit-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-fit]');
      if (!btn) return;
      getActiveSlot().fit = btn.getAttribute('data-fit') === 'contain' ? 'contain' : 'cover';
      renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    PS.pad.bindVernierSlider(dom['slider-cohesion'], 0, 100, () => Math.round(getActiveSlot().advanced.surfaceCohesion * 100), (val, flush) => {
      const nextPct = clamp(val, 0, 100);
      getActiveSlot().advanced.surfaceCohesion = Math.round(nextPct) / 100;
      PS.pad.renderVernierSlider(dom['slider-cohesion'], nextPct, 0, 100, dom['slider-cohesion-val']);
      if (flush) void PS.api.commitConfigImmediate(); else PS.api.scheduleConfigSync();
    });
    PS.pad.bindVernierSlider(dom['slider-reading'], 35, 96, () => Math.round(getActiveSlot().advanced.zonalReadingMask * 100), (val, flush) => {
      const slot = getActiveSlot();
      let nextPct = clamp(val, 35, 96);
      if (slot.advanced.wcagLock) nextPct = Math.max(nextPct, Math.ceil(minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight()) * 100));
      slot.advanced.zonalReadingMask = Math.round(nextPct) / 100;
      PS.pad.renderVernierSlider(dom['slider-reading'], nextPct, 35, 96, dom['slider-reading-val']);
      renderContrastHint();
      if (flush) void PS.api.commitConfigImmediate(); else PS.api.scheduleConfigSync();
    });
    PS.pad.bindVernierSlider(dom['slider-sidebar'], 15, 95, () => Math.round(getActiveSlot().advanced.zonalSidebarTrans * 100), (val, flush) => {
      const nextPct = clamp(val, 15, 95);
      getActiveSlot().advanced.zonalSidebarTrans = Math.round(nextPct) / 100;
      PS.pad.renderVernierSlider(dom['slider-sidebar'], nextPct, 15, 95, dom['slider-sidebar-val']);
      if (flush) void PS.api.commitConfigImmediate(); else PS.api.scheduleConfigSync();
    });

    dom['toggle-wcag-lock'].addEventListener('click', () => {
      const slot = getActiveSlot();
      slot.advanced.wcagLock = !slot.advanced.wcagLock;
      if (slot.advanced.wcagLock) {
        const maxSafe = maxSafeExposureForBlur(slot.blurPx, isSlotLight());
        if (slot.exposure > maxSafe) slot.exposure = Math.round(maxSafe * 100) / 100;
        const minMask = minSafeReadingMask(slot.exposure, slot.blurPx, isSlotLight());
        if (slot.advanced.zonalReadingMask < minMask) slot.advanced.zonalReadingMask = Math.round(minMask * 100) / 100;
      }
      renderMoodBar(); renderDarkroom();
      void PS.api.commitConfigImmediate();
    });

    for (const [domId, advKey] of [
      ['toggle-brand-resonance', 'brandResonance'], ['toggle-ambilight', 'ambilight'],
      ['toggle-gallery-curtain', 'galleryCurtain'], ['toggle-focus-sink', 'focusSink'], ['toggle-home-plaque', 'homePlaque'],
    ]) {
      if (!dom[domId]) continue;
      dom[domId].addEventListener('click', () => {
        const slot = getActiveSlot();
        slot.advanced[advKey] = slot.advanced[advKey] === false;
        renderDarkroom();
        void PS.api.commitConfigImmediate();
      });
    }

    const bindBoolAdv = (id, getter, setter) => {
      dom[id].addEventListener('click', () => { setter(!getter()); renderDarkroom(); void PS.api.commitConfigImmediate(); });
    };
    bindBoolAdv('toggle-film-grain', () => getActiveSlot().advanced.filmGrain, (v) => { getActiveSlot().advanced.filmGrain = v; });
    bindBoolAdv('toggle-sync-slots', () => state.config.syncLightDarkSlot, (v) => { state.config.syncLightDarkSlot = v; });
    bindBoolAdv('toggle-mascot-res', () => getActiveSlot().advanced.mascotResonance, (v) => { getActiveSlot().advanced.mascotResonance = v; });
    bindBoolAdv('toggle-pause-blur', () => state.config.pauseOnBlur, (v) => { state.config.pauseOnBlur = v; });

    window.addEventListener('blur', () => { PS.gallery.clearHoverPreview(); if (state.peekActive) setPeek(false); });
    window.addEventListener('focus', () => PS.api.maybeSyncOnResume());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { PS.gallery.clearHoverPreview(); if (state.peekActive) setPeek(false); }
      else if (document.visibilityState === 'visible') PS.api.maybeSyncOnResume();
    });
    window.addEventListener('resize', () => PS.pad.drawXYPad());
    window.addEventListener('message', (e) => {
      if (e.source !== window.parent) return;
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'theme-change') PS.state.applyHostThemeMessage(data.payload || data, { fromHostBridge: true });
      else if (data.type === 'wallpaper-curator-sync' && data.payload) PS.state.applyCuratorSyncPayload(data.payload);
      else if (data.type === 'wallpaper-state-sync' && data.payload && !state.isDragging && !state.syncInFlight && !state.pendingConfigSync && !state.pendingSteamId) {
        state.offlineMode = false;
        state.lastFullSyncAt = Date.now();
        const prevSig = PS.gallery.getGalleryDataSignature();
        PS.state.applyStateResponse(data.payload);
        const nextSig = PS.gallery.getGalleryDataSignature();
        renderAll({ force: prevSig !== nextSig });
      }
    });
    try {
      if (window.sidecar && typeof window.sidecar.onThemeChange === 'function') {
        window.sidecar.onThemeChange((p) => PS.state.applyHostThemeMessage(p, { fromHostBridge: true }));
      }
    } catch {}
  }

  function init() {
    cacheDom();
    PS.state.state.uiToken = PS.api.resolveUiToken();
    mountStaticIcons();
    bindEvents();
    try {
      if (window.sidecar && typeof window.sidecar.getTheme === 'function') {
        const t0 = window.sidecar.getTheme();
        if (t0 && typeof t0 === 'object') PS.state.applyHostThemeMessage(t0);
      }
    } catch {}
    applyLocalization();
    notifyParentStudioReady();
    void PS.api.refreshFullState();
  }

  PS.app = {
    dom, cacheDom, showToast, notifyParentStudioReady,
    renderThemeToggle, renderTopbar, renderSlotButtons, renderPolarityNudge, renderMoodBar, renderDarkroom,
    renderConsole: renderMoodBar,
    renderCuratorStrip: renderDarkroom,
    renderSwatches: renderCuratorSwatches,
    renderAdvancedDrawer: renderDarkroom,
    renderContrastHint, renderAll,
    handleSelectSwatch, handleResetCurator, applyLocalization, mountStaticIcons, bindEvents, init,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
