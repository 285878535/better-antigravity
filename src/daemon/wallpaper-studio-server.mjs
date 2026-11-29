// Obsidian Prism 原生 Sidecar Wallpaper Studio 本地环回服务与三端 RPC 广播引擎（Tier 2，无原型 Mixin）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { sanitizeSecretText } from '../../sidecars/daemon/redact.mjs';
import {
  DEFAULT_ROOT_DIR,
  defaultCdp,
  WALLPAPER_MAX_PAYLOAD_BYTES,
  WALLPAPER_ALLOWED_ACTIONS,
  WALLPAPER_MUTATING_ACTIONS,
} from './constants.mjs';
import { serializeJsonForEval } from './fs-atomic.mjs';
import {
  buildStudioMasterMeta,
  resolveStudioPortFromRpc,
  resolveStudioTokenFromRpc,
  mergeStudioMetaObj,
  readThemeOverrideFromConfig,
  detectActiveThemeFromConfig,
  detectActiveSkinFromConfig,
  attachStudioMetaToResult,
  pickTrustedHostEntry,
  buildStudioIframeSyncStatement,
  dispatchSetThemeAction,
} from './wallpaper-theme-rpc.mjs';

export {
  buildStudioMasterMeta, attachStudioMetaToResult, readThemeOverrideFromConfig,
  detectActiveThemeFromConfig, detectActiveSkinFromConfig, dispatchSetThemeAction,
};

const STUDIO_LOOPBACK_HOST = '127.0.0.1';
const LOOPBACK_HOST_HEADER_RE = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const ALLOWED_STUDIO_ORIGIN_RE = /^(?:https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?|vscode-file:\/\/[a-z0-9._-]+|app:\/\/[a-z0-9._-]+|plugin:\/\/[a-z0-9._-]+)$/i;
const MEDIA_ROUTE_RE = /^\/api\/wallpaper\/(?:media\/(steam-thumb|steam-video|recent|local-thumb)\/([A-Za-z0-9_-]{1,64})|(steam-thumb|local-thumb)(?:\/([A-Za-z0-9_-]{1,64}))?)$/;
const SCENE_ROUTE_RE = /^\/api\/wallpaper\/scene\/(\d{1,20})\/([A-Za-z0-9._-]{1,128})$/;
const MAX_STATIC_BYTES = 2 * 1024 * 1024, MAX_PRELOAD_BYTES = 512 * 1024, MAX_TRACKED_CLIENT_SESSIONS = 32;
const MUTATION_SEQ_ACTIONS = new Set(['set-config', 'save-config', 'select-steam', 'select-recent', 'pick-media', 'clear-media']);
const isAllowedStudioAction = (act) => act === 'set-theme' || WALLPAPER_ALLOWED_ACTIONS.has(act);

export const STUDIO_WEB_CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
  "img-src 'self' http://127.0.0.1:* data: blob:", "media-src 'self' http://127.0.0.1:* blob:",
  "connect-src 'self' http://127.0.0.1:*", "font-src 'self' data:", "base-uri 'none'", "form-action 'none'",
  "frame-ancestors 'self' vscode-file: app: plugin: http://127.0.0.1:* http://localhost:* https://127.0.0.1:* https://localhost:*",
].join('; ');

export const STUDIO_FALLBACK_PRELOAD_JS = `(function(){'use strict';function rt(){try{var q=new URLSearchParams(window.location.search||'').get('token');if(q)return q;}catch(_){}try{var a=window.antigravity;if(a&&typeof a.getSidecarToken==='function'&&a.getSidecarToken!==rt){var t=a.getSidecarToken();if(t)return String(t);}}catch(_){}try{var s=window.sidecar;if(s&&typeof s.getToken==='function'&&s.getToken!==rt){var k=s.getToken();if(k)return String(k);}}catch(_){}return typeof window.__SIDECAR_UI_TOKEN__==='string'?window.__SIDECAR_UI_TOKEN__:'';}var tok=rt();if(typeof window.__SIDECAR_UI_TOKEN__!=='string'||(!window.__SIDECAR_UI_TOKEN__&&tok)){try{window.__SIDECAR_UI_TOKEN__=tok;}catch(_){}}if(!window.antigravity||typeof window.antigravity!=='object'){var ls=new Set(),seq=0;window.addEventListener('message',function(ev){var d=ev&&ev.data;if(d&&typeof d==='object')ls.forEach(function(fn){try{fn(d);}catch(_){}});});window.antigravity={isFallbackSdk:true,postMessage:function(p){try{if(window.parent&&window.parent!==window)window.parent.postMessage(p,'*');}catch(_){}},onMessage:function(fn){if(typeof fn!=='function')return function(){};ls.add(fn);return function(){ls.delete(fn);};},getSidecarToken:rt,requestId:function(){seq=(seq+1)%1000000;return 'studio-'+Date.now()+'-'+seq;}};}else if(typeof window.antigravity.getSidecarToken!=='function'){try{window.antigravity.getSidecarToken=rt;}catch(_){}}if(!window.sidecar||typeof window.sidecar!=='object'){window.sidecar={isFallbackSdk:true,getToken:rt,get uiToken(){return rt();},get token(){return rt();}};}else if(typeof window.sidecar.getToken!=='function'){try{window.sidecar.getToken=rt;}catch(_){}}})();\n`;

