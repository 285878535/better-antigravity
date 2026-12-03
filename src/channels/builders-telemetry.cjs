// 第十三通道（Ch13 Telemetry 遥测状态栏与实体试管）按需独立构建器：纯静态合法压缩 + 数据池 Deflate/Base91 无损打包
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const {
  getFileSig,
  sha256Text,
  computeHash,
  serializeJsonForEval,
} = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { tokenizeJs } = require('../compiler/js-tokenizer.cjs');
const { mangleSafeLocals } = require('../compiler/js-mangler.cjs');
const { minifyEmbeddedCssTemplate, packTextJsExpr } = require('../compiler/js-serializer.cjs');
const { minifyEmbeddedGlslTemplates } = require('../compiler/part-preprocess.cjs');
const {
  minifyJs,
  minifySingleSource,
  scanModulePoolCandidates,
  applyModulePoolReplacements,
} = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const TELEMETRY_FILES = Object.freeze([
  'vial-core.js',
  'vendor/pulse-dashboard/capsule-skin.js',
  'vendor/pulse-dashboard/telemetry-popover-layout.js',
  'vendor/pulse-dashboard/telemetry-speed-card.js',
  'pulse-vial-bridge.js',
  'vendor/pulse-dashboard/inline-fallback.js',
]);

const TELEMETRY_CFG_KEYS = Object.freeze([
  'telemetryModule',
  'telemetryQuotaMode',
  'telemetryMetrics',
  'telemetrySpeedCard',
  'telemetryCardOrder',
  'language',
  'lang',
]);

// 91 字符安全 ASCII（32..126 剔除 " < > \），用于将纯数据 deflateRaw 字节流无损嵌入 JS 字符串
const SAFE_B91_CHARS = (() => {
  const out = [];
  for (let c = 32; c <= 126; c++) {
    if (c !== 34 && c !== 60 && c !== 62 && c !== 92) out.push(String.fromCharCode(c));
  }
  return out;
})();

function encodeSafeBase91(buf) {
  let b = 0;
  let n = 0;
  let out = '';
  for (let i = 0; i < buf.length; i++) {
    b |= buf[i] << n;
    n += 8;
    if (n > 13) {
      let v = b & 8191;
      if (v > 88) { b >>= 13; n -= 13; }
      else { v = b & 16383; b >>= 14; n -= 14; }
      out += SAFE_B91_CHARS[v % 91] + SAFE_B91_CHARS[(v / 91) | 0];
    }
  }
  if (n) {
    out += SAFE_B91_CHARS[b % 91];
    if (n > 7 || b > 90) out += SAFE_B91_CHARS[(b / 91) | 0];
  }
  return out;
}

