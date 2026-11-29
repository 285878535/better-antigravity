// Obsidian Prism — Channel 7 127.0.0.1 本地流媒体服务、单 fd 206 Range（最高 2 GiB）与 Blob 回退
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  ALLOWED_EXT_ORIGIN_RE,
  ALLOWED_MEDIA_EXTENSIONS,
  ALLOWED_ORIGIN_RE,
  CONTROL_CHAR_RE,
  MAX_BLOB_FALLBACK_BYTES,
  MAX_IMAGE_FILE_BYTES,
  MAX_VIDEO_FILE_BYTES,
  RECENT_ID_RE,
  hasOwn,
  hasRedlineSegment,
  hasSymlinkInChain,
  hasWindowsShortNameSegment,
  isSensitiveSystemOrCredentialPath,
  isStrictlyWithinDir,
  isUncOrDevicePath,
  normalizeCmpPath,
  realpathNativeCleanSync,
  validateWallpaperMediaPath,
  verifyMediaMagicBytes,
} from './media-security.mjs';
import { resolveAuthorizedSteamItem, validateSteamRootPath } from './steam-connector.mjs';
import { resolveSceneCacheFile } from '../../src/daemon/wallpaper-scene-pkg.mjs';

const SCENE_ID_RE = /^\d{1,20}$/;
const SCENE_ASSET_NAME_RE = /^[A-Za-z0-9._-]{1,128}$/;
const MAX_SCENE_JSON_BYTES = 16 * 1024 * 1024;
const ALLOWED_SCENE_ASSET_MIME = Object.freeze({
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4',
});

function validateSceneCacheImageSync(targetPath, realCacheDir, validateOpts = {}) {
  const ext = path.extname(targetPath).toLowerCase();
  const spec = hasOwn(ALLOWED_MEDIA_EXTENSIONS, ext) ? ALLOWED_MEDIA_EXTENSIONS[ext] : null;
  if (!spec || spec.mediaType !== 'image') return { ok: false, code: 'unsupported-extension', error: 'Unsupported scene primary image extension' };
  if (hasSymlinkInChain(targetPath, realCacheDir)) return { ok: false, code: 'symlink-not-allowed', error: 'Symbolic link scene cache file is not allowed' };
  let lst, realPath;
  try {
    lst = fs.lstatSync(targetPath);
    if (lst.isSymbolicLink() || !lst.isFile()) return { ok: false, code: 'not-a-regular-file', error: 'Scene cache image must be a regular file' };
    realPath = realpathNativeCleanSync(targetPath);
  } catch (err) {
    const code = err && err.code === 'ENOENT' ? 'file-not-found' : 'file-unreadable';
    return { ok: false, code, error: `Scene cache image not accessible: ${code}` };
  }
  if (isUncOrDevicePath(realPath) || hasWindowsShortNameSegment(realPath) || hasRedlineSegment(realPath) || !isStrictlyWithinDir(realPath, realCacheDir) || path.extname(realPath).toLowerCase() !== ext) {
    return { ok: false, code: 'path-outside-root', error: 'Scene cache image escapes cache directory' };
  }
  const maxBytes = Number.isFinite(Number(validateOpts.maxImageBytes)) && Number(validateOpts.maxImageBytes) > 0 ? Number(validateOpts.maxImageBytes) : MAX_IMAGE_FILE_BYTES;
  let fd = null;
  try {
    fd = fs.openSync(realPath, 'r');
    const st = fs.fstatSync(fd);
    if (!st.isFile() || (lst.ino && st.ino && (lst.ino !== st.ino || lst.dev !== st.dev))) return { ok: false, code: 'file-unreadable', error: 'Scene cache image changed during verification' };
    if (st.size <= 0 || st.size > maxBytes) return { ok: false, code: st.size <= 0 ? 'empty-file' : 'file-too-large', error: 'Scene cache image size invalid' };
    const hdr = Buffer.alloc(64);
    if (!verifyMediaMagicBytes(ext, hdr, fs.readSync(fd, hdr, 0, hdr.length, 0))) return { ok: false, code: 'invalid-magic-bytes', error: 'Scene cache image signature mismatch' };
    return { ok: true, realPath, ext, mimeType: spec.mimeType, size: st.size };
  } catch {
    return { ok: false, code: 'file-unreadable', error: 'Failed to read scene cache image' };
  } finally {
    if (fd !== null) { try { fs.closeSync(fd); } catch {} }
  }
}

