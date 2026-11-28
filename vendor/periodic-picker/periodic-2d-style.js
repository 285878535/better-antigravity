// Obsidian Prism - Low-Power 2D Periodic Model Picker Styles & Motion Engine (v3)
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') root.__agPeriodic2dStyle = api;
  if (typeof globalThis === 'object' && globalThis) globalThis.__agPeriodic2dStyle = api;
  if (typeof window === 'object' && window) window.__agPeriodic2dStyle = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var STYLE_ID = 'ag-prism-periodic-picker-css';
  var ROOT_ID = 'ag-prism-periodic-picker-root';
  var ROOT_MARKER_ATTR = 'data-ag-prism-periodic-picker';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var R = '#' + ROOT_ID, P = R + ' .ag-pp2d-', C = P + 'cell';

  function elDef(k, bd, fg, pr, s1, s2, sb, gl, rgb) {
    var p = '--p2-el' + k;
    return p + '-bd:' + bd + ';' + p + '-fg:' + fg + ';' + p + '-prism:' + pr + ';' + p + '-sel:linear-gradient(155deg,' + s1 + ' 0%,' + s2 + ' 100%);' + p + '-sel-bd:' + sb + ';' + p + '-glow:' + gl + ';' + p + '-rgb:' + rgb + ';';
  }
  function elBind(z) {
    var k = '--p2-el' + z;
    return C + '.is-avail[data-z="' + z + '"]{--p2-el-bd:var(' + k + '-bd);--p2-el-fg:var(' + k + '-fg);--p2-el-prism:var(' + k + '-prism);--p2-el-sel:var(' + k + '-sel);--p2-el-sel-bd:var(' + k + '-sel-bd);--p2-el-glow:var(' + k + '-glow);--p2-el-rgb:var(' + k + '-rgb);}';
  }
  function followBind(z) {
    return R + '[data-accent="follow"][data-active-z="' + z + '"]{--p2-cursor:var(--p2-el' + z + '-prism);--p2-active-rgb:var(--p2-el' + z + '-rgb);}';
  }

  /* 100% Pure ASCII CSS, 0 :has(), Golden Mist Tray x 4-Tier Optical Astrolabe Motion */
  var PICKER_2D_CSS = [
    R + '{position:relative;inset:auto;z-index:24;flex:0 0 auto;width:100%;box-sizing:border-box;display:flex;justify-content:center;align-items:stretch;padding:5px 10px 6px;overflow:hidden;isolation:isolate;contain:layout style paint;font-family:"Inter","SF Pro Display",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans SC",sans-serif;',
    '--p2-float-bg:#111319;--p2-mist-bg:linear-gradient(180deg,rgba(20,24,35,0.42) 0%,rgba(13,16,24,0.36) 58%,rgba(9,11,18,0.32) 100%);',
    '--p2-mist-bd:rgba(255,255,255,0.058);--p2-mist-inner:inset 0 1px 0 rgba(255,255,255,0.032);',
    '--p2-active-rgb:79,139,255;--p2-spot-rgb:186,214,255;--p2-spot-alpha:0.095;--p2-spot-mid:0.030;--p2-veil-alpha:0.13;--p2-sheen:rgba(255,255,255,0.32);',
    '--p2-hairline:rgba(210,224,255,0.068);--p2-float-shadow:0 12px 32px rgba(0,0,0,0.44);',
    '--p2-fg:#EEF2F8;--p2-sub:#AAB5C8;--p2-aux-idle:#8E9AAF;--p2-dim:#94A0B4;',
    '--p2-blind-fg:#434B5D;--p2-blind-num:#313847;--p2-blind-hover-bg:rgba(210,224,255,0.072);--p2-blind-hover-ring:rgba(210,224,255,0.16);--p2-blind-hover-fg:#E2EAF6;',
    '--p2-near1-bg:rgba(196,218,255,0.018);--p2-near1-fg:#8F9FB8;--p2-near1-num:#6D7D98;--p2-near2-bg:transparent;--p2-near2-fg:#65728A;--p2-near2-num:#4C576D;',
    '--p2-rail-line:rgba(210,224,255,0.12);--p2-cursor:#669DF6;--p2-focus:#60A5FA;--p2-aux-accent:#E08A5B;',
    '--p2-lock-dash:rgba(154,166,184,0.30);--p2-lock-dot:#7E8A9E;--p2-lock-fg:#6E7A8E;--p2-hover-wash:rgba(255,255,255,0.055);',
    '--p2-idle-bg:rgba(255,255,255,0.026);--p2-idle-hover:rgba(255,255,255,0.062);',
    elDef(1, 'rgba(86,200,250,0.24)', '#9FDDFB', '#38BDF8', '#1CA7EC', '#0284C7', 'rgba(147,225,255,0.68)', 'rgba(56,189,248,0.28)', '56,189,248'),
    elDef(6, 'rgba(102,157,246,0.25)', '#B8D2FD', '#4F8BFF', '#3B82F6', '#1D4ED8', 'rgba(165,204,255,0.68)', 'rgba(59,130,246,0.30)', '79,139,255'),
    elDef(10, 'rgba(244,132,95,0.25)', '#FBD0BD', '#F0784C', '#EA6738', '#C2410C', 'rgba(255,196,168,0.68)', 'rgba(234,103,56,0.28)', '240,120,76'),
    elDef(18, 'rgba(167,139,250,0.25)', '#D5C5FD', '#9370F8', '#8B5CF6', '#6D28D9', 'rgba(216,198,255,0.68)', 'rgba(139,92,246,0.30)', '147,112,248'),
    elDef('f', 'rgba(120,165,245,0.24)', '#CBD5E1', '#669DF6', '#3B82F6', '#2563EB', 'rgba(165,204,255,0.62)', 'rgba(59,130,246,0.26)', '102,157,246'),
    '--p2-orch-fg:#F2DFBA;--p2-orch-line:linear-gradient(90deg,#A78BFA 0%,#EAB308 100%);--p2-sel-ink:#FFFFFF;--p2-radius:10px;--p2-cell-r:4px;',
    '--p2-open-dur:160ms;--p2-open-ease:cubic-bezier(0.2,0,0,1);--p2-cur-dur:150ms;--p2-cur-ease:cubic-bezier(0.2,0,0,1);--p2-cell-dur:120ms;--p2-swap-dur:130ms;',
    'opacity:0;transform:translateY(4px);transition:opacity var(--p2-open-dur) var(--p2-open-ease),transform var(--p2-open-dur) var(--p2-open-ease);}',
    R + '[data-open="1"]{opacity:1;transform:translateY(0);}',
    R + '[data-closing="1"]{opacity:0;transform:translateY(3px);pointer-events:none;}',
    R + '[data-motion="off"]{--p2-open-dur:0ms;--p2-cur-dur:0ms;--p2-cell-dur:0ms;--p2-swap-dur:0ms;transform:none;transition:none !important;}',
    R + '[data-motion="off"] *{transition:none !important;animation:none !important;}',
    R + '[data-motion="off"] .ag-pp2d-spot,' + R + '[data-motion="off"] .ag-pp2d-veil,' + R + '[data-motion="off"] .ag-pp2d-ripple{display:none !important;}',
    R + '[data-motion="subtle"]{--p2-open-dur:110ms;--p2-open-ease:ease-out;--p2-cur-dur:120ms;--p2-cur-ease:ease-out;--p2-cell-dur:100ms;transform:none;}',
    R + '[data-motion="subtle"][data-closing="1"]{transform:none;}',
    R + '[data-motion="subtle"] .ag-pp2d-spot,' + R + '[data-motion="subtle"] .ag-pp2d-veil,' + R + '[data-motion="standard"] .ag-pp2d-spot,' + R + '[data-motion="standard"] .ag-pp2d-veil{display:none;}',
    R + '[data-motion="standard"]{--p2-open-dur:160ms;--p2-open-ease:cubic-bezier(0.2,0,0,1);--p2-cur-dur:150ms;--p2-cur-ease:cubic-bezier(0.2,0,0,1);--p2-cell-dur:120ms;--p2-swap-dur:130ms;}',
    R + '[data-motion="ultra"]{--p2-open-dur:165ms;--p2-open-ease:cubic-bezier(0.18,0.88,0.26,1);--p2-cur-dur:180ms;--p2-cur-ease:cubic-bezier(0.22,1.24,0.36,1);--p2-cell-dur:130ms;--p2-swap-dur:140ms;}',
    R + '[data-in-flow="0"]{position:fixed;left:0;right:0;bottom:8px;top:auto;z-index:2147483640;padding:0 12px;}',
    R + '[data-in-flow="0"] .ag-pp2d-shell{background:var(--p2-float-bg);box-shadow:var(--p2-float-shadow),var(--p2-mist-inner);}',
    R + '[data-corners="sharp"]{--p2-radius:4px;--p2-cell-r:2px;}',
    R + '[data-corners="soft"]{--p2-radius:14px;--p2-cell-r:6px;}',
    R + '[data-kit="warm-dark"]{--p2-float-bg:#171513;--p2-mist-bg:linear-gradient(180deg,rgba(31,26,22,0.42) 0%,rgba(22,19,16,0.36) 58%,rgba(16,14,12,0.32) 100%);--p2-mist-bd:rgba(248,232,212,0.062);--p2-mist-inner:inset 0 1px 0 rgba(255,244,228,0.036);--p2-spot-rgb:246,222,196;--p2-hairline:rgba(240,220,196,0.072);--p2-fg:#F4EFE8;--p2-sub:#C0B4A6;--p2-aux-idle:#9E9284;--p2-dim:#A29688;--p2-blind-fg:#524A42;--p2-blind-num:#3E3731;--p2-blind-hover-bg:rgba(245,230,210,0.070);--p2-blind-hover-ring:rgba(245,230,210,0.16);--p2-blind-hover-fg:#ECE0D3;--p2-near1-bg:rgba(245,228,205,0.018);--p2-near1-fg:#A59889;--p2-near1-num:#807365;--p2-near2-bg:transparent;--p2-near2-fg:#756A5F;--p2-near2-num:#5B5248;--p2-rail-line:rgba(240,220,196,0.13);--p2-cursor:#D97757;--p2-focus:#E59A6E;--p2-aux-accent:#E08A5B;--p2-lock-dash:rgba(196,178,158,0.32);--p2-lock-dot:#9A8B7C;--p2-lock-fg:#807467;--p2-idle-bg:rgba(245,230,210,0.028);--p2-idle-hover:rgba(245,230,210,0.064);}',
    R + '[data-theme="light"]{--p2-spot-alpha:0.062;--p2-spot-mid:0.020;--p2-veil-alpha:0.10;--p2-sheen:rgba(255,255,255,0.52);' +
      elDef(1, 'rgba(2,132,199,0.24)', '#0369A1', '#0284C7', '#0EA5E9', '#0369A1', 'rgba(2,132,199,0.75)', 'rgba(2,132,199,0.20)', '2,132,199') +
      elDef(6, 'rgba(37,99,235,0.24)', '#1D4ED8', '#2563EB', '#3B82F6', '#1D4ED8', 'rgba(29,78,216,0.75)', 'rgba(37,99,235,0.22)', '37,99,235') +
      elDef(10, 'rgba(217,93,36,0.26)', '#B54715', '#D95D24', '#EA6738', '#C2410C', 'rgba(194,65,12,0.75)', 'rgba(217,93,36,0.20)', '217,93,36') +
      elDef(18, 'rgba(109,40,217,0.24)', '#5B21B6', '#7C3AED', '#7C3AED', '#5B21B6', 'rgba(91,33,182,0.75)', 'rgba(109,40,217,0.22)', '124,58,237') +
      elDef('f', 'rgba(37,99,235,0.24)', '#1E40AF', '#2563EB', '#3B82F6', '#1D4ED8', 'rgba(29,78,216,0.72)', 'rgba(37,99,235,0.18)', '37,99,235') +
      '--p2-orch-fg:#5B21B6;--p2-orch-line:linear-gradient(90deg,#7C3AED 0%,#D97706 100%);}',
    R + '[data-kit="crystal-light"]{--p2-float-bg:#F4F7FB;--p2-mist-bg:linear-gradient(180deg,rgba(255,255,255,0.62) 0%,rgba(243,247,253,0.48) 100%);--p2-mist-bd:rgba(15,23,42,0.068);--p2-mist-inner:inset 0 1px 0 rgba(255,255,255,0.68);--p2-spot-rgb:37,99,235;--p2-hairline:rgba(15,23,42,0.068);--p2-float-shadow:0 10px 28px rgba(15,23,42,0.10);--p2-fg:#0F172A;--p2-sub:#3B475C;--p2-aux-idle:#56647B;--p2-dim:#566378;--p2-blind-fg:#9EA9BB;--p2-blind-num:#B8C2D1;--p2-blind-hover-bg:rgba(15,23,42,0.056);--p2-blind-hover-ring:rgba(15,23,42,0.13);--p2-blind-hover-fg:#1E293B;--p2-near1-bg:rgba(37,99,235,0.016);--p2-near1-fg:#53627A;--p2-near1-num:#748399;--p2-near2-bg:transparent;--p2-near2-fg:#76849A;--p2-near2-num:#94A0B3;--p2-rail-line:rgba(15,23,42,0.11);--p2-cursor:#2563EB;--p2-focus:#2563EB;--p2-aux-accent:#C25929;--p2-lock-dash:rgba(71,85,105,0.32);--p2-lock-dot:#64748B;--p2-lock-fg:#6E7B91;--p2-hover-wash:rgba(15,23,42,0.045);--p2-idle-bg:rgba(255,255,255,0.58);--p2-idle-hover:rgba(255,255,255,0.90);}',
    R + '[data-kit="alabaster-light"]{--p2-float-bg:#F6F4EE;--p2-mist-bg:linear-gradient(180deg,rgba(255,253,248,0.64) 0%,rgba(244,240,231,0.48) 100%);--p2-mist-bd:rgba(52,40,26,0.072);--p2-mist-inner:inset 0 1px 0 rgba(255,253,248,0.72);--p2-spot-rgb:180,104,52;--p2-hairline:rgba(52,40,26,0.072);--p2-float-shadow:0 10px 28px rgba(42,32,20,0.10);--p2-fg:#1C1814;--p2-sub:#463E36;--p2-aux-idle:#62594E;--p2-dim:#62594E;--p2-blind-fg:#ABA396;--p2-blind-num:#C2BBAE;--p2-blind-hover-bg:rgba(42,32,20,0.058);--p2-blind-hover-ring:rgba(42,32,20,0.13);--p2-blind-hover-fg:#2A241E;--p2-near1-bg:rgba(180,104,52,0.016);--p2-near1-fg:#62574A;--p2-near1-num:#837768;--p2-near2-bg:transparent;--p2-near2-fg:#83796D;--p2-near2-num:#9F9689;--p2-rail-line:rgba(52,40,26,0.12);--p2-cursor:#C25934;--p2-focus:#B45309;--p2-aux-accent:#B54D28;--p2-lock-dash:rgba(98,88,74,0.32);--p2-lock-dot:#78716C;--p2-lock-fg:#787065;--p2-hover-wash:rgba(42,32,20,0.048);--p2-idle-bg:rgba(255,253,249,0.62);--p2-idle-hover:rgba(255,255,255,0.92);' +
      elDef(10, 'rgba(194,89,41,0.26)', '#B54715', '#C25934', '#DC6536', '#B44318', 'rgba(180,67,24,0.75)', 'rgba(194,89,41,0.20)', '194,89,41') +
      '--p2-orch-line:linear-gradient(90deg,#7C3AED 0%,#B45309 100%);}',
    [1, 6, 10, 18].map(followBind).join('\n'),
    R + '[data-accent="follow"][data-active-kind="aux"]{--p2-cursor:var(--p2-aux-accent);--p2-active-rgb:224,138,91;}',
    R + '[data-accent="follow"][data-theme="light"][data-active-kind="aux"]{--p2-active-rgb:194,89,41;}',
    R + '[data-accent="cobalt"]{--p2-cursor:#3B82F6;--p2-focus:#3B82F6;--p2-aux-accent:#3B82F6;--p2-active-rgb:59,130,246;}',
    R + '[data-accent="iris"]{--p2-cursor:#8B5CF6;--p2-focus:#8B5CF6;--p2-aux-accent:#8B5CF6;--p2-active-rgb:139,92,246;}',
    R + '[data-accent="amber"]{--p2-cursor:#D97706;--p2-focus:#F59E0B;--p2-aux-accent:#D97706;--p2-active-rgb:217,119,6;}',
    R + '[data-accent="mono"][data-theme="dark"]{--p2-cursor:#E2E8F0;--p2-focus:#CBD5E1;--p2-aux-accent:#E2E8F0;--p2-orch-fg:#F8FAFC;--p2-orch-line:#E2E8F0;--p2-sel-ink:#0F172A;--p2-active-rgb:226,232,240;}',
    R + '[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail{--p2-el-bd:rgba(226,232,240,0.24);--p2-el-fg:#D8E0EC;--p2-el-prism:#CBD5E1;--p2-el-sel:linear-gradient(155deg,#F1F5F9 0%,#CBD5E1 100%);--p2-el-sel-bd:#F8FAFC;--p2-el-glow:rgba(226,232,240,0.20);--p2-el-rgb:226,232,240;}',
    R + '[data-accent="mono"][data-theme="light"]{--p2-cursor:#1E293B;--p2-focus:#334155;--p2-aux-accent:#1E293B;--p2-orch-fg:#0F172A;--p2-orch-line:#334155;--p2-sel-ink:#F8FAFC;--p2-active-rgb:30,41,59;}',
    R + '[data-accent="mono"][data-theme="light"] .ag-pp2d-cell.is-avail{--p2-el-bd:rgba(30,41,59,0.24);--p2-el-fg:#1E293B;--p2-el-prism:#334155;--p2-el-sel:linear-gradient(155deg,#334155 0%,#0F172A 100%);--p2-el-sel-bd:#0F172A;--p2-el-glow:rgba(15,23,42,0.16);--p2-el-rgb:30,41,59;}',
    P + 'shell{position:relative;width:min(100%,760px);min-height:224px;max-height:268px;box-sizing:border-box;display:flex;flex-direction:column;gap:7px;padding:9px 10px 6px;background:var(--p2-mist-bg);border:1px solid var(--p2-mist-bd);border-radius:var(--p2-radius);box-shadow:var(--p2-mist-inner);color:var(--p2-fg);overflow:hidden;}',
    P + 'shell::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;z-index:3;pointer-events:none;background:linear-gradient(90deg,transparent 4%,rgba(var(--p2-active-rgb),0.18) 24%,rgba(var(--p2-active-rgb),0.54) 50%,rgba(var(--p2-active-rgb),0.18) 76%,transparent 96%);transition:opacity var(--p2-open-dur) ease;}',
    P + 'shell::after{content:"";position:absolute;top:0;left:0;width:40%;height:1.5px;z-index:4;pointer-events:none;opacity:0;transform:translateX(-110%);background:linear-gradient(90deg,transparent,rgba(var(--p2-active-rgb),0.72) 32%,rgba(255,255,255,0.76) 50%,rgba(var(--p2-active-rgb),0.72) 68%,transparent);}',
    R + '[data-motion="ultra"] .ag-pp2d-shell.is-beam-a::after{animation:agPp2dBeamA 300ms cubic-bezier(0.22,0.72,0.28,1) both;}',
    R + '[data-motion="ultra"] .ag-pp2d-shell.is-beam-b::after{animation:agPp2dBeamB 300ms cubic-bezier(0.22,0.72,0.28,1) both;}',
    P + 'veil{display:none;position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transform:translateX(-100%);background:linear-gradient(108deg,transparent 18%,rgba(var(--p2-active-rgb),var(--p2-veil-alpha)) 48%,rgba(255,255,255,0.06) 54%,transparent 82%);}',
    R + '[data-motion="ultra"][data-enter="1"] .ag-pp2d-veil{display:block;animation:agPp2dVeil 240ms cubic-bezier(0.18,0.85,0.32,1) both;}',
    P + 'spot{display:none;position:absolute;inset:0;z-index:1;pointer-events:none;opacity:var(--p2-spot-op,0);transition:opacity 180ms ease;background:radial-gradient(156px circle at var(--p2-mx,50%) var(--p2-my,50%),rgba(var(--p2-spot-rgb),var(--p2-spot-alpha)) 0%,rgba(var(--p2-spot-rgb),var(--p2-spot-mid)) 46%,transparent 74%);}',
    R + '[data-motion="ultra"][data-spot="1"] .ag-pp2d-spot{display:block;}',
    P + 'grid{position:relative;z-index:2;display:grid;grid-template-columns:repeat(18,minmax(0,1fr));grid-template-rows:repeat(7,minmax(22px,1fr));gap:2px;flex:1 1 auto;min-height:0;align-items:stretch;}',
    P + 'well{grid-column:3 / 13;grid-row:1 / 4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px 16px 3px;min-width:0;min-height:0;text-align:center;border:none;background:transparent;}',
    R + '[data-motion="standard"] .ag-pp2d-well.is-swap-a,' + R + '[data-motion="ultra"] .ag-pp2d-well.is-swap-a{animation:agPp2dSwapA var(--p2-swap-dur) cubic-bezier(0.2,0,0,1) both;}',
    R + '[data-motion="standard"] .ag-pp2d-well.is-swap-b,' + R + '[data-motion="ultra"] .ag-pp2d-well.is-swap-b{animation:agPp2dSwapB var(--p2-swap-dur) cubic-bezier(0.2,0,0,1) both;}',
    P + 'well-title{max-width:100%;font-size:13px;font-weight:620;line-height:1.25;letter-spacing:-0.01em;color:var(--p2-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    P + 'well-sub{max-width:100%;font-size:10.5px;font-weight:450;line-height:1.55;color:var(--p2-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    P + 'effort-row{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:2px;min-height:20px;max-width:100%;}',
    P + 'effort-row[hidden],' + P + 'effort-bar[hidden],' + P + 'effort-note[hidden]{display:none;}',
    P + 'effort-bar{position:relative;display:inline-flex;align-items:center;gap:2px;padding:0 0 2px;border:none;border-bottom:1px solid var(--p2-rail-line);background:transparent;max-width:100%;}',
    P + 'effort-cursor{position:absolute;left:0;bottom:-1px;height:2px;width:0;border-radius:1px;background:var(--p2-cursor);opacity:0;pointer-events:none;transform:translateX(0);transition:transform var(--p2-cur-dur) var(--p2-cur-ease),width var(--p2-cur-dur) var(--p2-cur-ease),opacity 110ms ease,background-color 140ms ease;}',
    P + 'effort-bar[data-cursor-ready="1"] .ag-pp2d-effort-cursor{opacity:1;}',
    P + 'effort-btn{position:relative;appearance:none;border:none;background:transparent;color:var(--p2-sub);font-family:inherit;font-size:10.5px;font-weight:500;line-height:1.25;padding:2px 9px 3px;border-radius:3px;cursor:pointer;white-space:nowrap;transition:color var(--p2-cell-dur) ease;}',
    P + 'effort-btn:hover{color:var(--p2-fg);}',
    P + 'effort-btn.is-active{color:var(--p2-fg);font-weight:640;}',
    P + 'effort-bar:not([data-cursor-ready="1"]) .ag-pp2d-effort-btn.is-active::after{content:"";position:absolute;left:6px;right:6px;bottom:-3px;height:2px;border-radius:1px;background:var(--p2-cursor);}',
    P + 'effort-note{font-size:10px;font-weight:450;line-height:1.55;color:var(--p2-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
    C + '{position:relative;appearance:none;margin:0;padding:1px 2px;min-width:0;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:var(--p2-cell-r);background:transparent;border:1px solid transparent;color:var(--p2-blind-fg);font-family:inherit;cursor:default;user-select:none;-webkit-user-select:none;transition:background-color var(--p2-cell-dur) ease,border-color var(--p2-cell-dur) ease,color var(--p2-cell-dur) ease,transform var(--p2-cell-dur) ease,box-shadow var(--p2-cell-dur) ease;}',
    C + '.is-blind:hover{background:var(--p2-blind-hover-bg);box-shadow:inset 0 0 0 1px var(--p2-blind-hover-ring);color:var(--p2-blind-hover-fg);}',
    C + '.is-blind:hover .ag-pp2d-num{color:var(--p2-sub);}',
    R + '[data-motion="ultra"] .ag-pp2d-cell.is-blind[data-near="1"]{background:var(--p2-near1-bg);color:var(--p2-near1-fg);}',
    R + '[data-motion="ultra"] .ag-pp2d-cell.is-blind[data-near="1"] .ag-pp2d-num{color:var(--p2-near1-num);}',
    R + '[data-motion="ultra"] .ag-pp2d-cell.is-blind[data-near="2"]{background:var(--p2-near2-bg);color:var(--p2-near2-fg);}',
    R + '[data-motion="ultra"] .ag-pp2d-cell.is-blind[data-near="2"] .ag-pp2d-num{color:var(--p2-near2-num);}',
    P + 'num{position:absolute;top:1.5px;left:2.5px;font-size:6px;font-weight:550;line-height:1;color:var(--p2-blind-num);font-variant-numeric:tabular-nums;pointer-events:none;letter-spacing:-0.03em;transition:color var(--p2-cell-dur) ease,opacity var(--p2-cell-dur) ease;}',
    P + 'sym{font-size:9px;font-weight:560;line-height:1;margin-top:3px;pointer-events:none;letter-spacing:-0.01em;}',
    C + '.is-avail{--p2-el-bd:var(--p2-elf-bd);--p2-el-fg:var(--p2-elf-fg);--p2-el-prism:var(--p2-elf-prism);--p2-el-sel:var(--p2-elf-sel);--p2-el-sel-bd:var(--p2-elf-sel-bd);--p2-el-glow:var(--p2-elf-glow);--p2-el-rgb:var(--p2-elf-rgb);cursor:pointer;overflow:hidden;background:var(--p2-idle-bg);border:1px solid var(--p2-el-bd);color:var(--p2-el-fg);}',
    [1, 6, 10, 18].map(elBind).join('\n'),
    R + '[data-motion="ultra"][data-enter="1"] .ag-pp2d-cell.is-avail{animation:agPp2dCrystalIn 160ms cubic-bezier(0.2,0.85,0.28,1) var(--p2-stagger,0ms) both;}',
    C + '.is-avail::before{content:"";position:absolute;left:20%;right:20%;bottom:1px;height:1.5px;border-radius:1px;background:var(--p2-el-prism);opacity:0.78;pointer-events:none;transition:opacity var(--p2-cell-dur) ease,left var(--p2-cell-dur) ease,right var(--p2-cell-dur) ease;}',
    C + '.is-avail::after{content:"";position:absolute;inset:-4px -60%;pointer-events:none;opacity:0;transform:translateX(-110%) skewX(-24deg);background:linear-gradient(90deg,transparent,var(--p2-sheen) 50%,transparent);}',
    R + '[data-motion="ultra"] .ag-pp2d-cell.is-avail.is-sheen::after{animation:agPp2dSheen 280ms cubic-bezier(0.2,0.8,0.3,1) both;}',
    R + '[data-motion="standard"] .ag-pp2d-cell.is-avail.is-press,' + R + '[data-motion="ultra"] .ag-pp2d-cell.is-avail.is-press,' + R + '[data-motion="standard"] .ag-pp2d-aux-btn.is-press,' + R + '[data-motion="ultra"] .ag-pp2d-aux-btn.is-press{animation:agPp2dPress 220ms cubic-bezier(0.22,0.9,0.34,1) both;}',
    P + 'ripple{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:999px;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,0.38) 0%,rgba(var(--p2-el-rgb,var(--p2-active-rgb)),0.44) 44%,transparent 72%);animation:agPp2dRipple 320ms cubic-bezier(0.16,0.82,0.28,1) forwards;}',
    C + '.is-avail .ag-pp2d-num{color:currentColor;opacity:0.68;}',
    C + '.is-avail .ag-pp2d-sym{font-size:10px;font-weight:660;margin-top:2px;}',
    C + '.is-avail:hover{background:var(--p2-idle-hover);transform:translateY(-0.5px);}',
    R + '[data-motion="subtle"] .ag-pp2d-cell.is-avail:hover,' + R + '[data-motion="off"] .ag-pp2d-cell.is-avail:hover{transform:none;}',
    C + '.is-avail:hover::before{opacity:1;left:12%;right:12%;}',
    C + '.is-avail.is-selected{background:var(--p2-el-sel);border-color:var(--p2-el-sel-bd);color:var(--p2-sel-ink);box-shadow:inset 0 1px 0 rgba(255,255,255,0.34),0 2px 12px -2px var(--p2-el-glow);}',
    C + '.is-avail.is-selected::before{left:22%;right:22%;bottom:1.5px;opacity:0.88;background:rgba(255,255,255,0.62);}',
    R + '[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail.is-selected::before{background:rgba(15,23,42,0.42);}',
    C + '.is-avail.is-selected .ag-pp2d-num{opacity:0.88;}',
    C + '.is-orch-locked{background:transparent;border:1px dashed var(--p2-lock-dash);color:var(--p2-lock-fg);opacity:0.64;cursor:not-allowed;box-shadow:none;}',
    C + '.is-orch-locked::after{content:"";position:absolute;top:2.5px;right:2.5px;width:3.5px;height:3.5px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
    P + 'aux-rail{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:5px;flex:0 0 auto;min-height:22px;}',
    P + 'aux-rail::before{content:"";position:absolute;top:0;left:4px;right:4px;height:1px;background:linear-gradient(90deg,transparent,var(--p2-hairline) 12%,var(--p2-hairline) 88%,transparent);pointer-events:none;}',
    P + 'aux-list{display:flex;align-items:center;gap:4px;min-width:0;flex:1 1 auto;overflow-x:auto;scrollbar-width:none;}',
    P + 'aux-list::-webkit-scrollbar{display:none;}',
    P + 'aux-btn{position:relative;overflow:hidden;appearance:none;flex:0 0 auto;height:20px;padding:0 7px;border-radius:3px;display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;background:transparent;border:none;color:var(--p2-aux-idle);font-family:inherit;font-size:10px;font-weight:500;line-height:1.25;cursor:pointer;white-space:nowrap;transition:color var(--p2-cell-dur) ease,background-color var(--p2-cell-dur) ease;}',
    P + 'aux-btn:hover:not(.is-orch-locked){color:var(--p2-fg);background:var(--p2-hover-wash);}',
    P + 'aux-btn.is-selected{color:var(--p2-fg);font-weight:620;}',
    P + 'aux-btn.is-selected::before{content:"";position:absolute;left:6px;right:6px;bottom:0;height:1.5px;border-radius:1px;background:var(--p2-aux-accent);pointer-events:none;}',
    P + 'aux-btn.is-orch-latched{color:var(--p2-orch-fg);font-weight:620;}',
    P + 'aux-btn.is-orch-latched::before{content:"";position:absolute;left:6px;right:6px;bottom:0;height:1.5px;border-radius:1px;background:var(--p2-orch-line);pointer-events:none;}',
    P + 'aux-btn.is-orch-locked{background:transparent;border:none;border-radius:0;color:var(--p2-lock-fg);opacity:0.56;padding-right:12px;cursor:not-allowed;}',
    P + 'aux-btn.is-orch-locked::before{content:"";position:absolute;left:6px;right:10px;bottom:1px;height:0;border-bottom:1px dashed var(--p2-lock-dash);pointer-events:none;}',
    P + 'aux-btn.is-orch-locked::after{content:"";position:absolute;top:5px;right:4px;width:3px;height:3px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
    P + 'aux-meta{display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
    P + 'mode-pill{font-family:var(--ag-cs-mono-stack,"JetBrains Mono",Consolas,ui-monospace,monospace);font-size:9.5px;font-weight:520;line-height:1;color:var(--p2-dim);letter-spacing:0.03em;white-space:nowrap;padding:0 2px;background:transparent;}',
    P + 'close-btn{appearance:none;width:20px;height:20px;padding:0;border-radius:4px;border:1px solid transparent;background:transparent;color:var(--p2-sub);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 110ms ease,color 110ms ease;}',
    P + 'close-btn:hover{background:var(--p2-hover-wash);color:var(--p2-fg);}',
    R + ' :is(.ag-pp2d-cell,.ag-pp2d-effort-btn,.ag-pp2d-aux-btn,.ag-pp2d-close-btn):focus-visible{outline:2px solid var(--p2-focus);outline-offset:1px;z-index:2;}',
    R + '[data-compact="narrow"] .ag-pp2d-shell{padding:7px 8px 5px;gap:5px;}',
    R + '[data-compact="narrow"] .ag-pp2d-grid{gap:1.5px;}',
    R + '[data-compact="narrow"] .ag-pp2d-num,' + R + '[data-compact="narrow"] .ag-pp2d-mode-pill{display:none;}',
    R + '[data-compact="narrow"] .ag-pp2d-sym{margin-top:0;font-size:9px;}',
    R + '[data-short-viewport="1"] .ag-pp2d-shell{min-height:192px;max-height:224px;padding:6px 8px 4px;gap:4px;}',
    R + '[data-short-viewport="1"] .ag-pp2d-grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:1.5px;}',
    R + '[data-short-viewport="1"] .ag-pp2d-well-sub{display:none;}',
    '@keyframes agPp2dVeil{0%{opacity:0;transform:translateX(-85%);}35%{opacity:1;}100%{opacity:0;transform:translateX(105%);}}',
    '@keyframes agPp2dCrystalIn{0%{opacity:0.42;transform:translateY(3px) scale(0.96);}100%{opacity:1;transform:translateY(0) scale(1);}}',
    '@keyframes agPp2dPress{0%{transform:scale(1);}38%{transform:scale(0.93);}100%{transform:scale(1);}}',
    '@keyframes agPp2dRipple{0%{opacity:0.85;transform:scale(0.5);}100%{opacity:0;transform:scale(4.6);}}',
    '@keyframes agPp2dSheen{0%{opacity:0;transform:translateX(-110%) skewX(-24deg);}35%{opacity:0.95;}100%{opacity:0;transform:translateX(135%) skewX(-24deg);}}',
    '@keyframes agPp2dBeamA{0%{opacity:0;transform:translateX(-40%);}30%{opacity:1;}100%{opacity:0;transform:translateX(270%);}}',
    '@keyframes agPp2dBeamB{0%{opacity:0;transform:translateX(-40%);}30%{opacity:1;}100%{opacity:0;transform:translateX(270%);}}',
    '@keyframes agPp2dSwapA{0%{opacity:0.68;transform:translateY(2.5px);}100%{opacity:1;transform:translateY(0);}}',
    '@keyframes agPp2dSwapB{0%{opacity:0.68;transform:translateY(2.5px);}100%{opacity:1;transform:translateY(0);}}',
    '@media (max-height:360px){' + P + 'shell{min-height:192px;max-height:224px;padding:6px 8px 4px;gap:4px;}' + P + 'grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:1.5px;}' + P + 'well-sub{display:none;}}',
    '.ag-pp-hold-ring{position:fixed;pointer-events:none;z-index:2147483645;box-sizing:border-box;}',
    '.ag-pp-hold-ring svg{display:block;width:100%;height:100%;overflow:visible;}',
    '.ag-pp-mini-keycap{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:0.5px;height:16px;padding:0 5px;margin:0 3px 0 0;border-radius:4px;box-sizing:border-box;flex:0 0 auto;background:var(--mk-bg,rgba(255,255,255,0.045));color:var(--mk-fg,var(--secondary-foreground,#C8D0DF));border:1px solid var(--mk-border,rgba(218,228,255,0.19));box-shadow:none;font-family:var(--ag-cs-mono-stack,"JetBrains Mono","SF Mono",Consolas,ui-monospace,monospace);font-size:9.5px;font-weight:600;line-height:1;vertical-align:middle;pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;font-variant-numeric:tabular-nums;letter-spacing:0.015em;}',
    '.ag-pp-mk-z{position:relative;font-size:9px;font-weight:600;line-height:1;letter-spacing:0.01em;}',
    '.ag-pp-mk-z:empty{display:none;}',
    '.ag-pp-mk-sym{position:relative;font-size:9.5px;font-weight:600;line-height:1;letter-spacing:0.015em;}',
    'html[data-ag-pp-holding="1"] [role="tooltip"],html[data-ag-pp-open="1"] [role="tooltip"]{opacity:0 !important;visibility:hidden !important;pointer-events:none !important;}',
    'html[data-ag-cs-motion="off"] ' + R + ',html[data-ag-cs-motion="off"] ' + R + ' *{transition:none !important;animation:none !important;}',
    '@media (prefers-reduced-motion:reduce){:root:not([data-ag-cs-ignore-rm="1"]) ' + R + ',:root:not([data-ag-cs-ignore-rm="1"]) ' + R + ' *{transition:none !important;animation:none !important;}}',
  ].join('\n');

  function buildPicker2dCss() { return PICKER_2D_CSS; }

  function safeRemove(n) {
    if (!n) return;
    if (typeof n.remove === 'function') n.remove();
    else if (n.parentNode && typeof n.parentNode.removeChild === 'function') n.parentNode.removeChild(n);
    else if (n.parentElement && typeof n.parentElement.removeChild === 'function') n.parentElement.removeChild(n);
  }
  function setStyleVar(el, prop, val) {
    if (!el || !el.style) return;
    if (val === null || val === undefined || val === '') {
      if (typeof el.style.removeProperty === 'function') el.style.removeProperty(prop); else delete el.style[prop];
      return;
    }
    if (typeof el.style.setProperty === 'function') el.style.setProperty(prop, String(val)); else el.style[prop] = String(val);
  }
  function mkEl(doc, tag, cls, txt) {
    var el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined && txt !== null) el.textContent = String(txt);
    return el;
  }
  function mkSvg(doc, tag, attrs) {
    var el = typeof doc.createElementNS === 'function' ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
    if (attrs) { var ks = Object.keys(attrs); for (var i = 0; i < ks.length; i += 1) el.setAttribute(ks[i], String(attrs[ks[i]])); }
    return el;
  }
  function markPeriodicOwnedRoot(el) {
    if (!el || typeof el !== 'object') return el;
    if (typeof el.setAttribute === 'function') {
      el.setAttribute('data-ag-no-i18n', ''); el.setAttribute('data-ag-owned', '1'); el.setAttribute('translate', 'no');
      el.setAttribute('data-no-translate', '1'); el.setAttribute('data-ag-localization-skip', 'true');
      el.setAttribute('data-agy-no-translate', 'true'); el.setAttribute('data-antigravity-zh-skip', '1');
    }
    if (el.classList && typeof el.classList.add === 'function') { if (!el.classList.contains('notranslate')) el.classList.add('notranslate'); }
    else if (!/(?:^|\s)notranslate(?:\s|$)/.test(String(el.className || ''))) el.className = el.className ? el.className + ' notranslate' : 'notranslate';
    return el;
  }
  function ensureStyles(doc) {
    if (!doc) return null;
    var ex = typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null;
    if (ex) {
      if (ex.getAttribute && ex.getAttribute('data-p2d') !== '3') { ex.textContent = PICKER_2D_CSS; ex.setAttribute('data-p2d', '3'); }
      return ex;
    }
    var st = doc.createElement('style');
    st.id = STYLE_ID; st.setAttribute('id', STYLE_ID); st.setAttribute('data-p2d', '3'); st.textContent = PICKER_2D_CSS;
    var t = doc.head || doc.documentElement;
    if (t && typeof t.appendChild === 'function') t.appendChild(st);
    return st;
  }
  function cleanupUiResiduals(doc) {
    if (!doc) return;
    try {
      var de = doc.documentElement;
      if (de && typeof de.removeAttribute === 'function') { de.removeAttribute(ROOT_MARKER_ATTR); de.removeAttribute('data-ag-pp-open'); de.removeAttribute('data-ag-pp-holding'); }
    } catch (e) {}
    try {
      if (typeof doc.getElementById === 'function') { safeRemove(doc.getElementById(STYLE_ID)); safeRemove(doc.getElementById(ROOT_ID)); }
      if (typeof doc.querySelectorAll === 'function') {
        var list = doc.querySelectorAll('#' + STYLE_ID + ', #' + ROOT_ID + ', .ag-pp-hold-ring, .ag-pp-mini-keycap');
        for (var i = 0; i < list.length; i += 1) safeRemove(list[i]);
      }
    } catch (e2) {}
  }

  var cachedComputedThemeByDoc = typeof WeakMap === 'function' ? new WeakMap() : null;
  function invalidateComputedThemeCache(doc) { if (cachedComputedThemeByDoc && doc && typeof doc === 'object') cachedComputedThemeByDoc.delete(doc); }

  function detectLightDarkMode(doc, rt) {
    try {
      var de = doc && doc.documentElement;
      if (de && typeof de.getAttribute === 'function') {
        var ex = de.getAttribute('data-ag-cs-theme') || de.getAttribute('data-theme') || '';
        if (ex === 'light' || ex === 'dark') return ex;
      }
      if (de && de.classList && typeof de.classList.contains === 'function') {
        if (de.classList.contains('light') && !de.classList.contains('dark')) return 'light';
        if (de.classList.contains('dark')) return 'dark';
      }
      if (cachedComputedThemeByDoc && doc && typeof doc === 'object') {
        var hit = cachedComputedThemeByDoc.get(doc);
        if (hit === 'light' || hit === 'dark') return hit;
      }
      if (rt && typeof rt.getComputedStyle === 'function' && (doc.body || de)) {
        var bg = rt.getComputedStyle(doc.body || de).backgroundColor || '';
        var m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/i.exec(bg);
        if (m && (m[4] === undefined || parseFloat(m[4]) > 0.1)) {
          var res = 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]) > 145 ? 'light' : 'dark';
          if (cachedComputedThemeByDoc) cachedComputedThemeByDoc.set(doc, res);
          return res;
        }
      }
      var fb = rt && typeof rt.matchMedia === 'function' && rt.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      if (cachedComputedThemeByDoc && doc && typeof doc === 'object') cachedComputedThemeByDoc.set(doc, fb);
      return fb;
    } catch (e) { return 'dark'; }
  }

  function resolvePrismThemeProfile(doc, rt) {
    var de = doc && doc.documentElement;
    var ga = function (a) { try { return de && typeof de.getAttribute === 'function' ? de.getAttribute(a) || '' : ''; } catch (e) { return ''; } };
    var rawP = ga('data-ag-cs-palette').toLowerCase();
    var palette = rawP === 'warm' || rawP === 'claude' || rawP === 'host' || rawP === 'obsidian' ? rawP : 'obsidian';
    var theme = detectLightDarkMode(doc, rt), isLight = theme === 'light';
    var lightPreset = ga('data-ag-cs-light-preset').toLowerCase() === 'alabaster' ? 'alabaster' : 'crystal';
    var rawA = ga('data-ag-cs-accent').toLowerCase();
    var accent = rawA === 'cobalt' || rawA === 'iris' || rawA === 'amber' || rawA === 'mono' || rawA === 'follow' ? rawA : 'follow';
    var rawC = ga('data-ag-cs-corners').toLowerCase();
    var corners = rawC === 'sharp' || rawC === 'soft' ? rawC : 'balanced';
    var isWarm = palette === 'warm' || palette === 'claude';
    var kitId = isLight ? (isWarm || lightPreset === 'alabaster' ? 'alabaster-light' : 'crystal-light') : (isWarm ? 'warm-dark' : 'obsidian-dark');
    var primaryHex = accent === 'cobalt' ? (isLight ? '#2563EB' : '#669DF6') : accent === 'iris' ? (isLight ? '#7C3AED' : '#A58AF8') : accent === 'amber' ? (isLight ? '#D97706' : '#F2B84B') : accent === 'mono' ? (isLight ? '#334155' : '#D4D7E0') : kitId === 'warm-dark' ? '#D97757' : kitId === 'alabaster-light' ? '#B45309' : kitId === 'crystal-light' ? '#2563EB' : '#669DF6';
    return { id: kitId, theme: theme, isLight: isLight, palette: palette, lightPreset: lightPreset, accent: accent, isMono: accent === 'mono', corners: corners, primaryHex: primaryHex };
  }

  function resolveEffectiveMotion(doc, rt) {
    try {
      var de = doc && doc.documentElement;
      var ga = function (a) { return de && typeof de.getAttribute === 'function' ? String(de.getAttribute(a) || '').trim().toLowerCase() : ''; };
      var rawM = ga('data-ag-cs-motion'), perf = ga('data-ag-cs-perf-mode'), ignoreRm = ga('data-ag-cs-ignore-rm') === '1';
      var sysRm = Boolean(rt && typeof rt.matchMedia === 'function' && rt.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (rawM === 'off' || (sysRm && !ignoreRm)) return 'off';
      var tier = rawM === 'subtle' || rawM === 'standard' || rawM === 'ultra' ? rawM : 'standard';
      if ((perf === 'performance' || perf === 'eco') && (tier === 'standard' || tier === 'ultra')) return 'subtle';
      return tier;
    } catch (e) { return 'standard'; }
  }

  function isReducedMotion(doc, rt) { return resolveEffectiveMotion(doc, rt) === 'off'; }

  function resolveHoldRingStops(p) {
    if (p.accent === 'cobalt') return { track: p.isLight ? 'rgba(63,102,133,0.20)' : 'rgba(81,125,159,0.24)', stops: [['0%', '#3F6685'], ['100%', '#7DA4C4']] };
    if (p.accent === 'iris') return { track: p.isLight ? 'rgba(66,86,139,0.20)' : 'rgba(130,148,204,0.24)', stops: [['0%', '#42568B'], ['100%', '#8B9FD4']] };
    if (p.accent === 'amber') return { track: p.isLight ? 'rgba(180,108,42,0.22)' : 'rgba(214,162,84,0.24)', stops: [['0%', '#B46928'], ['100%', '#E0B06A']] };
    if (p.accent === 'mono') return { track: p.isLight ? 'rgba(35,38,44,0.18)' : 'rgba(212,215,224,0.20)', stops: p.isLight ? [['0%', '#23262C'], ['100%', '#525866']] : [['0%', '#F2F4F8'], ['100%', '#8E96A4']] };
    return { track: p.isLight ? 'rgba(51,65,85,0.18)' : 'rgba(226,232,240,0.22)', stops: [['0%', '#7DD3FC'], ['48%', '#3B82F6'], ['100%', '#8B5CF6']] };
  }

  function spawnHoldRing(doc, rt, btn, reqRaf, holdOpenDelayMs, holdRingDelayMs) {
    if (!doc || !doc.body || !btn || typeof btn.getBoundingClientRect !== 'function') return null;
    var rect = btn.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    var spec = resolveHoldRingStops(resolvePrismThemeProfile(doc, rt));
    var pad = 3, w = Math.round(rect.width + pad * 2), h = Math.round(rect.height + pad * 2), r = Math.min(Math.round(h / 2), 10);
    var wrap = markPeriodicOwnedRoot(mkEl(doc, 'div', 'ag-pp-hold-ring'));
    setStyleVar(wrap, 'left', Math.round(rect.left - pad) + 'px'); setStyleVar(wrap, 'top', Math.round(rect.top - pad) + 'px');
    setStyleVar(wrap, 'width', w + 'px'); setStyleVar(wrap, 'height', h + 'px');
    var perim = Math.max(40, Math.round(2 * (w + h)));
    var svg = mkSvg(doc, 'svg', { viewBox: '0 0 ' + w + ' ' + h, fill: 'none' }), defs = mkSvg(doc, 'defs');
    var grad = mkSvg(doc, 'linearGradient', { id: 'ag-pp-ring-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    for (var i = 0; i < spec.stops.length; i += 1) grad.appendChild(mkSvg(doc, 'stop', { offset: spec.stops[i][0], 'stop-color': spec.stops[i][1] }));
    defs.appendChild(grad); svg.appendChild(defs);
    svg.appendChild(mkSvg(doc, 'rect', { x: '1', y: '1', width: String(Math.max(2, w - 2)), height: String(Math.max(2, h - 2)), rx: String(r), ry: String(r), stroke: spec.track, 'stroke-width': '2' }));
    var prog = mkSvg(doc, 'rect', { x: '1', y: '1', width: String(Math.max(2, w - 2)), height: String(Math.max(2, h - 2)), rx: String(r), ry: String(r), stroke: 'url(#ag-pp-ring-grad)', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-dasharray': String(perim), 'stroke-dashoffset': String(perim) });
    svg.appendChild(prog); wrap.appendChild(svg); doc.body.appendChild(wrap);
    var remainMs = Math.max(80, (Number(holdOpenDelayMs) || 420) - (Number(holdRingDelayMs) || 110));
    var raf = reqRaf ? reqRaf(function () { setStyleVar(prog, 'transition', 'stroke-dashoffset ' + remainMs + 'ms linear'); prog.setAttribute('stroke-dashoffset', '0'); }) : 0;
    return { el: wrap, raf: raf };
  }

  return {
    STYLE_ID: STYLE_ID, ROOT_ID: ROOT_ID, ROOT_MARKER_ATTR: ROOT_MARKER_ATTR, PICKER_2D_CSS: PICKER_2D_CSS,
    buildPicker2dCss: buildPicker2dCss, safeRemove: safeRemove, setStyleVar: setStyleVar, mkEl: mkEl, mkSvg: mkSvg,
    markPeriodicOwnedRoot: markPeriodicOwnedRoot, ensureStyles: ensureStyles, cleanupUiResiduals: cleanupUiResiduals,
    invalidateComputedThemeCache: invalidateComputedThemeCache, detectLightDarkMode: detectLightDarkMode,
    resolvePrismThemeProfile: resolvePrismThemeProfile, resolveEffectiveMotion: resolveEffectiveMotion,
    isReducedMotion: isReducedMotion, resolveHoldRingStops: resolveHoldRingStops, spawnHoldRing: spawnHoldRing,
  };
});
