import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { ChannelServiceManager } from '../src/daemon/channel-services.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { PRISM_DOCK_BINDING, SUGGESTER_BINDING, THOUGHT_BINDING } from '../src/daemon/constants.mjs';
import { ThoughtTranslatorService } from '../vendor/thought-translator/translator-service.mjs';
import { createPromptSuggesterService } from '../vendor/prompt-suggester/suggester-service.mjs';

import {
  DEFAULT_LLM_PROFILES_FILENAME,
  LEGACY_THOUGHT_FILENAME,
  LEGACY_SUGGESTER_FILENAME,
  LlmProfilesService,
  createLlmProfilesService,
  maskApiKey,
  redactProfileSecrets,
  validateOutboundProfileUrl,
} from '../src/daemon/llm-profiles-service.mjs';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const { PROTECTED_USER_PATHS, isProtectedUserPath } = require(path.join(ROOT, 'src', 'platform', 'install-manifest.cjs'));

function mkTmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('legacy RPC saves refresh Dock state and a Dock save reloads both legacy services across config directories', async (t) => {
  const baseDir = mkTmp('prism-llm-rpc-');
  const legacyConfigDir = path.join(baseDir, 'legacy');
  fs.mkdirSync(legacyConfigDir);
  const thoughtService = new ThoughtTranslatorService({ configFile: path.join(legacyConfigDir, LEGACY_THOUGHT_FILENAME) });
  const suggesterService = createPromptSuggesterService({ configDir: legacyConfigDir, translatorService: thoughtService });
  const services = new ChannelServiceManager({ thoughtService, suggesterService });
  t.after(async () => { await services.disposeAll(); fs.rmSync(baseDir, { recursive: true, force: true }); });
  const evals = [];
  const entry = {
    mainFrameId: 'main', sidebarHostVerified: true, sidebarHostContextId: 1,
    contextFrames: new Map([[1, { frameId: 'main', isDefault: true, type: 'default' }]]),
    session: { send: async (_method, params) => { evals.push(params.expression); } },
  };
  const rpc = new RpcDispatcher({
    sessionRegistry: { sessions: new Map([[1, entry]]) },
    channelOrchestrator: { _rootDir: baseDir, isRunning: () => true, services,
      ensureThoughtService: () => services.ensureThoughtService(),
      ensureSuggesterService: () => services.ensureSuggesterService() },
  });
  rpc.legacyConfigDir = legacyConfigDir;
  const call = (name, action, payload = {}) => rpc.handleBindingCall(entry, {
    name, payload: JSON.stringify({ id: 1, action, payload, input: payload }), executionContextId: 1,
  });
  const profile = { id: 'legacy-test', baseUrl: 'https://example.com/v1', apiKey: 'test-key-secret', model: 'old-model' };
  await call(THOUGHT_BINDING, 'save-config', { profiles: [profile], activeProfileId: profile.id });
  await call(SUGGESTER_BINDING, 'save-config', { enabled: true, activeProfileId: profile.id });
  const state = await call(PRISM_DOCK_BINDING, 'llm-state');
  assert.equal(state.bindings.thought.profileId, profile.id);
  assert.equal(state.bindings.suggester.enabled, true);
  assert.equal(state.profiles[0].apiKey, 'tes****ret');
  assert.ok(evals.some((expr) => expr.includes('__agPrismDock.sync()')));
  const saved = await call(PRISM_DOCK_BINDING, 'llm-save-profile', { ...profile, model: 'new-model', apiKey: 'new-test-key' });
  assert.equal(saved.ok, true);
  assert.equal(thoughtService.loadStore().profiles[0].apiKey, 'new-test-key');
  assert.equal(thoughtService.loadStore().profiles[0].model, 'new-model');
  assert.equal(suggesterService.getConfigSync().activeProfileId, profile.id);
  const bindings = await call(PRISM_DOCK_BINDING, 'llm-save-bindings', { thought: { modelOverride: 'translation-only' } });
  assert.equal(bindings.ok, true);
  assert.equal(thoughtService.loadStore().profiles[0].model, 'translation-only');
  assert.equal((await suggesterService.getPublicState()).backend.model, 'new-model');
  assert.ok(evals.some((expr) => expr.includes('__prismThoughtUiHandle?.reloadConfig')));
  assert.ok(evals.every((expr) => !expr.includes('new-test-key') && !expr.includes('test-key-secret')));
});

