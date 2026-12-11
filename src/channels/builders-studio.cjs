// 工作台独立通道构建器：通道 12（Studio 首页仪表盘）
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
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
const { minifyEmbeddedCssTemplate } = require('../compiler/js-serializer.cjs');
const {
  minifyJs,
  minifySingleSource,
  scanModulePoolCandidates,
  applyModulePoolReplacements,
} = require('../compiler/js-string-pool.cjs');
const { packDeflateBase91Expr } = require('../compiler/pack-deflate-b91.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');

function normalizeChannelLocale9(raw, detectSystemUiLocale) {
  const s0 = String(raw || 'auto').trim().toLowerCase().replace(/_/g, '-');
  const eff =
    !s0 || s0 === 'auto'
      ? String((typeof detectSystemUiLocale === 'function' ? detectSystemUiLocale() : '') || '')
          .trim()
          .split(/[.@]/)[0]
          .toLowerCase()
          .replace(/_/g, '-')
      : s0;
  if (eff === 'yue' || eff.startsWith('yue-') || eff === 'zh-yue' || eff.includes('cantonese')) return 'zh-CN';
  if (/^zh-(?:tw|hant|hk|mo)/.test(eff)) return 'zh-TW';
  if (/^zh(?:$|-)/.test(eff)) return 'zh-CN';
  if (/^(?:ja|jp)(?:$|-)/.test(eff)) return 'ja';
  if (/^(?:ko|kr)(?:$|-)/.test(eff)) return 'ko';
  if (/^es(?:$|-)/.test(eff)) return 'es';
  if (/^fr(?:$|-)/.test(eff)) return 'fr';
  if (/^de(?:$|-)/.test(eff)) return 'de';
  if (/^tr(?:$|-)/.test(eff) || eff === 'turkish' || eff === 'türkçe' || eff === 'turkce') return 'tr';
  return 'en';
}

