import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const STYLE_PATH = path.join(ROOT, 'style.css');
const { minifyCss, flattenNestedCss, computeSelectorSpecificity } = require(
  path.join(ROOT, 'src', 'compiler', 'css-flatten.cjs')
);
const { minifyCss: packMinifyCss } = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));

const rawCss = fs.readFileSync(STYLE_PATH, 'utf8');
const lineCount = rawCss.split('\n').length;
const flatCss = packMinifyCss(flattenNestedCss(packMinifyCss(rawCss)));

function parseTopLevelRules(cssText) {
  const rules = [];
  let depth = 0;
  let start = 0;
  let quote = '';
  for (let i = 0; i < cssText.length; i += 1) {
    const ch = cssText[i];
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const raw = cssText.slice(start, i + 1).trim();
        const braceIdx = raw.indexOf('{');
        if (braceIdx > 0) {
          rules.push({
            selector: raw.slice(0, braceIdx).trim(),
            body: raw.slice(braceIdx + 1, -1).trim(),
            raw,
          });
        }
        start = i + 1;
      }
    }
  }
  return rules;
}

const flatRules = parseTopLevelRules(flatCss);

test('style.css hygiene: <= 856 lines, UTF-8 no-BOM + LF, pure ASCII, 0 :has(, balanced braces, clean flattening', () => {
  assertFileHygiene([STYLE_PATH]);
  assertCssHygiene(rawCss, 'style.css');
  assertCssHygiene(flatCss, 'flattened style.css');
  assert.ok(lineCount <= 856, `style.css must stay <= 856 lines (got ${lineCount})`);
  assert.equal(flatCss.includes('&'), false, 'flattened style.css must have 0 bare nesting & tokens');
});

test('Fix 1 (report-w136): lightPreset switches cleanly between crystal and alabaster under both obsidian and warm without affecting host', () => {
  const crystalRule = flatRules.find((r) => r.body.includes('--background:#F4F7FB'));
  assert.ok(crystalRule, 'flattened CSS must contain Daylight Crystal light rule');
  assert.equal(
    crystalRule.selector,
    'html[data-ag-cs-style]:is([data-ag-cs-palette="obsidian"],[data-ag-cs-palette="warm"]):not([data-ag-cs-light-preset="alabaster"])[data-ag-cs-theme="light"]',
    'Crystal light rule must apply to both obsidian and warm in light mode whenever light-preset is not alabaster'
  );
  assert.equal(
    crystalRule.selector.includes('palette="host"'),
    false,
    'Crystal light rule must never override palette="host"'
  );

  const alabasterRule = flatRules.find((r) => r.body.includes('--background:#F6F4EE'));
  assert.ok(alabasterRule, 'flattened CSS must contain Warm Alabaster light rule');
  assert.equal(
    alabasterRule.selector,
    'html[data-ag-cs-style]:is([data-ag-cs-palette="obsidian"],[data-ag-cs-palette="warm"])[data-ag-cs-light-preset="alabaster"][data-ag-cs-theme="light"]',
    'Alabaster light rule must apply to obsidian and warm only when light-preset="alabaster" in light mode'
  );
  assert.equal(
    alabasterRule.selector.includes('palette="host"'),
    false,
    'Alabaster light rule must never override palette="host"'
  );

  // Confirm no unconditional warm+light Alabaster lock remains anywhere in raw or flattened CSS
  assert.equal(
    rawCss.includes('&:is([data-ag-cs-palette="warm"],[data-ag-cs-palette="obsidian"][data-ag-cs-light-preset="alabaster"])'),
    false,
    'legacy warm light lock selector must be completely removed'
  );

  // palette="host" dark & light color-scheme rules remain intact
  const hostDarkRule = flatRules.find(
    (r) => r.selector === 'html[data-ag-cs-style][data-ag-cs-palette="host"]' && r.body.includes('color-scheme:dark')
  );
  const hostLightRule = flatRules.find(
    (r) =>
      r.selector === 'html[data-ag-cs-style][data-ag-cs-palette="host"][data-ag-cs-theme="light"]' &&
      r.body.includes('color-scheme:light')
  );
  assert.ok(hostDarkRule, 'palette="host" dark color-scheme rule must remain intact');
  assert.ok(hostLightRule, 'palette="host" light color-scheme rule must remain intact');
});

