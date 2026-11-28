// Obsidian Prism - Low-Power 2D Periodic Model Picker Styles & Theme Engine (v2)
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') root.__agPeriodic2dStyle = api;
  if (typeof globalThis === 'object' && globalThis) globalThis.__agPeriodic2dStyle = api;
  if (typeof window === 'object' && window) window.__agPeriodic2dStyle = api;
})(
  typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this,
  function () {
    'use strict';

    var STYLE_ID = 'ag-prism-periodic-picker-css';
    var ROOT_ID = 'ag-prism-periodic-picker-root';
    var ROOT_MARKER_ATTR = 'data-ag-prism-periodic-picker';
    var SVG_NS = 'http://www.w3.org/2000/svg';

    /* 100% Pure ASCII CSS, 0 :has(), Obsidian Faceted Crystal x Frameless Native Melt */
    var PICKER_2D_CSS = [
      '#ag-prism-periodic-picker-root{position:relative;inset:auto;z-index:24;flex:0 0 auto;width:100%;box-sizing:border-box;display:flex;justify-content:center;align-items:stretch;padding:4px 10px 6px;overflow:hidden;isolation:isolate;contain:layout style paint;font-family:"Inter","SF Pro Display",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans SC",sans-serif;',
      '--p2-bg:transparent;--p2-float-bg:#111319;--p2-bg-grad:linear-gradient(180deg,rgba(255,255,255,0.022) 0%,rgba(255,255,255,0.005) 36px,transparent 84px);',
      '--p2-top-line:linear-gradient(90deg,transparent 4%,rgba(168,196,255,0.12) 22%,rgba(216,232,255,0.24) 50%,rgba(168,196,255,0.12) 78%,transparent 96%);',
      '--p2-hairline:rgba(210,224,255,0.065);--p2-float-shadow:0 12px 32px rgba(0,0,0,0.44);',
      '--p2-fg:#EEF2F8;--p2-sub:#AAB5C8;--p2-aux-idle:#8E9AAF;--p2-dim:#94A0B4;',
      '--p2-blind-fg:#3B4252;--p2-blind-num:#2B313E;--p2-blind-hover-bg:rgba(210,224,255,0.06);--p2-blind-hover-ring:rgba(210,224,255,0.14);--p2-blind-hover-fg:#DCE5F2;',
      '--p2-rail-line:rgba(210,224,255,0.12);--p2-cursor:#669DF6;--p2-focus:#60A5FA;--p2-aux-accent:#E08A5B;',
      '--p2-lock-dash:rgba(154,166,184,0.30);--p2-lock-dot:#7E8A9E;--p2-lock-fg:#6E7A8E;',
      '--p2-hover-wash:rgba(255,255,255,0.055);',
      '--p2-idle-bg:rgba(255,255,255,0.022);--p2-idle-hover:rgba(255,255,255,0.056);',
      '--p2-el1-bd:rgba(86,200,250,0.22);--p2-el1-fg:#9FDDFB;--p2-el1-prism:#38BDF8;--p2-el1-sel:linear-gradient(155deg,#1CA7EC 0%,#0284C7 100%);--p2-el1-sel-bd:rgba(147,225,255,0.68);--p2-el1-glow:rgba(56,189,248,0.28);',
      '--p2-el6-bd:rgba(102,157,246,0.24);--p2-el6-fg:#B8D2FD;--p2-el6-prism:#4F8BFF;--p2-el6-sel:linear-gradient(155deg,#3B82F6 0%,#1D4ED8 100%);--p2-el6-sel-bd:rgba(165,204,255,0.68);--p2-el6-glow:rgba(59,130,246,0.30);',
      '--p2-el10-bd:rgba(244,132,95,0.24);--p2-el10-fg:#FBD0BD;--p2-el10-prism:#F0784C;--p2-el10-sel:linear-gradient(155deg,#EA6738 0%,#C2410C 100%);--p2-el10-sel-bd:rgba(255,196,168,0.68);--p2-el10-glow:rgba(234,103,56,0.28);',
      '--p2-el18-bd:rgba(167,139,250,0.24);--p2-el18-fg:#D5C5FD;--p2-el18-prism:#9370F8;--p2-el18-sel:linear-gradient(155deg,#8B5CF6 0%,#6D28D9 100%);--p2-el18-sel-bd:rgba(216,198,255,0.68);--p2-el18-glow:rgba(139,92,246,0.30);',
      '--p2-elf-bd:rgba(120,165,245,0.22);--p2-elf-fg:#CBD5E1;--p2-elf-prism:#669DF6;--p2-elf-sel:linear-gradient(155deg,#3B82F6 0%,#2563EB 100%);--p2-elf-sel-bd:rgba(165,204,255,0.62);--p2-elf-glow:rgba(59,130,246,0.26);',
      '--p2-orch-fg:#F2DFBA;--p2-orch-line:linear-gradient(90deg,#A78BFA 0%,#EAB308 100%);',
      '--p2-sel-ink:#FFFFFF;--p2-radius:10px;--p2-cell-r:4px;',
      'opacity:0;transform:translateY(4px);transition:opacity 145ms cubic-bezier(0.2,0,0,1),transform 155ms cubic-bezier(0.2,0,0,1);}',
      '#ag-prism-periodic-picker-root[data-open="1"]{opacity:1;transform:translateY(0);}',
      '#ag-prism-periodic-picker-root[data-closing="1"]{opacity:0;transform:translateY(4px);pointer-events:none;}',
      '#ag-prism-periodic-picker-root[data-in-flow="0"]{position:fixed;left:0;right:0;bottom:8px;top:auto;z-index:2147483640;padding:0 12px;}',
      '#ag-prism-periodic-picker-root[data-in-flow="0"] .ag-pp2d-shell{background:var(--p2-float-bg);box-shadow:var(--p2-float-shadow);}',
      '#ag-prism-periodic-picker-root[data-corners="sharp"]{--p2-radius:4px;--p2-cell-r:2px;}',
      '#ag-prism-periodic-picker-root[data-corners="soft"]{--p2-radius:14px;--p2-cell-r:6px;}',
      '#ag-prism-periodic-picker-root[data-kit="warm-dark"]{--p2-bg:transparent;--p2-float-bg:#171513;--p2-bg-grad:linear-gradient(180deg,rgba(255,244,228,0.022) 0%,rgba(255,244,228,0.005) 36px,transparent 84px);--p2-top-line:linear-gradient(90deg,transparent 4%,rgba(235,204,172,0.12) 22%,rgba(244,218,188,0.24) 50%,rgba(235,204,172,0.12) 78%,transparent 96%);--p2-hairline:rgba(240,220,196,0.07);--p2-fg:#F4EFE8;--p2-sub:#C0B4A6;--p2-aux-idle:#9E9284;--p2-dim:#A29688;--p2-blind-fg:#4A433B;--p2-blind-num:#38322C;--p2-blind-hover-bg:rgba(245,230,210,0.06);--p2-blind-hover-ring:rgba(245,230,210,0.15);--p2-blind-hover-fg:#E7DBCE;--p2-rail-line:rgba(240,220,196,0.13);--p2-cursor:#D97757;--p2-focus:#E59A6E;--p2-aux-accent:#E08A5B;--p2-lock-dash:rgba(196,178,158,0.32);--p2-lock-dot:#9A8B7C;--p2-lock-fg:#807467;--p2-idle-bg:rgba(245,230,210,0.025);--p2-idle-hover:rgba(245,230,210,0.06);}',
      '#ag-prism-periodic-picker-root[data-kit="crystal-light"]{--p2-bg:transparent;--p2-float-bg:#F4F7FB;--p2-bg-grad:linear-gradient(180deg,rgba(255,255,255,0.36) 0%,rgba(255,255,255,0.08) 34px,transparent 80px);--p2-top-line:linear-gradient(90deg,transparent 4%,rgba(37,99,235,0.12) 22%,rgba(37,99,235,0.24) 50%,rgba(37,99,235,0.12) 78%,transparent 96%);--p2-hairline:rgba(15,23,42,0.068);--p2-float-shadow:0 10px 28px rgba(15,23,42,0.10);--p2-fg:#0F172A;--p2-sub:#3B475C;--p2-aux-idle:#56647B;--p2-dim:#566378;--p2-blind-fg:#AAB4C4;--p2-blind-num:#C0C9D6;--p2-blind-hover-bg:rgba(15,23,42,0.052);--p2-blind-hover-ring:rgba(15,23,42,0.12);--p2-blind-hover-fg:#1E293B;--p2-rail-line:rgba(15,23,42,0.11);--p2-cursor:#2563EB;--p2-focus:#2563EB;--p2-aux-accent:#C25929;--p2-lock-dash:rgba(71,85,105,0.32);--p2-lock-dot:#64748B;--p2-lock-fg:#6E7B91;--p2-hover-wash:rgba(15,23,42,0.045);--p2-idle-bg:rgba(255,255,255,0.52);--p2-idle-hover:rgba(255,255,255,0.86);--p2-el1-bd:rgba(2,132,199,0.24);--p2-el1-fg:#0369A1;--p2-el1-prism:#0284C7;--p2-el1-sel:linear-gradient(155deg,#0EA5E9 0%,#0369A1 100%);--p2-el1-sel-bd:rgba(2,132,199,0.75);--p2-el1-glow:rgba(2,132,199,0.20);--p2-el6-bd:rgba(37,99,235,0.24);--p2-el6-fg:#1D4ED8;--p2-el6-prism:#2563EB;--p2-el6-sel:linear-gradient(155deg,#3B82F6 0%,#1D4ED8 100%);--p2-el6-sel-bd:rgba(29,78,216,0.75);--p2-el6-glow:rgba(37,99,235,0.22);--p2-el10-bd:rgba(217,93,36,0.26);--p2-el10-fg:#B54715;--p2-el10-prism:#D95D24;--p2-el10-sel:linear-gradient(155deg,#EA6738 0%,#C2410C 100%);--p2-el10-sel-bd:rgba(194,65,12,0.75);--p2-el10-glow:rgba(217,93,36,0.20);--p2-el18-bd:rgba(109,40,217,0.24);--p2-el18-fg:#5B21B6;--p2-el18-prism:#7C3AED;--p2-el18-sel:linear-gradient(155deg,#7C3AED 0%,#5B21B6 100%);--p2-el18-sel-bd:rgba(91,33,182,0.75);--p2-el18-glow:rgba(109,40,217,0.22);--p2-elf-bd:rgba(37,99,235,0.24);--p2-elf-fg:#1E40AF;--p2-elf-prism:#2563EB;--p2-elf-sel:linear-gradient(155deg,#3B82F6 0%,#1D4ED8 100%);--p2-elf-sel-bd:rgba(29,78,216,0.72);--p2-elf-glow:rgba(37,99,235,0.18);--p2-orch-fg:#5B21B6;--p2-orch-line:linear-gradient(90deg,#7C3AED 0%,#D97706 100%);}',
      '#ag-prism-periodic-picker-root[data-kit="alabaster-light"]{--p2-bg:transparent;--p2-float-bg:#F6F4EE;--p2-bg-grad:linear-gradient(180deg,rgba(255,253,248,0.40) 0%,rgba(255,253,248,0.08) 34px,transparent 80px);--p2-top-line:linear-gradient(90deg,transparent 4%,rgba(140,104,64,0.14) 22%,rgba(180,104,52,0.26) 50%,rgba(140,104,64,0.14) 78%,transparent 96%);--p2-hairline:rgba(52,40,26,0.072);--p2-float-shadow:0 10px 28px rgba(42,32,20,0.10);--p2-fg:#1C1814;--p2-sub:#463E36;--p2-aux-idle:#62594E;--p2-dim:#62594E;--p2-blind-fg:#B5ADA0;--p2-blind-num:#C9C2B6;--p2-blind-hover-bg:rgba(42,32,20,0.055);--p2-blind-hover-ring:rgba(42,32,20,0.12);--p2-blind-hover-fg:#2A241E;--p2-rail-line:rgba(52,40,26,0.12);--p2-cursor:#C25934;--p2-focus:#B45309;--p2-aux-accent:#B54D28;--p2-lock-dash:rgba(98,88,74,0.32);--p2-lock-dot:#78716C;--p2-lock-fg:#787065;--p2-hover-wash:rgba(42,32,20,0.048);--p2-idle-bg:rgba(255,253,249,0.56);--p2-idle-hover:rgba(255,255,255,0.88);--p2-el1-bd:rgba(2,132,199,0.24);--p2-el1-fg:#0369A1;--p2-el1-prism:#0284C7;--p2-el1-sel:linear-gradient(155deg,#0EA5E9 0%,#0369A1 100%);--p2-el1-sel-bd:rgba(2,132,199,0.75);--p2-el1-glow:rgba(2,132,199,0.18);--p2-el6-bd:rgba(37,99,235,0.24);--p2-el6-fg:#1D4ED8;--p2-el6-prism:#2563EB;--p2-el6-sel:linear-gradient(155deg,#3B82F6 0%,#1D4ED8 100%);--p2-el6-sel-bd:rgba(29,78,216,0.75);--p2-el6-glow:rgba(37,99,235,0.20);--p2-el10-bd:rgba(194,89,41,0.26);--p2-el10-fg:#B54715;--p2-el10-prism:#C25934;--p2-el10-sel:linear-gradient(155deg,#DC6536 0%,#B44318 100%);--p2-el10-sel-bd:rgba(180,67,24,0.75);--p2-el10-glow:rgba(194,89,41,0.20);--p2-el18-bd:rgba(109,40,217,0.24);--p2-el18-fg:#5B21B6;--p2-el18-prism:#7C3AED;--p2-el18-sel:linear-gradient(155deg,#7C3AED 0%,#5B21B6 100%);--p2-el18-sel-bd:rgba(91,33,182,0.75);--p2-el18-glow:rgba(109,40,217,0.20);--p2-elf-bd:rgba(37,99,235,0.24);--p2-elf-fg:#1E40AF;--p2-elf-prism:#2563EB;--p2-elf-sel:linear-gradient(155deg,#3B82F6 0%,#1D4ED8 100%);--p2-elf-sel-bd:rgba(29,78,216,0.72);--p2-elf-glow:rgba(37,99,235,0.16);--p2-orch-fg:#5B21B6;--p2-orch-line:linear-gradient(90deg,#7C3AED 0%,#B45309 100%);}',
      '#ag-prism-periodic-picker-root[data-accent="follow"][data-active-z="1"]{--p2-cursor:var(--p2-el1-prism);}',
      '#ag-prism-periodic-picker-root[data-accent="follow"][data-active-z="6"]{--p2-cursor:var(--p2-el6-prism);}',
      '#ag-prism-periodic-picker-root[data-accent="follow"][data-active-z="10"]{--p2-cursor:var(--p2-el10-prism);}',
      '#ag-prism-periodic-picker-root[data-accent="follow"][data-active-z="18"]{--p2-cursor:var(--p2-el18-prism);}',
      '#ag-prism-periodic-picker-root[data-accent="follow"][data-active-kind="aux"]{--p2-cursor:var(--p2-aux-accent);}',
      '#ag-prism-periodic-picker-root[data-accent="cobalt"]{--p2-cursor:#3B82F6;--p2-focus:#3B82F6;--p2-aux-accent:#3B82F6;}',
      '#ag-prism-periodic-picker-root[data-accent="iris"]{--p2-cursor:#8B5CF6;--p2-focus:#8B5CF6;--p2-aux-accent:#8B5CF6;}',
      '#ag-prism-periodic-picker-root[data-accent="amber"]{--p2-cursor:#D97706;--p2-focus:#F59E0B;--p2-aux-accent:#D97706;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"]{--p2-cursor:#E2E8F0;--p2-focus:#CBD5E1;--p2-aux-accent:#E2E8F0;--p2-orch-fg:#F8FAFC;--p2-orch-line:#E2E8F0;--p2-sel-ink:#0F172A;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail{--p2-el-bd:rgba(226,232,240,0.24);--p2-el-fg:#D8E0EC;--p2-el-prism:#CBD5E1;--p2-el-sel:linear-gradient(155deg,#F1F5F9 0%,#CBD5E1 100%);--p2-el-sel-bd:#F8FAFC;--p2-el-glow:rgba(226,232,240,0.20);}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"]{--p2-cursor:#1E293B;--p2-focus:#334155;--p2-aux-accent:#1E293B;--p2-orch-fg:#0F172A;--p2-orch-line:#334155;--p2-sel-ink:#F8FAFC;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"] .ag-pp2d-cell.is-avail{--p2-el-bd:rgba(30,41,59,0.24);--p2-el-fg:#1E293B;--p2-el-prism:#334155;--p2-el-sel:linear-gradient(155deg,#334155 0%,#0F172A 100%);--p2-el-sel-bd:#0F172A;--p2-el-glow:rgba(15,23,42,0.16);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-shell{position:relative;width:min(100%,760px);min-height:224px;max-height:268px;box-sizing:border-box;display:flex;flex-direction:column;gap:7px;padding:9px 10px 6px;background:var(--p2-bg-grad);border:none;border-radius:0;box-shadow:none;color:var(--p2-fg);overflow:hidden;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-shell::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;background:var(--p2-top-line);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-grid{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));grid-template-rows:repeat(7,minmax(22px,1fr));gap:2px;flex:1 1 auto;min-height:0;align-items:stretch;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well{grid-column:3 / 13;grid-row:1 / 4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px 16px 3px;min-width:0;min-height:0;text-align:center;border:none;background:transparent;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well-title{max-width:100%;font-size:13px;font-weight:620;line-height:1.25;letter-spacing:-0.01em;color:var(--p2-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well-sub{max-width:100%;font-size:10.5px;font-weight:450;line-height:1.55;color:var(--p2-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-row{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:2px;min-height:20px;max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-row[hidden]{display:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar{position:relative;display:inline-flex;align-items:center;gap:2px;padding:0 0 2px;border:none;border-bottom:1px solid var(--p2-rail-line);background:transparent;max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar[hidden],#ag-prism-periodic-picker-root .ag-pp2d-effort-note[hidden]{display:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-cursor{position:absolute;left:0;bottom:-1px;height:2px;width:0;border-radius:1px;background:var(--p2-cursor);opacity:0;pointer-events:none;transform:translateX(0);transition:transform 145ms cubic-bezier(0.2,0,0,1),width 145ms cubic-bezier(0.2,0,0,1),opacity 120ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar[data-cursor-ready="1"] .ag-pp2d-effort-cursor{opacity:1;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn{position:relative;appearance:none;border:none;background:transparent;color:var(--p2-sub);font-family:inherit;font-size:10.5px;font-weight:500;line-height:1.25;padding:2px 9px 3px;border-radius:3px;cursor:pointer;white-space:nowrap;transition:color 130ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn:hover{color:var(--p2-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn.is-active{color:var(--p2-fg);font-weight:640;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar:not([data-cursor-ready="1"]) .ag-pp2d-effort-btn.is-active::after{content:"";position:absolute;left:6px;right:6px;bottom:-3px;height:2px;border-radius:1px;background:var(--p2-cursor);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-note{font-size:10px;font-weight:450;line-height:1.55;color:var(--p2-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell{position:relative;appearance:none;margin:0;padding:1px 2px;min-width:0;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:var(--p2-cell-r);background:transparent;border:1px solid transparent;color:var(--p2-blind-fg);font-family:inherit;cursor:default;user-select:none;-webkit-user-select:none;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease,transform 130ms ease,box-shadow 140ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-blind:hover{background:var(--p2-blind-hover-bg);box-shadow:inset 0 0 0 1px var(--p2-blind-hover-ring);color:var(--p2-blind-hover-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-blind:hover .ag-pp2d-num{color:var(--p2-sub);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-num{position:absolute;top:1.5px;left:2.5px;font-size:6px;font-weight:550;line-height:1;color:var(--p2-blind-num);font-variant-numeric:tabular-nums;pointer-events:none;letter-spacing:-0.03em;transition:color 120ms ease,opacity 120ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-sym{font-size:9px;font-weight:560;line-height:1;margin-top:3px;pointer-events:none;letter-spacing:-0.01em;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail{--p2-el-bd:var(--p2-elf-bd);--p2-el-fg:var(--p2-elf-fg);--p2-el-prism:var(--p2-elf-prism);--p2-el-sel:var(--p2-elf-sel);--p2-el-sel-bd:var(--p2-elf-sel-bd);--p2-el-glow:var(--p2-elf-glow);cursor:pointer;background:var(--p2-idle-bg);border:1px solid var(--p2-el-bd);color:var(--p2-el-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="1"]{--p2-el-bd:var(--p2-el1-bd);--p2-el-fg:var(--p2-el1-fg);--p2-el-prism:var(--p2-el1-prism);--p2-el-sel:var(--p2-el1-sel);--p2-el-sel-bd:var(--p2-el1-sel-bd);--p2-el-glow:var(--p2-el1-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="6"]{--p2-el-bd:var(--p2-el6-bd);--p2-el-fg:var(--p2-el6-fg);--p2-el-prism:var(--p2-el6-prism);--p2-el-sel:var(--p2-el6-sel);--p2-el-sel-bd:var(--p2-el6-sel-bd);--p2-el-glow:var(--p2-el6-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="10"]{--p2-el-bd:var(--p2-el10-bd);--p2-el-fg:var(--p2-el10-fg);--p2-el-prism:var(--p2-el10-prism);--p2-el-sel:var(--p2-el10-sel);--p2-el-sel-bd:var(--p2-el10-sel-bd);--p2-el-glow:var(--p2-el10-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="18"]{--p2-el-bd:var(--p2-el18-bd);--p2-el-fg:var(--p2-el18-fg);--p2-el-prism:var(--p2-el18-prism);--p2-el-sel:var(--p2-el18-sel);--p2-el-sel-bd:var(--p2-el18-sel-bd);--p2-el-glow:var(--p2-el18-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail::before{content:"";position:absolute;left:20%;right:20%;bottom:1px;height:1.5px;border-radius:1px;background:var(--p2-el-prism);opacity:0.78;pointer-events:none;transition:opacity 120ms ease,left 130ms ease,right 130ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail .ag-pp2d-num{color:currentColor;opacity:0.68;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail .ag-pp2d-sym{font-size:10px;font-weight:660;margin-top:2px;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail:hover{background:var(--p2-idle-hover);transform:translateY(-0.5px);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail:hover::before{opacity:1;left:12%;right:12%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected{background:var(--p2-el-sel);border-color:var(--p2-el-sel-bd);color:var(--p2-sel-ink);box-shadow:inset 0 1px 0 rgba(255,255,255,0.34),0 2px 12px -2px var(--p2-el-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected::before{left:22%;right:22%;bottom:1.5px;opacity:0.88;background:rgba(255,255,255,0.62);}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail.is-selected::before{background:rgba(15,23,42,0.42);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected .ag-pp2d-num{opacity:0.88;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-orch-locked{background:transparent;border:1px dashed var(--p2-lock-dash);color:var(--p2-lock-fg);opacity:0.64;cursor:not-allowed;box-shadow:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-orch-locked::after{content:"";position:absolute;top:2.5px;right:2.5px;width:3.5px;height:3.5px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-rail{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:5px;flex:0 0 auto;min-height:22px;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-rail::before{content:"";position:absolute;top:0;left:4px;right:4px;height:1px;background:linear-gradient(90deg,transparent,var(--p2-hairline) 12%,var(--p2-hairline) 88%,transparent);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-list{display:flex;align-items:center;gap:4px;min-width:0;flex:1 1 auto;overflow-x:auto;scrollbar-width:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-list::-webkit-scrollbar{display:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn{position:relative;appearance:none;flex:0 0 auto;height:20px;padding:0 7px;border-radius:3px;display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;background:transparent;border:none;color:var(--p2-aux-idle);font-family:inherit;font-size:10px;font-weight:500;line-height:1.25;cursor:pointer;white-space:nowrap;transition:color 120ms ease,background-color 120ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn:hover:not(.is-orch-locked){color:var(--p2-fg);background:var(--p2-hover-wash);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-selected{color:var(--p2-fg);font-weight:620;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-selected::before{content:"";position:absolute;left:6px;right:6px;bottom:0;height:1.5px;border-radius:1px;background:var(--p2-aux-accent);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-latched{color:var(--p2-orch-fg);font-weight:620;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-latched::before{content:"";position:absolute;left:6px;right:6px;bottom:0;height:1.5px;border-radius:1px;background:var(--p2-orch-line);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-locked{background:transparent;border:none;border-radius:0;color:var(--p2-lock-fg);opacity:0.56;padding-right:12px;cursor:not-allowed;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-locked::before{content:"";position:absolute;left:6px;right:10px;bottom:1px;height:0;border-bottom:1px dashed var(--p2-lock-dash);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-locked::after{content:"";position:absolute;top:5px;right:4px;width:3px;height:3px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-meta{display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-mode-pill{font-family:var(--ag-cs-mono-stack,"JetBrains Mono",Consolas,ui-monospace,monospace);font-size:9.5px;font-weight:520;line-height:1;color:var(--p2-dim);letter-spacing:0.03em;white-space:nowrap;padding:0 2px;background:transparent;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-close-btn{appearance:none;width:20px;height:20px;padding:0;border-radius:4px;border:1px solid transparent;background:transparent;color:var(--p2-sub);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 110ms ease,color 110ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-close-btn:hover{background:var(--p2-hover-wash);color:var(--p2-fg);}',
      '#ag-prism-periodic-picker-root :is(.ag-pp2d-cell,.ag-pp2d-effort-btn,.ag-pp2d-aux-btn,.ag-pp2d-close-btn):focus-visible{outline:2px solid var(--p2-focus);outline-offset:1px;z-index:2;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-shell{padding:7px 8px 5px;gap:5px;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-grid{gap:1.5px;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-num,#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-mode-pill{display:none;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-sym{margin-top:0;font-size:9px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-shell{min-height:192px;max-height:224px;padding:6px 8px 4px;gap:4px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:1.5px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-well-sub{display:none;}',
      '@media (max-height:360px){#ag-prism-periodic-picker-root .ag-pp2d-shell{min-height:192px;max-height:224px;padding:6px 8px 4px;gap:4px;}#ag-prism-periodic-picker-root .ag-pp2d-grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:1.5px;}#ag-prism-periodic-picker-root .ag-pp2d-well-sub{display:none;}}',
      '.ag-pp-hold-ring{position:fixed;pointer-events:none;z-index:2147483645;box-sizing:border-box;}',
      '.ag-pp-hold-ring svg{display:block;width:100%;height:100%;overflow:visible;}',
      '.ag-pp-mini-keycap{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:0.5px;height:16px;padding:0 5px;margin:0 3px 0 0;border-radius:4px;box-sizing:border-box;flex:0 0 auto;background:var(--mk-bg,rgba(255,255,255,0.045));color:var(--mk-fg,var(--secondary-foreground,#C8D0DF));border:1px solid var(--mk-border,rgba(218,228,255,0.19));box-shadow:none;font-family:var(--ag-cs-mono-stack,"JetBrains Mono","SF Mono",Consolas,ui-monospace,monospace);font-size:9.5px;font-weight:600;line-height:1;vertical-align:middle;pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;font-variant-numeric:tabular-nums;letter-spacing:0.015em;}',
      '.ag-pp-mk-z{position:relative;font-size:9px;font-weight:600;line-height:1;letter-spacing:0.01em;}',
      '.ag-pp-mk-z:empty{display:none;}',
      '.ag-pp-mk-sym{position:relative;font-size:9.5px;font-weight:600;line-height:1;letter-spacing:0.015em;}',
      'html[data-ag-pp-holding="1"] [role="tooltip"],html[data-ag-pp-open="1"] [role="tooltip"]{opacity:0 !important;visibility:hidden !important;pointer-events:none !important;}',
      'html[data-ag-cs-motion="off"] #ag-prism-periodic-picker-root,html[data-ag-cs-motion="off"] #ag-prism-periodic-picker-root *{transition:none !important;animation:none !important;}',
      '@media (prefers-reduced-motion:reduce){:root:not([data-ag-cs-ignore-rm="1"]) #ag-prism-periodic-picker-root,:root:not([data-ag-cs-ignore-rm="1"]) #ag-prism-periodic-picker-root *{transition:none !important;animation:none !important;}}',
    ].join('\n');

    function buildPicker2dCss() { return PICKER_2D_CSS; }

    function safeRemove(node) {
      if (!node) return;
      if (typeof node.remove === 'function') node.remove();
      else if (node.parentNode && typeof node.parentNode.removeChild === 'function') node.parentNode.removeChild(node);
      else if (node.parentElement && typeof node.parentElement.removeChild === 'function') node.parentElement.removeChild(node);
    }

    function setStyleVar(el, prop, val) {
      if (!el || !el.style) return;
      if (val === null || val === undefined || val === '') {
        if (typeof el.style.removeProperty === 'function') el.style.removeProperty(prop);
        else delete el.style[prop];
        return;
      }
      if (typeof el.style.setProperty === 'function') el.style.setProperty(prop, String(val));
      else el.style[prop] = String(val);
    }

    function mkEl(doc, tag, className, text) {
      var el = doc.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined && text !== null) el.textContent = String(text);
      return el;
    }

    function mkSvg(doc, tag, attrs) {
      var el = typeof doc.createElementNS === 'function' ? doc.createElementNS(SVG_NS, tag) : doc.createElement(tag);
      if (attrs) {
        var keys = Object.keys(attrs);
        for (var i = 0; i < keys.length; i += 1) el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
      return el;
    }

    function markPeriodicOwnedRoot(el) {
      if (!el || typeof el !== 'object') return el;
      if (typeof el.setAttribute === 'function') {
        el.setAttribute('data-ag-no-i18n', '');
        el.setAttribute('data-ag-owned', '1');
        el.setAttribute('translate', 'no');
        el.setAttribute('data-no-translate', '1');
        el.setAttribute('data-ag-localization-skip', 'true');
        el.setAttribute('data-agy-no-translate', 'true');
        el.setAttribute('data-antigravity-zh-skip', '1');
      }
      if (el.classList && typeof el.classList.add === 'function') {
        if (!el.classList.contains('notranslate')) el.classList.add('notranslate');
      } else if (!/(?:^|\s)notranslate(?:\s|$)/.test(String(el.className || ''))) {
        el.className = el.className ? el.className + ' notranslate' : 'notranslate';
      }
      return el;
    }

    function ensureStyles(doc) {
      if (!doc) return null;
      var existing = typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null;
      if (existing) {
        if (existing.getAttribute && existing.getAttribute('data-p2d') !== '2') {
          existing.textContent = PICKER_2D_CSS;
          existing.setAttribute('data-p2d', '2');
        }
        return existing;
      }
      var styleEl = doc.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.setAttribute('id', STYLE_ID);
      styleEl.setAttribute('data-p2d', '2');
      styleEl.textContent = PICKER_2D_CSS;
      var target = doc.head || doc.documentElement;
      if (target && typeof target.appendChild === 'function') target.appendChild(styleEl);
      return styleEl;
    }

    function cleanupUiResiduals(doc) {
      if (!doc) return;
      try {
        var de = doc.documentElement;
        if (de && typeof de.removeAttribute === 'function') {
          de.removeAttribute(ROOT_MARKER_ATTR);
          de.removeAttribute('data-ag-pp-open');
          de.removeAttribute('data-ag-pp-holding');
        }
      } catch (e) {}
      try {
        if (typeof doc.getElementById === 'function') {
          safeRemove(doc.getElementById(STYLE_ID));
          safeRemove(doc.getElementById(ROOT_ID));
        }
        if (typeof doc.querySelectorAll === 'function') {
          var list = doc.querySelectorAll('#' + STYLE_ID + ', #' + ROOT_ID + ', .ag-pp-hold-ring, .ag-pp-mini-keycap');
          for (var i = 0; i < list.length; i += 1) safeRemove(list[i]);
        }
      } catch (e2) {}
    }

    var cachedComputedThemeByDoc = typeof WeakMap === 'function' ? new WeakMap() : null;

    function invalidateComputedThemeCache(doc) {
      if (cachedComputedThemeByDoc && doc && typeof doc === 'object') cachedComputedThemeByDoc.delete(doc);
    }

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
      var theme = detectLightDarkMode(doc, rt);
      var isLight = theme === 'light';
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

    function isReducedMotion(doc, rt) {
      try {
        var de = doc && doc.documentElement;
        if (de && typeof de.getAttribute === 'function' && de.getAttribute('data-ag-cs-motion') === 'off') return true;
        if (de && typeof de.getAttribute === 'function' && de.getAttribute('data-ag-cs-ignore-rm') === '1') return false;
        if (rt && typeof rt.matchMedia === 'function') return Boolean(rt.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch (e) {}
      return false;
    }

    function resolveHoldRingStops(profile) {
      if (profile.accent === 'cobalt') return { track: profile.isLight ? 'rgba(63,102,133,0.20)' : 'rgba(81,125,159,0.24)', stops: [['0%', '#3F6685'], ['100%', '#7DA4C4']] };
      if (profile.accent === 'iris') return { track: profile.isLight ? 'rgba(66,86,139,0.20)' : 'rgba(130,148,204,0.24)', stops: [['0%', '#42568B'], ['100%', '#8B9FD4']] };
      if (profile.accent === 'amber') return { track: profile.isLight ? 'rgba(180,108,42,0.22)' : 'rgba(214,162,84,0.24)', stops: [['0%', '#B46928'], ['100%', '#E0B06A']] };
      if (profile.accent === 'mono') return { track: profile.isLight ? 'rgba(35,38,44,0.18)' : 'rgba(212,215,224,0.20)', stops: profile.isLight ? [['0%', '#23262C'], ['100%', '#525866']] : [['0%', '#F2F4F8'], ['100%', '#8E96A4']] };
      return { track: profile.isLight ? 'rgba(51,65,85,0.18)' : 'rgba(226,232,240,0.22)', stops: [['0%', '#7DD3FC'], ['48%', '#3B82F6'], ['100%', '#8B5CF6']] };
    }

    function spawnHoldRing(doc, rt, btn, reqRaf, holdOpenDelayMs, holdRingDelayMs) {
      if (!doc || !doc.body || !btn || typeof btn.getBoundingClientRect !== 'function') return null;
      var rect = btn.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return null;
      var spec = resolveHoldRingStops(resolvePrismThemeProfile(doc, rt));
      var pad = 3, w = Math.round(rect.width + pad * 2), h = Math.round(rect.height + pad * 2), r = Math.min(Math.round(h / 2), 10);
      var wrap = markPeriodicOwnedRoot(mkEl(doc, 'div', 'ag-pp-hold-ring'));
      setStyleVar(wrap, 'left', Math.round(rect.left - pad) + 'px');
      setStyleVar(wrap, 'top', Math.round(rect.top - pad) + 'px');
      setStyleVar(wrap, 'width', w + 'px');
      setStyleVar(wrap, 'height', h + 'px');
      var perim = Math.max(40, Math.round(2 * (w + h)));
      var svg = mkSvg(doc, 'svg', { viewBox: '0 0 ' + w + ' ' + h, fill: 'none' });
      var defs = mkSvg(doc, 'defs');
      var grad = mkSvg(doc, 'linearGradient', { id: 'ag-pp-ring-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
      for (var i = 0; i < spec.stops.length; i += 1) grad.appendChild(mkSvg(doc, 'stop', { offset: spec.stops[i][0], 'stop-color': spec.stops[i][1] }));
      defs.appendChild(grad);
      svg.appendChild(defs);
      svg.appendChild(mkSvg(doc, 'rect', { x: '1', y: '1', width: String(Math.max(2, w - 2)), height: String(Math.max(2, h - 2)), rx: String(r), ry: String(r), stroke: spec.track, 'stroke-width': '2' }));
      var prog = mkSvg(doc, 'rect', { x: '1', y: '1', width: String(Math.max(2, w - 2)), height: String(Math.max(2, h - 2)), rx: String(r), ry: String(r), stroke: 'url(#ag-pp-ring-grad)', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-dasharray': String(perim), 'stroke-dashoffset': String(perim) });
      svg.appendChild(prog);
      wrap.appendChild(svg);
      doc.body.appendChild(wrap);
      var remainMs = Math.max(80, (Number(holdOpenDelayMs) || 420) - (Number(holdRingDelayMs) || 110));
      var raf = reqRaf ? reqRaf(function () { setStyleVar(prog, 'transition', 'stroke-dashoffset ' + remainMs + 'ms linear'); prog.setAttribute('stroke-dashoffset', '0'); }) : 0;
      return { el: wrap, raf: raf };
    }

    return {
      STYLE_ID: STYLE_ID, ROOT_ID: ROOT_ID, ROOT_MARKER_ATTR: ROOT_MARKER_ATTR, PICKER_2D_CSS: PICKER_2D_CSS,
      buildPicker2dCss: buildPicker2dCss, safeRemove: safeRemove, setStyleVar: setStyleVar, mkEl: mkEl, mkSvg: mkSvg,
      markPeriodicOwnedRoot: markPeriodicOwnedRoot, ensureStyles: ensureStyles, cleanupUiResiduals: cleanupUiResiduals,
      invalidateComputedThemeCache: invalidateComputedThemeCache, detectLightDarkMode: detectLightDarkMode,
      resolvePrismThemeProfile: resolvePrismThemeProfile, isReducedMotion: isReducedMotion,
      resolveHoldRingStops: resolveHoldRingStops, spawnHoldRing: spawnHoldRing,
    };
  }
);
