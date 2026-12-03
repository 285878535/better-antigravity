// 第二十通道（Ch20 Prism Dock 右侧棱镜控制坞）按需独立构建器：CSS 压缩打包 + 9 语种全量词典压缩 + Shadow DOM 壳与 6 大 Tab 合包
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const { getFileSig, sha256Text, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { DEFAULT_CONFIG, reconcileConfigAliases } = require('../config/schema.cjs');
const DEFAULT_BOOT_CFG = reconcileConfigAliases(DEFAULT_CONFIG);
const ALWAYS_BOOT_CFG_KEYS = new Set([
  'configVersion',
  'features',
  'pollIntervalMs',
  'lang',
  'homeMode',
  'ripple',
  'composer',
  'promptStyle',
  'sidebar',
]);
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifyCss, packCssJsExpr } = require('../compiler/css-pack.cjs');
const { tokenizeJs } = require('../compiler/js-tokenizer.cjs');
const { mangleSafeLocals } = require('../compiler/js-mangler.cjs');
const { packTextJsExpr, decodeSimpleJsString } = require('../compiler/js-serializer.cjs');
const { minifyEmbeddedGlslTemplates } = require('../compiler/part-preprocess.cjs');
const {
  minifySingleSource,
  scanModulePoolCandidates,
  applyModulePoolReplacements,
} = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..', '..');
const MASCOT_STAGE_BUNDLE_CACHE = new Map();
const WE_PROPS_BUNDLE_CACHE = new Map();
const WP_GALLERY_BUNDLE_CACHE = new Map();