test('Fix 2 (PR #253): .agy-floating-composer-pill layout, radii, status variant, and escaped .pr-1\\.5 rule compile cleanly', () => {
  const prefix = 'html[data-ag-cs-style][data-ag-cs-composer="on"] .agy-floating-composer-pill';
  const pillBase = flatRules.find((r) => r.selector === prefix);
  assert.ok(pillBase, 'flattened CSS must style .agy-floating-composer-pill under composer="on"');
  assert.ok(pillBase.body.includes('border-radius:22px!important'));

  const pillStatus = flatRules.find((r) => r.selector === `${prefix}[data-has-status="true"]`);
  assert.ok(pillStatus, 'flattened CSS must style .agy-floating-composer-pill[data-has-status="true"]');
  assert.ok(pillStatus.body.includes('border-radius:18px!important'));

  const pillCard = flatRules.find((r) => r.selector === `${prefix}>.surface-composer-card`);
  assert.ok(pillCard, 'flattened CSS must style .agy-floating-composer-pill>.surface-composer-card');
  for (const decl of [
    'flex-direction:row!important',
    'align-items:center!important',
    'gap:8px!important',
    'padding:0 14px!important',
    'border-radius:21px!important',
    'box-shadow:var(--_sp)!important',
  ]) {
    assert.ok(pillCard.body.includes(decl), `floating pill card must declare ${decl}`);
  }

  const pillCardPr = flatRules.find((r) => r.selector === `${prefix}>.surface-composer-card.pr-1\\.5`);
  assert.ok(pillCardPr, 'flattened CSS must preserve escaped .pr-1\\.5 selector on floating pill card');
  assert.ok(pillCardPr.body.includes('padding-right:6px!important'));

  const pillStatusCard = flatRules.find((r) => r.selector === `${prefix}[data-has-status="true"]>.surface-composer-card`);
  assert.ok(pillStatusCard, 'flattened CSS must style status floating pill inner card');
  assert.ok(pillStatusCard.body.includes('border-radius:17px!important'));
});

test('Fix 3 (Issue #255): sidebar navigation buttons unify 13px/31px styling while excluding .ag-cs-sb-more-btn and yielding to collapsed sidebar', () => {
  const navRuleIdx = flatRules.findIndex(
    (r) =>
      r.selector.includes('html[data-ag-cs-style][data-ag-cs-sidebar="on"]') &&
      r.selector.includes('[data-testid="new-conversation-button"]') &&
      r.selector.includes('[data-testid="automations-button"]') &&
      r.selector.includes('[data-testid="sidebar-navigation-items"] :is(button,a):not(.ag-cs-sb-more-btn)') &&
      !r.selector.includes(':hover') &&
      !r.selector.includes(':active')
  );
  assert.ok(navRuleIdx >= 0, 'flattened CSS must unify sidebar-navigation-items buttons/links excluding .ag-cs-sb-more-btn');
  const navRule = flatRules[navRuleIdx];
  assert.ok(navRule.body.includes('height:31px!important'));
  assert.ok(navRule.body.includes('font-size:13px!important'));

  const moreBtnRule = flatRules.find(
    (r) => r.selector === 'html[data-ag-cs-style] .ag-cs-sb-more-btn'
  );
  assert.ok(moreBtnRule, '.ag-cs-sb-more-btn rule must remain intact');
  assert.ok(moreBtnRule.body.includes('height:30px') && moreBtnRule.body.includes('font-size:12.5px'));

  const collapsedRuleIdx = flatRules.findIndex(
    (r) =>
      r.selector.includes('[data-ag-cs-sidebar-collapsed="1"]') &&
      r.selector.includes('[data-testid="sidebar-navigation-items"] :is(button,a,.ag-cs-sb-more-btn)')
  );
  assert.ok(collapsedRuleIdx > navRuleIdx, 'narrow collapsed sidebar rule must appear after normal sidebar nav rule');
  const navSpec = computeSelectorSpecificity(
    'html[data-ag-cs-style][data-ag-cs-sidebar="on"] [data-testid="sidebar-navigation-items"] :is(button,a):not(.ag-cs-sb-more-btn)'
  );
  const collapsedSpec = computeSelectorSpecificity(
    'html[data-ag-cs-style][data-ag-cs-sidebar="on"][data-ag-cs-sidebar-collapsed="1"] [data-testid="sidebar-split"] :is([data-testid="new-conversation-button"],[data-testid="automations-button"],[data-testid="sidebar-navigation-items"] :is(button,a,.ag-cs-sb-more-btn))'
  );
  assert.ok(
    collapsedSpec > navSpec,
    `collapsed sidebar rule specificity (${collapsedSpec}) must strictly exceed normal nav rule (${navSpec})`
  );
});

