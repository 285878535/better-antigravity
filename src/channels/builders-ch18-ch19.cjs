// Channel 18 (sidePanelVtabs) & Channel 19 (customAssets) on-demand builders + safe custom.css loader (L1 CJS)
'use strict';

const fs = require('fs');
const path = require('path');
const { getFileSig, computeHash, sha256Text, serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { reconcileConfigAliases, DEFAULT_CONFIG } = require('../config/schema.cjs');
const { resolveBundleCachePathOption, CHANNEL_CACHE_NAMES } = require('../compiler/cache-validate.cjs');
const { minifyCss, packCssJsExpr } = require('../compiler/css-pack.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');

const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..', '..');
const CUSTOM_CSS_FILENAME = 'custom.css';
const MAX_CUSTOM_CSS_BYTES = 256 * 1024;
const MEM_CACHE_MAX_ENTRIES = 16;

const SIDE_PANEL_VTABS_JS_FILES = Object.freeze([
  'vtabs-constants.js', 'vtabs-dom.js', 'vtabs-fiber.js',
  'vtabs-sash.js', 'vtabs-motion.js', 'vtabs-controller.js',
]);
const SIDE_PANEL_VTABS_CSS_FILES = Object.freeze(['vtabs-layout.css', 'vtabs-theme.css']);
const CUSTOM_ASSETS_FILES = Object.freeze([
  'vendor/custom-assets/custom-assets-i18n.js',
  'vendor/custom-assets/terminal-font-sync.js',
  'vendor/custom-assets/custom-assets-client.js',
]);

const SIDE_PANEL_VTABS_ATTRS = Object.freeze([
  'data-ag-vtabs-host', 'data-ag-vtabs-body', 'data-ag-vtabs-body-slot', 'data-ag-vtabs-strip',
  'data-ag-vtabs-strip-slot', 'data-ag-vtabs-strip-wrap', 'data-ag-vtabs-list', 'data-ag-vtabs-wrap',
  'data-ag-vtabs-actions', 'data-ag-vtabs-tab', 'data-ag-vtabs-close', 'data-ag-vtabs-label',
  'data-ag-vtabs-meta', 'data-ag-vtabs-icon', 'data-ag-vtabs-no-icon', 'data-ag-vtabs-title',
  'data-ag-vtabs-flat', 'data-ag-vtabs-collapsed', 'data-ag-vtabs-auto-collapsed', 'data-ag-vtabs-hole',
  'data-ag-vtabs-dragging', 'data-ag-vtabs-cat', 'data-ag-vtabs-tone', 'data-ag-vtabs-ord',
  'data-ag-vtabs-active', 'data-ag-vtabs-gliding', 'data-ag-vtabs-caustic', 'data-ag-vtabs-ready',
  'data-ag-vtabs-top-inset', 'data-ag-vtabs-owned',
]);

const SIDE_PANEL_VTABS_CLEANUP_BODY = `
  try { (window.__agPrismSidePanelVtabsPending || globalThis.__agPrismSidePanelVtabsPending)?.(); } catch {}
  try { (window.__agPrismSidePanelVtabs || globalThis.__agPrismSidePanelVtabs)?.destroy?.(); } catch {}
  try { document.getElementById?.('ag-prism-side-panel-vtabs-css')?.remove?.(); } catch {}
  try { document.querySelectorAll?.('.ag-cs-vtabs-head, .ag-cs-vtabs-toggle, .ag-cs-vtabs-sash, .ag-cs-vtabs-glide-bar, .ag-cs-vtabs-ord, [data-ag-vtabs-owned="1"]')?.forEach?.((n) => n.remove?.()); } catch {}
  try { document.querySelectorAll?.('[data-ag-vtabs-title="1"]')?.forEach?.((el) => { el.removeAttribute?.('title'); el.removeAttribute?.('data-ag-vtabs-title'); }); } catch {}
  try { document.querySelectorAll?.('[data-ag-vtabs-host], [data-ag-vtabs-strip]')?.forEach?.((el) => { el.style?.removeProperty?.('--ag-vtabs-w'); el.style?.removeProperty?.('--ag-vtabs-top-inset'); }); } catch {}
  try { document.documentElement?.style?.removeProperty?.('--ag-vtabs-w'); document.documentElement?.style?.removeProperty?.('--ag-vtabs-top-inset'); document.documentElement?.removeAttribute?.('data-ag-cs-side-panel-vertical-tabs'); } catch {}
  try { ${JSON.stringify(SIDE_PANEL_VTABS_ATTRS)}.forEach((a) => { document.querySelectorAll?.('[' + a + ']')?.forEach?.((el) => el.removeAttribute?.(a)); }); } catch {}
  try { document.querySelectorAll?.('*')?.forEach?.((el) => { const ns = el.getAttributeNames?.(); if (Array.isArray(ns)) { for (let i = 0; i < ns.length; i++) if (ns[i].startsWith('data-ag-vtabs-')) el.removeAttribute?.(ns[i]); } el.style?.removeProperty?.('--ag-vtabs-w'); el.style?.removeProperty?.('--ag-vtabs-top-inset'); }); } catch {}
  for (const k of ['__agPrismSidePanelVtabs', '__agPrismSidePanelVtabsCss', '__agPrismSidePanelVtabsPending']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }
`.trim();

const SIDE_PANEL_VTABS_REMOVE_EXPRESSION = `(() => {\n  ${SIDE_PANEL_VTABS_CLEANUP_BODY}\n  return { ok: true, status: 'off' };\n})()`;

const CUSTOM_ASSETS_CLEANUP_BODY = `
  try { (window.__agPrismCustomAssetsPending || globalThis.__agPrismCustomAssetsPending)?.(); } catch {}
  try { (window.__agPrismCustomAssets || globalThis.__agPrismCustomAssets)?.destroy?.(document); } catch {}
  try { (window.__agPrismTerminalFontSync || globalThis.__agPrismTerminalFontSync)?.dispose?.(document); } catch {}
  try { document.getElementById?.('ag-prism-ui-font-style')?.remove?.(); } catch {}
  try { document.getElementById?.('ag-prism-custom-css')?.remove?.(); } catch {}
  try { document.getElementById?.('ag-prism-user-custom-css')?.remove?.(); } catch {}
  try { document.documentElement?.removeAttribute?.('data-ag-cs-ui-font'); } catch {}
  try { document.documentElement?.removeAttribute?.('data-ag-cs-terminal-font'); } catch {}
  try { document.documentElement?.removeAttribute?.('data-ag-prism-custom-css'); } catch {}
  for (const k of ['__agPrismCustomAssets', '__agPrismCustomAssetsI18n', '__agPrismTerminalFontSync', '__agPrismCustomAssetsPending']) {
    try { delete window[k]; } catch {}
    try { delete globalThis[k]; } catch {}
  }
`.trim();

const CUSTOM_ASSETS_REMOVE_EXPRESSION = `(() => {\n  ${CUSTOM_ASSETS_CLEANUP_BODY}\n  return { ok: true, status: 'off' };\n})()`;

const DEFAULT_CUSTOM_CSS_TEMPLATE = [
  '/* Obsidian Prism - User Custom CSS (custom.css)',
  ' * Saved edits auto hot-reload (~120 ms, no restart). Preserved across upgrades.',
  ' * HARD CONSTRAINTS:',
  ' * 1. Local CSS only: <= 256 KB, no @import (stripped), no http(s):// remote URLs.',
  ' * 2. No large base64 data: URIs; no CSS parent-selector pseudo-class (300Hz safety).',
  ' * 3. Icon immunity: never override .codicon, [class*="codicon-"], or .octicon.',
  ' * 4. Keep [data-has-browser-hole="true"] transparent and avoid content-visibility:auto on code.',
  ' * STABLE CONTAINERS: [data-testid="planner-response-text"], [data-testid="agent-response"],',
  ' *   [data-testid="artifact-view"], [data-testid="sidebar-split"], [data-testid="agent-input-box"],',
  ' *   [data-testid="thinking-collapsible-trigger"], [data-testid="user-message-bubble"].',
  ' */',
  '',
  '/* Example 1: 3-tier font bridge (custom.css > Code > Chat > UI)',
  ':root {',
  '  --ag-prism-ui-font: "Inter", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;',
  '  --ag-prism-chat-font: "Charter", "Georgia", "Noto Serif SC", serif;',
  '  --ag-prism-code-font: "JetBrains Mono", "Cascadia Code", ui-monospace, monospace;',
  '}',
  '*/',
  '',
  '/* Example 2: Dark/Light theme tokens override',
  'html:root[data-ag-cs-style][data-ag-cs-style][data-ag-cs-theme="dark"],',
  'html:root[data-ag-cs-style][data-ag-cs-style][data-ag-cs-theme="dark"] > body {',
  '  --background: #0c0d10 !important; --content: #0c0d10 !important;',
  '  --sidebar: #090a0d !important; --card: #12141a !important;',
  '  --primary: #669df6 !important; --ag-cs-accent: #669df6 !important;',
  '}',
  '*/',
  '',
  '/* Example 3: Prose typography & blockquote polish',
  'html:root[data-ag-cs-style][data-ag-cs-style] :is([data-testid="planner-response-text"], [data-testid="agent-response"]) :is(p, li) {',
  '  line-height: 1.72;',
  '}',
  '*/',
  '',
].join('\n');

// CSS Syntax Level 3 comment/string/escape-aware sanitizer for local custom.css
const HEX_DIGIT_RE = /^[0-9a-fA-F]$/;
const CSS_IDENT_CHAR_RE = /^[A-Za-z0-9_-]$/;
const CSS_IDENT_START_RE = /^[A-Za-z_-]$/;
const BLOCKED_URL_SCHEME_RE = /^(?:https?:|\/\/|\\\\|javascript:|vbscript:|data:(?:text\/|application\/|image\/svg))/i;
const AT_IMPORT_STOP = new Set(['import']);
const DANGEROUS_IDENT_STOP = new Set(['url', 'expression', '-moz-binding', 'image', 'image-set']);

const isCssIdentChar = (ch) => Boolean(ch) && (ch.charCodeAt(0) >= 0x80 || CSS_IDENT_CHAR_RE.test(ch));
const isCssIdentStart = (ch) => Boolean(ch) && (ch.charCodeAt(0) >= 0x80 || CSS_IDENT_START_RE.test(ch));
const isCssWs = (ch) => ch === ' ' || ch === '\t' || ch === '\n';

function decodeCssEscape(src, pos) {
  const n = src.length;
  if (pos + 1 >= n || src[pos + 1] === '\n') return null;
  let j = pos + 1;
  if (HEX_DIGIT_RE.test(src[j])) {
    let hex = '';
    while (j < n && hex.length < 6 && HEX_DIGIT_RE.test(src[j])) hex += src[j++];
    let consumedWs = false;
    if (j < n && isCssWs(src[j])) { j += 1; consumedWs = true; }
    const cp = Number.parseInt(hex, 16);
    const ch = cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '\uFFFD' : String.fromCodePoint(cp);
    return { ch, next: j, consumedWs };
  }
  return { ch: src[j], next: j + 1, consumedWs: false };
}

function skipCssComment(src, start) {
  const end = src.indexOf('*/', start + 2);
  return end === -1 ? src.length : end + 2;
}

function skipCssString(src, start) {
  const q = src[start];
  const n = src.length;
  for (let i = start + 1; i < n; ) {
    const ch = src[i];
    if (ch === '\\') i += i + 1 < n ? 2 : 1;
    else if (ch === q) return i + 1;
    else if (ch === '\n') return i;
    else i += 1;
  }
  return n;
}

function skipCssWsAndComments(src, pos) {
  const n = src.length;
  let i = pos;
  while (i < n) {
    if (isCssWs(src[i])) i += 1;
    else if (src[i] === '/' && src[i + 1] === '*') i = skipCssComment(src, i);
    else break;
  }
  return i;
}

function readCssIdent(src, startPos, stopKeywords = null) {
  const n = src.length;
  let i = startPos;
  let ident = '';
  while (i < n) {
    const ch = src[i];
    if (ch === '\\') {
      const dec = decodeCssEscape(src, i);
      if (!dec) break;
      ident += dec.ch;
      i = dec.next;
      if (dec.consumedWs && stopKeywords && stopKeywords.has(ident.toLowerCase())) break;
    } else if (isCssIdentChar(ch)) {
      ident += ch;
      i += 1;
    } else {
      break;
    }
  }
  return { ident, next: i };
}

function consumeBalancedParens(src, openParenPos) {
  const n = src.length;
  let i = openParenPos + 1;
  let depth = 1;
  while (i < n && depth > 0) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '*') i = skipCssComment(src, i);
    else if (ch === '"' || ch === "'") i = skipCssString(src, i);
    else if (ch === '\\') { const dec = decodeCssEscape(src, i); i = dec ? dec.next : i + 1; }
    else { if (ch === '(') depth += 1; else if (ch === ')') depth -= 1; i += 1; }
  }
  return i;
}

