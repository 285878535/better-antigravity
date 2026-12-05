// Channel 26 (hostPerf) 独立通道编译器：Antigravity 宿主加速引擎，关闭态严格 0 B
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, computeHash, sha256Text, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases } = require('../config/schema.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');

const HOST_PERF_CLEANUP_SNIPPET = `try{window.__agPrismHostPerfPending?.();}catch{}try{globalThis.__agPrismHostPerfPending?.();}catch{}try{window.__agPrismHostPerf?.destroy?.();}catch{}try{globalThis.__agPrismHostPerf?.destroy?.();}catch{}try{document.getElementById?.('ag-prism-host-perf-css')?.remove?.();}catch{}try{const r=document.documentElement;r?.removeAttribute?.('data-ag-cs-host-perf');r?.removeAttribute?.('data-ag-hp-streaming');document.querySelectorAll?.('[data-ag-hp-offscreen],[data-ag-hp-hist],[data-ag-hp-streaming]')?.forEach?.((n)=>{n?.removeAttribute?.('data-ag-hp-offscreen');n?.removeAttribute?.('data-ag-hp-hist');n?.removeAttribute?.('data-ag-hp-streaming');});}catch{}for(const k of['__agPrismHostPerf','__agPrismHostPerfFactory','__agPrismHostPerfPending']){try{delete window[k];}catch{}try{delete globalThis[k];}catch{}}`;

const HOST_PERF_REMOVE_EXPRESSION = `(() => {
  ${HOST_PERF_CLEANUP_SNIPPET}
  return { ok: true, status: 'off' };
})()`;

function createCh26Builders({ rootDir, readConfig, bundleCache } = {}) {
  const resolveRootDir = rootDir || path.resolve(__dirname, '..', '..');
  const readCfg = typeof readConfig === 'function' ? readConfig : () => ({});

  function shouldEnableHostPerf(config = null) {
    const cfg = config && typeof config === 'object' ? reconcileConfigAliases(config) : readCfg();
    return cfg?.hostPerf !== 'off' && cfg?.hostPerf !== false;
  }

  function readCompiledHostPerfAssets(opts = null) {
    const rel = 'src/runtime/host-perf-accelerator.js';
    const absPath = path.join(resolveRootDir, ...rel.split('/'));
    if (!fs.existsSync(absPath)) return { sig: '', minRuntime: '', codeHash: '' };
    const sig = getFileSig(absPath);
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache?.getChannelMemCache?.('hostPerf');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;

    const compileFn = () => {
      const rawBody = fs.readFileSync(absPath, 'utf8');
      const minBody = minifySingleSource(rawBody, { allowMemberProps: false });
      const wTpl = `(() => {try{${CHANNEL_MAIN_FRAME_HOST_GUARD}
const D=document,W=window,T=(f)=>{try{return f();}catch{}},gP=(k)=>W[k]||globalThis[k],P='__agPrismHostPerf',PK=P+'Pending';
const isOn=(c)=>!c||(c.hostPerf!=='off'&&c.hostPerf!==false);
const clr=()=>{${HOST_PERF_CLEANUP_SNIPPET}};
const bootCfg=__BC__,th=__TH__;
const mnt=()=>{if(needDomMarkerOnReady&&!hasDomMarker()&&(isPlainHttpLocalhost||!/\\bantigravity\\b/i.test(String(D.title||''))))return{ok:false,status:'skipped-non-host'};const bx={liveCfg:null};T(()=>{const st=gP('__agPrism')?.getState?.()||gP('__agClaudeStyle')?.getState?.();if(st&&st.cfg&&typeof st.cfg==='object')bx.liveCfg=st.cfg;});const ec=bx.liveCfg?Object.assign({},bootCfg,bx.liveCfg):bootCfg;if(bx.liveCfg&&!isOn(ec)){clr();return{ok:true,status:'off',skippedByLiveCfg:true};}const ex=gP(P);if(ex&&ex.__prismCodeHash===th&&!ex.getDebugState?.()?.destroyed&&ex.getStatus?.()?.status!=='destroyed'){T(()=>ex.sync?.(ec));return{ok:true,reused:true,codeHash:th};}clr();
__RAW_BODY__;
const fa=gP(P+'Factory');let md=null;if(fa&&typeof fa.mountHostPerfAccelerator==='function')md=fa.mountHostPerfAccelerator({doc:D,root:W,config:ec});if(md&&typeof md==='object'){md.__prismCodeHash=th;T(()=>{W[P]=md;});T(()=>{globalThis[P]=md;});}return{ok:true,status:'mounted',codeHash:th};};
if((needDomMarkerOnReady||!D.documentElement)&&typeof D.addEventListener==='function'){let dead=0;const off=()=>{dead=1;T(()=>D.removeEventListener?.('DOMContentLoaded',onR));T(()=>{if(W[PK]===off)delete W[PK];});T(()=>{if(globalThis[PK]===off)delete globalThis[PK];});};const onR=()=>{if(dead)return;off();T(mnt);};T(()=>{gP(PK)?.();W[PK]=off;globalThis[PK]=off;});D.addEventListener('DOMContentLoaded',onR,{once:true});return{ok:true,status:'deferred',codeHash:th};}return mnt();}catch(err){return __ERR_BND__(err);}})()`;
      const minWrap = minifySingleSource(wTpl, { allowMemberProps: false })
        .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'hostPerf', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
      const minRuntime = minWrap.replace('__RAW_BODY__', () => minBody);
      return { minRuntime, codeHash: computeHash(minRuntime) };
    };

    if (!bundleCache?.resolveChannelAssetsWithDiskCache) {
      return { sig, ...compileFn() };
    }
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'hostPerf',
      sig,
      fileEntries: [{ rel, fullPath: absPath }],
      opts,
      compileFn,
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

  function buildHostPerfChannel(config = null, opts = null) {
    let resolvedCfg = config;
    let resolvedOpts = opts;
    if (
      !resolvedOpts &&
      config &&
      typeof config === 'object' &&
      ('cachePath' in config || 'noDiskCache' in config || 'deferCacheWrite' in config || 'noCache' in config) &&
      !('hostPerf' in config) &&
      !('motionLevel' in config) &&
      !('performanceMode' in config)
    ) {
      resolvedOpts = config;
      resolvedCfg = null;
    }
    const cfg = resolvedCfg && typeof resolvedCfg === 'object' ? reconcileConfigAliases(resolvedCfg) : readCfg();
    if (!shouldEnableHostPerf(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledHostPerfAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';

    const bootCfgJson = serializeJsonForEval({
      hostPerf: cfg?.hostPerf === false || cfg?.hostPerf === 'off' ? 'off' : 'on',
      motionLevel: String(cfg?.motionLevel || 'ultra'),
      performanceMode: String(cfg?.performanceMode || 'balanced'),
    });
    const hashJson = serializeJsonForEval(codeHash);

    return tagChannelExpressionHash(
      minRuntime
        .replace('__BC__', () => bootCfgJson)
        .replace('__TH__', () => hashJson),
      codeHash
    );
  }

  return {
    shouldEnableHostPerf,
    buildHostPerfChannel,
    HOST_PERF_REMOVE_EXPRESSION,
  };
}

const standalone = createCh26Builders();

module.exports = {
  createCh26Builders,
  shouldEnableHostPerf: standalone.shouldEnableHostPerf,
  buildHostPerfChannel: standalone.buildHostPerfChannel,
  HOST_PERF_REMOVE_EXPRESSION,
};
