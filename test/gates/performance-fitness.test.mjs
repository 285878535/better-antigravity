// 架构与性能适应度门禁：验证核心模块 V8 .prop IC 锁定、0 preserveDrawingBuffer:true、vial-core 与 crystal-prism-core 性能红线
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const require = createRequire(import.meta.url);

test('Performance Fitness 1: vial-core layered zero-copy Canvas (0 drawImage) and crystal-prism-core MSAA/DPR caps', () => {
  const vialSrc = fs.readFileSync(path.join(ROOT, 'vial-core.js'), 'utf8');
  assert.equal(/drawImage\s*\(/.test(vialSrc), false, 'vial-core.js must avoid per-frame drawImage copies');
  const crystalSrc = fs.readFileSync(path.join(ROOT, 'crystal-prism-core.js'), 'utf8');
  assert.ok(/preserveDrawingBuffer\s*:\s*false/.test(crystalSrc), 'crystal-prism-core.js must set preserveDrawingBuffer: false');
});

test('Performance Fitness 2: V8 .prop IC lock and 0 preserveDrawingBuffer:true across repo', () => {
  const cdp = require(path.join(ROOT, 'cdp.js'));
  const ch1BundleSrc = fs.readFileSync(path.join(ROOT, 'src', 'compiler', 'ch1-bundle.cjs'), 'utf8');

  for (const hotPart of ['src/runtime/dom-bus.js', 'stream-choreography.js', 'ui-runtime.js']) {
    assert.ok(ch1BundleSrc.includes(`'${hotPart}'`), `CH1_NO_MEMBER_PROP_POOL_PARTS must permanently lock ${hotPart}`);
  }
  const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: 'auto' }, { noDiskCache: true });
  assert.ok(ch1Expr.includes('.addEventListener(') && ch1Expr.includes('.querySelector('), 'Ch1 hot DOM modules must preserve native .prop V8 IC');
  const omniExpr = cdp.buildOmniClientExpression(null, null, { noDiskCache: true });
  assert.ok(omniExpr.includes('.addEventListener('), 'Core delayed channel omni must preserve native .prop V8 IC');
  const diffExpr = cdp.buildInlineDiffInjectExpression(cdp.DEFAULT_CONFIG, { noDiskCache: true });
  assert.ok(diffExpr.includes('.addEventListener('), 'Core delayed channel inlineDiff must preserve native .prop V8 IC');

  for (const rel of ['crystal-prism-core.js', 'vial-core.js']) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/preserveDrawingBuffer\s*:\s*true/.test(src), false, `${rel} must NEVER use preserveDrawingBuffer: true`);
    assert.ok(/preserveDrawingBuffer\s*:\s*false/.test(src), `${rel} must explicitly specify preserveDrawingBuffer: false`);
  }

  const walkCode = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'test' || ent.name === 'dist') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walkCode(full);
      else if (/\.(?:js|mjs|cjs)$/.test(ent.name)) {
        const s = fs.readFileSync(full, 'utf8');
        assert.equal(/preserveDrawingBuffer\s*:\s*true/.test(s), false, `${path.relative(ROOT, full)} must contain 0 preserveDrawingBuffer: true`);
      }
    }
  };
  walkCode(ROOT);
});