// 零依赖纯 JS 同步 RFC 1951 Inflate + Base91 纯数据解码器（0 eval / 0 Function / 0 atob，仅解压纯数据字符串）
const PACK_DEFLATE_B91_DEC = minifySingleSource(
  `(s,u)=>{const E=()=>{throw new Error('b91')};if(typeof s!=='string'||!(u>=0))E();const m=c=>c-32-(c>34)-(c>60)-(c>62)-(c>92),d=[],O=new Uint8Array(u);let v=-1,b=0,n=0,i=0,p=0,P=0,L=0,f=0,t,e,q,h,k;for(;i<s.length;i++){const x=s.charCodeAt(i),c=m(x);if(x<32||x>126||x===34||x===60||x===62||x===92||c<0||c>90)E();if(v<0)v=c;else{v+=c*91;b|=v<<n;n+=(v&8191)>88?13:14;do{d.push(b&255);b>>=8;n-=8}while(n>7);v=-1}}if(v>=0)d.push((b|v<<n)&255);const g=w=>{while(L<w){if(p>=d.length)E();P|=d[p++]<<L;L+=8}const r=P&((1<<w)-1);P>>>=w;L-=w;return r},H=a=>{let M=0,C=[],S=[],T={},j=0;for(;j<a.length;j++)if(a[j]>M)M=a[j];for(j=0;j<=M;j++)C[j]=0;for(j=0;j<a.length;j++)C[a[j]]++;C[0]=0;for(let c=0,z=1;z<=M;z++){c=(c+C[z-1])<<1;S[z]=c}for(j=0;j<a.length;j++){const l=a[j];if(l)T[(S[l]++<<4)|l]=j}return[T,M]},D=([T,M])=>{let c=0,l=1;for(;l<=M;l++){c=(c<<1)|g(1);const r=T[(c<<4)|l];if(r!==void 0)return r}E()};const FL=[],FD=[];for(i=0;i<288;i++)FL[i]=i<144?8:i<256?9:i<280?7:8;for(i=0;i<32;i++)FD[i]=5;const FH=H(FL),DH=H(FD),LO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];for(q=0;!f;){f=g(1);t=g(2);if(t===3)E();if(!t){L&=~7;p-=L>>3;P=L=0;if(p+4>d.length)E();e=d[p]|(d[p+1]<<8);if((e^(d[p+2]|(d[p+3]<<8)))!==65535)E();p+=4;if(p+e>d.length||q+e>u)E();while(e--)O[q++]=d[p++]}else{if(t===1){h=FH;k=DH}else{const hl=g(5)+257,hd=g(5)+1,hc=g(4)+4,cl=new Uint8Array(19),ll=[];if(hl>286||hd>30)E();for(i=0;i<hc;i++)cl[LO[i]]=g(3);const CH=H(cl);for(i=0;i<hl+hd;){const x=D(CH);if(x<16)ll[i++]=x;else{if(x===16&&!i)E();const r=x===16?g(2)+3:x===17?g(3)+3:g(7)+11,z=x===16?ll[i-1]:0;if(i+r>hl+hd)E();for(let j=0;j<r;j++)ll[i++]=z}}h=H(ll.slice(0,hl));k=H(ll.slice(hl))}for(;;){const s0=D(h);if(s0<256){if(q>=u)E();O[q++]=s0}else if(s0===256)break;else{const eb=s0>264&&s0<285?(s0-261)>>2:0,ln=s0<265?s0-254:s0===285?258:((((s0-261)&3)|4)<<eb)+3+g(eb),ds=D(k),de=ds>3?(ds>>1)-1:0,db=ds<4?ds+1:(((ds&1)|2)<<de)+1+g(de);if(!db||db>q||q+ln>u)E();for(let j=0;j<ln;j++){O[q]=O[q-db];q++}}}}}if(typeof TextDecoder==='function')return new TextDecoder().decode(O.subarray(0,q));let R='';for(i=0;i<q;){const c=O[i++];if(c<128)R+=String.fromCharCode(c);else if(c<224)R+=String.fromCharCode(((c&31)<<6)|(O[i++]&63));else if(c<240)R+=String.fromCharCode(((c&15)<<12)|((O[i++]&63)<<6)|(O[i++]&63));else{const cp=(((c&7)<<18)|((O[i++]&63)<<12)|((O[i++]&63)<<6)|(O[i++]&63))-65536;R+=String.fromCharCode(55296|(cp>>10),56320|(cp&1023))}}return R}`,
  { allowMemberProps: false }
);

