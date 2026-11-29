// Obsidian Prism — Channel 21 WE .frag 安全宏转译器（0 eval）、32 种 BlendMode GLSL 库与场景束归一化工具
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const cl = (v, lo, hi, fb) => { const n = Number(v); return Number.isFinite(n) ? (n < lo ? lo : n > hi ? hi : n) : fb; };
  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isSafeUrl = (u) => /^(?:https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/|blob:|data:image\/)/i.test(String(u || '').trim());

  const BLEND_MODE_NAMES = Object.freeze([
    'normal', 'darken', 'multiply', 'color_burn', 'linear_burn', 'darker_color',
    'lighten', 'screen', 'color_dodge', 'linear_dodge', 'lighter_color', 'overlay',
    'soft_light', 'hard_light', 'vivid_light', 'linear_light', 'pin_light', 'hard_mix',
    'difference', 'exclusion', 'subtract', 'divide', 'hue', 'saturation',
    'color', 'luminosity', 'translucent', 'opaque', 'tint', 'glow', 'alpha_add', 'additive',
  ]);

  // 紧凑完整 32 种 Wallpaper Engine colorBlendMode (0..31) GLSL 实现
  const BLEND_GLSL_FN = `
float _luma(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
vec3 _rgb2hsl(vec3 c){
  float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),d=mx-mn,l=(mx+mn)*0.5,s=0.0,h=0.0;
  if(d>1e-5){s=l>0.5?d/(2.0-mx-mn):d/(mx+mn);h=mx==c.r?((c.g-c.b)/d+(c.g<c.b?6.0:0.0)):mx==c.g?((c.b-c.r)/d+2.0):((c.r-c.g)/d+4.0);h/=6.0;}
  return vec3(h,s,l);
}
float _h2c(float p,float q,float t){if(t<0.0)t+=1.0;if(t>1.0)t-=1.0;if(t<1.0/6.0)return p+(q-p)*6.0*t;if(t<0.5)return q;if(t<2.0/3.0)return p+(q-p)*(2.0/3.0-t)*6.0;return p;}
vec3 _hsl2rgb(vec3 hsl){
  if(hsl.y<=1e-5)return vec3(hsl.z);
  float q=hsl.z<0.5?hsl.z*(1.0+hsl.y):hsl.z+hsl.y-hsl.z*hsl.y,p=2.0*hsl.z-q;
  return vec3(_h2c(p,q,hsl.x+1.0/3.0),_h2c(p,q,hsl.x),_h2c(p,q,hsl.x-1.0/3.0));
}
vec3 applyColorBlend(vec3 d,vec3 s,int m){
  if(m==1)return min(d,s);
  if(m==2)return d*s;
  if(m==3)return 1.0-min(vec3(1.0),(1.0-d)/max(s,vec3(0.001)));
  if(m==4)return max(vec3(0.0),d+s-1.0);
  if(m==5)return _luma(s)<_luma(d)?s:d;
  if(m==6)return max(d,s);
  if(m==7)return 1.0-(1.0-d)*(1.0-s);
  if(m==8)return min(vec3(1.0),d/max(1.0-s,vec3(0.001)));
  if(m==9||m==30||m==31)return min(vec3(1.0),d+s);
  if(m==10)return _luma(s)>_luma(d)?s:d;
  if(m==11)return mix(2.0*d*s,1.0-2.0*(1.0-d)*(1.0-s),step(0.5,d));
  if(m==12)return mix(2.0*d*s+d*d*(1.0-2.0*s),sqrt(max(d,vec3(0.0)))*(2.0*s-1.0)+2.0*d*(1.0-s),step(0.5,s));
  if(m==13)return mix(2.0*d*s,1.0-2.0*(1.0-d)*(1.0-s),step(0.5,s));
  if(m==14)return mix(1.0-min(vec3(1.0),(1.0-d)/max(2.0*s,vec3(0.001))),min(vec3(1.0),d/max(2.0*(1.0-s),vec3(0.001))),step(0.5,s));
  if(m==15)return clamp(d+2.0*s-1.0,0.0,1.0);
  if(m==16)return mix(min(d,2.0*s),max(d,2.0*(s-0.5)),step(0.5,s));
  if(m==17)return step(1.0,d+s);
  if(m==18)return abs(d-s);
  if(m==19)return d+s-2.0*d*s;
  if(m==20)return max(vec3(0.0),d-s);
  if(m==21)return min(vec3(1.0),d/max(s,vec3(0.001)));
  if(m>=22&&m<=25){
    vec3 dh=_rgb2hsl(d),sh=_rgb2hsl(s);
    if(m==22)return _hsl2rgb(vec3(sh.x,dh.y,dh.z));
    if(m==23)return _hsl2rgb(vec3(dh.x,sh.y,dh.z));
    if(m==24)return _hsl2rgb(vec3(sh.x,sh.y,dh.z));
    return _hsl2rgb(vec3(dh.x,dh.y,sh.z));
  }
  if(m==28)return d*s;
  if(m==29)return min(vec3(1.0),d+s*s);
  return s;
}`;

  const SAFE_IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
  const fmtDef = (v) => (typeof v === 'boolean' ? (v ? '1' : '0') : (typeof v === 'number' && Number.isFinite(v) ? (Number.isInteger(v) ? String(v) : v.toFixed(5)) : null));

  const parseParamVal = (v) => {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const ns = v.trim().split(/[\s,]+/).map(Number);
      if (ns.length >= 1 && ns.length <= 4 && ns.every(Number.isFinite)) return ns.length === 1 ? ns[0] : ns;
    } else if (Array.isArray(v) && v.length >= 1 && v.length <= 4 && v.every((x) => typeof x === 'number' && Number.isFinite(x))) {
      return v.length === 1 ? v[0] : v.slice();
    }
    return null;
  };

  function transpileWeFragToGlsl300(rawFragSrc, combos = null, params = null) {
    if (typeof rawFragSrc !== 'string' || rawFragSrc.trim().length < 12) return null;
    const normRaw = rawFragSrc.replace(/\r\n?/g, '\n');
    const matMeta = [];
    for (const m of normRaw.matchAll(/\buniform\s+[A-Za-z0-9_]+\s+([A-Za-z_][A-Za-z0-9_]*)\s*;\s*\/\/([^\n]*)/g)) {
      const cmt = m[2], j0 = cmt.indexOf('{'), j1 = cmt.lastIndexOf('}');
      if (j0 < 0 || j1 <= j0) continue;
      try {
        const meta = JSON.parse(cmt.slice(j0, j1 + 1));
        if (meta && typeof meta === 'object') matMeta.push({ u: m[1], k: typeof meta.material === 'string' ? meta.material : '', d: meta.default });
      } catch {}
    }
    let src = normRaw
      .replace(/^\s*#\s*(?:version|include|pragma)\b[^\n]*/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
      .replace(/\bfloat2\b/g, 'vec2').replace(/\bfloat3\b/g, 'vec3').replace(/\bfloat4\b/g, 'vec4')
      .replace(/\bint2\b/g, 'ivec2').replace(/\bint3\b/g, 'ivec3').replace(/\bint4\b/g, 'ivec4')
      .replace(/\bhalf([234])?\b/g, (_, d) => (d ? `vec${d}` : 'float'))
      .replace(/\bfloat2x2\b/g, 'mat2').replace(/\bfloat3x3\b/g, 'mat3').replace(/\bfloat4x4\b/g, 'mat4')
      .replace(/\bCAST([234])\s*\(/g, 'vec$1(').replace(/\btexSample2D\s*\(/g, 'texture(')
      .replace(/\btexture2D\s*\(/g, 'texture(').replace(/\bfrac\s*\(/g, 'fract(')
      .replace(/\blerp\s*\(/g, 'mix(').replace(/\batan2\s*\(/g, 'atan(')
      .replace(/\bddx\s*\(/g, 'dFdx(').replace(/\bddy\s*\(/g, 'dFdy(')
      .replace(/\bvarying\s+/g, 'in ').replace(/\bgl_FragColor\b/g, 'fragColor');

    if (!/\bvoid\s+main\s*\(/.test(src)) return null;
    const helpers = [
      'float saturate(float x){return clamp(x,0.0,1.0);} vec2 saturate(vec2 x){return clamp(x,0.0,1.0);}',
      'vec3 saturate(vec3 x){return clamp(x,0.0,1.0);} vec4 saturate(vec4 x){return clamp(x,0.0,1.0);}',
      'vec2 mul(vec2 v,mat2 m){return v*m;} vec2 mul(mat2 m,vec2 v){return m*v;}',
      'vec3 mul(vec3 v,mat3 m){return v*m;} vec3 mul(mat3 m,vec3 v){return m*v;}',
      'vec4 mul(vec4 v,mat4 m){return v*m;} vec4 mul(mat4 m,vec4 v){return m*v;}',
      'float mul(float a,float b){return a*b;} vec2 mul(vec2 a,vec2 b){return a*b;} vec3 mul(vec3 a,vec3 b){return a*b;}',
    ];
    const defines = [];
    if (combos && typeof combos === 'object') {
      for (const [k, v] of Object.entries(combos)) {
        if (!SAFE_IDENT_RE.test(k)) continue;
        const fv = fmtDef(v); if (fv !== null) defines.push(`#define ${k} ${fv}`);
      }
    }
    const declUniforms = new Set();
    for (const m of src.matchAll(/\buniform\s+[A-Za-z0-9_]+\s+([A-Za-z_][A-Za-z0-9_]*)/g)) declUniforms.add(m[1]);
    const autoUniforms = [];
    const ensureUni = (n, d) => { if (!declUniforms.has(n) && new RegExp(`\\b${n}\\b`).test(src)) { autoUniforms.push(d); declUniforms.add(n); } };
    ensureUni('g_Time', 'uniform float g_Time;');
    ensureUni('g_PointerPosition', 'uniform vec2 g_PointerPosition;');
    ensureUni('g_Screen', 'uniform vec3 g_Screen;');
    for (let i = 0; i < 4; i++) {
      ensureUni(`g_Texture${i}`, `uniform sampler2D g_Texture${i};`);
      ensureUni(`g_Texture${i}Resolution`, `uniform vec4 g_Texture${i}Resolution;`);
    }
    const boundParams = {}, pLower = {};
    if (params && typeof params === 'object') {
      for (const [k, v] of Object.entries(params)) {
        const pv = parseParamVal(v);
        if (pv === null) continue;
        pLower[k.toLowerCase()] = pv;
        if (SAFE_IDENT_RE.test(k)) boundParams[k] = pv;
      }
    }
    for (let i = 0; i < matMeta.length; i++) {
      const mm = matMeta[i];
      if (!SAFE_IDENT_RE.test(mm.u)) continue;
      if (Object.prototype.hasOwnProperty.call(boundParams, mm.u)) continue;
      const fromKey = mm.k ? (params && Object.prototype.hasOwnProperty.call(params, mm.k) ? parseParamVal(params[mm.k]) : pLower[mm.k.toLowerCase()]) : null;
      const val = fromKey !== null && fromKey !== undefined ? fromKey : (mm.d !== undefined ? parseParamVal(mm.d) : null);
      if (val !== null) boundParams[mm.u] = val;
    }
    const header = [
      '#version 300 es', 'precision highp float;', ...defines,
      /\bin\s+vec[24]\s+v_TexCoord\b/.test(src) ? '' : 'in vec2 v_TexCoord;',
      /\bout\s+vec4\s+fragColor\b/.test(src) ? '' : 'out vec4 fragColor;',
      ...autoUniforms, ...helpers,
    ].filter(Boolean).join('\n');
    return { glsl300: `${header}\n${src}`, boundParams, uniformNames: Array.from(declUniforms) };
  }

  function joinAssetUrl(baseUrl, relPath) {
    const rel = String(relPath || '').trim();
    if (!rel || rel.startsWith('__builtin:')) return '';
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
    return typeof raw === 'number' && Number.isFinite(raw) ? [raw, raw] : [fx, fy];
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

  function parseAngles(raw) {
    const norm = (a) => (Number.isFinite(a) ? (Math.abs(a) > 6.3 ? (a * Math.PI) / 180 : a) : 0);
    if (Array.isArray(raw) && raw.length >= 3) return [norm(Number(raw[0])), norm(Number(raw[1])), norm(Number(raw[2]))];
    if (typeof raw === 'string') { const p = raw.trim().split(/\s+/).map(Number); if (p.length >= 3) return [norm(p[0]), norm(p[1]), norm(p[2])]; }
    return [0, 0, norm(Number(raw || 0))];
  }

  function alignmentOffset(align) {
    const a = String(align || 'center').toLowerCase();
    return [a.includes('left') ? 0.5 : (a.includes('right') ? -0.5 : 0), a.includes('bottom') ? 0.5 : (a.includes('top') ? -0.5 : 0)];
  }

  function parseBlend(raw, colorBlendMode) {
    const cm = Number(colorBlendMode);
    if (Number.isFinite(cm) && cm >= 0) { if (cm === 9 || cm === 31) return 1; if (cm === 7) return 2; if (cm === 2) return 3; }
    const s = String(raw || 'normal').trim().toLowerCase();
    return (s === 'additive' || s === 'add' || s === 'lighter') ? 1 : s === 'screen' ? 2 : (s === 'multiply' || s === 'mul') ? 3 : 0;
  }

  function evalKeyframes(anim, tSec) {
    if (!anim || !anim.channels) return null;
    const len = Math.max(1, anim.length || 60), fps = Math.max(1, anim.fps || 30);
    let fr = tSec * fps;
    if (anim.mode === 'mirror') { const cyc = fr % (len * 2); fr = cyc > len ? len * 2 - cyc : cyc; }
    else fr = anim.mode === 'single' ? Math.min(len, fr) : (fr % len);
    const evalCh = (keys) => {
      if (!Array.isArray(keys) || !keys.length) return null;
      if (fr <= keys[0].f) return keys[0].v;
      const last = keys[keys.length - 1]; if (fr >= last.f) return last.v;
      for (let i = 0; i < keys.length - 1; i++) {
        const a = keys[i], b = keys[i + 1];
        if (fr >= a.f && fr <= b.f) return a.v + (b.v - a.v) * ((fr - a.f) / Math.max(1e-5, b.f - a.f));
      }
      return last.v;
    };
    const out = {};
    for (const k of ['c0', 'c1', 'c2', 'c3']) if (anim.channels[k]) out[k] = evalCh(anim.channels[k]);
    return out;
  }

  function calcSpriteUvRect(ss, texW, texH, tSec) {
    if (!ss || !Array.isArray(ss.frames) || !ss.frames.length || !texW || !texH) return [0, 0, 1, 1];
    let tot = 0; for (let i = 0; i < ss.frames.length; i++) tot += Math.max(0.01, ss.frames[i].frametime || 0.1);
    let t = tot > 0 ? (tSec % tot) : 0, fr = ss.frames[0];
    for (let i = 0; i < ss.frames.length; i++) { const ft = Math.max(0.01, ss.frames[i].frametime || 0.1); if (t <= ft) { fr = ss.frames[i]; break; } t -= ft; }
    return [cl(fr.x / texW, 0, 1, 0), cl(1 - (fr.y + fr.height) / texH, 0, 1, 0), cl(fr.width / texW, 0.001, 1, 1), cl(fr.height / texH, 0.001, 1, 1)];
  }

  function extractEffects(rawList, extraUnsup, assetBaseUrl) {
    const o = { shake: [0, 1.4, 7, 0], water: [0, 1, 2, 0], scroll: [0, 0, 0, 0], pulse: [0, 1.2, 1, 0], tintColor: [1, 1, 1], maskPath: '', normalPath: '', list: [], unsupported: Array.isArray(extraUnsup) ? extraUnsup.slice() : [] };
    if (!Array.isArray(rawList)) return o;
    for (let i = 0; i < rawList.length; i++) {
      const fx = rawList[i]; if (!isObj(fx) || fx.visible === false || fx.enabled === false) continue;
      const p0 = (Array.isArray(fx.passes) && isObj(fx.passes[0]?.params)) ? { ...fx.passes[0].params, ...fx } : fx;
      const type = String(fx.type || fx.name || fx.effect || '').trim().toLowerCase();
      const mk = String(fx.maskAsset || fx.mask || fx.maskTexture || fx.opacityMask || '').trim();
      const nm = String(fx.normalAsset || fx.normalMap || fx.flowMap || fx.normalTexture || '').trim();
      const passTexs = Array.isArray(fx.passes?.[0]?.textures) ? fx.passes[0].textures : [];
      const aux1 = nm || String(passTexs[1] || '').trim(), aux2 = String(passTexs[2] || '').trim();
      if (mk && !o.maskPath) o.maskPath = mk;
      if (nm && !o.normalPath) o.normalPath = nm;
      o.list.push({
        type, file: String(fx.file || ''), name: String(fx.name || ''),
        passes: Array.isArray(fx.passes) ? fx.passes : [{ params: p0, combos: {} }],
        fragSrc: typeof fx.fragSrc === 'string' ? fx.fragSrc : '',
        maskUrl: mk && !mk.startsWith('__builtin:') ? joinAssetUrl(assetBaseUrl, mk) : '', maskBuiltin: mk.startsWith('__builtin:') ? mk.slice(10) : '',
        aux1Url: aux1 && !aux1.startsWith('__builtin:') ? joinAssetUrl(assetBaseUrl, aux1) : '', aux1Builtin: aux1.startsWith('__builtin:') ? aux1.slice(10) : '',
        aux2Url: aux2 && !aux2.startsWith('__builtin:') ? joinAssetUrl(assetBaseUrl, aux2) : '', aux2Builtin: aux2.startsWith('__builtin:') ? aux2.slice(10) : '',
        _maskTex: null, _auxTex1: null, _auxTex2: null, _tintColor: p0.color || p0.tint ? parseV3(p0.color || p0.tint, [1, 1, 1]) : [1, 1, 1],
      });
      if (/shake|sway|swing|foliage|wind/.test(type)) {
        const isFol = /foliage|auto_sway/.test(type);
        const rawS = Number(p0.strength ?? p0.amplitude ?? p0.amount);
        const amp = isFol
          ? (Number.isFinite(rawS) ? cl(rawS * rawS * 0.005, 0.0001, 0.025, 0.0008) : 0.0008)
          : cl(p0.strength ?? p0.amplitude ?? p0.amount, 0.0005, 0.02, 0.004);
        o.shake[0] = Math.max(o.shake[0], amp);
        o.shake[1] = cl(p0.speed ?? p0.rate, 0.1, 12, 1.6); o.shake[2] = cl(p0.frequency ?? p0.freq ?? p0.scale, 1, 40, 7.5); o.shake[3] = cl(p0.phase ?? i * 1.1, 0, 6.283, i * 1.1);
      } else if (/waterwaves|waterripple|ripple|water/.test(type)) {
        const isRip = /ripple/.test(type);
        const rawW = Number(isRip ? (p0.ripplestrength ?? p0.strength ?? p0.scale ?? p0.amplitude) : (p0.strength ?? p0.scale ?? p0.amplitude));
        const wAmp = isRip ? (Number.isFinite(rawW) ? cl(rawW * rawW, 0.0005, 0.025, 0.008) : 0.008) : cl(rawW, 0.001, 0.05, 0.01);
        o.water[0] = Math.max(o.water[0], wAmp);
        o.water[1] = cl(p0.speed ?? p0.animationspeed, 0.1, 10, 1.1); o.water[2] = cl(p0.tiling ?? p0.freq ?? p0.waveScale, 0.3, 12, 2.2);
      } else if (/scroll/.test(type)) {
        const sp = parseV2(p0.speed ?? [p0.speedX ?? p0.speedx ?? p0.x, p0.speedY ?? p0.speedy ?? p0.y], 0.03, 0);
        o.scroll = [cl(sp[0], -2, 2, 0.03), cl(sp[1], -2, 2, 0), 1, mk ? 1 : 0];
      } else if (/pulse|tint|glow|breathe/.test(type)) {
        if (/pulse|glow|breathe/.test(type) || p0.pulseAmp !== undefined || p0.amplitude !== undefined) {
          o.pulse[0] = Math.max(o.pulse[0], cl(p0.amplitude ?? p0.pulseAmp ?? p0.amount, 0.01, 0.6, 0.12));
          o.pulse[1] = cl(p0.speed, 0.1, 12, 1.4); o.pulse[2] = cl(p0.base ?? p0.brightness, 0.4, 1.5, 1.0);
        }
        if (p0.color || p0.tint || /tint/.test(type)) { o.tintColor = parseV3(p0.color || p0.tint, [1, 1, 1]); o.pulse[3] = cl(p0.tintMix ?? p0.mix ?? p0.alpha, 0, 1, 0.45); }
      } else if (type && !/opacity|rounded_mask|blur|color_grading|hue_shift|blend|godrays|shine|lightshafts|depthparallax|time_switching|vhs|iris|visible_area|custom_shader/.test(type)) {
        o.unsupported.push(type);
      }
    }
    return o;
  }

  function b64ToU8(s) {
    if (typeof s !== 'string' || !s) return null;
    try {
      if (typeof atob === 'function') { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
      if (typeof Buffer === 'function') return new Uint8Array(Buffer.from(s, 'base64'));
    } catch {}
    return null;
  }

  function decodeMesh(raw) {
    if (!isObj(raw)) return null;
    const MAX_V = 16384, MAX_I = 65536;
    let verts = null, indices = null;
    if (typeof raw.vb64 === 'string' && typeof raw.ib64 === 'string') {
      if (raw.vb64.length > 350000 || raw.ib64.length > 175000) return null;
      const vb = b64ToU8(raw.vb64), ib = b64ToU8(raw.ib64);
      if (!vb || !ib || vb.byteLength < 48 || vb.byteLength % 16 !== 0 || ib.byteLength < 6 || ib.byteLength % 6 !== 0) return null;
      verts = new Float32Array(vb.buffer, vb.byteOffset, vb.byteLength >> 2);
      indices = new Uint16Array(ib.buffer, ib.byteOffset, ib.byteLength >> 1);
    } else if (Array.isArray(raw.v || raw.vertices) && Array.isArray(raw.i || raw.indices)) {
      const rv = raw.v || raw.vertices, ri = raw.i || raw.indices;
      if (rv.length < 12 || rv.length > MAX_V * 4 || rv.length % 4 !== 0 || ri.length < 3 || ri.length > MAX_I || ri.length % 3 !== 0) return null;
      const vc0 = rv.length >> 2;
      for (let i = 0; i < ri.length; i++) if (!Number.isInteger(ri[i]) || ri[i] < 0 || ri[i] >= vc0) return null;
      verts = new Float32Array(rv); indices = new Uint16Array(ri);
    } else return null;
    const vc = verts.length >> 2, ic = indices.length;
    if (vc < 3 || vc > MAX_V || ic < 3 || ic > MAX_I) return null;
    for (let j = 0; j < verts.length; j++) if (!Number.isFinite(verts[j])) return null;
    for (let i = 0; i < ic; i++) if (indices[i] >= vc) return null;
    return { vc, ic, verts, indices };
  }

  function normalizeSceneBundle(rawBundle, assetBaseUrl) {
    const b = isObj(rawBundle) ? rawBundle : {}, or = isObj(b.ortho) ? b.ortho : {};
    const ow = cl(or.width ?? b.width, 64, 16384, 1920), oh = cl(or.height ?? b.height, 64, 16384, 1080);
    const clearColor = parseV3(b.clearColor || b.backgroundColor, [0.043, 0.043, 0.055]);
    const cam = isObj(b.camera) ? b.camera : {};
    const camEye = parseV2(cam.eye, 0, 0), camCtr = parseV2(cam.center, 0, 0);
    const camOffset = [cl(camEye[0] || camCtr[0], -ow, ow, 0), cl(camEye[1] || camCtr[1], -oh, oh, 0)];
    const rawLayers = Array.isArray(b.layers) ? b.layers : (Array.isArray(b.objects) ? b.objects : []);
    const layers = [], unsup = Array.isArray(b.unsupportedEffects) ? b.unsupportedEffects.slice() : [];
    let puppetFallback = Boolean(b.puppetFallback), fallbackReason = b.fallbackReason ? String(b.fallbackReason) : '';
    for (let i = 0; i < rawLayers.length; i++) {
      const l = rawLayers[i]; if (!isObj(l) || l.visible === false || l.kind === 'sound' || l.type === 'sound' || l.audio) continue;
      const layerKind = String(l.layerKind || (l.text ? 'text' : 'image')).toLowerCase();
      const srcPath = String(l.video || l.asset || l.image || l.texture || l.src || l.file || '').trim();
      const hasMesh = l.mesh !== undefined && l.mesh !== null;
      const mesh = hasMesh ? decodeMesh(l.mesh) : null;
      if (!mesh && (hasMesh || /\.mdl$/i.test(srcPath))) {
        unsup.push(`mdl:${l.name || i}`); puppetFallback = true;
        if (!fallbackReason) fallbackReason = 'MDL_INVALID_MESH';
        continue;
      }
      const builtinTex = l.builtinTex || (srcPath.startsWith('__builtin:') ? srcPath.slice(10) : '');
      const url = builtinTex || layerKind === 'text' || layerKind === 'compose' || layerKind === 'fullscreen' ? '' : joinAssetUrl(assetBaseUrl, srcPath);
      if (!url && !builtinTex && layerKind !== 'text' && layerKind !== 'compose' && layerKind !== 'fullscreen') continue;
      const fx = extractEffects(l.effects, l.unsupportedEffects, assetBaseUrl);
      for (let u = 0; u < fx.unsupported.length; u++) unsup.push(fx.unsupported[u]);
      const colorBlendMode = Number.isFinite(Number(l.colorBlendMode)) ? Math.max(0, Math.min(31, Math.round(Number(l.colorBlendMode)))) : 0;
      const angles = parseAngles(l.angles ?? l.rotation ?? l.angle ?? 0);
      layers.push({
        id: String(l.id ?? l.name ?? `layer-${i}`), parent: l.parent != null ? String(l.parent) : null, layerKind,
        zIndex: Number.isFinite(Number(l.zIndex ?? l.order)) ? Number(l.zIndex ?? l.order) : i, orderIndex: i,
        url, builtinTex, isVideo: Boolean(l.isVideo || l.isMp4 || l.video || /\.(?:mp4|webm)(?:$|\?)/i.test(srcPath)),
        text: layerKind === 'text' ? String(l.text || '') : '', font: String(l.font || 'sans-serif'),
        pointsize: cl(l.pointsize, 6, 256, 32), horizontalAlign: String(l.horizontalAlign || 'center'),
        color: parseV3(l.color, [1, 1, 1]), origin: parseV2(l.origin ?? l.position, ow * 0.5, oh * 0.5),
        size: parseV2(l.size, ow, oh), alignment: String(l.alignment || 'center'), alignOff: alignmentOffset(l.alignment),
        scale: parseV2(l.scale, 1, 1), angles, angle: angles[2], alpha: cl(l.alpha ?? l.opacity, 0, 1, 1),
        blendMode: parseBlend(l.blendMode ?? l.blend ?? l.blending, colorBlendMode), colorBlendMode,
        parallaxDepth: parseV2(l.parallaxDepth ?? l.parallax, 0.15, 0.15),
        texFlags: isObj(l.texFlags) ? l.texFlags : null, spritesheet: isObj(l.spritesheet) ? l.spritesheet : null,
        texWidth: Number(l.texWidth || l.width) || 0, texHeight: Number(l.texHeight || l.height) || 0,
        animations: isObj(l.animations) ? l.animations : null, mesh, _vbo: null, _ibo: null, fx,
        maskUrl: fx.maskPath && !fx.maskPath.startsWith('__builtin:') ? joinAssetUrl(assetBaseUrl, fx.maskPath) : '',
        normalUrl: fx.normalPath && !fx.normalPath.startsWith('__builtin:') ? joinAssetUrl(assetBaseUrl, fx.normalPath) : '',
        tex: null, maskTex: null, normalTex: null, videoEl: null, imgEl: null, textCanvas: null,
        texReady: Boolean(builtinTex || layerKind === 'compose' || layerKind === 'fullscreen'), videoDirty: false,
      });
    }
    layers.sort((a, c) => (a.zIndex - c.zIndex) || (a.orderIndex - c.orderIndex));
    // 相机偏移背景安全边界保护：若铺满视口的背景层余量不足，钳制 camOffset 防止露出灰边
    let minCx = -Infinity, maxCx = Infinity, minCy = -Infinity, maxCy = Infinity, hasBg = false;
    for (let i = 0; i < layers.length; i++) {
      const ly = layers[i];
      if (ly.mesh || (ly.layerKind !== 'image' && ly.layerKind !== 'video') || ly.alpha < 0.85 || Math.abs(ly.angle) > 0.25) continue;
      const w = Math.abs(ly.size[0] * ly.scale[0]), h = Math.abs(ly.size[1] * ly.scale[1]);
      if (w < ow * 0.95 || h < oh * 0.95) continue;
      hasBg = true;
      const lf = ly.origin[0] + (ly.alignOff[0] - 0.5) * w, rt = ly.origin[0] + (ly.alignOff[0] + 0.5) * w;
      const bt = ly.origin[1] + (ly.alignOff[1] - 0.5) * h, tp = ly.origin[1] + (ly.alignOff[1] + 0.5) * h;
      if (lf > minCx) minCx = lf;
      if (rt - ow < maxCx) maxCx = rt - ow;
      if (bt > minCy) minCy = bt;
      if (tp - oh < maxCy) maxCy = tp - oh;
    }
    if (hasBg) {
      camOffset[0] = minCx <= maxCx ? cl(camOffset[0], minCx, maxCx, 0) : 0;
      camOffset[1] = minCy <= maxCy ? cl(camOffset[1], minCy, maxCy, 0) : 0;
    }
    return {
      ortho: { width: ow, height: oh }, camOffset, clearColor,
      camera: isObj(b.camera) ? b.camera : { eye: [camEye[0], camEye[1], 1], center: [camCtr[0], camCtr[1], 0], up: [0, 1, 0] },
      puppetFallback, fallbackReason,
      layers, particles: Array.isArray(b.particles) ? b.particles : [], unsupportedEffects: unsup,
    };
  }

  function rasterizeTextCanvas(doc, layer) {
    if (!doc?.createElement || !layer.text) return null;
    try {
      const c = doc.createElement('canvas');
      const w = Math.max(64, Math.min(2048, Math.round(layer.size[0] || 512))), h = Math.max(32, Math.min(1024, Math.round(layer.size[1] || 128)));
      c.width = w; c.height = h;
      const cx = c.getContext?.('2d'); if (!cx) return null;
      cx.clearRect?.(0, 0, w, h);
      cx.fillStyle = `rgb(${Math.round(layer.color[0] * 255)},${Math.round(layer.color[1] * 255)},${Math.round(layer.color[2] * 255)})`;
      cx.font = `${Math.round(layer.pointsize)}px sans-serif`;
      cx.textAlign = layer.horizontalAlign === 'left' ? 'left' : (layer.horizontalAlign === 'right' ? 'right' : 'center');
      cx.textBaseline = 'middle';
      const lines = layer.text.split('\n').slice(0, 12), lh = layer.pointsize * 1.25;
      const startY = h * 0.5 - ((lines.length - 1) * lh) * 0.5, tx = cx.textAlign === 'left' ? 8 : (cx.textAlign === 'right' ? w - 8 : w * 0.5);
      for (let i = 0; i < lines.length; i++) cx.fillText?.(lines[i], tx, startY + i * lh);
      return c;
    } catch { return null; }
  }

  // 正统 Y-up 正交投影顶点/片元着色器（origin.y=0 在底部，ortho.height 在顶部；支持 9 宫格锚点、负 scale 镜像、3D angles、相机偏移与 .mdl Bind Pose 网格）
  const STAGE_VERT_300 = `#version 300 es
precision highp float;
in vec2 aPos;in vec2 aUv;
uniform vec2 uViewport,uOrtho,uCamOffset,uOrigin,uSize,uScale,uAlignOff,uParallaxDepth,uPointer;
uniform vec3 uAngles;
uniform float uFitContain,uYieldShiftX,uMeshMode;
out vec2 vUv;
void main(){
  float sx=uViewport.x/max(1.0,uOrtho.x),sy=uViewport.y/max(1.0,uOrtho.y);
  float fit=uFitContain>0.5?min(sx,sy):max(sx,sy);
  vec2 loc=uMeshMode>0.5?(aPos*uScale):((aPos*0.5+uAlignOff)*(uSize*uScale));
  float cx=cos(uAngles.x),cy=cos(uAngles.y);
  loc=vec2(loc.x*mix(1.0,cy,0.85),loc.y*mix(1.0,cx,0.85));
  float cz=cos(uAngles.z),sz=sin(uAngles.z);
  vec2 rot=vec2(loc.x*cz-loc.y*sz,loc.x*sz+loc.y*cz);
  vec2 pShift=vec2(-uPointer.x*28.0*uParallaxDepth.x,-uPointer.y*20.0*uParallaxDepth.y);
  vec2 yShift=vec2(uYieldShiftX*uOrtho.x*(0.45+0.55*abs(uParallaxDepth.x)),0.0);
  vec2 world=(uOrigin-uOrtho*0.5-uCamOffset)+rot+pShift+yShift;
  vec2 ndc=(world*fit)/(uViewport*0.5);
  gl_Position=vec4(ndc.x,ndc.y,0.0,1.0);
  vUv=aUv;
}`;

  const STAGE_FRAG_300 = `#version 300 es
precision highp float;
uniform sampler2D uMainTex,uMaskTex,uNormalTex;
uniform float uTime,uAlpha;
uniform int uBlendMode;
uniform vec4 uShake,uWater,uScroll,uPulse,uUvRect;
uniform vec3 uTintColor,uLayerColor;
in vec2 vUv;
out vec4 fragColor;
void main(){
  vec2 uv=uUvRect.xy+vUv*uUvRect.zw;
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
  vec3 col=tx.rgb*uLayerColor+vec3(wSpec*0.18);
  if(uPulse.x>0.0001)col*=uPulse.z+sin(uTime*uPulse.y)*uPulse.x*m;
  if(uPulse.w>0.001)col=mix(col,col*uTintColor,clamp(uPulse.w*m,0.0,1.0));
  float a=clamp(tx.a*uAlpha,0.0,1.0);
  if(uBlendMode==2)fragColor=vec4(col*a,a);
  else if(uBlendMode==3)fragColor=vec4(mix(vec3(1.0),col,a),a);
  else fragColor=vec4(col,a);
}`;

  const STAGE_VERT_100 = STAGE_VERT_300.replace('#version 300 es\n', '').replace('in vec2 aPos;in vec2 aUv;', 'attribute vec2 aPos;attribute vec2 aUv;').replace('out vec2 vUv;', 'varying vec2 vUv;');
  const STAGE_FRAG_100 = STAGE_FRAG_300.replace('#version 300 es\n', '').replace('in vec2 vUv;', 'varying vec2 vUv;').replace('out vec4 fragColor;\n', '').replace(/texture\(/g, 'texture2D(').replace(/fragColor=/g, 'gl_FragColor=');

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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
    return tex;
  }

  function evalLayerProps(l, tSec) {
    const org = l.origin.slice(), scl = l.scale.slice(), ang = l.angles.slice(), col = l.color.slice();
    let alp = l.alpha;
    if (l.animations) {
      const ao = l.animations.origin ? evalKeyframes(l.animations.origin, tSec) : null;
      if (ao) { if (ao.c0 != null) org[0] = ao.c0; if (ao.c1 != null) org[1] = ao.c1; }
      const as = l.animations.scale ? evalKeyframes(l.animations.scale, tSec) : null;
      if (as) { if (as.c0 != null) scl[0] = as.c0; if (as.c1 != null) scl[1] = as.c1; }
      const aa = l.animations.angles ? evalKeyframes(l.animations.angles, tSec) : null;
      if (aa) { if (aa.c0 != null) ang[0] = aa.c0; if (aa.c1 != null) ang[1] = aa.c1; if (aa.c2 != null) ang[2] = aa.c2; }
      const al = l.animations.alpha ? evalKeyframes(l.animations.alpha, tSec) : null;
      if (al && al.c0 != null) alp = cl(al.c0, 0, 1, alp);
      const ac = l.animations.color ? evalKeyframes(l.animations.color, tSec) : null;
      if (ac) { if (ac.c0 != null) col[0] = cl(ac.c0, 0, 1, col[0]); if (ac.c1 != null) col[1] = cl(ac.c1, 0, 1, col[1]); if (ac.c2 != null) col[2] = cl(ac.c2, 0, 1, col[2]); }
    }
    return { org, scl, ang, alp, col };
  }

  const exported = Object.freeze({
    BLEND_MODE_NAMES, BLEND_GLSL_FN, transpileWeFragToGlsl300,
    STAGE_VERT_300, STAGE_FRAG_300, STAGE_VERT_100, STAGE_FRAG_100, compileProgram, makeSolidTex, evalLayerProps,
    isSafeUrl, joinAssetUrl, alignmentOffset, evalKeyframes, calcSpriteUvRect, normalizeSceneBundle, rasterizeTextCanvas,
  });
  G.__agPrismSceneWeGlsl = exported;
  if (typeof window !== 'undefined') window.__agPrismSceneWeGlsl = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