export function validateSteamSceneSource(src, authRoot, sceneCacheRoot, validateOpts = {}) {
  const steamId = String(src?.steamId || src?.sceneId || '').trim();
  const sceneId = String(src?.sceneId || steamId).trim();
  if (!authRoot || !SCENE_ID_RE.test(steamId) || !SCENE_ID_RE.test(sceneId)) return { ok: false, code: 'steam-not-authorized', error: 'Steam workshop root is not authorized' };
  const rootCheck = validateSteamRootPath(authRoot, validateOpts);
  if (!rootCheck.ok) return { ok: false, code: rootCheck.code, error: rootCheck.error };
  const itemDir = path.join(rootCheck.realPath, steamId);
  let itemRealDir;
  try {
    const dSt = fs.lstatSync(itemDir);
    if (dSt.isSymbolicLink() || !dSt.isDirectory()) return { ok: false, code: 'file-not-found', error: 'Steam workshop item directory not found' };
    itemRealDir = realpathNativeCleanSync(itemDir);
  } catch { return { ok: false, code: 'file-not-found', error: 'Steam workshop item directory not found' }; }
  if (!isStrictlyWithinDir(itemRealDir, rootCheck.realPath)) return { ok: false, code: 'path-outside-root', error: 'Steam workshop item escapes authorized root' };
  const pkgPath = path.join(itemRealDir, 'scene.pkg');
  let pkgRealPath = '', pkgSize = 0;
  try {
    const pLst = fs.lstatSync(pkgPath);
    if (pLst.isSymbolicLink() || !pLst.isFile() || pLst.size <= 0) return { ok: false, code: 'scene-pkg-not-found', error: 'Steam scene.pkg not found or invalid' };
    pkgRealPath = realpathNativeCleanSync(pkgPath);
    if (!isStrictlyWithinDir(pkgRealPath, itemRealDir) || hasSymlinkInChain(pkgPath, itemRealDir)) return { ok: false, code: 'symlink-not-allowed', error: 'Steam scene.pkg symlink is not allowed' };
    pkgSize = pLst.size;
  } catch { return { ok: false, code: 'scene-pkg-not-found', error: 'Steam scene.pkg not found' }; }

  const sceneItemCacheDir = path.join(sceneCacheRoot, sceneId);
  let realItemCacheDir = '';
  try { const cSt = fs.lstatSync(sceneItemCacheDir); if (!cSt.isSymbolicLink() && cSt.isDirectory()) realItemCacheDir = realpathNativeCleanSync(sceneItemCacheDir); } catch {}
  const makePkgMedia = () => ({ ok: true, media: { realPath: pkgRealPath, ext: '.pkg', mediaType: 'scene', mimeType: 'image/png', size: pkgSize, sceneId, expectedRootDir: itemRealDir, sceneCacheDir: sceneItemCacheDir, isScenePkgFallback: true } });
  const rawPath = typeof src?.path === 'string' ? src.path.trim() : '';
  if (!rawPath) return makePkgMedia();
  if (CONTROL_CHAR_RE.test(rawPath) || isUncOrDevicePath(rawPath)) return { ok: false, code: 'invalid-path', error: 'Scene media path is invalid' };
  const resolved = path.resolve(rawPath);
  if (normalizeCmpPath(resolved) === normalizeCmpPath(pkgRealPath)) return makePkgMedia();
  if (realItemCacheDir && isStrictlyWithinDir(resolved, realItemCacheDir)) {
    const ck = validateSceneCacheImageSync(resolved, realItemCacheDir, validateOpts);
    return ck.ok ? { ok: true, media: { realPath: ck.realPath, ext: ck.ext, mediaType: 'scene', mimeType: ck.mimeType || 'image/png', size: ck.size, sceneId, expectedRootDir: itemRealDir, sceneCacheDir: sceneItemCacheDir, isSceneCacheFile: true, sceneCacheRealDir: realItemCacheDir } } : ck;
  }
  if (!realItemCacheDir && isStrictlyWithinDir(resolved, path.resolve(sceneItemCacheDir))) return makePkgMedia();
  if (isStrictlyWithinDir(resolved, itemRealDir)) {
    const ck = validateWallpaperMediaPath(resolved, { ...validateOpts, expectedRootDir: itemRealDir });
    return ck.ok ? { ok: true, media: { realPath: ck.realPath, ext: ck.ext, mediaType: 'scene', mimeType: ck.mimeType || 'image/png', size: ck.size, sceneId, expectedRootDir: itemRealDir, sceneCacheDir: sceneItemCacheDir } } : { ok: false, code: ck.code, error: ck.error };
  }
  return { ok: false, code: 'path-outside-root', error: 'Scene media path escapes authorized directories' };
}

