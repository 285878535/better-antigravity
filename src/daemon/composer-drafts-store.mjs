// Ch25 输入框草稿磁盘存储（原子读-合并-写、串行写屏障、符号链接拒绝、原型污染过滤、容量淘汰）
// 仅依赖 node:* 与 ../utils/fs-safe.cjs（零外部依赖、零环依赖）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { writeFileAtomicAsync } from './fs-atomic.mjs';

const require = createRequire(import.meta.url);
const fsSafe = require('../utils/fs-safe.cjs');

export const DRAFTS_STORE_FILENAME = 'obsidian-prism-drafts.json';
export const DRAFTS_MAX_CHARS = 32768;
export const DRAFTS_MAX_ENTRIES = 80;
export const DRAFTS_MAX_FILE_BYTES = 1048576;
export const DRAFTS_SCHEMA_VERSION = 1;
export const DRAFTS_FORBIDDEN_KEYS = Object.freeze([
  '__proto__', 'constructor', 'prototype',
  '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__',
]);
const FORBIDDEN_SET = new Set(DRAFTS_FORBIDDEN_KEYS);
const SCOPE_RE = /^[A-Za-z0-9._:@+%\/-]{1,256}$/;
const CLIENT_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_CLIENT_REVS_PER_SCOPE = 8;

export function normalizeClientId(raw) {
  return typeof raw === 'string' && CLIENT_ID_RE.test(raw) ? raw : '';
}

export function resolveComposerDraftsStorePath() {
  return path.join(os.homedir(), '.gemini', 'config', DRAFTS_STORE_FILENAME);
}

function resolveTargetPath(options = {}) {
  const custom = options.filePath || options.storePath;
  return typeof custom === 'string' && custom.trim() ? path.resolve(custom.trim()) : resolveComposerDraftsStorePath();
}

export function normalizeScopeKey(raw) {
  const s = String(raw == null ? '' : raw).trim();
  return (!s || s.length > 256 || /[\u0000\r\n]/.test(s) || !SCOPE_RE.test(s)) ? '' : s;
}

export function normalizeDraftText(raw) {
  return String(raw == null ? '' : raw).replace(/\u0000/g, '').slice(0, DRAFTS_MAX_CHARS);
}

function emptyRecord() {
  return Object.create(null);
}

function safeEntries(obj) {
  const out = emptyRecord();
  if (!obj || typeof obj !== 'object') return out;
  for (const [key, value] of Object.entries(obj)) {
    if (FORBIDDEN_SET.has(key)) continue;
    const sk = normalizeScopeKey(key);
    if (!sk || !value || typeof value !== 'object') continue;
    const text = normalizeDraftText(value.text);
    if (!text) continue;
    const updatedAt = Number.isFinite(value.updatedAt) ? Number(value.updatedAt) : Date.now();
    out[sk] = { text, updatedAt };
  }
  return out;
}

function assertDirStat(st, dir) {
  if (st.isSymbolicLink() || !st.isDirectory()) {
    throw new Error(`Refusing symbolic link or non-directory drafts parent: ${dir}`);
  }
  return true;
}

function assertFileStat(st, filePath) {
  if (st.isSymbolicLink() || !st.isFile()) {
    throw new Error(`Refusing symbolic link or non-regular drafts file: ${filePath}`);
  }
  return st;
}

function rejectUnsafeDir(dir) {
  let st;
  try { st = fs.lstatSync(dir); } catch (err) {
    if (err && err.code === 'ENOENT') return false;
    throw err;
  }
  return assertDirStat(st, dir);
}

async function rejectUnsafeDirAsync(dir) {
  let st;
  try { st = await fs.promises.lstat(dir); } catch (err) {
    if (err && err.code === 'ENOENT') return false;
    throw err;
  }
  return assertDirStat(st, dir);
}

