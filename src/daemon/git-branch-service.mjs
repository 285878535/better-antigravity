// Better Antigravity — Local Git Branch Service
// Copyright (C) 2026 jiaxingxing — Licensed under GPL-3.0-only (see LICENSE and NOTICE).
// Added 2026-11-30 for top-bar Git branch display and QuickPick checkout/creation.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';

const execFileAsync = promisify(execFile);
const DB_PATH = path.join(os.homedir(), '.gemini', 'antigravity', 'conversation_summaries.db');

let _dbCache = { sig: '', byTitle: new Map(), byProject: new Map() };

function getDbSig() {
  try {
    const s1 = fs.statSync(DB_PATH);
    let s2m = 0;
    try { s2m = fs.statSync(`${DB_PATH}-wal`).mtimeMs; } catch {}
    return `${s1.mtimeMs}:${s1.size}:${s2m}`;
  } catch {
    return '';
  }
}

function uriToPath(uri) {
  if (typeof uri !== 'string' || !uri) return '';
  if (uri.startsWith('file://')) {
    try { return fileURLToPath(uri); } catch {}
    try {
      const dec = decodeURIComponent(uri.slice(7));
      return /^\/[A-Za-z]:[\\/]/.test(dec) ? dec.slice(1) : dec;
    } catch {
      const raw = uri.slice(7);
      return /^\/[A-Za-z]:[\\/]/.test(raw) ? raw.slice(1) : raw;
    }
  }
  return uri;
}

const WS_SQL = "SELECT title, workspace_uris FROM conversation_summaries WHERE workspace_uris != '' AND workspace_uris != '[]' ORDER BY last_modified_time DESC LIMIT 400;";

function indexWorkspaceRow(title, rawUris, byTitle, byProject) {
  if (!rawUris) return;
  let uris;
  try { uris = JSON.parse(rawUris); } catch { return; }
  if (!Array.isArray(uris) || !uris.length) return;
  const wsPath = uriToPath(uris[0]);
  if (!wsPath) return;
  const cleanTitle = String(title || '').trim();
  if (cleanTitle && !byTitle.has(cleanTitle)) byTitle.set(cleanTitle, wsPath);
  const base = path.basename(wsPath);
  if (base && !byProject.has(base)) byProject.set(base, wsPath);
  const parentBase = `${path.basename(path.dirname(wsPath))}/${base}`;
  if (parentBase && !byProject.has(parentBase)) byProject.set(parentBase, wsPath);
}

async function loadWorkspaceIndex() {
  const sig = getDbSig();
  if (!sig) return _dbCache;
  if (_dbCache.sig === sig) return _dbCache;

  const byTitle = new Map();
  const byProject = new Map();
  let loaded = false;
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(DB_PATH, { readOnly: true });
    try {
      const rows = db.prepare(WS_SQL).all();
      for (const row of rows) {
        indexWorkspaceRow(row?.title, row?.workspace_uris, byTitle, byProject);
      }
      loaded = true;
    } finally {
      db.close();
    }
  } catch {}

  if (!loaded) {
    try {
      const { stdout } = await execFileAsync(
        'sqlite3',
        ['-readonly', '-separator', '\t', DB_PATH, WS_SQL],
        { encoding: 'utf8', timeout: 4000, maxBuffer: 2 * 1024 * 1024, windowsHide: true }
      );
      for (const line of String(stdout || '').split('\n')) {
        if (!line) continue;
        const tab = line.lastIndexOf('\t');
        if (tab < 0) continue;
        indexWorkspaceRow(line.slice(0, tab), line.slice(tab + 1).trim(), byTitle, byProject);
      }
    } catch {}
  }

  _dbCache = { sig, byTitle, byProject };
  return _dbCache;
}