export function timingSafeStrEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length || ba.length === 0) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function parseSingleByteRange(rangeHeader, fileSize) {
  if (typeof rangeHeader !== 'string') return null;
  const trimmed = rangeHeader.trim();
  const m = /^bytes=(\d*)-(\d*)$/i.exec(trimmed);
  if (!m) return { invalid: true };
  const [, rawStart, rawEnd] = m;
  if (rawStart === '' && rawEnd === '') return { invalid: true };

  let start;
  let end;
  if (rawStart === '') {
    const suffix = Number(rawEnd);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, fileSize - suffix);
    end = fileSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === '' ? fileSize - 1 : Number(rawEnd);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return { invalid: true };
    if (start < 0 || start >= fileSize || end < start) return { invalid: true };
    if (end >= fileSize) end = fileSize - 1;
  }
  return { invalid: false, start, end };
}

export async function readBlobFileAsync(checked, reqRev, fsPromisesImpl, validateOpts = {}) {
  let fh = null;
  try {
    const preReal = realpathNativeCleanSync(checked.realPath);
    if (
      preReal !== checked.realPath ||
      isUncOrDevicePath(preReal) ||
      hasWindowsShortNameSegment(preReal) ||
      isSensitiveSystemOrCredentialPath(preReal, validateOpts)
    ) {
      return { ok: false, code: 'blocked-sensitive-path', error: 'Wallpaper file path changed or became unsafe' };
    }

    fh = await fsPromisesImpl.open(checked.realPath, 'r');
    const postReal = realpathNativeCleanSync(checked.realPath);
    if (
      postReal !== checked.realPath ||
      isUncOrDevicePath(postReal) ||
      hasWindowsShortNameSegment(postReal) ||
      isSensitiveSystemOrCredentialPath(postReal, validateOpts)
    ) {
      return { ok: false, code: 'blocked-sensitive-path', error: 'Wallpaper file path changed or became unsafe' };
    }

    const st = await fh.stat();
    if (!st.isFile() || st.size <= 0) {
      return { ok: false, code: 'file-unreadable', error: 'Wallpaper file is empty or not a regular file' };
    }
    if (st.size > MAX_BLOB_FALLBACK_BYTES) {
      return {
        ok: false,
        code: 'blob-size-limit-exceeded',
        maxBytes: MAX_BLOB_FALLBACK_BYTES,
        size: st.size,
        error: `Image exceeds ${MAX_BLOB_FALLBACK_BYTES} bytes Blob fallback limit`,
      };
    }

    const buf = Buffer.allocUnsafe(st.size);
    let totalRead = 0;
    while (totalRead < st.size) {
      const { bytesRead } = await fh.read(buf, totalRead, st.size - totalRead, totalRead);
      if (!bytesRead) break;
      totalRead += bytesRead;
    }
    const outBuf = totalRead === buf.length ? buf : buf.subarray(0, totalRead);
    if (outBuf.length > MAX_BLOB_FALLBACK_BYTES) {
      return {
        ok: false,
        code: 'blob-size-limit-exceeded',
        maxBytes: MAX_BLOB_FALLBACK_BYTES,
        size: outBuf.length,
        error: `Image exceeds ${MAX_BLOB_FALLBACK_BYTES} bytes Blob fallback limit`,
      };
    }
    if (!verifyMediaMagicBytes(checked.ext, outBuf, Math.min(outBuf.length, 64))) {
      return {
        ok: false,
        code: 'invalid-magic-bytes',
        error: `File signature does not match declared ${checked.ext} media format`,
      };
    }
    return {
      ok: true,
      mimeType: checked.mimeType,
      size: outBuf.length,
      base64: outBuf.toString('base64'),
      rev: reqRev,
    };
  } catch {
    return { ok: false, code: 'file-unreadable', error: 'Failed to read wallpaper image' };
  } finally {
    if (fh) {
      try { await fh.close(); } catch {}
    }
  }
}

