// Better Antigravity — Local Workspace Explorer & File Preview Service
// Copyright (C) 2026 jiaxingxing — Licensed under GPL-3.0-only (see LICENSE and NOTICE).
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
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
  const rel = path.relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

async function getGitStatusMap(root) {
  const fileStatus = Object.create(null);
  const dirtyDirs = new Set();
  try {
    const { stdout } = await execFileAsync(
      'git',
      ['-C', root, 'status', '--porcelain', '-uall'],
      { encoding: 'utf8', timeout: 4000, maxBuffer: 2 * 1024 * 1024 }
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
    const cleanAbs = absPathInput.startsWith('file://')
      ? decodeURIComponent(absPathInput.slice(7))
      : absPathInput;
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
    const cleanAbs = absPathInput.startsWith('file://')
      ? decodeURIComponent(absPathInput.slice(7))
      : absPathInput;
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
    if (process.platform === 'darwin') {
      const hasIterm = fs.existsSync('/Applications/iTerm.app');
      try {
        await execFileAsync('open', ['-a', hasIterm ? 'iTerm' : 'Terminal', root], { timeout: 5000 });
        return { ok: true, root, app: hasIterm ? 'iTerm' : 'Terminal' };
      } catch (err) {
        return { ok: false, error: String(err?.message || err) };
      }
    }
    return { ok: false, error: 'External terminal shortcut currently supports macOS' };
  }

  return { ok: false, error: `Unknown workspace action: ${action}` };
}
