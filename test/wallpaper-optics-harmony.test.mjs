// Wave N Track 1: 5-persona optical taxonomy, MCU DislikeAnalyzer, light Nacreous Pearl physics, HTML contract & rim tests
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { assertCssHygiene, assertFileHygiene } from './helpers/mini-dom.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const WP_DIR = path.join(ROOT, 'vendor', 'wallpaper');

const color = require(path.join(WP_DIR, 'optics-color.js'));
const vision = require(path.join(WP_DIR, 'optics-vision.js'));
const dnaMod = require(path.join(WP_DIR, 'optics-dna.js'));
const { SECONDARY_CSS_RULES } = require(path.join(WP_DIR, 'optics-css-secondary.js'));
const { SURFACE_CSS_RULES } = require(path.join(WP_DIR, 'optics-css-surfaces.js'));
const { WALLPAPER_CSS, WALLPAPER_CSS_DARK, WALLPAPER_CSS_LIGHT } = require(path.join(WP_DIR, 'optics-css.js'));
const { createPrismRimCanvasController } = require(path.join(ROOT, 'prism-rim-canvas.js'));

const VALID_PERSONAS = new Set([
  'achromatic-silver',
  'muted-pastel',
  'monochrome-jewel',
  'duotone-contrast',
  'polychrome-prism',
]);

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
function makeFrame(painter, w = 64, h = 36) {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b, a = 255] = painter(x, y, w, h);
      const off = (y * w + x) * 4;
      buf[off] = r;
      buf[off + 1] = g;
      buf[off + 2] = b;
      buf[off + 3] = a;
    }
  }
  return buf;
}
function checkBrandWcag(brand) {
  const fgRgb = brand.fg === '#ffffff' ? [255, 255, 255] : [14, 16, 21];
  const ratio = color.contrastRatioFromLuma(color.relativeLuminance(brand.rgb), color.relativeLuminance(fgRgb));
  assert.ok(ratio >= 4.5, `Brand accent ${brand.hex} vs ${brand.fg} contrast must be >= 4.5 (got ${ratio.toFixed(2)})`);
}

test('5-persona taxonomy: achromatic-silver B&W/ink eliminates fluorescent cyan rainbow on dark & light', () => {
  const bwStarPx = makeFrame((x, y) => ((x + y) % 19 === 0 ? [242, 244, 248] : [18, 19, 22]));
  const bwInkPx = makeFrame((_x, y) => (y > 26 ? [36, 37, 40] : [220, 221, 224]));

  const dnaDark = dnaMod.analyzeArtworkDna(bwStarPx, 64, 36, { isLight: false });
  const dnaLight = dnaMod.analyzeArtworkDna(bwInkPx, 64, 36, { isLight: true });
  assert.equal(dnaDark.persona, 'achromatic-silver');
  assert.equal(dnaLight.persona, 'achromatic-silver');
  assert.ok(dnaDark.p95Chroma < 0.035 && dnaDark.meanChroma < 0.028);
  assert.ok(dnaLight.p95Chroma < 0.035 && dnaLight.meanChroma < 0.028);

  const spD = vision.derivePrismSpectrumTokens(dnaDark.swatches, dnaDark.swatches[0].rgb, false, false, dnaDark);
  const spL = vision.derivePrismSpectrumTokens(dnaLight.swatches, dnaLight.swatches[0].rgb, true, false, dnaLight);
  assert.equal(spD.persona, 'achromatic-silver');
  assert.equal(spL.persona, 'achromatic-silver');
  assert.equal(spD.isMonochrome, true);
  assert.equal(spL.isMonochrome, true);

  for (const key of ['sp0', 'sp1', 'sp2', 'sp3']) {
    const okD = vision.srgbToOklch(spD[key].rgb);
    const okL = vision.srgbToOklch(spL[key].rgb);
    // Dark: liquid titanium / moonlight silver ladder (L 0.72..0.95, C <= 0.015), zero fluorescent cyan
    assert.ok(okD.L >= 0.72 && okD.L <= 0.95, `dark achromatic ${key} L must be in [0.72, 0.95] (got ${okD.L})`);
    assert.ok(okD.C <= 0.015, `dark achromatic ${key} C must be <= 0.015 (got ${okD.C}, hex=${spD[key].hex})`);
    const spreadD = Math.max(...spD[key].rgb) - Math.min(...spD[key].rgb);
    assert.ok(spreadD <= 24, `dark achromatic ${key} must never emit cyan/rainbow (rgb=${spD[key].rgb})`);
    // Light: cool silver pearl (L >= 0.78, C <= 0.02)
    assert.ok(okL.L >= 0.78 && okL.L <= 0.92, `light achromatic ${key} L must be in [0.78, 0.92] (got ${okL.L})`);
    assert.ok(okL.C <= 0.020, `light achromatic ${key} C must be <= 0.020 (got ${okL.C}, hex=${spL[key].hex})`);
  }

  // Brand accent on B&W: calm titanium silver (dark) / cool graphite (light), never cyan
  const brD = color.deriveBrandAccentTokens(dnaDark.swatches[0].rgb, false, { archetype: dnaDark.archetype, persona: spD.persona, sp0Rgb: spD.sp0.rgb });
  const brL = color.deriveBrandAccentTokens(dnaLight.swatches[0].rgb, true, { archetype: dnaLight.archetype, persona: spL.persona, sp0Rgb: spL.sp0.rgb });
  assert.ok(brD.oklch.C <= 0.020, `dark B&W brand must be calm silver, never cyan (got ${brD.hex}, C=${brD.oklch.C})`);
  assert.ok(brL.oklch.C <= 0.025, `light B&W brand must be calm graphite, never cyan (got ${brL.hex}, C=${brL.oklch.C})`);
  checkBrandWcag(brD);
  checkBrandWcag(brL);
});