test('Fix 4 (Issue #251): unframed tables drop contain:layout style and use overflow:visible while preserving pre/md-table-frame and autoscroll rules', () => {
  const containRules = flatRules.filter((r) => r.body === 'contain:layout style' && r.selector.includes('.agy-md-table.md-table-frame'));
  assert.ok(containRules.length > 0, 'contain:layout style rule must remain for pre and .agy-md-table.md-table-frame');
  for (const r of containRules) {
    assert.equal(
      r.selector.includes('table:not(.md-table-el)'),
      false,
      'table:not(.md-table-el) must not receive contain:layout style'
    );
  }
  assert.ok(
    rawCss.includes(
      '& :is(pre:not([data-ag-cs-rich-pre="1"]),pre>div:is(.border,.bg-muted)>div:nth-child(2),.agy-md-table.md-table-frame){contain:layout style}'
    ),
    'style.css contain:layout style list must preserve pre and .agy-md-table.md-table-frame without table:not(.md-table-el)'
  );

  const tableRule = flatRules.find(
    (r) =>
      r.selector.includes('table:not(.md-table-el)') &&
      r.body.includes('border-collapse:separate!important')
  );
  assert.ok(tableRule, 'table:not(.md-table-el) styling rule must exist');
  assert.ok(tableRule.body.includes('overflow:visible'), 'table:not(.md-table-el) must use overflow:visible');
  assert.equal(tableRule.body.includes('overflow:hidden'), false, 'table:not(.md-table-el) must not clip with overflow:hidden');

  // Issue #264: autoscroll-viewport streaming blocks must not use content-visibility:auto,
  // while conversation-row-history and changed-files-card listitem rules stay intact
  assert.equal(
    rawCss.includes(
      '& [data-testid="conversation-view"] [data-testid="autoscroll-viewport"] .relative.flex.flex-col>div.flex.items-start:not(:nth-last-child(-n+16)):not([data-ag-cs-bleed="1"]){'
    ),
    false,
    'autoscroll-viewport content-visibility block must be removed (Issue #264)'
  );
  assert.equal(
    flatRules.some((r) => r.selector.includes('autoscroll-viewport') && r.body.includes('content-visibility:auto')),
    false,
    'flattened CSS must contain no content-visibility:auto rules inside autoscroll-viewport'
  );
  assert.ok(
    rawCss.includes('[data-testid="conversation-row-history"]:not([data-ag-cs-bleed="1"]){content-visibility:auto;contain-intrinsic-size:auto 44px;}'),
    'conversation-row-history content-visibility:auto rule must remain intact'
  );
  assert.ok(
    rawCss.includes('[data-testid="changed-files-card"] [role="listitem"]:not([data-ag-cs-bleed="1"]){content-visibility:auto;contain-intrinsic-size:auto 32px}'),
    'changed-files-card listitem content-visibility:auto rule must remain intact'
  );
});
