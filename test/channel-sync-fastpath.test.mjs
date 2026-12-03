import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

import {
  runBroadcastConfigRefresh,
  healSingleChannelOnEntry,
  applyAllChannelsToEntry,
} from '../src/daemon/channel-sync-engine.mjs';
import { healSecondaryChannels } from '../src/daemon/session-heal-channels.mjs';

const require = createRequire(import.meta.url);
const cdp = require('../cdp.js');

test('OPT-06: pure config toggle skips rebuilding unrelated channels and skips unchanged 145KB sidebar re-eval', async () => {
  let cfg = { ...cdp.DEFAULT_CONFIG, sidebarStudio: 'on', compactThreshold: '80', language: 'en' };
  const builtIds = [];
  let rebuildBundleCalls = 0;
  const evals = [];
  const newDocScripts = [];

  const entry = {
    sidebarScriptId: 'sb-1',
    sidebarMounted: true,
    sidebarBindingAdded: true,
    lastSidebarSig: 'on:en',
    lastSidebarScriptSig: 'on:en',
    contextGuardScriptId: 'cg-1',
    contextGuardMounted: true,
    lastContextGuardSig: 'on:80:en',
    lastContextGuardScriptSig: 'on:80:en',
    channelStates: {},
    session: {
      closed: false,
      async evaluate(expr) {
        evals.push(String(expr));
        if (String(expr) === 'FAST_REFRESH') return { ok: true, refreshed: true };
        return { ok: true, status: 'mounted' };
      },
      async send(method, params) {
        if (method === 'Page.addScriptToEvaluateOnNewDocument') {
          newDocScripts.push(params.source);
          return { identifier: `doc-${newDocScripts.length}` };
        }
        return {};
      },
    },
  };

  const exprs = new Map([
    ['sidebar', 'SIDEBAR_145KB_EXPR'],
    ['contextGuard', 'CG_EXPR_80'],
    ['telemetry', 'TEL_EXPR'],
    ['inlineDiff', 'INLINE_DIFF_EXPR'],
    ['prismDock', 'PRISM_DOCK_EXPR'],
  ]);

  const orch = {
    _broadcastPending: false,
    _broadcastRunning: false,
    _broadcastWaiters: [],
    _configSeq: 2,
    _cdpFileSig: 'sig-1',
    _lastBroadcastCfg: { ...cfg },
    injectExpr: 'CH1_EXPR',
    codeHash: 'ch1-hash',
    readCdpFileSig: () => 'sig-1',
    getChannelCacheOpts: () => ({ deferCacheWrite: true }),
    scheduleBundleCacheFlush: () => {},
    isRunning: () => true,
    ensureOmniServer: async () => null,
    ensureSidebarService: async () => null,
    invokeRebuildBundle: () => { rebuildBundleCalls += 1; },
    getCdp: () => ({
      readConfig: () => ({ ...cfg }),
      buildInjectExpression: () => 'CH1_EXPR_2',
      buildConfigRefreshExpression: () => 'FAST_REFRESH',
    }),
    services: { syncOptionalServices: async () => {}, stopOmniServer: async () => {} },
    swarmManager: { syncSwarmSessionsForConfig: async () => {}, syncIsolatedHostI18n: async () => null, resetCompiledCache: () => {} },
    sessionRegistry: { sessions: new Map([['w1', entry]]), runExclusive: async (_e, fn) => fn() },
    getRegisteredChannel: (id) => cdp.findChannel(id),
    isChannelEnabled: (spec, c) => spec.id === 'sidebar' || spec.id === 'contextGuard',
    hasChannelFile: () => true,
    getChannelExpr: (id) => exprs.get(id) || '',
    setChannelExpr: (id, v) => { exprs.set(id, v); },
    buildChannelExpr: (spec, c) => {
      builtIds.push(spec.id);
      const next = `${spec.id.toUpperCase()}_${c.compactThreshold}_${c.language}`;
      exprs.set(spec.id, next);
      return next;
    },
    getChannelExprHash: (spec, expr) => `${spec.id}-hash-${expr}`,
    getChannelCfgSig: (spec, c) => {
      if (spec.id === 'sidebar') return `on:${c.language}`;
      if (spec.id === 'contextGuard') return `on:${c.compactThreshold}:${c.language}`;
      return 'on';
    },
  };

  // Toggle compactThreshold only: must NOT call invokeRebuildBundle, must ONLY rebuild contextGuard, and must NOT re-eval sidebar!
  cfg = { ...cfg, compactThreshold: '90' };
  await runBroadcastConfigRefresh(orch);
  assert.equal(rebuildBundleCalls, 0, 'Pure config toggle must take fastpath without full invokeRebuildBundle');
  assert.deepEqual(builtIds, ['contextGuard'], 'Only contextGuard whose configKeys intersect compactThreshold should rebuild');
  assert.equal(evals.includes('SIDEBAR_145KB_EXPR'), false, 'Unchanged sidebar must skip 145KB Runtime.evaluate');
  assert.equal(evals.some((e) => e.includes('CONTEXTGUARD_90_en')), true, 'Changed contextGuard must re-evaluate');

  // Toggle language: must rebuild & re-evaluate sidebar!
  builtIds.length = 0;
  evals.length = 0;
  cfg = { ...cfg, language: 'zh-CN' };
  await runBroadcastConfigRefresh(orch);
  assert.equal(evals.some((e) => e.includes('SIDEBAR_90_zh-CN')), true, 'Language change must re-evaluate sidebar');

  // Toggle storageGuard='off': must dispatch dismiss banner script once
  evals.length = 0;
  cfg = { ...cfg, storageGuard: 'off' };
  await runBroadcastConfigRefresh(orch);
  assert.equal(evals.some((e) => e.includes('ag-prism-storage-guard')), true, 'storageGuard=off must dismiss active banner');
});

