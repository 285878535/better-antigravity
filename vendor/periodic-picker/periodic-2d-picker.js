// Obsidian Prism - Standard 2D Periodic Model Picker Controller (v4)
// Pure DOM engine: 0 WebGL2, 0 self-owned Canvas, 0 continuous rAF, paired 0fr<->1fr drawer motion & mid-close revive
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') { root.__agPeriodic2dPicker = api; root.__agPrismPeriodicPickerFactory = api; }
  if (typeof globalThis === 'object' && globalThis) { globalThis.__agPeriodic2dPicker = api; globalThis.__agPrismPeriodicPickerFactory = api; }
  if (typeof window === 'object' && window) { window.__agPeriodic2dPicker = api; window.__agPrismPeriodicPickerFactory = api; }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var HOLD_RING_MS = 110, HOLD_OPEN_MS = 420, HOLD_DRIFT_SQ = 144;
  var SUP_CLICK_MS = 650, SUP_TRAIL_MS = 260, SHORT_VP_H = 360, NARROW_W = 620, XS_W = 480, LOCK_GUARD_MS = 280;
  var MENU_SEL = '[data-testid="model-selector-panel"],[role="menu"],[data-radix-popper-content-wrapper],[data-radix-menu-content]';
  var THEME_ATTRS = ['data-ag-cs-palette', 'data-ag-cs-theme', 'data-theme', 'data-ag-cs-light-preset', 'data-ag-cs-accent', 'data-ag-cs-corners', 'data-ag-cs-motion', 'data-ag-cs-perf-mode', 'data-ag-cs-ignore-rm', 'data-ag-cs-lang', 'class'];

  function resolveSibling(rt, key, reqPath) {
    var hs = [rt, typeof globalThis === 'object' ? globalThis : null, typeof window === 'object' ? window : null];
    for (var i = 0; i < hs.length; i += 1) if (hs[i] && typeof hs[i][key] === 'object' && hs[i][key]) return hs[i][key];
    if (typeof require === 'function' && reqPath) { try { var m = require(reqPath); if (m && typeof m === 'object') return m; } catch (e) {} }
    return null;
  }

  var defCat = resolveSibling(null, '__agPeriodicModelCatalog', './model-catalog.js') || {};
  var defBr = resolveSibling(null, '__agPeriodicHostBridge', './host-bridge.js') || {};
  var defSty = resolveSibling(null, '__agPeriodic2dStyle', './periodic-2d-style.js') || {};
  var defView = resolveSibling(null, '__agPeriodic2dView', './periodic-2d-view.js') || {};

  function isFn(v) { return typeof v === 'function'; }
  function normTarget(n) { return n && n.nodeType === 3 ? n.parentNode : n; }
  function stopEv(ev) {
    if (!ev) return;
    if (isFn(ev.preventDefault)) ev.preventDefault();
    if (isFn(ev.stopPropagation)) ev.stopPropagation();
    if (isFn(ev.stopImmediatePropagation)) ev.stopImmediatePropagation();
  }
  function isConn(docRef, n) {
    if (!n || typeof n !== 'object' || n.isConnected === false) return false;
    if (n.parentNode) {
      for (var c = n, g = 0; c && g < 64; c = c.parentNode, g += 1) {
        if (c.isConnected === false) return false;
        if (docRef && (c === docRef || c === docRef.body || c === docRef.documentElement)) return true;
      }
      return false;
    }
    return n.isConnected === true || Boolean(docRef && (n === docRef || n === docRef.body || n === docRef.documentElement));
  }
  function isIn(node, target) {
    if (!node || !target) return false;
    try { return node === target || (isFn(node.contains) && Boolean(node.contains(target))); } catch (e) { return false; }
  }
  function isEditable(ev, docRef, ownRoot) {
    var chk = function (n) {
      if (!n || typeof n !== 'object' || (ownRoot && isIn(ownRoot, n))) return false;
      var tag = typeof n.tagName === 'string' ? n.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || n.isContentEditable === true) return true;
      if (isFn(n.getAttribute)) {
        var ce = n.getAttribute('contenteditable'), r = n.getAttribute('role');
        if (ce === '' || ce === 'true' || ce === 'plaintext-only' || r === 'textbox' || r === 'searchbox' || r === 'combobox') return true;
      }
      var anc = isFn(n.closest) && n.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""],[role="textbox"]');
      return Boolean(anc && (!ownRoot || !isIn(ownRoot, anc)));
    };
    return chk(ev && ev.target) || Boolean(docRef && chk(docRef.activeElement));
  }

  function mkSynthEvent(doc, rt, kind, type, init) {
    var w = (doc && doc.defaultView) || rt || (typeof globalThis !== 'undefined' ? globalThis : null);
    var Ctor = (kind === 'pointer' && w && isFn(w.PointerEvent) && w.PointerEvent) || (w && isFn(w.MouseEvent) && w.MouseEvent) || (w && isFn(w.Event) && w.Event) || null;
    if (Ctor) { try { return new Ctor(type, init); } catch (e) {} }
    return Object.assign({
      type: type, bubbles: true, cancelable: true, composed: true, defaultPrevented: false, propagationStopped: false, immediatePropagationStopped: false,
      preventDefault: function () { this.defaultPrevented = true; },
      stopPropagation: function () { this.propagationStopped = true; },
      stopImmediatePropagation: function () { this.immediatePropagationStopped = true; this.propagationStopped = true; },
    }, init);
  }

  function isNativeMenuOpen(docRef, btn, ownRoot) {
    try {
      if (btn && isFn(btn.getAttribute)) {
        if (btn.getAttribute('aria-expanded') === 'true' || btn.getAttribute('data-state') === 'open') return true;
        var pop = btn.getAttribute('data-popup-open');
        if (pop !== null && pop !== 'false') return true;
      }
      if (docRef && isFn(docRef.querySelectorAll)) {
        var ms = docRef.querySelectorAll(MENU_SEL);
        for (var i = 0; i < ms.length; i += 1) {
          var m = ms[i];
          if (!m || (ownRoot && isIn(ownRoot, m))) continue;
          if (isFn(m.getAttribute) && (m.getAttribute('data-state') === 'closed' || m.getAttribute('aria-hidden') === 'true' || (m.hasAttribute && m.hasAttribute('hidden')))) continue;
          if (isFn(m.getBoundingClientRect)) {
            var r = m.getBoundingClientRect();
            if (r && r.width === 0 && r.height === 0 && !(m.textContent && String(m.textContent).trim())) continue;
          }
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function mountPeriodicPicker(options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rt = opts.root || (typeof window !== 'undefined' ? window : globalThis);
    var doc = opts.doc || (rt && rt.document) || (typeof document !== 'undefined' ? document : null);
    var cat = resolveSibling(rt, '__agPeriodicModelCatalog', './model-catalog.js') || defCat;
    var br = resolveSibling(rt, '__agPeriodicHostBridge', './host-bridge.js') || defBr;
    var sty = resolveSibling(rt, '__agPeriodic2dStyle', './periodic-2d-style.js') || defSty;
    var vw = resolveSibling(rt, '__agPeriodic2dView', './periodic-2d-view.js') || defView;

    var SLOT_BY_Z = cat.SLOT_BY_Z || new Map(), EXCL_RE = cat.EXCLUDED_FAMILY_RE || br.EXCLUDED_FAMILY_RE;
    var setT = rt && isFn(rt.setTimeout) ? rt.setTimeout.bind(rt) : setTimeout;
    var clrT = rt && isFn(rt.clearTimeout) ? rt.clearTimeout.bind(rt) : clearTimeout;
    var setI = rt && isFn(rt.setInterval) ? rt.setInterval.bind(rt) : typeof setInterval === 'function' ? setInterval : null;
    var clrI = rt && isFn(rt.clearInterval) ? rt.clearInterval.bind(rt) : typeof clearInterval === 'function' ? clearInterval : null;
    var reqRaf = rt && isFn(rt.requestAnimationFrame) ? rt.requestAnimationFrame.bind(rt) : null;
    var cRaf = rt && isFn(rt.cancelAnimationFrame) ? rt.cancelAnimationFrame.bind(rt) : null;

    if (rt && rt.__agPrismPeriodicPicker && isFn(rt.__agPrismPeriodicPicker.destroy)) { try { rt.__agPrismPeriodicPicker.destroy(); } catch (e) {} }
    if (opts.mode === 'off') {
      if (sty.cleanupUiResiduals) sty.cleanupUiResiduals(doc);
      if (br.setHoldTooltipSuppression) br.setHoldTooltipSuppression(doc, false);
      if (br.setOpenTooltipSuppression) br.setOpenTooltipSuppression(doc, false);
      var offApi = {
        __prismPickerMode: 'standard',
        destroy: function () { if (sty.cleanupUiResiduals) sty.cleanupUiResiduals(doc); },
        getStatus: function () { return { status: 'off', mode: 'off', pickerVariant: 'standard', rendererMode: '2d-dom', open: false, orchLatched: false, motionTier: 'off' }; },
        setMode: function (m) { return m === 'on' ? mountPeriodicPicker({ root: rt, doc: doc, mode: 'on' }) : offApi; },
        open: function () { return false; }, close: function () {}, isOpen: function () { return false; }, syncBadges: function () {}, onHostTriggerChanged: function () {},
      };
      return offApi;
    }

    var curMode = 'on', dead = false, view = null, closingView = null, closeTm = 0, anchorBtn = null, hostCtx = null;
    var fullEls = [], fullByZ = new Map(), fullAux = [], effAux = [];
    var availEls = [], availByZ = new Map(), orchReg = null, orchOn = false;
    var selZ = null, selAux = null, hovZ = null, hovAux = null;
    var effByZ = new Map(), effByAux = new Map(), comZ = null, comAuxBadge = null, telemetry = null;
    var hold = null, replaying = false, pendLpBtn = null;
    var supMs = 0, supBtn = null, trailMs = 0, trailBtn = null;
    var badgeTm = 0, lockTm = 0, pendOpenOff = null, pendVerifyTm = 0, themeObs = null, rmMql = null, rmHandler = null;
    var dLs = [], rLs = [];

    function onD(t, fn, cap) { if (doc && doc.addEventListener) { doc.addEventListener(t, fn, Boolean(cap)); dLs.push([t, fn, Boolean(cap)]); } }
    function onR(t, fn, cap) { if (rt && rt.addEventListener) { rt.addEventListener(t, fn, Boolean(cap)); rLs.push([t, fn, Boolean(cap)]); } }
    function unbind() {
      for (var i = 0; i < dLs.length; i += 1) if (doc && doc.removeEventListener) doc.removeEventListener(dLs[i][0], dLs[i][1], dLs[i][2]);
      for (var j = 0; j < rLs.length; j += 1) if (rt && rt.removeEventListener) rt.removeEventListener(rLs[j][0], rLs[j][1], rLs[j][2]);
      dLs.length = 0; rLs.length = 0;
    }
    function isLock(b) { return isFn(br.isModelTriggerLocked) && Boolean(br.isModelTriggerLocked(b, doc)); }
    function syncHost() { try { if (rt && rt.__agPrism && isFn(rt.__agPrism.sync)) rt.__agPrism.sync(); } catch (e) {} }
    function syncRim() { try { if (rt && isFn(rt.__agPrismRimSync)) rt.__agPrismRimSync(); } catch (e) {} syncHost(); }
    function curMotionTier() { return isFn(sty.resolveEffectiveMotion) ? sty.resolveEffectiveMotion(doc, rt) : 'standard'; }
    function closeDelayMs(tier) { return tier === 'subtle' ? 120 : tier === 'ultra' ? 210 : 175; }
    function flushClosing() {
      if (closeTm) { clrT(closeTm); closeTm = 0; }
      if (closingView) { closingView.destroy(); closingView = null; }
    }

    function recomputeAvail() {
      var reg = orchReg || vw.buildOrchestratorRegistry(hostCtx, cat);
      if (!orchOn) {
        availEls = fullEls.slice(); availByZ = new Map(fullByZ);
        effAux = fullAux.map(function (s) { return Object.assign({}, s, { available: Boolean(s.available), orchLocked: false, levels: (s.levels || []).slice() }); });
        return;
      }
      availEls = []; availByZ = new Map();
      for (var i = 0; i < fullEls.length; i += 1) {
        var e = fullEls[i];
        if (!reg.allowedZSet.has(e.slotZ)) continue;
        var cl = Object.assign({}, e, { levels: vw.mergeOrderedLevels(e.levels, reg.plannerByZ.get(e.slotZ), cat) });
        availEls.push(cl); availByZ.set(e.slotZ, cl);
      }
      effAux = fullAux.map(function (s) {
        if (s.id === 'orchestrator') return Object.assign({}, s, { available: Boolean(s.available), orchLocked: false, levels: [] });
        var ok = Boolean(s.available && reg.allowedAuxIdSet.has(s.id));
        return Object.assign({}, s, { available: ok, orchLocked: Boolean(s.available && !ok), levels: ok ? vw.mergeOrderedLevels(s.levels, reg.plannerByAuxId.get(s.id), cat) : (s.levels || []).slice() });
      });
    }

    function ensureOrchSel() {
      if (selZ !== null && availByZ.has(selZ)) return;
      if (selAux !== null && effAux[selAux] && effAux[selAux].id !== 'orchestrator' && effAux[selAux].available) return;
      selAux = null;
      if (availByZ.has(6)) { selZ = 6; return; }
      if (availEls.length) { selZ = availEls[0].slotZ; return; }
      selZ = null;
      for (var i = 0; i < effAux.length; i += 1) if (effAux[i] && effAux[i].id !== 'orchestrator' && effAux[i].available) { selAux = i; return; }
    }

    function inferOrchBadge(ctx, rawLbl) {
      var cs = [];
      if (ctx && ctx.orchestratorPick && ctx.orchestratorPick.model) cs.push(ctx.orchestratorPick.model);
      var pm = rawLbl ? /\(([^)]+)\)/.exec(String(rawLbl)) : null;
      if (pm && pm[1]) { cs.push('Gemini 4 ' + pm[1].trim()); cs.push(pm[1].trim()); }
      if (ctx && ctx.orchestratorDefaultPlanner) cs.push(ctx.orchestratorDefaultPlanner);
      for (var i = 0; i < cs.length; i += 1) {
        var p = cat.parseElementModelLabel(cs[i]);
        if (p) return br.formatOrchElementCompactBadge(p.slotZ, SLOT_BY_Z.get(p.slotZ));
        var rs = typeof cs[i] === 'string' ? cs[i] : String(cs[i].label || cs[i].modelId || '');
        if (/\b(?:opus|sonnet|haiku|claude|flash|gpt|codex)\b/i.test(rs)) return br.formatOrchAuxCompactBadge(rs, rs);
      }
      return comZ !== null ? br.formatOrchElementCompactBadge(comZ, SLOT_BY_Z.get(comZ)) : '0·6C';
    }

    function resolveBadge(btn) {
      if (!btn) return null;
      var ctx = br.readHostModelContext(btn, rt, doc), sel = ctx && ctx.selectedModel;
      var cln = br.readCleanButtonLabel(btn, false), cLbl = sel && typeof sel.label === 'string' ? sel.label.trim() : '';
      if (comAuxBadge && ((cln && cln === comAuxBadge.label) || (cLbl && cLbl === comAuxBadge.label))) {
        return { kind: 'aux', auxId: comAuxBadge.id, shortLabel: comAuxBadge.shortLabel, miniKey: comAuxBadge.miniKey || 'fallback' };
      }
      var oFn = function () { return inferOrchBadge(ctx, cln || cLbl); };
      if (cln) {
        if (!EXCL_RE.test(cln)) {
          var dir = cat.parseElementModelLabel(cln) || (sel && sel.modelId ? cat.parseElementModelLabel({ label: cln, modelId: sel.modelId }) : null);
          if (dir) return { kind: 'element', slotZ: dir.slotZ, symbol: dir.symbol };
        }
        var ah = vw.classifyDirectAuxBadge(cln, sel && sel.modelId, oFn);
        if (ah) return ah;
      }
      if (sel) {
        var fp = cat.parseElementModelLabel(sel);
        return fp ? { kind: 'element', slotZ: fp.slotZ, symbol: fp.symbol } : vw.classifyDirectAuxBadge(sel.label, sel.modelId, oFn);
      }
      return null;
    }

    function syncBadges() {
      if (dead || curMode === 'off' || !doc) return;
      sty.ensureStyles(doc);
      var prof = sty.resolvePrismThemeProfile(doc, rt), btns = br.collectVisibleModelTriggerButtons(doc);
      if (anchorBtn && isConn(doc, anchorBtn) && btns.indexOf(anchorBtn) === -1) btns.push(anchorBtn);
      for (var i = 0; i < btns.length; i += 1) {
        var btn = btns[i], ex = btn.querySelector ? btn.querySelector('.ag-pp-mini-keycap') : null, d = resolveBadge(btn);
        if (!d) { if (ex) sty.safeRemove(ex); continue; }
        var isA = d.kind === 'aux', zT = isA ? '' : String(d.slotZ), sT = isA ? d.shortLabel : d.symbol;
        var col = cat.resolveThemeNativeMiniBadgeColors(isA ? d.miniKey : d.slotZ, prof);
        var sig = (isA ? 'aux:' + d.auxId + ':' + sT : d.slotZ + ':' + d.symbol) + ':' + prof.id + ':' + prof.accent;
        var b = ex || sty.markPeriodicOwnedRoot(sty.mkEl(doc, 'span', 'ag-pp-mini-keycap'));
        if (!ex) { b.setAttribute('aria-hidden', 'true'); b.appendChild(sty.mkEl(doc, 'span', 'ag-pp-mk-z', zT)); b.appendChild(sty.mkEl(doc, 'span', 'ag-pp-mk-sym', sT)); }
        vw.placeMiniBadge(btn, b);
        if (b.getAttribute('data-sig') !== sig) {
          b.setAttribute('data-sig', sig);
          var zn = b.querySelector ? b.querySelector('.ag-pp-mk-z') : b.firstChild;
          var sn = b.querySelector ? b.querySelector('.ag-pp-mk-sym') : b.children && b.children[1];
          if (zn) zn.textContent = zT; if (sn) sn.textContent = sT;
          if (isA) { b.removeAttribute('data-z'); b.setAttribute('data-aux-id', d.auxId); }
          else { b.removeAttribute('data-aux-id'); b.setAttribute('data-z', String(d.slotZ)); }
          b.setAttribute('data-symbol', sT);
          sty.setStyleVar(b, '--mk-bg', col.bg); sty.setStyleVar(b, '--mk-fg', col.fg); sty.setStyleVar(b, '--mk-border', col.border);
        }
      }
    }

    function hydrate(btn) {
      hostCtx = br.readHostModelContext(btn, rt, doc);
      var mOpts = hostCtx && Array.isArray(hostCtx.modelOptions) ? hostCtx.modelOptions : [];
      var eIdx = hostCtx ? hostCtx.effortIndex : null;
      var hasOpts = mOpts.length > 0 || (eIdx instanceof Map && eIdx.size > 0);
      var lang = vw.resolveLocale(doc, rt);
      var mEl = hasOpts ? cat.matchGoogleElementModels(mOpts, eIdx) : [];
      fullEls = mEl.slice(); fullByZ = mEl.byZ || new Map();
      var mAux = hasOpts ? cat.matchHostAuxModels(mOpts, eIdx, hostCtx && hostCtx.orchestratorPlanners, { zh: lang === 'zh-CN' || lang === 'zh-TW' }) : [];
      fullAux = (Array.isArray(mAux.allAuxModels) ? mAux.allAuxModels : []).filter(function (s) { return s && s.available && s.id && String(s.id).indexOf('blind-') !== 0; });
      orchReg = vw.buildOrchestratorRegistry(hostCtx, cat);

      var hasOrch = fullAux.some(function (s) { return s.id === 'orchestrator' && s.available; });
      var selOpt = hostCtx && hostCtx.selectedModel, cln = btn ? br.readCleanButtonLabel(btn, false) : '';
      var probe = selOpt || (cln ? { label: cln } : null);
      orchOn = Boolean(hasOrch && probe && /orchestrator|编排|调度器/i.test(String(probe.label || '') + ' ' + String(probe.modelId || '')));
      recomputeAvail();

      selZ = null; selAux = null;
      var matchTarget = function (obj) {
        var p = cat.parseElementModelLabel(obj);
        if (p && availByZ.has(p.slotZ)) { selZ = p.slotZ; if (p.effort) effByZ.set(p.slotZ, p.effort); return; }
        var c = cat.classifyNonElementOption(obj, '');
        for (var i = 0; i < effAux.length; i += 1) {
          if (effAux[i].id !== 'orchestrator' && effAux[i].available && effAux[i].id === c.groupKey) {
            selAux = i; if (c.variantEffort) effByAux.set(i, c.variantEffort); return;
          }
        }
      };
      if (orchOn) { var pm = hostCtx && hostCtx.orchestratorPick && hostCtx.orchestratorPick.model; if (pm) matchTarget(pm); ensureOrchSel(); }
      else if (probe) matchTarget(probe);
      if (selZ === null && selAux === null) {
        if (availByZ.has(6)) selZ = 6;
        else if (availEls.length) selZ = availEls[0].slotZ;
        else { for (var k = 0; k < effAux.length; k += 1) if (effAux[k].id !== 'orchestrator' && effAux[k].available) { selAux = k; break; } }
      }
      telemetry = isFn(br.readHostContextTelemetry) ? br.readHostContextTelemetry(doc, rt, { anchorBtn: btn }) : null;
    }

    function commit() {
      var r = br.syncHostWithActiveState({
        doc: doc, root: rt, activeHostCtx: hostCtx, orchLatched: orchOn, selectedZ: selZ, selectedAuxIndex: selAux,
        availableByZ: availByZ, auxSlots: effAux, fullAuxSlots: fullAux, activeEffortByZ: effByZ, activeEffortByAux: effByAux,
        orchRegistry: orchReg, slotByZ: SLOT_BY_Z, activeCommittedElementZ: comZ, activeCommittedAuxBadge: comAuxBadge,
        inferOrchCompactBadgeFromHost: inferOrchBadge, anchorBtn: anchorBtn, onAfterCommit: syncBadges,
      });
      if (r) { comZ = r.activeCommittedElementZ; comAuxBadge = r.activeCommittedAuxBadge; }
      syncBadges(); syncHost();
    }

    function syncView() {
      if (!view || dead) return;
      var rw = (rt && Number(rt.innerWidth)) || 1024, pw = (view.rootEl.parentElement && Number(view.rootEl.parentElement.clientWidth)) || rw;
      var w = Math.min(rw, pw > 0 ? pw : rw), h = (rt && Number(rt.innerHeight)) || 800;
      view.sync({
        lang: vw.resolveLocale(doc, rt), profile: sty.resolvePrismThemeProfile(doc, rt), motionTier: curMotionTier(),
        availableByZ: availByZ, fullAvailableByZ: fullByZ, effectiveAuxAll: effAux,
        orchLatched: orchOn, selectedZ: selZ, selectedAuxIndex: selAux, hoveredZ: hovZ, hoveredAuxIndex: hovAux,
        telemetry: telemetry, compactTier: w < XS_W ? 'xs' : w < NARROW_W ? 'narrow' : 'wide', shortViewport: h < SHORT_VP_H,
        getEffortForZ: function (z, e) { var lv = br.resolveLevelForElement(e, '', effByZ.get(z) || '', br.getRememberedEffort(rt, doc, e.baseName || e.name, orchOn)); return lv ? lv.effort : ''; },
        getEffortForAux: function (idx, s) { var lv = br.resolveLevelForAuxSlot(s, '', effByAux.get(idx) || '', br.getRememberedEffort(rt, doc, s.title || s.shortLabel, orchOn)); return lv ? lv.effort : ''; },
        resolveAuxCode: br.resolveAuxTwoLetterBadgeCode,
        formatOrchElBadge: function (z) { return br.formatOrchElementCompactBadge(z, SLOT_BY_Z.get(z)); },
        formatOrchAuxBadge: br.formatOrchAuxCompactBadge,
      });
    }

    function onElClick(z) {
      if (dead || !view || isLock(anchorBtn)) { if (isLock(anchorBtn)) close(); return; }
      if (!availByZ.has(z)) return;
      if (selZ === z && selAux === null) { close(); return; }
      selZ = z; selAux = null; hovZ = null; hovAux = null;
      commit(); syncView();
      if (view && view.triggerSelectFx) view.triggerSelectFx('cell', z);
    }

    function onAuxClick(idx) {
      if (dead || !view || isLock(anchorBtn)) { if (isLock(anchorBtn)) close(); return; }
      var s = effAux[idx];
      if (!s) return;
      if (s.id === 'orchestrator') {
        if (!s.available) return;
        orchOn = !orchOn; recomputeAvail();
        if (orchOn) ensureOrchSel();
        commit(); syncView();
        if (view && view.triggerSelectFx) view.triggerSelectFx('aux', idx);
        return;
      }
      if (!s.available || s.orchLocked) return;
      if (selAux === idx && selZ === null) { close(); return; }
      selAux = idx; selZ = null; hovZ = null; hovAux = null;
      commit(); syncView();
      if (view && view.triggerSelectFx) view.triggerSelectFx('aux', idx);
    }

    function onEffClick(code) {
      if (dead || !view || isLock(anchorBtn)) return;
      var norm = br.normalizeEffortToken(code);
      if (!norm) return;
      var tZ = hovZ !== null && availByZ.has(hovZ) ? hovZ : selZ;
      var tA = hovAux !== null && effAux[hovAux] && effAux[hovAux].available && effAux[hovAux].id !== 'orchestrator' ? hovAux : selAux;
      if (tZ !== null && availByZ.has(tZ) && hovAux === null) {
        selZ = tZ; selAux = null; effByZ.set(tZ, norm);
        var e = availByZ.get(tZ); br.writeSharedEffortMemory(rt, doc, e.baseName || e.name, norm, orchOn);
        commit(); syncView();
      } else if (tA !== null && effAux[tA] && effAux[tA].available && effAux[tA].id !== 'orchestrator') {
        selAux = tA; selZ = null; effByAux.set(tA, norm);
        var s = effAux[tA]; br.writeSharedEffortMemory(rt, doc, s.title || s.shortLabel, norm, orchOn);
        commit(); syncView();
      }
    }

    function resolveHost(trig) {
      try {
        var eff = (trig && isConn(doc, trig) ? trig : null) || br.findFallbackModelTrigger(doc, trig);
        var conv = (eff && eff.closest && eff.closest('[data-testid="conversation-view"]')) || (doc && doc.querySelector && doc.querySelector('[data-testid="conversation-view"]'));
        if (conv && isFn(conv.appendChild)) return { host: conv, inFlow: true };
      } catch (e) {}
      return { host: doc ? doc.body : null, inFlow: false };
    }

    function stopLock() { if (lockTm && clrI) { clrI(lockTm); lockTm = 0; } }

    function open(btn) {
      if (dead || curMode === 'off' || !doc) return false;
      var trig = btn || br.findFallbackModelTrigger(doc);
      if (isLock(trig)) return false;
      anchorBtn = trig || null; sty.ensureStyles(doc); hydrate(anchorBtn); hovZ = null; hovAux = null;
      var reviving = Boolean(!view && closingView && isConn(doc, closingView.rootEl));
      if (reviving) {
        if (closeTm) { clrT(closeTm); closeTm = 0; }
        view = closingView; closingView = null;
      } else {
        flushClosing();
        if (!view) {
          view = vw.createPeriodic2dView({
            doc: doc, root: rt, catalog: cat, styleApi: sty,
            callbacks: {
              onElementHover: function (z) { if (hovZ !== z || hovAux !== null) { hovZ = z; hovAux = null; syncView(); } },
              onAuxHover: function (i) { if (hovAux !== i || hovZ !== null) { hovAux = i; hovZ = null; syncView(); } },
              onHoverClear: function () { if (hovZ !== null || hovAux !== null) { hovZ = null; hovAux = null; syncView(); } },
              onElementClick: onElClick, onAuxClick: onAuxClick, onEffortClick: onEffClick, onClose: close,
            },
          });
        }
      }
      var m = resolveHost(anchorBtn);
      if (!m.host) return false;
      view.rootEl.setAttribute('data-in-flow', m.inFlow ? '1' : '0');
      view.rootEl.removeAttribute('data-closing');
      if (view.setPrismReflect) view.setPrismReflect(true);
      var freshMount = view.rootEl.parentNode !== m.host;
      if (freshMount) { view.rootEl.setAttribute('data-open', '0'); m.host.appendChild(view.rootEl); }
      syncView();
      if (freshMount && curMotionTier() !== 'off') {
        try { if (rt && isFn(rt.getComputedStyle)) void rt.getComputedStyle(view.rootEl).gridTemplateRows; else void view.rootEl.offsetHeight; } catch (e) {}
      }
      view.rootEl.setAttribute('data-open', '1');
      if (!reviving && view.triggerEnterFx) view.triggerEnterFx();
      if (br.setOpenTooltipSuppression) br.setOpenTooltipSuppression(doc, true);
      if (br.dismissNativeHostMenu) br.dismissNativeHostMenu(hostCtx, doc);
      stopLock();
      if (setI) lockTm = setI(function () { if (dead || !view) stopLock(); else if (isLock(anchorBtn)) close(true); }, LOCK_GUARD_MS);
      syncRim(); return true;
    }

    function close(immediate) {
      stopLock(); hovZ = null; hovAux = null;
      if (view) {
        var mTier = curMotionTier();
        if (view.setPrismReflect) view.setPrismReflect(false);
        if (immediate || dead || mTier === 'off') { flushClosing(); view.destroy(); view = null; }
        else {
          flushClosing(); closingView = view; view = null;
          if (closingView.stopFx) closingView.stopFx();
          closingView.rootEl.setAttribute('data-closing', '1'); closingView.rootEl.setAttribute('data-open', '0');
          closeTm = setT(flushClosing, closeDelayMs(mTier));
        }
      } else if (immediate) flushClosing();
      if (br.setOpenTooltipSuppression) br.setOpenTooltipSuppression(doc, false);
      if (br.suppressNativeTooltip) br.suppressNativeTooltip(doc, anchorBtn, false);
      syncRim();
    }

    function cancelHold(willOpen) {
      var p = hold;
      if (p) {
        if (p.rTm) clrT(p.rTm); if (p.oTm) clrT(p.oTm);
        if (p.ring && p.ring.raf && cRaf) cRaf(p.ring.raf);
        if (p.ring && p.ring.el) sty.safeRemove(p.ring.el);
        hold = null;
      }
      if (doc && doc.querySelectorAll) {
        var rs = doc.querySelectorAll('.ag-pp-hold-ring');
        for (var i = 0; i < rs.length; i += 1) sty.safeRemove(rs[i]);
      }
      if (p) {
        if (br.setHoldTooltipSuppression) br.setHoldTooltipSuppression(doc, false);
        if (!willOpen && !view && br.suppressNativeTooltip) br.suppressNativeTooltip(doc, p.btn, false);
      }
    }

    function armSup(b) { supMs = Date.now() + SUP_CLICK_MS; supBtn = b || null; }
    function armTrail(b) { trailBtn = b || null; trailMs = Date.now() + SUP_TRAIL_MS; }

    function replayNativeClick(btn, meta) {
      if (!btn || !isFn(btn.dispatchEvent) || dead || isLock(btn)) return false;
      var m = meta || {}, cx = Number(m.clientX) || 0, cy = Number(m.clientY) || 0;
      var pid = m.pointerId !== undefined ? m.pointerId : 1;
      var pt = typeof m.pointerType === 'string' && m.pointerType ? m.pointerType : 'mouse';
      supMs = 0; supBtn = null; trailMs = 0; trailBtn = null;

      var ok = false; replaying = true;
      try {
        var b = { bubbles: true, cancelable: true, composed: true, button: 0, clientX: cx, clientY: cy };
        var pB = Object.assign({ pointerId: pid, pointerType: pt, isPrimary: true }, b);
        var mB = Object.assign({ detail: 1 }, b);
        var seq = [
          ['pointer', 'pointerdown', Object.assign({ buttons: 1 }, pB)],
          ['mouse', 'mousedown', Object.assign({ buttons: 1 }, mB)],
          ['pointer', 'pointerup', Object.assign({ buttons: 0 }, pB)],
          ['mouse', 'mouseup', Object.assign({ buttons: 0 }, mB)],
          ['mouse', 'click', Object.assign({ buttons: 0 }, mB)],
        ];
        for (var i = 0; i < seq.length; i += 1) { try { btn.dispatchEvent(mkSynthEvent(doc, rt, seq[i][0], seq[i][1], seq[i][2])); ok = true; } catch (e) {} }
      } finally { replaying = false; }

      armTrail(btn);
      if (!m.wasNativeMenuOpen && typeof Promise === 'function') {
        Promise.resolve().then(function () {
          if (dead || view || !isConn(doc, btn) || isNativeMenuOpen(doc, btn, null)) return;
          var fb = br.readHostModelContext(btn, rt, doc);
          if (fb && isFn(fb.setIsOpen)) { try { fb.setIsOpen(true); } catch (e) {} }
        });
      }
      return ok;
    }

    function isMod(ev) { return dead || curMode === 'off' || !ev || replaying || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey; }

    function onDown(ev) {
      if (isMod(ev)) return;
      var tgt = normTarget(ev.target);
      var hb = tgt && isFn(tgt.closest) ? tgt.closest('.ag-pp-mini-keycap') : null;
      if (hb && !br.isInsideExcludedZone(hb)) {
        var bt = hb.closest('button,[role="button"]') || br.matchModelTriggerButton(hb, rt, doc);
        if (isLock(bt)) { if (view) close(); return; }
        cancelHold(false); pendLpBtn = null; armSup(bt || hb); stopEv(ev);
        if (view) close(); else open(bt);
        return;
      }
      if (view && isIn(view.rootEl, tgt)) return;
      var trig = br.matchModelTriggerButton(tgt, rt, doc);
      if (!trig) { if (view) close(); return; }
      if (isLock(trig)) { cancelHold(false); if (view) close(); return; }
      stopEv(ev); cancelHold(false); pendLpBtn = null; trailMs = 0; trailBtn = null;
      if (br.setHoldTooltipSuppression) br.setHoldTooltipSuppression(doc, true);
      if (br.suppressNativeTooltip) br.suppressNativeTooltip(doc, trig, true);
      var sx = Number(ev.clientX) || 0, sy = Number(ev.clientY) || 0;
      var st = {
        btn: trig, wasOpen: Boolean(view), wasNativeMenuOpen: isNativeMenuOpen(doc, trig, view ? view.rootEl : null),
        pid: ev.pointerId !== undefined ? ev.pointerId : 1, pt: typeof ev.pointerType === 'string' && ev.pointerType ? ev.pointerType : 'mouse',
        sx: sx, sy: sy, lx: sx, ly: sy, drifted: false, longP: false, ring: null, rTm: 0, oTm: 0,
      };
      hold = st;
      st.rTm = setT(function () { if (hold !== st || dead || isLock(trig)) { cancelHold(false); return; } st.rTm = 0; st.ring = sty.spawnHoldRing(doc, rt, trig, reqRaf, HOLD_OPEN_MS, HOLD_RING_MS); }, HOLD_RING_MS);
      st.oTm = setT(function () { if (hold !== st || dead || isLock(trig)) { cancelHold(false); return; } st.longP = true; pendLpBtn = trig; cancelHold(true); armSup(trig); if (st.wasOpen) close(); else open(trig); }, HOLD_OPEN_MS);
    }

    function onMouseDown(ev) {
      if (isMod(ev) || (view && isIn(view.rootEl, normTarget(ev.target)))) return;
      var tgt = normTarget(ev.target), nowMs = Date.now();
      if ((hold && isIn(hold.btn, tgt)) || (supMs && nowMs <= supMs && (!supBtn || isIn(supBtn, tgt))) || (trailMs && nowMs <= trailMs && isIn(trailBtn, tgt))) stopEv(ev);
    }

    function onMove(ev) {
      if (!hold || !ev || dead) return;
      var mx = Number(ev.clientX) || 0, my = Number(ev.clientY) || 0;
      hold.lx = mx; hold.ly = my;
      var dx = mx - hold.sx, dy = my - hold.sy;
      if (!hold.drifted && dx * dx + dy * dy >= HOLD_DRIFT_SQ) {
        hold.drifted = true;
        if (hold.rTm) { clrT(hold.rTm); hold.rTm = 0; }
        if (hold.oTm) { clrT(hold.oTm); hold.oTm = 0; }
        if (hold.ring && hold.ring.el) { sty.safeRemove(hold.ring.el); hold.ring = null; }
        if (br.setHoldTooltipSuppression) br.setHoldTooltipSuppression(doc, false);
        if (br.suppressNativeTooltip) br.suppressNativeTooltip(doc, hold.btn, false);
      }
    }

    function onUp(ev) {
      if (dead || curMode === 'off' || !ev || replaying) return;
      if (pendLpBtn) {
        var lp = pendLpBtn; pendLpBtn = null; armSup(lp);
        if (!view || !isIn(view.rootEl, normTarget(ev.target))) stopEv(ev);
        return;
      }
      if (!hold) return;
      var st = hold, btn = st.btn;
      if (isLock(btn)) { cancelHold(false); armTrail(btn); if (view) close(); return; }
      var ux = ev.clientX !== undefined ? Number(ev.clientX) || st.sx : st.lx;
      var uy = ev.clientY !== undefined ? Number(ev.clientY) || st.sy : st.ly;
      var dx = ux - st.sx, dy = uy - st.sy, drifted = st.drifted || dx * dx + dy * dy >= HOLD_DRIFT_SQ;
      stopEv(ev); cancelHold(false);
      var inBtn = isIn(btn, normTarget(ev.target));
      if ((!drifted || inBtn) && !st.longP && isConn(doc, btn)) {
        if (view) close(true);
        replayNativeClick(btn, { clientX: ux, clientY: uy, pointerId: ev.pointerId !== undefined ? ev.pointerId : st.pid, pointerType: typeof ev.pointerType === 'string' && ev.pointerType ? ev.pointerType : st.pt, wasNativeMenuOpen: st.wasNativeMenuOpen });
      } else armTrail(btn);
    }

    function onCancel() { pendLpBtn = null; if (hold) { var b = hold.btn; cancelHold(false); armTrail(b); } }

    function onSupClick(ev) {
      if (replaying) return;
      var tgt = normTarget(ev && ev.target);
      if (trailMs) {
        if (Date.now() > trailMs) { trailMs = 0; trailBtn = null; }
        else if (ev && isIn(trailBtn, tgt)) { stopEv(ev); if (ev.type === 'click') { trailMs = 0; trailBtn = null; } return; }
      }
      if (!supMs) { if (ev && ev.type === 'click' && !view) syncBadges(); return; }
      if (Date.now() > supMs) { supMs = 0; supBtn = null; return; }
      if (ev && view && isIn(view.rootEl, tgt)) return;
      stopEv(ev);
      if (ev && ev.type === 'click') { supMs = 0; supBtn = null; }
    }

    function onKey(ev) {
      if (hold) cancelHold(false);
      if (!view || !ev) return;
      if (ev.key === 'Escape') { stopEv(ev); close(); return; }
      if (isEditable(ev, doc, view.rootEl)) return;
    }

    function onResize() { if (hold) cancelHold(false); if (view) { syncView(); if (view.refreshCursor) view.refreshCursor(); } }
    function onEnvChange() { if (dead || curMode === 'off') return; sty.invalidateComputedThemeCache(doc); syncBadges(); if (view) syncView(); }

    function watchTheme() {
      var Obs = (rt && rt.MutationObserver) || (typeof MutationObserver === 'function' ? MutationObserver : null);
      if (Obs && doc && doc.documentElement) {
        if (themeObs) try { themeObs.disconnect(); } catch (e) {}
        themeObs = new Obs(onEnvChange);
        try { themeObs.observe(doc.documentElement, { attributes: true, attributeFilter: THEME_ATTRS }); } catch (e) {}
      }
      if (rt && isFn(rt.matchMedia)) {
        try {
          var mql = rt.matchMedia('(prefers-reduced-motion: reduce)');
          if (mql && isFn(mql.addEventListener)) { rmMql = mql; rmHandler = onEnvChange; mql.addEventListener('change', rmHandler); }
        } catch (e2) {}
      }
    }

    function consumePending() {
      var po = rt && rt.__agPeriodicPendingOpen;
      if (!po || typeof po !== 'object') return;
      try { delete rt.__agPeriodicPendingOpen; } catch (e) { rt.__agPeriodicPendingOpen = null; }
      var dAt = Number(po.pointerDownAt) || 0, age = Date.now() - dAt;
      if (!po.autoOpen || po.releasedEarly || !Number.isFinite(age) || age < 0 || age >= 2500) return;
      if (po.releasedAt) { if (Number(po.releasedAt) - dAt >= 260) try { open(po.trigger || null); } catch (e) {} return; }
      if (!po.trigger || age >= 260 || !doc || !doc.addEventListener) { try { open(po.trigger || null); } catch (e) {} return; }
      var trig = po.trigger, wasOpenAtMount = isNativeMenuOpen(doc, trig, null), done = false, tm = 0;
      var off = function () {
        if (done) return; done = true; if (tm) { clrT(tm); tm = 0; }
        try { doc.removeEventListener('pointerup', onPendUp, true); doc.removeEventListener('pointercancel', off, true); } catch (e) {}
        pendOpenOff = null;
      };
      var onPendUp = function (ev) {
        off();
        if (dead || view || wasOpenAtMount || !isConn(doc, trig) || isLock(trig)) return;
        var cx = ev && ev.clientX !== undefined ? Number(ev.clientX) || 0 : 0, cy = ev && ev.clientY !== undefined ? Number(ev.clientY) || 0 : 0;
        var pid = ev && ev.pointerId !== undefined ? ev.pointerId : 1, pt = ev && typeof ev.pointerType === 'string' && ev.pointerType ? ev.pointerType : 'mouse';
        if (pendVerifyTm) clrT(pendVerifyTm);
        pendVerifyTm = setT(function () {
          pendVerifyTm = 0;
          if (dead || view || !isConn(doc, trig) || isLock(trig) || isNativeMenuOpen(doc, trig, null)) return;
          replayNativeClick(trig, { clientX: cx, clientY: cy, pointerId: pid, pointerType: pt, wasNativeMenuOpen: false });
        }, 85);
      };
      pendOpenOff = off; doc.addEventListener('pointerup', onPendUp, true); doc.addEventListener('pointercancel', off, true);
      tm = setT(function () { if (!done) { off(); if (!dead && curMode === 'on') try { open(trig || null); } catch (e) {} } }, Math.max(16, 260 - age));
    }

    function activate() {
      if (!doc || !doc.documentElement) return;
      doc.documentElement.setAttribute(sty.ROOT_MARKER_ATTR, '1'); sty.ensureStyles(doc);
      onD('pointerdown', onDown, true); onD('mousedown', onMouseDown, true);
      onD('pointermove', onMove, true); onD('pointerup', onUp, true);
      onD('pointercancel', onCancel, true); onD('contextmenu', onCancel, true);
      onD('mouseup', onSupClick, true); onD('click', onSupClick, true);
      onD('keydown', onKey, true); onR('resize', onResize, false);
      watchTheme(); syncBadges();
    }

    function deactivate() {
      if (pendOpenOff) pendOpenOff();
      if (pendVerifyTm) { clrT(pendVerifyTm); pendVerifyTm = 0; }
      cancelHold(false); pendLpBtn = null; replaying = false;
      if (badgeTm) { clrT(badgeTm); badgeTm = 0; }
      if (themeObs) { try { themeObs.disconnect(); } catch (e) {} themeObs = null; }
      if (rmMql && rmHandler && isFn(rmMql.removeEventListener)) { try { rmMql.removeEventListener('change', rmHandler); } catch (e2) {} }
      rmMql = null; rmHandler = null; supMs = 0; supBtn = null; trailMs = 0; trailBtn = null;
      close(true); unbind(); sty.invalidateComputedThemeCache(doc);
      if (sty.cleanupUiResiduals) sty.cleanupUiResiduals(doc);
    }

    var api = {
      __prismPickerMode: 'standard',
      destroy: function () {
        if (dead) return;
        dead = true; curMode = 'off'; deactivate();
        if (rt && rt.__agPrismPeriodicPicker === api) { try { delete rt.__agPrismPeriodicPicker; } catch (e) { rt.__agPrismPeriodicPicker = undefined; } }
      },
      getStatus: function () {
        return { status: dead ? 'destroyed' : curMode === 'on' ? 'active' : 'off', mode: curMode, pickerVariant: 'standard', rendererMode: '2d-dom', motionTier: curMotionTier(), open: Boolean(view && !dead), orchLatched: Boolean(orchOn), selectedZ: selZ, selectedAuxIndex: selAux, availableCount: availEls.length };
      },
      setMode: function (m) {
        if (dead) return api;
        var n = m === 'off' ? 'off' : 'on';
        if (n !== curMode) { curMode = n; if (n === 'off') deactivate(); else activate(); }
        return api;
      },
      open: open, close: close, isOpen: function () { return Boolean(view && !dead); }, syncBadges: syncBadges,
      onHostTriggerChanged: function () {
        if (dead || curMode === 'off') return;
        if (badgeTm) clrT(badgeTm);
        badgeTm = setT(function () { badgeTm = 0; syncBadges(); if (view) { hydrate(anchorBtn); syncView(); } }, 40);
      },
    };

    activate();
    if (rt && typeof rt === 'object') { rt.__agPrismPeriodicPicker = api; rt.__agPeriodicFullLoaded = true; consumePending(); }
    return api;
  }

  return Object.assign({ mountPeriodicPicker: mountPeriodicPicker, createPeriodicModelPickerController: mountPeriodicPicker }, defCat, defBr, defSty, defView);
});
