import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { inspectGitRepoState, executeGitPullHotReload } from '../src/daemon/repo-update-coordinator.mjs';

test('inspectGitRepoState and executeGitPullHotReload inject active proxy env and honor proxyMode="direct"', async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-repo-proxy-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tmpDir, '.git'), { recursive: true });
  const thoughtFile = path.join(tmpDir, 'obsidian-prism-thought.json');

  const execCalls = [];
  const makeUpd = (env) => ({
    rootDir: tmpDir,
    gitRepoDir: tmpDir,
    _thoughtConfigFile: thoughtFile,
    _env: env,
    _suppressAutoDriftRestart: false,
    getCdp: () => ({ PLUGIN_VERSION: '1.0.9-beta.2', CHANNEL_REGISTRY: [], SYNC_ROOT_FILES: [], SYNC_SUBDIRS: [] }),
    resolveGitRepoDir: () => tmpDir,
    getSessions: () => new Map(),
    invokeRebuildBundle: () => {},
    _execGitFn: async (args, _cwd, _timeout, extraConfigs, envOverride) => {
      execCalls.push({ args, extraConfigs, envOverride });
      return '';
    },
  });

  // 1) custom proxy -> sets HTTP_PROXY/HTTPS_PROXY/ALL_PROXY on env without leaking into CLI args
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'custom', customProxyUrl: 'http://127.0.0.1:7890' }), 'utf8');
  const gitStateCustom = {
    isGitRepo: true,
    repoDir: tmpDir,
    repoPath: path.basename(tmpDir),
    branch: 'main',
    commit: 'abc1234',
    dirty: false,
    remoteName: 'origin',
    remoteUrl: 'https://github.com/RMvdesi/obsidian-prism.git',
    hasRemote: true,
    netGitCfg: ['-c', 'protocol.file.allow=never'],
  };
  await executeGitPullHotReload(makeUpd({}), gitStateCustom, 'pull');
  const pullCallCustom = execCalls.find((c) => c.args[0] === 'pull');
  assert.ok(pullCallCustom);
  assert.equal(pullCallCustom.envOverride?.HTTPS_PROXY, 'http://127.0.0.1:7890/');
  assert.equal(pullCallCustom.envOverride?.HTTP_PROXY, 'http://127.0.0.1:7890/');
  assert.equal(pullCallCustom.extraConfigs.some((f) => f.includes('7890')), false, 'proxy URL must not be exposed in CLI args');

  // 2) proxyMode === 'direct' -> strips inherited env proxies and sets -c http.proxy=
  execCalls.length = 0;
  fs.writeFileSync(thoughtFile, JSON.stringify({ proxyMode: 'direct', customProxyUrl: 'http://127.0.0.1:7890' }), 'utf8');
  const updDirect = makeUpd({ HTTP_PROXY: 'http://127.0.0.1:8888', https_proxy: 'http://127.0.0.1:8888' });
  await executeGitPullHotReload(updDirect, gitStateCustom, 'pull');
  const pullCallDirect = execCalls.find((c) => c.args[0] === 'pull');
  assert.ok(pullCallDirect);
  assert.equal(pullCallDirect.envOverride?.HTTP_PROXY, undefined);
  assert.equal(pullCallDirect.envOverride?.https_proxy, undefined);
  assert.ok(pullCallDirect.extraConfigs.includes('http.proxy='));

  // 3) inspectGitRepoState({ fetchRemote: true }) runs without error when mocked
  const st = await inspectGitRepoState({ ...updDirect, resolveGitRepoDir: () => null }, { fetchRemote: true });
  assert.equal(st.isGitRepo, false);
});
