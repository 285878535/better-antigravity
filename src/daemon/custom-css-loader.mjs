// Obsidian Prism custom.css daemon helper, RPC handlers & zero-AV OS file opener (L3 ESM)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { isAutomatedTestRuntime } from './pid-lock.mjs';
import { assertNotSymlinkSync, writeFileAtomicSync } from './fs-atomic.mjs';

const require = createRequire(import.meta.url);
const {
  CUSTOM_CSS_FILENAME,
  MAX_CUSTOM_CSS_BYTES,
  DEFAULT_CUSTOM_CSS_TEMPLATE,
  resolveCustomCssPath,
  sanitizeCustomCssContent,
  readCustomCssSafe,
  createDefaultCustomCssTemplate,
  readCustomCssMetadata,
} = require('../channels/builders-ch18-ch19.cjs');
const {
  isPathStrictlyInside,
  isRemoteUncOrDevicePath,
  isSafeAbsoluteLocalPath,
} = require('../utils/custom-css-io.cjs');

export {
  CUSTOM_CSS_FILENAME,
  MAX_CUSTOM_CSS_BYTES,
  DEFAULT_CUSTOM_CSS_TEMPLATE,
  resolveCustomCssPath,
  sanitizeCustomCssContent,
  readCustomCssSafe,
  createDefaultCustomCssTemplate,
  readCustomCssMetadata,
};

const ALLOWED_OPEN_STATUSES = new Set(['active', 'empty']);

/**
 * Zero-AV OS file opener (Windows explorer.exe, macOS open, Linux xdg-open).
 * Uses child_process.spawn with detached:true, stdio:'ignore', windowsHide:true, .unref(), 0 shell:true.
 * Only opens verified regular .css files on local paths; suppresses real GUI spawn during automated tests.
 */
