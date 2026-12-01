// Wave M Track 1: OKLCH true prism warm-cool dispersion, light-wallpaper layered legibility & rim attenuation tests
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const WP_DIR = path.join(ROOT, 'vendor', 'wallpaper');

const vision = require(path.join(WP_DIR, 'optics-vision.js'));
const color = require(path.join(WP_DIR, 'optics-color.js'));
const { SECONDARY_CSS_RULES } = require(path.join(WP_DIR, 'optics-css-secondary.js'));
const { SURFACE_CSS_RULES } = require(path.join(WP_DIR, 'optics-css-surfaces.js'));
const { WALLPAPER_CSS, WALLPAPER_CSS_DARK, WALLPAPER_CSS_LIGHT } = require(path.join(WP_DIR, 'optics-css.js'));
const { createPrismRimCanvasController } = require(path.join(ROOT, 'prism-rim-canvas.js'));

const normH = (h) => (((Number(h) || 0) % 360) + 360) % 360;
const hueDiff = (a, b) => {
  const d = Math.abs(normH(a) - normH(b));
  return d > 180 ? 360 - d : d;
};
const maxHueSpread = (hs) => {
  let best = 0;
  for (let i = 0; i < hs.length; i++) {
    for (let j = i + 1; j < hs.length; j++) best = Math.max(best, hueDiff(hs[i], hs[j]));
  }
  return best;
};
const blendOver = (fg, bg, a) => [
  Math.round(fg[0] * a + bg[0] * (1 - a)),
  Math.round(fg[1] * a + bg[1] * (1 - a)),
  Math.round(fg[2] * a + bg[2] * (1 - a)),
];

test('prism dispersion: low-sat grey-blue dark wallpaper breaks out via OKLCH warm-cool split-complementary', () => {
  const bgRgb = [48, 62, 82];
  const bgOk = vision.srgbToOklch(bgRgb);
  // All 4 swatches intentionally low-sat grey-blue to reproduce legacy bug where hOff never triggered
  const greyBlueSwatches = [
    { rgb: [48, 62, 82] },
    { rgb: [56, 70, 92] },
    { rgb: [40, 52, 72] },
    { rgb: [66, 80, 100] },
  ];
  const sp = vision.derivePrismSpectrumTokens(greyBlueSwatches, bgRgb, false, false);
  assert.equal(sp.isMonochrome, false);
  const oks = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(sp[k].rgb));

  // Hard OKLCH separation floors on dark wallpaper
  for (let i = 0; i < 4; i++) {
    const o = oks[i];
    assert.ok(o.L >= 0.74 && o.L <= 0.88, `dark grey-blue sp${i} L must stay in [0.74, 0.88] (got ${o.L})`);
    assert.ok(o.C >= 0.14, `dark grey-blue sp${i} C must be >= 0.14 (got ${o.C})`);
    assert.ok(o.L - bgOk.L >= 0.35, `dark grey-blue sp${i} dL vs bg must be >= 0.35 (got ${(o.L - bgOk.L).toFixed(3)})`);
    assert.ok(o.C - bgOk.C >= 0.09, `dark grey-blue sp${i} dC vs bg must be >= 0.09 (got ${(o.C - bgOk.C).toFixed(3)})`);
  }
  // Exact warm-cool counterpoint geometry: ice-cyan (H0-32), violet (H0+42), warm coral (+148), amber (+172)
  assert.ok(hueDiff(oks[0].H, normH(bgOk.H - 32)) <= 8, `sp0 must steer to ice-cyan H0-32 (got H=${oks[0].H}, bgH=${bgOk.H})`);
  assert.ok(hueDiff(oks[1].H, normH(bgOk.H + 42)) <= 12, `sp1 must steer to bright violet H0+42 (got H=${oks[1].H})`);
  assert.ok(hueDiff(oks[2].H, normH(bgOk.H + 148)) <= 10, `sp2 must steer to warm coral/champagne H0+148 (got H=${oks[2].H})`);
  assert.ok(hueDiff(oks[3].H, normH(bgOk.H + 172)) <= 10, `sp3 must steer to soft amber H0+172 (got H=${oks[3].H})`);
  assert.ok(hueDiff(oks[0].H, bgOk.H) >= 24, 'sp0 must NOT copy wallpaper dominant hue');
  assert.ok(maxHueSpread(oks.map((o) => o.H)) >= 145, '4 prism channels must span warm & cool quadrants');
});

