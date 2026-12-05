// Ch26 Antigravity Host Performance Accelerator (runtime-only, off = 0 B)
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismHostPerfFactory = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismHostPerfFactory = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const STYLE_ID = 'ag-prism-host-perf-css';
  const ATTR_HOST_PERF = 'data-ag-cs-host-perf';
  const ATTR_OFFSCREEN = 'data-ag-hp-offscreen';
  const ATTR_HIST = 'data-ag-hp-hist';
  const ATTR_STREAMING = 'data-ag-hp-streaming';
  const ATTR_STREAM_ACTIVE = 'data-ag-cs-stream-active';

  const ANIM_SELECTOR = [
    '.shimmer-text-mask',
    '.shimmer-text-track',
    '.shimmer-text-content',
    '.skeleton-shimmer',
    '.animate-spin',
    '.animate-pulse',
    '.animate-bounce',
    '[data-agent-state-dot]',
  ].join(',');

  const EXEMPT_ATTR_ONE = [
    'data-ag-cs-row-running',
    'data-ag-sub-running',
    'data-ag-overview-running',
    'data-ag-sp-running',
    'data-ag-cs-streaming-turn',
    'data-ag-hp-active-turn',
  ];

  // Safe containment & animation pause CSS (0 contain:paint, 0 contain:strict, 0 content-visibility:auto)
  const HOST_PERF_CSS = [
    'html[data-ag-cs-host-perf="1"] :is([data-testid="conversation-row-sidebar"],[data-testid="conversation-row-history"]){contain:layout style}',
    'html[data-ag-cs-host-perf="1"] [data-ag-hp-offscreen="1"]{animation-play-state:paused!important}',
    'html[data-ag-cs-host-perf="1"][data-ag-hp-streaming="1"] [data-testid="conversation-view"] [data-ag-hp-hist="1"]{pointer-events:auto}',
  ].join('\n');

  const isFn = (v) => typeof v === 'function';
  const isEnabledCfg = (cfg) => !cfg || (cfg.hostPerf !== 'off' && cfg.hostPerf !== false);
  const ga = (n, k) => (n && isFn(n.getAttribute) ? n.getAttribute(k) : null);
  const sa = (n, k, v) => { if (n && isFn(n.setAttribute)) try { n.setAttribute(k, v); } catch {} };
  const ra = (n, k) => { if (n && isFn(n.removeAttribute)) try { n.removeAttribute(k); } catch {} };
  const qsa = (n, s) => { try { const l = n && isFn(n.querySelectorAll) ? n.querySelectorAll(s) : null; return l ? Array.from(l) : []; } catch { return []; } };
  const qs = (n, s) => { try { return n && isFn(n.querySelector) ? n.querySelector(s) : null; } catch { return null; } };
  const getClassStr = (el) => {
    if (!el) return '';
    if (typeof el.className === 'string') return el.className;
    return String(ga(el, 'class') || '');
  };
  const hasClassToken = (el, cls) => {
    if (el?.classList && isFn(el.classList.contains)) return el.classList.contains(cls);
    const s = getClassStr(el);
    return Boolean(s) && s.split(/\s+/).includes(cls);
  };
  const isChildOfActiveTurns = (turnNode, convView) => {
    if (!turnNode || !convView || turnNode.parentElement !== convView) return false;
    const ch = Array.from(convView.children || []).filter((n) => !n.nodeType || n.nodeType === 1);
    const idx = ch.indexOf(turnNode);
    return idx >= 0 && idx >= Math.max(0, ch.length - 2);
  };

  function isElementExempt(el, doc) {
    if (!el) return true;
    const root = doc?.documentElement || null;
    const streamActive = ga(root, ATTR_STREAM_ACTIVE) === '1';
    const convView = qs(doc, '[data-testid="conversation-view"]');
    let cur = el;
    let steps = 0;
    while (cur && steps < 64) {
      steps += 1;
      for (let i = 0; i < EXEMPT_ATTR_ONE.length; i++) {
        if (ga(cur, EXEMPT_ATTR_ONE[i]) === '1') return true;
      }
      if (ga(cur, 'data-ag-cs-glide-running') === '1' && hasClassToken(cur, 'ag-cs-sidebar-glide-pill')) {
        return true;
      }
      const tid = ga(cur, 'data-testid') || '';
      if (tid === 'status-loading-spinner' || tid === 'input-cancel-button') return true;
      if (tid === 'composer-input' || tid === 'chat-input-box' || hasClassToken(cur, 'surface-composer-card')) {
        return true;
      }
      const tag = String(cur.tagName || '').toUpperCase();
      if (tag === 'TEXTAREA' || tag === 'INPUT' || ga(cur, 'contenteditable') === 'true' || ga(cur, 'role') === 'textbox') {
        return true;
      }
      if (streamActive && convView && cur.parentElement === convView && isChildOfActiveTurns(cur, convView)) {
        return true;
      }
      cur = cur.parentElement || null;
    }
    return false;
  }

  function mountHostPerfAccelerator(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const doc = o.doc || (typeof document !== 'undefined' ? document : null);
    const win = o.root || (typeof window !== 'undefined' ? window : globalThis);
    const state = {
      status: 'active',
      motionLevel: String(o.config?.motionLevel || 'ultra'),
      performanceMode: String(o.config?.performanceMode || 'balanced'),
      observedCount: 0,
      offscreenCount: 0,
      histTurnsCount: 0,
      streamingActive: false,
    };

    let io = null;
    let rootMo = null;
    let viewMo = null;
    let observedView = null;
    let domBusUnsub = null;
    let scanTimer = 0;
    const observedSet = new WeakSet();
    const trackedNodes = new Set();
    const offscreenNodes = new Set();
    const histNodes = new Set();

    const sT = (win && isFn(win.setTimeout) ? win.setTimeout.bind(win) : setTimeout);
    const cT = (win && isFn(win.clearTimeout) ? win.clearTimeout.bind(win) : clearTimeout);

    function ensureStyleTag() {
      if (!doc || !isFn(doc.getElementById)) return null;
      let el = doc.getElementById(STYLE_ID);
      if (!el && isFn(doc.createElement)) {
        el = doc.createElement('style');
        el.id = STYLE_ID;
        sa(el, 'data-ag-prism-owned', '1');
        el.textContent = HOST_PERF_CSS;
        const head = doc.head || doc.documentElement;
        if (head && isFn(head.appendChild)) head.appendChild(el);
      } else if (el && el.textContent !== HOST_PERF_CSS) {
        el.textContent = HOST_PERF_CSS;
      }
      return el;
    }

    function applyOffscreenState(target, offscreen) {
      if (!target) return;
      if (offscreen && !isElementExempt(target, doc)) {
        if (ga(target, ATTR_OFFSCREEN) !== '1') sa(target, ATTR_OFFSCREEN, '1');
        offscreenNodes.add(target);
      } else {
        if (ga(target, ATTR_OFFSCREEN) !== null) ra(target, ATTR_OFFSCREEN);
        offscreenNodes.delete(target);
      }
      state.offscreenCount = offscreenNodes.size;
    }

    function onIntersect(entries) {
      if (state.status !== 'active' || !Array.isArray(entries)) return;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const target = entry && entry.target;
        if (!target) continue;
        applyOffscreenState(target, !entry.isIntersecting);
      }
    }

    function ensureIo() {
      if (io || state.status !== 'active') return io;
      const IO = (win && win.IntersectionObserver) || (typeof IntersectionObserver !== 'undefined' ? IntersectionObserver : null);
      if (!isFn(IO)) return null;
      try {
        io = new IO(onIntersect, { rootMargin: '120px 0px', threshold: 0 });
      } catch {
        io = null;
      }
      return io;
    }

    function clearHistMarks() {
      for (const node of histNodes) {
        ra(node, ATTR_HIST);
      }
      histNodes.clear();
      for (const node of qsa(doc, '[' + ATTR_HIST + ']')) {
        ra(node, ATTR_HIST);
      }
      if (doc?.documentElement) ra(doc.documentElement, ATTR_STREAMING);
      state.histTurnsCount = 0;
      state.streamingActive = false;
    }

    function syncStreamingState() {
      if (state.status !== 'active' || !doc) return;
      const rootEl = doc.documentElement;
      const active = ga(rootEl, ATTR_STREAM_ACTIVE) === '1';
      if (!active) {
        clearHistMarks();
        return;
      }
      state.streamingActive = true;
      if (rootEl && ga(rootEl, ATTR_STREAMING) !== '1') sa(rootEl, ATTR_STREAMING, '1');
      const convView = qs(doc, '[data-testid="conversation-view"]');
      attachViewObserver(convView);
      if (!convView) {
        for (const node of histNodes) ra(node, ATTR_HIST);
        histNodes.clear();
        state.histTurnsCount = 0;
        return;
      }
      const turns = Array.from(convView.children || []).filter((n) => !n.nodeType || n.nodeType === 1);
      const keepFrom = Math.max(0, turns.length - 2);
      const nextHist = new Set();
      for (let i = 0; i < keepFrom; i++) {
        const turn = turns[i];
        if (!turn) continue;
        if (ga(turn, 'data-ag-cs-streaming-turn') === '1' || ga(turn, 'data-ag-hp-active-turn') === '1') continue;
        nextHist.add(turn);
      }
      for (const prev of histNodes) {
        if (!nextHist.has(prev)) ra(prev, ATTR_HIST);
      }
      for (const node of nextHist) {
        if (ga(node, ATTR_HIST) !== '1') sa(node, ATTR_HIST, '1');
      }
      for (let i = keepFrom; i < turns.length; i++) {
        if (ga(turns[i], ATTR_HIST) !== null) ra(turns[i], ATTR_HIST);
      }
      histNodes.clear();
      for (const node of nextHist) histNodes.add(node);
      state.histTurnsCount = histNodes.size;
    }

    function scanAnimations() {
      if (state.status !== 'active' || !doc) return;
      const obs = ensureIo();
      const matched = qsa(doc, ANIM_SELECTOR);
      const liveSet = new Set(matched);
      for (const prev of trackedNodes) {
        if (!liveSet.has(prev) || prev.isConnected === false) {
          try { obs?.unobserve?.(prev); } catch {}
          ra(prev, ATTR_OFFSCREEN);
          offscreenNodes.delete(prev);
          trackedNodes.delete(prev);
        } else if (isElementExempt(prev, doc) && offscreenNodes.has(prev)) {
          ra(prev, ATTR_OFFSCREEN);
          offscreenNodes.delete(prev);
        }
      }
      for (let i = 0; i < matched.length; i++) {
        const el = matched[i];
        if (!el) continue;
        trackedNodes.add(el);
        if (isElementExempt(el, doc)) {
          if (ga(el, ATTR_OFFSCREEN) !== null) ra(el, ATTR_OFFSCREEN);
          offscreenNodes.delete(el);
        }
        if (obs && !observedSet.has(el)) {
          try {
            obs.observe(el);
            observedSet.add(el);
          } catch {}
        }
      }
      state.observedCount = trackedNodes.size;
      state.offscreenCount = offscreenNodes.size;
    }

    function scanNow() {
      if (state.status !== 'active') return getStatus();
      ensureStyleTag();
      if (doc?.documentElement && ga(doc.documentElement, ATTR_HOST_PERF) !== '1') {
        sa(doc.documentElement, ATTR_HOST_PERF, '1');
      }
      syncStreamingState();
      scanAnimations();
      return getStatus();
    }

    function scheduleScan(delayMs = 40) {
      if (state.status !== 'active' || scanTimer) return;
      scanTimer = sT(() => {
        scanTimer = 0;
        scanNow();
      }, delayMs);
    }

    function attachViewObserver(convView) {
      if (!convView || observedView === convView || state.status !== 'active') return;
      if (viewMo) { try { viewMo.disconnect?.(); } catch {} viewMo = null; observedView = null; }
      const MO = (win && win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
      if (!isFn(MO)) return;
      try {
        viewMo = new MO(() => { if (state.status === 'active') syncStreamingState(); });
        viewMo.observe(convView, { childList: true });
        observedView = convView;
      } catch {
        viewMo = null;
        observedView = null;
      }
    }

    function attachObservers() {
      if (state.status !== 'active' || !doc?.documentElement) return;
      const MO = (win && win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
      if (!rootMo && isFn(MO)) {
        try {
          rootMo = new MO(() => { if (state.status === 'active') { syncStreamingState(); scanAnimations(); } });
          rootMo.observe(doc.documentElement, { attributes: true, attributeFilter: [ATTR_STREAM_ACTIVE] });
        } catch {
          rootMo = null;
        }
      }
      attachViewObserver(qs(doc, '[data-testid="conversation-view"]'));
      const bus = win && win.__agPrismDomBus;
      if (!domBusUnsub && bus && isFn(bus.subscribe)) {
        try {
          domBusUnsub = bus.subscribe('host-perf-accelerator', (recs) => {
            if (state.status !== 'active') return;
            const list = Array.isArray(recs) ? recs : [];
            const rootChanged = list.some((m) => m && m.type === 'attributes' && m.attributeName === ATTR_STREAM_ACTIVE);
            if (rootChanged) { syncStreamingState(); scanAnimations(); return; }
            scheduleScan(50);
          }, {
            doc,
            win,
            priority: 'low',
            throttleMs: 60,
            observeOptions: {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: [
                ATTR_STREAM_ACTIVE,
                'data-ag-cs-row-running',
                'data-ag-sub-running',
                'data-ag-overview-running',
                'data-ag-sp-running',
                'data-ag-cs-glide-running',
              ],
            },
          });
        } catch {
          domBusUnsub = null;
        }
      }
    }

    function detachObservers() {
      if (scanTimer) { cT(scanTimer); scanTimer = 0; }
      if (io) { try { io.disconnect?.(); } catch {} io = null; }
      if (rootMo) { try { rootMo.disconnect?.(); } catch {} rootMo = null; }
      if (viewMo) { try { viewMo.disconnect?.(); } catch {} viewMo = null; }
      observedView = null;
      if (domBusUnsub) { try { domBusUnsub(); } catch {} domBusUnsub = null; }
    }

    function destroy() {
      if (state.status === 'destroyed') return getStatus();
      state.status = 'destroyed';
      detachObservers();
      for (const node of offscreenNodes) ra(node, ATTR_OFFSCREEN);
      for (const node of trackedNodes) ra(node, ATTR_OFFSCREEN);
      offscreenNodes.clear();
      trackedNodes.clear();
      clearHistMarks();
      for (const node of qsa(doc, '[' + ATTR_OFFSCREEN + ']')) ra(node, ATTR_OFFSCREEN);
      try { doc?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
      if (doc?.documentElement) {
        ra(doc.documentElement, ATTR_STREAMING);
        ra(doc.documentElement, ATTR_HOST_PERF);
      }
      state.observedCount = 0;
      state.offscreenCount = 0;
      state.histTurnsCount = 0;
      state.streamingActive = false;
      return getStatus();
    }

    function sync(nextCfg) {
      const cfg = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
      if (!isEnabledCfg(cfg)) return destroy();
      state.status = 'active';
      state.motionLevel = String(cfg.motionLevel || state.motionLevel || 'ultra');
      state.performanceMode = String(cfg.performanceMode || state.performanceMode || 'balanced');
      attachObservers();
      return scanNow();
    }

    function getStatus() {
      return {
        status: state.status,
        motionLevel: state.motionLevel,
        performanceMode: state.performanceMode,
        observedCount: state.observedCount,
        offscreenCount: state.offscreenCount,
        histTurnsCount: state.histTurnsCount,
        streamingActive: state.streamingActive,
      };
    }

    function getDebugState() {
      return {
        destroyed: state.status === 'destroyed',
        hasIo: Boolean(io),
        hasRootMo: Boolean(rootMo),
        hasViewMo: Boolean(viewMo),
        hasDomBus: Boolean(domBusUnsub),
        ...getStatus(),
      };
    }

    if (!isEnabledCfg(o.config)) {
      destroy();
    } else {
      sync(o.config || {});
    }

    return {
      sync,
      destroy,
      scanNow,
      getStatus,
      getDebugState,
      _onIntersect: onIntersect,
    };
  }

  return {
    STYLE_ID,
    ANIM_SELECTOR,
    HOST_PERF_CSS,
    isElementExempt,
    mountHostPerfAccelerator,
  };
});
