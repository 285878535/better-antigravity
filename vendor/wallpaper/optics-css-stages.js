// Obsidian Prism - Channel 7 v5 Unified Smoked-Glass Floating Stage & Living-Stage CSS Rules (Part 2)
// Strictly 100% pure ASCII, 0 pseudo-has, 0 stepped keyframes, 0 oklch color-mix, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WP_ON = 'html[data-ag-prism-wallpaper="on"]';
  const _L = '[data-ag-wp-live]';
  const WP_1 = `html${_L}`;
  const WP_2 = `html${_L.repeat(2)}`;
  const WP_3 = `html${_L.repeat(3)}`;
  const WP_4 = `html${_L.repeat(4)}`;
  const WP_6 = `html${_L.repeat(6)}`;
  const WP_7 = `html${_L.repeat(7)}`;
  const WP_9 = `html${_L.repeat(9)}`;
  const WP_D1 = 'html[data-ag-wp-live="dark"]';
  const WP_D2 = `${WP_D1}${_L}`;
  const WP_D3 = `${WP_D1}${_L.repeat(2)}`;
  const WP_D4 = `${WP_D1}${_L.repeat(3)}`;
  const WP_D6 = `${WP_D1}${_L.repeat(5)}`;
  const WP_D7 = `${WP_D1}${_L.repeat(6)}`;
  const WP_L1 = 'html[data-ag-wp-live="light"]';
  const WP_L2 = `${WP_L1}${_L}`;
  const WP_L3 = `${WP_L1}${_L.repeat(2)}`;
  const WP_L4 = `${WP_L1}${_L.repeat(3)}`;
  const WP_L6 = `${WP_L1}${_L.repeat(5)}`;
  const WP_L7 = `${WP_L1}${_L.repeat(6)}`;
  const WP_HOME_D = `${WP_D1}[data-ag-prism-wp-scene="home"]`;
  const WP_HOME_L = `${WP_L1}[data-ag-prism-wp-scene="home"]`;
  const WP_CONV = `${WP_4}[data-ag-prism-wp-scene="conv"]`;
  const WP_CONV_D1 = `${WP_D1}[data-ag-prism-wp-scene="conv"]`;
  const WP_CLEAR_CONV_D = `${WP_D1}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="clear"]`;
  const WP_CLEAR_CONV_L = `${WP_L1}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="clear"]`;
  const WP_CLEAR_IMM = `${WP_6}[data-ag-wp-surface="clear"][data-ag-wp-mood="immersive"]`;
  const WP_BLEED_CLEAR = `${WP_4}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="clear"]:not([data-ag-wp-split-panes="1"],[data-ag-wp-overview="1"],[data-ag-wp-admire="1"],[data-ag-prism-wp-peek="1"])`;
  const WP_SMOKED_D = `${WP_D6}[data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_L = `${WP_L6}[data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV = `${WP_2}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV_D = `${WP_D2}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV_L = `${WP_L2}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_MELT_D = `${WP_D2}[data-ag-prism-wp-stage="melt"][data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_ISLAND_WIDE = `${WP_1}[data-ag-prism-wp-stage="island"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="0"]`;
  const WP_ISLAND_NARROW = `${WP_1}[data-ag-prism-wp-stage="island"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="1"]`;
  const WP_APERTURE_SMOKED_RIGHT = `${WP_1}[data-ag-prism-wp-stage="aperture"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="0"][data-ag-prism-wp-ap-right="1"][data-ag-wp-surface="smoked"]`;
  const WP_PAPER_SMOKED_L = `${WP_L2}[data-ag-prism-wp-scene="conv"][data-ag-prism-wp-paper-veil="1"][data-ag-wp-surface="smoked"]`;
  const WP_BRAND_1 = `${WP_1}[data-ag-prism-wp-brand="1"]`;
  const WP_BRAND_2 = `${WP_2}[data-ag-prism-wp-brand="1"]`;
  const WP_BRAND_6 = `${WP_6}[data-ag-prism-wp-brand="1"]`;
  const WP_BRAND_7 = `${WP_7}[data-ag-prism-wp-brand="1"]`;
  const WP_FOCUS_SMOKED_D = `${WP_D2}[data-ag-prism-wp-scene="conv"][data-ag-prism-wp-focus="1"][data-ag-wp-surface="smoked"]`;
  const MICA_GATE = '[data-ag-wp-mica="1"]:not([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"],[data-ag-prism-wp-peek="1"],[data-ag-wp-admire="1"])';
  const WP_MICA_ALL = `${WP_3}${MICA_GATE}`;
  const WP_MICA_D2 = `${WP_D2}${MICA_GATE}`;
  const WP_MICA_L2 = `${WP_L2}${MICA_GATE}`;
  const WP_MICA_D3 = `${WP_D3}${MICA_GATE}`;
  const WP_MICA_L3 = `${WP_L3}${MICA_GATE}`;
  const ECO_GATE = ':is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])';
  const WP_ECO = `${WP_7}${ECO_GATE}`;
  const WP_ECO_D6 = `${WP_D6}${ECO_GATE}`;
  const WP_ECO_L6 = `${WP_L6}${ECO_GATE}`;
  const WP_ECO_SMOKED_D = `${WP_D3}[data-ag-wp-surface="smoked"]${ECO_GATE}`;
  const WP_ECO_SMOKED_L = `${WP_L3}[data-ag-wp-surface="smoked"]${ECO_GATE}`;

  const RGB_D = 'var(--ag-wp-glass-rgb,22,26,36)';
  const RGB_L = 'var(--ag-wp-glass-rgb,244,242,248)';
  const RIM_D = 'var(--ag-wp-glass-rim,rgba(255,255,255,0.09))';
  const RIM_L = 'var(--ag-wp-glass-rim,rgba(255,255,255,0.52))';
  const BD_D = 'var(--ag-wp-glass-border,rgba(255,255,255,0.08))';
  const BD_L = 'var(--ag-wp-glass-border,rgba(18,22,30,0.09))';
  const SEAT = '[data-ag-cs-conv-seat="1"]';
  const SB1 = '[data-testid="sidebar-split"]>div:first-child';
  const AUX = '[data-testid="aux-pane-split"]>div:last-child';
  const HDR = '[data-main-content-header="true"]';
  const PLQ = '#ag-prism-wp-plaque';
  const WPR = '#ag-prism-wallpaper-root';
  const TLP = '[data-split-panes] [data-tiling-pane]';
  const TI = 'transparent !important';
  const BLUR_D = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,108%))';
  const BLUR_L = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,118%))';
  const BLUR_TOP_D = 'blur(12px) saturate(var(--ag-wp-glass-sat,108%))';
  const BLUR_TOP_L = 'blur(12px) saturate(var(--ag-wp-glass-sat,118%))';
  const BF_D = `backdrop-filter:${BLUR_D} !important;`;
  const BF_L = `backdrop-filter:${BLUR_L} !important;`;
  const BF_TOP_D = `backdrop-filter:${BLUR_TOP_D} !important;`;
  const BF_TOP_L = `backdrop-filter:${BLUR_TOP_L} !important;`;
  const BF_LIGHT_SIDE_D = 'backdrop-filter:blur(6px) saturate(108%) !important;';
  const BF_LIGHT_SIDE_L = 'backdrop-filter:blur(18px) saturate(118%) !important;';
  const BF_NONE = 'backdrop-filter:none !important;';
  const BF_NONE_MICA = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';
  const SH_D = '0 14px 36px -14px rgba(0,0,0,0.40)';
  const SH_L = '0 10px 28px -12px rgba(15,23,42,0.14)';
  const BRAND_RGB = 'var(--ag-prism-wp-brand-rgb,var(--ag-prism-wp-rim-rgb,91,137,214))';
  const TOP_ROW_SEL = (p) => `${p} :is(:is(.agy-shell,.agy-inset-shell)>div.shrink-0.flex.bg-sidebar,.agy-shell>div:not([data-testid="sidebar-split"])>div.shrink-0.flex.bg-sidebar,.agy-shell [data-testid="title-menu-bar"])`;
  const TB_BTNS = ':is(button[data-testid="toggle-overview-panel"],button[data-testid="toggle-aux-sidebar"],button[data-testid="titlebar-more-actions"])';
  const TB_ACTIVE = ':is(:hover,:focus-visible,.bg-secondary,[aria-expanded="true"],[aria-pressed="true"],[data-state="open"],[data-popup-open])';
  const BC_TEXT = ':is([data-testid="breadcrumb-segment"],[data-testid="breadcrumb-segment"] .truncate,[data-testid="breadcrumb-segment"]~span,[data-testid="breadcrumb-segment"]+svg)';
  const TOP_GRAD_D = `linear-gradient(180deg,rgba(${RGB_D},calc(var(--ag-wp-glass-top-a,0.48)*0.78)) 0,rgba(${RGB_D},calc(var(--ag-wp-glass-top-a,0.48)*0.56)))`;
  const TOP_GRAD_L = `linear-gradient(180deg,rgba(${RGB_L},calc(var(--ag-wp-glass-top-a,0.28)*0.84)) 0,rgba(${RGB_L},calc(var(--ag-wp-glass-top-a,0.28)*0.58)))`;
  const TOP_FEATHER_D = 'linear-gradient(90deg,transparent calc(100% - 260px),rgba(var(--ag-wp-titlebar-overlay-rgb,18,22,30),0.72) calc(100% - 145px),var(--ag-wp-titlebar-overlay-bg,#09090b) calc(100% - 137px))';
  const TOP_FEATHER_L = 'linear-gradient(90deg,transparent calc(100% - 260px),rgba(var(--ag-wp-titlebar-overlay-rgb,242,245,250),0.72) calc(100% - 145px),var(--ag-wp-titlebar-overlay-bg,#f4f7fb) calc(100% - 137px))';

  const STAGE_CSS_RULES = [
    // Top 30px Title Menu Bar: continuous y=0..30..70 glass step + right-end 120px air-feather (@host-compat)
    `${TOP_ROW_SEL(WP_D7)}{background:${TI};background-image:${TOP_FEATHER_D},${TOP_GRAD_D} !important;${BF_TOP_D}border-bottom:none !important;box-shadow:none !important;}`,
    `${TOP_ROW_SEL(WP_L7)}{background:${TI};background-image:${TOP_FEATHER_L},${TOP_GRAD_L} !important;${BF_TOP_L}border-bottom:none !important;box-shadow:none !important;}`,
    `${WP_9} .agy-shell div.shrink-0.flex.bg-sidebar [data-testid="title-menu-bar"]{background:${TI};${BF_NONE}border-bottom:none !important;box-shadow:none !important;}`,

    // Header Breadcrumb Bar (y=30..70): z-index:40 clickable + feathered frosted glass ONLY on header ::before (0 mask-image on autoscroll-viewport)
    `${WP_1} ${HDR}{position:relative !important;z-index:40 !important;isolation:isolate !important;overflow:visible !important;background:${TI};border-bottom:none !important;box-shadow:none !important;}`,
    `${WP_1} ${HDR}::before{content:"";position:absolute;inset:0 0 -14px 0;z-index:-1;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,#000 58%,transparent 100%);mask-image:linear-gradient(to bottom,#000 58%,transparent 100%);transition:opacity .32s ease;}`,
    `${WP_D2} ${HDR}::before{background:${TI};background-image:linear-gradient(180deg,rgba(${RGB_D},calc(var(--ag-wp-glass-top-a,0.48)*0.56)) 0,transparent) !important;${BF_TOP_D}}`,
    `${WP_L2} ${HDR}::before{background:${TI};background-image:linear-gradient(180deg,rgba(${RGB_L},calc(var(--ag-wp-glass-top-a,0.28)*0.58)) 0,transparent) !important;${BF_TOP_L}}`,
    // Single-pane clear seamless glass pass-through under header (strictly gated off for smoked cards & [data-split-panes])
    `${WP_BLEED_CLEAR} [data-main-content-body]{margin-top:-40px !important;padding-top:0 !important;}`,
    `${WP_BLEED_CLEAR} [data-testid="overview-panel-host-gutter"]{top:calc(40px + 0.75rem) !important;}`,
    `${WP_BLEED_CLEAR} [data-main-content-body] :is([data-testid="overlay-scrollbar"],nav[data-testid="conversation-navigator"],[data-ag-cs-code-sticky="1"]){top:40px !important;}`,
    `${WP_D1} ${HDR} ${BC_TEXT}{color:rgba(246,247,251,0.96) !important;text-shadow:0 1px 4px rgba(0,0,0,0.72) !important;}`,
    `${WP_L1} ${HDR} ${BC_TEXT}{color:rgba(18,22,30,0.94) !important;text-shadow:none !important;}`,
    `${WP_D1} ${HDR} [data-testid="breadcrumb-segment"]:hover{background:rgba(255,255,255,0.10) !important;}`,
    `${WP_L1} ${HDR} [data-testid="breadcrumb-segment"]:hover{background:rgba(18,22,30,0.08) !important;}`,
    `${WP_1} ${TB_BTNS}{background:${TI};border:none !important;box-shadow:none !important;border-radius:8px !important;transition:background .14s,color .14s !important;}`,
    `${WP_D1} ${TB_BTNS}{color:rgba(246,247,251,0.92) !important;}`,
    `${WP_L1} ${TB_BTNS}{color:rgba(18,22,30,0.88) !important;}`,
    `${WP_D1} ${TB_BTNS}${TB_ACTIVE}{background:rgba(255,255,255,0.12) !important;border:none !important;border-radius:8px !important;box-shadow:none !important;}`,
    `${WP_L1} ${TB_BTNS}${TB_ACTIVE}{background:rgba(18,22,30,0.09) !important;border:none !important;border-radius:8px !important;box-shadow:none !important;}`,

    // Left Sidebar: A3 seamless full-height flush (zero bottom gap, zero border/box-shadow bright seam)
    `${WP_D7} ${SB1}{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background:rgba(${RGB_D},var(--ag-wp-glass-side-a,0.54)) !important;${BF_LIGHT_SIDE_D}border:none !important;box-shadow:none !important;transition:background .32s !important;}`,
    `${WP_L7} ${SB1}{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background:rgba(${RGB_L},var(--ag-wp-glass-side-a,0.44)) !important;${BF_LIGHT_SIDE_L}border:none !important;border-right:1px solid var(--ag-wp-glass-border,rgba(18,22,30,0.08)) !important;box-shadow:inset -1px 0 0 rgba(255,255,255,0.28) !important;transition:background .32s !important;}`,
    `${WP_7}[data-ag-cs-sidebar-collapsed="1"] ${SB1}{margin:0 !important;height:100% !important;border-radius:0 !important;border:none !important;box-shadow:none !important;}`,
    `${WP_CLEAR_IMM} ${SB1}{${BF_NONE}}`,
    `${WP_SMOKED_D} ${SB1}{${BF_D}}`,
    `${WP_SMOKED_L} ${SB1}{${BF_L}}`,
    `${WP_2} ${SB1} :is(aside,.bg-sidebar,[data-testid="pinned-section-header"],[data-testid="section-header"]):not([data-testid="title-menu-bar"]){background:${TI};${BF_NONE}}`,
    `${WP_D4} ${SB1} [data-testid="conversation-list-sidebar"] div.bg-sidebar{background:linear-gradient(180deg,rgba(${RGB_D},0.88) 78%,transparent) !important;border-radius:6px;}`,
    `${WP_L4} ${SB1} [data-testid="conversation-list-sidebar"] div.bg-sidebar{background:linear-gradient(180deg,rgba(${RGB_L},0.90) 78%,transparent) !important;border-radius:6px;}`,
    `${WP_1} :is([data-testid="sidebar-split"],[data-testid="aux-pane-split"])>div:nth-child(2):not([data-sash-handle]){background:${TI};opacity:0 !important;}`,
    // Eliminate host ::after inset hairline seams + gate bottom conv-aura behind data-ag-wp-bottom-aura="0" (0 residue when off)
    `${WP_2} :is([data-main-content-body],[data-side-panel-body])::after{box-shadow:none !important;border:none !important;background:${TI};background-image:none !important;content:none !important;}`,
    `${WP_2}[data-ag-wp-bottom-aura="0"] :is(.ag-cs-conv-aura-host,.ag-cs-conv-glow){display:none !important;visibility:hidden !important;opacity:0 !important;}`,
    `${WP_2} .ag-cs-brand-glow{display:none !important;visibility:hidden !important;opacity:0 !important;}`,
    `${WP_SMOKED_CONV} ${SEAT}>.ag-cs-conv-aura-host{clip-path:inset(0 8px 8px 6px round 0 0 14px 14px) !important;}`,

    // Home Theater Mode (0px-blur full-bleed showcase + lightweight y=0..70 top transition)
    `${WP_1}[data-ag-prism-wp-scene="home"] ${WPR} .ag-prism-wp-media{filter:none !important;}`,
    `${WP_HOME_D} [data-testid="aux-pane-split"]>div:first-child{background:linear-gradient(180deg,rgba(${RGB_D},0.22) 0,rgba(${RGB_D},0.12) 40px,rgba(${RGB_D},0.04) 70px,transparent 96px) !important;}`,
    `${WP_HOME_L} [data-testid="aux-pane-split"]>div:first-child{background:linear-gradient(180deg,rgba(${RGB_L},0.18) 0,rgba(${RGB_L},0.09) 40px,rgba(${RGB_L},0.03) 70px,transparent 96px) !important;}`,

    // Center Conversation Stage: Default CLEAR Full-Bleed Canvas (0px blur, 0 border, borderless feathered cloud + cinema subtitle text-shadow)
    `:where(html[data-ag-wp-live][data-ag-prism-wp-scene="conv"] ${SEAT}>*){position:relative;z-index:1;}`,
    `${WP_2}[data-ag-prism-wp-scene="conv"] [data-testid="aux-pane-split"]>div:first-child{background:${TI};}`,
    `${WP_CONV} ${SEAT}{position:relative !important;isolation:auto !important;box-sizing:border-box !important;padding:0 !important;background:${TI};overflow:hidden !important;}`,
    `${WP_1}[data-ag-prism-wp-scene="conv"] ${SEAT}::before{content:"";position:absolute;inset:0;border-radius:0;border:none;box-shadow:none;pointer-events:none;z-index:0;transition:opacity .42s cubic-bezier(.16,1,.3,1),left .24s,width .24s,right .24s,background-color .32s,border-color .28s;}`,
    `${WP_CONV_D1} ${SEAT}::before{background:transparent;background-image:var(--ag-prism-wp-melt-bg,radial-gradient(66% 58% at 48% 46%,rgba(${RGB_D},var(--ag-wp-glass-read-a,0.36)) 0%,rgba(${RGB_D},0.14) 56%,transparent 100%)),var(--ag-prism-wp-local-cloud,none);${BF_NONE}}`,
    `${WP_CLEAR_CONV_L} ${SEAT}::before{background:${TI};background-image:none !important;${BF_NONE}}`,
    `${WP_CLEAR_CONV_D} ${SEAT} [data-testid="conversation-view"]{text-shadow:0 1px 3px rgba(0,0,0,0.62),0 0 10px rgba(0,0,0,0.28) !important;}`,
    `${WP_CLEAR_CONV_L} ${SEAT} [data-testid="conversation-view"]{text-shadow:none !important;}`,
    `${WP_CLEAR_CONV_D} ${SEAT} [data-testid="conversation-view"] :is(pre,pre *,code,.surface-composer-card,.surface-composer-card p,.surface-composer-card span,.surface-composer-card button,.surface-composer-card [data-lexical-editor="true"],p[data-lexical-placeholder="true"][data-ag-cs-placeholder],[data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="running-items-panel"]){text-shadow:none !important;}`,
    `${WP_1}[data-ag-prism-wp-scene="conv"] [data-testid="agent-input-box"]{background:${TI};}`,

    // SMOKED Unified Floating Glass Stage (focus directorMood or island stage: rounded 14px glass + blur 14..18px)
    `${WP_SMOKED_CONV} ${SEAT}{padding:6px 8px 8px 6px !important;}`,
    `${WP_SMOKED_CONV_D} ${SEAT}::before{inset:6px 8px 8px 6px;border-radius:14px;background:rgba(${RGB_D},var(--ag-wp-glass-read-a,0.74));background-image:var(--ag-prism-wp-local-cloud,none);${BF_D}border:1px solid ${BD_D};box-shadow:inset 0 1px 0 ${RIM_D},${SH_D};}`,
    `${WP_SMOKED_CONV_L} ${SEAT}::before{inset:6px 8px 8px 6px;border-radius:14px;background:rgba(${RGB_L},0.34);${BF_L}border:1px solid ${BD_L};box-shadow:inset 0 1px 0 ${RIM_L},${SH_L};}`,

    // Smoked Stage Variants: MELT sheen (focus+melt), ISLAND wide/narrow, APERTURE (focus+aperture)
    `${WP_SMOKED_MELT_D} ${SEAT}::before{inset:6px 8px 8px 6px;border-radius:14px;background-image:linear-gradient(128deg,${RIM_D} 0,transparent 26%,transparent 76%,rgba(${RGB_D},0.12) 100%),var(--ag-prism-wp-local-cloud,none);}`,
    `${WP_ISLAND_WIDE} ${SEAT}{padding:10px 0 12px 0 !important;}`,
    `${WP_ISLAND_WIDE} ${SEAT}::before{inset:auto;left:calc(var(--ag-prism-wp-col-left,96px) - 24px);top:10px;bottom:12px;width:calc(var(--ag-prism-wp-col-width,768px) + 48px);max-width:calc(100% - 24px);border-radius:16px;box-shadow:inset 0 1px 0 ${RIM_D},var(--ag-prism-wp-island-shadow,0 18px 42px -16px rgba(0,0,0,0.46));}`,
    `${WP_ISLAND_NARROW} ${SEAT}{padding:6px 8px 8px 6px !important;}`,
    `${WP_ISLAND_NARROW} ${SEAT}::before{inset:6px 8px 8px 6px;border-radius:14px;}`,
    `${WP_APERTURE_SMOKED_RIGHT} ${SEAT}{padding:6px 0 8px 6px !important;}`,
    `${WP_APERTURE_SMOKED_RIGHT} ${SEAT}::before{inset:auto;left:6px;top:6px;bottom:8px;width:calc(var(--ag-prism-wp-ap-l,72%) - 18px);max-width:calc(100% - 14px);border-radius:14px;}`,
    `${WP_APERTURE_SMOKED_RIGHT} ${SEAT}::after{content:"";position:absolute;left:var(--ag-prism-wp-ap-l,72%);top:var(--ag-prism-wp-ap-t,18px);width:var(--ag-prism-wp-ap-w,320px);height:var(--ag-prism-wp-ap-h,420px);border-radius:14px;background:linear-gradient(155deg,${RIM_D} 0,transparent 28%,transparent 78%,rgba(var(--ag-prism-wp-rim-rgb,91,137,214),0.08) 100%);border:1px solid ${BD_D};box-shadow:inset 0 1px 0 ${RIM_D};pointer-events:none;z-index:0;transition:opacity .42s cubic-bezier(.16,1,.3,1),top .24s,height .24s;}`,

    // Right Auxiliary Workbench, Subagent Detail & Split Tiling Panes: single-layer outer glass + luminous left hairline, transparent inner, tiered reading comfort (+0.12) (@host-compat)
    `${WP_D4} ${AUX}{margin:0 !important;height:100% !important;border-radius:0 !important;}`,
    `${WP_L4} ${AUX}{margin:0 !important;height:100% !important;border-radius:0 !important;}`,
    `${WP_D4} :is(${AUX},${TLP}){background:rgba(${RGB_D},var(--ag-wp-glass-aux-a,0.54)) !important;${BF_LIGHT_SIDE_D}border-color:${BD_D} !important;}`,
    `${WP_L4} :is(${AUX},${TLP}){background:rgba(${RGB_L},var(--ag-wp-glass-aux-a,0.44)) !important;${BF_LIGHT_SIDE_L}border-color:${BD_L} !important;}`,
    `${WP_2} ${AUX}{border-left:1px solid var(--ag-wp-glass-border,rgba(128,136,152,0.12)) !important;border-top:0 !important;border-right:0 !important;border-bottom:0 !important;overflow:hidden !important;box-shadow:inset 1px 0 0 ${RIM_D} !important;transition:background .32s !important;}`,
    `${WP_L2} ${AUX}{box-shadow:inset 1px 0 0 rgba(255,255,255,0.42) !important;}`,
    `${WP_CLEAR_IMM} ${AUX}{${BF_NONE}}`,
    `${WP_6}[data-ag-wp-surface="smoked"] ${AUX}{${BF_D}}`,
    `${WP_2} ${AUX} :is([data-side-panel-strip],[data-side-panel-focus-scope="true"],[data-testid="subagent-tab-content"],[data-testid="subagent-tab-sidebar"],[data-testid="subagent-tab-composer"],aside,.bg-sidebar,:is(.bg-background,.bg-card):not(.surface-composer-card),[class*="shell-canvas"],div.flex-grow.basis-0.overflow-hidden:not([data-has-browser-hole="true"])){background:${TI};${BF_NONE}}`,
    `${WP_D4} [data-side-panel-body]{background:${TI};${BF_NONE}}`,
    `${WP_L4} [data-side-panel-body]{background:${TI};${BF_NONE}}`,
    `${WP_D3} [data-side-panel-maximized] [data-side-panel-body]{background:rgba(${RGB_D},var(--ag-wp-glass-aux-a,0.56)) !important;${BF_D}}`,
    `${WP_L3} [data-side-panel-maximized] [data-side-panel-body]{background:rgba(${RGB_L},var(--ag-wp-glass-aux-a,0.48)) !important;${BF_L}}`,
    `${WP_2} [data-testid="subagent-tab-conversation"] div.pointer-events-none[class*="bottom-0"]{background:${TI};}`,
    `${WP_1} [data-side-panel-strip]{border-bottom:1px solid var(--ag-wp-glass-border,rgba(128,136,152,0.14)) !important;}`,
    `${WP_1} [data-testid="subagent-tab-sidebar"]{border-right:1px solid var(--ag-wp-glass-border,rgba(128,136,152,0.14)) !important;}`,
    `${WP_D4} ${AUX} :is([data-testid="subagent-tab-conversation"],[data-testid="terminal-panel"],.xterm-viewport){background:rgba(${RGB_D},0.22) !important;${BF_NONE}}`,
    `${WP_L4} ${AUX} :is([data-testid="subagent-tab-conversation"],[data-testid="terminal-panel"],.xterm-viewport){background:rgba(${RGB_L},0.20) !important;${BF_NONE}}`,
    `${WP_D4} ${AUX} :is(.xterm,.xterm-viewport,[data-testid="terminal-panel"],[class*="bg-black"]){background:rgba(10,12,18,0.62) !important;${BF_NONE}}`,
    `${WP_L4} ${AUX} :is(.xterm,.xterm-viewport,[data-testid="terminal-panel"],[class*="bg-black"]){background:rgba(${RGB_L},0.58) !important;${BF_NONE}}`,
    `${WP_2} ${TLP}::after,${WP_2} ${TLP} :is(.bg-background:not(.surface-composer-card),[class*="shell-canvas"]){background:${TI};${BF_NONE}}`,

    // Cross-Theme Paper Veil (Light host over dark artwork in smoked stage: airy 0.36 tinted paper veil)
    `${WP_PAPER_SMOKED_L} ${SEAT}::before{background-color:rgba(${RGB_L},0.36) !important;box-shadow:inset 0 1px 0 rgba(255,255,255,0.52),0 14px 34px -14px rgba(15,23,42,0.14) !important;}`,

    // Wave K1 Video Mica Mode: disable live DOM backdrop-filter on 5 persistent shells (preserves Chromium DC video overlay & floating popovers blur)
    `${WP_MICA_ALL} :is(:is(.agy-shell,.agy-inset-shell)>div.shrink-0.flex.bg-sidebar,.agy-shell>div:not([data-testid="sidebar-split"])>div.shrink-0.flex.bg-sidebar,.agy-shell [data-testid="title-menu-bar"],${SB1},${AUX},.surface-composer-card,.ag-cs-home-panel){${BF_NONE_MICA}}`,
    `${WP_MICA_ALL} ${SEAT}::before{${BF_NONE_MICA}}`,
    `${WP_MICA_ALL} ${HDR}::before{${BF_NONE_MICA}}`,
    `${TOP_ROW_SEL(WP_MICA_D3)}{background:rgba(${RGB_D},calc(var(--ag-wp-glass-top-a,0.48)*0.68)) !important;background-image:${TOP_FEATHER_D},var(--ag-wp-mica-top,none) !important;${BF_NONE}}`,
    `${TOP_ROW_SEL(WP_MICA_L3)}{background:rgba(${RGB_L},calc(var(--ag-wp-glass-top-a,0.28)*0.72)) !important;background-image:${TOP_FEATHER_L},var(--ag-wp-mica-top,none) !important;${BF_NONE}}`,
    `${WP_MICA_D3} ${SB1}{background:rgba(${RGB_D},min(0.84,calc(var(--ag-wp-glass-side-a,0.54)+0.08))) !important;background-image:var(--ag-wp-mica-side,none) !important;${BF_NONE}}`,
    `${WP_MICA_L3} ${SB1}{background:rgba(${RGB_L},min(0.86,calc(var(--ag-wp-glass-side-a,0.44)+0.08))) !important;background-image:var(--ag-wp-mica-side,none) !important;${BF_NONE}}`,
    `${WP_MICA_D2} ${AUX}{background:rgba(${RGB_D},min(0.84,calc(var(--ag-wp-glass-aux-a,0.56)+0.08))) !important;background-image:var(--ag-wp-mica-aux,none) !important;${BF_NONE}}`,
    `${WP_MICA_L2} ${AUX}{background:rgba(${RGB_L},min(0.86,calc(var(--ag-wp-glass-aux-a,0.48)+0.08))) !important;background-image:var(--ag-wp-mica-aux,none) !important;${BF_NONE}}`,
    `${WP_MICA_D2}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"] ${SEAT}::before{--ag-wp-mica-read:inherit;background:rgba(${RGB_D},min(0.88,calc(var(--ag-wp-glass-read-a,0.74)+0.06))) !important;background-image:var(--ag-wp-mica-read,var(--ag-prism-wp-local-cloud,none)) !important;${BF_NONE}}`,
    `${WP_MICA_L2}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"] ${SEAT}::before{--ag-wp-mica-read:inherit;background:rgba(${RGB_L},0.42) !important;background-image:var(--ag-wp-mica-read,var(--ag-prism-wp-local-cloud,none)) !important;${BF_NONE}}`,

    // Hold-to-Peek (instant unobstructed artwork reveal)
    `${WP_ON}[data-ag-prism-wp-peek="1"] .agy-shell{opacity:0.08 !important;transition:opacity .18s !important;}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] :is(.agy-inset-shell,.agy-sheet,.bg-sidebar,[data-testid="title-menu-bar"],${HDR},[data-ag-cs-home-sheet="1"],[data-main-content-body],[data-side-panel-body],${SEAT},${SB1},[data-testid="aux-pane-split"]>div:first-child,${AUX},[data-testid="agent-input-box"],.surface-composer-card,[data-ag-cs-overview-shell="1"],.ag-cs-home-panel){background:${TI};${BF_NONE}box-shadow:none !important;border-color:${TI};}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] ${SEAT}::before,${WP_ON}[data-ag-prism-wp-peek="1"] ${SEAT}::after,${WP_ON}[data-ag-prism-wp-peek="1"] ${HDR}::before,${WP_ON}[data-ag-prism-wp-peek="1"] :is(.ag-cs-conv-aura-host,.ag-cs-conv-glow){opacity:0 !important;${BF_NONE}}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] ${WPR} .ag-prism-wp-media{opacity:1 !important;filter:none !important;animation:none !important;}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] ${WPR} :is(.ag-prism-wp-dim,.ag-prism-wp-grain){opacity:0 !important;}`,

    // Split Curtain Blade Compare (pure ASCII)
    `${WP_1}[data-ag-prism-wp-split="1"] :is(.agy-shell,.agy-inset-shell){clip-path:inset(0 0 0 var(--ag-prism-wp-split-x,50%)) !important;}`,
    `${WP_1}[data-ag-prism-wp-split="1"] ${WPR} .ag-prism-wp-dim{clip-path:inset(0 0 0 var(--ag-prism-wp-split-x,50%)) !important;}`,
    `${WP_1}[data-ag-prism-wp-split="1"] ${WPR} .ag-prism-wp-raw-mirror{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--ag-prism-wp-fit,cover);object-position:var(--ag-prism-wp-obj-pos,center);opacity:1;filter:none;clip-path:inset(0 calc(100% - var(--ag-prism-wp-split-x,50%)) 0 0);pointer-events:none;display:block;}`,
    '#ag-prism-wp-split-curtain{position:fixed;inset:0;z-index:2147483590;pointer-events:none;}',
    '#ag-prism-wp-split-curtain .ag-prism-wp-blade{position:absolute;top:0;bottom:0;left:var(--ag-prism-wp-split-x,50%);width:2px;margin-left:-1px;background-image:linear-gradient(180deg,#4c8df6 0%,#9b72cb 36%,#d96570 70%,#f2b84b 100%);box-shadow:0 0 12px rgba(76,141,246,0.55);pointer-events:none;}',
    '#ag-prism-wp-split-curtain .ag-prism-wp-blade-knob{position:absolute;top:50%;left:var(--ag-prism-wp-split-x,50%);width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:999px;border:1px solid rgba(255,255,255,0.42);background:rgba(14,16,22,0.86);box-shadow:0 4px 18px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;cursor:ew-resize;pointer-events:auto;touch-action:none;color:#eef2ff;font-size:11px;font-weight:600;user-select:none;}',
    'html[data-ag-cs-theme="light"] #ag-prism-wp-split-curtain .ag-prism-wp-blade-knob{background:rgba(255,255,255,0.94);border-color:rgba(15,23,42,0.18);color:#0f172a;}',

    // Site-Wide Brand Resonance (0 <=4-char CSS vars in stylesheet; --ring synced via runtime inline priority)
    `${WP_BRAND_6},${WP_BRAND_6}>body{--primary:var(--ag-prism-wp-brand-hex,#5b89d6) !important;--primary-foreground:var(--ag-prism-wp-brand-fg,#ffffff) !important;--ag-cs-accent:var(--ag-prism-wp-brand-hex,#5b89d6) !important;--primary-soft:var(--ag-prism-wp-brand-soft,rgba(91,137,214,0.16)) !important;--primary-border:var(--ag-prism-wp-brand-border,rgba(91,137,214,0.36)) !important;}`,
    `${WP_BRAND_2} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]{border-color:var(--ag-prism-wp-brand-border,rgba(91,137,214,0.34)) !important;box-shadow:inset 0 1px 0 ${RIM_D} !important;}`,
    `${WP_BRAND_7} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover){background:rgba(var(--ag-prism-wp-brand-rgb,91,137,214),0.52) !important;}`,
    `${WP_BRAND_1} ::-webkit-scrollbar-thumb:hover{background:rgba(var(--ag-prism-wp-brand-rgb,91,137,214),0.52) !important;}`,

    // Scoped Video Ambilight Layer (zero card/bubble box-shadow cascade)
    `${WPR} .ag-prism-wp-ambient{position:absolute;inset:0;z-index:1;pointer-events:none;transition:opacity .7s,background-image .9s;}`,

    // Living Stage 2: Focus Rim (top 1px pulse line & gallery curtain dim removed)
    `${WP_FOCUS_SMOKED_D} ${SEAT}::before{box-shadow:inset 0 1px 0 ${RIM_D},var(--ag-prism-wp-island-shadow,0 16px 40px -14px rgba(0,0,0,0.46)) !important;}`,

    // Living Stage 4: Home Minimalist Gallery Plaque (geometry/transition unified with optics-css-theater.js; keeps blur in Mica)
    `${PLQ}{display:none;flex-direction:column;gap:7px;min-width:196px;max-width:296px;padding:10px 12px;border-radius:12px;background:rgba(${RGB_D},0.72);backdrop-filter:${BLUR_D};border:1px solid ${BD_D};box-shadow:inset 0 1px 0 ${RIM_D},0 10px 26px -12px rgba(0,0,0,0.44);color:rgba(244,245,248,0.92);font-family:system-ui,-apple-system,sans-serif;font-size:11.5px;line-height:1.35;}`,
    `html[data-ag-cs-sidebar-collapsed="1"] ${PLQ}{left:var(--ag-prism-wp-plaque-left,68px);}`,
    `html[data-ag-cs-theme="light"] ${PLQ}{background:rgba(${RGB_L},0.78);backdrop-filter:${BLUR_L};border-color:${BD_L};color:rgba(15,23,42,0.88);box-shadow:inset 0 1px 0 ${RIM_L},0 8px 24px -10px rgba(15,23,42,0.14);}`,
    `${WP_1}[data-ag-prism-wp-scene="home"] ${PLQ}{display:flex;}`,
    `${PLQ} .ag-wp-plq-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}`,
    `${PLQ} .ag-wp-plq-title{font-weight:600;letter-spacing:0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;}`,
    `${PLQ} .ag-wp-plq-badge{font-size:10.5px;opacity:0.74;white-space:nowrap;flex-shrink:0;}`,
    `${PLQ} .ag-wp-plq-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}`,
    `${PLQ} .ag-wp-plq-swatches{display:flex;align-items:center;gap:6px;}`,
    `${PLQ} .ag-wp-plq-dot{width:14px;height:14px;padding:0;border-radius:999px;border:1.5px solid rgba(255,255,255,0.32);cursor:pointer;transition:transform .14s,box-shadow .14s;appearance:none;}`,
    `${PLQ} .ag-wp-plq-dot:hover{transform:scale(1.14);}`,
    `${PLQ} .ag-wp-plq-dot[aria-pressed="true"]{box-shadow:0 0 0 2px rgba(255,255,255,0.85),0 0 0 3.5px rgba(0,0,0,0.35);transform:scale(1.1);}`,
    `html[data-ag-cs-theme="light"] ${PLQ} .ag-wp-plq-dot[aria-pressed="true"]{box-shadow:0 0 0 2px #fff,0 0 0 3.5px rgba(15,23,42,0.55);}`,
    `${PLQ} .ag-wp-plq-actions{display:flex;align-items:center;gap:5px;max-height:0;opacity:0;overflow:hidden;transition:max-height .18s,opacity .18s,margin-top .18s;margin-top:0;}`,
    `${PLQ}:is(:hover,:focus-within) .ag-wp-plq-actions{max-height:28px;opacity:1;margin-top:2px;}`,
    `${PLQ} .ag-wp-plq-btn{appearance:none;border:1px solid ${BD_D};background:rgba(255,255,255,0.08);color:inherit;font-size:10.5px;line-height:1;padding:4px 8px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background .14s,border-color .14s;}`,
    `${PLQ} .ag-wp-plq-btn:hover{background:rgba(${BRAND_RGB},0.24);border-color:rgba(${BRAND_RGB},0.50);}`,
    `html[data-ag-cs-theme="light"] ${PLQ} .ag-wp-plq-btn{background:rgba(15,23,42,0.05);}`,

    // Settings panel card styles
    '[data-testid="prism-wallpaper-slot"]{margin-top:10px;}',
    '.ag-prism-wp-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:var(--ag-cs-r-md,10px);border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.22));background:var(--ag-cs-tonal-2,rgba(20,22,28,0.72));}',
    'html[data-ag-cs-theme="light"] .ag-prism-wp-card{background:var(--ag-cs-tonal-2,rgba(255,255,255,0.88));border-color:var(--ag-cs-border-1,rgba(15,23,42,0.10));}',
    '.ag-prism-wp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
    '.ag-prism-wp-meta{display:flex;flex-direction:column;gap:2px;flex:1 1 200px;min-width:0;}',
    '.ag-prism-wp-title{font-size:13px;font-weight:600;color:var(--foreground);line-height:1.35;}',
    '.ag-prism-wp-desc{font-size:11.5px;color:var(--muted-foreground);line-height:1.45;}',
    '.ag-prism-wp-path-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;}',
    '.ag-prism-wp-path-input{flex:1 1 200px;min-width:0;height:30px;padding:0 9px;border-radius:var(--ag-cs-r-sm,6px);border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.28));background:var(--ag-cs-tonal-1,rgba(10,11,15,0.45));color:var(--foreground);font-size:12px;outline:none;}',
    'html[data-ag-cs-theme="light"] .ag-prism-wp-path-input{background:rgba(241,245,249,0.75);}',
    '.ag-prism-wp-path-input:focus{border-color:var(--primary,#669DF6);}',
    '.ag-prism-wp-status{font-size:11.5px;line-height:1.45;padding:6px 9px;border-radius:var(--ag-cs-r-sm,6px);border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.20));background:var(--ag-cs-pill-bg,rgba(128,128,128,0.06));color:var(--muted-foreground);}',
    '.ag-prism-wp-status[data-tone="ok"]{color:var(--foreground);border-color:rgba(74,222,128,0.32);}',
    '.ag-prism-wp-status[data-tone="warn"]{color:#D97706;border-color:rgba(217,119,6,0.35);}',
    '.ag-prism-wp-status[data-tone="error"]{color:#EF4444;border-color:rgba(239,68,68,0.38);}',

    // 300Hz Eco & Reduced-Motion Guardrail: ONLY performance mode or motion="off" removes blur + adds +0.12 opacity
    `${WP_ECO} :is(div.shrink-0.flex.bg-sidebar,[data-testid="title-menu-bar"],${SB1},${AUX},.surface-composer-card,.ag-cs-home-panel,${PLQ}){${BF_NONE}}`,
    `${WP_3}${ECO_GATE} ${SEAT}::before,${WP_3}${ECO_GATE} [data-ag-cs-overview-shell="1"]::before,${WP_3}${ECO_GATE} ${HDR}::before{${BF_NONE}}`,
    `${TOP_ROW_SEL(WP_ECO_D6)}{background:rgba(${RGB_D},min(0.90,calc(var(--ag-wp-glass-top-a,0.52)+0.12))) !important;}`,
    `${WP_9}${ECO_GATE} .agy-shell div.shrink-0.flex.bg-sidebar [data-testid="title-menu-bar"]{background:${TI};}`,
    `${WP_ECO_D6} ${SB1}{background:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-side-a,0.54)+0.12))) !important;}`,
    `${WP_ECO_SMOKED_D} ${SEAT}::before{background:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-read-a,0.74)+0.12))) !important;}`,
    `${WP_ECO_D6} :is(${AUX},.ag-cs-home-panel,[data-ag-cs-overview-shell="1"]::before){background:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-aux-a,0.56)+0.12))) !important;}`,
    `${WP_D4}${ECO_GATE} .surface-composer-card{background:rgba(${RGB_D},min(0.94,calc(var(--ag-wp-glass-input-a,0.65)+0.12))) !important;}`,
    `${WP_D1}${ECO_GATE} ${PLQ}{background:rgba(${RGB_D},0.84) !important;}`,
    `${TOP_ROW_SEL(WP_ECO_L6)}{background:rgba(${RGB_L},min(0.92,calc(var(--ag-wp-glass-top-a,0.28)+0.12))) !important;}`,
    `${WP_ECO_L6} ${SB1}{background:rgba(${RGB_L},min(0.94,calc(var(--ag-wp-glass-side-a,0.44)+0.12))) !important;}`,
    `${WP_ECO_SMOKED_L} ${SEAT}::before{background:rgba(${RGB_L},0.48) !important;}`,
    `${WP_ECO_L6} :is(${AUX},.ag-cs-home-panel,[data-ag-cs-overview-shell="1"]::before){background:rgba(${RGB_L},min(0.94,calc(var(--ag-wp-glass-aux-a,0.48)+0.12))) !important;}`,
    `${WP_L4}${ECO_GATE} .surface-composer-card{background:rgba(${RGB_L},min(0.95,calc(var(--ag-wp-glass-input-a,0.55)+0.12))) !important;}`,
    `${WP_L1}${ECO_GATE} ${PLQ}{background:rgba(${RGB_L},0.90) !important;}`,

    // Motion=off guard & Browser Hole strict avoidance
    `${WP_ON}[data-ag-cs-motion="off"] :is(.agy-shell,.agy-inset-shell,${SEAT},${SEAT}::before,${SEAT}::after,${SB1},${SB1}::before,${SB1}::after,${WPR} .ag-prism-wp-media,${PLQ}){transition:none !important;animation:none !important;}`,
    `:is(body[data-has-browser-hole="true"],body[data-has-drawer-browser-hole="true"],html[data-ag-prism-wallpaper-hole="1"]) :is(${WPR},#ag-prism-wp-split-curtain,${PLQ}){display:none !important;visibility:hidden !important;opacity:0 !important;}`,
  ];

  const exported = { STAGE_CSS_RULES };
  G.__agPrismWpOpticsCssStages = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssStages = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