const MIME_HTML = 'text/html; charset=utf-8';
const MIME_CSS = 'text/css; charset=utf-8';
const MIME_JS = 'application/javascript; charset=utf-8';
const sf = (file, mime) => Object.freeze({ file, mime });
const STATIC_ROUTE_TABLE = Object.freeze({
  '/': sf('index.html', MIME_HTML), '/index.html': sf('index.html', MIME_HTML),
  '/studio.css': sf('studio.css', MIME_CSS), '/studio.js': sf('studio.js', MIME_JS),
  '/studio-tokens.css': sf('studio-tokens.css', MIME_CSS), '/studio-layout.css': sf('studio-layout.css', MIME_CSS),
  '/studio-components.css': sf('studio-components.css', MIME_CSS), '/studio-i18n.js': sf('studio-i18n.js', MIME_JS),
  '/studio-api.js': sf('studio-api.js', MIME_JS), '/studio-state.js': sf('studio-state.js', MIME_JS),
  '/studio-pad.js': sf('studio-pad.js', MIME_JS), '/studio-gallery.js': sf('studio-gallery.js', MIME_JS),
  '/studio-app.js': sf('studio-app.js', MIME_JS),
});

export const MASTER_ROUTE_TABLE = Object.freeze({
  '/masters/daylight-blinds.avif': Object.freeze({ file: 'daylight-blinds.avif', contentType: 'image/avif', maxBytes: 1024 * 1024 }),
  '/masters/daylight-blinds-depth.png': Object.freeze({ file: 'daylight-blinds-depth.png', contentType: 'image/png', maxBytes: 1024 * 1024 }),
});

async function deliverWallpaperBundleToEntry(rpc, entry, ctxId, spec) {
  if (!entry || entry.session?.closed || entry.wallpaperSkipped) return { ok: false, error: 'entry_unavailable' };
  const cdp = rpc.getCdp();
  if (typeof cdp?.[spec.builder] !== 'function') return { ok: false, error: `${spec.tag}_builder_unavailable` };
  const expr = cdp[spec.builder](...(spec.args || []));
  if (!expr) return { ok: false, error: `${spec.tag}_bundle_empty` };
  const p = { expression: expr, returnByValue: true, awaitPromise: false };
  if (typeof ctxId === 'number') p.contextId = ctxId;
  else if (typeof entry.sidebarHostContextId === 'number') p.contextId = entry.sidebarHostContextId;
  try {
    const val = (await entry.session.send('Runtime.evaluate', p, 4500))?.result?.value;
    if (val && val.ok !== false) { if (val.status !== 'deferred') entry[spec.flag] = true; return val; }
    return val || { ok: false, error: `${spec.tag}_eval_failed` };
  } catch (err) { return { ok: false, error: sanitizeSecretText(err?.message || err) }; }
}

export const deliverWallpaperRuntimeToEntry = (rpc, entry, executionContextId = undefined) =>
  deliverWallpaperBundleToEntry(rpc, entry, executionContextId, { builder: 'buildWallpaperRuntimeExpression', flag: 'wallpaperRuntimeMounted', tag: 'runtime' });

export const deliverWallpaperHudToEntry = (rpc, entry, executionContextId = undefined, opts = null) =>
  deliverWallpaperBundleToEntry(rpc, entry, executionContextId, { builder: 'buildWallpaperHudExpression', args: [null, { autoOpen: opts?.autoOpen !== false }], flag: 'wallpaperHudMounted', tag: 'hud' });

export const deliverWallpaperSceneToEntry = (rpc, entry, executionContextId = undefined) =>
  deliverWallpaperBundleToEntry(rpc, entry, executionContextId, { builder: 'buildWallpaperSceneExpression', flag: 'wallpaperSceneMounted', tag: 'scene' });

export function isEffectiveSceneSlot(c) {
  if (!c?.enabled) return false;
  const eff = c.syncLightDarkSlot ? 'dark' : (c.effectiveSlotKey === 'light' || (!c.effectiveSlotKey && c.activeSlotKey === 'light') ? 'light' : 'dark');
  const meta = c.slotMediaMeta?.[eff];
  if (meta && typeof meta.mediaType === 'string') return meta.mediaType === 'scene';
  const slot = c.slots?.[eff];
  if (slot) return slot.mediaType === 'scene' || slot.source?.mediaType === 'scene';
  return c.mediaType === 'scene';
}

export async function removeWallpaperSceneFromEntry(rpc, entry, ctxId = undefined) {
  if (!entry) return false;
  const expr = rpc?.getCdp?.()?.WALLPAPER_SCENE_REMOVE_EXPRESSION || rpc?.channelOrchestrator?.getChannelCleanupExpression?.('wallpaperScene') || '';
  if (expr && !entry.session?.closed) {
    const p = { expression: expr, returnByValue: true, awaitPromise: false };
    if (typeof ctxId === 'number') p.contextId = ctxId;
    else if (typeof entry.sidebarHostContextId === 'number') p.contextId = entry.sidebarHostContextId;
    await entry.session.send('Runtime.evaluate', p, 2500).catch(() => {});
  }
  entry.wallpaperSceneMounted = false;
  return true;
}

const DISPATCH_UI_ALLOWED_COMMANDS = new Set(['toggle-hud', 'open-hud', 'close-hud', 'set-peek', 'toggle-split', 'select-swatch', 'reset-curator']);