test('prism dispersion: light pale-grey & pale grey-blue wallpapers stay in jewel band without same-L camouflage', () => {
  // Case A: pale grey-blue chromatic light wallpaper
  const bgBlueLight = [168, 184, 204];
  const bgBlueOk = vision.srgbToOklch(bgBlueLight);
  const spBlueL = vision.derivePrismSpectrumTokens(
    [{ rgb: bgBlueLight }, { rgb: [182, 196, 214] }, { rgb: [154, 170, 190] }, { rgb: [192, 204, 218] }],
    bgBlueLight,
    true,
    false
  );
  const oksBlueL = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spBlueL[k].rgb));
  for (let i = 0; i < 4; i++) {
    assert.ok(oksBlueL[i].L >= 0.50 && oksBlueL[i].L <= 0.66, `light grey-blue sp${i} L must stay in [0.50, 0.66] (got ${oksBlueL[i].L})`);
    assert.ok(bgBlueOk.L - oksBlueL[i].L >= 0.11, `light grey-blue sp${i} must separate darker than pale bg (dL=${(bgBlueOk.L - oksBlueL[i].L).toFixed(3)})`);
    assert.ok(oksBlueL[i].C - bgBlueOk.C >= 0.08, `light grey-blue sp${i} chroma must rise above pale bg (C=${oksBlueL[i].C})`);
  }
  const avgCBlue = oksBlueL.reduce((s, o) => s + o.C, 0) / 4;
  assert.ok(avgCBlue >= 0.165, `light grey-blue mean prism chroma must be >= 0.165 (got ${avgCBlue.toFixed(4)})`);
  assert.ok(oksBlueL.filter((o) => o.C >= 0.165).length >= 3, 'at least 3/4 channels must hit C >= 0.165 jewel floor');
  assert.ok(hueDiff(oksBlueL[0].H, bgBlueOk.H) >= 24, 'light grey-blue sp0 must separate from wallpaper hue');
  assert.ok(maxHueSpread(oksBlueL.map((o) => o.H)) >= 140, 'light grey-blue prism must disperse across warm-cool hues');

  // Case B: near-neutral pale grey light wallpaper (meanChroma < 0.03)
  const bgGreyLight = [210, 213, 218];
  const bgGreyOk = vision.srgbToOklch(bgGreyLight);
  const spGreyL = vision.derivePrismSpectrumTokens(
    [{ rgb: [210, 213, 218] }, { rgb: [224, 226, 230] }, { rgb: [196, 200, 206] }, { rgb: [232, 234, 238] }],
    bgGreyLight,
    true,
    false
  );
  const oksGreyL = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spGreyL[k].rgb));
  for (let i = 0; i < 4; i++) {
    assert.ok(oksGreyL[i].L >= 0.50 && oksGreyL[i].L <= 0.66, `pale grey light sp${i} L in [0.50, 0.66] (got ${oksGreyL[i].L})`);
    assert.ok(oksGreyL[i].C >= 0.165, `pale grey light sp${i} C >= 0.165 (got ${oksGreyL[i].C})`);
    assert.ok(bgGreyOk.L - oksGreyL[i].L >= 0.20, `pale grey light sp${i} dL >= 0.20 (got ${(bgGreyOk.L - oksGreyL[i].L).toFixed(3)})`);
  }
});

