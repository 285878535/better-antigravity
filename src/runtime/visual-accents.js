// Ch22 Visual Accents (v7): user bubbles (prism/aura) & SF Symbols permission icons; default off (0 B)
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
  const SF_SHIELD_PATH = 'M12 2.25 C12.35 2.25 12.68 2.34 13.02 2.48 L18.88 4.82 C19.48 5.06 19.85 5.62 19.85 6.26 V11.2 C19.85 16.05 16.72 19.85 12.56 21.56 C12.2 21.71 11.8 21.71 11.44 21.56 C7.28 19.85 4.15 16.05 4.15 11.2 V6.26 C4.15 5.62 4.52 5.06 5.12 4.82 L10.98 2.48 C11.32 2.34 11.65 2.25 12 2.25 Z';
  const SF_REVIEW_CUT = 'M8.65 12.05 L10.95 14.35 L15.65 9.35';
  const SF_DEFAULT_CUT = 'M12 8.25 V14.85 M8.7 11.55 H15.3';
  const SF_AUTO_MAIN = 'M9.8 3.9 C10.12 3.9 10.35 4.12 10.45 4.52 C10.75 8.85 12.83 10.93 17.16 11.23 C17.56 11.33 17.78 11.56 17.78 11.88 C17.78 12.2 17.56 12.43 17.16 12.53 C12.83 12.83 10.75 14.91 10.45 19.24 C10.35 19.64 10.12 19.86 9.8 19.86 C9.48 19.86 9.25 19.64 9.15 19.24 C8.85 14.91 6.77 12.83 2.44 12.53 C2.04 12.43 1.82 12.2 1.82 11.88 C1.82 11.56 2.04 11.33 2.44 11.23 C6.77 10.93 8.85 8.85 9.15 4.52 C9.25 4.12 9.48 3.9 9.8 3.9 Z';
  const SF_AUTO_MINI = 'M18.6 1.95 C18.88 1.95 19.04 2.18 19.14 2.58 C19.42 3.82 20.18 4.58 21.42 4.86 C21.82 4.96 22.05 5.12 22.05 5.4 C22.05 5.68 21.82 5.84 21.42 5.94 C20.18 6.22 19.42 6.98 19.14 8.22 C19.04 8.62 18.88 8.85 18.6 8.85 C18.32 8.85 18.16 8.62 18.06 8.22 C17.78 6.98 17.02 6.22 15.78 5.94 C15.38 5.84 15.15 5.68 15.15 5.4 C15.15 5.12 15.38 4.96 15.78 4.86 C17.02 4.58 17.78 3.82 18.06 2.58 C18.16 2.18 18.32 1.95 18.6 1.95 Z';
  const SF_TURBO_BOLT = 'M13.38 2.68 L5.22 11.92 Q4.56 12.7 5.66 12.8 L11.18 13.25 L10.08 21.12 Q9.94 22.1 10.62 21.32 L18.78 12.08 Q19.44 11.3 18.34 11.2 L12.82 10.75 L13.92 2.88 Q14.06 1.9 13.38 2.68 Z';
  // @host-compat: 9-locale fallback preset labels
  const TEXT_PRESET_RULES = Object.freeze([
    { preset: 'request_review', re: /(?:request\s*review|ask\s*before|review\s*required|(?:^|[\s\-_/·:])review(?:$|[\s\-_/·:])|请求审查|請求審查|审查|審查|レビュー|검토\s*요청|검토|solicitar\s*revisi[oó]n|revisi[oó]n|demander\s*(?:une\s*)?r[eé]vision|r[eé]vision|überprüfung|ueberpruefung|prüfen|pruefen|inceleme\s*iste|inceleme|onay\s*iste)/i },
    { preset: 'turbo', re: /(?:^|[\s\-_/·:])(?:turbo|极速|極速|ターボ|터보|h[ıi]zl[ıi])(?:$|[\s\-_/·:])|(?:turbo|极速|極速|ターボ|터보)/i },
    { preset: 'auto', re: /(?:^|[\s\-_/·:])(?:auto|autonomous|自动|自動|オート|자동|autom[aá]tico|automatique|automatisch|otomatik)(?:$|[\s\-_/·:])|(?:自动|自動|オート|자동)/i },
    { preset: 'default', re: /(?:^|[\s\-_/·:])(?:default|standard|默认|預設|デフォルト|기본|predeterminado|par\s*d[eé]faut|varsay[ıi]lan)(?:$|[\s\-_/·:])|(?:默认|預設|デフォルト|기본)/i },
    { preset: 'globe', re: /(?:global\s*settings?|全局|全域|グローバル|전역|configuraci[oó]n\s*global|param[eè]tres\s*globaux|globale\s*einstellungen|genel\s*ayarlar)/i },
  ]);
  const DF_KEYS = ['review', 'default', 'auto', 'turbo'];
  const THEME_TOKENS = [
    { sel: 'html[data-ag-cs-style]', light: 0, surf: 'FFFFFF08 FFFFFF0E FFFFFF08 FFFFFF11 E8ECF4E0 FFFFFF0E FFFFFF13',
      bub: { pf: '121318 0F1015 56% 0E0F13', pe: 'DCE8FA1D D2E0F80B 22% D2E0F805 58% D2E0F803', sh: 'inset 0 1px 0 #FFFFFF0B,0 6px 18px -12px #000000B8', hr: '#C4DEFF6B 0%,#8EBCF62E 12%,#DCE6F813 36%,#DCE6F808 70%,#E8B88624 90%,#F4CA9842 100%', hs: '#D6E6FF0C 0%,#9AC2F805 26%,transparent 56%,#EEBA8405 100%', hsh: 'inset 0 1px 0 #E0EEFF1F,inset 0 -1px 0 #F0C08A0B', af: '72A6F611 E0A06C0D 12141BE6 0E0F14C7', ah: '7CB2FF13 EAAA720F FFFFFF06' },
      df: ['909CA8 687482 90AEC8 5E7FA4 8FC4F0 4B8FD2 4A9AE62B 4A9AE60A 4E9EE638', '959BA6 6B727F A8B0BE 737E90 C2CCD9 7B8BA3 B0C2DC26 B0C2DC09 9FB2CE33', '9F9A8E 766F61 B9A886 917449 DFBC78 B87B28 D692362B D692360A D6923638', 'A19391 7A6664 BA9086 945B57 DE8B78 BC4B45 CE4E482C CE4E480A CE4E483B'], globe: '9BA3AF 6D7482' },
    { sel: 'html[data-ag-cs-style][data-ag-cs-palette="warm"]:not([data-ag-cs-theme="light"])', light: 0, surf: 'F5EFE609 F5EFE60F F5EFE608 F5EFE612 EDE6DAE0 F5EFE60E F5EFE614',
      bub: { pf: '1A1816 171614 58% 161513', pe: 'F8ECDA1D F2E4D00B 22% F2E4D005 58% F2E4D003', sh: 'inset 0 1px 0 #FFF6E80C,0 6px 18px -12px #000000B8', hr: '#F8E8D261 0%,#E4AE8430 12%,#F5E8D612 36%,#F5E8D608 70%,#E2926629 90%,#F0A87847 100%', hs: '#FFF0DC0B 0%,#E0986C05 26%,transparent 56%,#D9775706 100%', hsh: 'inset 0 1px 0 #FFF4E21F,inset 0 -1px 0 #E898680D', af: 'D4C6B210 DB805611 1B1916E6 161513C7', ah: 'E2D4BE11 E68C5E12 FFF6E806' },
      df: ['9AA2A0 707978 9AB0B4 66868F 9AC2CC 5896AA 5CA4B829 5CA4B80A 5CA4B836', 'A09A90 777066 B4ACA0 82786B CFC6B8 8F8373 C4B6A024 C4B6A009 B4A69030', 'A59C8B 7D715E BCA882 947347 DCBA74 B47626 D28E3429 D28E340A D28E3436', 'A5948E 7D6761 BB9082 945B51 DA8972 B44B3C CA52402B CA52400A CA524038'], globe: 'A8A096 787066' },
    { sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]', light: 1, surf: '0F172A08 0F172A0C 0F172A09 FFFFFF99 1E293BD9 0F172A0D 0F172A14',
      bub: { pf: 'FFFFFF FAFBFD 60% F7F9FD', pe: '1E3A8A1F 0F172A0E 28% 0F172A08 72% 0F172A06', sh: 'inset 0 1px 0 #FFFFFF,0 4px 14px -10px #1E3A8A14', hr: '#2563EB5C 0%,#6366F126 14%,#0F172A0F 42%,#0F172A09 72%,#D9770626 90%,#E0823442 100%', hs: '#3B82F608 0%,transparent 52%,#D9770605 100%', hsh: 'inset 0 1px 0 #FFFFFF,0 8px 20px -12px #2563EB1F', af: '3B82F616 D98C4811 FFFFFFE0 F6FAFFAD', ah: '3B82F611 D98C480E FFFFFF38' },
      df: ['5C6D82 445468 4B78A6 355682 3088E0 1D58B0 2580EB1E 2580EB08', '626F80 485465 5F7186 3C4C60 5C7390 2C415C 3A52721A 3A527207', '6F6A5D 544E40 977642 70502A D88A18 9E520A D686141E D6861408', '726262 584648 985A54 74383B D64E3E A22228 D64C3C1C D64C3C08'], globe: '5C6B80 39485B' },
    { sel: 'html[data-ag-cs-style][data-ag-cs-theme="light"]:is([data-ag-cs-palette="warm"],[data-ag-cs-palette="obsidian"][data-ag-cs-light-preset="alabaster"])', light: 1, surf: '2A201409 2A20140D 2A201409 FFFDF8A6 2D251ED9 2A20140D 2A201415',
      bub: { pf: 'FFFDF9 FBF8F1 60% F8F5EC', pe: '44342021 2A20140F 28% 2A201408 72% 2A201406', sh: 'inset 0 1px 0 #FFFFFF,0 4px 14px -10px #44342014', hr: '#40668A52 0%,#907A6224 14%,#2A20140F 42%,#2A201409 72%,#C2593429 90%,#C2593447 100%', hs: '#40668A07 0%,transparent 52%,#C2593406 100%', hsh: 'inset 0 1px 0 #FFFFFF,0 8px 20px -12px #84442A1F', af: '54769812 C4623A15 FFFDF8E0 F9F5ECAD', ah: '5476980F C4623A11 FFFDF838' },
      df: ['606B74 48545D 4F738B 385268 3480AE 1F5078 2E79A81C 2E79A808', '6D655B 504940 6B6257 484037 6A5F52 3D352B 6054461A 60544607', '746A59 594E3E 967241 6E4E2B CC7E1C 924D0C C87A181C C87A1808', '76635D 5B4641 965A4F 723A33 CA4E38 96261E C84B361C C84B3608'], globe: '6B6257 453D36' },
    { sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"][data-ag-cs-accent="mono"]:not([data-ag-cs-theme="light"])', light: 0, surf: 'FFFFFF08 FFFFFF0D FFFFFF07 FFFFFF11 E6EAF2E0 FFFFFF0E FFFFFF13',
      bub: { pf: '121316 0F1013 58% 0E0F12', pe: 'EBEEF51C DCE0E80A 22% DCE0E805 58% DCE0E803', hr: '#F4F6FA61 0%,#D2D8E226 14%,#FFFFFF11 40%,#FFFFFF06 74%,#E2E6EE2E 100%', hs: '#F5F7FC0B 0%,transparent 56%,#DCE0E805 100%', hsh: 'inset 0 1px 0 #FFFFFF1C', af: 'E8ECF40E BEC4D00B 141519E6 0F1013C7', ah: 'F0F4FA10 D0D6E00C FFFFFF05' },
      df: ['9096A0 676D78 ABB1BC 747C8A C4CAD4 7E8795 C8CED824 C8CED809 B8C0CE30', '8C929C 636974 A6ACB6 6F7785 BEC4CE 78808E C0C6D022 C0C6D008 B0B8C62E', '949AA4 6B717C B0B6C0 79818F CAD0DA 848D9B CED4DE25 CED4DE09 BEC6D433', '989EA8 6F7580 B5BBC6 7E8694 D0D6E0 8A93A1 D2D8E226 D2D8E209 C4CCD836'], globe: 'A2A8B2 707682' },
    { sel: 'html[data-ag-cs-style][data-ag-cs-accent="mono"][data-ag-cs-accent="mono"][data-ag-cs-theme="light"]', light: 1, surf: '0F172A08 0F172A0B 0F172A08 FFFFFF99 1E293BD9 0F172A0D 0F172A14',
      bub: { pf: 'FFFFFF FAFBFD 60% F6F7FA', pe: '0F172A1F 0F172A0D 28% 0F172A08 72% 0F172A05', hr: '#0F172A47 0%,#4755691F 16%,#0F172A0E 44%,#0F172A08 76%,#0F172A38 100%', hs: '#0F172A07 0%,transparent 56%,#0F172A05 100%', hsh: 'inset 0 1px 0 #FFFFFF,0 8px 18px -12px #0F172A1F', af: '1E293B0E 4755690C FFFFFFE0 F6F8FBAD', ah: '1E293B0D 4755690B FFFFFF38' },
      df: ['646C78 49515C 5A626E 343C46 525A66 222832 1E293B1A 1E293B07', '6A727E 4E5662 646C78 3E4650 5E6672 2D343E 1E293B17 1E293B06', '5E6672 444C58 515965 2B323C 464E5A 181E27 1E293B1C 1E293B07', '565E6A 3C4450 464E5A 222832 38404C 10151D 0F172A1E 0F172A08'], globe: '606874 363C46' },
  ];
  const ACCENT_TONES = [
    ['cobalt', 0, '93C5FD24 60A5FA0E 60A5FA06 3B82F604', '93C5FD70 669DF638 60A5FA16 3B82F60A 5CC6FC2E 93C5FD4A', '93C5FD0E 669DF606 5CC6FC06', '669DF616 5CC6FC10 12141BE6 0E0F14C7', '7CB2FF18 5CC6FC12 E0EEFF06'],
    ['cobalt', 1, '2563EB26 1D4ED810 1D4ED809 1D4ED806', '2563EB66 3B82F630 2563EB14 0F172A09 0284C72B 2563EB4A', '2563EB0A 0284C706', '2563EB18 3B82F612 FFFFFFE0 F5F9FFAD', '2563EB14 0284C70F FFFFFF38'],
    ['iris', 0, 'DDD6FE24 A78BFA0E A78BFA06 8B5CF604', 'DDD6FE70 A58AF838 A78BFA16 8B5CF60A C084FC2E DDD6FE4A', 'DDD6FE0E A58AF806 C084FC06', 'A58AF816 C084FC10 14121BE6 0F0E14C7', 'BBA6FF18 C4B5FD12 F0EAFF06'],
    ['iris', 1, '7C3AED26 6D28D910 6D28D909 6D28D906', '7C3AED66 8B5CF630 7C3AED14 0F172A09 9333EA2B 7C3AED4A', '7C3AED0A 9333EA06', '7C3AED18 8B5CF612 FFFFFFE0 F8F5FFAD', '7C3AED14 9333EA0F FFFFFF38'],
    ['amber', 0, 'FDE68A24 FBBF240E F59E0B06 EA580C04', 'FDE68A6E F2B84B38 FBBF2416 F59E0B0A EA580C2E F6CB754A', 'FDE68A0E F2B84B06 F59E0B06', 'F2B84B16 EA580C10 1A1611E6 14120EC7', 'F6CB7518 F59E0B12 FFF6E006'],
    ['amber', 1, 'D9770626 B4530910 B4530909 B4530906', 'D9770666 F59E0B30 D9770614 2A201409 EA580C2B D977064A', 'D977060A EA580C06', 'D9770618 F59E0B12 FFFFFFE0 FFFBF2AD', 'D9770614 EA580C0F FFFFFF38'],
  ];
  const ROOT_ATTR_FILTER = ['data-ag-cs-theme', 'data-ag-cs-accent', 'data-ag-cs-palette', 'data-ag-cs-light-preset'];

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

  const FIBER_KEYS_TRIGGER = Object.freeze(['preset', 'selectedPreset', 'currentPreset', 'permissionPreset', 'value', 'mode', 'id']);
  const FIBER_KEYS_OPTION = Object.freeze(['preset', 'permissionPreset', 'value', 'mode', 'id']);

  function detectPresetFromFiber(el, isTrigger) {
    try {
      const keys = isTrigger ? FIBER_KEYS_TRIGGER : FIBER_KEYS_OPTION;
      const maxDepth = isTrigger ? 8 : 6;
      for (let d = 0, f = readReactFiber(el); d < maxDepth && f; d++, f = f.return) {
        const p = f.memoizedProps;
        if (!isTrigger && d > 0 && ((p && p['data-testid'] === 'permissions-menu') || ga(f.stateNode, 'data-testid') === 'permissions-menu')) break;
        if (!p || typeof p !== 'object') continue;
        for (let i = 0; i < keys.length; i++) {
          const hit = typeof p[keys[i]] === 'string' ? normalizePresetId(p[keys[i]]) : '';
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
    const trig = Boolean(isTrigger);
    return detectPresetFromTestId(ga(el, 'data-testid') || '') || detectPresetFromFiber(el, trig) || detectPresetFromText(extractPrimaryLabelText(el, trig)) || '';
  }

  function makeSvgNode(doc, tag, attrs, children) {
    const el = doc.createElementNS(SVG_NS, tag);
    if (attrs) for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
    if (Array.isArray(children)) for (let i = 0; i < children.length; i++) if (children[i]) el.appendChild(children[i]);
    return el;
  }

  // Apple SF Symbols Hierarchical 24x24 sculpted vector SVG (1 satin gradient, <mask> cutouts for shields, 0 feGaussianBlur)
  function createDuotonePermSvg(doc, kind, size) {
    const s = String(size || 16);
    svgUidSeq += 1;
    const uid = 'agp-sf-' + svgUidSeq;
    const key = kind === 'request_review' || kind === 'default' || kind === 'auto' || kind === 'turbo' ? kind : 'globe';
    const gRef = 'url(#' + uid + '-g)';
    const grad = makeSvgNode(doc, 'linearGradient', { id: uid + '-g', gradientUnits: 'userSpaceOnUse', x1: '4', y1: '2', x2: '20', y2: '22' }, [
      makeSvgNode(doc, 'stop', { offset: '0%', class: 'ag-prism-va-stop-a' }),
      makeSvgNode(doc, 'stop', { offset: '100%', class: 'ag-prism-va-stop-b' }),
    ]);
    const defsKids = [grad];
    let shapes;
    if (key === 'request_review' || key === 'default') {
      const cutD = key === 'request_review' ? SF_REVIEW_CUT : SF_DEFAULT_CUT;
      defsKids.push(makeSvgNode(doc, 'mask', { id: uid + '-m', maskUnits: 'userSpaceOnUse', x: '0', y: '0', width: '24', height: '24' }, [
        makeSvgNode(doc, 'rect', { x: '0', y: '0', width: '24', height: '24', fill: 'white' }),
        makeSvgNode(doc, 'path', { d: cutD, fill: 'none', stroke: 'black', 'stroke-width': '2.25', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      ]));
      shapes = [makeSvgNode(doc, 'path', { d: SF_SHIELD_PATH, fill: gRef, mask: 'url(#' + uid + '-m)' })];
    } else if (key === 'auto') {
      shapes = [
        makeSvgNode(doc, 'path', { d: SF_AUTO_MAIN, fill: gRef }),
        makeSvgNode(doc, 'path', { d: SF_AUTO_MINI, fill: gRef, opacity: '0.72' }),
      ];
    } else if (key === 'turbo') {
      shapes = [makeSvgNode(doc, 'path', { d: SF_TURBO_BOLT, fill: gRef })];
    } else {
      const st = { fill: 'none', stroke: gRef, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      shapes = [
        makeSvgNode(doc, 'circle', Object.assign({ cx: '12', cy: '12', r: '8.7', 'stroke-width': '1.65' }, st)),
        makeSvgNode(doc, 'ellipse', Object.assign({ cx: '12', cy: '12', rx: '3.8', ry: '8.5', 'stroke-width': '1.45' }, st)),
        makeSvgNode(doc, 'path', Object.assign({ d: 'M3.7 9.2 H20.3 M3.7 14.8 H20.3', 'stroke-width': '1.4' }, st)),
      ];
    }
    const defs = makeSvgNode(doc, 'defs', null, defsKids);
    return makeSvgNode(doc, 'svg', { class: 'ag-prism-va-svg', [ATTR_OWNED_ICON]: '1', 'data-kind': key, width: s, height: s, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' }, [defs].concat(shapes));
  }

  function buildVisualAccentsCss() {
    const P = '--ag-prism-va-';
    const EASE = '240ms cubic-bezier(.22,1,.36,1)';
    const PEASE = '220ms cubic-bezier(.22,1,.36,1)';
    const v = (k, fb) => 'var(' + P + k + (fb ? ',' + fb : '') + ')';
    const hx = (s) => (s && s !== '-' ? '#' + s : '');
    const rules = [];
    const push = (sel, body) => rules.push(sel + '{' + body + '}');
    const bubAccentVars = (b) => {
      const pe = b.pe.split(' '), af = b.af.split(' '), ah = b.ah.split(' ');
      return [
        P + 'prism-edge:linear-gradient(180deg,' + hx(pe[0]) + ' 0%,' + hx(pe[1]) + ' ' + pe[2] + ',' + hx(pe[3]) + ' ' + pe[4] + ',' + hx(pe[5]) + ' 100%)',
        P + 'prism-hrim:linear-gradient(142deg,' + b.hr + ')',
        P + 'prism-hsheen:linear-gradient(150deg,' + b.hs + ')',
        P + 'aura-fill:radial-gradient(88% 140% at 10% 6%,' + hx(af[0]) + ' 0%,transparent 64%),radial-gradient(86% 136% at 92% 96%,' + hx(af[1]) + ' 0%,transparent 66%),linear-gradient(180deg,' + hx(af[2]) + ' 0%,' + hx(af[3]) + ' 100%)',
        P + 'aura-hfill:radial-gradient(92% 144% at 12% 4%,' + hx(ah[0]) + ' 0%,transparent 66%),radial-gradient(88% 140% at 90% 96%,' + hx(ah[1]) + ' 0%,transparent 66%),linear-gradient(180deg,' + hx(ah[2]) + ' 0%,transparent 65%)',
      ];
    };

    for (let t = 0; t < THEME_TOKENS.length; t++) {
      const th = THEME_TOKENS[t];
      const b = th.bub;
      const pf = b.pf.split(' ');
      const d = [
        P + 'prism-fill:linear-gradient(180deg,' + hx(pf[0]) + ' 0%,' + hx(pf[1]) + ' ' + pf[2] + ',' + hx(pf[3]) + ' 100%)',
        ...bubAccentVars(b),
        P + 'prism-hsh:' + b.hsh,
      ];
      if (b.sh) d.push(P + 'prism-sh:' + b.sh);
      const sf = th.surf.split(' ').map(hx);
      d.push(P + 'rhov:' + sf[0], P + 'rsel:linear-gradient(180deg,' + sf[1] + ' 0%,' + sf[2] + ' 100%)', P + 'rtop:' + sf[3], P + 'chk:' + sf[4], P + 'twbg:' + sf[5], P + 'twbd:' + sf[6]);
      for (let i = 0; i < DF_KEYS.length; i++) {
        const k = DF_KEYS[i], r = th.df[i].split(' ').map(hx), dp = P + 'df-' + k + '-';
        const spot = 'radial-gradient(48px 38px at 22px 50%,' + r[6] + ' 0%,' + r[7] + ' 55%,transparent 100%)';
        const wglow = !th.light && r[8] ? 'drop-shadow(0 0 2.2px ' + r[8] + ')' : 'none';
        d.push(dp + 'da:' + r[0], dp + 'db:' + r[1], dp + 'ha:' + r[2], dp + 'hb:' + r[3], dp + 'wa:' + r[4], dp + 'wb:' + r[5], dp + 'spot:' + spot, dp + 'wglow:' + wglow);
      }
      const g = th.globe.split(' ').map(hx);
      d.push(P + 'df-globe-a:' + g[0], P + 'df-globe-b:' + g[1]);
      push(th.sel, d.join(';'));
    }
    for (let i = 0; i < ACCENT_TONES.length; i++) {
      const [tone, light, peS, hrS, hsS, af, ah] = ACCENT_TONES[i];
      const pe = peS.split(' '), hr = hrS.split(' '), hs = hsS.split(' ');
      const sel = 'html[data-ag-cs-style][data-ag-cs-accent="' + tone + '"]' + (light ? '[data-ag-cs-theme="light"]' : ':not([data-ag-cs-theme="light"])');
      push(sel, bubAccentVars({
        pe: pe[0] + ' ' + pe[1] + (light ? ' 28% ' : ' 22% ') + pe[2] + (light ? ' 72% ' : ' 58% ') + pe[3],
        hr: '#' + hr[0] + ' 0%,#' + hr[1] + ' 14%,#' + hr[2] + (light ? ' 42%,#' : ' 38%,#') + hr[3] + ' 72%,#' + hr[4] + ' 90%,#' + hr[5] + ' 100%',
        hs: light ? '#' + hs[0] + ' 0%,transparent 52%,#' + hs[1] + ' 100%' : '#' + hs[0] + ' 0%,#' + hs[1] + ' 28%,transparent 58%,#' + hs[2] + ' 100%',
        af, ah,
      }).join(';'));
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

    // Module 3 v7: SF Symbols sculpted icons, 0 left neon bar, neutral velvet + compact icon spot, native footer trigger
    push(duo + ' [' + ATTR_ORIG_SVG + '="1"]', 'display:none!important');
    push(dHi + ' .ag-prism-va-svg', 'display:inline-block!important;flex-shrink:0!important;overflow:visible!important;opacity:1!important;vertical-align:middle!important;pointer-events:none!important;filter:none;transition:filter ' + PEASE);
    push(duo + ' .ag-prism-va-stop-a', 'stop-color:' + v('ga'));
    push(duo + ' .ag-prism-va-stop-b', 'stop-color:' + v('gb'));
    push(duo + ' .ag-prism-va-svg[data-kind="globe"]', P + 'ga:' + v('df-globe-a') + ';' + P + 'gb:' + v('df-globe-b') + ';filter:none');
    push(dHi + ' ' + trig, 'position:relative!important;isolation:isolate!important');
    push(dHi + ' ' + trig + tAwake, 'background:' + v('twbg') + '!important;border-color:' + v('twbd') + '!important;box-shadow:none!important');
    push(dHi + ' ' + opt, 'position:relative!important;isolation:isolate!important;background:transparent!important;border:0!important;box-shadow:none!important');
    push(dHi + ' ' + opt + '::before', 'display:none!important');
    push(dHi + ' ' + opt + '::after', 'content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:' + v('rhov') + ';box-shadow:none;opacity:0;transition:opacity ' + PEASE);
    push(dHi + ' ' + opt + uHov + '::after', 'opacity:1');
    push(dHi + ' ' + opt + selM + '::after', 'background:' + v('spot', 'none') + ',' + v('rsel') + ';box-shadow:inset 0 1px 0 ' + v('rtop') + ';opacity:1');
    push(dHi + ' ' + opt + selM + ' svg:is(.lucide-check,[data-testid*="check"])', 'color:' + v('chk') + '!important');

    for (let i = 0; i < DF_KEYS.length; i++) {
      const k = DF_KEYS[i], pr = k === 'review' ? 'request_review' : k, kp = 'df-' + k + '-';
      const svgSel = ' .ag-prism-va-svg[data-kind="' + pr + '"]';
      const optP = SEL_MENU + ' ' + SEL_PRESET_OPT + '[' + ATTR_PRESET + '="' + pr + '"]';
      const trigP = SEL_TRIGGER + '[' + ATTR_PRESET + '="' + pr + '"]';
      push(duo + svgSel, P + 'ga:' + v(kp + 'da') + ';' + P + 'gb:' + v(kp + 'db') + ';filter:none');
      push(duo + ' ' + optP, P + 'spot:' + v(kp + 'spot'));
      push(dHi + ' ' + optP + uHov + svgSel, P + 'ga:' + v(kp + 'ha') + ';' + P + 'gb:' + v(kp + 'hb') + ';filter:none');
      push(dHi + ' ' + optP + selM + svgSel + ',' + dHi + ' ' + trigP + tAwake + svgSel, P + 'ga:' + v(kp + 'wa') + ';' + P + 'gb:' + v(kp + 'wb') + ';filter:' + v(kp + 'wglow'));
    }

    // Performance, motion="off" & prefers-reduced-motion guards
    const pRoot = 'html[data-ag-cs-style]:is([data-ag-cs-perf-mode="performance"],[data-ag-cs-motion="off"])';
    const rRoot = 'html[data-ag-cs-style]:not([data-ag-cs-ignore-rm="1"])';
    const pseudos = (rt) => rt + ' ' + bub + '::before,' + rt + ' ' + bub + '::after,' + rt + ' ' + opt + '::after';
    push(pRoot + ' .ag-prism-va-svg', 'filter:none!important;transition-duration:0ms!important');
    push(pseudos(pRoot), 'transition-duration:0ms!important');
    rules.push(
      '@media (prefers-reduced-motion:reduce){' +
      rRoot + ' .ag-prism-va-svg{filter:none!important;transition:none!important}' +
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
    const st = { status: 'active', bubbleStyle: 'classic', permTone: 'off', mountedIcons: 0 };
    let unsub = null, rootObs = null, scanT = 0, selfMut = false;
    function ensureStyleTag() {
      if (!doc || typeof doc.getElementById !== 'function') return null;
      let el = doc.getElementById(STYLE_ID);
      if (!el && typeof doc.createElement === 'function') {
        el = doc.createElement('style');
        el.id = STYLE_ID;
        sa(el, 'data-ag-prism-owned', '1');
        el.textContent = buildVisualAccentsCss();
        const mp = doc.head || doc.documentElement;
        if (mp && typeof mp.appendChild === 'function') mp.appendChild(el);
      } else if (el && !el.textContent) el.textContent = buildVisualAccentsCss();
      return el;
    }
    function attachRootObs() {
      if (rootObs || st.status !== 'active' || !doc?.documentElement) return;
      const MO = (win && win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
      if (typeof MO !== 'function') return;
      try {
        rootObs = new MO(() => {
          if (st.status !== 'active') return;
          ensureStyleTag();
          if (st.permTone === 'duotone') scheduleScan();
        });
        rootObs.observe(doc.documentElement, { attributes: true, attributeFilter: ROOT_ATTR_FILTER });
      } catch { rootObs = null; }
    }
    function detachRootObs() { if (rootObs) { try { rootObs.disconnect?.(); } catch {} rootObs = null; } }
    function clearIcons() {
      if (!doc) return;
      selfMut = true;
      try {
        for (const ic of qsa(doc, '[' + ATTR_OWNED_ICON + ']')) { try { ic.remove?.(); } catch {} }
        for (const og of qsa(doc, '[' + ATTR_ORIG_SVG + ']')) ra(og, ATTR_ORIG_SVG);
        for (const mk of qsa(doc, '[' + ATTR_PRESET + '],[' + ATTR_VA_SELECTED + ']')) { ra(mk, ATTR_PRESET); ra(mk, ATTR_VA_SELECTED); }
        st.mountedIcons = 0;
      } finally { selfMut = false; }
    }
    function clearOne(ct) {
      if (!ct) return;
      for (const ic of qsa(ct, '[' + ATTR_OWNED_ICON + ']')) { try { ic.remove?.(); } catch {} }
      for (const og of qsa(ct, '[' + ATTR_ORIG_SVG + ']')) ra(og, ATTR_ORIG_SVG);
      ra(ct, ATTR_PRESET);
    }
    function applyIcon(ct, kind, size, isTrig) {
      if (!ct || !kind || !doc || typeof doc.createElementNS !== 'function') return false;
      const hostSvg = findHostIconSvg(ct, isTrig);
      const tp = (hostSvg && hostSvg.parentNode) || (!isTrig && qs(ct, '[data-icon]')) || null;
      if (!tp) return false;
      for (const og of qsa(ct, '[' + ATTR_ORIG_SVG + ']')) { if (og !== hostSvg) ra(og, ATTR_ORIG_SVG); }
      if (ga(ct, ATTR_PRESET) !== kind) sa(ct, ATTR_PRESET, kind);
      if (hostSvg && ga(hostSvg, ATTR_ORIG_SVG) !== '1') sa(hostSvg, ATTR_ORIG_SVG, '1');
      const own = qsa(ct, 'svg[' + ATTR_OWNED_ICON + '="1"]');
      if (own.length === 1 && ga(own[0], 'data-kind') === kind && own[0].parentNode === tp) return true;
      for (const sl of own) { try { sl.remove?.(); } catch {} }
      const next = createDuotonePermSvg(doc, kind, size);
      if (hostSvg && hostSvg.parentNode === tp && typeof tp.insertBefore === 'function') tp.insertBefore(next, hostSvg);
      else if (typeof tp.appendChild === 'function') tp.appendChild(next);
      else return false;
      return true;
    }
    function scanNow() {
      if (st.status === 'destroyed' || st.permTone !== 'duotone' || !doc) return 0;
      selfMut = true;
      let count = 0;
      try {
        for (const tr of qsa(doc, SEL_TRIGGER)) {
          const kind = detectPresetFromElement(tr, true);
          if (kind && applyIcon(tr, kind, 15, true)) count += 1;
          else clearOne(tr);
        }
        for (const menu of qsa(doc, SEL_MENU)) {
          for (const opt of qsa(menu, SEL_PRESET_OPT)) {
            const kind = detectPresetFromElement(opt, false);
            if (kind && applyIcon(opt, kind, 19, false)) count += 1;
            else clearOne(opt);
            if (isPermOptionSelected(opt)) { if (ga(opt, ATTR_VA_SELECTED) !== '1') sa(opt, ATTR_VA_SELECTED, '1'); }
            else if (opt.hasAttribute?.(ATTR_VA_SELECTED)) ra(opt, ATTR_VA_SELECTED);
          }
          for (const gOpt of qsa(menu, SEL_GLOBAL_OPT)) {
            if (applyIcon(gOpt, 'globe', 18, false)) count += 1;
            else clearOne(gOpt);
          }
        }
        st.mountedIcons = count;
      } finally { selfMut = false; }
      return count;
    }
    function scheduleScan() {
      if (st.status === 'destroyed' || st.permTone !== 'duotone' || scanT) return;
      scanT = setTimeout(() => { scanT = 0; scanNow(); }, 24);
      if (scanT && typeof scanT.unref === 'function') scanT.unref();
    }
    function detachBus() {
      if (unsub) { try { unsub(); } catch {} unsub = null; }
      if (scanT) { clearTimeout(scanT); scanT = 0; }
    }
    const SEL_ANY = SEL_TRIGGER + ',' + SEL_MENU + ',' + SEL_PRESET_OPT + ',' + SEL_GLOBAL_OPT;
    const SKIP_TAG = /^(?:CODE|PRE|TEXTAREA|INPUT|SCRIPT|STYLE|P|LI|BLOCKQUOTE|H[1-6]|TABLE|THEAD|TBODY|TR|TD|TH)$/;
    const LEAF_TAG = /^(?:SPAN|P|CODE|PRE|STRONG|EM|B|I|U|A|BR|HR|LI|PATH|CIRCLE|RECT|LINE|G|DEFS|STYLE|SCRIPT|LINK)$/;
    const SKIP_CLS = /(?:^|\s)(?:monaco-editor|prose|markdown-body|rendered-markdown)(?:\s|$)/;
    const SKIP_TID = /^(?:planner-response-text|agent-response|user-message-bubble|thought-content|thinking-collapsible-content|tool-call-card)$/;
    const isPermTid = (t) => typeof t === 'string' && t.startsWith('permissions-');
    function isPermAnc(nd) {
      for (let c = nd, n = 0; c && n < 6; c = c.parentElement || c.parentNode, n++) if (c.nodeType === 1 && isPermTid(ga(c, 'data-testid'))) return true;
      return false;
    }
    function isTextZone(nd) {
      for (let c = nd, n = 0; c && n < 10; c = c.parentElement || c.parentNode, n++) {
        if (c.nodeType !== 1) continue;
        const tid = ga(c, 'data-testid') || '';
        if (isPermTid(tid)) return false;
        const tag = String(c.tagName || '').toUpperCase();
        if (SKIP_TAG.test(tag) || c.isContentEditable === true || ga(c, 'contenteditable') === 'true') return true;
        if (SKIP_TID.test(tid) || ga(c, 'data-markdown-root') != null || ga(c, 'data-ag-owned') != null || ga(c, 'data-prism-i18n') != null) return true;
        const cls = typeof c.className === 'string' ? c.className : '';
        if (cls && SKIP_CLS.test(cls)) return true;
      }
      return false;
    }
    function attachBus() {
      if (unsub || st.status === 'destroyed' || st.permTone !== 'duotone') return;
      const bus = (win && win.__agPrismDomBus) || (typeof globalThis !== 'undefined' && globalThis.__agPrismDomBus) || null;
      if (!bus || typeof bus.subscribe !== 'function') return;
      const selfA = new Set([ATTR_OWNED_ICON, ATTR_ORIG_SVG, ATTR_PRESET, ATTR_VA_SELECTED]);
      const hasExt = (ls) => { if (!ls || !ls.length) return false; for (let i = 0; i < ls.length; i++) if (ls[i] && ga(ls[i], ATTR_OWNED_ICON) !== '1') return true; return false; };
      const isRel = (r) => {
        if (!r || selfMut) return false;
        if (r.type === 'attributes') return !selfA.has(r.attributeName) && (isPermAnc(r.target) || (r.attributeName === 'data-testid' && isPermTid(ga(r.target, 'data-testid'))));
        if (r.type !== 'childList') return false;
        const add = r.addedNodes, rem = r.removedNodes;
        if (isPermAnc(r.target)) return ((!add || !add.length) && (!rem || !rem.length)) || hasExt(add) || hasExt(rem);
        if (isTextZone(r.target) || !add || !add.length) return false;
        for (let i = 0; i < add.length; i++) {
          const n = add[i];
          if (!n || n.nodeType !== 1 || ga(n, ATTR_OWNED_ICON) === '1') continue;
          if (isPermTid(ga(n, 'data-testid'))) return true;
          const tag = String(n.tagName || '').toUpperCase();
          if (tag === 'SVG' || (LEAF_TAG.test(tag) && !(n.children && n.children.length))) continue;
          if (qs(n, SEL_ANY)) return true;
        }
        return false;
      };
      unsub = bus.subscribe('visual-accents', (recs) => {
        if (selfMut || st.status === 'destroyed' || st.permTone !== 'duotone') return;
        if (Array.isArray(recs) && recs.length && !recs.some(isRel)) return;
        scheduleScan();
      }, { doc, win, priority: 'low', throttleMs: 80, filter: isRel, observeOptions: { childList: true, subtree: true, attributes: true, attributeFilter: ['data-ag-perm-selected', 'aria-checked', 'aria-selected', 'data-selected', 'aria-expanded', 'data-testid'] } });
    }
    function destroy() {
      if (st.status === 'destroyed') return;
      st.status = 'destroyed';
      st.bubbleStyle = 'classic';
      st.permTone = 'off';
      detachRootObs();
      detachBus();
      clearIcons();
      try { doc?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
      ra(doc?.documentElement, ATTR_BUBBLE);
      ra(doc?.documentElement, ATTR_PERM_TONE);
    }
    function sync(nextCfg) {
      const cfg = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
      const nb = normalizeBubbleStyle(cfg.userBubbleStyle), np = normalizePermTone(cfg.permissionIconTone);
      if (nb === 'classic' && np === 'off') { destroy(); return getStatus(); }
      st.status = 'active';
      st.bubbleStyle = nb;
      st.permTone = np;
      ensureStyleTag();
      attachRootObs();
      const html = doc?.documentElement;
      if (nb === 'classic') ra(html, ATTR_BUBBLE); else if (ga(html, ATTR_BUBBLE) !== nb) sa(html, ATTR_BUBBLE, nb);
      if (np === 'off') ra(html, ATTR_PERM_TONE); else if (ga(html, ATTR_PERM_TONE) !== np) sa(html, ATTR_PERM_TONE, np);
      if (np === 'duotone') { attachBus(); scanNow(); } else { detachBus(); clearIcons(); }
      return getStatus();
    }
    const getStatus = () => ({ status: st.status, bubbleStyle: st.bubbleStyle, permTone: st.permTone, mountedIcons: st.mountedIcons });
    sync(o.config || {});
    return { sync, destroy, getStatus, scanNow };
  }

  return {
    STYLE_ID, VALID_BUBBLE_STYLES, VALID_PERM_TONES, PERM_PRESETS,
    normalizeBubbleStyle, normalizePermTone, normalizePresetId,
    detectPresetFromTestId, detectPresetFromText, detectPresetFromElement,
    createDuotonePermSvg, buildVisualAccentsCss, mountVisualAccents,
  };
});
