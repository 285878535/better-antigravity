// 声明式配置单一真相源（L0 契约层，零副作用、零外部依赖）
// 自动派生 DEFAULT_CONFIG、VALIDATORS、validateConfigEntry 与 reconcileConfigAliases。
'use strict';

const STYLE_ID = 'ag-prism-css';
const LEGACY_STYLE_ID = 'ag-claude-style-css';
const SETTING_BINDING = '__agPrismSetting';
const LEGACY_SETTING_BINDING = '__agClaudeStyleSetting';
const OMNI_BINDING = '__agPrismOmniCall';
const SIDEBAR_BINDING = '__agPrismSidebarCall';
const INLINE_DIFF_BINDING = '__agPrismInlineDiffCall';
const PARTITIONS_BINDING = '__agPrismPartitionsCall';
const PRISM_DOCK_BINDING = '__agPrismDockCall';
const COMPOSER_DRAFTS_BINDING = '__agPrismComposerDraftsRpc';

const CANONICAL_LANG_VALUES = Object.freeze(['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
const ON_OFF_VALUES = Object.freeze(['on', 'off']);
const AUTO_ON_OFF_VALUES = Object.freeze(['auto', 'on', 'off']);

const DEFAULT_FEATURES = Object.freeze({});
const FRESH_INSTALL_CONFIG_VERSION = 2;

function validateFeaturesConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return null;
    if (key === 'dockWidthPx') {
      if (!Number.isInteger(value) || value < 380 || value > 560) return null;
      out.dockWidthPx = value;
    } else if (typeof value === 'boolean') {
      out[key] = value;
    } else {
      return null;
    }
  }
  return out;
}