test('prism dispersion: pure monochrome B&W wallpapers produce holographic crystal spectrum, never flat grey bars', () => {
  const darkMonoSw = [{ rgb: [36, 36, 38] }, { rgb: [64, 64, 66] }, { rgb: [22, 22, 24] }, { rgb: [92, 92, 94] }];
  const lightMonoSw = [{ rgb: [228, 228, 230] }, { rgb: [208, 208, 210] }, { rgb: [242, 242, 244] }, { rgb: [190, 190, 192] }];

  for (const monoFlag of [true, false]) {
    const spD = vision.derivePrismSpectrumTokens(darkMonoSw, [36, 36, 38], false, monoFlag);
    const spL = vision.derivePrismSpectrumTokens(lightMonoSw, [228, 228, 230], true, monoFlag);
    assert.equal(spD.isMonochrome, true);
    assert.equal(spL.isMonochrome, true);

    const okDs = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spD[k].rgb));
    const okLs = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spL[k].rgb));
    for (let i = 0; i < 4; i++) {
      assert.ok(okDs[i].L >= 0.74 && okDs[i].L <= 0.88 && okDs[i].C >= 0.14, `mono dark sp${i} crystal floor failed (${JSON.stringify(okDs[i])})`);
      assert.ok(okLs[i].L >= 0.50 && okLs[i].L <= 0.66 && okLs[i].C >= 0.165, `mono light sp${i} crystal floor failed (${JSON.stringify(okLs[i])})`);
      const spreadD = Math.max(...spD[`sp${i}`].rgb) - Math.min(...spD[`sp${i}`].rgb);
      const spreadL = Math.max(...spL[`sp${i}`].rgb) - Math.min(...spL[`sp${i}`].rgb);
      assert.ok(spreadD >= 90 && spreadL >= 90, `mono prism sp${i} must never degrade to grey bar (spreadD=${spreadD}, spreadL=${spreadL})`);
    }
    // Verify holographic progression: ice-cyan -> lilac violet -> warm rose/gold -> soft gold
    assert.ok(okDs[0].H >= 180 && okDs[0].H <= 230, `dark mono sp0 must be ice-cyan (H=${okDs[0].H})`);
    assert.ok(okDs[1].H >= 275 && okDs[1].H <= 320, `dark mono sp1 must be lilac violet (H=${okDs[1].H})`);
    assert.ok(okDs[3].H >= 45 && okDs[3].H <= 95, `dark mono sp3 must be soft gold (H=${okDs[3].H})`);
    assert.ok(maxHueSpread(okDs.map((o) => o.H)) >= 140);
    assert.ok(maxHueSpread(okLs.map((o) => o.H)) >= 140);
  }
});

test('prism dispersion: warm crimson/amber & green/teal wallpapers form crisp warm-cool counterpoints', () => {
  // Warm crimson dark & warm peach light
  const warmDarkRgb = [146, 42, 54];
  const warmDarkOk = vision.srgbToOklch(warmDarkRgb);
  const spWarmD = vision.derivePrismSpectrumTokens([{ rgb: warmDarkRgb }, { rgb: [168, 58, 64] }], warmDarkRgb, false, false);
  const okWD = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spWarmD[k].rgb));
  for (let i = 0; i < 4; i++) {
    assert.ok(okWD[i].L >= 0.74 && okWD[i].L <= 0.88 && okWD[i].C >= 0.14, `warm dark sp${i} floor failed (${JSON.stringify(okWD[i])})`);
  }
  assert.ok(hueDiff(okWD[0].H, warmDarkOk.H) >= 22, 'warm dark sp0 must shift cleanly into luminous amber/rose-gold');
  assert.ok(okWD.some((o) => o.H >= 275 && o.H <= 330), 'warm dark prism must include violet transition');
  assert.ok(okWD.some((o) => o.H >= 175 && o.H <= 245), 'warm dark prism must counterpoint with cool sea-cyan / ice-blue');

  const warmLightRgb = [232, 198, 164];
  const spWarmL = vision.derivePrismSpectrumTokens([{ rgb: warmLightRgb }, { rgb: [240, 212, 180] }], warmLightRgb, true, false);
  const okWL = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spWarmL[k].rgb));
  for (let i = 0; i < 4; i++) {
    assert.ok(okWL[i].L >= 0.50 && okWL[i].L <= 0.66 && okWL[i].C >= 0.165, `warm light sp${i} jewel floor failed (${JSON.stringify(okWL[i])})`);
    assert.equal(okWL[i].H > 62 && okWL[i].H < 124, false, `warm light sp${i} must avoid muddy olive-yellow (H=${okWL[i].H})`);
  }
  assert.ok(okWL.some((o) => o.H >= 140 && o.H <= 265), 'warm light prism must include cool blue/teal counterpoint');

  // Green / teal dark & light
  const greenDarkRgb = [30, 86, 68];
  const spGreenD = vision.derivePrismSpectrumTokens([{ rgb: greenDarkRgb }, { rgb: [42, 108, 84] }], greenDarkRgb, false, false);
  const okGD = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spGreenD[k].rgb));
  for (let i = 0; i < 4; i++) {
    assert.ok(okGD[i].L >= 0.74 && okGD[i].L <= 0.88 && okGD[i].C >= 0.14, `green dark sp${i} floor failed (${JSON.stringify(okGD[i])})`);
  }
  assert.ok(okGD.some((o) => o.H >= 220 && o.H <= 265), 'green dark prism must swing into electric sky blue');
  assert.ok(okGD.some((o) => o.H >= 325 || o.H <= 78), 'green dark prism must counterpoint with warm peach/gold');
});