export function openExternalFileSafe(
  verifiedFilePath,
  { platform = process.platform, spawnFn = spawn, allowInTest = false } = {}
) {
  if (typeof verifiedFilePath !== 'string') return false;
  const targetPath = verifiedFilePath.trim();
  if (!isSafeAbsoluteLocalPath(targetPath, platform)) return false;
  if (path.extname(targetPath).toLowerCase() !== '.css') return false;
  if (platform === 'win32' && targetPath.includes(',')) return false;

  let realPath = '';
  try {
    const st = fs.lstatSync(targetPath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > MAX_CUSTOM_CSS_BYTES) return false;
    realPath = fs.realpathSync(targetPath);
    if (!isSafeAbsoluteLocalPath(realPath, platform)) return false;
    if (path.extname(realPath).toLowerCase() !== '.css') return false;
    const realSt = fs.statSync(realPath);
    if (!realSt.isFile() || realSt.size > MAX_CUSTOM_CSS_BYTES) return false;
    if (platform === 'win32' && realPath.includes(',')) return false;
  } catch {
    return false;
  }

  if (spawnFn === spawn && !allowInTest && isAutomatedTestRuntime()) {
    return false;
  }

  try {
    const spawnOpts = { detached: true, stdio: 'ignore', windowsHide: true };
    let child;
    if (platform === 'win32') {
      const winPath = realPath.replace(/\//g, '\\');
      child = spawnFn('explorer.exe', [winPath], spawnOpts);
    } else if (platform === 'darwin') {
      child = spawnFn('open', ['--', realPath], spawnOpts);
    } else {
      child = spawnFn('xdg-open', [realPath], spawnOpts);
    }
    child?.on?.('error', () => {});
    child?.unref?.();
    return true;
  } catch {
    return false;
  }
}

export function resolvePluginRootFromRpc(rpc, deps = null) {
  if (typeof deps?.pluginRoot === 'string' && deps.pluginRoot.trim()) return deps.pluginRoot.trim();
  if (typeof deps?.rootDir === 'string' && deps.rootDir.trim()) return deps.rootDir.trim();
  const fromGetter = typeof rpc?.getRootDir === 'function' ? rpc.getRootDir() : '';
  if (typeof fromGetter === 'string' && fromGetter.trim()) return fromGetter.trim();
  if (typeof rpc?.rootDir === 'string' && rpc.rootDir.trim()) return rpc.rootDir.trim();
  const fromCh = rpc?.channelOrchestrator?._rootDir || rpc?.channelOrchestrator?.rootDir || '';
  if (typeof fromCh === 'string' && fromCh.trim()) return fromCh.trim();
  const cfgPath = rpc?.getCdp?.()?.CONFIG_PATH;
  if (typeof cfgPath === 'string' && cfgPath.trim()) return path.dirname(cfgPath);
  return '';
}

function verifyCustomCssForOpen(pluginRoot) {
  const info = readCustomCssSafe(pluginRoot);
  const status = info?.status || 'missing';
  const filePath = info?.filePath || '';
  const sizeBytes = Number(info?.rawBytes ?? info?.bytes ?? 0) || 0;
  const blockedImports = Number(info?.blockedImports) || 0;
  const blockedRemoteUrls = Number(info?.blockedRemoteUrls) || 0;
  const blockedDangerousExprs = Number(info?.blockedDangerousExprs) || 0;

  if (!ALLOWED_OPEN_STATUSES.has(status)) {
    return {
      allowed: false,
      status,
      blocked: status.startsWith('rejected-'),
      filePath,
      realPath: '',
      sizeBytes,
      blockedImports,
      blockedRemoteUrls,
      blockedDangerousExprs,
    };
  }

  try {
    const absRoot = path.resolve(pluginRoot);
    const rootStat = fs.lstatSync(absRoot);
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
      return {
        allowed: false,
        status: 'rejected-symlink',
        blocked: true,
        filePath,
        realPath: '',
        sizeBytes,
        blockedImports,
        blockedRemoteUrls,
        blockedDangerousExprs,
      };
    }
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink()) {
      return {
        allowed: false,
        status: 'rejected-symlink',
        blocked: true,
        filePath,
        realPath: '',
        sizeBytes: Number(st.size) || sizeBytes,
        blockedImports,
        blockedRemoteUrls,
        blockedDangerousExprs,
      };
    }
    if (!st.isFile()) {
      return {
        allowed: false,
        status: 'rejected-non-file',
        blocked: true,
        filePath,
        realPath: '',
        sizeBytes: Number(st.size) || sizeBytes,
        blockedImports,
        blockedRemoteUrls,
        blockedDangerousExprs,
      };
    }
    if (st.size > MAX_CUSTOM_CSS_BYTES) {
      return {
        allowed: false,
        status: 'rejected-too-large',
        blocked: true,
        filePath,
        realPath: '',
        sizeBytes: st.size,
        blockedImports,
        blockedRemoteUrls,
        blockedDangerousExprs,
      };
    }
    const realRoot = fs.realpathSync(absRoot);
    const realPath = fs.realpathSync(filePath);
    if (
      isRemoteUncOrDevicePath(realRoot) ||
      isRemoteUncOrDevicePath(realPath) ||
      !isPathStrictlyInside(realRoot, realPath) ||
      path.basename(realPath).toLowerCase() !== CUSTOM_CSS_FILENAME
    ) {
      return {
        allowed: false,
        status: 'rejected-symlink',
        blocked: true,
        filePath,
        realPath: '',
        sizeBytes,
        blockedImports,
        blockedRemoteUrls,
        blockedDangerousExprs,
      };
    }
    return {
      allowed: true,
      status,
      blocked: false,
      filePath,
      realPath,
      sizeBytes,
      blockedImports,
      blockedRemoteUrls,
      blockedDangerousExprs,
    };
  } catch {
    return {
      allowed: false,
      status: 'error',
      blocked: false,
      filePath,
      realPath: '',
      sizeBytes,
      blockedImports,
      blockedRemoteUrls,
      blockedDangerousExprs,
    };
  }
}

async function invokeExternalOpener(verifiedRealPath, rpc, deps = null) {
  const customOpener =
    typeof deps?.openExternalFile === 'function'
      ? deps.openExternalFile
      : typeof rpc?.openExternalFile === 'function'
      ? rpc.openExternalFile
      : null;
  if (customOpener) {
    try {
      const res = await customOpener(verifiedRealPath);
      if (res === false) return false;
      if (res && typeof res === 'object' && (res.ok === false || res.opened === false)) return false;
      return true;
    } catch {
      return false;
    }
  }
  return openExternalFileSafe(verifiedRealPath);
}