test('5-persona taxonomy: muted-pastel Morandi preserves low-chroma pearl envelope & real hue without candy inflation', () => {
  const beigePx = makeFrame(() => [168, 138, 108]);
  const sagePx = makeFrame(() => [138, 162, 138]);
  const blueGreyPx = makeFrame(() => [48, 62, 82]);

  for (const [label, px, isL] of [
    ['morandi-beige-dark', beigePx, false],
    ['morandi-sage-light', sagePx, true],
    ['blue-grey-dark', blueGreyPx, false],
  ]) {
    const dna = dnaMod.analyzeArtworkDna(px, 64, 36, { isLight: isL });
    assert.equal(dna.persona, 'muted-pastel', `${label} must classify as muted-pastel (got ${dna.persona})`);
    assert.ok(dna.meanChroma < 0.075 && dna.p95Chroma < 0.115);
    const seedRgb = dna.swatches[0].rgb;
    const seedOk = vision.srgbToOklch(seedRgb);
    const sp = vision.derivePrismSpectrumTokens(dna.swatches, seedRgb, isL, false, dna);
    assert.equal(sp.persona, 'muted-pastel');
    const oks = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(sp[k].rgb));
    for (let i = 0; i < 4; i++) {
      assert.ok(oks[i].C <= 0.105, `${label} sp${i} must keep calm C <= 0.105 (got ${oks[i].C})`);
      if (isL) {
        assert.ok(oks[i].L >= 0.78 && oks[i].L <= 0.92, `${label} light nacreous L >= 0.78 (got ${oks[i].L})`);
      } else {
        assert.ok(oks[i].L >= 0.75 && oks[i].L <= 0.90, `${label} dark sp${i} clear L separation vs dark glass (got ${oks[i].L})`);
      }
    }
    assert.ok(maxHueSpread(oks.map((o) => o.H)) <= 65, `${label} must stay within harmonious narrow hue family`);
    assert.ok(hueDiff(oks[0].H, seedOk.H) <= 15, `${label} sp0 must stay faithful to wallpaper hue`);

    // Brand accent preserves wallpaper's own hue (never hardcoded 234 deg slate-blue on beige/sage)
    const br = color.deriveBrandAccentTokens(seedRgb, isL, { archetype: dna.archetype, persona: sp.persona, sp0Rgb: sp.sp0.rgb });
    assert.ok(hueDiff(br.oklch.H, oks[0].H) <= 12, `${label} brand accent must lock to sp0 hue (brH=${br.oklch.H}, sp0H=${oks[0].H})`);
    assert.ok(br.oklch.C <= 0.108, `${label} brand accent must not inflate Morandi chroma (C=${br.oklch.C})`);
    checkBrandWcag(br);
  }
});