test('surface fusion vs prism selection decoupling & accent resonance', () => {
  const greyBlue = [48, 62, 82];
  const bgOk = vision.srgbToOklch(greyBlue);

  // Large panels & washi surfaces stay faithful low-chroma wallpaper fusion
  const darkSurf = color.deriveCohesiveSurfaceTokens(greyBlue, color.DEFAULT_THEME_PROFILES['obsidian-dark'], 0.8);
  const lightSurf = color.deriveCohesiveSurfaceTokens([168, 184, 204], color.DEFAULT_THEME_PROFILES['crystal-light'], 0.8);
  const darkGlassOk = vision.srgbToOklch(darkSurf.glassRgb);
  const lightGlassOk = vision.srgbToOklch(lightSurf.glassRgb);
  assert.ok(darkGlassOk.C <= 0.048 && darkGlassOk.L <= 0.21, `dark glass surface must stay calm fused base (${JSON.stringify(darkGlassOk)})`);
  assert.ok(lightGlassOk.C <= 0.055 && lightGlassOk.L >= 0.93, `light glass surface must stay airy paper base (${JSON.stringify(lightGlassOk)})`);

  // Brand accent steers low-chroma slate-blue gently toward ice-cyan while preserving WCAG >= 4.5
  const brandDark = color.deriveBrandAccentTokens(greyBlue, false, 'dark-neon');
  assert.ok(hueDiff(brandDark.oklch.H, bgOk.H) >= 14, `low-sat grey-blue brand accent should harmonize toward ice-cyan (got H=${brandDark.oklch.H}, bgH=${bgOk.H})`);
  assert.ok(brandDark.oklch.C >= 0.115, `steered brand accent must keep luminous chroma (C=${brandDark.oklch.C})`);
  const fgRgb = brandDark.fg === '#ffffff' ? [255, 255, 255] : [14, 16, 21];
  assert.ok(color.contrastRatioFromLuma(color.relativeLuminance(brandDark.rgb), color.relativeLuminance(fgRgb)) >= 4.5);

  // Selected borders & focus highlights resonate with --ag-wp-prism-0-rgb while backgrounds remain on surface/washi vars
  const surfCss = SURFACE_CSS_RULES.join('\n');
  const focusDarkRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="dark"') && r.includes('.surface-composer-card:focus-within'));
  const focusLightRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('.surface-composer-card:focus-within'));
  const selDarkRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="dark"') && r.includes('[data-selected="true"]{'));
  assert.ok(focusDarkRule && focusDarkRule.includes('var(--ag-wp-prism-0-rgb,'), 'dark composer focus border must link to harmonized prism-0');
  assert.ok(focusLightRule && focusLightRule.includes('var(--ag-wp-prism-0-rgb,'), 'light composer focus border must link to harmonized prism-0');
  assert.ok(selDarkRule && selDarkRule.includes('border-color:rgba(var(--ag-wp-prism-0-rgb,'), 'selected sidebar border must link to harmonized prism-0');
  assert.ok(surfCss.includes('[data-ag-cs-row-running="1"]') && surfCss.includes('color:var(--ag-wp-prism-0,'), 'running row icon accent must link to prism-0');
});

