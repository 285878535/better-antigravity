// 模块目录与影响分级静态定义（由 module-lifecycle-service.mjs 消费）
export const ALLOWED_DOCK_MODULES = Object.freeze([]);
export const PROTECTED_CORE_MODULES = Object.freeze(['appearance', 'workspace', 'system']);

export const EMBEDDED_MODULES = Object.freeze({
  telemetry: { configKey: 'telemetryModule', onValue: 'auto', offValue: 'off', tags: ['canvas-gpu', 'host-dom'] },
  effortSlider: { configKey: 'effortSliderModule', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  projectPartitions: { configKey: 'projectPartitions', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  omniViewer: { configKey: 'omniModule', onValue: 'on', offValue: 'off', tags: ['pure-css'] },
  sidebarStudio: { configKey: 'sidebarStudio', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  sidePanelVtabs: { configKey: 'sidePanelVerticalTabs', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  customAssets: {
    configKey: 'customCss',
    onValue: 'on',
    offValue: 'off',
    extraOffDefaults: Object.freeze({ uiFont: 'default', terminalFont: 'default' }),
    tags: ['pure-css'],
  },
  visualAccents: {
    configKey: 'userBubbleStyle',
    onValue: 'prism',
    offValue: 'classic',
    extraOffDefaults: Object.freeze({ permissionIconTone: 'off' }),
    tags: ['pure-css'],
  },
  contextGuard: { configKey: 'contextGuard', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  composerDrafts: { configKey: 'composerDrafts', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
  hostPerf: { configKey: 'hostPerf', onValue: 'on', offValue: 'off', tags: ['host-dom'] },
});

export const DOCK_CATALOG_MODULES = Object.freeze([
  'effortSlider', 'telemetry',
  'sidebarStudio', 'projectPartitions', 'omniViewer',
  'sidePanelVtabs', 'customAssets', 'visualAccents', 'contextGuard', 'composerDrafts', 'hostPerf',
]);

export const MODULE_IMPACT_LEVELS = Object.freeze({
  effortSlider: 'light',
  telemetry: 'medium',
  sidebarStudio: 'medium',
  projectPartitions: 'light',
  omniViewer: 'light',
  sidePanelVtabs: 'light',
  customAssets: 'light',
  visualAccents: 'light',
  contextGuard: 'light',
  composerDrafts: 'light',
  hostPerf: 'light',
});

export const DLC_PARENTS = Object.freeze({});

export const isManageableParentModule = (id) =>
  Boolean(id && (ALLOWED_DOCK_MODULES.includes(id) || Object.hasOwn(EMBEDDED_MODULES, id)));

export const isRegisteredDlcKind = () => false;