test('5-persona taxonomy: monochrome-jewel keeps pink/forest-green/ocean-blue harmonious without ugly clashing', () => {
  // 1) Pure dark pink & soft light pink: ZERO green/cyan clash
  const darkPinkPx = makeFrame(() => [196, 108, 146]);
  const lightPinkPx = makeFrame(() => [232, 168, 188]);
  const dnaPinkD = dnaMod.analyzeArtworkDna(darkPinkPx, 64, 36, { isLight: false });
  const dnaPinkL = dnaMod.analyzeArtworkDna(lightPinkPx, 64, 36, { isLight: true });
  assert.equal(dnaPinkD.persona, 'monochrome-jewel');
  assert.equal(dnaPinkL.persona, 'monochrome-jewel');
  assert.ok(dnaPinkD.hueConcentration >= 0.72 && dnaPinkL.hueConcentration >= 0.72);

  const spPinkD = vision.derivePrismSpectrumTokens(dnaPinkD.swatches, dnaPinkD.swatches[0].rgb, false, false, dnaPinkD);
  const spPinkL = vision.derivePrismSpectrumTokens(dnaPinkL.swatches, dnaPinkL.swatches[0].rgb, true, false, dnaPinkL);
  for (const [label, sp, isL] of [['dark-pink', spPinkD, false], ['light-pink', spPinkL, true]]) {
    const oks = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(sp[k].rgb));
    assert.ok(maxHueSpread(oks.map((o) => o.H)) <= 65, `${label} analogous spread must stay <= 65 deg`);
    for (const o of oks) {
      assert.equal(o.H >= 110 && o.H <= 255, false, `${label} must NEVER clash with green/cyan/electric-blue (H=${o.H})`);
      if (isL) assert.ok(o.L >= 0.78 && o.C <= 0.105);
    }
  }
  const brPinkL = color.deriveBrandAccentTokens(dnaPinkL.swatches[0].rgb, true, { archetype: dnaPinkL.archetype, persona: spPinkL.persona, sp0Rgb: spPinkL.sp0.rgb });
  assert.equal(brPinkL.oklch.H >= 200 && brPinkL.oklch.H <= 260, false, `light pink brand must NEVER turn slate-blue (H=${brPinkL.oklch.H})`);
  checkBrandWcag(brPinkL);

  // 2) Deep forest green: ZERO Barbie pink/orange clash
  const forestPx = makeFrame(() => [74, 128, 86]);
  const dnaForest = dnaMod.analyzeArtworkDna(forestPx, 64, 36, { isLight: false });
  assert.equal(dnaForest.persona, 'monochrome-jewel');
  const spForest = vision.derivePrismSpectrumTokens(dnaForest.swatches, dnaForest.swatches[0].rgb, false, false, dnaForest);
  const forestOks = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spForest[k].rgb));
  assert.ok(maxHueSpread(forestOks.map((o) => o.H)) <= 65);
  for (const o of forestOks) {
    assert.equal(o.H >= 300 || o.H <= 85, false, `forest green must NEVER insert Barbie pink/orange (H=${o.H})`);
  }

  // 3) Deep ocean blue & 246..290 deg continuity (no hard step cliff!)
  const bluePx = makeFrame(() => [42, 96, 184]);
  const dnaBlue = dnaMod.analyzeArtworkDna(bluePx, 64, 36, { isLight: false });
  assert.equal(dnaBlue.persona, 'monochrome-jewel');
  const spBlue = vision.derivePrismSpectrumTokens(dnaBlue.swatches, dnaBlue.swatches[0].rgb, false, false, dnaBlue);
  const blueOks = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spBlue[k].rgb));
  for (const o of blueOks) {
    assert.equal(o.H >= 20 && o.H <= 110, false, `deep ocean blue must NEVER insert candy orange/yellow (H=${o.H})`);
  }
  const sp266 = vision.derivePrismSpectrumTokens([{ rgb: color.oklchToRgbGamutSafe(0.58, 0.14, 266) }], color.oklchToRgbGamutSafe(0.58, 0.14, 266), false, false);
  const sp270 = vision.derivePrismSpectrumTokens([{ rgb: color.oklchToRgbGamutSafe(0.58, 0.14, 270) }], color.oklchToRgbGamutSafe(0.58, 0.14, 270), false, false);
  const h266 = vision.srgbToOklch(sp266.sp0.rgb).H;
  const h270 = vision.srgbToOklch(sp270.sp0.rgb).H;
  assert.ok(hueDiff(h266, h270) <= 10, `246..290 deg hard cliff must be removed (H266=${h266}, H270=${h270})`);
});