test('Fig.1 light-wallpaper layered legibility: bare toolbar sharp ink + visionOS thin mica pills + APCA |Lc| >= 70', () => {
  const secCss = SECONDARY_CSS_RULES.join('\n');
  const surfCss = SURFACE_CSS_RULES.join('\n');

  // 1) APCA |Lc| >= 70 mathematical proof on pale-grey / cool-grey wallpapers
  const paleGreyWall = [212, 217, 226];
  const washiBase = [248, 247, 252];
  const pillCompositeBg = blendOver(washiBase, paleGreyWall, 0.76);
  const lcToolbarPrimary = Math.abs(vision.computeApcaLc('#1E2534', paleGreyWall));
  const lcToolbarSecondary = Math.abs(vision.computeApcaLc('#2B3447', paleGreyWall));
  const lcPillInk = Math.abs(vision.computeApcaLc('#161D2B', pillCompositeBg));
  assert.ok(lcToolbarPrimary >= 70, `Light bare toolbar ink #1E2534 on pale grey must achieve |Lc| >= 70 (got ${lcToolbarPrimary})`);
  assert.ok(lcToolbarSecondary >= 65, `Light bare toolbar secondary #2B3447 must achieve |Lc| >= 65 (got ${lcToolbarSecondary})`);
  assert.ok(lcPillInk >= 85, `Light visionOS mica pill ink #161D2B on 0.76 mica composite must achieve |Lc| >= 85 (got ${lcPillInk})`);

  // 2) Bare action bar stays boxless (NO_BOX) while locking crisp #1E2534 / #2B3447 + opacity:1 + subtle hover wash
  const bareRule = SECONDARY_CSS_RULES.find((r) => r.includes('cascade-system-message-toolbar') && r.includes('background:transparent !important;'));
  assert.ok(bareRule && bareRule.includes('opacity:1 !important;') && bareRule.includes('border:0 !important;') && bareRule.includes('backdrop-filter:none !important;'));
  const lightBtnRule = SECONDARY_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('cascade-system-message-toolbar') && r.includes(':is(button,a,svg)'));
  const lightMetaRule = SECONDARY_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('cascade-system-message-toolbar') && r.includes(':is(span,time,.text-muted-foreground)'));
  const lightHoverRule = SECONDARY_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('cascade-system-message-toolbar') && r.includes(':hover'));
  const paperVeilGuard = SECONDARY_CSS_RULES.find((r) => r.includes('[data-ag-prism-wp-paper-veil="1"]') && r.includes('cascade-system-message-toolbar'));
  assert.ok(lightBtnRule && lightBtnRule.includes('color:#1E2534 !important;') && lightBtnRule.includes('opacity:1 !important;'));
  assert.ok(lightMetaRule && lightMetaRule.includes('color:#2B3447 !important;') && lightMetaRule.includes('opacity:1 !important;'));
  assert.ok(lightHoverRule && lightHoverRule.includes('rgba(15,23,42,0.08) !important;'));
  assert.ok(paperVeilGuard && paperVeilGuard.includes('text-shadow:0 0 7px rgba('));
  assert.equal(secCss.includes('#4A5366'), false, 'Legacy low-contrast #4A5366 toolbar ink must be retired');

  // 3) visionOS thin mica inline/plugin/sidecar pills in light & dark modes + eco fallback + diff-chip anti-nesting guard
  const lightPillRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('[data-testid="entity-pill"]') && r.includes('a[href^="sidecar://"]') && r.includes('0.76'));
  const lightPillEco = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('performance') && r.includes('a[href^="sidecar://"]'));
  const darkPillRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="dark"') && r.includes('[data-testid="entity-pill"]') && r.includes('a[href^="sidecar://"]') && r.includes('#EEF3FA'));
  const diffChipGuard = SURFACE_CSS_RULES.find((r) => r.includes('[data-ag-diff-chip-file="1"]') && r.includes('[data-testid="entity-pill"]'));
  assert.ok(lightPillRule, 'Light mode must define visionOS thin mica rule for inline/entity/sidecar pills');
  for (const tok of [
    'rgba(var(--ag-wp-washi-rgb,248,247,252),0.76) !important;',
    'backdrop-filter:blur(10px) saturate(125%) !important;',
    'border:1px solid rgba(15,23,42,0.14) !important;',
    'inset 0 1px 0 rgba(255,255,255,0.78),0 1px 3px rgba(15,23,42,0.06)',
    'color:#161D2B !important;opacity:1 !important;',
    '[data-testid="best-of-n-inline"]',
    '[data-testid="live-docked"]',
    '[data-testid="autonomous-mode-inline"]',
    'button[data-sidecar]',
  ]) {
    assert.ok(lightPillRule.includes(tok), `Light visionOS pill rule must contain ${tok}`);
  }
  assert.ok(lightPillEco && lightPillEco.includes('backdrop-filter:none !important;'), 'Light mica pill must degrade cleanly in eco/motion-off mode');
  assert.ok(darkPillRule && darkPillRule.includes('opacity:1 !important;') && darkPillRule.includes('backdrop-filter:blur(10px)'), 'Dark mode pills must calibrate crisp contrast');
  assert.ok(diffChipGuard && diffChipGuard.includes('background:transparent !important;') && diffChipGuard.includes('border:0 !important;'), 'Merged diff chip inner entity-pill must avoid double-box nesting');
  assert.equal(surfCss.includes('[data-testid="cascade-system-message-toolbar"]'), false, 'optics-css-surfaces.js must never claim MSG_TOOLBAR');
});

