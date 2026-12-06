// Obsidian Prism - Right Side Panel Vertical Tabs Hover Auto-Expand, Close Guard & Top-Cluster Chrome (vtabs-collapsed-ux.js)
(function (G) {
  'use strict';

  function init(ns) {
    const {
      MIN_EXPANDED_WIDTH_PX, MAX_EXPANDED_WIDTH_PX,
      HOVER_EXPAND_DELAY_MS, HOVER_COLLAPSE_DELAY_MS, CLOSE_REVEAL_COOLDOWN_MS,
      TOP_INSET_CSS_VALUE, TOP_INSET_STACKED_MIN_PX, TOP_INSET_STACKED_MAX_PX,
      ATTR_PINNED, ATTR_HOVER_EXPANDED, ATTR_CLOSE_READY, ATTR_TOP_CLUSTER, ATTR_TOP_CLUSTER_ROW,
      safe, isFn, clampNum, ha, ra, setAttrIfChanged, qs,
      getOwnDomBus, computeMaxExpandedWidth, readElementBoxHeight, stripNodeVtabsAttrs,
    } = ns;

    function createCollapsedUxManager(ctx) {
      let hostEl = null, stripEl = null, clusterEl = null;
      let stripUnsubs = [], clusterUnsubs = [], docUnsubs = [], winBlurUnsub = null, corridorUnsub = null;
      let boundsRo = null, boundsBusUnsubs = [];
      let hoverExpanded = false, stripInside = false, clusterInside = false, corridorHold = false, suppressUntilLeave = false;
      let expandTimer = null, collapseTimer = null, closeReadyTimer = null;
      let dragHold = false, ctxHold = false, keyHold = false, keyNavAt = 0, pointerDownAt = 0, lastFocusEl = null;
      let cachedRailRect = null, cachedClusterRect = null, boundsDirty = true;
      let actEl = null, actId = '', actCanClose = false, closeReady = false;

      const clrExpT = () => { if (expandTimer !== null) { safe(() => ctx.clrT(expandTimer)); expandTimer = null; } };
      const clrColT = () => { if (collapseTimer !== null) { safe(() => ctx.clrT(collapseTimer)); collapseTimer = null; } };
      const clrCloseReadyT = () => { if (closeReadyTimer !== null) { safe(() => ctx.clrT(closeReadyTimer)); closeReadyTimer = null; } };
      const isPointerInside = () => Boolean(stripInside || clusterInside || corridorHold);
      const isInHoverScope = (node) => Boolean(node && ((stripEl && stripEl.contains?.(node)) || (clusterEl && clusterEl.contains?.(node))));
      const canHover = () => Boolean(ctx.isActive() && !ctx.isDestroyed() && ctx.isEffectiveCollapsed() && !ctx.isSashDragging() && ctx.isHoverAutoExpandEnabled());
      const canHold = () => Boolean(dragHold || ctxHold || keyHold || isPointerInside() || ctx.isSashDragging());

      function clearCachedBounds() {
        cachedRailRect = null;
        cachedClusterRect = null;
        boundsDirty = true;
      }

      function readRectBox(el) {
        const r = isFn(el?.getBoundingClientRect) ? safe(() => el.getBoundingClientRect()) : null;
        return r && Number.isFinite(r.left + r.right + r.top + r.bottom) && r.right > r.left && r.bottom > r.top
          ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom }
          : null;
      }

      function measureHoverBounds() {
        if (!hoverExpanded || !stripEl || !clusterEl) {
          clearCachedBounds();
          return;
        }
        cachedRailRect = readRectBox(stripEl);
        cachedClusterRect = readRectBox(clusterEl);
        boundsDirty = false;
      }

      function stopBoundsWatch() {
        if (boundsRo) { safe(() => boundsRo.disconnect?.()); boundsRo = null; }
        for (let i = 0; i < boundsBusUnsubs.length; i++) safe(boundsBusUnsubs[i]);
        boundsBusUnsubs = [];
      }

      function startBoundsWatch() {
        if (!hoverExpanded || !stripEl || !clusterEl) { stopBoundsWatch(); return; }
        if (boundsRo || boundsBusUnsubs.length > 0) return;
        const onBoxResize = () => {
          if (!hoverExpanded || ctx.isDestroyed()) return;
          measureHoverBounds();
        };
        const bus = getOwnDomBus(ctx.win);
        if (bus && isFn(bus.observeSize)) {
          for (const el of [stripEl, clusterEl]) {
            const unsub = safe(() => bus.observeSize(el, onBoxResize));
            if (isFn(unsub)) boundsBusUnsubs.push(unsub);
          }
          if (boundsBusUnsubs.length > 0) return;
        }
        const ROCtor = ctx.win?.ResizeObserver || G.ResizeObserver;
        if (isFn(ROCtor)) {
          boundsRo = new ROCtor(onBoxResize);
          safe(() => boundsRo.observe(stripEl));
          safe(() => boundsRo.observe(clusterEl));
        }
      }

      function onBoundsTransitionEnd(ev) {
        if (!hoverExpanded) return;
        const tgt = ev?.target;
        if (tgt && tgt !== stripEl && tgt !== clusterEl) return;
        const prop = ev?.propertyName;
        if (prop && !/width|basis|height/.test(prop)) return;
        measureHoverBounds();
      }

      function stopCorridorWatch() {
        corridorHold = false;
        if (corridorUnsub) { safe(corridorUnsub); corridorUnsub = null; }
      }

      function getCorridorBox() {
        if (!stripEl || !clusterEl || !hoverExpanded || boundsDirty) return null;
        const sr = cachedRailRect, cr = cachedClusterRect;
        if (!sr || !cr || Math.max(sr.top, cr.top) - Math.min(sr.bottom, cr.bottom) > 64) return null;
        return {
          left: Math.min(sr.left, cr.left) - 4, right: Math.max(sr.right, cr.right) + 4,
          top: Math.min(sr.top, cr.top), bottom: Math.max(sr.bottom, cr.bottom),
          seamTop: (cr.bottom <= sr.top ? cr.bottom : sr.bottom) - 4,
          seamBottom: (cr.bottom <= sr.top ? sr.top : cr.top) + 4,
        };
      }

      function inCorridor(ev, fromCluster, active) {
        if (!hoverExpanded || !ev) return false;
        const x = Number(ev.clientX), y = Number(ev.clientY);
        if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return false;
        const box = getCorridorBox();
        if (!box || x < box.left || x > box.right) return false;
        if (active) return y >= box.top && y <= box.bottom;
        return y >= (fromCluster ? box.seamTop : box.top) && y <= box.seamBottom;
      }

      function startCorridorWatch() {
        if (corridorUnsub) return;
        const target = ctx.doc || hostEl;
        if (!target || !isFn(target.addEventListener)) return;
        const onMove = (moveEv) => {
          if (!corridorHold || !hoverExpanded) { stopCorridorWatch(); scheduleCollapse(); return; }
          if (isInHoverScope(moveEv?.target)) {
            if (clusterEl?.contains?.(moveEv.target)) clusterInside = true;
            else stripInside = true;
            stopCorridorWatch(); clrColT();
            return;
          }
          if (!inCorridor(moveEv, false, true)) {
            stopCorridorWatch(); suppressUntilLeave = false; scheduleCollapse();
          }
        };
        safe(() => target.addEventListener('pointermove', onMove, true));
        corridorUnsub = () => safe(() => target.removeEventListener?.('pointermove', onMove, true));
      }

      function computeHoverWidth(panelWidthArg) {
        const savedW = ctx.getUserExpandedWidth();
        const panelW = panelWidthArg || ctx.getNarrowWidth() || ctx.measureHostWidth() || 0;
        if (ctx.isAutoCollapsed()) {
          const maxNarrow = panelW > 0 ? Math.min(MAX_EXPANDED_WIDTH_PX, Math.max(140, Math.floor(panelW * 0.5))) : 140;
          return Math.round(clampNum(savedW, Math.min(140, maxNarrow), maxNarrow));
        }
        return Math.round(clampNum(savedW, MIN_EXPANDED_WIDTH_PX, computeMaxExpandedWidth(panelW)));
      }

      function applyHoverDom(next, fromTeardown) {
        const els = [hostEl || ctx.getBoundHost(), stripEl || ctx.getBoundStrip(), clusterEl || ctx.getTopClusterEl?.()];
        const hw = next ? `${computeHoverWidth()}px` : '';
        ctx.runInternalMut(() => {
          for (const el of els) {
            if (!el) continue;
            if (next) {
              setAttrIfChanged(el, ATTR_HOVER_EXPANDED, '1');
              ctx.recordPrevMark(el, ATTR_HOVER_EXPANDED);
              ctx.writeCssVarTracked(el, '--ag-vtabs-hover-w', hw);
            } else {
              if (ha(el, ATTR_HOVER_EXPANDED)) ra(el, ATTR_HOVER_EXPANDED);
              ctx.deletePrevMark(el, ATTR_HOVER_EXPANDED);
              ctx.clearCssVarTracked(el, '--ag-vtabs-hover-w');
            }
          }
        });
        if (!fromTeardown) ctx.onHoverStateChanged(next);
      }

      function refreshExpandedDomAndBounds(fromTeardown) {
        boundsDirty = true;
        applyHoverDom(true, Boolean(fromTeardown));
        startBoundsWatch();
        if (boundsDirty) measureHoverBounds();
      }

      function setHoverExpanded(next, fromTeardown) {
        const flag = Boolean(next);
        if (!flag) {
          stopCorridorWatch();
          stopBoundsWatch();
          clearCachedBounds();
        }
        if (flag === hoverExpanded) {
          if (flag) refreshExpandedDomAndBounds(true);
          return;
        }
        hoverExpanded = flag;
        if (flag) refreshExpandedDomAndBounds(fromTeardown);
        else applyHoverDom(false, Boolean(fromTeardown));
      }

      function clearHoverExpand(fromTeardown) {
        clrExpT(); clrColT();
        dragHold = ctxHold = keyHold = false;
        keyNavAt = pointerDownAt = 0;
        lastFocusEl = null;
        setHoverExpanded(false, fromTeardown);
      }

      function scheduleExpand() {
        clrColT();
        if (hoverExpanded || expandTimer !== null || suppressUntilLeave || !canHover()) return;
        expandTimer = ctx.setT(() => {
          expandTimer = null;
          if (!suppressUntilLeave && canHover() && (isPointerInside() || dragHold || ctxHold || keyHold)) setHoverExpanded(true, false);
        }, HOVER_EXPAND_DELAY_MS);
      }

      function scheduleCollapse() {
        clrExpT();
        if (!hoverExpanded || collapseTimer !== null || canHold()) return;
        collapseTimer = ctx.setT(() => {
          collapseTimer = null;
          if (hoverExpanded && !canHold()) setHoverExpanded(false, false);
        }, HOVER_COLLAPSE_DELAY_MS);
      }

      function handleHoverLeave(ev, fromCluster) {
        const selfEl = fromCluster ? clusterEl : stripEl;
        const otherEl = fromCluster ? stripEl : clusterEl;
        const rt = ev?.relatedTarget;
        if (rt && selfEl?.contains?.(rt)) return;
        if (fromCluster) clusterInside = false; else stripInside = false;
        if (rt && otherEl?.contains?.(rt)) {
          if (fromCluster) stripInside = true; else clusterInside = true;
          stopCorridorWatch();
          clrColT();
          return;
        }
        if (inCorridor(ev, fromCluster, false)) {
          corridorHold = true;
          clrColT();
          startCorridorWatch();
          return;
        }
        if (!isPointerInside()) suppressUntilLeave = false;
        scheduleCollapse();
      }

      function onStripEnter() {
        stripInside = true;
        stopCorridorWatch();
        clrColT();
        scheduleExpand();
      }
      const onStripLeave = (ev) => handleHoverLeave(ev, false);

      function onClusterEnter() {
        if (!hoverExpanded && expandTimer === null && collapseTimer === null && !stripInside) return;
        clusterInside = true;
        stopCorridorWatch();
        clrColT();
      }
      const onClusterLeave = (ev) => handleHoverLeave(ev, true);

      const isFocusVisible = (node) => Boolean(safe(() => node.matches(':focus-visible') && !node.matches(':not(:focus-visible)')));
      const isLiveNode = (node) => Boolean(node && node.isConnected !== false);

      function isFocusInLiveScope() {
        const docActive = ctx.doc?.activeElement;
        const focusNode = (docActive && docActive !== ctx.doc.body && docActive !== ctx.doc.documentElement) ? docActive : lastFocusEl;
        return Boolean(
          isLiveNode(focusNode) &&
          ((isLiveNode(stripEl) && stripEl.contains?.(focusNode)) || (isLiveNode(clusterEl) && clusterEl.contains?.(focusNode)))
        );
      }

      function onKeyCommon(ev) {
        const k = ev?.key;
        if (typeof k === 'string' && /^(?:Tab$|Arrow|Home$|End$|F6$)/.test(k)) {
          keyNavAt = Date.now();
          pointerDownAt = 0;
        }
        if (k === 'Escape' && ctxHold) { ctxHold = false; scheduleCollapse(); }
      }

      function onPointerDown() {
        pointerDownAt = Date.now();
        keyNavAt = 0;
        if (ctxHold || keyHold) {
          ctxHold = keyHold = false;
          lastFocusEl = null;
          scheduleCollapse();
        }
      }

      const holdStart = (isDrag) => { if (canHover()) { if (isDrag) dragHold = true; else ctxHold = true; clrColT(); } };
      const dragEnd = () => { if (dragHold) { dragHold = false; scheduleCollapse(); } };
      const onFocusIn = (ev) => {
        const tgt = ev?.target;
        if (tgt && !isInHoverScope(tgt)) return;
        const now = Date.now();
        if (pointerDownAt > 0 && (now - pointerDownAt) < 400) return;
        const recentKeyNav = keyNavAt > 0 && (now - keyNavAt) < 400;
        if (!recentKeyNav && !isFocusVisible(tgt)) return;
        lastFocusEl = tgt || null;
        if (hoverExpanded || collapseTimer !== null) { keyHold = true; clrColT(); return; }
        if (!suppressUntilLeave && canHover()) { keyHold = true; scheduleExpand(); }
      };
      const onFocusOut = (ev) => {
        if (!ev?.relatedTarget || !isInHoverScope(ev.relatedTarget)) {
          lastFocusEl = null;
          if (keyHold) { keyHold = false; scheduleCollapse(); }
        }
      };
      const onWinBlur = () => { stripInside = false; clusterInside = false; stopCorridorWatch(); suppressUntilLeave = false; clearHoverExpand(false); };

      const bindEv = (el, ev, fn, cap, list) => {
        if (!el || !isFn(el.addEventListener)) return;
        safe(() => el.addEventListener(ev, fn, cap));
        list.push(() => safe(() => el.removeEventListener?.(ev, fn, cap)));
      };

      function bindHoverTarget(el, enterFn, leaveFn, list) {
        for (const [ev, fn, cap] of [
          ['pointerenter', enterFn], ['mouseenter', enterFn],
          ['pointerleave', leaveFn], ['mouseleave', leaveFn],
          ['pointerdown', onPointerDown, true],
          ['focusin', onFocusIn], ['focusout', onFocusOut],
          ['transitionend', onBoundsTransitionEnd],
        ]) bindEv(el, ev, fn, Boolean(cap), list);
      }

      function unbindClusterListeners() {
        for (const u of clusterUnsubs) safe(u);
        clusterUnsubs = [];
        clusterInside = false;
      }

      function syncTopClusterTarget(nextClusterEl) {
        const resolved = nextClusterEl && nextClusterEl !== stripEl && isLiveNode(nextClusterEl) ? nextClusterEl : null;
        const clusterChanged = resolved !== clusterEl;
        if (clusterChanged) {
          unbindClusterListeners();
          stopBoundsWatch();
          if (corridorHold) stopCorridorWatch();
          clusterEl = resolved;
        }
        if (clusterEl && stripEl && clusterUnsubs.length === 0) {
          bindHoverTarget(clusterEl, onClusterEnter, onClusterLeave, clusterUnsubs);
        }
        if (keyHold && !isFocusInLiveScope()) {
          keyHold = false;
          lastFocusEl = null;
        }
        if (hoverExpanded) {
          startBoundsWatch();
          measureHoverBounds();
          if (!canHold()) scheduleCollapse();
        } else if (clusterChanged) {
          clearCachedBounds();
        }
      }

      function detach() {
        clearHoverExpand(true);
        clrCloseReadyT();
        unbindClusterListeners();
        stripInside = false; clusterInside = false; suppressUntilLeave = false;
        for (const u of stripUnsubs) safe(u);
        for (const u of docUnsubs) safe(u);
        if (winBlurUnsub) { safe(winBlurUnsub); winBlurUnsub = null; }
        stripUnsubs = []; docUnsubs = []; hostEl = null; stripEl = null; clusterEl = null;
      }

      function attach(host, strip) {
        if (!host || !strip) { detach(); return; }
        if (hostEl === host && stripEl === strip && stripUnsubs.length > 0) return;
        detach();
        hostEl = host; stripEl = strip;
        bindHoverTarget(strip, onStripEnter, onStripLeave, stripUnsubs);
        for (const [ev, fn] of [
          ['keydown', onKeyCommon], ['dragstart', () => holdStart(true)],
          ['dragend', dragEnd], ['drop', dragEnd], ['contextmenu', () => holdStart(false)],
        ]) bindEv(strip, ev, fn, false, stripUnsubs);
        if (ctx.doc) {
          bindEv(ctx.doc, 'keydown', onKeyCommon, true, docUnsubs);
          bindEv(ctx.doc, 'pointerdown', onPointerDown, true, docUnsubs);
        }
        if (ctx.win && isFn(ctx.win.addEventListener)) {
          safe(() => ctx.win.addEventListener('blur', onWinBlur));
          winBlurUnsub = () => safe(() => ctx.win.removeEventListener?.('blur', onWinBlur));
        }
      }

      function onBeforeManualToggle() {
        if (hoverExpanded) {
          if (!ctx.isAutoCollapsed()) clearHoverExpand(true);
          return;
        }
        if (!ctx.isEffectiveCollapsed() && isPointerInside()) suppressUntilLeave = true;
      }

      function onAutoExpandSettingChanged(enabledNow) {
        if (!enabledNow) clearHoverExpand(false);
        else if (stripInside && canHover()) scheduleExpand();
      }

      function onActiveTabChanged(tabEl, tabId, isInit, canClose = true) {
        if (!tabEl) {
          clrCloseReadyT(); actEl = null; actId = ''; actCanClose = false; closeReady = false;
          return;
        }
        const normId = String(tabId || '');
        const eligible = Boolean(canClose && !ha(tabEl, ATTR_PINNED));
        const prev = actEl;
        const prevCanClose = actCanClose;
        const changed = Boolean(tabEl !== actEl || (normId && normId !== actId) || eligible !== prevCanClose);
        const clearCloseMarks = () => ctx.runInternalMut(() => {
          for (const el of [prev, tabEl]) {
            if (el && ha(el, ATTR_CLOSE_READY)) { ra(el, ATTR_CLOSE_READY); ctx.deletePrevMark(el, ATTR_CLOSE_READY); }
          }
        });
        if (!eligible) {
          clrCloseReadyT(); actEl = tabEl; actId = normId; actCanClose = false; closeReady = false;
          clearCloseMarks();
          return;
        }
        if (isInit) {
          clrCloseReadyT(); actEl = tabEl; actId = normId; actCanClose = true; closeReady = true;
          return;
        }
        if (!changed) return;
        clrCloseReadyT();
        actEl = tabEl; actId = normId; actCanClose = true; closeReady = false;
        clearCloseMarks();
        closeReadyTimer = ctx.setT(() => {
          closeReadyTimer = null;
          if (
            ctx.isDestroyed() || !ctx.isActive() || actEl !== tabEl || !actCanClose ||
            tabEl.isConnected === false || ha(tabEl, ATTR_PINNED) || !qs(tabEl, '[data-ag-vtabs-close="1"]')
          ) return;
          closeReady = true;
          ctx.runInternalMut(() => { setAttrIfChanged(tabEl, ATTR_CLOSE_READY, '1'); ctx.recordPrevMark(tabEl, ATTR_CLOSE_READY); });
        }, CLOSE_REVEAL_COOLDOWN_MS);
      }

      function syncState() {
        if (!canHover()) clearHoverExpand(true);
        else if (hoverExpanded) refreshExpandedDomAndBounds(true);
      }

      return {
        attach, detach, syncTopClusterTarget, syncState, onBeforeManualToggle, onAutoExpandSettingChanged, onActiveTabChanged,
        computeHoverWidth,
        clearHoverExpand: (fromTd) => clearHoverExpand(Boolean(fromTd)),
        isHoverExpanded: () => hoverExpanded,
        isTabCloseReady: (tab) => Boolean(closeReady && actCanClose && tab && tab === actEl),
        getHoverWidthCss: () => `${computeHoverWidth()}px`,
        destroy: () => { detach(); actEl = null; actId = ''; actCanClose = false; closeReady = false; },
      };
    }

    function computeStackedTopInsetCss(cluster, clusterEl) {
      const count = Number(cluster?.count) || 0;
      const measuredH = readElementBoxHeight(clusterEl);
      const estH = count * 32 + Math.max(0, count - 1) * 4 + 4;
      const bounded = Math.round(clampNum(Math.max(TOP_INSET_STACKED_MIN_PX, estH, measuredH), TOP_INSET_STACKED_MIN_PX, TOP_INSET_STACKED_MAX_PX));
      return `${bounded}px`;
    }

    function syncTopClusterChrome(
      boundStrip, cluster, effectiveCollapsed, hoverExpanded, effW, hasBrowserHole,
      lastTopClusterEl, prevMarked, activeStyleMutSet, recordMark,
      writeCssVarTracked, clearCssVarTracked, markEl, unmarkEl
    ) {
      const el = cluster?.present ? cluster.el : null;
      if (lastTopClusterEl && lastTopClusterEl !== el && !markEl) {
        stripNodeVtabsAttrs(lastTopClusterEl, activeStyleMutSet);
        prevMarked.delete(lastTopClusterEl);
      }
      const mark = markEl || ((node, attr, val = '1') => { setAttrIfChanged(node, attr, val); recordMark(prevMarked, node, attr); });
      const unmark = unmarkEl || ((node, attr) => { if (ha(node, attr)) ra(node, attr); prevMarked.get(node)?.delete(attr); });
      if (cluster?.present && boundStrip) {
        mark(boundStrip, 'data-ag-vtabs-top-inset');
        const insetVal = (cluster.count >= 2 && effectiveCollapsed && !hoverExpanded)
          ? computeStackedTopInsetCss(cluster, el)
          : TOP_INSET_CSS_VALUE;
        writeCssVarTracked(boundStrip, '--ag-vtabs-top-inset', insetVal);
      } else if (boundStrip) {
        unmark(boundStrip, 'data-ag-vtabs-top-inset');
        clearCssVarTracked(boundStrip, '--ag-vtabs-top-inset');
      }
      if (!el) return null;
      mark(el, ATTR_TOP_CLUSTER, '1');
      if (Array.isArray(cluster.rowEls)) {
        for (let i = 0; i < cluster.rowEls.length; i++) mark(cluster.rowEls[i], ATTR_TOP_CLUSTER_ROW, '1');
      }
      if (effectiveCollapsed) mark(el, 'data-ag-vtabs-collapsed'); else unmark(el, 'data-ag-vtabs-collapsed');
      if (hoverExpanded) { mark(el, ATTR_HOVER_EXPANDED); writeCssVarTracked(el, '--ag-vtabs-hover-w', `${effW}px`); }
      else { unmark(el, ATTR_HOVER_EXPANDED); clearCssVarTracked(el, '--ag-vtabs-hover-w'); }
      if (hasBrowserHole) mark(el, 'data-ag-vtabs-hole'); else unmark(el, 'data-ag-vtabs-hole');
      writeCssVarTracked(el, '--ag-vtabs-w', `${effW}px`);
      return el;
    }

    Object.assign(ns, { createCollapsedUxManager, computeStackedTopInsetCss, syncTopClusterChrome });
  }

  if (typeof __vtabsInit === 'function') __vtabsInit(init);
  else if (typeof module === 'object' && module && module.exports) module.exports = init;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