function resolveChannelRefreshFn(rpc) {
  const ch = rpc?.channelOrchestrator || null;
  if (!ch) return null;
  if (typeof ch.refreshCustomAssetsChannel === 'function') {
    return (opts) => ch.refreshCustomAssetsChannel(opts);
  }
  if (typeof ch.refreshCustomStyleChannel === 'function') {
    return (opts) => ch.refreshCustomStyleChannel(opts);
  }
  return null;
}

export async function handleCustomCssOpen(rpc, deps = null) {
  const pluginRoot = resolvePluginRootFromRpc(rpc, deps);
  const check = verifyCustomCssForOpen(pluginRoot);
  if (!check.allowed) {
    return {
      ok: false,
      status: check.status,
      opened: false,
      blocked: check.blocked,
      filePath: check.filePath,
      sizeBytes: check.sizeBytes,
      blockedImports: check.blockedImports,
      blockedRemoteUrls: check.blockedRemoteUrls,
      blockedDangerousExprs: check.blockedDangerousExprs,
    };
  }
  const opened = await invokeExternalOpener(check.realPath, rpc, deps);
  return {
    ok: opened,
    status: check.status,
    opened,
    blocked: false,
    filePath: check.filePath,
    sizeBytes: check.sizeBytes,
    blockedImports: check.blockedImports,
    blockedRemoteUrls: check.blockedRemoteUrls,
    blockedDangerousExprs: check.blockedDangerousExprs,
  };
}

export async function handleCustomCssCreateTemplate(rpc, deps = null) {
  const pluginRoot = resolvePluginRootFromRpc(rpc, deps);
  const refreshFn = resolveChannelRefreshFn(rpc);
  const res = createDefaultCustomCssTemplate(pluginRoot);
  const status = res?.status || 'error';

  if (!res || !res.ok) {
    if (refreshFn) {
      await refreshFn({ forceEval: true }).catch(() => null);
    }
    return {
      ok: false,
      created: false,
      opened: false,
      blocked: status.startsWith('rejected-'),
      status,
    };
  }

  if (refreshFn) {
    await refreshFn({ forceEval: true });
  }

  const check = verifyCustomCssForOpen(pluginRoot);
  if (!check.allowed) {
    return {
      ok: false,
      created: false,
      opened: false,
      blocked: check.blocked,
      status: check.status,
    };
  }

  const opened = await invokeExternalOpener(check.realPath, rpc, deps);
  return {
    ok: true,
    created: Boolean(res.created),
    exists: Boolean(res.exists),
    status: check.status,
    opened,
    blocked: false,
    filePath: check.filePath,
    sizeBytes: check.sizeBytes,
    blockedImports: check.blockedImports,
    blockedRemoteUrls: check.blockedRemoteUrls,
    blockedDangerousExprs: check.blockedDangerousExprs,
  };
}

export async function handleCustomCssStatus(rpc, deps = null) {
  const pluginRoot = resolvePluginRootFromRpc(rpc, deps);
  const meta = readCustomCssMetadata(pluginRoot);
  const status = meta.status || 'missing';
  return {
    ok: true,
    status,
    exists: status !== 'missing',
    blocked: status.startsWith('rejected-'),
    fileName: meta.fileName || CUSTOM_CSS_FILENAME,
    filePath: meta.filePath || '',
    bytes: meta.bytes || 0,
    sizeBytes: meta.rawBytes || meta.bytes || 0,
    rawBytes: meta.rawBytes || 0,
    maxBytes: meta.maxBytes || MAX_CUSTOM_CSS_BYTES,
    sha256: meta.sha256 || '',
    blockedImports: meta.blockedImports || 0,
    blockedRemoteUrls: meta.blockedRemoteUrls || 0,
    blockedDangerousExprs: meta.blockedDangerousExprs || 0,
  };
}

