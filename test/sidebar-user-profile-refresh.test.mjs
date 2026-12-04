import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fetchRendererUserProfile,
  getCachedUserProfile,
  resetCachedUserProfile,
} from '../src/daemon/telemetry-scope.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('fetchRendererUserProfile refreshes immediately on force and reflects account switch', async () => {
  resetCachedUserProfile();
  let calls = 0;
  let currentUserStatus = {
    name: 'Alice',
    email: 'alice@example.com',
    profilePictureUrl: 'https://example.com/alice.png',
    userTier: { name: 'Google AI Pro' },
  };

  const entry = {
    _rendererRpcInstalledDocGen: 1,
    sidebarDocument: 1,
    session: {
      async evaluate() {
        calls++;
        return { ok: true, data: { userStatus: currentUserStatus } };
      },
    },
  };
  const fakeTel = {
    getRendererRpcCandidates: () => [entry],
  };

  const p1 = await fetchRendererUserProfile(fakeTel, entry, { force: true });
  assert.deepEqual(p1, {
    name: 'Alice',
    email: 'alice@example.com',
    tier: 'Google AI Pro',
    avatar: 'https://example.com/alice.png',
  });
  assert.equal(calls, 1);

  // Within TTL without force uses cache
  const pCached = await fetchRendererUserProfile(fakeTel, entry, { force: false, maxAgeMs: 60000 });
  assert.equal(pCached.email, 'alice@example.com');
  assert.equal(calls, 1);

  // Account switches to Bob (free tier, no avatar)
  currentUserStatus = {
    name: 'Bob',
    email: 'bob@example.com',
    profilePictureUrl: '',
    userTier: { name: '' },
  };
  const p2 = await fetchRendererUserProfile(fakeTel, entry, { force: true });
  assert.deepEqual(p2, {
    name: 'Bob',
    email: 'bob@example.com',
    tier: '',
    avatar: '',
  });
  assert.equal(calls, 2);
  assert.equal(getCachedUserProfile().email, 'bob@example.com');

  // Signed-out empty userStatus clears cached profile instead of sticking to Bob
  currentUserStatus = {};
  const p3 = await fetchRendererUserProfile(fakeTel, entry, { force: true });
  assert.equal(p3, null);
  assert.equal(getCachedUserProfile(), null);
  assert.equal(calls, 3);

  resetCachedUserProfile();
});

test('fetchRendererUserProfile falls back to cached profile when RPC fails', async () => {
  resetCachedUserProfile();
  let shouldFail = false;
  const entry = {
    _rendererRpcInstalledDocGen: 1,
    sidebarDocument: 1,
    session: {
      async evaluate() {
        if (shouldFail) throw new Error('ls_unavailable');
        return {
          ok: true,
          data: {
            userStatus: {
              name: 'Carol',
              email: 'carol@example.com',
              profilePictureUrl: '',
              userTier: { name: 'Pro' },
            },
          },
        };
      },
    },
  };
  const fakeTel = { getRendererRpcCandidates: () => [entry] };

  const p1 = await fetchRendererUserProfile(fakeTel, entry, { force: true });
  assert.equal(p1.email, 'carol@example.com');

  shouldFail = true;
  const pFallback = await fetchRendererUserProfile(fakeTel, entry, { force: true });
  assert.equal(pFallback.email, 'carol@example.com');

  resetCachedUserProfile();
});

test('host-workbench-enhancer forces profile refresh on load/focus/visibility and compares avatar + email', () => {
  const src = fs.readFileSync(path.join(ROOT, 'host-workbench-enhancer.js'), 'utf8');
  assert.match(src, /fetchAndApplyUserFooter\(8,\s*\{\s*force:\s*true\s*\}\)/);
  assert.match(src, /bridge\.call\('workspace-user-profile',\s*force\s*\?\s*\{\s*force:\s*true\s*\}\s*:\s*\{\}\)/);
  assert.match(src, /btn\.dataset\.agUserFooterAvatar === avatarUrl/);
  assert.match(src, /btn\.dataset\.agUserFooterEmail === emailText/);
  assert.match(src, /window\.addEventListener\('focus',\s*onUserFooterFocus\)/);
  assert.match(src, /document\.addEventListener\('visibilitychange',\s*onUserFooterVisibility\)/);
  assert.match(src, /window\.removeEventListener\('focus',\s*onUserFooterFocus\)/);
  assert.match(src, /document\.removeEventListener\('visibilitychange',\s*onUserFooterVisibility\)/);
  assert.match(src, /clearInterval\(userFooterPollTimer\)/);
});

test('style.css isolates new-conversation-button shortcut hint so label stays centered', () => {
  const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  const idx = css.indexOf('& [data-testid="new-conversation-button"]{');
  assert.ok(idx > 0, 'harness new-conversation-button rule must exist');
  const block = css.slice(idx, idx + 1200);
  assert.match(block, /position:relative!important;/);
  assert.match(block, /justify-content:center!important;/);
  assert.match(block, /& :is\(kbd,\.agy-sidebar-shortcut-hint\)\{position:absolute!important;right:10px!important;margin:0!important;/);
});
