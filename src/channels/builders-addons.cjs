// 扩展功能独立通道构建器：通道 9（设置面板与全量词典）、通道 17（项目分区）、通道 22（视觉点缀）
'use strict';

const fs = require('fs');
const path = require('path');
const {
  getFileSig,
  sha256Text,
  computeHash,
  serializeJsonForEval,
} = require('../utils/fs-safe.cjs');
const { PARTITIONS_BINDING, reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { packTextJsExpr } = require('../compiler/js-serializer.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');
const { createVisualAccentsBuilder } = require('./builder-visual-accents.cjs');

function createAddonChannelBuilders({ rootDir, readConfig, readProjectPartitionsData = null, bundleCache }) {
  function readCompiledSettingsChannelAssets(opts = null) {
    const locPath = path.join(rootDir, 'i18n-locales.js');
    const setPath = path.join(rootDir, 'settings-panel.js');
    if (!fs.existsSync(locPath) || !fs.existsSync(setPath)) {
      return { sig: '', minRuntime: '', codeHash: '' };
    }
    const locTrPath = path.join(rootDir, 'src', 'runtime', 'i18n-tr-locale.js');
    const brandPath = path.join(rootDir, 'assets', 'brand-mark-svg.js');
    const i18nExtPath = path.join(rootDir, 'src', 'runtime', 'i18n-ext-beta4.js');
    const setExtPath = path.join(rootDir, 'src', 'runtime', 'settings-ext-beta4.js');
    const setTypoExtPath = path.join(rootDir, 'src', 'runtime', 'settings-typography-ext.js');
    const hasLocTr = fs.existsSync(locTrPath);
    const hasBrand = fs.existsSync(brandPath);
    const hasI18nExt = fs.existsSync(i18nExtPath);
    const hasSetExt = fs.existsSync(setExtPath);
    const hasSetTypoExt = fs.existsSync(setTypoExtPath);
    const sig = `${hasLocTr ? getFileSig(locTrPath) : '0'}|${getFileSig(locPath)}|${hasBrand ? getFileSig(brandPath) : '0'}|${getFileSig(setPath)}|${hasI18nExt ? getFileSig(i18nExtPath) : '0'}|${hasSetExt ? getFileSig(setExtPath) : '0'}|${hasSetTypoExt ? getFileSig(setTypoExtPath) : '0'}`;
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('settings');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) {
      return curMem;
    }
    const fileEntries = [];
    if (hasLocTr) fileEntries.push({ rel: 'src/runtime/i18n-tr-locale.js', fullPath: locTrPath });
    fileEntries.push({ rel: 'i18n-locales.js', fullPath: locPath });
    if (hasBrand) fileEntries.push({ rel: 'assets/brand-mark-svg.js', fullPath: brandPath });
    if (hasI18nExt) fileEntries.push({ rel: 'src/runtime/i18n-ext-beta4.js', fullPath: i18nExtPath });
    fileEntries.push({ rel: 'settings-panel.js', fullPath: setPath });
    if (hasSetExt) fileEntries.push({ rel: 'src/runtime/settings-ext-beta4.js', fullPath: setExtPath });
    if (hasSetTypoExt) fileEntries.push({ rel: 'src/runtime/settings-typography-ext.js', fullPath: setTypoExtPath });
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'settings',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const parts = [];
        if (hasLocTr) {
          try { delete require.cache[require.resolve(locTrPath)]; } catch {}
          const trData = require(locTrPath);
          const trJson = JSON.stringify(trData).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
          const packedTr = packTextJsExpr(trJson, 5600);
          parts.push(`globalThis.__agPrismI18nTr=JSON.parse(${packedTr});if(typeof window!=="undefined")window.__agPrismI18nTr=globalThis.__agPrismI18nTr`);
        }
        parts.push(minifySingleSource(fs.readFileSync(locPath, 'utf8'), { allowMemberProps: false }));
        if (hasBrand) parts.push(minifySingleSource(fs.readFileSync(brandPath, 'utf8'), { allowMemberProps: false }));
        if (hasI18nExt) {
          try { delete require.cache[require.resolve(i18nExtPath)]; } catch {}
          const extMod = require(i18nExtPath);
          const extJson = JSON.stringify(extMod.TABLE).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
          const packedExt = packTextJsExpr(extJson, 5600);
          parts.push(`(()=>{const L=['zh-CN','zh-TW','en','ja','ko','es','fr','de','tr'],I=Object.fromEntries(L.map((l,i)=>[l,i])),T=JSON.parse(${packedExt}),n=l=>{const r=typeof l==='string'?l.trim().toLowerCase().replace(/_/g,'-'):'';if(!r||r==='auto')return'en';if(r==='zh-tw'||r==='zh-hk'||r==='zh-mo'||r==='zh-hant'||r.startsWith('zh-hant-'))return'zh-TW';if(r==='zh'||r==='zh-cn'||r==='zh-hans'||r.startsWith('zh-')||r==='yue'||r.startsWith('yue-'))return'zh-CN';if(r==='tr'||r.startsWith('tr-')||r==='turkish'||r==='t\\u00fcrk\\u00e7e'||r==='turkce')return'tr';for(const c of['ja','ko','es','fr','de'])if(r===c||r.startsWith(c+'-'))return c;return'en'},g=l=>{const x=I[n(l)]??2,o={};for(const k of Object.keys(T))o[k]=T[k][x];return o},a={LOCALES:L,TABLE:T,normalizeLocale:n,getStrings:g,mergeIntoUiStrings:(b,l)=>Object.assign({},b||{},g(l))};globalThis.__agPrismI18nExtBeta4=a;if(typeof window!=='undefined')window.__agPrismI18nExtBeta4=a})()`);
        }
        parts.push(minifySingleSource(fs.readFileSync(setPath, 'utf8'), { allowMemberProps: false }));
        if (hasSetExt) parts.push(minifySingleSource(fs.readFileSync(setExtPath, 'utf8'), { allowMemberProps: false }));
        if (hasSetTypoExt) parts.push(minifySingleSource(fs.readFileSync(setTypoExtPath, 'utf8'), { allowMemberProps: false }));
        const minRuntime = parts.join(';\n');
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

  // 第九通道：设置面板 + 全量 9 语言词典 + 3D 视差黑曜石星辰酒馆 WebGL2 选角舞台按需独立注入
  function buildSettingsChannelExpression(config = null, opts = null) {
    let resolvedOpts = opts;
    if (config && typeof config === 'object' && ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) && !resolvedOpts) {
      resolvedOpts = config;
    }
    const { minRuntime, codeHash } = readCompiledSettingsChannelAssets(resolvedOpts);
    if (!minRuntime || !codeHash) {
      return '';
    }
    const hashJson = serializeJsonForEval(codeHash);
    return tagChannelExpressionHash(`(() => {
  try {
    try {
      if (window.self !== window.top) return { ok: false, status: 'skipped-subframe' };
    } catch {
      return { ok: false, status: 'skipped-subframe' };
    }
    const targetHash = ${hashJson};
    const existingPanel = globalThis.__agPrismSettingsPanel || window.__agPrismSettingsPanel;
    const existingLoc = globalThis.__agCsLocales || window.__agCsLocales;
    const existingExt = globalThis.__agPrismSettingsExtBeta4 || window.__agPrismSettingsExtBeta4;
    if (existingPanel && existingPanel.__prismCodeHash === targetHash && existingLoc && existingLoc.__isFullLocales && typeof existingExt?.isSettingButtonMatch === 'function') {
      if (!document.getElementById?.('ag-cs-settings-sec')) {
        try { (window.__agPrism || window.__agClaudeStyle)?.sync?.(); } catch {}
      }
      return { ok: true, reused: true, codeHash: targetHash };
    }
    try {
      const staleSec = document.getElementById?.('ag-cs-settings-sec');
      if (staleSec) {
        try { staleSec.querySelector?.('[data-testid="prism-wallpaper-slot"]')?.__agPrismWpUiHandle?.destroy?.(); } catch {}
        try { staleSec.querySelector?.('[data-testid="prism-suggester-slot"]')?.__agPrismSgUiHandle?.destroy?.(); } catch {}
        try { staleSec.__agMascotStageApi?.dispose?.(); } catch {}
        try { staleSec.__prismThoughtUiHandle = null; } catch {}
        staleSec.remove?.();
      }
    } catch {}
    ${minRuntime};
    try {
      const panel = globalThis.__agPrismSettingsPanel || window.__agPrismSettingsPanel;
      if (panel && typeof panel === 'object') {
        panel.__prismCodeHash = targetHash;
        window.__agPrismSettingsPanel = panel;
      }
      const loc = globalThis.__agCsLocales || window.__agCsLocales;
      if (loc && typeof loc === 'object') {
        loc.__isFullLocales = true;
        window.__agCsLocales = loc;
      }
    } catch {}
    try { (window.__agPrism || window.__agClaudeStyle)?.sync?.(); } catch {}
    try { document.getElementById('ag-cs-settings-sec')?.__prismMountThoughtUi?.(); } catch {}
    try { document.getElementById('ag-cs-settings-sec')?.__prismMountWp?.(); } catch {}
    try { (document.getElementById('ag-cs-settings-sec') || document.getElementById('ag-prism-settings-sec'))?.__prismMountSg?.(); } catch {}
    return { ok: true, codeHash: targetHash };
  } catch (err) {
    return { ok: false, status: 'error', channel: 'settings', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`, codeHash);
  }

  function shouldEnableProjectPartitions(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readConfig();
    return cfg.projectPartitions === 'on' || cfg.projectPartitions === true;
  }

  function readCompiledProjectPartitionsAssets(opts = null) {
    const rels = [
      'vendor/project-partitions/partitions-ui.js',
      'vendor/project-partitions/partitions-host.js',
      'vendor/project-partitions/partitions-client.js',
    ];
    const absPaths = rels.map((rel) => path.join(rootDir, ...rel.split('/')));
    if (absPaths.some((p) => !fs.existsSync(p))) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = absPaths.map((p) => getFileSig(p)).join('|');
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('projectPartitions');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
    const fileEntries = rels.map((rel, i) => ({ rel, fullPath: absPaths[i] }));
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'projectPartitions',
      sig,
      fileEntries,
      opts,
      compileFn: () => {
        const rawBody = absPaths.map((p) => fs.readFileSync(p, 'utf8')).join(';\n');
        const minBody = minifySingleSource(rawBody, { allowMemberProps: false });
        const wTpl = `(() => {try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const D=document,W=window,T=(f)=>{try{return f();}catch{}},gP=(k)=>W[k]||globalThis[k],P='__agPrismProjectPartitions';
const clr=()=>{T(()=>gP(P)?.destroy?.());T(()=>D.documentElement?.removeAttribute?.('data-ag-prism-project-partitions'));for(const id of['ag-prism-project-partitions-css','ag-prism-part-hide-css'])T(()=>D.getElementById?.(id)?.remove?.());for(const s of['','Factory','Ui','Host']){const k=P+s;T(()=>{delete W[k];});T(()=>{delete globalThis[k];});}};
const bootCfg=__BC__,th=__TH__,bp=__BP__,bpe=__BPE__,pb=__PB__;
const mnt=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(String(D.title||''))))return{ok:false,status:'skipped-non-host'};const bx={liveCfg:null};T(()=>{const st=gP('__agPrism')?.getState?.()||gP('__agClaudeStyle')?.getState?.();if(st&&st.cfg&&typeof st.cfg==='object')bx.liveCfg=st.cfg;});if(bx.liveCfg&&bx.liveCfg.projectPartitions!==undefined&&bx.liveCfg.projectPartitions!=='on'&&bx.liveCfg.projectPartitions!=='true'&&bx.liveCfg.projectPartitions!==true){clr();return{ok:true,status:'off',skippedByLiveCfg:true};}const ec=bx.liveCfg||bootCfg,ex=gP(P);if(ex&&ex.__prismCodeHash===th&&ex.getStatus?.()?.status!=='destroyed'){T(()=>ex.sync?.(ec));return{ok:true,reused:true,codeHash:th};}clr();
__RAW_BODY__;
const fa=gP(P+'Factory');let md=null;if(fa&&typeof fa.mountProjectPartitions==='function')md=fa.mountProjectPartitions({root:W,doc:D,config:ec,initialState:bp,hasPersistedState:bpe,persistBinding:pb});if(md&&typeof md==='object'){md.__prismCodeHash=th;T(()=>{W[P]=md;});T(()=>{globalThis[P]=md;});}return{ok:true,status:'mounted',codeHash:th};};
if((needDomMarkerOnReady||!D.documentElement)&&typeof D.addEventListener==='function'){D.addEventListener('DOMContentLoaded',()=>T(mnt),{once:true});return{ok:true,status:'deferred',codeHash:th};}return mnt();}catch(err){return __ERR_BND__(err);}})()`;
        const minWrap = minifySingleSource(wTpl, { allowMemberProps: false })
          .replace(/liveCfg\.projectPartitions!==void 0/g, 'liveCfg.projectPartitions!==undefined')
          .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'projectPartitions', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
        const minRuntime = minWrap.replace('__RAW_BODY__', () => minBody);
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
      toCacheEntry: (assets, sourceHash) => ({
        sourceHash,
        codeHash: assets.codeHash,
        minRuntime: assets.minRuntime,
        payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minRuntime}`),
        updatedAt: Date.now(),
      }),
      fromCacheEntry: (entry) => ({ minRuntime: entry.minRuntime, codeHash: entry.codeHash }),
    });
  }

  // 第十七通道独立注入（侧边栏项目三级分区目录）：默认 off 态 0 B，零 Ch1 负担，支持热插拔与无损卸载
  function buildProjectPartitionsExpression(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config) &&
      !('projectPartitions' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readConfig();
    if (!shouldEnableProjectPartitions(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledProjectPartitionsAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const bootCfgJson = serializeJsonForEval({ projectPartitions: cfg.projectPartitions, language: cfg.language || cfg.lang || 'auto' });
    const hashJson = serializeJsonForEval(codeHash);
    const persisted = typeof readProjectPartitionsData === 'function' ? readProjectPartitionsData() : { exists: false, data: null };
    const bootPartitionsJson = serializeJsonForEval(persisted && persisted.exists ? persisted.data : null);
    const bootPartitionsExists = Boolean(persisted && persisted.exists);
    const persistBindingJson = serializeJsonForEval(PARTITIONS_BINDING);

    return tagChannelExpressionHash(
      minRuntime
        .replace('__BC__', () => bootCfgJson)
        .replace('__TH__', () => hashJson)
        .replace('__BP__', () => bootPartitionsJson)
        .replace('__BPE__', () => (bootPartitionsExists ? 'true' : 'false'))
        .replace('__PB__', () => persistBindingJson),
      codeHash
    );
  }

  const visualAccentsBuilder = createVisualAccentsBuilder({ rootDir, readConfig, bundleCache });

  return {
    buildSettingsChannelExpression,
    shouldEnableProjectPartitions,
    buildProjectPartitionsExpression,
    ...visualAccentsBuilder,
  };
}

module.exports = {
  createAddonChannelBuilders,
};