test('首次加载无感迁移旧版 multi-profile thought + suggester 配置且绝不删除旧文件', () => {
  const dir = mkTmp('prism-llm-mig-multi-');
  try {
    const legacyThoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
    const legacySugPath = path.join(dir, LEGACY_SUGGESTER_FILENAME);
    const thoughtRaw = JSON.stringify(
      {
        version: 1,
        proxyMode: 'direct',
        activeProfileId: 'gem',
        profiles: [
          {
            id: 'openai',
            name: 'OpenAI Main',
            baseUrl: 'https://api.openai.com/v1',
            apiKey: 'sk-openai-legacy-secret-111111',
            model: 'gpt-4o-mini',
          },
          {
            id: 'gem',
            name: 'Gemini Cloud',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            apiKey: 'AIzaSyLegacyGeminiKey1234567890',
            model: 'gemini-2.5-flash',
          },
        ],
      },
      null,
      2
    );
    const sugRaw = JSON.stringify(
      {
        version: 1,
        enabled: true,
        activeProfileId: 'openai',
        modelsByProfile: {
          openai: 'gpt-4.1-nano',
        },
      },
      null,
      2
    );
    fs.writeFileSync(legacyThoughtPath, thoughtRaw, 'utf8');
    fs.writeFileSync(legacySugPath, sugRaw, 'utf8');

    const svc = createLlmProfilesService({ configDir: dir });
    const state = svc.getSanitizedState();

    // 1) 两个旧 profile 均正确迁移且推断协议/代理
    assert.equal(state.profiles.length, 2);
    const pOpenai = state.profiles.find((p) => p.id === 'openai');
    const pGem = state.profiles.find((p) => p.id === 'gem');
    assert.ok(pOpenai && pGem);
    assert.equal(pOpenai.protocol, 'openai-compat');
    assert.equal(pOpenai.defaultModel, 'gpt-4o-mini');
    assert.equal(pOpenai.useProxy, false);
    assert.equal(pOpenai.hasApiKey, true);
    assert.ok(pOpenai.apiKey.includes('****'));
    assert.equal(pOpenai.apiKey.includes('legacy-secret'), false);

    assert.equal(pGem.protocol, 'gemini');
    assert.equal(pGem.defaultModel, 'gemini-2.5-flash');
    assert.equal(pGem.hasApiKey, true);

    // 2) bindings 正确映射 thought 与 suggester
    assert.equal(state.bindings.thought.mode, 'llm');
    assert.equal(state.bindings.thought.profileId, 'gem');
    assert.equal(state.bindings.suggester.enabled, true);
    assert.equal(state.bindings.suggester.profileId, 'openai');
    assert.equal(state.bindings.suggester.modelOverride, 'gpt-4.1-nano');
    assert.equal(state.bindings.promptEnhancer.enabled, false);
    assert.deepEqual(pGem.usedBy, ['thought']);
    assert.deepEqual(pOpenai.usedBy, ['suggester']);

    // 3) 自动落盘新文件，且旧文件完好无损未删除
    const newPath = path.join(dir, DEFAULT_LLM_PROFILES_FILENAME);
    assert.equal(fs.existsSync(newPath), true);
    assert.equal(fs.readFileSync(legacyThoughtPath, 'utf8'), thoughtRaw);
    assert.equal(fs.readFileSync(legacySugPath, 'utf8'), sugRaw);

    // 4) 真实密文通过内部接口可读取
    assert.equal(svc.getProfileSecret('openai')?.apiKey, 'sk-openai-legacy-secret-111111');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('legacy LLM settings import changed files and mirror new profile credentials without dropping custom fields', () => {
  const dir = mkTmp('prism-llm-bidirectional-');
  try {
    const thoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
    const suggesterPath = path.join(dir, LEGACY_SUGGESTER_FILENAME);
    fs.writeFileSync(thoughtPath, JSON.stringify({
      mode: 'llm',
      activeProfileId: 'thought-main',
      customPrompt: 'retain this template',
      profiles: [{ id: 'thought-main', name: 'Thought', baseUrl: 'https://api.example.com/v1', apiKey: 'old-secret-key-111', model: 'old-model', customField: 'keep' }],
    }, null, 2));
    fs.writeFileSync(suggesterPath, JSON.stringify({
      enabled: true,
      activeProfileId: 'suggest-main',
      modelsByProfile: { 'suggest-main': 'suggest-old-model' },
      triggerRules: ['keep'],
      profiles: [{ id: 'suggest-main', baseUrl: 'https://api.example.net/v1', apiKey: 'suggest-secret-key-222', model: 'suggest-old-model' }],
    }, null, 2));

    let reloads = 0;
    const svc = createLlmProfilesService({ configDir: dir, onLegacyConfigSynced: () => { reloads += 1; } });
    const imported = svc.getSanitizedState();
    assert.equal(imported.profiles.length, 2);
    assert.equal(imported.bindings.thought.mode, 'llm');
    assert.equal(imported.bindings.suggester.enabled, true);
    assert.equal(imported.profiles.find((profile) => profile.id === 'thought-main').legacyOrigin, 'thought');
    assert.equal(imported.profiles.find((profile) => profile.id === 'suggest-main').legacyOrigin, 'suggester');
    assert.equal(imported.profiles.find((profile) => profile.id === 'thought-main').apiKey, 'old****111');
    assert.equal(fs.readFileSync(thoughtPath, 'utf8').includes('retain this template'), true);

    const saved = svc.saveProfile({
      id: 'thought-main', name: 'Thought', baseUrl: 'https://api.example.com/v1',
      apiKey: 'new-plain-key-333', defaultModel: 'new-model', protocol: 'openai-compat', timeoutMs: 9000, useProxy: false,
    });
    assert.equal(saved.ok, true);
    const thoughtRaw = JSON.parse(fs.readFileSync(thoughtPath, 'utf8'));
    assert.equal(thoughtRaw.customPrompt, 'retain this template');
    assert.equal(thoughtRaw.profiles[0].customField, 'keep');
    assert.equal(thoughtRaw.profiles[0].apiKey, 'new-plain-key-333');
    assert.equal(thoughtRaw.profiles[0].model, 'new-model');
    assert.equal(thoughtRaw.profiles[0].timeoutMs, 9000);
    assert.equal(thoughtRaw.profiles[0].useProxy, false);
    assert.equal(JSON.parse(fs.readFileSync(suggesterPath, 'utf8')).triggerRules[0], 'keep');
    assert.equal(svc.getSanitizedState().profiles.find((profile) => profile.id === 'thought-main').apiKey.includes('new-plain-key-333'), false);

    const future = Date.now() + 5000;
    const updated = JSON.parse(fs.readFileSync(thoughtPath, 'utf8'));
    updated.profiles[0].apiKey = 'changed-from-legacy-444';
    updated.profiles[0].model = 'external-model';
    fs.writeFileSync(thoughtPath, JSON.stringify(updated, null, 2));
    fs.utimesSync(thoughtPath, new Date(future), new Date(future));
    const refreshed = svc.getSanitizedState();
    assert.equal(refreshed.profiles.find((profile) => profile.id === 'thought-main').defaultModel, 'external-model');
    assert.equal(svc.getProfileSecret('thought-main').apiKey, 'changed-from-legacy-444');
    assert.ok(reloads >= 3);
    if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(dir, DEFAULT_LLM_PROFILES_FILENAME)).mode & 0o777, 0o600);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('legacy profiles sharing an endpoint and ID preserve their separate credentials', (t) => {
  const dir = mkTmp('prism-llm-legacy-collision-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const raw = { id: 'default', baseUrl: 'https://example.com/v1', model: 'model' };
  fs.writeFileSync(path.join(dir, LEGACY_THOUGHT_FILENAME), JSON.stringify({ ...raw, apiKey: 'thought-key' }));
  const file = path.join(dir, LEGACY_SUGGESTER_FILENAME);
  fs.writeFileSync(file, JSON.stringify({ ...raw, apiKey: 'suggester-key', enabled: true }));
  const svc = createLlmProfilesService({ configDir: dir });
  const { thought, suggester } = svc.getSanitizedState().bindings;
  assert.notEqual(suggester.profileId, thought.profileId);
  fs.writeFileSync(file, JSON.stringify({ ...raw, apiKey: 'updated-suggester-key', enabled: true }));
  assert.equal(svc.resolveBinding('suggester').profile.apiKey, 'updated-suggester-key');
  assert.equal(svc.resolveBinding('thought').profile.apiKey, 'thought-key');
});

test('首次加载兼容单配置格式旧版 obsidian-prism-thought.json 无感迁移', () => {
  const dir = mkTmp('prism-llm-mig-single-');
  try {
    const legacyThoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
    fs.writeFileSync(
      legacyThoughtPath,
      JSON.stringify({
        name: 'Claude Direct',
        baseUrl: 'https://api.anthropic.com/v1',
        apiKey: 'sk-ant-single-secret-999999',
        model: 'claude-3-5-haiku-latest',
      }),
      'utf8'
    );

    const svc = new LlmProfilesService({ configDir: dir });
    const state = svc.getSanitizedState();
    assert.equal(state.profiles.length, 1);
    assert.equal(state.profiles[0].id, 'default');
    assert.equal(state.profiles[0].protocol, 'anthropic');
    assert.equal(state.profiles[0].defaultModel, 'claude-3-5-haiku-latest');
    assert.equal(state.bindings.thought.profileId, 'default');
    assert.equal(state.bindings.thought.mode, 'llm');
    assert.equal(fs.existsSync(legacyThoughtPath), true, '旧配置文件必须保留作为退路备份');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('0o600 原子写盘（无 .tmp 残留）与符号链接目录/文件严格拒绝', () => {
  const dir = mkTmp('prism-llm-atomic-');
  try {
    const cfgDir = path.join(dir, 'cfg');
    const svc = createLlmProfilesService({ configDir: cfgDir });
    const saved = svc.saveProfile({
      id: 'local-ollama',
      name: 'Local Ollama',
      protocol: 'openai-compat',
      baseUrl: 'http://127.0.0.1:11434/v1',
      apiKey: 'sk-local-test-123456',
      defaultModel: 'qwen2.5:7b',
      timeoutMs: 8000,
      useProxy: false,
    });
    assert.equal(saved.ok, true);

    const filePath = path.join(cfgDir, DEFAULT_LLM_PROFILES_FILENAME);
    assert.equal(fs.existsSync(filePath), true);
    const entries = fs.readdirSync(cfgDir);
    assert.equal(entries.some((n) => n.endsWith('.tmp')), false, '原子写后不得遗留 .tmp 临时文件');

    if (process.platform !== 'win32') {
      const mode = fs.statSync(filePath).mode & 0o777;
      assert.equal(mode, 0o600, `POSIX 权限必须为 0o600，实测 0o${mode.toString(8)}`);
    }

    // 符号链接防御测试：Windows 用目录 junction（无需管理员权限），POSIX 用文件 symlink
    const realTargetDir = path.join(dir, 'real-target');
    fs.mkdirSync(realTargetDir, { recursive: true });
    const linkDir = path.join(dir, 'link-dir');
    fs.symlinkSync(realTargetDir, linkDir, process.platform === 'win32' ? 'junction' : 'dir');

    const linkedSvc = createLlmProfilesService({ configDir: linkDir });
    assert.throws(
      () =>
        linkedSvc.saveProfile({
          id: 'evil',
          name: 'Evil',
          protocol: 'openai-compat',
          baseUrl: 'https://api.openai.com/v1',
          apiKey: 'sk-1234567890',
        }),
      /symbolic link/i
    );

    // 若环境支持文件 symlink，额外验证文件级 symlink 也被拒绝
    const realFile = path.join(dir, 'outside-secret.json');
    fs.writeFileSync(realFile, '{"profiles":[]}\n', 'utf8');
    const fileLinkPath = path.join(dir, 'linked-profiles.json');
    let createdFileLink = false;
    try {
      fs.symlinkSync(realFile, fileLinkPath, 'file');
      createdFileLink = true;
    } catch {}
    if (createdFileLink) {
      const fileLinkSvc = createLlmProfilesService({ filePath: fileLinkPath });
      assert.throws(() => fileLinkSvc.loadStore(), /symbolic link/i);
      assert.throws(
        () =>
          fileLinkSvc.saveProfile({
            id: 'p1',
            name: 'P1',
            protocol: 'openai-compat',
            baseUrl: 'https://api.openai.com/v1',
          }),
        /symbolic link/i
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('apiKey 掩码展示、编辑保留原密文、显式 clearApiKey 与 clearAllApiKeys', () => {
  const dir = mkTmp('prism-llm-mask-');
  try {
    const svc = createLlmProfilesService({ configDir: dir });
    const secret1 = 'sk-proj-RealSecretKey987654321';
    const secret2 = 'shortkey';

    svc.saveProfile({
      id: 'p1',
      name: 'Primary',
      protocol: 'openai-compat',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: secret1,
      defaultModel: 'gpt-4o-mini',
    });
    svc.saveProfile({
      id: 'p2',
      name: 'Secondary',
      protocol: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiKey: secret2,
      defaultModel: 'gemini-2.5-flash',
    });

    const s1 = svc.getSanitizedState();
    const p1 = s1.profiles.find((p) => p.id === 'p1');
    const p2 = s1.profiles.find((p) => p.id === 'p2');
    assert.equal(p1.hasApiKey, true);
    assert.equal(p1.apiKey, maskApiKey(secret1));
    assert.ok(p1.apiKey.includes('****'));
    assert.equal(p1.apiKey.includes('RealSecretKey'), false);
    assert.equal(p2.apiKey, '****');

    // 1) 编辑时传空串 apiKey -> 保留原密文
    svc.saveProfile({ id: 'p1', name: 'Primary Renamed', apiKey: '' });
    assert.equal(svc.getProfileSecret('p1')?.apiKey, secret1);

    // 2) 编辑时回传掩码值 -> 保留原密文
    svc.saveProfile({ id: 'p1', defaultModel: 'gpt-4.1-mini', apiKey: p1.apiKey });
    assert.equal(svc.getProfileSecret('p1')?.apiKey, secret1);

    // 3) 编辑时传自定义含 **** 掩码 -> 保留原密文
    svc.saveProfile({ id: 'p1', apiKey: 'sk-****keep' });
    assert.equal(svc.getProfileSecret('p1')?.apiKey, secret1);

    // 4) 编辑时传新真实密文 -> 正确更新
    const rotated = 'sk-proj-RotatedSecret555555';
    svc.saveProfile({ id: 'p1', apiKey: rotated });
    assert.equal(svc.getProfileSecret('p1')?.apiKey, rotated);

    // 5) 显式 clearApiKey: true -> 清空该项密文
    svc.saveProfile({ id: 'p1', clearApiKey: true });
    assert.equal(svc.getProfileSecret('p1')?.apiKey, '');
    assert.equal(svc.getSanitizedState().profiles.find((p) => p.id === 'p1')?.hasApiKey, false);

    // 6) clearAllApiKeys -> 清空全部密文
    svc.saveProfile({ id: 'p1', apiKey: rotated });
    const cleared = svc.clearAllApiKeys();
    assert.equal(cleared.ok, true);
    assert.equal(cleared.clearedCount, 2);
    assert.equal(svc.getProfileSecret('p1')?.apiKey, '');
    assert.equal(svc.getProfileSecret('p2')?.apiKey, '');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('usedBy 引用追踪、saveBindings 完整性校验与 deleteProfile 自动安全暂停绑定', () => {
  const dir = mkTmp('prism-llm-refs-');
  try {
    const svc = createLlmProfilesService({ configDir: dir });
    svc.saveProfile({
      id: 'shared',
      name: 'Shared Provider',
      protocol: 'openai-compat',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-shared-1234567890',
      defaultModel: 'gpt-4o-mini',
    });
    svc.saveProfile({
      id: 'backup',
      name: 'Backup Provider',
      protocol: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      apiKey: 'sk-ant-backup-1234567890',
      defaultModel: 'claude-3-5-haiku-latest',
    });

    // 引用不存在的 profileId 必须被拒绝
    const badBind = svc.saveBindings({ suggester: { enabled: true, profileId: 'missing-id' } });
    assert.equal(badBind.ok, false);

    // 同时绑定全部三个功能槽位
    const bound = svc.saveBindings({
      thought: { mode: 'llm', profileId: 'shared', modelOverride: 'gpt-4.1-mini' },
      suggester: { enabled: true, profileId: 'shared', modelOverride: 'gpt-4.1-nano' },
      promptEnhancer: { enabled: true, profileId: 'shared', modelOverride: '' },
    });
    assert.equal(bound.ok, true);

    const pShared = bound.state.profiles.find((p) => p.id === 'shared');
    const pBackup = bound.state.profiles.find((p) => p.id === 'backup');
    assert.deepEqual(pShared.usedBy, ['thought', 'suggester', 'promptEnhancer']);
    assert.deepEqual(pBackup.usedBy, []);

    const resolved = svc.resolveBinding('suggester');
    assert.equal(resolved?.effectiveModel, 'gpt-4.1-nano');
    assert.equal(resolved?.profile.apiKey, 'sk-shared-1234567890');

    // 删除被占用的 profile -> 存在可用备选渠道时按 Frecency 自动重绑至下一个可用启用渠道，不误暂停
    const del = svc.deleteProfile('shared');
    assert.equal(del.ok, true);
    assert.deepEqual(del.pausedBindings, []);
    assert.deepEqual(del.fallbackSummary?.rebound, {
      thought: 'backup',
      suggester: 'backup',
      promptEnhancer: 'backup',
    });
    assert.deepEqual(del.fallbackSummary?.degraded, {});
    assert.equal(del.state.bindings.thought.mode, 'llm');
    assert.equal(del.state.bindings.thought.profileId, 'backup');
    assert.equal(del.state.bindings.thought.modelOverride, '');
    assert.equal(del.state.bindings.suggester.enabled, true);
    assert.equal(del.state.bindings.suggester.profileId, 'backup');
    assert.equal(del.state.bindings.suggester.modelOverride, '');
    assert.equal(del.state.bindings.promptEnhancer.enabled, true);
    assert.equal(del.state.bindings.promptEnhancer.profileId, 'backup');
    assert.equal(del.state.bindings.promptEnhancer.modelOverride, '');

    // 无可用备选时删除最后可用 profile -> thought 退回 machine，suggester/promptEnhancer 进入 PAUSED_NEEDS_PROFILE
    const delLast = svc.deleteProfile('backup');
    assert.equal(delLast.ok, true);
    assert.deepEqual(delLast.pausedBindings, ['suggester', 'promptEnhancer']);
    assert.deepEqual(delLast.fallbackSummary?.rebound, {});
    assert.deepEqual(delLast.fallbackSummary?.degraded, {
      thought: 'machine',
      suggester: 'PAUSED_NEEDS_PROFILE',
      promptEnhancer: 'PAUSED_NEEDS_PROFILE',
    });
    assert.equal(delLast.state.bindings.thought.mode, 'machine');
    assert.equal(delLast.state.bindings.thought.profileId, '');
    assert.equal(delLast.state.bindings.thought.modelOverride, '');
    assert.equal(delLast.state.bindings.suggester.enabled, true);
    assert.equal(delLast.state.bindings.suggester.status, 'PAUSED_NEEDS_PROFILE');
    assert.equal(delLast.state.bindings.suggester.profileId, '');
    assert.equal(delLast.state.bindings.promptEnhancer.enabled, true);
    assert.equal(delLast.state.bindings.promptEnhancer.status, 'PAUSED_NEEDS_PROFILE');
    assert.equal(delLast.state.bindings.promptEnhancer.profileId, '');

    // 撤销后将 thought 设为 machine 模式再删除最后一个 profile：清空 profileId 但保持 machine 模式
    assert.equal(svc.undoDeleteProfile(delLast.undoToken).ok, true);
    svc.saveBindings({
      thought: { mode: 'machine', profileId: 'backup' },
      suggester: { enabled: false, profileId: '' },
      promptEnhancer: { enabled: false, profileId: '' },
    });
    const delBackup = svc.deleteProfile('backup');
    assert.equal(delBackup.ok, true);
    assert.deepEqual(delBackup.pausedBindings, []);
    assert.equal(delBackup.state.bindings.thought.mode, 'machine');
    assert.equal(delBackup.state.bindings.thought.profileId, '');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('testProfile SSRF 拦截（放行 127.0.0.1 / 拦截 http://example.com 与 169.254.169.254）与错误/日志彻底脱敏', async () => {
  const dir = mkTmp('prism-llm-ssrf-');
  const logs = [];
  try {
    const svc = createLlmProfilesService({
      configDir: dir,
      logger: (line) => logs.push(line),
    });

    // 1) 放行显式本地回环 http://127.0.0.1
    let calledUrl = '';
    let calledHeaders = null;
    const okLocal = await svc.testProfile(
      {
        protocol: 'openai-compat',
        baseUrl: 'http://127.0.0.1:11434/v1',
        apiKey: 'sk-local-ollama-secret',
      },
      {
        fetchImpl: async (url, init) => {
          calledUrl = url;
          calledHeaders = init.headers;
          return { ok: true, status: 200, text: async () => '{"data":[]}' };
        },
      }
    );
    assert.equal(okLocal.ok, true);
    assert.equal(okLocal.status, 200);
    assert.equal(calledUrl, 'http://127.0.0.1:11434/v1/models');
    assert.equal(calledHeaders.Authorization, 'Bearer sk-local-ollama-secret');

    // 2) 拦截远端明文 http://example.com（绝不调用 fetchImpl）
    let fetchCalledOnBlocked = false;
    const blockedHttp = await svc.testProfile(
      {
        protocol: 'openai-compat',
        baseUrl: 'http://example.com/v1',
        apiKey: 'sk-remote-plain-http-key',
      },
      {
        fetchImpl: async () => {
          fetchCalledOnBlocked = true;
          return { ok: true, status: 200 };
        },
      }
    );
    assert.equal(blockedHttp.ok, false);
    assert.equal(blockedHttp.blocked, true);
    assert.match(blockedHttp.error, /HTTPS/i);
    assert.equal(fetchCalledOnBlocked, false);

    // 3) 拦截云元数据 http://169.254.169.254 与内网私有 IP https://10.0.0.5/v1
    for (const badUrl of [
      'http://169.254.169.254/latest/meta-data',
      'https://169.254.169.254/v1',
      'https://10.0.0.5/v1',
      'https://metadata.google.internal/v1',
    ]) {
      const res = await svc.testProfile(
        { protocol: 'openai-compat', baseUrl: badUrl },
        {
          fetchImpl: async () => {
            fetchCalledOnBlocked = true;
            return { ok: true, status: 200 };
          },
        }
      );
      assert.equal(res.ok, false, `Expected SSRF URL to be blocked: ${badUrl}`);
      assert.equal(res.blocked, true, `Expected blocked=true for ${badUrl}`);
    }
    assert.equal(fetchCalledOnBlocked, false);

    // 4) DNS Rebinding 拦截（远端域名解析为 127.0.0.1）
    const rebind = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://rebind.example/v1' },
      {
        dnsLookup: async () => [{ address: '127.0.0.1', family: 4 }],
        fetchImpl: async () => {
          fetchCalledOnBlocked = true;
          return { ok: true, status: 200 };
        },
      }
    );
    assert.equal(rebind.ok, false);
    assert.equal(rebind.blocked, true);
    assert.equal(fetchCalledOnBlocked, false);

    // 5) 3xx 重定向防绕过拦截
    const redir = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://api.openai.com/v1' },
      {
        dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
        fetchImpl: async () => ({ ok: false, status: 302 }),
      }
    );
    assert.equal(redir.ok, false);
    assert.equal(redir.blocked, true);

    // 6) 错误响应与抛异常彻底脱敏（涵盖 sk-*、AIza*、自定义密钥与 URL query key）
    const customSecret = 'custom-tok-verysecret9999';
    const openaiSecret = 'sk-leaktest-abcdef123456';
    const geminiSecret = 'AIzaSyLeakTestSecret1234567890';
    svc.saveProfile({
      id: 'cloud',
      name: 'Cloud',
      protocol: 'openai-compat',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: customSecret,
    });

    const errHttp = await svc.testProfile('cloud', {
      dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }],
      fetchImpl: async () => ({
        ok: false,
        status: 401,
        text: async () =>
          `Invalid token ${customSecret} / Bearer ${openaiSecret} / https://api.example.com?key=${geminiSecret}`,
      }),
    });
    assert.equal(errHttp.ok, false);
    assert.equal(errHttp.status, 401);
    for (const secret of [customSecret, openaiSecret, geminiSecret]) {
      assert.equal(errHttp.error.includes(secret), false, `Returned error leaked secret: ${secret}`);
    }

    const errThrow = await svc.testProfile(
      { protocol: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com', apiKey: geminiSecret },
      {
        dnsLookup: async () => [{ address: '142.250.190.74', family: 4 }],
        fetchImpl: async () => {
          throw new Error(`connect ECONNREFUSED using key=${geminiSecret} and ${openaiSecret}`);
        },
      }
    );
    assert.equal(errThrow.ok, false);
    assert.equal(errThrow.error.includes(geminiSecret), false);
    assert.equal(errThrow.error.includes(openaiSecret), false);

    // 全部日志行同样绝不能泄漏明文密钥
    assert.ok(logs.length > 0);
    for (const line of logs) {
      for (const secret of [customSecret, openaiSecret, geminiSecret, 'sk-remote-plain-http-key']) {
        assert.equal(line.includes(secret), false, `Log line leaked secret ${secret}: ${line}`);
      }
    }

    // 辅助函数直测
    await assert.rejects(() => validateOutboundProfileUrl('http://example.com/v1'), /HTTPS/i);
    assert.equal(redactProfileSecrets(`err ${customSecret}`, [customSecret]).includes(customSecret), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('PROTECTED_USER_PATHS 与 sensitive-path-rules.json 覆盖新配置资产且无重复', () => {
  assert.ok(PROTECTED_USER_PATHS.includes('llm-profiles.json'));
  assert.ok(PROTECTED_USER_PATHS.includes('dlc/'));
  assert.ok(PROTECTED_USER_PATHS.includes('backups/snapshots/'));

  assert.equal(isProtectedUserPath('llm-profiles.json'), true);
  assert.equal(isProtectedUserPath('LLM-PROFILES.JSON'), true);
  assert.equal(isProtectedUserPath('llm-profiles.json.example'), false);
  assert.equal(isProtectedUserPath('dlc/pack-a/manifest.json'), true);
  assert.equal(isProtectedUserPath('dlc-extra/file.json'), false);
  assert.equal(isProtectedUserPath('backups/snapshots/snap-1.json'), true);

  const rules = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'sidecars', 'daemon', 'sensitive-path-rules.json'), 'utf8')
  );
  assert.ok(rules.basenames.includes('obsidian-prism-thought.json'));
  assert.ok(rules.basenames.includes('llm-profiles.json'));
  assert.equal(new Set(rules.basenames).size, rules.basenames.length, 'basenames 不得含重复条目');
});

test('Profile probe uses the validated address and keeps Host/SNI', async () => {
  const tmpDir = mkTmp('ag-prism-p14-pin-');
  try {
    const svc = createLlmProfilesService({ configDir: tmpDir });
    let dnsCalls = 0;
    let capturedOpts = null;
    const pinnedRes = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://rebind.example/v1', apiKey: 'sk-pin-secret-123456' },
      {
        dnsLookup: async () => {
          dnsCalls += 1;
          return dnsCalls === 1 ? [{ address: '93.184.216.34', family: 4 }] : [{ address: '127.0.0.1', family: 4 }];
        },
        requestImpl: (reqOpts, onRes) => {
          capturedOpts = reqOpts;
          const req = new EventEmitter();
          req.destroy = () => {};
          req.end = () => {
            const res = new EventEmitter();
            res.statusCode = 200;
            res.resume = () => {};
            res.destroy = () => {};
            process.nextTick(() => onRes(res));
          };
          return req;
        },
      }
    );
    assert.equal(pinnedRes.ok, true);
    assert.equal(pinnedRes.status, 200);
    assert.equal(dnsCalls, 1);
    assert.ok(capturedOpts && typeof capturedOpts.lookup === 'function');
    assert.equal(capturedOpts.headers.Host, 'rebind.example');
    assert.equal(capturedOpts.servername, 'rebind.example');
    assert.equal(capturedOpts.agent, false);
    const singleLookup = await new Promise((resolve, reject) =>
      capturedOpts.lookup('rebind.example', {}, (err, addr, fam) => (err ? reject(err) : resolve({ addr, fam })))
    );
    assert.deepEqual(singleLookup, { addr: '93.184.216.34', fam: 4 });
    const allLookup = await new Promise((resolve, reject) =>
      capturedOpts.lookup('rebind.example', { all: true }, (err, list) => (err ? reject(err) : resolve(list)))
    );
    assert.deepEqual(allLookup, [{ address: '93.184.216.34', family: 4 }]);
    assert.equal(dnsCalls, 1);
    let reqCalledOnEmpty = false;
    const emptyRes = await svc.testProfile(
      { protocol: 'openai-compat', baseUrl: 'https://api.example.com/v1' },
      {
        skipDnsLookup: true,
        requestImpl: () => {
          reqCalledOnEmpty = true;
          throw new Error('must_not_connect_without_pinned_ip');
        },
      }
    );
    assert.equal(emptyRes.ok, false);
    assert.equal(emptyRes.blocked, true);
    assert.equal(reqCalledOnEmpty, false);
    let receivedAuth = '';
    let receivedHost = '';
    const srv = http.createServer((req, res) => {
      receivedAuth = String(req.headers.authorization || '');
      receivedHost = String(req.headers.host || '');
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"data":[]}');
    });
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    try {
      const { port } = srv.address();
      const liveRes = await svc.testProfile({
        protocol: 'openai-compat',
        baseUrl: `http://127.0.0.1:${port}/v1`,
        apiKey: 'sk-live-loopback-999',
      });
      assert.equal(liveRes.ok, true);
      assert.equal(liveRes.status, 200);
      assert.equal(receivedAuth, 'Bearer sk-live-loopback-999');
      assert.equal(receivedHost, `127.0.0.1:${port}`);
    } finally {
      await new Promise((resolve) => srv.close(resolve));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Profile undo keeps one entry per profile and evicts the oldest entry at 24', (t) => {
  const baseDir = mkTmp('prism-llm-undo-');
  t.after(() => fs.rmSync(baseDir, { recursive: true, force: true }));
  const service = createLlmProfilesService({ configDir: baseDir });
  for (let i = 0; i < 25; i += 1) {
    assert.equal(service.saveProfile({ id: `profile-${i}`, baseUrl: 'https://example.com/v1', model: 'm' }).ok, true);
  }
  const disable = (id) => service.disableProfile(id, { readConfig: () => ({}) }).undoToken;
  const original = disable('profile-0');
  assert.ok(original);
  const duplicate = disable('profile-0');
  assert.ok(duplicate);
  assert.equal(service._profileUndo.has(original), false);
  assert.equal(service._profileUndo.size, 1);
  for (let i = 1; i < 25; i += 1) assert.ok(disable(`profile-${i}`));
  assert.equal(service._profileUndo.size, 24);
  assert.equal(service._profileUndo.has(duplicate), false);
});

test('A1: 旧面板删号切换与清空同步移除 Dock 凭据并安全降级绑定（损坏/ENOENT 不误删，升级自动回填 legacySyncedIds）', (t) => {
  const dir = mkTmp('prism-llm-a1-del-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
  const storePath = path.join(dir, DEFAULT_LLM_PROFILES_FILENAME);
  const bumpWrite = (file, data) => {
    const content = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    const prevMtime = fs.existsSync(file) ? fs.statSync(file).mtimeMs : Date.now();
    fs.writeFileSync(file, content, 'utf8');
    const nextTime = new Date(Math.max(Date.now(), prevMtime) + 2000);
    fs.utimesSync(file, nextTime, nextTime);
  };

  bumpWrite(thoughtPath, {
    mode: 'llm',
    activeProfileId: 'acct-a',
    profiles: [
      { id: 'acct-a', name: 'Account A', baseUrl: 'https://a.example.com/v1', apiKey: 'sk-secret-a-111', model: 'model-a' },
      { id: 'acct-b', name: 'Account B', baseUrl: 'https://b.example.com/v1', apiKey: 'sk-secret-b-222', model: 'model-b' },
    ],
  });
  const svc = createLlmProfilesService({ configDir: dir });
  assert.equal(svc.loadStore().profiles.length, 2);
  assert.equal(svc.saveBindings({
    suggester: { enabled: true, profileId: 'acct-a' },
    promptEnhancer: { enabled: true, profileId: 'acct-a' },
  }).ok, true);

  // 1) 模拟旧文件已升级自无 legacySyncedIds 的旧版 store：先擦除 legacySyncedIds 后 reload，应能按 legacyOrigin 回填
  const rawStore = JSON.parse(fs.readFileSync(storePath, 'utf8'));
  delete rawStore.legacySyncedIds;
  fs.writeFileSync(storePath, JSON.stringify(rawStore, null, 2), 'utf8');
  const upgraded = svc.reload();
  assert.deepEqual(upgraded.legacySyncedIds.thought.sort(), ['acct-a', 'acct-b']);

  // 2) 旧 Thought 删除 acct-a 并切换到 acct-b -> Dock loadStore() 移除 acct-a 凭据且无法再绑定 acct-a
  bumpWrite(thoughtPath, {
    mode: 'llm',
    activeProfileId: 'acct-b',
    profiles: [
      { id: 'acct-b', name: 'Account B', baseUrl: 'https://b.example.com/v1', apiKey: 'sk-secret-b-222', model: 'model-b' },
    ],
  });
  const afterSwitch = svc.loadStore();
  assert.deepEqual(afterSwitch.profiles.map((p) => p.id), ['acct-b']);
  assert.equal(svc.getProfileSecret('acct-a'), null);
  assert.equal(afterSwitch.bindings.thought.profileId, 'acct-b');
  assert.equal(afterSwitch.bindings.suggester.profileId, 'acct-b');
  assert.equal(afterSwitch.bindings.promptEnhancer.profileId, 'acct-b');
  assert.deepEqual(afterSwitch.legacySyncedIds.thought, ['acct-b']);
  const rebindMissing = svc.saveBindings({ thought: { mode: 'llm', profileId: 'acct-a' } });
  assert.equal(rebindMissing.ok, false);
  assert.equal(svc.saveBindings({ thought: { mode: 'llm', profileId: 'acct-b' } }).ok, true);
  assert.equal(JSON.parse(fs.readFileSync(thoughtPath, 'utf8')).profiles.some((p) => p.id === 'acct-a'), false);

  // 3) JSON 损坏或 ENOENT 时绝不误删旧同步账号
  bumpWrite(thoughtPath, '{broken json');
  assert.equal(svc.loadStore().profiles.length, 1);
  fs.unlinkSync(thoughtPath);
  assert.equal(svc.loadStore().profiles.length, 1);

  // 4) 旧文件存在且用户主动删空 profiles: [] 且无 baseUrl -> 清理独占档案并按规约降级全部绑定
  bumpWrite(thoughtPath, { mode: 'llm', activeProfileId: '', profiles: [] });
  const emptied = svc.loadStore();
  assert.equal(emptied.profiles.length, 0);
  assert.deepEqual(emptied.legacySyncedIds.thought, []);
  assert.deepEqual(emptied.bindings.thought, { mode: 'machine', profileId: '', modelOverride: '' });
  assert.deepEqual(emptied.bindings.suggester, { enabled: false, profileId: '', modelOverride: '', status: 'PAUSED_NEEDS_PROFILE' });
  assert.deepEqual(emptied.bindings.promptEnhancer, { enabled: false, profileId: '', modelOverride: '', status: 'PAUSED_NEEDS_PROFILE' });
});

test('A2: 禁用与删除唯一启用 Thought 档案在 writeConfig 抛错时逐字节精准回滚并还原内存与扩展字段', (t) => {
  for (const op of ['disableProfile', 'deleteProfile']) {
    const dir = mkTmp(`prism-llm-a2-${op}-`);
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const thoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
    const sugPath = path.join(dir, LEGACY_SUGGESTER_FILENAME);
    const storePath = path.join(dir, DEFAULT_LLM_PROFILES_FILENAME);
    const cfgPath = path.join(dir, 'config.json');

    const initialThoughtText = JSON.stringify({
      mode: 'llm',
      activeProfileId: 'only-one',
      customBanner: { keep: true, note: 'retain-exact-fields' },
      profiles: [
        { id: 'only-one', name: 'Only One', baseUrl: 'https://api.example.com/v1', apiKey: 'sk-only-secret-111', model: 'm1', customRowTag: 'vip-ext' },
      ],
    }, null, 4); // 故意使用 4 空格缩进且无末尾换行，校验字节级原样回滚
    const initialSugText = JSON.stringify({ enabled: true, activeProfileId: 'only-one', customRule: 'keep-sug' }, null, 2);
    fs.writeFileSync(thoughtPath, initialThoughtText, 'utf8');
    fs.writeFileSync(sugPath, initialSugText, 'utf8');
    fs.writeFileSync(cfgPath, JSON.stringify({ thoughtTranslate: 'ai' }), 'utf8');

    const svc = createLlmProfilesService({ configDir: dir });
    const beforeStoreObj = structuredClone(svc.loadStore());
    const beforeStoreText = fs.readFileSync(storePath, 'utf8');

    const res = svc[op]('only-one', {
      getConfig: () => JSON.parse(fs.readFileSync(cfgPath, 'utf8')),
      writeConfig: () => { throw new Error('simulated_write_config_failure'); },
    });
    assert.equal(res.ok, false);
    assert.equal(res.code, 'config_write_failed');
    assert.equal(fs.readFileSync(thoughtPath, 'utf8'), initialThoughtText);
    assert.equal(fs.readFileSync(sugPath, 'utf8'), initialSugText);
    assert.equal(fs.readFileSync(storePath, 'utf8'), beforeStoreText);
    assert.deepEqual(svc._store, beforeStoreObj);
    assert.equal(svc.resolveBinding('thought')?.profile.id, 'only-one');

    // 回滚后修订状态与磁盘仍保持同步，后续正常提交应可直接成功
    const okAfter = svc[op]('only-one');
    assert.equal(okAfter.ok, true);
    assert.equal(JSON.parse(fs.readFileSync(cfgPath, 'utf8')).thoughtTranslate, 'machine');
  }
});

test('A2: 写入前与回滚期并发修订漂移均拒绝静默覆写外部变更且不泄露密钥', (t) => {
  const dir = mkTmp('prism-llm-a2-cas-');
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const thoughtPath = path.join(dir, LEGACY_THOUGHT_FILENAME);
  const storePath = path.join(dir, DEFAULT_LLM_PROFILES_FILENAME);
  const logs = [];
  const secret = 'sk-cas-secret-999888';

  fs.writeFileSync(thoughtPath, JSON.stringify({
    mode: 'llm',
    activeProfileId: 'p1',
    profiles: [{ id: 'p1', name: 'P1', baseUrl: 'https://api.example.com/v1', apiKey: secret, model: 'm1', tag: 'AAA' }],
  }, null, 2), 'utf8');

  const svc = createLlmProfilesService({ configDir: dir, logger: (line) => logs.push(line) });
  const beforeStore = structuredClone(svc.loadStore());
  const beforeStoreText = fs.readFileSync(storePath, 'utf8');

  // 1) 写入前并发漂移：getConfig 阶段外部修改旧文件 -> 拒绝覆盖并返回 config_write_conflict
  const externalBeforeWrite = JSON.stringify({
    mode: 'llm',
    activeProfileId: 'p1',
    profiles: [{ id: 'p1', name: 'P1', baseUrl: 'https://api.example.com/v1', apiKey: secret, model: 'm1', tag: 'EXT' }],
  }, null, 2);
  const driftRes = svc.disableProfile('p1', {
    getConfig: () => {
      fs.writeFileSync(thoughtPath, externalBeforeWrite, 'utf8');
      return { thoughtTranslate: 'ai' };
    },
    writeConfig: () => { throw new Error('must_not_reach_writeConfig'); },
  });
  assert.equal(driftRes.ok, false);
  assert.equal(driftRes.code, 'config_write_conflict');
  assert.equal(fs.readFileSync(thoughtPath, 'utf8'), externalBeforeWrite);
  assert.equal(fs.readFileSync(storePath, 'utf8'), beforeStoreText);
  assert.deepEqual(svc._store, beforeStore);

  // 重载同步后，再测 2) 回滚期并发漂移：writeConfig 期间外部覆写旧文件后抛错 -> 不覆盖外部新修订，仅还原未冲突的 llm-profiles.json
  svc.reload();
  const syncedStoreText = fs.readFileSync(storePath, 'utf8');
  const syncedStore = structuredClone(svc._store);
  const externalMidRollback = JSON.stringify({
    mode: 'llm',
    activeProfileId: 'p1',
    profiles: [{ id: 'p1', name: 'P1', baseUrl: 'https://api.example.com/v1', apiKey: secret, model: 'm1', tag: 'NEW' }],
  }, null, 2);
  const midRes = svc.disableProfile('p1', {
    getConfig: () => ({ thoughtTranslate: 'ai' }),
    writeConfig: () => {
      fs.writeFileSync(thoughtPath, externalMidRollback, 'utf8');
      throw new Error('cfg_write_boom');
    },
  });
  assert.equal(midRes.ok, false);
  assert.equal(midRes.code, 'config_write_conflict');
  assert.equal(fs.readFileSync(thoughtPath, 'utf8'), externalMidRollback);
  assert.equal(fs.readFileSync(storePath, 'utf8'), syncedStoreText);
  assert.deepEqual(svc._store, syncedStore);
  assert.ok(logs.some((line) => line.includes('rollback-conflict')));
  assert.equal(logs.some((line) => line.includes(secret)), false);
  assert.equal(JSON.stringify(midRes).includes(secret), false);

  // 3) llm-profiles.json 本身发生写入前漂移 -> 同样拒绝静默覆写
  svc.reload();
  const extStoreText = JSON.stringify({ ...svc._store, lastLegacySyncAt: 999999 }, null, 2) + '\n';
  const storeDrift = svc.saveBindings({ thought: { mode: 'machine' } }, {
    getConfig: () => {
      fs.writeFileSync(storePath, extStoreText, 'utf8');
      return { thoughtTranslate: 'ai' };
    },
    writeConfig: () => {},
  });
  assert.equal(storeDrift.ok, false);
  assert.equal(storeDrift.code, 'config_write_conflict');
  assert.equal(fs.readFileSync(storePath, 'utf8'), extStoreText);
});
