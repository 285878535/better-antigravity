// Obsidian Prism - Channel 7 v5 Four-Act Spatial Theater & Depth Sandwich CSS Module
// Strictly 100% pure ASCII, 0 pseudo-has, 0 content-visibility:auto, 0 steps(), balanced braces.

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const THEATER_ACT_ATTR = 'data-ag-wp-act';
  const THEATER_DEPTH_ATTR = 'data-ag-wp-depth-sandwich';
  const THEATER_RIPPLE_ATTR = 'data-ag-wp-ripple';
  const THEATER_MOOD_ATTR = 'data-ag-wp-mood';

  const THEATER_HTML_ATTRS = Object.freeze([
    THEATER_ACT_ATTR,
    THEATER_DEPTH_ATTR,
    THEATER_RIPPLE_ATTR,
    THEATER_MOOD_ATTR,
  ]);

  const THEATER_ACTS = Object.freeze([
    'home-editorial',
    'focus-coding',
    'agentic-thinking',
    'agentic-hitl',
    'idle-curtain',
  ]);

  const THEATER_ELEMENT_IDS = Object.freeze({
    FG_CANVAS_ID: 'ag-prism-wp-fg-canvas',
    HOME_PLAQUE_ID: 'ag-prism-wp-plaque',
    HITL_RIM_ID: 'ag-prism-wp-hitl-rim',
    RIPPLE_RING_ID: 'ag-prism-wp-ripple-ring',
  });

  const WP_ON = 'html[data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"])';
  const WP_NO_PEEK = `${WP_ON}:not([data-ag-prism-wp-peek="1"])`;
  const BODY_NO_HOLE = '>body:not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';
  const NO_HOLE = ':not([data-has-browser-hole="true"]):not([data-has-drawer-browser-hole="true"])';

  const THEATER_CSS_LIST = [
    // Smooth GPU-composited transitions across Four-Act Spatial Theater (opacity/transform only, zero backdrop-filter toggling)
    `${WP_ON} #ag-prism-wallpaper-root .ag-prism-wp-webgl{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;user-select:none;opacity:var(--ag-prism-wp-media-opacity,1);transform:translate3d(0,0,0);transition:opacity 420ms cubic-bezier(0.22,1,0.36,1),transform 420ms cubic-bezier(0.22,1,0.36,1);}`,

    // Act 1: home-editorial (Full-bleed gallery hero, calm editorial presence)
    `${WP_NO_PEEK}[data-ag-wp-act="home-editorial"] #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_NO_PEEK}[data-ag-wp-act="home-editorial"] #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1;transform:translate3d(0,0,0) scale(1);}`,
    `${WP_NO_PEEK}[data-ag-wp-act="home-editorial"] #ag-prism-wallpaper-root .ag-prism-wp-dim{opacity:0.35;transition:opacity 420ms cubic-bezier(0.22,1,0.36,1);}`,

    // Act 2: focus-coding (Serene high-contrast reading field, restrained background presence)
    `${WP_NO_PEEK}[data-ag-wp-act="focus-coding"] #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_NO_PEEK}[data-ag-wp-act="focus-coding"] #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:var(--ag-prism-wp-focus-media-opacity,0.92);}`,
    `${WP_NO_PEEK}[data-ag-wp-act="focus-coding"] #ag-prism-wallpaper-root .ag-prism-wp-dim{opacity:1;transition:opacity 380ms cubic-bezier(0.22,1,0.36,1);}`,
    `${WP_NO_PEEK}[data-ag-wp-act="focus-coding"]${BODY_NO_HOLE} .agy-shell{opacity:1;transition:opacity 320ms cubic-bezier(0.22,1,0.36,1);}`,

    // Act 3: agentic-thinking (Smooth continuous ambient breath without steps() stutter)
    '@keyframes ag-prism-wp-act-think-breathe{0%,100%{opacity:0.94;}50%{opacity:1;}}',
    `${WP_NO_PEEK}[data-ag-wp-act="agentic-thinking"]:not([data-ag-cs-motion="off"]) #ag-prism-wallpaper-root .ag-prism-wp-webgl,${WP_NO_PEEK}[data-ag-wp-act="agentic-thinking"]:not([data-ag-cs-motion="off"]) #ag-prism-wallpaper-root .ag-prism-wp-media{animation:ag-prism-wp-act-think-breathe 3.8s ease-in-out infinite;}`,

    // Act 4: agentic-hitl (Restrained warm amber-gold edge aura for human approval, never harsh flashing)
    '@keyframes ag-prism-wp-hitl-breathe{0%,100%{opacity:0.42;}50%{opacity:0.86;}}',
    '#ag-prism-wp-hitl-rim{position:fixed;inset:0;z-index:2147483570;pointer-events:none;user-select:none;opacity:0;visibility:hidden;box-shadow:inset 0 0 0 2px rgba(242,184,75,0.28),inset 0 0 38px 2px rgba(242,184,75,0.16);transition:opacity 380ms cubic-bezier(0.22,1,0.36,1),visibility 380ms ease;}',
    'html[data-ag-cs-theme="light"] #ag-prism-wp-hitl-rim{box-shadow:inset 0 0 0 2px rgba(217,119,6,0.24),inset 0 0 34px 2px rgba(217,119,6,0.12);}',
    `${WP_NO_PEEK}[data-ag-wp-act="agentic-hitl"] #ag-prism-wp-hitl-rim{opacity:1;visibility:visible;animation:ag-prism-wp-hitl-breathe 3.4s ease-in-out infinite;}`,
    `${WP_NO_PEEK}[data-ag-wp-act="agentic-hitl"]${BODY_NO_HOLE} .agy-shell${NO_HOLE}{box-shadow:inset 0 0 0 1px rgba(242,184,75,0.22);}`,
    `html[data-ag-cs-theme="light"][data-ag-prism-wallpaper="on"]:not([data-ag-prism-wallpaper-hole="1"]):not([data-ag-prism-wp-peek="1"])[data-ag-wp-act="agentic-hitl"]${BODY_NO_HOLE} .agy-shell${NO_HOLE}{box-shadow:inset 0 0 0 1px rgba(217,119,6,0.20);}`,

    // Act 5: idle-curtain (Screensaver reveal: shell recedes softly, artwork steps forward)
    `${WP_NO_PEEK}[data-ag-wp-act="idle-curtain"]${BODY_NO_HOLE} .agy-shell{opacity:0.34;transition:opacity 640ms cubic-bezier(0.22,1,0.36,1);}`,
    `${WP_NO_PEEK}[data-ag-wp-act="idle-curtain"] #ag-prism-wallpaper-root .ag-prism-wp-media,${WP_NO_PEEK}[data-ag-wp-act="idle-curtain"] #ag-prism-wallpaper-root .ag-prism-wp-webgl{opacity:1;transform:translate3d(0,0,0) scale(1.012);transition:opacity 640ms cubic-bezier(0.22,1,0.36,1),transform 800ms cubic-bezier(0.22,1,0.36,1);}`,
    `${WP_NO_PEEK}[data-ag-wp-act="idle-curtain"] #ag-prism-wallpaper-root .ag-prism-wp-dim{opacity:0.12;transition:opacity 640ms cubic-bezier(0.22,1,0.36,1);}`,

    // Depth-Sandwich Z-Index Choreography:
    // Layer 0: #ag-prism-wallpaper-root .ag-prism-wp-stage (z-index: 0, background media/WebGL)
    // Layer 1: #ag-prism-wallpaper-root .ag-prism-wp-dim (z-index: 1, optical veil)
    // Layer 2: #ag-prism-wp-plaque (z-index: 2, editorial typography/time/brand plaque behind foreground cutout)
    // Layer 3: #ag-prism-wp-fg-canvas (z-index: 3, pixel-aligned 1:1 foreground cutout strictly pointer-events: none)
    '#ag-prism-wp-plaque{position:fixed;left:var(--ag-prism-wp-plaque-left,272px);bottom:18px;z-index:2;pointer-events:auto;user-select:none;opacity:0;visibility:hidden;transform:translate3d(0,6px,0);transition:left 180ms ease,opacity 360ms cubic-bezier(0.22,1,0.36,1),transform 360ms cubic-bezier(0.22,1,0.36,1),visibility 360ms ease,background-color 240ms ease;}',
    `${WP_NO_PEEK}[data-ag-wp-act="home-editorial"] #ag-prism-wp-plaque,${WP_NO_PEEK}[data-ag-wp-act="idle-curtain"] #ag-prism-wp-plaque,${WP_NO_PEEK}[data-ag-prism-wp-scene="home"]:not([data-ag-wp-act]) #ag-prism-wp-plaque{opacity:1;visibility:visible;transform:translate3d(0,0,0);}`,
    '#ag-prism-wp-fg-canvas{position:fixed;inset:0;width:100%;height:100%;z-index:3;display:block;pointer-events:none !important;user-select:none;opacity:0;visibility:hidden;transform:translate3d(0,0,0);transition:opacity 420ms cubic-bezier(0.22,1,0.36,1),transform 320ms cubic-bezier(0.22,1,0.36,1),visibility 420ms ease;}',
    `${WP_NO_PEEK}[data-ag-wp-depth-sandwich="on"][data-ag-wp-act="home-editorial"] #ag-prism-wp-fg-canvas,${WP_NO_PEEK}[data-ag-wp-depth-sandwich="on"][data-ag-wp-act="idle-curtain"] #ag-prism-wp-fg-canvas{opacity:1;visibility:visible;}`,
    `${WP_NO_PEEK}[data-ag-wp-depth-sandwich="off"] #ag-prism-wp-fg-canvas{opacity:0 !important;visibility:hidden !important;}`,

    // Single 600ms completion ripple wave (plays once and settles to 0 opacity)
    '@keyframes ag-prism-wp-theater-ripple{0%{opacity:0;transform:scale(0.86);}24%{opacity:0.78;}100%{opacity:0;transform:scale(1.14);}}',
    '#ag-prism-wp-ripple-ring{position:fixed;inset:0;z-index:2147483572;pointer-events:none;user-select:none;opacity:0;visibility:hidden;background-image:radial-gradient(62% 54% at 50% 48%,transparent 52%,rgba(var(--ag-prism-wp-brand-rgb,var(--ag-prism-wp-rim-rgb,91,137,214)),0.22) 66%,rgba(255,255,255,0.12) 72%,transparent 82%);transform:scale(0.86);transform-origin:center center;}',
    `${WP_NO_PEEK}[data-ag-wp-ripple="1"]:not([data-ag-cs-motion="off"]) #ag-prism-wp-ripple-ring{visibility:visible;animation:ag-prism-wp-theater-ripple 600ms cubic-bezier(0.22,1,0.36,1) 1 forwards;}`,

    // Browser-hole & peek strict hiding for all v5 theater overlays
    'body[data-has-browser-hole="true"] #ag-prism-wp-fg-canvas,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-fg-canvas,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-fg-canvas,html[data-ag-prism-wp-peek="1"] #ag-prism-wp-fg-canvas,body[data-has-browser-hole="true"] #ag-prism-wp-plaque,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-plaque,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-plaque,html[data-ag-prism-wp-peek="1"] #ag-prism-wp-plaque,body[data-has-browser-hole="true"] #ag-prism-wp-hitl-rim,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-hitl-rim,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-hitl-rim,body[data-has-browser-hole="true"] #ag-prism-wp-ripple-ring,body[data-has-drawer-browser-hole="true"] #ag-prism-wp-ripple-ring,html[data-ag-prism-wallpaper-hole="1"] #ag-prism-wp-ripple-ring{display:none !important;visibility:hidden !important;opacity:0 !important;animation:none !important;}',

    // Explicit motion="off" static fallback (preserves clean opacity state without motion)
    'html[data-ag-cs-motion="off"] #ag-prism-wallpaper-root .ag-prism-wp-webgl,html[data-ag-cs-motion="off"] #ag-prism-wp-fg-canvas,html[data-ag-cs-motion="off"] #ag-prism-wp-plaque,html[data-ag-cs-motion="off"] #ag-prism-wp-hitl-rim,html[data-ag-cs-motion="off"] #ag-prism-wp-ripple-ring{animation:none !important;transition-property:opacity !important;transition-duration:120ms !important;transform:none !important;}',

    // Standard OS prefers-reduced-motion: reduce (disables all animations & transforms, preserves calm static opacity)
    '@media (prefers-reduced-motion: reduce){#ag-prism-wallpaper-root .ag-prism-wp-webgl,#ag-prism-wallpaper-root .ag-prism-wp-media,#ag-prism-wallpaper-root .ag-prism-wp-dim,#ag-prism-wp-fg-canvas,#ag-prism-wp-plaque,#ag-prism-wp-hitl-rim,#ag-prism-wp-ripple-ring{animation:none !important;transition-property:opacity !important;transition-duration:120ms !important;transform:none !important;}html[data-ag-wp-ripple="1"] #ag-prism-wp-ripple-ring{display:none !important;}}',
  ];

  const THEATER_CSS_RULES = THEATER_CSS_LIST.join('\n');

  const exported = {
    THEATER_ACT_ATTR,
    THEATER_DEPTH_ATTR,
    THEATER_RIPPLE_ATTR,
    THEATER_MOOD_ATTR,
    THEATER_HTML_ATTRS,
    THEATER_ACTS,
    THEATER_ELEMENT_IDS,
    THEATER_CSS_LIST,
    THEATER_CSS_RULES,
  };

  G.__agPrismWpOpticsCssTheater = exported;
  if (typeof window !== 'undefined') window.__agPrismWpOpticsCssTheater = exported;
  if (typeof module === 'object' && module.exports) module.exports = exported;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
