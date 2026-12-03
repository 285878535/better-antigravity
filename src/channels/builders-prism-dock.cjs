// 第二十通道（Ch20 Prism Dock 右侧棱镜控制坞）按需独立构建器：CSS 压缩打包 + 9 语种全量词典压缩 + Shadow DOM 壳与 6 大 Tab 合包
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { getFileSig, sha256Text, computeHash, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { DEFAULT_CONFIG, reconcileConfigAliases } = require('../config/schema.cjs');
const DEFAULT_BOOT_CFG = reconcileConfigAliases(DEFAULT_CONFIG);
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifyCss, packCssJsExpr } = require('../compiler/css-pack.cjs');
const { packTextJsExpr } = require('../compiler/js-serializer.cjs');
const { minifyEmbeddedGlslTemplates } = require('../compiler/part-preprocess.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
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
const bC=__BC__,tH=__TH__,mR=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(d.title||'')))return{ok:!1,status:'skipped-non-host'};let lC=null;try{const s=(w.__agPrism||w.__agClaudeStyle)?.getState?.();if(s?.cfg&&typeof s.cfg==='object')lC=s.cfg}catch{}const lp=lC?.prismDock;if(lp==='off'||lp===!1){cD();return{ok:!0,status:'off',skippedByLiveCfg:!0}}const gE=()=>lC||(g.__agPrismDockStore?.DEFAULT_CONFIG?{...g.__agPrismDockStore.DEFAULT_CONFIG,...bC}:bC),ex=gD();if(ex&&ex.__prismCodeHash===tH&&!ex.getState?.()?.destroyed){try{ex.sync?.(gE())}catch{}return{ok:!0,reused:!0,codeHash:tH}}cD();sv(DK+'CodeHash',tH);__RT__;const m=gD();if(m&&typeof m==='object'){m.__prismCodeHash=tH;sv(DK,m);try{m.sync?.(gE())}catch{}}return{ok:!0,status:'mounted',codeHash:tH}};
if((needDomMarkerOnReady||!d.documentElement)&&d.addEventListener){d.addEventListener('DOMContentLoaded',()=>{try{mR()}catch{}},{once:!0});return{ok:!0,status:'deferred',codeHash:tH}}return mR()}catch(e){return __ERR_BND__(e)}`,
    { allowMemberProps: false }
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

// 在隔离沙箱中读取词典包并压缩为单表 LZSS 表达式，避免 223 个键名在 CJK/Latin 两份文件中重复占用体积
function compileCompactI18nChunk(i18nEntries) {
  if (!i18nEntries.length) return '';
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
          const packed = packTextJsExpr(flat, 5600);
          return `(()=>{const l=${packed}.split("\\n"),k=l[0].split("|"),g=typeof globalThis!=="undefined"?globalThis:window,r=g.__agPrismDockI18n=g.__agPrismDockI18n||{packs:{}};if(!r.packs||typeof r.packs!=="object")r.packs={};for(let a=1;a<l.length;a++){const c=l[a].split("|"),p={};for(let i=0;i<k.length;i++)p[k[i]]=c[i+1]||"";r.packs[c[0]]=p}typeof window!=="undefined"&&window!==g&&(window.__agPrismDockI18n=r)})()`;
        }
        const json = JSON.stringify({ k: keys, r: rows }).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
        const packed = packTextJsExpr(json, 5600);
        return `(()=>{const d=JSON.parse(${packed}),g=typeof globalThis!=="undefined"?globalThis:window,r=g.__agPrismDockI18n=g.__agPrismDockI18n||{packs:{}};if(!r.packs||typeof r.packs!=="object")r.packs={};for(const l of Object.keys(d.r)){const p={},v=d.r[l];for(let i=0;i<d.k.length;i++)p[d.k[i]]=v[i]||"";r.packs[l]=p}typeof window!=="undefined"&&window!==g&&(window.__agPrismDockI18n=r)})()`;
      }
    }
  } catch {}
  return i18nEntries
    .map((e) => minifySingleSource(fs.readFileSync(e.fullPath, 'utf8'), { allowMemberProps: false }))
    .filter(Boolean)
    .join(';\n');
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
      if (minCss) {
        const cssExpr = packCssJsExpr(minCss, { flatten: false });
        parts.push(`(()=>{const c=${cssExpr},g=globalThis,w=typeof window!=='undefined'?window:g;try{g.__agPrismDockCssText=c;w.__agPrismDockCssText=c}catch{}})()`);
      }
      const i18nChunk = compileCompactI18nChunk(i18nEntries);
      if (i18nChunk) parts.push(i18nChunk);
      if (runtimeEntries.length > 0) {
        const hasI18n = i18nEntries.length > 0;
        const hasHostTrig = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-host-trigger.js');
        const hasBridges = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-bridges.js');
        const hasStore = runtimeEntries.some((e) => e.rel === 'vendor/prism-dock/dock-store.js');
        const canElideEntry = (rel) => {
          if (rel === 'vendor/prism-dock/dock-shell.js') return hasHostTrig && hasStore;
          if (rel === 'vendor/prism-dock/dock-bridges.js') return hasI18n;
          if (rel === 'vendor/prism-dock/dock-store.js' || rel === 'vendor/prism-dock/dock-ui-kit.js') return hasBridges;
          return true;
        };
        const combined = runtimeEntries.map((e) => {
          let src = fs.readFileSync(e.fullPath, 'utf8');
          if (canElideEntry(e.rel)) {
            src = src.replace(/\/\* CH20_ELIDE_START \*\/[\s\S]*?\/\* CH20_ELIDE_END \*\//g, '0');
          }
          src = src
            .replace(/\bif\s*\(\s*typeof\s+module\s*===\s*'object'\s*(?:&&\s*module\s*)?&&\s*module\.exports\s*\)\s*module\.exports\s*=\s*[^;]+;/g, '')
            .replace(/\bif\s*\(\s*typeof\s+globalThis\s*!==\s*'undefined'\s*&&\s*globalThis\s*&&\s*globalThis\s*!==\s*[A-Za-z_$][\w$]*\s*\)\s*globalThis\.[A-Za-z_$][\w$]*\s*=\s*[^;]+;/g, '')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*\(\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*(?:this|null|\{\})\s*\)/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\s*:\s*(?:this|null|\{\})/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\s*:\s*window\b/g, 'globalThis')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\.([A-Za-z_$][\w$]*)\s*:\s*null\b/g, 'globalThis.$1')
            .replace(/typeof\s+globalThis\s*!==\s*'undefined'\s*\?\s*globalThis\[([^\]]+)\]\s*:\s*(?:\(\s*typeof\s+window\s*!==\s*'undefined'\s*\?\s*window\[\1\]\s*:\s*null\s*\)|null\b)/g, 'globalThis[$1]');
          return src;
        }).join(';\n');
        const minCore = minifySingleSource(combined);
        if (minCore) parts.push(minCore);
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
      if (Object.prototype.hasOwnProperty.call(DEFAULT_BOOT_CFG, k) && v === DEFAULT_BOOT_CFG[k]) continue;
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
