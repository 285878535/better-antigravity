// Obsidian Prism — Channel 21 Steam Scene 纯自研 WebGL2 双层场景渲染引擎
// Layer 1: 分层混合(normal/additive/screen/multiply) + cover/contain + 2.5D 视差 + 主体避让
// Layer 2: shake/sway/foliage、waterwaves/waterripple、scroll、pulse/tint 原生 GLSL + 优雅回退
// 30fps 节流、0fps 休眠、永久静音(0 audio)、preserveDrawingBuffer: false、完整 GL/Video 销毁
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const SCENE_CANVAS_ID = 'ag-prism-wp-scene-canvas';
  const TARGET_FPS = 30;
  const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
  const WEBGL_CONTEXT_OPTS = Object.freeze({
    alpha: true, antialias: true, preserveDrawingBuffer: false, powerPreference: 'default',
  });

  const cl = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : n > hi ? hi : n) : fb; };
  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isSafeUrl = (u) => /^(?:https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/|blob:|data:image\/)/i.test(String(u || '').trim());

  function joinAssetUrl(baseUrl, relPath) {
    const rel = String(relPath || '').trim();
    if (!rel) return '';
    if (isSafeUrl(rel)) return rel;
    const base = String(baseUrl || '').trim();
    if (!base || !isSafeUrl(base)) return '';
    const qi = base.indexOf('?'), head = (qi >= 0 ? base.slice(0, qi) : base).replace(/\/+$/, ''), q = qi >= 0 ? base.slice(qi) : '';
    const clean = rel.replace(/^\/+/, '').replace(/\\/g, '/');
    return clean.includes('..') ? '' : `${head}/${clean}${q}`;
  }

  function parseV2(raw, fx, fy) {
    if (Array.isArray(raw) && raw.length >= 2) return [cl(raw[0], -1e6, 1e6, fx), cl(raw[1], -1e6, 1e6, fy)];
    if (isObj(raw)) return [cl(raw.x, -1e6, 1e6, fx), cl(raw.y, -1e6, 1e6, fy)];
    if (typeof raw === 'string') { const p = raw.trim().split(/[\s,]+/).map(Number); if (p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) return [p[0], p[1]]; }
    if (typeof raw === 'number' && Number.isFinite(raw)) return [raw, raw];
    return [fx, fy];
  }

  function parseV3(raw, fb) {
    if (Array.isArray(raw) && raw.length >= 3) {
      const s = raw[0] > 1 || raw[1] > 1 || raw[2] > 1 ? 1 / 255 : 1;
      return [cl(raw[0] * s, 0, 1, fb[0]), cl(raw[1] * s, 0, 1, fb[1]), cl(raw[2] * s, 0, 1, fb[2])];
    }
    if (typeof raw === 'string') {
      const hx = /^#([0-9a-f]{6})$/i.exec(raw.trim());
      if (hx) { const n = parseInt(hx[1], 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
      const p = raw.trim().split(/[\s,]+/).map(Number).filter(Number.isFinite);
      if (p.length >= 3) return parseV3(p, fb);
    }
    return fb.slice();
  }

  // 严格按序销毁 <video>：cancelVideoFrameCallback -> pause -> removeAttribute('src') -> load -> remove
  function destroyVideoStrict(v) {
    if (!v) return;
    try { if (v.__agSceneRvfc && typeof v.cancelVideoFrameCallback === 'function') v.cancelVideoFrameCallback(v.__agSceneRvfc); v.__agSceneRvfc = 0; } catch {}
    try { v.pause?.(); } catch {}
    try { v.removeAttribute?.('src'); } catch {}
    try { v.src = ''; } catch {}
    try { v.load?.(); } catch {}
    try { v.remove?.(); } catch {}
  }

  const VERT_300 = `#version 300 es
precision highp float;
in vec2 aPos;in vec2 aUv;
uniform vec2 uViewport,uOrtho,uOrigin,uSize,uScale,uParallaxDepth,uPointer;
uniform float uFitContain,uAngle,uYieldShiftX;
out vec2 vUv;
void main(){
  float sx=uViewport.x/max(1.0,uOrtho.x),sy=uViewport.y/max(1.0,uOrtho.y);
  float fit=uFitContain>0.5?min(sx,sy):max(sx,sy);
  vec2 loc=aPos*(uSize*uScale)*0.5;
  float c=cos(uAngle),s=sin(uAngle);
  vec2 rot=vec2(loc.x*c-loc.y*s,loc.x*s+loc.y*c);
  vec2 pShift=vec2(-uPointer.x*28.0*uParallaxDepth.x,uPointer.y*20.0*uParallaxDepth.y);
  vec2 yShift=vec2(uYieldShiftX*uOrtho.x*(0.45+0.55*abs(uParallaxDepth.x)),0.0);
  vec2 ndc=(((uOrigin-uOrtho*0.5)+rot+pShift+yShift)*fit)/(uViewport*0.5);
  gl_Position=vec4(ndc.x,-ndc.y,0.0,1.0);
  vUv=aUv;
}`;

  const FRAG_300 = `#version 300 es
precision highp float;
uniform sampler2D uMainTex,uMaskTex,uNormalTex;
uniform float uTime,uAlpha;
uniform int uBlendMode;
uniform vec4 uShake,uWater,uScroll,uPulse;
uniform vec3 uTintColor;
in vec2 vUv;
out vec4 fragColor;
void main(){
  vec2 uv=vUv;
  float m=texture(uMaskTex,clamp(vUv,0.0,1.0)).r;
  if(uShake.x>0.0001){
    float wx=sin(uTime*uShake.y+vUv.y*uShake.z+uShake.w);
    float wy=cos(uTime*uShake.y*0.72+vUv.x*uShake.z*0.8+uShake.w);
    uv+=vec2(wx,wy*0.45)*uShake.x*m;
  }
  float wSpec=0.0;
  if(uWater.x>0.0001){
    vec2 n1=fract(vUv*uWater.z+vec2(uTime*uWater.y*0.14,-uTime*uWater.y*0.09));
    vec2 n2=fract(vUv*uWater.z*1.37+vec2(-uTime*uWater.y*0.11,uTime*uWater.y*0.13));
    vec2 no=uWater.w>0.5?((texture(uNormalTex,n1).rg+texture(uNormalTex,n2).rg)*1.0-1.0)
      :vec2(sin(vUv.y*26.0*uWater.z+uTime*uWater.y*2.4+vUv.x*9.0),cos(vUv.x*22.0*uWater.z-uTime*uWater.y*1.9+vUv.y*11.0))*0.5;
    uv+=no*uWater.x*m;
    wSpec=max(0.0,no.x+no.y)*uWater.x*4.5*m;
  }
  uv=uScroll.z>0.5?fract(uv+vec2(uScroll.x,uScroll.y)*uTime*mix(1.0,m,uScroll.w)):clamp(uv,0.001,0.999);
  vec4 tx=texture(uMainTex,uv);
  vec3 col=tx.rgb+vec3(wSpec*0.18);
  if(uPulse.x>0.0001)col*=uPulse.z+sin(uTime*uPulse.y)*uPulse.x*m;
  if(uPulse.w>0.001)col=mix(col,col*uTintColor,clamp(uPulse.w*m,0.0,1.0));
  float a=clamp(tx.a*uAlpha,0.0,1.0);
  if(uBlendMode==2)fragColor=vec4(col*a,a);
  else if(uBlendMode==3)fragColor=vec4(mix(vec3(1.0),col,a),a);
  else fragColor=vec4(col,a);
}`;

  const VERT_100 = VERT_300.replace('#version 300 es\n', '').replace('in vec2 aPos;in vec2 aUv;', 'attribute vec2 aPos;attribute vec2 aUv;').replace('out vec2 vUv;', 'varying vec2 vUv;');
  const FRAG_100 = FRAG_300.replace('#version 300 es\n', '').replace('in vec2 vUv;', 'varying vec2 vUv;').replace('out vec4 fragColor;\n', '').replace(/texture\(/g, 'texture2D(').replace(/fragColor=/g, 'gl_FragColor=');

  function compileProgram(gl, vSrc, fSrc) {
    const mk = (t, s) => {
      const sh = gl.createShader(t); if (!sh) return null;
      gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { try { gl.deleteShader(sh); } catch {} return null; }
      return sh;
    };
    const vs = mk(gl.VERTEX_SHADER, vSrc), fs = mk(gl.FRAGMENT_SHADER, fSrc);
    if (!vs || !fs) { if (vs) try { gl.deleteShader(vs); } catch {} if (fs) try { gl.deleteShader(fs); } catch {} return null; }
    const p = gl.createProgram();
    if (!p) { try { gl.deleteShader(vs); gl.deleteShader(fs); } catch {} return null; }
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    try { gl.deleteShader(vs); gl.deleteShader(fs); } catch {}
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { try { gl.deleteProgram(p); } catch {} return null; }
    return p;
  }

  function makeSolidTex(gl, r, g, b, a) {
    const tex = gl.createTexture(); if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
    return tex;
  }

  function parseBlend(raw) {
    const s = String(raw || 'normal').trim().toLowerCase();
    return (s === 'additive' || s === 'add' || s === 'lighter') ? 1 : s === 'screen' ? 2 : (s === 'multiply' || s === 'mul') ? 3 : 0;
  }

  function extractEffects(rawList, extraUnsup) {
    const o = { shake: [0, 1.4, 7, 0], water: [0, 1, 2, 0], scroll: [0, 0, 0, 0], pulse: [0, 1.2, 1, 0], tintColor: [1, 1, 1], maskPath: '', normalPath: '', unsupported: Array.isArray(extraUnsup) ? extraUnsup.slice() : [] };
    if (!Array.isArray(rawList)) return o;
    for (let i = 0; i < rawList.length; i++) {
      const fx = rawList[i]; if (!isObj(fx) || fx.visible === false || fx.enabled === false) continue;
      const p0 = (Array.isArray(fx.passes) && isObj(fx.passes[0]?.params)) ? { ...fx.passes[0].params, ...fx } : fx;
      const type = String(fx.type || fx.name || fx.effect || '').trim().toLowerCase();
      const mk = String(fx.maskAsset || fx.mask || fx.maskTexture || fx.opacityMask || '').trim();
      const nm = String(fx.normalAsset || fx.normalMap || fx.flowMap || fx.normalTexture || '').trim();
      if (mk && !o.maskPath) o.maskPath = mk;
      if (nm && !o.normalPath) o.normalPath = nm;
      if (/shake|sway|swing|foliage|wind/.test(type)) {
        o.shake[0] = Math.max(o.shake[0], cl(p0.strength ?? p0.amplitude ?? p0.amount, 0.0005, 0.06, 0.008));
        o.shake[1] = cl(p0.speed ?? p0.rate, 0.1, 12, 1.6);
        o.shake[2] = cl(p0.frequency ?? p0.freq ?? p0.scale, 1, 40, 7.5);
        o.shake[3] = cl(p0.phase ?? i * 1.1, 0, 6.283, i * 1.1);
      } else if (/waterwaves|waterripple|ripple|water/.test(type)) {
        o.water[0] = Math.max(o.water[0], cl(p0.strength ?? p0.scale ?? p0.amplitude, 0.001, 0.05, 0.01));
        o.water[1] = cl(p0.speed, 0.1, 10, 1.1);
        o.water[2] = cl(p0.tiling ?? p0.freq ?? p0.waveScale, 0.3, 12, 2.2);
      } else if (/scroll/.test(type)) {
        const sp = parseV2(p0.speed ?? [p0.speedX ?? p0.speedx ?? p0.x, p0.speedY ?? p0.speedy ?? p0.y], 0.03, 0);
        o.scroll = [cl(sp[0], -2, 2, 0.03), cl(sp[1], -2, 2, 0), 1, mk ? 1 : 0];
      } else if (/pulse|tint|glow|breathe/.test(type)) {
        if (/pulse|glow|breathe/.test(type) || p0.pulseAmp !== undefined || p0.amplitude !== undefined) {
          o.pulse[0] = Math.max(o.pulse[0], cl(p0.amplitude ?? p0.pulseAmp ?? p0.amount, 0.01, 0.6, 0.12));
          o.pulse[1] = cl(p0.speed, 0.1, 12, 1.4); o.pulse[2] = cl(p0.base ?? p0.brightness, 0.4, 1.5, 1.0);
        }
        if (p0.color || p0.tint || /tint/.test(type)) { o.tintColor = parseV3(p0.color || p0.tint, [1, 1, 1]); o.pulse[3] = cl(p0.tintMix ?? p0.mix ?? p0.alpha, 0, 1, 0.45); }
      } else if (type) o.unsupported.push(type);
    }
    return o;
  }

  function normalizeSceneBundle(rawBundle, assetBaseUrl) {
    const b = isObj(rawBundle) ? rawBundle : {}, or = isObj(b.ortho) ? b.ortho : {};
    const ow = cl(or.width ?? b.width, 64, 16384, 1920), oh = cl(or.height ?? b.height, 64, 16384, 1080);
    const clearColor = parseV3(b.clearColor || b.backgroundColor, [0.043, 0.043, 0.055]);
    const rawLayers = Array.isArray(b.layers) ? b.layers : (Array.isArray(b.objects) ? b.objects : []);
    const layers = [], unsup = Array.isArray(b.unsupportedEffects) ? b.unsupportedEffects.slice() : [];
    for (let i = 0; i < rawLayers.length; i++) {
      const l = rawLayers[i]; if (!isObj(l) || l.visible === false || l.kind === 'sound' || l.type === 'sound' || l.audio) continue;
      const srcPath = String(l.video || l.asset || l.image || l.texture || l.src || l.file || '').trim();
      if (/\.mdl$/i.test(srcPath)) { unsup.push(`mdl:${l.name || i}`); continue; }
      const url = joinAssetUrl(assetBaseUrl, srcPath); if (!url) continue;
      const rawAng = Array.isArray(l.angles) ? Number(l.angles[2]) : Number(l.rotation ?? l.angle ?? 0);
      const fx = extractEffects(l.effects, l.unsupportedEffects);
      for (let u = 0; u < fx.unsupported.length; u++) unsup.push(fx.unsupported[u]);
      layers.push({
        id: String(l.id || l.name || `layer-${i}`),
        zIndex: Number.isFinite(Number(l.zIndex ?? l.order)) ? Number(l.zIndex ?? l.order) : i, orderIndex: i,
        url, isVideo: Boolean(l.isMp4 || l.video || /\.(?:mp4|webm)(?:$|\?)/i.test(srcPath)),
        origin: parseV2(l.origin ?? l.position, ow * 0.5, oh * 0.5), size: parseV2(l.size, ow, oh),
        scale: parseV2(l.scale, 1, 1), angle: Number.isFinite(rawAng) ? (Math.abs(rawAng) > 6.3 ? (rawAng * Math.PI) / 180 : rawAng) : 0,
        alpha: cl(l.alpha ?? l.opacity, 0, 1, 1), blendMode: parseBlend(l.blendMode ?? l.blend ?? l.blending),
        parallaxDepth: parseV2(l.parallaxDepth ?? l.parallax, 0.15, 0.15), fx,
        maskUrl: fx.maskPath ? joinAssetUrl(assetBaseUrl, fx.maskPath) : '',
        normalUrl: fx.normalPath ? joinAssetUrl(assetBaseUrl, fx.normalPath) : '',
        tex: null, maskTex: null, normalTex: null, videoEl: null, imgEl: null, texReady: false, videoDirty: false,
      });
    }
    layers.sort((a, c) => (a.zIndex - c.zIndex) || (a.orderIndex - c.orderIndex));
    return { ortho: { width: ow, height: oh }, clearColor, layers, particles: Array.isArray(b.particles) ? b.particles : [], unsupportedEffects: unsup };
  }

  const activeInstances = new Set();

  function createSceneStage(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || win?.document || (typeof document !== 'undefined' ? document : null);
    const stageEl = opts.stageEl || opts.container || null;
    const maxDpr = cl(opts.maxDpr, 0.5, 2, 1.5);

    let canvas = opts.canvas || null, ownsCanvas = false;
    if (!canvas && doc?.createElement) {
      canvas = doc.createElement('canvas');
      canvas.id = SCENE_CANVAS_ID;
      canvas.className = 'ag-prism-wp-media ag-prism-wp-scene-canvas';
      canvas.setAttribute?.('aria-hidden', 'true'); canvas.setAttribute?.('data-ag-owned', '1'); canvas.setAttribute?.('data-ag-wp-webgl', '1');
      if (canvas.style) Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'block' });
      if (stageEl) {
        if (stageEl.firstChild && typeof stageEl.insertBefore === 'function') stageEl.insertBefore(canvas, stageEl.firstChild);
        else stageEl.appendChild?.(canvas);
      }
      ownsCanvas = true;
    }

    let gl = null, glVersion = 0, ctx2d = null, program = null, vao = null, vbo = null, uniforms = null;
    let defaultWhiteTex = null, defaultNormalTex = null, contextLost = false, destroyed = false;
    let bundle = null, loadToken = 0, sceneKey = '', assetBaseUrl = '', fitContain = false, vibe = 'ambient';
    let paused = false, eco = false, reducedMotion = false, targetNx = 0, targetNy = 0, smoothNx = 0, smoothNy = 0, yieldShiftX = 0;
    let width = Math.max(1, Number(stageEl?.clientWidth) || Number(win?.innerWidth) || 1280);
    let height = Math.max(1, Number(stageEl?.clientHeight) || Number(win?.innerHeight) || 720);
    let dpr = cl(win?.devicePixelRatio, 1, maxDpr, 1), rafId = 0, lastDrawMs = 0, startTimeMs = 0, drawnFrames = 0, particleLayer = null;
    let initialFrameDrawn = false, fallbackPreviewUrl = '', fallbackActive = false, onAssetMissingCb = typeof opts.onAssetMissing === 'function' ? opts.onAssetMissing : null;
    let glRestores = 0;
    const loadedTexMap = new Map();

    const isSleeping = () => Boolean(destroyed || contextLost || paused || eco || reducedMotion);
    const rafFn = () => win?.requestAnimationFrame || (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    const cancelRafFn = () => win?.cancelAnimationFrame || (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);
    const nowMs = () => (typeof win?.performance?.now === 'function' ? win.performance.now() : Date.now());

    function initGlResources() {
      if (!canvas?.getContext || destroyed) return false;
      program = vao = vbo = uniforms = defaultWhiteTex = defaultNormalTex = null;
      if (!gl) {
        try { gl = canvas.getContext('webgl2', WEBGL_CONTEXT_OPTS); if (gl) glVersion = 2; } catch { gl = null; }
        if (!gl) { try { gl = canvas.getContext('webgl', WEBGL_CONTEXT_OPTS); if (gl) glVersion = 1; } catch { gl = null; } }
      }
      if (!gl) return false;
      program = compileProgram(gl, glVersion === 2 ? VERT_300 : VERT_100, glVersion === 2 ? FRAG_300 : FRAG_100);
      if (!program) return false;
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
      if (glVersion === 2 && typeof gl.createVertexArray === 'function') { vao = gl.createVertexArray(); gl.bindVertexArray(vao); }
      const aPos = gl.getAttribLocation(program, 'aPos'), aUv = gl.getAttribLocation(program, 'aUv');
      if (aPos >= 0) { gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0); }
      if (aUv >= 0) { gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8); }
      if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      uniforms = {};
      for (const n of ['uViewport', 'uOrtho', 'uFitContain', 'uOrigin', 'uSize', 'uScale', 'uAngle', 'uParallaxDepth', 'uPointer', 'uYieldShiftX', 'uMainTex', 'uMaskTex', 'uNormalTex', 'uTime', 'uAlpha', 'uBlendMode', 'uShake', 'uWater', 'uScroll', 'uPulse', 'uTintColor']) {
        uniforms[n] = gl.getUniformLocation(program, n);
      }
      defaultWhiteTex = makeSolidTex(gl, 255, 255, 255, 255);
      defaultNormalTex = makeSolidTex(gl, 128, 128, 255, 255);
      if (bundle?.layers) {
        const up = (img, rep) => { if (!img) return null; const t = gl.createTexture(); if (t && uploadTex(t, img, rep)) return t; if (t) try { gl.deleteTexture(t); } catch {} return null; };
        for (const l of bundle.layers) {
          l.tex = l.maskTex = l.normalTex = null;
          if (l.isVideo && l.videoEl) {
            l.tex = gl.createTexture();
            if (l.tex && Number(l.videoEl.readyState) >= 2 && uploadTex(l.tex, l.videoEl, l.fx.scroll[2] > 0.5)) { l.texReady = true; l.videoDirty = false; }
            else l.videoDirty = true;
          } else {
            const t = up(l.imgEl || loadedTexMap.get(l.url), l.fx.scroll[2] > 0.5);
            if (t) { l.tex = t; l.texReady = true; }
          }
          if (l.maskUrl) l.maskTex = up(loadedTexMap.get(l.maskUrl), false);
          if (l.normalUrl) { l.normalTex = up(loadedTexMap.get(l.normalUrl), true); if (l.normalTex) l.fx.water[3] = 1; }
        }
      }
      return true;
    }

    const onLost = (ev) => { try { ev?.preventDefault?.(); } catch {} contextLost = true; stopLoop(); };
    const onRestored = () => {
      if (destroyed) return;
      contextLost = false;
      if (initGlResources()) {
        glRestores += 1;
        applySize();
        if (bundle) { renderFrame(nowMs(), true); initialFrameDrawn = true; }
        if (!isSleeping()) scheduleLoop();
      }
    };

    if (canvas?.getContext) {
      if (initGlResources()) {
        try { canvas.addEventListener?.('webglcontextlost', onLost); canvas.addEventListener?.('webglcontextrestored', onRestored); } catch {}
      } else {
        gl = null; glVersion = 0;
        try { ctx2d = canvas.getContext('2d'); } catch { ctx2d = null; }
      }
    }

    function readYieldShift() {
      const h = doc?.documentElement; if (!h) return 0;
      const pct = /(-?\d+(?:\.\d+)?)%/.exec(h.style?.getPropertyValue?.('--ag-wp-yield-shift-x') || '');
      if (pct) return cl(Number(pct[1]) / 100, -0.35, 0.35, 0);
      return h.getAttribute?.('data-ag-dock-open') === '1' ? -0.075 : 0;
    }

    function applySize() {
      if (!canvas || destroyed) return;
      const bw = Math.max(1, Math.round(width * dpr)), bh = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      if (gl && !contextLost) try { gl.viewport(0, 0, bw, bh); } catch {}
      particleLayer?.resize?.(width, height, dpr);
    }

    function resize(w, h, nextDpr) {
      if (destroyed) return;
      width = Math.max(1, Math.round(Number(w) || Number(stageEl?.clientWidth) || Number(win?.innerWidth) || width));
      height = Math.max(1, Math.round(Number(h) || Number(stageEl?.clientHeight) || Number(win?.innerHeight) || height));
      dpr = cl(nextDpr !== undefined ? nextDpr : (win?.devicePixelRatio ?? dpr), 1, maxDpr, 1);
      applySize();
      if (!isSleeping() && bundle) renderFrame(nowMs(), true);
    }

    function uploadTex(tex, src, repeat) {
      if (!gl || contextLost || !tex || !src) return false;
      try {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        return true;
      } catch { return false; }
    }

    function releaseBundle() {
      if (bundle?.layers) {
        for (const l of bundle.layers) {
          if (l.videoEl) { destroyVideoStrict(l.videoEl); l.videoEl = null; }
          if (l.imgEl) { try { l.imgEl.onload = l.imgEl.onerror = null; l.imgEl.src = ''; } catch {} l.imgEl = null; }
          if (gl && !contextLost) {
            if (l.tex) try { gl.deleteTexture(l.tex); } catch {}
            if (l.maskTex) try { gl.deleteTexture(l.maskTex); } catch {}
            if (l.normalTex) try { gl.deleteTexture(l.normalTex); } catch {}
          }
          l.tex = l.maskTex = l.normalTex = null;
        }
      }
      loadedTexMap.clear();
      if (particleLayer) { try { particleLayer.destroy(); } catch {} particleLayer = null; }
      bundle = null;
    }

    function drawInitialOrLiveFrame(fromAssetLoad = false) {
      if (destroyed || contextLost || !bundle) return;
      if (!isSleeping()) {
        renderFrame(nowMs(), true);
        initialFrameDrawn = true;
      } else if (!initialFrameDrawn || fromAssetLoad) {
        renderFrame(nowMs(), true);
        initialFrameDrawn = true;
        stopLoop();
      }
    }

    function loadImg(url, tok, repeat, cb, onErr) {
      const Img = win?.Image || (typeof Image === 'function' ? Image : null);
      if (!url || !Img) return null;
      try {
        const img = new Img(); img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (destroyed || tok !== loadToken) return;
          loadedTexMap.set(url, img);
          let tex = null;
          if (gl && !contextLost) { tex = gl.createTexture(); if (tex && !uploadTex(tex, img, repeat)) { try { gl.deleteTexture(tex); } catch {} tex = null; } }
          cb(img, tex);
          drawInitialOrLiveFrame(true);
        };
        img.onerror = () => {
          if (destroyed || tok !== loadToken) return;
          if (typeof onErr === 'function') onErr();
        };
        img.src = url; return img;
      } catch { return null; }
    }

    function attachVideo(layer, tok) {
      if (!doc?.createElement) return;
      const v = doc.createElement('video');
      v.muted = v.loop = v.playsInline = true;
      for (const a of ['muted', 'loop', 'playsinline']) v.setAttribute?.(a, '');
      v.setAttribute?.('preload', 'auto'); v.setAttribute?.('crossorigin', 'anonymous');
      if (v.style) v.style.display = 'none';
      const pump = () => {
        if (destroyed || tok !== loadToken || typeof v.requestVideoFrameCallback !== 'function') return;
        v.__agSceneRvfc = v.requestVideoFrameCallback(() => {
          v.__agSceneRvfc = 0; if (destroyed || tok !== loadToken) return;
          layer.videoDirty = layer.texReady = true; if (!isSleeping()) pump();
        });
      };
      v.addEventListener?.('loadeddata', () => {
        if (destroyed || tok !== loadToken) return;
        layer.videoDirty = layer.texReady = true;
        if (!isSleeping()) { try { v.play?.()?.catch?.(() => {}); } catch {} pump(); }
        drawInitialOrLiveFrame(true);
      });
      v.src = layer.url; layer.videoEl = v;
      if (gl && !contextLost) layer.tex = gl.createTexture();
      if (!isSleeping()) { try { v.play?.()?.catch?.(() => {}); } catch {} pump(); }
    }

    function notifyMissingAndFallback(tok, reason, sceneId) {
      if (destroyed || tok !== loadToken || fallbackActive) return false;
      fallbackActive = true;
      const detail = { sceneId: String(sceneId || sceneKey || ''), reason: String(reason || 'asset-404'), previewUrl: fallbackPreviewUrl };
      try { onAssetMissingCb?.(detail); } catch {}
      try {
        const CE = win?.CustomEvent || (typeof CustomEvent === 'function' ? CustomEvent : null);
        if (CE && typeof win?.dispatchEvent === 'function') win.dispatchEvent(new CE('ag-prism-scene-reextract', { detail }));
      } catch {}
      if (!fallbackPreviewUrl || !isSafeUrl(fallbackPreviewUrl)) return false;
      const fbBundle = normalizeSceneBundle({
        ortho: { width: 1920, height: 1080 },
        clearColor: [0.043, 0.043, 0.055],
        layers: [{ id: 'preview-fallback', asset: fallbackPreviewUrl, origin: [960, 540], size: [1920, 1080], scale: [1, 1], alpha: 1, blending: 'normal', parallaxDepth: [0, 0] }],
        particles: [],
      }, '');
      hydrateBundle(fbBundle, tok, true);
      return true;
    }

    function hydrateBundle(parsed, tok, isFallback = false) {
      if (destroyed || tok !== loadToken) return;
      releaseBundle(); bundle = parsed; startTimeMs = nowMs(); initialFrameDrawn = false;
      for (const l of bundle.layers) {
        if (l.isVideo) attachVideo(l, tok);
        else {
          l.imgEl = loadImg(
            l.url, tok, l.fx.scroll[2] > 0.5,
            (_i, t) => { l.tex = t; l.texReady = true; },
            isFallback ? null : () => { if (!bundle?.layers?.some((it) => it.texReady)) notifyMissingAndFallback(tok, 'asset-404', sceneKey); }
          );
        }
        if (l.maskUrl) loadImg(l.maskUrl, tok, false, (_i, t) => { l.maskTex = t; });
        if (l.normalUrl) loadImg(l.normalUrl, tok, true, (_i, t) => { l.normalTex = t; l.fx.water[3] = t ? 1 : 0; });
      }
      if (bundle.particles.length) {
        const pMod = (win && win.__agPrismSceneParticles) || G.__agPrismSceneParticles;
        if (pMod?.createSceneParticleLayer) {
          particleLayer = pMod.createSceneParticleLayer({ window: win, document: doc, container: stageEl, width, height, dpr, maxDpr });
          particleLayer.configure({ particles: bundle.particles, ortho: bundle.ortho, viewport: { width, height, dpr }, paused, reducedMotion, eco, pointer: { nx: smoothNx, ny: smoothNy }, yieldShiftX, assetBaseUrl, texMap: loadedTexMap });
        }
      }
      applySize();
      if (bundle.layers.some((l) => l.texReady)) drawInitialOrLiveFrame();
      if (isSleeping()) stopLoop(); else scheduleLoop();
    }

    async function loadBundle(spec = {}) {
      if (destroyed || !isObj(spec)) return { ok: false, reason: 'destroyed' };
      const tok = ++loadToken;
      sceneKey = String(spec.sceneId || spec.sceneBundleUrl || 'inline');
      assetBaseUrl = String(spec.sceneAssetBaseUrl || '');
      fallbackActive = false;
      if (typeof spec.onAssetMissing === 'function') onAssetMissingCb = spec.onAssetMissing;
      const derivedPreview = assetBaseUrl && isSafeUrl(assetBaseUrl) ? `${assetBaseUrl.replace(/\/+$/, '')}/preview` : '';
      fallbackPreviewUrl = [spec.previewUrl, spec.fallbackPreviewUrl, derivedPreview, spec.mediaUrl].find((u) => u && isSafeUrl(u)) || '';
      if (spec.fit !== undefined) fitContain = spec.fit === 'contain';
      if (spec.vibe !== undefined) vibe = String(spec.vibe || 'ambient');
      yieldShiftX = spec.yieldShiftX !== undefined ? cl(spec.yieldShiftX, -0.35, 0.35, 0) : readYieldShift();
      if (isObj(spec.sceneBundle)) { hydrateBundle(normalizeSceneBundle(spec.sceneBundle, assetBaseUrl), tok); return { ok: true, layers: bundle?.layers?.length || 0 }; }
      const bUrl = String(spec.sceneBundleUrl || '').trim(), fFn = win?.fetch || (typeof fetch === 'function' ? fetch : null);
      if (!bUrl || !isSafeUrl(bUrl) || typeof fFn !== 'function') return { ok: false, reason: 'invalid-bundle-url' };
      try {
        const res = await fFn(bUrl, { credentials: 'omit' });
        if (destroyed || tok !== loadToken) return { ok: false, reason: 'stale' };
        if (!res?.ok) {
          if (res?.status === 404) {
            const usedFallback = notifyMissingAndFallback(tok, 'http-404', spec.sceneId || sceneKey);
            return { ok: false, fallback: usedFallback ? 'preview' : 'none', reason: 'http-404' };
          }
          return { ok: false, reason: `http-${res?.status || 0}` };
        }
        const json = await res.json();
        if (destroyed || tok !== loadToken) return { ok: false, reason: 'stale' };
        hydrateBundle(normalizeSceneBundle(json, assetBaseUrl), tok);
        return { ok: true, layers: bundle?.layers?.length || 0 };
      } catch (e) { return { ok: false, reason: String(e?.message || e || 'fetch-failed') }; }
    }

    function applyBlend(m) {
      gl.enable(gl.BLEND);
      if (m === 1) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
      else if (m === 2) gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else if (m === 3) gl.blendFuncSeparate(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    function renderFrame(tMs, force) {
      if (destroyed || !bundle) return false;
      if (!force && lastDrawMs > 0 && tMs - lastDrawMs < FRAME_INTERVAL_MS - 1) return false;
      lastDrawMs = tMs;
      const st = vibe === 'static' || eco || reducedMotion;
      smoothNx += ((st ? 0 : targetNx) - smoothNx) * 0.14;
      smoothNy += ((st ? 0 : targetNy) - smoothNy) * 0.14;
      yieldShiftX = readYieldShift();
      const tSec = Math.max(0, (tMs - startTimeMs) * 0.001);

      if (gl && !contextLost && program && uniforms) {
        gl.viewport(0, 0, canvas.width || Math.round(width * dpr), canvas.height || Math.round(height * dpr));
        gl.clearColor(bundle.clearColor[0], bundle.clearColor[1], bundle.clearColor[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(vao);
        else if (vbo) {
          gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
          const aPos = gl.getAttribLocation(program, 'aPos'), aUv = gl.getAttribLocation(program, 'aUv');
          if (aPos >= 0) { gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0); }
          if (aUv >= 0) { gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8); }
        }
        gl.uniform2f(uniforms.uViewport, width, height); gl.uniform2f(uniforms.uOrtho, bundle.ortho.width, bundle.ortho.height);
        gl.uniform1f(uniforms.uFitContain, fitContain ? 1 : 0); gl.uniform2f(uniforms.uPointer, smoothNx, smoothNy);
        gl.uniform1f(uniforms.uYieldShiftX, yieldShiftX); gl.uniform1f(uniforms.uTime, tSec);
        gl.uniform1i(uniforms.uMainTex, 0); gl.uniform1i(uniforms.uMaskTex, 1); gl.uniform1i(uniforms.uNormalTex, 2);

        for (const l of bundle.layers) {
          if (l.isVideo && l.videoEl && l.tex && (l.videoDirty || Number(l.videoEl.readyState) >= 2)) {
            if (uploadTex(l.tex, l.videoEl, l.fx.scroll[2] > 0.5)) { l.texReady = true; l.videoDirty = false; }
          }
          if (!l.tex || !l.texReady) continue;
          applyBlend(l.blendMode);
          const u = uniforms, fx = l.fx;
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, l.tex);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, l.maskTex || defaultWhiteTex);
          gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, l.normalTex || defaultNormalTex);
          gl.uniform2f(u.uOrigin, l.origin[0], l.origin[1]); gl.uniform2f(u.uSize, l.size[0], l.size[1]);
          gl.uniform2f(u.uScale, l.scale[0], l.scale[1]); gl.uniform1f(u.uAngle, l.angle);
          gl.uniform2f(u.uParallaxDepth, l.parallaxDepth[0], l.parallaxDepth[1]);
          gl.uniform1f(u.uAlpha, l.alpha); gl.uniform1i(u.uBlendMode, l.blendMode);
          gl.uniform4f(u.uShake, fx.shake[0], fx.shake[1], fx.shake[2], fx.shake[3]);
          gl.uniform4f(u.uWater, fx.water[0], fx.water[1], fx.water[2], fx.water[3]);
          gl.uniform4f(u.uScroll, fx.scroll[0], fx.scroll[1], fx.scroll[2], fx.scroll[3]);
          gl.uniform4f(u.uPulse, fx.pulse[0], fx.pulse[1], fx.pulse[2], fx.pulse[3]);
          gl.uniform3f(u.uTintColor, fx.tintColor[0], fx.tintColor[1], fx.tintColor[2]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      } else if (ctx2d && canvas) {
        ctx2d.setTransform?.(dpr, 0, 0, dpr, 0, 0); ctx2d.clearRect?.(0, 0, width, height);
        const fit = fitContain ? Math.min(width / bundle.ortho.width, height / bundle.ortho.height) : Math.max(width / bundle.ortho.width, height / bundle.ortho.height);
        for (const l of bundle.layers) {
          const src = l.isVideo ? l.videoEl : l.imgEl; if (!src || !l.texReady) continue;
          const dw = l.size[0] * l.scale[0] * fit, dh = l.size[1] * l.scale[1] * fit;
          ctx2d.globalAlpha = l.alpha;
          ctx2d.drawImage?.(src, width * 0.5 + (l.origin[0] - bundle.ortho.width * 0.5) * fit - dw * 0.5, height * 0.5 + (l.origin[1] - bundle.ortho.height * 0.5) * fit - dh * 0.5, dw, dh);
        }
        ctx2d.globalAlpha = 1;
      }

      if (particleLayer) {
        particleLayer.configure({ paused, reducedMotion, eco, pointer: { nx: smoothNx, ny: smoothNy }, yieldShiftX });
        particleLayer.stepAndRender(tMs);
      }
      drawnFrames += 1;
      return true;
    }

    function stopLoop() {
      if (rafId) { try { cancelRafFn()?.(rafId); } catch {} rafId = 0; }
      if (bundle?.layers) {
        for (const l of bundle.layers) {
          const v = l.videoEl; if (!v) continue;
          try { if (v.__agSceneRvfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(v.__agSceneRvfc); v.__agSceneRvfc = 0; } catch {}
          try { v.pause?.(); } catch {}
        }
      }
    }

    function tick(ts) {
      rafId = 0; if (isSleeping()) return;
      renderFrame(Number.isFinite(ts) ? ts : nowMs(), false);
      const raf = rafFn(); if (!isSleeping() && typeof raf === 'function') rafId = raf(tick);
    }

    function scheduleLoop() {
      if (isSleeping() || rafId) return;
      if (bundle?.layers) for (const l of bundle.layers) if (l.videoEl) try { l.videoEl.play?.()?.catch?.(() => {}); } catch {}
      const raf = rafFn();
      if (typeof raf === 'function') rafId = raf(tick); else renderFrame(nowMs(), true);
    }

    function syncLifecycle(next) {
      if (destroyed) return;
      if (typeof next === 'boolean') paused = next;
      else if (isObj(next)) {
        if (next.paused !== undefined) paused = Boolean(next.paused);
        if (next.eco !== undefined) eco = Boolean(next.eco);
        if (next.reducedMotion !== undefined) reducedMotion = Boolean(next.reducedMotion);
        if (next.vibe !== undefined) vibe = String(next.vibe || 'ambient');
        if (next.fit !== undefined) fitContain = next.fit === 'contain';
        if (next.yieldShiftX !== undefined) yieldShiftX = cl(next.yieldShiftX, -0.35, 0.35, yieldShiftX);
      }
      particleLayer?.configure?.({ paused, eco, reducedMotion, yieldShiftX });
      if (isSleeping()) stopLoop(); else if (bundle) scheduleLoop();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true; loadToken += 1; stopLoop(); activeInstances.delete(api); releaseBundle();
      if (canvas) try { canvas.removeEventListener?.('webglcontextlost', onLost); canvas.removeEventListener?.('webglcontextrestored', onRestored); } catch {}
      if (gl) {
        try {
          if (defaultWhiteTex) gl.deleteTexture(defaultWhiteTex);
          if (defaultNormalTex) gl.deleteTexture(defaultNormalTex);
          if (vbo) gl.deleteBuffer(vbo);
          if (vao && gl.deleteVertexArray) gl.deleteVertexArray(vao);
          if (program) gl.deleteProgram(program);
          gl.getExtension?.('WEBGL_lose_context')?.loseContext?.();
        } catch {}
      }
      defaultWhiteTex = defaultNormalTex = vbo = vao = program = gl = ctx2d = uniforms = null;
      if (canvas) { try { canvas.width = canvas.height = 0; } catch {} if (ownsCanvas) try { canvas.remove?.(); } catch {} canvas = null; }
    }

    const api = {
      loadBundle, resize, syncLifecycle, renderFrame, destroy,
      setPointer(nx, ny) { targetNx = cl(nx, -1, 1, 0); targetNy = cl(ny, -1, 1, 0); },
      getCanvas: () => canvas, getSceneKey: () => sceneKey,
      getDebugState: () => ({ destroyed, sceneKey, glVersion, mode: glVersion === 2 ? 'webgl2' : glVersion === 1 ? 'webgl1' : (ctx2d ? '2d' : 'noop'), layerCount: bundle?.layers?.length || 0, unsupportedCount: bundle?.unsupportedEffects?.length || 0, sleeping: isSleeping(), rafActive: Boolean(rafId), drawnFrames, initialFrameDrawn, fallbackActive, glRestores, particles: particleLayer ? particleLayer.getStats() : null }),
    };
    activeInstances.add(api);
    return api;
  }

  // 统一集成入口：由 wallpaper-runtime.js 极简调用
  function mountIntoWallpaperRuntime(ctx) {
    if (!isObj(ctx) || !ctx.rt || !ctx.spec || ctx.rt.destroyed || !ctx.rt.stageEl) return null;
    const { rt, spec, win, doc, bridge, curator, dom, livingStage, shouldPauseDynamic, isPerformanceEcoMode, isReducedMotionActive, notify } = ctx;
    const slot = spec.slot || curator?.getActiveSlot?.() || {};
    const key = `scene:${spec.sceneId || ''}:${spec.sceneBundleUrl || spec.mediaUrl || ''}`;
    const life = {
      paused: Boolean(shouldPauseDynamic?.()), eco: Boolean(isPerformanceEcoMode?.(doc, win)),
      reducedMotion: Boolean(isReducedMotionActive?.(doc, win)),
      vibe: slot.vibe || 'ambient', fit: slot.fit === 'contain' ? 'contain' : 'cover',
    };
    if (rt.sceneStageHandle && rt.activeSrc === key && rt.mediaTag === 'SCENE') {
      rt.sceneStageHandle.syncLifecycle(life);
      return rt.sceneStageHandle;
    }
    if (rt.sceneStageHandle) { try { rt.sceneStageHandle.destroy(); } catch {} rt.sceneStageHandle = null; }
    dom?.unmountMediaNode?.({ preserveWebgl: false }); dom?.releaseFxCanvas?.();
    const stage = createSceneStage({ window: win, document: doc, stageEl: rt.stageEl });
    rt.sceneStageHandle = stage; rt.mediaEl = stage.getCanvas(); rt.mediaTag = 'SCENE'; rt.activeSrc = key; rt.renderMode = 'scene'; rt.lastError = '';
    stage.syncLifecycle(life);
    const reextractKey = `${rt.state?.rev || 0}:${spec.sceneId || ''}`;
    const onAssetMissing = () => {
      if (rt.destroyed || !spec.sceneId || rt._sceneReextractKey === reextractKey) return;
      rt._sceneReextractKey = reextractKey;
      const br = bridge || win?.__agPrismWallpaperBridge;
      if (br?.isOnline?.()) {
        try { void br.call?.('select-steam', { workshopId: spec.sceneId, slot: spec.effectiveSlotKey || spec.slotKey, autoEnable: Boolean(rt.state?.enabled) })?.catch?.(() => {}); } catch {}
      }
    };
    void stage.loadBundle({ ...spec, fit: life.fit, vibe: life.vibe, onAssetMissing });
    const Img = win?.Image || (typeof Image === 'function' ? Image : null);
    const dnaUrl = spec.mediaUrl || spec.previewUrl;
    if (dnaUrl && Img) {
      try {
        const img = new Img(); img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (rt.destroyed || rt.sceneStageHandle !== stage) return;
          try { curator?.sampleSourceDna?.(img); dom?.applyCssVars?.({ batch: false, forceSync: true }); livingStage?.syncAmbilightLoop?.(); curator?.broadcastCuratorSync?.(); notify?.(); } catch {}
        };
        img.src = dnaUrl;
      } catch {}
    }
    return stage;
  }

  function destroyAll() { for (const inst of Array.from(activeInstances)) try { inst.destroy(); } catch {} activeInstances.clear(); }

  const exported = { SCENE_CANVAS_ID, TARGET_FPS, FRAME_INTERVAL_MS, WEBGL_CONTEXT_OPTS, createSceneStage, mountIntoWallpaperRuntime, normalizeSceneBundle, destroyVideoStrict, destroy: destroyAll };
  G.__agPrismSceneStage = exported; G.__agPrismSceneStageFactory = createSceneStage;
  if (typeof window !== 'undefined') { window.__agPrismSceneStage = exported; window.__agPrismSceneStageFactory = createSceneStage; }
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