// 声明式配置 Schema：保持字段顺序与 DEFAULT_CONFIG / VALIDATORS / config.example.json 100% 对齐
const CONFIG_SCHEMA = {
  language: Object.freeze({ type: 'enum', values: CANONICAL_LANG_VALUES, default: 'auto', aliasPair: 'lang', aliasKind: 'string' }),
  lang: Object.freeze({ type: 'enum', values: CANONICAL_LANG_VALUES, default: 'auto', aliasOf: 'language' }),
  palette: Object.freeze({
    type: 'enum',
    values: Object.freeze(['harness', 'obsidian', 'warm', 'host', 'claude']),
    default: 'harness',
    legacyMap: Object.freeze({ claude: 'warm' }),
  }),
  themeOverride: Object.freeze({ type: 'enum', values: Object.freeze(['auto', 'dark', 'light']), default: 'auto' }),
  motionLevel: Object.freeze({ type: 'enum', values: Object.freeze(['off', 'subtle', 'standard', 'ultra']), default: 'standard' }),
  performanceMode: Object.freeze({ type: 'enum', values: Object.freeze(['balanced', 'performance', 'quality', 'auto', 'eco']), default: 'balanced', legacyMap: Object.freeze({ auto: 'balanced', eco: 'performance' }) }),
  ignoreReducedMotion: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn' }),
  targetFps: Object.freeze({ type: 'enum', values: Object.freeze(['60', '120', '180', 'native']), default: '180' }),
  telemetryModule: Object.freeze({ type: 'enum', values: AUTO_ON_OFF_VALUES, default: 'auto', coerceBoolToOnOff: true }),
  telemetryQuotaMode: Object.freeze({ type: 'enum', values: Object.freeze(['compact', 'both']), default: 'compact' }),
  effortSliderModule: Object.freeze({ type: 'enum', values: AUTO_ON_OFF_VALUES, default: 'auto', coerceBoolToOnOff: true }),
  effortMemory: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  homeLayout: Object.freeze({ type: 'enum', values: Object.freeze(['studio', 'classic', 'off']), default: 'studio', aliasPair: 'homeMode', aliasKind: 'string' }),
  homeMode: Object.freeze({ type: 'enum', values: Object.freeze(['studio', 'classic', 'off']), default: 'studio', aliasOf: 'homeLayout' }),
  composerRestyle: Object.freeze({ type: 'boolean', default: true, aliasPair: 'composer', aliasKind: 'boolOnOff' }),
  composer: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', aliasOf: 'composerRestyle' }),
  placeholderStyle: Object.freeze({ type: 'enum', values: Object.freeze(['studio', 'host']), default: 'studio', aliasPair: 'promptStyle', aliasKind: 'string' }),
  promptStyle: Object.freeze({ type: 'enum', values: Object.freeze(['studio', 'host']), default: 'studio', aliasOf: 'placeholderStyle' }),
  logoInk: Object.freeze({ type: 'enum', values: Object.freeze(['accent', 'foreground']), default: 'accent' }),
  sidebarRestyle: Object.freeze({ type: 'boolean', default: true, aliasPair: 'sidebar', aliasKind: 'boolOnOff' }),
  sidebar: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', aliasOf: 'sidebarRestyle' }),
  sidebarCompact: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn' }),
  sidebarNavFold: Object.freeze({ type: 'enum', values: Object.freeze(['off', 'on']), default: 'off', coerceBoolToOnOff: true }),
  projectPartitions: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true }),
  smoothCaret: Object.freeze({ type: 'boolean', default: true, stringBoolMode: 'notOff' }),
  scrollBottomMotion: Object.freeze({ type: 'enum', values: Object.freeze(['smooth', 'instant']), default: 'smooth' }),
  contextMenu: Object.freeze({ type: 'boolean', default: true, stringBoolMode: 'notOff' }),
  accentTone: Object.freeze({ type: 'enum', values: Object.freeze(['follow', 'cobalt', 'iris', 'amber', 'mono']), default: 'follow' }),
  userBubbleStyle: Object.freeze({ type: 'enum', values: Object.freeze(['classic', 'prism', 'aura']), default: 'classic', dockOnly: true }),
  permissionIconTone: Object.freeze({ type: 'enum', values: Object.freeze(['off', 'duotone']), default: 'off', dockOnly: true }),
  cornerStyle: Object.freeze({ type: 'enum', values: Object.freeze(['sharp', 'balanced', 'soft']), default: 'balanced' }),
  surfaceHierarchy: Object.freeze({ type: 'enum', values: Object.freeze(['codex', 'native']), default: 'codex' }),
  borderContrast: Object.freeze({ type: 'enum', values: Object.freeze(['crisp', 'subtle']), default: 'crisp' }),
  inlineCodeStyle: Object.freeze({ type: 'enum', values: Object.freeze(['neutral', 'ice', 'mint', 'native']), default: 'neutral' }),
  gitBranchBar: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  miniIdeModule: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  quickTerminalModule: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  filePathTooltip: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  fileClickMiniIde: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true }),
  fileDblClickMiniIde: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  footerUserName: Object.freeze({ type: 'string', default: '', maxLength: 64 }),
  footerPlanLabel: Object.freeze({ type: 'string', default: '', maxLength: 32 }),
  chatFont: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'system-sans', 'noto-sans', 'inter', 'harmony', 'custom']), default: 'default' }),
  chatFontCustom: Object.freeze({ type: 'string', default: '', maxLength: 160 }),
  chatFontSize: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'sm', 'md', 'lg', 'xl']), default: 'default' }),
  chatLineHeight: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'compact', 'normal', 'relaxed']), default: 'default' }),
  chatTextColor: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  sidebarFont: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'follow-chat', 'system-sans', 'noto-sans', 'inter', 'harmony']), default: 'default' }),
  sidebarFontSize: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'xs', 'sm', 'md', 'lg']), default: 'default' }),
  sidebarTextColor: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  uiFontSize: Object.freeze({ type: 'enum', values: Object.freeze(['default', '12px', '14px', '16px']), default: 'default', dockOnly: true }),
  codeFont: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'jetbrains', 'cascadia', 'sfmono', 'custom']), default: 'default' }),
  codeFontCustom: Object.freeze({ type: 'string', default: '', maxLength: 160 }),
  codeFontSize: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'xs', 'sm', 'md', 'lg']), default: 'default' }),
  codeWrap: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true }),
  inlineCodeColor: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  inlineCodeBg: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  codeBlockColor: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  codeBlockBg: Object.freeze({ type: 'string', default: '', maxLength: 48 }),
  codeLigatures: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn' }),
  omniModule: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true }),
  linkTarget: Object.freeze({ type: 'enum', values: Object.freeze(['builtin', 'external']), default: 'builtin' }),
  sidebarStudio: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true }),
  hostLocalization: Object.freeze({ type: 'enum', values: AUTO_ON_OFF_VALUES, default: 'auto' }),
  autoUpdate: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true }),
  updateChannel: Object.freeze({ type: 'enum', values: Object.freeze(['stable', 'beta']), default: 'stable' }),
  autoArchiveOnExit: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn' }),
  pollIntervalMs: Object.freeze({ type: 'integer', default: 2500, min: 500, max: 60000, inValidators: false }),
  configVersion: Object.freeze({ type: 'integer', default: 1, min: 1, max: 10, inValidators: false }),
  autoPromptCdpRelaunch: Object.freeze({ type: 'boolean', optional: true, strictBoolean: true, inValidators: false }),
  autoRelaunchOnBareLaunch: Object.freeze({ type: 'boolean', optional: true, strictBoolean: true, inValidators: false }),
  prismDockPinned: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn' }),
  sidePanelVerticalTabs: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true, dockOnly: true }),
  customCss: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true, dockOnly: true }),
  uiFont: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'system-sans', 'noto-sans', 'inter', 'harmony', 'custom']), default: 'default', dockOnly: true }),
  uiFontCustom: Object.freeze({ type: 'string', default: '', maxLength: 160, dockOnly: true }),
  terminalFont: Object.freeze({ type: 'enum', values: Object.freeze(['default', 'jetbrains', 'cascadia', 'sfmono', 'nerd-mono', 'custom']), default: 'default', dockOnly: true }),
  terminalFontCustom: Object.freeze({ type: 'string', default: '', maxLength: 160, dockOnly: true }),
  contextGuard: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true, dockOnly: true }),
  compactThreshold: Object.freeze({ type: 'enum', values: Object.freeze(['off', '75', '80', '85', '90']), default: '80', dockOnly: true }),
  telemetryMetrics: Object.freeze({ type: 'string', default: '', maxLength: 160, dockOnly: true }),
  telemetrySpeedCard: Object.freeze({ type: 'boolean', default: false, stringBoolMode: 'strictOn', dockOnly: true }),
  telemetryCardOrder: Object.freeze({ type: 'string', default: '', maxLength: 160, dockOnly: true }),
  storageGuard: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true, dockOnly: true }),
  hostPerf: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true, dockOnly: true }),
  composerDrafts: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true, dockOnly: true }),
  inlineDiff: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true, dockOnly: true }),
  strictInputFocus: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'on', coerceBoolToOnOff: true, dockOnly: true }),
  batterySaver: Object.freeze({ type: 'enum', values: ON_OFF_VALUES, default: 'off', coerceBoolToOnOff: true, dockOnly: true }),
};
Object.defineProperty(CONFIG_SCHEMA, 'features', {
  value: Object.freeze({ type: 'object', optional: true, inValidators: false, customValidate: validateFeaturesConfig }),
  enumerable: false,
});
Object.freeze(CONFIG_SCHEMA);

