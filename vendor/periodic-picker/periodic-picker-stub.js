(function (scope) {
'use strict';
const TRIG = '[data-testid="model-selector-trigger"]';
const ICON = '[data-testid="model-selector-icon"]';
const CLS = 'ag-pp-mini-keycap';
const KEY = '__agPrismPeriodicStub';
const FULL = '__agPeriodicFullLoaded';
const PEND = '__agPeriodicPendingOpen';
const TABLE = ' hydr1H bery4Be carb6C neon10Ne argo18Ar iron26Fe kryp36Kr xeno54Xe orchOR flasFL opusOP sonnSN haikHK clauCL gptGP codeGP';

const factory = {
 TRIGGER_SELECTOR: TRIG,
 mountPeriodicPickerStub({ root = scope, doc = root?.document } = {}) {
  let state = '', lastAt = 0, timer = 0, unsub = null;
  const upgraded = () => Boolean(root[FULL]) && destroy(true);
  const findTrig = (ev) => {
   if (upgraded()) return null;
   const n = ev?.target || ev;
   return (n?.closest ? n : n?.parentNode)?.closest?.(TRIG) || null;
  };
  const addSpan = (p, cls, text, ref) => {
   const el = doc.createElement('span');
   el.className = cls;
   el.textContent = text;
   return p.insertBefore?.(el, ref) || p.appendChild(el);
  };
  const paint = () => {
   timer = 0;
   if (upgraded()) return;
   for (const el of doc.querySelectorAll(TRIG)) {
    if (el.querySelector('.' + CLS)) continue;
    let m = null;
    `${el.textContent} ${el.getAttribute('aria-label')}`.toLowerCase().replace(/\b[a-z]{3,4}/g, (w) => {
     m = TABLE.match(` ${w}(\\d*)([A-Z]\\w*)`) || m;
    });
    if (!m) continue;
    const [, z, sym] = m;
    const ico = el.querySelector(ICON);
    const badge = addSpan(el, CLS, '', ico ? ico.nextSibling : el.firstChild);
    badge.setAttribute('data-symbol', sym);
    if (z) badge.setAttribute('data-z', z);
    addSpan(badge, 'ag-pp-mk-z', z);
    addSpan(badge, 'ag-pp-mk-sym', sym);
   }
  };
  const sched = () => { if (!state && !upgraded() && !timer) timer = root.setTimeout(paint, 99); };
  const onRel = () => {
   const p = root[PEND];
   if (p && ((p.releasedAt ||= Date.now()) - p.pointerDownAt < 260)) {
    p.releasedEarly = true;
    p.autoOpen = false;
   }
  };
  const onAct = (type) => (ev) => {
   if (ev.button || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
   if (type === 'keydown' && (ev.isComposing || ev.keyCode === 229 || !/^(Enter| |ArrowD)/.test(ev.key))) return;
   const trig = findTrig(ev), now = Date.now();
   if (!trig || (type !== 'pointerdown' && now - lastAt < 2000)) return;
   lastAt = now;
   if (type === 'pointerdown') root[PEND] = { trigger: trig, pointerDownAt: now, autoOpen: true };
   root.__agPrismSetting?.(`{"action":"request-periodic-picker","reason":"${type}"}`);
  };
  const evs = [['pointerdown', onAct('pointerdown')], ['click', onAct('click')], ['keydown', onAct('keydown')], ['pointerup', onRel], ['pointercancel', onRel]];
  const bind = (on) => {
   const fn = on ? 'addEventListener' : 'removeEventListener';
   for (const [k, h] of evs) doc[fn](k, h, true);
   root[fn]?.('popstate', sched);
  };
  const destroy = (keep) => {
   if (state) return 1;
   state = 'destroyed';
   root.clearTimeout(timer);
   bind(false);
   unsub?.();
   if (!keep && !root[FULL]) doc.querySelectorAll('.' + CLS).forEach((n) => n.remove());
   delete root[KEY];
   return 1;
  };
  const api = {
   destroy,
   getStatus: () => ({ status: state || 'stub', mode: state === 'upgraded' ? 'on' : state ? 'off' : 'stub' }),
  };
  if (!doc?.addEventListener || root[FULL]) {
   state = root[FULL] ? 'upgraded' : 'off';
   return api;
  }
  root[KEY]?.destroy?.();
  bind(true);
  try {
   if (root.__agDomBus) {
    unsub = root.__agDomBus.subscribe(sched, {
     filter: (r) => [...r.addedNodes].some((n) => n.querySelector?.(TRIG) || findTrig(n)),
    });
   } else {
    const mo = new root.MutationObserver(sched);
    mo.observe(doc.body, { childList: true, subtree: true });
    unsub = () => mo.disconnect();
   }
  } catch {}
  paint();
  return (root[KEY] = api);
 },
};
scope[KEY + 'Factory'] = factory;
if (typeof module === 'object' && module && module.exports) module.exports = factory;
})(globalThis);