function consumeCssStatement(src, start, stopOnOpenBrace) {
  const n = src.length;
  let i = start;
  let parenDepth = 0;
  while (i < n) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '*') i = skipCssComment(src, i);
    else if (ch === '"' || ch === "'") i = skipCssString(src, i);
    else if (ch === '\\') { const dec = decodeCssEscape(src, i); i = dec ? dec.next : i + 1; }
    else if (ch === '(') { parenDepth += 1; i += 1; }
    else if (ch === ')') { if (parenDepth > 0) parenDepth -= 1; i += 1; }
    else if (ch === ';' && parenDepth === 0) return i + 1;
    else if ((ch === '}' || (stopOnOpenBrace && ch === '{')) && parenDepth === 0) return i;
    else i += 1;
  }
  return n;
}

function extractDecodedCssUrlValue(src, openParenPos, endAfterClose) {
  const limit = endAfterClose > openParenPos + 1 && src[endAfterClose - 1] === ')' ? endAfterClose - 1 : endAfterClose;
  let i = skipCssWsAndComments(src, openParenPos + 1);
  if (i >= limit) return '';
  const quote = src[i] === '"' || src[i] === "'" ? src[i] : '';
  if (quote) i += 1;
  let decoded = '';
  while (i < limit) {
    const ch = src[i];
    if (ch === '\\') {
      if (quote && i + 1 < limit && src[i + 1] === '\n') { i += 2; continue; }
      const dec = decodeCssEscape(src, i);
      if (dec) { decoded += dec.ch; i = dec.next; } else { i += 1; }
    } else if (quote) {
      if (ch === quote || ch === '\n') break;
      decoded += ch; i += 1;
    } else if (ch === '/' && src[i + 1] === '*') {
      i = skipCssComment(src, i);
    } else if (isCssWs(ch)) {
      break;
    } else {
      decoded += ch; i += 1;
    }
  }
  return decoded;
}