const TELEMETRY_WRAPPER_TPL = (
  '(()=>{' +
  minifySingleSource(
    `try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const g=globalThis,w=typeof window!=='undefined'?window:g,d=document,GK='__agPrismTelemetry __agVialCore __agPrismCapsuleSkin __agCsPulseCardLayout __agCsTelemetrySpeedCard __agCsPulseVialBridge __agCsPulseBridgeInst'.split(' '),HP='display position left top width height opacity pointer-events visibility overflow'.split(' '),gp=()=>w.__agPrism||w.__agClaudeStyle;
const sv=(k,v)=>{if(v)try{w[k]=g[k]=v}catch{}};
const cl=()=>{try{gp()?.detachTelemetry?.()}catch{}try{(w[GK[6]]||g[GK[6]])?.destroy?.()}catch{}try{(w[GK[0]]||g[GK[0]])?.destroy?.()}catch{}try{d.querySelectorAll?.('[data-ag-prism-fallback="1"]')?.forEach?.(n=>n.remove())}catch{}try{d.querySelectorAll?.('[data-ag-prism-hidden="1"]')?.forEach?.(e=>{e.removeAttribute('data-ag-prism-hidden');const s=e.style;if(s?.removeProperty)for(const p of HP)s.removeProperty(p)})}catch{}for(const k of GK)try{delete w[k];delete g[k]}catch{}};
const bC=__BC__,tH=__TH__,mR=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(''+(d.title||''))))return{ok:!1,status:'skipped-non-host'};let lC=null;try{const s=gp()?.getState?.();if(s?.cfg&&typeof s.cfg==='object')lC=s.cfg}catch{}if(lC&&(lC.telemetryModule==='off'||lC.telemetryModule===!1)){cl();return{ok:!0,status:'off',skippedByLiveCfg:!0}}const eC=lC||bC,ex=w[GK[0]]||g[GK[0]];if(ex&&ex.__prismCodeHash===tH&&(w[GK[1]]||g[GK[1]])&&(w[GK[5]]||g[GK[5]])){try{ex.sync?.(eC)}catch{}try{gp()?.syncTelemetry?.()}catch{}return{ok:!0,reused:!0,codeHash:tH}}cl();__RT__;const mt=w[GK[0]]||g[GK[0]];if(mt&&typeof mt==='object'){mt.__prismCodeHash=tH;sv(GK[0],mt)}for(let i=1;i<6;i++)sv(GK[i],g[GK[i]]||w[GK[i]]);try{mt?.sync?.(eC)}catch{}try{gp()?.syncTelemetry?.()}catch{}try{gp()?.syncAbsorbed?.()}catch{}return{ok:!0,status:'mounted',codeHash:tH}};
if((needDomMarkerOnReady||!d.documentElement)&&d.addEventListener){d.addEventListener('DOMContentLoaded',()=>{try{mR()}catch{}},{once:!0});return{ok:!0,status:'deferred',codeHash:tH}}return mR()}catch(e){return __ERR_BND__(e)}`,
    { allowMemberProps: false }
  ).replace(
    /__ERR_BND__\(([^)]+)\)/,
    (_, v) => `{ok:!1,status: 'error', channel: 'telemetry',error:String(${v}&&${v}.message||${v}).slice(0,300),stack:String(${v}&&${v}.stack||'').slice(0,600)}`
  ) +
  '})()'
);

function unwrapConfigAndOpts(config, opts, cfgKeys) {
  let resolvedCfg = config;
  let resolvedOpts = opts;
  if (
    !resolvedOpts &&
    config &&
    typeof config === 'object' &&
    ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
    !cfgKeys.some((k) => k in config)
  ) {
    resolvedOpts = config;
    resolvedCfg = null;
  }
  return { resolvedCfg, resolvedOpts };
}

// 纯数据静态压缩：对比 packTextJsExpr 与 Deflate+Base91，经 vm 沙箱往返一致校验后择优
function packDataPoolExpr(text) {
  const lzExpr = packTextJsExpr(text, 760);
  try {
    const raw = Buffer.from(text, 'utf8');
    const def = zlib.deflateRawSync(raw, { level: 9 });
    const b91 = encodeSafeBase91(def);
    const expr = `(${PACK_DEFLATE_B91_DEC})("${b91}",${raw.length})`;
    if (Buffer.byteLength(expr, 'utf8') < Buffer.byteLength(lzExpr, 'utf8')) {
      const check = vm.runInNewContext(expr, {}, { timeout: 1500 });
      if (check === text) return expr;
    }
  } catch {}
  return lzExpr;
}