const DEFAULT_CONFIG = {};
const VALIDATORS = {};
const STRING_ALIAS_PAIRS = [];
const BOOL_ON_OFF_ALIAS_PAIRS = [];
const STRING_BOOL_COERCIONS = [];
const BOOL_TO_ON_OFF_KEYS = [];
const LEGACY_VALUE_MAPS = [];

for (const [key, spec] of Object.entries(CONFIG_SCHEMA)) {
  if (!spec.optional) {
    DEFAULT_CONFIG[key] = spec.default;
  }
  if (spec.inValidators !== false) {
    if (spec.type === 'boolean') {
      VALIDATORS[key] = 'boolean';
    } else if (spec.type === 'enum' && Array.isArray(spec.values)) {
      VALIDATORS[key] = [...spec.values];
    } else if (spec.type === 'string') {
      VALIDATORS[key] = 'string';
    }
  }
  if (spec.aliasPair && spec.aliasKind === 'string') {
    STRING_ALIAS_PAIRS.push([key, spec.aliasPair]);
  } else if (spec.aliasPair && spec.aliasKind === 'boolOnOff') {
    BOOL_ON_OFF_ALIAS_PAIRS.push([key, spec.aliasPair]);
  }
  if (spec.stringBoolMode) {
    STRING_BOOL_COERCIONS.push([key, spec.stringBoolMode]);
  }
  if (spec.coerceBoolToOnOff) {
    BOOL_TO_ON_OFF_KEYS.push(key);
  }
  if (spec.legacyMap) {
    LEGACY_VALUE_MAPS.push([key, spec.legacyMap]);
  }
}

