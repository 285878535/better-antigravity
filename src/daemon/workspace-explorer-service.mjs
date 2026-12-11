// Better Antigravity — Local Workspace Explorer & File Preview Service
// Copyright (C) 2026 jiaxingxing — Licensed under GPL-3.0-only (see LICENSE and NOTICE).
import fs from 'fs';
import path from 'path';
import { execFile, spawn } from 'child_process';
import { fileURLToPath } from 'url';

function fileUriToLocalPath(input) {
  if (typeof input !== 'string' || !input.startsWith('file://')) return input;
  try { return fileURLToPath(input); } catch {}
  try {
    const dec = decodeURIComponent(input.slice(7));
    return /^\/[A-Za-z]:[\\/]/.test(dec) ? dec.slice(1) : dec;
  } catch {
    const raw = input.slice(7);
    return /^\/[A-Za-z]:[\\/]/.test(raw) ? raw.slice(1) : raw;
  }
}
import { promisify } from 'util';
import { resolveWorkspaceDir } from './git-branch-service.mjs';

const execFileAsync = promisify(execFile);

const MAX_READ_BYTES = 1024 * 1024; // 1 MB
const MAX_WRITE_BYTES = 2 * 1024 * 1024; // 2 MB
const SEARCH_IGNORE_DIRS = new Set([
  '.git', 'node_modules', '.next', '.nuxt', 'dist', 'build', 'out',
  '.cache', '.turbo', 'coverage', '.venv', 'venv', '__pycache__', 'target',
]);
const DIM_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.next', '.nuxt', 'coverage', '.cache']);

let _searchCache = { root: '', ts: 0, files: [] };