export const CUSTOM_CSS_PRESETS = Object.freeze({
  'warm-paper': [
    '/* Better Antigravity Preset: Warm Paper (inspired by agy-powertools) */',
    ':root, body {',
    '  --background: #FAF7F2 !important;',
    '  --foreground: #2A2520 !important;',
    '  --card: #FFFFFF !important;',
    '  --sidebar: #F2EDE4 !important;',
    '  --secondary: #EFE8DC !important;',
    '  --muted-foreground: #6E655A !important;',
    '  --border: #E2D9CB !important;',
    '  --primary: #D97757 !important;',
    '}',
    ':root.dark, body.dark, html[data-ag-cs-theme="dark"] {',
    '  --background: #24221E !important;',
    '  --foreground: #EFE9DF !important;',
    '  --card: #2C2924 !important;',
    '  --sidebar: #1B1916 !important;',
    '  --secondary: #302C26 !important;',
    '  --muted-foreground: #A69C8F !important;',
    '  --border: #3C372F !important;',
    '  --primary: #D98A63 !important;',
    '}',
    '',
  ].join('\n'),
  morandi: [
    '/* Better Antigravity Preset: Morandi Mineral (inspired by agy-powertools) */',
    ':root, body {',
    '  --background: #EFF3F1 !important;',
    '  --foreground: #222B2A !important;',
    '  --card: #F8FAF9 !important;',
    '  --sidebar: #E3E9E6 !important;',
    '  --secondary: #DFE7E3 !important;',
    '  --muted-foreground: #5C6B68 !important;',
    '  --border: #CFDAD5 !important;',
    '  --primary: #5A7D7C !important;',
    '}',
    ':root.dark, body.dark, html[data-ag-cs-theme="dark"] {',
    '  --background: #181D20 !important;',
    '  --foreground: #E3EAEB !important;',
    '  --card: #20262A !important;',
    '  --sidebar: #121619 !important;',
    '  --secondary: #22292E !important;',
    '  --muted-foreground: #8FA0A6 !important;',
    '  --border: #2F393F !important;',
    '  --primary: #7FA3A2 !important;',
    '}',
    '',
  ].join('\n'),
  clear: '/* Better Antigravity custom.css (cleared to default) */\n',
});

export async function handleCustomCssApplyPreset(rpc, presetId, deps = null) {
  const id = String(presetId || '').trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(CUSTOM_CSS_PRESETS, id)) {
    return { ok: false, code: 'invalid_css_preset', error: 'Unknown CSS theme preset' };
  }
  const pluginRoot = resolvePluginRootFromRpc(rpc, deps);
  const filePath = resolveCustomCssPath(pluginRoot);
  assertNotSymlinkSync(filePath, CUSTOM_CSS_FILENAME);
  writeFileAtomicSync(filePath, CUSTOM_CSS_PRESETS[id], { mode: 0o600 });
  const refreshFn = resolveChannelRefreshFn(rpc);
  if (refreshFn) {
    await refreshFn({ forceEval: true }).catch(() => null);
  }
  const meta = readCustomCssMetadata(pluginRoot);
  return {
    ok: true,
    presetId: id,
    filePath: meta.filePath || filePath,
    bytes: meta.bytes || 0,
    status: meta.status || 'ok',
  };
}

export async function handleCustomCssSettingAction(rpc, action, deps = null, payload = null) {
  if (action === 'custom-css-open') {
    return handleCustomCssOpen(rpc, deps);
  }
  if (action === 'custom-css-create-template') {
    return handleCustomCssCreateTemplate(rpc, deps);
  }
  if (action === 'custom-css-apply-preset') {
    return handleCustomCssApplyPreset(rpc, payload?.presetId, deps);
  }
  if (action === 'custom-css-status') {
    return handleCustomCssStatus(rpc, deps);
  }
  if (action === 'custom-css-reload') {
    const refreshFn = resolveChannelRefreshFn(rpc);
    if (refreshFn) {
      return refreshFn({ forceEval: true });
    }
    return { ok: false, reason: 'channel-orchestrator-unavailable' };
  }
  return null;
}
