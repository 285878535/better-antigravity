// Obsidian Prism - Channel 7 L1 Adaptive Surfaces, Spatial Field, Smart Yield & Admire CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WP_LIVE = `html${'[data-ag-wp-live]'.repeat(9)}`;
  const WP_DARK = `html[data-ag-wp-live="dark"]${'[data-ag-wp-live]'.repeat(8)}`;
  const WP_LIGHT = `html[data-ag-wp-live="light"]${'[data-ag-wp-live]'.repeat(8)}`;
  const WP_TINT_COMMON = `${WP_LIVE}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])`;
  const WP_TINT_D = `${WP_DARK}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])`;
  const WP_TINT_L = `${WP_LIGHT}:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])`;
  const WP_WASHI = `${WP_LIGHT}:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_TINT = `${WP_TINT_L}:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_VEIL = `${WP_LIGHT}[data-ag-prism-wp-paper-veil="1"]:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_ECO = `${WP_LIGHT}:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_DARKROOM = `${WP_TINT_D}[data-ag-wp-persona="darkroom"]`;
  const WP_MONO_COMMON = `${WP_TINT_COMMON}:is([data-ag-wp-mono="1"],[data-ag-wp-persona="mono"])`;
  const WP_MONO_D = `${WP_TINT_D}:is([data-ag-wp-mono="1"],[data-ag-wp-persona="mono"])`;
  const WP_MONO_L = `${WP_TINT_L}:is([data-ag-wp-mono="1"],[data-ag-wp-persona="mono"])`;
  const WP_ADMIRE = `${WP_LIVE}[data-ag-wp-admire="1"]`;
  const WP_ECO_COMMON = `${WP_LIVE}[data-ag-wp-live]:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_D = `${WP_DARK}[data-ag-wp-live="dark"]:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_L = `${WP_LIGHT}[data-ag-wp-live="light"]:is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"]):is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;

  const V_RGB = 'var(--ag-wp-vibrant-rgb,154,161,173)';
  const V_HEX = 'var(--ag-wp-vibrant-hex,#9aa1ad)';
  const M_RGB = 'var(--ag-wp-muted-rgb,24,27,34)';
  const S_RGB = 'var(--ag-wp-surface-tint-rgb,24,27,34)';
  const S_PAPER = 'var(--ag-wp-surface-paper-bg,rgba(244,242,248,0.56))';
  const S_BD = 'var(--ag-wp-surface-border,rgba(255,255,255,0.12))';
  const P0 = 'var(--ag-wp-prism-0,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P1 = 'var(--ag-wp-prism-1,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P2 = 'var(--ag-wp-prism-2,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P3 = 'var(--ag-wp-prism-3,var(--ag-wp-vibrant-hex,#9aa1ad))';
  const P0_RGB = 'var(--ag-wp-prism-0-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const P1_RGB = 'var(--ag-wp-prism-1-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const W_RGB = 'var(--ag-wp-washi-rgb,244,242,248)';
  const LIGHT_PROSE = ':is([data-testid="planner-response-text"],[data-testid="progress-update-response-text"],[data-step-index].px-2.py-1,[data-testid="agent-message-bubble"],[data-testid="assistant-message"],[data-step-list]>div.px-2.py-1:not([data-step-index])>[data-markdown-root])';
  const LIGHT_USER_BUBBLE = ':is([data-testid="user-message-bubble"],.agy-user-bubble)';
  const LIGHT_CARDS = ':is([data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="system-message-row"],[data-testid="turn-cards-container"]>div,[data-testid="agent-status-done"])';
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
    `${WP_LIVE} #ag-prism-wallpaper-root .ag-prism-wp-media{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;transition:opacity ${T_SMOOTH},filter ${T_SMOOTH},object-position ${T_SMOOTH} !important;}`,
    `${WP_LIVE} #ag-prism-wallpaper-root .ag-prism-wp-raw-mirror{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;}`,
    `${WP_LIVE}[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-media{transition:none !important;}`,

    // Moat 2: Dark 4-Zone Spatial Luminance Field & Light Single Tinted-Paper Air-Veil (zero gray wash; video filter split)
    `${WP_DARK} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_D};transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_LIGHT} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-color:rgba(${W_RGB},var(--ag-wp-light-veil-a,0.38)) !important;background-image:none !important;transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_WASHI} #ag-prism-wallpaper-root :is(img:not(.ag-prism-wp-raw-mirror),canvas){filter:brightness(1.06) contrast(0.98) saturate(1.12) blur(var(--ag-prism-wp-blur,0px)) !important;}`,
    `${WP_LIVE} #ag-prism-wallpaper-root video:not(.ag-prism-wp-raw-mirror){filter:none !important;}`,
    `${WP_LIVE}[data-ag-wp-video-blur="1"]:not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root video:not(.ag-prism-wp-raw-mirror){filter:blur(var(--ag-prism-wp-blur,0px)) !important;}`,

    // Protection guard: [data-testid="overview-panel-host"] is a full-workspace container, NEVER paint or blur it
    `${WP_LIVE} [data-testid="overview-panel-host"]{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:none !important;box-shadow:none !important;}`,

    // Adaptive 4-color pearlescent prism spectrum & style.css token resonance (including conversation-navigator dots --_nd/--_na/--_ng)
    `${WP_TINT_D},${WP_TINT_D}>body{--ag-prism-cobalt:${P0} !important;--ag-prism-iris:${P1} !important;--ag-prism-coral:${P2} !important;--ag-prism-amber:${P3} !important;--_ps:#FFFFFFE8,${P0} 24%,${P1} 50%,${P2} 75%,${P3} 92%,transparent !important;--_x4:conic-gradient(${P0},${P1} 95deg,${P2} 185deg,${P3} 275deg,${P0}) !important;--_sb:linear-gradient(180deg,${P0},${P1} 58%,${P2}) !important;--_sg:0 0 9px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.34) !important;--_rb:linear-gradient(180deg,${P3},${P2} 28%,${P1} 64%,${P0}) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.16),rgba(${P1_RGB},0.06) 55%,transparent) !important;--_rr:conic-gradient(rgba(${P0_RGB},0.30),${P0} 112deg,${P1} 204deg,${P2} 276deg,${P3} 330deg,rgba(${P0_RGB},0.30)) !important;--ag-cs-run-core:rgba(${S_RGB},0.92) !important;--ag-cs-run-star:${P0} !important;--_rs:0 0 6px rgba(${P0_RGB},0.78) !important;--_ro:0 0 8px rgba(${P0_RGB},0.36) !important;--_nd:color-mix(in srgb,${P1} 36%,rgba(236,240,248,0.44)) !important;--_na:${P0} !important;--_ng:0 0 8px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.28) !important;}`,
    `${WP_TINT_L},${WP_TINT_L}>body{--ag-prism-cobalt:${P0} !important;--ag-prism-iris:${P1} !important;--ag-prism-coral:${P2} !important;--ag-prism-amber:${P3} !important;--_ps:#FFFFFFE8,${P0} 24%,${P1} 50%,${P2} 75%,${P3} 92%,transparent !important;--_x4:conic-gradient(${P0},${P1} 95deg,${P2} 185deg,${P3} 275deg,${P0}) !important;--_sb:linear-gradient(180deg,${P0},${P1} 58%,${P2}) !important;--_sg:0 0 8px rgba(${P0_RGB},0.48) !important;--_rb:linear-gradient(180deg,${P3},${P2} 28%,${P1} 64%,${P0}) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.14),rgba(${P1_RGB},0.05) 55%,transparent) !important;--_rr:conic-gradient(rgba(${P0_RGB},0.28),${P0} 110deg,${P1} 202deg,${P2} 278deg,${P3} 330deg,rgba(${P0_RGB},0.28)) !important;--ag-cs-run-core:rgba(${S_RGB},0.94) !important;--ag-cs-run-star:${P0} !important;--_rs:0 0 6px rgba(${P0_RGB},0.62) !important;--_ro:0 1px 3px rgba(15,23,42,0.12),0 0 8px rgba(${P0_RGB},0.28) !important;--_nd:color-mix(in srgb,${P1} 42%,rgba(255,255,255,0.68)) !important;--_na:${P0} !important;--_ng:0 0 0 2px rgba(${P0_RGB},0.22),0 0 8px rgba(${P0_RGB},0.56) !important;}`,
    `${WP_MONO_D},${WP_MONO_D}>body{--_nd:rgba(212,216,224,0.46) !important;--_na:#F4F6FB !important;--_ng:0 0 8px rgba(244,246,251,0.58) !important;}`,
    `${WP_MONO_L},${WP_MONO_L}>body{--_nd:rgba(128,150,186,0.44) !important;--_na:#6488C4 !important;--_ng:0 0 0 2px rgba(100,136,196,0.22),0 0 8px rgba(255,255,255,0.82) !important;}`,
    `${WP_TINT_COMMON} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span{background:linear-gradient(135deg,${P0},${P1}) !important;box-shadow:var(--_ng) !important;}`,
    `${WP_MONO_COMMON} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span{background:var(--_na) !important;box-shadow:var(--_ng) !important;}`,

    // Moat 3 - Surface 1 (Left Sidebar): Active pill + pseudo-element beam override (zero duplicate inset stripe) + running rows & 300Hz GPU spinners
    `${WP_TINT_D} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]{background-color:rgba(${V_RGB},0.16) !important;background-image:radial-gradient(58% 130% at 0% 50%,rgba(${V_RGB},0.18),transparent 68%) !important;border-color:rgba(${V_RGB},0.34) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 0 14px -6px rgba(${V_RGB},0.42) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]{background-color:rgba(${V_RGB},0.12) !important;background-image:radial-gradient(58% 130% at 0% 50%,rgba(${V_RGB},0.14),transparent 68%) !important;border-color:rgba(${V_RGB},0.28) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.72),0 2px 10px -4px rgba(${V_RGB},0.20) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_COMMON} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]:not([data-ag-cs-row-running="1"])::after{background:var(--_sb) !important;box-shadow:var(--_sg) !important;}`,
    `${WP_TINT_COMMON} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-ag-cs-row-running="1"][data-selected="true"]::before{background:var(--_rb) !important;box-shadow:0 0 8px rgba(${V_RGB},0.52) !important;}`,
    `${WP_TINT_COMMON} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"]){background-color:rgba(${V_RGB},0.09) !important;}`,
    `${WP_TINT_D} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:0 0 16px -6px rgba(${V_RGB},0.42) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:0 0 12px -5px rgba(${V_RGB},0.24) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_COMMON} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]) svg{color:${V_HEX} !important;}`,
    `${WP_TINT_COMMON} [data-testid="status-loading-spinner"]{background:var(--ag-cs-run-core) !important;box-shadow:var(--_ro) !important;}`,
    `${WP_TINT_COMMON} [data-testid="status-loading-spinner"]::before{background:var(--_rr) !important;}`,
    `${WP_TINT_COMMON} [data-testid="status-loading-spinner"]::after{background:var(--ag-cs-run-core) !important;}`,
    `${WP_TINT_COMMON} [data-testid="status-loading-spinner"] [data-agent-state-dot]{background:var(--ag-cs-run-star) !important;box-shadow:var(--_rs) !important;}`,

    // Moat 3 - Surface 2 (Overview Panel): Host shell transparent/unblurred; real frosted glass surface targets ::before
    `${WP_TINT_D} [data-ag-cs-overview-shell="1"]{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-radius:14px !important;border-color:${S_BD} !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 16px 40px -14px rgba(0,0,0,0.44) !important;transition:border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [data-ag-cs-overview-shell="1"]{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-radius:14px !important;border-color:rgba(${P0_RGB},0.34) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.52),0 12px 30px -12px rgba(15,23,42,0.12) !important;transition:border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_D} [data-ag-cs-overview-shell="1"]::before,${WP_TINT_D} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},0.58) !important;background-image:linear-gradient(168deg,rgba(${V_RGB},0.12) 0%,transparent 48%) !important;backdrop-filter:blur(22px) saturate(108%) !important;-webkit-backdrop-filter:blur(22px) saturate(108%) !important;}`,
    `${WP_TINT_L} [data-ag-cs-overview-shell="1"]::before,${WP_TINT_L} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},var(--ag-wp-glass-aux-a,0.48)) !important;background-image:linear-gradient(168deg,rgba(255,255,255,0.14) 0%,rgba(${V_RGB},0.08) 54%,transparent 100%) !important;backdrop-filter:blur(22px) saturate(118%) !important;-webkit-backdrop-filter:blur(22px) saturate(118%) !important;}`,

    // Moat 3 - Surface 3 (Composer Input, Periodic Picker Keys, Bubbles, Cards, Queued & Ask-Question Cards)
    `${WP_TINT_D} .surface-composer-card{background-color:rgba(${S_RGB},var(--ag-wp-glass-input-a,0.70)) !important;background-image:none !important;border-color:${S_BD} !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_D} .surface-composer-card:focus-within{border-color:rgba(${V_RGB},0.62) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.22),0 0 0 1px rgba(${V_RGB},0.28),0 10px 30px -10px rgba(${V_RGB},0.30) !important;}`,
    `${WP_TINT_L} .surface-composer-card{background-color:rgba(${W_RGB},var(--ag-wp-glass-input-a,0.55)) !important;background-image:none !important;backdrop-filter:blur(18px) saturate(118%) !important;-webkit-backdrop-filter:blur(18px) saturate(118%) !important;border-color:rgba(${V_RGB},0.24) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.52),0 8px 24px -10px rgba(15,23,42,0.10) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} .surface-composer-card:focus-within{border-color:rgba(${V_RGB},0.52) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.62),0 0 0 1px rgba(${V_RGB},0.22),0 10px 26px -10px rgba(${V_RGB},0.18) !important;}`,
    `${WP_TINT_L} :is([data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"]){background-color:${S_PAPER} !important;background-image:none !important;border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.52),0 2px 8px -2px rgba(15,23,42,0.08) !important;}`,
    `${WP_TINT_D} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame){background-color:rgba(${S_RGB},0.74) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.24) !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 10px 26px -12px rgba(0,0,0,0.40) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame){background-color:${S_PAPER} !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.54),0 8px 22px -10px rgba(15,23,42,0.10) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_COMMON}[data-ag-pp-open="1"] :is(.ag-pp-modal,.ag-pp-panel,.ag-pp-shell,.ag-pp-card){border-color:rgba(${V_RGB},0.28) !important;box-shadow:0 0 0 1px rgba(${V_RGB},0.14),0 20px 48px -16px rgba(0,0,0,0.52) !important;}`,
    `${WP_TINT_D} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT_D} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.64) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.24),0 0 14px -3px rgba(${V_RGB},0.46) !important;}`,
    `${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.54) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 0 12px -4px rgba(${V_RGB},0.28) !important;}`,

    // Moat 3 - Surface 4 (Context Menu & Slash Menu): Tinted frosted glass + wallpaper accent hover (Light 0.72 readability)
    `${WP_TINT_D} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"]){background-color:rgba(${S_RGB},0.82) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 14px 36px -12px rgba(0,0,0,0.48) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"]){background-color:rgba(${S_RGB},0.72) !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.86),0 12px 30px -10px rgba(15,23,42,0.14) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_D} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"]){background-color:rgba(${V_RGB},0.20) !important;color:inherit !important;}`,
    `${WP_TINT_L} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"]){background-color:rgba(${V_RGB},0.14) !important;color:inherit !important;}`,

    // Moat 3 - Surface 5 (Native Settings Dialog): Dark/Light dual-polarity frosted glass (Light 0.72 tinted paper glass)
    `${WP_TINT_D} [role="dialog"]{background-color:rgba(${S_RGB},0.84) !important;background-image:none !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 22px 54px -16px rgba(0,0,0,0.54) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [role="dialog"]{background-color:rgba(${S_RGB},0.72) !important;background-image:none !important;${BLUR_L}border-color:rgba(${V_RGB},0.18) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.88),0 18px 46px -16px rgba(15,23,42,0.16) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,

    // Moat 3 - Surface 7 (Top Breadcrumb Header): Soft airy vertical feather seamlessly blending y=0..70 (no right-side dark slab)
    `${WP_TINT_D} [data-main-content-header="true"]{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.48) * 0.28)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.48) * 0.08)) 58%,transparent 100%) !important;border-bottom:none !important;box-shadow:none !important;transition:background-image ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [data-main-content-header="true"]{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.28) * 0.34)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.28) * 0.10)) 58%,transparent 100%) !important;border-bottom:none !important;box-shadow:none !important;transition:background-image ${T_SMOOTH} !important;}`,

    // Moat 3 - Finishing Touches: Text selection & scrollbar thumb accent resonance
    `${WP_TINT_D} ::selection{background-color:rgba(${V_RGB},0.32) !important;color:inherit;}`,
    `${WP_TINT_L} ::selection{background-color:rgba(${V_RGB},0.24) !important;color:inherit;}`,
    `${WP_TINT_COMMON} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"]){background-color:rgba(${V_RGB},0.28) !important;transition:background-color 180ms ease !important;}`,
    `${WP_TINT_COMMON} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover){background-color:rgba(${V_RGB},0.56) !important;}`,
    `${WP_TINT_COMMON} ::-webkit-scrollbar-thumb{background-color:rgba(${V_RGB},0.28) !important;}`,
    `${WP_TINT_COMMON} ::-webkit-scrollbar-thumb:hover{background-color:rgba(${V_RGB},0.56) !important;}`,

    // Monochrome Leica silver & persona differentiation (darkroom / washi / mono; zero residue when wallpaper off)
    `${WP_MONO_D} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]{border-color:rgba(212,216,224,0.34) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.14),0 0 12px -6px rgba(212,216,224,0.32) !important;}`,
    `${WP_DARKROOM} .surface-composer-card{border-color:rgba(${P0_RGB},0.26) !important;box-shadow:inset 0 1px 0 0 rgba(${P1_RGB},0.16),0 10px 28px -12px rgba(0,0,0,0.40) !important;}`,
    `${WP_MONO_D} .surface-composer-card{border-color:rgba(212,216,224,0.22) !important;}`,

    // Wave I B3 Light Tinted Paper Gallery (frameless #1A202C prose, translucent paper cards with zero scroll-item backdrop-filter)
    `${WP_WASHI} .agy-user-bubble-frame{background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;box-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;${BLUR_NONE}box-shadow:none !important;text-shadow:none !important;color:#1A202C !important;font-weight:450 !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE} :is(p,li,blockquote,td,th){color:#1A202C !important;font-weight:450 !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_PROSE} :is(h1,h2,h3,h4,strong){color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_USER_BUBBLE}{background-color:rgba(${W_RGB},0.62) !important;background-image:none !important;${BLUR_NONE}border-radius:14px !important;border-width:1px !important;border-style:solid !important;border-color:rgba(18,22,30,0.09) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.58),0 2px 10px -4px rgba(15,23,42,0.08) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI} ${LIGHT_CARDS}{background-color:rgba(${W_RGB},0.62) !important;background-image:none !important;${BLUR_NONE}border-radius:12px !important;border-width:1px !important;border-style:solid !important;border-color:rgba(18,22,30,0.09) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.58),0 2px 10px -4px rgba(15,23,42,0.08) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI} :is([data-testid="system-message-row"],[data-testid="agent-status-done"]){padding:6px 12px !important;}`,
    `${WP_WASHI} :is(${LIGHT_PROSE},${LIGHT_USER_BUBBLE},${LIGHT_CARDS}) ${WASHI_TXT}{text-shadow:none !important;}`,
    `${WP_WASHI_TINT} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){border-color:rgba(${P0_RGB},0.18) !important;}`,
    `${WP_WASHI_VEIL} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){background-color:rgba(${W_RGB},0.66) !important;}`,
    `${WP_MONO_L}:not([data-ag-wp-admire="1"]) :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){border-color:rgba(128,150,186,0.22) !important;}`,
    `${WP_WASHI_ECO} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){${BLUR_NONE}background-color:rgba(${W_RGB},0.84) !important;}`,

    // Moat 5: Hold-to-Admire (Alt+Shift+V / double-click blank area -> 220ms fade to silhouette for 100% full-bleed wallpaper)
    `${WP_ADMIRE} .agy-shell{opacity:0.05 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE} :is([data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-ag-cs-conv-seat="1"]::before,[data-testid="aux-pane-split"]>div:last-child){transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE} [data-ag-cs-conv-seat="1"]::before{opacity:0 !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1 !important;filter:none !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1),filter 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-dim,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,

    // Eco & Reduced-Motion guardrails (disable blur on overview ::before, composer & popovers only in performance/motion-off; raise alpha for contrast)
    `${WP_ECO_COMMON} :is(.surface-composer-card,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[role="menu"],.ag-cs-ctx-menu,[role="dialog"]){${BLUR_NONE}}`,
    `${WP_ECO_D} [data-ag-cs-overview-shell="1"]::before,${WP_ECO_D} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.84) !important;}`,
    `${WP_ECO_L} [data-ag-cs-overview-shell="1"]::before,${WP_ECO_L} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.88) !important;}`,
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
