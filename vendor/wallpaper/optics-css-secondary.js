// Obsidian Prism - Channel 7 L1 Secondary Stream (A2 Single-Hairline Timeline), Bare Action Bar & Scrollable Inset Trough CSS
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
  const WP_LIGHT = `${WP_ON}[data-ag-cs-theme="light"]:not([data-ag-prism-wp-peek="1"]):not([data-ag-wp-admire="1"])${BODY_NO_HOLE}`;

  const GUIDE_D = 'var(--ag-wp-prism-0-rgb,148,163,184)';
  const GUIDE_L = 'var(--ag-wp-prism-0-rgb,100,116,139)';
  const W_RGB = 'var(--ag-wp-washi-rgb,242,240,247)';
  const CODE_HEAD_L = 'var(--ag-prism-wp-code-head-rgb,232,230,240)';
  const BLUR_NONE = 'backdrop-filter:none !important;-webkit-backdrop-filter:none !important;';
  const NO_BOX = `background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:0 !important;border-left:0 !important;border-radius:0 !important;box-shadow:none !important;`;
  const DARK_SHADOW = '0 1px 2px rgba(6,8,14,0.52)';

  const MSG_TOOLBAR = ':is([data-testid="cascade-system-message-toolbar"],[data-testid="user-message-actions"])';
  const SEC_COLLAPSE = ':is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])';
  const SEC_EXPAND = ':is([data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div,[data-testid="worked-for-collapsible"][aria-expanded="true"]+div,[data-testid="tool-group-collapsible"][aria-expanded="true"]+div)';
  const STEP_MUTED_GUARD = 'div.flex.text-muted-foreground:not([data-testid="cascade-system-message-toolbar"]):not([data-testid="user-message-actions"]):not([role="toolbar"])';
  const SEC_STEP_ROW = `:is([data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>div.group.min-h-8,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>${STEP_MUTED_GUARD})`;
  const NESTED_STRIP = `:is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"],[data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div,[data-testid="worked-for-collapsible"][aria-expanded="true"]+div,[data-testid="tool-group-collapsible"][aria-expanded="true"]+div,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>div.group.min-h-8,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>${STEP_MUTED_GUARD})`;
  const STEP_CARD = ':is([data-step-index] .rounded-xl.border,[data-step-index]>div.min-w-0.grow>div.rounded-xl.border)';
  const CODE_SCOPE = ':is([data-testid="conversation-view"],[data-markdown-root],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"],[data-testid="user-message-bubble"],.agy-user-bubble,[data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div,[data-testid="worked-for-collapsible"][aria-expanded="true"]+div,[data-testid="tool-group-collapsible"][aria-expanded="true"]+div,[data-step-index] .rounded-xl.border)';
  const MD_SCOPE = ':is([data-markdown-root],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"])';
  const MD_TBL_WRAP = ':is(.agy-md-table,.agy-md-table.md-table-frame,.md-table-frame,.md-table-host,.md-table-host>.md-table-scroll)';
  const SCROLL_INSET = ':is([data-step-index] .rounded-xl.border,[data-step-index]>div.min-w-0.grow>div.rounded-xl.border,[data-step-index] pre,.ag-prism-thought-overlay,.agy-md-table,.md-table-frame,.md-table-host,.md-table-host>.md-table-scroll)';

  const SECONDARY_CSS_RULES = [
    // T1.1: Bare message action toolbars (zero box, zero left bar, zero blur; crisp icons + subtle hover)
    `${WP_NO_PEEK} ${MSG_TOOLBAR}${NO_HOLE}{${NO_BOX}}`,
    `${WP_DARK} ${MSG_TOOLBAR} :is(button,svg,span,.text-muted-foreground)${NO_HOLE}{color:#B8C3D6 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_DARK} ${MSG_TOOLBAR} button:hover${NO_HOLE}{background-color:rgba(255,255,255,0.08) !important;color:#EEF3FA !important;}`,
    `${WP_LIGHT} ${MSG_TOOLBAR} :is(button,svg,span,.text-muted-foreground)${NO_HOLE}{color:#4A5366 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${MSG_TOOLBAR} button:hover${NO_HOLE}{background-color:rgba(18,22,30,0.06) !important;color:#1A202C !important;}`,

    // T1.2: Dark A2 boxless single-hairline timeline (0 gradient boxes, 0 blur, single outer 1px guide)
    `${WP_DARK} ${SEC_COLLAPSE}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:0 !important;border-left:0 !important;border-radius:6px !important;box-shadow:none !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;transition:color 160ms ease,background-color 160ms ease !important;}`,
    `${WP_DARK} ${SEC_COLLAPSE}:hover${NO_HOLE}{background-color:rgba(255,255,255,0.05) !important;color:#F0F4FA !important;}`,
    `${WP_DARK} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#DCE3EE !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_DARK} [data-testid="thinking-collapsible-trigger"]:is([data-op-thought-state="streaming"],[data-ag-cs-spark-streaming="1"])${NO_HOLE},${WP_DARK_THINK} ${SEC_COLLAPSE}[aria-expanded="true"]${NO_HOLE}{color:#EEF3FC !important;}`,
    `${WP_DARK} ${SEC_STEP_ROW}${NO_HOLE}{${NO_BOX}color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_DARK} ${SEC_STEP_ROW} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_DARK} ${SEC_EXPAND}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left:1px solid rgba(${GUIDE_D},0.24) !important;border-radius:0 !important;box-shadow:none !important;padding-left:12px !important;margin-top:4px !important;color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground)${NO_HOLE}{color:#B8C3D6 !important;opacity:1 !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(div[aria-expanded],button[aria-expanded]:not([data-testid]),button)${NO_HOLE}{color:#DCE3EE !important;opacity:1 !important;${BLUR_NONE}}`,

    // T1.3: Light A2 boxless single-hairline timeline (0 text-shadow on light CJK, 0 boxes, single outer 1px guide)
    `${WP_LIGHT} ${SEC_COLLAPSE}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:0 !important;border-left:0 !important;border-radius:6px !important;box-shadow:none !important;color:#1E2534 !important;opacity:1 !important;text-shadow:none !important;transition:color 160ms ease,background-color 160ms ease !important;}`,
    `${WP_LIGHT} ${SEC_COLLAPSE}:hover${NO_HOLE}{background-color:rgba(18,22,30,0.06) !important;color:#111622 !important;}`,
    `${WP_LIGHT} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#1E2534 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_STEP_ROW}${NO_HOLE}{${NO_BOX}color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_STEP_ROW} :is(span,div,button,.text-muted-foreground)${NO_HOLE}{color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_EXPAND}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border-top:0 !important;border-right:0 !important;border-bottom:0 !important;border-left:1px solid rgba(${GUIDE_L},0.24) !important;border-radius:0 !important;box-shadow:none !important;padding-left:12px !important;margin-top:4px !important;color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground)${NO_HOLE}{color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_EXPAND} :is(div[aria-expanded],button[aria-expanded]:not([data-testid]),button)${NO_HOLE}{color:#1E2534 !important;opacity:1 !important;${BLUR_NONE}text-shadow:none !important;}`,

    // T1.4: Descendant stripping iron law (must follow SEC_EXPAND; guarantees strictly 1 outer hairline at any nesting depth)
    `${WP_NO_PEEK} ${SEC_EXPAND} ${NESTED_STRIP}${NO_HOLE},${WP_DARK} ${SEC_EXPAND} ${NESTED_STRIP}${NO_HOLE},${WP_LIGHT} ${SEC_EXPAND} ${NESTED_STRIP}${NO_HOLE}{${NO_BOX}padding-left:0 !important;padding-right:0 !important;margin:0 !important;}`,

    // T2: Scrollable inset viewports & subtle inline code chips (0 opaque white/black stickers, 0 double-backing on pre>code)
    `${WP_DARK} ${STEP_CARD}${NO_HOLE}{background-color:rgba(10,13,20,0.44) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${SEC_EXPAND} :is(pre,.ag-prism-thought-pre,.ag-prism-thought-overlay)${NO_HOLE}{background-color:rgba(10,13,20,0.44) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${CODE_SCOPE} :is(code,.ag-prism-thought-code)${NO_HOLE}{background-color:rgba(255,255,255,0.09) !important;background-image:none !important;${BLUR_NONE}border:1px solid rgba(255,255,255,0.10) !important;border-radius:4px !important;box-shadow:none !important;color:#E8EEF8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_DARK} ${CODE_SCOPE} pre :is(code,.ag-prism-thought-code)${NO_HOLE},${WP_DARK} ${STEP_CARD} pre :is(code,.ag-prism-thought-code)${NO_HOLE},${WP_DARK} ${STEP_CARD} pre${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;color:inherit !important;}`,
    `${WP_LIGHT} ${STEP_CARD}${NO_HOLE}{background-color:rgba(${W_RGB},0.42) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#1E2430 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${SEC_EXPAND} :is(pre,.ag-prism-thought-pre,.ag-prism-thought-overlay)${NO_HOLE}{background-color:rgba(${W_RGB},0.42) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#1E2430 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${CODE_SCOPE} :is(code,.ag-prism-thought-code)${NO_HOLE}{background-color:rgba(26,32,44,0.075) !important;background-image:none !important;${BLUR_NONE}border:1px solid rgba(26,32,44,0.08) !important;border-radius:4px !important;box-shadow:none !important;color:#1A202C !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${CODE_SCOPE} pre :is(code,.ag-prism-thought-code)${NO_HOLE},${WP_LIGHT} ${STEP_CARD} pre :is(code,.ag-prism-thought-code)${NO_HOLE},${WP_LIGHT} ${STEP_CARD} pre${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;color:inherit !important;}`,

    // T2: Wide Markdown table containers (strip 0.65 white shell & opaque th; recessed soft trough)
    `${WP_NO_PEEK} ${MD_TBL_WRAP}${NO_HOLE},${WP_NO_PEEK} ${MD_SCOPE} ${MD_TBL_WRAP}${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_DARK} ${MD_SCOPE} :is(table,table.md-table-el)${NO_HOLE}{background-color:rgba(10,13,20,0.44) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_DARK} ${MD_SCOPE} table thead${NO_HOLE}{background-color:rgba(16,20,30,0.54) !important;background-image:none !important;}`,
    `${WP_DARK} ${MD_SCOPE} :is(tbody,tr,th,td,thead th)${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border-color:rgba(255,255,255,0.08) !important;}`,
    `${WP_DARK} ${MD_SCOPE} table tbody tr:hover td${NO_HOLE}{background-color:rgba(255,255,255,0.05) !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} :is(table,table.md-table-el)${NO_HOLE}{background-color:rgba(${W_RGB},0.42) !important;background-image:none !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} table thead${NO_HOLE}{background-color:rgba(${CODE_HEAD_L},0.56) !important;background-image:none !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} :is(tbody,tr,th,td,thead th)${NO_HOLE}{background:transparent !important;background-color:transparent !important;background-image:none !important;border-color:rgba(23,28,38,0.10) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_LIGHT} ${MD_SCOPE} table tbody tr:hover td${NO_HOLE}{background-color:rgba(${GUIDE_L},0.08) !important;}`,

    // T2: 4px hairline hover-reveal scrollbars + overscroll containment for inset scrollable blocks
    `${WP_NO_PEEK} ${SCROLL_INSET}${NO_HOLE}{overscroll-behavior:contain;}`,
    `${WP_NO_PEEK} ${SCROLL_INSET}::-webkit-scrollbar{width:4px;height:4px;}`,
    `${WP_NO_PEEK} ${SCROLL_INSET}::-webkit-scrollbar-track{background:transparent !important;}`,
    `${WP_NO_PEEK} ${SCROLL_INSET}::-webkit-scrollbar-thumb{background-color:rgba(148,163,184,0.16) !important;border-radius:999px !important;transition:background-color 160ms ease !important;}`,
    `${WP_NO_PEEK} ${SCROLL_INSET}:hover::-webkit-scrollbar-thumb{background-color:rgba(${GUIDE_D},0.46) !important;}`,
    `${WP_LIGHT} ${SCROLL_INSET}::-webkit-scrollbar-thumb{background-color:rgba(100,116,139,0.16) !important;}`,
    `${WP_LIGHT} ${SCROLL_INSET}:hover::-webkit-scrollbar-thumb{background-color:rgba(${GUIDE_L},0.46) !important;}`,
  ];

  const exported = { SECONDARY_CSS_RULES };
  G.__agPrismWpOpticsCssSecondary = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssSecondary = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