test('5-persona taxonomy: duotone-contrast & polychrome-prism preserve genuine artwork palettes + light Nacreous Pearl redlines', () => {
  // 4) Duotone: Teal & Orange + dark-neon cyan/magenta (never misclassified as achromatic-silver)
  const tealOrangePx = makeFrame((x) => (x < 32 ? [24, 152, 168] : [232, 126, 48]));
  const dnaDuoD = dnaMod.analyzeArtworkDna(tealOrangePx, 64, 36, { isLight: false });
  const dnaDuoL = dnaMod.analyzeArtworkDna(tealOrangePx, 64, 36, { isLight: true });
  assert.equal(dnaDuoD.persona, 'duotone-contrast');
  assert.equal(dnaDuoD.activeHueCount, 2);
  assert.ok(dnaDuoD.top2HueCoverage >= 0.74);

  const spDuoD = vision.derivePrismSpectrumTokens(dnaDuoD.swatches, dnaDuoD.swatches[0].rgb, false, false, dnaDuoD);
  const duoOksD = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spDuoD[k].rgb));
  assert.ok(duoOksD.some((o) => hueDiff(o.H, 52) <= 20), 'duotone dark must retain warm orange peak');
  assert.ok(duoOksD.some((o) => hueDiff(o.H, 208) <= 20), 'duotone dark must retain cool teal peak');

  const darkNeonPx = makeFrame((x, y) =>
    x >= 26 && x <= 38 && y >= 10 && y <= 20 ? (x % 2 === 0 ? [0, 240, 255] : [255, 28, 178]) : [8, 10, 18]
  );
  const dnaNeon = dnaMod.analyzeArtworkDna(darkNeonPx, 64, 36, { isLight: false });
  assert.equal(dnaNeon.persona, 'duotone-contrast', 'dark-neon with high p95Chroma must NOT misclassify as achromatic-silver');

  // 5) Polychrome: 4-color anime artwork reuses all 4 real swatches in smooth cyclic order with capped chroma
  const animePx = makeFrame((x, y) =>
    y < 18 ? (x < 32 ? [240, 82, 138] : [66, 152, 245]) : (x < 32 ? [245, 178, 66] : [72, 202, 158])
  );
  const dnaPolyD = dnaMod.analyzeArtworkDna(animePx, 64, 36, { isLight: false });
  const dnaPolyL = dnaMod.analyzeArtworkDna(animePx, 64, 36, { isLight: true });
  assert.equal(dnaPolyD.persona, 'polychrome-prism');
  assert.ok(dnaPolyD.activeHueCount >= 3);

  const spPolyD = vision.derivePrismSpectrumTokens(dnaPolyD.swatches, dnaPolyD.swatches[0].rgb, false, false, dnaPolyD);
  const polyOksD = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spPolyD[k].rgb));
  for (const o of polyOksD) {
    assert.ok(o.C <= 0.155, `polychrome dark must cap chroma <= 0.155 (got ${o.C})`);
    assert.ok(o.L >= 0.72 && o.L <= 0.90);
  }
  const realSwatchHues = dnaPolyD.swatches.map((s) => vision.srgbToOklch(s.rgb).H);
  for (const rh of realSwatchHues) {
    assert.ok(polyOksD.some((o) => hueDiff(o.H, rh) <= 22), `polychrome dark must reuse genuine swatch hue ${rh}`);
  }

  // Light Nacreous Pearl hard physical redlines across chromatic personas: L >= 0.78, C <= 0.105, dH <= 65 deg
  const spDuoL = vision.derivePrismSpectrumTokens(dnaDuoL.swatches, dnaDuoL.swatches[0].rgb, true, false, dnaDuoL);
  const spPolyL = vision.derivePrismSpectrumTokens(dnaPolyL.swatches, dnaPolyL.swatches[0].rgb, true, false, dnaPolyL);
  for (const [label, spL] of [['duotone-light', spDuoL], ['polychrome-light', spPolyL]]) {
    const oksL = ['sp0', 'sp1', 'sp2', 'sp3'].map((k) => vision.srgbToOklch(spL[k].rgb));
    for (let i = 0; i < 4; i++) {
      assert.ok(oksL[i].L >= 0.78 && oksL[i].L <= 0.92, `${label} sp${i} must obey Nacreous Pearl L >= 0.78 (got ${oksL[i].L})`);
      assert.ok(oksL[i].C >= 0.042 && oksL[i].C <= 0.105, `${label} sp${i} must obey Nacreous Pearl C in [0.042, 0.105] (got ${oksL[i].C})`);
    }
    assert.ok(maxHueSpread(oksL.map((o) => o.H)) <= 65, `${label} Nacreous Pearl dispersion must stay <= 65 deg`);
  }
});

