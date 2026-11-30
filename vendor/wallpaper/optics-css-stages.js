// Obsidian Prism - Channel 7 v5 Unified Smoked-Glass Floating Stage & Living-Stage CSS Rules (Part 2)
// Strictly 100% pure ASCII, 0 pseudo-has, 0 stepped keyframes, 0 oklch color-mix, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const WP_ON = 'html[data-ag-prism-wallpaper="on"]';
  const WP_LIVE = `html${'[data-ag-wp-live]'.repeat(9)}`;
  const WP_DARK = `html[data-ag-wp-live="dark"]${'[data-ag-wp-live]'.repeat(8)}`;
  const WP_LIGHT = `html[data-ag-wp-live="light"]${'[data-ag-wp-live]'.repeat(8)}`;
  const WP_HOME_D = `${WP_DARK}[data-ag-prism-wp-scene="home"]`;
  const WP_HOME_L = `${WP_LIGHT}[data-ag-prism-wp-scene="home"]`;
  const WP_CONV = `${WP_LIVE}[data-ag-prism-wp-scene="conv"]`;
  const WP_CONV_D = `${WP_DARK}[data-ag-prism-wp-scene="conv"]`;
  const WP_CLEAR_CONV_D = `${WP_DARK}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="clear"]`;
  const WP_CLEAR_CONV_L = `${WP_LIGHT}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="clear"]`;
  const WP_CLEAR_IMM = `${WP_LIVE}[data-ag-wp-surface="clear"][data-ag-wp-mood="immersive"]`;
  const WP_SMOKED_D = `${WP_DARK}[data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_L = `${WP_LIGHT}[data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV = `${WP_LIVE}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV_D = `${WP_DARK}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_CONV_L = `${WP_LIGHT}[data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_SMOKED_MELT_D = `${WP_DARK}[data-ag-prism-wp-stage="melt"][data-ag-prism-wp-scene="conv"][data-ag-wp-surface="smoked"]`;
  const WP_ISLAND_WIDE = `${WP_LIVE}[data-ag-prism-wp-stage="island"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="0"]`;
  const WP_ISLAND_NARROW = `${WP_LIVE}[data-ag-prism-wp-stage="island"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="1"]`;
  const WP_APERTURE_SMOKED_RIGHT = `${WP_LIVE}[data-ag-prism-wp-stage="aperture"][data-ag-prism-wp-scene="conv"][data-ag-prism-wp-narrow="0"][data-ag-prism-wp-ap-right="1"][data-ag-wp-surface="smoked"]`;
  const WP_PAPER_SMOKED_L = `${WP_LIGHT}[data-ag-prism-wp-scene="conv"][data-ag-prism-wp-paper-veil="1"][data-ag-wp-surface="smoked"]`;
  const WP_BRAND = `${WP_LIVE}[data-ag-prism-wp-brand="1"]`;
  const WP_FOCUS_SMOKED_D = `${WP_DARK}[data-ag-prism-wp-scene="conv"][data-ag-prism-wp-focus="1"][data-ag-wp-surface="smoked"]`;
  const WP_ECO = `${WP_LIVE}[data-ag-wp-live]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_D = `${WP_DARK}[data-ag-wp-live="dark"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_L = `${WP_LIGHT}[data-ag-wp-live="light"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_SMOKED_D = `${WP_DARK}[data-ag-wp-surface="smoked"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;
  const WP_ECO_SMOKED_L = `${WP_LIGHT}[data-ag-wp-surface="smoked"]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])`;

  const RGB_D = 'var(--ag-wp-glass-rgb,22,26,36)';
  const RGB_L = 'var(--ag-wp-glass-rgb,244,242,248)';
  const RIM_D = 'var(--ag-wp-glass-rim,rgba(255,255,255,0.09))';
  const RIM_L = 'var(--ag-wp-glass-rim,rgba(255,255,255,0.52))';
  const BD_D = 'var(--ag-wp-glass-border,rgba(255,255,255,0.08))';
  const BD_L = 'var(--ag-wp-glass-border,rgba(18,22,30,0.09))';
  const BLUR_D = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,108%))';
  const BLUR_L = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,118%))';
  const BF_D = `backdrop-filter:${BLUR_D} !important;-webkit-backdrop-filter:${BLUR_D} !important;`;
  const BF_L = `backdrop-filter:${BLUR_L} !important;-webkit-backdrop-filter:${BLUR_L} !important;`;
  const BF_LIGHT_SIDE_D = 'backdrop-filter:blur(6px) saturate(108%) !important;-webkit-backdrop-filter:blur(6px) saturate(108%) !important;';
  const BF_LIGHT_SIDE_L = 'backdrop-filter:blur(18px) saturate(118%) !important;-webkit-backdrop-filter:blur(18px) saturate(118%) !important;';
  const BF_NONE = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';
  const SH_D = '0 14px 36px -14px rgba(0,0,0,0.40)';
  const SH_L = '0 10px 28px -12px rgba(15,23,42,0.14)';
  const BRAND_RGB = 'var(--ag-prism-wp-brand-rgb,var(--ag-prism-wp-rim-rgb,91,137,214))';
  const TOP_ROW_SEL = (p) => `${p} :is(.agy-shell,.agy-inset-shell)>div.shrink-0.flex.bg-sidebar,${p} .agy-shell>div:not([data-testid="sidebar-split"])>div.shrink-0.flex.bg-sidebar,${p} .agy-shell [data-testid="title-menu-bar"]`;
  const TB_BTNS = ':is(button[data-testid="toggle-overview-panel"],button[data-testid="toggle-aux-sidebar"],button[data-testid="titlebar-more-actions"])';
  const TB_ACTIVE = ':is(:hover,:focus-visible,.bg-secondary,[aria-expanded="true"],[aria-pressed="true"],[data-state="open"],[data-popup-open])';
  const BC_TEXT = ':is([data-testid="breadcrumb-segment"],[data-testid="breadcrumb-segment"] .truncate,[data-testid="breadcrumb-segment"]~span,[data-testid="breadcrumb-segment"]+svg)';
  const TOP_GRAD_D = `linear-gradient(180deg,rgba(${RGB_D},var(--ag-wp-glass-top-a,0.48)) 0%,rgba(${RGB_D},calc(var(--ag-wp-glass-top-a,0.48) * 0.72)) 100%)`;
  const TOP_FEATHER_D = 'linear-gradient(90deg,transparent calc(100% - 260px),rgba(var(--ag-wp-titlebar-overlay-rgb,18,22,30),0.72) calc(100% - 145px),var(--ag-wp-titlebar-overlay-bg,#09090b) calc(100% - 137px))';
  const TOP_FEATHER_L = 'linear-gradient(90deg,transparent calc(100% - 260px),rgba(var(--ag-wp-titlebar-overlay-rgb,242,245,250),0.72) calc(100% - 145px),var(--ag-wp-titlebar-overlay-bg,#f4f7fb) calc(100% - 137px))';

  const STAGE_CSS_RULES = [
    // Top 30px Title Menu Bar: seamless borderless blend + right-end 120px air-feather into 137x30 TitleBarOverlay
    `${TOP_ROW_SEL(WP_DARK)}{background-color:transparent !important;background-image:${TOP_FEATHER_D},${TOP_GRAD_D} !important;${BF_D}border-bottom:none !important;box-shadow:none !important;transition:background-color 350ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${TOP_ROW_SEL(WP_LIGHT)}{background-color:transparent !important;background-image:${TOP_FEATHER_L},linear-gradient(180deg,rgba(${RGB_L},var(--ag-wp-glass-top-a,0.28)) 0%,rgba(${RGB_L},calc(var(--ag-wp-glass-top-a,0.28) * 0.58)) 100%) !important;${BF_L}border-bottom:none !important;box-shadow:none !important;transition:background-color 350ms cubic-bezier(0.22,1,0.36,1) !important;}`,
    `${WP_LIVE} .agy-shell div.shrink-0.flex.bg-sidebar [data-testid="title-menu-bar"]{background-color:transparent !important;background-image:none !important;${BF_NONE}border-bottom:none !important;box-shadow:none !important;}`,

    // Header Breadcrumb Bar: transparent baseline (wide seamless feather handled by optics-css-surfaces.js, zero 38px hard cutoff)
    `${WP_LIVE} [data-main-content-header="true"]{background-color:transparent !important;background-image:none !important;border-bottom:none !important;box-shadow:none !important;}`,
    `${WP_DARK} [data-main-content-header="true"] ${BC_TEXT}{color:rgba(246,247,251,0.96) !important;text-shadow:0 1px 4px rgba(0,0,0,0.72) !important;}`,
    `${WP_LIGHT} [data-main-content-header="true"] ${BC_TEXT}{color:rgba(18,22,30,0.94) !important;text-shadow:none !important;}`,
    `${WP_DARK} [data-main-content-header="true"] [data-testid="breadcrumb-segment"]:hover{background-color:rgba(255,255,255,0.10) !important;}`,
    `${WP_LIGHT} [data-main-content-header="true"] [data-testid="breadcrumb-segment"]:hover{background-color:rgba(18,22,30,0.08) !important;}`,
    `${WP_LIVE} ${TB_BTNS}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;box-shadow:none !important;border-radius:8px !important;transition:background-color 140ms ease,color 140ms ease !important;}`,
    `${WP_DARK} ${TB_BTNS}{color:rgba(246,247,251,0.92) !important;}`,
    `${WP_LIGHT} ${TB_BTNS}{color:rgba(18,22,30,0.88) !important;}`,
    `${WP_DARK} ${TB_BTNS}${TB_ACTIVE}{background:rgba(255,255,255,0.12) !important;background-color:rgba(255,255,255,0.12) !important;border:none !important;border-radius:8px !important;box-shadow:none !important;}`,
    `${WP_LIGHT} ${TB_BTNS}${TB_ACTIVE}{background:rgba(18,22,30,0.09) !important;background-color:rgba(18,22,30,0.09) !important;border:none !important;border-radius:8px !important;box-shadow:none !important;}`,

    // Left Sidebar: A3 seamless full-height flush (zero bottom gap, zero border/box-shadow bright seam)
    `${WP_DARK} [data-testid="sidebar-split"]>div:first-child{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background-color:rgba(${RGB_D},var(--ag-wp-glass-side-a,0.54)) !important;background-image:none !important;${BF_LIGHT_SIDE_D}border:none !important;box-shadow:none !important;transition:background-color 320ms ease !important;}`,
    `${WP_LIGHT} [data-testid="sidebar-split"]>div:first-child{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background-color:rgba(${RGB_L},var(--ag-wp-glass-side-a,0.44)) !important;background-image:none !important;${BF_LIGHT_SIDE_L}border:none !important;border-right:1px solid var(--ag-wp-glass-border,rgba(18,22,30,0.08)) !important;box-shadow:inset -1px 0 0 0 rgba(255,255,255,0.28) !important;transition:background-color 320ms ease !important;}`,
    `${WP_LIVE}[data-ag-cs-sidebar-collapsed="1"] [data-testid="sidebar-split"]>div:first-child{margin:0 !important;height:100% !important;border-radius:0 !important;border:none !important;box-shadow:none !important;}`,
    `${WP_CLEAR_IMM} [data-testid="sidebar-split"]>div:first-child{${BF_NONE}}`,
    `${WP_SMOKED_D} [data-testid="sidebar-split"]>div:first-child{${BF_D}border:none !important;box-shadow:none !important;}`,
    `${WP_SMOKED_L} [data-testid="sidebar-split"]>div:first-child{${BF_L}border:none !important;border-right:1px solid var(--ag-wp-glass-border,rgba(18,22,30,0.08)) !important;box-shadow:inset -1px 0 0 0 rgba(255,255,255,0.28) !important;}`,
    `${WP_LIVE} [data-testid="sidebar-split"]>div:first-child :is(aside,.bg-sidebar,[data-testid="pinned-section-header"],[data-testid="section-header"]):not([data-testid="title-menu-bar"]){background-color:transparent !important;background-image:none !important;${BF_NONE}}`,
    `${WP_LIVE} :is([data-testid="sidebar-split"],[data-testid="aux-pane-split"])>div:nth-child(2):not([data-sash-handle]){background-color:transparent !important;opacity:0 !important;}`,
    `${WP_LIVE} .agy-shell :is(aside,.bg-sidebar) :is(aside,.bg-sidebar):not([data-testid="title-menu-bar"]){background-color:transparent !important;background-image:none !important;}`,
    `${WP_LIVE} :is([data-testid="pinned-section-header"],[data-testid="pinned-section-header"].bg-sidebar){background-color:transparent !important;background-image:none !important;}`,
    // Eliminate host ::after inset hairline seams on main content body & side panel body
    `${WP_LIVE} :is([data-main-content-body],[data-side-panel-body])::after{box-shadow:none !important;border:none !important;background:transparent !important;background-image:none !important;content:none !important;}`,

    // Home Theater Mode (0px-blur full-bleed showcase + lightweight y=0..70 top transition)
    `${WP_LIVE}[data-ag-prism-wp-scene="home"] #ag-prism-wallpaper-root .ag-prism-wp-media{filter:none !important;}`,
    `${WP_HOME_D} [data-testid="aux-pane-split"]>div:first-child{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${RGB_D},0.22) 0px,rgba(${RGB_D},0.12) 40px,rgba(${RGB_D},0.04) 70px,transparent 96px) !important;}`,
    `${WP_HOME_L} [data-testid="aux-pane-split"]>div:first-child{background-color:transparent !important;background-image:linear-gradient(180deg,rgba(${RGB_L},0.18) 0px,rgba(${RGB_L},0.09) 40px,rgba(${RGB_L},0.03) 70px,transparent 96px) !important;}`,

    // Center Conversation Stage: Default CLEAR Full-Bleed Canvas (0px blur, 0 border, borderless feathered cloud + cinema subtitle text-shadow)
    ':where(html[data-ag-wp-live][data-ag-prism-wp-scene="conv"] [data-ag-cs-conv-seat="1"]>*){position:relative;z-index:1;}',
    `${WP_CONV} [data-testid="aux-pane-split"]>div:first-child{background-color:transparent !important;background-image:none !important;}`,
    `${WP_CONV} [data-ag-cs-conv-seat="1"]{position:relative !important;isolation:auto !important;box-sizing:border-box !important;padding:0 !important;background-color:transparent !important;background-image:none !important;overflow:hidden !important;}`,
    `${WP_CONV_D} [data-ag-cs-conv-seat="1"]::before{content:"";position:absolute;inset:0;border-radius:0;border:none;box-shadow:none;background-color:transparent;background-image:var(--ag-prism-wp-melt-bg,radial-gradient(66% 58% at 48% 46%,rgba(${RGB_D},var(--ag-wp-glass-read-a,0.36)) 0%,rgba(${RGB_D},0.14) 56%,transparent 100%)),var(--ag-prism-wp-local-cloud,linear-gradient(transparent,transparent));${BF_NONE}pointer-events:none;z-index:0;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),background-color 320ms ease;}`,
    `${WP_CLEAR_CONV_L} [data-ag-cs-conv-seat="1"]::before{content:"";position:absolute;inset:0;border-radius:0;border:none;box-shadow:none;background-color:transparent !important;background-image:none !important;${BF_NONE}pointer-events:none;z-index:0;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),background-color 320ms ease;}`,
    `${WP_CLEAR_CONV_D} [data-ag-cs-conv-seat="1"] [data-testid="conversation-view"]{text-shadow:0 1px 3px rgba(0,0,0,0.62),0 0 10px rgba(0,0,0,0.28) !important;}`,
    `${WP_CLEAR_CONV_L} [data-ag-cs-conv-seat="1"] [data-testid="conversation-view"]{text-shadow:none !important;}`,
    `${WP_CLEAR_CONV_D} [data-ag-cs-conv-seat="1"] [data-testid="conversation-view"] :is(pre,pre *,code,.surface-composer-card,.surface-composer-card p,.surface-composer-card span,.surface-composer-card button,.surface-composer-card [data-lexical-editor="true"],p[data-lexical-placeholder="true"][data-ag-cs-placeholder],[data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="running-items-panel"]){text-shadow:none !important;}`,
    `${WP_CONV} [data-testid="agent-input-box"]{background-color:transparent !important;background-image:none !important;}`,

    // SMOKED Unified Floating Glass Stage (focus directorMood or island stage: rounded 14px glass + blur 14..18px)
    `${WP_SMOKED_CONV} [data-ag-cs-conv-seat="1"]{padding:6px 8px 8px 6px !important;}`,
    `${WP_SMOKED_CONV_D} [data-ag-cs-conv-seat="1"]::before{content:"";position:absolute;inset:6px 8px 8px 6px;border-radius:14px;background-color:rgba(${RGB_D},var(--ag-wp-glass-read-a,0.74));background-image:var(--ag-prism-wp-local-cloud,linear-gradient(transparent,transparent));${BF_D}border-width:1px;border-style:solid;border-color:${BD_D};box-shadow:inset 0 1px 0 0 ${RIM_D},${SH_D};pointer-events:none;z-index:0;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),left 240ms ease,width 240ms ease,right 240ms ease,background-color 320ms ease,border-color 280ms ease;}`,
    `${WP_SMOKED_CONV_L} [data-ag-cs-conv-seat="1"]::before{content:"";position:absolute;inset:6px 8px 8px 6px;border-radius:14px;background-color:rgba(${RGB_L},0.34);background-image:none;${BF_L}border-width:1px;border-style:solid;border-color:${BD_L};box-shadow:inset 0 1px 0 0 ${RIM_L},${SH_L};pointer-events:none;z-index:0;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),left 240ms ease,width 240ms ease,right 240ms ease,background-color 320ms ease,border-color 280ms ease;}`,

    // Smoked Stage Variants: MELT sheen (focus+melt), ISLAND wide/narrow, APERTURE (focus+aperture)
    `${WP_SMOKED_MELT_D} [data-ag-cs-conv-seat="1"]::before{inset:6px 8px 8px 6px;border-radius:14px;background-image:linear-gradient(128deg,${RIM_D} 0%,transparent 26%,transparent 76%,rgba(${RGB_D},0.12) 100%),var(--ag-prism-wp-local-cloud,linear-gradient(transparent,transparent));}`,
    `${WP_ISLAND_WIDE} [data-ag-cs-conv-seat="1"]{padding:10px 0 12px 0 !important;}`,
    `${WP_ISLAND_WIDE} [data-ag-cs-conv-seat="1"]::before{inset:auto;left:calc(var(--ag-prism-wp-col-left,96px) - 24px);top:10px;bottom:12px;width:calc(var(--ag-prism-wp-col-width,768px) + 48px);max-width:calc(100% - 24px);border-radius:16px;box-shadow:inset 0 1px 0 0 ${RIM_D},var(--ag-prism-wp-island-shadow,0 18px 42px -16px rgba(0,0,0,0.46));}`,
    `${WP_ISLAND_NARROW} [data-ag-cs-conv-seat="1"]{padding:6px 8px 8px 6px !important;}`,
    `${WP_ISLAND_NARROW} [data-ag-cs-conv-seat="1"]::before{inset:6px 8px 8px 6px;border-radius:14px;}`,
    `${WP_APERTURE_SMOKED_RIGHT} [data-ag-cs-conv-seat="1"]{padding:6px 0 8px 6px !important;}`,
    `${WP_APERTURE_SMOKED_RIGHT} [data-ag-cs-conv-seat="1"]::before{inset:auto;left:6px;top:6px;bottom:8px;width:calc(var(--ag-prism-wp-ap-l,72%) - 18px);max-width:calc(100% - 14px);border-radius:14px;}`,
    `${WP_APERTURE_SMOKED_RIGHT} [data-ag-cs-conv-seat="1"]::after{content:"";position:absolute;left:var(--ag-prism-wp-ap-l,72%);top:var(--ag-prism-wp-ap-t,18px);width:var(--ag-prism-wp-ap-w,320px);height:var(--ag-prism-wp-ap-h,420px);border-radius:14px;background-color:transparent;background-image:linear-gradient(155deg,${RIM_D} 0%,transparent 28%,transparent 78%,rgba(var(--ag-prism-wp-rim-rgb,91,137,214),0.08) 100%);border-width:1px;border-style:solid;border-color:${BD_D};box-shadow:inset 0 1px 0 0 ${RIM_D};pointer-events:none;z-index:0;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),top 240ms ease,height 240ms ease;}`,

    // Right Auxiliary Workbench: A3 seamless full-height flush (zero collapsed right gap, zero double-stacking in light mode)
    `${WP_DARK} .agy-shell [data-testid="aux-pane-split"]>div:last-child,${WP_DARK} [data-testid="aux-pane-split"]>div:last-child{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background-color:rgba(${RGB_D},var(--ag-wp-glass-aux-a,0.56)) !important;background-image:none !important;${BF_D}border:none !important;box-shadow:none !important;transition:background-color 320ms ease !important;}`,
    `${WP_LIGHT} .agy-shell [data-testid="aux-pane-split"]>div:last-child,${WP_LIGHT} [data-testid="aux-pane-split"]>div:last-child{margin:0 !important;height:100% !important;border-radius:0 !important;overflow:hidden !important;background-color:rgba(${RGB_L},var(--ag-wp-glass-aux-a,0.48)) !important;background-image:none !important;${BF_L}border:none !important;box-shadow:none !important;transition:background-color 320ms ease !important;}`,
    `${WP_LIVE} .agy-shell [data-testid="aux-pane-split"]>div:last-child :is([data-side-panel-body],aside,div.bg-sidebar,aside.bg-sidebar,.bg-sidebar){background-color:transparent !important;background-image:none !important;${BF_NONE}}`,
    `${WP_DARK} [data-side-panel-body]{background-color:rgba(${RGB_D},var(--ag-wp-glass-aux-a,0.56)) !important;background-image:none !important;}`,
    `${WP_LIGHT} [data-side-panel-body]{background:transparent !important;background-color:transparent !important;background-image:none !important;}`,

    // Cross-Theme Paper Veil (Light host over dark artwork in smoked stage: airy 0.36 tinted paper veil)
    `${WP_PAPER_SMOKED_L} [data-ag-cs-conv-seat="1"]::before{background-color:rgba(${RGB_L},0.36) !important;box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.52),0 14px 34px -14px rgba(15,23,42,0.14) !important;}`,

    // Hold-to-Peek (instant unobstructed artwork reveal)
    `${WP_ON}[data-ag-prism-wp-peek="1"] .agy-shell{opacity:0.08 !important;transition:opacity 180ms ease !important;}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] :is(.agy-inset-shell,.agy-sheet,.bg-sidebar,[data-testid="title-menu-bar"],[data-main-content-header="true"],[data-ag-cs-home-sheet="1"],[data-main-content-body],[data-side-panel-body],[data-ag-cs-conv-seat="1"],[data-testid="sidebar-split"]>div:first-child,[data-testid="aux-pane-split"]>div:first-child,[data-testid="aux-pane-split"]>div:last-child,[data-testid="agent-input-box"],.surface-composer-card,[data-ag-cs-overview-shell="1"],.ag-cs-home-panel){background-color:transparent !important;background-image:none !important;${BF_NONE}box-shadow:none !important;border-color:transparent !important;}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] :is([data-ag-cs-conv-seat="1"],[data-testid="sidebar-split"]>div:first-child)::before,${WP_ON}[data-ag-prism-wp-peek="1"] :is([data-ag-cs-conv-seat="1"],[data-testid="sidebar-split"]>div:first-child)::after{opacity:0 !important;${BF_NONE}}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] #ag-prism-wallpaper-root .ag-prism-wp-media{opacity:1 !important;filter:none !important;animation:none !important;}`,
    `${WP_ON}[data-ag-prism-wp-peek="1"] #ag-prism-wallpaper-root .ag-prism-wp-dim,${WP_ON}[data-ag-prism-wp-peek="1"] #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0 !important;}`,

    // Split Curtain Blade Compare (pure ASCII)
    `${WP_LIVE}[data-ag-prism-wp-split="1"] :is(.agy-shell,.agy-inset-shell){clip-path:inset(0 0 0 var(--ag-prism-wp-split-x,50%)) !important;}`,
    `${WP_LIVE}[data-ag-prism-wp-split="1"] #ag-prism-wallpaper-root .ag-prism-wp-dim{clip-path:inset(0 0 0 var(--ag-prism-wp-split-x,50%)) !important;}`,
    `${WP_LIVE}[data-ag-prism-wp-split="1"] #ag-prism-wallpaper-root .ag-prism-wp-raw-mirror{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--ag-prism-wp-fit,cover);object-position:var(--ag-prism-wp-obj-pos,center);opacity:1;filter:none;clip-path:inset(0 calc(100% - var(--ag-prism-wp-split-x,50%)) 0 0);pointer-events:none;display:block;}`,
    '#ag-prism-wp-split-curtain{position:fixed;inset:0;z-index:2147483590;pointer-events:none;}',
    '#ag-prism-wp-split-curtain .ag-prism-wp-blade{position:absolute;top:0;bottom:0;left:var(--ag-prism-wp-split-x,50%);width:2px;margin-left:-1px;background-image:linear-gradient(180deg,#4c8df6 0%,#9b72cb 36%,#d96570 70%,#f2b84b 100%);box-shadow:0 0 12px rgba(76,141,246,0.55);pointer-events:none;}',
    '#ag-prism-wp-split-curtain .ag-prism-wp-blade-knob{position:absolute;top:50%;left:var(--ag-prism-wp-split-x,50%);width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:999px;border-width:1px;border-style:solid;border-color:rgba(255,255,255,0.42);background-color:rgba(14,16,22,0.86);box-shadow:0 4px 18px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;cursor:ew-resize;pointer-events:auto;touch-action:none;color:#eef2ff;font-size:11px;font-weight:600;user-select:none;}',
    'html[data-ag-cs-theme="light"] #ag-prism-wp-split-curtain .ag-prism-wp-blade-knob{background-color:rgba(255,255,255,0.94);border-color:rgba(15,23,42,0.18);color:#0f172a;}',

    // Site-Wide Brand Resonance (0 <=4-char CSS vars in stylesheet; --ring synced via runtime inline priority)
    `${WP_BRAND}[data-ag-prism-wp-brand="1"][data-ag-prism-wp-brand="1"],${WP_BRAND}[data-ag-prism-wp-brand="1"][data-ag-prism-wp-brand="1"]>body{--primary:var(--ag-prism-wp-brand-hex,#5b89d6) !important;--primary-foreground:var(--ag-prism-wp-brand-fg,#ffffff) !important;--ag-cs-accent:var(--ag-prism-wp-brand-hex,#5b89d6) !important;--primary-soft:var(--ag-prism-wp-brand-soft,rgba(91,137,214,0.16)) !important;--primary-border:var(--ag-prism-wp-brand-border,rgba(91,137,214,0.36)) !important;}`,
    `${WP_BRAND} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]{border-color:var(--ag-prism-wp-brand-border,rgba(91,137,214,0.34)) !important;box-shadow:inset 0 1px 0 0 ${RIM_D} !important;}`,
    `${WP_BRAND} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover){background-color:rgba(var(--ag-prism-wp-brand-rgb,91,137,214),0.52) !important;}`,
    `${WP_BRAND} ::-webkit-scrollbar-thumb:hover{background-color:rgba(var(--ag-prism-wp-brand-rgb,91,137,214),0.52) !important;}`,

    // Scoped Video Ambilight Layer (zero card/bubble box-shadow cascade)
    '#ag-prism-wallpaper-root .ag-prism-wp-ambient{position:absolute;inset:0;z-index:1;pointer-events:none;transition:opacity 700ms ease,background-image 900ms ease;}',

    // Living Stage 2: Focus Rim (top 1px pulse line & gallery curtain dim removed)
    `${WP_FOCUS_SMOKED_D} [data-ag-cs-conv-seat="1"]::before{box-shadow:inset 0 1px 0 0 ${RIM_D},var(--ag-prism-wp-island-shadow,0 16px 40px -14px rgba(0,0,0,0.46)) !important;}`,

    // Living Stage 4: Home Minimalist Gallery Plaque (unified z-index:2 for depth-sandwich harmony + smoked glass)
    `#ag-prism-wp-plaque{position:fixed;left:var(--ag-prism-wp-plaque-left,272px);bottom:18px;z-index:2;display:none;flex-direction:column;gap:7px;min-width:196px;max-width:296px;padding:10px 12px;border-radius:12px;background-color:rgba(${RGB_D},0.72);backdrop-filter:${BLUR_D};-webkit-backdrop-filter:${BLUR_D};border-width:1px;border-style:solid;border-color:${BD_D};box-shadow:inset 0 1px 0 0 ${RIM_D},0 10px 26px -12px rgba(0,0,0,0.44);color:rgba(244,245,248,0.92);font-family:system-ui,-apple-system,sans-serif;font-size:11.5px;line-height:1.35;pointer-events:auto;user-select:none;transition:left 180ms ease,opacity 240ms ease,transform 240ms cubic-bezier(0.16,1,0.3,1),background-color 240ms ease;}`,
    'html[data-ag-cs-sidebar-collapsed="1"] #ag-prism-wp-plaque{left:var(--ag-prism-wp-plaque-left,68px);}',
    `html[data-ag-cs-theme="light"] #ag-prism-wp-plaque{background-color:rgba(${RGB_L},0.78);backdrop-filter:${BLUR_L};-webkit-backdrop-filter:${BLUR_L};border-color:${BD_L};color:rgba(15,23,42,0.88);box-shadow:inset 0 1px 0 0 ${RIM_L},0 8px 24px -10px rgba(15,23,42,0.14);}`,
    `${WP_LIVE}[data-ag-prism-wp-scene="home"] #ag-prism-wp-plaque{display:flex;}`,
    '#ag-prism-wp-plaque .ag-wp-plq-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
    '#ag-prism-wp-plaque .ag-wp-plq-title{font-weight:600;letter-spacing:0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:170px;}',
    '#ag-prism-wp-plaque .ag-wp-plq-badge{font-size:10.5px;opacity:0.74;white-space:nowrap;flex-shrink:0;}',
    '#ag-prism-wp-plaque .ag-wp-plq-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
    '#ag-prism-wp-plaque .ag-wp-plq-swatches{display:flex;align-items:center;gap:6px;}',
    '#ag-prism-wp-plaque .ag-wp-plq-dot{width:14px;height:14px;padding:0;border-radius:999px;border-width:1.5px;border-style:solid;border-color:rgba(255,255,255,0.32);cursor:pointer;transition:transform 140ms ease,box-shadow 140ms ease;appearance:none;-webkit-appearance:none;}',
    '#ag-prism-wp-plaque .ag-wp-plq-dot:hover{transform:scale(1.14);}',
    '#ag-prism-wp-plaque .ag-wp-plq-dot[aria-pressed="true"]{box-shadow:0 0 0 2px rgba(255,255,255,0.85),0 0 0 3.5px rgba(0,0,0,0.35);transform:scale(1.1);}',
    'html[data-ag-cs-theme="light"] #ag-prism-wp-plaque .ag-wp-plq-dot[aria-pressed="true"]{box-shadow:0 0 0 2px #ffffff,0 0 0 3.5px rgba(15,23,42,0.55);}',
    '#ag-prism-wp-plaque .ag-wp-plq-actions{display:flex;align-items:center;gap:5px;max-height:0;opacity:0;overflow:hidden;transition:max-height 180ms ease,opacity 180ms ease,margin-top 180ms ease;margin-top:0;}',
    '#ag-prism-wp-plaque:hover .ag-wp-plq-actions,#ag-prism-wp-plaque:focus-within .ag-wp-plq-actions{max-height:28px;opacity:1;margin-top:2px;}',
    `#ag-prism-wp-plaque .ag-wp-plq-btn{appearance:none;-webkit-appearance:none;border-width:1px;border-style:solid;border-color:${BD_D};background-color:rgba(255,255,255,0.08);color:inherit;font-size:10.5px;line-height:1;padding:4px 8px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background-color 140ms ease,border-color 140ms ease;}`,
    `#ag-prism-wp-plaque .ag-wp-plq-btn:hover{background-color:rgba(${BRAND_RGB},0.24);border-color:rgba(${BRAND_RGB},0.50);}`,
    'html[data-ag-cs-theme="light"] #ag-prism-wp-plaque .ag-wp-plq-btn{background-color:rgba(15,23,42,0.05);}',

    // Settings panel card styles (explicit longhand borders/backgrounds, zero var() shorthand + longhand collisions)
    '[data-testid="prism-wallpaper-slot"]{margin-top:10px;}',
    '.ag-prism-wp-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:var(--ag-cs-r-md,10px);border-width:1px;border-style:solid;border-color:var(--ag-cs-border-1,rgba(128,128,128,0.22));background-color:var(--ag-cs-tonal-2,rgba(20,22,28,0.72));}',
    'html[data-ag-cs-theme="light"] .ag-prism-wp-card{background-color:var(--ag-cs-tonal-2,rgba(255,255,255,0.88));border-color:var(--ag-cs-border-1,rgba(15,23,42,0.10));}',
    '.ag-prism-wp-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
    '.ag-prism-wp-meta{display:flex;flex-direction:column;gap:2px;flex:1 1 200px;min-width:0;}',
    '.ag-prism-wp-title{font-size:13px;font-weight:600;color:var(--foreground);line-height:1.35;}',
    '.ag-prism-wp-desc{font-size:11.5px;color:var(--muted-foreground);line-height:1.45;}',
    '.ag-prism-wp-path-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;}',
    '.ag-prism-wp-path-input{flex:1 1 200px;min-width:0;height:30px;padding:0 9px;border-radius:var(--ag-cs-r-sm,6px);border-width:1px;border-style:solid;border-color:var(--ag-cs-border-1,rgba(128,128,128,0.28));background-color:var(--ag-cs-tonal-1,rgba(10,11,15,0.45));color:var(--foreground);font-size:12px;outline:none;}',
    'html[data-ag-cs-theme="light"] .ag-prism-wp-path-input{background-color:rgba(241,245,249,0.75);}',
    '.ag-prism-wp-path-input:focus{border-color:var(--primary,#669DF6);}',
    '.ag-prism-wp-sliders{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;width:100%;}',
    '.ag-prism-wp-slider-item{display:flex;flex-direction:column;gap:4px;}',
    '.ag-prism-wp-slider-head{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--muted-foreground);}',
    '.ag-prism-wp-slider-val{font-variant-numeric:tabular-nums;color:var(--foreground);font-weight:500;}',
    '.ag-prism-wp-range{width:100%;accent-color:var(--primary,#669DF6);cursor:pointer;height:18px;}',
    '.ag-prism-wp-status{font-size:11.5px;line-height:1.45;padding:6px 9px;border-radius:var(--ag-cs-r-sm,6px);border-width:1px;border-style:solid;border-color:var(--ag-cs-border-1,rgba(128,128,128,0.20));background-color:var(--ag-cs-pill-bg,rgba(128,128,128,0.06));color:var(--muted-foreground);}',
    '.ag-prism-wp-status[data-tone="ok"]{color:var(--foreground);border-color:rgba(74,222,128,0.32);}',
    '.ag-prism-wp-status[data-tone="warn"]{color:#D97706;border-color:rgba(217,119,6,0.35);}',
    '.ag-prism-wp-status[data-tone="error"]{color:#EF4444;border-color:rgba(239,68,68,0.38);}',

    // 300Hz Eco & Reduced-Motion Guardrail: ONLY performance mode or motion="off" removes blur + adds +0.12 opacity
    `${WP_ECO} :is(div.shrink-0.flex.bg-sidebar,[data-testid="title-menu-bar"],[data-testid="sidebar-split"]>div:first-child,[data-testid="aux-pane-split"]>div:last-child,.surface-composer-card,.ag-cs-home-panel,#ag-prism-wp-plaque),${WP_ECO} :is([data-ag-cs-conv-seat="1"],[data-ag-cs-overview-shell="1"])::before{${BF_NONE}}`,
    `${TOP_ROW_SEL(WP_ECO_D)}{background-color:rgba(${RGB_D},min(0.90,calc(var(--ag-wp-glass-top-a,0.52) + 0.12))) !important;}`,
    `${WP_ECO} .agy-shell div.shrink-0.flex.bg-sidebar [data-testid="title-menu-bar"]{background-color:transparent !important;background-image:none !important;}`,
    `${WP_ECO_D} [data-testid="sidebar-split"]>div:first-child{background-color:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-side-a,0.54) + 0.12))) !important;}`,
    `${WP_ECO_SMOKED_D} [data-ag-cs-conv-seat="1"]::before{${BF_NONE}background-color:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-read-a,0.74) + 0.12))) !important;}`,
    `${WP_ECO_D} .agy-shell [data-testid="aux-pane-split"]>div:last-child,${WP_ECO_D} [data-testid="aux-pane-split"]>div:last-child,${WP_ECO_D} .ag-cs-home-panel,${WP_ECO_D} [data-ag-cs-overview-shell="1"]::before{background-color:rgba(${RGB_D},min(0.92,calc(var(--ag-wp-glass-aux-a,0.56) + 0.12))) !important;}`,
    `${WP_ECO_D} .surface-composer-card{background-color:rgba(${RGB_D},min(0.94,calc(var(--ag-wp-glass-input-a,0.65) + 0.12))) !important;}`,
    `${WP_ECO_D} #ag-prism-wp-plaque{background-color:rgba(${RGB_D},0.84) !important;}`,
    `${TOP_ROW_SEL(WP_ECO_L)}{background-color:rgba(${RGB_L},min(0.92,calc(var(--ag-wp-glass-top-a,0.28) + 0.12))) !important;}`,
    `${WP_ECO_L} [data-testid="sidebar-split"]>div:first-child{background-color:rgba(${RGB_L},min(0.94,calc(var(--ag-wp-glass-side-a,0.44) + 0.12))) !important;}`,
    `${WP_ECO_SMOKED_L} [data-ag-cs-conv-seat="1"]::before{${BF_NONE}background-color:rgba(${RGB_L},0.48) !important;background-image:none !important;}`,
    `${WP_ECO_L} .agy-shell [data-testid="aux-pane-split"]>div:last-child,${WP_ECO_L} [data-testid="aux-pane-split"]>div:last-child,${WP_ECO_L} .ag-cs-home-panel,${WP_ECO_L} [data-ag-cs-overview-shell="1"]::before{background-color:rgba(${RGB_L},min(0.94,calc(var(--ag-wp-glass-aux-a,0.48) + 0.12))) !important;}`,
    `${WP_ECO_L} .surface-composer-card{background-color:rgba(${RGB_L},min(0.95,calc(var(--ag-wp-glass-input-a,0.55) + 0.12))) !important;}`,
    `${WP_ECO_L} #ag-prism-wp-plaque{background-color:rgba(${RGB_L},0.90) !important;}`,

    // Motion=off guard & Browser Hole strict avoidance
    `${WP_ON}[data-ag-cs-motion="off"] :is(.agy-shell,.agy-inset-shell,[data-ag-cs-conv-seat="1"],[data-ag-cs-conv-seat="1"]::before,[data-ag-cs-conv-seat="1"]::after,[data-testid="sidebar-split"]>div:first-child,[data-testid="sidebar-split"]>div:first-child::before,[data-testid="sidebar-split"]>div:first-child::after,#ag-prism-wallpaper-root .ag-prism-wp-media,#ag-prism-wp-plaque){transition:none !important;animation:none !important;}`,
    'body[data-has-browser-hole="true"] #ag-prism-wallpaper-root,body[data-has-drawer-browser-hole="true"] #ag-prism-wallpaper-root,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wallpaper-root,body[data-has-browser-hole="true"] #ag-prism-wp-split-curtain,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-split-curtain,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-split-curtain,body[data-has-browser-hole="true"] #ag-prism-wp-plaque,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-plaque,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-plaque{display:none !important;visibility:hidden !important;opacity:0 !important;}',
  ];

  const exported = { STAGE_CSS_RULES };
  G.__agPrismWpOpticsCssStages = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssStages = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