// 编译期将各模块静态 CSS/i18n 表展开为纯字面量（便于跨模块统一字符串池与 Deflate 高倍率压缩）
function preprocessTelemetryEntry(rel, rawSrc) {
  let src = minifyEmbeddedCssTemplate(minifyEmbeddedGlslTemplates(rawSrc));

  if (rel === 'vendor/pulse-dashboard/telemetry-popover-layout.js') {
    src = src.replace(/const CSS=\(\(\)=>\{[\s\S]*?\}\)\(\);/, (m) => {
      try {
        const val = vm.runInNewContext(m.replace(/^const CSS=/, ''), { Z: (s) => s.split('|') }, { timeout: 500 });
        return typeof val === 'string' ? `const CSS=${JSON.stringify(val)};` : m;
      } catch { return m; }
    });
    src = src.replace(/const CSS\s*=\s*\[([\s\S]*?)\]\.join\(''\);/, (m, body) => {
      try {
        const joined = vm.runInNewContext(`[${body}].join('')`, {}, { timeout: 500 });
        return typeof joined === 'string' ? `const CSS=${JSON.stringify(joined)};` : m;
      } catch { return m; }
    });
    src = src.replace(/const RAW_LOCALES\s*=\s*\[([\s\S]*?)\];/, (m, body) => {
      try {
        const arr = vm.runInNewContext(`[${body}]`, {}, { timeout: 500 });
        if (Array.isArray(arr) && arr.every((x) => typeof x === 'string' && !x.includes('\n'))) {
          return `const RAW_LOCALES=${JSON.stringify(arr.join('\n'))}.split("\\n");`;
        }
      } catch {}
      return m;
    });
  } else if (rel === 'vendor/pulse-dashboard/telemetry-speed-card.js') {
    src = src.replace(/const RAW_LOCALES\s*=\s*\{([\s\S]*?)\};/, (m, body) => {
      try {
        const obj = vm.runInNewContext(`({${body}})`, {}, { timeout: 500 });
        const rows = Object.entries(obj).map(([k, v]) => `${k}=${v}`);
        if (rows.length && rows.every((r) => !r.includes('\n'))) {
          return `const RAW_LOCALES=Object.fromEntries(${JSON.stringify(rows.join('\n'))}.split("\\n").map(r=>{const i=r.indexOf("=");return[r.slice(0,i),r.slice(i+1)]}));`;
        }
      } catch {}
      return m;
    });
  } else if (rel === 'vendor/pulse-dashboard/capsule-skin.js') {
    src = src.replace(/const WD\s*=[\s\S]*?const wpCss\s*=[\s\S]*?\.replace\([^;]+;\s*\n/, (m) => {
      try {
        const ctx = {};
        vm.runInNewContext(`${m};globalThis.__W=wpCss;globalThis.__D=WD;`, ctx, { timeout: 500 });
        if (typeof ctx.__W === 'string' && typeof ctx.__D === 'string') {
          return `const WD=${JSON.stringify(ctx.__D)},wpCss=${JSON.stringify(ctx.__W)};\n`;
        }
      } catch {}
      return m;
    });
  } else if (rel === 'pulse-vial-bridge.js') {
    const iN = src.indexOf('let N=null');
    const iCut = src.indexOf(',PV=');
    const iL0 = src.indexOf(',L0=Z(');
    if (iN >= 0 && iCut > iN && iL0 > iCut) {
      try {
        const ctx = { G: {} };
        vm.runInNewContext(`${src.slice(iN, iL0)};globalThis.__C=CSS;globalThis.__U=U0;`, ctx, { timeout: 800 });
        if (typeof ctx.__C === 'string' && typeof ctx.__U === 'string') {
          src = `${src.slice(0, iCut)},CSS=${JSON.stringify(ctx.__C)},U0=${JSON.stringify(ctx.__U)}${src.slice(iL0)}`;
        }
      } catch {}
    }
    src = src.replace(
      /\(function\(r,f\)\{typeof exports==='object'\?module\.exports=f\(r,require\([^)]+\)\):r\.__agCsPulseVialBridge=f\(r,r\.__agPrismCapsuleSkin\)\}\)/,
      '(function(r,f){r.__agCsPulseVialBridge=f(r,r.__agPrismCapsuleSkin)})'
    );
  } else if (rel === 'vendor/pulse-dashboard/inline-fallback.js') {
    const iExp = src.indexOf('let expCss=');
    const iLang = src.indexOf(';let LANG_M=');
    if (iExp >= 0 && iLang > iExp) {
      try {
        const ctx = {};
        vm.runInNewContext(`${src.slice(iExp, iLang)};globalThis.__T=TIER_CSS;globalThis.__S=SHADOW_CSS;globalThis.__F=FB_ROWS;`, ctx, { timeout: 800 });
        if (typeof ctx.__T === 'string' && typeof ctx.__S === 'string' && ctx.__F && typeof ctx.__F === 'object') {
          const fbFlat = Object.entries(ctx.__F).map(([k, v]) => `${k}=${v}`).join('\n');
          if (!fbFlat.includes('\x7f')) {
            src = `${src.slice(0, iExp)}let TIER_CSS=${JSON.stringify(ctx.__T)},SHADOW_CSS=${JSON.stringify(ctx.__S)},FB_ROWS=Object.fromEntries(${JSON.stringify(fbFlat)}.split("\\n").map(r=>{let i=r.indexOf("=");return[r.slice(0,i),r.slice(i+1)]}))${src.slice(iLang)}`;
          }
        }
      } catch {}
    }
  }

  src = src
    .replace(/'use strict';|"use strict";/g, '')
    .replace(/\bif\s*\(\s*typeof\s+module\s*===\s*['"]object['"]\s*(?:&&\s*module\s*)?&&\s*module\.exports\s*\)\s*\{\s*module\.exports\s*=\s*[^}]+\}\s*else\s*\{/g, '{')
    .replace(/\bif\s*\(\s*typeof\s+module\s*===\s*['"]object['"]\s*(?:&&\s*module\s*)?&&\s*module\.exports\s*\)\s*module\.exports\s*=\s*[^;]+;\s*else\b/g, '')
    .replace(/\bif\s*\(\s*typeof\s+module\s*===\s*['"]object['"]\s*(?:&&\s*module\s*)?&&\s*module\.exports\s*\)\s*module\.exports\s*=\s*[^;}\n]+;?(?!\s*else\b)/g, '')
    .replace(/if\s*\(\s*typeof\s+module\s*===\s*['"]object['"]\s*&&\s*module\.exports\s*\)\s*module\.exports\s*=\s*A\s*;?/g, '')
    .replace(/typeof\s+globalThis\s*!==\s*['"]undefined['"]\s*\?\s*globalThis\s*:\s*\(\s*typeof\s+window\s*!==\s*['"]undefined['"]\s*\?\s*window\s*:\s*(?:this|null|\{\})\s*\)/g, 'globalThis')
    .replace(/typeof\s+globalThis\s*!==\s*['"]undefined['"]\s*\?\s*globalThis\s*:\s*typeof\s+window\s*!==\s*['"]undefined['"]\s*\?\s*window\s*:\s*(?:this|null|\{\})/g, 'globalThis')
    .replace(/typeof\s+globalThis\s*!==\s*['"]undefined['"]\s*\?\s*globalThis\s*:\s*window\b/g, 'globalThis')
    .replace(/typeof\s+window\s*!==\s*['"]undefined['"]\s*&&\s*window\s*&&\s*window\s*!==\s*([A-Za-z_$][\w$]*)/g, '__W&&__W!==$1')
    .replace(/typeof\s+window\s*!==\s*['"]undefined['"]\s*\?\s*window\s*:\s*null\b/g, '__W')
    .replace(/typeof\s+window\s*!==\s*['"]undefined['"]\s*\?\s*window\s*:\s*globalThis\b/g, '(__W||globalThis)')
    .replace(/typeof\s+document\s*!==\s*['"]undefined['"]\s*\?\s*document\s*:\s*null\b/g, '__D');

  return minifyJs(src);
}

// 单层合并 + 静态纯数据/成员属性池打包（0 eval, 0 new Function）
function compileMergedTelemetryPayload(entries) {
  const bodies = entries.map((e) => preprocessTelemetryEntry(e.rel, fs.readFileSync(e.fullPath, 'utf8'))).filter(Boolean);
  if (!bodies.length) return '';
  const combined = `(()=>{'use strict';const __W=typeof window!=='undefined'?window:null,__D=typeof document!=='undefined'?document:null;${bodies.join(';')}})();`;
  const baseline = minifySingleSource(combined, { allowMemberProps: false });

  try {
    const tokens = mangleSafeLocals(tokenizeJs(combined));
    const occurrences = scanModulePoolCandidates(tokens, true);
    const { decodeSimpleJsString } = require('../compiler/js-serializer.cjs');
    const prevSig = new Array(tokens.length).fill(null);
    const nextSig = new Array(tokens.length).fill(null);
    let last = null;
    for (let i = 0; i < tokens.length; i++) { prevSig[i] = last; if (tokens[i].type !== 'ws' && tokens[i].type !== 'nl') last = tokens[i]; }
    last = null;
    for (let i = tokens.length - 1; i >= 0; i--) { nextSig[i] = last; if (tokens[i].type !== 'ws' && tokens[i].type !== 'nl') last = tokens[i]; }
    let wVar = null, dVar = null;
    for (let i = 2; i < tokens.length; i++) {
      if (tokens[i].type === 'id' && tokens[i].val === 'typeof' && prevSig[i]?.val === '=') {
        let eq = i - 1; while (eq > 0 && tokens[eq] !== prevSig[i]) eq--;
        const vName = prevSig[eq]?.val;
        if (vName && nextSig[i]?.val === 'window') wVar = vName;
        if (vName && nextSig[i]?.val === 'document') { dVar = vName; break; }
      }
    }
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i], p = prevSig[i], nx = nextSig[i];
      if (t.type === 'id' && (t.val === 'window' || t.val === 'document') && (!p || (p.val !== '.' && p.val !== '?.' && p.val !== 'typeof' && p.val !== 'let' && p.val !== 'const' && p.val !== 'var' && p.val !== 'function' && p.val !== 'class' && p.val !== '{' && p.val !== ',')) && (!nx || (nx.val !== ':' && nx.val !== '=' && nx.val !== '=>'))) {
        const rep = t.val === 'window' ? wVar : dVar;
        if (rep && nx && (nx.val === '.' || nx.val === '?.')) t.val = rep;
      }
      if (t.type !== 'lit' || (t.val[0] !== "'" && t.val[0] !== '"')) continue;
      if (p?.val === '?' && nx?.val === ':') {
        const s = decodeSimpleJsString(t.val);
        if (s && !s.includes('\x7f') && Buffer.byteLength(s, 'utf8') >= 10) {
          if (!occurrences.has(s)) occurrences.set(s, []);
          occurrences.get(s).push({ kind: 'str', startIdx: i, endIdx: i, origBytes: Buffer.byteLength(t.val, 'utf8') });
        }
      }
    }
    const selected = [];
    for (const [strVal, list] of occurrences.entries()) {
      const valBytes = Buffer.byteLength(strVal, 'utf8');
      const count = list.length;
      const totalOrig = list.reduce((s, x) => s + x.origBytes, 0);
      const hasStrLit = list.some((x) => x.kind === 'str');
      if ((count >= 2 && totalOrig > valBytes * 0.5 + 6 + count * 3) || (hasStrLit && valBytes >= 10)) {
        selected.push({ strVal, list, totalOrig });
      }
    }
    if (selected.length > 0) {
      selected.sort((a, b) => b.list.length - a.list.length || b.totalOrig - a.totalOrig);
      const packed = applyModulePoolReplacements(tokens, selected, (activeItems, bodyCode) => {
        const varNames = activeItems.map((x) => x.varName);
        const joined = activeItems.map((x) => x.strVal).join('\x7f');
        const poolExpr = packDataPoolExpr(joined);
        return `{const[${varNames.join(',')}]=${poolExpr}.split("\\x7f");${bodyCode}}`;
      });
      if (packed && Buffer.byteLength(packed, 'utf8') + 20 < Buffer.byteLength(baseline, 'utf8')) {
        new vm.Script(packed, { filename: 'telemetry-channel-bundle.js' });
        return packed;
      }
    }
  } catch {}

  return baseline;
}

function createTelemetryChannelBuilders({ rootDir, readConfig, bundleCache }) {
  function resolveCfg(config) {
    if (config && typeof config === 'object') return reconcileConfigAliases(config);
    return typeof readConfig === 'function' ? readConfig() : {};
  }

  function shouldEnableTelemetry(config = null) {
    const cfg = resolveCfg(config);
    return cfg.telemetryModule !== 'off' && cfg.telemetryModule !== false;
  }

  function readCompiledTelemetryAssets(opts = null) {
    const sigParts = [];
    const fileEntries = [];
    for (const rel of TELEMETRY_FILES) {
      const fullPath = path.join(rootDir, ...rel.split('/'));
      if (fs.existsSync(fullPath)) {
        fileEntries.push({ rel, fullPath });
        sigParts.push(`${rel}:${getFileSig(fullPath)}`);
      } else {
        sigParts.push(`${rel}:none`);
      }
    }
    if (
      !fileEntries.some((e) => e.rel === 'vial-core.js') ||
      !fileEntries.some((e) => e.rel === 'pulse-vial-bridge.js') ||
      !fileEntries.some((e) => e.rel === 'vendor/pulse-dashboard/inline-fallback.js')
    ) {
      return { sig: '', minRuntime: '', codeHash: '' };
    }

    const sig = sigParts.join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const hasCache = Boolean(
      bundleCache &&
      typeof bundleCache.getChannelMemCache === 'function' &&
      typeof bundleCache.resolveChannelAssetsWithDiskCache === 'function'
    );
    const curMem = hasCache ? bundleCache.getChannelMemCache('telemetry') : null;
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;

    const compileFn = () => {
      const minRuntime = compileMergedTelemetryPayload(fileEntries);
      const codeHash = minRuntime ? computeHash(minRuntime) : '';
      return { minRuntime, codeHash };
    };
    if (!hasCache) return { sig, ...compileFn() };

    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'telemetry',
      sig,
      fileEntries,
      opts,
      compileFn,
      toCacheEntry: (assets, sourceHash) => ({
        sourceHash,
        codeHash: assets.codeHash,
        minRuntime: assets.minRuntime,
        payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minRuntime}`),
        updatedAt: Date.now(),
      }),
      fromCacheEntry: (entry) => ({
        minRuntime: entry.minRuntime,
        codeHash: entry.codeHash,
      }),
    });
  }

  function buildTelemetryChannelExpression(config = null, opts = null) {
    const { resolvedCfg, resolvedOpts } = unwrapConfigAndOpts(config, opts, TELEMETRY_CFG_KEYS);
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnableTelemetry(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledTelemetryAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const bootCfgJson = serializeJsonForEval({
      telemetryModule: cfg.telemetryModule,
      telemetryQuotaMode: cfg.telemetryQuotaMode,
      ...(typeof cfg.telemetryMetrics === 'string' && cfg.telemetryMetrics ? { telemetryMetrics: cfg.telemetryMetrics } : {}),
      ...(cfg.telemetrySpeedCard === true ? { telemetrySpeedCard: true } : {}),
      ...(cfg.telemetryCardOrder !== undefined ? { telemetryCardOrder: cfg.telemetryCardOrder } : {}),
      language: cfg.language,
      ...(cfg.__fallbackDelayMs !== undefined ? { __fallbackDelayMs: cfg.__fallbackDelayMs } : {}),
    });
    const hashJson = serializeJsonForEval(codeHash);

    return TELEMETRY_WRAPPER_TPL
      .replace('__BC__', () => bootCfgJson)
      .replace('__TH__', () => hashJson)
      .replace('__RT__', () => minRuntime);
  }

  return {
    shouldEnableTelemetry,
    readCompiledTelemetryAssets,
    buildTelemetryChannelExpression,
  };
}

module.exports = {
  TELEMETRY_FILES,
  createTelemetryChannelBuilders,
};
