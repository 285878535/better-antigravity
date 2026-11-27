// Obsidian Prism - Low-Power 2D Periodic Model Picker Styles & Theme Engine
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

    /* 100% Pure ASCII CSS, 0 :has(), Gestalt v3.0 anti-fragmentation optics */
    var PICKER_2D_CSS = [
      '#ag-prism-periodic-picker-root{position:relative;inset:auto;z-index:24;flex:0 0 auto;width:100%;box-sizing:border-box;display:flex;justify-content:center;align-items:stretch;padding:6px 10px 8px;overflow:hidden;isolation:isolate;contain:layout style paint;font-family:"Inter","SF Pro Display",-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Noto Sans SC",sans-serif;',
      '--p2-bg:#121419;--p2-bg-grad:linear-gradient(180deg,#151820 0%,#101217 100%);--p2-border:rgba(255,255,255,0.085);--p2-shadow:0 8px 26px rgba(0,0,0,0.42);',
      '--p2-fg:#EEF2F7;--p2-sub:#98A3B5;--p2-dim:#667085;--p2-hairline:rgba(255,255,255,0.075);',
      '--p2-blind-bg:#161920;--p2-blind-bd:rgba(255,255,255,0.032);--p2-blind-fg:#5D677A;--p2-blind-num:#475060;--p2-blind-hover-bg:#21252F;--p2-blind-hover-fg:#C2CCE0;',
      '--p2-pill-bg:rgba(255,255,255,0.045);--p2-pill-bd:rgba(255,255,255,0.085);--p2-pill-fg:#B8C2D2;--p2-pill-hover-bg:rgba(255,255,255,0.09);--p2-pill-hover-fg:#F4F7FB;',
      '--p2-seg-track:rgba(255,255,255,0.055);--p2-seg-bd:rgba(255,255,255,0.08);--p2-seg-active-bg:#3B82F6;--p2-seg-active-fg:#FFFFFF;--p2-seg-active-shadow:0 1px 6px rgba(59,130,246,0.34);',
      '--p2-focus:#60A5FA;--p2-lock-dash:rgba(154,166,184,0.44);--p2-lock-dot:#7E8A9E;',
      '--p2-el1-bg:rgba(56,189,248,0.14);--p2-el1-bd:rgba(86,200,250,0.68);--p2-el1-fg:#BAE6FD;--p2-el1-sel:#0EA5E9;--p2-el1-glow:rgba(56,189,248,0.34);',
      '--p2-el6-bg:rgba(59,130,246,0.18);--p2-el6-bd:rgba(96,165,250,0.72);--p2-el6-fg:#DBEAFE;--p2-el6-sel:#2563EB;--p2-el6-glow:rgba(59,130,246,0.38);',
      '--p2-el10-bg:rgba(244,132,95,0.16);--p2-el10-bd:rgba(244,132,95,0.72);--p2-el10-fg:#FFEDD5;--p2-el10-sel:#EA580C;--p2-el10-glow:rgba(244,132,95,0.36);',
      '--p2-el18-bg:rgba(139,92,246,0.18);--p2-el18-bd:rgba(167,139,250,0.74);--p2-el18-fg:#EDE9FE;--p2-el18-sel:#7C3AED;--p2-el18-glow:rgba(139,92,246,0.38);',
      '--p2-elf-bg:rgba(102,157,246,0.16);--p2-elf-bd:rgba(102,157,246,0.62);--p2-elf-fg:#E2E8F0;--p2-elf-sel:#3B82F6;--p2-elf-glow:rgba(102,157,246,0.32);',
      '--p2-orch-bg:linear-gradient(120deg,rgba(139,92,246,0.22) 0%,rgba(245,185,66,0.20) 100%);--p2-orch-bd:rgba(218,176,112,0.68);--p2-orch-fg:#F5E6C8;',
      '--p2-aux-sel-bg:rgba(224,122,72,0.22);--p2-aux-sel-bd:rgba(236,142,96,0.74);--p2-aux-sel-fg:#FFF1E6;',
      '--p2-radius:12px;--p2-cell-r:5px;opacity:0;transform:translateY(6px);transition:opacity 160ms cubic-bezier(0.2,0,0,1),transform 180ms cubic-bezier(0.22,1,0.36,1);}',
      '#ag-prism-periodic-picker-root[data-open="1"]{opacity:1;transform:translateY(0);}',
      '#ag-prism-periodic-picker-root[data-closing="1"]{opacity:0;transform:translateY(6px);pointer-events:none;}',
      '#ag-prism-periodic-picker-root[data-in-flow="0"]{position:fixed;left:0;right:0;bottom:8px;top:auto;z-index:2147483640;padding:0 12px;}',
      '#ag-prism-periodic-picker-root[data-corners="sharp"]{--p2-radius:6px;--p2-cell-r:3px;}',
      '#ag-prism-periodic-picker-root[data-corners="soft"]{--p2-radius:16px;--p2-cell-r:7px;}',
      '#ag-prism-periodic-picker-root[data-kit="warm-dark"]{--p2-bg:#171412;--p2-bg-grad:linear-gradient(180deg,#1B1714 0%,#14110F 100%);--p2-border:rgba(235,212,184,0.10);--p2-fg:#F6EFE6;--p2-sub:#B6A796;--p2-dim:#857769;--p2-hairline:rgba(235,212,184,0.085);--p2-blind-bg:#1C1815;--p2-blind-bd:rgba(235,212,184,0.036);--p2-blind-fg:#786C60;--p2-blind-num:#5D5349;--p2-blind-hover-bg:#29231E;--p2-blind-hover-fg:#D7C8B7;--p2-pill-bg:rgba(245,230,210,0.05);--p2-pill-bd:rgba(235,212,184,0.11);--p2-pill-fg:#D0C2B2;--p2-pill-hover-bg:rgba(245,230,210,0.10);--p2-pill-hover-fg:#FAF3E9;--p2-seg-track:rgba(245,230,210,0.06);--p2-seg-bd:rgba(235,212,184,0.10);--p2-seg-active-bg:#D97757;--p2-seg-active-fg:#FFFDF9;--p2-seg-active-shadow:0 1px 6px rgba(217,119,87,0.34);--p2-focus:#E59A6E;--p2-lock-dash:rgba(196,178,158,0.44);--p2-lock-dot:#9A8B7C;}',
      '#ag-prism-periodic-picker-root[data-kit="crystal-light"]{--p2-bg:#F4F7FB;--p2-bg-grad:linear-gradient(180deg,#F7F9FC 0%,#F1F5FA 100%);--p2-border:rgba(30,41,59,0.11);--p2-shadow:0 8px 24px rgba(15,23,42,0.09);--p2-fg:#111827;--p2-sub:#4B5565;--p2-dim:#788496;--p2-hairline:rgba(30,41,59,0.08);--p2-blind-bg:#EFF3F8;--p2-blind-bd:transparent;--p2-blind-fg:#909CAE;--p2-blind-num:#A5B0BF;--p2-blind-hover-bg:#E2E8F1;--p2-blind-hover-fg:#334155;--p2-pill-bg:#EDF1F7;--p2-pill-bd:rgba(30,41,59,0.09);--p2-pill-fg:#334155;--p2-pill-hover-bg:#E2E8F2;--p2-pill-hover-fg:#0F172A;--p2-seg-track:#E9EEF5;--p2-seg-bd:rgba(30,41,59,0.07);--p2-seg-active-bg:#2563EB;--p2-seg-active-fg:#FFFFFF;--p2-seg-active-shadow:0 1px 6px rgba(37,99,235,0.26);--p2-focus:#2563EB;--p2-lock-dash:rgba(100,116,139,0.52);--p2-lock-dot:#64748B;--p2-el1-bg:#E6F4FE;--p2-el1-bd:#0284C7;--p2-el1-fg:#0369A1;--p2-el1-sel:#0284C7;--p2-el1-glow:rgba(2,132,199,0.20);--p2-el6-bg:#E0ECFF;--p2-el6-bd:#2563EB;--p2-el6-fg:#1D4ED8;--p2-el6-sel:#2563EB;--p2-el6-glow:rgba(37,99,235,0.22);--p2-el10-bg:#FDECE4;--p2-el10-bd:#D95D24;--p2-el10-fg:#B54715;--p2-el10-sel:#D95D24;--p2-el10-glow:rgba(217,93,36,0.20);--p2-el18-bg:#EDE8FE;--p2-el18-bd:#6D28D9;--p2-el18-fg:#5B21B6;--p2-el18-sel:#6D28D9;--p2-el18-glow:rgba(109,40,217,0.22);--p2-elf-bg:#E5EEFC;--p2-elf-bd:#2563EB;--p2-elf-fg:#1E40AF;--p2-elf-sel:#2563EB;--p2-elf-glow:rgba(37,99,235,0.18);--p2-orch-bg:linear-gradient(120deg,rgba(124,58,237,0.14) 0%,rgba(217,119,6,0.16) 100%);--p2-orch-bd:rgba(139,92,246,0.62);--p2-orch-fg:#4C1D95;--p2-aux-sel-bg:#FBE7DC;--p2-aux-sel-bd:#C25929;--p2-aux-sel-fg:#7C2D12;}',
      '#ag-prism-periodic-picker-root[data-kit="alabaster-light"]{--p2-bg:#F7F5F0;--p2-bg-grad:linear-gradient(180deg,#F9F7F3 0%,#F4F1EB 100%);--p2-border:rgba(68,58,44,0.12);--p2-shadow:0 8px 24px rgba(42,32,20,0.08);--p2-fg:#1E1B18;--p2-sub:#595147;--p2-dim:#857C70;--p2-hairline:rgba(68,58,44,0.085);--p2-blind-bg:#F3F0EA;--p2-blind-bd:transparent;--p2-blind-fg:#9B9387;--p2-blind-num:#AFA79B;--p2-blind-hover-bg:#E7E2D8;--p2-blind-hover-fg:#3D362E;--p2-pill-bg:#F0EDE6;--p2-pill-bd:rgba(68,58,44,0.10);--p2-pill-fg:#443C33;--p2-pill-hover-bg:#E7E2D8;--p2-pill-hover-fg:#1E1B18;--p2-seg-track:#ECE8E0;--p2-seg-bd:rgba(68,58,44,0.08);--p2-seg-active-bg:#2563EB;--p2-seg-active-fg:#FFFFFF;--p2-seg-active-shadow:0 1px 6px rgba(37,99,235,0.24);--p2-focus:#2563EB;--p2-lock-dash:rgba(116,108,96,0.54);--p2-lock-dot:#78716C;--p2-el1-bg:#E6F4FE;--p2-el1-bd:#0284C7;--p2-el1-fg:#0369A1;--p2-el1-sel:#0284C7;--p2-el1-glow:rgba(2,132,199,0.18);--p2-el6-bg:#E2ECFF;--p2-el6-bd:#2563EB;--p2-el6-fg:#1D4ED8;--p2-el6-sel:#2563EB;--p2-el6-glow:rgba(37,99,235,0.20);--p2-el10-bg:#FDECE3;--p2-el10-bd:#D95D24;--p2-el10-fg:#B54715;--p2-el10-sel:#D95D24;--p2-el10-glow:rgba(217,93,36,0.18);--p2-el18-bg:#EEE8FE;--p2-el18-bd:#6D28D9;--p2-el18-fg:#5B21B6;--p2-el18-sel:#6D28D9;--p2-el18-glow:rgba(109,40,217,0.20);--p2-elf-bg:#E6EEF9;--p2-elf-bd:#2563EB;--p2-elf-fg:#1E40AF;--p2-elf-sel:#2563EB;--p2-elf-glow:rgba(37,99,235,0.16);--p2-orch-bg:linear-gradient(120deg,rgba(124,58,237,0.13) 0%,rgba(217,119,6,0.17) 100%);--p2-orch-bd:rgba(139,92,246,0.58);--p2-orch-fg:#4C1D95;--p2-aux-sel-bg:#FBE6D9;--p2-aux-sel-bd:#C25929;--p2-aux-sel-fg:#7C2D12;}',
      '#ag-prism-periodic-picker-root[data-accent="cobalt"]{--p2-seg-active-bg:#2563EB;--p2-seg-active-shadow:0 1px 6px rgba(37,99,235,0.30);--p2-focus:#3B82F6;}',
      '#ag-prism-periodic-picker-root[data-accent="iris"]{--p2-seg-active-bg:#7C3AED;--p2-seg-active-shadow:0 1px 6px rgba(124,58,237,0.32);--p2-focus:#8B5CF6;}',
      '#ag-prism-periodic-picker-root[data-accent="amber"]{--p2-seg-active-bg:#D97706;--p2-seg-active-shadow:0 1px 6px rgba(217,119,6,0.32);--p2-focus:#F59E0B;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"]{--p2-seg-active-bg:#E2E8F0;--p2-seg-active-fg:#0F172A;--p2-seg-active-shadow:none;--p2-focus:#CBD5E1;--p2-orch-bg:rgba(226,232,240,0.14);--p2-orch-bd:rgba(226,232,240,0.58);--p2-orch-fg:#F8FAFC;--p2-aux-sel-bg:rgba(226,232,240,0.18);--p2-aux-sel-bd:rgba(226,232,240,0.64);--p2-aux-sel-fg:#FFFFFF;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail{background:rgba(226,232,240,0.10);border-color:rgba(226,232,240,0.55);color:#E2E8F0;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-selected{background:#E2E8F0;border-color:#F8FAFC;color:#0F172A;box-shadow:0 0 10px rgba(226,232,240,0.22);}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"]{--p2-seg-active-bg:#1E293B;--p2-seg-active-fg:#F8FAFC;--p2-seg-active-shadow:none;--p2-focus:#334155;--p2-orch-bg:#E2E8F0;--p2-orch-bd:#334155;--p2-orch-fg:#0F172A;--p2-aux-sel-bg:#DDE3EC;--p2-aux-sel-bd:#334155;--p2-aux-sel-fg:#0F172A;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"] .ag-pp2d-cell.is-avail{background:#E2E8F0;border-color:#334155;color:#0F172A;}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"] .ag-pp2d-cell.is-selected{background:#1E293B;border-color:#0F172A;color:#F8FAFC;box-shadow:0 0 10px rgba(30,41,59,0.16);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-shell{width:min(100%,760px);min-height:220px;max-height:268px;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;padding:8px 10px 7px;background:var(--p2-bg-grad);border:1px solid var(--p2-border);border-radius:var(--p2-radius);box-shadow:var(--p2-shadow);color:var(--p2-fg);overflow:hidden;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-grid{display:grid;grid-template-columns:repeat(18,minmax(0,1fr));grid-template-rows:repeat(7,minmax(22px,1fr));gap:3px;flex:1 1 auto;min-height:0;align-items:stretch;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well{grid-column:3 / 13;grid-row:1 / 4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0 8px;min-width:0;min-height:0;text-align:center;border:none;background:transparent;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well-title{max-width:100%;font-size:13px;font-weight:650;line-height:1.2;letter-spacing:-0.01em;color:var(--p2-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-well-sub{max-width:100%;font-size:10px;font-weight:450;line-height:1.25;color:var(--p2-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-row{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:3px;min-height:22px;max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;background:var(--p2-seg-track);border:1px solid var(--p2-seg-bd);max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-bar[hidden],#ag-prism-periodic-picker-root .ag-pp2d-effort-note[hidden]{display:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn{appearance:none;border:none;background:transparent;color:var(--p2-sub);font:550 10px/1 inherit;padding:4px 10px;border-radius:999px;cursor:pointer;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn:hover{color:var(--p2-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-btn.is-active{background:var(--p2-seg-active-bg);color:var(--p2-seg-active-fg);box-shadow:var(--p2-seg-active-shadow);font-weight:650;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-effort-note{font-size:10px;font-weight:500;color:var(--p2-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell{position:relative;appearance:none;margin:0;padding:1px 2px;min-width:0;min-height:0;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:var(--p2-cell-r);background:var(--p2-blind-bg);border:1px solid var(--p2-blind-bd);color:var(--p2-blind-fg);cursor:default;user-select:none;-webkit-user-select:none;transition:background-color 110ms ease,border-color 110ms ease,color 110ms ease,transform 110ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-blind:hover{background:var(--p2-blind-hover-bg);color:var(--p2-blind-hover-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-num{position:absolute;top:1.5px;left:2.5px;font-size:6px;font-weight:550;line-height:1;color:var(--p2-blind-num);font-variant-numeric:tabular-nums;pointer-events:none;letter-spacing:-0.03em;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-sym{font-size:9.5px;font-weight:600;line-height:1;margin-top:5px;pointer-events:none;letter-spacing:-0.01em;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail{cursor:pointer;border-width:1.25px;font-weight:650;background:var(--p2-elf-bg);border-color:var(--p2-elf-bd);color:var(--p2-elf-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail .ag-pp2d-num{color:currentColor;opacity:0.78;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail:hover{transform:translateY(-0.5px);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="1"]{background:var(--p2-el1-bg);border-color:var(--p2-el1-bd);color:var(--p2-el1-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="6"]{background:var(--p2-el6-bg);border-color:var(--p2-el6-bd);color:var(--p2-el6-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="10"]{background:var(--p2-el10-bg);border-color:var(--p2-el10-bd);color:var(--p2-el10-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail[data-z="18"]{background:var(--p2-el18-bg);border-color:var(--p2-el18-bd);color:var(--p2-el18-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected{background:var(--p2-elf-sel);border-color:var(--p2-elf-bd);color:#FFFFFF;box-shadow:0 0 12px var(--p2-elf-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected[data-z="1"]{background:var(--p2-el1-sel);border-color:var(--p2-el1-bd);color:#FFFFFF;box-shadow:0 0 12px var(--p2-el1-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected[data-z="6"]{background:var(--p2-el6-sel);border-color:var(--p2-el6-bd);color:#FFFFFF;box-shadow:0 0 12px var(--p2-el6-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected[data-z="10"]{background:var(--p2-el10-sel);border-color:var(--p2-el10-bd);color:#FFFFFF;box-shadow:0 0 12px var(--p2-el10-glow);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-avail.is-selected[data-z="18"]{background:var(--p2-el18-sel);border-color:var(--p2-el18-bd);color:#FFFFFF;box-shadow:0 0 12px var(--p2-el18-glow);}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="dark"] .ag-pp2d-cell.is-avail.is-selected{background:#E2E8F0;border-color:#F8FAFC;color:#0F172A;box-shadow:0 0 10px rgba(226,232,240,0.22);}',
      '#ag-prism-periodic-picker-root[data-accent="mono"][data-theme="light"] .ag-pp2d-cell.is-avail.is-selected{background:#1E293B;border-color:#0F172A;color:#F8FAFC;box-shadow:0 0 10px rgba(30,41,59,0.16);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-orch-locked{background:transparent;border:1px dashed var(--p2-lock-dash);color:var(--p2-dim);cursor:not-allowed;box-shadow:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-cell.is-orch-locked::after{content:"";position:absolute;top:2.5px;right:2.5px;width:4px;height:4px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-rail{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px solid var(--p2-hairline);flex:0 0 auto;min-height:24px;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-list{display:flex;align-items:center;gap:5px;min-width:0;flex:1 1 auto;overflow-x:auto;scrollbar-width:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-list::-webkit-scrollbar{display:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn{position:relative;appearance:none;flex:0 0 auto;height:22px;padding:0 9px;border-radius:999px;display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;background:var(--p2-pill-bg);border:1px solid var(--p2-pill-bd);color:var(--p2-pill-fg);font:550 10.5px/1 inherit;cursor:pointer;white-space:nowrap;transition:background-color 110ms ease,border-color 110ms ease,color 110ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn:hover:not(.is-orch-locked){background:var(--p2-pill-hover-bg);color:var(--p2-pill-hover-fg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-latched{background:var(--p2-orch-bg);border-color:var(--p2-orch-bd);color:var(--p2-orch-fg);font-weight:650;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-selected{background:var(--p2-aux-sel-bg);border-color:var(--p2-aux-sel-bd);color:var(--p2-aux-sel-fg);font-weight:650;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-locked{background:transparent;border:1px dashed var(--p2-lock-dash);color:var(--p2-dim);padding-right:14px;cursor:not-allowed;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-btn.is-orch-locked::after{content:"";position:absolute;top:4px;right:5px;width:4px;height:4px;border-radius:999px;background:var(--p2-lock-dot);pointer-events:none;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-aux-meta{display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-mode-pill{font:550 9.5px/1 var(--ag-cs-mono-stack,"JetBrains Mono",Consolas,ui-monospace,monospace);color:var(--p2-dim);letter-spacing:0.02em;white-space:nowrap;padding:3px 6px;border-radius:5px;background:var(--p2-pill-bg);}',
      '#ag-prism-periodic-picker-root .ag-pp2d-close-btn{appearance:none;width:22px;height:22px;padding:0;border-radius:6px;border:1px solid transparent;background:transparent;color:var(--p2-sub);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background-color 110ms ease,color 110ms ease;}',
      '#ag-prism-periodic-picker-root .ag-pp2d-close-btn:hover{background:var(--p2-pill-hover-bg);color:var(--p2-fg);}',
      '#ag-prism-periodic-picker-root :is(.ag-pp2d-cell,.ag-pp2d-effort-btn,.ag-pp2d-aux-btn,.ag-pp2d-close-btn):focus-visible{outline:2px solid var(--p2-focus);outline-offset:1px;z-index:2;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-shell{padding:6px 7px 6px;gap:5px;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-grid{gap:2px;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-num,#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-mode-pill{display:none;}',
      '#ag-prism-periodic-picker-root[data-compact="narrow"] .ag-pp2d-sym{margin-top:0;font-size:9px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-shell{min-height:192px;max-height:224px;padding:5px 8px 5px;gap:4px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:2px;}',
      '#ag-prism-periodic-picker-root[data-short-viewport="1"] .ag-pp2d-well-sub{display:none;}',
      '@media (max-height:560px){#ag-prism-periodic-picker-root .ag-pp2d-shell{min-height:192px;max-height:224px;padding:5px 8px 5px;gap:4px;}#ag-prism-periodic-picker-root .ag-pp2d-grid{grid-template-rows:repeat(7,minmax(18px,1fr));gap:2px;}#ag-prism-periodic-picker-root .ag-pp2d-well-sub{display:none;}}',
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
        if (existing.getAttribute && existing.getAttribute('data-p2d') !== '1') {
          existing.textContent = PICKER_2D_CSS;
          existing.setAttribute('data-p2d', '1');
        }
        return existing;
      }
      var styleEl = doc.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.setAttribute('id', STYLE_ID);
      styleEl.setAttribute('data-p2d', '1');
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
