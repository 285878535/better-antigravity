// Obsidian Prism - Channel 7 L1 Secondary Stream (A2 Single-Hairline Timeline), Bare Action Bar & Scrollable Inset Trough CSS
// Strictly 100% pure ASCII, 0 pseudo-has, 0 universal selector, 0 stepped keyframes, balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const _L = '[data-ag-wp-live]';
  const WP_1 = `html${_L}`;
  const WP_2 = `html${_L.repeat(2)}`;
  const WP_D1 = 'html[data-ag-wp-live="dark"]';
  const WP_D2 = `${WP_D1}${_L}`;
  const WP_D3 = `${WP_D1}${_L.repeat(2)}`;
  const WP_D4 = `${WP_D1}${_L.repeat(3)}`;
  const WP_D7 = `${WP_D1}${_L.repeat(6)}`;
  const WP_D9 = `${WP_D1}${_L.repeat(8)}`;
  const WP_D7_THINK = `${WP_D7}[data-ag-wp-act="agentic-thinking"]`;
  const WP_L1 = 'html[data-ag-wp-live="light"]';
  const WP_L2 = `${WP_L1}${_L}`;
  const WP_L3 = `${WP_L1}${_L.repeat(2)}`;
  const WP_L4 = `${WP_L1}${_L.repeat(3)}`;
  const WP_L7 = `${WP_L1}${_L.repeat(6)}`;
  const WP_L9 = `${WP_L1}${_L.repeat(8)}`;

  const GUIDE_D = 'var(--ag-wp-prism-0-rgb,148,163,184)';
  const GUIDE_L = 'var(--ag-wp-prism-0-rgb,100,116,139)';
  const W_RGB = 'var(--ag-wp-washi-rgb,242,240,247)';
  const CODE_HEAD_L = 'var(--ag-prism-wp-code-head-rgb,232,230,240)';
  const BLUR_NONE = 'backdrop-filter:none !important;';
  const NO_BOX = `background:transparent !important;${BLUR_NONE}border:0 !important;border-left:0 !important;border-radius:0 !important;box-shadow:none !important;`;
  const DARK_SHADOW = '0 1px 2px rgba(6,8,14,0.52)';

  const MSG_TOOLBAR = ':is([data-testid="cascade-system-message-toolbar"],[data-testid="user-message-actions"])';
  const SEC_COLLAPSE = ':is([data-testid="thinking-collapsible-trigger"],[data-testid="worked-for-collapsible"],[data-testid="tool-group-collapsible"])';
  const SEC_EXPAND = ':is([data-testid="thinking-collapsible-trigger"][aria-expanded="true"]+div,[data-testid="worked-for-collapsible"][aria-expanded="true"]+div,[data-testid="tool-group-collapsible"][aria-expanded="true"]+div)';
  const STEP_MUTED_GUARD = 'div.flex.text-muted-foreground:not([data-testid="cascade-system-message-toolbar"]):not([data-testid="user-message-actions"]):not([role="toolbar"])';
  const SEC_STEP_ROW = `:is([data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>div.group.min-h-8,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>${STEP_MUTED_GUARD})`;
  const NESTED_STRIP = `:is(${SEC_COLLAPSE},${SEC_COLLAPSE}[aria-expanded="true"]+div,[data-step-rows="true"]>[data-step-index]>div.min-w-0.grow>div.flex.flex-col>:is(div.group.min-h-8,${STEP_MUTED_GUARD}))`;
  const STEP_CARD = ':is([data-step-index] .rounded-xl.border,[data-step-index]>div.min-w-0.grow>div.rounded-xl.border)';
  const CODE_SCOPE = ':is([data-testid="conversation-view"],[data-markdown-root],[data-testid="artifact-view"])';
  const MD_SCOPE = ':is([data-markdown-root],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"])';
  const MD_TBL_WRAP = ':is(.agy-md-table,.agy-md-table.md-table-frame,.md-table-frame,.md-table-host,.md-table-host>.md-table-scroll)';
  const SCROLL_INSET = ':is([data-step-index] .rounded-xl.border,[data-step-index] pre,.ag-prism-thought-overlay,.agy-md-table,.md-table-frame,.md-table-host,.md-table-host>.md-table-scroll)';

  const SECONDARY_CSS_RULES = [
    // T1.1: Bare message action toolbars (zero box, zero left bar, zero blur; crisp ink lock + opacity:1 + subtle mica wash on hover)
    `${WP_1} ${MSG_TOOLBAR}{${NO_BOX}opacity:1 !important;}`,
    `${WP_D4} ${MSG_TOOLBAR}{color:#CBD5E6 !important;opacity:1 !important;}`,
    `${WP_D4} ${MSG_TOOLBAR} :is(button,a,svg){color:#CBD5E6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D4} ${MSG_TOOLBAR} :is(span,time,.text-muted-foreground){color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D4} ${MSG_TOOLBAR} :is(button,a) :is(span,svg){color:inherit !important;opacity:1 !important;}`,
    `${WP_D4} ${MSG_TOOLBAR} :is(button,a):hover{background-color:rgba(255,255,255,0.10) !important;color:#F2F6FC !important;opacity:1 !important;}`,
    `${WP_L4} ${MSG_TOOLBAR}{color:#1E2534 !important;opacity:1 !important;}`,
    `${WP_L4} ${MSG_TOOLBAR} :is(span,time,.text-muted-foreground){color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L4} ${MSG_TOOLBAR} :is(button,a,svg){color:#1E2534 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L4} ${MSG_TOOLBAR} :is(button,a) :is(span,svg){color:inherit !important;opacity:1 !important;}`,
    `${WP_L4} ${MSG_TOOLBAR} :is(button,a):hover{background-color:rgba(15,23,42,0.08) !important;box-shadow:inset 0 0 0 1px rgba(15,23,42,0.09) !important;color:#0F172A !important;opacity:1 !important;}`,
    `${WP_L4}[data-ag-prism-wp-paper-veil="1"] ${MSG_TOOLBAR} :is(button,a,span,time,.text-muted-foreground){text-shadow:0 0 7px rgba(${W_RGB},0.65) !important;}`,
    `${WP_L4}[data-ag-prism-wp-paper-veil="1"] ${MSG_TOOLBAR} svg{filter:drop-shadow(0 0 4px rgba(${W_RGB},0.58)) !important;}`,

    // T1.2: Dark A2 boxless single-hairline timeline (0 gradient boxes, 0 blur, single outer 1px guide)
    `${WP_D9} ${SEC_COLLAPSE}{background:transparent !important;${BLUR_NONE}border:0 !important;border-radius:6px !important;box-shadow:none !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;transition:color 160ms ease,background-color 160ms ease !important;}`,
    `${WP_D7} ${SEC_COLLAPSE}:hover{background-color:rgba(255,255,255,0.05) !important;color:#F0F4FA !important;}`,
    `${WP_D4} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground){color:#DCE3EE !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D7} [data-testid="thinking-collapsible-trigger"]:is([data-op-thought-state="streaming"],[data-ag-cs-spark-streaming="1"]),${WP_D7_THINK} ${SEC_COLLAPSE}[aria-expanded="true"]{color:#EEF3FC !important;}`,
    `${WP_D1} ${SEC_STEP_ROW}{${NO_BOX}color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D1} ${SEC_STEP_ROW} :is(span,div,button,.text-muted-foreground){color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D7} ${SEC_EXPAND}{background:transparent !important;${BLUR_NONE}border:0 !important;border-left:1px solid rgba(${GUIDE_D},0.24) !important;border-radius:0 !important;box-shadow:none !important;padding-left:12px !important;margin-top:4px !important;color:#B8C3D6 !important;opacity:1 !important;text-shadow:${DARK_SHADOW} !important;}`,
    `${WP_D4} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground){color:#B8C3D6 !important;opacity:1 !important;}`,
    `${WP_D4} ${SEC_EXPAND} :is(div[aria-expanded],button[aria-expanded]:not([data-testid]),button){color:#DCE3EE !important;opacity:1 !important;${BLUR_NONE}}`,

    // T1.3: Light A2 boxless single-hairline timeline (0 text-shadow on light CJK, 0 boxes, single outer 1px guide)
    `${WP_L9} ${SEC_COLLAPSE}{background:transparent !important;${BLUR_NONE}border:0 !important;border-radius:6px !important;box-shadow:none !important;color:#1E2534 !important;opacity:1 !important;text-shadow:none !important;transition:color 160ms ease,background-color 160ms ease !important;}`,
    `${WP_L7} ${SEC_COLLAPSE}:hover{background-color:rgba(18,22,30,0.06) !important;color:#111622 !important;}`,
    `${WP_L4} ${SEC_COLLAPSE} :is(span,div,button,.text-muted-foreground){color:#1E2534 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L1} ${SEC_STEP_ROW}{${NO_BOX}color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L1} ${SEC_STEP_ROW} :is(span,div,button,.text-muted-foreground){color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L7} ${SEC_EXPAND}{background:transparent !important;${BLUR_NONE}border:0 !important;border-left:1px solid rgba(${GUIDE_L},0.24) !important;border-radius:0 !important;box-shadow:none !important;padding-left:12px !important;margin-top:4px !important;color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L4} ${SEC_EXPAND} :is(p,div,span,li,.ag-prism-thought-overlay,span.ag-prism-thought-body,.text-muted-foreground){color:#2B3447 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L4} ${SEC_EXPAND} :is(div[aria-expanded],button[aria-expanded]:not([data-testid]),button){color:#1E2534 !important;opacity:1 !important;${BLUR_NONE}text-shadow:none !important;}`,

    // T1.4: Descendant stripping iron law (must follow SEC_EXPAND; guarantees strictly 1 outer hairline at any nesting depth)
    `${WP_2} ${SEC_EXPAND} ${NESTED_STRIP}{${NO_BOX}padding-left:0 !important;padding-right:0 !important;margin:0 !important;}`,

    // T2: Scrollable inset viewports & subtle inline code chips (0 opaque white/black stickers, 0 double-backing on pre>code)
    `${WP_D1} ${STEP_CARD}{background:rgba(10,13,20,0.44) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_D1} ${SEC_EXPAND} :is(pre,.ag-prism-thought-pre,.ag-prism-thought-overlay){background:rgba(10,13,20,0.44) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#DCE3EE !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_D3} ${CODE_SCOPE} :is(code,.ag-prism-thought-code){background:rgba(255,255,255,0.09) !important;${BLUR_NONE}border:1px solid rgba(255,255,255,0.10) !important;border-radius:4px !important;box-shadow:none !important;color:#E8EEF8 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_D3} ${CODE_SCOPE} pre :is(code,.ag-prism-thought-code),${WP_D1} ${STEP_CARD} pre{background-color:transparent !important;background-image:none !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;color:inherit !important;}`,
    `${WP_L1} ${STEP_CARD}{background:rgba(${W_RGB},0.42) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#1E2430 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L1} ${SEC_EXPAND} :is(pre,.ag-prism-thought-pre,.ag-prism-thought-overlay){background:rgba(${W_RGB},0.42) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;color:#1E2430 !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L3} ${CODE_SCOPE} :is(code,.ag-prism-thought-code){background:rgba(26,32,44,0.075) !important;${BLUR_NONE}border:1px solid rgba(26,32,44,0.08) !important;border-radius:4px !important;box-shadow:none !important;color:#1A202C !important;opacity:1 !important;text-shadow:none !important;}`,
    `${WP_L3} ${CODE_SCOPE} pre :is(code,.ag-prism-thought-code),${WP_L1} ${STEP_CARD} pre{background-color:transparent !important;background-image:none !important;border:0 !important;border-radius:0 !important;box-shadow:none !important;color:inherit !important;}`,

    // T2: Wide Markdown table containers (strip 0.65 white shell & opaque th; recessed soft trough)
    `${WP_2} :is(${MD_TBL_WRAP},${MD_SCOPE} ${MD_TBL_WRAP}){background:transparent !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_D2} ${MD_SCOPE} :is(table,table.md-table-el){background:rgba(10,13,20,0.44) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_D1} ${MD_SCOPE} table thead{background:rgba(16,20,30,0.54) !important;}`,
    `${WP_D1} ${MD_SCOPE} :is(tbody,tr,th,td,thead th){background:transparent !important;border-color:rgba(255,255,255,0.08) !important;}`,
    `${WP_D1} ${MD_SCOPE} table tbody tr:hover td{background-color:rgba(255,255,255,0.05) !important;}`,
    `${WP_L2} ${MD_SCOPE} :is(table,table.md-table-el){background:rgba(${W_RGB},0.42) !important;${BLUR_NONE}border:0 !important;box-shadow:none !important;border-radius:8px !important;}`,
    `${WP_L1} ${MD_SCOPE} table thead{background:rgba(${CODE_HEAD_L},0.56) !important;}`,
    `${WP_L1} ${MD_SCOPE} :is(tbody,tr,th,td,thead th){background:transparent !important;border-color:rgba(23,28,38,0.10) !important;color:#1A202C !important;text-shadow:none !important;}`,
    `${WP_L1} ${MD_SCOPE} table tbody tr:hover td{background-color:rgba(${GUIDE_L},0.08) !important;}`,

    // T2: 4px hairline hover-reveal scrollbars + overscroll containment for inset scrollable blocks
    `${WP_1} ${SCROLL_INSET}{overscroll-behavior:contain;}`,
    `${WP_1} ${SCROLL_INSET}::-webkit-scrollbar{width:4px;height:4px;}`,
    `${WP_1} ${SCROLL_INSET}::-webkit-scrollbar-track{background:transparent !important;}`,
    `${WP_D1} ${SCROLL_INSET}::-webkit-scrollbar-thumb{background-color:rgba(148,163,184,0.16) !important;border-radius:999px !important;transition:background-color 160ms ease !important;}`,
    `${WP_D1} ${SCROLL_INSET}:hover::-webkit-scrollbar-thumb{background-color:rgba(${GUIDE_D},0.46) !important;}`,
    `${WP_L1} ${SCROLL_INSET}::-webkit-scrollbar-thumb{background-color:rgba(100,116,139,0.16) !important;border-radius:999px !important;transition:background-color 160ms ease !important;}`,
    `${WP_L1} ${SCROLL_INSET}:hover::-webkit-scrollbar-thumb{background-color:rgba(${GUIDE_L},0.46) !important;}`,
  ];

  const exported = { SECONDARY_CSS_RULES };
  G.__agPrismWpOpticsCssSecondary = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssSecondary = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
