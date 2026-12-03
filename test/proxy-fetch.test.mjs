// proxy-fetch direct 模式防 OS 穿透与全局 epoch 缓存即时失效单测
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createProxyFetch,
  invalidateAllProxyFetchCaches,
} from '../sidecars/daemon/proxy-fetch.mjs';

function makeTmpDir(prefix = 'prism-proxy-fetch-') {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

const WIN_OS_PROXY_OUTPUT =
  '    ProxyEnable    REG_DWORD    0x1\r\n    ProxyServer    REG_SZ    127.0.0.1:9999\r\n';

test('proxyMode="direct" from caller config or getConfig returns null immediately without touching disk or OS proxy', async (t) => {
  const dir = makeTmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtFile = path.join(dir, 'obsidian-prism-thought.json');
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'custom', customProxyUrl: 'http://127.0.0.1:8888' }), 'utf8');

  let osCalls = 0;
  let diskReads = 0;
  const pfStatic = createProxyFetch({
    env: {},
    platform: 'win32',
    config: { proxyMode: 'direct' },
    thoughtConfigFile: thoughtFile,
    readFileFn: async (fp, enc) => { diskReads += 1; return fs.promises.readFile(fp, enc); },
    execFileAsyncFn: async () => { osCalls += 1; return WIN_OS_PROXY_OUTPUT; },
  });
  assert.equal(await pfStatic.resolveProxyForUrl('https://api.openai.com/v1/models'), null);
  assert.equal(diskReads, 0);
  assert.equal(osCalls, 0);

  let dynamicCfg = { proxyMode: 'direct' };
  const pfDynamic = createProxyFetch({
    env: {},
    platform: 'win32',
    getConfig: () => dynamicCfg,
    thoughtConfigFile: thoughtFile,
    readFileFn: async (fp, enc) => { diskReads += 1; return fs.promises.readFile(fp, enc); },
    execFileAsyncFn: async () => { osCalls += 1; return WIN_OS_PROXY_OUTPUT; },
  });
  assert.equal(await pfDynamic.resolveProxyForUrl('https://api.openai.com/v1/models'), null);
  assert.equal(diskReads, 0);
  assert.equal(osCalls, 0);

  dynamicCfg = { thoughtProxyEnabled: false };
  assert.equal(await pfDynamic.resolveProxyForUrl('https://api.openai.com/v1/models'), null);
  assert.equal(osCalls, 0);
});

test('proxyMode="direct" on disk blocks OS system proxy penetration even without caller getConfig', async (t) => {
  const dir = makeTmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtFile = path.join(dir, 'obsidian-prism-thought.json');
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'direct', customProxyUrl: 'http://127.0.0.1:7890' }), 'utf8');

  let osCalls = 0;
  const directCalls = [];
  const pf = createProxyFetch({
    env: {},
    platform: 'win32',
    thoughtConfigFile: thoughtFile,
    execFileAsyncFn: async () => { osCalls += 1; return WIN_OS_PROXY_OUTPUT; },
    directFetchFn: async (url, init) => {
      directCalls.push({ url, init });
      return { ok: true, status: 200, text: async () => 'direct-ok' };
    },
  });

  assert.equal(await pf.resolveProxyForUrl('https://api.github.com/releases/latest'), null);
  assert.equal(osCalls, 0, 'disk direct mode must not penetrate to OS system proxy');

  const res = await pf('https://api.github.com/releases/latest', { method: 'GET' });
  assert.equal(res.status, 200);
  assert.equal(directCalls.length, 1);
  assert.equal(osCalls, 0);
});

test('invalidateAllProxyFetchCaches immediately clears 30s TTL caches across all instances', async (t) => {
  const dir = makeTmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtFile = path.join(dir, 'obsidian-prism-thought.json');
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'custom', customProxyUrl: 'http://127.0.0.1:8101' }), 'utf8');

  let clock = 50_000;
  let osPort = 9101;
  let osCalls = 0;
  const makeInstance = () => createProxyFetch({
    env: {},
    platform: 'win32',
    thoughtConfigFile: thoughtFile,
    nowFn: () => clock,
    execFileAsyncFn: async () => {
      osCalls += 1;
      return `    ProxyEnable    REG_DWORD    0x1\r\n    ProxyServer    REG_SZ    127.0.0.1:${osPort}\r\n`;
    },
  });

  const pfA = makeInstance();
  const pfB = makeInstance();

  assert.equal((await pfA.resolveProxyForUrl('https://api.example.com/a'))?.port, 8101);
  assert.equal((await pfB.resolveProxyForUrl('https://api.example.com/b'))?.port, 8101);

  // Switch disk config to direct without advancing clock (within 30s TTL)
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'direct', customProxyUrl: '' }), 'utf8');
  assert.equal((await pfA.resolveProxyForUrl('https://api.example.com/a'))?.port, 8101, 'cached within 30s TTL before invalidation');

  // Global invalidation immediately flushes both instances
  invalidateAllProxyFetchCaches();
  assert.equal(await pfA.resolveProxyForUrl('https://api.example.com/a'), null);
  assert.equal(await pfB.resolveProxyForUrl('https://api.example.com/b'), null);
  assert.equal(osCalls, 0);

  // Switch to auto -> reads OS proxy 9101
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'auto', customProxyUrl: '' }), 'utf8');
  invalidateAllProxyFetchCaches();
  assert.equal((await pfA.resolveProxyForUrl('https://api.example.com/a'))?.port, 9101);
  assert.equal(osCalls, 1);

  // Change OS proxy port to 9102 and invalidate globally -> osProxyLoader is also flushed
  osPort = 9102;
  invalidateAllProxyFetchCaches();
  assert.equal((await pfA.resolveProxyForUrl('https://api.example.com/a'))?.port, 9102);
  assert.equal(osCalls, 2);

  // Per-instance clearCache also resets cleanly
  osPort = 9103;
  pfA.clearCache();
  assert.equal((await pfA.resolveProxyForUrl('https://api.example.com/a'))?.port, 9103);
  assert.equal(osCalls, 3);
});