function createStudioChannelBuilders({ rootDir, readConfig, detectSystemUiLocale, bundleCache }) {
  function shouldEnableHomeStudio(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return (cfg.homeLayout || cfg.homeMode || 'studio') === 'studio';
  }

  function readCompiledHomeStudioAssets(opts = null) {
    const studioPath = path.join(rootDir, 'home-studio-panel.js');
    const storagePath = path.join(rootDir, 'src', 'runtime', 'home-studio-storage.js');
    const expandPath = path.join(rootDir, 'src', 'runtime', 'home-studio-expand.js');
    const usagePath = path.join(rootDir, 'usage-core.js');
    if (!fs.existsSync(studioPath)) {
      return { sig: '', minRuntime: '', codeHash: '' };
    }
    const hasUsage = fs.existsSync(usagePath);
    const hasStorage = fs.existsSync(storagePath);
    const hasExpand = fs.existsSync(expandPath);
    const sigParts = [];
    const fileEntries = [];
    if (hasUsage) {
      sigParts.push(getFileSig(usagePath));
      fileEntries.push({ rel: 'usage-core.js', fullPath: usagePath });
    }
    if (hasStorage) {
      sigParts.push(getFileSig(storagePath));
      fileEntries.push({ rel: 'src/runtime/home-studio-storage.js', fullPath: storagePath });
    }
    if (hasExpand) {
      sigParts.push(getFileSig(expandPath));
      fileEntries.push({ rel: 'src/runtime/home-studio-expand.js', fullPath: expandPath });
    }
    sigParts.push(getFileSig(studioPath));
    fileEntries.push({ rel: 'home-studio-panel.js', fullPath: studioPath });
    const sig = sigParts.join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('homeStudio');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) {
      return curMem;
    }
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'homeStudio',
      sig,
      fileEntries,
      extraTag: 'hs-v4',
      opts,
      compileFn: () => {
        const stripNodeCjs = (src) =>
          src
            .replace(/\r?\n[ \t]*if \(typeof module === 'object' && module\.exports\) module\.exports = [^\n]+;\r?\n/g, '\n')
            .replace(/\(function \((G)\) \{\r?\n  'use strict';\r?\n  if \(!G\) return;/, '(function ($1) {')
            .replace(/\}\)\(typeof globalThis < 'u' \? globalThis : window\);\s*$/, '})(G);');
        const parts = [];
        if (hasUsage) {
          parts.push(
            fs
              .readFileSync(usagePath, 'utf8')
              .replace(
                /\(function \(root, factory\) \{\r?\n  if \(typeof module === 'object' && module\.exports\) module\.exports = factory\(\);\r?\n  else root\.__agCsUsageCore = factory\(\);\r?\n\}\)\(typeof globalThis < 'u' \? globalThis : window,/,
                'G.__agCsUsageCore = ('
              )
              .replace(/\);\s*$/, ')();')
          );
        }
        if (hasStorage) parts.push(stripNodeCjs(fs.readFileSync(storagePath, 'utf8')));
        if (hasExpand) parts.push(stripNodeCjs(minifyEmbeddedCssTemplate(fs.readFileSync(expandPath, 'utf8'))));
        let studioSrc = stripNodeCjs(minifyEmbeddedCssTemplate(fs.readFileSync(studioPath, 'utf8')))
          .replace(
            "const loadRuntimeMod = (key, relPath) => G[key] || (typeof require === 'function' ? (() => { try { return require(relPath); } catch { return null; } })() : null);",
            'const loadRuntimeMod = (key) => G[key] || null;'
          );
        parts.push(studioSrc);
        const combinedParts = parts.join('\n;\n').replace(/(?:^|[;\n])\s*(['"])use strict\1\s*;?/g, '\n');
        let packedParts = '';
        try {
          const tokens = mangleSafeLocals(tokenizeJs(combinedParts));
          const occurrences = scanModulePoolCandidates(tokens, true);
          const selected = [];
          for (const [strVal, list] of occurrences.entries()) {
            const valBytes = Buffer.byteLength(strVal, 'utf8');
            const totalOrig = list.reduce((s, x) => s + x.origBytes, 0);
            const hasStrLit = list.some((x) => x.kind === 'str');
            if ((list.length >= 2 && totalOrig > valBytes * 0.35 + 4 + list.length * 2) || (hasStrLit && valBytes >= 8)) {
              selected.push({ strVal, list, totalOrig });
            }
          }
          if (selected.length > 0) {
            selected.sort((a, b) => b.list.length - a.list.length || b.totalOrig - a.totalOrig);
            const candidate = applyModulePoolReplacements(tokens, selected, (activeItems, bodyCode) => {
              const varNames = activeItems.map((x) => x.varName);
              const joined = activeItems.map((x) => x.strVal).join('\x7f');
              const poolExpr = packDeflateBase91Expr(joined, { lzThreshold: 760, sharedGlobal: true });
              return `{const[${varNames.join(',')}]=${poolExpr}.split("\\x7f");${bodyCode}}`;
            });
            if (candidate) {
              new vm.Script(candidate, { filename: 'home-studio-bundle.js' });
              packedParts = candidate;
            }
          }
        } catch {}
        const wrapRaw = (body) => `'use strict';return (() => {
          const R = (ok, status, x) => ({ ok, status, ...x });
          const W = window, G = globalThis, D = document, T = (f) => { try { f(); } catch {} }, K = '__agPrismHomeStudioPanel', L = '__agHomeStudioPanel';
          let sf = 1;
          try { sf = W.self !== W.top; } catch {}
          if (sf) return R(!1, 'skipped-subframe');
          if (/^(?:devtools:\\/\\/|(?:data|chrome(?:-extension)?|edge|blob|plugin):)/i.test(String(W.location?.href || ''))) return R(!1, 'skipped-non-host');
          const a = W.__agPrism || W.__agClaudeStyle, M = () => G[K] || W[K] || G[L] || W[L], S = (f) => T(() => (a?.syncHomeStudio || (f && a?.sync))?.call(a)), lc = a?.getState?.()?.cfg;
          if (lc && typeof lc === 'object' && (lc.homeLayout || lc.homeMode || 'studio') !== 'studio') {
            T(() => { const p = '.ag-cs-home-'; a?.detachHomeStudio?.(); D.getElementById?.('ag-prism-studio-v101-css')?.remove?.(); D.querySelectorAll?.(p + 'panel-seat,' + p + 'panel')?.forEach?.((n) => n.remove()); D.documentElement?.removeAttribute?.('data-ag-prism-scope'); for (const o of [W, G]) { delete o[K]; delete o[L]; delete o.__agPrismHomeStorage; delete o.__agPrismHomeExpand; delete o.__agPrismHomeI18n; } });
            return R(!0, 'off', { skippedByLiveCfg: !0 });
          }
          if (typeof targetI18n < 'u' && targetI18n) {
            let hm = targetI18n;
            if (Array.isArray(hm)) {
              const [ks, vs] = hm; hm = {};
              for (const l in vs) { const m = hm[l] = {}; for (let i = 0; i < ks.length; i++) if (vs[l][i]) m[ks[i]] = vs[l][i]; }
            }
            W.__agPrismHomeI18n = G.__agPrismHomeI18n = hm;
          }
          if (M()?.__prismCodeHash === targetHash) { S(); return { ok: !0, reused: !0, codeHash: targetHash }; }
          T(() => a?.detachHomeStudio?.());
          ${body};
          T(() => { const m = M(); if (m && typeof m === 'object') { m.__prismCodeHash = targetHash; W[K] = G[K] = W[L] = G[L] = m; } });
          S(1);
          return R(!0, 'mounted', { codeHash: targetHash });
        })()`;
        const baseline = minifySingleSource(wrapRaw(combinedParts));
        const pooledMin = packedParts ? minifyJs(wrapRaw(packedParts)) : '';
        const minRuntime = pooledMin && Buffer.byteLength(pooledMin, 'utf8') + 20 < Buffer.byteLength(baseline, 'utf8') ? pooledMin : baseline;
        const codeHash = computeHash(minRuntime);
        return { minRuntime, codeHash };
      },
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

  let _hsLocalesCache = { sig: '', mod: null };
  const CH12_UI_KEYS = [
    'cacheRead', 'cacheShort', 'fiveHourLabel', 'kpiCacheHit', 'kpiCalls', 'kpiDays', 'kpiFavModel', 'kpiSessions', 'kpiTokens',
    'noModelUsage', 'quotaEmptyHint', 'quotaLoading', 'quotaPoolsTitle', 'refreshBtnTitle', 'sessionsUnit',
    'tabModels', 'tabOverview', 'tabQuotas', 'weeklyLabel', 'workspaceAll', 'workspaceFilterAria',
    'homeLocalOnlyTag', 'homeLocalScopeNote', 'homeScopeActive', 'homeScopeActiveCount', 'homeScopeAll', 'homeScopeArchivedCount',
  ];
  function buildHomeStudioUiSliceJson(cfg) {
    const locPath = path.join(rootDir, 'i18n-locales.js');
    if (!fs.existsSync(locPath)) return 'null';
    let loc = null;
    try {
      const sig = getFileSig(locPath);
      if (_hsLocalesCache.sig === sig && _hsLocalesCache.mod) loc = _hsLocalesCache.mod;
      else {
        try { delete require.cache[require.resolve(locPath)]; } catch {}
        loc = require(locPath);
        _hsLocalesCache = { sig, mod: loc };
      }
    } catch { return 'null'; }
    if (!loc || typeof loc.getUiStrings !== 'function') return 'null';
    const pickSlice = (l) => {
      const u = loc.getUiStrings(l) || {};
      const slice = {};
      for (const k of CH12_UI_KEYS) if (typeof u[k] === 'string' && u[k]) slice[k] = u[k];
      if (typeof u.swarmSplitSub === 'function') slice.swarmSplitFmt = u.swarmSplitSub('{0}', '{1}');
      if (typeof u.showMoreN === 'function') slice.showMoreFmt = u.showMoreN('{0}');
      return slice;
    };
    const rawLang = String(cfg?.language || cfg?.lang || 'auto').trim().toLowerCase();
    const lang = normalizeChannelLocale9(rawLang, detectSystemUiLocale);
    const prim = pickSlice(lang);
    if ((!rawLang || rawLang === 'auto') && lang !== 'en') {
      const en = pickSlice('en');
      const ks = [...CH12_UI_KEYS, 'swarmSplitFmt', 'showMoreFmt'];
      return serializeJsonForEval([ks, { [lang]: ks.map((k) => prim[k] || ''), en: ks.map((k) => en[k] || '') }]);
    }
    return serializeJsonForEval({ [lang]: prim });
  }

  // 第十二通道独立注入（Studio 首页用量仪表盘与分层缓存控制器）：完全独立于 Channel 1，接入磁盘缓存，支持幂等复用、热替换旧实例与零泄漏卸载
  function buildHomeStudioChannelExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('homeLayout' in config) &&
      !('homeMode' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableHomeStudio(cfg)) {
      return '';
    }
    const { minRuntime, codeHash } = readCompiledHomeStudioAssets(resolvedOpts);
    if (!minRuntime || !codeHash) {
      return '';
    }
    const i18nJson = buildHomeStudioUiSliceJson(cfg);
    const exprHash = computeHash(`${codeHash}\0${i18nJson}`);
    const hashJson = serializeJsonForEval(exprHash);
    return tagChannelExpressionHash(`(()=>{try{const targetHash = ${hashJson}, targetI18n = ${i18nJson};${minRuntime}}catch(e){return{ok:!1,status: 'error', channel: 'homeStudio',error:String(e?.message||e).slice(0,300),stack:String(e?.stack||'').slice(0,600)}}})()`, exprHash);
  }

  return {
    shouldEnableHomeStudio,
    buildHomeStudioChannelExpression,
  };
}

module.exports = {
  createStudioChannelBuilders,
};