export async function dispatchWallpaperUiCommand(rpc, rawCmd = {}, { preferredEntry = null } = {}) {
  const inp = rawCmd && typeof rawCmd === 'object' && !Array.isArray(rawCmd) ? rawCmd : {};
  const cmd = typeof inp.command === 'string' ? inp.command.trim().toLowerCase() : '';
  const target = typeof inp.target === 'string' ? inp.target.trim().toLowerCase() : 'hud';
  if (cmd && !DISPATCH_UI_ALLOWED_COMMANDS.has(cmd)) return { ok: false, error: `Invalid dispatch-ui command: ${cmd}` };
  if (!cmd && target !== 'hud' && target !== 'settings') return { ok: false, error: `Invalid dispatch-ui target: ${target || 'empty'}` };
  const picked = pickTrustedHostEntry(rpc, preferredEntry);
  if (!picked) return { ok: false, error: 'no_active_host_window' };
  const { entry: chosen, ctxId } = picked;

  if (cmd) {
    if (!chosen.wallpaperRuntimeMounted) await deliverWallpaperRuntimeToEntry(rpc, chosen, ctxId).catch(() => null);
    if ((cmd === 'toggle-hud' || cmd === 'open-hud' || cmd === 'close-hud') && !chosen.wallpaperHudMounted) {
      await deliverWallpaperHudToEntry(rpc, chosen, ctxId, { autoOpen: false }).catch(() => null);
    }
    const clean = { command: cmd };
    if (cmd === 'set-peek') clean.active = Boolean(inp.active);
    if (cmd === 'select-swatch') { const i = Number(inp.index); clean.index = Number.isFinite(i) ? Math.max(0, Math.min(3, Math.round(i))) : 0; }
    const cmdJson = serializeJsonForEval(clean);
    const expr = `(()=>{try{const c=${cmdJson},h=window.__agPrismWallpaperHud||globalThis.__agPrismWallpaperHud;if(c.command==='toggle-hud'&&h&&typeof h.toggle==='function')return{ok:true,command:c.command,open:Boolean(h.toggle())};if(c.command==='open-hud'&&h&&typeof h.open==='function'){h.open();return{ok:true,command:c.command,open:true};}if(c.command==='close-hud'&&h&&typeof h.close==='function'){h.close();return{ok:true,command:c.command,open:false};}const w=window.__agPrismWallpaper||globalThis.__agPrismWallpaper;if(w&&typeof w.handleCommand==='function'){const r=w.handleCommand(c);return{ok:true,command:c.command,result:r&&typeof r==='object'?r:{handled:Boolean(r)}};}return{ok:false,error:'wallpaper_client_unavailable'};}catch(e){return{ok:false,error:String(e&&e.message||e).slice(0,200)};}})()`;
    const p = { expression: expr, returnByValue: true, awaitPromise: false };
    if (typeof ctxId === 'number') p.contextId = ctxId;
    try {
      const val = (await chosen.session.send('Runtime.evaluate', p, 3000))?.result?.value;
      return val && typeof val === 'object' ? val : { ok: true, command: cmd };
    } catch (err) { return { ok: false, error: sanitizeSecretText(err?.message || err) }; }
  }

  if (target === 'hud') {
    const r = await deliverWallpaperHudToEntry(rpc, chosen, ctxId, { autoOpen: true });
    return { ok: Boolean(r && r.ok !== false), target: 'hud', status: r?.status || 'dispatched' };
  }
  await rpc.channelOrchestrator?.deliverSettingsChannelToEntry?.(chosen, ctxId)?.catch?.(() => null);
  const p = { expression: `(()=>{try{const s=document.querySelector?.('[data-testid="prism-wallpaper-settings"]')||document.getElementById?.('ag-cs-settings-sec');s?.scrollIntoView?.({behavior:'smooth',block:'center'});return{ok:true,found:Boolean(s)};}catch{return{ok:false};}})()`, returnByValue: true, awaitPromise: false };
  if (typeof ctxId === 'number') p.contextId = ctxId;
  await chosen.session.send('Runtime.evaluate', p, 2500).catch(() => {});
  return { ok: true, target: 'settings' };
}

export async function broadcastWallpaperConfigToWindows(rpc, latestCfg, { excludeEntry = null, includeEntry = null, includeContextId = undefined } = {}) {
  if (!latestCfg || typeof latestCfg !== 'object') return 0;
  const cdp = rpc.getCdp();
  const studioPort = resolveStudioPortFromRpc(rpc);
  const studioMeta = buildStudioMasterMeta(studioPort);
  const broadcastCfg = studioMeta.studioBaseUrl ? mergeStudioMetaObj(latestCfg, studioMeta) : latestCfg;
  const themeOverride = readThemeOverrideFromConfig(cdp);
  const activeTheme = detectActiveThemeFromConfig(cdp);
  const hostTheme = themeOverride === 'dark' || themeOverride === 'light' ? themeOverride : (rpc._lastHostTheme || activeTheme);
  const syncMsgJson = serializeJsonForEval({
    type: 'wallpaper-state-sync',
    payload: {
      ok: true, config: broadcastCfg, activeTheme, hostTheme, themeOverride,
      activeSkin: detectActiveSkinFromConfig(cdp),
      ...(studioMeta.studioBaseUrl ? studioMeta : {}),
    },
  });
  const iframeStmt = buildStudioIframeSyncStatement(syncMsgJson, studioPort);

  if (excludeEntry && !excludeEntry.session?.closed && !excludeEntry.wallpaperSkipped) {
    const t = rpc.resolveTrustedBroadcastContextId(excludeEntry);
    if (t.ok) {
      const p = { expression: `(()=>{${iframeStmt}})()`, returnByValue: true, awaitPromise: false };
      if (typeof t.contextId === 'number') p.contextId = t.contextId;
      await excludeEntry.session.send('Runtime.evaluate', p, 2000).catch(() => {});
    }
  }

  const peerExpr = `(()=>{try{window.__agPrismWallpaper?.applyConfig?.(${serializeJsonForEval(broadcastCfg)});}catch{}${iframeStmt}})()`;
  let delivered = 0;
  let sawInclude = false;

  const deliverOne = async (other, fallbackCtxId = undefined) => {
    if (!other || other === excludeEntry || other.session?.closed || other.wallpaperSkipped) return;
    if (!other.sidebarHostVerified && other.verifyDirty) {
      let tid = null;
      const guard = new Promise((r) => { tid = setTimeout(() => r(null), 2500); tid.unref?.(); });
      await Promise.race([rpc.invokeVerifyAndHealEntry(other, true), guard]).catch(() => null);
      if (tid) clearTimeout(tid);
    }
    let target = rpc.resolveTrustedBroadcastContextId(other);
    if (!target.ok && other === includeEntry && other.sidebarHostVerified === true && typeof fallbackCtxId === 'number') {
      target = { ok: true, contextId: fallbackCtxId };
    }
    if (!target.ok) return;
    if (broadcastCfg.enabled && !other.wallpaperRuntimeMounted) {
      await deliverWallpaperRuntimeToEntry(rpc, other, target.contextId).catch(() => null);
    }
    if (isEffectiveSceneSlot(broadcastCfg)) {
      if (!other.wallpaperSceneMounted) await deliverWallpaperSceneToEntry(rpc, other, target.contextId).catch(() => null);
    } else if (other.wallpaperSceneMounted) {
      await removeWallpaperSceneFromEntry(rpc, other, target.contextId).catch(() => null);
    }
    const p = { expression: peerExpr, returnByValue: true, awaitPromise: false };
    if (typeof target.contextId === 'number') p.contextId = target.contextId;
    if (await other.session.send('Runtime.evaluate', p, 2500).then(() => true).catch(() => false)) delivered += 1;
  };

  for (const other of rpc.sessionRegistry?.sessions?.values?.() || []) {
    if (other === includeEntry) sawInclude = true;
    await deliverOne(other);
  }
  if (includeEntry && !sawInclude) await deliverOne(includeEntry, includeContextId);
  return delivered;
}