async function assertSafeRegularAsync(filePath, { checkRealpath = false } = {}) {
  const resolved = path.resolve(String(filePath || ''));
  const dir = path.dirname(resolved);
  let st;
  try { st = await fs.promises.lstat(resolved); } catch (err) {
    if (err && err.code === 'ENOENT') { await rejectUnsafeDirAsync(dir); return null; }
    throw err;
  }
  assertFileStat(st, filePath);
  await rejectUnsafeDirAsync(dir);
  if (checkRealpath) {
    try {
      const [real, realParent] = await Promise.all([fs.promises.realpath(resolved), fs.promises.realpath(dir)]);
      const expected = path.join(realParent, path.basename(resolved));
      if (fsSafe.normalizeFsComparePath(real) !== fsSafe.normalizeFsComparePath(expected)) {
        throw new Error(`Refusing reparse point or redirected file: ${resolved}`);
      }
    } catch (err) {
      if (err && /Refusing /.test(String(err.message || ''))) throw err;
    }
  }
  return st;
}

const DIRTY_STORE_REFS = new Set();
const FILE_WRITE_BARRIERS = new Map();
let beforeExitArmed = false;

const barrierKeyForPath = (filePath) => fsSafe.normalizeFsComparePath(filePath);
const hasActiveFileBarrier = (filePath) => FILE_WRITE_BARRIERS.has(barrierKeyForPath(filePath));

function enqueueFileBarrier(filePath, taskFn) {
  const key = barrierKeyForPath(filePath);
  const prev = FILE_WRITE_BARRIERS.get(key) || Promise.resolve();
  const run = prev.catch(() => {}).then(taskFn);
  const tracked = run.catch(() => {}).then(() => {
    if (FILE_WRITE_BARRIERS.get(key) === tracked) FILE_WRITE_BARRIERS.delete(key);
  });
  FILE_WRITE_BARRIERS.set(key, tracked);
  return run;
}

function onProcessBeforeExit() {
  beforeExitArmed = false;
  for (const ref of Array.from(DIRTY_STORE_REFS)) {
    const store = ref.deref();
    DIRTY_STORE_REFS.delete(ref);
    if (!store || store._disposed || !store._dirty) continue;
    try { store.flushSync(); } catch {}
  }
}

function syncBeforeExitRegistration() {
  if (DIRTY_STORE_REFS.size > 0 && !beforeExitArmed) {
    beforeExitArmed = true;
    process.once('beforeExit', onProcessBeforeExit);
  } else if (DIRTY_STORE_REFS.size === 0 && beforeExitArmed) {
    beforeExitArmed = false;
    process.removeListener('beforeExit', onProcessBeforeExit);
  }
}

function serializeEntries(entries) {
  const ordered = {};
  for (const key of Object.keys(entries).sort()) {
    ordered[key] = { text: entries[key].text, updatedAt: entries[key].updatedAt };
  }
  return JSON.stringify({ version: DRAFTS_SCHEMA_VERSION, entries: ordered });
}

function assertSafeExistingRegularNoSizeCap(filePath) {
  let st;
  try { st = fs.lstatSync(filePath); } catch (err) {
    if (err && err.code === 'ENOENT') return false;
    throw err;
  }
  assertFileStat(st, filePath);
  fsSafe.assertSafeRegularFileSync(filePath, Number.MAX_SAFE_INTEGER);
  return true;
}

export function purgeComposerDraftsFileSync(options = {}) {
  const target = resolveTargetPath(options);
  const dir = path.dirname(target);
  let st;
  try { st = fs.lstatSync(target); } catch (err) {
    if (err && err.code === 'ENOENT') { rejectUnsafeDir(dir); return { ok: true, existed: false, deleted: false }; }
    throw err;
  }
  assertFileStat(st, target);
  rejectUnsafeDir(dir);
  fs.unlinkSync(target);
  return { ok: true, existed: true, deleted: true };
}

export async function purgeComposerDraftsFileAsync(options = {}) {
  const target = resolveTargetPath(options);
  const dir = path.dirname(target);
  let st;
  try { st = await fs.promises.lstat(target); } catch (err) {
    if (err && err.code === 'ENOENT') { await rejectUnsafeDirAsync(dir); return { ok: true, existed: false, deleted: false }; }
    throw err;
  }
  assertFileStat(st, target);
  await rejectUnsafeDirAsync(dir);
  try {
    await fs.promises.unlink(target);
    return { ok: true, existed: true, deleted: true };
  } catch (err) {
    if (err && err.code === 'ENOENT') return { ok: true, existed: false, deleted: false };
    throw err;
  }
}

