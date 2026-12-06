// Obsidian Prism - Right Side Panel Vertical Tabs Tab Anatomy, Actions, Pins & Owned Icons (vtabs-dom-actions.js)
// @host-compat: 选择器统一收口至 src/compat/host-selectors.cjs (HOST_INTERACTION_SELECTORS)
(function (G) {
  'use strict';

  function init(ns) {
    const {
      HOST_SEL, ATTR_ACTION, ATTR_PINNED, ATTR_CLOSE_WRAP, ATTR_CLOSE_READY, ATTR_TOP_CLUSTER, SVG_NS,
      CLOSE_HINT_RE, UNPIN_HINT_RE, PIN_HINT_RE, NON_CLOSE_BTN_RE, CLOSE_GLYPH_RE, LABEL_HINT_RE, META_HINT_RE,
      CAT_BTW_RE, CAT_BTW_ICON_RE, CAT_BROWSER_RE, CAT_BROWSER_ICON_RE, CAT_DIFF_RE,
      CAT_DIFF_ICON_RE, CAT_TERM_RE, CAT_TERM_ICON_RE, CAT_DOC_RE, CAT_DOC_ICON_RE,
      CAT_PLUGIN_RE, CAT_PLUGIN_ICON_RE,
      isFn, ga, ha, sa, ra, qs, qa, tagU, isEl, clsOf, markOwned, removeEl,
      isExcluded, isOrContainsAny, getBtnHint, isOwnNode, getTabId,
    } = ns;
    const hostSel = HOST_SEL || {};
    const tabTriggerSel = hostSel.sidePanelTabTrigger;

    const PIN_CLASS_RE = /\b(?:pinned|sticky|sticky-normal|sticky-compact|sticky-shrink|is-pinned)\b/i;

    function extractTextExcluding(node, skip) {
      if (!node || isExcluded(node, skip) || isOwnNode(node)) return '';
      if (node.nodeType === 3) return String(node.nodeValue ?? node.data ?? '');
      if (!isEl(node)) return '';
      const tag = tagU(node);
      if (tag === 'SVG' || tag === 'STYLE' || tag === 'SCRIPT') return '';
      const cn = node.childNodes;
      if (cn && cn.length > 0) {
        let out = '';
        for (let i = 0; i < cn.length; i++) {
          const child = cn[i];
          if (!child || isExcluded(child, skip) || isOwnNode(child)) continue;
          const part = extractTextExcluding(child, skip);
          if (!part) continue;
          if (child.nodeType === 3) out += part;
          else { if (out && !/\s$/.test(out) && !/^\s/.test(part)) out += ' '; out += part; }
        }
        return out.replace(/\s+/g, ' ').trim();
      }
      return String(node.textContent || '').replace(/\s+/g, ' ').trim();
    }

    function detectCloseButton(tab) {
      const btns = qa(tab, 'button, [role="button"]').filter((b) => b !== tab && !isOwnNode(b) && ga(b, 'role') !== 'tab');
      if (!btns.length) return null;
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        const hint = getBtnHint(b);
        if (CLOSE_HINT_RE.test(hint)) return b;
        const txt = String(b.textContent || '').trim();
        if (txt && CLOSE_GLYPH_RE.test(txt)) return b;
      }
      const last = btns[btns.length - 1];
      const lastHint = getBtnHint(last);
      if (NON_CLOSE_BTN_RE.test(lastHint) || PIN_HINT_RE.test(lastHint) || UNPIN_HINT_RE.test(lastHint) || ha(last, 'data-tab-id') || qs(last, tabTriggerSel)) return null;
      const lastText = extractTextExcluding(last, null);
      if (lastText.length > 1 && !CLOSE_GLYPH_RE.test(lastText)) return null;
      const wrapsLabel = qa(last, 'span, div, p, label').some((el) => {
        const t = extractTextExcluding(el, null);
        return t.length > 1 && !CLOSE_GLYPH_RE.test(t);
      });
      if (wrapsLabel || extractTextExcluding(tab, last).length === 0) return null;
      return last;
    }

    function detectTabAuxActions(tab, closeBtn) {
      const auxBtns = [];
      const actionSet = new Set();
      const btns = qa(tab, 'button, [role="button"]');
      const hasTrigger = ga(tab, 'role') === 'tab' || ha(tab, 'data-tab-id') || Boolean(qs(tab, tabTriggerSel));

      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        if (!b || b === tab || b === closeBtn || isOwnNode(b)) continue;
        if (ga(b, 'role') === 'tab' || ha(b, 'data-tab-id') || qs(b, tabTriggerSel)) continue;
        const hint = getBtnHint(b);
        let isAux = UNPIN_HINT_RE.test(hint) || PIN_HINT_RE.test(hint) || NON_CLOSE_BTN_RE.test(hint);
        if (!isAux && hasTrigger) {
          const bTxt = extractTextExcluding(b, null);
          const wrapsLabel = qa(b, 'span, div, p, label').some((el) => extractTextExcluding(el, null).length > 1);
          if (!wrapsLabel && !CLOSE_GLYPH_RE.test(bTxt) && bTxt.length <= 1 && (qs(b, 'svg, img') || bTxt.length === 1) && extractTextExcluding(tab, b).length > 0) {
            isAux = true;
          }
        }
        if (isAux) { auxBtns.push(b); actionSet.add(b); }
      }

      const combined = closeBtn ? [closeBtn, ...auxBtns] : auxBtns;
      for (let i = 0; i < combined.length; i++) {
        let cur = combined[i]?.parentElement;
        while (cur && cur !== tab) {
          if (isOwnNode(cur) || ga(cur, 'role') === 'tab' || ha(cur, 'data-tab-id') || qs(cur, tabTriggerSel)) break;
          if (extractTextExcluding(cur, combined) !== '') break;
          const icons = qa(cur, 'svg, img');
          let outerIcon = false;
          for (let k = 0; k < icons.length; k++) {
            if (!isOwnNode(icons[k]) && !isExcluded(icons[k], combined)) { outerIcon = true; break; }
          }
          if (outerIcon) break;
          actionSet.add(cur);
          cur = cur.parentElement;
        }
      }
      return { auxBtns, actionNodes: Array.from(actionSet) };
    }

    function detectCloseWrapNodes(tab, closeBtn, pinned) {
      if (pinned || !tab || !closeBtn) return [];
      const wraps = [];
      let cur = closeBtn.parentElement;
      while (cur && cur !== tab) {
        if (isOwnNode(cur) || ga(cur, 'role') === 'tab' || ha(cur, 'data-tab-id') || qs(cur, tabTriggerSel)) break;
        wraps.push(cur);
        cur = cur.parentElement;
      }
      return wraps;
    }

    function hasPinTrueAttr(el) {
      if (!el) return false;
      return (
        ga(el, 'data-pinned') === 'true' || ga(el, 'data-pinned') === '1' ||
        ga(el, 'data-is-pinned') === 'true' || ga(el, 'data-is-pinned') === '1' ||
        ga(el, 'data-sticky') === 'true' || ga(el, 'data-sticky') === '1' ||
        PIN_CLASS_RE.test(clsOf(el))
      );
    }

    function detectTabPinned(tab, matchedRedux, closeBtn, auxBtns) {
      if (matchedRedux && typeof matchedRedux === 'object' && (matchedRedux.pinned === true || matchedRedux.isPinned === true || matchedRedux.sticky === true)) {
        return true;
      }
      if (hasPinTrueAttr(tab)) return true;
      const triggers = qa(tab, tabTriggerSel);
      for (let i = 0; i < triggers.length; i++) {
        if (!isOwnNode(triggers[i]) && (hasPinTrueAttr(triggers[i]) || ga(triggers[i], 'aria-pressed') === 'true')) return true;
      }
      if (qs(tab, '.codicon-pinned, [data-pinned="true"], [data-is-pinned="true"]')) return true;
      if (Array.isArray(auxBtns)) {
        for (let i = 0; i < auxBtns.length; i++) {
          const b = auxBtns[i];
          const hint = getBtnHint(b);
          if (UNPIN_HINT_RE.test(hint) || /\bcodicon-pinned\b/i.test(hint)) return true;
          if (!PIN_HINT_RE.test(hint)) continue;
          if (ga(b, 'aria-pressed') === 'true' || ga(b, 'data-pinned') === 'true' || ga(b, 'data-state') === 'on' || ga(b, 'data-state') === 'active' || ga(b, 'data-active') === 'true') return true;
          if (ga(b, 'aria-pressed') === 'false' || ga(b, 'data-pinned') === 'false' || ga(b, 'data-state') === 'off' || ga(b, 'data-active') === 'false') continue;
          if (!closeBtn && !b.closest?.(hostSel.auxTabHoverActions)) return true;
        }
      }
      return false;
    }

    function hasNonCloseIcon(tab, skip) {
      const icons = qa(tab, 'svg, img');
      for (let i = 0; i < icons.length; i++) {
        const ic = icons[i];
        if (isOwnNode(ic) || isExcluded(ic, skip)) continue;
        return true;
      }
      return false;
    }

    function findTabIconTarget(tab, skip) {
      const wrapped = qs(tab, '[data-ag-vtabs-icon="1"]');
      if (wrapped && !isOwnNode(wrapped)) return wrapped;
      const icons = qa(tab, 'svg, img');
      for (let i = 0; i < icons.length; i++) {
        const ic = icons[i];
        if (isOwnNode(ic) || isExcluded(ic, skip)) continue;
        return ic;
      }
      return null;
    }

    function containsIconOrButton(el, skip) {
      if (!isEl(el)) return false;
      const tag = tagU(el);
      if (tag === 'SVG' || tag === 'IMG' || tag === 'BUTTON' || ga(el, 'role') === 'button' || ga(el, 'role') === 'tab') return true;
      if (isOrContainsAny(el, skip)) return true;
      return Boolean(qs(el, 'svg, img, button, [role="button"], [role="tab"]'));
    }

    function isPureIconWrapper(el, skip) {
      if (!isEl(el) || isOwnNode(el) || isExcluded(el, skip)) return false;
      if (isOrContainsAny(el, skip)) return false;
      const tag = tagU(el);
      const role = ga(el, 'role');
      if (tag === 'SVG' || tag === 'IMG' || tag === 'BUTTON' || role === 'button' || role === 'tab') return false;
      if (qs(el, 'button, [role="button"], [role="tab"]') || !qs(el, 'svg, img')) return false;
      return extractTextExcluding(el, skip) === '';
    }

    function inspectTabElements(tab, skip) {
      const labelCandidates = [];
      const iconWrappers = [];
      const walk = (parent, depth) => {
        const kids = parent?.children || [];
        for (let i = 0; i < kids.length; i++) {
          const ch = kids[i];
          if (!isEl(ch) || isOwnNode(ch) || isExcluded(ch, skip)) continue;
          const tag = tagU(ch);
          if (tag === 'SVG' || tag === 'IMG') continue;
          if (isPureIconWrapper(ch, skip)) { iconWrappers.push(ch); continue; }
          const role = ga(ch, 'role');
          if (tag === 'BUTTON' || role === 'button') {
            if (role === 'tab' || ha(ch, 'data-tab-id')) { if (depth < 6) walk(ch, depth + 1); continue; }
            const btnTxt = extractTextExcluding(ch, skip);
            if (btnTxt && !CLOSE_GLYPH_RE.test(btnTxt)) {
              if (ch.children?.length > 0 && depth < 6) walk(ch, depth + 1);
              else if (!qs(ch, 'svg, img') && btnTxt.length > 1) labelCandidates.push({ el: ch, score: btnTxt.length * 10 - depth });
            }
            continue;
          }
          if (containsIconOrButton(ch, skip)) { if (depth < 6) walk(ch, depth + 1); continue; }
          const txt = extractTextExcluding(ch, skip);
          if (!txt) continue;
          const hint = `${clsOf(ch)} ${ga(ch, 'data-testid') || ''}`;
          const score = txt.length * 10 + (LABEL_HINT_RE.test(hint) ? 50 : 0) - (META_HINT_RE.test(hint) ? 80 : 0) - (ga(ch, 'aria-hidden') === 'true' ? 500 : 0) - depth;
          labelCandidates.push({ el: ch, score });
        }
      };
      walk(tab, 0);
      let labelEl = null;
      let bestScore = -Infinity;
      for (let i = 0; i < labelCandidates.length; i++) {
        if (labelCandidates[i].score > bestScore) { bestScore = labelCandidates[i].score; labelEl = labelCandidates[i].el; }
      }
      const metaEls = [];
      for (let i = 0; i < labelCandidates.length; i++) if (labelCandidates[i].el !== labelEl) metaEls.push(labelCandidates[i].el);
      return { labelEl, metaEls, iconWrappers };
    }

    function collectIconHints(tab, skip) {
      const hints = [];
      const nodes = qa(tab, 'svg, img, [data-host-icon], [data-icon], [data-ag-vtabs-icon="1"]');
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (isOwnNode(n) || isExcluded(n, skip)) continue;
        for (const v of [ga(n, 'data-host-icon'), ga(n, 'data-icon'), ga(n, 'aria-label'), clsOf(n)]) {
          if (v) hints.push(v);
        }
      }
      return hints.join(' ');
    }

    function classifyFromDom(tab, skip, visibleText, tabId) {
      const effTabId = tabId || getTabId(tab, skip);
      const combined = `${ga(tab, 'data-testid') || ''} ${ga(tab, 'aria-label') || ''} ${effTabId} ${ga(tab, 'id') || ''} ${visibleText || ''}`.trim();
      const iconHints = collectIconHints(tab, skip);
      if (CAT_BTW_RE.test(combined) || CAT_BTW_ICON_RE.test(iconHints)) return 'btw';
      if (CAT_BROWSER_RE.test(combined) || CAT_BROWSER_ICON_RE.test(iconHints)) return 'browser';
      if (CAT_DIFF_RE.test(combined) || CAT_DIFF_ICON_RE.test(iconHints)) return 'diff';
      if (CAT_TERM_RE.test(combined) || CAT_TERM_ICON_RE.test(iconHints)) return 'term';
      if (CAT_DOC_RE.test(combined) || CAT_DOC_ICON_RE.test(iconHints)) return 'doc';
      if (CAT_PLUGIN_RE.test(combined) || CAT_PLUGIN_ICON_RE.test(iconHints)) return 'plugin';
      return 'other';
    }

    function upsertOrdChip(doc, tab, ord) {
      const existing = qa(tab, '.ag-cs-vtabs-ord');
      let chip = existing[0] || null;
      for (let i = 1; i < existing.length; i++) removeEl(existing[i]);
      const txt = `#${ord}`;
      if (!chip) {
        chip = markOwned(doc.createElement('span'), false);
        chip.className = 'ag-cs-vtabs-ord';
        sa(chip, 'aria-hidden', 'true');
        chip.textContent = txt;
        tab.appendChild(chip);
      } else {
        markOwned(chip, false);
        if (chip.textContent !== txt) chip.textContent = txt;
        const kids = tab.children || [];
        if (kids[kids.length - 1] !== chip) tab.appendChild(chip);
      }
    }

    function removeOrdChips(tab) {
      qa(tab, '.ag-cs-vtabs-ord').forEach(removeEl);
    }

    function buildToggleIcon(doc, collapsed) {
      if (!doc || !isFn(doc.createElementNS)) {
        const sp = doc.createElement('span');
        sa(sp, 'aria-hidden', 'true');
        return { svg: sp, arrow: null };
      }
      const mkSvg = (tag, attrs) => {
        const n = doc.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) sa(n, k, v);
        return n;
      };
      const svg = mkSvg('svg', {
        width: '14', height: '14', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
      });
      svg.appendChild(mkSvg('rect', { x: '2', y: '2.5', width: '12', height: '11', rx: '2' }));
      svg.appendChild(mkSvg('line', { x1: '10', y1: '2.5', x2: '10', y2: '13.5' }));
      const arrow = mkSvg('polyline', { points: collapsed ? '7.2 6.2 5.2 8 7.2 9.8' : '5.2 6.2 7.2 8 5.2 9.8' });
      svg.appendChild(arrow);
      return { svg, arrow };
    }

    function buildHoverExpandIcon(doc) {
      if (!doc || !isFn(doc.createElementNS)) {
        const sp = doc.createElement('span');
        sa(sp, 'aria-hidden', 'true');
        return sp;
      }
      const mkSvg = (tag, attrs) => {
        const n = doc.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) sa(n, k, v);
        return n;
      };
      const svg = mkSvg('svg', {
        width: '14', height: '14', viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
      });
      svg.appendChild(mkSvg('rect', { x: '2', y: '2.5', width: '12', height: '11', rx: '2' }));
      svg.appendChild(mkSvg('line', { x1: '10.5', y1: '2.5', x2: '10.5', y2: '13.5' }));
      svg.appendChild(mkSvg('polyline', { points: '6.5 6 4.5 8 6.5 10' }));
      svg.appendChild(mkSvg('line', { x1: '4.8', y1: '8', x2: '8.5', y2: '8' }));
      return svg;
    }

    function syncRenderedTabMarks(
      doc, body, agentMgr, hostSubs, motionMgr, collapsedUxMgr,
      tabInfos, catTotals, reduxState, motionTier, blurFrozen, runningBtwSqIds,
      currentRunKeys, currentTabEls, stamp, nextMarked, prevMarked, titleStamped,
      activeTitleMutSet, clearCssVarTracked, touchedNodes
    ) {
      const nextTitleNodes = new Set();
      const catSeen = Object.create(null);
      for (let i = 0; i < tabInfos.length; i++) {
        const info = tabInfos[i];
        const { tab, closeBtn, actionNodes, skipNodes, visibleText, cat, sqCascadeId, active, pinned, closeWraps } = info;
        stamp(tab, 'data-ag-vtabs-tab');
        if (active) {
          stamp(tab, 'data-ag-vtabs-active');
          if (!pinned && closeBtn && collapsedUxMgr.isTabCloseReady(tab)) stamp(tab, ATTR_CLOSE_READY);
        }
        if (pinned) stamp(tab, ATTR_PINNED);
        if (closeBtn) stamp(closeBtn, 'data-ag-vtabs-close');
        for (let j = 0; j < actionNodes.length; j++) stamp(actionNodes[j], ATTR_ACTION);
        for (let j = 0; j < closeWraps.length; j++) stamp(closeWraps[j], ATTR_CLOSE_WRAP);
        if (!hasNonCloseIcon(tab, skipNodes)) stamp(tab, 'data-ag-vtabs-no-icon');

        const { labelEl, metaEls, iconWrappers } = inspectTabElements(tab, skipNodes);
        if (labelEl) stamp(labelEl, 'data-ag-vtabs-label');
        for (let j = 0; j < metaEls.length; j++) stamp(metaEls[j], 'data-ag-vtabs-meta');
        for (let j = 0; j < iconWrappers.length; j++) stamp(iconWrappers[j], 'data-ag-vtabs-icon');

        const ord = (catSeen[cat] || 0) + 1;
        catSeen[cat] = ord;
        stamp(tab, 'data-ag-vtabs-cat', cat);
        stamp(tab, 'data-ag-vtabs-tone', String((ord - 1) % 4));
        if (catTotals[cat] >= 2) { stamp(tab, 'data-ag-vtabs-ord', String(ord)); upsertOrdChip(doc, tab, ord); }
        else removeOrdChips(tab);

        const curTitle = ga(tab, 'title');
        const prismOwnedTitle = ga(tab, 'data-ag-vtabs-title') === '1';
        if (prismOwnedTitle || curTitle === null || curTitle === '') {
          if (visibleText) {
            if (curTitle !== visibleText) { sa(tab, 'title', visibleText); activeTitleMutSet?.add(tab); }
            stamp(tab, 'data-ag-vtabs-title');
            titleStamped.add(tab);
            nextTitleNodes.add(tab);
          } else if (prismOwnedTitle) {
            ra(tab, 'title'); activeTitleMutSet?.add(tab); ra(tab, 'data-ag-vtabs-title'); titleStamped.delete(tab);
          }
        }

        motionMgr.processTabBtwState(info, { reduxState, body, agentMgr, subProv: hostSubs.getBtwSubProvider(sqCascadeId), motionTier, blurFrozen, runningBtwSqIds });
        if (motionMgr.isTabCaustic(tab)) stamp(tab, 'data-ag-vtabs-caustic');
        if (motionMgr.isTabReady(tab) && !active) stamp(tab, 'data-ag-vtabs-ready');
      }

      motionMgr.pruneStaleTabState(currentRunKeys, currentTabEls);

      for (const [el, oldAttrs] of prevMarked.entries()) {
        const curAttrs = nextMarked.get(el);
        for (const attr of oldAttrs) {
          if (!curAttrs || !curAttrs.has(attr)) {
            if (attr === 'data-ag-vtabs-title' && ga(el, 'data-ag-vtabs-title') === '1') {
              ra(el, 'title'); activeTitleMutSet?.add(el); ra(el, 'data-ag-vtabs-title'); titleStamped.delete(el);
            } else if (ha(el, attr)) ra(el, attr);
          }
        }
        if (!curAttrs) {
          removeOrdChips(el);
          if (oldAttrs.has('data-ag-vtabs-host') || oldAttrs.has('data-ag-vtabs-strip') || oldAttrs.has('data-ag-vtabs-top-inset') || oldAttrs.has(ATTR_TOP_CLUSTER)) {
            clearCssVarTracked(el, '--ag-vtabs-w');
            clearCssVarTracked(el, '--ag-vtabs-top-inset');
            clearCssVarTracked(el, '--ag-vtabs-hover-w');
          }
          touchedNodes.delete(el);
        }
      }
      for (const el of Array.from(titleStamped)) {
        if (!nextTitleNodes.has(el)) {
          if (ga(el, 'data-ag-vtabs-title') === '1') { ra(el, 'title'); activeTitleMutSet?.add(el); ra(el, 'data-ag-vtabs-title'); }
          titleStamped.delete(el);
        }
      }
    }

    Object.assign(ns, {
      extractTextExcluding, detectCloseButton, detectTabAuxActions, detectCloseWrapNodes,
      hasPinTrueAttr, detectTabPinned, hasNonCloseIcon, findTabIconTarget, containsIconOrButton,
      isPureIconWrapper, inspectTabElements, collectIconHints, classifyFromDom,
      upsertOrdChip, removeOrdChips, buildToggleIcon, buildHoverExpandIcon, syncRenderedTabMarks,
    });
  }

  if (typeof __vtabsInit === 'function') __vtabsInit(init);
  else if (typeof module === 'object' && module && module.exports) module.exports = init;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