test('MCU DislikeAnalyzer: muddy olive / bile yellow-green (H in [92,126], C>0.045, L<0.72) corrected across full pipeline', () => {
  const fixed113 = color.fixDislikedOklch(0.61, 0.10, 113);
  const fixed98 = color.fixDislikedOklch(0.55, 0.09, 98);
  assert.equal(fixed113.fixed, true);
  assert.equal(fixed98.fixed, true);
  assert.equal(fixed113.H >= 92 && fixed113.H <= 126, false);
  assert.equal(fixed98.H >= 92 && fixed98.H <= 126, false);
  assert.equal(color.fixDislikedOklch(0.60, 0.10, 150).fixed, false, 'True emerald H=150 must stay untouched');
  assert.equal(color.fixDislikedOklch(0.60, 0.02, 110).fixed, false, 'Neutral gray C<=0.045 must stay untouched');

  const olivePx = makeFrame(() => [132, 138, 62]);
  for (const isL of [false, true]) {
    const dna = dnaMod.analyzeArtworkDna(olivePx, 64, 36, { isLight: isL });
    const sp = vision.derivePrismSpectrumTokens(dna.swatches, dna.swatches[0].rgb, isL, false, dna);
    const dp = vision.resolveDualPaletteTokens({ vibrantSeed: [132, 138, 62], mutedSeed: [132, 138, 62], meanChroma: 0.10, p95Chroma: 0.10, hueConcentration: 1 }, isL);
    const br = color.deriveBrandAccentTokens(dna.swatches[0].rgb, isL, { archetype: dna.archetype, persona: sp.persona, sp0Rgb: sp.sp0.rgb });
    for (const [tag, rgb] of [
      ['sp0', sp.sp0.rgb], ['sp1', sp.sp1.rgb], ['sp2', sp.sp2.rgb], ['sp3', sp.sp3.rgb],
      ['dual-vibrant', dp.vibrantRgb], ['brand', br.rgb],
    ]) {
      const o = vision.srgbToOklch(rgb);
      assert.equal(o.H >= 92 && o.H <= 126 && o.C > 0.045, false, `olive (${isL ? 'light' : 'dark'}) ${tag} must avoid muddy zone (H=${o.H}, C=${o.C})`);
    }
    checkBrandWcag(br);
  }

  // Codex P2 guard: low-chroma neutral/edge sampling with H in [109,128] or achromatic option must never emit neon green
  assert.equal(color.fixDislikedOklch(0.60, 0.10, 118, { achromatic: true }).fixed, false);
  const lightFix = color.fixDislikedOklch(0.60, 0.14, 118, { light: true, strict: true });
  assert.ok(lightFix.C <= 0.095, `light strict fixDislikedOklch must cap chroma <= 0.095 (got ${lightFix.C})`);
  const edgeNeutralSp = vision.derivePrismSpectrumTokens([[120, 128, 118]], [120, 128, 118], true, false, null);
  assert.equal(edgeNeutralSp.persona, 'achromatic-silver');
  for (const k of ['sp0', 'sp1', 'sp2', 'sp3']) {
    const o = vision.srgbToOklch(edgeNeutralSp[k].rgb);
    assert.ok(o.C <= 0.02, `achromatic edge sample ${k} must remain silver (C=${o.C})`);
  }
  const lowChromaTintSp = vision.derivePrismSpectrumTokens([[116, 129, 108]], [116, 129, 108], true, false, { meanChroma: 0.040, p95Chroma: 0.048, hueConcentration: 0.9 });
  for (const k of ['sp0', 'sp1', 'sp2', 'sp3']) {
    const o = vision.srgbToOklch(lowChromaTintSp[k].rgb);
    assert.ok(o.L >= 0.78 && o.C <= 0.105, `light H=109..128 Nacreous Pearl ${k} must stay pastel (L=${o.L}, C=${o.C})`);
  }
});