function validateConfigEntry(key, value) {
  if (!Object.prototype.hasOwnProperty.call(CONFIG_SCHEMA, key)) return false;
  const spec = CONFIG_SCHEMA[key];
  if (typeof spec.customValidate === 'function') {
    return spec.customValidate(value) !== null;
  }
  if (spec.type === 'integer') {
    return typeof value === 'number' && Number.isInteger(value) && value >= spec.min && value <= spec.max;
  }
  if (spec.type === 'boolean') {
    if (spec.strictBoolean) return typeof value === 'boolean';
    return typeof value === 'boolean' || value === 'on' || value === 'off';
  }
  if (spec.type === 'enum' && Array.isArray(spec.values)) {
    return typeof value === 'string' && spec.values.includes(value);
  }
  if (spec.type === 'string') {
    if (typeof value !== 'string') return false;
    const maxLen = Number.isInteger(spec.maxLength) && spec.maxLength > 0 ? spec.maxLength : 160;
    return value.length <= maxLen && !/[\0\r\n]/.test(value);
  }
  return false;
}

const _autoPerfModeConfigs = new WeakSet();

function isPerformanceModeExplicit(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) return false;
  if (!Object.prototype.hasOwnProperty.call(rawConfig, 'performanceMode')) return false;
  const raw = rawConfig.performanceMode;
  if (typeof raw !== 'string') return false;
  const norm = raw.trim().toLowerCase();
  return norm === 'performance' || norm === 'eco' || norm === 'balanced' || norm === 'quality';
}

function wasPerformanceModeAuto(config) {
  return Boolean(config && typeof config === 'object' && _autoPerfModeConfigs.has(config));
}

