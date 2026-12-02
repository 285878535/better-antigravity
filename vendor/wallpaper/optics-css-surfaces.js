// Obsidian Prism - Channel 7 L1 Unified Dark Cinema Adaptive Surfaces, Spatial Field, Chrome Fusion & Admire CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, 0 :is(...::before/after), balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const _L = '[data-ag-wp-live]';
  const WP_1 = `html${_L}`;
  const WP_2 = `html${_L.repeat(2)}`;
  const WP_3 = `html${_L.repeat(3)}`;
  const WP_5 = `html${_L.repeat(5)}`;
  const WP_6 = `html${_L.repeat(6)}`;
  const WP_7 = `html${_L.repeat(7)}`;
  const WP_8 = `html${_L.repeat(8)}`;
  const WP_D1 = 'html[data-ag-wp-live="dark"]';
  const WP_D2 = `${WP_D1}${_L}`;
  const WP_D4 = `${WP_D1}${_L.repeat(3)}`;
  const WP_D5 = `${WP_D1}${_L.repeat(4)}`;
  const WP_D6 = `${WP_D1}${_L.repeat(5)}`;
  const WP_D8 = `${WP_D1}${_L.repeat(7)}`;
  const TINT = ':is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])';
  const TINT_S = '[data-ag-wp-tint="1"]';
  const ACH_M = '[data-ag-wp-persona="achromatic-silver"]';
  const ECO = ':is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])';
  const MICA_GATE = '[data-ag-wp-mica="1"]:not([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"],[data-ag-prism-wp-peek="1"],[data-ag-wp-admire="1"])';
  const WP_TINT_1 = `${WP_1}${TINT_S}`;
  const WP_TINT_2 = `${WP_2}${TINT_S}`;
  const WP_TINT_6 = `${WP_6}${TINT_S}`;
  const WP_TINT_7 = `${WP_7}${TINT_S}`;
  const WP_TINT_D1 = `${WP_D1}${TINT_S}`;
  const WP_TINT_D2 = `${WP_D2}${TINT_S}`;
  const WP_TINT_D4 = `${WP_D4}${TINT_S}`;
  const WP_TINT_D6 = `${WP_D6}${TINT_S}`;
  const WP_MICA_D = `${WP_D1}${MICA_GATE}`;
  const WP_DARKROOM = `${WP_D4}${TINT}[data-ag-wp-persona="darkroom"]`;
  const WP_MONO_D2 = `${WP_D2}${ACH_M}`;
  const WP_ADMIRE_1 = `${WP_1}[data-ag-wp-admire="1"]`;
  const WP_ECO_COMMON = `${WP_TINT_6}${ECO}`;
  const WP_ECO_D = `${WP_TINT_D6}${ECO}`;

  const V_RGB = 'var(--ag-wp-vibrant-rgb,154,161,173)';
  const M_RGB = 'var(--ag-wp-muted-rgb,24,27,34)';
  const S_RGB = 'var(--ag-wp-surface-tint-rgb,24,27,34)';
  const SG_RGB = 'var(--ag-wp-glass-rgb,22,26,36)';
  const S_BD = 'var(--ag-wp-surface-border,rgba(255,255,255,.12))';
  const P0 = 'var(--ag-wp-prism-0,#E2E8F0)';
  const P1 = 'var(--ag-wp-prism-1,#E2E8F0)';
  const P2 = 'var(--ag-wp-prism-2,#E2E8F0)';
  const P3 = 'var(--ag-wp-prism-3,#E2E8F0)';
  const C0 = 'var(--ag-prism-cobalt)';
  const C1 = 'var(--ag-prism-iris)';
  const C2 = 'var(--ag-prism-coral)';
  const C3 = 'var(--ag-prism-amber)';
  const P0_RGB = 'var(--ag-wp-prism-0-rgb,154,161,173)';
  const P1_RGB = 'var(--ag-wp-prism-1-rgb,154,161,173)';
  const P2_RGB = 'var(--ag-wp-prism-2-rgb,154,161,173)';
  const P3_RGB = 'var(--ag-wp-prism-3-rgb,154,161,173)';
  const PRISM_RIM_BG = `linear-gradient(128deg,rgba(${P0_RGB},.88),rgba(${P1_RGB},.78) 34%,rgba(${P2_RGB},.84) 68%,rgba(${P3_RGB},.86))`;
  const PRISM_MASK = '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);';
  const INLINE_PILL = ':is([data-testid="entity-pill"],.inline-pill,[data-testid="best-of-n-inline"],[data-testid="best-of-n-forks"],[data-testid="live-docked"],.agy-live-dock-slot,[data-testid="autonomous-mode-inline"],[data-testid="resource-link"],.ag-prism-thought-file-pill,a[href^="sidecar://"],button[data-sidecar],[data-testid="sidecar-pill"],[data-testid="plugin-nav-pill"],[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-testid="user-message-document-chip"])';
  const COMP_ALL = ':is(.surface-composer-card,[data-testid="subagent-tab-composer"]>div.rounded-xl)';
  const COMP_TRIGGERS = ':is(.agy-composer-footer>div:nth-child(1)>button[aria-haspopup="menu"],.agy-composer-footer [data-testid="model-selector-trigger"])';
  const SIDE_SEL = ':is([data-testid="conversation-row-sidebar"][data-selected="true"],.agy-sidebar-row[data-selected="true"],[data-testid="subagent-tab-sidebar"] :is([data-selected="true"],[aria-selected="true"],[aria-current="true"]))';
  const T_SMOOTH = '.35s cubic-bezier(.22,1,.36,1)';
  const BLUR_D = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(108%) !important;';
  const BLUR_NONE = 'backdrop-filter:none !important;';
  const BLUR_NONE_MICA = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';

  // 4-zone borderless feathered spatial luminance cloud (dark cinema stage)
  const ZONE_CLOUD_D = [
    `linear-gradient(180deg,rgba(${M_RGB},var(--ag-wp-zone-top-a,0)),rgba(${M_RGB},calc(var(--ag-wp-zone-top-a,0)*.42)) 9%,#0000 19%)`,
    `linear-gradient(90deg,rgba(${M_RGB},var(--ag-wp-zone-left-a,0)),rgba(${M_RGB},calc(var(--ag-wp-zone-left-a,0)*.48)) 14%,#0000 26%)`,
    `radial-gradient(56% 52% at 50% 48%,rgba(${M_RGB},var(--ag-wp-zone-center-a,0)),rgba(${M_RGB},calc(var(--ag-wp-zone-center-a,0)*.42)) 58%,#0000)`,
    `linear-gradient(0deg,rgba(${M_RGB},var(--ag-wp-zone-bottom-a,0)),rgba(${M_RGB},calc(var(--ag-wp-zone-bottom-a,0)*.46)) 12%,#0000 24%)`,
  ].join(',');

  const SURFACE_HTML_ATTRS = Object.freeze([
    'data-ag-dock-open',
    'data-ag-wp-adaptive-tint',
    'data-ag-wp-tint',
    'data-ag-wp-persona',
    'data-ag-wp-mono',
    'data-ag-wp-admire',
  ]);

  const SURFACE_CSS_RULES = [
    // Moat 1: Smart Subject Yield (smooth object-position with dock-open shift; #id rules use 1x)
    `${WP_1} #ag-prism-wallpaper-root .ag-prism-wp-media{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;transition:opacity ${T_SMOOTH},filter ${T_SMOOTH},object-position ${T_SMOOTH} !important;}`,
    `${WP_1} #ag-prism-wallpaper-root .ag-prism-wp-raw-mirror{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;}`,
    `${WP_1}[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-media{transition:none !important;}`,

    // Moat 2: Dark 4-Zone Spatial Luminance Field (video filter split)
    `${WP_D1} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_D};transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_1} #ag-prism-wallpaper-root :is(video:not(.ag-prism-wp-raw-mirror),canvas.ag-prism-wp-live-scene){filter:none !important;}`,
    `${WP_1}[data-ag-wp-video-blur="1"]:not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root :is(video:not(.ag-prism-wp-raw-mirror),canvas.ag-prism-wp-live-scene){filter:blur(var(--ag-prism-wp-blur,0px)) !important;}`,

    // Protection guard: [data-testid="overview-panel-host"] is a full-workspace container, NEVER paint or blur it
    `${WP_1} [data-testid="overview-panel-host"]{background:transparent !important;${BLUR_NONE}border:none !important;box-shadow:none !important;}`,

    // Adaptive 4-color pearlescent prism spectrum (includes Moonlight Opal iridescence for achromatic-silver; zero dead-gray lock)
    `${WP_TINT_D4},${WP_TINT_D4}>body{--ag-prism-cobalt:${P0}!important;--ag-prism-iris:${P1}!important;--ag-prism-coral:${P2}!important;--ag-prism-amber:${P3}!important;--_x4:conic-gradient(${C0},${C1} 95deg,${C2} 185deg,${C3} 275deg,${C0})!important;--_sb:linear-gradient(180deg,${C0},${C1} 36%,${C2} 70%,${C3})!important;--_rb:linear-gradient(180deg,${C3},${C2} 28%,${C1} 64%,${C0})!important;--ag-cs-run-star:${C0}!important;--_na:${C0}!important;--_ps:#FFFFFFE8,${C0} 24%,${C1} 50%,${C2} 75%,${C3} 92%,transparent!important;--_sg:0 0 10px rgba(${P0_RGB},.82),0 0 5px rgba(${P2_RGB},.56),0 0 2px #ffffff5e!important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},.18),rgba(${P1_RGB},.08) 55%,transparent)!important;--_rr:conic-gradient(rgba(${P0_RGB},.34),${C0} 112deg,${C1} 204deg,${C2} 276deg,${C3} 330deg,rgba(${P0_RGB},.34))!important;--ag-cs-run-core:rgba(${S_RGB},.92)!important;--_rs:0 0 7px rgba(${P0_RGB},.84)!important;--_ro:0 0 9px rgba(${P0_RGB},.42)!important;--_nd:color-mix(in srgb,${C1} 42%,#ecf0f878)!important;--_ng:0 0 9px rgba(${P0_RGB},.76),0 0 3px #ffffff52!important}`,
    `${WP_TINT_6} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span{background:linear-gradient(135deg,${C0},${C1})!important;box-shadow:var(--_ng)!important}`,

    // Shared adaptive tint transitions across tinted interactive surfaces
    `${WP_TINT_1} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,[data-ag-cs-overview-shell="1"],.surface-composer-card,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[data-hover-card-popup],[role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[role="dialog"]){transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH}!important}`,

    // Moat 3 - Surface 1 (Left & Subagent Sidebar): Active pill + pseudo-element beam override + running rows & 300Hz GPU spinners
    `${WP_TINT_D2} ${SIDE_SEL}{background:rgba(${P0_RGB},.15)!important;background-image:linear-gradient(108deg,rgba(${P0_RGB},.22),rgba(${P1_RGB},.12) 48%,rgba(${P2_RGB},.08) 82%,transparent)!important;border-color:rgba(${P0_RGB},.42)!important;box-shadow:inset 0 1px 0 #ffffff24,0 0 16px -6px rgba(${P0_RGB},.52)!important}`,
    `${WP_TINT_D2} [data-side-panel-strip] :is([aria-selected="true"],[data-state="active"]){border-bottom-color:${C0}!important}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]:not([data-ag-cs-row-running="1"])::after{background:var(--_sb)!important;box-shadow:var(--_sg)!important}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-ag-cs-row-running="1"][data-selected="true"]::before{background:var(--_rb)!important;box-shadow:0 0 8px rgba(${P0_RGB},.56)!important}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"]){background:rgba(${P0_RGB},.08)!important}`,
    `${WP_TINT_D2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:0 0 16px -6px rgba(${P0_RGB},.46)!important;transition:box-shadow ${T_SMOOTH}!important}`,
    `${WP_TINT_2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]) svg{color:${C0}!important}`,
    `${WP_TINT_2} [data-testid="status-loading-spinner"]{background:var(--ag-cs-run-core)!important;box-shadow:var(--_ro)!important}`,
    `${WP_TINT_2} [data-testid="status-loading-spinner"]::before{background:var(--_rr)!important}`,
    `${WP_TINT_2} [data-testid="status-loading-spinner"]::after{background:var(--ag-cs-run-core)!important}`,
    `${WP_TINT_2} [data-testid="status-loading-spinner"] [data-agent-state-dot]{background:var(--ag-cs-run-star)!important;box-shadow:var(--_rs)!important}`,

    // Moat 3 - Surface 2 (Overview Panel): Dark obsidian glass + prism trim (real blur on ::before)
    `${WP_TINT_D6} [data-ag-cs-overview-shell="1"]{background:transparent !important;${BLUR_NONE}border-radius:14px!important;border-color:rgba(${P0_RGB},.26)!important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},.20),0 16px 40px -14px #00000070!important}`,
    `${WP_TINT_D6} [data-ag-cs-overview-shell="1"]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:rgba(${S_RGB},.58)!important;background-image:linear-gradient(168deg,rgba(${V_RGB},.12),#0000 48%)!important;backdrop-filter:blur(22px) saturate(108%)!important}`,

    // Moat 3 - Surface 3 (Composer Card, Single-Radius Subagent Card, Video Mica Input/Home Panel, Queued/Ask Cards & Bottom Chrome Fusion)
    `${WP_TINT_D4} ${COMP_ALL}{position:relative!important;background:rgba(${S_RGB},var(--ag-wp-glass-input-a,.70))!important;border-color:#ffffff1a!important}`,
    `${WP_MICA_D} :is(.surface-composer-card,.ag-cs-home-panel){background:rgba(${S_RGB},min(.88,calc(var(--ag-wp-glass-input-a,.74)+.06)))!important;background-image:var(--ag-wp-mica-input,none)!important;${BLUR_NONE_MICA}border:1px solid ${S_BD}!important;box-shadow:inset 0 1px 0 var(--ag-wp-glass-rim,#ffffff1a),0 10px 28px -12px #00000061!important}`,
    `${WP_TINT_D4} ${COMP_ALL}:focus-within{border-color:#ffffff2e!important;box-shadow:inset 0 1px 0 #ffffff38,0 10px 32px -12px rgba(${P0_RGB},.36),0 4px 20px -8px rgba(${P2_RGB},.30)!important}`,
    `${WP_TINT_D4} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame){position:relative!important;background:rgba(${S_RGB},.74)!important;${BLUR_D}border-color:#ffffff1a!important;box-shadow:inset 0 1px 0 #ffffff24,0 10px 26px -12px #0000006b!important}`,
    // Static 1px 4-color jewel refraction hairline across main/subagent composers & ask/takeover cards (0fps CSS mask, outside :is)
    `${WP_TINT_D2} :is(.surface-composer-card:not([data-ag-cs-caustic="1"]):not([data-ag-cs-fiber-camp]),[data-testid="subagent-tab-composer"]>div.rounded-xl,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame)::after{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;z-index:6;background:${PRISM_RIM_BG};${PRISM_MASK}opacity:.90;transition:opacity .22s ease}`,
    `${WP_TINT_D2} :is([data-testid="subagent-tab-composer"]>div.rounded-xl,[data-testid="side-question-panel"],[data-testid="side-question-card"])::after{inset:0}`,
    `${WP_TINT_D2} :is(.surface-composer-card:not([data-ag-cs-caustic="1"]):not([data-ag-cs-fiber-camp]),[data-testid="subagent-tab-composer"]>div.rounded-xl):focus-within::after{opacity:1}`,
    // Fig.2 Composer + attach button, model selector trigger, Extra High effort label & 10Ne periodic mini-keycap full wallpaper fusion (@host-compat)
    `${WP_6} ${COMP_TRIGGERS}{background:rgba(${SG_RGB},.42)!important;border-color:rgba(${P0_RGB},.22)!important;box-shadow:inset 0 1px 0 #ffffff1c!important;color:#f1f5f9eb!important}`,
    `${WP_7} ${COMP_TRIGGERS}:is(:hover:not(:disabled),[aria-expanded="true"]){background:rgba(${P0_RGB},.16)!important;border-color:rgba(${P0_RGB},.44)!important;box-shadow:inset 0 1px 0 #ffffff2e,0 0 12px -4px rgba(${P0_RGB},.34)!important;color:#fff!important}`,
    `${WP_2} [data-testid="model-selector-trigger"] [data-ces-part="trigger-effort"]{color:color-mix(in srgb,${P0} 78%,#F1F5F9) !important;opacity:.94!important}`,
    `${WP_2} .ag-pp-mini-keycap{background:rgba(${P0_RGB},.14)!important;border-color:rgba(${P0_RGB},.32)!important;color:color-mix(in srgb,${P0} 36%,#F8FAFC)!important;box-shadow:inset 0 1px 0 #ffffff26,0 0 10px -4px rgba(${P0_RGB},.30)!important}`,
    `${WP_TINT_1}[data-ag-pp-open="1"] :is(.ag-pp-modal,.ag-pp-panel,.ag-pp-shell,.ag-pp-card){border-color:rgba(${P0_RGB},.30)!important;box-shadow:0 0 0 1px rgba(${P0_RGB},.16),0 20px 48px -16px #00000085!important}`,
    `${WP_TINT_2} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):is(:hover,[data-selected="true"]){background:rgba(${P0_RGB},.22)!important;border-color:rgba(${P0_RGB},.66)!important;box-shadow:inset 0 1px 0 #ffffff3d,0 0 14px -3px rgba(${P0_RGB},.48)!important}`,

    // Moat 3 - Surface 4 (Hover Preview Card Popup, Model Dropdown Overlay, 2D Periodic Picker, Context & Slash Menus; preserved in Mica)
    `${WP_6} :is([data-hover-card-popup],.agy-overlay[data-ag-cs-model-overlay="1"],[data-ag-cs-model-submenu="1"],[data-ag-cs-model-submenu="1"] .agy-overlay){background:rgba(${SG_RGB},.78)!important;background-image:linear-gradient(160deg,#ffffff14,transparent 48%)!important;backdrop-filter:blur(18px) saturate(118%)!important;border:1px solid rgba(${P0_RGB},.24)!important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},.18),0 18px 46px -14px #0000008a!important}`,
    `${WP_8} [data-hover-card-popup]{background-color:rgba(${SG_RGB},0.72) !important;}`,
    `${WP_5} [data-testid="model-selector-panel"] [data-testid="orchestrator-effort-bar"]{background:#ffffff0c!important;border:1px solid rgba(${P0_RGB},.22)!important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},.14)!important}`,
    `${WP_TINT_2} [data-testid="model-selector-panel"] [data-ces-model-selected="true"]{background:rgba(${P0_RGB},.16)!important;box-shadow:inset 0 0 0 1px rgba(${P0_RGB},.28)!important}`,
    // Model dropdown internal effort labels + bottom Reasoning Effort slider 100% wallpaper prism fusion (@host-compat)
    `${WP_1} :is(.agy-overlay[data-ag-cs-model-overlay="1"],[data-testid="model-selector-panel"]) :is([data-testid="model-selector-effort-group"]+span,[data-ces-eff-key]),${WP_1} [data-ag-cs-model-submenu="1"] :is([data-ces-orch-row="1"],[data-testid="orchestrator-picker-row"]) span.opacity-70{color:color-mix(in srgb,${P0} 72%,#fff)!important;opacity:.94!important}`,
    `${WP_1} [data-testid="model-selector-panel"] [data-ces-model-selected="true"] :is([data-testid="model-selector-effort-group"]+span,[data-ces-eff-key]){color:color-mix(in srgb,${P0} 84%,#fff)!important;text-shadow:0 0 8px rgba(${P0_RGB},.34)!important;opacity:1!important}`,
    `${WP_2} :is(.ces-ag-effort-row,[data-ces-effort-row="true"])[data-ces-max="true"]{background:rgba(${P0_RGB},.08)!important;box-shadow:inset 0 0 0 1px rgba(${P0_RGB},.40),0 0 14px -4px rgba(${P0_RGB},.42)!important}`,
    `${WP_1} .ces-ag-effort-row:not([data-ag-orch-p]) :is(.ces-ag-effort-value,[data-ces-part="value"]){color:color-mix(in srgb,${P0} 76%,#fff)!important;--ces-glow-color:rgba(${P0_RGB},.86)!important;text-shadow:0 0 10px rgba(${P0_RGB},.36)!important}`,
    `${WP_1} :is(.ag-cs-orch-value,.ces-ag-effort-row[data-ag-orch-p] .ces-ag-effort-value){background:linear-gradient(90deg,${P3},${P0},${P2})!important;-webkit-background-clip:text!important;background-clip:text!important}`,
    `${WP_1} .ces-track{background:rgba(${S_RGB},.56)!important;box-shadow:inset 0 1px 2px #00000057,inset 0 0 0 1px rgba(${P0_RGB},.22)!important}`,
    `${WP_1} .ces-root[data-energy="1"] .ces-track{box-shadow:0 0 calc(var(--ces-energy,.6) * 14px) rgba(${P0_RGB},.46),inset 0 1px 2px #00000052,inset 0 0 0 1px rgba(${P0_RGB},.36)!important}`,
    `${WP_1} :is(.ces-fill,.ces-energy){background:linear-gradient(90deg,${P3},${P0},${P2})!important}`,
    `${WP_2} .ces-root[data-theme="claude"] .ces-fill{background:linear-gradient(90deg,rgba(${P3_RGB},.18),rgba(${P0_RGB},.28))!important}`,
    `${WP_2} .ces-root[data-theme="claude"][data-energy="1"] .ces-fill{background:transparent!important}`,
    `${WP_1} .ces-star__dot{background:#fff!important;box-shadow:0 0 5px rgba(${P0_RGB},.90)!important}`,
    `${WP_1} .ces-ag-effort-row:not([data-ag-orch-p]) .ces-knob{background:linear-gradient(#fff,color-mix(in srgb,${P0} 18%,#F4F6FA))!important;box-shadow:0 0 0 1.5px rgba(${P0_RGB},.64),0 0 12px -1px rgba(${P0_RGB},.62),0 2px 6px #00000066!important}`,
    `${WP_1} .ces-root[data-theme="claude"] .ces-knob-notch{background:color-mix(in srgb,${P0} 44%,#11141c)!important}`,
    `${WP_1} .ces-set{background:rgba(${SG_RGB},.86)!important;border-color:rgba(${P0_RGB},.26)!important}`,
    `${WP_1} .ces-set .ces-set-opt.is-on{background:rgba(${P0_RGB},.24)!important;border-color:rgba(${P0_RGB},.68)!important}`,
    `${WP_1} #ag-prism-periodic-picker-root[data-in-flow="0"] .ag-pp2d-shell{background:rgba(${SG_RGB},.76)!important;background-image:linear-gradient(164deg,#ffffff14,#0000 48%)!important;backdrop-filter:blur(18px) saturate(118%)!important;border-color:rgba(${P0_RGB},.26)!important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},.18),0 20px 48px -14px #0000008a!important}`,
    `${WP_TINT_1} #ag-prism-periodic-picker-root .ag-pp2d-shell{border-color:rgba(${P0_RGB},.28)!important}`,
    `${WP_TINT_D4} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"]){background:rgba(${S_RGB},.82)!important;${BLUR_D}border-color:rgba(${V_RGB},.22)!important;box-shadow:inset 0 1px 0 #ffffff1f,0 14px 36px -12px #0000007a!important}`,
    `${WP_TINT_D2} :is([role="menu"] [role="menuitem"]:is(:hover,[data-highlighted]),.ag-cs-ctx-menu .ag-cs-ctx-item:hover,:is([data-testid*="slash"],[class*="slash"]) :is([role="option"]:hover,[aria-selected="true"])){background:rgba(${V_RGB},.20)!important;color:inherit!important}`,

    // Moat 3 - Surface 5 (Native Settings Dialog): Dark frosted glass (preserved in Mica)
    `${WP_TINT_D6} [role="dialog"]{background:rgba(${S_RGB},.84)!important;${BLUR_D}border-color:rgba(${V_RGB},.22)!important;box-shadow:inset 0 1px 0 #ffffff1f,0 22px 54px -16px #0000008a!important}`,

    // Moat 3 - Surface 7 (Top Breadcrumb Header ::before): Seamless y=30..70 tinted glass feather (no hard step)
    `${WP_TINT_D1} [data-main-content-header="true"]::before{background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,.48)*.56)),#0000)!important}`,

    // Moat 3 - Finishing Touches: Text selection & scrollbar thumb accent resonance
    `${WP_TINT_D1} ::selection{background:rgba(${V_RGB},.32)!important;color:inherit}`,
    `${WP_TINT_7} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"]){background:rgba(${V_RGB},.28)!important;transition:background-color .18s!important}`,
    `${WP_TINT_7} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover){background:rgba(${V_RGB},.56)!important}`,
    `${WP_TINT_1} ::-webkit-scrollbar-thumb{background:rgba(${V_RGB},.28)!important}`,
    `${WP_TINT_1} ::-webkit-scrollbar-thumb:hover{background:rgba(${V_RGB},.56)!important}`,

    // Persona refinement: Moonlight Opal sidebar whisper (zero dead-gray lock on --ag-prism-* / --_sb / --_rb) & darkroom bevel
    `${WP_MONO_D2} ${SIDE_SEL}{background:rgba(220,226,236,0.11)!important;background-image:radial-gradient(58% 130% at 0 50%,rgba(${P0_RGB},.16),#0000 68%)!important;border-color:rgba(${P0_RGB},.34)!important;box-shadow:inset 0 1px 0 #ffffff24,0 0 12px -6px rgba(${P0_RGB},.32)!important}`,
    `${WP_MONO_D2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"]){background:#dce2ec12!important}`,
    `${WP_DARKROOM} .surface-composer-card{border-color:rgba(${P0_RGB},.26)!important;box-shadow:inset 0 1px 0 rgba(${P1_RGB},.16),0 10px 28px -12px #00000066!important}`,

    // Wave M Fig.1: visionOS thin mica inline/plugin/sidecar pills (dark obsidian glass + prism hover; eco fallback + merged diff-chip guard)
    `${WP_1} :is(a[href^="sidecar://"],button[data-sidecar],[data-testid="sidecar-pill"],[data-testid="plugin-nav-pill"]){text-decoration:none!important;border-radius:999px!important}`,
    `${WP_D4} ${INLINE_PILL}{background:rgba(${S_RGB},.68)!important;backdrop-filter:blur(10px) saturate(118%)!important;border:1px solid #ffffff29!important;box-shadow:inset 0 1px 0 #ffffff24,0 2px 8px -3px #00000057!important;color:#EEF3FA!important;opacity:1!important;text-shadow:none!important}`,
    `${WP_D4} ${INLINE_PILL}:hover{background:rgba(${S_RGB},.82)!important;border-color:rgba(${P0_RGB},.56)!important;box-shadow:inset 0 1px 0 #ffffff38,0 0 12px -4px rgba(${P0_RGB},.42)!important;color:#fff!important}`,
    `${WP_2} ${INLINE_PILL} :is(span,svg,a,code){color:inherit!important;opacity:1!important;text-shadow:none!important}`,
    `${WP_D4}${ECO} ${INLINE_PILL}{${BLUR_NONE}background:rgba(${S_RGB},.88)!important}`,
    `${WP_8} [data-ag-diff-chip-file="1"] :is([data-testid="entity-pill"],.inline-pill){background:transparent !important;${BLUR_NONE}border:0!important;box-shadow:none!important}`,

    // Moat 5: Hold-to-Admire (Alt+Shift+V / double-click blank area -> 220ms fade to silhouette for 100% full-bleed wallpaper)
    `${WP_ADMIRE_1} .agy-shell{opacity:.05!important;transition:opacity .22s cubic-bezier(.22,1,.36,1)!important}`,
    `${WP_ADMIRE_1} :is([data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-testid="aux-pane-split"]>div:last-child){transition:opacity .22s cubic-bezier(.22,1,.36,1)!important}`,
    `${WP_ADMIRE_1} [data-ag-cs-conv-seat="1"]::before,${WP_ADMIRE_1} [data-main-content-header="true"]::before,${WP_ADMIRE_1} :is(.ag-cs-conv-aura-host,.ag-cs-conv-glow){opacity:0!important}`,
    `${WP_ADMIRE_1} #ag-prism-wallpaper-root :is(.ag-prism-wp-media,.ag-prism-wp-webgl){opacity:1!important;filter:none!important;transition:opacity .22s cubic-bezier(.22,1,.36,1),filter .22s cubic-bezier(.22,1,.36,1)!important}`,
    `${WP_ADMIRE_1} #ag-prism-wallpaper-root :is(.ag-prism-wp-dim,.ag-prism-wp-grain){opacity:0!important;transition:opacity .22s cubic-bezier(.22,1,.36,1)!important}`,

    // Eco & Reduced-Motion guardrails (disable blur on overview ::before, composer & popovers only in performance/motion-off; raise alpha for contrast)
    `${WP_ECO_COMMON} :is(.surface-composer-card,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[role="menu"],.ag-cs-ctx-menu,[role="dialog"]){${BLUR_NONE}}`,
    `${WP_7}${ECO} :is([data-hover-card-popup],.agy-overlay[data-ag-cs-model-overlay="1"],[data-ag-cs-model-submenu="1"]){${BLUR_NONE}background:rgba(${SG_RGB},.88)!important}`,
    `${WP_1}${ECO} #ag-prism-periodic-picker-root[data-in-flow="0"] .ag-pp2d-shell{${BLUR_NONE}background:rgba(${SG_RGB},.90)!important}`,
    `${WP_ECO_D} [data-ag-cs-overview-shell="1"]::before{${BLUR_NONE}background:rgba(${S_RGB},.84)!important}`,
    '@media (prefers-reduced-motion:reduce){html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root :is(.ag-prism-wp-media,.ag-prism-wp-dim),html[data-ag-wp-admire="1"] .agy-shell{transition:none!important;animation:none!important}}',
  ];

  const exported = {
    SURFACE_HTML_ATTRS,
    SURFACE_CSS_RULES,
  };

  G.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