function sanitizeCustomCssContent(rawCss) {
  if (typeof rawCss !== 'string') {
    return { css: '', blockedImports: 0, blockedRemoteUrls: 0, blockedDangerousExprs: 0 };
  }
  const src = rawCss.replace(/^\uFEFF/, '').replace(/\0/g, '\uFFFD').replace(/\r\n?|\f/g, '\n');
  const n = src.length;
  let out = '';
  let chunkStart = 0;
  let i = 0;
  let blockedImports = 0;
  let blockedRemoteUrls = 0;
  let blockedDangerousExprs = 0;

  while (i < n) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '*') {
      i = skipCssComment(src, i);
    } else if (ch === '"' || ch === "'") {
      i = skipCssString(src, i);
    } else if (ch === '@') {
      const { ident, next } = readCssIdent(src, i + 1, AT_IMPORT_STOP);
      if (ident.toLowerCase() === 'import') {
        out += src.slice(chunkStart, i) + '/* [obsidian-prism] blocked @import */';
        blockedImports += 1;
        i = consumeCssStatement(src, next, true);
        chunkStart = i;
      } else {
        i = next > i ? next : i + 1;
      }
    } else if (ch === '\\' || isCssIdentStart(ch)) {
      const { ident, next } = readCssIdent(src, i, DANGEROUS_IDENT_STOP);
      if (next <= i) { i += 1; continue; }
      const lower = ident.toLowerCase();
      if (lower === 'url') {
        const afterWs = src[next] === '(' ? next : skipCssWsAndComments(src, next);
        if (afterWs < n && src[afterWs] === '(') {
          const endPos = consumeBalancedParens(src, afterWs);
          const decodedUrl = extractDecodedCssUrlValue(src, afterWs, endPos);
          if (decodedUrl && BLOCKED_URL_SCHEME_RE.test(decodedUrl.replace(/[\x00-\x20\x7f]/g, ''))) {
            out += src.slice(chunkStart, i) + '/* [obsidian-prism] blocked remote url */';
            blockedRemoteUrls += 1;
            chunkStart = endPos;
          }
          i = endPos;
          continue;
        }
      } else if (lower === 'expression') {
        const afterWs = skipCssWsAndComments(src, next);
        if (afterWs < n && src[afterWs] === '(') {
          const endPos = consumeBalancedParens(src, afterWs);
          out += src.slice(chunkStart, i) + '/* [obsidian-prism] blocked expression */';
          blockedDangerousExprs += 1;
          i = endPos;
          chunkStart = i;
          continue;
        }
      } else if (lower === '-moz-binding') {
        const afterWs = skipCssWsAndComments(src, next);
        if (afterWs < n && src[afterWs] === ':') {
          const endPos = consumeCssStatement(src, afterWs + 1, false);
          out += src.slice(chunkStart, i) + '/* [obsidian-prism] blocked -moz-binding */';
          blockedDangerousExprs += 1;
          i = endPos;
          chunkStart = i;
          continue;
        }
      }
      i = next;
    } else {
      i += 1;
    }
  }

  if (blockedImports === 0 && blockedRemoteUrls === 0 && blockedDangerousExprs === 0) {
    return { css: src, blockedImports: 0, blockedRemoteUrls: 0, blockedDangerousExprs: 0 };
  }
  return { css: out + src.slice(chunkStart), blockedImports, blockedRemoteUrls, blockedDangerousExprs };
}

