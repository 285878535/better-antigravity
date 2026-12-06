(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') root.__agPrismModelSync = api;
  if (typeof globalThis === 'object' && globalThis) globalThis.__agPrismModelSync = api;
  if (typeof window === 'object' && window) window.__agPrismModelSync = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var PANE_SEL =
    '[data-tiling-pane],[data-testid="conversation-view"],[data-testid="agent-input-box"],[data-testid="composer"],.surface-composer-card,[data-ag-cs-conv-seat="1"]';
  var PANEL_ITEM_SEL =
    '[data-testid="model-selector-effort-group"],[data-testid="model-selector-item"],[data-testid="orchestrator-option"],.ces-ag-section';
  var SEAT_SEL = '.surface-composer-card,[data-testid="composer"],[data-ag-cs-conv-seat="1"],form';

  function isPanelOpenCandidate(el) {
    if (!el || el.isConnected === false || el.hidden === true) return false;
    if (typeof el.hasAttribute === 'function' && (el.hasAttribute('hidden') || el.hasAttribute('inert'))) return false;
    if (typeof el.getAttribute === 'function') {
      if (el.getAttribute('aria-hidden') === 'true' || el.getAttribute('data-state') === 'closed') return false;
    }
    if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return false;
    if (typeof el.getBoundingClientRect === 'function') {
      try {
        var r = el.getBoundingClientRect();
        if (r && r.width === 0 && r.height === 0 && !String(el.textContent || '').trim()) return false;
      } catch (e) {}
    }
    return true;
  }

  function findOpenPanel(doc, sel) {
    if (!doc) return null;
    var q = sel || '[data-testid="model-selector-panel"]';
    if (typeof doc.querySelectorAll === 'function') {
      var list = doc.querySelectorAll(q), fb = null;
      for (var i = list.length - 1; i >= 0; i -= 1) {
        var p = list[i];
        if (!isPanelOpenCandidate(p)) continue;
        if (!fb) fb = p;
        if (typeof p.querySelector === 'function' && p.querySelector(PANEL_ITEM_SEL)) return p;
      }
      if (fb) return fb;
    }
    var one = typeof doc.querySelector === 'function' ? doc.querySelector(q) : null;
    return isPanelOpenCandidate(one) ? one : null;
  }

  function readScope(el, rdFiber, preCtx) {
    var ctx = preCtx !== undefined ? preCtx : el && typeof rdFiber === 'function' ? rdFiber(el) : null;
    var cid = ctx && ctx.conversationId ? String(ctx.conversationId).trim() : '';
    if (!cid && el && typeof el.closest === 'function') {
      var cidEl = el.closest('[data-cascade-id]');
      if (cidEl && typeof cidEl.getAttribute === 'function') {
        cid = String(cidEl.getAttribute('data-cascade-id') || '').trim();
      }
    }
    var pane = el && typeof el.closest === 'function' ? el.closest(PANE_SEL) : null;
    var setter = (ctx && (ctx.unwrappedSetSelectedModel || ctx.setCurrentModelConfigByLabel)) || null;
    return { ctx: ctx, cid: cid, pane: pane, setter: setter };
  }

  function areLinkedTriggers(tA, tB, cA, cB, rdFiber) {
    if (!tA || !tB) return false;
    if (tA === tB) return true;
    var sA = readScope(tA, rdFiber, cA), sB = readScope(tB, rdFiber, cB);
    if (sA.cid && sB.cid) return sA.cid === sB.cid;
    if (sA.cid || sB.cid) {
      if (sA.setter && sB.setter && sA.setter === sB.setter) return true;
      if (!sB.cid && !sB.pane && sA.pane && sA.pane.contains && sA.pane.contains(tB)) return true;
      if (!sA.cid && !sA.pane && sB.pane && sB.pane.contains && sB.pane.contains(tA)) return true;
      return false;
    }
    if (sA.setter && sB.setter) return sA.setter === sB.setter;
    if (
      sA.ctx &&
      sB.ctx &&
      sA.ctx.setCurrentModelConfigByLabel &&
      sA.ctx.setCurrentModelConfigByLabel === sB.ctx.setCurrentModelConfigByLabel &&
      !sA.ctx.hasConversationSelector &&
      !sB.ctx.hasConversationSelector
    ) {
      return true;
    }
    if (sA.pane && sB.pane) return sA.pane === sB.pane;
    return Boolean(!sA.pane && !sB.pane);
  }

  function resolveActiveTrigger(doc, o) {
    var allM = o.mainTrigs(doc);
    if (allM.length === 1) return allM[0];
    var tr = o.trackedTrigger;
    var trOk = Boolean(tr && tr.isConnected !== false && !o.isSub(tr) && o.isVis(tr));
    if (o.openPanel) {
      if (trOk && o.isExp(tr)) return tr;
      for (var k = 0; k < allM.length; k += 1) {
        if (o.isVis(allM[k]) && o.isExp(allM[k])) return allM[k];
      }
      var pSc = readScope(o.openPanel, o.rdFiber);
      if (trOk && (!pSc.cid || readScope(tr, o.rdFiber).cid === pSc.cid)) return tr;
      var rec = o.lastStateByDoc && o.lastStateByDoc.get(doc);
      var rTr = rec && rec.trigger;
      if (rTr && rTr.isConnected !== false && !o.isSub(rTr) && o.isVis(rTr)) {
        if (!pSc.cid || readScope(rTr, o.rdFiber).cid === pSc.cid) return rTr;
      }
      if (pSc.cid) {
        for (var i = 0; i < allM.length; i += 1) {
          if (o.isVis(allM[i]) && readScope(allM[i], o.rdFiber).cid === pSc.cid) return allM[i];
        }
      }
    }
    if (trOk) return tr;
    if (o.trackedPane && o.trackedPane.isConnected !== false && !o.isSub(o.trackedPane)) {
      var pt = o.findTrInNode(o.trackedPane);
      if (pt && o.isVis(pt)) return pt;
    }
    return o.findFallback(doc);
  }

  function syncTriggerBtnVisual(doc, btn, profile, ctx, hasOverride, h) {
    if (!btn || !profile) return;
    var count = profile.levels.length, idx = profile.currentIndex;
    var isMax = !profile.locked && count > 1 && idx === count - 1 && !h.isOffLevel(profile.currentLabel);
    var sa = function (el, k, v) { if (el && el.getAttribute && el.getAttribute(k) !== v) el.setAttribute(k, v); };
    if (profile.isOrchestrator && profile.orchestratorTunable) sa(btn, 'data-ces-orch-b', profile.isClaude ? 'claude' : 'gemini');
    else if (typeof btn.removeAttribute === 'function') btn.removeAttribute('data-ces-orch-b');
    var outerSpan = !profile.isOrchestrator && typeof btn.querySelector === 'function' ? btn.querySelector('span.min-w-0') : null;
    if (outerSpan) {
      var effortSpan = outerSpan.querySelector("span.opacity-70, [data-ces-part='trigger-effort']");
      var firstNode = outerSpan.firstChild, expBase = '', expEff = '', hasExp = false;
      if (!profile.locked && profile.baseName) {
        expBase = profile.baseName;
        expEff = ' ' + profile.currentLabel;
        hasExp = true;
      } else if (profile.locked) {
        var lp = profile.modelOption && h.parseModelLabel(profile.modelOption.label);
        expBase = lp ? lp.base : (profile.modelOption && profile.modelOption.label) || profile.baseName || '';
        expEff = lp ? ' ' + lp.effortLabel : '';
        hasExp = true;
      }
      if (hasExp) {
        var normFull = (expBase + expEff).replace(/\s+/g, ' ').trim();
        var spanFull = String(outerSpan.textContent || '').replace(/\s+/g, ' ').trim();
        var baseMatch = !expBase || (firstNode && firstNode.nodeType === 3 && String(firstNode.nodeValue || '').trim() === expBase.trim());
        var effMatch = !effortSpan || h.sameEffTxt(effortSpan.textContent, expEff);
        var selMatch = !hasOverride && ctx && ctx.selectedModel && ((baseMatch && effMatch) || spanFull === normFull);
        if (selMatch) {
          if (effortSpan) effortSpan.__cesLastText = expEff;
        } else {
          if (expBase && firstNode && firstNode.nodeType === 3 && firstNode.nodeValue !== expBase) firstNode.nodeValue = expBase;
          if (effortSpan) h.setEffTxt(effortSpan, expEff);
        }
      }
    }
    var trigLbl = profile.locked
      ? profile.modelOption && h.parseModelLabel(profile.modelOption.label)
        ? profile.currentLabel
        : ''
      : profile.currentLabel;
    h.syncTriggerColor(doc, trigLbl, idx, count, isMax, false, Boolean(profile.isClaude), btn);
  }

  function findMatchingModelOpt(opts, targetOpt) {
    if (!Array.isArray(opts) || !targetOpt) return null;
    for (var i = 0; i < opts.length; i += 1) {
      var o = opts[i];
      if (!o) continue;
      if (o === targetOpt) return o;
      if (targetOpt.label && o.label === targetOpt.label) return o;
      if (targetOpt.modelId && o.modelId === targetOpt.modelId && o.value === targetOpt.value) return o;
    }
    return null;
  }

  function commitPeerOpt(doc, c, o, tr) {
    if (!c || !o || typeof c.unwrappedSetSelectedModel !== 'function') return;
    try {
      var sc = tr && tr.closest ? tr.closest('[data-testid="agent-input-box"],[data-testid="conversation-view"]') : null;
      var ed = sc && sc.querySelector ? sc.querySelector('[contenteditable="true"]') : null;
      var pf = doc && doc.activeElement;
      var bf = function () { try { if (ed && ed.blur) ed.blur(); } catch (e) {} };
      if (ed && ed.addEventListener) ed.addEventListener('focus', bf, true);
      try {
        c.unwrappedSetSelectedModel(o);
        c.selectedModel = o;
        if (ed && doc && doc.activeElement === ed) {
          try { if (ed.blur) ed.blur(); } catch (e2) {}
          if (pf && pf !== ed && pf.focus) try { pf.focus(); } catch (e3) {}
        }
      } finally {
        if (ed && ed.removeEventListener) ed.removeEventListener('focus', bf, true);
      }
    } catch (e4) {}
  }

  function syncAllVisibleTriggers(doc, primaryBtn, primaryCtx, primaryProfile, h) {
    if (primaryBtn && primaryProfile) {
      syncTriggerBtnVisual(doc, primaryBtn, primaryProfile, primaryCtx, h.hasOverride, h);
    }
    if (!doc) return;
    var all = h.mainTrigs(doc);
    for (var i = 0; i < all.length; i += 1) {
      var b = all[i];
      if (!b || b === primaryBtn || b.isConnected === false || !h.isVis(b)) continue;
      var bCtx = h.rdFiber(b);
      var linked = Boolean(primaryBtn && areLinkedTriggers(primaryBtn, b, primaryCtx, bCtx, h.rdFiber));
      if (linked && primaryProfile) {
        if (h.propagateOpt && bCtx) {
          var sameSetter =
            primaryCtx &&
            bCtx.unwrappedSetSelectedModel &&
            primaryCtx.unwrappedSetSelectedModel === bCtx.unwrappedSetSelectedModel;
          if (!sameSetter && (!bCtx.selectedModel || bCtx.selectedModel.label !== h.propagateOpt.label)) {
            var matched = findMatchingModelOpt(bCtx.modelOptions, h.propagateOpt);
            if (matched) commitPeerOpt(doc, bCtx, matched, b);
          }
        }
        syncTriggerBtnVisual(doc, b, primaryProfile, bCtx || primaryCtx, Boolean(h.hasOverride || h.propagateOpt), h);
      } else if (bCtx) {
        var bProf = h.resolveProfile(bCtx, bCtx.selectedModel, h.curEffMap());
        if (bProf) syncTriggerBtnVisual(doc, b, bProf, bCtx, false, h);
      }
    }
  }

  function observeMultiSeats(doc, observer, oCfg, sR, oS, mainTrigs) {
    if (!doc || !observer || !oS) return;
    oS.forEach(function (n) {
      if (!n || n.isConnected === false) oS.delete(n);
    });
    var add = function (node) {
      if (!node || node === doc.body || node === doc.documentElement || node.isConnected === false) return;
      if (sR && (node === sR || (typeof sR.contains === 'function' && sR.contains(node)))) return;
      if (oS.has(node)) return;
      oS.add(node);
      try { observer.observe(node, oCfg); } catch (e) {}
    };
    if (typeof doc.querySelectorAll === 'function') {
      var seats = doc.querySelectorAll(SEAT_SEL);
      for (var i = 0; i < seats.length; i += 1) add(seats[i]);
    }
    var trigs = typeof mainTrigs === 'function' ? mainTrigs(doc) : [];
    for (var j = 0; j < trigs.length; j += 1) {
      var tr = trigs[j];
      var trSeat = tr && typeof tr.closest === 'function' ? tr.closest(SEAT_SEL) : null;
      add(trSeat || tr);
    }
  }

  var _dismissedSubStamp = typeof WeakMap === 'function' ? new WeakMap() : null;
  function getAttrVal(el, key) { return el && typeof el.getAttribute === 'function' ? el.getAttribute(key) : null; }
  function clearInertNode(node) { if (node && typeof node.removeAttribute === 'function' && (!node.hasAttribute || node.hasAttribute('data-base-ui-inert'))) try { node.removeAttribute('data-base-ui-inert'); } catch (e) {} }

  function findPanelShell(doc, panel) {
    if (!panel) return null;
    var parent = panel.parentElement || panel.parentNode;
    if (parent && parent !== doc && parent !== doc.body && parent !== doc.documentElement) {
      if ((parent.classList && parent.classList.contains && parent.classList.contains('agy-overlay')) || getAttrVal(parent, 'role') === 'menu' || getAttrVal(parent, 'data-ag-cs-model-overlay') === '1') return parent;
    }
    var closest = typeof panel.closest === 'function' ? panel.closest('.agy-overlay, [role="menu"]') : null;
    return closest && closest !== panel && closest !== doc.body && closest !== doc.documentElement ? closest : null;
  }

  function hasVisibleNestedSubmenu(doc, panel, activeShell, opts) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return false;
    var hp = (opts && opts.attrHp) || 'data-ces-hide-panel', l3 = (opts && opts.attrL3) || 'data-ag-cs-orch-l3';
    var isVis = opts && typeof opts.isVis === 'function' ? opts.isVis : isPanelOpenCandidate;
    var menus = doc.querySelectorAll('[role="menu"]');
    for (var i = 0; i < menus.length; i += 1) {
      var menu = menus[i];
      if (!menu || menu === panel || menu === activeShell || menu.contains?.(panel)) continue;
      if (getAttrVal(menu, hp) === '1' || getAttrVal(menu, l3) === '1' || menu.closest?.('[' + hp + '="1"],[' + l3 + '="1"]')) continue;
      if (isVis(menu)) return true;
    }
    return false;
  }

  function releasePanelInertLock(doc, panel, activeShell, activeSection, opts) {
    if (!panel) return;
    if (hasVisibleNestedSubmenu(doc, panel, activeShell, opts)) { clearInertNode(activeSection); return; }
    var shell = activeShell || findPanelShell(doc, panel);
    if (shell && shell.style && shell.style.pointerEvents === 'none') try { shell.style.pointerEvents = ''; } catch (e) {}
    if (panel.style && panel.style.pointerEvents === 'none') try { panel.style.pointerEvents = ''; } catch (e) {}
    clearInertNode(shell);
    clearInertNode(panel);
    for (var node of (panel.querySelectorAll ? panel.querySelectorAll('[data-base-ui-inert]') : [])) clearInertNode(node);
  }

  function dismissNestedSubmenu(win, subMenuEl, activePanel, activeShell) {
    if (!subMenuEl || subMenuEl.isConnected === false || subMenuEl === activePanel || subMenuEl === activeShell || subMenuEl.contains?.(activePanel) || getAttrVal(subMenuEl, 'role') !== 'menu') return false;
    if (_dismissedSubStamp) {
      var nowAt = Date.now();
      if (nowAt - (_dismissedSubStamp.get(subMenuEl) || 0) < 80) return false;
      _dismissedSubStamp.set(subMenuEl, nowAt);
    }
    var fiberKey = Object.keys(subMenuEl).find(function (k) { return k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactInternalInstance$') === 0; });
    for (var fiber = fiberKey ? subMenuEl[fiberKey] : null, depth = 0; fiber && depth < 18; depth += 1, fiber = fiber.return) {
      var props = fiber.memoizedProps;
      if (props && (props.modelOptions || typeof props.setIsOpen === 'function')) break;
      var store = props && ((props.value && props.value.store) || props.store);
      if (store && typeof store.setOpen === 'function') {
        try {
          var Ev = (win && win.Event) || (typeof Event === 'function' ? Event : null);
          store.setOpen(false, { reason: 'none', event: Ev ? new Ev('none') : {}, cancel: function () {}, allowPropagation: function () {}, isCanceled: false, isPropagationAllowed: false });
          return true;
        } catch (e) {}
        break;
      }
    }
    return false;
  }

  function dismissOpenUsageMenu(panel, doc, win, usageTriggerEl, activePanel, activeShell, findUsgFn, onRelease, queueMicroFn, setSyntheticFn) {
    if (!panel) return;
    var trig = getAttrVal(usageTriggerEl, 'aria-expanded') === 'true' ? usageTriggerEl : null;
    if (!trig && panel.querySelectorAll && typeof findUsgFn === 'function') {
      for (var cand of panel.querySelectorAll('[aria-haspopup="menu"][aria-expanded="true"]')) {
        if (findUsgFn(cand)) { trig = cand; break; }
      }
    }
    if (!trig) return;
    var ctrlId = getAttrVal(trig, 'aria-controls') || getAttrVal(trig.querySelector?.('[aria-controls]'), 'aria-controls');
    var subMenu = ctrlId && doc && doc.getElementById ? doc.getElementById(ctrlId) : null;
    if (subMenu && dismissNestedSubmenu(win, subMenu, activePanel, activeShell)) {
      if (typeof queueMicroFn === 'function' && typeof onRelease === 'function') queueMicroFn(onRelease);
      return;
    }
    try {
      var PE = (win && win.PointerEvent) || (typeof PointerEvent !== 'undefined' ? PointerEvent : null);
      var ME = (win && win.MouseEvent) || (typeof MouseEvent !== 'undefined' ? MouseEvent : null);
      if (typeof setSyntheticFn === 'function') setSyntheticFn(true);
      if (typeof PE === 'function') trig.dispatchEvent(new PE('pointerleave', { bubbles: false, cancelable: true }));
      if (typeof ME === 'function') trig.dispatchEvent(new ME('mouseleave', { bubbles: false, cancelable: true }));
    } catch (e) {} finally { if (typeof setSyntheticFn === 'function') setSyntheticFn(false); }
  }

  return {
    isPanelOpenCandidate: isPanelOpenCandidate,
    findOpenPanel: findOpenPanel,
    readScope: readScope,
    areLinkedTriggers: areLinkedTriggers,
    resolveActiveTrigger: resolveActiveTrigger,
    syncTriggerBtnVisual: syncTriggerBtnVisual,
    syncAllVisibleTriggers: syncAllVisibleTriggers,
    observeMultiSeats: observeMultiSeats,
    findPanelShell: findPanelShell,
    hasVisibleNestedSubmenu: hasVisibleNestedSubmenu,
    releasePanelInertLock: releasePanelInertLock,
    dismissNestedSubmenu: dismissNestedSubmenu,
    dismissOpenUsageMenu: dismissOpenUsageMenu,
  };
});
