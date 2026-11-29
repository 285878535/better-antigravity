// 第七通道（Background Wallpaper Studio v4）三级分层构建器：L0 轻壳（<=64KB 常驻）+ L1 光学策展按需包 + L2 悬浮 HUD 按需包
'use strict';

const fs = require('fs');
const path = require('path');
const {
  getFileSig,
  sha256Text,
  computeHash,
  serializeJsonForEval,
} = require('../utils/fs-safe.cjs');
const { resolveBundleCachePathOption } = require('../compiler/cache-validate.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const WALLPAPER_L0_FILES = Object.freeze([
  'vendor/wallpaper/wallpaper-client.js',
  'vendor/wallpaper/settings-ui-i18n.js',
  'vendor/wallpaper/wallpaper-settings-ui.js',
]);

const WALLPAPER_L1_RUNTIME_FILES = Object.freeze([
  'vendor/wallpaper/optics-color.js',
  'vendor/wallpaper/optics-vision.js',
  'vendor/wallpaper/optics-dna.js',
  'vendor/wallpaper/optics-tokens.js',
  'vendor/wallpaper/optics-css-stages.js',
  'vendor/wallpaper/optics-css-theater.js',
  'vendor/wallpaper/optics-css-surfaces.js',
  'vendor/wallpaper/optics-css.js',
  'vendor/wallpaper/optics-layout.js',
  'vendor/wallpaper/living-stage.js',
  'vendor/wallpaper/home-plaque.js',
  'vendor/wallpaper/webgl-stage.js',
  'vendor/wallpaper/master-shaders.js',
  'vendor/wallpaper/wallpaper-procedural.js',
  'vendor/wallpaper/runtime-curator.js',
  'vendor/wallpaper/stage-bridge.js',
  'vendor/wallpaper/runtime-dom.js',
  'vendor/wallpaper/wallpaper-admire.js',
  'vendor/wallpaper/wallpaper-runtime.js',
]);

const WALLPAPER_L2_HUD_FILES = Object.freeze([
  'vendor/wallpaper/hud-i18n.js',
  'vendor/wallpaper/hud-styles.js',
  'vendor/wallpaper/wallpaper-hud.js',
]);

const WALLPAPER_SCENE_FILES = Object.freeze([
  'vendor/wallpaper/scene-particles.js',
  'vendor/wallpaper/scene-stage-webgl.js',
]);

function compileOrderedVendorGroup(rootDir, relList, prevCache) {
  const present = [];
  const sigParts = [];
  for (const rel of relList) {
    const abs = path.join(rootDir, ...rel.split('/'));
    if (fs.existsSync(abs)) {
      present.push({ rel, abs });
      sigParts.push(`${rel}:${getFileSig(abs)}`);
    } else {
      sigParts.push(`${rel}:none`);
    }
  }
  if (present.length === 0) {
    return { sig: '', minBundle: '', codeHash: '' };
  }
  const sig = sigParts.join('|');
  if (prevCache && prevCache.sig === sig && prevCache.codeHash && prevCache.minBundle) {
    return prevCache;
  }
  const chunks = [];
  for (const item of present) {
    const minPart = minifySingleSource(fs.readFileSync(item.abs, 'utf8'));
    if (minPart) chunks.push(minPart);
  }
  const minBundle = chunks.join(';\n');
  const codeHash = minBundle ? computeHash(minBundle) : '';
  return { sig, minBundle, codeHash };
}