export class ComposerDraftsStore {
  constructor(options = {}) {
    this.filePath = resolveTargetPath(options);
    this.entries = emptyRecord();
    this._scopeRevs = new Map();
    this._pendingUpserts = new Map();
    this._pendingDeletes = new Map();
    this._opSeq = 0;
    this._loaded = false;
    this._diskMtimeMs = -1;
    this._diskSize = -1;
    this._dirty = false;
    this._flushTimer = null;
    this._flushSeq = 0;
    this._writeEpoch = 0;
    this._flushingPromise = null;
    this._loadPromise = null;
    this._batchPersist = null;
    this._activeOps = 0;
    this._idleWaiters = [];
    this._shuttingDown = false;
    this._lastKeepKey = '';
    this._disposed = false;
    this._selfRef = new WeakRef(this); this._awaitingPersist = false;
    this._debounceMs = Number.isFinite(options.debounceMs) && options.debounceMs >= 0 ? Number(options.debounceMs) : 350;
  }

  _beginAsyncOp() { this._activeOps += 1; }
  _endAsyncOp() {
    if (this._activeOps > 0) this._activeOps -= 1;
    if (this._activeOps === 0 && this._idleWaiters.length > 0) {
      for (const wake of this._idleWaiters.splice(0)) wake();
    }
  }

  _ensureBatchPersist() {
    if (!this._batchPersist || this._batchPersist.settled) {
      let resolve, reject;
      const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
      promise.catch(() => {});
      this._batchPersist = { promise, resolve, reject, settled: false };
    }
    return this._batchPersist;
  }

  _settleBatchPersist(batch, ok, payloadOrErr) {
    if (!batch || batch.settled) return;
    batch.settled = true;
    if (this._batchPersist === batch) { this._batchPersist = null; this._awaitingPersist = false; }
    if (ok) batch.resolve(payloadOrErr);
    else batch.reject(payloadOrErr);
  }

  waitForPersist() {
    if (this._batchPersist && !this._batchPersist.settled) {
      this._awaitingPersist = true; this._flushTimer?.ref?.();
      return this._batchPersist.promise;
    }
    if (this._flushingPromise) return this._flushingPromise;
    if (this._dirty) return this.flush();
    return Promise.resolve({ ok: true, flushed: false });
  }

  _clearFlushTimer() {
    if (this._flushTimer) { clearTimeout(this._flushTimer); this._flushTimer = null; }
  }

  _markDirty() {
    this._dirty = true;
    if (!this._disposed) {
      DIRTY_STORE_REFS.add(this._selfRef);
      syncBeforeExitRegistration();
    }
  }

  _clearDirty() {
    this._dirty = false;
    DIRTY_STORE_REFS.delete(this._selfRef);
    syncBeforeExitRegistration();
  }

  _resetState(reason, { resetDiskStat = false } = {}) {
    this._clearFlushTimer();
    this._writeEpoch += 1;
    this._flushSeq += 1;
    this._pendingUpserts.clear();
    this._pendingDeletes.clear();
    this.entries = emptyRecord();
    this._scopeRevs.clear();
    this._lastKeepKey = '';
    if (resetDiskStat) { this._diskMtimeMs = -1; this._diskSize = -1; }
    this._loaded = true;
    this._clearDirty();
    if (reason) this._settleBatchPersist(this._batchPersist, false, new Error(reason));
  }

  _scheduleDebouncedFlush() {
    this._clearFlushTimer();
    if (this._disposed) return;
    this._ensureBatchPersist();
    this._flushTimer = setTimeout(() => {
      this._flushTimer = null;
      this.flush().catch(() => {});
    }, this._debounceMs);
    if (!this._awaitingPersist) this._flushTimer.unref?.();
  }

  _trimMaxEntriesInMemory(entries, keepKey) {
    const keys = Object.keys(entries);
    if (keys.length <= DRAFTS_MAX_ENTRIES) return;
    const ordered = keys
      .filter((k) => k !== keepKey)
      .sort((a, b) => (entries[a].updatedAt || 0) - (entries[b].updatedAt || 0) || (a < b ? -1 : 1));
    const maxOthers = keepKey && Object.prototype.hasOwnProperty.call(entries, keepKey)
      ? DRAFTS_MAX_ENTRIES - 1 : DRAFTS_MAX_ENTRIES;
    while (ordered.length > maxOthers) delete entries[ordered.shift()];
  }

