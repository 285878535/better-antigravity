// Obsidian Prism - Channel 7 L1 Adaptive Surfaces, Spatial Field, Smart Yield & Admire CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WP_ON = 'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])';
  const BODY_NO_HOLE = '>body:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const DARK_BODY_NO_HOLE = '>body:not(.theme-light):not(.light-theme):not(.light):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const NO_HOLE = ':not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const WP_NO_PEEK = `${WP_ON}:not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_DARK = `${WP_ON}:not([data-ag-cs-theme="light"]):not([data-ag-prism-wp-peek="1"])${DARK_BODY_NO_HOLE}`;
  const WP_DARK_THINK = `${WP_ON}[data-ag-wp-act="agentic-thinking"]:not([data-ag-cs-theme="light"]):not([data-ag-prism-wp-peek="1"])${DARK_BODY_NO_HOLE}`;
  const WP_DARK_ECO = `${WP_ON}:not([data-ag-cs-theme="light"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"]):not([data-ag-prism-wp-peek="1"])${DARK_BODY_NO_HOLE}`;
  const WP_TINT_SCOPE = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):not([data-ag-prism-wp-peek="1"])`;
  const WP_TINT_L_SCOPE = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"])`;
  const WP_TINT = `${WP_TINT_SCOPE}${BODY_NO_HOLE}`;
  const WP_TINT_L = `${WP_TINT_L_SCOPE}${BODY_NO_HOLE}`;
  const WP_WASHI = `${WP_ON}[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"])${BODY_NO_HOLE}`;
  const WP_WASHI_TINT = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):is([data-ag-cs-theme="light"],[data-ag-wp-persona="washi"]):not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"])${BODY_NO_HOLE}`;
  const WP_WASHI_VEIL = `${WP_ON}[data-ag-cs-theme="light"][data-ag-prism-wp-paper-veil="1"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"])${BODY_NO_HOLE}`;
  const WP_WASHI_ECO = `${WP_ON}:is([data-ag-cs-theme="light"],[data-ag-wp-persona="washi"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"]):not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_DARKROOM = `${WP_TINT_SCOPE}[data-ag-wp-persona="darkroom"]${BODY_NO_HOLE}`;
  const WP_MONO_SCOPE = `${WP_TINT_SCOPE}:is([data-ag-wp-mono="1"],[data-ag-wp-persona="mono"])`;
  const WP_MONO_L_SCOPE = `${WP_TINT_L_SCOPE}:is([data-ag-wp-mono="1"],[data-ag-wp-persona="mono"])`;
  const WP_MONO = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])[data-ag-wp-mono="1"]:not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_PERSONA_MONO = `${WP_TINT_SCOPE}[data-ag-wp-persona="mono"]${BODY_NO_HOLE}`;
  const WP_ADMIRE = `${WP_ON}[data-ag-wp-admire="1"]`;
  const WP_ECO = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])${BODY_NO_HOLE}`;
  const WP_ECO_L = `${WP_ON}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])[data-ag-cs-theme="light"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])${BODY_NO_HOLE}`;

  const V_RGB = 'var(--ag-wp-vibrant-rgb,154,161,173)';
  const V_HEX = 'var(--ag-wp-vibrant-hex,#9aa1ad)';
  const M_RGB = 'var(--ag-wp-muted-rgb,24,27,34)';
  const S_RGB = 'var(--ag-wp-surface-tint-rgb,24,27,34)';
  const S_PAPER = 'var(--ag-wp-surface-paper-bg,rgba(248,249,251,0.64))';
  const S_BD = 'var(--ag-wp-surface-border,rgba(255,255,255,0.12))';
  const P0 = 'var(--ag-wp-prism-0,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P1 = 'var(--ag-wp-prism-1,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P2 = 'var(--ag-wp-prism-2,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P3 = 'var(--ag-wp-prism-3,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P0_RGB = 'var(--ag-wp-prism-0-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const P1_RGB = 'var(--ag-wp-prism-1-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const W_RGB = 'var(--ag-wp-washi-rgb,253,251,247)';
  const WASHI_BLUR = 'backdrop-filter:blur(14px) saturate(116%) !important;-webkit-backdrop-filter:blur(14px) saturate(116%) !important;';
  const LIGHT_SEC_BLUR = 'backdrop-filter:blur(10px) saturate(114%) !important;-webkit-backdrop-filter:blur(10px) saturate(114%) !important;';
  const DARK_SEC_BLUR = 'backdrop-filter:blur(12px) saturate(108%) !important;-webkit-backdrop-filter:blur(12px) saturate(108%) !important;';
  const DARK_SMOKE_GRAD = 'linear-gradient(90deg,rgba(11,14,20,0.68) 0%,rgba(12,15,22,0.52) 72%,rgba(12,15,22,0.18) 100%)';
  const DARK_SMOKE_HOV = 'linear-gradient(90deg,rgba(14,18,26,0.74) 0%,rgba(14,18,26,0.58) 72%,rgba(14,18,26,0.24) 100%)';
  const LIGHT_SMOKE_GRAD = 'linear-gradient(90deg,rgba(248,250,253,0.62) 0%,rgba(248,250,253,0.44) 76%,rgba(248,250,253,0) 100%)';
  const LIGHT_SMOKE_HOV = 'linear-gradient(90deg,rgba(248,250,253,0.72) 0%,rgba(248,250,253,0.54) 76%,rgba(248,250,253,0.06) 100%)';
  const DARK_SEC_ACCENT = 'rgba(var(--ag-wp-prism-0-rgb,160,180,220),0.42)';
  const LIGHT_SEC_ACCENT = 'rgba(var(--ag-wp-prism-0-rgb,96,108,128),0.46)';
  const LIGHT_PROSE = ':is([data-testid="planner-response-text"],[data-testid="progress-update-response-text"],[data-step-index].px-2.py-1,[data-testid="agent-message-bubble"],[data-testid="assistant-message"],[data-step-list]>div.px-2.py-1:not([data-step-index])>[data-markdown-root])';
  const LIGHT_USER_BUBBLE = ':is([data-testid="user-message-bubble"],.agy-user-bubble)';
  const LIGHT_CARDS = ':is([data-step-index]>div.min-w-0.grow>div.rounded-xl.border,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="system-message-row"],[data-testid="turn-cards-container"]>div,[data-testid="agent-status-done"])';
  const SEC_COLLAPSE = ':is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])';
  const SEC_EXPAND = ':is([data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div,[data-testid="worked-for-collapsible"][aria-expanded="true"]+div,[data-testid="tool-group-collapsible"][aria-expanded="true"]+div)';
  const SEC_TOOL_ROW = ':is([data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>div.group.min-h-8,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>div.flex.text-muted-foreground,[data-testid="cascade-system-message-toolbar"])';
  const WASHI_TXT = ':is(p,span,div,li,a,strong,em,blockquote,h1,h2,h3,h4,td,th,button,label)';
  const T_SMOOTH = '350ms cubic-bezier(0.22,1,0.36,1)';
  const BLUR_D = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(108%) !important;-webkit-backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(108%) !important;';
  const BLUR_L = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(118%) !important;-webkit-backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(118%) !important;';
  const BLUR_NONE = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';

  // 4-zone borderless feathered spatial luminance cloud (dark mode; light uses single watercolor veil)
  const ZONE_CLOUD_D = [
    `linear-gradient(180deg,rgba(${M_RGB},var(--ag-wp-zone-top-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-top-a,0) * 0.42)) 9%,transparent 19%)`,
    `linear-gradient(90deg,rgba(${M_RGB},var(--ag-wp-zone-left-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-left-a,0) * 0.48)) 14%,transparent 26%)`,
    `radial-gradient(56% 52% at 50% 48%,rgba(${M_RGB},var(--ag-wp-zone-center-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-center-a,0) * 0.42)) 58%,transparent 100%)`,
    `linear-gradient(0deg,rgba(${M_RGB},var(--ag-wp-zone-bottom-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-bottom-a,0) * 0.46)) 12%,transparent 24%)`,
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
    // Moat 1: Smart Subject Yield (smooth object-position with dock-open shift)
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-media{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;transition:opacity ${T_SMOOTH},filter ${T_SMOOTH},object-position ${T_SMOOTH} !important;}`,
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-raw-mirror{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;}`,
    `${WP_ON}[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-media{transition:none !important;}`,

    // Moat 2: Dark 4-Zone Spatial Luminance Field & Light Single High-Key Watercolor Air-Veil (zero multi-fog stacking)
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_D};transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_ON}[data-ag-cs-theme="light"] #ag-prism-wallpaper-root .ag-prism-wp-dim{background-color:rgba(247,249,252,var(--ag-wp-light-veil-a,0.54)) !important;background-image:none !important;}`,
    `${WP_ON}[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root img:not(.ag-prism-wp-raw-mirror),${WP_ON}[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root video:not(.ag-prism-wp-raw-mirror),${WP_ON}[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root canvas{filter:brightness(1.05) contrast(0.86) saturate(1.04) blur(var(--ag-prism-wp-blur,0px)) !important;}`,

    // Protection guard: [data-testid="overview-panel-host"] is a full-workspace container, NEVER paint or blur it
    `${WP_NO_PEEK} [data-testid="overview-panel-host"]${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:none !important;box-shadow:none !important;}`,

    // Adaptive 4-color pearlescent prism spectrum & style.css token resonance (including conversation-navigator dots --_nd/--_na/--_ng)
    `${WP_TINT_SCOPE},${WP_TINT_SCOPE}${BODY_NO_HOLE}{--ag-prism-cobalt:${P0} !important;--ag-prism-iris:${P1} !important;--ag-prism-coral:${P2} !important;--ag-prism-amber:${P3} !important;--_ps:#FFFFFFE8,${P0} 24%,${P1} 50%,${P2} 75%,${P3} 92%,transparent !important;--_x4:conic-gradient(${P0},${P1} 95deg,${P2} 185deg,${P3} 275deg,${P0}) !important;--_sb:linear-gradient(180deg,${P0},${P1} 58%,${P2}) !important;--_sg:0 0 9px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.34) !important;--_rb:linear-gradient(180deg,${P3},${P2} 28%,${P1} 64%,${P0}) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.16),rgba(${P1_RGB},0.06) 55%,transparent) !important;--_rr:conic-gradient(rgba(${P0_RGB},0.30),${P0} 112deg,${P1} 204deg,${P2} 276deg,${P3} 330deg,rgba(${P0_RGB},0.30)) !important;--ag-cs-run-core:rgba(${S_RGB},0.92) !important;--ag-cs-run-star:${P0} !important;--_rs:0 0 6px rgba(${P0_RGB},0.78) !important;--_ro:0 0 8px rgba(${P0_RGB},0.36) !important;--_nd:color-mix(in srgb,${P1} 36%,rgba(236,240,248,0.44)) !important;--_na:${P0} !important;--_ng:0 0 8px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.28) !important;}`,
    `${WP_TINT_L_SCOPE},${WP_TINT_L_SCOPE}${BODY_NO_HOLE}{--ag-prism-cobalt:${P0} !important;--ag-prism-iris:${P1} !important;--ag-prism-coral:${P2} !important;--ag-prism-amber:${P3} !important;--_ps:${P0},${P1} 32%,${P2} 65%,${P3} 89%,transparent !important;--_x4:conic-gradient(${P0},${P1} 95deg,${P2} 185deg,${P3} 275deg,${P0}) !important;--_sb:linear-gradient(180deg,${P0},${P1} 58%,${P2}) !important;--_sg:0 0 8px rgba(${P0_RGB},0.48) !important;--_rb:linear-gradient(180deg,${P3},${P2} 28%,${P1} 64%,${P0}) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.14),rgba(${P1_RGB},0.05) 55%,transparent) !important;--_rr:conic-gradient(rgba(${P0_RGB},0.28),${P0} 110deg,${P1} 202deg,${P2} 278deg,${P3} 330deg,rgba(${P0_RGB},0.28)) !important;--ag-cs-run-core:rgba(${S_RGB},0.94) !important;--ag-cs-run-star:${P0} !important;--_rs:0 0 6px rgba(${P0_RGB},0.62) !important;--_ro:0 1px 3px rgba(15,23,42,0.12),0 0 8px rgba(${P0_RGB},0.28) !important;--_nd:color-mix(in srgb,${P1} 42%,rgba(20,22,29,0.42)) !important;--_na:${P0} !important;--_ng:0 0 0 2px rgba(${P0_RGB},0.22),0 0 8px rgba(${P0_RGB},0.56) !important;}`,
    `${WP_MONO_SCOPE},${WP_MONO_SCOPE}${BODY_NO_HOLE}{--_nd:rgba(212,216,224,0.46) !important;--_na:#F4F6FB !important;--_ng:0 0 8px rgba(244,246,251,0.58) !important;}`,
    `${WP_MONO_L_SCOPE},${WP_MONO_L_SCOPE}${BODY_NO_HOLE}{--_nd:rgba(74,80,92,0.44) !important;--_na:#2D323E !important;--_ng:0 0 0 2px rgba(74,80,92,0.18),0 0 6px rgba(255,255,255,0.72) !important;}`,
    `${WP_TINT} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span${NO_HOLE}{background:linear-gradient(135deg,${P0},${P1}) !important;box-shadow:var(--_ng) !important;}`,
    `${WP_MONO} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span${NO_HOLE},${WP_PERSONA_MONO} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span${NO_HOLE}{background:var(--_na) !important;box-shadow:var(--_ng) !important;}`,

    // Moat 3 - Surface 1 (Left Sidebar): Active pill + pseudo-element beam override (zero duplicate inset stripe) + running rows & 300Hz GPU spinners
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(${V_RGB},0.16) !important;background-image:radial-gradient(58% 130% at 0% 50%,rgba(${V_RGB},0.18),transparent 68%) !important;border-color:rgba(${V_RGB},0.34) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 0 14px -6px rgba(${V_RGB},0.42) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(${V_RGB},0.12) !important;background-image:radial-gradient(58% 130% at 0% 50%,rgba(${V_RGB},0.14),transparent 68%) !important;border-color:rgba(${V_RGB},0.28) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.72),0 2px 10px -4px rgba(${V_RGB},0.20) !important;}`,
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]:not([data-ag-cs-row-running="1"])${NO_HOLE}::after{background:var(--_sb) !important;box-shadow:var(--_sg) !important;}`,
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-ag-cs-row-running="1"][data-selected="true"]${NO_HOLE}::before{background:var(--_rb) !important;box-shadow:0 0 8px rgba(${V_RGB},0.52) !important;}`,
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.09) !important;}`,
    `${WP_TINT} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"])${NO_HOLE}{box-shadow:0 0 16px -6px rgba(${V_RGB},0.42) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]) svg${NO_HOLE}{color:${V_HEX} !important;filter:drop-shadow(0 0 5px rgba(${V_RGB},0.55));}`,
    `${WP_TINT_L} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"])${NO_HOLE}{box-shadow:0 0 12px -5px rgba(${V_RGB},0.24) !important;}`,
    `${WP_TINT} [data-testid="status-loading-spinner"]${NO_HOLE}{background:var(--ag-cs-run-core) !important;box-shadow:var(--_ro) !important;}`,
    `${WP_TINT} [data-testid="status-loading-spinner"]${NO_HOLE}::before{background:var(--_rr) !important;}`,
    `${WP_TINT} [data-testid="status-loading-spinner"]${NO_HOLE}::after{background:var(--ag-cs-run-core) !important;}`,
    `${WP_TINT} [data-testid="status-loading-spinner"]${NO_HOLE} [data-agent-state-dot]{background:var(--ag-cs-run-star) !important;box-shadow:var(--_rs) !important;}`,

    // Moat 3 - Surface 2 (Overview Panel): Host shell transparent/unblurred; real frosted glass surface targets ::before
    `${WP_TINT} [data-ag-cs-overview-shell="1"]${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-radius:14px !important;border-color:${S_BD} !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 16px 40px -14px rgba(0,0,0,0.44) !important;transition:border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [data-ag-cs-overview-shell="1"]${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-radius:14px !important;border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.86),0 12px 30px -12px rgba(15,23,42,0.14) !important;}`,
    `${WP_TINT} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_TINT} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},0.58) !important;background-image:linear-gradient(168deg,rgba(${V_RGB},0.12) 0%,transparent 48%) !important;backdrop-filter:blur(22px) saturate(108%) !important;-webkit-backdrop-filter:blur(22px) saturate(108%) !important;}`,
    `${WP_TINT_L} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_TINT_L} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},0.58) !important;background-image:linear-gradient(168deg,rgba(255,255,255,0.44) 0%,rgba(${V_RGB},0.08) 54%,transparent 100%) !important;backdrop-filter:blur(22px) saturate(118%) !important;-webkit-backdrop-filter:blur(22px) saturate(118%) !important;}`,

    // Moat 3 - Surface 3 (Composer Input, Periodic Picker Keys, Bubbles, Cards, Queued & Ask-Question Cards)
    `${WP_TINT} .surface-composer-card${NO_HOLE}{background-color:rgba(${S_RGB},var(--ag-wp-glass-input-a,0.70)) !important;background-image:none !important;border-color:${S_BD} !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT} .surface-composer-card:focus-within${NO_HOLE}{border-color:rgba(${V_RGB},0.62) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.22),0 0 0 1px rgba(${V_RGB},0.28),0 10px 30px -10px rgba(${V_RGB},0.30) !important;}`,
    `${WP_TINT_L} .surface-composer-card${NO_HOLE}{background-color:rgba(${S_RGB},var(--ag-wp-glass-input-a,0.66)) !important;background-image:none !important;backdrop-filter:blur(18px) saturate(118%) !important;-webkit-backdrop-filter:blur(18px) saturate(118%) !important;border-color:rgba(${V_RGB},0.28) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.82),0 8px 24px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_TINT_L} .surface-composer-card:focus-within${NO_HOLE}{border-color:rgba(${V_RGB},0.56) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 0 0 1px rgba(${V_RGB},0.22),0 10px 26px -10px rgba(${V_RGB},0.20) !important;}`,
    `${WP_TINT_L} :is([data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"])${NO_HOLE}{background-color:${S_PAPER} !important;background-image:none !important;border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.82),0 2px 8px -2px rgba(15,23,42,0.08) !important;}`,
    `${WP_TINT} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame)${NO_HOLE}{background-color:rgba(${S_RGB},0.74) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.24) !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 10px 26px -12px rgba(0,0,0,0.40) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame)${NO_HOLE}{background-color:${S_PAPER} !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.84),0 8px 22px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_ON}[data-ag-wp-adaptive-tint="1"][data-ag-pp-open="1"]${BODY_NO_HOLE} :is(.ag-pp-modal,.ag-pp-panel,.ag-pp-shell,.ag-pp-card){border-color:rgba(${V_RGB},0.28) !important;box-shadow:0 0 0 1px rgba(${V_RGB},0.14),0 20px 48px -16px rgba(0,0,0,0.52) !important;}`,
    `${WP_TINT} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.64) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.24),0 0 14px -3px rgba(${V_RGB},0.46) !important;}`,
    `${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.54) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 0 12px -4px rgba(${V_RGB},0.28) !important;}`,

    // Moat 3 - Surface 4 (Context Menu & Slash Menu): Tinted frosted glass + wallpaper accent hover (Light 0.72 readability)
    `${WP_TINT} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"])${NO_HOLE}{background-color:rgba(${S_RGB},0.82) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 14px 36px -12px rgba(0,0,0,0.48) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"])${NO_HOLE}{background-color:rgba(${S_RGB},0.72) !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.86),0 12px 30px -10px rgba(15,23,42,0.14) !important;}`,
    `${WP_TINT} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.20) !important;color:inherit !important;}`,
    `${WP_TINT_L} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.14) !important;}`,

    // Moat 3 - Surface 5 (Native Settings Dialog): Dark/Light dual-polarity frosted glass (Light 0.72 tinted paper glass)
    `${WP_TINT} [role="dialog"]${NO_HOLE}{background-color:rgba(${S_RGB},0.84) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 22px 54px -16px rgba(0,0,0,0.54) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [role="dialog"]${NO_HOLE}{background-color:rgba(${S_RGB},0.72) !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.18) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.88),0 18px 46px -16px rgba(15,23,42,0.16) !important;}`,

    // Wave H Dark Secondary Stream (Lost Outer Edge, Found Left Accent + Smoked Cushion + Opaque Silver Ink, 0 glass-on-glass)
    `${WP_DARK} ${SEC_COLLAPSE}${NO_HOLE}{background-color:transparent !important;background-image:${DARK_SMOKE_GRAD} !important;${DARK_SEC_BLUR}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${DARK_SEC_ACCENT} !important;border-radius:2px 6px 6px 2px !important;box-shadow:none !important;color:#D6DCE8 !important;opacity:1 !important;text-shadow:none !important;transition:border-color ${T_SMOOTH},background-image 180ms ease !important;}`,
    `${WP_DARK} ${SEC_COLLAPSE}:hover${NO_HOLE}{background-image:${DARK_SMOKE_HOV} !important;border-left-color:rgba(${P0_RGB},0.74) !important;color:#E8EDF5 !important;}`,
    `${WP_DARK} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#D6DCE8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} [data-testid="thinking-collapsible-trigger"]:is([data-op-thought-state="streaming"],[data-ag-cs-spark-streaming="1"])${NO_HOLE},${WP_DARK_THINK} ${SEC_COLLAPSE}[aria-expanded="true"]${NO_HOLE}{border-left-color:rgba(${P0_RGB},0.92) !important;box-shadow:-2px 0 10px -2px rgba(${P0_RGB},0.34) !important;}`,
    `${WP_DARK} ${SEC_TOOL_ROW}${NO_HOLE}{background-color:transparent !important;background-image:${DARK_SMOKE_GRAD} !important;${DARK_SEC_BLUR}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${DARK_SEC_ACCENT} !important;border-radius:2px 6px 6px 2px !important;box-shadow:none !important;padding:4px 10px !important;margin:2px 0 !important;color:#D6DCE8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_TOOL_ROW} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#D6DCE8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_EXPAND}${NO_HOLE}{background-color:rgba(11,14,20,0.58) !important;background-image:none !important;${BLUR_NONE}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${DARK_SEC_ACCENT} !important;border-radius:0 8px 8px 0 !important;box-shadow:none !important;padding:8px 12px !important;margin-top:4px !important;color:#C0C8D6 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground)${NO_HOLE}{color:#C0C8D6 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(div[aria-expanded],button[aria-expanded]:not([data-testid]),button)${NO_HOLE}{color:#D6DCE8 !important;opacity:1 !important;${BLUR_NONE}text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(.rounded-xl.border,div.group.min-h-8,div.flex.text-muted-foreground)${NO_HOLE}{background-color:rgba(11,14,20,0.52) !important;background-image:none !important;${BLUR_NONE}box-shadow:none !important;}`,
    `${WP_DARK} [data-step-index]>div.min-w-0.grow>div.rounded-xl.border${NO_HOLE}{background-color:rgba(11,14,20,0.62) !important;background-image:none !important;${BLUR_NONE}border-color:rgba(255,255,255,0.08) !important;color:#D6DCE8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} :is(${SEC_EXPAND},[data-step-index]>div.min-w-0.grow>div.rounded-xl.border) :is(pre,code,.ag-prism-thought-pre,.ag-prism-thought-code)${NO_HOLE}{background-color:rgba(10,13,20,0.74) !important;background-image:none !important;${BLUR_NONE}border-radius:6px !important;color:#D8DFEC !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} :is(${SEC_EXPAND},[data-step-index]>div.min-w-0.grow>div.rounded-xl.border) pre code${NO_HOLE}{background-color:transparent !important;}`,
    `${WP_DARK_ECO} :is(${SEC_COLLAPSE},${SEC_TOOL_ROW})${NO_HOLE}{${BLUR_NONE}background-image:none !important;background-color:rgba(11,14,20,0.78) !important;}`,

    // Moat 3 - Surface 7 (Top Breadcrumb Header): Soft airy vertical feather seamlessly blending y=0..70 (no right-side dark slab)
    `${WP_TINT} [data-main-content-header="true"]${NO_HOLE}{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.48) * 0.28)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.48) * 0.08)) 58%,transparent 100%) !important;border-bottom:none !important;box-shadow:none !important;transition:background-image ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [data-main-content-header="true"]${NO_HOLE}{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.28) * 0.34)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.28) * 0.10)) 58%,transparent 100%) !important;border-bottom:none !important;box-shadow:none !important;}`,

    // Moat 3 - Finishing Touches: Text selection & scrollbar thumb accent resonance
    `${WP_TINT} ::selection{background-color:rgba(${V_RGB},0.32) !important;color:inherit;}`,
    `${WP_TINT_L} ::selection{background-color:rgba(${V_RGB},0.24) !important;color:inherit;}`,
    `${WP_TINT} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"])${NO_HOLE}{background-color:rgba(${V_RGB},0.28) !important;transition:background-color 180ms ease !important;}`,
    `${WP_TINT} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover)${NO_HOLE}{background-color:rgba(${V_RGB},0.56) !important;}`,
    `${WP_TINT} ::-webkit-scrollbar-thumb{background-color:rgba(${V_RGB},0.28) !important;}`,
    `${WP_TINT} ::-webkit-scrollbar-thumb:hover{background-color:rgba(${V_RGB},0.56) !important;}`,

    // Monochrome Leica silver & persona differentiation (darkroom / washi / mono; zero residue when wallpaper off)
    `${WP_MONO} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE},${WP_PERSONA_MONO} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{border-color:rgba(212,216,224,0.34) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.14),0 0 12px -6px rgba(212,216,224,0.32) !important;}`,
    `${WP_DARKROOM} .surface-composer-card${NO_HOLE}{border-color:rgba(${P0_RGB},0.26) !important;box-shadow:inset 0 1px 0 0 rgba(${P1_RGB},0.16),0 10px 28px -12px rgba(0,0,0,0.40) !important;}`,
    `${WP_PERSONA_MONO} .surface-composer-card${NO_HOLE}{border-color:rgba(212,216,224,0.22) !important;}`,

    // Wave H Light High-Key Watercolor Air-Album (frameless charcoal prose, restrained shell cards, fit-content secondary wisps)
    `${WP_WASHI} .agy-user-bubble-frame${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;box-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;${BLUR_NONE}box-shadow:none !important;text-shadow:none !important;color:#171C26 !important;font-weight:450 !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE} :is(p,li,blockquote,td,th)${NO_HOLE}{color:#171C26 !important;font-weight:450 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE} :is(h1,h2,h3,h4,strong)${NO_HOLE}{color:#171C26 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_USER_BUBBLE}${NO_HOLE}{background-color:rgba(${W_RGB},0.60) !important;background-image:none !important;${WASHI_BLUR}border-radius:14px !important;border-width:1px !important;border-style:solid !important;border-color:rgba(18,22,30,0.10) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.82),0 2px 10px -4px rgba(15,23,42,0.08) !important;color:#171C26 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_CARDS}${NO_HOLE}{background-color:rgba(${W_RGB},0.62) !important;background-image:none !important;${WASHI_BLUR}border-radius:12px !important;border-width:1px !important;border-style:solid !important;border-color:rgba(18,22,30,0.10) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.82),0 2px 10px -4px rgba(15,23,42,0.08) !important;color:#171C26 !important;text-shadow:none !important;}`,
    `${WP_WASHI} :is([data-testid="system-message-row"],[data-testid="agent-status-done"])${NO_HOLE}{padding:6px 12px !important;}`,
    `${WP_WASHI} ${SEC_COLLAPSE}${NO_HOLE}{width:fit-content !important;max-width:100% !important;background-color:transparent !important;background-image:${LIGHT_SMOKE_GRAD} !important;${LIGHT_SEC_BLUR}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${LIGHT_SEC_ACCENT} !important;border-radius:2px 8px 8px 2px !important;box-shadow:none !important;color:#2A3140 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_COLLAPSE}:hover${NO_HOLE}{background-image:${LIGHT_SMOKE_HOV} !important;border-left-color:rgba(${P0_RGB},0.68) !important;color:#171C26 !important;}`,
    `${WP_WASHI} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#2A3140 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_TOOL_ROW}${NO_HOLE}{width:fit-content !important;max-width:100% !important;background-color:transparent !important;background-image:${LIGHT_SMOKE_GRAD} !important;${LIGHT_SEC_BLUR}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${LIGHT_SEC_ACCENT} !important;border-radius:2px 8px 8px 2px !important;box-shadow:none !important;padding:4px 10px !important;margin:2px 0 !important;color:#2A3140 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_TOOL_ROW} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#3B4354 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_EXPAND}${NO_HOLE}{background-color:rgba(248,250,253,0.52) !important;background-image:none !important;${BLUR_NONE}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:${LIGHT_SEC_ACCENT} !important;border-radius:0 8px 8px 0 !important;box-shadow:none !important;padding:8px 12px !important;margin-top:4px !important;color:#3B4354 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground)${NO_HOLE}{color:#3B4354 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_EXPAND} :is(.rounded-xl.border,div.group.min-h-8,div.flex.text-muted-foreground)${NO_HOLE}{background-color:rgba(248,250,253,0.56) !important;background-image:none !important;${BLUR_NONE}box-shadow:none !important;}`,
    `${WP_WASHI} ${SEC_EXPAND} :is(pre,code,.ag-prism-thought-pre,.ag-prism-thought-code)${NO_HOLE}{background-color:rgba(241,244,249,0.78) !important;${BLUR_NONE}border-radius:6px !important;color:#1E2430 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI} :is(${SEC_EXPAND},[data-step-index]>div.min-w-0.grow>div.rounded-xl.border) pre code${NO_HOLE}{background-color:transparent !important;}`,
    `${WP_WASHI} :is(${LIGHT_PROSE},${LIGHT_USER_BUBBLE},${LIGHT_CARDS},${SEC_COLLAPSE},${SEC_EXPAND}) ${WASHI_TXT}{text-shadow:none !important;}`,
    `${WP_WASHI_TINT} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS})${NO_HOLE}{border-color:rgba(${P0_RGB},0.18) !important;}`,
    `${WP_WASHI_TINT} :is(${SEC_COLLAPSE},${SEC_TOOL_ROW})${NO_HOLE}{border-left-color:rgba(${P0_RGB},0.56) !important;}`,
    `${WP_WASHI_VEIL} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS})${NO_HOLE}{background-color:rgba(${W_RGB},0.64) !important;}`,
    `${WP_TINT_L_SCOPE}[data-ag-wp-persona="mono"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"])${BODY_NO_HOLE} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS})${NO_HOLE}{border-color:rgba(74,80,92,0.18) !important;}`,
    `${WP_WASHI_ECO} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS})${NO_HOLE}{${BLUR_NONE}background-color:rgba(${W_RGB},0.84) !important;}`,
    `${WP_WASHI_ECO} :is(${SEC_COLLAPSE},${SEC_TOOL_ROW})${NO_HOLE}{${BLUR_NONE}background-image:none !important;background-color:rgba(248,250,253,0.78) !important;}`,

    // Moat 5: Hold-to-Admire (Alt+Shift+V / double-click blank area -> 220ms fade to silhouette for 100% full-bleed wallpaper)
    `${WP_ADMIRE}${BODY_NO_HOLE} .agy-shell{opacity:0.05 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE}${BODY_NO_HOLE} :is([data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-ag-cs-conv-seat="1"]::before,[data-testid="aux-pane-split"]>div:last-child){transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE}${BODY_NO_HOLE} [data-ag-cs-conv-seat="1"]::before{opacity:0 !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1 !important;filter:none !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1),filter 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-dim,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,

    // Eco & Reduced-Motion guardrails (disable blur on overview ::before & popovers only in performance/motion-off; raise alpha for contrast)
    `${WP_ECO} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[role="menu"],.ag-cs-ctx-menu,[role="dialog"])${NO_HOLE}{${BLUR_NONE}}`,
    `${WP_ECO} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_ECO} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.84) !important;}`,
    `${WP_ECO_L} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_ECO_L} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.88) !important;}`,
    '@media (prefers-reduced-motion: reduce){html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root .ag-prism-wp-media,html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root .ag-prism-wp-dim,html[data-ag-wp-admire="1"] .agy-shell{transition:none !important;animation:none !important;}}',
  ];

  const exported = {
    SURFACE_HTML_ATTRS,
    SURFACE_CSS_RULES,
  };

  G.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
