// Obsidian Prism Wallpaper Engine 原版定向控制桥、本机环境自动发现与离屏录制流水线（0 外部依赖）
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { assertNotSymlinkSync, writeFileAtomicSync } from './fs-atomic.mjs';
import { parseSteamLibraryFoldersForApp, splitRawPropertyBatches } from './wallpaper-we-vdf.mjs';
export { parseSteamLibraryFoldersForApp };

export const DEFAULT_WE_WINDOW_TITLE = 'ObsidianPrismScene';
export const FORBIDDEN_GLOBAL_WE_COMMANDS = new Set(['pause', 'play', 'stop', 'mute', 'unmute']);
export const WORKSHOP_ID_RE = /^\d{1,20}$/;

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const FORBIDDEN_OBJ_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const BLOCKED_PROP_KEY_RE = /[\x00-\x1f\x7f"']|RAW~\(|\)~END|<(?:img|a\b|script|style|iframe|br|div|span)|^imgsrc(?:file|https?)/i;
const WE_APP_ID = '431960';
const MAX_PROPS_BYTES = 256 * 1024;
const DEFAULT_EXEC_TIMEOUT_MS = 10000;
const DEFAULT_BATCH_RAW_LIMIT = 1000;
const DEFAULT_BATCH_DELAY_MS = 120;

const getDefaultBaseDir = (homeDir = os.homedir()) =>
  path.join(path.resolve(homeDir), '.gemini', 'antigravity', 'sidecar_data', 'obsidian-prism');
const resolveDlcDir = (opts = {}) => (typeof opts.dlcDir === 'string' && opts.dlcDir.trim()
  ? path.resolve(opts.dlcDir.trim())
  : path.join(typeof opts.baseDir === 'string' && opts.baseDir.trim() ? path.resolve(opts.baseDir.trim()) : getDefaultBaseDir(opts.homeDir || os.homedir()), 'dlc'));
const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clampInt = (val, min, max, fb) => (Number.isFinite(Number(val)) ? Math.max(min, Math.min(max, Math.round(Number(val)))) : fb);
const safeExists = (fn, p) => { try { return Boolean(p && fn(p)); } catch { return false; } };

function sanitizeJsonValue(val, depth = 0, isPropsRoot = false) {
  if (depth > 8) return null;
  if (val === null || typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.replace(/[\x00-\x1f\x7f]/g, '').replace(/RAW~\(|\)~END/g, '');
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (Array.isArray(val)) return val.map((item) => sanitizeJsonValue(item, depth + 1, false));
  if (isPlainObject(val)) {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_OBJ_KEYS.has(k) || BLOCKED_PROP_KEY_RE.test(k) || v === undefined) continue;
      if (isPropsRoot && k.length > 64) continue;
      out[k] = sanitizeJsonValue(v, depth + 1, false);
    }
    return out;
  }
  return undefined;
}

function sanitizePropertiesObject(props) {
  if (props === undefined || props === null) return {};
  if (!isPlainObject(props)) throw new TypeError('Scene properties must be a plain object');
  const clean = sanitizeJsonValue(props, 0, true);
  return isPlainObject(clean) ? clean : {};
}

function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  const keys = Object.keys(value).filter((k) => !FORBIDDEN_OBJ_KEYS.has(k) && value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(',')}}`;
}

export function computePropertiesHash(props) {
  const clean = props == null ? {} : sanitizePropertiesObject(props);
  return crypto.createHash('sha256').update(canonicalStringify(clean)).digest('hex').slice(0, 12);
}

export function assertValidWorkshopId(workshopId) {
  const id = String(workshopId ?? '').trim();
  if (!WORKSHOP_ID_RE.test(id)) throw new Error(`Invalid Steam Workshop ID: "${id}"`);
  return id;
}

export function sanitizeWindowTitle(windowTitle = DEFAULT_WE_WINDOW_TITLE) {
  const title = String(windowTitle ?? DEFAULT_WE_WINDOW_TITLE).trim();
  if (!title || title.length > 128 || CONTROL_CHAR_RE.test(title) || /["'`]/.test(title)) {
    throw new Error('Invalid Wallpaper Engine window title');
  }
  return title;
}

// 严格拦截全局桌面壁纸控制指令并要求定向窗口参数，杜绝串改用户桌面壁纸
export function assertSafeWeArgs(args) {
  if (!Array.isArray(args) || args.length === 0) throw new Error('Wallpaper Engine CLI args must be a non-empty array');
  let controlCmd = ''; let hasLocation = false; let hasPlayInWindow = false;
  for (let i = 0; i < args.length; i += 1) {
    const token = String(args[i] ?? '');
    if (CONTROL_CHAR_RE.test(token)) throw new Error('Wallpaper Engine CLI arg contains illegal control characters');
    const lower = token.trim().toLowerCase();
    if (FORBIDDEN_GLOBAL_WE_COMMANDS.has(lower)) throw new Error(`Forbidden global Wallpaper Engine command rejected: "${token}"`);
    if (lower === '-control') {
      const next = String(args[i + 1] ?? '').trim();
      if (!next || FORBIDDEN_GLOBAL_WE_COMMANDS.has(next.toLowerCase())) throw new Error(`Forbidden global Wallpaper Engine command rejected: "${next}"`);
      controlCmd = next.toLowerCase();
    } else if (lower === '-location') hasLocation = Boolean(String(args[i + 1] ?? '').trim());
    else if (lower === '-playinwindow') hasPlayInWindow = Boolean(String(args[i + 1] ?? '').trim());
  }
  if (!controlCmd) throw new Error('Wallpaper Engine CLI invocation must specify an explicit -control command');
  if (controlCmd === 'openwallpaper' && !hasPlayInWindow) throw new Error('openWallpaper must specify -playInWindow to avoid altering desktop wallpaper');
  if ((controlCmd === 'applyproperties' || controlCmd === 'closewallpaper') && !hasLocation) throw new Error(`${controlCmd} must specify -location to target only the isolated window`);
  return args;
}