test('runtime-dom cross-track HTML contract: data-ag-wp-persona (5-value) & data-ag-wp-bottom-aura lifecycle + 0 residue', () => {
  const attrs = new Map();
  const styles = new Map();
  const makeStyle = () => ({
    setProperty(k, v) { styles.set(String(k), String(v)); },
    getPropertyValue: (k) => styles.get(String(k)) || '',
    removeProperty(k) { styles.delete(String(k)); },
  });
  const makeNode = (tag) => ({
    tagName: tag.toUpperCase(),
    style: makeStyle(),
    children: [],
    classList: { contains: () => false },
    setAttribute(k, v) { attrs.set(String(k), String(v)); },
    getAttribute: (k) => (attrs.has(String(k)) ? attrs.get(String(k)) : null),
    hasAttribute: (k) => attrs.has(String(k)),
    removeAttribute(k) { attrs.delete(String(k)); },
    appendChild(c) { this.children.push(c); return c; },
    insertBefore(c) { this.children.unshift(c); return c; },
    remove() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  });
  const html = makeNode('html');
  const head = makeNode('head');
  const body = makeNode('body');
  const styleNodes = new Map();
  const doc = {
    hidden: false, documentElement: html, head, body,
    createElement: (t) => {
      const n = makeNode(t);
      let _id = '';
      Object.defineProperty(n, 'id', { get: () => _id, set: (v) => { _id = v; styleNodes.set(v, n); } });
      return n;
    },
    getElementById: (id) => styleNodes.get(id) || null,
    querySelector: () => null,
  };
  const win = { innerWidth: 1440, innerHeight: 900, dispatchEvent() {}, addEventListener() {}, removeEventListener() {} };
  const sandbox = {
    window: win, globalThis: null, document: doc,
    Float32Array, Float64Array, Int32Array, Uint8Array, Uint8ClampedArray,
    Math, Date, JSON, Map, Set, Array, Object, String, Number, Boolean, RegExp, WeakMap,
  };
  sandbox.globalThis = sandbox;
  for (const rel of [
    'optics-color.js', 'optics-vision.js', 'optics-dna.js', 'optics-tokens.js',
    'optics-css-stages.js', 'optics-css-theater.js', 'optics-css-surfaces.js',
    'optics-css-secondary.js', 'optics-css.js', 'living-stage.js', 'runtime-curator.js', 'runtime-dom.js',
  ]) {
    vm.runInNewContext(fs.readFileSync(path.join(WP_DIR, rel), 'utf8'), sandbox, { filename: rel });
  }

  let activeSlot = { stage: 'melt', exposure: 0.4, blurPx: 0, vibe: 'static', advanced: {} };
  const bwDna = dnaMod.analyzeArtworkDna(makeFrame(() => [20, 21, 24]), 64, 36, { isLight: false });
  const rt = {
    destroyed: false, peekActive: false, splitPct: 50, focalPoint: { fx: 0.5, fy: 0.42 },
    state: { enabled: true, _hasV2: true, adaptiveTint: true },
    dnaData: bwDna, paletteData: bwDna,
    layoutMetrics: { scene: 'conv', narrow: false, colLeft: 100, colRight: 900, colWidth: 800, seatWidth: 1180, apL: 0, apT: 0, apR: 0, apB: 0, apW: 0, apH: 0, sbApT: 0, sbApB: 0, sbApH: 0, plaqueLeft: 272 },
    curator: {
      getThemeProfile: () => color.DEFAULT_THEME_PROFILES['obsidian-dark'],
      getActiveSlot: () => activeSlot,
      detectHostThemeMeta: () => ({ theme: 'dark', motion: 'standard' }),
      getCurrentMediaKey: () => 'local:bw',
      isMediaCustomized: () => false,
    },
    homePlaque: { sync() {}, unmount() {}, syncVisibilityOnly() {} },
    livingStage: { syncTheaterAct() {}, syncMicaLoop() {}, stopMica() {}, teardownAll() {} },
  };
  const dom = sandbox.__agPrismWpRuntimeDom.createRuntimeDomHelpers({
    win, doc, bridge: {}, rt, notify() {}, getProceduralMod: () => null,
    isBrowserHoleActive: () => false, shouldPauseDynamic: () => false,
  });

  // Default: achromatic-silver persona + bottomAura default "1"
  dom.applyCssVars({ forceSync: true });
  assert.equal(html.getAttribute('data-ag-wp-persona'), 'achromatic-silver');
  assert.ok(VALID_PERSONAS.has(html.getAttribute('data-ag-wp-persona')));
  assert.equal(html.getAttribute('data-ag-wp-mono'), '1');
  assert.equal(html.getAttribute('data-ag-wp-bottom-aura'), '1', 'bottomAura default must write "1"');

  // Explicit advanced.bottomAura === false -> "0", and switch DNA to pure pink monochrome-jewel
  activeSlot = { stage: 'melt', exposure: 0.4, blurPx: 0, vibe: 'static', advanced: { bottomAura: false } };
  const pinkDna = dnaMod.analyzeArtworkDna(makeFrame(() => [196, 108, 146]), 64, 36, { isLight: false });
  rt.dnaData = rt.paletteData = pinkDna;
  dom.applyCssVars({ forceSync: true });
  assert.equal(html.getAttribute('data-ag-wp-persona'), 'monochrome-jewel');
  assert.equal(html.getAttribute('data-ag-wp-mono'), null);
  assert.equal(html.getAttribute('data-ag-wp-bottom-aura'), '0', 'explicit bottomAura=false must write "0"');

  // adaptiveTint=false clears data-ag-wp-persona while keeping bottom-aura contract
  rt.state.adaptiveTint = false;
  dom.applyCssVars({ forceSync: true });
  assert.equal(html.getAttribute('data-ag-wp-persona'), null);
  assert.equal(html.getAttribute('data-ag-wp-bottom-aura'), '0');

  // Teardown / cleanup removes both data-ag-wp-persona & data-ag-wp-bottom-aura with 0 residue
  dom.clearCssVarsAndAttrs();
  assert.equal(html.getAttribute('data-ag-wp-persona'), null);
  assert.equal(html.getAttribute('data-ag-wp-bottom-aura'), null);
  assert.equal(html.getAttribute('data-ag-wp-mono'), null);
});