  async _readDiskEntriesAsync() {
    const st = await assertSafeRegularAsync(this.filePath, { checkRealpath: true });
    if (!st) return { entries: emptyRecord(), mtimeMs: -1, size: -1 };
    if (st.size > DRAFTS_MAX_FILE_BYTES) return { entries: emptyRecord(), mtimeMs: st.mtimeMs, size: st.size };
    let parsed = null;
    try {
      parsed = JSON.parse((await fs.promises.readFile(this.filePath, 'utf8')).replace(/^\uFEFF/, ''));
    } catch { parsed = null; }
    return { entries: parsed ? safeEntries(parsed.entries) : emptyRecord(), mtimeMs: st.mtimeMs, size: st.size };
  }

  async _isExternalDiskChangedAsync() {
    const startEpoch = this._writeEpoch;
    const st = await assertSafeRegularAsync(this.filePath);
    if (this._disposed || this._writeEpoch !== startEpoch || this._dirty) return false;
    if (!st) {
      if (!this._loaded || this._diskMtimeMs !== -1 || this._diskSize !== -1) {
        this.entries = emptyRecord();
        this._diskMtimeMs = -1; this._diskSize = -1; this._loaded = true;
        return true;
      }
      return false;
    }
    if (this._loaded && st.mtimeMs === this._diskMtimeMs && st.size === this._diskSize) return false;
    if (st.size > DRAFTS_MAX_FILE_BYTES) {
      this.entries = emptyRecord();
      this._diskMtimeMs = st.mtimeMs; this._diskSize = st.size; this._loaded = true;
      return true;
    }
    await assertSafeRegularAsync(this.filePath, { checkRealpath: true });
    let parsed = null;
    try {
      parsed = JSON.parse((await fs.promises.readFile(this.filePath, 'utf8')).replace(/^\uFEFF/, ''));
    } catch { parsed = null; }
    if (this._disposed || this._writeEpoch !== startEpoch || this._dirty) return false;
    this.entries = parsed ? safeEntries(parsed.entries) : emptyRecord();
    this._diskMtimeMs = st.mtimeMs; this._diskSize = st.size; this._loaded = true;
    return true;
  }

  _ensureLoadedAsync({ checkExternal = false } = {}) {
    if (this._loaded && (this._dirty || !checkExternal)) return Promise.resolve(false);
    if (this._loadPromise) return this._loadPromise;
    this._loadPromise = this._isExternalDiskChangedAsync().finally(() => { this._loadPromise = null; });
    return this._loadPromise;
  }

  _resolveClientRevKey(clientId) {
    return normalizeClientId(clientId) || '__default__';
  }

  _isStaleRev(scopeKey, clientId, rev) {
    if (!(Number.isSafeInteger(rev) && rev > 0)) return false;
    const clientMap = this._scopeRevs.get(scopeKey);
    return Boolean(clientMap && rev < (clientMap.get(this._resolveClientRevKey(clientId)) || 0));
  }

  _recordClientRev(scopeKey, clientId, rev) {
    if (!(Number.isSafeInteger(rev) && rev > 0)) return;
    let clientMap = this._scopeRevs.get(scopeKey);
    if (!clientMap) { clientMap = new Map(); this._scopeRevs.set(scopeKey, clientMap); }
    const clientKey = this._resolveClientRevKey(clientId);
    const prev = clientMap.get(clientKey) || 0;
    clientMap.set(clientKey, rev > prev ? rev : prev);
    while (clientMap.size > MAX_CLIENT_REVS_PER_SCOPE) {
      const oldestKey = clientMap.keys().next().value;
      if (oldestKey === undefined) break;
      clientMap.delete(oldestKey);
    }
  }

  _readDisk() {
    const dir = path.dirname(this.filePath);
    let st;
    try { st = fs.lstatSync(this.filePath); } catch (err) {
      if (err && err.code === 'ENOENT') { rejectUnsafeDir(dir); return { version: DRAFTS_SCHEMA_VERSION, entries: emptyRecord() }; }
      throw err;
    }
    assertFileStat(st, this.filePath);
    rejectUnsafeDir(dir);
    if (st.size > DRAFTS_MAX_FILE_BYTES) return { version: DRAFTS_SCHEMA_VERSION, entries: emptyRecord() };
    try {
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8').replace(/^\uFEFF/, ''));
      return { version: DRAFTS_SCHEMA_VERSION, entries: safeEntries(parsed && parsed.entries) };
    } catch {
      return { version: DRAFTS_SCHEMA_VERSION, entries: emptyRecord() };
    }
  }