function isPathStrictlyInside(rootReal, targetReal) {
  const rel = path.relative(rootReal, targetReal);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function resolveCustomCssPath(rootDir) {
  return path.join(path.resolve(String(rootDir || '')), CUSTOM_CSS_FILENAME);
}

function makeEmptyCssSnap(filePath, overrides = null) {
  return {
    status: 'missing', css: '', bytes: 0, rawBytes: 0, maxBytes: MAX_CUSTOM_CSS_BYTES,
    sha256: '', blockedImports: 0, blockedRemoteUrls: 0, blockedDangerousExprs: 0, filePath,
    ...(overrides || {}),
  };
}

function readCustomCssSafe(rootDir) {
  if (typeof rootDir !== 'string' || !rootDir.trim()) return makeEmptyCssSnap('');
  const absRoot = path.resolve(rootDir);
  const filePath = path.join(absRoot, CUSTOM_CSS_FILENAME);
  let st;
  try { st = fs.lstatSync(filePath); }
  catch (err) { return makeEmptyCssSnap(filePath, err && (err.code === 'ENOENT' || err.code === 'ENOTDIR') ? null : { status: 'error' }); }

  if (st.isSymbolicLink()) return makeEmptyCssSnap(filePath, { status: 'rejected-symlink', rawBytes: Number(st.size) || 0 });
  if (!st.isFile()) return makeEmptyCssSnap(filePath, { status: 'rejected-non-file', rawBytes: Number(st.size) || 0 });

  let realRoot;
  let realFile;
  try { realRoot = fs.realpathSync(absRoot); realFile = fs.realpathSync(filePath); }
  catch { return makeEmptyCssSnap(filePath, { status: 'error' }); }

  if (!isPathStrictlyInside(realRoot, realFile) || path.basename(realFile).toLowerCase() !== CUSTOM_CSS_FILENAME) {
    return makeEmptyCssSnap(filePath, { status: 'rejected-symlink', rawBytes: Number(st.size) || 0 });
  }
  if (st.size > MAX_CUSTOM_CSS_BYTES) return makeEmptyCssSnap(filePath, { status: 'rejected-too-large', rawBytes: st.size });

  let raw;
  let rawBytes = 0;
  let fd = null;
  try {
    fd = fs.openSync(realFile, 'r');
    const fst = fs.fstatSync(fd);
    if (!fst.isFile()) return makeEmptyCssSnap(filePath, { status: 'rejected-non-file', rawBytes: Number(fst.size) || 0 });
    if (fst.size > MAX_CUSTOM_CSS_BYTES) return makeEmptyCssSnap(filePath, { status: 'rejected-too-large', rawBytes: fst.size });
    const capBuf = Buffer.allocUnsafe(MAX_CUSTOM_CSS_BYTES + 1);
    let totalRead = 0;
    while (totalRead < capBuf.length) {
      const nRead = fs.readSync(fd, capBuf, totalRead, capBuf.length - totalRead, totalRead);
      if (nRead <= 0) break;
      totalRead += nRead;
    }
    rawBytes = totalRead;
    if (totalRead > MAX_CUSTOM_CSS_BYTES) return makeEmptyCssSnap(filePath, { status: 'rejected-too-large', rawBytes: totalRead });
    raw = capBuf.subarray(0, totalRead).toString('utf8');
  } catch { return makeEmptyCssSnap(filePath, { status: 'error' }); }
  finally { if (fd !== null) { try { fs.closeSync(fd); } catch {} } }

  const { css, blockedImports, blockedRemoteUrls, blockedDangerousExprs } = sanitizeCustomCssContent(raw);
  const hasExecutableCss = css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '').trim().length > 0;
  return {
    status: hasExecutableCss ? 'active' : 'empty', css: hasExecutableCss ? css : '',
    bytes: hasExecutableCss ? Buffer.byteLength(css, 'utf8') : 0, rawBytes, maxBytes: MAX_CUSTOM_CSS_BYTES,
    sha256: sha256Text(css), blockedImports, blockedRemoteUrls, blockedDangerousExprs, filePath,
  };
}