test('Fig.1 light-wallpaper layered legibility: bare toolbar sharp ink + visionOS thin mica pills + APCA |Lc| >= 70', () => {
  const secCss = SECONDARY_CSS_RULES.join('\n');
  const surfCss = SURFACE_CSS_RULES.join('\n');

  const paleGreyWall = [212, 217, 226];
  const washiBase = [248, 247, 252];
  const pillCompositeBg = blendOver(washiBase, paleGreyWall, 0.76);
  const lcToolbarPrimary = Math.abs(vision.computeApcaLc('#1E2534', paleGreyWall));
  const lcToolbarSecondary = Math.abs(vision.computeApcaLc('#2B3447', paleGreyWall));
  const lcPillInk = Math.abs(vision.computeApcaLc('#161D2B', pillCompositeBg));
  assert.ok(lcToolbarPrimary >= 70, `Light bare toolbar ink #1E2534 on pale grey must achieve |Lc| >= 70 (got ${lcToolbarPrimary})`);
  assert.ok(lcToolbarSecondary >= 65, `Light bare toolbar secondary #2B3447 must achieve |Lc| >= 65 (got ${lcToolbarSecondary})`);
  assert.ok(lcPillInk >= 85, `Light visionOS mica pill ink #161D2B on 0.76 mica composite must achieve |Lc| >= 85 (got ${lcPillInk})`);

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

  const lightPillRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('[data-testid="entity-pill"]') && r.includes('a[href^="sidecar://"]') && r.includes('0.76'));
  const lightPillEco = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="light"') && r.includes('performance') && r.includes('a[href^="sidecar://"]'));
  const darkPillRule = SURFACE_CSS_RULES.find((r) => r.includes('data-ag-wp-live="dark"') && r.includes('[data-testid="entity-pill"]') && r.includes('a[href^="sidecar://"]') && r.includes('#EEF3FA'));
  const diffChipGuard = SURFACE_CSS_RULES.find((r) => r.includes('[data-ag-diff-chip-file="1"]') && r.includes('[data-testid="entity-pill"]'));
  assert.ok(lightPillRule && lightPillEco && darkPillRule && diffChipGuard);
  assert.equal(surfCss.includes('[data-testid="cascade-system-message-toolbar"]'), false, 'optics-css-surfaces.js must never claim MSG_TOOLBAR');
});