export function createMediaStreamController(ctx) {
  let token = '';
  let rev = 0;
  let server = null;
  let serverPort = 0;
  let serverStartingPromise = null;
  let activeFile = null;
  const activeSockets = new Set();

  // 温和停用当前外置媒体：保留单实例监听端口与在途连接自然收尾，避免切内置壁纸时暴力 sock.destroy() 引发客户端误掉兜底
  function deactivateMedia() {
    activeFile = null;
  }

  function stopServerSync() {
    const srv = server;
    server = null;
    serverPort = 0;
    token = '';
    activeFile = null;
    serverStartingPromise = null;
    for (const sock of activeSockets) {
      try { sock.destroy(); } catch {}
    }
    activeSockets.clear();
    if (!srv) return Promise.resolve();
    return new Promise((resolve) => {
      try { srv.closeAllConnections?.(); } catch {}
      try { srv.close(() => resolve()); } catch { resolve(); }
    });
  }

  function streamVerifiedMedia(req, res, targetMeta, extraHeaders = {}) {
    const validateOpts = ctx.validateOpts || {};
    const method = String(req.method || 'GET').toUpperCase();
    const baseHeaders = {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Accept-Ranges': 'bytes',
      ...extraHeaders,
    };

    const sendPlain = (code, msg, extra = {}) => {
      res.writeHead(code, { ...baseHeaders, ...extra, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(msg);
    };

    if (method !== 'GET' && method !== 'HEAD') {
      return sendPlain(405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
    }
    if (!targetMeta || !targetMeta.realPath || targetMeta.isScenePkgFallback) {
      return sendPlain(404, 'Not Found');
    }

    const targetRealPath = targetMeta.realPath;
    const targetExt = targetMeta.ext || path.extname(targetRealPath).toLowerCase();
    const targetMime = targetMeta.mimeType;
    const expectedRootDir = targetMeta.expectedRootDir || '';
    const isSceneCacheFile = Boolean(targetMeta.isSceneCacheFile);
    const allowedRootDir = isSceneCacheFile && targetMeta.sceneCacheRealDir ? targetMeta.sceneCacheRealDir : expectedRootDir;
    const defaultMaxBytes = targetMeta.mediaType === 'video'
      ? validateOpts.maxVideoBytes || MAX_VIDEO_FILE_BYTES
      : validateOpts.maxImageBytes || MAX_IMAGE_FILE_BYTES;
    const maxBytes =
      Number.isFinite(Number(targetMeta.maxBytes)) && Number(targetMeta.maxBytes) > 0
        ? Math.min(defaultMaxBytes, Number(targetMeta.maxBytes))
        : defaultMaxBytes;

    let fd = null;
    let streamOwnsFd = false;
    const closeFdQuietly = () => {
      if (fd !== null && !streamOwnsFd) {
        const toClose = fd;
        fd = null;
        try { fs.closeSync(toClose); } catch {}
      }
    };

    try {
      const lst = fs.lstatSync(targetRealPath);
      if (lst.isSymbolicLink() || !lst.isFile()) return sendPlain(403, 'Invalid target');

      const isPathSafe = (p) =>
        p === targetRealPath &&
        !isUncOrDevicePath(p) &&
        !hasWindowsShortNameSegment(p) &&
        !hasRedlineSegment(p) &&
        (isSceneCacheFile
          ? Boolean(allowedRootDir && isStrictlyWithinDir(p, allowedRootDir))
          : !isSensitiveSystemOrCredentialPath(p, validateOpts) && (!allowedRootDir || isStrictlyWithinDir(p, allowedRootDir)));

      if (!isPathSafe(realpathNativeCleanSync(targetRealPath))) return sendPlain(403, 'Invalid target');
      fd = fs.openSync(targetRealPath, 'r');
      if (!isPathSafe(realpathNativeCleanSync(targetRealPath))) return sendPlain(403, 'Invalid target');

      const stat = fs.fstatSync(fd);
      if (!stat.isFile()) return sendPlain(403, 'Invalid target');
      if (lst.ino && stat.ino && (lst.ino !== stat.ino || lst.dev !== stat.dev)) return sendPlain(403, 'Invalid target');

      const fileSize = stat.size;
      if (fileSize <= 0) return sendPlain(404, 'Empty file');
      if (fileSize > maxBytes) return sendPlain(413, 'Payload Too Large');

      const hdr = Buffer.alloc(64);
      const bytesRead = fs.readSync(fd, hdr, 0, hdr.length, 0);
      if (!verifyMediaMagicBytes(targetExt, hdr, bytesRead)) return sendPlain(403, 'Invalid media signature');

      let start = 0;
      let end = fileSize - 1;
      const rangeHeader = req.headers?.range;
      if (typeof rangeHeader === 'string' && rangeHeader.trim()) {
        const parsed = parseSingleByteRange(rangeHeader, fileSize);
        if (!parsed || parsed.invalid) {
          return sendPlain(416, 'Range Not Satisfiable', { 'Content-Range': `bytes */${fileSize}` });
        }
        start = parsed.start;
        end = parsed.end;
        res.writeHead(206, {
          ...baseHeaders,
          'Content-Type': targetMime,
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Content-Length': String(end - start + 1),
        });
      } else {
        res.writeHead(200, {
          ...baseHeaders,
          'Content-Type': targetMime,
          'Content-Length': String(fileSize),
        });
      }

      if (method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fs.createReadStream('', { fd, autoClose: true, start, end });
      streamOwnsFd = true;
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end();
      });
      res.on('close', () => {
        try { stream.destroy(); } catch {}
      });
      stream.pipe(res);
    } catch (err) {
      if (!res.headersSent) {
        const statusCode = err && err.code === 'ENOENT' ? 404 : 403;
        res.writeHead(statusCode, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end(err && err.code === 'ENOENT' ? 'Not Found' : 'Invalid target');
    } finally {
      closeFdQuietly();
    }
  }

  function handleHttpRequest(req, res) {
    const method = String(req.method || '').toUpperCase();
    const baseHeaders = {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Accept-Ranges': 'bytes',
    };
    const deny = (code, msg, extra) => {
      res.writeHead(code, { ...baseHeaders, ...(extra || {}), 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(msg);
    };

    const rawHost = typeof req.headers?.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
    const expectedHost = serverPort > 0 ? `127.0.0.1:${serverPort}` : '';
    if (!rawHost || !expectedHost || rawHost !== expectedHost) return deny(403, 'Forbidden host');

    const reqOrigin = typeof req.headers?.origin === 'string' ? req.headers.origin.trim() : '';
    if (reqOrigin) {
      if (!ALLOWED_ORIGIN_RE.test(reqOrigin)) return deny(403, 'Forbidden origin');
      baseHeaders['Access-Control-Allow-Origin'] = reqOrigin;
      baseHeaders.Vary = 'Origin';
    }

    const fetchSite = typeof req.headers?.['sec-fetch-site'] === 'string' ? req.headers['sec-fetch-site'].trim().toLowerCase() : '';
    if (fetchSite) {
      const fetchDest = typeof req.headers?.['sec-fetch-dest'] === 'string' ? req.headers['sec-fetch-dest'].trim().toLowerCase() : '';
      const allowedSite =
        fetchSite === 'none' ||
        fetchSite === 'same-origin' ||
        fetchSite === 'same-site' ||
        (fetchSite === 'cross-site' &&
          (Boolean(reqOrigin && (ALLOWED_EXT_ORIGIN_RE.test(reqOrigin) || ALLOWED_ORIGIN_RE.test(reqOrigin))) ||
            fetchDest === 'video' ||
            fetchDest === 'image'));
      if (!allowedSite) return deny(403, 'Forbidden fetch site');
    }

    if (method !== 'GET' && method !== 'HEAD') return deny(405, 'Method Not Allowed', { Allow: 'GET, HEAD' });

    const rawUrl = String(req.url || '');
    if (rawUrl.includes('#') || rawUrl.includes('..') || rawUrl.includes('\\')) return deny(404, 'Not Found');

    const scenePreviewMatch = /^\/wallpaper\/([a-f0-9]{1,128})\/(\d{1,12})\/scene\/(\d{1,20})\/preview$/.exec(rawUrl);
    if (scenePreviewMatch) {
      const [, sToken, sRev, sceneId] = scenePreviewMatch;
      if (!token || !timingSafeStrEqual(sToken, token) || sRev !== String(rev)) return deny(403, 'Forbidden');
      if (!ctx.isConfigEnabled()) return deny(404, 'No active wallpaper');
      return serveSteamThumb(req, res, sceneId, { ...baseHeaders, 'Cross-Origin-Resource-Policy': 'cross-origin' });
    }

    const sceneMatch = /^\/wallpaper\/([a-f0-9]{1,128})\/(\d{1,12})\/scene\/(\d{1,20})\/([A-Za-z0-9._-]{1,128})$/.exec(rawUrl);
    if (sceneMatch) {
      const [, sToken, sRev, sceneId, assetName] = sceneMatch;
      if (!token || !timingSafeStrEqual(sToken, token) || sRev !== String(rev)) return deny(403, 'Forbidden');
      if (!ctx.isConfigEnabled()) return deny(404, 'No active wallpaper');
      return serveSceneAsset(req, res, sceneId, assetName, baseHeaders);
    }

    const routeMatch = /^\/wallpaper\/([a-f0-9]{1,128})\/(\d{1,12})(?:\/(fg|depth))?(?:\?slot=(dark|light))?$/.exec(rawUrl);
    if (!routeMatch) return deny(404, 'Not Found');

    const [, reqToken, reqRev, reqCompanion, reqSlot] = routeMatch;
    if (!token || !timingSafeStrEqual(reqToken, token) || reqRev !== String(rev)) return deny(403, 'Forbidden');

    const baseMeta = reqSlot ? ctx.getEffectiveSlotMedia(reqSlot) : ctx.getActiveMedia();
    if (!ctx.isConfigEnabled() || !activeFile || !baseMeta || !baseMeta.realPath) return deny(404, 'No active wallpaper');

    let targetMeta = baseMeta;
    if (reqCompanion) {
      const compMeta = reqCompanion === 'fg' ? baseMeta.companionFg : baseMeta.companionDepth;
      if (!compMeta || !compMeta.realPath) return deny(404, 'No companion asset');
      targetMeta = compMeta;
    }

    streamVerifiedMedia(req, res, targetMeta, baseHeaders);
  }

  async function ensureMediaServer(rotateToken = false) {
    if (ctx.isDisposed() || !ctx.isConfigEnabled()) {
      await stopServerSync();
      return false;
    }
    if (!ctx.hasAnyExternalActiveMedia()) {
      deactivateMedia();
      return false;
    }
    const curMedia = ctx.getActiveMedia();
    activeFile = (curMedia && curMedia.realPath) || 'active';
    if (rotateToken || !token) {
      token = crypto.randomBytes(32).toString('hex');
      rev += 1;
    }
    if (server && serverPort > 0) return true;
    if (serverStartingPromise) return serverStartingPromise;

    serverStartingPromise = new Promise((resolve, reject) => {
      const srv = http.createServer(handleHttpRequest);
      srv.on('connection', (sock) => {
        activeSockets.add(sock);
        sock.on('close', () => activeSockets.delete(sock));
      });
      srv.once('error', (err) => {
        serverStartingPromise = null;
        try { srv.close(); } catch {}
        reject(err);
      });
      srv.listen(0, '127.0.0.1', () => {
        const addr = srv.address();
        if (ctx.isDisposed() || !ctx.isConfigEnabled()) {
          serverStartingPromise = null;
          try { srv.close(); } catch {}
          resolve(false);
          return;
        }
        server = srv;
        serverPort = addr && typeof addr === 'object' ? addr.port : 0;
        srv.unref?.();
        serverStartingPromise = null;
        if (!ctx.hasAnyExternalActiveMedia()) {
          deactivateMedia();
          resolve(false);
          return;
        }
        const latest = ctx.getActiveMedia();
        activeFile = (latest && latest.realPath) || 'active';
        resolve(serverPort > 0);
      });
    });

    try {
      return await serverStartingPromise;
    } catch {
      ctx.setMediaError('server-start-failed');
      return false;
    }
  }

  function sendRouteError(res, status, msg, extraHeaders = {}) {
    res.writeHead(status, {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': 'text/plain; charset=utf-8',
      ...extraHeaders,
    });
    res.end(msg);
  }

  function serveSteamThumb(req, res, workshopId, extraHeaders = {}) {
    const resolved = resolveAuthorizedSteamItem(ctx.getSteamCache(), ctx.getSteamAuthorizedRoot(), workshopId, ctx.validateOpts);
    if (!resolved.ok) return sendRouteError(res, resolved.status || 404, resolved.error || 'Not Found', extraHeaders);
    const preview = resolved.internal.preview;
    if (!preview || !preview.realPath) return sendRouteError(res, 404, 'Preview not found', extraHeaders);
    streamVerifiedMedia(req, res, { ...preview, expectedRootDir: resolved.itemRealDir }, extraHeaders);
  }

  function serveSteamVideo(req, res, workshopId, extraHeaders = {}) {
    const resolved = resolveAuthorizedSteamItem(ctx.getSteamCache(), ctx.getSteamAuthorizedRoot(), workshopId, ctx.validateOpts);
    if (!resolved.ok) return sendRouteError(res, resolved.status || 404, resolved.error || 'Not Found', extraHeaders);
    const video = resolved.internal.video;
    if (resolved.internal.type !== 'video' || !video || !video.realPath) {
      return sendRouteError(res, 404, 'Video not found', extraHeaders);
    }
    streamVerifiedMedia(req, res, { ...video, expectedRootDir: resolved.itemRealDir }, extraHeaders);
  }

  function serveRecentMedia(req, res, assetId, extraHeaders = {}) {
    const idStr = String(assetId || '').trim();
    if (!RECENT_ID_RE.test(idStr)) return sendRouteError(res, 400, 'Invalid asset ID', extraHeaders);
    const item = (ctx.getRecentList() || []).find((r) => r.id === idStr);
    if (!item || !item.path) return sendRouteError(res, 404, 'Recent media not found', extraHeaders);
    const checked = validateWallpaperMediaPath(item.path, ctx.validateOpts);
    if (!checked.ok) {
      return sendRouteError(res, checked.code === 'file-not-found' ? 404 : 403, checked.error || 'Invalid media', extraHeaders);
    }
    streamVerifiedMedia(req, res, checked, extraHeaders);
  }

  function serveSceneJsonReadOnly(req, res, targetRealPath, realCacheRoot, extraHeaders = {}) {
    const method = String(req.method || 'GET').toUpperCase();
    const hdrs = {
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      ...extraHeaders,
      'Cache-Control': 'public, max-age=3600',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    };
    let fd = null;
    let streamOwnsFd = false;
    try {
      const lst = fs.lstatSync(targetRealPath);
      if (lst.isSymbolicLink() || !lst.isFile()) return sendRouteError(res, 403, 'Invalid target', extraHeaders);
      const safe = (p) => p === targetRealPath && !isUncOrDevicePath(p) && !hasWindowsShortNameSegment(p) && !hasRedlineSegment(p) && isStrictlyWithinDir(p, realCacheRoot);
      if (!safe(realpathNativeCleanSync(targetRealPath))) return sendRouteError(res, 403, 'Invalid target', extraHeaders);
      fd = fs.openSync(targetRealPath, 'r');
      if (!safe(realpathNativeCleanSync(targetRealPath))) return sendRouteError(res, 403, 'Invalid target', extraHeaders);
      const st = fs.fstatSync(fd);
      if (!st.isFile() || (lst.ino && st.ino && (lst.ino !== st.ino || lst.dev !== st.dev))) return sendRouteError(res, 403, 'Invalid target', extraHeaders);
      if (st.size <= 0) return sendRouteError(res, 404, 'Empty file', extraHeaders);
      if (st.size > MAX_SCENE_JSON_BYTES) return sendRouteError(res, 413, 'Payload Too Large', extraHeaders);
      res.writeHead(200, { ...hdrs, 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': String(st.size) });
      if (method === 'HEAD') { res.end(); return; }
      const stream = fs.createReadStream('', { fd, autoClose: true });
      streamOwnsFd = true;
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500, { ...hdrs, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end();
      });
      res.on('close', () => { try { stream.destroy(); } catch {} });
      stream.pipe(res);
    } catch (err) {
      if (!res.headersSent) sendRouteError(res, err && err.code === 'ENOENT' ? 404 : 403, err && err.code === 'ENOENT' ? 'Not Found' : 'Invalid target', extraHeaders);
      else { try { res.end(); } catch {} }
    } finally {
      if (fd !== null && !streamOwnsFd) { try { fs.closeSync(fd); } catch {} }
    }
  }

  function serveSceneAsset(req, res, sceneId, assetName, extraHeaders = {}) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return sendRouteError(res, 405, 'Method Not Allowed', { ...extraHeaders, Allow: 'GET, HEAD' });
    }
    const idStr = String(sceneId || '').trim();
    const safeName = String(assetName || '').trim();
    if (!SCENE_ID_RE.test(idStr) || !SCENE_ASSET_NAME_RE.test(safeName) || safeName.includes('..')) {
      return sendRouteError(res, 400, 'Invalid scene asset request', extraHeaders);
    }
    const ext = path.extname(safeName).toLowerCase();
    if (!hasOwn(ALLOWED_SCENE_ASSET_MIME, ext)) {
      return sendRouteError(res, 403, 'Forbidden scene asset type', extraHeaders);
    }
    const cacheRoot = typeof ctx.getSceneCacheRoot === 'function' ? ctx.getSceneCacheRoot() : '';
    if (!cacheRoot) return sendRouteError(res, 404, 'Scene cache unavailable', extraHeaders);

    let resolved;
    try {
      resolved = resolveSceneCacheFile(cacheRoot, idStr, safeName);
    } catch {
      return sendRouteError(res, 500, 'Scene cache lookup failed', extraHeaders);
    }
    const targetPath = resolved && resolved.ok ? (resolved.realPath || resolved.filePath || '') : '';
    if (!targetPath) {
      return sendRouteError(res, 404, 'Scene asset not found', { ...extraHeaders, 'X-Prism-Scene-Missing': '1' });
    }
    if (path.extname(targetPath).toLowerCase() !== ext) {
      return sendRouteError(res, 403, 'Scene asset extension mismatch', extraHeaders);
    }
    let realCacheRoot;
    try { realCacheRoot = realpathNativeCleanSync(cacheRoot); } catch { return sendRouteError(res, 404, 'Scene cache root not found', { ...extraHeaders, 'X-Prism-Scene-Missing': '1' }); }
    if (!isStrictlyWithinDir(targetPath, realCacheRoot)) return sendRouteError(res, 403, 'Scene asset escapes cache root', extraHeaders);
    if (ext === '.json') return serveSceneJsonReadOnly(req, res, targetPath, realCacheRoot, extraHeaders);
    const sceneHeaders = { ...extraHeaders, 'Cache-Control': 'public, max-age=3600', 'Cross-Origin-Resource-Policy': 'cross-origin' };
    return streamVerifiedMedia(req, res, {
      realPath: targetPath, ext, mediaType: ext === '.mp4' ? 'video' : 'image',
      mimeType: ALLOWED_SCENE_ASSET_MIME[ext], size: resolved.size,
      expectedRootDir: realCacheRoot, sceneCacheRealDir: realCacheRoot, isSceneCacheFile: true,
    }, sceneHeaders);
  }

  function buildSceneAssetBaseUrl(sceneId) {
    const idStr = String(sceneId || '').trim();
    if (!ctx.isConfigEnabled() || !activeFile || !SCENE_ID_RE.test(idStr) || !server || !serverPort || !token || rev <= 0) return '';
    return `http://127.0.0.1:${serverPort}/wallpaper/${token}/${rev}/scene/${idStr}`;
  }

  function buildSceneAssetUrl(sceneId, assetName) {
    const base = buildSceneAssetBaseUrl(sceneId);
    const safeName = String(assetName || '').trim();
    if (!base || !SCENE_ASSET_NAME_RE.test(safeName) || safeName.includes('..')) return '';
    return `${base}/${safeName}`;
  }

  function buildScenePreviewUrl(sceneId) {
    const base = buildSceneAssetBaseUrl(sceneId);
    return base ? `${base}/preview` : '';
  }

  function buildMediaUrl() {
    if (!ctx.isConfigEnabled() || !activeFile || !ctx.getActiveMedia() || !server || !serverPort || !token || rev <= 0) return '';
    return `http://127.0.0.1:${serverPort}/wallpaper/${token}/${rev}`;
  }

  function getSlotMediaUrl(slotName) {
    const norm = String(slotName || '').trim().toLowerCase() === 'light' ? 'light' : 'dark';
    const m = ctx.getEffectiveSlotMedia(norm);
    if (!ctx.isConfigEnabled() || !activeFile || !m || !server || !serverPort || !token || rev <= 0) return '';
    return `http://127.0.0.1:${serverPort}/wallpaper/${token}/${rev}?slot=${norm}`;
  }

  function getCompanionUrlsForMedia(media, slotQuery = '') {
    if (!ctx.isConfigEnabled() || !activeFile || !media || !server || !serverPort || !token || rev <= 0) {
      return { companionFgUrl: null, companionDepthUrl: null };
    }
    const q = slotQuery ? `?slot=${slotQuery}` : '';
    return {
      companionFgUrl: media.companionFg?.realPath
        ? `http://127.0.0.1:${serverPort}/wallpaper/${token}/${rev}/fg${q}`
        : null,
      companionDepthUrl: media.companionDepth?.realPath
        ? `http://127.0.0.1:${serverPort}/wallpaper/${token}/${rev}/depth${q}`
        : null,
    };
  }

  function getActiveCompanionUrls() {
    return getCompanionUrlsForMedia(ctx.getActiveMedia(), '');
  }

  function getSlotCompanionUrls(slotName) {
    const norm = String(slotName || '').trim().toLowerCase() === 'light' ? 'light' : 'dark';
    return getCompanionUrlsForMedia(ctx.getEffectiveSlotMedia(norm), norm);
  }

  return {
    getPort: () => (server && serverPort > 0 ? serverPort : 0),
    isRunning: () => Boolean(server && serverPort > 0),
    hasActiveFile: () => Boolean(activeFile),
    getRev: () => rev,
    buildMediaUrl,
    getSlotMediaUrl,
    buildSceneAssetBaseUrl,
    buildSceneAssetUrl,
    buildScenePreviewUrl,
    getActiveCompanionUrls,
    getSlotCompanionUrls,
    ensureMediaServer,
    deactivateMedia,
    stop: stopServerSync,
    stopServerSync,
    serveSteamThumb,
    serveSteamVideo,
    serveRecentMedia,
    serveSceneAsset,
  };
}