function createWallpaperChannelBuilders({ rootDir, readConfig, bundleCache }) {
  let _l1RuntimeCache = { sig: '', minBundle: '', codeHash: '' };
  let _l2HudCache = { sig: '', minBundle: '', codeHash: '' };

  function readCompiledWallpaperAssets(opts = null) {
    const clientPath = path.join(rootDir, 'vendor', 'wallpaper', 'wallpaper-client.js');
    const i18nPath = path.join(rootDir, 'vendor', 'wallpaper', 'settings-ui-i18n.js');
    const settingsUiPath = path.join(rootDir, 'vendor', 'wallpaper', 'wallpaper-settings-ui.js');
    if (!fs.existsSync(clientPath) || !fs.existsSync(settingsUiPath)) {
      return { sig: '', minClient: '', minSettingsUi: '', codeHash: '' };
    }
    const hasI18n = fs.existsSync(i18nPath);
    const sig = `${getFileSig(clientPath)}|${hasI18n ? getFileSig(i18nPath) : 'no-i18n'}|${getFileSig(settingsUiPath)}`;
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('wallpaper');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) {
      return curMem;
    }
    const fileEntries = hasI18n
      ? [
          { rel: 'vendor/wallpaper/wallpaper-client.js', fullPath: clientPath },
          { rel: 'vendor/wallpaper/settings-ui-i18n.js', fullPath: i18nPath },
          { rel: 'vendor/wallpaper/wallpaper-settings-ui.js', fullPath: settingsUiPath },
        ]
      : [
          { rel: 'vendor/wallpaper/wallpaper-client.js', fullPath: clientPath },
          { rel: 'vendor/wallpaper/wallpaper-settings-ui.js', fullPath: settingsUiPath },
        ];
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'wallpaper',
      sig,
      fileEntries,
      extraTag: hasI18n ? 'l0-v4-i18n-9loc' : 'l0-v1',
      opts,
      compileFn: () => {
        const minClient = minifySingleSource(fs.readFileSync(clientPath, 'utf8'));
        const minI18n = hasI18n ? minifySingleSource(fs.readFileSync(i18nPath, 'utf8')) : '';
        const minUiCore = minifySingleSource(fs.readFileSync(settingsUiPath, 'utf8'));
        const minSettingsUi = minI18n && minUiCore ? `${minI18n};\n${minUiCore}` : minUiCore;
        const codeHash = minClient && minSettingsUi ? computeHash(`${minClient}\n${minSettingsUi}`) : '';
        return { minClient, minSettingsUi, codeHash };
      },
      toCacheEntry: (assets, sourceHash) => ({
        sourceHash,
        codeHash: assets.codeHash,
        minClient: assets.minClient,
        minSettingsUi: assets.minSettingsUi,
        payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minClient}\0${assets.minSettingsUi}`),
        updatedAt: Date.now(),
      }),
      fromCacheEntry: (entry) => ({
        minClient: entry.minClient,
        minSettingsUi: entry.minSettingsUi,
        codeHash: entry.codeHash,
      }),
    });
  }

  // Ch7 L0 常驻轻壳（桥接 + 最小挂载 + 9 语种设置卡，严控 <= 64 KB 预算，零内联 L1/L2）
  function buildWallpaperExpression(_config = null, opts = null) {
    let minClient = '';
    let minSettingsUi = '';
    let codeHash = '';
    if (opts && typeof opts.customClientSource === 'string' && typeof opts.customSettingsUiSource === 'string') {
      minClient = opts.customClientSource ? minifySingleSource(opts.customClientSource) : '';
      const minI18nCustom =
        typeof opts.customSettingsUiI18nSource === 'string' && opts.customSettingsUiI18nSource
          ? minifySingleSource(opts.customSettingsUiI18nSource)
          : '';
      const minUiCustom = opts.customSettingsUiSource ? minifySingleSource(opts.customSettingsUiSource) : '';
      minSettingsUi = minI18nCustom && minUiCustom ? `${minI18nCustom};\n${minUiCustom}` : minUiCustom;
      codeHash = minClient && minSettingsUi ? computeHash(`${minClient}\n${minSettingsUi}`) : '';
    } else {
      const compiled = readCompiledWallpaperAssets(opts);
      minClient = compiled.minClient;
      minSettingsUi = compiled.minSettingsUi;
      codeHash = compiled.codeHash;
    }
    if (!minClient || !minSettingsUi || !codeHash) {
      return '';
    }

    const hashJson = serializeJsonForEval(codeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const mountSettingsSlot = () => {
      try {
        const sec = document.getElementById?.('ag-cs-settings-sec') || document.getElementById?.('ag-prism-settings-sec');
        if (sec && typeof sec.__prismMountWp === 'function') {
          sec.__prismMountWp();
          return;
        }
        const slot = document.querySelector?.('[data-testid="prism-wallpaper-slot"]');
        const fn = window.__prismMountWallpaperUi || globalThis.__prismMountWallpaperUi;
        if (slot && typeof fn === 'function') fn(slot, {});
      } catch {}
    };

    const cleanupWallpaper = () => {
      try {
        document.querySelectorAll?.('#ag-prism-wallpaper-root video')?.forEach?.((v) => {
          try { v.pause?.(); } catch {}
          try { v.removeAttribute?.('src'); } catch {}
          try { v.src = ''; } catch {}
          try { v.load?.(); } catch {}
        });
        document.querySelectorAll?.('#ag-prism-wallpaper-root canvas, #ag-prism-wp-hud canvas')?.forEach?.((c) => {
          try { c.width = 0; c.height = 0; } catch {}
        });
      } catch {}
      try { (window.__agPrismWallpaperHud || globalThis.__agPrismWallpaperHud)?.destroy?.(); } catch {}
      try { (window.__agPrismWallpaper || globalThis.__agPrismWallpaper)?.destroy?.(); } catch {}
      try { (window.__agPrismWallpaperBridge || globalThis.__agPrismWallpaperBridge)?.dispose?.(); } catch {}
      [
        'ag-prism-wallpaper-root',
        'ag-prism-wallpaper-css',
        'ag-prism-wallpaper-ui-css',
        'ag-prism-wp-optics-css',
        'ag-prism-wp-hud',
        'ag-prism-wp-hud-css',
        'ag-prism-wp-plaque',
        'ag-prism-wp-plaque-css',
        'ag-prism-wp-pulse-line',
        'ag-prism-wp-split-curtain',
        'ag-prism-wp-fg-canvas',
        'ag-prism-wp-hitl-rim',
        'ag-prism-wp-ripple-ring',
      ].forEach((id) => {
        try { document.getElementById?.(id)?.remove?.(); } catch {}
      });
      try {
        const slot = document.querySelector?.('[data-testid="prism-wallpaper-slot"]');
        if (slot) {
          try { slot.__agPrismWpUiHandle?.destroy?.(); } catch {}
          slot.__agPrismWpUiHandle = null;
          while (slot.firstChild) slot.removeChild(slot.firstChild);
        }
      } catch {}
      [
        '__agPrismWallpaper',
        '__agPrismWallpaperFactory',
        '__agPrismWallpaperSettingsUi',
        '__agPrismWallpaperSettingsI18n',
        '__agPrismWpSettingsI18n',
        '__prismMountWallpaperUi',
        '__agPrismWallpaperBridge',
        '__agPrismWallpaperResolve',
      ].forEach((k) => {
        try { delete window[k]; } catch {}
        try { delete globalThis[k]; } catch {}
      });
    };

    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const existing = window.__agPrismWallpaper || globalThis.__agPrismWallpaper;
      const existingUi = window.__agPrismWallpaperSettingsUi || globalThis.__agPrismWallpaperSettingsUi;
      if (
        existing &&
        !existing.getDebugState?.()?.destroyed &&
        existing.__prismCodeHash === targetHash &&
        existingUi &&
        existingUi.__prismCodeHash === targetHash
      ) {
        try { existing.sync?.(); } catch {}
        mountSettingsSlot();
        return { ok: true, reused: true, codeHash: targetHash };
      }

      cleanupWallpaper();
      ;${minClient};
      ;${minSettingsUi};

      let mounted = window.__agPrismWallpaper || globalThis.__agPrismWallpaper;
      const factory = window.__agPrismWallpaperFactory || globalThis.__agPrismWallpaperFactory;
      if (!mounted && typeof factory === 'function') {
        try {
          mounted = factory({ window, document });
        } catch {}
      }
      if (mounted && typeof mounted === 'object') {
        mounted.__prismCodeHash = targetHash;
        try { window.__agPrismWallpaper = mounted; } catch {}
        try { globalThis.__agPrismWallpaper = mounted; } catch {}
      }
      const mountedUi = window.__agPrismWallpaperSettingsUi || globalThis.__agPrismWallpaperSettingsUi;
      if (mountedUi && typeof mountedUi === 'object') {
        mountedUi.__prismCodeHash = targetHash;
        try { window.__agPrismWallpaperSettingsUi = mountedUi; } catch {}
        try { globalThis.__agPrismWallpaperSettingsUi = mountedUi; } catch {}
      }
      const procMod = window.__agPrismWallpaperProcedural || globalThis.__agPrismWallpaperProcedural;
      if (procMod && mounted && typeof mounted.attachProceduralEngine === 'function') {
        try { mounted.attachProceduralEngine(procMod); } catch {}
      }
      try { mounted?.attachRuntimeModules?.(); } catch {}
      try { mounted?.sync?.(); } catch {}
      mountSettingsSlot();
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => { try { mountOrReuse(); } catch {} }, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return { ok: false, status: 'error', channel: 'wallpaper', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`;
  }

  // Ch7 L1 光学策展与程序化场景按需合包（仅壁纸开启或请求 runtime bundle 时通过 RPC 下发）
  function buildWallpaperRuntimeExpression(_config = null, opts = null) {
    let minRuntime = '';
    let l1Hash = '';
    if (opts && typeof opts.customRuntimeSource === 'string') {
      minRuntime = opts.customRuntimeSource ? minifySingleSource(opts.customRuntimeSource) : '';
      l1Hash = minRuntime ? computeHash(minRuntime) : '';
    } else {
      _l1RuntimeCache = compileOrderedVendorGroup(rootDir, WALLPAPER_L1_RUNTIME_FILES, _l1RuntimeCache);
      minRuntime = _l1RuntimeCache.minBundle;
      l1Hash = _l1RuntimeCache.codeHash;
    }
    if (!minRuntime || !l1Hash) {
      return '';
    }
    const baseAssets = readCompiledWallpaperAssets(opts);
    const combinedHash = computeHash(`${l1Hash}\n${baseAssets.codeHash || ''}`);
    const hashJson = serializeJsonForEval(combinedHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const existingRtFactory = window.__agPrismWallpaperRuntimeFactory || globalThis.__agPrismWallpaperRuntimeFactory;
      const existingProc = window.__agPrismWallpaperProcedural || globalThis.__agPrismWallpaperProcedural;
      let client = window.__agPrismWallpaper || globalThis.__agPrismWallpaper;
      const rtReady = (existingRtFactory && existingRtFactory.__prismRuntimeHash === targetHash) || (existingProc && existingProc.__prismRuntimeHash === targetHash);
      if (rtReady && client && !client.getDebugState?.()?.destroyed) {
        if (existingProc) { try { client.attachProceduralEngine?.(existingProc); } catch {} }
        try { window.__agPrismWallpaper?.attachRuntimeModules?.(existingRtFactory); } catch {}
        return { ok: true, reused: true, codeHash: targetHash };
      }
      ;${minRuntime};
      const rtFactory = window.__agPrismWallpaperRuntimeFactory || globalThis.__agPrismWallpaperRuntimeFactory;
      if (rtFactory && (typeof rtFactory === 'function' || typeof rtFactory === 'object')) rtFactory.__prismRuntimeHash = targetHash;
      const procMod = window.__agPrismWallpaperProcedural || globalThis.__agPrismWallpaperProcedural;
      if (procMod && typeof procMod === 'object') procMod.__prismRuntimeHash = targetHash;

      client = window.__agPrismWallpaper || globalThis.__agPrismWallpaper;
      if ((!client || client.getDebugState?.()?.destroyed) && ${baseAssets.minClient ? 'true' : 'false'}) {
        ${baseAssets.minClient ? `;${baseAssets.minClient};` : ''}
        const factory = window.__agPrismWallpaperFactory || globalThis.__agPrismWallpaperFactory;
        if (typeof factory === 'function') {
          try {
            client = factory({ window, document });
            if (client && typeof client === 'object') {
              try { window.__agPrismWallpaper = client; } catch {}
              try { globalThis.__agPrismWallpaper = client; } catch {}
            }
          } catch {}
        }
      }
      if (procMod && client && typeof client.attachProceduralEngine === 'function') {
        try { client.attachProceduralEngine(procMod); } catch {}
      }
      try { window.__agPrismWallpaper?.attachRuntimeModules?.(rtFactory); } catch {}
      return { ok: true, status: 'mounted-runtime', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => { try { mountOrReuse(); } catch {} }, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return { ok: false, status: 'error', channel: 'wallpaperRuntime', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`;
  }

  // Ch7 L2 悬浮 Optical HUD 按需合包（仅用户唤起悬浮调光或刀锋分屏时通过 RPC 下发）
  function buildWallpaperHudExpression(_config = null, opts = null) {
    let minHud = '';
    let hudHash = '';
    if (opts && typeof opts.customHudSource === 'string') {
      minHud = opts.customHudSource ? minifySingleSource(opts.customHudSource) : '';
      hudHash = minHud ? computeHash(minHud) : '';
    } else {
      _l2HudCache = compileOrderedVendorGroup(rootDir, WALLPAPER_L2_HUD_FILES, _l2HudCache);
      minHud = _l2HudCache.minBundle;
      hudHash = _l2HudCache.codeHash;
    }
    if (!minHud || !hudHash) {
      return '';
    }
    const hashJson = serializeJsonForEval(hudHash);
    const autoOpen = Boolean(opts && opts.autoOpen === true);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const existingHud = window.__agPrismWallpaperHud || globalThis.__agPrismWallpaperHud;
      if (existingHud && existingHud.__prismHudHash === targetHash) {
        if (${autoOpen ? 'true' : 'false'}) { try { existingHud.open?.(); } catch {} }
        return { ok: true, reused: true, codeHash: targetHash };
      }
      try { existingHud?.destroy?.(); } catch {}
      ;${minHud};
      const clientRef = window.__agPrismWallpaper || globalThis.__agPrismWallpaper || null;
      const factory = window.__agPrismWallpaperHudFactory || globalThis.__agPrismWallpaperHudFactory;
      let hud = null;
      if (typeof factory === 'function') {
        try { hud = factory({ window, document, client: clientRef }); } catch {}
      } else {
        const cand = window.__agPrismWallpaperHud || globalThis.__agPrismWallpaperHud;
        if (cand && typeof cand.createWallpaperHud === 'function') {
          try { hud = cand.createWallpaperHud({ window, document, client: clientRef }); } catch {}
        } else if (cand && typeof cand === 'object') {
          hud = cand;
        }
      }
      if (hud && typeof hud === 'object') {
        hud.__prismHudHash = targetHash;
        try { window.__agPrismWallpaperHud = hud; } catch {}
        try { globalThis.__agPrismWallpaperHud = hud; } catch {}
        if (${autoOpen ? 'true' : 'false'}) { try { hud.open?.(); } catch {} }
      }
      return { ok: true, status: 'mounted-hud', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => { try { mountOrReuse(); } catch {} }, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return { ok: false, status: 'error', channel: 'wallpaperHud', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`;
  }

  function shouldEnableWallpaperScene(config = null) {
    const cfg = config && typeof config === 'object' ? config : (typeof readConfig === 'function' ? readConfig() : null);
    return cfg?.wallpaperScene !== 'off' && cfg?.wallpaperScene !== false;
  }

  function readCompiledWallpaperSceneAssets(opts = null) {
    const particlesPath = path.join(rootDir, 'vendor', 'wallpaper', 'scene-particles.js');
    const stagePath = path.join(rootDir, 'vendor', 'wallpaper', 'scene-stage-webgl.js');
    if (!fs.existsSync(particlesPath) || !fs.existsSync(stagePath)) {
      return { sig: '', minRuntime: '', codeHash: '' };
    }
    const sig = `${getFileSig(particlesPath)}|${getFileSig(stagePath)}`;
    const cachePath = resolveBundleCachePathOption(opts);
    const curMem = bundleCache.getChannelMemCache('wallpaperScene');
    if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) {
      return curMem;
    }
    const fileEntries = [
      { rel: 'vendor/wallpaper/scene-particles.js', fullPath: particlesPath },
      { rel: 'vendor/wallpaper/scene-stage-webgl.js', fullPath: stagePath },
    ];
    return bundleCache.resolveChannelAssetsWithDiskCache({
      channelName: 'wallpaperScene',
      sig,
      fileEntries,
      extraTag: 'ch21-webgl2-v1',
      opts,
      compileFn: () => {
        const minParticles = minifySingleSource(fs.readFileSync(particlesPath, 'utf8'));
        const minStage = minifySingleSource(fs.readFileSync(stagePath, 'utf8'));
        const minRuntime = minParticles && minStage ? `${minParticles};\n${minStage}` : '';
        const codeHash = minRuntime ? computeHash(minRuntime) : '';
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

  // Ch21 Steam Scene 纯自研 WebGL2 双层场景按需包（on-demand-rpc，关闭态 0 编译/0 注入）
  function buildWallpaperSceneExpression(config = null, opts = null) {
    if (!shouldEnableWallpaperScene(config)) {
      return '';
    }
    let minRuntime = '';
    let codeHash = '';
    if (opts && typeof opts.customSceneSource === 'string') {
      minRuntime = opts.customSceneSource ? minifySingleSource(opts.customSceneSource) : '';
      codeHash = minRuntime ? computeHash(minRuntime) : '';
    } else {
      const compiled = readCompiledWallpaperSceneAssets(opts);
      minRuntime = compiled.minRuntime;
      codeHash = compiled.codeHash;
    }
    if (!minRuntime || !codeHash) {
      return '';
    }
    const hashJson = serializeJsonForEval(codeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}

    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const existing = window.__agPrismSceneStage || globalThis.__agPrismSceneStage;
      if (existing && existing.__prismCodeHash === targetHash) {
        try { (window.__agPrismWallpaper || globalThis.__agPrismWallpaper)?.sync?.(); } catch {}
        return { ok: true, reused: true, codeHash: targetHash };
      }
      try { existing?.destroy?.(); } catch {}
      document.getElementById?.('ag-prism-wp-scene-canvas')?.remove?.();
      ;${minRuntime};
      const mounted = window.__agPrismSceneStage || globalThis.__agPrismSceneStage;
      if (mounted && typeof mounted === 'object') {
        mounted.__prismCodeHash = targetHash;
        try { window.__agPrismSceneStage = mounted; } catch {}
        try { globalThis.__agPrismSceneStage = mounted; } catch {}
      }
      try { (window.__agPrismWallpaper || globalThis.__agPrismWallpaper)?.sync?.(); } catch {}
      return { ok: true, status: 'mounted-scene', codeHash: targetHash };
    };

    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => { try { mountOrReuse(); } catch {} }, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return { ok: false, status: 'error', channel: 'wallpaperScene', error: String(err && err.message || err).slice(0, 300), stack: String(err && err.stack || '').slice(0, 600) };
  }
  })()`;
  }

  return {
    buildWallpaperExpression,
    buildWallpaperRuntimeExpression,
    buildWallpaperHudExpression,
    shouldEnableWallpaperScene,
    buildWallpaperSceneExpression,
  };
}

module.exports = {
  WALLPAPER_L0_FILES,
  WALLPAPER_L1_RUNTIME_FILES,
  WALLPAPER_L2_HUD_FILES,
  WALLPAPER_SCENE_FILES,
  createWallpaperChannelBuilders,
};
