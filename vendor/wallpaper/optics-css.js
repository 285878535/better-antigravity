// Obsidian Prism - Channel 7 v5 Optical Base Stylesheet & DOM Constants Module (Part 1)
// Strictly 100% pure ASCII, 0 pseudo-has, 0 stepped keyframes, 0 oklch color-mix,
// 0 broken body-attr dead rules, 0 <=4-char CSS custom properties, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const stagesMod =
    G.__agPrismWpOpticsCssStages ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsCssStages) ||
    (typeof require === 'function' ? (() => { try { return require('./optics-css-stages.js'); } catch { return null; } })() : null);
  const theaterMod =
    G.__agPrismWpOpticsCssTheater ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsCssTheater) ||
    (typeof require === 'function' ? (() => { try { return require('./optics-css-theater.js'); } catch { return null; } })() : null);
  const surfacesMod =
    G.__agPrismWpOpticsCssSurfaces ||
    (typeof window !== 'undefined' && window.__agPrismWpOpticsCssSurfaces) ||
    (typeof require === 'function' ? (() => { try { return require('./optics-css-surfaces.js'); } catch { return null; } })() : null);

  const WALLPAPER_ROOT_ID = 'ag-prism-wallpaper-root';
  const WALLPAPER_STYLE_ID = 'ag-prism-wallpaper-css';
  const WALLPAPER_VARS_STYLE_ID = 'ag-prism-wp-vars-css';
  const WALLPAPER_SPLIT_ID = 'ag-prism-wp-split-curtain';
  const WALLPAPER_PLAQUE_ID = 'ag-prism-wp-plaque';
  const WALLPAPER_FG_CANVAS_ID = (theaterMod && theaterMod.THEATER_ELEMENT_IDS && theaterMod.THEATER_ELEMENT_IDS.FG_CANVAS_ID) || 'ag-prism-wp-fg-canvas';
  const WALLPAPER_HITL_RIM_ID = (theaterMod && theaterMod.THEATER_ELEMENT_IDS && theaterMod.THEATER_ELEMENT_IDS.HITL_RIM_ID) || 'ag-prism-wp-hitl-rim';
  const WALLPAPER_RIPPLE_RING_ID = (theaterMod && theaterMod.THEATER_ELEMENT_IDS && theaterMod.THEATER_ELEMENT_IDS.RIPPLE_RING_ID) || 'ag-prism-wp-ripple-ring';
  const THEATER_ACT_ATTR = (theaterMod && theaterMod.THEATER_ACT_ATTR) || 'data-ag-wp-act';
  const THEATER_DEPTH_ATTR = (theaterMod && theaterMod.THEATER_DEPTH_ATTR) || 'data-ag-wp-depth-sandwich';
  const THEATER_RIPPLE_ATTR = (theaterMod && theaterMod.THEATER_RIPPLE_ATTR) || 'data-ag-wp-ripple';
  const THEATER_MOOD_ATTR = (theaterMod && theaterMod.THEATER_MOOD_ATTR) || 'data-ag-wp-mood';
  const THEATER_HTML_ATTRS = Array.isArray(theaterMod && theaterMod.THEATER_HTML_ATTRS)
    ? theaterMod.THEATER_HTML_ATTRS.slice()
    : [THEATER_ACT_ATTR, THEATER_DEPTH_ATTR, THEATER_RIPPLE_ATTR, THEATER_MOOD_ATTR];
  const WALLPAPER_HTML_ATTR = 'data-ag-prism-wallpaper';
  const WALLPAPER_HOLE_ATTR = 'data-ag-prism-wallpaper-hole';
  const WALLPAPER_PEEK_ATTR = 'data-ag-prism-wp-peek';
  const WALLPAPER_SPLIT_ATTR = 'data-ag-prism-wp-split';
  const WALLPAPER_RIM_ATTR = 'data-ag-prism-wp-rim';
  const WALLPAPER_STAGE_ATTR = 'data-ag-prism-wp-stage';
  const WALLPAPER_SCENE_ATTR = 'data-ag-prism-wp-scene';
  const WALLPAPER_NARROW_ATTR = 'data-ag-prism-wp-narrow';
  const WALLPAPER_GRAIN_ATTR = 'data-ag-prism-wp-grain';
  const WALLPAPER_BREATH_ATTR = 'data-ag-prism-wp-breath';
  const WALLPAPER_AP_RIGHT_ATTR = 'data-ag-prism-wp-ap-right';
  const WALLPAPER_AP_SIDE_ATTR = 'data-ag-prism-wp-ap-side';
  const WALLPAPER_CURATED_ATTR = 'data-ag-prism-wp-curated';
  const WALLPAPER_PAPER_VEIL_ATTR = 'data-ag-prism-wp-paper-veil';
  const WALLPAPER_BRAND_ATTR = 'data-ag-prism-wp-brand';
  const WALLPAPER_AMB_ATTR = 'data-ag-prism-wp-amb';
  const WALLPAPER_CURTAIN_ATTR = 'data-ag-prism-wp-curtain';
  const WALLPAPER_FOCUS_ATTR = 'data-ag-prism-wp-focus';
  const WALLPAPER_SURFACE_ATTR = 'data-ag-wp-surface';
  const WALLPAPER_DOCK_OPEN_ATTR = 'data-ag-dock-open';
  const WALLPAPER_ADAPTIVE_TINT_ATTR = 'data-ag-wp-adaptive-tint';
  const WALLPAPER_TINT_ATTR = 'data-ag-wp-tint';
  const WALLPAPER_PERSONA_ATTR = 'data-ag-wp-persona';
  const WALLPAPER_MONO_ATTR = 'data-ag-wp-mono';
  const WALLPAPER_ADMIRE_ATTR = 'data-ag-wp-admire';
  const SURFACE_HTML_ATTRS = Array.isArray(surfacesMod && surfacesMod.SURFACE_HTML_ATTRS)
    ? surfacesMod.SURFACE_HTML_ATTRS.slice()
    : [WALLPAPER_DOCK_OPEN_ATTR, WALLPAPER_ADAPTIVE_TINT_ATTR, WALLPAPER_TINT_ATTR, WALLPAPER_PERSONA_ATTR, WALLPAPER_MONO_ATTR, WALLPAPER_ADMIRE_ATTR];

  const HTML_ATTRS = [
    WALLPAPER_HTML_ATTR,
    WALLPAPER_HOLE_ATTR,
    WALLPAPER_PEEK_ATTR,
    WALLPAPER_SPLIT_ATTR,
    WALLPAPER_RIM_ATTR,
    WALLPAPER_STAGE_ATTR,
    WALLPAPER_SCENE_ATTR,
    WALLPAPER_NARROW_ATTR,
    WALLPAPER_GRAIN_ATTR,
    WALLPAPER_BREATH_ATTR,
    WALLPAPER_AP_RIGHT_ATTR,
    WALLPAPER_AP_SIDE_ATTR,
    WALLPAPER_CURATED_ATTR,
    WALLPAPER_PAPER_VEIL_ATTR,
    WALLPAPER_BRAND_ATTR,
    WALLPAPER_AMB_ATTR,
    WALLPAPER_CURTAIN_ATTR,
    WALLPAPER_FOCUS_ATTR,
    WALLPAPER_SURFACE_ATTR,
    ...SURFACE_HTML_ATTRS,
    ...THEATER_HTML_ATTRS,
  ];

  const NO_TR_ATTRS = [
    ['translate', 'no'],
    ['data-no-translate', 'true'],
    ['data-ag-localization-skip', 'true'],
    ['data-agy-no-translate', 'true'],
    ['data-antigravity-zh-skip', '1'],
    ['data-ag-no-i18n', ''],
  ];

  function markNoTrOwned(el) {
    if (el && typeof el.setAttribute === 'function') {
      for (let i = 0; i < NO_TR_ATTRS.length; i++) {
        el.setAttribute(NO_TR_ATTRS[i][0], NO_TR_ATTRS[i][1]);
      }
      el.setAttribute('data-ag-owned', '1');
    }
    return el;
  }

  // Selector builders: all wp/cs state predicates live strictly on html BEFORE body.
  const WP_ACTIVE = 'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])';
  const WP_BODY = '>body:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const wpSafe = (htmlPreds = '') => `${WP_ACTIVE}${htmlPreds}${WP_BODY}`;
  const wpNoPeek = (htmlPreds = '') => `${WP_ACTIVE}:not([data-ag-prism-wp-peek="1"])${htmlPreds}${WP_BODY}`;

  const WP_SAFE = wpSafe();
  const WP_NO_PEEK = wpNoPeek();
  const WP_LIGHT = wpNoPeek('[data-ag-cs-theme="light"]');
  const WP_HOME = wpNoPeek('[data-ag-prism-wp-scene="home"]');
  const NO_HOLE = ':not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const MD_SCOPE = ':is([data-markdown-root],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"])';
  const MD_TBL_WRAP = ':is(.agy-md-table.md-table-frame,.md-table-host,.md-table-host>.md-table-scroll,.overflow-x-auto)';
  const GLASS_BLUR = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,108%))';
  const GLASS_BLUR_L = 'blur(var(--ag-wp-glass-blur,14px)) saturate(var(--ag-wp-glass-sat,118%))';

  const BASE_CSS_RULES = [
    // Houdini @property (inherits:false): isolate 6 core wallpaper vars to root/media/dim without whole-DOM style recalc
    '@property --ag-prism-wp-opacity{syntax:"<number>";inherits:false;initial-value:0.28}',
    '@property --ag-prism-wp-blur{syntax:"<length>";inherits:false;initial-value:4px}',
    '@property --ag-prism-wp-filter{syntax:"*";inherits:false;initial-value:blur(4px)}',
    '@property --ag-prism-wp-blur-pad{syntax:"<length>";inherits:false;initial-value:0px}',
    '@property --ag-prism-wp-dim{syntax:"<number>";inherits:false;initial-value:0.12}',
    '@property --ag-prism-wp-fit{syntax:"cover | contain";inherits:false;initial-value:cover}',

    // Root wallpaper canvas & media stage (lightweight global dim veil preserves crisp vibrant artwork)
    '#ag-prism-wallpaper-root{position:fixed;inset:0;z-index:-1;background:var(--body-background,var(--background,#0B0B0E));pointer-events:none;overflow:hidden;contain:strict;opacity:0;visibility:hidden;transition:opacity 240ms ease;}',
    'html[data-ag-prism-wallpaper="on"] #ag-prism-wallpaper-root{opacity:1;visibility:visible;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-cs-motion="off"] #ag-prism-wallpaper-root{transition:none !important;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-stage{position:absolute;inset:calc(-1 * var(--ag-prism-wp-blur-pad,0px));width:calc(100% + 2 * var(--ag-prism-wp-blur-pad,0px));height:calc(100% + 2 * var(--ag-prism-wp-blur-pad,0px));z-index:0;transform:translate3d(0,0,0);will-change:transform;transition:transform 260ms cubic-bezier(0.22,1,0.36,1);pointer-events:none;}',
    'html[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-stage{transition:none !important;transform:none !important;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-media{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--ag-prism-wp-fit,cover);object-position:var(--ag-prism-wp-obj-pos,center);opacity:var(--ag-prism-wp-media-opacity,var(--ag-prism-wp-opacity,1));filter:var(--ag-prism-wp-filter,blur(4px));transform:translateZ(0);pointer-events:none;user-select:none;display:block;transition:opacity 350ms cubic-bezier(0.22,1,0.36,1),filter 350ms cubic-bezier(0.22,1,0.36,1),object-position 350ms cubic-bezier(0.22,1,0.36,1);}',
    '#ag-prism-wallpaper-root .ag-prism-wp-fx{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-dim{position:absolute;inset:0;z-index:1;pointer-events:none;background-color:rgba(var(--ag-wp-glass-rgb,var(--ag-prism-wp-scrim-rgb,18,20,28)),var(--ag-wp-dim-alpha,var(--ag-prism-wp-dim,0.12)));transition:opacity 350ms cubic-bezier(0.22,1,0.36,1),background-color 350ms cubic-bezier(0.22,1,0.36,1);}',
    'html[data-ag-cs-theme="light"] #ag-prism-wallpaper-root .ag-prism-wp-dim,html>body:is(.theme-light,.light-theme,.light) #ag-prism-wallpaper-root .ag-prism-wp-dim{background-color:rgba(247,249,252,var(--ag-wp-light-veil-a,0.54)) !important;}',
    '#ag-prism-wallpaper-root .ag-prism-wp-grain{position:absolute;inset:0;z-index:1;pointer-events:none;opacity:0;background-repeat:repeat;background-size:128px 128px;mix-blend-mode:normal;transition:opacity 300ms ease;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-prism-wp-grain="1"]:not([data-ag-cs-theme="light"]):not([data-ag-prism-wp-peek="1"]) #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0.75;}',
    'html[data-ag-cs-theme="light"] #ag-prism-wallpaper-root .ag-prism-wp-grain,html>body:is(.theme-light,.light-theme,.light) #ag-prism-wallpaper-root .ag-prism-wp-grain{opacity:0 !important;}',

    // Antigravity v2.34+ dark/light outer shell & nested .agy-sheet flex-1 penetration (Issue #59 compatibility layer)
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) :is(.agy-shell,.agy-inset-shell,.agy-sheet,[data-ag-cs-home-sheet="1"],[data-main-content-body]):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background:transparent !important;background-color:transparent !important;}',
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col,html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col>div.flex-1.min-w-0.h-full{background:transparent !important;background-color:transparent !important;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-cs-theme="light"]:not([data-ag-prism-wallpaper-hole="1"]) :is(.agy-shell,.agy-inset-shell,.agy-sheet,[data-ag-cs-home-sheet="1"],[data-main-content-body]):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]),html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])>body:is(.theme-light,.light-theme,.light) :is(.agy-shell,.agy-inset-shell,.agy-sheet,[data-ag-cs-home-sheet="1"],[data-main-content-body]):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background:transparent !important;background-color:transparent !important;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-cs-theme="light"]:not([data-ag-prism-wallpaper-hole="1"]) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col,html[data-ag-prism-wallpaper="on"][data-ag-cs-theme="light"]:not([data-ag-prism-wallpaper-hole="1"]) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col>div.flex-1.min-w-0.h-full,html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])>body:is(.theme-light,.light-theme,.light) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col,html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])>body:is(.theme-light,.light-theme,.light) .agy-sheet:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])>div.flex-1.min-h-0.flex.flex-col>div.flex-1.min-w-0.h-full{background:transparent !important;background-color:transparent !important;}',

    // Stage-less L0 fallback scrims (active briefly before L1 stage attribute arrives; L1 smoked-glass stage takes over immediately)
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage]) :is(aside,[data-testid="sidebar-split"]>div:first-child,.agy-shell .bg-sidebar):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background-color:rgba(var(--ag-wp-glass-rgb,22,26,36),var(--ag-wp-glass-side-a,0.72)) !important;}',
    'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage]) [data-ag-cs-conv-seat="1"]:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background-color:color-mix(in srgb,var(--background,#0B0B0E) var(--ag-prism-wp-conv-scrim,52%),transparent) !important;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-cs-theme="light"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage]) :is(aside,[data-testid="sidebar-split"]>div:first-child,.agy-shell .bg-sidebar):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]),html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage])>body:is(.theme-light,.light-theme,.light) :is(aside,[data-testid="sidebar-split"]>div:first-child,.agy-shell .bg-sidebar):not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background-color:rgba(var(--ag-wp-glass-rgb,246,245,242),var(--ag-wp-glass-side-a,0.52)) !important;}',
    'html[data-ag-prism-wallpaper="on"][data-ag-cs-theme="light"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage]) [data-ag-cs-conv-seat="1"]:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]),html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-stage])>body:is(.theme-light,.light-theme,.light) [data-ag-cs-conv-seat="1"]:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"]){background-color:color-mix(in srgb,var(--background,#F4F7FB) var(--ag-prism-wp-conv-scrim,66%),transparent) !important;}',

    // Structural outer shells strictly 100% transparent & nested .bg-sidebar / .agy-home deduplication
    `${WP_SAFE}{background-color:transparent !important;background-image:none !important;}`,
    `${WP_SAFE} :is(.agy-shell,.agy-inset-shell,.agy-sheet,[data-main-content-body],[data-testid="sidebar-split"],[data-testid="sidebar-split"]>div:first-child)${NO_HOLE}{background-color:transparent !important;background-image:none !important;transition:opacity 280ms ease,margin 420ms cubic-bezier(0.16,1,0.3,1),border-radius 420ms cubic-bezier(0.16,1,0.3,1),box-shadow 420ms cubic-bezier(0.16,1,0.3,1);}`,
    `${WP_SAFE} :is(aside,.agy-shell div.bg-sidebar:not(.shrink-0),.agy-shell aside.bg-sidebar)${NO_HOLE}{background-color:rgba(var(--ag-wp-glass-rgb,22,26,36),var(--ag-wp-glass-side-a,0.54)) !important;background-image:none !important;}`,
    `${WP_SAFE} [data-testid="sidebar-split"]>div:first-child:not(.bg-sidebar)${NO_HOLE}{background-color:transparent !important;background-image:none !important;}`,
    `${WP_SAFE} .agy-shell :is(aside,.bg-sidebar) :is(aside,.bg-sidebar):not([data-testid="title-menu-bar"])${NO_HOLE}{background-color:transparent !important;background-image:none !important;}`,
    `${WP_SAFE} :is([data-testid="pinned-section-header"],[data-testid="pinned-section-header"].bg-sidebar,[data-testid="section-header"].bg-sidebar)${NO_HOLE}{background-color:transparent !important;background-image:none !important;}`,
    // Eliminate solid black shell-canvas backing blocks on right side of pane titlebar toolbar, inset-shell aux toggle, right-cluster fade & browser-hole ancestor
    `${WP_SAFE} :is([data-testid="pane-titlebar-toolbar"]>div.absolute.right-0,[data-testid="pane-titlebar-toolbar"] [class*="shell-canvas"],[data-testid="pane-titlebar-toolbar"]>div>div,[data-testid="right-cluster-fade"],.agy-inset-shell [data-testid="right-cluster-fade"],[data-testid="pane-titlebar-toolbar"] div.right-full,[data-testid="pane-titlebar-toolbar"] [class*="right-full"],.agy-inset-shell div.right-full,.agy-inset-shell>div.absolute.right-0,.agy-inset-shell>div.absolute.right-0>div,.agy-inset-shell>div.absolute.right-0 [class*="shell-canvas"],div.browser-hole-ancestor[class*="shell-canvas"])${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;box-shadow:none !important;}`,

    // Home sheet & deduplication (clean showcase, ultra-light radial glow around center prompt)
    `${WP_HOME} :is([data-ag-cs-home-sheet="1"],.agy-home)${NO_HOLE}{background-color:transparent !important;background-image:radial-gradient(54% 46% at 50% 48%,rgba(var(--ag-wp-glass-rgb,22,26,36),0.26) 0%,rgba(var(--ag-wp-glass-rgb,22,26,36),0.08) 58%,transparent 100%) !important;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),background-color 420ms cubic-bezier(0.16,1,0.3,1);}`,
    `${WP_LIGHT}[data-ag-prism-wp-scene="home"] :is([data-ag-cs-home-sheet="1"],.agy-home)${NO_HOLE}{background-image:radial-gradient(54% 46% at 50% 48%,rgba(var(--ag-wp-glass-rgb,246,245,242),0.24) 0%,rgba(var(--ag-wp-glass-rgb,246,245,242),0.07) 58%,transparent 100%) !important;}`,
    `${WP_HOME} [data-ag-cs-home-sheet="1"] .agy-home${NO_HOLE}{background-color:transparent !important;background-image:none !important;}`,

    // Conversation seat baseline + remove host top mask, theme home wallpaper & Home .ag-cs-ripple-host (saves 1 WebGL2 GPU stream)
    `${WP_SAFE} [data-ag-cs-conv-seat="1"]${NO_HOLE}{background-color:transparent !important;background-image:none !important;transition:opacity 420ms cubic-bezier(0.16,1,0.3,1),background-color 420ms cubic-bezier(0.16,1,0.3,1);}`,
    `${WP_ACTIVE} [data-testid="conversation-view"]::before{display:none !important;background-image:none !important;background-color:transparent !important;}`,
    `${WP_ACTIVE} [data-testid="plugin-theme-home-wallpaper"],${WP_ACTIVE} .ag-cs-ripple-host,${WP_HOME} .agy-home .ag-cs-ripple-host{display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important;}`,

    // Unified Smoked-Glass Floating Material: Composer Input Pod & Overview / Home Studio Floating Cards (overview-shell surface lives on ::before)
    `${WP_NO_PEEK} .surface-composer-card${NO_HOLE}{border-radius:14px !important;background-color:rgba(var(--ag-wp-glass-rgb,22,26,36),var(--ag-wp-glass-input-a,0.74)) !important;background-image:none !important;backdrop-filter:${GLASS_BLUR} !important;-webkit-backdrop-filter:${GLASS_BLUR} !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.10)),0 10px 28px -12px rgba(0,0,0,0.36) !important;transition:background-color 320ms ease,border-color 260ms ease,box-shadow 320ms ease !important;}`,
    `${WP_LIGHT} .surface-composer-card${NO_HOLE}{background-color:rgba(var(--ag-wp-glass-rgb,246,245,242),var(--ag-wp-glass-input-a,0.66)) !important;background-image:none !important;backdrop-filter:blur(18px) saturate(118%) !important;-webkit-backdrop-filter:blur(18px) saturate(118%) !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.78)),0 8px 24px -10px rgba(15,23,42,0.12) !important;}`,
    `${WP_NO_PEEK} .ag-cs-home-panel${NO_HOLE}{border-radius:14px !important;background-color:rgba(var(--ag-wp-glass-rgb,22,26,36),var(--ag-wp-glass-aux-a,0.72)) !important;background-image:none !important;backdrop-filter:${GLASS_BLUR} !important;-webkit-backdrop-filter:${GLASS_BLUR} !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.10)),0 16px 40px -14px rgba(0,0,0,0.44) !important;}`,
    `${WP_LIGHT} .ag-cs-home-panel${NO_HOLE}{background-color:rgba(var(--ag-wp-glass-rgb,246,245,242),var(--ag-wp-glass-aux-a,0.58)) !important;background-image:none !important;backdrop-filter:${GLASS_BLUR_L} !important;-webkit-backdrop-filter:${GLASS_BLUR_L} !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.78)),0 10px 28px -12px rgba(15,23,42,0.14) !important;}`,
    `${WP_NO_PEEK} [data-ag-cs-overview-shell="1"]${NO_HOLE}{border-radius:14px !important;background:transparent !important;background-color:transparent !important;background-image:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.10)),0 16px 40px -14px rgba(0,0,0,0.44) !important;}`,
    `${WP_LIGHT} [data-ag-cs-overview-shell="1"]${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;backdrop-filter:none !important;-webkit-backdrop-filter:none !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.78)),0 10px 28px -12px rgba(15,23,42,0.14) !important;}`,
    `${WP_NO_PEEK} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_NO_PEEK} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(var(--ag-wp-glass-rgb,22,26,36),var(--ag-wp-glass-aux-a,0.72)) !important;background-image:none !important;backdrop-filter:${GLASS_BLUR} !important;-webkit-backdrop-filter:${GLASS_BLUR} !important;}`,
    `${WP_LIGHT} [data-ag-cs-overview-shell="1"]${NO_HOLE}::before,${WP_LIGHT} [data-ag-cs-overview-shell="1"][data-ag-overview-running="1"]${NO_HOLE}::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background-color:rgba(var(--ag-wp-glass-rgb,246,245,242),var(--ag-wp-glass-aux-a,0.58)) !important;background-image:none !important;backdrop-filter:${GLASS_BLUR_L} !important;-webkit-backdrop-filter:${GLASS_BLUR_L} !important;}`,

    // Cohesive Inner Surface Cards (bubbles, artifacts, plans - harmonised smoked elevation without nested blur overhead)
    `${WP_NO_PEEK} :is([data-testid="user-message-bubble"],.agy-user-bubble)${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,24,27,36),0.66) !important;background-image:none !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.09)),var(--ag-prism-wp-shadow,0 2px 10px -4px rgba(0,0,0,0.28)) !important;transition:background-color 320ms ease,border-color 260ms ease,box-shadow 320ms ease !important;}`,
    `${WP_LIGHT} :is([data-testid="user-message-bubble"],.agy-user-bubble)${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,255,255,255),0.60) !important;background-image:none !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.78)),var(--ag-prism-wp-shadow,0 2px 8px -2px rgba(15,23,42,0.08)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="changed-files-card-header"]+div>div,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="queued-messages-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[data-testid="cleared-step-notice"])${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,24,27,36),0.64) !important;background-image:none !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.09)),var(--ag-prism-wp-shadow,0 2px 10px -4px rgba(0,0,0,0.28)) !important;}`,
    `${WP_LIGHT} :is([data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card,[data-testid="changed-files-card-header"]+div>div,[data-testid="running-items-panel"],[data-testid="step-plan-card"],[data-testid="step-plan"],[data-testid="queued-messages-card"],[data-testid="interaction-takeover-card"],.agy-takeover-frame,[data-testid="cleared-step-notice"])${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,255,255,255),0.64) !important;background-image:none !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.78)),var(--ag-prism-wp-shadow,0 2px 8px -2px rgba(15,23,42,0.08)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="artifact-card"],[data-testid="bubble-artifact-card"],.artifact-card):hover${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l3-rgb,28,32,42),0.76) !important;border-color:var(--ag-prism-wp-border-strong,rgba(255,255,255,0.16)) !important;}`,
    `${WP_NO_PEEK} [data-testid="changed-files-card"]${NO_HOLE}{border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;}`,

    // Code blocks: near-neutral C<=0.008 background preserving syntax highlighting untouched
    `${WP_NO_PEEK} :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) pre:not([data-ag-cs-rich-pre="1"])${NO_HOLE},${WP_NO_PEEK} :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) pre>div:is(.border,.bg-muted)${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-code-rgb,15,15,19),var(--ag-prism-wp-code-alpha,0.88)) !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.08)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) pre>div>:is([data-ag-cs-code-sticky="1"],div.border-b:first-child)${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-code-head-rgb,21,21,26),0.92) !important;border-bottom-width:1px !important;border-bottom-style:solid !important;border-bottom-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;}`,

    // Markdown tables: eliminate opaque solid brick backing (dark light-smoked / light airy watercolor)
    `${WP_NO_PEEK} ${MD_SCOPE} ${MD_TBL_WRAP}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;box-shadow:none !important;border-color:rgba(255,255,255,0.10) !important;}`,
    `${WP_NO_PEEK} ${MD_SCOPE} :is(table,table.md-table-el)${NO_HOLE}{background-color:rgba(11,14,20,0.46) !important;border-color:rgba(255,255,255,0.10) !important;box-shadow:none !important;}`,
    `${WP_NO_PEEK} ${MD_SCOPE} table thead${NO_HOLE}{background-color:rgba(16,20,30,0.58) !important;}`,
    `${WP_NO_PEEK} ${MD_SCOPE} :is(tbody,tr,th,td,thead th)${NO_HOLE}{background:transparent !important;background-color:transparent !important;border-color:rgba(255,255,255,0.10) !important;}`,
    `${WP_NO_PEEK} ${MD_SCOPE} table tbody tr:hover td${NO_HOLE}{background-color:rgba(255,255,255,0.05) !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} ${MD_TBL_WRAP}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;box-shadow:none !important;border-color:rgba(23,28,38,0.12) !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} :is(table,table.md-table-el)${NO_HOLE}{background-color:rgba(248,250,253,0.26) !important;border-color:rgba(23,28,38,0.12) !important;box-shadow:none !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} table thead${NO_HOLE}{background-color:rgba(235,240,248,0.38) !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} :is(tbody,tr,th,td,thead th)${NO_HOLE}{background:transparent !important;background-color:transparent !important;border-color:rgba(23,28,38,0.12) !important;color:#171C26 !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} table tbody tr:hover td${NO_HOLE}{background-color:rgba(235,240,248,0.28) !important;}`,

    // Dividers, Sidebar Rows, Thinking Collapsibles & Scrollbars (adaptive-tint owns tinted selected row)
    `${WP_NO_PEEK} [data-testid="tiling-splitter"]${NO_HOLE}{background-color:var(--ag-wp-glass-border,rgba(255,255,255,0.10)) !important;opacity:1 !important;}`,
    `${wpNoPeek(':not([data-ag-wp-adaptive-tint="1"])')} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(255,255,255,0.09) !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.10)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.09)) !important;}`,
    `${wpNoPeek('[data-ag-cs-theme="light"]:not([data-ag-wp-adaptive-tint="1"])')} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row)[data-selected="true"]${NO_HOLE}{background-color:rgba(255,255,255,0.48) !important;border-color:var(--ag-wp-glass-border,rgba(18,22,30,0.10)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row):hover:not([data-selected="true"])${NO_HOLE},${WP_NO_PEEK} :is([data-testid="new-conversation-button"],[data-testid="automations-button"],button[data-testid="project-header"]):hover${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,24,27,36),0.48) !important;}`,
    // Transparent sidebar hover actions & right-end title mask fade (dark + light)
    `${WP_NO_PEEK} :is(.agy-sidebar-row,[data-testid="conversation-row-history"]) .agy-row-actions${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;box-shadow:none !important;}`,
    `${WP_NO_PEEK} :is(.agy-sidebar-row,[data-testid="conversation-row-history"]) .agy-row-actions${NO_HOLE}::before,${WP_NO_PEEK} .agy-sidebar-row .agy-row-shortcut-badge${NO_HOLE}::before{background:none !important;background-image:none !important;content:none !important;display:none !important;}`,
    `${WP_NO_PEEK} :is(.agy-sidebar-row,[data-testid="conversation-row-history"]):is(:hover,:focus-within) .truncate${NO_HOLE}{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 76px),transparent calc(100% - 8px)) !important;mask-image:linear-gradient(to right,#000 calc(100% - 76px),transparent calc(100% - 8px)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,24,27,36),0.42) !important;border-width:1px !important;border-style:solid !important;border-color:var(--ag-wp-glass-border,rgba(255,255,255,0.09)) !important;box-shadow:inset 0 1px 0 0 var(--ag-wp-glass-rim,rgba(255,255,255,0.07)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"]):hover${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l3-rgb,28,32,42),0.64) !important;border-color:var(--ag-prism-wp-border-strong,rgba(255,255,255,0.16)) !important;}`,
    `${WP_NO_PEEK} [data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div${NO_HOLE}{border-left-color:var(--ag-prism-wp-border-strong,rgba(255,255,255,0.16)) !important;background-color:rgba(var(--ag-prism-wp-l1-rgb,18,21,28),0.32) !important;border-radius:0 8px 8px 0 !important;}`,
    `${WP_NO_PEEK} :is([data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])+div :is(div[aria-expanded],button[aria-expanded]:not([data-testid])):hover${NO_HOLE}{background-color:rgba(var(--ag-prism-wp-l2-rgb,24,27,36),0.48) !important;}`,
    `${WP_NO_PEEK} [data-testid="overlay-scrollbar"]${NO_HOLE}{background-color:transparent !important;}`,
    `${WP_NO_PEEK} :is([data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"],[data-testid="horizontal-scrollbar-thumb"])${NO_HOLE}{background-color:var(--ag-prism-wp-divider,rgba(255,255,255,0.16)) !important;}`,
    `${WP_NO_PEEK} :is([data-testid="overlay-scrollbar"]:hover [data-testid="overlay-scrollbar-thumb"],[data-testid="overlay-scrollbar"][data-expanded="true"] [data-testid="overlay-scrollbar-thumb"],[data-testid="vertical-scrollbar-thumb"]:hover,[data-testid="horizontal-scrollbar-thumb"]:hover)${NO_HOLE}{background-color:var(--ag-prism-wp-border-strong,rgba(255,255,255,0.26)) !important;}`,
    `${WP_NO_PEEK} ::-webkit-scrollbar-track{background-color:transparent !important;}`,
    `${WP_NO_PEEK} ::-webkit-scrollbar-thumb{background-color:var(--ag-prism-wp-divider,rgba(255,255,255,0.16)) !important;}`,
    `${WP_NO_PEEK} ::-webkit-scrollbar-thumb:hover{background-color:var(--ag-prism-wp-border-strong,rgba(255,255,255,0.26)) !important;}`,
    '.ag-prism-wp-sliders{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px 18px;padding-top:2px;width:100%;}',
    '.ag-prism-wp-slider-item{display:flex;flex-direction:column;gap:5px;min-width:0;}',
    '.ag-prism-wp-slider-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--muted-foreground);}',
    '.ag-prism-wp-slider-val{font-family:var(--ag-cs-mono-stack,ui-monospace,monospace);font-size:11px;font-variant-numeric:tabular-nums;color:var(--foreground);font-weight:500;padding:1px 6px;border-radius:5px;background:var(--ag-cs-pill-bg,rgba(128,128,128,0.10));border:1px solid var(--ag-cs-border-1,rgba(128,128,128,0.18));}',
    '.ag-prism-wp-range{width:100%;margin:0;accent-color:var(--primary,#669DF6);cursor:pointer;height:18px;}',
  ];

  const STAGE_RULES = Array.isArray(stagesMod && stagesMod.STAGE_CSS_RULES) ? stagesMod.STAGE_CSS_RULES : [];
  const THEATER_RULES = Array.isArray(theaterMod && theaterMod.THEATER_CSS_LIST)
    ? theaterMod.THEATER_CSS_LIST
    : (theaterMod && typeof theaterMod.THEATER_CSS_RULES === 'string' && theaterMod.THEATER_CSS_RULES ? [theaterMod.THEATER_CSS_RULES] : []);
  const SURFACE_RULES = Array.isArray(surfacesMod && surfacesMod.SURFACE_CSS_RULES) ? surfacesMod.SURFACE_CSS_RULES : [];
  const THEATER_BRIDGE_RULES = [
    `${WP_ACTIVE}[data-ag-prism-wp-peek="1"] #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1 !important;filter:none !important;animation:none !important;}`,
    'html.no-transitions #ag-prism-wallpaper-root,html.no-transitions #ag-prism-wallpaper-root *,html.no-transitions .agy-shell,html.no-transitions .agy-sheet,html.no-transitions .bg-sidebar{transition:none !important;}',
    'html.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions.no-transitions :is(#ag-prism-wallpaper-root,#ag-prism-wallpaper-root *,.agy-shell,.agy-inset-shell,.agy-sheet,.bg-sidebar,div.shrink-0.flex.bg-sidebar,[data-testid="title-menu-bar"],[data-testid="sidebar-split"]>div:first-child,[data-ag-cs-conv-seat="1"],[data-ag-cs-conv-seat="1"]::before,[data-ag-cs-conv-seat="1"]::after,[data-testid="aux-pane-split"]>div:last-child,.surface-composer-card,[data-testid="user-message-bubble"],.agy-user-bubble,#ag-prism-wp-plaque){transition:none !important;}',
  ];
  const WALLPAPER_CSS = BASE_CSS_RULES.concat(STAGE_RULES, THEATER_RULES, SURFACE_RULES, THEATER_BRIDGE_RULES).join('\n');

  const CSS_VARS = [
    '--ag-prism-wp-opacity',
    '--ag-prism-wp-media-opacity',
    '--ag-prism-wp-blur',
    '--ag-prism-wp-filter',
    '--ag-prism-wp-blur-pad',
    '--ag-prism-wp-dim',
    '--ag-prism-wp-fit',
    '--ag-prism-wp-scrim-rgb',
    '--ag-prism-wp-sidebar-rgb',
    '--ag-prism-wp-tint-rgb',
    '--ag-prism-wp-rim-rgb',
    '--ag-prism-wp-reading-alpha',
    '--ag-prism-wp-sidebar-alpha',
    '--ag-prism-wp-home-alpha',
    '--ag-prism-wp-shell-alpha',
    '--ag-prism-wp-split-x',
    '--ag-prism-wp-px',
    '--ag-prism-wp-py',
    '--ag-prism-wp-scale',
    '--ag-prism-wp-l0',
    '--ag-prism-wp-l1',
    '--ag-prism-wp-l2',
    '--ag-prism-wp-l3',
    '--ag-prism-wp-l4',
    '--ag-prism-wp-l0-rgb',
    '--ag-prism-wp-l1-rgb',
    '--ag-prism-wp-l2-rgb',
    '--ag-prism-wp-l3-rgb',
    '--ag-prism-wp-l4-rgb',
    '--ag-prism-wp-code-bg',
    '--ag-prism-wp-code-rgb',
    '--ag-prism-wp-code-head-rgb',
    '--ag-prism-wp-border',
    '--ag-prism-wp-border-strong',
    '--ag-prism-wp-divider',
    '--ag-prism-wp-rim-top',
    '--ag-prism-wp-shadow',
    '--ag-prism-wp-island-shadow',
    '--ag-prism-wp-surf-alpha',
    '--ag-prism-wp-comp-alpha',
    '--ag-prism-wp-code-alpha',
    '--ag-prism-wp-focal-x',
    '--ag-prism-wp-focal-y',
    '--ag-prism-wp-obj-pos',
    '--ag-prism-wp-col-left',
    '--ag-prism-wp-col-right',
    '--ag-prism-wp-col-width',
    '--ag-prism-wp-melt-bg',
    '--ag-prism-wp-sidebar-melt',
    '--ag-prism-wp-ap-l',
    '--ag-prism-wp-ap-t',
    '--ag-prism-wp-ap-r',
    '--ag-prism-wp-ap-b',
    '--ag-prism-wp-ap-w',
    '--ag-prism-wp-ap-h',
    '--ag-prism-wp-sb-ap-t',
    '--ag-prism-wp-sb-ap-b',
    '--ag-prism-wp-sb-ap-h',
    '--ag-prism-wp-plaque-left',
    '--ag-prism-wp-top-guard',
    '--ag-prism-wp-local-cloud',
    '--ag-prism-wp-brand-rgb',
    '--ag-prism-wp-brand-hex',
    '--ag-prism-wp-brand-fg',
    '--ag-prism-wp-brand-soft',
    '--ag-prism-wp-brand-border',
    '--ag-prism-wp-amb-rgb',
    '--ag-prism-wp-amb-top',
    '--ag-prism-wp-amb-rim',
    '--ag-prism-wp-focus-media-opacity',
    '--ag-wp-glass-rgb',
    '--ag-wp-glass-rim',
    '--ag-wp-glass-border',
    '--ag-wp-glass-blur',
    '--ag-wp-glass-sat',
    '--ag-wp-glass-read-a',
    '--ag-wp-glass-side-a',
    '--ag-wp-glass-top-a',
    '--ag-wp-glass-aux-a',
    '--ag-wp-glass-input-a',
    '--ag-wp-dim-alpha',
    '--ag-wp-prism-0',
    '--ag-wp-prism-1',
    '--ag-wp-prism-2',
    '--ag-wp-prism-3',
    '--ag-wp-prism-0-rgb',
    '--ag-wp-prism-1-rgb',
    '--ag-wp-prism-2-rgb',
    '--ag-wp-prism-3-rgb',
    '--ag-wp-titlebar-overlay-bg',
    '--ag-wp-titlebar-overlay-rgb',
    '--ag-wp-titlebar-overlay-fg',
    '--ag-wp-washi-rgb',
    '--ag-wp-light-veil-a',
  ];

  const exported = {
    WALLPAPER_ROOT_ID,
    WALLPAPER_STYLE_ID,
    WALLPAPER_VARS_STYLE_ID,
    WALLPAPER_SPLIT_ID,
    WALLPAPER_PLAQUE_ID,
    WALLPAPER_FG_CANVAS_ID,
    WALLPAPER_HITL_RIM_ID,
    WALLPAPER_RIPPLE_RING_ID,
    THEATER_ACT_ATTR,
    THEATER_DEPTH_ATTR,
    THEATER_RIPPLE_ATTR,
    THEATER_MOOD_ATTR,
    THEATER_HTML_ATTRS,
    WALLPAPER_HTML_ATTR,
    WALLPAPER_HOLE_ATTR,
    WALLPAPER_PEEK_ATTR,
    WALLPAPER_SPLIT_ATTR,
    WALLPAPER_RIM_ATTR,
    WALLPAPER_STAGE_ATTR,
    WALLPAPER_SCENE_ATTR,
    WALLPAPER_NARROW_ATTR,
    WALLPAPER_GRAIN_ATTR,
    WALLPAPER_BREATH_ATTR,
    WALLPAPER_AP_RIGHT_ATTR,
    WALLPAPER_AP_SIDE_ATTR,
    WALLPAPER_CURATED_ATTR,
    WALLPAPER_PAPER_VEIL_ATTR,
    WALLPAPER_BRAND_ATTR,
    WALLPAPER_AMB_ATTR,
    WALLPAPER_CURTAIN_ATTR,
    WALLPAPER_FOCUS_ATTR,
    WALLPAPER_SURFACE_ATTR,
    WALLPAPER_DOCK_OPEN_ATTR,
    WALLPAPER_ADAPTIVE_TINT_ATTR,
    WALLPAPER_TINT_ATTR,
    WALLPAPER_PERSONA_ATTR,
    WALLPAPER_MONO_ATTR,
    WALLPAPER_ADMIRE_ATTR,
    HTML_ATTRS,
    NO_TR_ATTRS,
    CSS_VARS,
    WALLPAPER_CSS,
    wpSafe,
    wpNoPeek,
    markNoTrOwned,
  };

  G.__agPrismWpOpticsCss = exported;
  if (typeof window !== 'undefined') {
    window.__agPrismWpOpticsCss = exported;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = exported;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