export function buildOpenWallpaperArgs({
  projectJsonPath, windowTitle = DEFAULT_WE_WINDOW_TITLE, width = 1920, height = 1080, borderless = true, activate = false,
  x, y, edgePosition = false,
} = {}) {
  const filePath = typeof projectJsonPath === 'string' ? projectJsonPath.trim() : '';
  if (!filePath || CONTROL_CHAR_RE.test(filePath)) throw new Error('projectJsonPath must be a valid non-empty file path');
  const safeW = clampInt(width, 160, 7680, 1920), safeH = clampInt(height, 90, 4320, 1080);
  const args = [
    '-control', 'openWallpaper', '-file', filePath, '-playInWindow', sanitizeWindowTitle(windowTitle),
    '-width', String(safeW), '-height', String(safeH),
    '-borderless', borderless ? 'true' : 'false', '-activate', activate ? 'true' : 'false',
  ];
  const hasX = x !== undefined && x !== null && x !== '' && Number.isFinite(Number(x));
  const hasY = y !== undefined && y !== null && y !== '' && Number.isFinite(Number(y));
  if (hasX || hasY || edgePosition === true) {
    const px = hasX ? clampInt(x, -32768, 32768, 0) : (edgePosition === true ? safeW - 1 : 0);
    const py = hasY ? clampInt(y, -32768, 32768, 0) : (edgePosition === true ? safeH - 1 : 0);
    args.push('-x', String(px), '-y', String(py));
  }
  return assertSafeWeArgs(args);
}

export function buildApplyPropertiesArgs({ windowTitle = DEFAULT_WE_WINDOW_TITLE, properties = {} } = {}) {
  const cleanProps = sanitizePropertiesObject(properties);
  return assertSafeWeArgs(['-control', 'applyProperties', '-location', sanitizeWindowTitle(windowTitle), '-properties', `RAW~(${JSON.stringify(cleanProps)})~END`]);
}

export function buildCloseWallpaperArgs({ windowTitle = DEFAULT_WE_WINDOW_TITLE } = {}) {
  return assertSafeWeArgs(['-control', 'closeWallpaper', '-location', sanitizeWindowTitle(windowTitle)]);
}

function runExecFile(execFileImpl, file, args, options = {}) {
  return new Promise((resolve, reject) => {
    try {
      execFileImpl(
        file, args,
        { encoding: 'utf8', windowsHide: true, timeout: DEFAULT_EXEC_TIMEOUT_MS, maxBuffer: 2 * 1024 * 1024, ...options },
        (err, stdout, stderr) => {
          if (err) { err.stdout = stdout; err.stderr = stderr; reject(err); return; }
          resolve({ stdout: String(stdout ?? ''), stderr: String(stderr ?? '') });
        }
      );
    } catch (err) { reject(err); }
  });
}

export async function execWeCommand(weExe, args, opts = {}) {
  assertSafeWeArgs(args);
  const exePath = typeof weExe === 'string' ? weExe.trim() : '';
  if (!exePath || CONTROL_CHAR_RE.test(exePath)) throw new Error('Wallpaper Engine executable path is missing');
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const runBatch = (batchArgs) => {
    const hasRaw = batchArgs.some((a) => String(a).startsWith('RAW~(') && String(a).endsWith(')~END'));
    const verbatim = process.platform === 'win32' && hasRaw;
    const finalArgs = verbatim ? batchArgs.map((a) => (!String(a).startsWith('RAW~(') && /\s/.test(String(a)) ? `"${a}"` : a)) : batchArgs;
    return runExecFile(execFileImpl, exePath, finalArgs, { timeout: opts.timeoutMs || DEFAULT_EXEC_TIMEOUT_MS, windowsHide: true, ...(verbatim ? { windowsVerbatimArguments: true } : {}) });
  };
  const pIdx = args.findIndex((a) => String(a) === '-properties');
  const rawArg = pIdx >= 0 ? String(args[pIdx + 1] ?? '') : '';
  const batchLimit = clampInt(opts.batchRawLimit, 64, 1500, DEFAULT_BATCH_RAW_LIMIT);
  const batchDelayMs = clampInt(opts.batchDelayMs, 0, 2000, DEFAULT_BATCH_DELAY_MS);
  if (rawArg.startsWith('RAW~(') && rawArg.endsWith(')~END') && rawArg.length > batchLimit) {
    const batches = splitRawPropertyBatches(JSON.parse(rawArg.slice(5, -5)), batchLimit);
    if (batches.length === 0) return { stdout: '', stderr: '' };
    let last = { stdout: '', stderr: '' };
    for (let i = 0; i < batches.length; i += 1) {
      if (i > 0 && batchDelayMs > 0) await new Promise((r) => { const t = setTimeout(r, batchDelayMs); t.unref?.(); });
      const subArgs = args.slice(); subArgs[pIdx + 1] = `RAW~(${JSON.stringify(batches[i])})~END`;
      last = await runBatch(subArgs);
    }
    return last;
  }
  return runBatch(args);
}