test('invalidateAllProxyFetchCaches prevents stale in-flight disk load from poisoning cache', async (t) => {
  const dir = makeTmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtFile = path.join(dir, 'obsidian-prism-thought.json');

  let readCount = 0;
  let releaseFirstRead;
  const firstReadGate = new Promise((resolve) => { releaseFirstRead = resolve; });

  const pf = createProxyFetch({
    env: {},
    platform: 'linux',
    thoughtConfigFile: thoughtFile,
    nowFn: () => 10_000,
    readFileFn: async () => {
      readCount += 1;
      if (readCount === 1) {
        await firstReadGate;
        return JSON.stringify({ proxyMode: 'custom', customProxyUrl: 'http://127.0.0.1:7001' });
      }
      return JSON.stringify({ proxyMode: 'direct', customProxyUrl: '' });
    },
  });

  const firstPromise = pf.resolveProxyForUrl('https://api.example.com/1');
  // Invalidate while first read is still in-flight
  await new Promise((r) => setTimeout(r, 10));
  invalidateAllProxyFetchCaches();
  releaseFirstRead();

  const firstRes = await firstPromise;
  assert.equal(firstRes?.port, 7001);

  // Next resolution must NOT receive poisoned 7001 cache; must re-read fresh 'direct'
  const secondRes = await pf.resolveProxyForUrl('https://api.example.com/2');
  assert.equal(secondRes, null);
  assert.equal(readCount, 2);
});

test('proxyMode="direct" (via getConfig or disk thoughtConfigFile) wins BEFORE env HTTPS_PROXY / HTTP_PROXY / ALL_PROXY', async (t) => {
  const dir = makeTmpDir();
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtFile = path.join(dir, 'obsidian-prism-thought.json');
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'direct', customProxyUrl: 'http://127.0.0.1:8888' }), 'utf8');

  const envWithProxies = {
    HTTPS_PROXY: 'http://127.0.0.1:7777',
    HTTP_PROXY: 'http://127.0.0.1:7778',
    ALL_PROXY: 'socks5h://127.0.0.1:7779',
  };

  let directCalls = 0;
  // 1) Disk thoughtConfigFile proxyMode="direct" blocks env proxies
  const pfDiskDirect = createProxyFetch({
    env: envWithProxies,
    platform: 'linux',
    thoughtConfigFile: thoughtFile,
    directFetchFn: async () => {
      directCalls += 1;
      return { ok: true, status: 200 };
    },
  });
  assert.equal(await pfDiskDirect.resolveProxyForUrl('https://api.openai.com/v1/models'), null);
  assert.equal(await pfDiskDirect.resolveProxyForUrl('http://api.openai.com/v1/models'), null);
  await pfDiskDirect('https://api.openai.com/v1/models');
  assert.equal(directCalls, 1);

  // 2) getConfig() proxyMode="direct" blocks env proxies even if disk has custom
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'custom', customProxyUrl: 'http://127.0.0.1:8888' }), 'utf8');
  let mode = 'direct';
  const pfCfgDirect = createProxyFetch({
    env: envWithProxies,
    platform: 'linux',
    getConfig: () => ({ proxyMode: mode }),
    thoughtConfigFile: thoughtFile,
  });
  assert.equal(await pfCfgDirect.resolveProxyForUrl('https://api.openai.com/v1/models'), null);
  assert.equal(await pfCfgDirect.resolveProxyForUrl('http://api.openai.com/v1/models'), null);

  // 3) When proxyMode="custom" on disk (not direct), env proxy still wins over Ch5 customProxyUrl
  const pfDiskCustom = createProxyFetch({
    env: envWithProxies,
    platform: 'linux',
    thoughtConfigFile: thoughtFile,
  });
  assert.equal((await pfDiskCustom.resolveProxyForUrl('https://api.openai.com/v1/models'))?.port, 7777);
});
