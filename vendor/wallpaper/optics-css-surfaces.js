// Obsidian Prism - Channel 7 L1 Adaptive Surfaces, Spatial Field, Smart Yield & Admire CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WP_ON = 'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])';
  const BODY_NO_HOLE = '>body:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const NO_HOLE = ':not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const WP_TINT = `${WP_ON}[data-ag-wp-adaptive-tint="1"]:not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_TINT_L = `${WP_ON}[data-ag-wp-adaptive-tint="1"][data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_MONO = `${WP_ON}[data-ag-wp-adaptive-tint="1"][data-ag-wp-mono="1"]:not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_REFRACT = `${WP_ON}[data-ag-wp-refract="1"]:not([data-ag-cs-motion="off"]):not([data-ag-prism-wp-peek="1"])${BODY_NO_HOLE}`;
  const WP_ADMIRE = `${WP_ON}[data-ag-wp-admire="1"]`;
  const WP_ECO = `${WP_ON}[data-ag-wp-adaptive-tint="1"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])${BODY_NO_HOLE}`;

  const V_RGB = 'var(--ag-wp-vibrant-rgb,154,161,173)';
  const V_HEX = 'var(--ag-wp-vibrant-hex,#9aa1ad)';
  const M_RGB = 'var(--ag-wp-muted-rgb,24,27,34)';
  const S_RGB = 'var(--ag-wp-surface-tint-rgb,24,27,34)';
  const S_PAPER = 'var(--ag-wp-surface-paper-bg,rgba(248,249,251,0.92))';
  const S_BD = 'var(--ag-wp-surface-border,rgba(255,255,255,0.12))';
  const T_SMOOTH = '350ms cubic-bezier(0.22,1,0.36,1)';
  const BLUR_D = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(132%) !important;-webkit-backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(132%) !important;';
  const BLUR_L = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(118%) !important;-webkit-backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(118%) !important;';
  const BLUR_NONE = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';

  // 4-zone borderless feathered spatial luminance cloud (top / left / center / bottom)
  const ZONE_CLOUD_D = [
    `linear-gradient(180deg,rgba(${M_RGB},var(--ag-wp-zone-top-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-top-a,0) * 0.42)) 9%,transparent 19%)`,
    `linear-gradient(90deg,rgba(${M_RGB},var(--ag-wp-zone-left-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-left-a,0) * 0.48)) 14%,transparent 26%)`,
    `radial-gradient(56% 52% at 50% 48%,rgba(${M_RGB},var(--ag-wp-zone-center-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-center-a,0) * 0.42)) 58%,transparent 100%)`,
    `linear-gradient(0deg,rgba(${M_RGB},var(--ag-wp-zone-bottom-a,0)) 0%,rgba(${M_RGB},calc(var(--ag-wp-zone-bottom-a,0) * 0.46)) 12%,transparent 24%)`,
  ].join(',');

  const ZONE_CLOUD_L = [
    `linear-gradient(180deg,rgba(${S_RGB},var(--ag-wp-zone-top-a,0)) 0%,rgba(${S_RGB},calc(var(--ag-wp-zone-top-a,0) * 0.42)) 9%,transparent 19%)`,
    `linear-gradient(90deg,rgba(${S_RGB},var(--ag-wp-zone-left-a,0)) 0%,rgba(${S_RGB},calc(var(--ag-wp-zone-left-a,0) * 0.48)) 14%,transparent 26%)`,
    `radial-gradient(56% 52% at 50% 48%,rgba(${S_RGB},var(--ag-wp-zone-center-a,0)) 0%,rgba(${S_RGB},calc(var(--ag-wp-zone-center-a,0) * 0.42)) 58%,transparent 100%)`,
    `linear-gradient(0deg,rgba(${S_RGB},var(--ag-wp-zone-bottom-a,0)) 0%,rgba(${S_RGB},calc(var(--ag-wp-zone-bottom-a,0) * 0.46)) 12%,transparent 24%)`,
  ].join(',');

  const SURFACE_HTML_ATTRS = Object.freeze([
    'data-ag-dock-open',
    'data-ag-wp-adaptive-tint',
    'data-ag-wp-mono',
    'data-ag-wp-refract',
    'data-ag-wp-admire',
  ]);

  const SURFACE_CSS_RULES = [
    // Moat 1: Smart Subject Yield (smooth object-position with dock-open shift)
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-media{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;transition:opacity ${T_SMOOTH},filter ${T_SMOOTH},object-position ${T_SMOOTH} !important;}`,
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-raw-mirror{object-position:calc(var(--ag-wp-focal-x,50%) + var(--ag-wp-yield-shift-x,0%)) var(--ag-wp-focal-y,50%) !important;}`,
    `${WP_ON}[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-media{transition:none !important;}`,

    // Moat 2: 4-Zone Independent Spatial Luminance Field (soft borderless feather, 350ms smooth transition)
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_D};transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_ON}[data-ag-cs-theme="light"] #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_L};}`,

    // Moat 3 - Surface 1 (Left Sidebar): Active pill + left accent beam + running glow & smooth dual-tone spinner
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(${V_RGB},0.16) !important;border-color:rgba(${V_RGB},0.34) !important;box-shadow:inset 2.5px 0 0 0 ${V_HEX},0 0 14px -6px rgba(${V_RGB},0.42) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(${V_RGB},0.12) !important;border-color:rgba(${V_RGB},0.28) !important;box-shadow:inset 2.5px 0 0 0 ${V_HEX},0 2px 10px -4px rgba(${V_RGB},0.20) !important;}`,
    `${WP_TINT} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.09) !important;}`,
    `${WP_TINT} :is([data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"])${NO_HOLE}{box-shadow:inset 2px 0 0 0 rgba(${V_RGB},0.85),0 0 16px -6px rgba(${V_RGB},0.42) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT} :is([data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]) svg${NO_HOLE}{color:${V_HEX} !important;filter:drop-shadow(0 0 5px rgba(${V_RGB},0.55));}`,
    `${WP_TINT_L} :is([data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"])${NO_HOLE}{box-shadow:inset 2px 0 0 0 rgba(${V_RGB},0.78),0 0 12px -5px rgba(${V_RGB},0.24) !important;}`,

    // Moat 3 - Surface 2 (Overview Panel): Dark/Light dual-polarity wallpaper-tinted frosted glass
    `${WP_TINT} :is([data-testid="overview-panel-host"],[data-ag-cs-overview-shell="1"])${NO_HOLE}{background-color:rgba(${S_RGB},var(--ag-wp-glass-aux-a,0.68)) !important;${BLUR_D}border-color:${S_BD} !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 16px 40px -14px rgba(0,0,0,0.44) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="overview-panel-host"],[data-ag-cs-overview-shell="1"])${NO_HOLE}{background-color:${S_PAPER} !important;${BLUR_L}border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.86),0 12px 30px -12px rgba(15,23,42,0.14) !important;}`,

    // Moat 3 - Surface 3 (Composer Input, Periodic Picker Keys, Queued & Ask-Question Cards)
    `${WP_TINT} .surface-composer-card${NO_HOLE}{background-color:rgba(${S_RGB},var(--ag-wp-glass-input-a,0.70)) !important;border-color:${S_BD} !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT} .surface-composer-card:focus-within${NO_HOLE}{border-color:rgba(${V_RGB},0.62) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.22),0 0 0 1px rgba(${V_RGB},0.28),0 10px 30px -10px rgba(${V_RGB},0.30) !important;}`,
    `${WP_TINT_L} .surface-composer-card${NO_HOLE}{background-color:${S_PAPER} !important;border-color:rgba(${V_RGB},0.20) !important;}`,
    `${WP_TINT_L} .surface-composer-card:focus-within${NO_HOLE}{border-color:rgba(${V_RGB},0.56) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 0 0 1px rgba(${V_RGB},0.22),0 10px 26px -10px rgba(${V_RGB},0.20) !important;}`,
    `${WP_TINT} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame)${NO_HOLE}{background-color:rgba(${S_RGB},0.74) !important;${BLUR_D}border-color:rgba(${V_RGB},0.24) !important;box-shadow:inset 0 1px 0 0 rgba(${V_RGB},0.16),0 10px 26px -12px rgba(0,0,0,0.40) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame)${NO_HOLE}{background-color:${S_PAPER} !important;${BLUR_L}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.88),0 8px 22px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_ON}[data-ag-wp-adaptive-tint="1"][data-ag-pp-open="1"]${BODY_NO_HOLE} :is(.ag-pp-modal,.ag-pp-panel,.ag-pp-shell,.ag-pp-card){border-color:rgba(${V_RGB},0.28) !important;box-shadow:0 0 0 1px rgba(${V_RGB},0.14),0 20px 48px -16px rgba(0,0,0,0.52) !important;}`,
    `${WP_TINT} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.64) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.24),0 0 14px -3px rgba(${V_RGB},0.46) !important;}`,
    `${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):hover,${WP_TINT_L} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile)[data-selected="true"]{border-color:rgba(${V_RGB},0.54) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 0 12px -4px rgba(${V_RGB},0.28) !important;}`,

    // Moat 3 - Surface 4 (Context Menu & Slash Menu): Tinted frosted glass + wallpaper accent hover
    `${WP_TINT} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"])${NO_HOLE}{background-color:rgba(${S_RGB},0.82) !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 14px 36px -12px rgba(0,0,0,0.48) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"])${NO_HOLE}{background-color:${S_PAPER} !important;${BLUR_L}border-color:rgba(${V_RGB},0.20) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.88),0 12px 30px -10px rgba(15,23,42,0.14) !important;}`,
    `${WP_TINT} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.20) !important;color:inherit !important;}`,
    `${WP_TINT_L} :is([role="menu"] [role="menuitem"]:hover,[role="menu"] [role="menuitem"][data-highlighted],.ag-cs-ctx-menu .ag-cs-ctx-item:hover,[data-testid*="slash"] [role="option"]:hover,[data-testid*="slash"] [aria-selected="true"],[class*="slash"] [role="option"]:hover,[class*="slash"] [aria-selected="true"])${NO_HOLE}{background-color:rgba(${V_RGB},0.14) !important;}`,

    // Moat 3 - Surface 5 (Native Settings Dialog): Dark/Light dual-polarity frosted glass (Light locked to Tone 96-99 paper)
    `${WP_TINT} [role="dialog"]${NO_HOLE}{background-color:rgba(${S_RGB},0.84) !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.12),0 22px 54px -16px rgba(0,0,0,0.54) !important;transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [role="dialog"]${NO_HOLE}{background-color:${S_PAPER} !important;${BLUR_L}border-color:rgba(${V_RGB},0.18) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.92),0 18px 46px -16px rgba(15,23,42,0.16) !important;}`,

    // Moat 3 - Surface 6 (Thinking & Tool Collapsibles): Remove solid gray box -> transparent + 2px left accent glow bar
    `${WP_TINT} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border-width:0 0 0 2px !important;border-style:solid !important;border-left-color:rgba(${V_RGB},0.72) !important;border-radius:2px 6px 6px 2px !important;box-shadow:-2px 0 10px -2px rgba(${V_RGB},0.28) !important;transition:border-color ${T_SMOOTH},box-shadow ${T_SMOOTH},background-color 180ms ease !important;}`,
    `${WP_TINT} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"]):hover${NO_HOLE}{background-color:rgba(${V_RGB},0.08) !important;border-left-color:${V_HEX} !important;box-shadow:-2px 0 14px -2px rgba(${V_RGB},0.42) !important;}`,
    `${WP_TINT} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])[aria-expanded="true"]+div${NO_HOLE}{background:transparent !important;background-color:transparent !important;border-left-width:2px !important;border-left-style:solid !important;border-left-color:rgba(${V_RGB},0.42) !important;box-shadow:none !important;}`,
    `${WP_TINT_L} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])${NO_HOLE}{background:transparent !important;background-color:transparent !important;border-left-color:rgba(${V_RGB},0.62) !important;box-shadow:-2px 0 8px -2px rgba(${V_RGB},0.18) !important;}`,
    `${WP_TINT_L} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"]):hover${NO_HOLE}{background-color:rgba(${V_RGB},0.07) !important;border-left-color:${V_HEX} !important;}`,

    // Moat 3 - Surface 7 (Top Breadcrumb Header): Wide seamless feather replacing 38px hard cutoff strip
    `${WP_TINT} [data-main-content-header="true"]${NO_HOLE}{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.52) * 0.44)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.52) * 0.16)) 52%,transparent 100%),linear-gradient(90deg,transparent 0%,transparent calc(100% - 260px),rgba(${S_RGB},0.22) calc(100% - 140px),rgba(${S_RGB},0.34) 100%) !important;border-bottom:none !important;box-shadow:none !important;transition:background-image ${T_SMOOTH} !important;}`,
    `${WP_TINT_L} [data-main-content-header="true"]${NO_HOLE}{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.62) * 0.48)) 0%,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.62) * 0.18)) 52%,transparent 100%),linear-gradient(90deg,transparent 0%,transparent calc(100% - 260px),rgba(${S_RGB},0.26) calc(100% - 140px),rgba(${S_RGB},0.40) 100%) !important;border-bottom:none !important;box-shadow:none !important;}`,

    // Moat 3 - Finishing Touches: Text selection & scrollbar thumb accent resonance
    `${WP_TINT} ::selection{background-color:rgba(${V_RGB},0.32) !important;color:inherit;}`,
    `${WP_TINT_L} ::selection{background-color:rgba(${V_RGB},0.24) !important;color:inherit;}`,
    `${WP_TINT} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"])${NO_HOLE}{background-color:rgba(${V_RGB},0.28) !important;transition:background-color 180ms ease !important;}`,
    `${WP_TINT} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover)${NO_HOLE}{background-color:rgba(${V_RGB},0.56) !important;}`,
    `${WP_TINT} ::-webkit-scrollbar-thumb{background-color:rgba(${V_RGB},0.28) !important;}`,
    `${WP_TINT} ::-webkit-scrollbar-thumb:hover{background-color:rgba(${V_RGB},0.56) !important;}`,

    // Monochrome Leica silver refinement (zero default blue fallback)
    `${WP_MONO} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{border-color:rgba(212,216,224,0.34) !important;box-shadow:inset 2.5px 0 0 0 ${V_HEX},0 0 12px -6px rgba(212,216,224,0.32) !important;}`,

    // Moat 3 - Micro Ambient Refraction (420ms crystal sheen ONLY on focus/wallpaper switch; strictly 0 animation at rest)
    '@keyframes ag-prism-wp-refract-sweep{0%{opacity:0;transform:translate3d(-32%,0,0);}32%{opacity:0.92;}100%{opacity:0;transform:translate3d(38%,0,0);}}',
    `${WP_REFRACT} .surface-composer-card${NO_HOLE}{box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.32),0 0 0 1px rgba(${V_RGB},0.48),0 0 24px -6px rgba(${V_RGB},0.42) !important;}`,
    `${WP_REFRACT} [data-ag-cs-conv-seat="1"]${NO_HOLE}::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:2;background-image:linear-gradient(112deg,transparent 24%,var(--ag-wp-refract-color,rgba(212,216,224,0.26)) 48%,rgba(255,255,255,0.16) 52%,transparent 76%);animation:ag-prism-wp-refract-sweep 420ms cubic-bezier(0.22,1,0.36,1) 1 forwards;}`,

    // Moat 5: Hold-to-Admire (Alt+Shift+V / double-click blank area -> 220ms fade to silhouette for 100% full-bleed wallpaper)
    `${WP_ADMIRE}${BODY_NO_HOLE} .agy-shell{opacity:0.05 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE}${BODY_NO_HOLE} :is([data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-ag-cs-conv-seat="1"]::before,[data-testid="aux-pane-split"]>div:last-child){transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE}${BODY_NO_HOLE} [data-ag-cs-conv-seat="1"]::before{opacity:0 !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1 !important;filter:none !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1),filter 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-dim,${WP_ADMIRE} #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0 !important;transition:opacity 220ms cubic-bezier(0.22,1,0.36,1) !important;}`,

    // Eco & Reduced-Motion guardrails (disable blur only in performance/motion-off; instant transitions on reduced-motion)
    `${WP_ECO} :is([data-testid="overview-panel-host"],[data-ag-cs-overview-shell="1"],[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[role="menu"],.ag-cs-ctx-menu,[role="dialog"])${NO_HOLE}{${BLUR_NONE}}`,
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