  _enforceLimits(entries, keepKey) {
    const ordered = Object.keys(entries)
      .filter((k) => k !== keepKey)
      .sort((a, b) => (entries[a].updatedAt || 0) - (entries[b].updatedAt || 0) || (a < b ? -1 : 1));
    if (keepKey && Object.prototype.hasOwnProperty.call(entries, keepKey)) ordered.push(keepKey);
    while (ordered.length > DRAFTS_MAX_ENTRIES) delete entries[ordered.shift()];
    let json = serializeEntries(entries);
    while (Buffer.byteLength(json, 'utf8') > DRAFTS_MAX_FILE_BYTES && ordered.length > 1) {
      delete entries[ordered.shift()];
      json = serializeEntries(entries);
    }
    return json;
  }

  _commit(entries, keepKey) {
    const json = this._enforceLimits(entries, keepKey);
    rejectUnsafeDir(path.dirname(this.filePath));
    assertSafeExistingRegularNoSizeCap(this.filePath);
    fsSafe.writeFileAtomicNoSymlinkSync(this.filePath, json, {
      mkdir: true, mode: 0o600, maxBytes: DRAFTS_MAX_FILE_BYTES, checkExistingRegular: false,
    });
    this.entries = entries;
    this._loaded = true;
    this._clearDirty();
    try {
      const st = fs.lstatSync(this.filePath);
      this._diskMtimeMs = st.mtimeMs; this._diskSize = st.size;
    } catch {}
    return { version: DRAFTS_SCHEMA_VERSION, entries, json };
  }

  async _commitAsync(entries, keepKey, iterEpoch) {
    if (this._disposed || this._writeEpoch !== iterEpoch) return { aborted: true, entries, json: '' };
    const json = this._enforceLimits(entries, keepKey);
    const dir = path.dirname(this.filePath);
    await rejectUnsafeDirAsync(dir);
    await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
    await rejectUnsafeDirAsync(dir);
    await assertSafeRegularAsync(this.filePath, { checkRealpath: true });
    const wrote = await writeFileAtomicAsync(this.filePath, json, {
      mode: 0o600,
      shouldAbort: () => this._disposed || this._writeEpoch !== iterEpoch,
    });
    if (!wrote) return { aborted: true, entries, json };
    let mtimeMs = -1, size = -1;
    try {
      const st = await fs.promises.lstat(this.filePath);
      if (!st.isSymbolicLink() && st.isFile()) { mtimeMs = st.mtimeMs; size = st.size; }
    } catch {}
    return { aborted: false, entries, json, mtimeMs, size };
  }

  async _runFlushLoop() {
    let flushed = false;
    while (this._dirty && !this._disposed) {
      let stepError = null;
      await enqueueFileBarrier(this.filePath, async () => {
        if (this._disposed || !this._dirty) return;
        const iterEpoch = this._writeEpoch;
        const batch = this._batchPersist;
        if (batch && this._batchPersist === batch) this._batchPersist = null;
        const upSnap = new Map(Array.from(this._pendingUpserts, ([k, v]) => [k, { ...v }]));
        const delSnap = new Map(Array.from(this._pendingDeletes, ([k, v]) => [k, { ...v }]));
        const keepKey = this._lastKeepKey || '';
        if (upSnap.size === 0 && delSnap.size === 0) {
          this._clearDirty();
          this._settleBatchPersist(batch, true, { ok: true, flushed });
          return;
        }
        try {
          const disk = await this._readDiskEntriesAsync();
          if (this._disposed || this._writeEpoch !== iterEpoch) {
            this._settleBatchPersist(batch, false, new Error(this._disposed ? 'store_disposed' : 'store_cleared'));
            return;
          }
          const merged = safeEntries(disk.entries);
          for (const k of delSnap.keys()) delete merged[k];
          for (const [k, v] of upSnap) merged[k] = { text: v.text, updatedAt: v.updatedAt };
          const committed = await this._commitAsync(merged, keepKey, iterEpoch);
          if (committed.aborted || this._disposed || this._writeEpoch !== iterEpoch) {
            this._settleBatchPersist(batch, false, new Error(this._disposed ? 'store_disposed' : 'store_cleared'));
            return;
          }
          for (const [k, v] of upSnap) if (this._pendingUpserts.get(k)?.opSeq === v.opSeq) this._pendingUpserts.delete(k);
          for (const [k, v] of delSnap) if (this._pendingDeletes.get(k)?.opSeq === v.opSeq) this._pendingDeletes.delete(k);
          const nextMem = safeEntries(committed.entries);
          for (const k of this._pendingDeletes.keys()) delete nextMem[k];
          for (const [k, v] of this._pendingUpserts) nextMem[k] = { text: v.text, updatedAt: v.updatedAt };
          if (this._lastKeepKey) this._trimMaxEntriesInMemory(nextMem, this._lastKeepKey);
          this.entries = nextMem;
          if (committed.mtimeMs >= 0) { this._diskMtimeMs = committed.mtimeMs; this._diskSize = committed.size; }
          this._loaded = true;
          flushed = true;
          if (this._pendingUpserts.size === 0 && this._pendingDeletes.size === 0) this._clearDirty();
          this._settleBatchPersist(batch, true, { ok: true, flushed: true });
        } catch (err) {
          this._settleBatchPersist(batch, false, err);
          this._settleBatchPersist(this._batchPersist, false, err);
          stepError = err;
        }
      });
      if (stepError) throw stepError;
    }
    return { ok: true, flushed };
  }