test('prism-rim-canvas: wallpaper spectrum lifts excessive reflection/mono attenuation while preserving white core & 120fps cap', () => {
  const ops = [];
  const makeStyle = () => {
    const m = new Map();
    return { setProperty(k, v) { m.set(k, String(v)); }, getPropertyValue: (k) => m.get(k) || '', removeProperty(k) { m.delete(k); } };
  };
  const makeCtx = () => ({
    globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, strokeStyle: '', fillStyle: '',
    clearRect() {}, beginPath() {}, roundRect() {}, moveTo() {}, lineTo() {}, arcTo() {}, closePath() {},
    save() {}, restore() {}, clip() {}, translate() {}, scale() {}, fill() {}, fillRect() {},
    stroke() { ops.push(['stroke', this.lineWidth, this.globalAlpha]); },
    createRadialGradient() {
      const st = []; ops.push(['radial', st]);
      return { addColorStop(o, c) { st.push([o, c]); } };
    },
    createLinearGradient() { return { addColorStop() {} }; },
  });
  const boxes = [];
  const makeEl = (tag, attrs = {}, rect = { left: 100, top: 200, width: 420, height: 120, right: 520, bottom: 320 }) => {
    const am = new Map(Object.entries(attrs)), kids = [], ctx = tag === 'canvas' ? makeCtx() : null;
    const cls = new Set(String(attrs.class || '').split(/\s+/).filter(Boolean));
    const el = {
      tagName: tag.toUpperCase(), nodeType: 1, isConnected: true, width: 0, height: 0, style: makeStyle(),
      children: kids, parentElement: null,
      classList: { contains: (c) => cls.has(c), add: (...a) => a.forEach((c) => cls.add(c)), remove: (...a) => a.forEach((c) => cls.delete(c)) },
      getAttribute: (k) => (am.has(k) ? am.get(k) : null),
      setAttribute: (k, v) => { am.set(k, String(v)); },
      removeAttribute: (k) => am.delete(k),
      hasAttribute: (k) => am.has(k),
      get firstElementChild() { return kids[0] || null; },
      get nextElementSibling() { const p = el.parentElement; if (!p) return null; const i = p.children.indexOf(el); return i >= 0 ? p.children[i + 1] || null : null; },
      appendChild(c) { c.parentElement = el; kids.push(c); return c; },
      remove() { el.isConnected = false; },
      querySelector: (s) => (s === '.ag-cs-prism-rim-cv' ? kids.find((k) => k.className === 'ag-cs-prism-rim-cv') || null : null),
      getBoundingClientRect: () => rect,
      getContext: () => ctx,
    };
    Object.defineProperty(el, 'className', { get: () => [...cls].join(' '), set: (v) => { cls.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); } });
    return el;
  };
  const html = makeEl('html', {
    'data-ag-cs-ambient': '1', 'data-ag-cs-motion': 'ultra', 'data-ag-cs-theme': 'dark',
    'data-ag-prism-wallpaper': 'on', 'data-ag-wp-tint': '1',
  });
  const wpVars = {
    '--ag-wp-prism-0': '#15cbff', '--ag-wp-prism-1': '#bb95ff',
    '--ag-wp-prism-2': '#ff874b', '--ag-wp-prism-3': '#fca210',
  };
  const doc = {
    hidden: false, documentElement: html, createElement: (t) => makeEl(t), getElementById: () => null,
    querySelectorAll: (sel) => (sel.includes('data-ag-cs-prism-box="1"') ? boxes : []),
    addEventListener() {}, removeEventListener() {},
  };
  const prevDoc = globalThis.document, prevWin = globalThis.window, prevGcs = globalThis.getComputedStyle;
  const prevRaf = globalThis.requestAnimationFrame, prevCaf = globalThis.cancelAnimationFrame, prevPerf = globalThis.performance;
  const rafs = []; let now = 500;
  const mockGcs = (el) => (el === html ? { getPropertyValue: (k) => wpVars[k] || '' } : { borderTopLeftRadius: '12px', getPropertyValue: () => '' });
  const mockWin = { document: doc, devicePixelRatio: 1, getComputedStyle: mockGcs, addEventListener() {}, removeEventListener() {} };
  doc.defaultView = mockWin;
  globalThis.document = doc; globalThis.window = mockWin; globalThis.getComputedStyle = mockGcs;
  globalThis.requestAnimationFrame = (cb) => { rafs.push(cb); return rafs.length; };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.performance = { now: () => now };

  const reflCard = makeEl('div', { 'data-ag-cs-prism-box': '1', 'data-ag-cs-prism-reflect': 'bottom' }, { left: 100, top: 100, width: 420, height: 120, right: 520, bottom: 220 });
  boxes.push(reflCard);

  let dark = true, accent = 'follow';
  const ctl = createPrismRimCanvasController({
    isDestroyed: () => false, isDarkTheme: () => dark, motionReduced: () => false,
    getMinFrameGapMs: () => 0, getAmbientIntensity: () => 1, getAccentTone: () => accent,
    canMountRealCanvas: () => true,
    setAttrIfChanged: (el, k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); },
    runGuardedMut: (fn) => fn(),
  });
  try {
    ctl.mountNewBoxes();
    ctl.onPointerMove({ clientX: 260, clientY: 210, target: reflCard });
    while (rafs.length) rafs.shift()(now += 16);
    const darkStroke = ops.find((o) => o[0] === 'stroke');
    assert.ok(darkStroke && Math.abs(darkStroke[2] - 0.68) < 0.002, `Wallpaper dark reflect alpha must lift from 0.46 to 0.68 (got ${darkStroke?.[2]})`);
    const rad = ops.find((o) => o[0] === 'radial');
    assert.ok(rad && rad[1][0][1] === 'rgba(255,255,255,.96)' && rad[1][1][1] === '#15cbff', 'Wallpaper prism rim must retain white specular core + new dispersion stops');

    // Light + mono wallpaper mode must stay crisp (~0.72 * 0.88 = 0.6336) instead of diluted 0.46 * 0.58 = 0.2668
    dark = false; accent = 'mono'; ops.length = 0;
    ctl.onPointerMove({ clientX: 266, clientY: 210, target: reflCard });
    while (rafs.length) rafs.shift()(now += 16);
    const lightMonoStroke = ops.find((o) => o[0] === 'stroke');
    assert.ok(lightMonoStroke && lightMonoStroke[2] >= 0.60, `Wallpaper light+mono reflect alpha must avoid dilution (got ${lightMonoStroke?.[2]})`);
  } finally {
    ctl.teardown();
    globalThis.document = prevDoc; globalThis.window = prevWin; globalThis.getComputedStyle = prevGcs;
    globalThis.requestAnimationFrame = prevRaf; globalThis.cancelAnimationFrame = prevCaf; globalThis.performance = prevPerf;
  }
});

