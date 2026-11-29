// Obsidian Prism — Channel 21 Steam Scene 声明式粒子渲染引擎（Y-up 统一、拖尾/控制点/振荡/TEXS、硬封顶 240 粒子、0fps 休眠）
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const MAX_SCENE_PARTICLES = 240;
  const PARTICLE_CANVAS_ID = 'ag-prism-wp-scene-particles';
  const TWO_PI = Math.PI * 2;
  const cl = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : n > hi ? hi : n) : fb; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);

  function parseRgb(raw, fb) {
    if (Array.isArray(raw) && raw.length >= 3) {
      const m = raw[0] <= 1 && raw[1] <= 1 && raw[2] <= 1 ? 255 : 1;
      return [Math.round(cl(raw[0] * m, 0, 255, fb[0])), Math.round(cl(raw[1] * m, 0, 255, fb[1])), Math.round(cl(raw[2] * m, 0, 255, fb[2]))];
    }
    if (typeof raw === 'string') {
      const s = raw.trim(), hx = /^#([0-9a-f]{6})$/i.exec(s);
      if (hx) { const n = parseInt(hx[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
      const nums = s.split(/[\s,]+/).map(Number).filter(Number.isFinite);
      if (nums.length >= 3) return parseRgb(nums, fb);
    }
    return fb.slice();
  }

  function parseV2(raw, fx, fy) {
    if (Array.isArray(raw) && raw.length >= 2) return [cl(raw[0], -1e5, 1e5, fx), cl(raw[1], -1e5, 1e5, fy)];
    if (raw && typeof raw === 'object') return [cl(raw.x, -1e5, 1e5, fx), cl(raw.y, -1e5, 1e5, fy)];
    if (typeof raw === 'string') {
      const p = raw.trim().split(/[\s,]+/).map(Number);
      if (p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) return [p[0], p[1]];
    }
    return [fx, fy];
  }

  // 5 类内置场景粒子预设（Canvas 2D Y-down 坐标，向下为正）
  const BUILTIN_PRESETS = Object.freeze({
    snow: { shape: 'snow', blend: 'screen', rate: 20, count: 96, lifeMin: 5.5, lifeMax: 10.5, sizeMin: 2.2, sizeMax: 6.2, vxMin: -18, vxMax: 18, vyMin: 24, vyMax: 58, gravity: [0, 6], drag: 0.08, turbAmp: 22, turbFreq: 0.9, vortexAmp: 0, rotMin: 0, rotMax: TWO_PI, spinMin: -0.7, spinMax: 0.7, alphaMin: 0.35, alphaMax: 0.88, fadeIn: 0.14, fadeOut: 0.25, colorStart: [236, 245, 255], colorEnd: [204, 224, 255], sizeEndScale: 0.85, spawnEdge: 'top', parallax: 0.35 },
    sakura: { shape: 'petal', blend: 'source-over', rate: 14, count: 72, lifeMin: 5.0, lifeMax: 9.5, sizeMin: 5.0, sizeMax: 11.5, vxMin: -46, vxMax: -10, vyMin: 28, vyMax: 64, gravity: [-8, 12], drag: 0.16, turbAmp: 34, turbFreq: 1.35, vortexAmp: 12, rotMin: 0, rotMax: TWO_PI, spinMin: -2.2, spinMax: 2.2, alphaMin: 0.55, alphaMax: 0.92, fadeIn: 0.12, fadeOut: 0.22, colorStart: [255, 206, 224], colorEnd: [255, 168, 198], sizeEndScale: 0.92, spawnEdge: 'top-right', parallax: 0.5 },
    dust: { shape: 'soft', blend: 'lighter', rate: 16, count: 80, lifeMin: 4.5, lifeMax: 9.0, sizeMin: 1.8, sizeMax: 5.8, vxMin: -12, vxMax: 12, vyMin: -16, vyMax: 10, gravity: [0, -2.5], drag: 0.12, turbAmp: 16, turbFreq: 0.75, vortexAmp: 8, rotMin: 0, rotMax: 0, spinMin: 0, spinMax: 0, alphaMin: 0.18, alphaMax: 0.65, fadeIn: 0.25, fadeOut: 0.35, colorStart: [255, 242, 206], colorEnd: [188, 224, 255], sizeEndScale: 0.65, spawnEdge: 'full', parallax: 0.28 },
    rain: { shape: 'rain', blend: 'screen', rate: 64, count: 140, lifeMin: 0.7, lifeMax: 1.4, sizeMin: 1.1, sizeMax: 2.0, vxMin: -58, vxMax: -34, vyMin: 460, vyMax: 740, gravity: [0, 220], drag: 0, turbAmp: 4, turbFreq: 1.2, vortexAmp: 0, rotMin: 0, rotMax: 0, spinMin: 0, spinMax: 0, alphaMin: 0.22, alphaMax: 0.56, fadeIn: 0.08, fadeOut: 0.18, colorStart: [198, 222, 255], colorEnd: [152, 188, 238], sizeEndScale: 1.0, spawnEdge: 'top', parallax: 0.42 },
    ember: { shape: 'spark', blend: 'lighter', rate: 22, count: 84, lifeMin: 2.2, lifeMax: 4.8, sizeMin: 1.8, sizeMax: 4.8, vxMin: -28, vxMax: 28, vyMin: -96, vyMax: -34, gravity: [4, -26], drag: 0.14, turbAmp: 36, turbFreq: 1.9, vortexAmp: 16, rotMin: 0, rotMax: TWO_PI, spinMin: -1.5, spinMax: 1.5, alphaMin: 0.45, alphaMax: 0.95, fadeIn: 0.1, fadeOut: 0.38, colorStart: [255, 214, 118], colorEnd: [255, 86, 36], sizeEndScale: 0.35, spawnEdge: 'bottom', parallax: 0.48 },
  });

  function resolvePresetKey(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (/snow|flake/.test(s)) return 'snow';
    if (/sakura|petal|blossom|leaf/.test(s)) return 'sakura';
    if (/rain|drizzle|storm/.test(s)) return 'rain';
    if (/ember|spark|fire|ash/.test(s)) return 'ember';
    return 'dust';
  }

  function normBlend(raw, fb) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'additive' || s === 'add' || s === 'lighter') return 'lighter';
    if (s === 'screen' || s === 'multiply') return s;
    if (s === 'normal' || s === 'source-over' || s === 'alpha') return 'source-over';
    return fb || 'source-over';
  }

  function normalizeEmitterDef(raw, ow, oh) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const key = resolvePresetKey(s.preset || s.type || s.kind || s.name || s.source);
    const b = BUILTIN_PRESETS[key] || BUILTIN_PRESETS.dust;
    // 来自 Steam WE scene.pkg 的粒子为 Y-up（正 Y 向上，负重力向下），需要统一翻转至 Canvas Y-down
    const isWeYUp = Boolean(s.yUp !== false && (s.source || Array.isArray(s.initializers) || Array.isArray(s.operators) || Array.isArray(s.emitters)));
    const ySign = isWeYUp ? -1 : 1;

    const em = (Array.isArray(s.emitters) && s.emitters[0]) || (s.emitter && typeof s.emitter === 'object' ? s.emitter : {});
    const ini = s.initializer && typeof s.initializer === 'object' ? { ...s.initializer } : {};
    const op = s.operator && typeof s.operator === 'object' ? { ...s.operator } : {};
    let hasVelIni = false, hasGravOp = false;
    let oscAlpha = null, oscPos = null, attract = null;

    if (Array.isArray(s.initializers)) {
      for (const it of s.initializers) {
        const nm = String(it?.name || '').toLowerCase();
        if (nm.includes('lifetime')) { ini.lifeMin = it.min; ini.lifeMax = it.max; }
        else if (nm.includes('size')) { ini.sizeMin = it.min; ini.sizeMax = it.max; }
        else if (nm.includes('velocity')) { ini.velocityMin = it.min; ini.velocityMax = it.max; hasVelIni = true; }
        else if (nm.includes('alpha')) { ini.alphaMin = it.min; ini.alphaMax = it.max; }
        else if (nm.includes('color')) { ini.color = it.min; ini.colorEnd = it.max; }
        else if (nm.includes('angular')) { ini.angularVelocityMin = it.min; ini.angularVelocityMax = it.max; }
        else if (nm.includes('rotation')) { ini.rotationMin = it.min; ini.rotationMax = it.max; }
      }
    }
    if (Array.isArray(s.operators)) {
      for (const it of s.operators) {
        const nm = String(it?.name || '').toLowerCase();
        if (nm.includes('movement')) {
          if (it.gravity !== undefined) { op.gravity = it.gravity; hasGravOp = true; }
          if (it.drag !== undefined) op.drag = it.drag;
        } else if (nm.includes('turbulence')) {
          op.turbulence = { strength: it.speedMax ?? it.speedMin ?? 24, speed: it.scale ?? 1 };
        } else if (nm.includes('vortex')) {
          op.vortex = { strength: it.speedMax ?? it.speedMin ?? 16 };
        } else if (nm.includes('alphafade')) {
          op.alphaFade = { fadeIn: it.fadeInTime, fadeOut: it.fadeOutTime !== undefined ? 1 - it.fadeOutTime : undefined };
        } else if (nm.includes('sizechange')) {
          op.sizeChange = { end: it.endValue ?? 1 };
        } else if (nm.includes('colorchange')) {
          op.colorChange = { start: it.startValue, end: it.endValue };
        } else if (nm.includes('oscillatealpha')) {
          oscAlpha = { freq: cl(it.frequencyMax ?? it.frequencyMin, 0.1, 12, 2), min: cl(it.scaleMin, 0, 1, 0.25), max: cl(it.scaleMax, 0.1, 1, 1) };
        } else if (nm.includes('oscillateposition')) {
          oscPos = { freq: cl(it.frequencyMax ?? it.frequencyMin, 0.1, 12, 1.5), amp: cl(it.scaleMax ?? it.scaleMin, 0, 200, 18) };
        } else if (nm.includes('controlpointattract')) {
          const cpIdx = Math.max(0, Math.round(Number(it.controlPoint) || 0));
          const cp = Array.isArray(s.controlPoints) ? s.controlPoints.find((c) => c.id === cpIdx) || s.controlPoints[cpIdx] : null;
          const off = parseV2(it.origin || cp?.offset, 0, 0);
          attract = {
            scale: cl(it.scale, -500, 500, 60),
            threshold: cl(it.threshold, 20, 4000, 500),
            ox: off[0], oy: off[1] * ySign,
          };
        }
      }
    }

    const lifeMin = cl(ini.lifeMin ?? ini.lifetimeMin ?? s.lifeMin ?? ini.lifetime, 0.25, 25, b.lifeMin);
    const sizeMin = cl(ini.sizeMin ?? s.sizeMin ?? ini.size, 0.8, 96, b.sizeMin);
    const rawV0 = parseV2(ini.velocityMin ?? ini.velMin ?? s.velocityMin, b.vxMin, hasVelIni ? 0 : b.vyMin);
    const rawV1 = parseV2(ini.velocityMax ?? ini.velMax ?? s.velocityMax, b.vxMax, hasVelIni ? 0 : b.vyMax);
    const v0 = [rawV0[0], hasVelIni ? rawV0[1] * ySign : rawV0[1]];
    const v1 = [rawV1[0], hasVelIni ? rawV1[1] * ySign : rawV1[1]];
    const rawG = parseV2(op.gravity ?? s.gravity, b.gravity[0], hasGravOp ? 0 : b.gravity[1]);
    const g = [rawG[0], hasGravOp ? rawG[1] * ySign : rawG[1]];

    let spawnBox = null;
    if (em.origin || em.area || em.size || em.distanceMax || s.origin || s.area) {
      const o = parseV2(s.origin ?? em.origin, ow * 0.5, oh * 0.5);
      const a = parseV2(em.area ?? em.size ?? em.distanceMax ?? s.area, ow, oh);
      const normO = Math.abs(o[0]) <= 1.01 && Math.abs(o[1]) <= 1.01;
      const ny = normO ? o[1] : o[1] / Math.max(1, oh);
      spawnBox = {
        cx: cl(normO ? o[0] : o[0] / Math.max(1, ow), -0.5, 1.5, 0.5),
        cy: cl(isWeYUp ? 1 - ny : ny, -0.5, 1.5, 0.5),
        w: cl(a[0] <= 1.01 ? a[0] : (a[0] * (em.distanceMax ? 2 : 1)) / Math.max(1, ow), 0.02, 2.0, 1),
        h: cl(a[1] <= 1.01 ? a[1] : (a[1] * (em.distanceMax ? 2 : 1)) / Math.max(1, oh), 0.02, 2.0, 1),
      };
    }

    const rType = String(s.renderer?.type || s.shape || b.shape).toLowerCase();
    const isTrail = /spritetrail|ropetrail|rope/.test(rType);
    const tb = op.turbulence && typeof op.turbulence === 'object' ? op.turbulence : null;
    const vx = op.vortex && typeof op.vortex === 'object' ? op.vortex : null;
    const fd = op.alphaFade && typeof op.alphaFade === 'object' ? op.alphaFade : null;
    const sc = op.sizeChange && typeof op.sizeChange === 'object' ? op.sizeChange : null;
    const cc = op.colorChange && typeof op.colorChange === 'object' ? op.colorChange : null;
    const ss = s.renderer?.spritesheet && Array.isArray(s.renderer.spritesheet.frames) && s.renderer.spritesheet.frames.length
      ? s.renderer.spritesheet : null;

    return {
      id: String(s.id || s.name || key), preset: key, isWeYUp,
      shape: isTrail ? 'trail' : (s.shape || b.shape), isTrail,
      trailLen: isTrail ? Math.max(3, Math.min(8, Math.round(cl(s.renderer?.maxLength, 3, 8, 5)))) : 0,
      blend: normBlend(s.renderer?.blending || s.blendMode || s.blend, b.blend),
      texture: String(s.renderer?.textureAsset || s.texture || s.image || s.material || ''),
      spritesheet: ss, texW: Number(s.renderer?.texWidth) || 0, texH: Number(s.renderer?.texHeight) || 0,
      count: Math.max(4, Math.min(MAX_SCENE_PARTICLES, Math.round(cl(s.maxCount ?? s.count ?? em.maxCount ?? em.count, 4, MAX_SCENE_PARTICLES, b.count)))),
      rate: cl(s.rate ?? em.rate, 1, 180, b.rate),
      lifeMin, lifeMax: Math.max(lifeMin, cl(ini.lifeMax ?? ini.lifetimeMax ?? s.lifeMax ?? ini.lifetime, lifeMin, 30, b.lifeMax)),
      sizeMin, sizeMax: Math.max(sizeMin, cl(ini.sizeMax ?? s.sizeMax ?? ini.size, sizeMin, 128, b.sizeMax)),
      vxMin: Math.min(v0[0], v1[0]), vxMax: Math.max(v0[0], v1[0]),
      vyMin: Math.min(v0[1], v1[1]), vyMax: Math.max(v0[1], v1[1]),
      gx: g[0], gy: g[1], drag: cl(op.drag ?? s.drag, 0, 2.5, b.drag),
      turbAmp: cl(tb ? (tb.strength ?? tb.scale) : (op.turbulence ?? s.turbulence), 0, 240, b.turbAmp),
      turbFreq: cl(tb ? tb.speed : s.turbulenceFreq, 0.1, 8, b.turbFreq),
      vortexAmp: cl(vx ? vx.strength : (op.vortex ?? s.vortex), -180, 180, b.vortexAmp),
      vortexCx: cl(vx?.center?.[0], 0, 1, 0.5), vortexCy: cl(vx?.center?.[1], 0, 1, 0.5),
      oscAlpha, oscPos, attract,
      rotMin: cl(ini.rotationMin, -TWO_PI, TWO_PI, b.rotMin), rotMax: cl(ini.rotationMax, -TWO_PI, TWO_PI, b.rotMax),
      spinMin: cl(ini.angularVelocityMin, -8, 8, b.spinMin), spinMax: cl(ini.angularVelocityMax, -8, 8, b.spinMax),
      alphaMin: cl(ini.alphaMin ?? s.alphaMin ?? s.alpha, 0.05, 1, b.alphaMin),
      alphaMax: cl(ini.alphaMax ?? s.alphaMax ?? s.alpha, 0.05, 1, b.alphaMax),
      fadeIn: cl(fd ? fd.fadeIn : s.fadeIn, 0, 0.5, b.fadeIn),
      fadeOut: cl(fd ? fd.fadeOut : s.fadeOut, 0, 0.6, b.fadeOut),
      sizeEndScale: cl(sc ? sc.end : s.sizeEndScale, 0.1, 3, b.sizeEndScale),
      colorStart: parseRgb(cc?.start ?? ini.color ?? s.color, b.colorStart),
      colorEnd: parseRgb(cc?.end ?? ini.colorEnd ?? s.colorEnd ?? ini.color ?? s.color, b.colorEnd),
      spawnEdge: s.spawnEdge || b.spawnEdge, spawnBox,
      parallax: Array.isArray(s.parallaxDepth) ? cl(s.parallaxDepth[0], 0, 2, b.parallax) : cl(s.parallaxDepth ?? s.parallax, 0, 2, b.parallax),
    };
  }

  function normalizeParticlePresets(list, ortho) {
    if (!Array.isArray(list) || !list.length) return [];
    const ow = Math.max(1, Number(ortho?.width) || 1920), oh = Math.max(1, Number(ortho?.height) || 1080);
    const defs = [];
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].visible === false) continue;
      defs.push(normalizeEmitterDef(list[i], ow, oh));
    }
    let total = 0;
    for (let i = 0; i < defs.length; i++) total += defs[i].count;
    if (total > MAX_SCENE_PARTICLES) {
      const sc = MAX_SCENE_PARTICLES / total;
      let rem = MAX_SCENE_PARTICLES;
      for (let i = 0; i < defs.length; i++) {
        const alloc = i === defs.length - 1 ? Math.max(1, rem) : Math.max(1, Math.min(rem - (defs.length - 1 - i), Math.floor(defs[i].count * sc)));
        defs[i].count = alloc; rem -= alloc;
      }
    }
    return defs;
  }

  function joinAsset(baseUrl, rel) {
    const s = String(rel || '').trim();
    if (!s || s.startsWith('__builtin:')) return '';
    if (/^(?:https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/|blob:|data:image\/)/i.test(s)) return s;
    const base = String(baseUrl || '').trim();
    if (!base) return '';
    const qi = base.indexOf('?'), head = (qi >= 0 ? base.slice(0, qi) : base).replace(/\/+$/, ''), q = qi >= 0 ? base.slice(qi) : '';
    const clean = s.replace(/^\/+/, '').replace(/\\/g, '/');
    return clean.includes('..') ? '' : `${head}/${clean}${q}`;
  }

  function pickSpriteFrame(ss, age) {
    if (!ss || !Array.isArray(ss.frames) || !ss.frames.length) return null;
    let total = 0;
    for (let i = 0; i < ss.frames.length; i++) total += Math.max(0.01, ss.frames[i].frametime || 0.1);
    let t = total > 0 ? (age % total) : 0;
    for (let i = 0; i < ss.frames.length; i++) {
      const ft = Math.max(0.01, ss.frames[i].frametime || 0.1);
      if (t <= ft) return ss.frames[i];
      t -= ft;
    }
    return ss.frames[0];
  }

  function createSceneParticleLayer(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || win?.document || (typeof document !== 'undefined' ? document : null);
    const maxCap = Math.max(1, Math.min(MAX_SCENE_PARTICLES, Math.floor(Number(opts.maxParticles) || MAX_SCENE_PARTICLES)));
    const maxDpr = cl(opts.maxDpr, 0.5, 2, 1.5);

    let canvas = opts.canvas || null, ownsCanvas = false;
    if (!canvas && doc?.createElement) {
      canvas = doc.createElement('canvas');
      canvas.id = PARTICLE_CANVAS_ID;
      canvas.className = 'ag-prism-wp-scene-particles';
      canvas.setAttribute?.('aria-hidden', 'true');
      canvas.setAttribute?.('data-ag-owned', '1');
      if (canvas.style) Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'block' });
      opts.container?.appendChild?.(canvas);
      ownsCanvas = true;
    }

    let ctx = null;
    try { ctx = canvas?.getContext?.('2d') || null; } catch { ctx = null; }
    let width = Math.max(1, Number(opts.width) || Number(canvas?.clientWidth) || Number(win?.innerWidth) || 1280);
    let height = Math.max(1, Number(opts.height) || Number(canvas?.clientHeight) || Number(win?.innerHeight) || 720);
    let orthoW = Math.max(1, Number(opts.ortho?.width) || 1920);
    let orthoH = Math.max(1, Number(opts.ortho?.height) || 1080);
    let dpr = cl(opts.dpr ?? win?.devicePixelRatio, 1, maxDpr, 1);
    let destroyed = false, paused = false, reducedMotion = false, eco = false;
    let pointerX = 0, pointerY = 0, yieldShiftX = 0, lastTimeMs = 0, configSig = '';
    let emitters = [], particles = [], emitAccum = [], assetBaseUrl = '', extTexMap = null;
    const localTex = new Map();

    const applySize = () => {
      if (!canvas || destroyed) return;
      const bw = Math.max(1, Math.round(width * dpr)), bh = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
    };

    function resize(w, h, nextDpr) {
      if (destroyed) return;
      width = Math.max(1, Math.round(Number(w) || width));
      height = Math.max(1, Math.round(Number(h) || height));
      dpr = cl(nextDpr !== undefined ? nextDpr : dpr, 1, maxDpr, dpr);
      applySize();
    }

    function clear() {
      if (!ctx || !canvas) return;
      try { ctx.setTransform?.(1, 0, 0, 1, 0, 0); ctx.clearRect?.(0, 0, canvas.width || width, canvas.height || height); } catch {}
    }

    function getTex(key) {
      if (!key) return null;
      if (extTexMap) { const ex = typeof extTexMap.get === 'function' ? extTexMap.get(key) : extTexMap[key]; if (ex) return ex; }
      if (localTex.has(key)) { const r = localTex.get(key); return r?.ready ? r.img : null; }
      const url = joinAsset(assetBaseUrl, key), Img = win?.Image || (typeof Image === 'function' ? Image : null);
      if (!url || !Img) return null;
      const rec = { img: null, ready: false };
      localTex.set(key, rec);
      try {
        const img = new Img(); img.crossOrigin = 'anonymous';
        img.onload = () => { if (!destroyed) rec.ready = true; };
        img.onerror = () => { rec.ready = false; };
        img.src = url; rec.img = img;
      } catch {}
      return null;
    }

    function spawnOne(emIdx, prewarm) {
      if (particles.length >= maxCap) return null;
      const em = emitters[emIdx];
      if (!em) return null;
      let x = rnd(0, width), y = rnd(0, height);
      if (em.spawnBox) {
        x = (em.spawnBox.cx + rnd(-0.5, 0.5) * em.spawnBox.w) * width;
        y = (em.spawnBox.cy + rnd(-0.5, 0.5) * em.spawnBox.h) * height;
      } else if (prewarm <= 0) {
        if (em.spawnEdge === 'top') { x = rnd(-40, width + 40); y = rnd(-32, -4); }
        else if (em.spawnEdge === 'top-right') {
          if (Math.random() < 0.65) { x = rnd(0, width + 60); y = rnd(-36, -4); }
          else { x = rnd(width + 4, width + 36); y = rnd(0, height * 0.7); }
        } else if (em.spawnEdge === 'bottom') { x = rnd(0, width); y = rnd(height + 4, height + 28); }
      }
      const life = rnd(em.lifeMin, em.lifeMax);
      const p = {
        emIdx, x, y, vx: rnd(em.vxMin, em.vxMax), vy: rnd(em.vyMin, em.vyMax),
        age: prewarm > 0 ? life * prewarm : 0, life, size: rnd(em.sizeMin, em.sizeMax),
        alpha: rnd(em.alphaMin, em.alphaMax), rot: rnd(em.rotMin, em.rotMax),
        spin: rnd(em.spinMin, em.spinMax), phase: rnd(0, TWO_PI),
        trail: em.isTrail ? [[x, y]] : null,
      };
      particles.push(p);
      return p;
    }

    function configure(cfg = {}) {
      if (destroyed || !cfg || typeof cfg !== 'object') return;
      if (cfg.paused !== undefined) paused = Boolean(cfg.paused);
      if (cfg.reducedMotion !== undefined) reducedMotion = Boolean(cfg.reducedMotion);
      if (cfg.eco !== undefined) eco = Boolean(cfg.eco);
      if (cfg.assetBaseUrl !== undefined) assetBaseUrl = String(cfg.assetBaseUrl || '');
      if (cfg.texMap !== undefined) extTexMap = cfg.texMap;
      if (cfg.pointer && typeof cfg.pointer === 'object') {
        pointerX = cl(cfg.pointer.nx ?? cfg.pointer.x, -1, 1, pointerX);
        pointerY = cl(cfg.pointer.ny ?? cfg.pointer.y, -1, 1, pointerY);
      }
      if (cfg.yieldShiftX !== undefined) yieldShiftX = cl(cfg.yieldShiftX, -0.5, 0.5, 0);
      if (cfg.ortho && typeof cfg.ortho === 'object') {
        orthoW = Math.max(1, Number(cfg.ortho.width) || orthoW);
        orthoH = Math.max(1, Number(cfg.ortho.height) || orthoH);
      }
      if (cfg.viewport && typeof cfg.viewport === 'object') resize(cfg.viewport.width, cfg.viewport.height, cfg.viewport.dpr);
      if (cfg.particles !== undefined) {
        let sig = ''; try { sig = JSON.stringify(cfg.particles); } catch { sig = String(Date.now()); }
        if (sig !== configSig) {
          configSig = sig;
          emitters = normalizeParticlePresets(cfg.particles, cfg.ortho);
          let tot = 0; for (let i = 0; i < emitters.length; i++) tot += emitters[i].count;
          if (tot > maxCap) { const sc = maxCap / tot; for (let i = 0; i < emitters.length; i++) emitters[i].count = Math.max(1, Math.floor(emitters[i].count * sc)); }
          emitAccum = emitters.map(() => 0);
          particles = [];
          for (let i = 0; i < emitters.length; i++) {
            const seed = Math.min(emitters[i].count, Math.max(4, Math.round(emitters[i].count * 0.45)));
            for (let j = 0; j < seed; j++) spawnOne(i, rnd(0.05, 0.85));
          }
          lastTimeMs = 0;
        }
      }
      if (paused || eco || reducedMotion) { lastTimeMs = 0; if (eco) clear(); }
    }

    function drawOne(p, em, tN, a, sz, ox, oy) {
      const r = Math.round(lerp(em.colorStart[0], em.colorEnd[0], tN));
      const g = Math.round(lerp(em.colorStart[1], em.colorEnd[1], tN));
      const b = Math.round(lerp(em.colorStart[2], em.colorEnd[2], tN));
      const x = p.x + ox, y = p.y + oy, tex = em.texture ? getTex(em.texture) : null;
      ctx.globalCompositeOperation = em.blend;

      if (em.isTrail && p.trail && p.trail.length >= 2) {
        const lw = Math.max(1, Math.min(8, sz * 0.35));
        ctx.save?.();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(${r},${g},${b},${(a * 0.35).toFixed(3)})`;
        ctx.lineWidth = lw;
        ctx.beginPath?.();
        ctx.moveTo?.(p.trail[0][0] + ox, p.trail[0][1] + oy);
        for (let k = 1; k < p.trail.length; k++) ctx.lineTo?.(p.trail[k][0] + ox, p.trail[k][1] + oy);
        ctx.stroke?.();
        ctx.strokeStyle = `rgba(${Math.min(255, r + 48)},${Math.min(255, g + 48)},${Math.min(255, b + 48)},${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(1, lw * 0.5);
        ctx.beginPath?.();
        ctx.moveTo?.(p.trail[0][0] + ox, p.trail[0][1] + oy);
        for (let k = 1; k < p.trail.length; k++) ctx.lineTo?.(p.trail[k][0] + ox, p.trail[k][1] + oy);
        ctx.stroke?.();
        if (tex && typeof ctx.drawImage === 'function') {
          const hr = Math.max(2, Math.min(12, lw * 1.5));
          ctx.globalAlpha = a * 0.65;
          ctx.drawImage(tex, x - hr, y - hr, hr * 2, hr * 2);
        }
        ctx.restore?.();
        return;
      }
      if (tex && typeof ctx.drawImage === 'function') {
        ctx.save?.(); ctx.globalAlpha = a; ctx.translate?.(x, y); if (p.rot) ctx.rotate?.(p.rot);
        const fr = em.spritesheet ? pickSpriteFrame(em.spritesheet, p.age) : null;
        if (fr && fr.width > 0 && fr.height > 0) {
          const sx = Math.max(0, fr.x), sy = Math.max(0, fr.y);
          ctx.drawImage(tex, sx, sy, fr.width, fr.height, -sz, -sz, sz * 2, sz * 2);
        } else {
          ctx.drawImage(tex, -sz, -sz, sz * 2, sz * 2);
        }
        ctx.restore?.(); return;
      }
      if (em.shape === 'rain') {
        const len = Math.max(10, Math.hypot(p.vx, p.vy) * 0.036), ang = Math.atan2(p.vy, p.vx);
        ctx.strokeStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`; ctx.lineWidth = Math.max(0.9, sz);
        ctx.beginPath?.(); ctx.moveTo?.(x, y); ctx.lineTo?.(x - Math.cos(ang) * len, y - Math.sin(ang) * len); ctx.stroke?.(); return;
      }
      if (em.shape === 'petal') {
        ctx.save?.(); ctx.translate?.(x, y); ctx.rotate?.(p.rot);
        const wb = 0.55 + 0.45 * Math.abs(Math.cos(p.age * 2.1 + p.phase));
        ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`; ctx.beginPath?.();
        if (typeof ctx.ellipse === 'function') ctx.ellipse(0, 0, sz, sz * 0.52 * wb, 0, 0, TWO_PI); else ctx.arc?.(0, 0, sz * 0.7, 0, TWO_PI);
        ctx.fill?.(); ctx.restore?.(); return;
      }
      const softNoTex = !tex && em.shape === 'soft';
      const da = softNoTex ? a * 0.45 : a;
      if (typeof ctx.createRadialGradient === 'function') {
        const rad = Math.max(0.5, sz * (em.shape === 'spark' ? 1.4 : (softNoTex ? 0.55 : 1.65)));
        const gr = ctx.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(${r},${g},${b},${da.toFixed(3)})`);
        gr.addColorStop(0.45, `rgba(${r},${g},${b},${(da * 0.48).toFixed(3)})`);
        gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = gr; ctx.beginPath?.(); ctx.arc?.(x, y, rad, 0, TWO_PI); ctx.fill?.();
      } else {
        const rad = Math.max(0.5, softNoTex ? sz * 0.55 : sz);
        ctx.fillStyle = `rgba(${r},${g},${b},${da.toFixed(3)})`; ctx.beginPath?.(); ctx.arc?.(x, y, rad, 0, TWO_PI); ctx.fill?.();
      }
    }

    function stepAndRender(nowMs) {
      if (destroyed || paused || eco || reducedMotion || !emitters.length) return 0;
      const tMs = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
      const dt = lastTimeMs > 0 ? cl((tMs - lastTimeMs) / 1000, 0.001, 0.08, 0.033) : 0.033;
      lastTimeMs = tMs;
      const orthoScale = cl(Math.min(width / Math.max(1, orthoW), height / Math.max(1, orthoH)), 0.1, 4, 1);
      for (let i = 0; i < emitters.length; i++) {
        emitAccum[i] = (emitAccum[i] || 0) + emitters[i].rate * dt;
        const want = Math.floor(emitAccum[i]);
        if (want > 0) {
          emitAccum[i] -= want;
          let cur = 0; for (let k = 0; k < particles.length; k++) if (particles[k].emIdx === i) cur++;
          for (let k = 0; k < want && cur < emitters[i].count && particles.length < maxCap; k++, cur++) spawnOne(i, 0);
        }
      }
      if (ctx && canvas) { applySize(); ctx.setTransform?.(dpr, 0, 0, dpr, 0, 0); ctx.clearRect?.(0, 0, width, height); }
      const tSec = tMs * 0.001, shiftX = yieldShiftX * width;
      let wIdx = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i], em = emitters[p.emIdx];
        if (!em) continue;
        p.age += dt; if (p.age >= p.life) continue;
        p.vx += em.gx * dt; p.vy += em.gy * dt;
        if (em.turbAmp > 0) {
          const ang = p.phase + tSec * em.turbFreq + p.y * 0.006;
          p.vx += Math.cos(ang) * em.turbAmp * dt; p.vy += Math.sin(ang * 0.8) * em.turbAmp * 0.45 * dt;
        }
        if (em.vortexAmp !== 0) {
          const dx = p.x - em.vortexCx * width, dy = p.y - em.vortexCy * height, d = Math.max(40, Math.hypot(dx, dy));
          const sw = (em.vortexAmp * 120) / (d + 120);
          p.vx += (-dy / d) * sw * dt; p.vy += (dx / d) * sw * dt;
        }
        if (em.attract) {
          const cx = (em.spawnBox ? em.spawnBox.cx * width : width * 0.5) + em.attract.ox * orthoScale;
          const cy = (em.spawnBox ? em.spawnBox.cy * height : height * 0.5) + em.attract.oy * orthoScale;
          const dx = cx - p.x, dy = cy - p.y, d = Math.max(20, Math.hypot(dx, dy)), thr = em.attract.threshold * orthoScale;
          if (d < thr) {
            const pull = em.attract.scale * (1 - d / thr) * dt;
            p.vx += (dx / d) * pull; p.vy += (dy / d) * pull;
          }
        }
        if (em.drag > 0) { const dm = Math.max(0.2, 1 - em.drag * dt); p.vx *= dm; p.vy *= dm; }
        p.x += p.vx * dt * orthoScale; p.y += p.vy * dt * orthoScale; p.rot += p.spin * dt;
        if (em.oscPos) {
          const ph = p.age * em.oscPos.freq * TWO_PI + p.phase;
          p.x += Math.cos(ph) * em.oscPos.amp * dt * orthoScale; p.y += Math.sin(ph) * em.oscPos.amp * 0.5 * dt * orthoScale;
        }
        if (p.trail) {
          p.trail.push([p.x, p.y]);
          if (p.trail.length > em.trailLen) p.trail.shift();
        }
        if (p.x < -120 || p.x > width + 120 || p.y < -120 || p.y > height + 120) continue;
        const tN = cl(p.age / p.life, 0, 1, 0);
        const env = em.fadeIn > 0 && tN < em.fadeIn ? tN / em.fadeIn : (em.fadeOut > 0 && tN > 1 - em.fadeOut ? Math.max(0, (1 - tN) / em.fadeOut) : 1);
        const oscA = em.oscAlpha ? lerp(em.oscAlpha.min, em.oscAlpha.max, 0.5 + 0.5 * Math.sin(p.age * em.oscAlpha.freq * TWO_PI + p.phase)) : 1;
        const a = cl(p.alpha * env * oscA, 0, 1, 0), sz = Math.max(0.6, p.size * lerp(1, em.sizeEndScale, tN) * orthoScale);
        if (ctx && a > 0.01) drawOne(p, em, tN, a, sz, -pointerX * 18 * em.parallax + shiftX * (0.35 + em.parallax * 0.5), -pointerY * 14 * em.parallax);
        particles[wIdx++] = p;
      }
      particles.length = wIdx;
      if (ctx) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      return wIdx;
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true; paused = true; emitters = []; particles = []; emitAccum = []; extTexMap = null; localTex.clear(); clear();
      if (canvas) { try { canvas.width = 0; canvas.height = 0; } catch {} if (ownsCanvas) try { canvas.remove?.(); } catch {} canvas = null; }
      ctx = null;
    }

    applySize();
    return {
      configure, stepAndRender, resize, clear, destroy, getCanvas: () => canvas,
      getStats: () => ({
        activeCount: particles.length, maxParticles: maxCap, emitterCount: emitters.length,
        orthoScale: cl(Math.min(width / Math.max(1, orthoW), height / Math.max(1, orthoH)), 0.1, 4, 1),
        paused: paused || eco || reducedMotion, destroyed,
      }),
    };
  }

  const exported = Object.freeze({ MAX_SCENE_PARTICLES, PARTICLE_CANVAS_ID, BUILTIN_PRESETS, normalizeParticlePresets, createSceneParticleLayer });
  G.__agPrismSceneParticles = exported;
  if (typeof window !== 'undefined') window.__agPrismSceneParticles = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