function createDefaultCustomCssTemplate(rootDir) {
  if (typeof rootDir !== 'string' || !rootDir.trim()) return { ok: false, status: 'invalid-root', filePath: '' };
  const absRoot = path.resolve(rootDir);
  const filePath = path.join(absRoot, CUSTOM_CSS_FILENAME);
  try {
    const rootStat = fs.lstatSync(absRoot);
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) return { ok: false, status: 'invalid-root', filePath };
  } catch { return { ok: false, status: 'invalid-root', filePath }; }

  const classifyExisting = (st) => {
    if (st.isSymbolicLink()) return { ok: false, created: false, exists: true, status: 'rejected-symlink', filePath };
    if (!st.isFile()) return { ok: false, created: false, exists: true, status: 'rejected-non-file', filePath };
    return { ok: true, created: false, exists: true, status: 'exists', filePath };
  };
  try { return classifyExisting(fs.lstatSync(filePath)); }
  catch (err) { if (!err || err.code !== 'ENOENT') return { ok: false, status: 'error', filePath }; }

  try {
    fs.writeFileSync(filePath, DEFAULT_CUSTOM_CSS_TEMPLATE, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
    return { ok: true, created: true, exists: true, status: 'created', filePath };
  } catch (err) {
    if (err && err.code === 'EEXIST') {
      try { return classifyExisting(fs.lstatSync(filePath)); } catch { return { ok: true, created: false, exists: true, status: 'exists', filePath }; }
    }
    return { ok: false, status: 'write-failed', filePath };
  }
}

function readCustomCssMetadata(rootDir) {
  const snap = readCustomCssSafe(rootDir);
  return {
    status: snap.status || 'missing', bytes: snap.bytes || 0, rawBytes: snap.rawBytes || 0,
    maxBytes: snap.maxBytes || MAX_CUSTOM_CSS_BYTES, sha256: snap.sha256 || '',
    blockedImports: snap.blockedImports || 0, blockedRemoteUrls: snap.blockedRemoteUrls || 0,
    blockedDangerousExprs: snap.blockedDangerousExprs || 0, fileName: CUSTOM_CSS_FILENAME, filePath: snap.filePath || '',
  };
}