function reconcileConfigAliases(raw) {
  const out = raw && typeof raw === 'object' ? { ...raw } : {};
  const has = (k) => Object.prototype.hasOwnProperty.call(out, k);
  if (has('features') && out.features && typeof out.features === 'object' && !Array.isArray(out.features)) {
    out.features = { ...out.features };
  }
  const rawPerfAuto =
    has('performanceMode') && typeof out.performanceMode === 'string' && out.performanceMode.trim().toLowerCase() === 'auto';

  for (const [primary, alias] of STRING_ALIAS_PAIRS) {
    if (has(primary)) {
      out[alias] = out[primary];
    } else if (has(alias)) {
      out[primary] = out[alias];
    }
  }

  if (typeof out.language === 'string') {
    const lowLang = out.language.trim().toLowerCase().replace(/_/g, '-');
    if (lowLang === 'yue' || lowLang.startsWith('yue-') || lowLang === 'zh-yue' || lowLang.includes('cantonese')) {
      out.language = 'zh-CN';
      out.lang = 'zh-CN';
    }
  }

  const isFalseLike = (v) =>
    v === false || (typeof v === 'string' && /^(?:off|false)$/i.test(v.trim()));
  for (const [boolKey, onOffKey] of BOOL_ON_OFF_ALIAS_PAIRS) {
    if (has(boolKey)) {
      const on = !isFalseLike(out[boolKey]);
      out[boolKey] = on;
      out[onOffKey] = on ? 'on' : 'off';
    } else if (has(onOffKey)) {
      const on = !isFalseLike(out[onOffKey]);
      out[boolKey] = on;
      out[onOffKey] = on ? 'on' : 'off';
    }
  }

  for (const [key, mode] of STRING_BOOL_COERCIONS) {
    if (has(key) && typeof out[key] === 'string') {
      out[key] =
        mode === 'strictOn'
          ? out[key] === 'on' || out[key] === 'true'
          : out[key] !== 'off' && out[key] !== 'false';
    }
  }

  for (const key of BOOL_TO_ON_OFF_KEYS) {
    if (has(key) && typeof out[key] === 'boolean') {
      out[key] = out[key] ? 'on' : 'off';
    }
  }

  for (const [key, map] of LEGACY_VALUE_MAPS) {
    if (has(key) && typeof out[key] === 'string' && Object.prototype.hasOwnProperty.call(map, out[key])) {
      out[key] = map[out[key]];
    }
  }

  for (const strKey of ['chatFontCustom', 'codeFontCustom', 'chatTextColor', 'sidebarTextColor', 'inlineCodeColor', 'inlineCodeBg', 'codeBlockColor', 'codeBlockBg', 'uiFontCustom', 'terminalFontCustom']) {
    if (has(strKey)) {
      const maxLen = CONFIG_SCHEMA[strKey].maxLength || 160;
      out[strKey] = typeof out[strKey] === 'string' ? out[strKey].replace(/[\0\r\n]/g, '').slice(0, maxLen) : '';
    }
  }

  for (const listKey of ['telemetryMetrics', 'telemetryCardOrder']) {
    if (has(listKey)) {
      const maxLen = CONFIG_SCHEMA[listKey].maxLength || 160;
      const rawVal = out[listKey];
      const strVal = Array.isArray(rawVal)
        ? rawVal.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean).join(',')
        : typeof rawVal === 'string'
          ? rawVal
          : '';
      out[listKey] = strVal.replace(/[\0\r\n]/g, '').slice(0, maxLen);
    }
  }

  if (rawPerfAuto) _autoPerfModeConfigs.add(out);
  return out;
}

function createFreshInstallConfig(overrides = {}) {
  const extra = overrides && typeof overrides === 'object' && !Array.isArray(overrides) ? overrides : {};
  const extraFeatures = extra.features && typeof extra.features === 'object' && !Array.isArray(extra.features) ? extra.features : null;
  return reconcileConfigAliases({
    ...DEFAULT_CONFIG,
    configVersion: FRESH_INSTALL_CONFIG_VERSION,
    ...extra,
    ...(extraFeatures ? { features: { ...DEFAULT_FEATURES, ...extraFeatures } } : null),
  });
}

module.exports = {
  STYLE_ID,
  LEGACY_STYLE_ID,
  SETTING_BINDING,
  LEGACY_SETTING_BINDING,
  OMNI_BINDING,
  SIDEBAR_BINDING,
  INLINE_DIFF_BINDING,
  PARTITIONS_BINDING,
  PRISM_DOCK_BINDING,
  COMPOSER_DRAFTS_BINDING,
  CONFIG_SCHEMA,
  DEFAULT_CONFIG,
  DEFAULT_FEATURES,
  FRESH_INSTALL_CONFIG_VERSION,
  VALIDATORS,
  validateFeaturesConfig,
  validateConfigEntry,
  isPerformanceModeExplicit,
  wasPerformanceModeAuto,
  reconcileConfigAliases,
  createFreshInstallConfig,
};