  flush() {
    this._clearFlushTimer();
    if (this._flushingPromise) return this._flushingPromise;
    if (!this._dirty) return Promise.resolve({ ok: true, flushed: false });
    this._flushingPromise = this._runFlushLoop().finally(() => { this._flushingPromise = null; });
    return this._flushingPromise;
  }

  flushSync() {
    this._clearFlushTimer();
    if (!this._dirty) return { ok: true, flushed: false };
    this._writeEpoch += 1;
    this._flushSeq += 1;
    try {
      const disk = this._readDisk();
      const merged = safeEntries(disk.entries);
      for (const k of this._pendingDeletes.keys()) delete merged[k];
      for (const [k, v] of this._pendingUpserts) merged[k] = { text: v.text, updatedAt: v.updatedAt };
      this._commit(merged, this._lastKeepKey || '');
      this._pendingUpserts.clear();
      this._pendingDeletes.clear();
      this._settleBatchPersist(this._batchPersist, true, { ok: true, flushed: true });
      return { ok: true, flushed: true };
    } catch (err) {
      this._settleBatchPersist(this._batchPersist, false, err);
      throw err;
    }
  }

  dispose({ flush = true } = {}) {
    if (this._disposed) return;
    this._clearFlushTimer();
    if (flush && this._dirty) {
      this.flushSync();
    } else {
      this._writeEpoch += 1;
      this._pendingUpserts.clear();
      this._pendingDeletes.clear();
      this._clearDirty();
      this._settleBatchPersist(this._batchPersist, false, new Error('store_disposed'));
    }
    this._disposed = true;
  }

  async shutdown() {
    if (this._disposed) {
      if (this._flushingPromise) { try { await this._flushingPromise; } catch {} }
      return { ok: true, flushed: false };
    }
    this._shuttingDown = true;
    try {
      while (this._activeOps > 0) await new Promise((r) => this._idleWaiters.push(r));
      this._clearFlushTimer();
      let res = { ok: true, flushed: false };
      if (this._dirty || this._flushingPromise) res = await this.flush();
      this._disposed = true;
      this._clearDirty();
      return res;
    } catch (err) {
      this._disposed = true;
      this._clearDirty();
      throw err;
    } finally {
      this._shuttingDown = false;
    }
  }

  disableAndPurgeAsync({ dispose = true } = {}) {
    if (dispose) this._disposed = true;
    this._resetState(dispose ? 'store_disposed' : 'store_purged', { resetDiskStat: true });
    if (!this._flushingPromise && !hasActiveFileBarrier(this.filePath)) {
      return Promise.resolve(purgeComposerDraftsFileSync({ filePath: this.filePath }));
    }
    const myEpoch = this._writeEpoch;
    return enqueueFileBarrier(this.filePath, async () => {
      if (this._flushingPromise) { try { await this._flushingPromise; } catch {} }
      if (!dispose && this._writeEpoch !== myEpoch) return { ok: true, aborted: true, deleted: false };
      return purgeComposerDraftsFileAsync({ filePath: this.filePath });
    });
  }