const DOCK_OUTER_BODY_MIN = (
  '(()=>{' +
  minifySingleSource(
    `try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const g=globalThis,w=typeof window!=='undefined'?window:g,d=document,DK='__agPrismDock',gD=()=>w[DK]||g[DK],sv=(k,v)=>{try{g[k]=w[k]=v}catch{}},cD=()=>{try{gD()?.destroy?.()}catch{}try{d.querySelectorAll?.('[data-testid="ag-prism-dock-host"],[data-testid="ag-prism-dock-trigger"],#ag-prism-theme-toggle,.ag-prism-theme-toast')?.forEach?.(n=>n.remove())}catch{}for(const s of'Dock DockHostTrigger DockBridges DockStore DockUiKit DockI18n DockModules DockWeProps DockWePropsHash DockWpGallery DockWpGalleryHash DockCssText DockCodeHash ThemeToggle ToggleTheme'.split(' ')){const k='__agPrism'+s;try{delete w[k];delete g[k]}catch{}}};
const bC=__BC__,tH=__TH__,mR=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(d.title||'')))return{ok:!1,status:'skipped-non-host'};let lC=null;try{const s=(w.__agPrism||w.__agClaudeStyle)?.getState?.();if(s?.cfg&&typeof s.cfg==='object')lC=s.cfg}catch{}const lp=lC?.prismDock;if(lp==='off'||lp===!1){cD();return{ok:!0,status:'off',skippedByLiveCfg:!0}}const gE=()=>{const bs=g.__agPrismDockStore?.DEFAULT_CONFIG?{...g.__agPrismDockStore.DEFAULT_CONFIG,...bC}:{...bC};if(!lC)return bs;const o={...bs,...lC};for(const k of['pollIntervalMs','features','configVersion'])if(o[k]==null){if(bC[k]!=null)o[k]=bC[k];else delete o[k]}return o},ex=gD();if(ex&&ex.__prismCodeHash===tH&&!ex.getState?.()?.destroyed){try{ex.sync?.(gE())}catch{}return{ok:!0,reused:!0,codeHash:tH}}cD();sv(DK+'CodeHash',tH);__RT__;const m=gD();if(m&&typeof m==='object'){m.__prismCodeHash=tH;sv(DK,m);try{m.sync?.(gE())}catch{}}return{ok:!0,status:'mounted',codeHash:tH}};
if((needDomMarkerOnReady||!d.documentElement)&&d.addEventListener){d.addEventListener('DOMContentLoaded',()=>{try{mR()}catch{}},{once:!0});return{ok:!0,status:'deferred',codeHash:tH}}return mR()}catch(e){return __ERR_BND__(e)}`,
    { allowMemberProps: true }
  ).replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ok:!1,status: 'error', channel: 'prismDock',error:String(${v}&&${v}.message||${v}).slice(0,300),stack:String(${v}&&${v}.stack||'').slice(0,600)}`) +
  '})()'
);

function resolveBundleRootDir(baseDir, sentinelRel, strictRoot) {
  let dir = typeof baseDir === 'string' && baseDir.trim() ? path.resolve(baseDir.trim()) : DEFAULT_ROOT_DIR;
  let sentinel = path.join(dir, ...sentinelRel.split('/'));
  if (!fs.existsSync(sentinel) && !strictRoot && dir !== DEFAULT_ROOT_DIR) {
    dir = DEFAULT_ROOT_DIR;
    sentinel = path.join(dir, ...sentinelRel.split('/'));
  }
  return fs.existsSync(sentinel) ? dir : '';
}

// 星辰像素酒馆按需舞台包独立编译（禁止合入 Ch20 buildPrismDockExpression，保持关闭态 0 B）
function buildMascotStageBundleExpression(opts = null) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const baseDir = resolveBundleRootDir(o.rootDir, 'vendor/clawd-mascot/octopath-stage-webgl.js', o.strictRoot);
  if (!baseDir) return '';
  const atlasPath = path.join(baseDir, 'vendor', 'clawd-mascot', 'tavern-atlas-data.js');
  const stageGlPath = path.join(baseDir, 'vendor', 'clawd-mascot', 'octopath-stage-webgl.js');
  const panelPath = path.join(baseDir, 'vendor', 'prism-dock', 'dock-mascot-stage.js');

  const hasAtlas = fs.existsSync(atlasPath);
  const hasPanel = fs.existsSync(panelPath);
  const sig = `${hasAtlas ? getFileSig(atlasPath) : '0'}|${getFileSig(stageGlPath)}|${hasPanel ? getFileSig(panelPath) : '0'}`;
  const cached = !o.noCache ? MASCOT_STAGE_BUNDLE_CACHE.get(baseDir) : null;
  if (cached && cached.sig === sig && cached.expr) return cached.expr;

  const parts = [];
  if (hasAtlas) parts.push(fs.readFileSync(atlasPath, 'utf8').trim());
  parts.push(minifySingleSource(minifyEmbeddedGlslTemplates(fs.readFileSync(stageGlPath, 'utf8')), { allowMemberProps: false }));
  if (hasPanel) parts.push(minifySingleSource(fs.readFileSync(panelPath, 'utf8'), { allowMemberProps: false }));
  const payload = parts.filter(Boolean).join(';\n');
  if (!payload) return '';

  const codeHash = computeHash(payload);
  const hashJson = serializeJsonForEval(codeHash);
  const expr = `(() => {
  try {
    const targetHash = ${hashJson};
    const existing = (typeof window !== 'undefined' && window && window.__agStarTavernStage) || globalThis.__agStarTavernStage;
    const prevHash = (typeof window !== 'undefined' && window && window.__agStarTavernStageHash) || globalThis.__agStarTavernStageHash;
    if (existing && typeof existing.createStage === 'function' && prevHash === targetHash) {
      return { ok: true, injected: false, reused: true, hasStageEngine: true, codeHash: targetHash };
    }
    ;${payload};
    globalThis.__agStarTavernStage = globalThis.__agOctopathStageWebGL;
    if (typeof window !== 'undefined' && window) window.__agStarTavernStage = window.__agOctopathStageWebGL;
    globalThis.__agStarTavernStageHash = targetHash;
    if (typeof window !== 'undefined' && window) window.__agStarTavernStageHash = targetHash;
    const ready = Boolean(globalThis.__agStarTavernStage && typeof globalThis.__agStarTavernStage.createStage === 'function');
    return { ok: ready, injected: true, reused: false, hasStageEngine: ready, codeHash: targetHash };
  } catch (err) {
    return { ok: false, injected: false, hasStageEngine: false, reason: 'stage_bundle_error', error: String(err && err.message || err).slice(0, 240) };
  }
})()`;

  MASCOT_STAGE_BUNDLE_CACHE.set(baseDir, { sig, codeHash, expr });
  return expr;
}

// Wallpaper Engine 场景属性编辑器与 DLC 横幅按需包（不合入 Ch20，未启用/未点击 Scene 时 0 B 占用）
function buildWePropsBundleExpression(opts = null) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const baseDir = resolveBundleRootDir(o.rootDir, 'vendor/prism-dock/dock-we-props.js', o.strictRoot);
  if (!baseDir) return '';
  const parserPath = path.join(baseDir, 'vendor', 'prism-dock', 'dock-we-props-parser.js');
  const panelPath = path.join(baseDir, 'vendor', 'prism-dock', 'dock-we-props.js');
  const hasParser = fs.existsSync(parserPath);
  const sig = `${hasParser ? getFileSig(parserPath) : '0'}|${getFileSig(panelPath)}`;
  const cached = !o.noCache ? WE_PROPS_BUNDLE_CACHE.get(baseDir) : null;
  if (cached && cached.sig === sig && cached.expr) return cached.expr;

  const parts = [];
  if (hasParser) parts.push(minifySingleSource(fs.readFileSync(parserPath, 'utf8'), { allowMemberProps: false }));
  parts.push(minifySingleSource(fs.readFileSync(panelPath, 'utf8'), { allowMemberProps: false }));
  const payload = parts.filter(Boolean).join(';\n');
  if (!payload) return '';
  const codeHash = computeHash(payload);
  const hashJson = serializeJsonForEval(codeHash);
  const expr = `(() => {
  try {
    const targetHash = ${hashJson};
    const existing = (typeof window !== 'undefined' && window && window.__agPrismDockWeProps) || globalThis.__agPrismDockWeProps;
    const prevHash = (typeof window !== 'undefined' && window && window.__agPrismDockWePropsHash) || globalThis.__agPrismDockWePropsHash;
    if (existing && typeof existing.mountSceneSlot === 'function' && prevHash === targetHash) {
      return { ok: true, injected: false, reused: true, hasWeProps: true, codeHash: targetHash };
    }
    ;${payload};
    globalThis.__agPrismDockWePropsHash = targetHash;
    if (typeof window !== 'undefined' && window) window.__agPrismDockWePropsHash = targetHash;
    const ready = Boolean(((typeof window !== 'undefined' && window && window.__agPrismDockWeProps) || globalThis.__agPrismDockWeProps)?.mountSceneSlot);
    return { ok: ready, injected: true, reused: false, hasWeProps: ready, codeHash: targetHash };
  } catch (err) {
    return { ok: false, injected: false, hasWeProps: false, reason: 'we_props_bundle_error', error: String(err && err.message || err).slice(0, 240) };
  }
})()`;

  WE_PROPS_BUNDLE_CACHE.set(baseDir, { sig, codeHash, expr });
  return expr;
}

// 壁纸工坊双区画廊与 DLC 引导按需包（不合入 Ch20，未打开壁纸画廊时 0 B 占用）
function buildWpGalleryBundleExpression(opts = null) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const baseDir = resolveBundleRootDir(o.rootDir, 'vendor/prism-dock/dock-wp-gallery.js', o.strictRoot);
  if (!baseDir) return '';
  const filterPath = path.join(baseDir, 'vendor', 'prism-dock', 'dock-wp-gallery-filter.js');
  const panelPath = path.join(baseDir, 'vendor', 'prism-dock', 'dock-wp-gallery.js');
  const hasFilter = fs.existsSync(filterPath);
  const sig = `${hasFilter ? getFileSig(filterPath) : '0'}|${getFileSig(panelPath)}`;
  const cached = !o.noCache ? WP_GALLERY_BUNDLE_CACHE.get(baseDir) : null;
  if (cached && cached.sig === sig && cached.expr) return cached.expr;

  const parts = [];
  if (hasFilter) parts.push(minifySingleSource(fs.readFileSync(filterPath, 'utf8'), { allowMemberProps: false }));
  parts.push(minifySingleSource(fs.readFileSync(panelPath, 'utf8'), { allowMemberProps: false }));
  const payload = parts.filter(Boolean).join(';\n');
  if (!payload) return '';
  const codeHash = computeHash(payload);
  const hashJson = serializeJsonForEval(codeHash);
  const expr = `(() => {
  try {
    const targetHash = ${hashJson};
    const existing = (typeof window !== 'undefined' && window && window.__agPrismDockWpGallery) || globalThis.__agPrismDockWpGallery;
    const prevHash = (typeof window !== 'undefined' && window && window.__agPrismDockWpGalleryHash) || globalThis.__agPrismDockWpGalleryHash;
    if (existing && typeof existing.renderGallery === 'function' && prevHash === targetHash) {
      return { ok: true, injected: false, reused: true, hasWpGallery: true, codeHash: targetHash };
    }
    ;${payload};
    globalThis.__agPrismDockWpGalleryHash = targetHash;
    if (typeof window !== 'undefined' && window) window.__agPrismDockWpGalleryHash = targetHash;
    const ready = Boolean(((typeof window !== 'undefined' && window && window.__agPrismDockWpGallery) || globalThis.__agPrismDockWpGallery)?.renderGallery);
    return { ok: ready, injected: true, reused: false, hasWpGallery: ready, codeHash: targetHash };
  } catch (err) {
    return { ok: false, injected: false, hasWpGallery: false, reason: 'wp_gallery_bundle_error', error: String(err && err.message || err).slice(0, 240) };
  }
})()`;

  WP_GALLERY_BUNDLE_CACHE.set(baseDir, { sig, codeHash, expr });
  return expr;
}

const PRISM_DOCK_CSS_FILES = Object.freeze([
  'vendor/prism-dock/dock-tokens.css',
  'vendor/prism-dock/dock-layout.css',
  'vendor/prism-dock/dock-components.css',
]);

const PRISM_DOCK_JS_FILES = Object.freeze([
  'vendor/prism-dock/dock-i18n-cjk.js',
  'vendor/prism-dock/dock-i18n-latin.js',
  'vendor/prism-dock/dock-i18n-v2-cjk.js',
  'vendor/prism-dock/dock-i18n-v2-latin.js',
  'vendor/prism-dock/dock-bridges.js',
  'vendor/prism-dock/dock-store.js',
  'vendor/prism-dock/dock-ui-kit.js',
  'vendor/prism-dock/dock-tab-appearance.js',
  'vendor/prism-dock/dock-tab-wallpaper-optics.js',
  'vendor/prism-dock/dock-tab-wallpaper.js',
  'vendor/prism-dock/dock-tab-workspace.js',
  'vendor/prism-dock/dock-tab-mascot.js',
  'vendor/prism-dock/dock-tab-ai-profiles.js',
  'vendor/prism-dock/dock-tab-ai.js',
  'vendor/prism-dock/dock-tab-system-modules.js',
  'vendor/prism-dock/dock-tab-system-about.js',
  'vendor/prism-dock/dock-tab-system.js',
  'src/runtime/theme-toggle.js',
  'vendor/prism-dock/dock-host-trigger.js',
  'vendor/prism-dock/dock-shell.js',
]);

const I18N_REL_SET = new Set([
  'vendor/prism-dock/dock-i18n-cjk.js',
  'vendor/prism-dock/dock-i18n-latin.js',
  'vendor/prism-dock/dock-i18n-v2-cjk.js',
  'vendor/prism-dock/dock-i18n-v2-latin.js',
]);

// 91 字符安全 ASCII（32..126 剔除 " < > \），用于将 deflateRaw 字节流无损嵌入 JS 字符串
const SAFE_B91_CHARS = (() => {
  const out = [];
  for (let c = 32; c <= 126; c++) if (c !== 34 && c !== 60 && c !== 62 && c !== 92) out.push(String.fromCharCode(c));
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

// 零依赖纯 JS 同步 RFC 1951 Inflate + BasE91 解码器（无 eval/Function/atob，兼容裸 vm 沙箱与 Chromium）
const PACK_DEFLATE_B91_DEC = minifySingleSource(
  `(s,u)=>{const E=()=>{throw new Error('b91')};if(typeof s!=='string'||!(u>=0))E();const m=c=>c-32-(c>34)-(c>60)-(c>62)-(c>92),d=[],O=new Uint8Array(u);let v=-1,b=0,n=0,i=0,p=0,P=0,L=0,f=0,t,e,q,h,k;for(;i<s.length;i++){const x=s.charCodeAt(i),c=m(x);if(x<32||x>126||x===34||x===60||x===62||x===92||c<0||c>90)E();if(v<0)v=c;else{v+=c*91;b|=v<<n;n+=(v&8191)>88?13:14;do{d.push(b&255);b>>=8;n-=8}while(n>7);v=-1}}if(v>=0)d.push((b|v<<n)&255);const g=w=>{while(L<w){if(p>=d.length)E();P|=d[p++]<<L;L+=8}const r=P&((1<<w)-1);P>>>=w;L-=w;return r},H=a=>{let M=0,C=[],S=[],T={},j=0;for(;j<a.length;j++)if(a[j]>M)M=a[j];for(j=0;j<=M;j++)C[j]=0;for(j=0;j<a.length;j++)C[a[j]]++;C[0]=0;for(let c=0,z=1;z<=M;z++){c=(c+C[z-1])<<1;S[z]=c}for(j=0;j<a.length;j++){const l=a[j];if(l)T[(S[l]++<<4)|l]=j}return[T,M]},D=([T,M])=>{let c=0,l=1;for(;l<=M;l++){c=(c<<1)|g(1);const r=T[(c<<4)|l];if(r!==void 0)return r}E()};const FL=[],FD=[];for(i=0;i<288;i++)FL[i]=i<144?8:i<256?9:i<280?7:8;for(i=0;i<32;i++)FD[i]=5;const FH=H(FL),DH=H(FD),LO=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];for(q=0;!f;){f=g(1);t=g(2);if(t===3)E();if(!t){L&=~7;p-=L>>3;P=L=0;if(p+4>d.length)E();e=d[p]|(d[p+1]<<8);if((e^(d[p+2]|(d[p+3]<<8)))!==65535)E();p+=4;if(p+e>d.length||q+e>u)E();while(e--)O[q++]=d[p++]}else{if(t===1){h=FH;k=DH}else{const hl=g(5)+257,hd=g(5)+1,hc=g(4)+4,cl=new Uint8Array(19),ll=[];if(hl>286||hd>30)E();for(i=0;i<hc;i++)cl[LO[i]]=g(3);const CH=H(cl);for(i=0;i<hl+hd;){const x=D(CH);if(x<16)ll[i++]=x;else{if(x===16&&!i)E();const r=x===16?g(2)+3:x===17?g(3)+3:g(7)+11,z=x===16?ll[i-1]:0;if(i+r>hl+hd)E();for(let j=0;j<r;j++)ll[i++]=z}}h=H(ll.slice(0,hl));k=H(ll.slice(hl))}for(;;){const s0=D(h);if(s0<256){if(q>=u)E();O[q++]=s0}else if(s0===256)break;else{const eb=s0>264&&s0<285?(s0-261)>>2:0,ln=s0<265?s0-254:s0===285?258:((((s0-261)&3)|4)<<eb)+3+g(eb),ds=D(k),de=ds>3?(ds>>1)-1:0,db=ds<4?ds+1:(((ds&1)|2)<<de)+1+g(de);if(!db||db>q||q+ln>u)E();for(let j=0;j<ln;j++){O[q]=O[q-db];q++}}}}}if(typeof TextDecoder==='function')return new TextDecoder().decode(O.subarray(0,q));let R='';for(i=0;i<q;){const c=O[i++];if(c<128)R+=String.fromCharCode(c);else if(c<224)R+=String.fromCharCode(((c&31)<<6)|(O[i++]&63));else if(c<240)R+=String.fromCharCode(((c&15)<<12)|((O[i++]&63)<<6)|(O[i++]&63));else{const cp=(((c&7)<<18)|((O[i++]&63)<<12)|((O[i++]&63)<<6)|(O[i++]&63))-65536;R+=String.fromCharCode(55296|(cp>>10),56320|(cp&1023))}}return R}`,
  { allowMemberProps: false }
);

function packI18nTextExpr(text) {
  const lzExpr = packTextJsExpr(text, 5600);
  try {
    const raw = Buffer.from(text, 'utf8');
    const def = zlib.deflateRawSync(raw, { level: 9 });
    const b91 = encodeSafeBase91(def);
    const expr = `(${PACK_DEFLATE_B91_DEC})("${b91}",${raw.length})`;
    if (Buffer.byteLength(expr, 'utf8') + 64 < Buffer.byteLength(lzExpr, 'utf8')) {
      const check = vm.runInNewContext(expr, {}, { timeout: 1000 });
      if (check === text) return expr;
    }
  } catch {}
  return lzExpr;
}

// 在隔离沙箱中读取词典包并提取可扁平化的纯文本或回退表达式
function extractCompactI18nData(i18nEntries) {
  if (!i18nEntries.length) return { flat: '', fallback: '' };
  try {
    const sandbox = { globalThis: null, window: null };
    sandbox.globalThis = sandbox;
    sandbox.window = sandbox;
    for (const entry of i18nEntries) {
      vm.runInNewContext(fs.readFileSync(entry.fullPath, 'utf8'), sandbox, { filename: entry.rel, timeout: 2000 });
    }
    const packs = sandbox.__agPrismDockI18n && sandbox.__agPrismDockI18n.packs;
    const langs = packs && typeof packs === 'object' ? Object.keys(packs) : [];
    if (langs.length > 0) {
      const keys = Object.keys(packs.en || packs[langs[0]] || {});
      if (keys.length > 0) {
        const rows = {};
        for (const lang of langs) {
          const p = packs[lang] || {};
          rows[lang] = keys.map((k) => (typeof p[k] === 'string' ? p[k] : ''));
        }
        const canFlat = !keys.some((k) => /[|\n]/.test(k)) && langs.every((l) => rows[l].every((v) => !/[|\n]/.test(v)));
        if (canFlat) {
          const flat = [keys.join('|'), ...langs.map((l) => [l, ...rows[l]].join('|'))].join('\n');
          return { flat, fallback: '' };
        }
        const json = JSON.stringify({ k: keys, r: rows }).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
        const packed = packI18nTextExpr(json);
        return {
          flat: '',
          fallback: `(()=>{const d=JSON.parse(${packed}),g=typeof globalThis!=="undefined"?globalThis:window,r=g.__agPrismDockI18n=g.__agPrismDockI18n||{packs:{}};if(!r.packs||typeof r.packs!=="object")r.packs={};for(const l of Object.keys(d.r)){const p={},v=d.r[l];for(let i=0;i<d.k.length;i++)p[d.k[i]]=v[i]||"";r.packs[l]=p}typeof window!=="undefined"&&window!==g&&(window.__agPrismDockI18n=r)})()`,
        };
      }
    }
  } catch {}
  return {
    flat: '',
    fallback: i18nEntries
      .map((e) => minifySingleSource(fs.readFileSync(e.fullPath, 'utf8'), { allowMemberProps: false }))
      .filter(Boolean)
      .join(';\n'),
  };
}

function buildI18nUnpackCode(packedExprVar, packedExprInline, hasGW) {
  const srcExpr = packedExprVar || packedExprInline;
  const gwDecl = hasGW ? '' : ',g=typeof globalThis!=="undefined"?globalThis:window,w=typeof window!=="undefined"?window:g';
  return `const l=${srcExpr}.split("\\n"),k=l[0].split("|")${gwDecl},r=g.__agPrismDockI18n=g.__agPrismDockI18n||{packs:{}};if(!r.packs||typeof r.packs!=="object")r.packs={};for(let a=1;a<l.length;a++){const c=l[a].split("|"),p={};for(let i=0;i<k.length;i++)p[k[i]]=c[i+1]||"";r.packs[c[0]]=p}w!==g&&(w.__agPrismDockI18n=r)`;
}

function compileFallbackI18nPart(i18nEntries, i18nData) {
  if (i18nData.flat) {
    const packed = packI18nTextExpr(i18nData.flat);
    return `(()=>{${buildI18nUnpackCode(null, packed)}})()`;
  }
  if (i18nData.fallback) return i18nData.fallback;
  return i18nEntries
    .map((e) => minifySingleSource(fs.readFileSync(e.fullPath, 'utf8'), { allowMemberProps: false }))
    .filter(Boolean)
    .join(';\n');
}

// 核心运行时纯数据池 + CSS + 9 语词典联合 Deflate/BasE91 静态打包（0 eval / 0 new Function）
function compileMergedDockCore(combined, i18nFlat = '', minCss = '') {
  const baseline = minifySingleSource(combined);
  try {
    const tokens = mangleSafeLocals(tokenizeJs(combined));
    const usedVals = new Set();
    const prevSig = new Array(tokens.length).fill(null);
    const nextSig = new Array(tokens.length).fill(null);
    let last = null;
    for (let i = 0; i < tokens.length; i++) {
      prevSig[i] = last;
      if (tokens[i].type !== 'ws' && tokens[i].type !== 'nl') {
        last = tokens[i];
        usedVals.add(tokens[i].val);
      }
    }
    last = null;
    for (let i = tokens.length - 1; i >= 0; i--) {
      nextSig[i] = last;
      if (tokens[i].type !== 'ws' && tokens[i].type !== 'nl') last = tokens[i];
    }

    const occurrences = scanModulePoolCandidates(tokens, true);
    let wVar = null;
    let dVar = null;
    for (let i = 2; i < tokens.length; i++) {
      if (tokens[i].type === 'id' && tokens[i].val === 'typeof' && prevSig[i]?.val === '=') {
        let eq = i - 1;
        while (eq > 0 && tokens[eq] !== prevSig[i]) eq--;
        const vName = prevSig[eq]?.val;
        if (vName && nextSig[i]?.val === 'window') wVar = vName;
        if (vName && nextSig[i]?.val === 'document') { dVar = vName; break; }
      }
    }
    const nAlias = !usedVals.has('_N') ? '_N' : '';
    const uAlias = !usedVals.has('_U') ? '_U' : '';
    let nUsed = 0;
    let uUsed = 0;
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const p = prevSig[i];
      const nx = nextSig[i];
      if (
        t.type === 'id' &&
        (t.val === 'window' || t.val === 'document') &&
        (!p || (p.val !== '.' && p.val !== '?.' && p.val !== 'typeof' && p.val !== 'let' && p.val !== 'const' && p.val !== 'var' && p.val !== 'function' && p.val !== 'class' && p.val !== '{' && p.val !== ',')) &&
        (!nx || (nx.val !== ':' && nx.val !== '=' && nx.val !== '=>'))
      ) {
        const rep = t.val === 'window' ? wVar : dVar;
        if (rep && nx && (nx.val === '.' || nx.val === '?.')) t.val = rep;
      }
      if (nAlias && t.type === 'id' && t.val === 'null' && (!p || (p.val !== '.' && p.val !== '?.' && p.val !== '{' && p.val !== ',')) && (!nx || nx.val !== ':')) {
        t.val = nAlias;
        nUsed++;
      } else if (uAlias && t.type === 'id' && t.val === 'void' && nx?.type === 'lit' && nx.val === '0' && (!p || (p.val !== '.' && p.val !== '?.' && p.val !== '{' && p.val !== ','))) {
        let z = i + 1;
        while (z < tokens.length && (tokens[z].type === 'ws' || tokens[z].type === 'nl')) z++;
        if (tokens[z] === nx) {
          t.val = uAlias;
          tokens[z].val = '';
          tokens[z].type = 'ws';
          uUsed++;
        }
      } else if (t.type === 'id' && t.val.startsWith('__ag') && t.val.length >= 8 && p && (p.val === '.' || p.val === '?.')) {
        let dotIdx = i - 1;
        while (dotIdx >= 0 && (tokens[dotIdx].type === 'ws' || tokens[dotIdx].type === 'nl')) dotIdx--;
        if (dotIdx >= 0 && tokens[dotIdx] === p) {
          if (!occurrences.has(t.val)) occurrences.set(t.val, []);
          occurrences.get(t.val).push({ kind: p.val === '.' ? 'dotProp' : 'optProp', startIdx: p.val === '.' ? dotIdx : i, endIdx: i, origBytes: (p.val === '.' ? 1 : 0) + t.val.length });
        }
      }
      if (t.type !== 'lit' || (t.val[0] !== "'" && t.val[0] !== '"')) continue;
      if (p?.val === '?' && nx?.val === ':') {
        const s = decodeSimpleJsString(t.val);
        if (s && !s.includes('\x7f') && Buffer.byteLength(s, 'utf8') >= 8) {
          if (!occurrences.has(s)) occurrences.set(s, []);
          occurrences.get(s).push({ kind: 'str', startIdx: i, endIdx: i, origBytes: Buffer.byteLength(t.val, 'utf8') });
        }
      }
    }
    const selected = [];
    for (const [strVal, list] of occurrences.entries()) {
      const valBytes = Buffer.byteLength(strVal, 'utf8');
      const strList = list.filter((x) => x.kind === 'str');
      const propList = list.filter((x) => x.kind !== 'str');
      const bodySave = strList.reduce((s, x) => s + x.origBytes - 2, 0) + propList.reduce((s, x) => s + x.origBytes - 4, 0);
      const headerCost = 3 + 0.52 * (valBytes + 1);
      if (bodySave > headerCost) {
        selected.push({ strVal, list, totalOrig: bodySave - headerCost });
      }
    }
    if (selected.length > 0) {
      selected.sort((a, b) => b.totalOrig - a.totalOrig);
      const aliasParts = [];
      if (nUsed > 2) aliasParts.push(`${nAlias}=null`);
      if (uUsed > 2) aliasParts.push(`${uAlias}=void 0`);
      const aliasStmt = aliasParts.length ? `let ${aliasParts.join(',')};` : '';
      let mergedI18n = false;
      let mergedCss = false;
      const packed = applyModulePoolReplacements(tokens, selected, (activeItems, bodyCode) => {
        const varNames = activeItems.map((x) => x.varName);
        const joined = activeItems.map((x) => x.strVal).join('\x7f');
        if (minCss && i18nFlat && !minCss.includes('\x02') && !i18nFlat.includes('\x02') && !joined.includes('\x02')) {
          mergedCss = true;
          mergedI18n = true;
          const allExpr = packI18nTextExpr(`${minCss}\x02${i18nFlat}\x02${joined}`);
          return `(()=>{const g=globalThis,w=typeof window!=="undefined"?window:g,__p=${allExpr}.split("\\x02"),__c=__p[0];try{g.__agPrismDockCssText=__c;w.__agPrismDockCssText=__c}catch{};${buildI18nUnpackCode('__p[1]', null, true)};const[${varNames.join(',')}]=__p[2].split("\\x7f");${aliasStmt}${bodyCode}})()`;
        }
        if (i18nFlat && !i18nFlat.includes('\x02') && !joined.includes('\x02')) {
          mergedI18n = true;
          const bothExpr = packI18nTextExpr(`${i18nFlat}\x02${joined}`);
          return `(()=>{const g=globalThis,w=typeof window!=="undefined"?window:g,__p=${bothExpr}.split("\\x02");${buildI18nUnpackCode('__p[0]', null, true)};const[${varNames.join(',')}]=__p[1].split("\\x7f");${aliasStmt}${bodyCode}})()`;
        }
        const poolExpr = packI18nTextExpr(joined);
        return `{const[${varNames.join(',')}]=${poolExpr}.split("\\x7f");${aliasStmt}${bodyCode}}`;
      });
      if (packed) {
        new vm.Script(packed, { filename: 'prism-dock-core-bundle.js' });
        return { code: packed, mergedI18n, mergedCss };
      }
    }
  } catch {}
  return { code: baseline, mergedI18n: false, mergedCss: false };
}

function collectExistingEntries(rootDir, relList, sigParts) {
  const entries = [];
  for (const rel of relList) {
    const fullPath = path.join(rootDir, ...rel.split('/'));
    if (fs.existsSync(fullPath)) {
      entries.push({ rel, fullPath });
      sigParts.push(`${rel}:${getFileSig(fullPath)}`);
    } else {
      sigParts.push(`${rel}:none`);
    }
  }
  return entries;
}

function createPrismDockChannelBuilders({ rootDir, readConfig, detectSystemUiLocale, bundleCache }) {
  function resolveCfg(config) {
    if (config && typeof config === 'object') return reconcileConfigAliases(config);
    return typeof readConfig === 'function' ? readConfig() : {};
  }

  function shouldEnablePrismDock(config = null) {
    const cfg = resolveCfg(config);
    return cfg?.prismDock !== 'off' && cfg?.prismDock !== false;
  }

  function readCompiledPrismDockAssets(opts = null, _locale = 'en') {
    const shellAbs = path.join(rootDir, 'vendor', 'prism-dock', 'dock-shell.js');
    if (!fs.existsSync(shellAbs)) {
      return { sig: '', minCss: '', minRuntime: '', codeHash: '' };
    }
    const sigParts = [];
    const cssEntries = collectExistingEntries(rootDir, PRISM_DOCK_CSS_FILES, sigParts);
    const jsEntries = collectExistingEntries(rootDir, PRISM_DOCK_JS_FILES, sigParts);

    // 全量 9 语种压缩后总包稳定 <= 225 KB，直接内置全部 9 语种以支持零重注即时切换语言
    const localeTag = 'all-9loc';
    const sig = `${localeTag}|${sigParts.join('|')}`;
    const cachePath = resolveBundleCachePathOption(opts);
    const hasCache = Boolean(bundleCache && typeof bundleCache.getChannelMemCache === 'function' && typeof bundleCache.resolveChannelAssetsWithDiskCache === 'function');
    const curMem = hasCache ? bundleCache.getChannelMemCache('prismDock') : null;
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;

    const fileEntries = [...cssEntries, ...jsEntries];
    const compileFn = () => {
      const rawCss = cssEntries.map((e) => fs.readFileSync(e.fullPath, 'utf8')).join('\n');
      const minCss = rawCss ? minifyCss(rawCss) : '';
      const i18nEntries = jsEntries.filter((e) => I18N_REL_SET.has(e.rel));
      const runtimeEntries = jsEntries.filter((e) => !I18N_REL_SET.has(e.rel));
      const parts = [];
      const i18nData = extractCompactI18nData(i18nEntries);
      if (runtimeEntries.length > 0) {
        const hasI18n = i18nEntries.length > 0;
        const hasHostTrig = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-host-trigger.js');
        const hasBridges = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-bridges.js');
        const hasStore = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-store.js');
        const canElideEntry = (rel) => {
          if (rel === 'vendor/prism-dock/dock-shell.js') return hasHostTrig && hasStore;
          if (rel === 'vendor/prism-dock/dock-bridges.js') return hasI18n;
          if (rel === 'vendor/prism-dock/dock-store.js') return hasBridges;
          if (rel === 'vendor/prism-dock/dock-ui-kit.js') return hasBridges && hasStore;
          return true;
        };
        const combinedBody = runtimeEntries.map((e) => {
          let src = fs.readFileSync(e.fullPath, 'utf8');
          if (canElideEntry(e.rel)) {
            src = src.replace(/\/\* CH20_ELIDE_START \*\/[\s\S]*?\/\* CH20_ELIDE_END \*\//g, '0');
          }
          src = src
            .replace(/'use strict';/g, '')
            .replace(/\bif\s*\(\s*typeof\s+module\s*===\s*'object'\s*(?:&&\s*module\s*)?&&\s*module\.exports\s*\)\s*module\.exports\s*=\s*[^;]+;/g, '')
            .replace(/\bif\s*\(\s*typeof\s+globalThis\s*!==\s*'undefined'\s*&&\s*globalThis\s*&&\s*globalThis\s*!==\s*[A-Za-z_$][\w$]*\s*\)\s*globalThis\.[A-Za-z_$][\w$]*\s*=\s*[^;]+;/g, '')
            .replace(/\bif\s*\(\s*typeof\s+window\s*!==\s*'undefined'\s*&&\s*(?:window\s*&&\s*)?window\s*!==\s*[A-Za-z_$][\w$]*\s*\)\s*\{\s*window\.__ag[^{}]+\}/g, '')
            .replace(/\bif\s*\(\s*typeof\s+window\s*!==\s*'undefined'\s*&&\s*(?:window\s*&&\s*)?window\s*!==\s*[A-Za-z_$][\w$]*\s*\)\s*window\.__ag[A-Za-z_$][\w$]*\s*=\s*[^;]+;/g, '')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*\(\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*(?:this|null|\{\})\s*\)/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*(?:this|null|\{\})/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*window\b/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\.([A-Za-z_$][\w$]*)\s*:\s*null\b/g, 'globalThis.$1')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\[([^\]]+)\]\s*:\s*(?:\(\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\[\1\]\s*:\s*null\s*\)|null\b)/g, 'globalThis[$1]')
            .replace(/typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\.([A-Za-z_$][\w$]*)\s*:\s*null\b/g, '__W?.$1')
            .replace(/typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\[([^\]]+)\]\s*:\s*null\b/g, '__W?.[$1]')
            .replace(/typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*null\b/g, '__W')
            .replace(/typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*globalThis\b/g, '(__W||globalThis)')
            .replace(/typeof\s+window\s*!==\s*'undefined'\s*&&\s*window\s*&&\s*window\s*!==\s*([A-Za-z_$][\w$]*)/g, '__W&&__W!==$1')
            .replace(/typeof\s+document\s*!==\s*'undefined'\s*\?\s*document\s*:\s*null\b/g, '__D');
          return src;
        }).join(';\n');
        const combined = `(()=>{'use strict';const __W=typeof window!=='undefined'?window:null,__D=typeof document!=='undefined'?document:null;\n${combinedBody};\nif(__W&&__W!==globalThis){for(const _k of Object.keys(globalThis))if(_k.startsWith('__ag'))try{__W[_k]=globalThis[_k]}catch{}}\n})();`;
        const compiledCore = compileMergedDockCore(combined, i18nData.flat, minCss);
        if (minCss && !compiledCore.mergedCss) {
          const cssExpr = packCssJsExpr(minCss, { flatten: false });
          parts.push(`(()=>{const c=${cssExpr},g=globalThis,w=typeof window!=='undefined'?window:g;try{g.__agPrismDockCssText=c;w.__agPrismDockCssText=c}catch{}})()`);
        }
        if (!compiledCore.mergedI18n) {
          const i18nChunk = compileFallbackI18nPart(i18nEntries, i18nData);
          if (i18nChunk) parts.push(i18nChunk);
        }
        if (compiledCore.code) parts.push(compiledCore.code);
      } else {
        if (minCss) {
          const cssExpr = packCssJsExpr(minCss, { flatten: false });
          parts.push(`(()=>{const c=${cssExpr},g=globalThis,w=typeof window!=='undefined'?window:g;try{g.__agPrismDockCssText=c;w.__agPrismDockCssText=c}catch{}})()`);
        }
        const i18nChunk = compileFallbackI18nPart(i18nEntries, i18nData);
        if (i18nChunk) parts.push(i18nChunk);
      }
      const minRuntime = parts.join(';');
      const codeHash = minRuntime ? computeHash(minRuntime) : '';
      return { minCss, minRuntime, codeHash };
    };
    if (!hasCache) return { sig, ...compileFn() };
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'prismDock',
      sig,
      fileEntries,
      extraTag: localeTag,
      opts,
      compileFn,
      toCacheEntry: (assets, sourceHash) => ({
        sourceHash,
        codeHash: assets.codeHash,
        minRuntime: assets.minRuntime,
        payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minRuntime}`),
        updatedAt: Date.now(),
      }),
      fromCacheEntry: (entry) => ({ minCss: '', minRuntime: entry.minRuntime, codeHash: entry.codeHash }),
    });
  }

  // 第二十通道独立注入（Ch20 Prism Dock 右侧棱镜控制坞）：关闭态 0 B 跳过，支持热重载复用与无损重建
  function buildPrismDockExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('prismDock' in config) &&
      !('language' in config) &&
      !('lang' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnablePrismDock(cfg)) return '';

    const rawLang = cfg.language || cfg.lang || 'auto';
    const resolvedLocale =
      rawLang === 'auto' && typeof detectSystemUiLocale === 'function'
        ? String(detectSystemUiLocale() || 'en')
        : String(rawLang || 'en');
    const { minRuntime, codeHash } = readCompiledPrismDockAssets(resolvedOpts, resolvedLocale);
    if (!minRuntime || !codeHash) return '';

    const bootCfg = {};
    for (const [k, v] of Object.entries(cfg)) {
      if (v === undefined) continue;
      if (!ALWAYS_BOOT_CFG_KEYS.has(k) && Object.prototype.hasOwnProperty.call(DEFAULT_BOOT_CFG, k) && v === DEFAULT_BOOT_CFG[k]) continue;
      bootCfg[k] = v;
    }
    const bootCfgJson = serializeJsonForEval(bootCfg);
    const hashJson = serializeJsonForEval(codeHash);

    return DOCK_OUTER_BODY_MIN
      .replace('__BC__', () => bootCfgJson)
      .replace('__TH__', () => hashJson)
      .replace('__RT__', () => minRuntime);
  }

  const buildMascotStageBundle = (opts = null) =>
    buildMascotStageBundleExpression({ rootDir, ...(opts && typeof opts === 'object' ? opts : {}) });
  const buildWePropsBundle = (opts = null) =>
    buildWePropsBundleExpression({ rootDir, ...(opts && typeof opts === 'object' ? opts : {}) });
  const buildWpGalleryBundle = (opts = null) =>
    buildWpGalleryBundleExpression({ rootDir, ...(opts && typeof opts === 'object' ? opts : {}) });

  return {
    shouldEnablePrismDock,
    readCompiledPrismDockAssets,
    buildPrismDockExpression,
    buildMascotStageBundleExpression: buildMascotStageBundle,
    buildWePropsBundleExpression: buildWePropsBundle,
    buildWpGalleryBundleExpression: buildWpGalleryBundle,
  };
}

module.exports = {
  PRISM_DOCK_CSS_FILES,
  PRISM_DOCK_JS_FILES,
  createPrismDockChannelBuilders,
  buildMascotStageBundleExpression,
  buildWePropsBundleExpression,
  buildWpGalleryBundleExpression,
};