export async function executeWallpaperRpc(rpc, action, actionPayload = {}, { entry = null, executionContextId = undefined, broadcastAll = false } = {}) {
  const act = typeof action === 'string' ? action.trim() : '';
  if (!isAllowedStudioAction(act)) return { ok: false, error: `Unknown wallpaper action: ${act || 'empty'}` };
  const safePayload = actionPayload && typeof actionPayload === 'object' && !Array.isArray(actionPayload) ? actionPayload : {};

  if (act === 'set-theme') return dispatchSetThemeAction(rpc, safePayload, { preferredEntry: entry });
  if (act === 'request-runtime-bundle' || act === 'request-scene-bundle') {
    const deliver = act === 'request-scene-bundle' ? deliverWallpaperSceneToEntry : deliverWallpaperRuntimeToEntry;
    if (entry) return deliver(rpc, entry, executionContextId);
    let mountedCount = 0;
    for (const item of rpc.sessionRegistry.sessions.values()) {
      const t = rpc.resolveTrustedBroadcastContextId(item);
      if (!t.ok || item.wallpaperSkipped) continue;
      const r = await deliver(rpc, item, t.contextId);
      if (r && r.ok !== false) mountedCount += 1;
    }
    return { ok: true, mountedCount };
  }
  if (act === 'request-hud-bundle') {
    return entry ? deliverWallpaperHudToEntry(rpc, entry, executionContextId, safePayload) : dispatchWallpaperUiCommand(rpc, { target: 'hud' });
  }
  if (act === 'dispatch-ui') return dispatchWallpaperUiCommand(rpc, safePayload, { preferredEntry: entry });

  let result, svc = null;
  try {
    svc = await rpc.channelOrchestrator.ensureWallpaperService();
    const cdpT = rpc.getCdp();
    result = !svc || typeof svc.handleAction !== 'function'
      ? { ok: false, error: 'wallpaper_service_unavailable' }
      : await svc.handleAction(act, safePayload, { getActiveTheme: () => detectActiveThemeFromConfig(cdpT) });
  } catch (err) {
    result = { ok: false, error: sanitizeSecretText(err?.message || err) };
  }

  const studioPort = resolveStudioPortFromRpc(rpc);
  const studioToken = resolveStudioTokenFromRpc(rpc);
  const cdp = rpc.getCdp();
  const themeOverride = readThemeOverrideFromConfig(cdp);
  const activeTheme = themeOverride === 'dark' || themeOverride === 'light'
    ? themeOverride
    : (result?.activeTheme || detectActiveThemeFromConfig(cdp));
  const hostTheme = themeOverride === 'dark' || themeOverride === 'light'
    ? themeOverride
    : (result?.hostTheme || rpc._lastHostTheme || activeTheme);
  if (result && result.ok && (act === 'get-state' || act === 'get-config')) {
    result = attachStudioMetaToResult(
      { ...result, activeTheme, hostTheme, themeOverride, activeSkin: result.activeSkin || detectActiveSkinFromConfig(cdp) },
      studioPort,
      { themeOverride, hostTheme, studioToken }
    );
  } else if (result && result.ok && studioPort > 0) {
    result = attachStudioMetaToResult(result, studioPort, { themeOverride, hostTheme, studioToken });
  }

  if (result && result.ok && WALLPAPER_MUTATING_ACTIONS.has(act)) {
    let latestCfg = result.config && typeof result.config === 'object' ? result.config : null;
    if (!latestCfg && svc) {
      try {
        if (typeof svc.getState === 'function') {
          const st = await svc.getState();
          if (st?.config && typeof st.config === 'object') latestCfg = st.config;
        } else if (typeof svc.getConfigSync === 'function') latestCfg = svc.getConfigSync();
      } catch {}
    }
    if (latestCfg && typeof latestCfg === 'object') {
      let justMountedSelfRuntime = false;
      if (latestCfg.enabled && entry && !entry.session?.closed && !entry.wallpaperRuntimeMounted) {
        const mountRes = await deliverWallpaperRuntimeToEntry(rpc, entry, executionContextId).catch(() => null);
        if (mountRes && mountRes.ok !== false) justMountedSelfRuntime = true;
      }
      if (isEffectiveSceneSlot(latestCfg)) {
        if (entry && !entry.session?.closed && !entry.wallpaperSceneMounted) {
          const scRes = await deliverWallpaperSceneToEntry(rpc, entry, executionContextId).catch(() => null);
          if (scRes && scRes.ok !== false) justMountedSelfRuntime = true;
        }
      } else if (entry && entry.wallpaperSceneMounted) {
        await removeWallpaperSceneFromEntry(rpc, entry, executionContextId).catch(() => null);
      }
      const shouldApplyToSelf = Boolean(broadcastAll || justMountedSelfRuntime);
      await broadcastWallpaperConfigToWindows(rpc, latestCfg, {
        excludeEntry: shouldApplyToSelf ? null : entry,
        ...(shouldApplyToSelf && entry ? { includeEntry: entry, includeContextId: executionContextId } : {}),
      });
    }
  }
  return result;
}