  async loadAsync(scopeKey) {
    if (this._disposed || this._shuttingDown) return { ok: false, error: 'store_disposed', text: '', found: false };
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key', text: '', found: false };
    const opEpoch = this._writeEpoch;
    await this._ensureLoadedAsync({ checkExternal: true });
    if (this._disposed || this._writeEpoch !== opEpoch) {
      return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared', text: '', found: false };
    }
    const hit = Object.prototype.hasOwnProperty.call(this.entries, sk) ? this.entries[sk] : null;
    return { ok: true, scopeKey: sk, text: hit ? hit.text : '', updatedAt: hit ? hit.updatedAt : 0, found: Boolean(hit) };
  }

  _queueAsyncDeleteDelta(sk, rev, clientId, existed) {
    if (existed) {
      delete this.entries[sk];
      this._pendingUpserts.delete(sk);
      this._pendingDeletes.set(sk, { opSeq: ++this._opSeq });
      if (this._lastKeepKey === sk) this._lastKeepKey = '';
      this._markDirty();
      this._flushSeq += 1;
      this._scheduleDebouncedFlush();
    }
    this._recordClientRev(sk, clientId, rev);
  }

  async _existsOnDiskWhenDirtyAsync(sk) {
    if (Object.prototype.hasOwnProperty.call(this.entries, sk)) return true;
    if (!this._dirty) return false;
    try { return Object.prototype.hasOwnProperty.call((await this._readDiskEntriesAsync()).entries, sk); } catch { return false; }
  }