function findGitDir(startDir) {
  if (!startDir || typeof startDir !== 'string') return null;
  let cur = path.resolve(startDir);
  for (let i = 0; i < 8; i++) {
    const dotGit = path.join(cur, '.git');
    try {
      const st = fs.statSync(dotGit);
      if (st.isDirectory()) return { repoRoot: cur, gitDir: dotGit };
      if (st.isFile()) {
        const txt = fs.readFileSync(dotGit, 'utf8').trim();
        const m = /^gitdir:\s*(.+)$/i.exec(txt);
        if (m) {
          const resolved = path.resolve(cur, m[1].trim());
          return { repoRoot: cur, gitDir: resolved };
        }
      }
    } catch {}
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

export async function resolveWorkspaceDir({ repoRoot, projectName, title } = {}) {
  const candidates = [];
  if (repoRoot && typeof repoRoot === 'string') candidates.push(repoRoot);
  const idx = await loadWorkspaceIndex();
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanProject = typeof projectName === 'string' ? projectName.trim() : '';
  if (cleanTitle && idx.byTitle.has(cleanTitle)) candidates.push(idx.byTitle.get(cleanTitle));
  if (cleanProject && idx.byProject.has(cleanProject)) candidates.push(idx.byProject.get(cleanProject));
  if (cleanProject) {
    candidates.push(path.join(os.homedir(), 'Documents', 'project', cleanProject));
  }
  for (const dir of candidates) {
    const found = findGitDir(dir);
    if (found) return found.repoRoot;
  }
  for (const dir of candidates) {
    try {
      const resolved = path.resolve(dir);
      if (fs.statSync(resolved).isDirectory()) return resolved;
    } catch {}
  }
  return '';
}

async function resolveRepo({ repoRoot, projectName, title } = {}) {
  const candidates = [];
  if (repoRoot && typeof repoRoot === 'string') candidates.push(repoRoot);
  const idx = await loadWorkspaceIndex();
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanProject = typeof projectName === 'string' ? projectName.trim() : '';
  if (cleanTitle && idx.byTitle.has(cleanTitle)) candidates.push(idx.byTitle.get(cleanTitle));
  if (cleanProject && idx.byProject.has(cleanProject)) candidates.push(idx.byProject.get(cleanProject));
  if (cleanProject) {
    candidates.push(path.join(os.homedir(), 'Documents', 'project', cleanProject));
  }
  for (const dir of candidates) {
    const found = findGitDir(dir);
    if (found) return found;
  }
  return null;
}

function readHeadFast(gitDir) {
  try {
    const raw = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (raw.startsWith('ref:')) {
      const ref = raw.slice(4).trim();
      const prefix = 'refs/heads/';
      return {
        branch: ref.startsWith(prefix) ? ref.slice(prefix.length) : ref,
        detached: false,
      };
    }
    if (/^[0-9a-f]{7,40}$/i.test(raw)) {
      return { branch: raw.slice(0, 7), detached: true };
    }
  } catch {}
  return { branch: '', detached: false };
}

function formatTrack(track) {
  if (!track) return '';
  const ahead = /ahead\s+(\d+)/.exec(track)?.[1];
  const behind = /behind\s+(\d+)/.exec(track)?.[1];
  if (!ahead && !behind) return '';
  return `${behind || '0'}\u2193 ${ahead || '0'}\u2191`;
}

async function runGit(repoRoot, args, timeout = 8000) {
  const { stdout, stderr } = await execFileAsync('git', ['-C', repoRoot, ...args], {
    encoding: 'utf8',
    timeout,
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: true,
  });
  return { stdout: String(stdout || ''), stderr: String(stderr || '') };
}

export async function handleGitBranchAction(action, input = {}) {
  const repo = await resolveRepo(input);
  if (!repo) {
    return { ok: false, notGit: true, error: 'Git repository not found for current workspace' };
  }

  if (action === 'git-branch-current') {
    const head = readHeadFast(repo.gitDir);
    return { ok: true, repoRoot: repo.repoRoot, branch: head.branch, detached: head.detached };
  }

  if (action === 'git-branch-list') {
    const head = readHeadFast(repo.gitDir);
    try {
      const { stdout } = await runGit(repo.repoRoot, [
        'for-each-ref',
        '--sort=-committerdate',
        '--format=%(HEAD)%09%(refname:short)%09%(objectname:short)%09%(authorname)%09%(committerdate:relative)%09%(upstream:track)%09%(contents:subject)',
        'refs/heads',
      ]);
      const branches = [];
      for (const line of stdout.split('\n')) {
        if (!line) continue;
        const parts = line.split('\t');
        const [headMark, name, shortHash, author, relTime, track, ...subjParts] = parts;
        if (!name) continue;
        branches.push({
          isCurrent: headMark === '*',
          name,
          shortHash: shortHash || '',
          author: author || '',
          relTime: relTime || '',
          track: formatTrack(track || ''),
          subject: subjParts.join('\t').trim(),
        });
      }
      return { ok: true, repoRoot: repo.repoRoot, branch: head.branch, detached: head.detached, branches };
    } catch (err) {
      return { ok: false, repoRoot: repo.repoRoot, error: String(err?.stderr || err?.message || err).trim() };
    }
  }

  if (action === 'git-branch-checkout') {
    const name = typeof input.branch === 'string' ? input.branch.trim() : '';
    if (!name || name.startsWith('-')) {
      return { ok: false, error: 'Invalid branch name' };
    }
    try {
      await runGit(repo.repoRoot, ['checkout', name], 12000);
      const head = readHeadFast(repo.gitDir);
      return { ok: true, repoRoot: repo.repoRoot, branch: head.branch, detached: head.detached };
    } catch (err) {
      return { ok: false, error: String(err?.stderr || err?.message || err).trim() };
    }
  }

  if (action === 'git-branch-create') {
    const name = typeof input.branch === 'string' ? input.branch.trim() : '';
    const base = typeof input.base === 'string' ? input.base.trim() : '';
    if (!name || name.startsWith('-')) {
      return { ok: false, error: 'Invalid branch name' };
    }
    try {
      await runGit(repo.repoRoot, ['check-ref-format', '--branch', name], 4000);
    } catch {
      return { ok: false, error: `Invalid git branch name: ${name}` };
    }
    try {
      const args = base && !base.startsWith('-') ? ['checkout', '-b', name, base] : ['checkout', '-b', name];
      await runGit(repo.repoRoot, args, 12000);
      const head = readHeadFast(repo.gitDir);
      return { ok: true, repoRoot: repo.repoRoot, branch: head.branch, detached: head.detached };
    } catch (err) {
      return { ok: false, error: String(err?.stderr || err?.message || err).trim() };
    }
  }

  if (action === 'git-branch-checkout-detached') {
    const ref = typeof input.ref === 'string' && input.ref.trim() && !input.ref.trim().startsWith('-')
      ? input.ref.trim()
      : 'HEAD';
    try {
      await runGit(repo.repoRoot, ['checkout', '--detach', ref], 12000);
      const head = readHeadFast(repo.gitDir);
      return { ok: true, repoRoot: repo.repoRoot, branch: head.branch, detached: head.detached };
    } catch (err) {
      return { ok: false, error: String(err?.stderr || err?.message || err).trim() };
    }
  }

  return { ok: false, error: `Unknown git branch action: ${action}` };
}