function isPathInside(root, target) {
  const normRoot = path.resolve(root);
  const normTarget = path.resolve(target);
  const a = process.platform === 'win32' ? normRoot.toLowerCase() : normRoot;
  const b = process.platform === 'win32' ? normTarget.toLowerCase() : normTarget;
  const rel = path.relative(a, b);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function spawnDetachedWin(exe, args) {
  return new Promise((resolve, reject) => {
    try {
      const child = spawn(exe, args, { detached: true, stdio: 'ignore', windowsHide: true });
      child.once('error', reject);
      child.once('spawn', () => { child.unref(); resolve(true); });
    } catch (err) {
      reject(err);
    }
  });
}

async function getGitStatusMap(root) {
  const fileStatus = Object.create(null);
  const dirtyDirs = new Set();
  try {
    const { stdout } = await execFileAsync(
      'git',
      ['-C', root, 'status', '--porcelain', '-uall'],
      { encoding: 'utf8', timeout: 4000, maxBuffer: 2 * 1024 * 1024, windowsHide: true }
    );
    for (const rawLine of String(stdout || '').split('\n')) {
      if (!rawLine || rawLine.length < 4) continue;
      const xy = rawLine.slice(0, 2);
      let rel = rawLine.slice(3).trim();
      const arrow = rel.indexOf(' -> ');
      if (arrow >= 0) rel = rel.slice(arrow + 4).trim();
      if (rel.startsWith('"') && rel.endsWith('"')) {
        try { rel = JSON.parse(rel); } catch {}
      }
      rel = rel.replace(/\\/g, '/').replace(/^\/+/, '');
      if (!rel) continue;
      let code = 'M';
      if (xy === '??') code = 'U';
      else if (xy.includes('D')) code = 'D';
      else if (xy.includes('A')) code = 'A';
      else if (xy.includes('R')) code = 'R';
      fileStatus[rel] = code;
      const parts = rel.split('/');
      for (let i = 1; i < parts.length; i++) {
        dirtyDirs.add(parts.slice(0, i).join('/'));
      }
    }
  } catch {}
  return { fileStatus, dirtyDirs: Array.from(dirtyDirs) };
}

function listDirectoryEntries(root, relDir, gitInfo) {
  const targetDir = relDir ? path.resolve(root, relDir) : root;
  if (!isPathInside(root, targetDir)) {
    throw new Error('Path outside workspace root');
  }
  const rawEntries = fs.readdirSync(targetDir, { withFileTypes: true });
  const dirtySet = new Set(gitInfo?.dirtyDirs || []);
  const statusMap = gitInfo?.fileStatus || {};
  const entries = [];
  for (const dirent of rawEntries) {
    const name = dirent.name;
    if (name === '.DS_Store') continue;
    const isDir = dirent.isDirectory();
    const relPath = relDir ? `${relDir}/${name}` : name;
    const normRel = relPath.replace(/\\/g, '/');
    entries.push({
      name,
      relPath: normRel,
      isDir,
      dim: isDir && DIM_DIRS.has(name),
      gitStatus: isDir ? (dirtySet.has(normRel) ? 'dirty' : '') : (statusMap[normRel] || ''),
    });
  }
  entries.sort((a, b) => {
    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
    if (a.dim !== b.dim) return a.dim ? 1 : -1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
  return entries;
}

function collectSearchFiles(root, maxFiles = 4000) {
  const now = Date.now();
  if (_searchCache.root === root && now - _searchCache.ts < 10000) {
    return _searchCache.files;
  }
  const out = [];
  const stack = [''];
  while (stack.length && out.length < maxFiles) {
    const relDir = stack.pop();
    const absDir = relDir ? path.join(root, relDir) : root;
    let dirents;
    try { dirents = fs.readdirSync(absDir, { withFileTypes: true }); } catch { continue; }
    for (const d of dirents) {
      const name = d.name;
      if (name === '.DS_Store') continue;
      const relPath = relDir ? `${relDir}/${name}` : name;
      if (d.isDirectory()) {
        if (!SEARCH_IGNORE_DIRS.has(name)) stack.push(relPath);
      } else if (d.isFile()) {
        out.push({ name, relPath });
        if (out.length >= maxFiles) break;
      }
    }
  }
  out.sort((a, b) => a.relPath.localeCompare(b.relPath));
  _searchCache = { root, ts: now, files: out };
  return out;
}

function readSafeWorkspaceFile(root, relPath, absPathInput) {
  let target = '';
  if (absPathInput && typeof absPathInput === 'string') {
    const cleanAbs = fileUriToLocalPath(absPathInput);
    const resolved = path.resolve(cleanAbs);
    if (root && isPathInside(root, resolved)) {
      target = resolved;
    } else if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      target = resolved;
    }
  }
  if (!target && root && relPath) {
    const candidate = path.resolve(root, String(relPath));
    if (!isPathInside(root, candidate)) {
      return { ok: false, error: 'Path outside workspace root' };
    }
    target = candidate;
  }
  if (!target) return { ok: false, error: 'Missing file path' };
  let st;
  try { st = fs.statSync(target); } catch { return { ok: false, error: 'File not found' }; }
  if (!st.isFile()) return { ok: false, error: 'Not a regular file' };
  const rel = root && isPathInside(root, target)
    ? path.relative(root, target).replace(/\\/g, '/')
    : path.basename(target);
  const ext = path.extname(target).slice(1).toLowerCase();
  if (st.size > MAX_READ_BYTES) {
    return { ok: true, tooLarge: true, relPath: rel, absPath: target, ext, size: st.size, content: '' };
  }
  const buf = fs.readFileSync(target);
  const probeLen = Math.min(buf.length, 4096);
  for (let i = 0; i < probeLen; i++) {
    if (buf[i] === 0) {
      return { ok: true, binary: true, relPath: rel, absPath: target, ext, size: st.size, content: '' };
    }
  }
  const content = buf.toString('utf8');
  return {
    ok: true,
    relPath: rel,
    absPath: target,
    name: path.basename(target),
    ext,
    size: st.size,
    lineCount: content ? content.split('\n').length : 0,
    content,
  };
}

function writeSafeWorkspaceFile(root, relPath, absPathInput, content) {
  if (typeof content !== 'string') return { ok: false, error: 'Invalid content' };
  const byteLen = Buffer.byteLength(content, 'utf8');
  if (byteLen > MAX_WRITE_BYTES) return { ok: false, error: 'File too large (>2MB)' };
  let target = '';
  if (absPathInput && typeof absPathInput === 'string') {
    const cleanAbs = fileUriToLocalPath(absPathInput);
    const resolved = path.resolve(cleanAbs);
    if (root && isPathInside(root, resolved)) target = resolved;
  }
  if (!target && root && relPath) {
    const candidate = path.resolve(root, String(relPath));
    if (!isPathInside(root, candidate)) return { ok: false, error: 'Path outside workspace root' };
    target = candidate;
  }
  if (!target) return { ok: false, error: 'Target must be inside current workspace' };
  try {
    fs.writeFileSync(target, content, 'utf8');
    const rel = root && isPathInside(root, target)
      ? path.relative(root, target).replace(/\\/g, '/')
      : path.basename(target);
    return {
      ok: true,
      relPath: rel,
      absPath: target,
      size: byteLen,
      lineCount: content ? content.split('\n').length : 0,
    };
  } catch (err) {
    return { ok: false, error: String(err?.message || err) };
  }
}

export async function handleWorkspaceAction(action, payload = {}) {
  const root = await resolveWorkspaceDir({
    repoRoot: payload.repoRoot,
    projectName: payload.projectName,
    title: payload.title,
  });

  if (action === 'workspace-read-file') {
    return readSafeWorkspaceFile(root, payload.relPath, payload.absPath);
  }

  if (action === 'workspace-write-file') {
    return writeSafeWorkspaceFile(root, payload.relPath, payload.absPath, payload.content);
  }

  if (!root) {
    return { ok: false, error: 'Workspace directory not found' };
  }

  if (action === 'workspace-tree') {
    const relDir = typeof payload.relDir === 'string' ? payload.relDir.replace(/^\/+|\/+$/g, '') : '';
    const gitInfo = payload.includeGit !== false ? await getGitStatusMap(root) : null;
    try {
      const entries = listDirectoryEntries(root, relDir, gitInfo);
      return {
        ok: true,
        root,
        name: path.basename(root),
        relDir,
        entries,
      };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-search') {
    const q = String(payload.query || '').trim().toLowerCase();
    const files = collectSearchFiles(root);
    const gitInfo = await getGitStatusMap(root);
    const matches = [];
    for (const f of files) {
      const hay = f.relPath.toLowerCase();
      if (!q || hay.includes(q)) {
        matches.push({
          name: f.name,
          relPath: f.relPath,
          gitStatus: gitInfo.fileStatus[f.relPath] || '',
        });
        if (matches.length >= 60) break;
      }
    }
    return { ok: true, root, name: path.basename(root), matches };
  }

  if (action === 'workspace-open-external-terminal') {
    const cleanDir = typeof payload.relDir === 'string' ? payload.relDir.replace(/^\/+|\/+$/g, '') : '';
    const normRoot = path.resolve(root);
    const targetDir = cleanDir ? path.resolve(normRoot, cleanDir) : normRoot;
    const safeDir = isPathInside(normRoot, targetDir) ? targetDir : normRoot;
    if (process.platform === 'darwin') {
      const hasIterm = fs.existsSync('/Applications/iTerm.app');
      try {
        await execFileAsync('open', ['-a', hasIterm ? 'iTerm' : 'Terminal', safeDir], { timeout: 5000 });
        return { ok: true, root: safeDir, app: hasIterm ? 'iTerm' : 'Terminal' };
      } catch (err) {
        return { ok: false, error: String(err?.message || err) };
      }
    }
    if (process.platform === 'win32') {
      try {
        await spawnDetachedWin('wt.exe', ['-d', safeDir]);
        return { ok: true, root: safeDir, app: 'Windows Terminal' };
      } catch {
        try {
          await spawnDetachedWin('cmd.exe', ['/c', 'start', '""', '/D', safeDir, 'cmd.exe']);
          return { ok: true, root: safeDir, app: 'Command Prompt' };
        } catch (err) {
          return { ok: false, error: String(err?.message || err) };
        }
      }
    }
    return { ok: false, error: 'External terminal shortcut currently supports macOS and Windows' };
  }

  const resolveSafeTarget = (relPath) => {
    const clean = String(relPath || '').replace(/^\/+|\/+$/g, '');
    const target = clean ? path.resolve(root, clean) : root;
    if (!isPathInside(root, target)) return null;
    return target;
  };

  if (action === 'workspace-open-default-app') {
    const target = resolveSafeTarget(payload.relPath);
    if (!target || !fs.existsSync(target)) return { ok: false, error: 'Path not found' };
    try {
      if (process.platform === 'darwin') {
        await execFileAsync('open', [target], { timeout: 5000 });
      } else if (process.platform === 'win32') {
        await spawnDetachedWin('explorer.exe', [target]);
      } else {
        await execFileAsync('xdg-open', [target], { timeout: 5000 });
      }
      return { ok: true, path: target };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-reveal-path') {
    const target = resolveSafeTarget(payload.relPath);
    if (!target || !fs.existsSync(target)) return { ok: false, error: 'Path not found' };
    try {
      if (process.platform === 'darwin') {
        await execFileAsync('open', ['-R', target], { timeout: 5000 });
      } else if (process.platform === 'win32') {
        await spawnDetachedWin('explorer.exe', [`/select,${target}`]);
      } else {
        await execFileAsync('xdg-open', [path.dirname(target)], { timeout: 5000 });
      }
      return { ok: true, path: target };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-create-entry') {
    const target = resolveSafeTarget(payload.relPath);
    if (!target || target === path.resolve(root)) return { ok: false, error: 'Invalid path' };
    if (fs.existsSync(target)) return { ok: false, error: 'Target already exists' };
    try {
      if (payload.isDir) {
        fs.mkdirSync(target, { recursive: true });
      } else {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, '', { flag: 'wx' });
      }
      return { ok: true, relPath: path.relative(root, target).replace(/\\/g, '/') };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-rename-entry') {
    const oldTarget = resolveSafeTarget(payload.oldRelPath);
    const newTarget = resolveSafeTarget(payload.newRelPath);
    if (!oldTarget || !newTarget || oldTarget === path.resolve(root) || newTarget === path.resolve(root)) {
      return { ok: false, error: 'Invalid rename path' };
    }
    if (!fs.existsSync(oldTarget)) return { ok: false, error: 'Source not found' };
    if (oldTarget !== newTarget && fs.existsSync(newTarget)) return { ok: false, error: 'Destination already exists' };
    try {
      fs.mkdirSync(path.dirname(newTarget), { recursive: true });
      fs.renameSync(oldTarget, newTarget);
      return { ok: true, relPath: path.relative(root, newTarget).replace(/\\/g, '/') };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-copy-entry') {
    const srcTarget = resolveSafeTarget(payload.srcRelPath);
    const destDir = resolveSafeTarget(payload.destDirRelPath || '');
    if (!srcTarget || !destDir || srcTarget === path.resolve(root)) {
      return { ok: false, error: 'Invalid copy path' };
    }
    if (!fs.existsSync(srcTarget)) return { ok: false, error: 'Source not found' };
    const baseName = path.basename(srcTarget);
    const ext = fs.statSync(srcTarget).isDirectory() ? '' : path.extname(baseName);
    const stem = ext ? baseName.slice(0, -ext.length) : baseName;
    let candidate = path.join(destDir, baseName);
    let idx = 1;
    while (fs.existsSync(candidate) && idx < 100) {
      const suffix = idx === 1 ? '-copy' : `-copy-${idx}`;
      candidate = path.join(destDir, `${stem}${suffix}${ext}`);
      idx += 1;
    }
    if (candidate === srcTarget || candidate.startsWith(srcTarget + path.sep)) {
      return { ok: false, error: 'Cannot copy a folder into itself' };
    }
    try {
      fs.cpSync(srcTarget, candidate, { recursive: true });
      return { ok: true, relPath: path.relative(root, candidate).replace(/\\/g, '/') };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  if (action === 'workspace-delete-entry') {
    const target = resolveSafeTarget(payload.relPath);
    if (!target || target === path.resolve(root)) return { ok: false, error: 'Refusing to delete workspace root' };
    if (!fs.existsSync(target)) return { ok: false, error: 'Path not found' };
    try {
      fs.rmSync(target, { recursive: true, force: false });
      return { ok: true, relPath: path.relative(root, target).replace(/\\/g, '/') };
    } catch (err) {
      return { ok: false, error: String(err?.message || err) };
    }
  }

  return { ok: false, error: `Unknown workspace action: ${action}` };
}