  async upsertAsync(scopeKey, text, updatedAt, rev, clientId) {
    if (this._disposed || this._shuttingDown) return { ok: false, error: 'store_disposed' };
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key' };
    if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk };
    const opEpoch = this._writeEpoch;
    this._beginAsyncOp();
    try {
      await this._ensureLoadedAsync();
      if (this._disposed || this._writeEpoch !== opEpoch) {
        return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared' };
      }
      if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk };
      const clean = normalizeDraftText(text);
      if (!clean) {
        const existed = await this._existsOnDiskWhenDirtyAsync(sk);
        if (this._disposed || this._writeEpoch !== opEpoch) {
          return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared' };
        }
        this._queueAsyncDeleteDelta(sk, rev, clientId, existed);
        return { ok: true, scopeKey: sk, deleted: true, count: Object.keys(this.entries).length };
      }
      const ts = Number.isFinite(updatedAt) ? Number(updatedAt) : Date.now();
      this.entries[sk] = { text: clean, updatedAt: ts };
      this._pendingDeletes.delete(sk);
      this._pendingUpserts.set(sk, { text: clean, updatedAt: ts, opSeq: ++this._opSeq });
      this._trimMaxEntriesInMemory(this.entries, sk);
      this._lastKeepKey = sk;
      this._recordClientRev(sk, clientId, rev);
      this._markDirty();
      this._flushSeq += 1;
      this._scheduleDebouncedFlush();
      return { ok: true, scopeKey: sk, deleted: false, updatedAt: ts, count: Object.keys(this.entries).length };
    } finally { this._endAsyncOp(); }
  }

  async deleteAsync(scopeKey, rev, clientId) {
    if (this._disposed || this._shuttingDown) return { ok: false, error: 'store_disposed', deleted: false };
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key' };
    if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk, deleted: false };
    const opEpoch = this._writeEpoch;
    this._beginAsyncOp();
    try {
      await this._ensureLoadedAsync({ checkExternal: !this._dirty });
      if (this._disposed || this._writeEpoch !== opEpoch) {
        return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared', deleted: false };
      }
      if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk, deleted: false };
      const existed = await this._existsOnDiskWhenDirtyAsync(sk);
      if (this._disposed || this._writeEpoch !== opEpoch) {
        return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared', deleted: false };
      }
      this._queueAsyncDeleteDelta(sk, rev, clientId, existed);
      return { ok: true, scopeKey: sk, deleted: existed };
    } finally { this._endAsyncOp(); }
  }

  async clearAsync() {
    if (this._disposed || this._shuttingDown) return { ok: false, error: 'store_disposed' };
    this._resetState('store_cleared');
    const myEpoch = this._writeEpoch;
    return enqueueFileBarrier(this.filePath, async () => {
      if (this._disposed || this._writeEpoch !== myEpoch) {
        return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared' };
      }
      const committed = await this._commitAsync(emptyRecord(), '', myEpoch);
      if (committed.aborted || this._disposed || this._writeEpoch !== myEpoch) {
        return { ok: false, error: this._disposed ? 'store_disposed' : 'store_cleared' };
      }
      if (committed.mtimeMs >= 0) { this._diskMtimeMs = committed.mtimeMs; this._diskSize = committed.size; }
      return { ok: true, count: Object.keys(this.entries).length };
    });
  }

  load(scopeKey) {
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key', text: '', found: false };
    if (this._dirty) this.flushSync();
    const disk = this._readDisk();
    this.entries = disk.entries;
    this._loaded = true;
    const hit = Object.prototype.hasOwnProperty.call(disk.entries, sk) ? disk.entries[sk] : null;
    return { ok: true, scopeKey: sk, text: hit ? hit.text : '', updatedAt: hit ? hit.updatedAt : 0, found: Boolean(hit) };
  }

  upsert(scopeKey, text, updatedAt, rev, clientId) {
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key' };
    if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk };
    if (this._dirty) this.flushSync();
    this._clearFlushTimer();
    this._writeEpoch += 1;
    this._flushSeq += 1;
    const entries = this._readDisk().entries;
    const clean = normalizeDraftText(text);
    if (!clean) {
      if (Object.prototype.hasOwnProperty.call(entries, sk)) delete entries[sk];
      const committed = this._commit(entries, sk);
      this._recordClientRev(sk, clientId, rev);
      return { ok: true, scopeKey: sk, deleted: true, count: Object.keys(committed.entries).length };
    }
    const ts = Number.isFinite(updatedAt) ? Number(updatedAt) : Date.now();
    entries[sk] = { text: clean, updatedAt: ts };
    const committed = this._commit(entries, sk);
    this._recordClientRev(sk, clientId, rev);
    return { ok: true, scopeKey: sk, deleted: false, updatedAt: ts, count: Object.keys(committed.entries).length };
  }

  delete(scopeKey, rev, clientId) {
    const sk = normalizeScopeKey(scopeKey);
    if (!sk) return { ok: false, error: 'invalid_scope_key' };
    if (this._isStaleRev(sk, clientId, rev)) return { ok: true, stale: true, scopeKey: sk, deleted: false };
    if (this._dirty) this.flushSync();
    this._clearFlushTimer();
    this._writeEpoch += 1;
    this._flushSeq += 1;
    const disk = this._readDisk();
    const existed = Object.prototype.hasOwnProperty.call(disk.entries, sk);
    if (existed) { delete disk.entries[sk]; this._commit(disk.entries, ''); }
    else { this.entries = disk.entries; this._loaded = true; }
    this._recordClientRev(sk, clientId, rev);
    return { ok: true, scopeKey: sk, deleted: existed };
  }

  clear() {
    this._clearFlushTimer();
    this._writeEpoch += 1;
    this._flushSeq += 1;
    this._pendingUpserts.clear();
    this._pendingDeletes.clear();
    this._readDisk();
    const committed = this._commit(emptyRecord(), '');
    this._scopeRevs.clear();
    this._lastKeepKey = '';
    this._settleBatchPersist(this._batchPersist, false, new Error('store_cleared'));
    return { ok: true, count: Object.keys(committed.entries).length };
  }

  purgeDraftsSync() {
    this._resetState('store_purged', { resetDiskStat: true });
    const res = purgeComposerDraftsFileSync({ filePath: this.filePath });
    if (hasActiveFileBarrier(this.filePath)) {
      const myEpoch = this._writeEpoch;
      enqueueFileBarrier(this.filePath, async () => {
        if (!this._dirty && this._writeEpoch === myEpoch) await purgeComposerDraftsFileAsync({ filePath: this.filePath });
      }).catch(() => {});
    }
    return res;
  }

  getStats() {
    const keys = Object.keys(this.entries);
    return { filePath: this.filePath, count: keys.length, scopeKeys: keys };
  }
}

export function createComposerDraftsStore(options = {}) {
  return new ComposerDraftsStore(options);
}
