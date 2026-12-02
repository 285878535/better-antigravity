// Obsidian Prism Ch22 Visual Accents: on-demand user bubble styles (prism/aura) & duotone 135deg permission icons
// Default off (classic + off => 0 B compiled / 0 B injected); 0 innerHTML, 0 :has(, 0 backdrop-filter, 0 blur()
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismVisualAccentsFactory = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismVisualAccentsFactory = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STYLE_ID = 'ag-prism-visual-accents-css';
  const ATTR_BUBBLE = 'data-ag-prism-bubble-style';
  const ATTR_PERM_TONE = 'data-ag-prism-perm-tone';
  const ATTR_PRESET = 'data-ag-prism-perm-preset';
  const ATTR_VA_SELECTED = 'data-ag-prism-va-selected';
  const ATTR_ORIG_SVG = 'data-ag-prism-va-orig-svg';
  const ATTR_OWNED_ICON = 'data-ag-prism-va-icon';

  const VALID_BUBBLE_STYLES = Object.freeze(['classic', 'prism', 'aura']);
  const VALID_PERM_TONES = Object.freeze(['off', 'duotone']);
  const PERM_PRESETS = Object.freeze(['request_review', 'default', 'auto', 'turbo', 'globe']);

  // @host-compat: Antigravity host permission trigger & popup menu selectors
  const SEL_TRIGGER = '[data-testid="permissions-selector-trigger"]';
  const SEL_MENU = '[data-testid="permissions-menu"]';
  const SEL_PRESET_OPT = '[data-testid^="permissions-preset-option-"]';
  const SEL_GLOBAL_OPT = '[data-testid="permissions-global-settings-option"]';

  const SHIELD_PATH =
    'M12 2.6 L19.2 5.4 C19.4 5.5 19.5 5.7 19.5 5.9 V11.4 C19.5 16.2 16.3 19.6 12.2 21.3 C12.07 21.35 11.93 21.35 11.8 21.3 C7.7 19.6 4.5 16.2 4.5 11.4 V5.9 C4.5 5.7 4.6 5.5 4.8 5.4 Z';
  const REVIEW_CHECK_PATH = 'M8.8 12.1 L11.0 14.3 L15.4 9.7';
  const AUTO_MAIN_STAR =
    'M10.2 4.1 C10.85 8.85 13.75 11.75 18.5 12.4 C13.75 13.05 10.85 15.95 10.2 20.7 C9.55 15.95 6.65 13.05 1.9 12.4 C6.65 11.75 9.55 8.85 10.2 4.1 Z';
  const AUTO_MINI_STAR =
    'M18.8 2.55 C19.15 4.45 20.15 5.45 22.05 5.8 C20.15 6.15 19.15 7.15 18.8 9.05 C18.45 7.15 17.45 6.15 15.55 5.8 C17.45 5.45 18.45 4.45 18.8 2.55 Z';
  const TURBO_BOLT_PATH = 'M13.2 2.4 L4.6 13.2 H11.6 L10.6 21.6 L19.4 10.8 H12.4 Z';

  // @host-compat: 9-locale fallback preset labels (zh-CN, zh-TW, en, ja, ko, es, fr, de, tr)
  const TEXT_PRESET_RULES = Object.freeze([
    {
      preset: 'request_review',
      re: /(?:request\s*review|ask\s*before|review\s*required|请求审查|請求審查|审查|審查|レビュー|검토\s*요청|검토|solicitar\s*revisi[oó]n|revisi[oó]n|demander\s*(?:une\s*)?r[eé]vision|r[eé]vision|überprüfung|ueberpruefung|prüfen|pruefen|inceleme\s*iste|inceleme|onay\s*iste)/i,
    },
    {
      preset: 'turbo',
      re: /(?:^|[\s\-_/·:])(?:turbo|极速|極速|ターボ|터보|h[ıi]zl[ıi])(?:$|[\s\-_/·:])|(?:turbo|极速|極速|ターボ|터보)/i,
    },
    {
      preset: 'auto',
      re: /(?:^|[\s\-_/·:])(?:auto|autonomous|自动|自動|オート|자동|autom[aá]tico|automatique|automatisch|otomatik)(?:$|[\s\-_/·:])|(?:自动|自動|オート|자동)/i,
    },
    {
      preset: 'default',
      re: /(?:^|[\s\-_/·:])(?:default|standard|默认|預設|デフォルト|기본|predeterminado|par\s*d[eé]faut|varsay[ıi]lan)(?:$|[\s\-_/·:])|(?:默认|預設|デフォルト|기본)/i,
    },
    {
      preset: 'globe',
      re: /(?:global\s*settings?|全局|全域|グローバル|전역|configuraci[oó]n\s*global|param[eè]tres\s*globaux|globale\s*einstellungen|genel\s*ayarlar)/i,
    },
  ]);

  // Compact theme token matrix for 4 themes + Mono dark/light (pure ASCII CSS generation)
  // Each df entry: [a, b, fillA, fillB, glowRadiusPx, glowRgba, barBlurPx, barRgba] (omit glow/bar for light => none)
  const DF_KEYS = ['review', 'default', 'auto', 'turbo', 'globe'];
  const THEME_TOKENS = [
    {
      sel: 'html[data-ag-cs-style]',
      bub: [
        'prism-fill:linear-gradient(180deg,rgba(232,240,255,.022) 0%,rgba(21,23,30,.99) 42%,rgba(19,21,27,1) 100%)',
        'prism-edge:linear-gradient(142deg,rgba(142,198,255,.38) 0%,rgba(164,188,248,.16) 6.5%,rgba(218,228,255,.085) 18%,rgba(218,228,255,.075) 82%,rgba(236,184,126,.16) 93.5%,rgba(246,202,144,.34) 100%)',
        'prism-sh:inset 0 1px 0 rgba(220,238,255,.095),inset 0 -1px 0 rgba(242,196,144,.052),0 8px 22px -14px rgba(0,0,0,.72)',
        'aura-fill:radial-gradient(88% 130% at 12% 4%,rgba(114,168,250,.105) 0%,transparent 64%),radial-gradient(82% 125% at 90% 98%,rgba(228,164,108,.088) 0%,transparent 66%),linear-gradient(180deg,rgba(24,26,35,.94) 0%,rgba(18,20,27,.96) 100%)',
        'aura-bd:rgba(214,226,252,.088)',
        'aura-sh:inset 0 1px 0 rgba(236,244,255,.08),0 6px 18px -12px rgba(0,0,0,.56)',
      ],
      df: [
        ['#E4F3FF', '#68BCFF', 'rgba(116,196,255,.13)', 'rgba(104,188,255,.015)', 2.4, 'rgba(108,190,255,.24)', 6, 'rgba(108,190,255,.34)'],
        ['#F1F5FB', '#97A9C4', 'rgba(218,230,248,.085)', 'rgba(151,169,196,.01)', 2, 'rgba(206,220,244,.16)', 5, 'rgba(206,220,244,.24)'],
        ['#FDE8B4', '#E5A13A', 'rgba(242,184,84,.13)', 'rgba(229,161,58,.015)', 2.4, 'rgba(238,174,68,.24)', 6, 'rgba(238,174,68,.32)'],
        ['#FDB098', '#DC504C', 'rgba(232,96,86,.135)', 'rgba(220,80,76,.015)', 2.5, 'rgba(228,86,80,.25)', 6, 'rgba(228,86,80,.36)'],
        ['#D8DFE9', '#8A95A8', 'rgba(210,220,236,.075)', 'rgba(138,149,168,.01)'],
      ],
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-palette="warm"]:not([data-ag-cs-theme="light"])',
      bub: [
        'prism-fill:linear-gradient(180deg,rgba(255,246,232,.022) 0%,rgba(31,29,26,.99) 42%,rgba(28,26,23,1) 100%)',
        'prism-edge:linear-gradient(142deg,rgba(206,220,236,.28) 0%,rgba(232,208,180,.13) 6.5%,rgba(245,235,218,.085) 18%,rgba(245,235,218,.075) 82%,rgba(230,154,108,.17) 93.5%,rgba(242,174,122,.34) 100%)',
        'prism-sh:inset 0 1px 0 rgba(255,246,232,.09),inset 0 -1px 0 rgba(232,154,108,.058),0 8px 22px -14px rgba(0,0,0,.72)',
        'aura-fill:radial-gradient(88% 130% at 12% 4%,rgba(212,200,182,.095) 0%,transparent 64%),radial-gradient(82% 125% at 90% 98%,rgba(219,130,88,.105) 0%,transparent 66%),linear-gradient(180deg,rgba(33,30,27,.94) 0%,rgba(27,25,22,.96) 100%)',
        'aura-bd:rgba(244,232,214,.095)',
        'aura-sh:inset 0 1px 0 rgba(255,244,228,.08),0 6px 18px -12px rgba(0,0,0,.56)',
      ],
      df: [
        ['#E8F3F5', '#78B9CC', 'rgba(128,190,208,.12)', 'rgba(120,185,204,.015)', 2.4, 'rgba(126,188,208,.22)', 6, 'rgba(126,188,208,.3)'],
        ['#F5EFE5', '#ACA192', 'rgba(238,228,212,.085)', 'rgba(172,161,146,.01)', 2, 'rgba(232,220,202,.15)', 5, 'rgba(232,220,202,.22)'],
        ['#FCE6B0', '#DF9A38', 'rgba(236,174,76,.13)', 'rgba(223,154,56,.015)', 2.4, 'rgba(232,166,66,.23)', 6, 'rgba(232,166,66,.3)'],
        ['#FCAD90', '#D65242', 'rgba(226,98,78,.135)', 'rgba(214,82,66,.015)', 2.5, 'rgba(222,92,74,.25)', 6, 'rgba(222,92,74,.34)'],
        ['#E2DBD0', '#9A9184', 'rgba(232,222,206,.075)', 'rgba(154,145,132,.01)'],
      ],
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]',
      bub: [
        'prism-fill:linear-gradient(180deg,#FFFFFF 0%,#FBFCFF 55%,#F8FAFE 100%)',
        'prism-edge:linear-gradient(142deg,rgba(37,99,235,.31) 0%,rgba(99,102,241,.13) 6.5%,rgba(15,23,42,.1) 18%,rgba(15,23,42,.09) 82%,rgba(217,119,6,.14) 93.5%,rgba(224,126,48,.28) 100%)',
        'prism-sh:inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(217,119,6,.068),0 6px 18px -10px rgba(30,58,138,.1),0 1px 2px rgba(15,23,42,.04)',
        'aura-fill:radial-gradient(88% 132% at 12% 4%,rgba(59,130,246,.105) 0%,transparent 64%),radial-gradient(84% 128% at 90% 98%,rgba(217,140,72,.088) 0%,transparent 66%),linear-gradient(180deg,#FFFFFF 0%,#F7FAFF 100%)',
        'aura-bd:rgba(30,58,138,.115)',
        'aura-sh:inset 0 1px 0 #FFFFFF,0 5px 16px -10px rgba(30,58,138,.12)',
      ],
      df: [
        ['#298BE6', '#1B4DA6', 'rgba(41,139,230,.125)', 'rgba(27,77,166,.02)'],
        ['#6E819C', '#35475E', 'rgba(71,92,122,.085)', 'rgba(53,71,94,.015)'],
        ['#DF8E16', '#A15508', 'rgba(223,142,22,.13)', 'rgba(161,85,8,.02)'],
        ['#E05543', '#AB2428', 'rgba(224,85,67,.13)', 'rgba(171,36,40,.02)'],
        ['#64748B', '#334155', 'rgba(71,85,105,.08)', 'rgba(51,65,85,.015)'],
      ],
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]:is([data-ag-cs-palette="warm"],[data-ag-cs-palette="obsidian"][data-ag-cs-light-preset="alabaster"])',
      bub: [
        'prism-fill:linear-gradient(180deg,#FFFDF9 0%,#FCF9F3 56%,#FAF6EE 100%)',
        'prism-edge:linear-gradient(142deg,rgba(64,102,138,.28) 0%,rgba(144,122,98,.12) 6.5%,rgba(42,32,20,.105) 18%,rgba(42,32,20,.095) 82%,rgba(194,89,52,.16) 93.5%,rgba(194,89,52,.3) 100%)',
        'prism-sh:inset 0 1px 0 #FFFFFF,inset 0 -1px 0 rgba(194,89,52,.068),0 6px 18px -10px rgba(68,52,32,.1),0 1px 2px rgba(42,32,20,.04)',
        'aura-fill:radial-gradient(88% 132% at 12% 4%,rgba(92,124,156,.088) 0%,transparent 64%),radial-gradient(84% 128% at 90% 98%,rgba(196,98,58,.105) 0%,transparent 66%),linear-gradient(180deg,#FFFDF9 0%,#FAF6EE 100%)',
        'aura-bd:rgba(62,48,32,.12)',
        'aura-sh:inset 0 1px 0 #FFFFFF,0 5px 16px -10px rgba(68,52,32,.12)',
      ],
      df: [
        ['#3480B0', '#1D4D76', 'rgba(52,128,176,.12)', 'rgba(29,77,118,.02)'],
        ['#7D7367', '#443C33', 'rgba(98,88,76,.085)', 'rgba(68,60,51,.015)'],
        ['#D0821B', '#934D0B', 'rgba(208,130,27,.13)', 'rgba(147,77,11,.02)'],
        ['#D2523C', '#9C251F', 'rgba(210,82,60,.13)', 'rgba(156,37,31,.02)'],
        ['#756B60', '#433B33', 'rgba(90,80,68,.08)', 'rgba(67,59,51,.015)'],
      ],
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"]:not([data-ag-cs-theme="light"])',
      bub: [
        'prism-fill:linear-gradient(180deg,rgba(255,255,255,.022) 0%,var(--_k0,#15171F) 44%,var(--_k0,#15171F) 100%)',
        'prism-edge:linear-gradient(142deg,rgba(242,245,250,.3) 0%,rgba(210,216,226,.12) 6.5%,rgba(255,255,255,.08) 18%,rgba(255,255,255,.07) 82%,rgba(220,224,232,.14) 93.5%,rgba(242,245,250,.26) 100%)',
        'aura-fill:radial-gradient(78% 120% at 10% 0%,rgba(232,236,244,.068) 0%,transparent 62%),radial-gradient(72% 115% at 92% 100%,rgba(190,196,208,.055) 0%,transparent 64%),linear-gradient(180deg,rgba(26,27,32,.94) 0%,rgba(19,20,24,.96) 100%)',
      ],
      df: [
        ['#EFF2F7', '#939BA8', 'rgba(226,232,242,.095)', 'rgba(147,155,168,.01)', 2, 'rgba(224,230,240,.16)', 5, 'rgba(224,230,240,.24)'],
        ['#E6E9F0', '#8A92A0', 'rgba(216,222,232,.075)', 'rgba(138,146,160,.01)', 1.8, 'rgba(216,222,232,.14)', 5, 'rgba(216,222,232,.2)'],
        ['#F4F6FA', '#9DA4B2', 'rgba(232,236,244,.105)', 'rgba(157,164,178,.01)', 2, 'rgba(232,236,244,.18)', 5, 'rgba(232,236,244,.26)'],
        ['#FFFFFF', '#AAB2C0', 'rgba(242,245,250,.12)', 'rgba(170,178,192,.015)', 2.2, 'rgba(242,245,250,.2)', 6, 'rgba(242,245,250,.3)'],
        ['#DCE0E8', '#8A919E', 'rgba(214,218,226,.07)', 'rgba(138,145,158,.01)'],
      ],
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"][data-ag-cs-theme="light"]',
      bub: [
        'prism-fill:linear-gradient(180deg,#FFFFFF 0%,#FBFCFD 56%,#F7F8FA 100%)',
        'prism-edge:linear-gradient(142deg,rgba(30,41,59,.26) 0%,rgba(100,116,139,.11) 6.5%,rgba(15,23,42,.1) 18%,rgba(15,23,42,.09) 82%,rgba(51,65,85,.14) 93.5%,rgba(15,23,42,.24) 100%)',
        'aura-fill:radial-gradient(78% 120% at 10% 0%,rgba(30,41,59,.055) 0%,transparent 62%),radial-gradient(72% 115% at 92% 100%,rgba(71,85,105,.048) 0%,transparent 64%),linear-gradient(180deg,#FFFFFF 0%,#F7F8FA 100%)',
      ],
      df: [
        ['#5E6673', '#262C36', 'rgba(38,44,54,.095)', 'rgba(38,44,54,.015)'],
        ['#6E7682', '#343A44', 'rgba(52,58,68,.075)', 'rgba(52,58,68,.01)'],
        ['#4E5662', '#1B2028', 'rgba(27,32,40,.105)', 'rgba(27,32,40,.015)'],
        ['#3D4450', '#0E1218', 'rgba(14,18,24,.12)', 'rgba(14,18,24,.02)'],
        ['#68707C', '#343A44', 'rgba(52,58,68,.075)', 'rgba(52,58,68,.01)'],
      ],
    },
  ];

  let svgUidSeq = 0;
  let cachedFiberKey = '';

  function normalizeBubbleStyle(raw) {
    const v = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return v === 'prism' || v === 'aura' ? v : 'classic';
  }

  function normalizePermTone(raw) {
    const v = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return v === 'duotone' ? 'duotone' : 'off';
  }

  function normalizePresetId(raw) {
    if (typeof raw !== 'string') return '';
    const v = raw.trim().replace(/\u0130/g, 'i').toLowerCase().replace(/[\s-]+/g, '_');
    if (!v) return '';
    if (v === 'request_review' || v === 'requestreview' || v === 'review' || v === 'ask' || v === 'manual') return 'request_review';
    if (v === 'default' || v === 'balanced' || v === 'standard') return 'default';
    if (v === 'auto' || v === 'autonomous' || v === 'agent_decides') return 'auto';
    if (v === 'turbo' || v === 'fast' || v === 'full_auto') return 'turbo';
    if (v === 'globe' || v === 'global' || v === 'global_settings') return 'globe';
    return '';
  }

  function detectPresetFromTestId(testId) {
    if (typeof testId !== 'string' || !testId) return '';
    const low = testId.trim().toLowerCase();
    if (low === 'permissions-global-settings-option' || low.includes('global-settings')) return 'globe';
    const prefix = 'permissions-preset-option-';
    if (low.startsWith(prefix)) {
      const tail = low.slice(prefix.length);
      const exact = normalizePresetId(tail);
      if (exact) return exact;
      if (tail.includes('review')) return 'request_review';
      if (tail.includes('turbo')) return 'turbo';
      if (tail.includes('auto')) return 'auto';
      if (tail.includes('default')) return 'default';
    }
    return '';
  }

  function detectPresetFromText(text) {
    if (typeof text !== 'string') return '';
    // Fold Turkish dotted capital I (\u0130) safely before regex matching
    const clean = text.trim().replace(/\u0130/g, 'i').toLowerCase();
    if (!clean) return '';
    for (let i = 0; i < TEXT_PRESET_RULES.length; i++) {
      if (TEXT_PRESET_RULES[i].re.test(clean)) return TEXT_PRESET_RULES[i].preset;
    }
    return '';
  }

  // @host-compat: read React Fiber props safely with cached fiber key
  function readReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    if (cachedFiberKey && el[cachedFiberKey]) return el[cachedFiberKey];
    let ks = null;
    try { ks = Object.keys(el); } catch { return null; }
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i];
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        cachedFiberKey = k;
        return el[k];
      }
    }
    return null;
  }

  function detectPresetFromFiber(el) {
    try {
      for (let d = 0, f = readReactFiber(el); d < 8 && f; d++, f = f.return) {
        const p = f.memoizedProps;
        if (p && typeof p === 'object') {
          for (const key of ['preset', 'selectedPreset', 'currentPreset', 'permissionPreset', 'value', 'mode', 'id']) {
            if (typeof p[key] === 'string') {
              const hit = normalizePresetId(p[key]);
              if (hit) return hit;
            }
          }
        }
      }
    } catch {}
    return '';
  }

  function isPermOptionSelected(optEl) {
    if (!optEl) return false;
    const ga = (k) => (typeof optEl.getAttribute === 'function' ? optEl.getAttribute(k) : null);
    if (ga('data-ag-perm-selected') === '1' || ga('aria-checked') === 'true' || ga('aria-selected') === 'true' || ga('data-selected') === 'true') {
      return true;
    }
    try {
      for (let d = 0, f = readReactFiber(optEl); d < 8 && f; d++, f = f.return) {
        if (f.memoizedProps && typeof f.memoizedProps.selected === 'boolean') return f.memoizedProps.selected;
      }
    } catch {}
    return false;
  }

  function extractPrimaryLabelText(el, isTrigger) {
    if (!el) return '';
    try {
      if (isTrigger && typeof el.querySelector === 'function') {
        const span = el.querySelector('span');
        if (span && typeof span.textContent === 'string' && span.textContent.trim()) return span.textContent.trim();
      } else if (!isTrigger && typeof el.querySelector === 'function') {
        const labelNode = el.querySelector('[data-testid$="-title"], [data-testid$="-label"], strong, span');
        if (labelNode && typeof labelNode.textContent === 'string' && labelNode.textContent.trim()) {
          const t = labelNode.textContent.trim();
          if (detectPresetFromText(t)) return t;
        }
      }
      const aria = typeof el.getAttribute === 'function' ? (el.getAttribute('aria-label') || el.getAttribute('title') || '') : '';
      if (aria && detectPresetFromText(aria)) return aria;
      const raw = typeof el.textContent === 'string' ? el.textContent.trim() : '';
      return raw ? raw.split(/[\r\n]+/)[0].trim() || raw : '';
    } catch {
      return '';
    }
  }

  function detectPresetFromElement(el, isTrigger) {
    if (!el) return '';
    const testId = typeof el.getAttribute === 'function' ? el.getAttribute('data-testid') || '' : '';
    return detectPresetFromTestId(testId) || detectPresetFromFiber(el) || detectPresetFromText(extractPrimaryLabelText(el, Boolean(isTrigger))) || '';
  }

  function makeSvgNode(doc, tag, attrs, children) {
    const el = doc.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
    }
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) if (children[i]) el.appendChild(children[i]);
    }
    return el;
  }

  function createDuotonePermSvg(doc, kind, size) {
    const s = String(size || 16);
    svgUidSeq += 1;
    const uid = 'agp-df-' + svgUidSeq;
    const key = kind === 'request_review' || kind === 'default' || kind === 'auto' || kind === 'turbo' ? kind : 'globe';
    const cls = key === 'request_review' ? 'ag-prism-va-df-review' : 'ag-prism-va-df-' + key;

    const strokeGrad = makeSvgNode(doc, 'linearGradient', { id: uid + '-st', gradientUnits: 'userSpaceOnUse', x1: '3', y1: '2', x2: '21', y2: '22' }, [
      makeSvgNode(doc, 'stop', { offset: '0%', class: cls + '-a' }),
      makeSvgNode(doc, 'stop', { offset: '100%', class: cls + '-b' }),
    ]);
    const fillGrad = makeSvgNode(doc, 'linearGradient', { id: uid + '-fl', gradientUnits: 'userSpaceOnUse', x1: '3', y1: '2', x2: '21', y2: '22' }, [
      makeSvgNode(doc, 'stop', { offset: '0%', class: cls + '-fa' }),
      makeSvgNode(doc, 'stop', { offset: '100%', class: cls + '-fb' }),
    ]);
    const st = { fill: 'none', stroke: 'url(#' + uid + '-st)', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const fl = 'url(#' + uid + '-fl)';

    let shapes;
    if (key === 'request_review') {
      shapes = [
        makeSvgNode(doc, 'path', { d: SHIELD_PATH, fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'path', Object.assign({ d: SHIELD_PATH }, st)),
        makeSvgNode(doc, 'path', Object.assign({ d: REVIEW_CHECK_PATH }, st, { 'stroke-width': '1.85' })),
      ];
    } else if (key === 'default') {
      shapes = [
        makeSvgNode(doc, 'path', { d: SHIELD_PATH, fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'path', Object.assign({ d: SHIELD_PATH }, st)),
        makeSvgNode(doc, 'path', Object.assign({ d: 'M12 8.6 V15.4' }, st)),
        makeSvgNode(doc, 'path', Object.assign({ d: 'M8.6 12 H15.4' }, st)),
      ];
    } else if (key === 'auto') {
      shapes = [
        makeSvgNode(doc, 'path', { d: AUTO_MAIN_STAR, fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'path', Object.assign({ d: AUTO_MAIN_STAR }, st)),
        makeSvgNode(doc, 'path', { d: AUTO_MINI_STAR, fill: 'url(#' + uid + '-st)', stroke: 'none' }),
      ];
    } else if (key === 'turbo') {
      shapes = [
        makeSvgNode(doc, 'path', { d: TURBO_BOLT_PATH, fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'path', Object.assign({ d: TURBO_BOLT_PATH }, st)),
      ];
    } else {
      shapes = [
        makeSvgNode(doc, 'circle', { cx: '12', cy: '12', r: '8.8', fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'circle', Object.assign({ cx: '12', cy: '12', r: '8.8' }, st, { 'stroke-width': '1.7' })),
        makeSvgNode(doc, 'ellipse', Object.assign({ cx: '12', cy: '12', rx: '3.9', ry: '8.6' }, st, { 'stroke-width': '1.55' })),
        makeSvgNode(doc, 'path', Object.assign({ d: 'M3.6 9.2 H20.4 M3.6 14.8 H20.4' }, st, { 'stroke-width': '1.5' })),
      ];
    }

    return makeSvgNode(
      doc,
      'svg',
      { class: 'ag-prism-va-svg', [ATTR_OWNED_ICON]: '1', 'data-kind': key, width: s, height: s, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
      [makeSvgNode(doc, 'defs', null, [strokeGrad, fillGrad])].concat(shapes)
    );
  }

  // Pure ASCII CSS, 0 :has(, 0 backdrop-filter, 0 blur(), all tokens under --ag-prism-va-*
  function buildVisualAccentsCss() {
    const P = '--ag-prism-va-';
    const rules = [];
    for (let t = 0; t < THEME_TOKENS.length; t++) {
      const th = THEME_TOKENS[t];
      const decls = th.bub.map((d) => P + d);
      for (let i = 0; i < DF_KEYS.length; i++) {
        const k = DF_KEYS[i];
        const row = th.df[i];
        const dp = P + 'df-' + k + '-';
        decls.push(dp + 'a:' + row[0], dp + 'b:' + row[1], dp + 'fa:' + row[2], dp + 'fb:' + row[3]);
        if (k !== 'globe') {
          decls.push(
            dp + 'glow:' + (row[4] ? 'drop-shadow(0 0 ' + row[4] + 'px ' + row[5] + ')' : 'none'),
            dp + 'bglow:' + (row[6] ? '0 0 ' + row[6] + 'px ' + row[7] : 'none')
          );
        }
      }
      rules.push(th.sel + '{' + decls.join(';') + '}');
    }

    const duoRoot = 'html[data-ag-cs-style][' + ATTR_PERM_TONE + '="duotone"]';
    rules.push(
      'html[data-ag-cs-style][' + ATTR_BUBBLE + '="prism"]:not(#_) :is([data-testid="user-message-bubble"],.agy-user-bubble){background-color:transparent!important;border-color:transparent!important;background-image:var(' + P + 'prism-fill),var(' + P + 'prism-edge)!important;background-origin:padding-box,border-box!important;background-clip:padding-box,border-box!important;box-shadow:var(' + P + 'prism-sh)!important}',
      'html[data-ag-cs-style][' + ATTR_BUBBLE + '="aura"]:not(#_) :is([data-testid="user-message-bubble"],.agy-user-bubble){background-color:transparent!important;background-image:var(' + P + 'aura-fill)!important;border-color:var(' + P + 'aura-bd)!important;box-shadow:var(' + P + 'aura-sh)!important}',
      duoRoot + ' [' + ATTR_ORIG_SVG + '="1"]{display:none!important}',
      duoRoot + ' .ag-prism-va-svg{display:inline-block!important;flex-shrink:0!important;overflow:visible!important;opacity:1!important;vertical-align:middle!important;pointer-events:none!important}'
    );

    for (let i = 0; i < DF_KEYS.length; i++) {
      const k = DF_KEYS[i];
      const cls = '.ag-prism-va-df-' + k;
      const vp = P + 'df-' + k;
      rules.push(
        cls + '-a{stop-color:var(' + vp + '-a)}' +
        cls + '-b{stop-color:var(' + vp + '-b)}' +
        cls + '-fa{stop-color:var(' + vp + '-fa)}' +
        cls + '-fb{stop-color:var(' + vp + '-fb)}'
      );
      if (k !== 'globe') {
        const preset = k === 'review' ? 'request_review' : k;
        rules.push(
          duoRoot + ' .ag-prism-va-svg[data-kind="' + preset + '"]{filter:var(' + vp + '-glow)}',
          duoRoot + ' ' + SEL_MENU + ' ' + SEL_PRESET_OPT + '[' + ATTR_PRESET + '="' + preset + '"]{' +
            P + 'bar-a:var(' + vp + '-a);' + P + 'bar-b:var(' + vp + '-b);' + P + 'bar-glow:var(' + vp + '-bglow)}'
        );
      }
    }

    rules.push(
      duoRoot + ':not(#_) ' + SEL_MENU + ' ' + SEL_PRESET_OPT + '[' + ATTR_PRESET + ']:is([data-ag-perm-selected="1"],[' + ATTR_VA_SELECTED + '="1"],[aria-checked="true"],[aria-selected="true"],[data-selected="true"])::before{display:block!important;content:"";position:absolute;left:3px;top:8px;bottom:8px;width:2px;border-radius:999px;background:linear-gradient(180deg,var(' + P + 'bar-a),var(' + P + 'bar-b));box-shadow:var(' + P + 'bar-glow);pointer-events:none}',
      'html[data-ag-cs-style]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"]) .ag-prism-va-svg{filter:none!important}',
      '@media (prefers-reduced-motion:reduce){html[data-ag-cs-style]:not([data-ag-cs-ignore-rm="1"]) .ag-prism-va-svg{filter:none!important}}'
    );
    return rules.join('\n');
  }

  function isExcludedHostSvg(svg, isTrigger) {
    if (!svg || typeof svg.getAttribute !== 'function') return true;
    if (svg.getAttribute(ATTR_OWNED_ICON) === '1') return true;
    const cls = typeof svg.className === 'string' ? svg.className : String(svg.getAttribute('class') || '');
    if (isTrigger && /chevron|caret|arrow-down/i.test(cls)) return true;
    if (!isTrigger && /lucide-check\b/i.test(cls)) return true;
    const tid = svg.getAttribute('data-testid') || '';
    if (!isTrigger && /check|selected/i.test(tid)) return true;
    return false;
  }

  function findHostIconSvg(container, isTrigger) {
    if (!container || typeof container.querySelectorAll !== 'function') return null;
    if (!isTrigger && typeof container.querySelector === 'function') {
      const slot = container.querySelector('[data-icon]');
      if (slot && typeof slot.querySelectorAll === 'function') {
        const slotSvgs = slot.querySelectorAll('svg');
        for (let i = 0; i < slotSvgs.length; i++) if (!isExcludedHostSvg(slotSvgs[i], false)) return slotSvgs[i];
      }
    }
    const svgs = container.querySelectorAll('svg');
    for (let i = 0; i < svgs.length; i++) if (!isExcludedHostSvg(svgs[i], isTrigger)) return svgs[i];
    return null;
  }

  function mountVisualAccents(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const doc = o.doc || (typeof document !== 'undefined' ? document : null);
    const win = o.root || (typeof window !== 'undefined' ? window : globalThis);
    const state = { status: 'active', bubbleStyle: 'classic', permTone: 'off', mountedIcons: 0 };
    let unsubBus = null;
    let scanTimer = 0;
    let selfMutating = false;

    const qsa = (rootNode, sel) => {
      try {
        const list = rootNode && typeof rootNode.querySelectorAll === 'function' ? rootNode.querySelectorAll(sel) : null;
        return list ? Array.from(list) : [];
      } catch {
        return [];
      }
    };

    function ensureStyleTag() {
      if (!doc || typeof doc.getElementById !== 'function') return null;
      let styleEl = doc.getElementById(STYLE_ID);
      if (!styleEl && typeof doc.createElement === 'function') {
        styleEl = doc.createElement('style');
        styleEl.id = STYLE_ID;
        styleEl.setAttribute('data-ag-prism-owned', '1');
        styleEl.textContent = buildVisualAccentsCss();
        const mountParent = doc.head || doc.documentElement;
        if (mountParent && typeof mountParent.appendChild === 'function') mountParent.appendChild(styleEl);
      }
      return styleEl;
    }

    function clearMountedIcons() {
      if (!doc) return;
      selfMutating = true;
      try {
        for (const icon of qsa(doc, '[' + ATTR_OWNED_ICON + ']')) { try { icon.remove?.(); } catch {} }
        for (const orig of qsa(doc, '[' + ATTR_ORIG_SVG + ']')) { try { orig.removeAttribute?.(ATTR_ORIG_SVG); } catch {} }
        for (const marked of qsa(doc, '[' + ATTR_PRESET + '],[' + ATTR_VA_SELECTED + ']')) {
          try { marked.removeAttribute?.(ATTR_PRESET); } catch {}
          try { marked.removeAttribute?.(ATTR_VA_SELECTED); } catch {}
        }
        state.mountedIcons = 0;
      } finally {
        selfMutating = false;
      }
    }

    function applyIconToContainer(container, kind, size, isTrigger) {
      if (!container || !kind || !doc || typeof doc.createElementNS !== 'function') return false;
      const hostSvg = findHostIconSvg(container, isTrigger);
      const slot = !isTrigger && typeof container.querySelector === 'function' ? container.querySelector('[data-icon]') : null;
      const targetParent = (hostSvg && hostSvg.parentNode) || slot || null;
      if (!targetParent) return false;
      if (typeof container.setAttribute === 'function' && container.getAttribute(ATTR_PRESET) !== kind) {
        container.setAttribute(ATTR_PRESET, kind);
      }
      if (hostSvg && typeof hostSvg.setAttribute === 'function' && hostSvg.getAttribute(ATTR_ORIG_SVG) !== '1') {
        hostSvg.setAttribute(ATTR_ORIG_SVG, '1');
      }
      const existing = typeof container.querySelector === 'function' ? container.querySelector('svg[' + ATTR_OWNED_ICON + '="1"]') : null;
      if (existing && existing.getAttribute('data-kind') === kind && existing.parentNode === targetParent) return true;
      if (existing) { try { existing.remove?.(); } catch {} }
      const nextSvg = createDuotonePermSvg(doc, kind, size);
      if (hostSvg && hostSvg.parentNode === targetParent && typeof targetParent.insertBefore === 'function') {
        targetParent.insertBefore(nextSvg, hostSvg);
      } else if (typeof targetParent.appendChild === 'function') {
        targetParent.appendChild(nextSvg);
      } else {
        return false;
      }
      return true;
    }

    function scanPermissionsNow() {
      if (state.status === 'destroyed' || state.permTone !== 'duotone' || !doc) return 0;
      selfMutating = true;
      let count = 0;
      try {
        for (const trig of qsa(doc, SEL_TRIGGER)) {
          const kind = detectPresetFromElement(trig, true);
          if (kind && applyIconToContainer(trig, kind, 15, true)) count += 1;
        }
        for (const menu of qsa(doc, SEL_MENU)) {
          for (const opt of qsa(menu, SEL_PRESET_OPT)) {
            const kind = detectPresetFromElement(opt, false);
            if (kind && applyIconToContainer(opt, kind, 19, false)) count += 1;
            const sel = isPermOptionSelected(opt);
            if (typeof opt.setAttribute === 'function' && typeof opt.removeAttribute === 'function') {
              if (sel) { if (opt.getAttribute(ATTR_VA_SELECTED) !== '1') opt.setAttribute(ATTR_VA_SELECTED, '1'); }
              else if (opt.hasAttribute && opt.hasAttribute(ATTR_VA_SELECTED)) opt.removeAttribute(ATTR_VA_SELECTED);
            }
          }
          for (const gOpt of qsa(menu, SEL_GLOBAL_OPT)) {
            if (applyIconToContainer(gOpt, 'globe', 18, false)) count += 1;
          }
        }
        state.mountedIcons = count;
      } finally {
        selfMutating = false;
      }
      return count;
    }

    function scheduleScan() {
      if (state.status === 'destroyed' || state.permTone !== 'duotone' || scanTimer) return;
      scanTimer = setTimeout(() => { scanTimer = 0; scanPermissionsNow(); }, 24);
      if (scanTimer && typeof scanTimer.unref === 'function') scanTimer.unref();
    }

    function detachDomBus() {
      if (unsubBus) { try { unsubBus(); } catch {} unsubBus = null; }
      if (scanTimer) { clearTimeout(scanTimer); scanTimer = 0; }
    }

    function attachDomBus() {
      if (unsubBus || state.status === 'destroyed' || state.permTone !== 'duotone') return;
      const bus = (win && win.__agPrismDomBus) || (typeof globalThis !== 'undefined' && globalThis.__agPrismDomBus) || null;
      if (!bus || typeof bus.subscribe !== 'function') return;
      unsubBus = bus.subscribe(
        'visual-accents',
        (records) => {
          if (selfMutating || state.status === 'destroyed' || state.permTone !== 'duotone') return;
          if (Array.isArray(records) && records.length) {
            let relevant = false;
            for (let i = 0; i < records.length; i++) {
              const r = records[i];
              if (!r) continue;
              if (r.type === 'attributes' && (r.attributeName === ATTR_OWNED_ICON || r.attributeName === ATTR_ORIG_SVG || r.attributeName === ATTR_PRESET || r.attributeName === ATTR_VA_SELECTED)) continue;
              if (r.type === 'attributes' || r.type === 'childList') { relevant = true; break; }
            }
            if (!relevant) return;
          }
          scheduleScan();
        },
        {
          doc,
          win,
          priority: 'low',
          throttleMs: 80,
          observeOptions: {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-ag-perm-selected', 'aria-checked', 'aria-selected', 'data-selected', 'aria-expanded', 'data-testid'],
          },
        }
      );
    }

    function destroy() {
      if (state.status === 'destroyed') return;
      state.status = 'destroyed';
      state.bubbleStyle = 'classic';
      state.permTone = 'off';
      detachDomBus();
      clearMountedIcons();
      try { doc?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
      const html = doc && doc.documentElement;
      if (html && typeof html.removeAttribute === 'function') {
        try { html.removeAttribute(ATTR_BUBBLE); } catch {}
        try { html.removeAttribute(ATTR_PERM_TONE); } catch {}
      }
    }

    function sync(nextCfg) {
      const cfg = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
      const nextBubble = normalizeBubbleStyle(cfg.userBubbleStyle);
      const nextPerm = normalizePermTone(cfg.permissionIconTone);
      if (nextBubble === 'classic' && nextPerm === 'off') {
        destroy();
        return getStatus();
      }
      state.status = 'active';
      state.bubbleStyle = nextBubble;
      state.permTone = nextPerm;
      ensureStyleTag();
      const html = doc && doc.documentElement;
      if (html) {
        if (nextBubble === 'classic') { try { html.removeAttribute?.(ATTR_BUBBLE); } catch {} }
        else if (html.getAttribute?.(ATTR_BUBBLE) !== nextBubble) { try { html.setAttribute?.(ATTR_BUBBLE, nextBubble); } catch {} }
        if (nextPerm === 'off') { try { html.removeAttribute?.(ATTR_PERM_TONE); } catch {} }
        else if (html.getAttribute?.(ATTR_PERM_TONE) !== nextPerm) { try { html.setAttribute?.(ATTR_PERM_TONE, nextPerm); } catch {} }
      }
      if (nextPerm === 'duotone') { attachDomBus(); scanPermissionsNow(); }
      else { detachDomBus(); clearMountedIcons(); }
      return getStatus();
    }

    function getStatus() {
      return { status: state.status, bubbleStyle: state.bubbleStyle, permTone: state.permTone, mountedIcons: state.mountedIcons };
    }

    sync(o.config || {});
    return { sync, destroy, getStatus, scanNow: scanPermissionsNow };
  }

  return {
    STYLE_ID,
    VALID_BUBBLE_STYLES,
    VALID_PERM_TONES,
    PERM_PRESETS,
    normalizeBubbleStyle,
    normalizePermTone,
    normalizePresetId,
    detectPresetFromTestId,
    detectPresetFromText,
    detectPresetFromElement,
    createDuotonePermSvg,
    buildVisualAccentsCss,
    mountVisualAccents,
  };
});