test('Wave M Track 1 hygiene: file size <= 40,960 B / <= 800 lines, 0 innerHTML, 0 :has(, 100% ASCII CSS & polarity isolation', () => {
  const files = [
    path.join(WP_DIR, 'optics-vision.js'),
    path.join(WP_DIR, 'optics-color.js'),
    path.join(ROOT, 'prism-rim-canvas.js'),
    path.join(WP_DIR, 'optics-css-secondary.js'),
    path.join(WP_DIR, 'optics-css-surfaces.js'),
    path.join(WP_DIR, 'optics-css.js'),
  ];
  assertFileHygiene(files);
  for (const abs of files) {
    const buf = fs.readFileSync(abs);
    const txt = buf.toString('utf8');
    assert.ok(buf.length <= 40960, `${path.basename(abs)} (${buf.length} B) must stay <= 40,960 B`);
    assert.ok(txt.split('\n').length <= 800, `${path.basename(abs)} must stay <= 800 lines`);
    assert.equal(/\binnerHTML\b/.test(txt), false, `${path.basename(abs)} must have 0 innerHTML`);
    assert.equal(txt.includes(':has('), false, `${path.basename(abs)} must have 0 :has(`);
  }
  assertCssHygiene(WALLPAPER_CSS, 'WALLPAPER_CSS');
  assert.equal(/[^\x00-\x7F]/.test(WALLPAPER_CSS), false, 'WALLPAPER_CSS must remain 100% ASCII');
  assert.equal(WALLPAPER_CSS_DARK.includes('data-ag-wp-live="light"'), false);
  assert.equal(WALLPAPER_CSS_LIGHT.includes('data-ag-wp-live="dark"'), false);
});
