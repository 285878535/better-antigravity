// Obsidian Prism - Channel 7 L1 Adaptive Surfaces, Spatial Field, Smart Yield & Admire CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const _L = '[data-ag-wp-live]';
  const WP_1 = `html${_L}`;
  const WP_2 = `html${_L.repeat(2)}`;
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
  const WP_L1 = 'html[data-ag-wp-live="light"]';
  const WP_L2 = `${WP_L1}${_L}`;
  const WP_L4 = `${WP_L1}${_L.repeat(3)}`;
  const WP_L5 = `${WP_L1}${_L.repeat(4)}`;
  const WP_L6 = `${WP_L1}${_L.repeat(5)}`;
  const WP_L7 = `${WP_L1}${_L.repeat(6)}`;
  const WP_L8 = `${WP_L1}${_L.repeat(7)}`;
  const TINT = ':is([data-ag-wp-adaptive-tint="1"],[data-ag-wp-tint="1"])';
  const ACH_M = ':is([data-ag-wp-persona="achromatic-silver"],[data-ag-wp-tint="1"][data-ag-wp-persona="mono"],[data-ag-wp-adaptive-tint="1"][data-ag-wp-mono="1"])';
  const ECO = ':is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])';
  const MICA_GATE = '[data-ag-wp-mica="1"]:not([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"],[data-ag-prism-wp-peek="1"],[data-ag-wp-admire="1"])';
  const WP_TINT_1 = `${WP_1}${TINT}`;
  const WP_TINT_2 = `${WP_2}${TINT}`;
  const WP_TINT_5 = `${WP_5}${TINT}`;
  const WP_TINT_6 = `${WP_6}${TINT}`;
  const WP_TINT_7 = `${WP_7}${TINT}`;
  const WP_TINT_8 = `${WP_8}${TINT}`;
  const WP_TINT_D1 = `${WP_D1}${TINT}`;
  const WP_TINT_L1 = `${WP_L1}${TINT}`;
  const WP_TINT_D2 = `${WP_D2}${TINT}`;
  const WP_TINT_L2 = `${WP_L2}${TINT}`;
  const WP_TINT_D4 = `${WP_D4}${TINT}`;
  const WP_TINT_L4 = `${WP_L4}${TINT}`;
  const WP_TINT_D5 = `${WP_D5}${TINT}`;
  const WP_TINT_L5 = `${WP_L5}${TINT}`;
  const WP_TINT_D6 = `${WP_D6}${TINT}`;
  const WP_TINT_L6 = `${WP_L6}${TINT}`;
  const WP_TINT_D8 = `${WP_D8}${TINT}`;
  const WP_TINT_L8 = `${WP_L8}${TINT}`;
  const WP_MICA_D = `${WP_D1}${MICA_GATE}`;
  const WP_MICA_L = `${WP_L1}${MICA_GATE}`;
  const WP_WASHI_1 = `${WP_L1}:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_2 = `${WP_L2}:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_7 = `${WP_L7}:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_VEIL = `${WP_L6}[data-ag-prism-wp-paper-veil="1"]:not([data-ag-wp-admire="1"])`;
  const WP_WASHI_ECO = `${WP_L7}${ECO}`;
  const WP_DARKROOM = `${WP_TINT_D4}[data-ag-wp-persona="darkroom"]`;
  const WP_MONO_6 = `${WP_5}${ACH_M}`;
  const WP_MONO_D2 = `${WP_D2}${ACH_M}`;
  const WP_MONO_D5 = `${WP_D5}${ACH_M}`;
  const WP_MONO_L5 = `${WP_L5}${ACH_M}`;
  const WP_ADMIRE_1 = `${WP_1}[data-ag-wp-admire="1"]`;
  const WP_ECO_COMMON = `${WP_TINT_8}${ECO}`;
  const WP_ECO_D = `${WP_TINT_D6}${ECO}`;
  const WP_ECO_L = `${WP_TINT_L6}${ECO}`;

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
  const C0 = 'var(--ag-prism-cobalt)';
  const C1 = 'var(--ag-prism-iris)';
  const C2 = 'var(--ag-prism-coral)';
  const C3 = 'var(--ag-prism-amber)';
  const P0_RGB = 'var(--ag-wp-prism-0-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const P1_RGB = 'var(--ag-wp-prism-1-rgb,var(--ag-wp-vibrant-rgb,154,161,173))';
  const W_RGB = 'var(--ag-wp-washi-rgb,244,242,248)';
  const W_PILL_RGB = 'var(--ag-wp-washi-rgb,248,247,252)';
  const LIGHT_PROSE = ':is([data-testid="planner-response-text"],[data-testid="progress-update-response-text"],[data-step-index].px-2.py-1,[data-testid="agent-message-bubble"],[data-testid="assistant-message"],[data-step-list]>div.px-2.py-1:not([data-step-index])>[data-markdown-root])';
  const LIGHT_USER_BUBBLE = ':is([data-testid="user-message-bubble"],.agy-user-bubble)';
  const LIGHT_CARDS = ':is([data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="system-message-row"],[data-testid="turn-cards-container"]>div,[data-testid="agent-status-done"])';
  const INLINE_PILL = ':is([data-testid="entity-pill"],.inline-pill,[data-testid="best-of-n-inline"],[data-testid="best-of-n-forks"],[data-testid="live-docked"],.agy-live-dock-slot,[data-testid="autonomous-mode-inline"],[data-testid="resource-link"],.ag-prism-thought-file-pill,a[href^="sidecar://"],button[data-sidecar],[data-testid="sidecar-pill"],[data-testid="plugin-nav-pill"],[data-testid="attached-context-pill"],[data-testid="input-attachment"],[data-testid="user-message-document-chip"])';
  const WASHI_TXT = ':is(p,span,div,li,a,strong,em,blockquote,h1,h2,h3,h4,td,th,button,label)';
  const COMP_ALL = ':is(.surface-composer-card,[data-testid="subagent-tab-composer"] [data-testid="agent-input-box"],[data-testid="subagent-tab-composer"]>div.rounded-xl)';
  const SIDE_SEL = ':is([data-testid="conversation-row-sidebar"][data-selected="true"],.agy-sidebar-row[data-selected="true"],[data-testid="subagent-tab-sidebar"] :is([data-selected="true"],[aria-selected="true"],[aria-current="true"]))';
  const T_SMOOTH = '.35s cubic-bezier(.22,1,.36,1)';
  const BLUR_D = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(108%) !important;';
  const BLUR_L = 'backdrop-filter:blur(var(--ag-wp-glass-blur,14px)) saturate(118%) !important;';
  const BLUR_NONE = 'backdrop-filter:none !important;';
  const BLUR_NONE_MICA = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';

  // 4-zone borderless feathered spatial luminance cloud (dark mode; light uses single watercolor veil)
  const ZONE_CLOUD_D = [
    `linear-gradient(180deg,rgba(${M_RGB},var(--ag-wp-zone-top-a,0)) 0,rgba(${M_RGB},calc(var(--ag-wp-zone-top-a,0)*0.42)) 9%,transparent 19%)`,
    `linear-gradient(90deg,rgba(${M_RGB},var(--ag-wp-zone-left-a,0)) 0,rgba(${M_RGB},calc(var(--ag-wp-zone-left-a,0)*0.48)) 14%,transparent 26%)`,
    `radial-gradient(56% 52% at 50% 48%,rgba(${M_RGB},var(--ag-wp-zone-center-a,0)) 0,rgba(${M_RGB},calc(var(--ag-wp-zone-center-a,0)*0.42)) 58%,transparent)`,
    `linear-gradient(0deg,rgba(${M_RGB},var(--ag-wp-zone-bottom-a,0)) 0,rgba(${M_RGB},calc(var(--ag-wp-zone-bottom-a,0)*0.46)) 12%,transparent 24%)`,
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

    // Moat 2: Dark 4-Zone Spatial Luminance Field & Light Single Tinted-Paper Air-Veil (zero gray wash; video filter split)
    `${WP_D1} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-image:${ZONE_CLOUD_D};transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_L1} #ag-prism-wallpaper-root .ag-prism-wp-dim{background-color:rgba(${W_RGB},var(--ag-wp-light-veil-a,0.38)) !important;background-image:none !important;transition:opacity ${T_SMOOTH},background-color ${T_SMOOTH},background-image ${T_SMOOTH} !important;}`,
    `${WP_WASHI_1} #ag-prism-wallpaper-root :is(img:not(.ag-prism-wp-raw-mirror),canvas:not(.ag-prism-wp-live-scene)){filter:brightness(1.06) contrast(0.98) saturate(1.12) blur(var(--ag-prism-wp-blur,0px)) !important;}`,
    `${WP_1} #ag-prism-wallpaper-root :is(video:not(.ag-prism-wp-raw-mirror),canvas.ag-prism-wp-live-scene){filter:none !important;}`,
    `${WP_1}[data-ag-wp-video-blur="1"]:not([data-ag-wp-admire="1"]) #ag-prism-wallpaper-root :is(video:not(.ag-prism-wp-raw-mirror),canvas.ag-prism-wp-live-scene){filter:blur(var(--ag-prism-wp-blur,0px)) !important;}`,

    // Protection guard: [data-testid="overview-panel-host"] is a full-workspace container, NEVER paint or blur it
    `${WP_1} [data-testid="overview-panel-host"]{background:transparent !important;${BLUR_NONE}border:none !important;box-shadow:none !important;}`,

    // Adaptive 4-color pearlescent prism spectrum & style.css token resonance (shared core + dark/light accents + achromatic titanium silver lock)
    `${WP_TINT_5},${WP_TINT_5}>body{--ag-prism-cobalt:${P0} !important;--ag-prism-iris:${P1} !important;--ag-prism-coral:${P2} !important;--ag-prism-amber:${P3} !important;--_x4:conic-gradient(${C0},${C1} 95deg,${C2} 185deg,${C3} 275deg,${C0}) !important;--_sb:linear-gradient(180deg,${C0},${C1} 58%,${C2}) !important;--_rb:linear-gradient(180deg,${C3},${C2} 28%,${C1} 64%,${C0}) !important;--ag-cs-run-star:${C0} !important;--_na:${C0} !important;}`,
    `${WP_TINT_D5},${WP_TINT_D5}>body{--_ps:#FFFFFFE8,${C0} 24%,${C1} 50%,${C2} 75%,${C3} 92%,transparent !important;--_sg:0 0 9px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.34) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.16),rgba(${P1_RGB},0.06) 55%,transparent) !important;--_rr:conic-gradient(rgba(${P0_RGB},0.30),${C0} 112deg,${C1} 204deg,${C2} 276deg,${C3} 330deg,rgba(${P0_RGB},0.30)) !important;--ag-cs-run-core:rgba(${S_RGB},0.92) !important;--_rs:0 0 6px rgba(${P0_RGB},0.78) !important;--_ro:0 0 8px rgba(${P0_RGB},0.36) !important;--_nd:color-mix(in srgb,${C1} 36%,rgba(236,240,248,0.44)) !important;--_ng:0 0 8px rgba(${P0_RGB},0.68),0 0 3px rgba(255,255,255,0.28) !important;}`,
    `${WP_TINT_L5},${WP_TINT_L5}>body{--_ps:#FFFFFFE8,${C0} 24%,${C1} 50%,${C2} 75%,${C3} 92%,transparent !important;--_sg:0 0 6px rgba(${P0_RGB},0.22),0 0 2px rgba(255,255,255,0.72) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(${P0_RGB},0.10),rgba(${P1_RGB},0.04) 55%,transparent) !important;--_rr:conic-gradient(rgba(30,41,59,0.16),${C0} 110deg,${C1} 202deg,${C2} 278deg,${C3} 330deg,rgba(30,41,59,0.16)) !important;--ag-cs-run-core:rgba(${S_RGB},0.94) !important;--_rs:0 0 5px rgba(${P0_RGB},0.38) !important;--_ro:0 1px 3px rgba(15,23,42,0.10),0 0 6px rgba(${P0_RGB},0.16) !important;--_nd:color-mix(in srgb,${C1} 36%,rgba(255,255,255,0.72)) !important;--_ng:0 0 0 1.5px rgba(30,41,59,0.14),0 0 6px rgba(255,255,255,0.86) !important;}`,
    `${WP_MONO_D5},${WP_MONO_D5}>body{--ag-prism-cobalt:#E4E8F0 !important;--ag-prism-iris:#C8CFD9 !important;--ag-prism-coral:#AEB7C4 !important;--ag-prism-amber:#F2F5FA !important;--_sb:linear-gradient(180deg,#F2F5FA,#CBD3DF 58%,#9AA4B4) !important;--_rb:linear-gradient(180deg,#F5F7FB,#D3DAE6 34%,#AAB4C4 70%,#E4E8F0) !important;--_sg:0 0 8px rgba(228,232,240,0.46) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(220,226,236,0.14),transparent 58%) !important;--_rr:conic-gradient(rgba(220,226,236,0.28),#F2F5FA 112deg,#C8CFD9 204deg,#9AA4B4 276deg,#E4E8F0 330deg,rgba(220,226,236,0.28)) !important;--_nd:rgba(212,216,224,0.46) !important;--_na:#F4F6FB !important;--_ng:0 0 8px rgba(244,246,251,0.58) !important;}`,
    `${WP_MONO_L5},${WP_MONO_L5}>body{--ag-prism-cobalt:#5B6575 !important;--ag-prism-iris:#737E90 !important;--ag-prism-coral:#8B96A8 !important;--ag-prism-amber:#475060 !important;--_sb:linear-gradient(180deg,#475060,#6C7789 58%,#8E99AA) !important;--_rb:linear-gradient(180deg,#5B6575,#7D889A 45%,#475060) !important;--_sg:0 0 6px rgba(71,80,96,0.22) !important;--ag-cs-run-wash:linear-gradient(90deg,rgba(71,80,96,0.09),transparent 58%) !important;--_rr:conic-gradient(rgba(71,80,96,0.22),#475060 110deg,#737E90 202deg,#94A0B2 278deg,#5B6575 330deg,rgba(71,80,96,0.22)) !important;--_nd:rgba(100,116,139,0.42) !important;--_na:#475060 !important;--_ng:0 0 0 1.5px rgba(71,80,96,0.18),0 0 6px rgba(255,255,255,0.86) !important;}`,
    `${WP_TINT_6} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span{background:linear-gradient(135deg,${C0},${C1}) !important;box-shadow:var(--_ng) !important;}`,
    `${WP_MONO_6} nav[data-testid="conversation-navigator"] :is([data-active="true"],[aria-current="true"])>span{background:var(--_na) !important;box-shadow:var(--_ng) !important;}`,

    // Shared adaptive tint transitions across tinted interactive surfaces
    `${WP_TINT_1} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,[data-ag-cs-overview-shell="1"],.surface-composer-card,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[role="dialog"]){transition:background-color ${T_SMOOTH},border-color ${T_SMOOTH},box-shadow ${T_SMOOTH} !important;}`,

    // Moat 3 - Surface 1 (Left & Subagent Sidebar): Active pill + pseudo-element beam override + running rows & 300Hz GPU spinners
    `${WP_TINT_D2} ${SIDE_SEL}{background-color:rgba(${P0_RGB},0.14) !important;background-image:radial-gradient(58% 130% at 0 50%,rgba(${P0_RGB},0.18),transparent 68%) !important;border-color:rgba(${P0_RGB},0.40) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.12),0 0 14px -6px rgba(${P0_RGB},0.44) !important;}`,
    `${WP_TINT_L2} ${SIDE_SEL}{background-color:rgba(255,255,255,0.58) !important;background-image:linear-gradient(90deg,rgba(${P0_RGB},0.08),transparent 62%) !important;border-color:rgba(30,41,59,0.11) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 2px 8px -3px rgba(15,23,42,0.08) !important;}`,
    `${WP_TINT_D2} [data-side-panel-strip] :is([aria-selected="true"],[data-state="active"]){border-bottom-color:${C0} !important;}`,
    `${WP_TINT_L2} [data-side-panel-strip] :is([aria-selected="true"],[data-state="active"]){border-bottom-color:rgba(30,41,59,0.28) !important;}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]:not([data-ag-cs-row-running="1"])::after{background:var(--_sb) !important;box-shadow:var(--_sg) !important;}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-ag-cs-row-running="1"][data-selected="true"]::before{background:var(--_rb) !important;box-shadow:0 0 8px rgba(${P0_RGB},0.56) !important;}`,
    `${WP_TINT_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"]){background-color:rgba(${P0_RGB},0.08) !important;}`,
    `${WP_TINT_D2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:0 0 16px -6px rgba(${P0_RGB},0.46) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_L2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:inset 0 1px 0 rgba(255,255,255,0.84),0 2px 10px -4px rgba(15,23,42,0.10) !important;transition:box-shadow ${T_SMOOTH} !important;}`,
    `${WP_TINT_2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]) svg{color:${C0} !important;}`,
    `${WP_TINT_5} [data-testid="status-loading-spinner"]{background:var(--ag-cs-run-core) !important;box-shadow:var(--_ro) !important;}`,
    `${WP_TINT_5} [data-testid="status-loading-spinner"]::before{background:var(--_rr) !important;}`,
    `${WP_TINT_5} [data-testid="status-loading-spinner"]::after{background:var(--ag-cs-run-core) !important;}`,
    `${WP_TINT_5} [data-testid="status-loading-spinner"] [data-agent-state-dot]{background:var(--ag-cs-run-star) !important;box-shadow:var(--_rs) !important;}`,

    // Moat 3 - Surface 2 (Overview Panel): Dark prism trim; Light cold-porcelain neutral micro-ink bevel + white specular rim (zero colored outline)
    `${WP_TINT_D6} [data-ag-cs-overview-shell="1"]{background:transparent !important;${BLUR_NONE}border-radius:14px !important;border-color:rgba(${P0_RGB},0.26) !important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},0.20),0 16px 40px -14px rgba(0,0,0,0.44) !important;}`,
    `${WP_TINT_L6} [data-ag-cs-overview-shell="1"]{border-color:rgba(30,41,59,0.10) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 10px 26px -12px rgba(15,23,42,0.10) !important;}`,
    `${WP_TINT_D6} [data-ag-cs-overview-shell="1"]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},0.58) !important;background-image:linear-gradient(168deg,rgba(${V_RGB},0.12) 0,transparent 48%) !important;backdrop-filter:blur(22px) saturate(108%) !important;}`,
    `${WP_TINT_L6} [data-ag-cs-overview-shell="1"]::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(${S_RGB},var(--ag-wp-glass-aux-a,0.48)) !important;background-image:linear-gradient(168deg,rgba(255,255,255,0.14) 0,rgba(${V_RGB},0.06) 54%,transparent) !important;backdrop-filter:blur(22px) saturate(118%) !important;}`,

    // Moat 3 - Surface 3 (Composer Input, Subagent Composer Prism Rim, Video Mica Input/Home Panel, Bubbles, Cards, Queued & Ask-Question Cards)
    `${WP_TINT_D4} ${COMP_ALL}{background:rgba(${S_RGB},var(--ag-wp-glass-input-a,0.70)) !important;border-color:rgba(${P0_RGB},0.30) !important;}`,
    `${WP_TINT_L4} ${COMP_ALL}{background-image:none !important;}`,
    `${WP_MICA_D} :is(.surface-composer-card,.ag-cs-home-panel){background-color:rgba(${S_RGB},min(0.88,calc(var(--ag-wp-glass-input-a,0.74) + 0.06))) !important;background-image:var(--ag-wp-mica-input,none) !important;${BLUR_NONE_MICA}border:1px solid ${S_BD} !important;box-shadow:inset 0 1px 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.10)),0 10px 28px -12px rgba(0,0,0,0.38) !important;}`,
    `${WP_MICA_L} :is(.surface-composer-card,.ag-cs-home-panel){background-color:rgba(${W_RGB},min(0.88,calc(var(--ag-wp-glass-input-a,0.55) + 0.08))) !important;background-image:var(--ag-wp-mica-input,none) !important;${BLUR_NONE_MICA}border:1px solid rgba(30,41,59,0.10) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 8px 22px -10px rgba(15,23,42,0.09) !important;}`,
    `${WP_TINT_D4} ${COMP_ALL}:focus-within{border-color:rgba(${P0_RGB},0.64) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.22),0 0 0 1px rgba(${P0_RGB},0.30),0 10px 30px -10px rgba(${P0_RGB},0.34) !important;}`,
    `${WP_TINT_L4} ${COMP_ALL}:focus-within{border-color:rgba(30,41,59,0.18) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.94),0 0 0 1px rgba(30,41,59,0.08),0 10px 24px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_TINT_L6} :is([data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"]){background:${S_PAPER} !important;border-color:rgba(30,41,59,0.09) !important;}`,
    `${WP_TINT_D6} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame){background:rgba(${S_RGB},0.74) !important;${BLUR_D}border-color:rgba(${P0_RGB},0.26) !important;box-shadow:inset 0 1px 0 rgba(${P0_RGB},0.18),0 10px 26px -12px rgba(0,0,0,0.40) !important;}`,
    `${WP_TINT_L6} :is([data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame){background:${S_PAPER} !important;${BLUR_L}border-color:rgba(30,41,59,0.10) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 8px 22px -10px rgba(15,23,42,0.09) !important;}`,
    `${WP_TINT_1}[data-ag-pp-open="1"] :is(.ag-pp-modal,.ag-pp-panel,.ag-pp-shell,.ag-pp-card){border-color:rgba(${P0_RGB},0.30) !important;box-shadow:0 0 0 1px rgba(${P0_RGB},0.16),0 20px 48px -16px rgba(0,0,0,0.52) !important;}`,
    `${WP_TINT_D1} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):is(:hover,[data-selected="true"]){border-color:rgba(${P0_RGB},0.66) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.24),0 0 14px -3px rgba(${P0_RGB},0.48) !important;}`,
    `${WP_TINT_L1} :is(.ag-pp-key,.ag-pp-mini-keycap,.ag-pp-tile):is(:hover,[data-selected="true"]){border-color:rgba(30,41,59,0.16) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.92),0 4px 12px -4px rgba(15,23,42,0.12) !important;}`,

    // Moat 3 - Surface 4 (Context Menu & Slash Menu): Tinted frosted glass + neutral light bevel (preserved in Mica)
    `${WP_TINT_D6} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"]){background:rgba(${S_RGB},0.82) !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.12),0 14px 36px -12px rgba(0,0,0,0.48) !important;}`,
    `${WP_TINT_L6} :is([role="menu"],.ag-cs-ctx-menu,.ag-cs-diff-ctx-menu,[data-testid*="slash"],[class*="slash"][role="listbox"],[class*="slash-menu"]){background:rgba(${S_RGB},0.72) !important;${BLUR_L}border-color:rgba(30,41,59,0.11) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 12px 30px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_TINT_D2} :is([role="menu"] [role="menuitem"]:is(:hover,[data-highlighted]),.ag-cs-ctx-menu .ag-cs-ctx-item:hover,:is([data-testid*="slash"],[class*="slash"]) :is([role="option"]:hover,[aria-selected="true"])){background-color:rgba(${V_RGB},0.20) !important;color:inherit !important;}`,
    `${WP_TINT_L2} :is([role="menu"] [role="menuitem"]:is(:hover,[data-highlighted]),.ag-cs-ctx-menu .ag-cs-ctx-item:hover,:is([data-testid*="slash"],[class*="slash"]) :is([role="option"]:hover,[aria-selected="true"])){background-color:rgba(${V_RGB},0.14) !important;color:inherit !important;}`,

    // Moat 3 - Surface 5 (Native Settings Dialog): Dark/Light dual-polarity frosted glass (preserved in Mica)
    `${WP_TINT_D8} [role="dialog"]{background:rgba(${S_RGB},0.84) !important;${BLUR_D}border-color:rgba(${V_RGB},0.22) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.12),0 22px 54px -16px rgba(0,0,0,0.54) !important;}`,
    `${WP_TINT_L8} [role="dialog"]{background:rgba(${S_RGB},0.72) !important;${BLUR_L}border-color:rgba(30,41,59,0.11) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 18px 46px -16px rgba(15,23,42,0.14) !important;}`,

    // Moat 3 - Surface 7 (Top Breadcrumb Header ::before): Seamless y=30..70 tinted glass feather (no hard step)
    `${WP_TINT_D1} [data-main-content-header="true"]::before{background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.48)*0.56)) 0,transparent) !important;}`,
    `${WP_TINT_L1} [data-main-content-header="true"]::before{background-image:linear-gradient(180deg,rgba(${S_RGB},calc(var(--ag-wp-glass-top-a,0.28)*0.58)) 0,transparent) !important;}`,

    // Moat 3 - Finishing Touches: Text selection & scrollbar thumb accent resonance
    `${WP_TINT_D1} ::selection{background-color:rgba(${V_RGB},0.32) !important;color:inherit;}`,
    `${WP_TINT_L1} ::selection{background-color:rgba(${V_RGB},0.24) !important;color:inherit;}`,
    `${WP_TINT_7} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"]){background-color:rgba(${V_RGB},0.28) !important;transition:background-color 180ms ease !important;}`,
    `${WP_TINT_7} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover){background-color:rgba(${V_RGB},0.56) !important;}`,
    `${WP_TINT_1} ::-webkit-scrollbar-thumb{background-color:rgba(${V_RGB},0.28) !important;}`,
    `${WP_TINT_1} ::-webkit-scrollbar-thumb:hover{background-color:rgba(${V_RGB},0.56) !important;}`,

    // Achromatic titanium silver & persona differentiation (achromatic-silver / mono / darkroom / washi; zero cyan/green, zero residue when off)
    `${WP_MONO_D2} ${SIDE_SEL}{background-color:rgba(220,226,236,0.11) !important;background-image:radial-gradient(58% 130% at 0 50%,rgba(232,237,245,0.14),transparent 68%) !important;border-color:rgba(212,218,228,0.32) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.14),0 0 12px -6px rgba(212,218,228,0.28) !important;}`,
    `${WP_MONO_D2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"]){background-color:rgba(220,226,236,0.07) !important;}`,
    `${WP_MONO_D2} :is([data-ag-cs-row-running="1"],[data-ag-sub-running="1"],[data-ag-sp-running="1"],[data-ag-overview-running="1"]){box-shadow:0 0 14px -6px rgba(220,226,236,0.34) !important;}`,
    `${WP_DARKROOM} .surface-composer-card{border-color:rgba(${P0_RGB},0.26) !important;box-shadow:inset 0 1px 0 rgba(${P1_RGB},0.16),0 10px 28px -12px rgba(0,0,0,0.40) !important;}`,
    `${WP_MONO_D5} :is(.surface-composer-card,[data-testid="subagent-tab-composer"] [data-testid="agent-input-box"],[data-testid="subagent-tab-composer"]>div.rounded-xl,[data-ag-cs-overview-shell="1"]){border-color:rgba(212,218,228,0.24) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.13),0 14px 36px -14px rgba(0,0,0,0.42) !important;}`,
    `${WP_D4}${ACH_M} ${COMP_ALL}:focus-within{border-color:rgba(228,232,240,0.52) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.22),0 0 0 1px rgba(212,218,228,0.22),0 10px 28px -10px rgba(212,218,228,0.22) !important;}`,

    // Wave I B3 Light Tinted Paper Gallery (frameless #1A202C prose, cold-porcelain translucent paper cards with zero scroll-item backdrop-filter)
    `${WP_WASHI_1} .agy-user-bubble-frame{background:transparent !important;border:none !important;box-shadow:none !important;}`,
    `${WP_WASHI_1} ${LIGHT_PROSE}{background:transparent !important;border:none !important;${BLUR_NONE}box-shadow:none !important;text-shadow:none !important;color:#1A202C !important;font-weight:450 !important;}`,
    `${WP_WASHI_1} ${LIGHT_PROSE} :is(p,li,blockquote,td,th){color:#1A202C !important;font-weight:450 !important;text-shadow:none !important;}`,
    `${WP_WASHI_1} ${LIGHT_PROSE} :is(h1,h2,h3,h4,strong){color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI_2} ${LIGHT_USER_BUBBLE}{background:rgba(${W_RGB},0.62) !important;${BLUR_NONE}border-radius:14px !important;border:1px solid rgba(30,41,59,0.09) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 2px 10px -4px rgba(15,23,42,0.07) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI_7} ${LIGHT_CARDS}{background:rgba(${W_RGB},0.62) !important;${BLUR_NONE}border-radius:12px !important;border:1px solid rgba(30,41,59,0.09) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 2px 10px -4px rgba(15,23,42,0.07) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_WASHI_1} :is([data-testid="system-message-row"],[data-testid="agent-status-done"]){padding:6px 12px !important;}`,
    `${WP_WASHI_1} :is(${LIGHT_PROSE},${LIGHT_USER_BUBBLE},${LIGHT_CARDS}) ${WASHI_TXT}{text-shadow:none !important;}`,
    `${WP_WASHI_VEIL} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){background-color:rgba(${W_RGB},0.66) !important;}`,
    `${WP_WASHI_ECO} :is(${LIGHT_USER_BUBBLE},${LIGHT_CARDS}){${BLUR_NONE}background-color:rgba(${W_RGB},0.84) !important;}`,

    // Wave M Fig.1: visionOS thin mica inline/plugin/sidecar pills (dual-tone specular rim + sharp ink; eco fallback + merged diff-chip guard)
    `${WP_1} :is(a[href^="sidecar://"],button[data-sidecar],[data-testid="sidecar-pill"],[data-testid="plugin-nav-pill"]){text-decoration:none !important;border-radius:999px !important;}`,
    `${WP_WASHI_7} ${INLINE_PILL}{background:rgba(${W_PILL_RGB},0.76) !important;backdrop-filter:blur(10px) saturate(125%) !important;border:1px solid rgba(30,41,59,0.11) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.88),0 1px 3px rgba(15,23,42,0.06) !important;color:#161D2B !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI_7} ${INLINE_PILL} :is(span,svg,a,code){color:#161D2B !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_WASHI_7} ${INLINE_PILL}:hover{background:rgba(255,255,255,0.88) !important;border-color:rgba(30,41,59,0.18) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.94),0 2px 8px -3px rgba(15,23,42,0.10) !important;color:#0F172A !important;}`,
    `${WP_WASHI_ECO} ${INLINE_PILL}{${BLUR_NONE}background:rgba(${W_PILL_RGB},0.90) !important;border-color:rgba(30,41,59,0.14) !important;}`,
    `${WP_D8}:not([data-ag-wp-admire="1"]) ${INLINE_PILL}{background:rgba(${S_RGB},0.68) !important;backdrop-filter:blur(10px) saturate(118%) !important;border:1px solid rgba(255,255,255,0.16) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.14),0 2px 8px -3px rgba(0,0,0,0.34) !important;color:#EEF3FA !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_D8}:not([data-ag-wp-admire="1"]) ${INLINE_PILL} :is(span,svg,a,code){color:#EEF3FA !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_D8}:not([data-ag-wp-admire="1"]) ${INLINE_PILL}:hover{background:rgba(${S_RGB},0.82) !important;border-color:rgba(${P0_RGB},0.56) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.22),0 0 12px -4px rgba(${P0_RGB},0.42) !important;color:#FFFFFF !important;}`,
    `${WP_D8}${ECO} ${INLINE_PILL}{${BLUR_NONE}background:rgba(${S_RGB},0.88) !important;}`,
    `${WP_8} [data-ag-diff-chip-file="1"] :is([data-testid="entity-pill"],.inline-pill){background:transparent !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;}`,

    // Moat 5: Hold-to-Admire (Alt+Shift+V / double-click blank area -> 220ms fade to silhouette for 100% full-bleed wallpaper)
    `${WP_ADMIRE_1} .agy-shell{opacity:0.05 !important;transition:opacity 220ms cubic-bezier(.22,1,.36,1) !important;}`,
    `${WP_ADMIRE_1} :is([data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-testid="aux-pane-split"]>div:last-child){transition:opacity 220ms cubic-bezier(.22,1,.36,1) !important;}`,
    `${WP_ADMIRE_1} [data-ag-cs-conv-seat="1"]::before,${WP_ADMIRE_1} [data-main-content-header="true"]::before,${WP_ADMIRE_1} :is(.ag-cs-conv-aura-host,.ag-cs-conv-glow){opacity:0 !important;}`,
    `${WP_ADMIRE_1} #ag-prism-wallpaper-root :is(.ag-prism-wp-media,.ag-prism-wp-webgl){opacity:1 !important;filter:none !important;transition:opacity 220ms cubic-bezier(.22,1,.36,1),filter 220ms cubic-bezier(.22,1,.36,1) !important;}`,
    `${WP_ADMIRE_1} #ag-prism-wallpaper-root :is(.ag-prism-wp-dim,.ag-prism-wp-grain){opacity:0 !important;transition:opacity 220ms cubic-bezier(.22,1,.36,1) !important;}`,

    // Eco & Reduced-Motion guardrails (disable blur on overview ::before, composer & popovers only in performance/motion-off; raise alpha for contrast)
    `${WP_ECO_COMMON} :is(.surface-composer-card,[data-testid="queued-messages-card"],[data-testid="side-question-panel"],[data-testid="side-question-card"],[role="menu"],.ag-cs-ctx-menu,[role="dialog"]){${BLUR_NONE}}`,
    `${WP_ECO_D} [data-ag-cs-overview-shell="1"]::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.84) !important;}`,
    `${WP_ECO_L} [data-ag-cs-overview-shell="1"]::before{${BLUR_NONE}background-color:rgba(${S_RGB},0.88) !important;}`,
    '@media (prefers-reduced-motion: reduce){html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root :is(.ag-prism-wp-media,.ag-prism-wp-dim),html[data-ag-wp-admire="1"] .agy-shell{transition:none !important;animation:none !important;}}',
  ];

  const exported = {
    SURFACE_HTML_ATTRS,
    SURFACE_CSS_RULES,
  };

  G.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssSurfaces = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
