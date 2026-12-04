// Ch1 Holiday Snow Enhancer (Antigravity 2.38.0): instance gBR cache, targeted snow rAF throttle, blur/stream pacing & DPR typing shed FX
(function (G) {
  'use strict';
  const fn = (v) => typeof v === 'function';
  const LOGIC_H = 112;
  const RIDGE_Y = 16;
  const MAX_PARTICLES = 140;
  const TYPE_COOLDOWN_MS = 80;
  const BURST_COOLDOWN_MS = 260;
  const PRISM_RAF_RE = /__agPrism|ag-cs-|convAura|smoothCaret|ripple|mascot|snow-shed|stepShed|__agSnowShed/i;
  const SNOW_STRONG_RE = /\b(?:holidaySnow|snowOverlay|snowRidge|flakePuffs|snowPuffs)\b/i;
  const SNOW_COMBO_A_RE = /\b(?:snowFlake|snowPuff|holidayFrost)\b/i;
  const SNOW_COMBO_B_RE = /\b(?:stepAndDraw|hasActivePuffs|snowRidge|flakePuffs|snowOverlay)\b/i;

  const isSnowRafCallback = (cb, cache) => {
    if (!fn(cb)) return false;
    const hit = cache?.get(cb);
    if (hit !== undefined) return hit;
    let matched = false;
    try {
      const src = '' + cb;
      if (!PRISM_RAF_RE.test(src)) {
        matched =
          (src.includes('hasActivePuffs') && src.includes('stepAndDraw')) ||
          SNOW_STRONG_RE.test(src) ||
          (SNOW_COMBO_A_RE.test(src) && SNOW_COMBO_B_RE.test(src));
      }
    } catch {
      matched = false;
    }
    cache?.set(cb, matched);
    return matched;
  };

  function mountHolidaySnowEnhancer(o = {}) {
    const W = o.root || window;
    const D = o.doc || W.document;
    const h = D.documentElement;
    const R = Math.random;
    const cT = W.clearTimeout || clearTimeout;
    const sT = W.setTimeout || setTimeout;
    const nowMs = () => (W.performance || Date).now();

    const sn = new Map();
    const cc = new WeakMap();
    const sl = new Map();

    let dead = 0;
    let ep = 0;
    let gOn = false;
    let winBlurred = false;
    let oR = 0;
    let oC = 0;
    let sq = 1e8;

    let lastStreamCheckAt = -1e9;
    let cachedSubtreeStreaming = false;

    let cv = null;
    let ctx = null;
    let activeShell = null;
    let cvWidth = 0;
    let cvDpr = 1;
    let sR = 0;
    let prevTs = 0;
    let lastTypeAt = 0;
    let lastBurstAt = 0;
    let ridgePulse = 0;
    let ridgeCenterX = 0;
    let ridgeFull = false;
    let writeCursor = 0;
    const pool = [];

    const susp = () =>
      Boolean(
        D.hidden ||
        winBlurred ||
        h?.getAttribute?.('data-ag-cs-win-blur') === '1' ||
        h?.getAttribute?.('data-ag-cs-motion') === 'off' ||
        h?.getAttribute?.('data-ag-cs-perf-mode') === 'performance'
      );

    const isStreaming = () => {
      if (
        h?.getAttribute?.('data-ag-cs-stream-active') === '1' ||
        h?.getAttribute?.('data-ag-cs-thought-streaming') === '1'
      ) {
        return true;
      }
      if (!sn.size || !fn(D.querySelector)) return false;
      const t = nowMs();
      if (t - lastStreamCheckAt >= 400) {
        lastStreamCheckAt = t;
        try {
          cachedSubtreeStreaming = Boolean(D.querySelector('[data-ag-cs-thought-streaming="1"]'));
        } catch {
          cachedSubtreeStreaming = false;
        }
      }
      return cachedSubtreeStreaming;
    };

    const onVisChg = fn(o.onVisibilityChange) ? o.onVisibilityChange : null;
    const inv = () => {
      ep++;
      if (cv && activeShell) {
        for (const e of sn.keys()) {
          if (e.parentElement === activeShell) {
            const w = e.getBoundingClientRect().width | 0;
            if (w >= 80 && w !== cvWidth) ensureCanvas(activeShell, w);
            break;
          }
        }
      }
    };
    const rF = (f) => oR.call(W, f);
    const cF = (k) => oC.call(W, k);
    const run = (k, s) => {
      s.h = 0;
      s.r = rF((t) => {
        sl.delete(k);
        s.c(t);
      });
    };

    function wR(cb) {
      if (!isSnowRafCallback(cb, cc)) return rF(cb);
      const k = ++sq;
      const s = { c: cb, h: +susp(), t: 0, r: 0 };
      sl.set(k, s);
      if (!s.h) {
        const delayMs = isStreaming() ? 66 : 34;
        s.t = sT(() => {
          if (!sl.has(k)) return;
          if (susp()) {
            s.h = 1;
            s.t = 0;
          } else {
            s.t = 0;
            run(k, s);
          }
        }, delayMs);
      }
      return k;
    }

    function wC(k) {
      const s = sl.get(k);
      if (!s) return cF(k);
      sl.delete(k);
      if (s.t) cT(s.t);
      if (s.r) cF(s.r);
    }

    const onWinBlur = () => {
      winBlurred = true;
      syncState();
    };
    const onWinFocus = () => {
      winBlurred = false;
      syncState();
    };

    const guard = (on) => {
      if (on === gOn) return;
      gOn = on;
      const m = on ? 'addEventListener' : 'removeEventListener';
      for (const t of ['scroll', 'resize']) W[m]?.(t, inv, { capture: true, passive: true });
      W[m]?.('blur', onWinBlur);
      W[m]?.('focus', onWinFocus);
      if (on) {
        if (fn(W.requestAnimationFrame) && fn(W.cancelAnimationFrame)) {
          oR = W.requestAnimationFrame;
          oC = W.cancelAnimationFrame;
          W.requestAnimationFrame = wR;
          W.cancelAnimationFrame = wC;
        }
      } else if (oR) {
        clr();
        W.requestAnimationFrame === wR && (W.requestAnimationFrame = oR);
        W.cancelAnimationFrame === wC && (W.cancelAnimationFrame = oC);
        sl.forEach((s) => {
          if (s.t) cT(s.t);
          if (!s.r) rF(s.c);
        });
        sl.clear();
        oR = oC = 0;
        winBlurred = false;
      }
    };

    const isOverlayVisible = (el) => {
      if (!el || el.isConnected === false) return false;
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        if (cur.hidden || cur.getAttribute?.('aria-hidden') === 'true') return false;
        const st = cur.style;
        if (st && (st.display === 'none' || st.visibility === 'hidden' || String(st.opacity) === '0')) return false;
        if (fn(W.getComputedStyle)) {
          try {
            const cs = W.getComputedStyle(cur);
            if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0)) return false;
          } catch {}
        }
        if (cur === D.body || cur === h) break;
      }
      return true;
    };

    const unwrap = (el, r) => {
      r.o?.disconnect();
      r.mo?.disconnect();
      r.w ? (el.getBoundingClientRect = r.f) : delete el.getBoundingClientRect;
      sn.delete(el);
    };

    const syncOverlays = () => {
      const nl = !dead && D.querySelectorAll?.('[data-testid="holiday-snow-overlay"]');
      if (!nl) return;
      const cur = new Set(nl);
      for (const [el, r] of sn) {
        if (!cur.has(el) || el.isConnected === false) unwrap(el, r);
      }
      for (const el of cur) {
        const g = el.getBoundingClientRect;
        if (sn.has(el) || !fn(g)) continue;
        const r = { f: g, w: Object.hasOwn(el, 'getBoundingClientRect'), o: null, mo: null };
        el.getBoundingClientRect = function () {
          return r.b && r.e === ep ? r.b : ((r.e = ep), (r.b = r.f.call(this)));
        };
        if (fn(W.ResizeObserver)) (r.o = new W.ResizeObserver(inv)).observe(el);
        if (onVisChg && fn(W.MutationObserver)) {
          try {
            r.mo = new W.MutationObserver(() => {
              if (!dead) onVisChg();
            });
            r.mo.observe(el, { attributes: true, attributeFilter: ['style', 'class', 'hidden', 'aria-hidden'] });
          } catch {}
        }
        sn.set(el, r);
      }
      guard(sn.size > 0);
    };

    const clr = () => {
      if (sR) {
        if (oC) cF(sR);
        sR = 0;
      }
      if (cv) {
        cv.remove?.();
        cv = null;
      }
      ctx = null;
      activeShell = null;
      cvWidth = 0;
      prevTs = 0;
      ridgePulse = 0;
      ridgeFull = false;
      pool.length = 0;
      writeCursor = 0;
    };

    const pushParticle = (p) => {
      if (pool.length < MAX_PARTICLES) {
        pool.push(p);
      } else {
        pool[writeCursor] = p;
        writeCursor = (writeCursor + 1) % MAX_PARTICLES;
      }
    };

    const spawnParticles = (w, isType, caretRatio) => {
      const count = isType ? 12 + ((R() * 5) | 0) : 52 + ((R() * 13) | 0);
      const hasCaret = isType && Number.isFinite(caretRatio);
      const clampedRatio = hasCaret ? Math.max(0.05, Math.min(0.95, caretRatio)) : 0.5;
      const cx = clampedRatio * w;
      const pad = isType ? 12 : 8;
      const usableW = Math.max(20, w - pad * 2);

      for (let i = 0; i < count; i++) {
        let px;
        if (hasCaret && R() < 0.75) {
          const tri = (R() + R() - 1) * 95;
          px = Math.max(pad, Math.min(w - pad, cx + tri));
        } else {
          px = pad + R() * usableW;
        }
        const roll = R();
        const hopUp = R() < 0.35;
        if (roll < 0.36) {
          // Layer 0: fluffy luminous snow clump (35% upward hop arc, 65% immediate gravity cascade)
          pushParticle({
            x: px,
            y: RIDGE_Y + (R() - 0.5) * 3,
            vx: (R() - 0.5) * 76,
            vy: hopUp ? -(12 + R() * 24) : 14 + R() * 44,
            r: 2.3 + R() * 1.9,
            kind: 0,
            age: 0,
            life: 0.62 + R() * 0.24,
            phase: R() * 6.283,
            sway: 0,
            freq: 0,
            drag: 1.0,
            g: 170 + R() * 52,
          });
        } else if (roll < 0.72) {
          // Layer 1: crisp twinkling ice crystal flake with horizontal sinusoidal sway
          pushParticle({
            x: px,
            y: RIDGE_Y + (R() - 0.5) * 4,
            vx: (R() - 0.5) * 56,
            vy: hopUp ? -(8 + R() * 18) : 16 + R() * 38,
            r: 1.7 + R() * 1.2,
            kind: 1,
            age: 0,
            life: 0.58 + R() * 0.26,
            phase: R() * 6.283,
            sway: 16 + R() * 16,
            freq: 5.8 + R() * 3.4,
            drag: 1.35,
            g: 130 + R() * 44,
          });
        } else {
          // Layer 2: drifting snow dust mist
          pushParticle({
            x: px,
            y: RIDGE_Y + (R() - 0.5) * 3,
            vx: (R() - 0.5) * 110,
            vy: hopUp ? -(6 + R() * 14) : 10 + R() * 34,
            r: 1.0 + R() * 0.8,
            kind: 2,
            age: 0,
            life: 0.48 + R() * 0.28,
            phase: R() * 6.283,
            sway: 0,
            freq: 0,
            drag: 1.9,
            g: 88 + R() * 38,
          });
        }
      }
      ridgeCenterX = cx;
    };

    const drawDot = (c2, x, y, r, style, alpha) => {
      if (alpha <= 0.01) return;
      c2.globalAlpha = alpha;
      c2.fillStyle = style;
      c2.beginPath();
      c2.arc(x, y, r, 0, 6.2832);
      c2.fill();
    };

    const stepShed = (ts) => {
      sR = 0;
      if (dead || susp() || !oR || !cv || !ctx || cv.isConnected === false) return clr();
      const dt = prevTs ? Math.min(0.05, Math.max(0.004, (ts - prevTs) / 1000)) : 0.016;
      prevTs = ts;

      if (fn(ctx.setTransform)) ctx.setTransform(cvDpr, 0, 0, cvDpr, 0, 0);
      ctx.clearRect(0, 0, cvWidth, LOGIC_H);

      const isLight = h?.getAttribute?.('data-ag-cs-theme') === 'light';

      // Crisp vibrating snow-ridge frost glint along top edge of composer
      if (ridgePulse > 0.02) {
        const spanStart = ridgeFull ? 16 : Math.max(16, ridgeCenterX - 115);
        const spanEnd = ridgeFull ? cvWidth - 16 : Math.min(cvWidth - 16, ridgeCenterX + 115);
        const dots = ridgeFull ? 14 : 8;
        const stepX = dots > 1 ? (spanEnd - spanStart) / (dots - 1) : 0;
        const glowColor = isLight ? '#60a5fa' : '#bae6fd';
        const coreColor = '#ffffff';
        for (let i = 0; i < dots; i++) {
          const rx = spanStart + stepX * i;
          const vibY = RIDGE_Y + 0.5 + Math.sin(ts * 0.044 + i * 1.35) * 1.2 * ridgePulse;
          const falloff = ridgeFull ? 1 : 1 - Math.abs((i / (dots - 1)) * 2 - 1) * 0.45;
          const a = ridgePulse * falloff;
          drawDot(ctx, rx, vibY, 2.0 + ridgePulse * 0.6, glowColor, a * (isLight ? 0.48 : 0.36));
          drawDot(ctx, rx, vibY - 0.3, 1.15, coreColor, a * 0.9);
        }
        ridgePulse *= Math.exp(-dt * 8.5);
        if (ridgePulse <= 0.02) {
          ridgePulse = 0;
          ridgeFull = false;
        }
      }

      // Advance & render persistent particle pool (stay crisp for first 58% of life, then fade smoothly)
      const canRect = fn(ctx.fillRect);
      let writeIdx = 0;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        p.age += dt;
        if (p.age >= p.life) continue;
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy = p.vy * damp + p.g * dt;
        const swayVx = p.sway ? Math.sin(p.age * p.freq + p.phase) * p.sway : 0;
        p.x += (p.vx + swayVx) * dt;
        p.y += p.vy * dt;
        if (p.y > LOGIC_H + 8 || p.x < -12 || p.x > cvWidth + 12) continue;

        const rem = 1 - p.age / p.life;
        const fadeIn = p.age < 0.04 ? p.age / 0.04 : 1;
        const fadeOut = rem > 0.42 ? 1 : (rem / 0.42) * (rem / 0.42);
        const a = fadeIn * fadeOut;

        if (p.kind === 0) {
          if (isLight) {
            drawDot(ctx, p.x, p.y, p.r + 0.85, '#69a5fc', a * 0.72);
            drawDot(ctx, p.x, p.y, p.r, '#ffffff', a * 0.98);
          } else {
            drawDot(ctx, p.x, p.y, p.r * 1.45, '#bae0ff', a * 0.28);
            drawDot(ctx, p.x, p.y, p.r, '#eef6ff', a * 0.98);
          }
        } else if (p.kind === 1) {
          const tw = 0.74 + 0.26 * Math.sin(p.age * 18 + p.phase);
          if (isLight) {
            drawDot(ctx, p.x, p.y, p.r + 0.65, '#93c5fd', a * 0.64 * tw);
            drawDot(ctx, p.x, p.y, p.r * 0.88, '#ffffff', a * 0.96 * tw);
          } else {
            drawDot(ctx, p.x, p.y, p.r * 1.3, '#bae6fd', a * 0.3 * tw);
            drawDot(ctx, p.x, p.y, p.r, '#f0f9ff', a * 0.96 * tw);
          }
          if (canRect && p.r >= 1.7) {
            const arm = p.r * 2.25;
            ctx.globalAlpha = a * 0.78 * tw;
            ctx.fillStyle = isLight ? '#60a5fa' : '#ffffff';
            ctx.fillRect(p.x - arm, p.y - 0.5, arm * 2, 1);
            ctx.fillRect(p.x - 0.5, p.y - arm, 1, arm * 2);
          }
        } else {
          drawDot(ctx, p.x, p.y, p.r, isLight ? '#60a5fa' : '#e0f2fe', a * (isLight ? 0.68 : 0.85));
        }

        pool[writeIdx++] = p;
      }
      pool.length = writeIdx;
      if (writeCursor >= pool.length) writeCursor = 0;

      if (pool.length === 0 && ridgePulse <= 0.02) return clr();
      sR = rF(stepShed);
    };

    const ensureCanvas = (sh, w) => {
      const nextDpr = Math.min(Math.max(Number(W.devicePixelRatio) || 1, 1), 2);
      const reuse = cv && ctx && activeShell === sh && cv.isConnected !== false;
      if (reuse) {
        if (cvWidth !== w || cvDpr !== nextDpr) {
          cvWidth = w;
          cvDpr = nextDpr;
          cv.width = Math.round(w * nextDpr);
          cv.height = Math.round(LOGIC_H * nextDpr);
          if (!fn(ctx.setTransform) && nextDpr !== 1) ctx.scale?.(nextDpr, nextDpr);
        }
        return true;
      }
      if (cv) {
        cv.remove?.();
        cv = null;
        ctx = null;
      }
      const c = D.createElement('canvas');
      const c2 = c?.getContext?.('2d');
      if (!c2) return false;
      c.className = 'ag-cs-snow-shed-cv';
      c.width = Math.round(w * nextDpr);
      c.height = Math.round(LOGIC_H * nextDpr);
      if (!fn(c2.setTransform) && nextDpr !== 1) c2.scale?.(nextDpr, nextDpr);
      sh.appendChild(c);
      cv = c;
      ctx = c2;
      activeShell = sh;
      cvWidth = w;
      cvDpr = nextDpr;
      return true;
    };

    const nodeContains = (parent, child) => {
      if (!parent || !child) return false;
      if (fn(parent.contains)) return parent.contains(child);
      for (let cur = child; cur; cur = cur.parentElement || cur.parentNode) {
        if (cur === parent) return true;
      }
      return false;
    };

    const triggerShed = (sc, opts = null) => {
      const now = nowMs();
      const isType = Boolean(opts && opts.mode === 'type');
      if (dead || susp() || !sn.size || !oR) return false;
      if (isType) {
        if (now - lastTypeAt < TYPE_COOLDOWN_MS) return false;
      } else if (now - lastBurstAt < BURST_COOLDOWN_MS) {
        return false;
      }
      let el = null;
      for (const e of sn.keys()) {
        if (!isOverlayVisible(e)) continue;
        if (sc) {
          if (nodeContains(e.parentElement, sc)) {
            el = e;
            break;
          }
        } else {
          el = e;
          break;
        }
      }
      const sh = el?.parentElement;
      const w = sh ? el.getBoundingClientRect().width | 0 : 0;
      if (w < 80 || !ensureCanvas(sh, w)) return false;

      if (isType) {
        lastTypeAt = now;
        ridgePulse = Math.min(1, ridgePulse + 0.55);
      } else {
        lastBurstAt = now;
        ridgePulse = 1;
        ridgeFull = true;
      }

      spawnParticles(w, isType, opts?.caretRatio);
      if (!sR) {
        prevTs = 0;
        sR = rF(stepShed);
      }
      return true;
    };

    const triggerTypingShed = (sc, opts = null) => triggerShed(sc, { ...(opts || {}), mode: 'type' });

    const syncState = () => {
      if (dead) return;
      lastStreamCheckAt = -1e9;
      if (susp()) {
        clr();
      } else if (oR) {
        sl.forEach((s, k) => {
          if (s.h) run(k, s);
        });
      }
    };

    syncOverlays();
    return {
      syncState,
      syncOverlays,
      invalidateRects: inv,
      triggerShed,
      triggerTypingShed,
      getStatus: () => {
        let held = 0;
        sl.forEach((s) => (held += s.h));
        return {
          status: dead ? 'destroyed' : 'active',
          wrappedOverlays: sn.size,
          rafGuarded: !!oR,
          heldSlots: held,
          shedActive: !!cv,
          particleCount: pool.length,
          streamingThrottled: isStreaming(),
        };
      },
      destroy: () => {
        if (!dead) {
          dead = 1;
          clr();
          sn.forEach((r, e) => unwrap(e, r));
          guard(0);
        }
      },
    };
  }

  const api = { isSnowRafCallback, mountHolidaySnowEnhancer };
  typeof module < 'u' && (module.exports = api);
  G.__agPrismSnowEnhancerFactory = api;
})(globalThis);