test('prism-rim-canvas: light Nacreous Pearl narrow beam (95..130px, 0-35% white core, <=0.42 alpha, 85% zero) & dark prism preserved', () => {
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
    createRadialGradient(...args) {
      const st = []; ops.push(['radial', args[5], st]);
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
    '--ag-wp-prism-0': '#c8ddf5', '--ag-wp-prism-1': '#d6d0f2',
    '--ag-wp-prism-2': '#e4d5f0', '--ag-wp-prism-3': '#d2e2f6',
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

  const compCard = makeEl('div', { class: 'surface-composer-card', 'data-ag-cs-prism-box': '1' }, { left: 100, top: 100, width: 420, height: 120, right: 520, bottom: 220 });
  const reflCard = makeEl('div', { 'data-ag-cs-prism-box': '1', 'data-ag-cs-prism-reflect': 'bottom' }, { left: 100, top: 640, width: 420, height: 120, right: 520, bottom: 760 });
  boxes.push(compCard, reflCard);

  let dark = true;
  const ctl = createPrismRimCanvasController({
    isDestroyed: () => false, isDarkTheme: () => dark, motionReduced: () => false,
    getMinFrameGapMs: () => 0, getAmbientIntensity: () => 1, getAccentTone: () => 'follow',
    canMountRealCanvas: () => true,
    setAttrIfChanged: (el, k, v) => { if (el.getAttribute(k) !== v) el.setAttribute(k, v); },
    runGuardedMut: (fn) => fn(),
  });
  try {
    ctl.mountNewBoxes();
    // Dark mode retains high-quality 240px prism + 0.68 wallpaper reflection alpha
    ctl.onPointerMove({ clientX: 260, clientY: 750, target: reflCard });
    while (rafs.length) rafs.shift()(now += 16);
    const darkReflStroke = ops.find((o) => o[0] === 'stroke');
    assert.ok(darkReflStroke && Math.abs(darkReflStroke[2] - 0.68) < 0.002, `Dark reflect alpha must stay 0.68 (got ${darkReflStroke?.[2]})`);
    const darkRad = ops.find((o) => o[0] === 'radial');
    assert.ok(darkRad && darkRad[2][0][1] === 'rgba(255,255,255,.96)' && darkRad[2][1][1] === '#c8ddf5');

    // Light Nacreous Pearl mode on composer card: radius 95..130px, 0-35% white core, 35-78% two pastel bands, 85% zero, alpha <= 0.42
    dark = false; ops.length = 0;
    ctl.onPointerMove({ clientX: 260, clientY: 120, target: compCard });
    while (rafs.length) rafs.shift()(now += 16);
    const lightStroke = ops.find((o) => o[0] === 'stroke');
    assert.ok(lightStroke && lightStroke[2] > 0 && lightStroke[2] <= 0.42, `Light Nacreous Pearl max alpha must be <= 0.42 (got ${lightStroke?.[2]})`);
    const lightRad = ops.find((o) => o[0] === 'radial' && o[2][0]?.[1] === 'rgba(255,255,255,.98)');
    assert.ok(lightRad, 'Light Nacreous Pearl must render pure white specular core');
    assert.ok(lightRad[1] >= 95 && lightRad[1] <= 130, `Light beam radius must be narrowed to 95..130px (got ${lightRad[1]})`);
    assert.ok(lightRad[2][1][0] >= 0.33 && lightRad[2][1][0] <= 0.36 && lightRad[2][1][1] === 'rgba(255,255,255,.92)');
    assert.ok(lightRad[2][2][0] >= 0.50 && lightRad[2][2][0] <= 0.62 && lightRad[2][2][1] === '#c8ddf5');
    assert.ok(lightRad[2][3][0] >= 0.70 && lightRad[2][3][0] <= 0.78 && lightRad[2][3][1] === '#d6d0f2');
    assert.ok(Math.abs(lightRad[2][4][0] - 0.85) < 0.01 && lightRad[2][4][1].endsWith('00'));
    // Verify light reflection alpha stays <= 0.42 too
    ops.length = 0;
    ctl.onPointerMove({ clientX: 260, clientY: 750, target: reflCard });
    while (rafs.length) rafs.shift()(now += 16);
    const lightReflStroke = ops.find((o) => o[0] === 'stroke');
    assert.ok(lightReflStroke && lightReflStroke[2] > 0 && lightReflStroke[2] <= 0.42, `Light reflect alpha must be <= 0.42 (got ${lightReflStroke?.[2]})`);
    const lightReflRad = ops.find((o) => o[0] === 'radial' && o[2][0]?.[1] === 'rgba(255,255,255,.98)');
    assert.ok(lightReflRad && lightReflRad[1] >= 95 && lightReflRad[1] <= 130, `Light reflect radius must be 95..130px (got ${lightReflRad?.[1]})`);
  } finally {
    ctl.teardown();
    globalThis.document = prevDoc; globalThis.window = prevWin; globalThis.getComputedStyle = prevGcs;
    globalThis.requestAnimationFrame = prevRaf; globalThis.cancelAnimationFrame = prevCaf; globalThis.performance = prevPerf;
  }
});

test('Wave N Track 1 hygiene: file size <= 40,960 B / <= 800 lines, 0 innerHTML, 0 :has(, 100% ASCII CSS & polarity isolation', () => {
  const files = [
    path.join(WP_DIR, 'optics-dna.js'),
    path.join(WP_DIR, 'optics-vision.js'),
    path.join(WP_DIR, 'optics-color.js'),
    path.join(WP_DIR, 'runtime-dom.js'),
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
