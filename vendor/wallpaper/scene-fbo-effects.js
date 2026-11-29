// Obsidian Prism — Channel 21 Ping-Pong FBO 离屏特效链 + 32 种 BlendMode 合成 + WE 自定义 Shader 安全回退
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const cl = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : n > hi ? hi : n) : fb; };
  const MAX_PING_PONG_PAIRS = 6;
  const EMPTY_FX = Object.freeze({ passes: [] });

  // 轻量 FNV-1a 32-bit 字符串哈希，防止同名自定义 Shader 在相同 combos 下缓存碰撞
  function hashStr(s) {
    let h = 2166136261 >>> 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36);
  }

  const FBO_VERT_300 = `#version 300 es
precision highp float;
in vec2 aPos;in vec2 aUv;
out vec2 v_TexCoord;
void main(){gl_Position=vec4(aPos,0.0,1.0);v_TexCoord=aUv;}`;

  const FX_FRAG_300 = `#version 300 es
precision highp float;
uniform sampler2D uSrcTex,uMaskTex,uAuxTex1,uAuxTex2;
uniform int uFxKind;
uniform float uTime,uHasMask,uHasAux1,uHasAux2;
uniform vec2 uRes,uPointer;
uniform vec4 uP0,uP1,uP2;
in vec2 v_TexCoord;
out vec4 fragColor;
vec3 _hueShift(vec3 c,float a){
  const vec3 k=vec3(0.57735);float cs=cos(a);
  return c*cs+cross(k,c)*sin(a)+k*dot(k,c)*(1.0-cs);
}
void main(){
  vec2 uv=v_TexCoord;
  if(uFxKind==15){
    fragColor=texture(uSrcTex,clamp(uP0.xy+uv*uP0.zw,0.0,1.0));return;
  }
  float mask=uHasMask>0.5?texture(uMaskTex,clamp(uv,0.0,1.0)).r:1.0;
  vec4 src=texture(uSrcTex,uv);
  if(uFxKind==1){
    float m=uP0.y>0.5?(1.0-mask):mask;
    fragColor=vec4(src.rgb,src.a*clamp(m*uP0.x,0.0,1.0));return;
  }
  if(uFxKind==2){
    vec2 p=abs(uv-0.5)-vec2(0.5-uP0.x);
    float d=length(max(p,0.0))-uP0.x;
    float a=1.0-smoothstep(-uP0.y,uP0.y,d);
    fragColor=vec4(src.rgb,src.a*a);return;
  }
  if(uFxKind==3){
    float wx=sin(uTime*uP0.y+uv.y*uP0.z+uP0.w);
    float wy=cos(uTime*uP0.y*0.73+uv.x*uP0.z*0.82+uP0.w);
    vec2 duv=clamp(uv+vec2(wx,wy*0.48)*uP0.x*mask,0.001,0.999);
    fragColor=texture(uSrcTex,duv);return;
  }
  if(uFxKind==4){
    float ca=cos(uP1.x),sa=sin(uP1.x);
    vec2 ruv=vec2((uv.x-0.5)*ca-(uv.y-0.5)*sa,(uv.x-0.5)*sa+(uv.y-0.5)*ca);
    float persp=mix(1.0,0.45+uv.y*1.1,uP1.y);
    float w1=sin(ruv.y*uP0.z*20.0*persp+uTime*uP0.y*2.4+ruv.x*6.0);
    float w2=cos(ruv.x*uP0.z*16.0*persp-uTime*uP0.y*1.9+ruv.y*9.0);
    vec2 d=vec2(w1,w2*0.65)*(uP0.x*0.16)*mask;
    vec4 tx=texture(uSrcTex,clamp(uv+d,0.001,0.999));
    tx.rgb+=vec3(max(0.0,w1+w2)*uP0.x*0.35*mask)*tx.a;
    fragColor=tx;return;
  }
  if(uFxKind==5){
    vec2 n1=fract(uv*uP0.z+vec2(uTime*uP0.y*0.14,-uTime*uP0.y*0.09));
    vec2 n2=fract(uv*uP0.z*1.37+vec2(-uTime*uP0.y*0.11,uTime*uP0.y*0.13));
    vec2 no=uHasAux1>0.5?((texture(uAuxTex1,n1).rg+texture(uAuxTex1,n2).rg)-1.0)
      :vec2(sin(uv.y*28.0*uP0.z+uTime*uP0.y*2.5),cos(uv.x*24.0*uP0.z-uTime*uP0.y*2.0))*0.5;
    vec2 asp=vec2(uRes.y/max(uRes.x,1.0),1.0);
    vec4 tx=texture(uSrcTex,clamp(uv+no*asp*uP0.x*mask,0.001,0.999));
    tx.rgb+=vec3(max(0.0,no.x+no.y)*uP0.x*0.35*mask)*tx.a;
    fragColor=tx;return;
  }
  if(uFxKind==6){
    vec2 flow=uHasAux1>0.5?(texture(uAuxTex1,uv).rg*2.0-1.0):vec2(0.4,0.2);
    float phOff=uHasAux2>0.5?texture(uAuxTex2,uv).r:0.0;
    float p0=fract(uTime*uP0.y*0.25+phOff),p1=fract(p0+0.5);
    float w=abs(2.0*p0-1.0);
    vec4 c0=texture(uSrcTex,clamp(uv+flow*(p0-0.5)*uP0.x*mask,0.001,0.999));
    vec4 c1=texture(uSrcTex,clamp(uv+flow*(p1-0.5)*uP0.x*mask,0.001,0.999));
    fragColor=mix(c0,c1,w);return;
  }
  if(uFxKind==7){
    vec2 suv=fract(uv+vec2(uP0.x,uP0.y)*uTime*mix(1.0,mask,uHasMask));
    fragColor=texture(uSrcTex,suv);return;
  }
  if(uFxKind==8){
    vec2 stepUv=(vec2(uP0.z,uP0.w)*uP0.x*mask)/max(uRes,vec2(1.0));
    vec4 s1=texture(uSrcTex,clamp(uv+stepUv*1.3846,0.001,0.999));
    vec4 s2=texture(uSrcTex,clamp(uv-stepUv*1.3846,0.001,0.999));
    vec4 s3=texture(uSrcTex,clamp(uv+stepUv*3.2307,0.001,0.999));
    vec4 s4=texture(uSrcTex,clamp(uv-stepUv*3.2307,0.001,0.999));
    float w0=0.227027,w1=0.316216,w2=0.070270;
    float sumA=src.a*w0+(s1.a+s2.a)*w1+(s3.a+s4.a)*w2;
    vec3 sumRgb=src.rgb*src.a*w0+(s1.rgb*s1.a+s2.rgb*s2.a)*w1+(s3.rgb*s3.a+s4.rgb*s4.a)*w2;
    vec3 outRgb=sumA>1e-4?sumRgb/sumA:vec3(0.0);
    fragColor=vec4(outRgb,sumA);return;
  }
  if(uFxKind==9){
    if(src.a<=0.002){fragColor=src;return;}
    vec3 c=src.rgb*uP0.x;
    c=(c-0.5)*uP0.y+0.5;
    float l=dot(c,vec3(0.299,0.587,0.114));
    c=mix(vec3(l),c,uP0.z);
    if(abs(uP0.w)>0.001)c=_hueShift(c,uP0.w);
    if(uP1.w>0.001)c=mix(c,c*uP1.rgb,clamp(uP1.w*mask,0.0,1.0));
    fragColor=vec4(clamp(c,0.0,1.0),src.a);return;
  }
  if(uFxKind==10){
    vec3 ov=uHasAux1>0.5?texture(uAuxTex1,uv).rgb:mix(uP1.rgb,uP2.rgb,uv.y);
    float k=clamp(uP0.x*mask,0.0,1.0);
    fragColor=vec4(mix(src.rgb,src.rgb+ov*0.65,k),src.a);return;
  }
  if(uFxKind==11){
    vec2 ctr=uP1.xy,delta=(uv-ctr)*0.12*uP0.y;
    vec3 ray=vec3(0.0);vec2 suv=uv;float wt=1.0;
    for(int i=0;i<6;i++){suv-=delta;ray+=texture(uSrcTex,clamp(suv,0.001,0.999)).rgb*wt;wt*=0.82;}
    fragColor=vec4(src.rgb+ray*uP0.x*0.18*mask*uP2.rgb,src.a);return;
  }
  if(uFxKind==12){
    float f=uP0.z+sin(uTime*uP0.y)*uP0.x*mask;
    fragColor=vec4(src.rgb*max(0.0,f),src.a);return;
  }
  if(uFxKind==13){
    float dep=uHasAux1>0.5?(texture(uAuxTex1,uv).r-0.5):0.0;
    vec2 duv=clamp(uv+uPointer*dep*uP0.x*mask,0.001,0.999);
    fragColor=texture(uSrcTex,duv);return;
  }
  if(uFxKind==14){
    float sft=uP0.x*0.008*sin(uTime*8.0+uv.y*40.0)*mask;
    float r=texture(uSrcTex,clamp(uv+vec2(sft,0.0),0.001,0.999)).r;
    float b=texture(uSrcTex,clamp(uv-vec2(sft,0.0),0.001,0.999)).b;
    fragColor=vec4(r,src.g,b,src.a);return;
  }
  fragColor=src;
}`;

  function buildBlendFrag300(weGlsl) {
    const fn = weGlsl?.BLEND_GLSL_FN || 'vec3 applyColorBlend(vec3 d,vec3 s,int m){return s;}';
    return `#version 300 es
precision highp float;
uniform sampler2D uSrcTex,uDstTex;
uniform int uBlendMode;
uniform float uAlpha;
uniform vec3 uColor;
uniform vec4 uUvRect;
in vec2 vUv;
out vec4 fragColor;
${fn}
void main(){
  vec2 uv=uUvRect.xy+vUv*uUvRect.zw;
  vec4 src=texture(uSrcTex,clamp(uv,0.0,1.0));
  src.rgb*=uColor;
  float a=clamp(src.a*uAlpha,0.0,1.0);
  if(uBlendMode<=0||uBlendMode==26||uBlendMode==27){fragColor=vec4(src.rgb,a);return;}
  vec2 sUv=gl_FragCoord.xy/vec2(textureSize(uDstTex,0));
  vec4 dst=texture(uDstTex,clamp(sUv,0.0,1.0));
  vec3 outCol=applyColorBlend(dst.rgb,src.rgb,uBlendMode);
  fragColor=vec4(mix(dst.rgb,outCol,a),max(dst.a,a));
}`;
  }

  function compileProg(gl, vSrc, fSrc) {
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

  function mapEffectKind(type) {
    const t = String(type || '').toLowerCase();
    if (t === 'opacity') return 1;
    if (t === 'rounded_mask') return 2;
    if (/foliagesway|auto_sway|foliage|sway|swing|shake/.test(t)) return 3;
    if (t === 'waterwaves') return 4;
    if (t === 'waterripple') return 5;
    if (t === 'waterflow') return 6;
    if (t === 'scroll') return 7;
    if (t === 'blur' || t === 'blurprecise') return 8;
    if (/color_grading|tint|hue_shift/.test(t)) return 9;
    if (t === 'blend' || t === 'blendgradient') return 10;
    if (/godrays|shine|lightshafts/.test(t)) return 11;
    if (t === 'pulse') return 12;
    if (t === 'depthparallax') return 13;
    if (t === 'vhs') return 14;
    return 0;
  }

  function createBuiltinTextures(gl) {
    const cache = new Map();
    const makeTex = (w, h, pixels, repeat) => {
      const t = gl.createTexture(); if (!t) return null;
      gl.bindTexture(gl.TEXTURE_2D, t);
      const wr = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return t;
    };
    function get(name) {
      if (!name) return null;
      if (cache.has(name)) return cache.get(name);
      let t = null;
      if (name === 'white') t = makeTex(1, 1, new Uint8Array([255, 255, 255, 255]), false);
      else if (name === 'black') t = makeTex(1, 1, new Uint8Array([0, 0, 0, 255]), false);
      else if (name === 'noise' || name === 'waterflowphase') {
        const s = 64, px = new Uint8Array(s * s * 4);
        let seed = name === 'noise' ? 1337 : 7919;
        for (let i = 0; i < s * s; i++) {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const v = (seed >>> 24) & 255;
          px[i * 4] = v; px[i * 4 + 1] = v; px[i * 4 + 2] = v; px[i * 4 + 3] = 255;
        }
        t = makeTex(s, s, px, true);
      } else if (name === 'waterripplenormal') {
        const s = 64, px = new Uint8Array(s * s * 4);
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
          const u = (x / s) * Math.PI * 2, v = (y / s) * Math.PI * 2;
          const nx = Math.sin(u * 2 + Math.cos(v * 2)) * 0.4 + 0.5;
          const ny = Math.cos(v * 2 + Math.sin(u * 3)) * 0.4 + 0.5;
          const o = (y * s + x) * 4;
          px[o] = Math.round(nx * 255); px[o + 1] = Math.round(ny * 255); px[o + 2] = 255; px[o + 3] = 255;
        }
        t = makeTex(s, s, px, true);
      }
      if (t) cache.set(name, t);
      return t;
    }
    function destroy() {
      for (const t of cache.values()) try { gl.deleteTexture(t); } catch {}
      cache.clear();
    }
    return { get, destroy };
  }

  function createFboEffectsPipeline(gl, glVersion, quadDrawFn, defaultWhiteTex, defaultNormalTex, weGlsl) {
    const canFbo = Boolean(
      gl && glVersion === 2 &&
      typeof gl.createFramebuffer === 'function' &&
      typeof gl.bindFramebuffer === 'function' &&
      typeof gl.framebufferTexture2D === 'function'
    );
    const builtins = gl ? createBuiltinTextures(gl) : { get: () => null, destroy() {} };
    if (!canFbo) {
      return {
        supported: false,
        getBuiltinTex: builtins.get,
        needsDstCopy: () => false,
        runEffects: (_srcTex) => _srcTex,
        beginCompose: () => false,
        endCompose: () => null,
        copySceneToDst: () => null,
        getBlendProgram: () => null,
        resize() {},
        destroy() { builtins.destroy(); },
      };
    }

    const fxProg = compileProg(gl, FBO_VERT_300, FX_FRAG_300);
    const blendVert = weGlsl?.STAGE_VERT_300 || FBO_VERT_300.replace(/v_TexCoord/g, 'vUv');
    const blendProg = compileProg(gl, blendVert, buildBlendFrag300(weGlsl));
    const fxU = fxProg ? {} : null;
    if (fxProg) {
      for (const n of ['uSrcTex', 'uMaskTex', 'uAuxTex1', 'uAuxTex2', 'uFxKind', 'uTime', 'uHasMask', 'uHasAux1', 'uHasAux2', 'uRes', 'uPointer', 'uP0', 'uP1', 'uP2']) {
        fxU[n] = gl.getUniformLocation(fxProg, n);
      }
    }
    const blendU = blendProg ? {} : null;
    if (blendProg) {
      for (const n of [
        'uSrcTex', 'uDstTex', 'uBlendMode', 'uAlpha', 'uColor', 'uUvRect',
        'uViewport', 'uOrtho', 'uCamOffset', 'uFitContain', 'uOrigin', 'uSize', 'uScale', 'uAlignOff', 'uAngles', 'uParallaxDepth', 'uPointer', 'uYieldShiftX', 'uMeshMode',
      ]) {
        blendU[n] = gl.getUniformLocation(blendProg, n);
      }
    }

    const maxTexSize = Math.min(4096, Number(gl.getParameter?.(gl.MAX_TEXTURE_SIZE)) || 4096);
    const targets = new Map();
    const pingPongPool = new Map();
    let poolTick = 0;
    const customProgs = new Map();
    const failedCustom = new Set();

    function freeTarget(rec) {
      if (!rec) return;
      try { gl.deleteFramebuffer(rec.fbo); } catch {}
      try { gl.deleteTexture(rec.tex); } catch {}
    }

    function makeTarget(rw, rh) {
      const tex = gl.createTexture(), fbo = gl.createFramebuffer();
      if (!tex || !fbo) {
        if (tex) try { gl.deleteTexture(tex); } catch {}
        if (fbo) try { gl.deleteFramebuffer(fbo); } catch {}
        return null;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rw, rh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fbo, tex, w: rw, h: rh };
    }

    function fitTargetDims(w, h) {
      const rw = Math.max(1, Math.round(w)), rh = Math.max(1, Math.round(h));
      if (rw <= maxTexSize && rh <= maxTexSize) return [rw, rh];
      const s = Math.min(maxTexSize / rw, maxTexSize / rh);
      return [Math.max(1, Math.round(rw * s)), Math.max(1, Math.round(rh * s))];
    }

    function allocTarget(key, w, h) {
      const [rw, rh] = fitTargetDims(w, h);
      const prev = targets.get(key);
      if (prev && prev.w === rw && prev.h === rh) return prev;
      if (prev) freeTarget(prev);
      const rec = makeTarget(rw, rh);
      if (!rec) { targets.delete(key); return null; }
      targets.set(key, rec);
      return rec;
    }

    // 按分辨率分槽的 Ping-Pong FBO LRU 池（最多保留 6 对 = 12 个 FBO）
    function acquirePingPong(w, h) {
      const [rw, rh] = fitTargetDims(w, h);
      const key = `${rw}x${rh}`;
      const hit = pingPongPool.get(key);
      if (hit) { hit.lastUsed = ++poolTick; return hit; }
      if (pingPongPool.size >= MAX_PING_PONG_PAIRS) {
        let oldKey = null, oldTick = Infinity;
        for (const [k, v] of pingPongPool.entries()) {
          if (v.lastUsed < oldTick) { oldTick = v.lastUsed; oldKey = k; }
        }
        if (oldKey !== null) {
          const ev = pingPongPool.get(oldKey);
          freeTarget(ev?.ping); freeTarget(ev?.pong);
          pingPongPool.delete(oldKey);
        }
      }
      const ping = makeTarget(rw, rh), pong = makeTarget(rw, rh);
      if (!ping || !pong) { freeTarget(ping); freeTarget(pong); return null; }
      const entry = { ping, pong, lastUsed: ++poolTick };
      pingPongPool.set(key, entry);
      return entry;
    }

    function getCustomProgram(fx) {
      if (!fx?.fragSrc || !weGlsl?.transpileWeFragToGlsl300) return null;
      const p0 = fx.passes?.[0] || {};
      const key = `${fx.file || fx.name || 'custom'}:${hashStr(fx.fragSrc)}:${JSON.stringify(p0.combos || {})}`;
      if (failedCustom.has(key)) return null;
      if (customProgs.has(key)) return customProgs.get(key);
      const tr = weGlsl.transpileWeFragToGlsl300(fx.fragSrc, p0.combos, p0.params);
      if (!tr) { failedCustom.add(key); return null; }
      const prog = compileProg(gl, FBO_VERT_300, tr.glsl300);
      if (!prog) { failedCustom.add(key); return null; }
      const entry = { prog, boundParams: tr.boundParams };
      customProgs.set(key, entry);
      return entry;
    }

    function runSinglePass(kind, inTex, outTarget, fx, timeSec, pointer, passDir) {
      if (!fxProg || !outTarget) return false;
      const p0 = fx.passes?.[0]?.params || {};
      const cb = fx.passes?.[0]?.combos || {};
      gl.bindFramebuffer(gl.FRAMEBUFFER, outTarget.fbo);
      gl.viewport(0, 0, outTarget.w, outTarget.h);
      gl.disable?.(gl.BLEND);
      gl.useProgram(fxProg);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inTex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fx._maskTex || defaultWhiteTex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fx._auxTex1 || defaultNormalTex);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, fx._auxTex2 || defaultWhiteTex);
      gl.uniform1i(fxU.uSrcTex, 0); gl.uniform1i(fxU.uMaskTex, 1); gl.uniform1i(fxU.uAuxTex1, 2); gl.uniform1i(fxU.uAuxTex2, 3);
      gl.uniform1i(fxU.uFxKind, kind); gl.uniform1f(fxU.uTime, timeSec);
      gl.uniform1f(fxU.uHasMask, fx._maskTex ? 1 : 0);
      gl.uniform1f(fxU.uHasAux1, fx._auxTex1 ? 1 : 0);
      gl.uniform1f(fxU.uHasAux2, fx._auxTex2 ? 1 : 0);
      gl.uniform2f(fxU.uRes, outTarget.w, outTarget.h);
      gl.uniform2f(fxU.uPointer, pointer[0], pointer[1]);

      let v0 = [0, 0, 0, 0], v1 = [1, 1, 1, 0], v2 = [1, 1, 1, 1];
      if (kind === 1) {
        v0 = [cl(p0.alpha ?? p0.opacity, 0, 1, 1), cb.INVERT ? 1 : 0, 0, 0];
      } else if (kind === 2) {
        v0 = [cl(p0.radius ?? p0.corner ?? 0.06, 0.005, 0.5, 0.06), cl(p0.feather ?? p0.smooth ?? 0.015, 0.001, 0.2, 0.015), 0, 0];
      } else if (kind === 3) {
        const isFol = /foliage|auto_sway/.test(String(fx.type || '').toLowerCase());
        const rawS = Number(p0.strength ?? p0.amplitude ?? p0.amount);
        const amp = isFol
          ? (Number.isFinite(rawS) ? cl(rawS * rawS * 0.005, 0.0001, 0.025, 0.0008) : 0.0008)
          : cl(p0.strength ?? p0.amplitude ?? p0.amount, 0.0005, 0.02, 0.004);
        v0 = [amp, cl(p0.speed ?? p0.rate, 0.1, 12, 1.6), cl(p0.frequency ?? p0.freq ?? p0.scale, 1, 40, 7.5), cl(p0.phase, 0, 6.283, 0)];
      } else if (kind === 4) {
        v0 = [cl(p0.strength ?? p0.scale ?? p0.amplitude, 0.001, 0.06, 0.012), cl(p0.speed, 0.1, 10, 1.2), cl(p0.tiling ?? p0.scale ?? 1.8, 0.3, 12, 1.8), 0];
        v1 = [cl(p0.direction, -6.28, 6.28, 0), cl(p0.perspective, 0, 1, 0), 0, 0];
      } else if (kind === 5) {
        const rawR = Number(p0.ripplestrength ?? p0.strength ?? p0.scale ?? p0.amplitude);
        const rAmp = Number.isFinite(rawR) ? cl(rawR * rawR, 0.0005, 0.025, 0.008) : 0.008;
        v0 = [rAmp, cl(p0.speed ?? p0.animationspeed, 0.1, 10, 1.1), cl(p0.tiling ?? p0.ratio ?? 2.0, 0.3, 12, 2.0), 0];
      } else if (kind === 6) {
        v0 = [cl(p0.strength ?? p0.amount ?? 0.03, 0.001, 0.12, 0.03), cl(p0.speed ?? 0.6, 0.05, 8, 0.6), 0, 0];
      } else if (kind === 7) {
        v0 = [cl(p0.speedx ?? p0.speedX ?? 0.03, -2, 2, 0.03), cl(p0.speedy ?? p0.speedY ?? 0, -2, 2, 0), 0, 0];
      } else if (kind === 8) {
        const rad = cl(p0.scale ?? p0.amount ?? p0.radius ?? 2.2, 0.2, 12, 2.2);
        v0 = [rad, 0, passDir[0], passDir[1]];
      } else if (kind === 9) {
        const tint = Array.isArray(fx._tintColor) ? fx._tintColor : [1, 1, 1];
        v0 = [cl(p0.brightness, 0.2, 3, 1), cl(p0.contrast, 0.2, 3, 1), cl(p0.saturation, 0, 3, 1), cl(p0.hue ?? p0.hueshift, -6.28, 6.28, 0)];
        v1 = [tint[0], tint[1], tint[2], cl(p0.mix ?? p0.alpha ?? (fx.type === 'tint' ? 0.45 : 0), 0, 1, 0)];
      } else if (kind === 10) {
        v0 = [cl(p0.alpha ?? p0.amount ?? 0.5, 0, 1, 0.5), 0, 0, 0];
        v1 = Array.isArray(fx._tintColor) ? [...fx._tintColor, 1] : [1, 1, 1, 1];
        v2 = [0.2, 0.4, 0.8, 1];
      } else if (kind === 11) {
        v0 = [cl(p0.intensity ?? p0.strength ?? 0.5, 0.05, 2, 0.5), cl(p0.length ?? 0.6, 0.1, 2, 0.6), 0, 0];
        v1 = [cl(p0.centerx ?? 0.5, 0, 1, 0.5), cl(p0.centery ?? 0.75, 0, 1, 0.75), 0, 0];
        v2 = Array.isArray(fx._tintColor) ? [...fx._tintColor, 1] : [1, 0.95, 0.85, 1];
      } else if (kind === 12) {
        v0 = [cl(p0.amplitude ?? p0.amount ?? 0.12, 0.01, 0.6, 0.12), cl(p0.speed ?? 1.4, 0.1, 12, 1.4), cl(p0.base ?? p0.brightness ?? 1.0, 0.4, 1.6, 1.0), 0];
      } else if (kind === 13) {
        v0 = [cl(p0.scale ?? p0.depth ?? 0.03, 0.001, 0.12, 0.03), 0, 0, 0];
      } else if (kind === 14) {
        v0 = [cl(p0.chromatic ?? p0.strength ?? 0.4, 0.05, 2, 0.4), 0, 0, 0];
      } else if (kind === 15) {
        v0 = [cl(passDir?.[0], 0, 1, 0), cl(passDir?.[1], 0, 1, 0), cl(passDir?.[2], 0.0001, 1, 1), cl(passDir?.[3], 0.0001, 1, 1)];
      }
      gl.uniform4f(fxU.uP0, v0[0], v0[1], v0[2], v0[3]);
      gl.uniform4f(fxU.uP1, v1[0], v1[1], v1[2], v1[3]);
      gl.uniform4f(fxU.uP2, v2[0], v2[1], v2[2], v2[3]);
      quadDrawFn();
      return true;
    }

    function runCustomPass(inTex, outTarget, fx, timeSec, pointer) {
      const custom = getCustomProgram(fx);
      if (!custom || !outTarget) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, outTarget.fbo);
      gl.viewport(0, 0, outTarget.w, outTarget.h);
      gl.disable?.(gl.BLEND);
      gl.useProgram(custom.prog);
      const setU = (n, fn) => { const loc = gl.getUniformLocation(custom.prog, n); if (loc) fn(loc); };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inTex);
      setU('g_Texture0', (l) => gl.uniform1i(l, 0));
      setU('g_Texture0Resolution', (l) => gl.uniform4f(l, outTarget.w, outTarget.h, outTarget.w, outTarget.h));
      if (fx._maskTex || fx._auxTex1) {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fx._maskTex || fx._auxTex1);
        setU('g_Texture1', (l) => gl.uniform1i(l, 1));
      }
      if (fx._auxTex2) {
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fx._auxTex2);
        setU('g_Texture2', (l) => gl.uniform1i(l, 2));
      }
      setU('g_Time', (l) => gl.uniform1f(l, timeSec));
      setU('g_PointerPosition', (l) => gl.uniform2f(l, pointer[0] * 0.5 + 0.5, pointer[1] * 0.5 + 0.5));
      for (const [k, v] of Object.entries(custom.boundParams)) {
        setU(k, (l) => {
          if (typeof v === 'number') gl.uniform1f(l, v);
          else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
          else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
          else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
        });
      }
      quadDrawFn();
      return true;
    }

    function runEffects(srcTex, effects, w, h, timeSec, pointer, resScale = 'full', uvRect = null) {
      if (!srcTex || !Array.isArray(effects) || !effects.length) return srcTex;
      const div = resScale === 'quarter' ? 4 : (resScale === 'half' ? 2 : 1);
      const pw = Math.max(1, Math.round(w / div)), ph = Math.max(1, Math.round(h / div));
      const pair = acquirePingPong(pw, ph);
      if (!pair) return srcTex;
      const { ping, pong } = pair;
      let curTex = srcTex, slot = 0;
      const needsCrop = Array.isArray(uvRect) && uvRect.length >= 4 && (
        Math.abs(uvRect[0]) > 1e-4 || Math.abs(uvRect[1]) > 1e-4 ||
        Math.abs(uvRect[2] - 1) > 1e-4 || Math.abs(uvRect[3] - 1) > 1e-4
      );
      if (needsCrop && runSinglePass(15, curTex, ping, EMPTY_FX, timeSec, pointer, uvRect)) {
        curTex = ping.tex; slot = 1;
      }
      for (let i = 0; i < effects.length; i++) {
        const fx = effects[i];
        if (!fx) continue;
        const kind = mapEffectKind(fx.type);
        if (kind === 8) {
          const tA = slot === 0 ? ping : pong;
          if (runSinglePass(8, curTex, tA, fx, timeSec, pointer, [1, 0])) { curTex = tA.tex; slot ^= 1; }
          const tB = slot === 0 ? ping : pong;
          if (runSinglePass(8, curTex, tB, fx, timeSec, pointer, [0, 1])) { curTex = tB.tex; slot ^= 1; }
        } else if (kind > 0) {
          const outT = slot === 0 ? ping : pong;
          if (runSinglePass(kind, curTex, outT, fx, timeSec, pointer, [0, 0])) { curTex = outT.tex; slot ^= 1; }
        } else if (fx.fragSrc) {
          const outT = slot === 0 ? ping : pong;
          if (runCustomPass(curTex, outT, fx, timeSec, pointer)) { curTex = outT.tex; slot ^= 1; }
        }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return curTex;
    }

    function beginCompose(w, h) {
      const t = allocTarget('compose', w, h);
      if (!t) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.viewport(0, 0, t.w, t.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return true;
    }

    function endCompose() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return targets.get('compose')?.tex || null;
    }

    function copySceneToDst(w, h) {
      if (typeof gl.copyTexSubImage2D !== 'function') return null;
      const rw = Math.round(w), rh = Math.round(h);
      if (!(rw > 0 && rh > 0) || rw > maxTexSize || rh > maxTexSize) return null;
      const t = allocTarget('sceneDst', rw, rh);
      if (!t) return null;
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, t.w, t.h);
      return t.tex;
    }

    function needsDstCopy(colorBlendMode, w, h) {
      if (w > 0 && h > 0 && (Math.round(w) > maxTexSize || Math.round(h) > maxTexSize)) return false;
      const m = Number(colorBlendMode) || 0;
      return m > 0 && m !== 2 && m !== 7 && m !== 9 && m !== 26 && m !== 27 && m !== 31;
    }

    function releaseTargets() {
      for (const rec of targets.values()) freeTarget(rec);
      targets.clear();
      for (const pair of pingPongPool.values()) { freeTarget(pair.ping); freeTarget(pair.pong); }
      pingPongPool.clear();
    }

    function destroy() {
      releaseTargets();
      builtins.destroy();
      if (fxProg) try { gl.deleteProgram(fxProg); } catch {}
      if (blendProg) try { gl.deleteProgram(blendProg); } catch {}
      for (const c of customProgs.values()) try { gl.deleteProgram(c.prog); } catch {}
      customProgs.clear();
      failedCustom.clear();
    }

    return {
      supported: true,
      getBuiltinTex: builtins.get,
      needsDstCopy,
      runEffects,
      beginCompose,
      endCompose,
      copySceneToDst,
      getBlendProgram: () => (blendProg && blendU ? { prog: blendProg, u: blendU } : null),
      resize() { releaseTargets(); },
      destroy,
    };
  }

  const exported = Object.freeze({ createFboEffectsPipeline, mapEffectKind });
  G.__agPrismSceneFboEffects = exported;
  if (typeof window !== 'undefined') window.__agPrismSceneFboEffects = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
