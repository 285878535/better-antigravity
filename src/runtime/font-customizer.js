// 会话正文与代码自定义字体引擎（Issue #98）：严格防 CSS 注入消毒、受管 <style> 隔离、可选按需本机字体读取
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismFontCustomizer = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismFontCustomizer = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-custom-fonts-style';
  const CHAT_FONT_ATTR = 'data-ag-cs-chat-font';
  const MAX_CUSTOM_LEN = 160;
  const MAX_FAMILY_ITEMS = 8;

  const DEFAULT_CHAT_FALLBACK =
    "'Google Sans Flex', 'Google Sans', 'Google Sans Text', 'Inter', 'Segoe UI Variable', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  const DEFAULT_CODE_FALLBACK =
    "'Cascadia Code', 'JetBrains Mono', 'SF Mono', SFMono-Regular, Menlo, Monaco, Consolas, ui-monospace, monospace";

  const CHAT_FONT_PRESETS = Object.freeze({
    default: '',
    'system-sans':
      "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI Variable', 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei UI', 'Noto Sans CJK SC', sans-serif",
    'noto-sans':
      "'Noto Sans SC', 'Noto Sans TC', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans', 'PingFang SC', 'Microsoft YaHei UI', system-ui, sans-serif",
    inter:
      "'Inter', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, -apple-system, sans-serif",
    harmony:
      "'HarmonyOS Sans SC', 'HarmonyOS Sans', 'MiSans', 'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei UI', system-ui, sans-serif",
  });

  // 危险字符与 CSS 注入关键字拦截表（在去引号前对每段做前置否决）
  const DANGEROUS_TOKEN_RE =
    /[;{}()\\<>`$\r\n\0\x01-\x1f\x7f]|url\s*\(|expression\s*\(|@import|@charset|@font-face|@media|@layer|javascript:|data:/i;
  // 严格安全字符白名单：Unicode 字母（含拉丁/CJK/假名/韩文等）、数字、空格、-、_、.
  const SAFE_FAMILY_NAME_RE = /^[\p{L}\p{N} ._-]+$/u;
  const RESERVED_CSS_KEYWORDS = new Set([
    'inherit', 'initial', 'unset', 'revert', 'revert-layer', 'default', 'none', 'auto',
  ]);

  function sanitizeFontFamilyList(raw) {
    if (typeof raw !== 'string') return { families: [], hadRejected: false };
    const clipped = raw.slice(0, MAX_CUSTOM_LEN);
    if (!clipped.trim()) return { families: [], hadRejected: false };

    const segments = clipped.split(',');
    const families = [];
    const seen = new Set();
    let hadRejected = false;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const trimmedRaw = seg.trim();
      if (!trimmedRaw) continue;

      if (DANGEROUS_TOKEN_RE.test(trimmedRaw)) {
        hadRejected = true;
        continue;
      }

      // 去除首尾包裹引号（单引号或双引号），但不允许内部残留引号
      let unwrapped = trimmedRaw;
      while (
        unwrapped.length >= 2 &&
        ((unwrapped[0] === '"' && unwrapped[unwrapped.length - 1] === '"') ||
          (unwrapped[0] === "'" && unwrapped[unwrapped.length - 1] === "'"))
      ) {
        unwrapped = unwrapped.slice(1, -1).trim();
      }
      if (/['"]/.test(unwrapped)) {
        hadRejected = true;
        continue;
      }

      const collapsed = unwrapped.replace(/\s+/g, ' ').trim();
      if (!collapsed || collapsed.length > 64 || !SAFE_FAMILY_NAME_RE.test(collapsed)) {
        hadRejected = true;
        continue;
      }
      const lower = collapsed.toLowerCase();
      if (RESERVED_CSS_KEYWORDS.has(lower)) {
        hadRejected = true;
        continue;
      }
      if (seen.has(lower)) continue;
      seen.add(lower);
      families.push(collapsed);
      if (families.length >= MAX_FAMILY_ITEMS) break;
    }

    return { families, hadRejected };
  }

  function sanitizeFontFamilyInput(raw, kind = 'chat') {
    const { families } = sanitizeFontFamilyList(raw);
    if (families.length === 0) return '';
    const quoted = families.map((name) => JSON.stringify(name)).join(', ');
    if (kind === 'none') return quoted;
    const fallback = kind === 'code' ? DEFAULT_CODE_FALLBACK : DEFAULT_CHAT_FALLBACK;
    return `${quoted}, ${fallback}`;
  }

  function resolveChatFontStack(chatFont, chatFontCustom) {
    const mode = typeof chatFont === 'string' ? chatFont.trim() : 'default';
    if (!mode || mode === 'default') return '';
    if (mode === 'custom') {
      return sanitizeFontFamilyInput(chatFontCustom, 'chat');
    }
    return Object.prototype.hasOwnProperty.call(CHAT_FONT_PRESETS, mode) ? CHAT_FONT_PRESETS[mode] : '';
  }

  function resolveCodeFontStack(codeFont, codeFontCustom) {
    const mode = typeof codeFont === 'string' ? codeFont.trim() : 'default';
    if (mode !== 'custom') return '';
    return sanitizeFontFamilyInput(codeFontCustom, 'code');
  }

  const CHAT_FONT_SIZE_MAP = Object.freeze({ sm: '13px', md: '14px', lg: '15px', xl: '16px' });
  const CHAT_LINE_HEIGHT_MAP = Object.freeze({ compact: '1.48', normal: '1.65', relaxed: '1.82' });
  const SIDEBAR_FONT_SIZE_MAP = Object.freeze({ xs: '12px', sm: '12.5px', md: '13.5px', lg: '14.5px' });
  const CODE_FONT_SIZE_MAP = Object.freeze({ xs: '11.5px', sm: '12.5px', md: '13.5px', lg: '14.5px' });
  const VALID_UI_FONT_SIZES = new Set(['12px', '14px', '16px']);
  const BODY_SEL = ':is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],.ag-prism-thought-body)';
  const CODE_SEL = ':is(pre,code,.code-block,.code-line,kbd,[data-lexical-editor="true"] code,.monaco-editor .view-lines,[data-testid="background-task-command"],.ag-prism-thought-code,.ag-prism-thought-pre)';
  const SB_ROW_SEL = ':is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,button[data-testid="project-header"],[data-testid="new-conversation-button"],[data-testid="automations-button"])';

  const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
  const RGB_COLOR_RE = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/i;

  function sanitizeColorInput(raw) {
    if (typeof raw !== 'string') return '';
    const s = raw.trim().slice(0, 48);
    if (!s) return '';
    if (HEX_COLOR_RE.test(s)) return s;
    const m = RGB_COLOR_RE.exec(s);
    if (!m) return '';
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    if (r > 255 || g > 255 || b > 255) return '';
    if (m[4] !== undefined) {
      const a = Number(m[4]);
      if (!Number.isFinite(a) || a < 0 || a > 1) return '';
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }
    return `rgb(${r}, ${g}, ${b})`;
  }

  function colorToHexForPicker(raw, fallback = '#9EC5FF') {
    const clean = sanitizeColorInput(raw);
    if (!clean) return fallback;
    if (clean[0] === '#') {
      if (clean.length === 4 || clean.length === 5) {
        return '#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3];
      }
      return clean.slice(0, 7);
    }
    const m = RGB_COLOR_RE.exec(clean);
    if (!m) return fallback;
    const hex = (n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, '0');
    return `#${hex(m[1])}${hex(m[2])}${hex(m[3])}`;
  }

  function resolveSidebarFontStack(sidebarFont, chatFont, chatFontCustom) {
    const mode = typeof sidebarFont === 'string' ? sidebarFont.trim() : 'default';
    if (!mode || mode === 'default') return '';
    if (mode === 'follow-chat') return resolveChatFontStack(chatFont, chatFontCustom);
    return Object.prototype.hasOwnProperty.call(CHAT_FONT_PRESETS, mode) ? CHAT_FONT_PRESETS[mode] : '';
  }

  function buildCustomFontsCss(cfg) {
    const conf = cfg && typeof cfg === 'object' ? cfg : {};
    const chatStack = resolveChatFontStack(conf.chatFont, conf.chatFontCustom);
    const codeStack = resolveCodeFontStack(conf.codeFont, conf.codeFontCustom);
    const sbStack = resolveSidebarFontStack(conf.sidebarFont, conf.chatFont, conf.chatFontCustom);
    const uiSize = typeof conf.uiFontSize === 'string' && VALID_UI_FONT_SIZES.has(conf.uiFontSize.trim()) ? conf.uiFontSize.trim() : '';
    const chatFs = CHAT_FONT_SIZE_MAP[conf.chatFontSize] || '';
    const chatLh = CHAT_LINE_HEIGHT_MAP[conf.chatLineHeight] || '';
    const sbFs = SIDEBAR_FONT_SIZE_MAP[conf.sidebarFontSize] || '';
    const codeFs = CODE_FONT_SIZE_MAP[conf.codeFontSize] || '';
    const codeWrapOn = conf.codeWrap === 'on' || conf.codeWrap === true;
    const chatClr = sanitizeColorInput(conf.chatTextColor);
    const sbClr = sanitizeColorInput(conf.sidebarTextColor);
    const icClr = sanitizeColorInput(conf.inlineCodeColor);
    const icBg = sanitizeColorInput(conf.inlineCodeBg);
    const cbClr = sanitizeColorInput(conf.codeBlockColor);
    const cbBg = sanitizeColorInput(conf.codeBlockBg);
    if (!chatStack && !codeStack && !sbStack && !uiSize && !chatFs && !chatLh && !sbFs && !codeFs && !codeWrapOn && !chatClr && !sbClr && !icClr && !icBg && !cbClr && !cbBg) return '';

    const H = 'html[data-ag-cs-style]';
    const RESP = '[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"],.ag-prism-thought-body';
    const CODE = ':is(pre,code,.code-block,.code-line,.monaco-editor .view-lines)';
    const MONO = CODE_SEL;
    const rules = [];
    if (uiSize) {
      rules.push(
        `${H}{--ag-ui-font-size:${uiSize}}`,
        `${H} .theme-standalone{--text-base:${uiSize};font-size:var(--text-base)!important}`,
        `${H} :is(.agy-shell,.agy-inset-shell,[data-testid="conversation-view"],[data-testid="agent-input-box"],[data-testid="ag-prism-dock-host"]){--ag-ui-font-size:${uiSize};--text-base:${uiSize};font-size:${uiSize}}`,
        `${H} ${CODE}{font-size:revert}`
      );
    }
    if (chatStack) {
      rules.push(
        `${H} :is([data-testid="conversation-view"],${RESP},.ag-prism-thought-overlay,[data-testid="agent-input-box"] :is([data-lexical-editor="true"],[contenteditable="true"],textarea,input)){--font-sans:${chatStack};font-family:${chatStack} !important;}`,
        `${H} :is(${RESP}) :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd,a,strong,em){font-family:${chatStack} !important;}`,
        `${H} ${MONO}{font-family:var(--ag-cs-mono-stack) !important;}`,
        `${H} ${CODE} :is(span,div){font-family:inherit !important;}`
      );
    }
    if (chatFs) {
      rules.push(`${H} ${BODY_SEL},${H} ${BODY_SEL} :is(p,li,blockquote,td,th,dt,dd){font-size:${chatFs} !important;}`);
    }
    if (chatLh) {
      rules.push(`${H} ${BODY_SEL} :is(p,li,blockquote,td,th,dt,dd){line-height:${chatLh} !important;}`);
    }
    if (chatClr) {
      rules.push(`${H} ${BODY_SEL},${H} ${BODY_SEL} :is(p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd,strong,em){color:${chatClr} !important;}`);
    }
    if (sbStack) {
      rules.push(`${H}[data-ag-cs-style] :is([data-testid="sidebar-split"]>div:first-child,[data-testid="conversation-list-sidebar"]) :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,button[data-testid="project-header"],[data-testid="new-conversation-button"],[data-testid="automations-button"],[data-testid="section-header"],[data-testid="pinned-section-header"],[data-testid="sidebar-navigation-items"] :is(button,a)){font-family:${sbStack} !important;}`);
    }
    if (sbFs) {
      rules.push(`${H}[data-ag-cs-style]:not([data-ag-cs-sidebar-collapsed="1"]) ${SB_ROW_SEL},${H}[data-ag-cs-style]:not([data-ag-cs-sidebar-collapsed="1"]) :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,button[data-testid="project-header"]) .truncate{font-size:${sbFs} !important;}`);
    }
    if (sbClr) {
      rules.push(`${H}[data-ag-cs-style] :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,button[data-testid="project-header"],[data-testid="section-header"] :is(h2,button),[data-testid="pinned-section-header"] :is(h2,button)),${H}[data-ag-cs-style] :is([data-testid="conversation-row-sidebar"],.agy-sidebar-row,button[data-testid="project-header"]) :is(.truncate,span:not([data-testid="project-header-icon"])){color:${sbClr} !important;}`);
    }
    if (codeStack) {
      rules.push(
        `${H}[data-ag-cs-code-font="custom"]{--ag-cs-mono-stack:${codeStack};--font-mono:${codeStack} !important;--editor-font-family:${codeStack} !important;}`,
        `${H}[data-ag-cs-code-font="custom"] ${MONO}{font-family:${codeStack} !important;font-variant-ligatures:var(--_fvl) !important;font-feature-settings:var(--_ffs) !important;}`
      );
    }
    if (codeFs) {
      rules.push(`${H} :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="user-message"],[data-testid="message-content"],[data-testid="artifact-view"]) :is(pre,pre code,code,.code-block,.code-line){font-size:${codeFs} !important;}`);
    }
    if (codeWrapOn) {
      rules.push(`${H} :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) :is(pre,pre code,.code-block,.code-line){white-space:pre-wrap !important;overflow-wrap:anywhere !important;word-break:break-word !important;}`);
    }
    if (icClr || icBg) {
      const dec = `${icClr ? `color:${icClr} !important;` : ''}${icBg ? `background-color:${icBg} !important;` : ''}`;
      rules.push(`${H} :is([data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"],[data-testid="user-message-bubble"],.agy-user-bubble) :not(pre)>code{${dec}}`);
    }
    if (cbClr) {
      rules.push(`${H} :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) :is(pre,pre code,.code-block,.code-line){color:${cbClr} !important;}`);
    }
    if (cbBg) {
      rules.push(`${H} :is([data-testid="conversation-view"],[data-testid="planner-response-text"],[data-testid="agent-response"],[data-testid="artifact-view"]) :is(pre,.code-block){background-color:${cbBg} !important;}`);
    }
    return rules.join('\n');
  }

  function applyCustomFonts(cfg, docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    if (!doc) return { active: false, css: '' };
    const de = doc.documentElement;
    const conf = cfg && typeof cfg === 'object' ? cfg : {};
    const chatMode = typeof conf.chatFont === 'string' && conf.chatFont ? conf.chatFont : 'default';

    if (de) {
      try {
        if (chatMode && chatMode !== 'default') {
          if (de.getAttribute?.(CHAT_FONT_ATTR) !== chatMode) de.setAttribute?.(CHAT_FONT_ATTR, chatMode);
        } else if (de.hasAttribute?.(CHAT_FONT_ATTR)) {
          de.removeAttribute?.(CHAT_FONT_ATTR);
        }
      } catch {}
    }

    const css = buildCustomFontsCss(conf);
    const existing = typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null;
    if (!css) {
      if (existing) {
        try { existing.remove?.(); } catch {}
      }
      return { active: false, css: '' };
    }

    const host = doc.head || de;
    if (!host) return { active: false, css };
    let el = existing;
    if (!el) {
      el = doc.createElement('style');
      el.id = STYLE_ID;
      try { el.setAttribute?.('data-ag-prism-owned', '1'); } catch {}
      host.appendChild(el);
    }
    if (el.textContent !== css) {
      el.textContent = css;
    }
    if (el.parentNode !== host) {
      host.appendChild(el);
    }
    return { active: true, css };
  }

  // 仅在用户主动点击设置面板按钮时触发，绝不自动调用 window.queryLocalFonts()
  async function listLocalFontFamilies(winOverride) {
    const win = winOverride || (typeof window !== 'undefined' ? window : G);
    if (!win || typeof win.queryLocalFonts !== 'function') {
      return { ok: false, supported: false, denied: false, families: [] };
    }
    try {
      const fonts = await win.queryLocalFonts();
      const set = new Set();
      const list = [];
      if (Array.isArray(fonts) || (fonts && typeof fonts[Symbol.iterator] === 'function')) {
        for (const item of fonts) {
          const fam = item && typeof item.family === 'string' ? item.family.trim() : '';
          if (!fam || DANGEROUS_TOKEN_RE.test(fam) || !SAFE_FAMILY_NAME_RE.test(fam)) continue;
          const low = fam.toLowerCase();
          if (set.has(low)) continue;
          set.add(low);
          list.push(fam);
        }
      }
      list.sort((a, b) => a.localeCompare(b));
      return { ok: true, supported: true, denied: false, families: list };
    } catch {
      return { ok: false, supported: true, denied: true, families: [] };
    }
  }

  function dispose(docOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    if (!doc) return;
    try { doc.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
    try { doc.documentElement?.removeAttribute?.(CHAT_FONT_ATTR); } catch {}
  }

  return {
    STYLE_ID,
    CHAT_FONT_ATTR,
    MAX_CUSTOM_LEN,
    DEFAULT_CHAT_FALLBACK,
    DEFAULT_CODE_FALLBACK,
    CHAT_FONT_PRESETS,
    CHAT_FONT_SIZE_MAP,
    CHAT_LINE_HEIGHT_MAP,
    SIDEBAR_FONT_SIZE_MAP,
    CODE_FONT_SIZE_MAP,
    sanitizeFontFamilyList,
    sanitizeFontFamilyInput,
    sanitizeColorInput,
    colorToHexForPicker,
    resolveChatFontStack,
    resolveSidebarFontStack,
    resolveCodeFontStack,
    buildCustomFontsCss,
    applyCustomFonts,
    listLocalFontFamilies,
    dispose,
  };
});