function setBoundedMap(map, key, value) {
  if (map.size >= MEM_CACHE_MAX_ENTRIES && !map.has(key)) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

const OPT_KEYS = ['cachePath', 'noDiskCache', 'noCache', 'deferCacheWrite', 'rootDir', 'customCssRootDir'];
const CH19_CFG_KEYS = ['customCss', 'uiFont', 'uiFontCustom', 'terminalFont', 'terminalFontCustom', 'chatFont', 'chatFontCustom', 'codeFont', 'codeFontCustom', 'language', 'lang'];

function unwrapArgs(config, opts, cfgKeys) {
  if (!opts && config && typeof config === 'object' && OPT_KEYS.some((k) => k in config) && !cfgKeys.some((k) => k in config)) {
    return { resolvedCfg: null, resolvedOpts: config };
  }
  return { resolvedCfg: config, resolvedOpts: opts };
}

function createCh18Ch19ChannelBuilders({
  rootDir = DEFAULT_ROOT_DIR,
  readConfig = () => ({ ...DEFAULT_CONFIG }),
  bundleCache = null,
} = {}) {
  const resolvedRootDir = path.resolve(String(rootDir || DEFAULT_ROOT_DIR));
  const vtabsMemCache = new Map();
  const customAssetsMemCache = new Map();

  function resolveCfg(config) {
    if (config && typeof config === 'object') return reconcileConfigAliases(config);
    return typeof readConfig === 'function' ? reconcileConfigAliases(readConfig()) : { ...DEFAULT_CONFIG };
  }

  function resolveEffectiveRoot(opts) {
    return opts && typeof opts.rootDir === 'string' && opts.rootDir.trim() ? path.resolve(opts.rootDir) : resolvedRootDir;
  }

  function resolveCompiledWithCache({ channelName, effectiveRoot, sig, fileEntries, extraTag, opts, memMap, compileFn }) {
    const noCache = Boolean(opts && opts.noCache);
    const canUseBundleCache = !noCache && Boolean(channelName) && CHANNEL_CACHE_NAMES.includes(channelName)
      && Boolean(bundleCache && typeof bundleCache.resolveChannelAssetsWithDiskCache === 'function')
      && effectiveRoot === resolvedRootDir;

    if (canUseBundleCache) {
      const cachePath = resolveBundleCachePathOption(opts);
      const curMem = typeof bundleCache.getChannelMemCache === 'function' ? bundleCache.getChannelMemCache(channelName) : null;
      if (!cachePath && curMem && curMem.sig === sig && curMem.codeHash) return curMem;
      return bundleCache.resolveChannelAssetsWithDiskCache({
        channelName, sig, fileEntries, extraTag, opts, compileFn,
        toCacheEntry: (assets, sourceHash) => ({
          sourceHash, codeHash: assets.codeHash, minRuntime: assets.minRuntime,
          payloadSha256: sha256Text(`${assets.codeHash}\0${assets.minRuntime}`), updatedAt: Date.now(),
        }),
        fromCacheEntry: (entry) => ({ minRuntime: entry.minRuntime, codeHash: entry.codeHash }),
      });
    }

    const memKey = `${effectiveRoot}\0${sig}`;
    if (!noCache && memMap.has(memKey)) return memMap.get(memKey);
    const compiled = compileFn();
    const result = { sig, minRuntime: compiled.minRuntime, codeHash: compiled.codeHash };
    if (!noCache && result.codeHash) setBoundedMap(memMap, memKey, result);
    return result;
  }

  function shouldEnableSidePanelVtabs(config = null) {
    const cfg = resolveCfg(config);
    return cfg?.sidePanelVerticalTabs === 'on' || cfg?.sidePanelVerticalTabs === true;
  }

  function shouldEnableCustomAssets(config = null) {
    const cfg = resolveCfg(config);
    if (cfg?.customCss === 'on' || cfg?.customCss === true) return true;
    if (typeof cfg?.uiFont === 'string' && cfg.uiFont.trim() !== '' && cfg.uiFont.trim() !== 'default') return true;
    if (typeof cfg?.terminalFont === 'string' && cfg.terminalFont.trim() !== '' && cfg.terminalFont.trim() !== 'default') return true;
    return false;
  }

  function readCompiledSidePanelVtabsAssets(opts = null) {
    const effectiveRoot = resolveEffectiveRoot(opts);
    const baseDir = path.join(effectiveRoot, 'vendor', 'side-panel-vtabs');
    const jsEntries = SIDE_PANEL_VTABS_JS_FILES.map((name) => ({ name, rel: `vendor/side-panel-vtabs/${name}`, fullPath: path.join(baseDir, name) }));
    const cssEntries = SIDE_PANEL_VTABS_CSS_FILES.map((name) => ({ name, rel: `vendor/side-panel-vtabs/${name}`, fullPath: path.join(baseDir, name) }));
    const allEntries = [...jsEntries, ...cssEntries];
    if (allEntries.some((item) => !fs.existsSync(item.fullPath))) return { sig: '', minRuntime: '', codeHash: '' };

    return resolveCompiledWithCache({
      channelName: 'sidePanelVtabs',
      effectiveRoot,
      sig: allEntries.map((item) => `${item.name}:${getFileSig(item.fullPath)}`).join('|'),
      fileEntries: allEntries.map(({ rel, fullPath }) => ({ rel, fullPath })),
      extraTag: allEntries.map((item) => item.name).join(','),
      opts,
      memMap: vtabsMemCache,
      compileFn: () => {
        const jsParts = [];
        for (const item of jsEntries) {
          const minPart = minifySingleSource(fs.readFileSync(item.fullPath, 'utf8'), { allowMemberProps: false });
          if (minPart) jsParts.push(minPart);
        }
        const minCss = minifyCss(cssEntries.map((item) => fs.readFileSync(item.fullPath, 'utf8')).join('\n'));
        if (jsParts.length !== jsEntries.length || !minCss) return { minRuntime: '', codeHash: '' };
        const cssAssign = `globalThis.__agPrismSidePanelVtabsCss=window.__agPrismSidePanelVtabsCss=${packCssJsExpr(minCss, { flatten: false })};`;
        const bootTail = 'if(!(globalThis.__agPrismSidePanelVtabs||window.__agPrismSidePanelVtabs)&&typeof __vtabsNs.createSidePanelVerticalTabsController==="function"){const _c=__vtabsNs.createSidePanelVerticalTabsController({win:window,doc:document});window.__agPrismSidePanelVtabs=_c;globalThis.__agPrismSidePanelVtabs=_c;}';
        const minRuntime = `(()=>{const __vtabsNs={};const __vtabsInit=(fn)=>{if(typeof fn==="function")fn(__vtabsNs);};${cssAssign}${jsParts.join(';\n')};${bootTail}})()`;
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
    });
  }

  function buildSidePanelVtabsChannel(config = null, opts = null) {
    const { resolvedCfg, resolvedOpts } = unwrapArgs(config, opts, ['sidePanelVerticalTabs']);
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnableSidePanelVtabs(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledSidePanelVtabsAssets(resolvedOpts);
    if (!minRuntime || !codeHash) return '';
    const hashJson = serializeJsonForEval(codeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}
    let liveCfg = null;
    try {
      const cur = (window.__agPrism || window.__agClaudeStyle)?.getState?.()?.cfg;
      if (cur && typeof cur === 'object') liveCfg = cur;
      const htmlOff = document.documentElement?.getAttribute?.('data-ag-cs-side-panel-vertical-tabs') === 'off';
      const hasLiveKey = Boolean(liveCfg && liveCfg.sidePanelVerticalTabs !== undefined);
      const liveOff = hasLiveKey ? (liveCfg.sidePanelVerticalTabs !== 'on' && liveCfg.sidePanelVerticalTabs !== true) : htmlOff;
      if (liveOff) {
        ${SIDE_PANEL_VTABS_CLEANUP_BODY}
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
    } catch {}
    const syncCfg = liveCfg && liveCfg.sidePanelVerticalTabs !== undefined ? liveCfg : Object.assign({}, liveCfg, { sidePanelVerticalTabs: 'on' });
    const targetHash = ${hashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const existing = globalThis.__agPrismSidePanelVtabs || window.__agPrismSidePanelVtabs;
      if (existing && existing.__prismCodeHash === targetHash && !existing.getState?.()?.destroyed && existing.getStatus?.()?.status !== 'destroyed') {
        const reuseRes = existing.sync?.(syncCfg);
        if (reuseRes && reuseRes.ok === false) {
          return { ok: false, status: 'error', channel: 'sidePanelVtabs', reused: true, error: String(reuseRes.error || 'sync-failed') };
        }
        return { ok: true, reused: true, codeHash: targetHash };
      }
      try { existing?.destroy?.(); } catch {}
      ${minRuntime};
      const mod = globalThis.__agPrismSidePanelVtabs || window.__agPrismSidePanelVtabs;
      if (!mod || typeof mod !== 'object') {
        return { ok: false, status: 'error', channel: 'sidePanelVtabs', error: 'vtabs-runtime-init-failed' };
      }
      mod.__prismCodeHash = targetHash;
      window.__agPrismSidePanelVtabs = mod;
      globalThis.__agPrismSidePanelVtabs = mod;
      const syncRes = mod.sync?.(syncCfg);
      if (syncRes && syncRes.ok === false) {
        return { ok: false, status: 'error', channel: 'sidePanelVtabs', error: String(syncRes.error || 'sync-failed') };
      }
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };
    if (needDomMarkerOnReady && typeof document.addEventListener === 'function') {
      let dead = 0;
      const cancelPending = () => {
        dead = 1;
        try { document.removeEventListener('DOMContentLoaded', onReady); } catch {}
        try { if (window.__agPrismSidePanelVtabsPending === cancelPending) delete window.__agPrismSidePanelVtabsPending; } catch {}
        try { if (globalThis.__agPrismSidePanelVtabsPending === cancelPending) delete globalThis.__agPrismSidePanelVtabsPending; } catch {}
      };
      const onReady = () => { if (dead) return; cancelPending(); try { mountOrReuse(); } catch {} };
      try { (window.__agPrismSidePanelVtabsPending || globalThis.__agPrismSidePanelVtabsPending)?.(); } catch {}
      try { window.__agPrismSidePanelVtabsPending = cancelPending; globalThis.__agPrismSidePanelVtabsPending = cancelPending; } catch {}
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    const msg = String((err && err.message) || err).slice(0, 300);
    return { ok: false, status: 'error', channel: 'sidePanelVtabs', message: msg, error: msg, stack: String((err && err.stack) || '').slice(0, 600) };
  }
})()`;
  }

  function readCompiledCustomAssets(opts = null) {
    const effectiveRoot = resolveEffectiveRoot(opts);
    const fileEntries = CUSTOM_ASSETS_FILES.map((rel) => ({ rel, fullPath: path.join(effectiveRoot, ...rel.split('/')) }));
    if (fileEntries.some((item) => !fs.existsSync(item.fullPath))) return { sig: '', minRuntime: '', codeHash: '' };

    const channelName = CHANNEL_CACHE_NAMES.includes('customAssets')
      ? 'customAssets'
      : CHANNEL_CACHE_NAMES.includes('customCssAndFonts') ? 'customCssAndFonts' : '';

    return resolveCompiledWithCache({
      channelName,
      effectiveRoot,
      sig: fileEntries.map((item) => `${item.rel}:${getFileSig(item.fullPath)}`).join('|'),
      fileEntries,
      extraTag: '',
      opts,
      memMap: customAssetsMemCache,
      compileFn: () => {
        const parts = [];
        for (const item of fileEntries) {
          const minPart = minifySingleSource(fs.readFileSync(item.fullPath, 'utf8'), { allowMemberProps: false });
          if (minPart) parts.push(minPart);
        }
        if (parts.length !== fileEntries.length) return { minRuntime: '', codeHash: '' };
        const minRuntime = parts.join(';\n');
        return { minRuntime, codeHash: computeHash(minRuntime) };
      },
    });
  }

  function buildCustomAssetsChannel(config = null, opts = null) {
    const { resolvedCfg, resolvedOpts } = unwrapArgs(config, opts, CH19_CFG_KEYS);
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnableCustomAssets(cfg)) return '';
    const { minRuntime, codeHash: runtimeCodeHash } = readCompiledCustomAssets(resolvedOpts);
    if (!minRuntime || !runtimeCodeHash) return '';

    const cssEnabled = cfg.customCss === 'on' || cfg.customCss === true;
    const effectiveRoot = resolveEffectiveRoot(resolvedOpts);
    const cssRoot = resolvedOpts && typeof resolvedOpts.customCssRootDir === 'string' && resolvedOpts.customCssRootDir.trim()
      ? path.resolve(resolvedOpts.customCssRootDir) : effectiveRoot;

    const cssSnap = cssEnabled ? readCustomCssSafe(cssRoot) : null;
    const customCssPayload = cssSnap
      ? {
          status: cssSnap.status || 'missing', css: cssSnap.status === 'active' ? cssSnap.css : '',
          bytes: cssSnap.bytes || 0, rawBytes: cssSnap.rawBytes || 0, maxBytes: cssSnap.maxBytes || MAX_CUSTOM_CSS_BYTES,
          sha256: cssSnap.sha256 || '', blockedImports: cssSnap.blockedImports || 0,
          blockedRemoteUrls: cssSnap.blockedRemoteUrls || 0, blockedDangerousExprs: cssSnap.blockedDangerousExprs || 0,
          fileName: CUSTOM_CSS_FILENAME,
        }
      : {
          status: 'off', css: '', bytes: 0, rawBytes: 0, maxBytes: MAX_CUSTOM_CSS_BYTES,
          sha256: '', blockedImports: 0, blockedRemoteUrls: 0, blockedDangerousExprs: 0, fileName: CUSTOM_CSS_FILENAME,
        };

    const targetHash = computeHash([
      runtimeCodeHash, cssEnabled ? '1' : '0', customCssPayload.status, customCssPayload.sha256,
      customCssPayload.blockedImports, customCssPayload.blockedRemoteUrls, customCssPayload.blockedDangerousExprs,
      cfg.uiFont || 'default', cfg.uiFontCustom || '', cfg.terminalFont || 'default', cfg.terminalFontCustom || '',
      cfg.chatFont || 'default', cfg.chatFontCustom || '', cfg.codeFont || 'default', cfg.codeFontCustom || '',
      cfg.language || cfg.lang || 'auto',
    ].join('\0'));

    const bootCfgJson = serializeJsonForEval(cfg);
    const payloadJson = serializeJsonForEval(customCssPayload);
    const hashJson = serializeJsonForEval(targetHash);
    const runtimeHashJson = serializeJsonForEval(runtimeCodeHash);

    return `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}
    const cleanupCustomAssets = () => {\n      ${CUSTOM_ASSETS_CLEANUP_BODY}\n    };
    const isCustomAssetsOn = (c) => Boolean(c && typeof c === 'object' && (
      c.customCss === 'on' || c.customCss === true ||
      (typeof c.uiFont === 'string' && c.uiFont.trim() !== '' && c.uiFont.trim() !== 'default') ||
      (typeof c.terminalFont === 'string' && c.terminalFont.trim() !== '' && c.terminalFont.trim() !== 'default')
    ));
    const getLiveCfg = () => {
      try { const st = (window.__agPrism || window.__agClaudeStyle)?.getState?.(); return st && st.cfg && typeof st.cfg === 'object' ? st.cfg : null; } catch { return null; }
    };
    const bootCfg = ${bootCfgJson}, customCssPayload = ${payloadJson}, targetHash = ${hashJson}, runtimeHash = ${runtimeHashJson};
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const liveCfg = getLiveCfg();
      const effectiveCfg = Object.assign({}, bootCfg);
      if (liveCfg) { for (const k of Object.keys(liveCfg)) if (liveCfg[k] !== undefined) effectiveCfg[k] = liveCfg[k]; }
      if (liveCfg && !isCustomAssetsOn(effectiveCfg)) {
        cleanupCustomAssets();
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
      const existing = window.__agPrismCustomAssets || globalThis.__agPrismCustomAssets;
      if (existing && (existing.__prismCodeHash === targetHash || existing.__prismRuntimeHash === runtimeHash) && !existing.getState?.()?.destroyed && existing.getStatus?.()?.status !== 'destroyed') {
        const syncRes = existing.sync?.(effectiveCfg, customCssPayload, document);
        if (syncRes && syncRes.ok === false) return { ok: false, status: 'sync-failed', channel: 'customAssets' };
        existing.__prismCodeHash = targetHash;
        return { ok: true, reused: true, codeHash: targetHash };
      }
      cleanupCustomAssets();
      ;${minRuntime};
      const mounted = window.__agPrismCustomAssets || globalThis.__agPrismCustomAssets;
      if (!mounted || typeof mounted !== 'object') return { ok: false, status: 'mount-failed', channel: 'customAssets' };
      const syncRes = mounted.sync?.(effectiveCfg, customCssPayload, document);
      if (syncRes && syncRes.ok === false) return { ok: false, status: 'sync-failed', channel: 'customAssets' };
      mounted.__prismCodeHash = targetHash;
      mounted.__prismRuntimeHash = runtimeHash;
      try { window.__agPrismCustomAssets = mounted; } catch {}
      try { globalThis.__agPrismCustomAssets = mounted; } catch {}
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };
    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      let dead = 0;
      const cancelPending = () => {
        dead = 1;
        try { document.removeEventListener('DOMContentLoaded', onReady); } catch {}
        try { if (window.__agPrismCustomAssetsPending === cancelPending) delete window.__agPrismCustomAssetsPending; } catch {}
        try { if (globalThis.__agPrismCustomAssetsPending === cancelPending) delete globalThis.__agPrismCustomAssetsPending; } catch {}
      };
      const onReady = () => { if (dead) return; cancelPending(); try { mountOrReuse(); } catch {} };
      try { (window.__agPrismCustomAssetsPending || globalThis.__agPrismCustomAssetsPending)?.(); } catch {}
      try { window.__agPrismCustomAssetsPending = cancelPending; globalThis.__agPrismCustomAssetsPending = cancelPending; } catch {}
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    const msg = String((err && err.message) || err).slice(0, 300);
    return { ok: false, status: 'error', channel: 'customAssets', message: msg, error: msg, stack: String((err && err.stack) || '').slice(0, 600) };
  }
})()`;
  }

  return {
    SIDE_PANEL_VTABS_JS_FILES, SIDE_PANEL_VTABS_CSS_FILES, CUSTOM_ASSETS_FILES,
    SIDE_PANEL_VTABS_REMOVE_EXPRESSION, CUSTOM_ASSETS_REMOVE_EXPRESSION,
    shouldEnableSidePanelVtabs, buildSidePanelVtabsChannel,
    shouldEnableCustomAssets, buildCustomAssetsChannel,
    readCustomCssMetadata: (dir = resolvedRootDir) => readCustomCssMetadata(dir),
  };
}

const defaultBuilders = createCh18Ch19ChannelBuilders();

module.exports = {
  buildSidePanelVtabsChannel: defaultBuilders.buildSidePanelVtabsChannel,
  SIDE_PANEL_VTABS_REMOVE_EXPRESSION,
  buildCustomAssetsChannel: defaultBuilders.buildCustomAssetsChannel,
  CUSTOM_ASSETS_REMOVE_EXPRESSION,
  createCh18Ch19ChannelBuilders,
  SIDE_PANEL_VTABS_JS_FILES,
  SIDE_PANEL_VTABS_CSS_FILES,
  CUSTOM_ASSETS_FILES,
  shouldEnableSidePanelVtabs: defaultBuilders.shouldEnableSidePanelVtabs,
  shouldEnableCustomAssets: defaultBuilders.shouldEnableCustomAssets,
  CUSTOM_CSS_FILENAME,
  MAX_CUSTOM_CSS_BYTES,
  DEFAULT_CUSTOM_CSS_TEMPLATE,
  resolveCustomCssPath,
  sanitizeCustomCssContent,
  readCustomCssSafe,
  createDefaultCustomCssTemplate,
  readCustomCssMetadata,
};
