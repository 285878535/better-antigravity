// Obsidian Prism - Low-Power Standard 2D Periodic Model Picker Controller
// Pure DOM low-power engine: no GPU shaders, no audio synthesis, no poster bitmaps, no rAF loops
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') { root.__agPeriodic2dPicker = api; root.__agPrismPeriodicPickerFactory = api; }
  if (typeof globalThis === 'object' && globalThis) { globalThis.__agPeriodic2dPicker = api; globalThis.__agPrismPeriodicPickerFactory = api; }
  if (typeof window === 'object' && window) { window.__agPeriodic2dPicker = api; window.__agPrismPeriodicPickerFactory = api; }
})(
  typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this,
  function () {
    'use strict';

    var HOLD_RING_DELAY_MS = 110, HOLD_OPEN_DELAY_MS = 420, HOLD_MAX_DRIFT_PX = 12;
    var SUPPRESS_CLICK_WINDOW_MS = 650, SHORT_VIEWPORT_HEIGHT_PX = 560, NARROW_WIDTH_PX = 620, OPEN_LOCK_GUARD_MS = 280;

    function resolveSibling(rt, keys, reqPath) {
      var hosts = [];
      if (rt && typeof rt === 'object') hosts.push(rt);
      if (typeof globalThis === 'object' && globalThis && hosts.indexOf(globalThis) === -1) hosts.push(globalThis);
      if (typeof window === 'object' && window && hosts.indexOf(window) === -1) hosts.push(window);
      for (var h = 0; h < hosts.length; h += 1) {
        for (var k = 0; k < keys.length; k += 1) {
          if (hosts[h][keys[k]] && typeof hosts[h][keys[k]] === 'object') return hosts[h][keys[k]];
        }
      }
      if (typeof require === 'function' && reqPath) {
        try { var m = require(reqPath); if (m && typeof m === 'object') return m; } catch (e) {}
      }
      return null;
    }

    var defaultCatalog = resolveSibling(null, ['__agPeriodicModelCatalog'], './model-catalog.js') || {};
    var defaultHostBridge = resolveSibling(null, ['__agPeriodicHostBridge'], './host-bridge.js') || {};
    var defaultStyle = resolveSibling(null, ['__agPeriodic2dStyle'], './periodic-2d-style.js') || {};
    var defaultView = resolveSibling(null, ['__agPeriodic2dView'], './periodic-2d-view.js') || {};

    function isFn(v) { return typeof v === 'function'; }
    function stopEv(ev) {
      if (!ev) return;
      if (isFn(ev.preventDefault)) ev.preventDefault();
      if (isFn(ev.stopPropagation)) ev.stopPropagation();
      if (isFn(ev.stopImmediatePropagation)) ev.stopImmediatePropagation();
    }
    function isNodeConnected(docRef, node) {
      if (!node || typeof node !== 'object' || node.isConnected === false) return false;
      if (node.parentNode) {
        for (var c = node, g = 0; c && g < 64; c = c.parentNode, g += 1) {
          if (c.isConnected === false) return false;
          if (docRef && (c === docRef || c === docRef.body || c === docRef.documentElement)) return true;
        }
        return false;
      }
      return node.isConnected === true || Boolean(docRef && (node === docRef || node === docRef.body || node === docRef.documentElement));
    }
    function isTargetWithin(node, target) {
      if (!node || !target) return false;
      try { return node === target || (isFn(node.contains) && Boolean(node.contains(target))); } catch (e) { return false; }
    }
    function isEditableTarget(ev, docRef, ownRoot) {
      var chk = function (n) {
        if (!n || typeof n !== 'object' || (ownRoot && isTargetWithin(ownRoot, n))) return false;
        var tag = typeof n.tagName === 'string' ? n.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || n.isContentEditable === true) return true;
        if (isFn(n.getAttribute)) {
          var ce = n.getAttribute('contenteditable'), r = n.getAttribute('role');
          if (ce === '' || ce === 'true' || ce === 'plaintext-only' || r === 'textbox' || r === 'searchbox' || r === 'combobox') return true;
        }
        var anc = isFn(n.closest) && n.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"]');
        return Boolean(anc && (!ownRoot || !isTargetWithin(ownRoot, anc)));
      };
      return chk(ev && ev.target) || Boolean(docRef && chk(docRef.activeElement));
    }

    function mountPeriodicPicker(options) {
      var opts = options && typeof options === 'object' ? options : {};
      var root = opts.root || (typeof window !== 'undefined' ? window : globalThis);
      var doc = opts.doc || (root && root.document) || (typeof document !== 'undefined' ? document : null);
      var catalog = resolveSibling(root, ['__agPeriodicModelCatalog'], './model-catalog.js') || defaultCatalog;
      var hostBridge = resolveSibling(root, ['__agPeriodicHostBridge'], './host-bridge.js') || defaultHostBridge;
      var styleApi = resolveSibling(root, ['__agPeriodic2dStyle'], './periodic-2d-style.js') || defaultStyle;
      var viewApi = resolveSibling(root, ['__agPeriodic2dView'], './periodic-2d-view.js') || defaultView;

      var SLOT_BY_Z = catalog.SLOT_BY_Z || new Map();
      var EXCLUDED_FAMILY_RE = catalog.EXCLUDED_FAMILY_RE || hostBridge.EXCLUDED_FAMILY_RE;

      var setTimer = root && isFn(root.setTimeout) ? root.setTimeout.bind(root) : setTimeout;
      var clearTimer = root && isFn(root.clearTimeout) ? root.clearTimeout.bind(root) : clearTimeout;
      var setIntv = root && isFn(root.setInterval) ? root.setInterval.bind(root) : typeof setInterval === 'function' ? setInterval : null;
      var clearIntv = root && isFn(root.clearInterval) ? root.clearInterval.bind(root) : typeof clearInterval === 'function' ? clearInterval : null;
      var reqRaf = root && isFn(root.requestAnimationFrame) ? root.requestAnimationFrame.bind(root) : null;
      var cancelRaf = root && isFn(root.cancelAnimationFrame) ? root.cancelAnimationFrame.bind(root) : null;

      if (root && root.__agPrismPeriodicPicker && isFn(root.__agPrismPeriodicPicker.destroy)) {
        try { root.__agPrismPeriodicPicker.destroy(); } catch (e) {}
      }
      if (opts.mode === 'off') {
        if (styleApi.cleanupUiResiduals) styleApi.cleanupUiResiduals(doc);
        if (hostBridge.setHoldTooltipSuppression) hostBridge.setHoldTooltipSuppression(doc, false);
        if (hostBridge.setOpenTooltipSuppression) hostBridge.setOpenTooltipSuppression(doc, false);
        var offApi = {
          __prismPickerMode: 'standard',
          destroy: function () { if (styleApi.cleanupUiResiduals) styleApi.cleanupUiResiduals(doc); },
          getStatus: function () { return { status: 'off', mode: 'off', pickerVariant: 'standard', rendererMode: '2d-dom', open: false, orchLatched: false }; },
          setMode: function (m) { return m === 'on' ? mountPeriodicPicker({ root: root, doc: doc, mode: 'on' }) : offApi; },
          open: function () { return false; }, close: function () {}, isOpen: function () { return false; }, syncBadges: function () {}, onHostTriggerChanged: function () {},
        };
        return offApi;
      }

      var currentMode = 'on', isDestroyed = false, viewInst = null, activeAnchorBtn = null, activeHostCtx = null;
      var fullAvailableEntries = [], fullAvailableByZ = new Map(), fullAuxSlots = [], effectiveAuxAll = [];
      var availableEntries = [], availableByZ = new Map(), orchRegistry = null, orchLatched = false;
      var selectedZ = null, selectedAuxIndex = null, hoveredZ = null, hoveredAuxIndex = null;
      var activeEffortByZ = new Map(), activeEffortByAux = new Map();
      var activeCommittedElementZ = null, activeCommittedAuxBadge = null, cachedTelemetry = null;
      var holdState = null, isReplayingNativeTrigger = false, pendingLongPressReleaseBtn = null;
      var suppressUntilMs = 0, suppressTargetBtn = null, suppressTrailingUntilMs = 0, suppressTrailingBtn = null;
      var badgeSyncTimer = 0, lockGuardTimer = 0, pendingOpenCleanup = null, themeObserver = null;
      var docListeners = [], rootListeners = [];

      function onDoc(t, fn, cap) { if (doc && doc.addEventListener) { doc.addEventListener(t, fn, Boolean(cap)); docListeners.push([t, fn, Boolean(cap)]); } }
      function onRoot(t, fn, cap) { if (root && root.addEventListener) { root.addEventListener(t, fn, Boolean(cap)); rootListeners.push([t, fn, Boolean(cap)]); } }
      function removeAllListeners() {
        for (var i = 0; i < docListeners.length; i += 1) if (doc && doc.removeEventListener) doc.removeEventListener(docListeners[i][0], docListeners[i][1], docListeners[i][2]);
        for (var j = 0; j < rootListeners.length; j += 1) if (root && root.removeEventListener) root.removeEventListener(rootListeners[j][0], rootListeners[j][1], rootListeners[j][2]);
        docListeners.length = 0; rootListeners.length = 0;
      }
      function isTriggerLocked(btn) { return isFn(hostBridge.isModelTriggerLocked) && Boolean(hostBridge.isModelTriggerLocked(btn, doc)); }
      function syncPrismHostUi() { try { if (root && root.__agPrism && isFn(root.__agPrism.sync)) root.__agPrism.sync(); } catch (e) {} }

      /* Orchestrator Registry & Availability */
      function recomputeAvailability() {
        var reg = orchRegistry || viewApi.buildOrchestratorRegistry(activeHostCtx, catalog);
        if (!orchLatched) {
          availableEntries = fullAvailableEntries.slice();
          availableByZ = new Map(fullAvailableByZ);
          effectiveAuxAll = fullAuxSlots.map(function (s) { return Object.assign({}, s, { available: Boolean(s.available), orchLocked: false, levels: (s.levels || []).slice() }); });
          return;
        }
        availableEntries = [];
        availableByZ = new Map();
        for (var i = 0; i < fullAvailableEntries.length; i += 1) {
          var e = fullAvailableEntries[i];
          if (!reg.allowedZSet.has(e.slotZ)) continue;
          var cl = Object.assign({}, e, { levels: viewApi.mergeOrderedLevels(e.levels, reg.plannerByZ.get(e.slotZ), catalog) });
          availableEntries.push(cl);
          availableByZ.set(e.slotZ, cl);
        }
        effectiveAuxAll = fullAuxSlots.map(function (s, idx) {
          if (idx === 0 && s.id === 'orchestrator') return Object.assign({}, s, { available: Boolean(s.available), orchLocked: false, levels: [] });
          var ok = Boolean(s.available && reg.allowedAuxIdSet.has(s.id));
          return Object.assign({}, s, { available: ok, orchLocked: Boolean(s.available && !ok), levels: ok ? viewApi.mergeOrderedLevels(s.levels, reg.plannerByAuxId.get(s.id), catalog) : (s.levels || []).slice() });
        });
      }

      function ensureValidSelectionForOrch() {
        if (selectedZ !== null && availableByZ.has(selectedZ)) return;
        if (selectedAuxIndex !== null && selectedAuxIndex > 0 && effectiveAuxAll[selectedAuxIndex] && effectiveAuxAll[selectedAuxIndex].available) return;
        selectedAuxIndex = null;
        if (availableByZ.has(6)) { selectedZ = 6; return; }
        if (availableEntries.length > 0) { selectedZ = availableEntries[0].slotZ; return; }
        selectedZ = null;
        for (var i = 1; i < effectiveAuxAll.length; i += 1) if (effectiveAuxAll[i] && effectiveAuxAll[i].available) { selectedAuxIndex = i; return; }
      }

      /* Left Micro-Badge Sync (.ag-pp-mini-keycap) */
      function inferOrchCompactBadge(hostCtx, rawLabel) {
        var cands = [];
        if (hostCtx && hostCtx.orchestratorPick && hostCtx.orchestratorPick.model) cands.push(hostCtx.orchestratorPick.model);
        var pm = rawLabel ? /\(([^)]+)\)/.exec(String(rawLabel)) : null;
        if (pm && pm[1]) { cands.push('Gemini 4 ' + pm[1].trim()); cands.push(pm[1].trim()); }
        if (hostCtx && hostCtx.orchestratorDefaultPlanner) cands.push(hostCtx.orchestratorDefaultPlanner);
        for (var i = 0; i < cands.length; i += 1) {
          var p = catalog.parseElementModelLabel(cands[i]);
          if (p) return hostBridge.formatOrchElementCompactBadge(p.slotZ, SLOT_BY_Z.get(p.slotZ));
          var rs = typeof cands[i] === 'string' ? cands[i] : String(cands[i].label || cands[i].modelId || '');
          if (/\b(?:opus|sonnet|haiku|claude|flash|gpt|codex)\b/i.test(rs)) return hostBridge.formatOrchAuxCompactBadge(rs, rs);
        }
        return activeCommittedElementZ !== null ? hostBridge.formatOrchElementCompactBadge(activeCommittedElementZ, SLOT_BY_Z.get(activeCommittedElementZ)) : '0·6C';
      }

      function resolveButtonBadgeDesc(btn) {
        if (!btn) return null;
        var hostCtx = hostBridge.readHostModelContext(btn, root, doc), ctxSel = hostCtx && hostCtx.selectedModel;
        var cleanNow = hostBridge.readCleanButtonLabel(btn, false), ctxLabel = ctxSel && typeof ctxSel.label === 'string' ? ctxSel.label.trim() : '';
        if (activeCommittedAuxBadge && ((cleanNow && cleanNow === activeCommittedAuxBadge.label) || (ctxLabel && ctxLabel === activeCommittedAuxBadge.label))) {
          return { kind: 'aux', auxId: activeCommittedAuxBadge.id, shortLabel: activeCommittedAuxBadge.shortLabel, miniKey: activeCommittedAuxBadge.miniKey || 'fallback' };
        }
        var orchFn = function () { return inferOrchCompactBadge(hostCtx, cleanNow || ctxLabel); };
        if (cleanNow) {
          if (!EXCLUDED_FAMILY_RE.test(cleanNow)) {
            var direct = catalog.parseElementModelLabel(cleanNow) || (ctxSel && ctxSel.modelId ? catalog.parseElementModelLabel({ label: cleanNow, modelId: ctxSel.modelId }) : null);
            if (direct) return { kind: 'element', slotZ: direct.slotZ, symbol: direct.symbol };
          }
          var auxHit = viewApi.classifyDirectAuxBadge(cleanNow, ctxSel && ctxSel.modelId, orchFn);
          if (auxHit) return auxHit;
        }
        if (ctxSel) {
          var fp = catalog.parseElementModelLabel(ctxSel);
          return fp ? { kind: 'element', slotZ: fp.slotZ, symbol: fp.symbol } : viewApi.classifyDirectAuxBadge(ctxSel.label, ctxSel.modelId, orchFn);
        }
        return null;
      }

      function syncMiniKeycapBadges() {
        if (isDestroyed || currentMode === 'off' || !doc) return;
        styleApi.ensureStyles(doc);
        var profile = styleApi.resolvePrismThemeProfile(doc, root);
        var buttons = hostBridge.collectVisibleModelTriggerButtons(doc);
        if (activeAnchorBtn && isNodeConnected(doc, activeAnchorBtn) && buttons.indexOf(activeAnchorBtn) === -1) buttons.push(activeAnchorBtn);
        for (var i = 0; i < buttons.length; i += 1) {
          var btn = buttons[i], existing = btn.querySelector ? btn.querySelector('.ag-pp-mini-keycap') : null, desc = resolveButtonBadgeDesc(btn);
          if (!desc) { if (existing) styleApi.safeRemove(existing); continue; }
          var isAux = desc.kind === 'aux', zText = isAux ? '' : String(desc.slotZ), symText = isAux ? desc.shortLabel : desc.symbol;
          var colors = catalog.resolveThemeNativeMiniBadgeColors(isAux ? desc.miniKey : desc.slotZ, profile);
          var sig = (isAux ? 'aux:' + desc.auxId + ':' + symText : desc.slotZ + ':' + desc.symbol) + ':' + profile.id + ':' + profile.accent;
          var badge = existing || styleApi.markPeriodicOwnedRoot(styleApi.mkEl(doc, 'span', 'ag-pp-mini-keycap'));
          if (!existing) {
            badge.setAttribute('aria-hidden', 'true');
            badge.appendChild(styleApi.mkEl(doc, 'span', 'ag-pp-mk-z', zText));
            badge.appendChild(styleApi.mkEl(doc, 'span', 'ag-pp-mk-sym', symText));
          }
          viewApi.placeMiniBadge(btn, badge);
          if (badge.getAttribute('data-sig') !== sig) {
            badge.setAttribute('data-sig', sig);
            var zn = badge.querySelector ? badge.querySelector('.ag-pp-mk-z') : badge.firstChild;
            var sn = badge.querySelector ? badge.querySelector('.ag-pp-mk-sym') : badge.children && badge.children[1];
            if (zn) zn.textContent = zText;
            if (sn) sn.textContent = symText;
            if (isAux) { badge.removeAttribute('data-z'); badge.setAttribute('data-aux-id', desc.auxId); }
            else { badge.removeAttribute('data-aux-id'); badge.setAttribute('data-z', String(desc.slotZ)); }
            badge.setAttribute('data-symbol', symText);
            styleApi.setStyleVar(badge, '--mk-bg', colors.bg);
            styleApi.setStyleVar(badge, '--mk-fg', colors.fg);
            styleApi.setStyleVar(badge, '--mk-border', colors.border);
          }
        }
      }

      /* Host Hydration & Live Sync */
      function hydrateHostSession(anchorBtn) {
        activeHostCtx = hostBridge.readHostModelContext(anchorBtn, root, doc);
        var modelOpts = activeHostCtx && Array.isArray(activeHostCtx.modelOptions) ? activeHostCtx.modelOptions : [];
        var effIdx = activeHostCtx ? activeHostCtx.effortIndex : null;
        var lang = viewApi.resolveLocale(doc, root);
        var matchedEl = catalog.matchGoogleElementModels(modelOpts, effIdx);
        fullAvailableEntries = matchedEl.slice();
        fullAvailableByZ = matchedEl.byZ || new Map();
        var matchedAux = catalog.matchHostAuxModels(modelOpts, effIdx, activeHostCtx && activeHostCtx.orchestratorPlanners, { zh: lang === 'zh-CN' || lang === 'zh-TW' });
        fullAuxSlots = Array.isArray(matchedAux.allAuxModels) ? matchedAux.allAuxModels.slice() : matchedAux.slice();
        orchRegistry = viewApi.buildOrchestratorRegistry(activeHostCtx, catalog);

        var selOpt = activeHostCtx && activeHostCtx.selectedModel, cleanTxt = anchorBtn ? hostBridge.readCleanButtonLabel(anchorBtn, false) : '';
        var probe = selOpt || (cleanTxt ? { label: cleanTxt } : null);
        orchLatched = Boolean(probe && /orchestrator|编排|调度器/i.test(String(probe.label || '') + ' ' + String(probe.modelId || '')));
        recomputeAvailability();

        selectedZ = null;
        selectedAuxIndex = null;
        if (orchLatched) {
          var pm = activeHostCtx && activeHostCtx.orchestratorPick && activeHostCtx.orchestratorPick.model;
          var pEl = pm ? catalog.parseElementModelLabel(pm) : null;
          if (pEl && availableByZ.has(pEl.slotZ)) { selectedZ = pEl.slotZ; if (pEl.effort) activeEffortByZ.set(pEl.slotZ, pEl.effort); }
          else if (pm) {
            var pCls = catalog.classifyNonElementOption(pm, '');
            for (var pi = 1; pi < effectiveAuxAll.length; pi += 1) {
              if (effectiveAuxAll[pi].available && effectiveAuxAll[pi].id === pCls.groupKey) { selectedAuxIndex = pi; if (pCls.variantEffort) activeEffortByAux.set(pi, pCls.variantEffort); break; }
            }
          }
          ensureValidSelectionForOrch();
        } else if (probe) {
          var parsed = catalog.parseElementModelLabel(probe);
          if (parsed && availableByZ.has(parsed.slotZ)) { selectedZ = parsed.slotZ; if (parsed.effort) activeEffortByZ.set(parsed.slotZ, parsed.effort); }
          else {
            var aCls = catalog.classifyNonElementOption(probe, '');
            for (var ai = 0; ai < effectiveAuxAll.length; ai += 1) {
              if (effectiveAuxAll[ai].available && effectiveAuxAll[ai].id === aCls.groupKey) { selectedAuxIndex = ai; if (aCls.variantEffort) activeEffortByAux.set(ai, aCls.variantEffort); break; }
            }
          }
        }
        if (selectedZ === null && selectedAuxIndex === null) {
          if (availableByZ.has(6)) selectedZ = 6;
          else if (availableEntries.length > 0) selectedZ = availableEntries[0].slotZ;
          else if (effectiveAuxAll.length > 0) selectedAuxIndex = 0;
        }
        cachedTelemetry = typeof hostBridge.readHostContextTelemetry === 'function' ? hostBridge.readHostContextTelemetry(doc, root, { anchorBtn: anchorBtn }) : null;
      }

      function commitSelectionToHost() {
        var res = hostBridge.syncHostWithActiveState({
          doc: doc, root: root, activeHostCtx: activeHostCtx, orchLatched: orchLatched, selectedZ: selectedZ, selectedAuxIndex: selectedAuxIndex,
          availableByZ: availableByZ, auxSlots: effectiveAuxAll, fullAuxSlots: fullAuxSlots, activeEffortByZ: activeEffortByZ, activeEffortByAux: activeEffortByAux,
          orchRegistry: orchRegistry, slotByZ: SLOT_BY_Z, activeCommittedElementZ: activeCommittedElementZ, activeCommittedAuxBadge: activeCommittedAuxBadge,
          inferOrchCompactBadgeFromHost: inferOrchCompactBadge, anchorBtn: activeAnchorBtn, onAfterCommit: syncMiniKeycapBadges,
        });
        if (res) { activeCommittedElementZ = res.activeCommittedElementZ; activeCommittedAuxBadge = res.activeCommittedAuxBadge; }
        syncMiniKeycapBadges();
        syncPrismHostUi();
      }

      function syncViewDom() {
        if (!viewInst || isDestroyed) return;
        var w = (root && Number(root.innerWidth)) || (viewInst.rootEl.parentElement && Number(viewInst.rootEl.parentElement.clientWidth)) || 1024;
        var h = (root && Number(root.innerHeight)) || 800;
        viewInst.sync({
          lang: viewApi.resolveLocale(doc, root), profile: styleApi.resolvePrismThemeProfile(doc, root),
          availableByZ: availableByZ, fullAvailableByZ: fullAvailableByZ, effectiveAuxAll: effectiveAuxAll,
          orchLatched: orchLatched, selectedZ: selectedZ, selectedAuxIndex: selectedAuxIndex, hoveredZ: hoveredZ, hoveredAuxIndex: hoveredAuxIndex,
          telemetry: cachedTelemetry, compactTier: w < NARROW_WIDTH_PX ? 'narrow' : 'wide', shortViewport: h < SHORT_VIEWPORT_HEIGHT_PX,
          getEffortForZ: function (z, e) { var lv = hostBridge.resolveLevelForElement(e, '', activeEffortByZ.get(z) || '', hostBridge.getRememberedEffort(root, doc, e.baseName || e.name, orchLatched)); return lv ? lv.effort : ''; },
          getEffortForAux: function (idx, s) { var lv = hostBridge.resolveLevelForAuxSlot(s, '', activeEffortByAux.get(idx) || '', hostBridge.getRememberedEffort(root, doc, s.title || s.shortLabel, orchLatched)); return lv ? lv.effort : ''; },
          resolveAuxCode: hostBridge.resolveAuxTwoLetterBadgeCode,
          formatOrchElBadge: function (z) { return hostBridge.formatOrchElementCompactBadge(z, SLOT_BY_Z.get(z)); },
          formatOrchAuxBadge: hostBridge.formatOrchAuxCompactBadge,
        });
      }

      /* Click-to-Switch + Keep Open, Re-Click Selected to Close */
      function handleElementClick(z) {
        if (isDestroyed || !viewInst || isTriggerLocked(activeAnchorBtn)) { if (isTriggerLocked(activeAnchorBtn)) close(); return; }
        if (!availableByZ.has(z)) return;
        if (selectedZ === z && selectedAuxIndex === null) { close(); return; }
        selectedZ = z; selectedAuxIndex = null; hoveredZ = null; hoveredAuxIndex = null;
        commitSelectionToHost(); syncViewDom();
      }

      function handleAuxClick(idx) {
        if (isDestroyed || !viewInst || isTriggerLocked(activeAnchorBtn)) { if (isTriggerLocked(activeAnchorBtn)) close(); return; }
        var slot = effectiveAuxAll[idx];
        if (!slot) return;
        if (idx === 0 && slot.id === 'orchestrator') {
          if (!slot.available) return;
          orchLatched = !orchLatched; recomputeAvailability();
          if (orchLatched) ensureValidSelectionForOrch();
          commitSelectionToHost(); syncViewDom();
          return;
        }
        if (!slot.available || slot.orchLocked) return;
        if (selectedAuxIndex === idx && selectedZ === null) { close(); return; }
        selectedAuxIndex = idx; selectedZ = null; hoveredZ = null; hoveredAuxIndex = null;
        commitSelectionToHost(); syncViewDom();
      }

      function handleEffortClick(effortCode) {
        if (isDestroyed || !viewInst || isTriggerLocked(activeAnchorBtn)) return;
        var norm = hostBridge.normalizeEffortToken(effortCode);
        if (!norm) return;
        var tZ = hoveredZ !== null && availableByZ.has(hoveredZ) ? hoveredZ : selectedZ;
        var tAux = hoveredAuxIndex !== null && effectiveAuxAll[hoveredAuxIndex] && effectiveAuxAll[hoveredAuxIndex].available ? hoveredAuxIndex : selectedAuxIndex;
        if (tZ !== null && availableByZ.has(tZ)) {
          selectedZ = tZ; selectedAuxIndex = null; activeEffortByZ.set(tZ, norm);
          var entry = availableByZ.get(tZ);
          hostBridge.writeSharedEffortMemory(root, doc, entry.baseName || entry.name, norm, orchLatched);
          commitSelectionToHost(); syncViewDom();
        } else if (tAux !== null && effectiveAuxAll[tAux] && effectiveAuxAll[tAux].available) {
          selectedAuxIndex = tAux; selectedZ = null; activeEffortByAux.set(tAux, norm);
          var slot = effectiveAuxAll[tAux];
          hostBridge.writeSharedEffortMemory(root, doc, slot.title || slot.shortLabel, norm, orchLatched);
          commitSelectionToHost(); syncViewDom();
        }
      }

      function resolveMountHost(triggerEl) {
        try {
          var eff = (triggerEl && isNodeConnected(doc, triggerEl) ? triggerEl : null) || hostBridge.findFallbackModelTrigger(doc, triggerEl);
          var conv = (eff && eff.closest && eff.closest('[data-testid="conversation-view"]')) || (doc && doc.querySelector && doc.querySelector('[data-testid="conversation-view"]'));
          if (conv && typeof conv.appendChild === 'function') return { host: conv, inFlow: true };
        } catch (e) {}
        return { host: doc ? doc.body : null, inFlow: false };
      }

      function stopLockGuard() { if (lockGuardTimer && clearIntv) { clearIntv(lockGuardTimer); lockGuardTimer = 0; } }

      function open(anchorBtn) {
        if (isDestroyed || currentMode === 'off' || !doc) return false;
        var triggerEl = anchorBtn || hostBridge.findFallbackModelTrigger(doc);
        if (isTriggerLocked(triggerEl)) return false;
        activeAnchorBtn = triggerEl || null;
        styleApi.ensureStyles(doc);
        hydrateHostSession(activeAnchorBtn);
        hoveredZ = null; hoveredAuxIndex = null;
        if (!viewInst) {
          viewInst = viewApi.createPeriodic2dView({
            doc: doc, catalog: catalog, styleApi: styleApi,
            callbacks: {
              onElementHover: function (z) { if (hoveredZ !== z || hoveredAuxIndex !== null) { hoveredZ = z; hoveredAuxIndex = null; syncViewDom(); } },
              onAuxHover: function (idx) { if (hoveredAuxIndex !== idx || hoveredZ !== null) { hoveredAuxIndex = idx; hoveredZ = null; syncViewDom(); } },
              onHoverClear: function () { if (hoveredZ !== null || hoveredAuxIndex !== null) { hoveredZ = null; hoveredAuxIndex = null; syncViewDom(); } },
              onElementClick: handleElementClick, onAuxClick: handleAuxClick, onEffortClick: handleEffortClick, onClose: close,
            },
          });
        }
        var mount = resolveMountHost(activeAnchorBtn);
        if (!mount.host) return false;
        viewInst.rootEl.setAttribute('data-in-flow', mount.inFlow ? '1' : '0');
        viewInst.rootEl.removeAttribute('data-closing');
        if (viewInst.rootEl.parentNode !== mount.host) mount.host.appendChild(viewInst.rootEl);
        syncViewDom();
        viewInst.rootEl.setAttribute('data-open', '1');
        if (hostBridge.setOpenTooltipSuppression) hostBridge.setOpenTooltipSuppression(doc, true);
        if (hostBridge.dismissNativeHostMenu) hostBridge.dismissNativeHostMenu(activeHostCtx, doc);
        stopLockGuard();
        if (setIntv) lockGuardTimer = setIntv(function () { if (isDestroyed || !viewInst) stopLockGuard(); else if (isTriggerLocked(activeAnchorBtn)) close(); }, OPEN_LOCK_GUARD_MS);
        syncPrismHostUi();
        return true;
      }

      function close() {
        stopLockGuard();
        hoveredZ = null; hoveredAuxIndex = null;
        if (viewInst) { viewInst.destroy(); viewInst = null; }
        if (hostBridge.setOpenTooltipSuppression) hostBridge.setOpenTooltipSuppression(doc, false);
        if (hostBridge.suppressNativeTooltip) hostBridge.suppressNativeTooltip(doc, activeAnchorBtn, false);
        syncPrismHostUi();
      }

      function cancelHold(willOpen) {
        var prev = holdState;
        if (prev) {
          if (prev.ringTimer) clearTimer(prev.ringTimer);
          if (prev.openTimer) clearTimer(prev.openTimer);
          if (prev.ring && prev.ring.raf && cancelRaf) cancelRaf(prev.ring.raf);
          if (prev.ring && prev.ring.el) styleApi.safeRemove(prev.ring.el);
          holdState = null;
        }
        if (doc && doc.querySelectorAll) {
          var rings = doc.querySelectorAll('.ag-pp-hold-ring');
          for (var i = 0; i < rings.length; i += 1) styleApi.safeRemove(rings[i]);
        }
        if (prev) {
          if (hostBridge.setHoldTooltipSuppression) hostBridge.setHoldTooltipSuppression(doc, false);
          if (!willOpen && !viewInst && hostBridge.suppressNativeTooltip) hostBridge.suppressNativeTooltip(doc, prev.btn, false);
        }
      }

      function armSuppressClick(btn) { suppressUntilMs = Date.now() + SUPPRESS_CLICK_WINDOW_MS; suppressTargetBtn = btn || null; }

      function replayNativeClick(btn, cx, cy) {
        if (!btn || typeof btn.dispatchEvent !== 'function' || isDestroyed || isTriggerLocked(btn)) return;
        suppressUntilMs = 0; suppressTargetBtn = null; suppressTrailingUntilMs = 0; suppressTrailingBtn = null;
        isReplayingNativeTrigger = true;
        try {
          var types = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
          for (var i = 0; i < types.length; i += 1) {
            try { btn.dispatchEvent({ type: types[i], bubbles: true, cancelable: true, button: 0, clientX: cx, clientY: cy, preventDefault: function () {}, stopPropagation: function () {} }); } catch (e) {}
          }
        } finally { isReplayingNativeTrigger = false; }
        suppressTrailingBtn = btn; suppressTrailingUntilMs = Date.now() + 240;
      }

      function isModifiedPointer(ev) {
        return isDestroyed || currentMode === 'off' || !ev || isReplayingNativeTrigger || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey;
      }

      function onDocPointerDown(ev) {
        if (isModifiedPointer(ev)) return;
        var hitBadge = ev.target && isFn(ev.target.closest) ? ev.target.closest('.ag-pp-mini-keycap') : null;
        if (hitBadge && !hostBridge.isInsideExcludedZone(hitBadge)) {
          var badgeTrigger = hitBadge.closest('button, [role="button"]') || hostBridge.matchModelTriggerButton(hitBadge, root, doc);
          if (isTriggerLocked(badgeTrigger)) { if (viewInst) close(); return; }
          cancelHold(false); pendingLongPressReleaseBtn = null; armSuppressClick(badgeTrigger || hitBadge); stopEv(ev);
          if (viewInst) close(); else open(badgeTrigger);
          return;
        }
        if (viewInst && isTargetWithin(viewInst.rootEl, ev.target)) return;
        var triggerBtn = hostBridge.matchModelTriggerButton(ev.target, root, doc);
        if (!triggerBtn) return;
        if (isTriggerLocked(triggerBtn)) { cancelHold(false); if (viewInst) close(); return; }
        stopEv(ev); cancelHold(false); pendingLongPressReleaseBtn = null;
        if (hostBridge.suppressNativeTooltip) hostBridge.suppressNativeTooltip(doc, triggerBtn, true);
        var st = { btn: triggerBtn, wasOpen: Boolean(viewInst), startX: Number(ev.clientX) || 0, startY: Number(ev.clientY) || 0, drifted: false, triggeredLongPress: false, ring: null, ringTimer: 0, openTimer: 0 };
        holdState = st;
        st.ringTimer = setTimer(function () {
          if (holdState !== st || isDestroyed || isTriggerLocked(triggerBtn)) { cancelHold(false); return; }
          st.ringTimer = 0; st.ring = styleApi.spawnHoldRing(doc, root, triggerBtn, reqRaf, HOLD_OPEN_DELAY_MS, HOLD_RING_DELAY_MS);
        }, HOLD_RING_DELAY_MS);
        st.openTimer = setTimer(function () {
          if (holdState !== st || isDestroyed || isTriggerLocked(triggerBtn)) { cancelHold(false); return; }
          st.triggeredLongPress = true; pendingLongPressReleaseBtn = triggerBtn; cancelHold(true); armSuppressClick(triggerBtn);
          if (st.wasOpen) close(); else open(triggerBtn);
        }, HOLD_OPEN_DELAY_MS);
      }

      function onDocMouseDown(ev) {
        if (isModifiedPointer(ev)) return;
        if (viewInst && isTargetWithin(viewInst.rootEl, ev.target)) return;
        var m = hostBridge.matchModelTriggerButton(ev.target, root, doc);
        var block = Boolean(m || (holdState && isTargetWithin(holdState.btn, ev.target)) || (suppressUntilMs && Date.now() <= suppressUntilMs && (!suppressTargetBtn || isTargetWithin(suppressTargetBtn, ev.target))));
        if (block && (!m || !isTriggerLocked(m))) stopEv(ev);
      }

      function onDocPointerMove(ev) {
        if (!holdState || !ev || isDestroyed) return;
        var dx = (Number(ev.clientX) || 0) - holdState.startX, dy = (Number(ev.clientY) || 0) - holdState.startY;
        if (!holdState.drifted && dx * dx + dy * dy >= HOLD_MAX_DRIFT_PX * HOLD_MAX_DRIFT_PX) {
          holdState.drifted = true;
          if (holdState.ringTimer) { clearTimer(holdState.ringTimer); holdState.ringTimer = 0; }
          if (holdState.openTimer) { clearTimer(holdState.openTimer); holdState.openTimer = 0; }
          if (holdState.ring && holdState.ring.el) { styleApi.safeRemove(holdState.ring.el); holdState.ring = null; }
        }
      }

      function onDocPointerUp(ev) {
        if (isDestroyed || currentMode === 'off' || !ev || isReplayingNativeTrigger) return;
        if (pendingLongPressReleaseBtn) { var lp = pendingLongPressReleaseBtn; pendingLongPressReleaseBtn = null; armSuppressClick(lp); stopEv(ev); return; }
        if (!holdState) return;
        var st = holdState; cancelHold(false); stopEv(ev);
        if (!st.drifted && !st.triggeredLongPress && !isTriggerLocked(st.btn) && isNodeConnected(doc, st.btn)) {
          if (viewInst) close();
          replayNativeClick(st.btn, Number(ev.clientX) || st.startX, Number(ev.clientY) || st.startY);
        }
      }

      function onDocPointerCancel() { pendingLongPressReleaseBtn = null; if (holdState) cancelHold(false); }

      function onDocSuppressClick(ev) {
        if (isReplayingNativeTrigger) return;
        if (suppressTrailingUntilMs) {
          if (Date.now() > suppressTrailingUntilMs) { suppressTrailingUntilMs = 0; suppressTrailingBtn = null; }
          else if (ev && isTargetWithin(suppressTrailingBtn, ev.target)) { stopEv(ev); if (ev.type === 'click') { suppressTrailingUntilMs = 0; suppressTrailingBtn = null; } return; }
        }
        if (!suppressUntilMs) { if (ev && ev.type === 'click' && !viewInst) syncMiniKeycapBadges(); return; }
        if (Date.now() > suppressUntilMs) { suppressUntilMs = 0; suppressTargetBtn = null; return; }
        if (ev && viewInst && isTargetWithin(viewInst.rootEl, ev.target)) return;
        stopEv(ev);
        if (ev && ev.type === 'click') { suppressUntilMs = 0; suppressTargetBtn = null; }
      }

      function onDocKeyDown(ev) {
        if (holdState) cancelHold(false);
        if (!viewInst || !ev) return;
        if (ev.key === 'Escape') { stopEv(ev); close(); return; }
        if (isEditableTarget(ev, doc, viewInst.rootEl)) return;
      }

      function onWindowResize() { if (holdState) cancelHold(false); if (viewInst) syncViewDom(); }

      function setupThemeObserver() {
        var Obs = (root && root.MutationObserver) || (typeof MutationObserver === 'function' ? MutationObserver : null);
        if (!Obs || !doc || !doc.documentElement) return;
        if (themeObserver) try { themeObserver.disconnect(); } catch (e) {}
        themeObserver = new Obs(function () {
          if (isDestroyed || currentMode === 'off') return;
          styleApi.invalidateComputedThemeCache(doc); syncMiniKeycapBadges();
          if (viewInst) syncViewDom();
        });
        try { themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-ag-cs-palette', 'data-ag-cs-theme', 'data-theme', 'data-ag-cs-light-preset', 'data-ag-cs-accent', 'data-ag-cs-corners', 'data-ag-cs-motion', 'data-ag-cs-lang', 'class'] }); } catch (e) {}
      }

      function consumePendingOpen() {
        var po = root && root.__agPeriodicPendingOpen;
        if (!po || typeof po !== 'object') return;
        try { delete root.__agPeriodicPendingOpen; } catch (e) { root.__agPeriodicPendingOpen = null; }
        var downAt = Number(po.pointerDownAt) || 0, age = Date.now() - downAt;
        if (!po.autoOpen || po.releasedEarly || !Number.isFinite(age) || age < 0 || age >= 2500) return;
        if (po.releasedAt) { if (Number(po.releasedAt) - downAt >= 260) try { open(po.trigger || null); } catch (e1) {} return; }
        if (!po.trigger || age >= 260 || !doc || !doc.addEventListener) { try { open(po.trigger || null); } catch (e2) {} return; }
        var done = false, tm = 0;
        var cleanup = function () {
          if (done) return; done = true; if (tm) { clearTimer(tm); tm = 0; }
          try { doc.removeEventListener('pointerup', cleanup, true); doc.removeEventListener('pointercancel', cleanup, true); } catch (e3) {}
          pendingOpenCleanup = null;
        };
        pendingOpenCleanup = cleanup;
        doc.addEventListener('pointerup', cleanup, true);
        doc.addEventListener('pointercancel', cleanup, true);
        tm = setTimer(function () { if (!done) { cleanup(); if (!isDestroyed && currentMode === 'on') try { open(po.trigger || null); } catch (e4) {} } }, Math.max(16, 260 - age));
      }

      function activate() {
        if (!doc || !doc.documentElement) return;
        doc.documentElement.setAttribute(styleApi.ROOT_MARKER_ATTR, '1');
        styleApi.ensureStyles(doc);
        onDoc('pointerdown', onDocPointerDown, true); onDoc('mousedown', onDocMouseDown, true);
        onDoc('pointermove', onDocPointerMove, true); onDoc('pointerup', onDocPointerUp, true);
        onDoc('pointercancel', onDocPointerCancel, true); onDoc('contextmenu', onDocPointerCancel, true);
        onDoc('mouseup', onDocSuppressClick, true); onDoc('click', onDocSuppressClick, true);
        onDoc('keydown', onDocKeyDown, true); onRoot('resize', onWindowResize, false);
        setupThemeObserver(); syncMiniKeycapBadges();
      }

      function deactivate() {
        if (pendingOpenCleanup) pendingOpenCleanup();
        cancelHold(false); pendingLongPressReleaseBtn = null; isReplayingNativeTrigger = false;
        if (badgeSyncTimer) { clearTimer(badgeSyncTimer); badgeSyncTimer = 0; }
        if (themeObserver) { try { themeObserver.disconnect(); } catch (e) {} themeObserver = null; }
        suppressUntilMs = 0; suppressTargetBtn = null; suppressTrailingUntilMs = 0; suppressTrailingBtn = null;
        close(); removeAllListeners(); styleApi.invalidateComputedThemeCache(doc);
        if (styleApi.cleanupUiResiduals) styleApi.cleanupUiResiduals(doc);
      }

      var instanceApi = {
        __prismPickerMode: 'standard',
        destroy: function () {
          if (isDestroyed) return;
          isDestroyed = true; currentMode = 'off'; deactivate();
          if (root && root.__agPrismPeriodicPicker === instanceApi) { try { delete root.__agPrismPeriodicPicker; } catch (e) { root.__agPrismPeriodicPicker = undefined; } }
        },
        getStatus: function () {
          return { status: isDestroyed ? 'destroyed' : currentMode === 'on' ? 'active' : 'off', mode: currentMode, pickerVariant: 'standard', rendererMode: '2d-dom', open: Boolean(viewInst && !isDestroyed), orchLatched: Boolean(orchLatched), selectedZ: selectedZ, selectedAuxIndex: selectedAuxIndex, availableCount: availableEntries.length };
        },
        setMode: function (m) {
          if (isDestroyed) return instanceApi;
          var norm = m === 'off' ? 'off' : 'on';
          if (norm !== currentMode) { currentMode = norm; if (norm === 'off') deactivate(); else activate(); }
          return instanceApi;
        },
        open: open, close: close, isOpen: function () { return Boolean(viewInst && !isDestroyed); }, syncBadges: syncMiniKeycapBadges,
        onHostTriggerChanged: function () {
          if (isDestroyed || currentMode === 'off') return;
          if (badgeSyncTimer) clearTimer(badgeSyncTimer);
          badgeSyncTimer = setTimer(function () { badgeSyncTimer = 0; syncMiniKeycapBadges(); if (viewInst) { hydrateHostSession(activeAnchorBtn); syncViewDom(); } }, 40);
        },
      };

      activate();
      if (root && typeof root === 'object') { root.__agPrismPeriodicPicker = instanceApi; root.__agPeriodicFullLoaded = true; consumePendingOpen(); }
      return instanceApi;
    }

    return Object.assign({ mountPeriodicPicker: mountPeriodicPicker, createPeriodicModelPickerController: mountPeriodicPicker }, defaultCatalog, defaultHostBridge, defaultStyle, defaultView);
  }
);