function parseRegQueryValue(stdout, valueName) {
  if (typeof stdout !== 'string' || !stdout) return '';
  const target = String(valueName || '').toLowerCase();
  for (const line of stdout.split(/\r?\n/)) {
    const m = /^\s*([^\s]+)\s+REG_(?:SZ|EXPAND_SZ)\s+(.+?)\s*$/i.exec(line);
    if (m && m[1].toLowerCase() === target) return m[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return '';
}

function resolveWeExeCandidate(rawPath, existsFn) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim().replace(/^"(.*)"$/, '$1');
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  const cand = lower.endsWith('wallpaper64.exe')
    ? trimmed
    : (lower.endsWith('.exe') ? path.win32.join(path.win32.dirname(trimmed), 'wallpaper64.exe') : path.win32.join(trimmed, 'wallpaper64.exe'));
  return safeExists(existsFn, cand) ? cand : null;
}

function readWeVersion(weExe, readFileFn) {
  if (!weExe) return null;
  try {
    const parsed = JSON.parse(String(readFileFn(path.win32.join(path.win32.dirname(weExe), 'version.json'), 'utf8') || '').replace(/^\uFEFF/, '').trim());
    const v = isPlainObject(parsed) ? (parsed.version ?? parsed.productVersion ?? parsed.build ?? null) : null;
    return v != null && String(v).trim() ? String(v).trim() : null;
  } catch { return null; }
}

async function queryRegistryValue(execFileImpl, regKey, valueName) {
  try {
    const { stdout } = await runExecFile(execFileImpl, 'reg.exe', ['query', regKey, '/v', valueName], { timeout: 4000 });
    return parseRegQueryValue(stdout, valueName);
  } catch { return ''; }
}

async function detectRunningWeProcessPath(execFileImpl, existsFn) {
  try {
    // 仅使用 tasklist 与 HKCU 只读 reg query 定位已运行过的 wallpaper64.exe，遵守 AV 零脚本进程红线
    const { stdout: tlOut } = await runExecFile(
      execFileImpl,
      'tasklist.exe',
      ['/FO', 'CSV', '/FI', 'IMAGENAME eq wallpaper64.exe', '/NH'],
      { timeout: 3000 }
    ).catch(() => ({ stdout: '' }));
    const isRunning = /wallpaper64\.exe/i.test(String(tlOut || ''));
    if (!isRunning) return null;

    for (const regKey of [
      'HKCU\\Software\\Classes\\Local Settings\\Software\\Microsoft\\Windows\\Shell\\MuiCache',
      'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Compatibility Assistant\\Store',
    ]) {
      const { stdout } = await runExecFile(execFileImpl, 'reg.exe', ['query', regKey], { timeout: 4000 }).catch(() => ({ stdout: '' }));
      for (const line of String(stdout || '').split(/\r?\n/)) {
        const m = /([A-Za-z]:\\[^\r\n"]*?wallpaper64\.exe)/i.exec(line);
        if (m && m[1]) {
          const hit = resolveWeExeCandidate(m[1], existsFn);
          if (hit) return hit;
        }
      }
    }
    return null;
  } catch { return null; }
}

async function detectWeFromSteamLibraries(execFileImpl, existsFn, readFileFn, envObj) {
  const steamBases = []; const seenBase = new Set();
  const pushBase = (raw) => {
    const norm = String(raw || '').trim().replace(/\//g, '\\').replace(/\\+$/, '');
    if (!norm || CONTROL_CHAR_RE.test(norm) || seenBase.has(norm.toLowerCase())) return;
    seenBase.add(norm.toLowerCase()); steamBases.push(norm);
  };
  pushBase(await queryRegistryValue(execFileImpl, 'HKCU\\Software\\Valve\\Steam', 'SteamPath'));
  pushBase(path.win32.join(envObj['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam'));
  pushBase(path.win32.join(envObj.ProgramFiles || 'C:\\Program Files', 'Steam'));

  const prioritized = []; const fallback = []; const seenLib = new Set();
  const addLib = (arr, raw) => {
    const norm = String(raw || '').replace(/\//g, '\\').replace(/\\+$/, '');
    if (!norm || seenLib.has(norm.toLowerCase())) return;
    seenLib.add(norm.toLowerCase()); arr.push(norm);
  };
  for (const base of steamBases) {
    for (const rel of ['steamapps\\libraryfolders.vdf', 'config\\libraryfolders.vdf']) {
      const vdfPath = path.win32.join(base, rel);
      if (!safeExists(existsFn, vdfPath)) continue;
      try {
        const { matchedRoots, allRoots } = parseSteamLibraryFoldersForApp(String(readFileFn(vdfPath, 'utf8') || ''), WE_APP_ID);
        for (const r of matchedRoots) addLib(prioritized, r);
        for (const r of allRoots) addLib(fallback, r);
      } catch {}
    }
    addLib(fallback, base);
  }
  for (const libRoot of [...prioritized, ...fallback]) {
    const cand = path.win32.join(libRoot, 'steamapps', 'common', 'wallpaper_engine', 'wallpaper64.exe');
    if (safeExists(existsFn, cand)) return cand;
  }
  return null;
}

async function detectFfmpegExecutable(execFileImpl, existsFn, envObj, explicitPath) {
  if (typeof explicitPath === 'string' && safeExists(existsFn, explicitPath.trim())) return explicitPath.trim();
  try {
    const { stdout } = await runExecFile(execFileImpl, 'where.exe', ['ffmpeg'], { timeout: 4000 });
    for (const line of String(stdout || '').split(/\r?\n/)) {
      if (safeExists(existsFn, line.trim())) return line.trim();
    }
  } catch {}
  for (const dir of String(envObj.PATH || envObj.Path || '').split(';')) {
    const d = dir.trim().replace(/^"(.*)"$/, '$1');
    const cand = d ? path.win32.join(d, 'ffmpeg.exe') : '';
    if (safeExists(existsFn, cand)) return cand;
  }
  const candidates = [
    envObj.LOCALAPPDATA ? path.win32.join(envObj.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe') : '',
    envObj.USERPROFILE ? path.win32.join(envObj.USERPROFILE, 'scoop', 'shims', 'ffmpeg.exe') : '',
    'C:\\ffmpeg\\bin\\ffmpeg.exe', 'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe', 'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe',
  ];
  return candidates.find((c) => safeExists(existsFn, c)) || null;
}

async function probeFfmpegCapabilities(ffmpegExe, execFileImpl) {
  const encoders = { h264_nvenc: false, libx264: false, nvenc: false };
  const captureModes = { gdigrab: false, ddagrab: false };
  if (!ffmpegExe) return { encoders, preferredEncoder: null, captureModes };
  const probe = async (flag) => {
    try { const r = await runExecFile(execFileImpl, ffmpegExe, ['-hide_banner', flag], { timeout: 6000 }); return `${r.stdout}\n${r.stderr}`; }
    catch { return ''; }
  };
  const encText = await probe('-encoders');
  encoders.h264_nvenc = /\bh264_nvenc\b/.test(encText);
  encoders.nvenc = encoders.h264_nvenc;
  encoders.libx264 = /\blibx264\b/.test(encText);
  const devText = await probe('-devices');
  captureModes.gdigrab = /\bgdigrab\b/.test(devText);
  captureModes.ddagrab = /\bddagrab\b/.test(devText) || /\bddagrab\b/.test(await probe('-filters'));
  return { encoders, preferredEncoder: encoders.h264_nvenc ? 'h264_nvenc' : (encoders.libx264 ? 'libx264' : null), captureModes };
}

export async function detectWeEnvironment(opts = {}) {
  const platform = opts.platform ?? process.platform;
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const readFileFn = typeof opts.readFileSync === 'function' ? opts.readFileSync : fs.readFileSync;
  const envObj = opts.env && typeof opts.env === 'object' ? opts.env : process.env;
  const dlcDir = resolveDlcDir(opts);

  if (platform !== 'win32') {
    return {
      ok: true, supported: false, platform, engineMode: 'unsupported', reason: 'windows_only',
      weExe: null, weFound: false, weVersion: null, weSource: null, ffmpegExe: null, ffmpegFound: false,
      encoders: { h264_nvenc: false, libx264: false, nvenc: false }, preferredEncoder: null,
      captureModes: { gdigrab: false, ddagrab: false }, wgcAvailable: false, wgcBridgeExe: null,
      capabilityNote: 'Wallpaper Engine 原版场景桥仅支持 Windows 平台。', readyToRender: false,
    };
  }

  // 严格按四级优先级定位 wallpaper64.exe：HKCU -> 运行中进程 -> Steam libraryfolders.vdf -> HKLM Uninstall
  let weExe = resolveWeExeCandidate(await queryRegistryValue(execFileImpl, 'HKCU\\Software\\WallpaperEngine', 'installPath'), existsFn);
  let weSource = weExe ? 'hkcu_registry' : null;
  if (!weExe && (weExe = await detectRunningWeProcessPath(execFileImpl, existsFn))) weSource = 'running_process';
  if (!weExe && (weExe = await detectWeFromSteamLibraries(execFileImpl, existsFn, readFileFn, envObj))) weSource = 'steam_libraryfolders';
  if (!weExe) {
    for (const key of [
      'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App 431960',
      'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Steam App 431960',
    ]) {
      weExe = resolveWeExeCandidate(await queryRegistryValue(execFileImpl, key, 'InstallLocation'), existsFn);
      if (weExe) { weSource = 'hklm_uninstall'; break; }
    }
  }

  const weVersion = readWeVersion(weExe, readFileFn);
  const ffmpegExe = await detectFfmpegExecutable(execFileImpl, existsFn, envObj, opts.ffmpegExe);
  const { encoders, preferredEncoder, captureModes } = await probeFfmpegCapabilities(ffmpegExe, execFileImpl);
  const binWgcExe = path.join(dlcDir, 'wallpaper-scene-engine', 'bin', 'obsidian-prism-wgc-bridge.exe');
  const legacyWgcExe = path.join(dlcDir, 'wallpaper-scene-engine', 'wgc-bridge.exe');
  const wgcBridgeExe = safeExists(existsFn, binWgcExe) ? binWgcExe : (safeExists(existsFn, legacyWgcExe) ? legacyWgcExe : binWgcExe);
  const wgcAvailable = safeExists(existsFn, wgcBridgeExe);
  const engineMode = wgcAvailable ? 'live-wgc' : 'baked-loop';
  const capabilityNote = wgcAvailable
    ? '已检测到 Wave K2 实时 WGC 伴生桥（wgc-bridge.exe），支持原版场景实时流式桥接模式（live-wgc）。'
    : '当前未安装 WGC 伴生桥，使用 100% 原版定制高清循环模式（baked-loop），Wave K2 实时桥接即将就绪。';

  return {
    ok: true, supported: true, platform, weExe, weFound: Boolean(weExe), weVersion, weSource,
    ffmpegExe, ffmpegFound: Boolean(ffmpegExe), encoders, preferredEncoder, captureModes,
    wgcAvailable, wgcBridgeExe, engineMode, capabilityNote,
    readyToRender: Boolean(weExe && ffmpegExe && preferredEncoder && captureModes.gdigrab),
  };
}

function resolvePropsFilePath(workshopId, opts = {}) {
  const id = assertValidWorkshopId(workshopId);
  const baseDir = typeof opts.baseDir === 'string' && opts.baseDir.trim()
    ? path.resolve(opts.baseDir.trim()) : getDefaultBaseDir(opts.homeDir || os.homedir());
  const propsDir = path.join(baseDir, 'we-scene-props');
  return { id, propsDir, filePath: path.join(propsDir, `${id}.json`) };
}

export function loadSceneProperties(workshopId, opts = {}) {
  const { filePath } = resolvePropsFilePath(workshopId, opts);
  try {
    const st = assertNotSymlinkSync(filePath, 'scene properties file');
    if (!st || !st.isFile() || st.size > MAX_PROPS_BYTES) return {};
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').trim());
    if (!isPlainObject(parsed)) return {};
    const payload = isPlainObject(parsed.properties) && Object.keys(parsed).every((k) => ['workshopId', 'properties', 'updatedAt'].includes(k))
      ? parsed.properties : parsed;
    return sanitizePropertiesObject(payload);
  } catch { return {}; }
}

export function saveSceneProperties(workshopId, props, opts = {}) {
  const { id, propsDir, filePath } = resolvePropsFilePath(workshopId, opts);
  const clean = sanitizePropertiesObject(props);
  fs.mkdirSync(propsDir, { recursive: true, mode: 0o700 });
  assertNotSymlinkSync(propsDir, 'scene properties dir');
  writeFileAtomicSync(filePath, `${JSON.stringify(clean, null, 2)}\n`, { mode: 0o600 });
  return { ok: true, workshopId: id, path: filePath, properties: clean, hash: computePropertiesHash(clean) };
}

function readProjectDefaultProperties(projectJsonPath, readFileFn) {
  const defaults = {}; const schema = {};
  if (typeof projectJsonPath !== 'string' || !projectJsonPath.trim()) return { defaults, schema };
  try {
    const rawProps = JSON.parse(String(readFileFn(projectJsonPath.trim(), 'utf8') || '').replace(/^\uFEFF/, '').trim())?.general?.properties;
    if (!isPlainObject(rawProps)) return { defaults, schema };
    for (const [key, def] of Object.entries(rawProps)) {
      if (FORBIDDEN_OBJ_KEYS.has(key) || !isPlainObject(def)) continue;
      schema[key] = sanitizeJsonValue(def, 0);
      if (def.value !== undefined) defaults[key] = sanitizeJsonValue(def.value, 0);
    }
  } catch {}
  return { defaults, schema };
}

export function parseFfmpegProgressSeconds(stderrText) {
  if (typeof stderrText !== 'string' || !stderrText) return null;
  let lastSec = null;
  for (const m of stderrText.matchAll(/time=(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/g)) {
    const sec = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    if (Number.isFinite(sec) && sec >= 0) lastSec = sec;
  }
  return lastSec;
}

function buildFfmpegCaptureArgs({ windowTitle, fps, durationSec, encoder, outputPath }) {
  // 严格限定窗口级 gdigrab，严禁调用整屏 ddagrab 防止录制场景窗外隐私内容
  const inputArgs = ['-f', 'gdigrab', '-framerate', String(fps), '-draw_mouse', '0', '-i', `title=${windowTitle}`];
  const codecArgs = encoder === 'h264_nvenc'
    ? ['-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '20']
    : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20'];
  return ['-y', '-hide_banner', '-loglevel', 'info', ...inputArgs, '-t', String(durationSec), ...codecArgs, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outputPath];
}

function atomicRenameFileSync(tmpPath, finalPath) {
  assertNotSymlinkSync(path.dirname(finalPath), 'render cache dir');
  assertNotSymlinkSync(finalPath, 'render cache target');
  let lastErr = null;
  for (let i = 0; i < 3; i += 1) {
    try { fs.renameSync(tmpPath, finalPath); return; } catch (err) {
      lastErr = err;
      if (process.platform !== 'win32' || !['EBUSY', 'EPERM', 'EACCES', 'EEXIST'].includes(err?.code)) throw err;
    }
  }
  if (process.platform === 'win32' && ['EBUSY', 'EPERM', 'EACCES', 'EEXIST'].includes(lastErr?.code)) {
    assertNotSymlinkSync(finalPath, 'render cache target');
    fs.copyFileSync(tmpPath, finalPath);
    try { fs.unlinkSync(tmpPath); } catch {}
    return;
  }
  throw lastErr;
}

function removeSafeDirSync(dirPath, label) {
  try {
    if (assertNotSymlinkSync(dirPath, label)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
      return true;
    }
  } catch {}
  return false;
}

export function createWeBridgeService(opts = {}) {
  const baseDir = typeof opts.baseDir === 'string' && opts.baseDir.trim()
    ? path.resolve(opts.baseDir.trim()) : getDefaultBaseDir(opts.homeDir || os.homedir());
  const dlcDir = resolveDlcDir({ ...opts, baseDir });
  const defaultTitle = sanitizeWindowTitle(opts.windowTitle || DEFAULT_WE_WINDOW_TITLE);
  const warmupMs = clampInt(opts.warmupMs, 0, 15000, 800);
  const execFileImpl = typeof opts.execFileImpl === 'function' ? opts.execFileImpl : execFile;
  const spawnImpl = typeof opts.spawnImpl === 'function' ? opts.spawnImpl : spawn;
  const existsFn = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const readFileFn = typeof opts.readFileSync === 'function' ? opts.readFileSync : fs.readFileSync;
  const renderedCacheDir = path.join(dlcDir, 'wallpaper-scene-engine', 'rendered-cache');

  let cachedEnv = null; let jobSeq = 0; let latestJobId = null; let activeRender = null;
  const jobs = new Map(); const debounceBuckets = new Map();
  const MAX_JOBS_HISTORY = 32;

  function recordJob(job) {
    if (!job?.jobId) return;
    while (jobs.size >= MAX_JOBS_HISTORY) {
      let oldestKey = null;
      for (const key of jobs.keys()) {
        if (!activeRender || key !== activeRender.jobId) { oldestKey = key; break; }
      }
      if (!oldestKey) break;
      jobs.delete(oldestKey);
    }
    jobs.set(job.jobId, job);
    latestJobId = job.jobId;
  }

  async function detectEnvironment(forceRefresh = false) {
    if (!forceRefresh && cachedEnv) return cachedEnv;
    cachedEnv = typeof opts.detectEnvironmentImpl === 'function'
      ? await opts.detectEnvironmentImpl({ forceRefresh })
      : await detectWeEnvironment({
        platform: opts.platform, execFileImpl, existsSync: existsFn, readFileSync: readFileFn,
        env: opts.env, dlcDir, baseDir, ffmpegExe: opts.ffmpegExe,
      });
    return cachedEnv;
  }

  function getSceneProperties(workshopId, projectJsonPath) {
    const id = assertValidWorkshopId(workshopId);
    const saved = loadSceneProperties(id, { baseDir });
    const { defaults, schema } = readProjectDefaultProperties(projectJsonPath, readFileFn);
    const merged = { ...defaults, ...saved };
    return { ok: true, workshopId: id, defaults, saved, properties: merged, schema, hash: computePropertiesHash(merged) };
  }

  const saveProps = (workshopId, props) => saveSceneProperties(workshopId, props, { baseDir });

  function applyPropertiesDebounced(workshopId, props, { delayMs = 100, persist = false, windowTitle } = {}) {
    const id = workshopId != null && String(workshopId).trim() !== '' ? assertValidWorkshopId(workshopId) : 'default';
    const cleanProps = sanitizePropertiesObject(props);
    const targetTitle = sanitizeWindowTitle(windowTitle || defaultTitle);
    const waitMs = clampInt(delayMs, 0, 5000, 100);
    const bucketKey = `${id}::${targetTitle}`;
    let bucket = debounceBuckets.get(bucketKey);
    if (!bucket) { bucket = { timer: null, pendingProps: {}, mergedCount: 0, persist: false, waiters: [] }; debounceBuckets.set(bucketKey, bucket); }
    Object.assign(bucket.pendingProps, cleanProps);
    bucket.mergedCount += 1;
    if (persist) bucket.persist = true;
    if (bucket.timer) clearTimeout(bucket.timer);

    return new Promise((resolve) => {
      bucket.waiters.push(resolve);
      bucket.timer = setTimeout(async () => {
        debounceBuckets.delete(bucketKey);
        const snapshotProps = { ...bucket.pendingProps };
        const { mergedCount, persist: shouldPersist } = bucket;
        const waiters = bucket.waiters.slice();
        let result;
        try {
          if (shouldPersist && WORKSHOP_ID_RE.test(id)) {
            saveSceneProperties(id, { ...loadSceneProperties(id, { baseDir }), ...snapshotProps }, { baseDir });
          }
          const envInfo = await detectEnvironment(false);
          if (!envInfo?.supported || !envInfo?.weExe) {
            result = { ok: false, error: 'we_not_found', workshopId: id, properties: snapshotProps, mergedCount };
          } else {
            const args = buildApplyPropertiesArgs({ windowTitle: targetTitle, properties: snapshotProps });
            await execWeCommand(envInfo.weExe, args, { execFileImpl });
            result = { ok: true, workshopId: id, windowTitle: targetTitle, properties: snapshotProps, mergedCount, args };
          }
        } catch (err) {
          result = {
            ok: false, error: err?.message || String(err), code: err?.code ?? null,
            stderr: typeof err?.stderr === 'string' ? err.stderr.slice(-400) : '',
            workshopId: id, properties: snapshotProps, mergedCount,
          };
        }
        for (const fn of waiters) fn(result);
      }, waitMs);
    });
  }

  function runFfmpegAttempt({ ffmpegExe, ffArgs, durationSec, job, renderCtrl }) {
    return new Promise((resolve, reject) => {
      if (renderCtrl.cancelled) { reject(new Error('cancelled')); return; }
      let child;
      try { child = spawnImpl(ffmpegExe, ffArgs, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); }
      catch (err) { reject(err); return; }
      renderCtrl.child = child;
      let stderrTail = ''; let settled = false;
      const done = (err, val) => {
        if (settled) return;
        settled = true;
        if (renderCtrl.child === child) renderCtrl.child = null;
        if (err) reject(err); else resolve(val);
      };
      if (child.stderr && typeof child.stderr.on === 'function') {
        child.stderr.on('data', (chunk) => {
          const text = String(chunk || '');
          stderrTail = (stderrTail + text).slice(-2048);
          const sec = parseFfmpegProgressSeconds(text);
          if (sec !== null && durationSec > 0) job.progress = Math.min(99, Math.max(job.progress, Math.round((sec / durationSec) * 100)));
        });
      }
      if (typeof child.on === 'function') {
        child.on('error', (err) => done(err));
        child.on('close', (code, signal) => {
          if (renderCtrl.cancelled) { done(new Error('cancelled')); return; }
          if (code === 0) { done(null, { code, signal }); return; }
          const detail = stderrTail.trim().split(/\r?\n/).slice(-3).join(' | ');
          done(new Error(`ffmpeg exited with code ${code}${detail ? `: ${detail}` : ''}`));
        });
      } else done(new Error('Invalid ffmpeg child process object'));
    });
  }

  function sleepCancelable(ms, renderCtrl) {
    if (ms <= 0 || renderCtrl.cancelled) return Promise.resolve();
    return new Promise((resolve) => {
      renderCtrl.warmupResolve = resolve;
      renderCtrl.warmupTimer = setTimeout(() => { renderCtrl.warmupTimer = null; renderCtrl.warmupResolve = null; resolve(); }, ms);
    });
  }

  async function closeSceneWindow(windowTitle = defaultTitle, closeOpts = {}) {
    const targetTitle = sanitizeWindowTitle(windowTitle || defaultTitle);
    const envInfo = await detectEnvironment(false);
    if (!envInfo?.supported || !envInfo?.weExe) return { ok: true, closed: false, windowTitle: targetTitle, reason: 'we_not_found' };
    const args = buildCloseWallpaperArgs({ windowTitle: targetTitle });
    const timeoutMs = clampInt(closeOpts?.timeoutMs, 100, 10000, 2500);
    await execWeCommand(envInfo.weExe, args, { execFileImpl, timeoutMs });
    return { ok: true, closed: true, windowTitle: targetTitle, args };
  }

  async function startSceneRender({
    workshopId, projectJsonPath, properties = {}, width = 1920, height = 1080,
    fps = 60, durationSec = 15, force = false, windowTitle,
  } = {}) {
    const id = assertValidWorkshopId(workshopId);
    const cleanProps = sanitizePropertiesObject(properties);
    const propsHash = computePropertiesHash(cleanProps);
    const targetTitle = sanitizeWindowTitle(windowTitle || defaultTitle);
    const w = clampInt(width, 160, 7680, 1920); const h = clampInt(height, 90, 4320, 1080);
    const safeFps = clampInt(fps, 1, 120, 60); const safeDuration = clampInt(durationSec, 1, 300, 15);
    const safeCapture = 'gdigrab';
    const outputPath = path.join(renderedCacheDir, `${id}_${propsHash}.mp4`);

    // 命中有效本地缓存直接返回，零重复录制
    if (!force) {
      try {
        const st = assertNotSymlinkSync(outputPath, 'rendered cache mp4');
        if (st && st.isFile() && st.size > 0) {
          const jobId = `we-render-${++jobSeq}`; const now = Date.now();
          recordJob({
            jobId, workshopId: id, propsHash, status: 'completed', stage: 'cached', cached: true,
            progress: 100, outputPath, fileSize: st.size, encoder: null, captureMode: safeCapture,
            windowTitle: targetTitle, startedAt: now, finishedAt: now, error: null,
          });
          return { ok: true, jobId, cached: true, status: 'completed', progress: 100, outputPath, propsHash };
        }
      } catch {}
    }

    if (activeRender) return { ok: false, error: 'render_already_running', jobId: activeRender.jobId };
    const filePath = typeof projectJsonPath === 'string' ? projectJsonPath.trim() : '';
    if (!filePath || CONTROL_CHAR_RE.test(filePath)) return { ok: false, error: 'invalid_project_json_path' };

    // 首个 await 前原子占位互斥锁，防止并发 startSceneRender 竞态覆盖
    const jobId = `we-render-${++jobSeq}`;
    const renderCtrl = { jobId, windowTitle: targetTitle, cancelled: false, child: null, warmupTimer: null, warmupResolve: null, promise: null };
    activeRender = renderCtrl;

    let envInfo;
    try {
      envInfo = await detectEnvironment(false);
      if (renderCtrl.cancelled) return { ok: false, error: 'cancelled', jobId };
      if (!envInfo?.supported) return { ok: false, error: 'unsupported_platform', environment: envInfo };
      if (!envInfo.weExe) return { ok: false, error: 'we_not_found', environment: envInfo };
      if (!envInfo.ffmpegExe) return { ok: false, error: 'ffmpeg_not_found', environment: envInfo };
      fs.mkdirSync(renderedCacheDir, { recursive: true, mode: 0o700 });
      assertNotSymlinkSync(renderedCacheDir, 'render cache dir');
    } catch (err) {
      if (activeRender === renderCtrl) activeRender = null;
      throw err;
    } finally {
      if (!envInfo?.supported || !envInfo?.weExe || !envInfo?.ffmpegExe || renderCtrl.cancelled) {
        if (activeRender === renderCtrl) activeRender = null;
      }
    }

    const job = {
      jobId, workshopId: id, propsHash, status: 'running', stage: 'opening', cached: false,
      progress: 0, outputPath, fileSize: 0, encoder: null, captureMode: safeCapture,
      windowTitle: targetTitle, startedAt: Date.now(), finishedAt: null, error: null,
    };
    recordJob(job);

    const runPipeline = async () => {
      let tmpPath = '';
      try {
        // ① 独立无边框窗口打开场景
        await execWeCommand(envInfo.weExe, buildOpenWallpaperArgs({
          projectJsonPath: filePath, windowTitle: targetTitle, width: w, height: h, borderless: true, activate: false,
        }), { execFileImpl });
        if (renderCtrl.cancelled) throw new Error('cancelled');

        // ② 定向向独立窗口应用自定义属性
        job.stage = 'applying_properties';
        await execWeCommand(envInfo.weExe, buildApplyPropertiesArgs({ windowTitle: targetTitle, properties: cleanProps }), { execFileImpl });
        if (renderCtrl.cancelled) throw new Error('cancelled');

        // ③ 预热后启动 ffmpeg 录制（NVENC 优先，失败自动回退 libx264）
        job.stage = 'warming_up';
        await sleepCancelable(warmupMs, renderCtrl);
        if (renderCtrl.cancelled) throw new Error('cancelled');

        job.stage = 'recording';
        const encoderQueue = envInfo.encoders?.h264_nvenc ? ['h264_nvenc', 'libx264'] : ['libx264'];
        let recordedEncoder = null; let lastRecErr = null;

        for (const enc of encoderQueue) {
          if (renderCtrl.cancelled) throw new Error('cancelled');
          tmpPath = path.join(renderedCacheDir, `.${id}_${propsHash}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.part.mp4`);
          const ffArgs = buildFfmpegCaptureArgs({
            windowTitle: targetTitle, fps: safeFps, durationSec: safeDuration, encoder: enc, outputPath: tmpPath,
          });
          try {
            await runFfmpegAttempt({ ffmpegExe: envInfo.ffmpegExe, ffArgs, durationSec: safeDuration, job, renderCtrl });
            const tmpStat = fs.lstatSync(tmpPath);
            if (!tmpStat.isFile() || tmpStat.size <= 0) throw new Error(`ffmpeg produced empty output for ${enc}`);
            recordedEncoder = enc; break;
          } catch (err) {
            lastRecErr = err;
            try { if (tmpPath) fs.unlinkSync(tmpPath); } catch {}
            tmpPath = '';
            if (renderCtrl.cancelled) throw err;
          }
        }
        if (!recordedEncoder || !tmpPath) throw lastRecErr || new Error('ffmpeg recording failed');

        atomicRenameFileSync(tmpPath, outputPath); tmpPath = '';
        job.status = 'completed'; job.stage = 'done'; job.progress = 100;
        job.encoder = recordedEncoder; job.fileSize = fs.lstatSync(outputPath).size; job.finishedAt = Date.now();
      } catch (err) {
        if (tmpPath) try { fs.unlinkSync(tmpPath); } catch {}
        job.status = renderCtrl.cancelled ? 'cancelled' : 'failed';
        job.stage = job.status;
        job.error = renderCtrl.cancelled ? 'cancelled' : (err?.message || String(err));
        job.finishedAt = Date.now();
      } finally {
        // ④ 无论成功、失败或取消，必调定向 closeWallpaper 彻底关闭独立窗口
        try { await execWeCommand(envInfo.weExe, buildCloseWallpaperArgs({ windowTitle: targetTitle }), { execFileImpl }); } catch {}
        if (activeRender === renderCtrl) activeRender = null;
      }
      return { ...job };
    };

    renderCtrl.promise = runPipeline();
    renderCtrl.promise.catch(() => {});
    return { ok: true, jobId, cached: false, status: job.status, progress: job.progress, outputPath, propsHash };
  }

  function getRenderStatus(jobIdOrLatest) {
    const id = !jobIdOrLatest || jobIdOrLatest === 'latest' ? latestJobId : String(jobIdOrLatest);
    if (!id) return { ok: true, status: 'idle', job: null };
    const job = jobs.get(id);
    return job ? { ok: true, ...job, job: { ...job } } : { ok: false, error: 'job_not_found', jobId: id };
  }

  async function waitForRender(jobIdOrLatest) {
    if (activeRender && activeRender.promise && (!jobIdOrLatest || jobIdOrLatest === 'latest' || jobIdOrLatest === activeRender.jobId)) {
      await activeRender.promise;
    }
    return getRenderStatus(jobIdOrLatest);
  }

  async function cancelRender() {
    const ctrl = activeRender;
    if (!ctrl) return { ok: true, cancelled: false, status: 'idle' };
    ctrl.cancelled = true;
    if (ctrl.warmupTimer) { clearTimeout(ctrl.warmupTimer); ctrl.warmupTimer = null; ctrl.warmupResolve?.(); ctrl.warmupResolve = null; }
    if (ctrl.child && typeof ctrl.child.kill === 'function') try { ctrl.child.kill(); } catch {}
    if (ctrl.promise) try { await ctrl.promise; } catch {}
    return { ok: true, cancelled: true, jobId: ctrl.jobId };
  }

  async function cleanupForUninstall({ clearProps = false } = {}) {
    for (const [key, bucket] of debounceBuckets.entries()) {
      if (bucket.timer) clearTimeout(bucket.timer);
      for (const fn of bucket.waiters) fn({ ok: false, cancelled: true });
      debounceBuckets.delete(key);
    }
    const cancelRes = await cancelRender();
    let closedWindow = false;
    try { closedWindow = Boolean((await closeSceneWindow(defaultTitle))?.closed); } catch {}
    const removedCacheDir = removeSafeDirSync(renderedCacheDir, 'render cache dir');
    const removedPropsDir = clearProps ? removeSafeDirSync(path.join(baseDir, 'we-scene-props'), 'scene properties dir') : false;
    return { ok: true, cancelledRender: Boolean(cancelRes?.cancelled), closedWindow, removedCacheDir, removedPropsDir };
  }

  return {
    detectEnvironment, getSceneProperties, saveSceneProperties: saveProps, applyPropertiesDebounced,
    computePropertiesHash, startSceneRender, getRenderStatus, waitForRender, cancelRender,
    closeSceneWindow, cleanupForUninstall,
  };
}