function parseValidStudioPort(val, { allowZero = false } = {}) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(String(val).trim());
  if (!Number.isInteger(n)) return null;
  return allowZero && n === 0 ? 0 : (n >= 1024 && n <= 65535 ? n : null);
}

function readSafeRegularBuffer(filePath, maxBytes, expectedRootReal = '') {
  try {
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > maxBytes) return null;
    const realFile = fs.realpathSync(filePath);
    if (expectedRootReal) {
      const pfx = expectedRootReal.endsWith(path.sep) ? expectedRootReal : expectedRootReal + path.sep;
      const ok = process.platform === 'win32' ? realFile.toLowerCase().startsWith(pfx.toLowerCase()) : realFile.startsWith(pfx);
      if (!ok) return null;
    }
    const rSt = fs.lstatSync(realFile);
    return rSt.isSymbolicLink() || !rSt.isFile() || rSt.size > maxBytes ? null : fs.readFileSync(realFile);
  } catch { return null; }
}

function discoverHostPreloadCandidates(explicitPath = '') {
  const out = [];
  if (typeof explicitPath === 'string' && explicitPath.trim()) out.push(path.resolve(explicitPath.trim()));
  const envPath = String(process.env.ANTIGRAVITY_SIDECAR_PRELOAD_PATH || '').trim();
  if (envPath) out.push(path.resolve(envPath));
  out.push(path.join(os.homedir(), '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'preload.js'));
  const relSdk = path.join('resources', 'app', 'extensions', 'antigravity', 'sidecar_sdk', 'preload.js');
  if (process.platform === 'win32') out.push(path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Programs', 'Antigravity', relSdk));
  else if (process.platform === 'darwin') {
    const macRel = path.join('Antigravity.app', 'Contents', 'Resources', 'app', 'extensions', 'antigravity', 'sidecar_sdk', 'preload.js');
    out.push(path.join('/Applications', macRel), path.join(os.homedir(), 'Applications', macRel));
  } else out.push(path.join('/usr', 'share', 'antigravity', relSdk), path.join('/opt', 'Antigravity', relSdk));
  return out;
}

export class WallpaperStudioServer {
  constructor({
    rootDir = DEFAULT_ROOT_DIR, studioWebPort = null, studioUiToken = null, studioPreloadPath = null,
    executeWallpaperRpc: rpcFn = null, ensureWallpaperService = null, cdp = null, log = () => {},
  } = {}) {
    this._rootDir = path.resolve(rootDir || DEFAULT_ROOT_DIR);
    this._explicitPort = studioWebPort;
    this._explicitToken = typeof studioUiToken === 'string' ? studioUiToken : null;
    this._explicitPreloadPath = typeof studioPreloadPath === 'string' ? studioPreloadPath : '';
    this._executeWallpaperRpc = rpcFn;
    this._ensureWallpaperService = ensureWallpaperService;
    this._cdp = cdp;
    this._log = log;
    this.server = null; this.port = 0; this._startingPromise = null;
    this._sockets = new Set(); this._lastForbiddenLogAt = 0; this._suppressedForbidden = 0;
    this._clientMutationSeqs = new Map();
  }

  setRootDir(dir) { if (dir) this._rootDir = path.resolve(dir); }
  getPort() { return this.port || 0; }
  getToken() { return this._resolveExpectedToken(); }
  _readThemeMeta() {
    const c = this._cdp || defaultCdp;
    const themeOverride = readThemeOverrideFromConfig(c);
    return { themeOverride, hostTheme: themeOverride === 'dark' || themeOverride === 'light' ? themeOverride : detectActiveThemeFromConfig(c), studioToken: this.getToken() };
  }
  _resolveTargetPort() {
    return this._explicitPort !== null && this._explicitPort !== undefined && this._explicitPort !== ''
      ? parseValidStudioPort(this._explicitPort, { allowZero: true })
      : parseValidStudioPort(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT, { allowZero: false });
  }
  _resolveExpectedToken() {
    return this._explicitToken !== null ? this._explicitToken.trim() : String(process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN || '').trim();
  }
  _hdr(req, k) { const v = req?.headers?.[k]; return typeof v === 'string' ? v.trim() : ''; }

  _logForbidden(reason, req, pathname = '') {
    const now = Date.now();
    if (now - this._lastForbiddenLogAt < 3000) { this._suppressedForbidden += 1; return; }
    const sup = this._suppressedForbidden; this._lastForbiddenLogAt = now; this._suppressedForbidden = 0;
    const m = String(req?.method || 'GET').toUpperCase();
    const p = sanitizeSecretText(pathname || String(req?.url || '/').split('?')[0].slice(0, 80));
    this._log(`[!] WallpaperStudioServer 403 ${reason} ${m} ${p} site=${this._hdr(req, 'sec-fetch-site') || '-'} dest=${this._hdr(req, 'sec-fetch-dest') || '-'} origin=${req?.headers?.origin ? 'yes' : 'no'}${sup ? ` (+${sup} suppressed)` : ''}`);
  }

  _verifyHostHeader(req) { const t = this._hdr(req, 'host'); return Boolean(t && t.length <= 64 && LOOPBACK_HOST_HEADER_RE.test(t)); }

  _verifyOriginHeader(req) {
    const raw = req?.headers?.origin;
    if (raw === undefined || raw === null || raw === '') return { ok: true, echoOrigin: '' };
    if (typeof raw !== 'string') return { ok: false, echoOrigin: '' };
    const t = raw.trim();
    return t && t.length <= 160 && ALLOWED_STUDIO_ORIGIN_RE.test(t) ? { ok: true, echoOrigin: t } : { ok: false, echoOrigin: '' };
  }

  _verifyFetchSiteHeader(req, echoOrigin = '', { pathname = '', method = '' } = {}) {
    const rawSite = req?.headers?.['sec-fetch-site'];
    if (rawSite === undefined || rawSite === null || rawSite === '') return true;
    if (typeof rawSite !== 'string') return false;
    const site = rawSite.trim().toLowerCase();
    if (!site || site === 'none' || site === 'same-origin' || site === 'same-site') return true;
    if (site !== 'cross-site') return false;
    if (echoOrigin && ALLOWED_STUDIO_ORIGIN_RE.test(echoOrigin)) return true;
    const isMaster = Object.prototype.hasOwnProperty.call(MASTER_ROUTE_TABLE, pathname);
    const isMedia = MEDIA_ROUTE_RE.test(pathname) || SCENE_ROUTE_RE.test(pathname);
    if ((method === 'GET' || method === 'HEAD') && (isMaster || isMedia)) {
      const dest = this._hdr(req, 'sec-fetch-dest').toLowerCase();
      const ref = this._hdr(req, 'referer');
      const refOrigin = ref ? ((/^([a-z][a-z0-9+.-]*:\/\/[^/?#]+)/i.exec(ref) || [])[1] || '') : '';
      if (ref && (!refOrigin || !ALLOWED_STUDIO_ORIGIN_RE.test(refOrigin))) return false;
      if (dest === 'image' || (isMedia && dest === 'video') || (refOrigin && ALLOWED_STUDIO_ORIGIN_RE.test(refOrigin))) return true;
    }
    return false;
  }

  _verifyRequestToken(req, urlObj) {
    const expected = this._resolveExpectedToken();
    if (!expected) return false;
    const cand = this._hdr(req, 'x-sidecar-token') || this._hdr(req, 'x-antigravity-token') || (urlObj ? String(urlObj.searchParams.get('token') || '').trim() : '');
    if (!cand) return false;
    const eB = Buffer.from(expected, 'utf8'), cB = Buffer.from(cand, 'utf8');
    return eB.length > 0 && eB.length === cB.length && crypto.timingSafeEqual(eB, cB);
  }

  _checkAndRecordMutationSeq(action, body, payload) {
    if (!MUTATION_SEQ_ACTIONS.has(action)) return { stale: false };
    const sid = String(typeof payload?.clientSessionId === 'string' ? payload.clientSessionId : (typeof body?.clientSessionId === 'string' ? body.clientSessionId : '')).trim();
    const rawSeq = payload?.clientMutationSeq !== undefined ? payload.clientMutationSeq : body?.clientMutationSeq;
    const seq = typeof rawSeq === 'number' || (typeof rawSeq === 'string' && rawSeq.trim() !== '') ? Number(rawSeq) : NaN;
    if (!sid || sid.length > 64 || !Number.isInteger(seq) || seq <= 0) return { stale: false };
    const prev = this._clientMutationSeqs.get(sid) || 0;
    if (seq < prev) return { stale: true };
    if (this._clientMutationSeqs.has(sid)) this._clientMutationSeqs.delete(sid);
    else if (this._clientMutationSeqs.size >= MAX_TRACKED_CLIENT_SESSIONS) {
      const oldest = this._clientMutationSeqs.keys().next().value;
      if (oldest !== undefined) this._clientMutationSeqs.delete(oldest);
    }
    this._clientMutationSeqs.set(sid, seq);
    return { stale: false };
  }

  async _attachLatestConfig() {
    try {
      const meta = buildStudioMasterMeta(this.getPort());
      const svc = typeof this._ensureWallpaperService === 'function' ? await this._ensureWallpaperService() : null;
      let cfg = svc?.getConfigSync?.() || null;
      if (!cfg && typeof this._executeWallpaperRpc === 'function') {
        const st = await this._executeWallpaperRpc('get-state', {}, { broadcastAll: false });
        if (st?.config && typeof st.config === 'object') cfg = st.config;
      }
      return cfg ? (meta.studioBaseUrl ? mergeStudioMetaObj(cfg, meta) : cfg) : null;
    } catch { return null; }
  }

  _buildBaseHeaders(extra = {}, echoOrigin = '') {
    const h = {
      'Content-Security-Policy': STUDIO_WEB_CSP, 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'cross-origin', ...extra,
    };
    if (echoOrigin) {
      h['Access-Control-Allow-Origin'] = echoOrigin; h.Vary = 'Origin';
      h['Access-Control-Allow-Methods'] = 'GET, HEAD, POST, OPTIONS';
      h['Access-Control-Allow-Headers'] = 'Content-Type, X-Sidecar-Token, X-Antigravity-Token';
      h['Access-Control-Max-Age'] = '600';
    }
    return h;
  }

  _sendJson(res, code, payload, echoOrigin = '', headOnly = false) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    res.writeHead(code, this._buildBaseHeaders({ 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(body.length) }, echoOrigin));
    res.end(headOnly ? undefined : body);
  }

  _sendBuffer(res, code, mime, buf, echoOrigin = '', headOnly = false, extra = {}) {
    res.writeHead(code, this._buildBaseHeaders({ 'Content-Type': mime, 'Content-Length': String(buf.length), ...extra }, echoOrigin));
    res.end(headOnly ? undefined : buf);
  }

  _readPreloadBuffer() {
    for (const c of discoverHostPreloadCandidates(this._explicitPreloadPath)) {
      const buf = readSafeRegularBuffer(c, MAX_PRELOAD_BYTES);
      if (buf) return buf;
    }
    return Buffer.from(STUDIO_FALLBACK_PRELOAD_JS, 'utf8');
  }

  _readDirAssetBuffer(subDir, fileName, maxBytes) {
    const dir = path.join(this._rootDir, 'vendor', 'wallpaper', subDir);
    try {
      const st = fs.lstatSync(dir);
      if (st.isSymbolicLink() || !st.isDirectory()) return null;
      const realDir = fs.realpathSync(dir);
      return readSafeRegularBuffer(path.join(realDir, fileName), maxBytes, realDir);
    } catch { return null; }
  }

  async _readJsonBody(req) {
    return new Promise((resolve) => {
      const chunks = [];
      let total = 0, tooLarge = false, settled = false;
      const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
      req.on('data', (chunk) => {
        if (tooLarge || settled) return;
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
        total += buf.length;
        if (total > WALLPAPER_MAX_PAYLOAD_BYTES) { tooLarge = true; chunks.length = 0; return; }
        chunks.push(buf);
      });
      req.on('end', () => {
        if (tooLarge) return finish({ ok: false, status: 413, error: 'payload_too_large' });
        if (total === 0) return finish({ ok: true, data: {} });
        try {
          const p = JSON.parse(Buffer.concat(chunks, total).toString('utf8'));
          return p && typeof p === 'object' && !Array.isArray(p) ? finish({ ok: true, data: p }) : finish({ ok: false, status: 400, error: 'invalid_json_object' });
        } catch { return finish({ ok: false, status: 400, error: 'invalid_json' }); }
      });
      req.on('error', () => finish({ ok: false, status: 400, error: 'request_stream_error' }));
    });
  }

  async _handleRequest(req, res) {
    const deny403 = (error, orig = '', head = false, p = '') => { this._logForbidden(error, req, p); return this._sendJson(res, 403, { ok: false, error }, orig, head); };
    if (!this._verifyHostHeader(req)) return deny403('forbidden_host');
    const originCheck = this._verifyOriginHeader(req);
    if (!originCheck.ok) return deny403('forbidden_origin');
    const echoOrigin = originCheck.echoOrigin;
    const method = String(req.method || 'GET').toUpperCase();
    const isGetOrHead = method === 'GET' || method === 'HEAD', headOnly = method === 'HEAD';
    const json = (code, data, h = false) => this._sendJson(res, code, data, echoOrigin, h);
    const err405 = () => json(405, { ok: false, error: 'method_not_allowed' });

    let urlObj;
    try { urlObj = new URL(String(req.url || '/'), `http://${STUDIO_LOOPBACK_HOST}`); } catch { return json(400, { ok: false, error: 'bad_url' }); }
    const pathname = urlObj.pathname;
    if (!this._verifyFetchSiteHeader(req, echoOrigin, { pathname, method })) return deny403('forbidden_fetch_site', '', false, pathname);
    if (method === 'OPTIONS') { res.writeHead(204, this._buildBaseHeaders({ 'Content-Length': '0' }, echoOrigin)); res.end(); return; }

    if (pathname === '/preload.js') return isGetOrHead ? this._sendBuffer(res, 200, MIME_JS, this._readPreloadBuffer(), echoOrigin, headOnly) : err405();
    if (Object.prototype.hasOwnProperty.call(STATIC_ROUTE_TABLE, pathname)) {
      if (!isGetOrHead) return err405();
      const spec = STATIC_ROUTE_TABLE[pathname];
      const buf = this._readDirAssetBuffer('studio-ui', spec.file, MAX_STATIC_BYTES);
      return buf ? this._sendBuffer(res, 200, spec.mime, buf, echoOrigin, headOnly) : json(404, { ok: false, error: 'asset_not_found' }, headOnly);
    }
    if (Object.prototype.hasOwnProperty.call(MASTER_ROUTE_TABLE, pathname)) {
      if (!isGetOrHead) return err405();
      const spec = MASTER_ROUTE_TABLE[pathname];
      const buf = this._readDirAssetBuffer('masters', spec.file, spec.maxBytes);
      if (!buf) return json(404, { ok: false, error: 'master_asset_not_found' }, headOnly);
      return this._sendBuffer(res, 200, spec.contentType, buf, echoOrigin, headOnly, {
        'Cross-Origin-Resource-Policy': 'cross-origin', 'Access-Control-Allow-Origin': echoOrigin || '*', Vary: 'Origin', 'Cache-Control': 'public, max-age=3600',
      });
    }

    if (pathname === '/api/wallpaper' || pathname.startsWith('/api/wallpaper/')) {
      if (!this._verifyRequestToken(req, urlObj)) return deny403('forbidden_token', echoOrigin, headOnly, pathname);
      if (pathname === '/api/wallpaper/state') {
        if (!isGetOrHead) return err405();
        if (typeof this._executeWallpaperRpc !== 'function') return json(503, { ok: false, error: 'wallpaper_rpc_unavailable' }, headOnly);
        const stateRes = await this._executeWallpaperRpc('get-state', {}, { broadcastAll: false });
        return json(200, attachStudioMetaToResult(stateRes, this.getPort(), this._readThemeMeta()) || { ok: false, error: 'empty_response' }, headOnly);
      }
      if (pathname === '/api/wallpaper') {
        if (method !== 'POST') return err405();
        const bodyRes = await this._readJsonBody(req);
        if (!bodyRes.ok) return json(bodyRes.status, { ok: false, error: bodyRes.error });
        const body = bodyRes.data, action = typeof body.action === 'string' ? body.action.trim() : '';
        if (!isAllowedStudioAction(action)) return json(400, { ok: false, error: `Unknown wallpaper action: ${action || 'empty'}` });
        const actionPayload = body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
          ? body.payload : (body.input && typeof body.input === 'object' && !Array.isArray(body.input) ? body.input : {});
        if (this._checkAndRecordMutationSeq(action, body, actionPayload).stale) {
          const latestCfg = await this._attachLatestConfig();
          return json(200, attachStudioMetaToResult(latestCfg ? { ok: true, stale: true, config: latestCfg } : { ok: true, stale: true }, this.getPort(), this._readThemeMeta()));
        }
        if (typeof this._executeWallpaperRpc !== 'function') return json(503, { ok: false, error: 'wallpaper_rpc_unavailable' });
        const rpcRes = await this._executeWallpaperRpc(action, actionPayload, { broadcastAll: true });
        return json(200, attachStudioMetaToResult(rpcRes, this.getPort(), this._readThemeMeta()) || { ok: false, error: 'empty_response' });
      }

      const mediaMatch = MEDIA_ROUTE_RE.exec(pathname);
      if (mediaMatch) {
        if (!isGetOrHead) return err405();
        const svc = typeof this._ensureWallpaperService === 'function' ? await this._ensureWallpaperService() : null;
        if (!svc) return json(503, { ok: false, error: 'wallpaper_service_unavailable' }, headOnly);
        const hdr = { 'Cross-Origin-Resource-Policy': 'cross-origin', ...(echoOrigin ? { 'Access-Control-Allow-Origin': echoOrigin, Vary: 'Origin' } : {}) };
        const rawKind = mediaMatch[1] || mediaMatch[3];
        const kind = rawKind === 'local-thumb' ? 'recent' : rawKind;
        const mediaId = mediaMatch[2] || mediaMatch[4] || String(urlObj.searchParams.get('id') || '').trim();
        if (!mediaId || !/^[A-Za-z0-9_-]{1,64}$/.test(mediaId)) return json(400, { ok: false, error: 'invalid_media_id' }, headOnly);
        if (kind === 'steam-thumb' && typeof svc.serveSteamThumb === 'function') return svc.serveSteamThumb(req, res, mediaId, hdr);
        if (kind === 'steam-video' && typeof svc.serveSteamVideo === 'function') return svc.serveSteamVideo(req, res, mediaId, hdr);
        if (kind === 'recent' && typeof svc.serveRecentMedia === 'function') return svc.serveRecentMedia(req, res, mediaId, hdr);
        return json(404, { ok: false, error: 'media_handler_unavailable' }, headOnly);
      }

      const sceneMatch = SCENE_ROUTE_RE.exec(pathname);
      if (sceneMatch) {
        if (!isGetOrHead) return err405();
        const svc = typeof this._ensureWallpaperService === 'function' ? await this._ensureWallpaperService() : null;
        if (!svc) return json(503, { ok: false, error: 'wallpaper_service_unavailable' }, headOnly);
        const hdr = { 'Cross-Origin-Resource-Policy': 'cross-origin', ...(echoOrigin ? { 'Access-Control-Allow-Origin': echoOrigin, Vary: 'Origin' } : {}) };
        if (typeof svc.serveSceneAsset === 'function') return svc.serveSceneAsset(req, res, sceneMatch[1], sceneMatch[2], hdr);
        return json(404, { ok: false, error: 'scene_handler_unavailable' }, headOnly);
      }
    }
    return json(404, { ok: false, error: 'not_found' }, headOnly);
  }

  async start() {
    if (this.server?.listening) return { started: true, port: this.port };
    if (this._startingPromise) return this._startingPromise;
    const targetPort = this._resolveTargetPort();
    if (targetPort === null) return { started: false, port: 0, reason: 'no_sidecar_port' };

    this._startingPromise = (async () => {
      const srv = http.createServer((req, res) => {
        void this._handleRequest(req, res).catch(() => {
          if (!res.headersSent) this._sendJson(res, 500, { ok: false, error: 'internal_studio_error' });
          else { try { res.end(); } catch {} }
        });
      });
      srv.on('connection', (sock) => { this._sockets.add(sock); sock.on('close', () => this._sockets.delete(sock)); });
      const boundOk = await new Promise((resolve) => {
        const onError = (err) => { this._log(`[!] WallpaperStudioServer failed to bind ${STUDIO_LOOPBACK_HOST}:${targetPort}: ${err?.message || err}`); resolve(false); };
        srv.once('error', onError);
        srv.listen(targetPort, STUDIO_LOOPBACK_HOST, () => { srv.removeListener('error', onError); resolve(true); });
      });
      if (!boundOk) { try { srv.close(); } catch {} return { started: false, port: 0, reason: 'bind_failed' }; }
      const addr = srv.address();
      const actualPort = addr && typeof addr === 'object' && typeof addr.port === 'number' ? addr.port : targetPort;
      srv.unref?.(); this.server = srv; this.port = actualPort;
      this._log(`[✓] WallpaperStudioServer listening on http://${STUDIO_LOOPBACK_HOST}:${actualPort}`);
      return { started: true, port: actualPort };
    })();

    try { return await this._startingPromise; } finally { this._startingPromise = null; }
  }

  async stop() {
    if (this._startingPromise) await this._startingPromise.catch(() => null);
    const srv = this.server;
    this.server = null; this.port = 0; this._clientMutationSeqs.clear();
    for (const sock of this._sockets) { try { sock.destroy(); } catch {} }
    this._sockets.clear();
    if (!srv) return;
    await new Promise((resolve) => { try { srv.close(() => resolve()); } catch { resolve(); } });
  }
}