test('OPT-07: healSecondaryChannels runs concurrently and healSingleChannelOnEntry skips redundant force addBinding', async () => {
  const bindingCalls = [];
  let maxHealParallel = 0;
  let healInflight = 0;

  const entry = {
    omniBindingAdded: true,
    sidebarBindingAdded: true,
    thoughtBindingAdded: true,
    inlineDiffBindingAdded: true,
    channelStates: {},
    session: {
      closed: false,
      async evaluate() {
        healInflight += 1;
        maxHealParallel = Math.max(maxHealParallel, healInflight);
        await new Promise((r) => setTimeout(r, 15));
        healInflight -= 1;
        return { ok: true, status: 'mounted' };
      },
      async send(method, params) {
        if (method === 'Runtime.addBinding') bindingCalls.push(params.name);
        if (method === 'Page.addScriptToEvaluateOnNewDocument') return { identifier: 'id-1' };
        return {};
      },
    },
  };

  const orch = {
    ensureOmniServer: async () => ({}),
    ensureSidebarService: async () => ({}),
    ensureChannelExpr: (spec) => `${spec.id}_EXPR`,
    getChannelExprHash: (spec) => `${spec.id}_HASH`,
    getChannelCfgSig: () => 'on',
    getCdp: () => ({}),
    swarmManager: { syncIsolatedHostI18n: async () => null },
    cleanupChannelOnEntry: async () => {},
    deliverSettingsChannelToEntry: async () => true,
    healSingleChannelOnEntry: (e, spec, cfg, probe, opts) => healSingleChannelOnEntry(orch, e, spec, cfg, probe, opts),
  };

  const plan = {
    items: [
      { spec: cdp.findChannel('inlineDiff'), enabled: true, hasOnDisk: true, needsHeal: true, needsCleanup: false, hashMismatch: false },
      { spec: cdp.findChannel('telemetry'), enabled: true, hasOnDisk: true, needsHeal: true, needsCleanup: false, hashMismatch: false },
      { spec: cdp.findChannel('homeStudio'), enabled: true, hasOnDisk: true, needsHeal: true, needsCleanup: false, hashMismatch: false },
    ],
  };

  const healed = await healSecondaryChannels(orch, entry, cdp.DEFAULT_CONFIG, { ready: true }, plan, { afterCh1Heal: false, now: Date.now() });
  assert.equal(healed, true);
  assert.ok(maxHealParallel >= 2, `Expected concurrent healSecondaryChannels, got max concurrency=${maxHealParallel}`);
  assert.equal(bindingCalls.length, 0, 'Already-bound channels must skip redundant Runtime.addBinding');

  // Verify applyAllChannelsToEntry keeps Ch1 before Tier 2 while running NewDoc+eval concurrently
  let ch1Done = false;
  let sawCh1BeforeSecondary = true;
  const applyEntry = {
    channelStates: {},
    session: {
      closed: false,
      async evaluate(expr) {
        if (expr === 'CH1') { ch1Done = true; return { status: 'ok' }; }
        if (!ch1Done) sawCh1BeforeSecondary = false;
        return { ok: true, status: 'mounted' };
      },
      async send(method) {
        if (method === 'Page.addScriptToEvaluateOnNewDocument') return { identifier: 's1' };
        return {};
      },
    },
  };
  await applyAllChannelsToEntry({
    _configSeq: 1,
    injectExpr: 'CH1',
    codeHash: 'h1',
    getCdp: () => ({ readConfig: () => ({ ...cdp.DEFAULT_CONFIG, mascot: 'off', homeLayout: 'off' }) }),
    getRegisteredChannel: (id) => cdp.findChannel(id),
    isChannelEnabled: (spec) => spec.id === 'telemetry',
    hasChannelFile: () => true,
    getChannelExpr: (id) => (id === 'telemetry' ? 'TEL' : ''),
    setChannelExpr: () => {},
    buildChannelExpr: () => '',
    getChannelExprHash: () => 'th',
    getChannelCfgSig: () => 'on',
    getChannelCacheOpts: () => null,
    ensureOmniServer: async () => null,
    ensureSidebarService: async () => null,
    services: {},
    swarmManager: { syncIsolatedHostI18n: async () => null },
    sessionRegistry: {
      runExclusive: (_e, fn) => fn(),
      markSidebarHostVerified: () => {},
    },
  }, applyEntry);
  assert.equal(sawCh1BeforeSecondary, true, 'Ch1 must finish before Tier 2 channels execute');
});
