// Ch26 Host Media Reclaim Engine (offscreen / hidden GIF & large image decode offload, off = 0 B)
(function (root, factory) {
const api = factory();
if (root) root.__agPrismHostMediaReclaimFactory = api;
if (typeof window !== 'undefined' && window && window !== root) window.__agPrismHostMediaReclaimFactory = api;
if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
'use strict';

const ATTR_OFFLOADED = 'data-ag-hp-media-offloaded', CONV_VIEW_SEL = '[data-testid="conversation-view"]';
const SCROLL_ROOT_SEL = '[data-testid="autoscroll-viewport"],[data-ag-autoscroll="true"],[data-radix-scroll-area-viewport]';
const TRANSPARENT_1PX_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const LARGE_DATA_SRC_LEN = 120000, LARGE_PIXEL_AREA = 360000, RESTORE_UNLOCK_MS = 400;
const GIF_RE = /^data:image\/gif\b|\.gif(?:[?#]|$)/i, DATA_IMG_RE = /^data:image\//i;
const STYLE_PROPS = [['minWidth', 'min-width'], ['minHeight', 'min-height'], ['aspectRatio', 'aspect-ratio'], ['backgroundColor', 'background-color']];

const isFn = (v) => typeof v === 'function';
const safe = (fn) => { try { return fn(); } catch {} };
const isEnabledCfg = (cfg) => !cfg || (cfg.hostPerf !== 'off' && cfg.hostPerf !== false);
const ga = (n, k) => (n && isFn(n.getAttribute) ? n.getAttribute(k) : null);
const sa = (n, k, v) => { if (n && isFn(n.setAttribute)) safe(() => n.setAttribute(k, v)); };
const ra = (n, k) => { if (n && isFn(n.removeAttribute)) safe(() => n.removeAttribute(k)); };
const qs = (n, s) => safe(() => (n && isFn(n.querySelector) ? n.querySelector(s) : null)) || null;
const qsa = (n, s) => safe(() => { const l = n && isFn(n.querySelectorAll) ? n.querySelectorAll(s) : null; return l ? Array.from(l) : []; }) || [];
const isImg = (n) => Boolean(n && (!n.nodeType || n.nodeType === 1) && String(n.tagName || '').toUpperCase() === 'IMG');
const readSrc = (img) => (img ? (ga(img, 'src') || (typeof img.src === 'string' ? img.src : '')) : '');
const natSize = (img) => [Number(img.naturalWidth) || 0, Number(img.naturalHeight) || 0];

const isInConvView = (el) => {
if (!el || el.isConnected === false) return false;
if (isFn(el.closest)) return Boolean(el.closest(CONV_VIEW_SEL));
for (let c = el, i = 0; c && i < 32; c = c.parentElement || c.parentNode, i++) if (ga(c, 'data-testid') === 'conversation-view') return true;
return false;
};

const isResponsive = (img) => (
ga(img, 'srcset') !== null || (typeof img.srcset === 'string' && Boolean(img.srcset.trim())) ||
(isFn(img.closest) ? Boolean(img.closest('picture')) : String(img.parentElement?.tagName || '').toUpperCase() === 'PICTURE')
);

function isTargetMediaImg(img, meta) {
if (!isImg(img) || img.isConnected === false || !isInConvView(img) || isResponsive(img)) return false;
if (meta && (meta.phase === 'offloaded' || meta.phase === 'restoring')) return Boolean(meta.origSrc && meta.origSrc !== TRANSPARENT_1PX_GIF);
if (img.complete === false) return false;
const [nw, nh] = natSize(img);
if (nw <= 0) return false;
const src = readSrc(img);
if (!src || src === TRANSPARENT_1PX_GIF) return false;
if (GIF_RE.test(src)) return nw >= 32 || nh >= 32;
return (DATA_IMG_RE.test(src) && src.length >= LARGE_DATA_SRC_LEN) || (nw * nh >= LARGE_PIXEL_AREA);
}

function mountHostMediaReclaim(opts) {
const o = opts && typeof opts === 'object' ? opts : {};
const doc = o.doc || (typeof document !== 'undefined' ? document : null);
const win = o.root || (typeof window !== 'undefined' ? window : globalThis);
const setT = win && isFn(win.setTimeout) ? win.setTimeout.bind(win) : (typeof setTimeout === 'function' ? setTimeout : () => 0);
const clrT = win && isFn(win.clearTimeout) ? win.clearTimeout.bind(win) : (typeof clearTimeout === 'function' ? clearTimeout : () => {});
const state = { status: 'active' };

let io = null, ioRoot = null, lastConvView = null, domBusUnsub = null, fallbackMo = null, visBound = false;
let observedSet = new WeakSet();
const metaMap = new WeakMap(), trackedImgs = new Set(), reclaimedImgs = new Set();

const clrUnlock = (meta) => { if (meta?.unlockTimer) { safe(() => clrT(meta.unlockTimer)); meta.unlockTimer = 0; } };
const eachImg = (node, fn) => { if (isImg(node)) fn(node); else for (const img of qsa(node, 'img')) fn(img); };
const setStyle = (st, camel, kebab, val, prio) => {
if (val) { if (isFn(st.setProperty)) safe(() => st.setProperty(kebab, val, prio || '')); if (st[camel] !== val) st[camel] = val; }
else { if (isFn(st.removeProperty)) safe(() => st.removeProperty(kebab)); if (st[camel]) st[camel] = ''; }
};

const lockLayout = (img, meta) => {
if (!img?.style) return;
const st = img.style;
if (!meta.origStyle) {
meta.origStyle = {};
for (const [c, k] of STYLE_PROPS) {
meta.origStyle[c] = { val: (isFn(st.getPropertyValue) ? st.getPropertyValue(k) : '') || st[c] || '', prio: isFn(st.getPropertyPriority) ? (st.getPropertyPriority(k) || '') : '' };
}
}
const rect = isFn(img.getBoundingClientRect) ? safe(() => img.getBoundingClientRect()) : null;
const [nw, nh] = natSize(img);
const w = Math.round(Number(rect?.width) || Number(img.clientWidth) || nw || 0);
const h = Math.round(Number(rect?.height) || Number(img.clientHeight) || nh || 0);
const locks = [];
if (w > 0) locks.push(['minWidth', 'min-width', `${w}px`]);
if (h > 0) locks.push(['minHeight', 'min-height', `${h}px`]);
if (nw > 0 && nh > 0 && !meta.origStyle.aspectRatio.val) locks.push(['aspectRatio', 'aspect-ratio', `${nw} / ${nh}`]);
if (!meta.origStyle.backgroundColor.val) locks.push(['backgroundColor', 'background-color', 'rgba(127, 127, 127, 0.06)']);
meta.lockedProps = locks.map(([c, k]) => [c, k]);
for (const [c, k, v] of locks) setStyle(st, c, k, v, '');
};

const unlockLayout = (img, meta) => {
clrUnlock(meta);
if (!img?.style || !meta?.origStyle) return;
for (const [c, k] of (meta.lockedProps || STYLE_PROPS)) {
const sv = meta.origStyle[c];
if (sv) setStyle(img.style, c, k, sv.val, sv.prio);
}
meta.origStyle = meta.lockedProps = null;
};

const finishRestore = (img, expectedGen) => {
const meta = metaMap.get(img);
if (!meta || meta.gen !== expectedGen || meta.phase !== 'restoring') return;
unlockLayout(img, meta);
meta.phase = 'live';
};

const writeSrc = (img, val, setAttr) => { if (setAttr) sa(img, 'src', val); safe(() => { if (img.src !== val) img.src = val; }); };
const dropState = (img, meta, clearAttr) => {
if (clearAttr) ra(img, ATTR_OFFLOADED);
unlockLayout(img, meta);
reclaimedImgs.delete(img); trackedImgs.delete(img); metaMap.delete(img);
};

function reclaimImg(img) {
const meta = metaMap.get(img);
if (!meta || img.isConnected === false) return;
if (meta.phase === 'restoring') {
clrUnlock(meta);
if (readSrc(img) !== meta.origSrc) { dropState(img, meta, false); trackImg(img); return; }
meta.phase = 'live';
}
if (meta.phase !== 'live') return;
const cur = readSrc(img);
if (cur !== meta.origSrc || img.complete === false || natSize(img)[0] <= 0) {
dropState(img, meta, false);
if (cur && cur !== TRANSPARENT_1PX_GIF) trackImg(img);
return;
}
if (!meta.placeholder) meta.placeholder = TRANSPARENT_1PX_GIF;
lockLayout(img, meta);
meta.mutating = true;
writeSrc(img, meta.placeholder, meta.hasSrcAttr || ga(img, 'src') !== null);
sa(img, ATTR_OFFLOADED, '1');
meta.mutating = false;
meta.phase = 'offloaded';
reclaimedImgs.add(img);
}

function restoreImg(img, immediate = false) {
const meta = metaMap.get(img);
if (!meta) return;
if (immediate && meta.phase === 'restoring') { unlockLayout(img, meta); meta.phase = 'live'; return; }
if (meta.phase !== 'offloaded') return;
if (readSrc(img) !== meta.placeholder || ga(img, ATTR_OFFLOADED) !== '1') {
dropState(img, meta, true);
trackImg(img);
return;
}
meta.mutating = true;
writeSrc(img, meta.hasSrcAttr ? meta.origSrcAttr : meta.origSrc, meta.hasSrcAttr);
ra(img, ATTR_OFFLOADED);
meta.mutating = false;
reclaimedImgs.delete(img);
if (immediate) { unlockLayout(img, meta); meta.phase = 'live'; }
else {
meta.phase = 'restoring';
const g = meta.gen;
clrUnlock(meta);
meta.unlockTimer = setT(() => finishRestore(img, g), RESTORE_UNLOCK_MS);
}
}

const reconcileImg = (img) => {
const meta = metaMap.get(img);
if (!meta) return;
if (img.isConnected === false) untrackImg(img);
else if (doc?.hidden || meta.offscreen) reclaimImg(img);
else restoreImg(img, false);
};

function untrackImg(img) {
if (!img) return;
safe(() => io?.unobserve?.(img));
observedSet.delete(img);
restoreImg(img, true);
const meta = metaMap.get(img);
if (meta) dropState(img, meta, true);
else { trackedImgs.delete(img); reclaimedImgs.delete(img); }
}

function trackImg(img) {
if (!img) return;
let meta = metaMap.get(img);
if (!isTargetMediaImg(img, meta)) { if (meta) untrackImg(img); return; }
if (!meta) {
const attrSrc = ga(img, 'src'), fullSrc = attrSrc || (typeof img.src === 'string' ? img.src : ''), [nw, nh] = natSize(img);
meta = { phase: 'live', origSrc: fullSrc, origSrcAttr: attrSrc !== null ? attrSrc : fullSrc, hasSrcAttr: attrSrc !== null, origNatW: nw, origNatH: nh, gen: 1, placeholder: '', offscreen: false, mutating: false, origStyle: null, lockedProps: null, unlockTimer: 0 };
metaMap.set(img, meta);
}
trackedImgs.add(img);
const obs = ensureIo();
if (obs && !observedSet.has(img)) safe(() => { obs.observe(img); observedSet.add(img); });
if (doc?.hidden || meta.offscreen) reclaimImg(img);
}

const resolveScrollRoot = () => {
const cv = qs(doc, CONV_VIEW_SEL), vp = cv ? qs(cv, SCROLL_ROOT_SEL) : null;
return vp && vp !== doc?.body && vp !== doc?.documentElement ? vp : null;
};

function ensureIo() {
if (state.status !== 'active') return null;
const nextRoot = resolveScrollRoot();
if (io && ioRoot === nextRoot) return io;
if (io) { safe(() => io.disconnect?.()); io = null; }
const IO = (win && win.IntersectionObserver) || (typeof IntersectionObserver !== 'undefined' ? IntersectionObserver : null);
if (!isFn(IO)) return null;
try {
const ioOpts = nextRoot ? { root: nextRoot, rootMargin: '400px 0px', threshold: 0 } : { rootMargin: '400px 0px', threshold: 0 };
const curIo = new IO((entries) => { if (io === curIo && state.status === 'active') onIntersect(entries); }, ioOpts);
io = curIo; ioRoot = nextRoot; observedSet = new WeakSet();
} catch { io = ioRoot = null; }
return io;
}

function onIntersect(entries) {
if (state.status !== 'active' || !Array.isArray(entries)) return;
for (let i = 0; i < entries.length; i++) {
const entry = entries[i], img = entry && entry.target;
if (!img) continue;
if (img.isConnected === false) { untrackImg(img); continue; }
let meta = metaMap.get(img);
if (!meta) { trackImg(img); meta = metaMap.get(img); if (!meta) continue; }
meta.offscreen = !entry.isIntersecting;
reconcileImg(img);
}
}

function scanNow() {
if (state.status !== 'active' || !doc) return getStatus();
const cv = qs(doc, CONV_VIEW_SEL);
if (cv !== lastConvView) { lastConvView = cv; ensureIo(); }
const liveImgs = new Set(cv ? qsa(cv, 'img') : []);
for (const prev of [...trackedImgs]) if (!liveImgs.has(prev) || prev.isConnected === false) untrackImg(prev);
for (const img of liveImgs) trackImg(img);
return getStatus();
}

const onVisibility = () => { if (state.status === 'active' && doc) for (const img of [...trackedImgs]) reconcileImg(img); };
const onImgLoad = (ev) => {
if (state.status !== 'active') return;
const t = ev && ev.target;
if (!isImg(t) || !isInConvView(t)) return;
const cur = readSrc(t), meta = metaMap.get(t);
if (!cur || cur === TRANSPARENT_1PX_GIF || ga(t, ATTR_OFFLOADED) === '1') return;
if (meta) {
if (meta.phase === 'offloaded' && cur === meta.placeholder) return;
if (meta.phase === 'restoring') {
if (cur === meta.origSrc) { finishRestore(t, meta.gen); reconcileImg(t); return; }
dropState(t, meta, false);
} else if (meta.phase === 'live' && cur !== meta.origSrc) dropState(t, meta, false);
}
trackImg(t);
};

const handleMutations = (recs) => {
if (state.status !== 'active' || !Array.isArray(recs)) return;
let needRescan = false;
for (let i = 0; i < recs.length; i++) {
const m = recs[i];
if (!m) continue;
if (m.type === 'childList') {
for (let j = 0; m.removedNodes && j < m.removedNodes.length; j++) { const n = m.removedNodes[j]; if (n === lastConvView) needRescan = true; eachImg(n, untrackImg); }
for (let j = 0; m.addedNodes && j < m.addedNodes.length; j++) { const n = m.addedNodes[j]; if (!n || n.isConnected === false) continue; if (!isImg(n) && (ga(n, 'data-testid') === 'conversation-view' || qs(n, CONV_VIEW_SEL))) needRescan = true; eachImg(n, trackImg); }
} else if (m.type === 'attributes' && isImg(m.target)) {
const img = m.target, meta = metaMap.get(img);
if (meta && meta.mutating) continue;
if (m.attributeName === 'src' && meta) {
const cur = readSrc(img);
if (cur === meta.placeholder) continue;
if ((meta.phase === 'offloaded' || meta.phase === 'restoring') && cur === meta.origSrc) {
if (doc?.hidden || meta.offscreen) { meta.phase = 'live'; reclaimedImgs.delete(img); reclaimImg(img); }
else if (meta.phase === 'offloaded') { dropState(img, meta, true); trackImg(img); }
continue;
}
dropState(img, meta, true);
}
trackImg(img);
}
}
if (needRescan) scanNow();
};

function attachObservers() {
if (state.status !== 'active' || !doc) return;
if (!visBound) { visBound = true; safe(() => { doc.addEventListener?.('visibilitychange', onVisibility); doc.addEventListener?.('load', onImgLoad, true); }); }
const bus = win && win.__agPrismDomBus;
if (!domBusUnsub && bus && isFn(bus.subscribe)) {
safe(() => { domBusUnsub = bus.subscribe('host-media-reclaim', handleMutations, { doc, win, priority: 'low', throttleMs: 80, observeOptions: { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] } }); });
} else if (!domBusUnsub && !fallbackMo) {
const MO = (win && win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
const parent = qs(doc, CONV_VIEW_SEL)?.parentElement || doc.body || doc.documentElement;
if (isFn(MO) && parent) safe(() => { fallbackMo = new MO(handleMutations); fallbackMo.observe(parent, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] }); });
}
}

function detachObservers() {
if (io) { safe(() => io.disconnect?.()); io = ioRoot = null; }
observedSet = new WeakSet();
if (domBusUnsub) { safe(domBusUnsub); domBusUnsub = null; }
if (fallbackMo) { safe(() => fallbackMo.disconnect?.()); fallbackMo = null; }
if (visBound) { visBound = false; safe(() => { doc?.removeEventListener?.('visibilitychange', onVisibility); doc?.removeEventListener?.('load', onImgLoad, true); }); }
}

function destroy() {
if (state.status === 'destroyed') return getStatus();
state.status = 'destroyed';
detachObservers();
for (const img of [...reclaimedImgs]) restoreImg(img, true);
for (const img of [...trackedImgs]) { restoreImg(img, true); clrUnlock(metaMap.get(img)); metaMap.delete(img); }
for (const img of qsa(doc, `[${ATTR_OFFLOADED}]`)) ra(img, ATTR_OFFLOADED);
trackedImgs.clear(); reclaimedImgs.clear(); lastConvView = null;
return getStatus();
}

function sync(nextCfg) {
const cfg = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
if (!isEnabledCfg(cfg)) return destroy();
state.status = 'active';
attachObservers();
return scanNow();
}

function getStatus() { return { status: state.status, observedCount: trackedImgs.size, reclaimedCount: reclaimedImgs.size, hidden: Boolean(doc?.hidden) }; }
function getDebugState() { return { destroyed: state.status === 'destroyed', hasIo: Boolean(io), ioRoot, hasDomBus: Boolean(domBusUnsub), hasFallbackMo: Boolean(fallbackMo), ...getStatus() }; }

if (!isEnabledCfg(o.config)) destroy(); else sync(o.config || {});
return { sync, destroy, scanNow, getStatus, getDebugState, _onIntersect: onIntersect };
}

return { ATTR_OFFLOADED, TRANSPARENT_1PX_GIF, isTargetMediaImg, mountHostMediaReclaim };
});
