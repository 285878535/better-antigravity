// Obsidian Prism Ch22 Visual Accents (v6): melt-in user bubbles (prism/aura) & dormant-to-luminous duotone permission icons
// Default off (classic + off => 0 B compiled / 0 B injected); 0 raw HTML writes, 0 :has(, 0 backdrop-filter, 0 blur(), 0 feGaussianBlur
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
  const SHIELD_CROWN_HI = 'M4.75 10.2 V5.9 C4.75 5.72 4.85 5.55 5.02 5.48 L12 2.75 L16.2 4.38';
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
    { preset: 'turbo', re: /(?:^|[\s\-_/·:])(?:turbo|极速|極速|ターボ|터보|h[ıi]zl[ıi])(?:$|[\s\-_/·:])|(?:turbo|极速|極速|ターボ|터보)/i },
    { preset: 'auto', re: /(?:^|[\s\-_/·:])(?:auto|autonomous|自动|自動|オート|자동|autom[aá]tico|automatique|automatisch|otomatik)(?:$|[\s\-_/·:])|(?:自动|自動|オート|자동)/i },
    { preset: 'default', re: /(?:^|[\s\-_/·:])(?:default|standard|默认|預設|デフォルト|기본|predeterminado|par\s*d[eé]faut|varsay[ıi]lan)(?:$|[\s\-_/·:])|(?:默认|預設|デフォルト|기본)/i },
    { preset: 'globe', re: /(?:global\s*settings?|全局|全域|グローバル|전역|configuraci[oó]n\s*global|param[eè]tres\s*globaux|globale\s*einstellungen|genel\s*ayarlar)/i },
  ]);

  // Compact v6.1 theme token table (4 themes + Mono dark/light, bare hex expanded with '#', pure ASCII CSS)
  // df row: da db dfa dfb wa wb wfa wfb hia hib seamMid top p1 p2 p3 t1 t2 [wg hg bg] ("-" = omit; dark 0 pure-white blowout)
  const DF_KEYS = ['review', 'default', 'auto', 'turbo'];
  const THEME_TOKENS = [
    {
      sel: 'html[data-ag-cs-style]',
      light: 0,
      hiOp: [0.42, 0.22],
      trig: '161820C4 DAE4FF12',
      bub: {
        pf: '121318 0F1015 56% 0E0F13',
        pe: 'DCE8FA1D D2E0F80B 22% D2E0F805 58% D2E0F803',
        sh: 'inset 0 1px 0 #FFFFFF0B,0 6px 18px -12px #000000B8',
        hr: '#C4DEFF6B 0%,#8EBCF62E 12%,#DCE6F813 36%,#DCE6F808 70%,#E8B88624 90%,#F4CA9842 100%',
        hs: '#D6E6FF0C 0%,#9AC2F805 26%,transparent 56%,#EEBA8405 100%',
        hsh: 'inset 0 1px 0 #E0EEFF1F,inset 0 -1px 0 #F0C08A0B',
        af: '72A6F611 E0A06C0D 12141BE6 0E0F14C7',
        ah: '7CB2FF13 EAAA720F FFFFFF06',
      },
      df: [
        '93A0AF 667486 84A6C80A 66748602 A2CEF2 4A92D6 4E9EE620 4A92D604 B4D8F6 6DAEE4 A8D0F0 84BEEF16 4A9AE626 3C7EC411 2A568C05 4A9AE628 4A9AE60C 4E9EE647 4E9EE629 4E9EE657',
        '989DA8 6A707D 9EA6B609 6A707D02 CBD5E4 8091AB B8C6DC1A 8091AB03 C8D3E2 8798B0 C6D0DF B8C8DF14 B0C2DC21 8FA2BF0F 6E7F9B05 B4C6E024 98ABC80B 9FB2CE3D 9FB2CE24 A8BAD64C',
        'A49D8F 7A705F B49E780A 7A705F02 E4C384 C4822C D6963A20 C4822C04 E8CC96 C68A34 E2C080 D8AE6816 D6923625 B4762610 8A581B05 D6923626 C4822C0B D6923645 D6923629 D6923654',
        'A69492 7D6563 B27D780A 7D656302 E09684 BE4B47 CC544E20 BE4B4704 E4A090 BF544E DC9282 D4827816 CE4E4826 AA3C3810 7E292605 CE4E4828 BC44400C CE4E484A CE4E482B CE4E4859',
      ],
      globe: '9EA6B2 6E7582 9EA6B20A 6E758202',
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-palette="warm"]:not([data-ag-cs-theme="light"])',
      light: 0,
      trig: '1F1D1AC9 F5E8D413',
      bub: {
        pf: '1A1816 171614 58% 161513',
        pe: 'F8ECDA1D F2E4D00B 22% F2E4D005 58% F2E4D003',
        sh: 'inset 0 1px 0 #FFF6E80C,0 6px 18px -12px #000000B8',
        hr: '#F8E8D261 0%,#E4AE8430 12%,#F5E8D612 36%,#F5E8D608 70%,#E2926629 90%,#F0A87847 100%',
        hs: '#FFF0DC0B 0%,#E0986C05 26%,transparent 56%,#D9775706 100%',
        hsh: 'inset 0 1px 0 #FFF4E21F,inset 0 -1px 0 #E898680D',
        af: 'D4C6B210 DB805611 1B1916E6 161513C7',
        ah: 'E2D4BE11 E68C5E12 FFF6E806',
      },
      df: [
        '9EA6A4 727C7A 89A8AE0A 727C7A02 A8CFD6 5B9EB2 62A8BC1E 5B9EB204 B8D8DE 74B2C4 ACD0D8 98CAD416 5CA4B824 4B869B10 355E6E05 5CA4B826 5CA4B80B 5FA6BA45 5FA6BA29 5FA6BA54',
        'A49E94 797267 BCB09E09 79726702 D6CEC0 948878 C8BBA61A 94887803 D2C9BA 9B9080 CEC5B6 C8BAA414 C4B6A020 A294800F 7A6F5F05 C6B8A223 A89A860B B4A6903B B4A69024 BAAEA04A',
        'ABA18E 81735D BE9F6C0A 81735D02 E2C080 BF7E2A D2903620 BF7E2A04 E6C88E C28632 DEBC7C D6AA6216 D28E3424 B0722410 86541905 D28E3426 C07E2A0B D28E3445 D28E3429 D28E3454',
        'AA9790 826760 B87A6A0A 82676002 DE947C B84E3E C8584620 B84E3E04 E29E88 BC5646 DA9078 D2806E16 CA524026 A43E3010 7A2B2005 CA524028 B648380C CA52404A CA52402B CA524059',
      ],
      globe: 'ABA399 797166 B2A8980A 79716602',
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]',
      light: 1,
      hiOp: [0.38, 0.18],
      trig: 'FFFFFFEB 0F172A1C',
      bub: {
        pf: 'FFFFFF FAFBFD 60% F7F9FD',
        pe: '1E3A8A1F 0F172A0E 28% 0F172A08 72% 0F172A06',
        sh: 'inset 0 1px 0 #FFFFFF,0 4px 14px -10px #1E3A8A14',
        hr: '#2563EB5C 0%,#6366F126 14%,#0F172A0F 42%,#0F172A09 72%,#D9770626 90%,#E0823442 100%',
        hs: '#3B82F608 0%,transparent 52%,#D9770605 100%',
        hsh: 'inset 0 1px 0 #FFFFFF,0 8px 20px -12px #2563EB1F',
        af: '3B82F616 D98C4811 FFFFFFE0 F6FAFFAD',
        ah: '3B82F611 D98C480E FFFFFF38',
      },
      df: [
        '5A6C82 435469 3870B20B 43546902 2480DC 18449E 2480DC1F 18449E05 8CC6F0 4D9CE0 18449E 2580EB1C 2580EB1F 2572E00A - 2580EB20 2580EB09',
        '606E80 465264 4D5A6E0A 46526402 58708E 243852 3A52721A 24385204 B4C6DA 7C94B2 243852 3A52721A 3A52721B 3A527209 - 3A52721C 3A527208',
        '6E695C 524C3E B684300B 524C3E02 D68614 964C06 D6861420 964C0605 ECC67A D89E38 964C06 D484121D D686141F C4740E0A - D6861420 D6861409',
        '726161 574446 BC4C440B 57444602 D64C3C 9E1E24 D64C3C1F 9E1E2405 EAA498 DA7064 9E1E24 DA4A3E1D D64C3C1E B8362E0A - D64C3C20 D64C3C09',
      ],
      globe: '5C6B80 374659 4755690C 33415502',
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]:is([data-ag-cs-palette="warm"],[data-ag-cs-palette="obsidian"][data-ag-cs-light-preset="alabaster"])',
      light: 1,
      trig: 'FFFDF9F0 2A20141F',
      bub: {
        pf: 'FFFDF9 FBF8F1 60% F8F5EC',
        pe: '44342021 2A20140F 28% 2A201408 72% 2A201406',
        sh: 'inset 0 1px 0 #FFFFFF,0 4px 14px -10px #44342014',
        hr: '#40668A52 0%,#907A6224 14%,#2A20140F 42%,#2A201409 72%,#C2593429 90%,#C2593447 100%',
        hs: '#40668A07 0%,transparent 52%,#C2593406 100%',
        hsh: 'inset 0 1px 0 #FFFFFF,0 8px 20px -12px #84442A1F',
        af: '54769812 C4623A15 FFFDF8E0 F9F5ECAD',
        ah: '5476980F C4623A11 FFFDF838',
      },
      df: [
        '5E6A73 47535C 34749C0B 47535C02 2E79A8 1B4870 2E79A81E 1B487005 9AC4DC 5896BC 1B4870 2E79A81C 2E79A81E 2E709E0A - 2E79A81F 2E79A809',
        '6C645A 4E473E 62584C0A 4E473E02 685D50 383027 6054461A 38302704 C6BCB0 928678 383027 6054461A 6054461B 60544609 - 6054461C 60544608',
        '736958 584D3C BC7E240B 584D3C02 C87A18 8A4708 C87A181F 8A470805 E8C484 D49440 8A4708 C676161D C87A181F B268120A - C87A1820 C87A1809',
        '75625C 5A443F C04E380B 5A443F02 C84B36 90221C C84B361F 90221C05 E8A694 D4705C 90221C CA48321D C84B361E AC36280A - C84B3620 C84B3609',
      ],
      globe: '6B6257 443C35 5A50440C 433B3302',
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"][data-ag-cs-accent="mono"]:not([data-ag-cs-theme="light"])',
      light: 0,
      trig: '18191EC4 D6DCE612',
      bub: {
        pf: '121316 0F1013 58% 0E0F12',
        pe: 'EBEEF51C DCE0E80A 22% DCE0E805 58% DCE0E803',
        hr: '#F4F6FA61 0%,#D2D8E226 14%,#FFFFFF11 40%,#FFFFFF06 74%,#E2E6EE2E 100%',
        hs: '#F5F7FC0B 0%,transparent 56%,#DCE0E805 100%',
        hsh: 'inset 0 1px 0 #FFFFFF1C',
        af: 'E8ECF40E BEC4D00B 141519E6 0F1013C7',
        ah: 'F0F4FA10 D0D6E00C FFFFFF05',
      },
      df: [
        '9197A2 666C78 B8BFC809 666C7802 C8CED8 838B99 C2C8D41A 838B9903 CED4DE 969EAA C6CCD6 C8CED814 C2C8D420 9BA2B00E - C6CCD822 A0A8B60A B8C0CE3D B8C0CE24 C0C8D64C',
        '8D939E 636975 B0B6C008 63697502 C2C8D2 7D8593 BAC0CC18 7D859303 C8CED8 9098A4 C0C6D0 C0C6D013 BAC0CC1E 949BA80D - BEC4D020 98A0AE0A B0B8C638 B0B8C621 B8C0CE47',
        '959BA6 6A707C BEC4CE09 6A707C02 CED4DE 89919F C8CED81C 89919F04 D2D8E2 9CA4B0 CCCED8 CED4DE15 C8CED821 A0A8B60E - CCD2DE24 A6AEBC0B BEC6D440 BEC6D426 C6CEDC50',
        '999FAA 6E7480 C4CAD40A 6E748002 D4DAE4 8F97A5 CED4DE1D 8F97A504 D6DCE6 A2AAB6 D2D8E2 D2D8E216 CED4DE23 A6AEBC0F - D2D8E226 ACB4C20C C4CCD842 C4CCD828 CCD4E054',
      ],
      globe: 'A6ACB6 727884 B4BAC40A 72788402',
    },
    {
      sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"][data-ag-cs-accent="mono"][data-ag-cs-theme="light"]',
      light: 1,
      bub: {
        pf: 'FFFFFF FAFBFD 60% F6F7FA',
        pe: '0F172A1F 0F172A0D 28% 0F172A08 72% 0F172A05',
        hr: '#0F172A47 0%,#4755691F 16%,#0F172A0E 44%,#0F172A08 76%,#0F172A38 100%',
        hs: '#0F172A07 0%,transparent 56%,#0F172A05 100%',
        hsh: 'inset 0 1px 0 #FFFFFF,0 8px 18px -12px #0F172A1F',
        af: '1E293B0E 4755690C FFFFFFE0 F6F8FBAD',
        ah: '1E293B0D 4755690B FFFFFF38',
      },
      df: [
        '646C78 49515C 343A440A 49515C02 525A66 1F252E 1F252E1A 1F252E04 B8C0CA 7E8794 1F252E 0F172A17 1E293B18 1E293B08 - 1E293B1A 1E293B07',
        '6A727E 4E5662 343A4409 4E566202 5E6672 2A303A 2A303A17 2A303A04 C0C8D2 86909C 2A303A 0F172A15 1E293B16 1E293B07 - 1E293B17 1E293B07',
        '5E6672 444C58 343A440A 444C5802 464E5A 161B23 161B231C 161B2304 B0B8C2 767F8C 161B23 0F172A18 1E293B1A 1E293B09 - 1E293B1B 1E293B08',
        '565E6A 3C4450 343A440B 3C445002 38404C 0C1017 0C10171E 0C101705 A6AEB8 6E7784 0C1017 0F172A1A 0F172A1D 0F172A0A - 0F172A1F 0F172A09',
      ],
      globe: '606874 343A44 343A440B 343A4402',
    },
  ];

  let svgUidSeq = 0;
  let cachedFiberKey = '';

  const ga = (n, k) => (n && typeof n.getAttribute === 'function' ? n.getAttribute(k) : null);
  const sa = (n, k, v) => { if (n && typeof n.setAttribute === 'function') try { n.setAttribute(k, v); } catch {} };
  const ra = (n, k) => { if (n && typeof n.removeAttribute === 'function') try { n.removeAttribute(k); } catch {} };
  const qs = (n, s) => { try { return n && typeof n.querySelector === 'function' ? n.querySelector(s) : null; } catch { return null; } };
  const qsa = (n, s) => { try { const l = n && typeof n.querySelectorAll === 'function' ? n.querySelectorAll(s) : null; return l ? Array.from(l) : []; } catch { return []; } };

  function normalizeBubbleStyle(raw) {
    const v = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return v === 'prism' || v === 'aura' ? v : 'classic';
  }

  function normalizePermTone(raw) {
    return typeof raw === 'string' && raw.trim().toLowerCase() === 'duotone' ? 'duotone' : 'off';
  }

  function normalizePresetId(raw) {
    if (typeof raw !== 'string') return '';
    const v = raw.trim().replace(/\u0130/g, 'i').toLowerCase().replace(/[\s-]+/g, '_');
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
    if (!low.startsWith(prefix)) return '';
    const tail = low.slice(prefix.length);
    return normalizePresetId(tail) || (tail.includes('review') ? 'request_review' : tail.includes('turbo') ? 'turbo' : tail.includes('auto') ? 'auto' : tail.includes('default') ? 'default' : '');
  }

  function detectPresetFromText(text) {
    if (typeof text !== 'string') return '';
    const clean = text.trim().replace(/\u0130/g, 'i').toLowerCase();
    if (!clean) return '';
    for (let i = 0; i < TEXT_PRESET_RULES.length; i++) if (TEXT_PRESET_RULES[i].re.test(clean)) return TEXT_PRESET_RULES[i].preset;
    return '';
  }

  // @host-compat: read React Fiber props safely with cached fiber key
  function readReactFiber(el) {
    if (!el || typeof el !== 'object') return null;
    if (cachedFiberKey && el[cachedFiberKey]) return el[cachedFiberKey];
    let ks = null;
    try { ks = Object.keys(el); } catch { return null; }
    for (let i = 0; i < ks.length; i++) {
      if (ks[i].startsWith('__reactFiber$') || ks[i].startsWith('__reactInternalInstance$')) { cachedFiberKey = ks[i]; return el[ks[i]]; }
    }
    return null;
  }

  function detectPresetFromFiber(el) {
    try {
      for (let d = 0, f = readReactFiber(el); d < 8 && f; d++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== 'object') continue;
        for (const k of ['preset', 'selectedPreset', 'currentPreset', 'permissionPreset', 'value', 'mode', 'id']) {
          const hit = typeof p[k] === 'string' ? normalizePresetId(p[k]) : '';
          if (hit) return hit;
        }
      }
    } catch {}
    return '';
  }

  function isPermOptionSelected(optEl) {
    if (!optEl) return false;
    if (ga(optEl, 'data-ag-perm-selected') === '1' || ga(optEl, 'aria-checked') === 'true' || ga(optEl, 'aria-selected') === 'true' || ga(optEl, 'data-selected') === 'true') return true;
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
      if (isTrigger) {
        const span = qs(el, 'span');
        if (span && typeof span.textContent === 'string' && span.textContent.trim()) return span.textContent.trim();
      } else {
        const node = qs(el, '[data-testid$="-title"], [data-testid$="-label"], strong, span');
        const t = node && typeof node.textContent === 'string' ? node.textContent.trim() : '';
        if (t && detectPresetFromText(t)) return t;
      }
      const aria = ga(el, 'aria-label') || ga(el, 'title') || '';
      if (aria && detectPresetFromText(aria)) return aria;
      const raw = typeof el.textContent === 'string' ? el.textContent.trim() : '';
      return raw ? raw.split(/[\r\n]+/)[0].trim() || raw : '';
    } catch { return ''; }
  }

  function detectPresetFromElement(el, isTrigger) {
    if (!el) return '';
    return detectPresetFromTestId(ga(el, 'data-testid') || '') || detectPresetFromFiber(el) || detectPresetFromText(extractPrimaryLabelText(el, Boolean(isTrigger))) || '';
  }

  function makeSvgNode(doc, tag, attrs, children) {
    const el = doc.createElementNS(SVG_NS, tag);
    if (attrs) for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
    if (Array.isArray(children)) for (let i = 0; i < children.length; i++) if (children[i]) el.appendChild(children[i]);
    return el;
  }

  // 24x24 flat duotone vector + 0.85px platinum core highlight filament (.ag-prism-va-core), 0 feGaussianBlur
  function createDuotonePermSvg(doc, kind, size) {
    const s = String(size || 16);
    svgUidSeq += 1;
    const uid = 'agp-df-' + svgUidSeq;
    const key = kind === 'request_review' || kind === 'default' || kind === 'auto' || kind === 'turbo' ? kind : 'globe';

    const mkG = (suf, x2, y2, a, b) =>
      makeSvgNode(doc, 'linearGradient', { id: uid + suf, gradientUnits: 'userSpaceOnUse', x1: '3', y1: '2', x2: String(x2), y2: String(y2) }, [
        makeSvgNode(doc, 'stop', { offset: '0%', class: 'ag-prism-va-stop-' + a }),
        makeSvgNode(doc, 'stop', { offset: '100%', class: 'ag-prism-va-stop-' + b }),
      ]);
    const defs = makeSvgNode(doc, 'defs', null, [mkG('-st', 21, 22, 'a', 'b'), mkG('-fl', 21, 22, 'fa', 'fb'), mkG('-hi', 20, 19, 'ha', 'hb')]);
    const st = { fill: 'none', stroke: 'url(#' + uid + '-st)', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const hi = { class: 'ag-prism-va-core', fill: 'none', stroke: 'url(#' + uid + '-hi)', 'stroke-width': '0.85', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const fl = 'url(#' + uid + '-fl)';
    const mkP = (d, ex) => makeSvgNode(doc, 'path', Object.assign({ d }, ex));

    let shapes;
    if (key === 'request_review') {
      shapes = [mkP(SHIELD_PATH, { fill: fl, stroke: 'none' }), mkP(SHIELD_PATH, st), mkP(REVIEW_CHECK_PATH, Object.assign({}, st, { 'stroke-width': '1.85' })), mkP(SHIELD_CROWN_HI, hi), mkP('M9.15 12.1 L11.0 13.95 L15.1 9.85', hi)];
    } else if (key === 'default') {
      shapes = [mkP(SHIELD_PATH, { fill: fl, stroke: 'none' }), mkP(SHIELD_PATH, st), mkP('M12 8.6 V15.4', st), mkP('M8.6 12 H15.4', st), mkP(SHIELD_CROWN_HI, hi), mkP('M12 9.2 V14.8', hi), mkP('M9.2 12 H14.8', hi)];
    } else if (key === 'auto') {
      shapes = [mkP(AUTO_MAIN_STAR, { fill: fl, stroke: 'none' }), mkP(AUTO_MAIN_STAR, st), mkP(AUTO_MINI_STAR, { fill: 'url(#' + uid + '-st)', stroke: 'none' }), mkP('M10.2 4.4 C9.6 8.8 6.8 11.7 2.4 12.4', hi), mkP('M10.2 4.4 C10.7 8.1 12.8 10.7 16.0 11.9', hi), mkP('M18.8 4.2 V7.4', hi), mkP('M17.2 5.8 H20.4', hi)];
    } else if (key === 'turbo') {
      shapes = [mkP(TURBO_BOLT_PATH, { fill: fl, stroke: 'none' }), mkP(TURBO_BOLT_PATH, st), mkP('M13.05 2.8 L5.15 12.85 H11.35 L10.75 19.9', hi)];
    } else {
      shapes = [
        makeSvgNode(doc, 'circle', { cx: '12', cy: '12', r: '8.8', fill: fl, stroke: 'none' }),
        makeSvgNode(doc, 'circle', Object.assign({ cx: '12', cy: '12', r: '8.8' }, st, { 'stroke-width': '1.7' })),
        makeSvgNode(doc, 'ellipse', Object.assign({ cx: '12', cy: '12', rx: '3.9', ry: '8.6' }, st, { 'stroke-width': '1.55' })),
        mkP('M3.6 9.2 H20.4 M3.6 14.8 H20.4', Object.assign({}, st, { 'stroke-width': '1.5' })),
        mkP('M5.6 6.8 A8.8 8.8 0 0 1 17.6 5.6', hi),
      ];
    }
    return makeSvgNode(doc, 'svg', { class: 'ag-prism-va-svg', [ATTR_OWNED_ICON]: '1', 'data-kind': key, width: s, height: s, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' }, [defs].concat(shapes));
  }

  // Pure ASCII CSS, 0 :has(, 0 backdrop-filter, 0 blur(), 0 feGaussianBlur, all tokens under --ag-prism-va-*
  function buildVisualAccentsCss() {
    const P = '--ag-prism-va-';
    const EASE = '240ms cubic-bezier(.22,1,.36,1)';
    const PEASE = '220ms cubic-bezier(.22,1,.36,1)';
    const v = (k, fb) => 'var(' + P + k + (fb ? ',' + fb : '') + ')';
    const hx = (s) => (s && s !== '-' ? '#' + s : '');
    const rules = [];
    const push = (sel, body) => rules.push(sel + '{' + body + '}');

    for (let t = 0; t < THEME_TOKENS.length; t++) {
      const th = THEME_TOKENS[t];
      const b = th.bub;
      const pf = b.pf.split(' '), pe = b.pe.split(' '), af = b.af.split(' '), ah = b.ah.split(' ');
      const d = [
        P + 'prism-fill:linear-gradient(180deg,' + hx(pf[0]) + ' 0%,' + hx(pf[1]) + ' ' + pf[2] + ',' + hx(pf[3]) + ' 100%)',
        P + 'prism-edge:linear-gradient(180deg,' + hx(pe[0]) + ' 0%,' + hx(pe[1]) + ' ' + pe[2] + ',' + hx(pe[3]) + ' ' + pe[4] + ',' + hx(pe[5]) + ' 100%)',
        P + 'prism-hrim:linear-gradient(142deg,' + b.hr + ')',
        P + 'prism-hsheen:linear-gradient(150deg,' + b.hs + ')',
        P + 'prism-hsh:' + b.hsh,
        P + 'aura-fill:radial-gradient(88% 140% at 10% 6%,' + hx(af[0]) + ' 0%,transparent 64%),radial-gradient(86% 136% at 92% 96%,' + hx(af[1]) + ' 0%,transparent 66%),linear-gradient(180deg,' + hx(af[2]) + ' 0%,' + hx(af[3]) + ' 100%)',
        P + 'aura-hfill:radial-gradient(92% 144% at 12% 4%,' + hx(ah[0]) + ' 0%,transparent 66%),radial-gradient(88% 140% at 90% 96%,' + hx(ah[1]) + ' 0%,transparent 66%),linear-gradient(180deg,' + hx(ah[2]) + ' 0%,transparent 65%)',
      ];
      if (b.sh) d.push(P + 'prism-sh:' + b.sh);
      if (th.hiOp) d.push(P + 'hi-wake:' + th.hiOp[0], P + 'hi-hov:' + th.hiOp[1]);
      if (th.trig) { const tg = th.trig.split(' '); d.push(P + 'twbg:' + hx(tg[0]), P + 'twbd:' + hx(tg[1])); }
      for (let i = 0; i < DF_KEYS.length; i++) {
        const k = DF_KEYS[i];
        const r = th.df[i].split(' ').map(hx);
        const dp = P + 'df-' + k + '-';
        const sEnd = th.light ? r[4] : r[5];
        const seam = 'linear-gradient(180deg,transparent 0%,' + sEnd + (th.light ? ' 24%,' : ' 22%,') + r[10] + ' 50%,' + sEnd + (th.light ? ' 76%,' : ' 78%,') + 'transparent 100%)';
        const pool = r[14]
          ? 'radial-gradient(66% 165% at 22px 50%,' + r[12] + ' 0%,' + r[13] + ' 42%,' + r[14] + ' 74%,transparent 100%)'
          : 'radial-gradient(66% 165% at 22px 50%,' + r[12] + ' 0%,' + r[13] + ' 44%,transparent 86%)';
        const tpool = 'radial-gradient(78% 145% at 17px 50%,' + r[15] + ' 0%,' + r[16] + ' 52%,transparent 92%)';
        const wglow = !th.light && r[17] ? 'drop-shadow(0 0 3px ' + r[17] + ')' : 'none';
        const hglow = !th.light && r[18] ? 'drop-shadow(0 0 2px ' + r[18] + ')' : 'none';
        const bglow = !th.light && r[19] ? '0 0 5px ' + r[19] : 'none';
        d.push(
          dp + 'da:' + r[0], dp + 'db:' + r[1], dp + 'dfa:' + r[2], dp + 'dfb:' + r[3],
          dp + 'wa:' + r[4], dp + 'wb:' + r[5], dp + 'wfa:' + r[6], dp + 'wfb:' + r[7],
          dp + 'ha:' + r[8], dp + 'hb:' + r[9], dp + 'seam:' + seam, dp + 'top:' + r[11],
          dp + 'pool:' + pool, dp + 'tpool:' + tpool, dp + 'wglow:' + wglow, dp + 'hglow:' + hglow,
          dp + 'bglow:' + bglow, dp + 'chk:' + (k === 'default' && !th.light ? r[4] : r[5])
        );
      }
      const g = th.globe.split(' ').map(hx);
      d.push(P + 'df-globe-a:' + g[0], P + 'df-globe-b:' + g[1], P + 'df-globe-fa:' + g[2], P + 'df-globe-fb:' + g[3]);
      push(th.sel, d.join(';'));
    }

    const bub = ':is([data-testid="user-message-bubble"],.agy-user-bubble)';
    const pBub = 'html[data-ag-cs-style][' + ATTR_BUBBLE + '="prism"]:not(#_) ' + bub;
    const aBub = 'html[data-ag-cs-style][' + ATTR_BUBBLE + '="aura"]:not(#_) ' + bub;
    const duo = 'html[data-ag-cs-style][' + ATTR_PERM_TONE + '="duotone"]';
    const dHi = duo + ':not(#_)';
    const trig = SEL_TRIGGER + '[' + ATTR_PRESET + ']';
    const opt = SEL_MENU + ' ' + SEL_PRESET_OPT + '[' + ATTR_PRESET + ']';
    const selM = ':is([data-ag-perm-selected="1"],[' + ATTR_VA_SELECTED + '="1"],[aria-checked="true"],[aria-selected="true"],[data-selected="true"])';
    const uHov = ':is(:hover,[data-highlighted]):not([data-ag-perm-selected="1"]):not([' + ATTR_VA_SELECTED + '="1"]):not([aria-checked="true"]):not([aria-selected="true"]):not([data-selected="true"])';
    const tAwake = ':not(:disabled,[aria-disabled="true"],[data-disabled=""],[data-disabled="true"]):is(:hover,[aria-expanded="true"])';

    // Module 2 v6: melt-in prism (0 overflow:hidden) + borderless aura
    push(pBub, 'position:relative!important;isolation:isolate!important;background-color:transparent!important;border-color:transparent!important;background-image:' + v('prism-fill') + ',' + v('prism-edge') + '!important;background-origin:padding-box,border-box!important;background-clip:padding-box,border-box!important;box-shadow:' + v('prism-sh') + '!important');
    push(pBub + '::before', 'content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;z-index:2;background:' + v('prism-hrim') + ';-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);opacity:0;transition:opacity ' + EASE);
    push(pBub + '::after', 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1;background:' + v('prism-hsheen') + ';box-shadow:' + v('prism-hsh') + ';opacity:0;transition:opacity ' + EASE);
    push(pBub + ':hover::before,' + pBub + ':hover::after', 'opacity:1');
    push(aBub, 'position:relative!important;isolation:isolate!important;background-color:transparent!important;background-image:' + v('aura-fill') + '!important;border-color:transparent!important;box-shadow:none!important');
    push(aBub + '::after', 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:1;background:' + v('aura-hfill') + ';opacity:0;transition:opacity ' + EASE);
    push(aBub + ':hover::after', 'opacity:1');

    // Module 3 v6: SVG stops, dormant 0-glow default, core filament, borderless footer trigger & backlit menu rows
    push(duo + ' [' + ATTR_ORIG_SVG + '="1"]', 'display:none!important');
    push(dHi + ' .ag-prism-va-svg', 'display:inline-block!important;flex-shrink:0!important;overflow:visible!important;opacity:1!important;vertical-align:middle!important;pointer-events:none!important;filter:none;transition:filter ' + PEASE);
    for (const [s, vn] of [['a', 'ga'], ['b', 'gb'], ['fa', 'gfa'], ['fb', 'gfb'], ['ha', 'gha'], ['hb', 'ghb']]) {
      push(duo + ' .ag-prism-va-stop-' + s, 'stop-color:' + v(vn));
    }
    push(duo + ' .ag-prism-va-core', 'opacity:' + v('hop', '0') + ';transition:opacity ' + PEASE);
    push(duo + ' .ag-prism-va-svg[data-kind="globe"]', P + 'ga:' + v('df-globe-a') + ';' + P + 'gb:' + v('df-globe-b') + ';' + P + 'gfa:' + v('df-globe-fa') + ';' + P + 'gfb:' + v('df-globe-fb') + ';' + P + 'gha:' + v('df-default-ha') + ';' + P + 'ghb:' + v('df-default-hb') + ';' + P + 'hop:0;filter:none');
    push(dHi + ' ' + trig, 'position:relative!important;isolation:isolate!important');
    push(dHi + ' ' + trig + '::before', 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:' + v('tpool', 'none') + ';box-shadow:inset 0 1px 0 ' + v('top', 'transparent') + ';opacity:0;transition:opacity ' + PEASE);
    push(dHi + ' ' + trig + tAwake, 'background-color:' + v('twbg') + '!important;border-color:' + v('twbd') + '!important;box-shadow:none!important');
    push(dHi + ' ' + trig + tAwake + '::before', 'opacity:1');
    push(dHi + ' ' + opt, 'position:relative!important;isolation:isolate!important;background:transparent!important;box-shadow:none!important');
    push(dHi + ' ' + opt + '::after', 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:' + v('pool', 'none') + ';box-shadow:inset 0 1px 0 ' + v('top', 'transparent') + ';opacity:0;transition:opacity ' + PEASE);
    push(dHi + ' ' + opt + uHov + '::after', 'opacity:.46');
    push(dHi + ' ' + opt + selM + '::after', 'opacity:1');
    push(dHi + ' ' + opt + selM + '::before', 'display:block!important;content:"";position:absolute;left:3px;top:6px;bottom:6px;width:2px;border-radius:999px;z-index:2;background:' + v('seam') + ';box-shadow:' + v('bglow') + ';pointer-events:none');
    push(dHi + ' ' + opt + selM + ' svg:is(.lucide-check,[data-testid*="check"])', 'color:' + v('chk') + '!important');

    for (let i = 0; i < DF_KEYS.length; i++) {
      const k = DF_KEYS[i], pr = k === 'review' ? 'request_review' : k, kp = 'df-' + k + '-';
      const wakeV = P + 'ga:' + v(kp + 'wa') + ';' + P + 'gb:' + v(kp + 'wb') + ';' + P + 'gfa:' + v(kp + 'wfa') + ';' + P + 'gfb:' + v(kp + 'wfb') + ';';
      const svgSel = ' .ag-prism-va-svg[data-kind="' + pr + '"]';
      const optP = SEL_MENU + ' ' + SEL_PRESET_OPT + '[' + ATTR_PRESET + '="' + pr + '"]';
      const trigP = SEL_TRIGGER + '[' + ATTR_PRESET + '="' + pr + '"]';
      push(duo + svgSel, P + 'ga:' + v(kp + 'da') + ';' + P + 'gb:' + v(kp + 'db') + ';' + P + 'gfa:' + v(kp + 'dfa') + ';' + P + 'gfb:' + v(kp + 'dfb') + ';' + P + 'gha:' + v(kp + 'ha') + ';' + P + 'ghb:' + v(kp + 'hb') + ';' + P + 'hop:0;filter:none');
      push(duo + ' ' + optP, P + 'seam:' + v(kp + 'seam') + ';' + P + 'bglow:' + v(kp + 'bglow') + ';' + P + 'pool:' + v(kp + 'pool') + ';' + P + 'top:' + v(kp + 'top') + ';' + P + 'chk:' + v(kp + 'chk'));
      push(duo + ' ' + trigP, P + 'tpool:' + v(kp + 'tpool') + ';' + P + 'top:' + v(kp + 'top'));
      push(dHi + ' ' + optP + uHov + svgSel, wakeV + P + 'hop:' + v('hi-hov', '.22') + ';filter:' + v(kp + 'hglow'));
      push(dHi + ' ' + optP + selM + svgSel + ',' + dHi + ' ' + trigP + tAwake + svgSel, wakeV + P + 'hop:' + v('hi-wake', '.42') + ';filter:' + v(kp + 'wglow'));
    }

    // Performance, motion="off" & prefers-reduced-motion guards
    const pRoot = 'html[data-ag-cs-style]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])';
    const rRoot = 'html[data-ag-cs-style]:not([data-ag-cs-ignore-rm="1"])';
    const pseudos = (rt) => rt + ' ' + bub + '::before,' + rt + ' ' + bub + '::after,' + rt + ' ' + trig + '::before,' + rt + ' ' + opt + '::after';
    push(pRoot + ' .ag-prism-va-svg', 'filter:none!important;transition-duration:0ms!important');
    push(pRoot + ' .ag-prism-va-core', 'transition-duration:0ms!important');
    push(pRoot + ' ' + opt + '::before', 'box-shadow:none!important');
    push(pseudos(pRoot), 'transition-duration:0ms!important');
    rules.push(
      '@media (prefers-reduced-motion:reduce){' +
      rRoot + ' .ag-prism-va-svg{filter:none!important;transition:none!important}' +
      rRoot + ' .ag-prism-va-core{transition:none!important}' +
      rRoot + ' ' + opt + '::before{box-shadow:none!important}' +
      pseudos(rRoot) + '{transition:none!important}}'
    );
    return rules.join('\n');
  }

  function isExcludedHostSvg(svg, isTrigger) {
    if (!svg || typeof svg.getAttribute !== 'function' || ga(svg, ATTR_OWNED_ICON) === '1') return true;
    const cls = typeof svg.className === 'string' ? svg.className : String(ga(svg, 'class') || '');
    if (isTrigger && /chevron|caret|arrow-down/i.test(cls)) return true;
    if (!isTrigger && (/lucide-check\b/i.test(cls) || /check|selected/i.test(ga(svg, 'data-testid') || ''))) return true;
    return false;
  }

  function findHostIconSvg(container, isTrigger) {
    if (!container) return null;
    if (!isTrigger) {
      const slot = qs(container, '[data-icon]');
      for (const s of qsa(slot, 'svg')) if (!isExcludedHostSvg(s, false)) return s;
    }
    for (const s of qsa(container, 'svg')) if (!isExcludedHostSvg(s, isTrigger)) return s;
    return null;
  }

  function mountVisualAccents(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const doc = o.doc || (typeof document !== 'undefined' ? document : null);
    const win = o.root || (typeof window !== 'undefined' ? window : globalThis);
    const state = { status: 'active', bubbleStyle: 'classic', permTone: 'off', mountedIcons: 0 };
    let unsubBus = null, scanTimer = 0, selfMutating = false;

    function ensureStyleTag() {
      if (!doc || typeof doc.getElementById !== 'function') return null;
      let styleEl = doc.getElementById(STYLE_ID);
      if (!styleEl && typeof doc.createElement === 'function') {
        styleEl = doc.createElement('style');
        styleEl.id = STYLE_ID;
        sa(styleEl, 'data-ag-prism-owned', '1');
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
        for (const orig of qsa(doc, '[' + ATTR_ORIG_SVG + ']')) ra(orig, ATTR_ORIG_SVG);
        for (const marked of qsa(doc, '[' + ATTR_PRESET + '],[' + ATTR_VA_SELECTED + ']')) { ra(marked, ATTR_PRESET); ra(marked, ATTR_VA_SELECTED); }
        state.mountedIcons = 0;
      } finally { selfMutating = false; }
    }

    function applyIconToContainer(container, kind, size, isTrigger) {
      if (!container || !kind || !doc || typeof doc.createElementNS !== 'function') return false;
      const hostSvg = findHostIconSvg(container, isTrigger);
      const targetParent = (hostSvg && hostSvg.parentNode) || (!isTrigger && qs(container, '[data-icon]')) || null;
      if (!targetParent) return false;
      if (ga(container, ATTR_PRESET) !== kind) sa(container, ATTR_PRESET, kind);
      if (hostSvg && ga(hostSvg, ATTR_ORIG_SVG) !== '1') sa(hostSvg, ATTR_ORIG_SVG, '1');
      const existing = qs(container, 'svg[' + ATTR_OWNED_ICON + '="1"]');
      if (existing && ga(existing, 'data-kind') === kind && existing.parentNode === targetParent) return true;
      if (existing) { try { existing.remove?.(); } catch {} }
      const nextSvg = createDuotonePermSvg(doc, kind, size);
      if (hostSvg && hostSvg.parentNode === targetParent && typeof targetParent.insertBefore === 'function') targetParent.insertBefore(nextSvg, hostSvg);
      else if (typeof targetParent.appendChild === 'function') targetParent.appendChild(nextSvg);
      else return false;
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
            if (isPermOptionSelected(opt)) { if (ga(opt, ATTR_VA_SELECTED) !== '1') sa(opt, ATTR_VA_SELECTED, '1'); }
            else if (opt.hasAttribute?.(ATTR_VA_SELECTED)) ra(opt, ATTR_VA_SELECTED);
          }
          for (const gOpt of qsa(menu, SEL_GLOBAL_OPT)) if (applyIconToContainer(gOpt, 'globe', 18, false)) count += 1;
        }
        state.mountedIcons = count;
      } finally { selfMutating = false; }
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
      const selfAttrs = new Set([ATTR_OWNED_ICON, ATTR_ORIG_SVG, ATTR_PRESET, ATTR_VA_SELECTED]);
      unsubBus = bus.subscribe(
        'visual-accents',
        (records) => {
          if (selfMutating || state.status === 'destroyed' || state.permTone !== 'duotone') return;
          if (Array.isArray(records) && records.length && !records.some((r) => r && (r.type === 'childList' || (r.type === 'attributes' && !selfAttrs.has(r.attributeName))))) return;
          scheduleScan();
        },
        {
          doc, win, priority: 'low', throttleMs: 80,
          observeOptions: { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ag-perm-selected', 'aria-checked', 'aria-selected', 'data-selected', 'aria-expanded', 'data-testid'] },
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
      ra(doc?.documentElement, ATTR_BUBBLE);
      ra(doc?.documentElement, ATTR_PERM_TONE);
    }

    function sync(nextCfg) {
      const cfg = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
      const nextBubble = normalizeBubbleStyle(cfg.userBubbleStyle);
      const nextPerm = normalizePermTone(cfg.permissionIconTone);
      if (nextBubble === 'classic' && nextPerm === 'off') { destroy(); return getStatus(); }
      state.status = 'active';
      state.bubbleStyle = nextBubble;
      state.permTone = nextPerm;
      ensureStyleTag();
      const html = doc?.documentElement;
      if (nextBubble === 'classic') ra(html, ATTR_BUBBLE);
      else if (ga(html, ATTR_BUBBLE) !== nextBubble) sa(html, ATTR_BUBBLE, nextBubble);
      if (nextPerm === 'off') ra(html, ATTR_PERM_TONE);
      else if (ga(html, ATTR_PERM_TONE) !== nextPerm) sa(html, ATTR_PERM_TONE, nextPerm);
      if (nextPerm === 'duotone') { attachDomBus(); scanPermissionsNow(); }
      else { detachDomBus(); clearMountedIcons(); }
      return getStatus();
    }

    const getStatus = () => ({ status: state.status, bubbleStyle: state.bubbleStyle, permTone: state.permTone, mountedIcons: state.mountedIcons });

    sync(o.config || {});
    return { sync, destroy, getStatus, scanNow: scanPermissionsNow };
  }

  return {
    STYLE_ID, VALID_BUBBLE_STYLES, VALID_PERM_TONES, PERM_PRESETS,
    normalizeBubbleStyle, normalizePermTone, normalizePresetId,
    detectPresetFromTestId, detectPresetFromText, detectPresetFromElement,
    createDuotonePermSvg, buildVisualAccentsCss, mountVisualAccents,
  };
});
