// Obsidian Prism — Channel 21 Steam Scene 纯自研 WebGL2 渲染引擎（Y-up 正统投影/Ping-Pong FBO/32 混合/精灵表/关键帧/文本/MP4）
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const SCENE_CANVAS_ID = 'ag-prism-wp-scene-canvas';
  const TARGET_FPS = 30;
  const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;
  const WEBGL_CONTEXT_OPTS = Object.freeze({ alpha: true, antialias: true, preserveDrawingBuffer: false, powerPreference: 'default' });

  const cl = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : n > hi ? hi : n) : fb; };
  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const getWeGlsl = (win) => (win && win.__agPrismSceneWeGlsl) || G.__agPrismSceneWeGlsl || (typeof require === 'function' ? (() => { try { return require('./scene-we-glsl.js'); } catch { return null; } })() : null);
  const getFboMod = (win) => (win && win.__agPrismSceneFboEffects) || G.__agPrismSceneFboEffects || (typeof require === 'function' ? (() => { try { return require('./scene-fbo-effects.js'); } catch { return null; } })() : null);

  function normalizeSceneBundle(rawBundle, assetBaseUrl) {
    const m = getWeGlsl(null);
    return m?.normalizeSceneBundle ? m.normalizeSceneBundle(rawBundle, assetBaseUrl) : { ortho: { width: 1920, height: 1080 }, camOffset: [0, 0], clearColor: [0, 0, 0], layers: [], particles: [], unsupportedEffects: [] };
  }
  const evalKeyframes = (anim, tSec) => getWeGlsl(null)?.evalKeyframes?.(anim, tSec) || null;
  const calcSpriteUvRect = (ss, w, h, tSec) => getWeGlsl(null)?.calcSpriteUvRect?.(ss, w, h, tSec) || [0, 0, 1, 1];
  const alignmentOffset = (a) => getWeGlsl(null)?.alignmentOffset?.(a) || [0, 0];
  const isSafeUrl = (u) => /^(?:https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/|blob:|data:image\/)/i.test(String(u || '').trim());

  // 严格按序销毁 <video>
  function destroyVideoStrict(v) {
    if (!v) return;
    try { if (v.__agSceneRvfc && typeof v.cancelVideoFrameCallback === 'function') v.cancelVideoFrameCallback(v.__agSceneRvfc); v.__agSceneRvfc = 0; } catch {}
    try { v.pause?.(); } catch {}
    try { v.removeAttribute?.('src'); } catch {}
    try { v.src = ''; } catch {}
    try { v.load?.(); } catch {}
    try { v.remove?.(); } catch {}
  }

  const activeInstances = new Set();

  function createSceneStage(opts = {}) {
    const win = opts.window || (typeof window !== 'undefined' ? window : G);
    const doc = opts.document || win?.document || (typeof document !== 'undefined' ? document : null);
    const stageEl = opts.stageEl || opts.container || null;
    const maxDpr = cl(opts.maxDpr, 0.5, 2, 1.5);
    const weGlsl = getWeGlsl(win);

    let canvas = opts.canvas || null, ownsCanvas = false;
    if (!canvas && doc?.createElement) {
      canvas = doc.createElement('canvas');
      canvas.id = SCENE_CANVAS_ID; canvas.className = 'ag-prism-wp-media ag-prism-wp-scene-canvas';
      canvas.setAttribute?.('aria-hidden', 'true'); canvas.setAttribute?.('data-ag-owned', '1'); canvas.setAttribute?.('data-ag-wp-webgl', '1');
      if (canvas.style) Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', display: 'block' });
      if (stageEl) {
        if (stageEl.firstChild && typeof stageEl.insertBefore === 'function') stageEl.insertBefore(canvas, stageEl.firstChild);
        else stageEl.appendChild?.(canvas);
      }
      ownsCanvas = true;
    }

    let gl = null, glVersion = 0, ctx2d = null, program = null, vao = null, vbo = null, uniforms = null, fboPipe = null;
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
    const delTex = (t) => { if (t) try { gl.deleteTexture(t); } catch {} };
    const delBuf = (b) => { if (b) try { gl.deleteBuffer(b); } catch {} };
    const bindAttribs = (prog, buf) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const aP = gl.getAttribLocation(prog, 'aPos'), aU = gl.getAttribLocation(prog, 'aUv');
      if (aP >= 0) { gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 16, 0); }
      if (aU >= 0) { gl.enableVertexAttribArray(aU); gl.vertexAttribPointer(aU, 2, gl.FLOAT, false, 16, 8); }
    };

    function drawQuad() {
      if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(vao);
      else if (vbo) bindAttribs(program, vbo);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function ensureMesh(l) {
      if (!l.mesh || !gl || contextLost || typeof gl.drawElements !== 'function') return false;
      if (l._vbo && l._ibo) return true;
      const vb = gl.createBuffer(), ib = gl.createBuffer();
      if (!vb || !ib) { delBuf(vb); delBuf(ib); return false; }
      if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, l.mesh.verts, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, l.mesh.indices, gl.STATIC_DRAW);
      l._vbo = vb; l._ibo = ib; return true;
    }

    function drawMesh(l, prog) {
      if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      bindAttribs(prog, l._vbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, l._ibo);
      gl.drawElements(gl.TRIANGLES, l.mesh.ic, gl.UNSIGNED_SHORT, 0);
    }

    function uploadTex(tex, src, repeat, texFlags = null) {
      if (!gl || contextLost || !tex || !src) return false;
      try {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        if (typeof gl.pixelStorei === 'function' && gl.UNPACK_FLIP_Y_WEBGL) gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        const wr = (texFlags ? Boolean(texFlags.clampUVs) && !repeat : !repeat) ? gl.CLAMP_TO_EDGE : gl.REPEAT;
        const filt = texFlags?.noInterpolation && gl.NEAREST ? gl.NEAREST : gl.LINEAR;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        return true;
      } catch { return false; }
    }

    function initGlResources() {
      if (!canvas?.getContext || destroyed) return false;
      if (fboPipe) { try { fboPipe.destroy(); } catch {} fboPipe = null; }
      program = vao = vbo = uniforms = defaultWhiteTex = defaultNormalTex = null;
      if (!gl) {
        try { gl = canvas.getContext('webgl2', WEBGL_CONTEXT_OPTS); if (gl) glVersion = 2; } catch { gl = null; }
        if (!gl) { try { gl = canvas.getContext('webgl', WEBGL_CONTEXT_OPTS); if (gl) glVersion = 1; } catch { gl = null; } }
      }
      if (!gl || !weGlsl?.compileProgram) return false;
      program = weGlsl.compileProgram(gl, glVersion === 2 ? weGlsl.STAGE_VERT_300 : weGlsl.STAGE_VERT_100, glVersion === 2 ? weGlsl.STAGE_FRAG_300 : weGlsl.STAGE_FRAG_100);
      if (!program) return false;
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
      if (glVersion === 2 && typeof gl.createVertexArray === 'function') { vao = gl.createVertexArray(); gl.bindVertexArray(vao); }
      const aPos = gl.getAttribLocation(program, 'aPos'), aUv = gl.getAttribLocation(program, 'aUv');
      if (aPos >= 0) { gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0); }
      if (aUv >= 0) { gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8); }
      if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      uniforms = {};
      for (const n of ['uViewport', 'uOrtho', 'uCamOffset', 'uFitContain', 'uOrigin', 'uSize', 'uScale', 'uAlignOff', 'uAngles', 'uParallaxDepth', 'uPointer', 'uYieldShiftX', 'uMeshMode', 'uMainTex', 'uMaskTex', 'uNormalTex', 'uTime', 'uAlpha', 'uBlendMode', 'uShake', 'uWater', 'uScroll', 'uPulse', 'uUvRect', 'uTintColor', 'uLayerColor']) {
        uniforms[n] = gl.getUniformLocation(program, n);
      }
      defaultWhiteTex = weGlsl.makeSolidTex(gl, 255, 255, 255, 255);
      defaultNormalTex = weGlsl.makeSolidTex(gl, 128, 128, 255, 255);
      const fboMod = getFboMod(win);
      if (fboMod?.createFboEffectsPipeline) fboPipe = fboMod.createFboEffectsPipeline(gl, glVersion, drawQuad, defaultWhiteTex, defaultNormalTex, weGlsl);
      if (bundle?.layers) {
        const up = (img, rep, flg) => { if (!img) return null; const t = gl.createTexture(); if (t && uploadTex(t, img, rep, flg)) return t; delTex(t); return null; };
        for (const l of bundle.layers) {
          l.tex = l.maskTex = l.normalTex = l._vbo = l._ibo = null;
          if (l.builtinTex) { l.tex = fboPipe?.getBuiltinTex(l.builtinTex) || defaultWhiteTex; l.texReady = true; }
          else if (l.layerKind === 'text' && l.textCanvas) { l.tex = up(l.textCanvas, false); if (l.tex) l.texReady = true; }
          else if (l.isVideo && l.videoEl) {
            l.tex = gl.createTexture();
            if (l.tex && Number(l.videoEl.readyState) >= 2 && uploadTex(l.tex, l.videoEl, l.fx.scroll[2] > 0.5, l.texFlags)) { l.texReady = true; l.videoDirty = false; } else l.videoDirty = true;
          } else if (l.url) { const t = up(l.imgEl || loadedTexMap.get(l.url), l.fx.scroll[2] > 0.5, l.texFlags); if (t) { l.tex = t; l.texReady = true; } }
          if (l.maskUrl) l.maskTex = up(loadedTexMap.get(l.maskUrl), false);
          if (l.normalUrl) { l.normalTex = up(loadedTexMap.get(l.normalUrl), true); if (l.normalTex) l.fx.water[3] = 1; }
          for (const fxItem of l.fx.list) {
            fxItem._maskTex = fxItem.maskBuiltin ? fboPipe?.getBuiltinTex(fxItem.maskBuiltin) : (fxItem.maskUrl ? up(loadedTexMap.get(fxItem.maskUrl), false) : null);
            fxItem._auxTex1 = fxItem.aux1Builtin ? fboPipe?.getBuiltinTex(fxItem.aux1Builtin) : (fxItem.aux1Url ? up(loadedTexMap.get(fxItem.aux1Url), true) : null);
            fxItem._auxTex2 = fxItem.aux2Builtin ? fboPipe?.getBuiltinTex(fxItem.aux2Builtin) : (fxItem.aux2Url ? up(loadedTexMap.get(fxItem.aux2Url), true) : null);
          }
        }
      }
      return true;
    }

    const onLost = (ev) => {
      try { ev?.preventDefault?.(); } catch {}
      contextLost = true;
      stopLoop();
      if (fboPipe) { try { fboPipe.destroy(); } catch {} fboPipe = null; }
    };
    const onRestored = () => {
      if (destroyed) return;
      contextLost = false;
      if (initGlResources()) { glRestores += 1; applySize(); if (bundle) { renderFrame(nowMs(), true); initialFrameDrawn = true; } if (!isSleeping()) scheduleLoop(); }
    };

    if (canvas?.getContext) {
      if (initGlResources()) { try { canvas.addEventListener?.('webglcontextlost', onLost); canvas.addEventListener?.('webglcontextrestored', onRestored); } catch {} }
      else { gl = null; glVersion = 0; try { ctx2d = canvas.getContext('2d'); } catch { ctx2d = null; } }
    }

    function readYieldShift() {
      const h = doc?.documentElement; if (!h) return 0;
      const pct = /(-?\d+(?:\.\d+)?)%/.exec(h.style?.getPropertyValue?.('--ag-wp-yield-shift-x') || '');
      return pct ? cl(Number(pct[1]) / 100, -0.35, 0.35, 0) : (h.getAttribute?.('data-ag-dock-open') === '1' ? -0.075 : 0);
    }

    function applySize() {
      if (!canvas || destroyed) return;
      const bw = Math.max(1, Math.round(width * dpr)), bh = Math.max(1, Math.round(height * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      if (gl && !contextLost) { try { gl.viewport(0, 0, bw, bh); } catch {} fboPipe?.resize?.(); }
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

    function releaseBundle() {
      if (bundle?.layers) {
        for (const l of bundle.layers) {
          if (l.videoEl) { destroyVideoStrict(l.videoEl); l.videoEl = null; }
          if (l.imgEl) { try { l.imgEl.onload = l.imgEl.onerror = null; l.imgEl.src = ''; } catch {} l.imgEl = null; }
          l.textCanvas = null;
          if (gl && !contextLost) {
            if (!l.builtinTex) delTex(l.tex);
            delTex(l.maskTex); delTex(l.normalTex); delBuf(l._vbo); delBuf(l._ibo);
            for (const f of l.fx.list) {
              if (!f.maskBuiltin) delTex(f._maskTex);
              if (!f.aux1Builtin) delTex(f._auxTex1);
              if (!f.aux2Builtin) delTex(f._auxTex2);
              f._maskTex = f._auxTex1 = f._auxTex2 = null;
            }
          }
          l.tex = l.maskTex = l.normalTex = l._vbo = l._ibo = null;
        }
      }
      loadedTexMap.clear();
      if (particleLayer) { try { particleLayer.destroy(); } catch {} particleLayer = null; }
      bundle = null;
    }

    function drawInitialOrLiveFrame(fromAssetLoad = false) {
      if (destroyed || contextLost || !bundle) return;
      if (!isSleeping()) { renderFrame(nowMs(), true); initialFrameDrawn = true; }
      else if (!initialFrameDrawn || fromAssetLoad) { renderFrame(nowMs(), true); initialFrameDrawn = true; stopLoop(); }
    }

    function loadImg(url, tok, repeat, texFlags, cb, onErr) {
      const Img = win?.Image || (typeof Image === 'function' ? Image : null);
      if (!url || !Img) return null;
      try {
        const img = new Img(); img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (destroyed || tok !== loadToken) return;
          loadedTexMap.set(url, img);
          let tex = null;
          if (gl && !contextLost) { tex = gl.createTexture(); if (tex && !uploadTex(tex, img, repeat, texFlags)) { try { gl.deleteTexture(tex); } catch {} tex = null; } }
          cb(img, tex); drawInitialOrLiveFrame(true);
        };
        img.onerror = () => { if (!destroyed && tok === loadToken && typeof onErr === 'function') onErr(); };
        img.src = url; return img;
      } catch { return null; }
    }

    function attachVideo(layer, tok) {
      if (!doc?.createElement) return;
      const v = doc.createElement('video');
      v.muted = v.loop = v.playsInline = true; v.volume = 0;
      for (const a of ['muted', 'loop', 'playsinline']) v.setAttribute?.(a, '');
      v.setAttribute?.('preload', 'auto'); v.setAttribute?.('crossorigin', 'anonymous');
      if (v.style) v.style.display = 'none';
      const pump = () => {
        if (destroyed || tok !== loadToken || typeof v.requestVideoFrameCallback !== 'function') return;
        v.__agSceneRvfc = v.requestVideoFrameCallback(() => { v.__agSceneRvfc = 0; if (!destroyed && tok === loadToken) { layer.videoDirty = layer.texReady = true; if (!isSleeping()) pump(); } });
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
      try { const CE = win?.CustomEvent || (typeof CustomEvent === 'function' ? CustomEvent : null); if (CE && typeof win?.dispatchEvent === 'function') win.dispatchEvent(new CE('ag-prism-scene-reextract', { detail })); } catch {}
      if (!fallbackPreviewUrl || !isSafeUrl(fallbackPreviewUrl)) return false;
      hydrateBundle(normalizeSceneBundle({
        ortho: { width: 1920, height: 1080 }, clearColor: [0.043, 0.043, 0.055],
        layers: [{ id: 'preview-fallback', asset: fallbackPreviewUrl, origin: [960, 540], size: [1920, 1080], scale: [1, 1], alpha: 1, blending: 'normal', parallaxDepth: [0, 0] }],
        particles: [],
      }, ''), tok, true);
      return true;
    }

    function hydrateBundle(parsed, tok, isFallback = false) {
      if (destroyed || tok !== loadToken) return;
      if (!isFallback && parsed?.puppetFallback && fallbackPreviewUrl && isSafeUrl(fallbackPreviewUrl)) {
        fallbackActive = true;
        const ow = parsed.ortho?.width || 1920, oh = parsed.ortho?.height || 1080;
        parsed = normalizeSceneBundle({
          ortho: { width: ow, height: oh }, clearColor: parsed.clearColor || [0.043, 0.043, 0.055],
          layers: [{ id: 'puppet-preview-fallback', asset: fallbackPreviewUrl, origin: [ow * 0.5, oh * 0.5], size: [ow, oh], scale: [1, 1], alpha: 1, blending: 'normal', parallaxDepth: [0.06, 0.06] }],
          particles: parsed.particles || [],
        }, '');
      }
      releaseBundle(); bundle = parsed; startTimeMs = nowMs(); initialFrameDrawn = false;
      for (const l of bundle.layers) {
        if (l.builtinTex) { l.tex = fboPipe?.getBuiltinTex(l.builtinTex) || defaultWhiteTex; l.texReady = true; }
        else if (l.layerKind === 'text') {
          l.textCanvas = weGlsl?.rasterizeTextCanvas?.(doc, l) || null;
          if (l.textCanvas && gl && !contextLost) { l.tex = gl.createTexture(); if (l.tex && uploadTex(l.tex, l.textCanvas, false)) l.texReady = true; }
          else if (l.textCanvas) l.texReady = true;
        } else if (l.isVideo) attachVideo(l, tok);
        else if (l.url) {
          l.imgEl = loadImg(l.url, tok, l.fx.scroll[2] > 0.5, l.texFlags, (_i, t) => { l.tex = t; l.texReady = true; },
            isFallback ? null : () => { if (!bundle?.layers?.some((it) => it.texReady)) notifyMissingAndFallback(tok, 'asset-404', sceneKey); });
        }
        if (l.maskUrl) loadImg(l.maskUrl, tok, false, null, (_i, t) => { l.maskTex = t; });
        if (l.normalUrl) loadImg(l.normalUrl, tok, true, null, (_i, t) => { l.normalTex = t; l.fx.water[3] = t ? 1 : 0; });
        for (const fxItem of l.fx.list) {
          if (fxItem.maskBuiltin) fxItem._maskTex = fboPipe?.getBuiltinTex(fxItem.maskBuiltin) || null;
          else if (fxItem.maskUrl) loadImg(fxItem.maskUrl, tok, false, null, (_i, t) => { fxItem._maskTex = t; });
          if (fxItem.aux1Builtin) fxItem._auxTex1 = fboPipe?.getBuiltinTex(fxItem.aux1Builtin) || null;
          else if (fxItem.aux1Url) loadImg(fxItem.aux1Url, tok, true, null, (_i, t) => { fxItem._auxTex1 = t; });
          if (fxItem.aux2Builtin) fxItem._auxTex2 = fboPipe?.getBuiltinTex(fxItem.aux2Builtin) || null;
          else if (fxItem.aux2Url) loadImg(fxItem.aux2Url, tok, true, null, (_i, t) => { fxItem._auxTex2 = t; });
        }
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
      assetBaseUrl = String(spec.sceneAssetBaseUrl || ''); fallbackActive = false;
      if (typeof spec.onAssetMissing === 'function') onAssetMissingCb = spec.onAssetMissing;
      const derivedPreview = assetBaseUrl && isSafeUrl(assetBaseUrl) ? `${assetBaseUrl.replace(/\/+$/, '')}/preview` : '';
      fallbackPreviewUrl = [spec.previewUrl, spec.fallbackPreviewUrl, derivedPreview, spec.mediaUrl].find((u) => u && isSafeUrl(u)) || '';
      if (spec.fit !== undefined) fitContain = spec.fit === 'contain';
      if (spec.vibe !== undefined) vibe = String(spec.vibe || 'ambient');
      yieldShiftX = spec.yieldShiftX !== undefined ? cl(spec.yieldShiftX, -0.35, 0.35, 0) : readYieldShift();
      if (isObj(spec.sceneBundle)) {
        try { hydrateBundle(normalizeSceneBundle(spec.sceneBundle, assetBaseUrl), tok); return { ok: true, layers: bundle?.layers?.length || 0 }; }
        catch (e) { return { ok: false, fallback: notifyMissingAndFallback(tok, 'bundle-error', spec.sceneId || sceneKey) ? 'preview' : 'none', reason: String(e?.message || e || 'bundle-error') }; }
      }
      const bUrl = String(spec.sceneBundleUrl || '').trim(), fFn = win?.fetch || (typeof fetch === 'function' ? fetch : null);
      if (!bUrl || !isSafeUrl(bUrl) || typeof fFn !== 'function') return { ok: false, reason: 'invalid-bundle-url' };
      try {
        const res = await fFn(bUrl, { credentials: 'omit' });
        if (destroyed || tok !== loadToken) return { ok: false, reason: 'stale' };
        if (!res?.ok) {
          if (res?.status === 404) return { ok: false, fallback: notifyMissingAndFallback(tok, 'http-404', spec.sceneId || sceneKey) ? 'preview' : 'none', reason: 'http-404' };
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

    const evalLayerProps = (l, tSec) => (weGlsl?.evalLayerProps ? weGlsl.evalLayerProps(l, tSec) : { org: l.origin, scl: l.scale, ang: l.angles, alp: l.alpha, col: l.color });

    function drawLayerWithProgram(l, tex, uvRect, bw, bh, useInlineFx, org, scl, ang, alp, col, overrideSize = null) {
      const sz = overrideSize || l.size, aOff = overrideSize ? [0, 0] : l.alignOff;
      const isMesh = Boolean(!overrideSize && l.mesh && ensureMesh(l));
      const bProg = fboPipe?.supported && fboPipe.needsDstCopy(l.colorBlendMode) ? fboPipe.getBlendProgram() : null;
      if (bProg) {
        const dstTex = fboPipe.copySceneToDst(bw, bh);
        if (dstTex) {
          const bu = bProg.u;
          gl.disable?.(gl.BLEND); gl.useProgram(bProg.prog);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dstTex);
          gl.uniform1i(bu.uSrcTex, 0); gl.uniform1i(bu.uDstTex, 1);
          gl.uniform1i(bu.uBlendMode, l.colorBlendMode); gl.uniform1f(bu.uAlpha, alp);
          gl.uniform3f(bu.uColor, col[0], col[1], col[2]); gl.uniform4f(bu.uUvRect, uvRect[0], uvRect[1], uvRect[2], uvRect[3]);
          const u2 = (loc, a, b) => { if (loc) gl.uniform2f(loc, a, b); };
          const u1 = (loc, a) => { if (loc) gl.uniform1f(loc, a); };
          u2(bu.uViewport, width, height); u2(bu.uOrtho, bundle.ortho.width, bundle.ortho.height);
          u2(bu.uCamOffset, bundle.camOffset[0], bundle.camOffset[1]); u1(bu.uFitContain, fitContain ? 1 : 0);
          u2(bu.uOrigin, org[0], org[1]); u2(bu.uSize, sz[0], sz[1]); u2(bu.uScale, scl[0], scl[1]); u2(bu.uAlignOff, aOff[0], aOff[1]);
          if (bu.uAngles) gl.uniform3f(bu.uAngles, ang[0], ang[1], ang[2]);
          u2(bu.uParallaxDepth, l.parallaxDepth[0], l.parallaxDepth[1]); u2(bu.uPointer, smoothNx, smoothNy);
          u1(bu.uYieldShiftX, yieldShiftX); u1(bu.uMeshMode, isMesh ? 1 : 0);
          if (isMesh) drawMesh(l, bProg.prog); else drawQuad();
          gl.useProgram(program); return;
        }
      }
      applyBlend(l.blendMode); gl.useProgram(program);
      const u = uniforms, fx = l.fx;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, useInlineFx ? (l.maskTex || defaultWhiteTex) : defaultWhiteTex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, useInlineFx ? (l.normalTex || defaultNormalTex) : defaultNormalTex);
      gl.uniform2f(u.uOrigin, org[0], org[1]); gl.uniform2f(u.uSize, sz[0], sz[1]);
      gl.uniform2f(u.uScale, scl[0], scl[1]); gl.uniform2f(u.uAlignOff, aOff[0], aOff[1]);
      gl.uniform3f(u.uAngles, ang[0], ang[1], ang[2]); gl.uniform2f(u.uParallaxDepth, l.parallaxDepth[0], l.parallaxDepth[1]);
      gl.uniform1f(u.uAlpha, alp); gl.uniform1i(u.uBlendMode, l.blendMode);
      gl.uniform4f(u.uUvRect, uvRect[0], uvRect[1], uvRect[2], uvRect[3]); gl.uniform3f(u.uLayerColor, col[0], col[1], col[2]);
      if (u.uMeshMode) gl.uniform1f(u.uMeshMode, isMesh ? 1 : 0);
      if (useInlineFx) {
        gl.uniform4f(u.uShake, fx.shake[0], fx.shake[1], fx.shake[2], fx.shake[3]);
        gl.uniform4f(u.uWater, fx.water[0], fx.water[1], fx.water[2], fx.water[3]);
        gl.uniform4f(u.uScroll, fx.scroll[0], fx.scroll[1], fx.scroll[2], fx.scroll[3]);
        gl.uniform4f(u.uPulse, fx.pulse[0], fx.pulse[1], fx.pulse[2], fx.pulse[3]);
        gl.uniform3f(u.uTintColor, fx.tintColor[0], fx.tintColor[1], fx.tintColor[2]);
      } else {
        gl.uniform4f(u.uShake, 0, 1, 1, 0); gl.uniform4f(u.uWater, 0, 1, 1, 0); gl.uniform4f(u.uScroll, 0, 0, 0, 0);
        gl.uniform4f(u.uPulse, 0, 1, 1, 0); gl.uniform3f(u.uTintColor, 1, 1, 1);
      }
      if (isMesh) drawMesh(l, program); else drawQuad();
    }

    function renderFrame(tMs, force) {
      if (destroyed || !bundle) return false;
      if (!force && lastDrawMs > 0 && tMs - lastDrawMs < FRAME_INTERVAL_MS - 1) return false;
      lastDrawMs = tMs;
      const st = vibe === 'static' || eco || reducedMotion;
      smoothNx += ((st ? 0 : targetNx) - smoothNx) * 0.14; smoothNy += ((st ? 0 : targetNy) - smoothNy) * 0.14;
      yieldShiftX = readYieldShift();
      const tSec = Math.max(0, (tMs - startTimeMs) * 0.001);

      if (gl && !contextLost && program && uniforms) {
        const bw = canvas.width || Math.round(width * dpr), bh = canvas.height || Math.round(height * dpr);
        gl.viewport(0, 0, bw, bh); gl.clearColor(bundle.clearColor[0], bundle.clearColor[1], bundle.clearColor[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.uniform2f(uniforms.uViewport, width, height); gl.uniform2f(uniforms.uOrtho, bundle.ortho.width, bundle.ortho.height);
        gl.uniform2f(uniforms.uCamOffset, bundle.camOffset[0], bundle.camOffset[1]);
        gl.uniform1f(uniforms.uFitContain, fitContain ? 1 : 0); gl.uniform2f(uniforms.uPointer, smoothNx, smoothNy);
        gl.uniform1f(uniforms.uYieldShiftX, yieldShiftX); gl.uniform1f(uniforms.uTime, tSec);
        gl.uniform1i(uniforms.uMainTex, 0); gl.uniform1i(uniforms.uMaskTex, 1); gl.uniform1i(uniforms.uNormalTex, 2);

        const composedChildIds = new Set();
        for (const l of bundle.layers) {
          if (composedChildIds.has(l.id)) continue;
          if (l.layerKind === 'fullscreen') {
            if (fboPipe?.supported && l.fx.list.length) {
              const snap = fboPipe.copySceneToDst(bw, bh);
              if (snap) {
                const processed = fboPipe.runEffects(snap, l.fx.list, bw, bh, tSec, [smoothNx, smoothNy], 'half');
                gl.viewport(0, 0, bw, bh);
                const { org, scl, ang, alp, col } = evalLayerProps(l, tSec);
                drawLayerWithProgram(l, processed, [0, 0, 1, 1], bw, bh, false, org, scl, ang, alp, col);
              }
            }
            continue;
          }
          if (l.layerKind === 'compose') {
            const kids = bundle.layers.filter((c) => c.parent === l.id && c.tex && c.texReady);
            if (!kids.length || !fboPipe?.supported) continue;
            for (const c of kids) composedChildIds.add(c.id);
            if (fboPipe.beginCompose(bw, bh)) {
              gl.useProgram(program);
              for (const c of kids) {
                const cp = evalLayerProps(c, tSec);
                drawLayerWithProgram(c, c.tex, calcSpriteUvRect(c.spritesheet, c.texWidth, c.texHeight, tSec), bw, bh, true, cp.org, cp.scl, cp.ang, cp.alp, cp.col);
              }
              const compTex = fboPipe.endCompose();
              const outTex = l.fx.list.length ? fboPipe.runEffects(compTex, l.fx.list, bw, bh, tSec, [smoothNx, smoothNy], 'full') : compTex;
              gl.viewport(0, 0, bw, bh);
              const { alp, col } = evalLayerProps(l, tSec);
              drawLayerWithProgram(l, outTex, [0, 0, 1, 1], bw, bh, false, [bundle.ortho.width * 0.5, bundle.ortho.height * 0.5], [1, 1], [0, 0, 0], alp, col, [bundle.ortho.width, bundle.ortho.height]);
            }
            continue;
          }
          if (l.isVideo && l.videoEl && l.tex && (l.videoDirty || Number(l.videoEl.readyState) >= 2)) {
            if (uploadTex(l.tex, l.videoEl, l.fx.scroll[2] > 0.5, l.texFlags)) { l.texReady = true; l.videoDirty = false; }
          }
          if (!l.tex || !l.texReady) continue;
          const { org, scl, ang, alp, col } = evalLayerProps(l, tSec);
          const uvRect = calcSpriteUvRect(l.spritesheet, l.texWidth, l.texHeight, tSec);
          let drawTex = l.tex, drawUv = uvRect, useInlineFx = true;
          if (fboPipe?.supported && l.fx.list.length) {
            const effW = l.spritesheet ? Math.max(1, Math.round((l.texWidth || bw) * uvRect[2])) : (l.texWidth || bw);
            const effH = l.spritesheet ? Math.max(1, Math.round((l.texHeight || bh) * uvRect[3])) : (l.texHeight || bh);
            const nextTex = fboPipe.runEffects(l.tex, l.fx.list, Math.min(bw, effW), Math.min(bh, effH), tSec, [smoothNx, smoothNy], 'full', uvRect);
            gl.viewport(0, 0, bw, bh);
            if (nextTex && nextTex !== l.tex) { drawTex = nextTex; drawUv = [0, 0, 1, 1]; useInlineFx = false; }
          }
          drawLayerWithProgram(l, drawTex, drawUv, bw, bh, useInlineFx, org, scl, ang, alp, col);
        }
        if (vao && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(null);
      } else if (ctx2d && canvas) {
        ctx2d.setTransform?.(dpr, 0, 0, dpr, 0, 0); ctx2d.clearRect?.(0, 0, width, height);
        const fit = fitContain ? Math.min(width / bundle.ortho.width, height / bundle.ortho.height) : Math.max(width / bundle.ortho.width, height / bundle.ortho.height);
        for (const l of bundle.layers) {
          const src = l.layerKind === 'text' ? l.textCanvas : (l.isVideo ? l.videoEl : l.imgEl);
          if (!src || !l.texReady) continue;
          const dw = Math.abs(l.size[0] * l.scale[0] * fit), dh = Math.abs(l.size[1] * l.scale[1] * fit);
          ctx2d.globalAlpha = l.alpha;
          ctx2d.drawImage?.(src, width * 0.5 + (l.origin[0] - bundle.ortho.width * 0.5 - bundle.camOffset[0]) * fit - dw * 0.5, height * 0.5 - (l.origin[1] - bundle.ortho.height * 0.5 - bundle.camOffset[1]) * fit - dh * 0.5, dw, dh);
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
      if (bundle?.layers) for (const l of bundle.layers) {
        const v = l.videoEl; if (!v) continue;
        try { if (v.__agSceneRvfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(v.__agSceneRvfc); v.__agSceneRvfc = 0; } catch {}
        try { v.pause?.(); } catch {}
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
      const raf = rafFn(); if (typeof raf === 'function') rafId = raf(tick); else renderFrame(nowMs(), true);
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
      if (fboPipe) { try { fboPipe.destroy(); } catch {} fboPipe = null; }
      if (canvas) try { canvas.removeEventListener?.('webglcontextlost', onLost); canvas.removeEventListener?.('webglcontextrestored', onRestored); } catch {}
      if (gl) {
        try {
          if (defaultWhiteTex) gl.deleteTexture(defaultWhiteTex);
          if (defaultNormalTex) gl.deleteTexture(defaultNormalTex);
          if (vbo) gl.deleteBuffer(vbo); if (vao && gl.deleteVertexArray) gl.deleteVertexArray(vao);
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
      getDebugState: () => ({
        destroyed, sceneKey, glVersion, mode: glVersion === 2 ? 'webgl2' : glVersion === 1 ? 'webgl1' : (ctx2d ? '2d' : 'noop'),
        fboEnabled: Boolean(fboPipe?.supported), layerCount: bundle?.layers?.length || 0,
        unsupportedCount: bundle?.unsupportedEffects?.length || 0, sleeping: isSleeping(), rafActive: Boolean(rafId),
        drawnFrames, initialFrameDrawn, fallbackActive, glRestores, particles: particleLayer ? particleLayer.getStats() : null,
      }),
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
    if (rt.sceneStageHandle && rt.activeSrc === key && rt.mediaTag === 'SCENE') { rt.sceneStageHandle.syncLifecycle(life); return rt.sceneStageHandle; }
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
      if (br?.isOnline?.()) try { void br.call?.('select-steam', { workshopId: spec.sceneId, slot: spec.effectiveSlotKey || spec.slotKey, autoEnable: Boolean(rt.state?.enabled) })?.catch?.(() => {}); } catch {}
    };
    void stage.loadBundle({ ...spec, fit: life.fit, vibe: life.vibe, onAssetMissing });
    const Img = win?.Image || (typeof Image === 'function' ? Image : null), dnaUrl = spec.mediaUrl || spec.previewUrl;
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

  const exported = {
    SCENE_CANVAS_ID, TARGET_FPS, FRAME_INTERVAL_MS, WEBGL_CONTEXT_OPTS,
    createSceneStage, mountIntoWallpaperRuntime, normalizeSceneBundle, destroyVideoStrict,
    evalKeyframes, calcSpriteUvRect, alignmentOffset, destroy: destroyAll,
  };
  G.__agPrismSceneStage = exported; G.__agPrismSceneStageFactory = createSceneStage;
  if (typeof window !== 'undefined') { window.__agPrismSceneStage = exported; window.__agPrismSceneStageFactory = createSceneStage; }
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
