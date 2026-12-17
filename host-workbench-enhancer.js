// Host Workbench Enhancer (host-workbench-enhancer.js)

(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const MIN_CODE_FOLD_LINES = 48;
  const SONAR_DURATION_MS = 720;
  const OUTLINE_HIDE_DELAY_MS = 220;

  function markNoTr(e) {
    if (e && e.setAttribute) {
      for (const s of 'translate=no,data-no-translate=true,data-ag-localization-skip=true,data-agy-no-translate=true,data-antigravity-zh-skip=1'.split(',')) {
        const p = s.split('=');
        e.setAttribute(p[0], p[1]);
      }
    }
    return e;
  }

  const SIDECAR_THEME_VARS =
    '--background,--content,--shell,--body-background,--sidebar,--sidebar-muted,--sidebar-secondary,--card,--card-border,--border,--secondary,--secondary-foreground,--muted,--muted-foreground,--foreground,--placeholder,--primary,--primary-foreground,--accent,--link,--error,--warning,--success,--scrim,--ag-cs-tonal-0,--ag-cs-tonal-1,--ag-cs-tonal-2,--ag-cs-tonal-3,--ag-cs-tonal-4,--font-sans'.split(',');
  /* @host-compat host-selectors.cjs#autoscrollViewport */
  const S_VP = '[data-testid="autoscroll-viewport"]';
  const S_CV = '[data-testid="conversation-view"]';
  const S_RUN_BTN = '[data-testid="agent-input-box"] [data-testid="input-cancel-button"], [data-testid="agent-input-box"] [data-testid="stop-button"]';
  /* @host-compat host-selectors.cjs#HOST_INTERACTION_SELECTORS */
  const S_PANE_STOP = '[data-testid="aux-pane-split"],[data-tiling-pane],[data-split-panes],[data-testid="sidebar-split"]';
  const S_SUB_SC = '[data-testid="subagent-tab-conversation"],[data-testid="side-question-tab-conversation"],[data-testid="side-question-panel"]';
  const S_PANE_SCOPE = `${S_CV},${S_SUB_SC},[data-side-panel-body]`;
  const S_NT = '[data-testid="conversation-navigator-turn"]';
  const S_NG = '[data-testid="conversation-navigator-group"]';
  const S_TRIG = '.ag-cs-nav-outline-trigger';
  const A_OVC = 'data-ag-ov-sec-closing';

  const UI_RAW = {
    'zh-CN': '折叠|展开|行|提问导航| 轮|收起步骤|已收起 | 项|已是最简|过滤本会话提问...|无匹配提问|章节|',
    'zh-TW': '摺疊|展開|行|提問導覽| 輪|收起步驟|已收起 | 項|已是最簡|過濾本會話提問...|無匹配提問|章節|',
    en: 'Fold|Expand|L|Outline| turns|Fold Steps|Folded ||All clean|Filter prompts...|No matching prompts|Chapter|Prompts',
    ja: '折りたたむ|展開|行|プロンプト目次||手順を畳む||件畳みました|完了|質問を絞り込む...|一致なし|章|',
    ko: '접기|펼치기|줄|질문 목차| 턴|단계 접기||개 접힘|완료|질문 검색...|일치 항목 없음|챕터|',
    es: 'Contraer|Expandir|L|Esquema| turnos|Contraer pasos|Contraído ||Todo limpio|Filtrar preguntas...|Sin coincidencias|Capítulo|Preguntas',
    fr: 'Replier|Déplier|L|Plan| tours|Replier étapes|Replié ||Tout est clair|Filtrer les requêtes...|Aucun résultat|Chapitre|Requêtes',
    de: 'Einklappen|Ausklappen|Z|Gliederung| Runden|Schritte einklappen|Eingeklappt ||Bereinigt|Prompts filtern...|Keine Treffer|Kapitel|Prompts',
    tr: 'Katla|Genişlet| satır|Anahat| tur|Adımları katla|Katlanan | adım|Katlanacak yok|İstemleri filtrele...|Eşleşen istem yok|Bölüm|İstemler',
  };
  const UI_STRINGS = {};
  for (const k in UI_RAW) {
    const a = UI_RAW[k].split('|');
    UI_STRINGS[k] = {
      foldCode: (n) => `${a[0]} (${n}${a[2]})`,
      expandCode: (n) => `${a[1]} (${n}${a[2]})`,
      outlineBtn: a[3],
      outlineTitle: (n) => `${a[12] || a[3]} · ${n}${a[4]}`,
      foldSteps: a[5],
      foldedFeedback: (n) => (n > 0 ? `${a[6]}${n}${a[7]}` : a[8]),
      searchPlaceholder: a[9],
      emptyMatch: a[10],
      chapterBadge: a[11],
    };
  }
  UI_STRINGS.zh = UI_STRINGS['zh-CN'];

  function isElementLike(n) {
    return Boolean(n && (n.nodeType === 1 || (n.nodeType === undefined && typeof n.tagName === 'string')));
  }

  function normEnhLang(langRaw) {
    const l = String(langRaw || '').trim().toLowerCase().replace(/_/g, '-');
    if (!l || l === 'auto') return 'en';
    if (l === 'yue' || l.startsWith('yue-') || l === 'zh-yue' || l.includes('cantonese')) return 'zh-CN';
    if (/^zh-(tw|hant|hk|mo)/.test(l) || l === 'tw' || l === 'hant') return 'zh-TW';
    if (/^zh/.test(l)) return 'zh-CN';
    if (/^(ja|jp)/.test(l) || l === 'japanese') return 'ja';
    if (/^(ko|kr)/.test(l) || l === 'korean') return 'ko';
    if (/^es/.test(l) || l === 'spanish') return 'es';
    if (/^fr/.test(l) || l === 'french') return 'fr';
    if (/^de/.test(l) || l === 'german') return 'de';
    if (/^tr/.test(l) || l === 'turkish' || l === 'türkçe' || l === 'turkce') return 'tr';
    return 'en';
  }

  function resolveLocalePack(langRaw) {
    return UI_STRINGS[normEnhLang(langRaw)] || UI_STRINGS.en;
  }

  function isEditableElement(el) {
    if (!el) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.getAttribute?.('contenteditable') === 'true' || el.isContentEditable === true) return true;
    if (el.closest?.('[contenteditable="true"], input, textarea, select, [role="textbox"]')) return true;
    return false;
  }

  const ga = (e, k) => e?.getAttribute?.(k);
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v));
  const ha = (e, k) => Boolean(e?.hasAttribute?.(k));
  const ra = (e, k) => e?.removeAttribute?.(k);
  const qs = (e, s) => e?.querySelector?.(s) || null;
  const qa = (e, s) => e?.querySelectorAll?.(s) || [];
  const cl = (e, s) => e?.closest?.(s) || null;
  const isM = (e, s) => Boolean(e && (typeof e.matches === 'function' ? e.matches(s) : cl(e, s) === e));
  const tagU = (e) => String(e?.tagName || '').toUpperCase();

  const A_DLG = 'data-ag-cs-settings-dlg',
    A_NAV = 'data-ag-cs-settings-nav',
    A_ACT = 'data-ag-cs-nav-active';
  const S_NAV_KW =
    /\b(?:general|appearance|shortcuts?|keybindings?|account|models?|agent|browser|mcp|notifications?|about|theme|editor|privacy|extensions?|plugins?|rules|workflows?|customiz|keyboard|billing|usage|terminal|voice|audio|skills?)\b|通用|常规|常規|一般|外观|外觀|外観|快捷键|快捷鍵|ショートカット|账户|帳戶|模型|智能体|浏览器|瀏覽器|通知|关于|關於|主题|主題|编辑器|編輯器|隐私|隱私|扩展|擴展|插件|规则|規則|工作流|键盘|鍵盤|用量|终端|終端|语音|語音|技能/i;
  const S_ACT_BG = /^(?:(?:dark|light):)?(?:bg-secondary|bg-sidebar-secondary|bg-sidebar-accent|bg-accent|bg-muted)(?:\/\d+)?$/;
  const S_ACT_BG2 = /^(?:(?:dark|light):)?(?:bg-secondary|bg-sidebar-secondary|bg-sidebar-accent)(?:\/\d+)?$/;
  const normLbl = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const hasSCls = (el, re) => String(el.className || '').split(/\s+/).some((t) => re.test(t));
  const isDescOf = (a, n) => { for (let p = n; p; p = p.parentElement) if (p === a) return true; return false; };

  function syncSettingsDialogChrome(d, runMut, setA) {
    if (!d?.querySelectorAll) return;
    const dlgs = qa(d, '[role="dialog"]');
    if (!dlgs.length) return;
    const run = typeof runMut === 'function' ? runMut : (f) => f();
    const put = typeof setA === 'function' ? setA : (e, k, v) => { if (e && ga(e, k) !== v) sa(e, k, v); };
    const clr = (r, a, keep) => qa(r, `[${a}]`).forEach((e) => { if (e !== keep && ha(e, a)) ra(e, a); });
    const navBtnsOf = (c) => {
      const out = [];
      for (const b of qa(c, 'button, [role="tab"], [role="menuitem"]')) {
        if (!b || b.hidden || ga(b, 'aria-hidden') === 'true' || ga(b, 'role') === 'switch' || b.classList?.contains?.('agy-select-trigger') || cl(b, '[data-slot="toggle-group"], .agy-card, #ag-cs-settings-sec')) continue;
        if (/\b(?:close|dismiss)\b|关闭|關閉|閉じる/i.test(`${ga(b, 'aria-label') || ''} ${ga(b, 'data-testid') || ''}`)) continue;
        const t = normLbl(b.textContent);
        if (t.length >= 1 && t.length <= 48) out.push(b);
      }
      return out;
    };
    run(() => {
      for (const dlg of dlgs) {
        if (!dlg || tagU(dlg) !== 'DIV' || dlg.classList?.contains?.('agy-overlay') || ha(dlg, 'data-hover-card-popup')) continue;
        const cards = Array.from(qa(dlg, '.agy-card')).filter((c) => c.classList?.contains?.('divide-y')), pSec = qs(dlg, '#ag-cs-settings-sec');
        let panel = null;
        for (const p of qa(dlg, 'div.p-6')) {
          if (p.hidden) continue;
          if (qs(p, '#ag-cs-settings-sec') || qs(p, '.agy-card') || qs(p, 'h2') || qs(p, 'div.space-y-2')) { panel = p; if (qs(p, '#ag-cs-settings-sec') || qs(p, '.agy-card')) break; }
        }
        if (!panel && cards.length) panel = cl(cards[0], 'div.p-6') || cards[0].parentElement;
        if (!panel && pSec) panel = cl(pSec, 'div.p-6') || pSec.parentElement;
        if (!panel) { const hs = qa(dlg, 'h2'); for (let j = hs.length - 1; j >= 0; j--) if (!hs[j].hidden && !cl(hs[j], 'nav, aside, #ag-cs-settings-sec')) { panel = hs[j].parentElement; break; } }
        let navCol = null, navBtns = [], rBranch = panel;
        const tryNav = (c) => {
          if (!c || c === dlg || c === panel || (panel && isDescOf(c, panel)) || tagU(c) === 'BUTTON') return false;
          if (c.classList?.contains?.('p-6') && qs(c, 'div.space-y-2')) return false;
          const bs = navBtnsOf(c);
          if (bs.length < 2) return false;
          if (!/^(?:NAV|ASIDE)$/.test(tagU(c)) && bs.length < 3 && !bs.some((b) => S_NAV_KW.test(b.textContent || ''))) return false;
          navCol = c; navBtns = bs; return true;
        };
        for (let cur = panel; cur && cur !== dlg && !navCol; cur = cur.parentElement) {
          const ks = cur.parentElement?.children || [];
          for (let k = 0; k < ks.length && ks[k] !== cur; k++) if (tryNav(ks[k])) { rBranch = cur; break; }
        }
        if (!navCol) for (const c of qa(dlg, 'nav, aside')) if (tryNav(c)) break;
        const hs = Array.from(qa(rBranch || panel || dlg, 'h2')).filter((h) => !h.hidden && !cl(h, '#ag-cs-settings-sec') && (!navCol || !isDescOf(navCol, h)));
        const hTxt = normLbl(hs[0]?.textContent);
        const isSet = Boolean((panel && navCol) || pSec || cards.length || (panel && hs.some((h) => S_NAV_KW.test(h.textContent || '')) && qs(panel, 'div.space-y-2')));
        if (!isSet) { if (ha(dlg, A_DLG)) ra(dlg, A_DLG); clr(dlg, A_NAV, null); clr(dlg, A_ACT, null); continue; }
        put(dlg, A_DLG, '1'); if (navCol) put(navCol, A_NAV, '1'); clr(dlg, A_NAV, navCol);

        let act = null;
        if (navBtns.length) {
          const ah = navBtns.filter((b) => {
            const ac = ga(b, 'aria-current'), ds = ga(b, 'data-state'), da = ga(b, 'data-active');
            return (ac && ac !== 'false') || ds === 'active' || ds === 'selected' || (da != null && da !== 'false' && da !== '0') || ['aria-selected', 'aria-pressed', 'data-selected'].some((k) => ga(b, k) === 'true');
          });
          if (ah.length) act = (ah.length > 1 && hTxt && ah.find((b) => normLbl(b.textContent) === hTxt)) || ah[0];
          if (!act && hTxt) act = navBtns.find((b) => normLbl(b.textContent) === hTxt) || null;
          if (!act) {
            const ch = navBtns.filter((b) => hasSCls(b, S_ACT_BG));
            if (ch.length) act = ch.length === 1 ? ch[0] : ch.find((b) => hasSCls(b, S_ACT_BG2)) || ch[0];
          }
          if (!act && hTxt.length >= 2) {
            act = navBtns.find((b) => { const bt = normLbl(b.textContent); return bt.length >= 2 && (hTxt.includes(bt) || bt.includes(hTxt)); }) || null;
          }
        }
        if (act) put(act, A_ACT, '1');
        clr(dlg, A_ACT, act);
      }
    });
  }

  function createHostEnhancerController(options = {}) {
    const doc = options.doc || (typeof document !== 'undefined' ? document : null);
    const win = options.win || (typeof window !== 'undefined' ? window : null);
    const optFn = (k, d) => (typeof options[k] === 'function' ? options[k] : d);
    const getLang = optFn('getLang', () => {
      const raw = doc?.documentElement?.getAttribute?.('data-ag-cs-lang');
      return normEnhLang((raw && raw !== 'auto' ? raw : '') || win?.navigator?.language || 'en');
    });
    const getConfig = optFn('getConfig', () => ({}));
    const extIsDestroyed = optFn('isDestroyed', () => false);
    const extIsConvRunning = optFn('isConvRunning', null);
    const mut = optFn('runGuardedMut', (fn) => fn());
    const setA = optFn('setAttrIfChanged', (el, name, val) => {
      if (el && ga(el, name) !== val) sa(el, name, val);
    });
    const tFn = optFn('t', null);
    const getNow = optFn('now', Date.now);

    const mk = (t, c, x, ...ks) => {
      const e = doc.createElement(t);
      if (c) e.className = c;
      if (x != null) e.textContent = x;
      for (const k of ks) if (k) e.appendChild(k);
      return e;
    };
    const mkBtn = (c, x, ...ks) => { const b = mk('button', c, x, ...ks); b.type = 'button'; sa(b, 'data-no-press-spring', '1'); return b; };
    const markOwn = (el, noI18n = true) => { if (noI18n) sa(el, 'data-ag-no-i18n', ''); sa(el, 'data-ag-owned', '1'); return markNoTr(el); };
    const stopEv = (ev) => { ev?.preventDefault?.(); ev?.stopPropagation?.(); };
    const cAF = (id) => { if (id && win?.cancelAnimationFrame) try { win.cancelAnimationFrame(id); } catch {} return 0; };
    const cTO = (id) => { if (id) clearTimeout(id); return 0; };

    let localDestroyed = false;
    const isDead = () => localDestroyed || extIsDestroyed();

    // ── Internal State & Cleanups ──────────────────────────────────────────
    let cachedAttrKey = '';
    let cachedThemeSample = null;
    let lastSyncedLang = '';
    let iframePushedSig = new WeakMap();
    let iframeSizeCache = new WeakMap();
    const boundIframes = new WeakSet();
    const iframeUnsubscribers = [];
    const boundFloorEls = new WeakSet();
    const floorUnsubs = [];
    let iframeRo = null;

    const pruneUnsubs = (list, all, boundSet) => {
      for (let i = list.length - 1; i >= 0; i--) {
        const rec = list[i];
        if (all || (rec && rec.el && rec.el.isConnected === false)) {
          list.splice(i, 1);
          if (rec?.el && boundSet) boundSet.delete(rec.el);
          try {
            (typeof rec === 'function' ? rec : rec?.unsub)?.();
          } catch {}
        }
      }
    };

    const codeLineCache = new WeakMap();
    const preSyncCache = new WeakMap();
    let cachedConvView = null;
    let lastOutlineStreamSyncAt = 0;

    const boundNavRails = new WeakSet();
    const navRailUnsubscribers = [];
    let activeNavRail = null;
    let outlinePopover = null;
    let outlineSearchInput = null;
    let outlineListEl = null;
    let outlineTitleEl = null;
    let outlineFoldBtn = null;
    let outlineFilterText = '';
    let outlineOpen = false;
    let lastOutlineStructSig = '';
    let lastOutlineActiveIdx = -1;
    let activeOutlineBtn = null;
    const outlineItemBtnByIdx = new Map();
    let lastCascadeId = '';
    let hideOutlineTimer = 0;
    let openOutlineRaf = 0;
    let pendingOpenRail = null;
    let foldFeedbackTimer = 0;
    let deferredThemeTimer = null;
    const sonarTimers = new Set();

    // Dedicated timer/rAF sets for non-Diff animations (strictly decoupled from Channel 6 Inline Diff)
    const nonDiffAnimTimers = new Set();
    const ovSecAnimRafs = new Set();
    let scrollGlideRaf = 0, scrollGlideCleanup = null, lastAmbientSyncAt = 0, ambientThrottleTimer = 0;
    let sidebarMoreExpanded = false, sidebarMoreBtn = null;
    const hostStyleIndex = (win?.__agPrismHostStyleIndex || G.__agPrismHostStyleIndex)?.create?.(doc) || null;
    const middleAutoscroll = (win?.__agPrismMiddleAutoscroll || G.__agPrismMiddleAutoscroll)?.createMiddleAutoscrollController?.({ doc, win, isDestroyed: isDead }) || null;
    const sidebarMotion = (win?.__agPrismSidebarMotion || G.__agPrismSidebarMotion)?.create?.(doc, win, getConfig) || null;

    const clrA = (e, k) => { if (ha(e, k)) ra(e, k); };
    const togA = (e, k, on) => { if (on) setA(e, k, '1'); else clrA(e, k); };
    const clrT = (tid) => { if (tid) { clearTimeout(tid); nonDiffAnimTimers.delete(tid); } return 0; };

    const stats = {
      postMessageCount: 0,
      themeSampleCount: 0,
      foldedCodeBlocks: 0,
      jumpCount: 0,
      foldedStepsLastRun: 0,
      scrollGlideCount: 0,
      healedScrollFloors: 0,
    };

    function getStrings() {
      return resolveLocalePack(getLang());
    }

    const SIDEBAR_MORE_FB = {
      sidebarMoreLabel: { 'zh-CN': '更多', 'zh-TW': '更多', en: 'More', ja: 'その他', ko: '더보기', es: 'Más', fr: 'Plus', de: 'Mehr', tr: 'Daha fazla' },
      sidebarLessLabel: { 'zh-CN': '收起', 'zh-TW': '收起', en: 'Less', ja: '折りたたむ', ko: '접기', es: 'Menos', fr: 'Moins', de: 'Weniger', tr: 'Daha az' },
    };
    function getUiText(key, fallback) {
      if (tFn) {
        const v = tFn(key);
        if (typeof v === 'string' && v && v !== key) return v;
      }
      const nl = normEnhLang(getLang());
      return SIDEBAR_MORE_FB[key]?.[nl] || SIDEBAR_MORE_FB[key]?.en || fallback || key;
    }

    function mkSvgIcon(kind, size = 14) {
      const NS = 'http://www.w3.org/2000/svg';
      if (!doc?.createElementNS) {
        const sp = doc.createElement('span');
        sa(sp, 'aria-hidden', 'true');
        return sp;
      }
      const mkN = (tag, attrs) => {
        const n = doc.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
        return n;
      };
      const svg = mkN('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
      if (kind === 'chevDown') svg.appendChild(mkN('polyline', { points: '6 9 12 15 18 9' }));
      else if (kind === 'moreDots') for (const cx of [6, 12, 18]) svg.appendChild(mkN('circle', { cx, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }));
      return svg;
    }

    function checkConvRunning(scope = null) {
      if (scope?.querySelector) {
        if (scope.querySelector(S_RUN_BTN)) return true;
        if (findAllConvViews().length > 1) return false;
      }
      if (extIsConvRunning) return Boolean(extIsConvRunning());
      return Boolean(doc?.querySelector?.(S_RUN_BTN));
    }

    function isFormalConv(cv) {
      return Boolean(
        cv &&
          cv.isConnected !== false &&
          cv.hidden !== true &&
          cv.style?.display !== 'none' &&
          !cv.closest?.('[data-testid="subagent-tab-conversation"]') &&
          !cv.closest?.('.agy-home') &&
          !cv.querySelector?.('.agy-home')
      );
    }

    function findAllConvViews() {
      if (!doc || typeof doc.querySelectorAll !== 'function') return [];
      const views = doc.querySelectorAll(S_CV), out = [];
      for (let i = 0; i < views.length; i++) {
        if (isFormalConv(views[i])) out.push(views[i]);
      }
      return out;
    }

    function findPrimaryConvView(hintEl = null) {
      for (const c of [hintEl?.matches?.(S_CV) ? hintEl : cl(hintEl, S_CV), cl(doc?.activeElement, S_CV), cachedConvView]) {
        if (isFormalConv(c)) return (cachedConvView = c);
      }
      const formal = findAllConvViews();
      if (formal.length > 0) return (cachedConvView = formal[0]);
      const views = qa(doc, S_CV);
      return (cachedConvView = views[0] || null);
    }

    function findScrollViewport(startEl) {
      if (startEl?.closest) {
        const vp = startEl.closest(S_VP) || qs(startEl.closest(S_CV), S_VP);
        if (vp) return vp;
      }
      return qs(findPrimaryConvView(startEl), S_VP) || qs(doc, S_VP);
    }

    // ── 1. Sidecar (`plugin://*`) 4-Theme PostMessage Bridge ───────────────
    function readRootAttrKey() {
      const html = doc?.documentElement;
      if (!html) return '';
      const cfg = getConfig() || {};
      return [
        ...'style|theme|palette|light-preset|accent|corners|code-font'.split('|').map((s) => ga(html, 'data-ag-cs-' + s) || ''),
        String(ga(html, 'style') || '').slice(0, 180),
        String(doc?.body?.className || ''),
        cfg.palette || '',
        cfg.lightPreset || '',
        cfg.accentTone || '',
      ].join('|');
    }

    function sampleRootTheme(force = false) {
      const html = doc?.documentElement;
      if (!html || !win?.getComputedStyle) return null;
      const nextAttrKey = readRootAttrKey();
      if (!force && cachedThemeSample && cachedAttrKey === nextAttrKey) return cachedThemeSample;
      stats.themeSampleCount += 1;
      const cs = win.getComputedStyle(html), vars = {}, sigParts = [];
      for (const key of SIDECAR_THEME_VARS) {
        const val = String(cs.getPropertyValue(key) || '').trim();
        if (val) { vars[key] = val; sigParts.push(`${key}:${val}`); }
      }
      if (!vars['--accent'] && vars['--primary']) { vars['--accent'] = vars['--primary']; sigParts.push(`--accent:${vars['--accent']}`); }
      const exp = ga(html, 'data-ag-cs-theme'), bCls = String(doc?.body?.className || ''), sch = String(cs.getPropertyValue('color-scheme') || '').toLowerCase();
      const isLight = exp === 'light' || /\b(?:theme-light|light-theme|light)\b/.test(bCls) || (exp !== 'dark' && sch.includes('light') && !sch.includes('dark'));
      const pal = ga(html, 'data-ag-cs-palette') || 'obsidian', lp = ga(html, 'data-ag-cs-light-preset') || 'crystal';
      const themeType = isLight ? 'light' : 'dark';
      const themeLabel = isLight ? (pal === 'host' ? 'prism-host-light' : `prism-${pal === 'warm' || pal === 'claude' ? 'alabaster' : lp}`) : `prism-${pal}`;
      cachedAttrKey = nextAttrKey;
      return (cachedThemeSample = { themeType, themeLabel, vars, sig: `${themeType}|${themeLabel}|${sigParts.join(';')}` });
    }

    function resolveIframeTargetOrigin(iframe) {
      const raw = String(iframe?.getAttribute?.('src') ?? iframe?.src ?? '').trim();
      if (!raw) return null;
      const low = raw.toLowerCase();
      if (low.startsWith('plugin://') || low.startsWith('vscode-webview://')) return '*';
      if (/^https?:\/\//i.test(raw)) {
        const m = /^(https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?)(?:[/?#]|$)/i.exec(raw);
        if (!m) return null;
        if (typeof URL === 'function') {
          try { const u = new URL(raw), h = u.hostname.toLowerCase(); return h === '127.0.0.1' || h === 'localhost' ? u.origin : null; } catch { return null; }
        }
        return m[1].toLowerCase();
      }
      if (raw.startsWith('//') || raw.startsWith('\\') || /^[a-z][a-z0-9+.-]*:/i.test(raw)) return null;
      const lo = win?.location?.origin;
      return lo && /^https?:\/\//i.test(lo) ? lo : '*';
    }

    function pushThemeToIframe(iframe, sample, force = false) {
      if (!iframe || !sample || (!force && iframePushedSig.get(iframe) === sample.sig)) return false;
      const targetOrigin = resolveIframeTargetOrigin(iframe), cw = iframe.contentWindow;
      if (!targetOrigin || typeof cw?.postMessage !== 'function') return false;
      try {
        cw.postMessage({ type: 'theme-change', payload: { theme: sample.themeLabel, themeType: sample.themeType, cssVariables: { ...sample.vars } } }, targetOrigin);
        iframePushedSig.set(iframe, sample.sig);
        stats.postMessageCount += 1;
        return true;
      } catch { return false; }
    }

    function querySidecarIframes() {
      if (!doc || typeof doc.querySelectorAll !== 'function') return [];
      const list = doc.querySelectorAll('iframe[data-testid="sidecar-iframe"], [data-testid="sidecar-iframe-slot"] iframe');
      return list && list.length ? Array.from(list) : [];
    }

    function isIframeHidden(f, rectHint = null) {
      if (!f || f.hidden === true || ga(f, 'aria-hidden') === 'true') return true;
      const cached =
        rectHint && (rectHint.width !== undefined || rectHint.height !== undefined)
          ? rectHint
          : iframeSizeCache.get(f);
      const r = cached || f.getBoundingClientRect?.();
      return Boolean(r && r.width <= 0 && r.height <= 0);
    }

    function pushIfVis(f, force, rectHint = null) {
      if (isDead() || isIframeHidden(f, rectHint)) return;
      const s = sampleRootTheme(false);
      if (s) pushThemeToIframe(f, s, force);
    }

    const getDomBus = () => (win && (win.__agDomBus || win.__agPrismDomBus)) || null;
    const readRoSize = (e) => {
      const bb = Array.isArray(e?.borderBoxSize) ? e.borderBoxSize[0] : e?.borderBoxSize;
      if (bb && Number.isFinite(bb.inlineSize) && Number.isFinite(bb.blockSize)) return { width: bb.inlineSize, height: bb.blockSize };
      const cb = Array.isArray(e?.contentBoxSize) ? e.contentBoxSize[0] : e?.contentBoxSize;
      if (cb && Number.isFinite(cb.inlineSize) && Number.isFinite(cb.blockSize)) return { width: cb.inlineSize, height: cb.blockSize };
      const cr = e?.contentRect;
      return cr && (cr.width !== undefined || cr.height !== undefined) ? { width: cr.width, height: cr.height } : null;
    };
    const onIframeResizeEntry = (f, sz) => {
      if (isDead() || !f) return;
      if (sz) {
        iframeSizeCache.set(f, sz);
        if (sz.width > 0 || sz.height > 0) pushIfVis(f, false, sz);
      } else {
        iframeSizeCache.delete(f);
        pushIfVis(f, false);
      }
    };

    const ensureSharedRo = () => {
      if (!iframeRo && win?.ResizeObserver) {
        iframeRo = new win.ResizeObserver((es) => {
          if (isDead()) return;
          for (const e of es || []) {
            const t = e?.target;
            if (!t) continue;
            if (boundFloorEls.has(t)) {
              if (t.isConnected === false) continue;
              const p2 = t.parentElement?.parentElement, vpQ = p2 && ga(p2, 'data-testid') === 'autoscroll-viewport' ? p2 : null;
              const p3 = vpQ ? null : p2?.parentElement, vpIn = p3 && ga(p3, 'data-testid') === 'autoscroll-viewport' ? p3 : null;
              if (vpIn) { const sz = readRoSize(e); healViewportScrollFloor(vpIn, sz && sz.height > 0 ? sz.height : -1); }
              else if (vpQ) healViewportScrollFloor(vpQ);
            } else onIframeResizeEntry(t, readRoSize(e));
          }
        });
      }
      return iframeRo;
    };

    function syncSidecarThemeBridge(forceSample = false) {
      if (isDead() || !doc || doc.documentElement?.classList?.contains?.('no-transitions')) return;
      const iframes = querySidecarIframes();
      if (!iframes.length) { if (forceSample) sampleRootTheme(true); return; }
      pruneUnsubs(iframeUnsubscribers, false, boundIframes);
      const bus = getDomBus();
      if (!bus?.observeSize) ensureSharedRo();
      const vis = [];
      for (const frame of iframes) {
        if (!boundIframes.has(frame) && frame.addEventListener) {
          boundIframes.add(frame);
          const onLoad = () => { iframePushedSig.delete(frame); pushIfVis(frame, true); };
          frame.addEventListener('load', onLoad);
          let offSize = null;
          if (bus?.observeSize) { try { offSize = bus.observeSize(frame, (sz) => onIframeResizeEntry(frame, { width: sz.width, height: sz.height })); } catch {} }
          else { try { iframeRo?.observe?.(frame); } catch {} }
          iframeUnsubscribers.push({
            el: frame,
            unsub: () => { iframeSizeCache.delete(frame); try { frame.removeEventListener('load', onLoad); } catch {} try { if (offSize) offSize(); else iframeRo?.unobserve?.(frame); } catch {} },
          });
        }
        if (!isIframeHidden(frame)) vis.push(frame);
      }
      if (!vis.length) { if (forceSample) sampleRootTheme(true); return; }
      const need = forceSample || !cachedThemeSample || cachedAttrKey !== readRootAttrKey() || vis.some((f) => iframePushedSig.get(f) !== cachedThemeSample.sig);
      const sample = need ? sampleRootTheme(forceSample) : cachedThemeSample;
      if (sample) for (const f of vis) pushThemeToIframe(f, sample, false);
    }

    function refreshOutlineLocaleTexts() {
      const ui = getStrings();
      mut(() => {
        if (outlineSearchInput) outlineSearchInput.placeholder = ui.searchPlaceholder;
        if (outlineFoldBtn && !foldFeedbackTimer) outlineFoldBtn.textContent = ui.foldSteps;
        qa(doc, S_TRIG).forEach((b) => setA(b, 'aria-label', ui.outlineBtn || 'Outline'));
      });
      if (outlineOpen) renderOutlinePopover();
      else if (outlinePopover && outlineListEl) renderOutlineListOnly();
    }

    function flushThemeChangeNow(force) {
      if (isDead()) return;
      lastSyncedLang = String(getLang() || '');
      if (force) iframePushedSig = new WeakMap();
      syncSidecarThemeBridge(Boolean(force));
      refreshCodeFoldLabels();
      refreshOutlineLocaleTexts();
      syncSidebarOverflowTools();
      try { win?.__agPrismInlineDiff?.sync?.(getConfig(), { t: tFn, getLang, runGuardedMut: mut, setAttrIfChanged: setA }); } catch {}
    }

    function onThemeChange(force = true) {
      if (isDead()) return;
      deferredThemeTimer = cTO(deferredThemeTimer);
      if (doc?.documentElement?.classList?.contains?.('no-transitions')) {
        deferredThemeTimer = setTimeout(() => {
          deferredThemeTimer = 0;
          if (!isDead()) (win?.requestIdleCallback ? win.requestIdleCallback(() => flushThemeChangeNow(force), { timeout: 240 }) : flushThemeChangeNow(force));
        }, 380);
        return;
      }
      flushThemeChangeNow(force);
    }

    // ── 2. Code Block Sticky Header & Manual Fold (>= 48 Lines) ────────────
    function resolveCodeCardParts(pre) {
      if (!isElementLike(pre)) return null;
      const card = pre.firstElementChild;
      if (!isElementLike(card) || tagU(card) !== 'DIV') return null;
      const kids = card.children;
      if (!kids || kids.length < 2) return null;
      const header = kids[0], body = kids[1];
      if (!isElementLike(header) || !isElementLike(body)) return null;
      const hc = String(header.className || '');
      if (!hc.includes('border-b') && !hc.includes('justify-between') && !header.querySelector?.('button')) return null;
      return { card, header, body };
    }

    function countCodeLines(bodyEl) {
      if (!bodyEl) return 0;
      const ln = bodyEl.querySelectorAll?.('.code-line');
      if (ln?.length > 0) return ln.length;
      const rawText = String(bodyEl.textContent || ''), len = rawText.length, cached = codeLineCache.get(bodyEl);
      if (cached && cached.textLen === len) return cached.lineCount;
      let count = 0;
      const end = len > 0 && rawText.charCodeAt(len - 1) === 10 ? len - 1 : len;
      if (end > 0) {
        count = 1;
        for (let pos = 0; (pos = rawText.indexOf('\n', pos)) !== -1 && pos < end; pos += 1) count += 1;
      }
      codeLineCache.set(bodyEl, { textLen: len, lineCount: count });
      return count;
    }

    function formatFoldBtnLabel(folded, lineCount) {
      const ui = getStrings();
      return folded ? ui.expandCode(lineCount) : ui.foldCode(lineCount);
    }

    function toggleCodeCardFold(card, btn) {
      if (!card || !btn) return;
      const lineCount = parseInt(ga(btn, 'data-lines') || '0', 10) || MIN_CODE_FOLD_LINES;
      const isCurrentlyFolded = ga(card, 'data-ag-cs-code-folded') === '1';

      if (!isCurrentlyFolded) {
        const vp = findScrollViewport(card);
        const cardRect = typeof card.getBoundingClientRect === 'function' ? card.getBoundingClientRect() : null;
        const vpRect = vp && typeof vp.getBoundingClientRect === 'function' ? vp.getBoundingClientRect() : null;

        mut(() => {
          sa(card, 'data-ag-cs-code-folded', '1');
          sa(btn, 'aria-expanded', 'false');
          btn.textContent = formatFoldBtnLabel(true, lineCount);
        });
        stats.foldedCodeBlocks += 1;

        if (vp && cardRect && vpRect && cardRect.top < vpRect.top) {
          const delta = Math.round(cardRect.top - vpRect.top - 12);
          vp.scrollTop = Math.max(0, (vp.scrollTop || 0) + delta);
        }
      } else {
        mut(() => {
          ra(card, 'data-ag-cs-code-folded');
          sa(btn, 'aria-expanded', 'true');
          btn.textContent = formatFoldBtnLabel(false, lineCount);
        });
      }
    }

const leafLen = (n) => {
if (!n) return 0;
if (n.nodeType === 3) return (n.data ?? n.nodeValue ?? '').length;
const cns = n.childNodes;
if (cns && cns.length === 1 && cns[0]?.nodeType === 3) return (cns[0].data ?? cns[0].nodeValue ?? '').length;
if (cns && cns.length > 1) return cns.length;
return String(n.textContent || '').length;
};
function getPreBodyStamp(body) {
if (!body) return '';
const ch = body.children, cLen = ch ? ch.length : 0;
if (cLen > 1) { const f = ch[0], fSub = f?.children; return `c:${cLen}:${fSub?.length > 0 ? `n${fSub.length}` : leafLen(f)}:${leafLen(ch[cLen - 1])}`; }
const target = cLen === 1 ? ch[0] : body, sub = target.children;
return sub && sub.length > 1 ? `s:${sub.length}:${leafLen(sub[sub.length - 1])}` : `t:${leafLen(target)}`;
}
function hasFollowingSiblingInResp(pre, resp) {
if (!pre || !resp) return false;
for (let cur = pre; cur && cur !== resp; cur = cur.parentElement) if (cur.nextElementSibling) return true;
return false;
}
const collectScoped = (scopes, sel, upSel = null) => {
  const out = [], seen = new Set();
  const add = (el) => { if (el && !seen.has(el) && (!upSel || cl(el, upSel))) { seen.add(el); out.push(el); } };
  for (const sc of scopes) {
    if (!sc || sc.isConnected === false) continue;
    if (isM(sc, sel)) { add(sc); continue; }
    const up = upSel ? null : cl(sc, sel);
    if (up) { add(up); continue; }
    if (typeof sc.querySelectorAll === 'function') for (const el of qa(sc, sel)) add(el);
  }
  return out;
};
const S_PRE_HOST = '[data-testid="planner-response-text"], [data-testid="agent-response"], [data-testid="artifact-view"]';
function collectScopedPres(scanScopes) {
  if (!scanScopes?.length) return qa(doc, '[data-testid="planner-response-text"] pre, [data-testid="agent-response"] pre, [data-testid="artifact-view"] pre');
  const out = [], seen = new Set();
  const addPre = (p) => { if (p && !seen.has(p) && cl(p, S_PRE_HOST)) { seen.add(p); out.push(p); } };
  for (const sc of scanScopes) {
    if (!sc || sc.isConnected === false) continue;
    if (tagU(sc) === 'PRE') { addPre(sc); continue; }
    const upPre = cl(sc, 'pre');
    if (upPre) { addPre(upPre); continue; }
    if (typeof sc.querySelectorAll === 'function') for (const p of qa(sc, 'pre')) addPre(p);
  }
  return out;
}
function syncCodeBlocks(scanScopes = null, activeConv = null) {
if (isDead() || !doc?.querySelectorAll) return;
const pres = collectScopedPres(scanScopes);
if (!pres.length) return;
const convScopes = activeConv && activeConv.isConnected !== false ? [activeConv] : (() => { const vs = findAllConvViews(); return vs.length > 0 ? vs : [findPrimaryConvView()].filter(Boolean); })();
const streamingPres = new Set(), lastRespByConv = new Map();
let defaultLastResp = null, anyConvRunning = false;
for (let v = 0; v < convScopes.length; v++) {
const cv = convScopes[v], responses = qa(cv, '[data-testid="planner-response-text"], [data-testid="agent-response"]'), lr = responses.length > 0 ? responses[responses.length - 1] : null;
if (lr) {
lastRespByConv.set(cv, lr);
if (!defaultLastResp) defaultLastResp = lr;
if (checkConvRunning(cv)) {
anyConvRunning = true;
const rPres = qa(lr, 'pre'), tailPre = rPres.length > 0 ? rPres[rPres.length - 1] : null;
if (tailPre && !hasFollowingSiblingInResp(tailPre, lr)) streamingPres.add(tailPre);
}
}
}
const curLang = lastSyncedLang || String(getLang() || ''), isHot = anyConvRunning || Boolean(getDomBus()?.isBusy?.());
const AF = 'data-ag-cs-code-folded', AS = 'data-ag-cs-code-sticky', AR = 'data-ag-cs-rich-pre';
mut(() => {
for (let i = 0; i < pres.length; i++) {
const pre = pres[i];
if (streamingPres.has(pre)) { if (ga(pre, AR) !== '1' && tagU(pre.firstElementChild) === 'DIV') setA(pre, AR, '1'); continue; }
const prevRec = preSyncCache.get(pre);
const recValid = prevRec && prevRec.lang === curLang && ga(prevRec.header, AS) === '1' && (prevRec.lineCount < MIN_CODE_FOLD_LINES || (prevRec.btn && prevRec.btn.isConnected !== false && prevRec.btn.parentElement));
if (recValid && prevRec.sealed) continue;
const prevBody = prevRec?.body, curCn = prevBody?.childNodes?.length || 0;
if (recValid && prevBody && prevRec.cn === curCn && isHot && prevRec.stamp === getPreBodyStamp(prevBody)) continue;
let hasDirectDiv = false;
for (const c of pre.children || []) { if (tagU(c) === 'DIV') { hasDirectDiv = true; break; } }
if (hasDirectDiv) setA(pre, AR, '1'); else if (ha(pre, AR)) ra(pre, AR);
const ownCv = cl(pre, S_CV), lastResp = (ownCv && lastRespByConv.get(ownCv)) || defaultLastResp;
const canSeal = Boolean(lastResp && !cl(pre, '[data-testid="artifact-view"]') && (!lastResp.contains?.(pre) || hasFollowingSiblingInResp(pre, lastResp)));
if (recValid && prevBody && prevRec.cn === curCn && prevRec.stamp === getPreBodyStamp(prevBody)) { if (canSeal) prevRec.sealed = true; continue; }
const parts = resolveCodeCardParts(pre);
if (!parts) continue;
const { card, header, body } = parts;
setA(header, AS, '1');
const lineCount = countCodeLines(body);
let btn = prevRec?.btn?.parentElement ? prevRec.btn : qs(header, '.ag-cs-code-fold-btn');
if (lineCount < MIN_CODE_FOLD_LINES) {
btn?.remove(); if (ha(card, AF)) ra(card, AF);
preSyncCache.set(pre, { header, body, btn: null, lineCount, lang: curLang, cn: body.childNodes?.length || 0, stamp: getPreBodyStamp(body), sealed: canSeal });
continue;
}
const folded = ga(card, AF) === '1', lbl = formatFoldBtnLabel(folded, lineCount);
if (btn) {
setA(btn, 'data-lines', String(lineCount));
setA(btn, 'aria-expanded', folded ? 'false' : 'true');
if (btn.textContent !== lbl) btn.textContent = lbl;
        } else {
          btn = markOwn(mkBtn('ag-cs-code-fold-btn', lbl));
          sa(btn, 'data-lines', lineCount); sa(btn, 'aria-expanded', folded ? 'false' : 'true');
          btn.addEventListener('click', (ev) => { stopEv(ev); toggleCodeCardFold(card, btn); });
          const lc = header.lastElementChild;
          if (lc && lc !== header.firstElementChild && tagU(lc) === 'DIV') lc.insertBefore(btn, lc.firstChild); else header.appendChild(btn);
        }
preSyncCache.set(pre, { header, body, btn, lineCount, lang: curLang, cn: body.childNodes?.length || 0, stamp: getPreBodyStamp(body), sealed: canSeal });
}
});
}
function refreshCodeFoldLabels() {
const btns = qa(doc, '.ag-cs-code-fold-btn');
if (!btns.length) return;
mut(() => { for (const b of btns) { const n = parseInt(ga(b, 'data-lines') || '0', 10) || MIN_CODE_FOLD_LINES; b.textContent = formatFoldBtnLabel(ga(b, 'aria-expanded') === 'false', n); } });
}
function pulseSonarOnElement(target) {
if (!target) return;
mut(() => sa(target, 'data-ag-cs-sonar', '1'));
const tid = setTimeout(() => { sonarTimers.delete(tid); if (!isDead() && target.isConnected !== false) mut(() => ra(target, 'data-ag-cs-sonar')); }, SONAR_DURATION_MS);
sonarTimers.add(tid);
}
function scrollElementToTopInViewport(target) {
if (!target) return;
const vp = findScrollViewport(target), tr = target.getBoundingClientRect?.(), vr = vp?.getBoundingClientRect?.();
if (vp && tr && vr && vr.height > 0) {
const top = Math.max(0, Math.round((vp.scrollTop || 0) + (tr.top - vr.top) - 16));
if (typeof vp.scrollTo === 'function') vp.scrollTo({ top, behavior: 'smooth' }); else vp.scrollTop = top;
return;
}
target.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
}
function getMountedUserTurns(convView) {
const root = convView || findPrimaryConvView();
if (!root?.querySelectorAll) return [];
const steps = Array.from(qa(root, '[data-testid="user-input-step"]'));
return steps.length ? steps : Array.from(qa(root, '[data-testid="user-message-bubble"]'));
}
function pickJumpTarget(conv, turns, delta) {
const vr = findScrollViewport(conv)?.getBoundingClientRect?.(), ay = vr && vr.height > 0 ? vr.top + 36 : 80;
let idx = -1;
if (delta < 0) {
for (let i = turns.length - 1; i >= 0; i--) { const r = turns[i].getBoundingClientRect?.(); if (r && r.top < ay - 8) { idx = i; break; } }
if (idx < 0) idx = 0;
} else {
for (let i = 0; i < turns.length; i++) { const r = turns[i].getBoundingClientRect?.(); if (r && r.top > ay + 8) { idx = i; break; } }
if (idx < 0) idx = turns.length - 1;
}
return turns[idx] || null;
}
function jumpUserTurn(delta, targetEl = null) {
if (isDead() || !delta) return false;
const conv = findPrimaryConvView(targetEl), turns = getMountedUserTurns(conv);
if (!turns.length) return false;
const bus = getDomBus();
if (bus?.measure && bus?.mutate) {
let target = null;
bus.measure('wb:jump-r', () => { if (!isDead()) target = pickJumpTarget(conv, turns, delta); });
bus.mutate('wb:jump-w', () => { if (isDead() || !target) return; scrollElementToTopInViewport(target); pulseSonarOnElement(target); stats.jumpCount++; });
return true;
}
const target = pickJumpTarget(conv, turns, delta);
if (!target) return false;
scrollElementToTopInViewport(target); pulseSonarOnElement(target); stats.jumpCount++;
return true;
}

    let foldRafId = 0;
    const cancelFoldRaf = () => { foldRafId = cAF(foldRafId); };

    function foldHistoricalSteps(convOverride = null) {
      if (isDead() || !doc) return 0;
      cancelFoldRaf();
      const conv = convOverride || cl(activeNavRail, S_CV) || findPrimaryConvView();
      if (!conv?.querySelectorAll) return 0;
      const uSteps = getMountedUserTurns(conv), lastU = uSteps[uSteps.length - 1] || null;
      const aResps = Array.from(qa(conv, '[data-testid="agent-response"]')), lastA = aResps[aResps.length - 1] || null;
      const multi = aResps.length >= 2 || uSteps.length >= 2;
      const cols = Array.from(qa(conv, '[data-testid="worked-for-collapsible"][aria-expanded="true"], [data-testid="thinking-collapsible-trigger"][aria-expanded="true"]'));
      const tgts = [];
      for (let i = 0; i < cols.length; i++) {
        const b = cols[i];
        if (multi ? (lastA?.contains?.(b) || (lastU?.compareDocumentPosition?.(b) & 4)) : i === cols.length - 1) continue;
        if (ga(b, 'aria-expanded') === 'true' && typeof b.click === 'function') tgts.push(b);
      }
      const clickPair = (s) => {
        for (let k = s; k < Math.min(tgts.length, s + 2); k++) {
          const b = tgts[k];
          if (b && b.isConnected !== false && ga(b, 'aria-expanded') === 'true') try { b.click(); } catch {}
        }
      };
      const total = tgts.length;
      stats.foldedStepsLastRun = total;
      if (total <= 4 || typeof requestAnimationFrame !== 'function') {
        for (let i = 0; i < total; i += 2) clickPair(i);
        return total;
      }
      clickPair(0);
      let cur = 2;
      const step = () => { foldRafId = 0; if (isDead()) return; clickPair(cur); cur += 2; if (cur < tgts.length) foldRafId = requestAnimationFrame(step); };
      foldRafId = requestAnimationFrame(step);
      return total;
    }

    function extractPromptSnippet(stepEl) {
      if (!stepEl) return '';
      const contentEl = qs(stepEl, '[data-testid="user-message-content"]') || qs(stepEl, '[data-testid="user-message-bubble"]') || stepEl;
      const raw = String(contentEl.textContent || '').replace(/\s+/g, ' ').trim();
      return raw.length > 68 ? `${raw.slice(0, 66)}…` : raw || '(Prompt)';
    }

    function parseTurnDotMeta(dot) {
      const aria = String(ga(dot, 'aria-label') || ''), m = aria.match(/(\d+)\s*(?:of|\/)\s*(\d+)/i);
      if (m) return { turn: parseInt(m[1], 10) || 0, total: parseInt(m[2], 10) || 0 };
      const tail = aria.match(/(?:of|\/)\s*(\d+)/i), lead = aria.match(/(\d+)/);
      return { turn: lead ? parseInt(lead[1], 10) || 0 : 0, total: tail ? parseInt(tail[1], 10) || 0 : 0 };
    }

    function isTurnDotActive(dot) {
      if (!dot) return false;
      return ['aria-current', 'data-active', 'data-selected'].some((k) => ga(dot, k) === 'true') || ga(dot, 'data-state') === 'active' || Boolean(qs(dot, '[data-active="true"], .bg-primary, .bg-foreground'));
    }

    function isHostGroupCardVisible() {
      for (const c of qa(doc, '[data-testid="conversation-navigator-group-card"]')) {
        if (!c || c.hidden || c.isConnected === false) continue;
        const d = c.style?.getPropertyValue ? c.style.getPropertyValue('display') : c.style?.display;
        if (d !== 'none') return true;
      }
      return false;
    }

    let lastOutModAt = 0, lastOutModRail = null, lastOutModCid = '', lastOutModCnt = -1, lastOutModRes = null;
    function collectOutlineModel(navRail) {
      const conv = cl(navRail, S_CV) || findPrimaryConvView(), steps = getMountedUserTurns(conv), now = getNow();
      const hit = !!(lastOutModRes && lastOutModRail === navRail && lastOutModCid === lastCascadeId && lastOutModCnt === steps.length && now - lastOutModAt < 100);
      const chapters = hit ? lastOutModRes.chapters : (navRail ? Array.from(qa(navRail, S_NG)).map((btn) => ({ btn, label: String(ga(btn, 'aria-label') || ga(btn, 'data-group-key') || '').trim() })) : []);
      const dots = hit ? lastOutModRes._d : (navRail ? Array.from(qa(navRail, S_NT)) : []), pd = hit ? lastOutModRes._p : dots.map(parseTurnDotMeta);
      let total = hit ? lastOutModRes.totalTurns : 0, actTurn = 0;
      for (let i = 0; i < dots.length; i++) {
        if (!hit && pd[i].total > total) total = pd[i].total;
        if (!actTurn && pd[i].turn > 0 && isTurnDotActive(dots[i])) actTurn = pd[i].turn;
      }
      if (!total) total = steps.length;
      const exact = hit ? lastOutModRes._e : (steps.length > 0 && pd.length === steps.length && pd.every((d) => d.turn > 0));
      let actIdx = steps.length - 1;
      if (exact && actTurn > 0) { const di = pd.findIndex((d) => d.turn === actTurn); if (di >= 0) actIdx = di; }
      else if (steps.length > 0) {
        const vr = findScrollViewport(conv)?.getBoundingClientRect?.(), midY = vr && vr.height > 0 ? vr.top + vr.height * 0.35 : 240, bus = getDomBus();
        for (let i = 0; i < steps.length; i++) {
          if (bus?.isSkipped?.(steps[i])) continue;
          const r = steps[i].getBoundingClientRect?.();
          if (r) { if (r.top <= midY) actIdx = i; else break; }
        }
      }
      if (hit) { for (let i = 0; i < lastOutModRes.items.length; i++) lastOutModRes.items[i].active = i === actIdx; return lastOutModRes; }
      let start = Math.max(1, total - steps.length + 1);
      if (!exact && actTurn > 0 && actIdx >= 0 && steps.length > 0) start = Math.max(1, Math.min(start, actTurn - actIdx));
      const items = steps.map((el, i) => ({ el, turnNum: exact ? pd[i].turn : start + i, text: extractPromptSnippet(el), active: i === actIdx }));
      lastOutModRail = navRail; lastOutModCid = lastCascadeId; lastOutModCnt = steps.length; lastOutModAt = now;
      return (lastOutModRes = { totalTurns: Math.max(total, items.length), chapters, items, _d: dots, _p: pd, _e: exact });
    }

    function cancelOpenOutlineRaf() { openOutlineRaf = cAF(openOutlineRaf); pendingOpenRail = null; }
    function scheduleOpenNavOutline(rail) {
      if (isDead() || !doc) return;
      cancelHideOutlineTimer();
      if (typeof win?.requestAnimationFrame !== 'function') { openNavOutline(rail); return; }
      pendingOpenRail = rail;
      if (!openOutlineRaf) openOutlineRaf = win.requestAnimationFrame(() => { const r = pendingOpenRail; openOutlineRaf = 0; pendingOpenRail = null; if (!isDead()) openNavOutline(r); });
    }
    const cancelHideOutlineTimer = () => { hideOutlineTimer = cTO(hideOutlineTimer); };
    function scheduleHideOutline() { cancelOpenOutlineRaf(); cancelHideOutlineTimer(); hideOutlineTimer = setTimeout(() => { hideOutlineTimer = 0; closeNavOutline(); }, OUTLINE_HIDE_DELAY_MS); }

    function ensureOutlinePopover(hostParent) {
      if (outlinePopover && outlinePopover.parentElement === hostParent) return outlinePopover;
      if (outlinePopover) outlinePopover.remove();
      if (!doc || !hostParent) return null;
      const ui = getStrings(), title = mk('span', 'ag-cs-nav-outline-title'), foldBtn = mkBtn('ag-cs-nav-fold-steps-btn', ui.foldSteps);
      foldBtn.addEventListener('click', (ev) => {
        stopEv(ev);
        foldBtn.textContent = getStrings().foldedFeedback(foldHistoricalSteps());
        foldFeedbackTimer = cTO(foldFeedbackTimer);
        foldFeedbackTimer = setTimeout(() => { foldFeedbackTimer = 0; if (!isDead() && outlineFoldBtn) outlineFoldBtn.textContent = getStrings().foldSteps; }, 1200);
      });
      const search = mk('input', 'ag-cs-nav-outline-search');
      search.type = 'search'; search.placeholder = ui.searchPlaceholder;
      search.addEventListener('input', () => { outlineFilterText = String(search.value || '').trim().toLowerCase(); renderOutlineListOnly(); });
      search.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') { ev.stopPropagation(); closeNavOutline(); }
        else if (ev.key === 'Enter') qs(outlineListEl, 'button.ag-cs-nav-outline-item, button.ag-cs-nav-outline-chapter')?.click?.();
      });
      const list = mk('div', 'ag-cs-nav-outline-list');
      const pop = markOwn(mk('div', 'ag-cs-nav-outline-popover', null, mk('div', 'ag-cs-nav-outline-head', null, title, foldBtn), mk('div', 'ag-cs-nav-outline-search-wrap', null, search), list));
      sa(pop, 'role', 'region'); pop.hidden = true;
      pop.addEventListener('pointerenter', cancelHideOutlineTimer);
      pop.addEventListener('pointerleave', () => { if (doc.activeElement !== search) scheduleHideOutline(); });
      hostParent.appendChild(pop);
      outlinePopover = pop; outlineTitleEl = title; outlineFoldBtn = foldBtn; outlineSearchInput = search; outlineListEl = list;
      lastOutlineStructSig = ''; lastOutlineActiveIdx = -1; activeOutlineBtn = null; outlineItemBtnByIdx.clear();
      return pop;
    }
    function readCurrentCascadeId(convOverride = null) {
      const cv = convOverride || cl(activeNavRail, S_CV) || findPrimaryConvView();
      return String(ga(cv, 'data-cascade-id') || ga(cl(cv, '[data-cascade-id]'), 'data-cascade-id') || ga(qs(cv, '[data-cascade-id]'), 'data-cascade-id') || ga(qs(doc, '[data-cascade-id]'), 'data-cascade-id') || '').trim();
    }
    function syncCascadeChange(closeIfOpen = true) {
      const nextCid = readCurrentCascadeId();
      if (nextCid === lastCascadeId) return false;
      const hadPrev = Boolean(lastCascadeId); lastCascadeId = nextCid;
      if (!hadPrev && !nextCid) return false;
      lastOutlineStructSig = ''; lastOutlineActiveIdx = -1; activeOutlineBtn = null; outlineItemBtnByIdx.clear(); outlineFilterText = ''; lastOutModRes = null;
      if (outlineSearchInput?.value) outlineSearchInput.value = '';
      if (closeIfOpen && outlineOpen) closeNavOutline();
      return true;
    }
    function renderOutlineListOnly(forceRebuild = false, preModel = null) {
      if (!outlineListEl || !doc) return;
      const cascadeChanged = syncCascadeChange(false), ui = getStrings(), model = preModel || collectOutlineModel(activeNavRail), q = outlineFilterText;
      const sp = [lastCascadeId, lastSyncedLang, model.totalTurns, q, model.chapters.length, model.items.length];
      for (let i = 0; i < model.chapters.length; i++) sp.push(model.chapters[i].label);
      let activeIdx = -1;
      for (let i = 0; i < model.items.length; i++) { const it = model.items[i]; if (it.active) activeIdx = i; sp.push(`${it.turnNum}:${it.text}`); }
      const nextStructSig = sp.join('\x1f');
      if (!forceRebuild && !cascadeChanged && nextStructSig === lastOutlineStructSig && outlineListEl.firstChild) {
        for (let i = 0; i < model.items.length; i++) { const btn = outlineItemBtnByIdx.get(i); if (btn) btn.__agTurnEl = model.items[i].el; }
        if (activeIdx !== lastOutlineActiveIdx) {
          const nextBtn = activeIdx >= 0 ? outlineItemBtnByIdx.get(activeIdx) || null : null;
          mut(() => { if (activeOutlineBtn && activeOutlineBtn !== nextBtn) ra(activeOutlineBtn, 'data-active'); if (nextBtn) setA(nextBtn, 'data-active', '1'); });
          activeOutlineBtn = nextBtn; lastOutlineActiveIdx = activeIdx;
        }
        return;
      }
      lastOutlineStructSig = nextStructSig; lastOutlineActiveIdx = activeIdx; activeOutlineBtn = null; outlineItemBtnByIdx.clear();
      mut(() => {
        if (outlineTitleEl) outlineTitleEl.textContent = ui.outlineTitle(model.totalTurns);
        while (outlineListEl.firstChild) outlineListEl.removeChild(outlineListEl.firstChild);
        let renderedCount = 0;
        for (let i = 0; i < model.chapters.length; i++) {
          const ch = model.chapters[i];
          if (q && !ch.label.toLowerCase().includes(q)) continue;
          const row = mkBtn('ag-cs-nav-outline-chapter', null, mk('span', 'ag-cs-nav-outline-badge', ui.chapterBadge), mk('span', 'ag-cs-nav-outline-text', ch.label));
          row.addEventListener('click', (ev) => { stopEv(ev); try { ch.btn.click?.(); } catch {} });
          outlineListEl.appendChild(row); renderedCount++;
        }
        for (let i = 0; i < model.items.length; i++) {
          const it = model.items[i], numStr = `#${it.turnNum}`;
          if (q && !it.text.toLowerCase().includes(q) && !numStr.includes(q)) continue;
          const row = mkBtn('ag-cs-nav-outline-item', null, mk('span', 'ag-cs-nav-outline-num', numStr), mk('span', 'ag-cs-nav-outline-text', it.text));
          sa(row, 'data-turn-num', it.turnNum); row.__agTurnEl = it.el;
          if (it.active) { sa(row, 'data-active', '1'); activeOutlineBtn = row; }
          outlineItemBtnByIdx.set(i, row);
          row.addEventListener('click', (ev) => {
            stopEv(ev);
            const targetEl = row.__agTurnEl || it.el;
            scrollElementToTopInViewport(targetEl); pulseSonarOnElement(targetEl); stats.jumpCount++;
          });
          outlineListEl.appendChild(row); renderedCount++;
        }
        if (!renderedCount) outlineListEl.appendChild(mk('div', 'ag-cs-nav-outline-empty', ui.emptyMatch));
      });
    }
    function renderOutlinePopover() {
      const navRail = activeNavRail || qs(doc, '[data-testid="conversation-navigator"]');
      if (!navRail) return null;
      activeNavRail = navRail;
      const hp = cl(navRail, S_CV) || navRail.parentElement || doc?.body;
      if (!hp) return null;
      const preModel = collectOutlineModel(navRail);
      let pop = null;
      mut(() => {
        pop = ensureOutlinePopover(hp);
        if (!pop) return;
        const ui = getStrings();
        if (outlineSearchInput) outlineSearchInput.placeholder = ui.searchPlaceholder;
        if (outlineFoldBtn && !foldFeedbackTimer) outlineFoldBtn.textContent = ui.foldSteps;
      });
      if (!pop) return null;
      renderOutlineListOnly(false, preModel);
      return pop;
    }
    function openNavOutline(railOverride = null) {
      cancelOpenOutlineRaf();
      if (isDead() || !doc || isHostGroupCardVisible()) return false;
      cancelHideOutlineTimer();
      const navRail = railOverride || qs(doc, '[data-testid="conversation-navigator"]');
      if (!navRail) return false;
      activeNavRail = navRail;
      const pop = renderOutlinePopover();
      if (!pop) return false;
      outlineOpen = true;
      mut(() => { pop.hidden = false; sa(pop, 'data-open', '1'); });
      return true;
    }
    function closeNavOutline() {
      cancelOpenOutlineRaf(); cancelHideOutlineTimer(); outlineOpen = false;
      if (!outlinePopover) return;
      mut(() => { ra(outlinePopover, 'data-open'); outlinePopover.hidden = true; });
    }
    const hasBaseAttr = (el) => Boolean(el && (ha(el, 'data-base-ui-tooltip-trigger') || ha(el, 'data-trigger-disabled') || ha(el, 'data-turn-index')));
    function syncNavRails() {
      if (isDead() || !doc?.querySelectorAll) return;
      pruneUnsubs(navRailUnsubscribers, false, boundNavRails);
      const rails = qa(doc, '[data-testid="conversation-navigator"]'), PO = { passive: true };
      for (let i = 0; i < rails.length; i++) {
        const rail = rails[i];
        if (boundNavRails.has(rail) || typeof rail.addEventListener !== 'function') continue;
        boundNavRails.add(rail);
        let trigBtn = qs(rail, S_TRIG) || null;
        if (!trigBtn && doc.createElement && rail.appendChild) {
          trigBtn = markOwn(mkBtn('ag-cs-nav-outline-trigger', '☰'), false);
          sa(trigBtn, 'aria-label', getStrings().outlineBtn || 'Outline');
          trigBtn.addEventListener('pointerenter', () => scheduleOpenNavOutline(rail), PO);
          trigBtn.addEventListener('click', (ev) => { ev?.stopPropagation?.(); outlineOpen ? closeNavOutline() : openNavOutline(rail); });
          mut(() => rail.appendChild(trigBtn));
        }
        let lHT = null, lHAt = 0, lHTy = '', bEl = null, bAt = -1, bCnt = -1, bHit = false;
        const hKind = new WeakMap();
        const kindOf = (t) => {
          if (!t || typeof t !== 'object') return 0;
          let k = hKind.get(t);
          if (k === undefined) { k = cl(t, S_TRIG) ? 1 : cl(t, S_NG) ? 2 : cl(t, S_NT) ? 3 : 0; hKind.set(t, k); }
          return k;
        };
        const hasBaseUi = (now, tgt, k) => {
          if (k === 3 && hasBaseAttr(tgt)) { bEl = tgt; bAt = now; bCnt = rail.children?.length ?? -1; return (bHit = true); }
          const cnt = rail.children?.length ?? -1;
          if (bAt >= 0 && cnt === bCnt && now - bAt < 250) {
            if (!bHit) return false;
            if (bEl && bEl.isConnected !== false && hasBaseAttr(bEl)) return true;
          }
          bAt = now; bCnt = cnt;
          bEl = qs(rail, `${S_NT}[data-base-ui-tooltip-trigger],${S_NT}[data-trigger-disabled],${S_NT}[data-turn-index]`);
          return (bHit = Boolean(bEl));
        };
        const onPointerHover = (ev) => {
          const tgt = ev?.target || null, evT = ev?.type || '', now = getNow();
          if (tgt && tgt === lHT && ((evT === 'pointerover' && lHTy === 'pointerenter' && now - lHAt < 60) || (evT === lHTy && now - lHAt < 24))) return;
          const k = kindOf(tgt), onTrig = k === 1, onGrp = k === 2;
          lHT = tgt; lHAt = now; lHTy = evT;
          if (!onTrig && (onGrp || hasBaseUi(now, tgt, k))) {
            if (outlineOpen && doc.activeElement !== outlineSearchInput) { if (onGrp || k === 3) closeNavOutline(); else scheduleHideOutline(); }
            return;
          }
          if (outlineOpen && activeNavRail === rail && outlinePopover && outlinePopover.isConnected !== false) { cancelHideOutlineTimer(); return; }
          if (!isHostGroupCardVisible()) scheduleOpenNavOutline(rail);
        };
        const onLeave = () => { lHT = null; lHTy = ''; scheduleHideOutline(); };
        rail.addEventListener('pointerenter', onPointerHover, PO);
        rail.addEventListener('pointerover', onPointerHover, PO);
        rail.addEventListener('pointerleave', onLeave, PO);
        navRailUnsubscribers.push({
          el: rail,
          unsub: () => { try { rail.removeEventListener('pointerenter', onPointerHover, PO); rail.removeEventListener('pointerover', onPointerHover, PO); rail.removeEventListener('pointerleave', onLeave, PO); trigBtn?.remove?.(); } catch {} },
        });
      }
      if (outlineOpen && outlinePopover && outlinePopover.isConnected !== false) {
        if (isHostGroupCardVisible() && doc.activeElement !== outlineSearchInput) closeNavOutline();
        else { const now = getNow(); if (!checkConvRunning() || now - lastOutlineStreamSyncAt >= 200) { lastOutlineStreamSyncAt = now; renderOutlineListOnly(); } }
      }
    }

let cachedFiberKey = '';
function readReactFiber(el) {
if (!el || typeof el !== 'object') return null;
if (cachedFiberKey && el[cachedFiberKey]) return el[cachedFiberKey];
const ks = Object.keys(el);
for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) { cachedFiberKey = k; return el[k]; } }
return null;
}
function isPermOptionSelected(optEl) {
if (!optEl) return false;
if (ga(optEl, 'aria-checked') === 'true' || ga(optEl, 'aria-selected') === 'true' || ga(optEl, 'data-selected') === 'true') return true;
try { for (let d = 0, f = readReactFiber(optEl); d < 8 && f; d++, f = f.return) if (f.memoizedProps && typeof f.memoizedProps.selected === 'boolean') return f.memoizedProps.selected; } catch {}
return false;
}
function syncPermissionsMenuState() {
  if (isDead() || !doc?.querySelectorAll) return;
  const menus = qa(doc, '[data-testid="permissions-menu"]');
  if (!menus.length) return;
  mut(() => {
    for (const menu of menus) {
      for (const o of qa(menu, '[data-testid^="permissions-preset-option-"]')) togA(o, 'data-ag-perm-selected', isPermOptionSelected(o));
      const prev = qs(menu, '[data-testid="permissions-sandbox-hint"]')?.previousElementSibling;
      if (prev && (ga(prev, 'role') === 'separator' || !ha(prev, 'data-testid'))) setA(prev, 'data-ag-perm-sandbox-sep', '1');
    }
  });
}
function hasActiveFiberSubagents(secEl) {
  if (!secEl) return false;
  try {
    const btn = qs(secEl, 'button') || secEl;
    for (let d = 0, f = readReactFiber(btn); d < 9 && f; d++, f = f.return)
      for (let s = 0, st = f.memoizedState; s < 8 && st; s++, st = st.next) { const v = st.memoizedState; if (v && typeof v === 'object' && Array.isArray(v.activeRootIds) && v.activeRootIds.length > 0) return true; }
  } catch {}
  return false;
}
const activeOvRun = new Set();
const isOvVis = (el) => !!(el && el.isConnected !== false && !el.hidden && ga(el, 'aria-hidden') !== 'true' && ga(el, 'data-state') !== 'closed' && !ha(el, 'data-ending-style') && el.style?.display !== 'none' && el.style?.visibility !== 'hidden' && !/(?:^|\s)(?:hidden|invisible|opacity-0|pointer-events-none)(?:\s|$)/.test(el.className || ''));
const AMB_SEL = '[data-testid="subagent-node"],[data-testid="running-row"],[data-testid="background-task-row"],[data-testid="step-plan"],[data-testid="overview-panel"],[data-ag-cs-overview-shell="1"]';
function syncSubagentRunningAmbient(force = false, scanScopes = null) {
  if (isDead() || !doc?.querySelectorAll) return;
  const now = getNow(), wMs = getDomBus()?.isStreaming?.() ? 250 : 120;
  if (!force && now - lastAmbientSyncAt < wMs) {
    if (!ambientThrottleTimer) {
      ambientThrottleTimer = setTimeout(() => { nonDiffAnimTimers.delete(ambientThrottleTimer); ambientThrottleTimer = 0; syncSubagentRunningAmbient(true); }, Math.max(16, wMs - (now - lastAmbientSyncAt)));
      nonDiffAnimTimers.add(ambientThrottleTimer);
    }
    return;
  }
  ambientThrottleTimer = clrT(ambientThrottleTimer);
  lastAmbientSyncAt = now;
  const SP = '[data-testid="status-loading-spinner"], [data-testid="status-task-running"]', scoped = !force && scanScopes?.length > 0;
  const matched = scoped ? collectScoped(scanScopes, AMB_SEL) : qa(doc, AMB_SEL);
  if (!matched.length && !activeOvRun.size) return;
  const rows = [], sps = [], ovPanels = [], ovShells = [];
  for (const el of matched) {
    const tid = ga(el, 'data-testid');
    if (tid === 'subagent-node' || tid === 'running-row' || tid === 'background-task-row') rows.push(el);
    else if (tid === 'step-plan') sps.push(el);
    else if (tid === 'overview-panel') ovPanels.push(el);
    if (ga(el, 'data-ag-cs-overview-shell') === '1') ovShells.push(el);
  }
  let anyInRun = null;
  const getAnyInRun = () => {
    if (anyInRun !== null) return anyInRun;
    anyInRun = false;
    for (const rp of qa(doc, '[data-testid="running-items-panel"].grid-rows-\\[1fr\\]')) if (qs(rp, SP)) { anyInRun = true; break; }
    return anyInRun;
  };
  mut(() => {
    for (const r of rows) togA(r, 'data-ag-sub-running', qs(r, SP));
    for (const sp of sps) togA(sp, 'data-ag-sp-running', qs(sp, '[data-testid="step-plan-item"][data-status="in_progress"] [data-testid="status-loading-spinner"]'));
    const liveOv = new Set();
    for (const ovPanel of ovPanels) {
      const ovShell = cl(ovPanel, '[data-ag-cs-overview-shell="1"]') || ovPanel.parentElement || null;
      const vis = isOvVis(ovPanel) && (!ovShell || isOvVis(ovShell));
      const ovCv = vis ? cl(ovPanel, S_CV) : null;
      const localRun = vis && (ovCv ? Boolean(qs(qs(ovCv, '[data-testid="running-items-panel"].grid-rows-\\[1fr\\]'), SP)) : getAnyInRun());
      let ovRun = vis && (localRun || Boolean(qs(ovPanel, SP)));
      for (const sec of qa(ovPanel, '.p-1')) {
        const hb = qs(sec, 'button');
        if (!hb) continue;
        const secRun = vis && (Boolean(qs(sec, SP)) || hasActiveFiberSubagents(sec));
        togA(hb, 'data-ag-sub-sec-running', secRun);
        if (secRun) ovRun = true;
      }
      if (ovShell) {
        togA(ovShell, 'data-ag-overview-running', ovRun);
        if (ovRun) { liveOv.add(ovShell); activeOvRun.add(ovShell); } else activeOvRun.delete(ovShell);
      }
    }
    for (const sh of ovShells) if (!liveOv.has(sh)) { clrA(sh, 'data-ag-overview-running'); activeOvRun.delete(sh); }
    for (const sh of [...activeOvRun]) {
      if (!liveOv.has(sh) && (!scoped || !isOvVis(sh) || !isOvVis(qs(sh, '[data-testid="overview-panel"]')))) {
        clrA(sh, 'data-ag-overview-running'); activeOvRun.delete(sh);
      }
    }
  });
}
function cancelScrollGlide() {
if (scrollGlideRaf && win?.cancelAnimationFrame) { try { win.cancelAnimationFrame(scrollGlideRaf); } catch {} }
scrollGlideRaf = 0;
if (typeof scrollGlideCleanup === 'function') { try { scrollGlideCleanup(); } catch {} scrollGlideCleanup = null; }
}
const isReducedMotionNow = () => {
if ((getConfig() || {}).motionLevel === 'off' || ga(doc?.documentElement, 'data-ag-cs-motion') === 'off') return true;
if (typeof win?.__agPrismReducedMotion === 'function') return Boolean(win.__agPrismReducedMotion(doc, win));
if (ga(doc?.documentElement, 'data-ag-cs-ignore-rm') === '1') return false;
return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
};
function findLocalScrollViewport(btnEl) {
for (let cur = btnEl?.parentElement; cur && cur !== doc.body && cur !== doc.documentElement; cur = cur.parentElement) {
if (isM(cur, S_PANE_STOP)) break;
if (isM(cur, S_VP) || ga(cur, 'data-testid') === 'autoscroll-viewport') return cur;
for (const cand of qa(cur, S_VP)) {
let crossed = false;
for (let p = cand.parentElement; p && p !== cur; p = p.parentElement) { if (isM(p, S_PANE_STOP) || (!isM(cur, S_SUB_SC) && isM(p, S_SUB_SC))) { crossed = true; break; } }
if (!crossed) return cand;
}
if (ha(cur, 'data-autoscroll-overlay-host') || isM(cur, S_PANE_SCOPE)) break;
}
return null;
}
function runFastScrollToBottom(btnEl) {
if (isDead() || !doc || !win) return false;
const cfg = getConfig() || {};
if (cfg.scrollBottomMotion === 'instant' || isReducedMotionNow()) return false;
const vp = findLocalScrollViewport(btnEl);
if (!vp) return false;
if (qs(vp, '[data-testid="detached-window-spacer"]')) { cancelScrollGlide(); return false; }
const maxS = Math.max(0, (vp.scrollHeight || 0) - (vp.clientHeight || 0)), start = vp.scrollTop || 0, dist = maxS - start;
if (dist <= 24 || !win.requestAnimationFrame) { vp.scrollTop = maxS; return true; }
cancelScrollGlide();
const dur = Math.max(340, Math.min(540, Math.round(250 + Math.sqrt(dist) * 6.5)));
const nowFn = typeof win.performance?.now === 'function' ? () => win.performance.now() : getNow;
const t0 = nowFn();
sa(btnEl, 'data-ag-scrolling', '1');
const stop = () => cancelScrollGlide();
for (const ev of ['wheel', 'pointerdown', 'touchstart']) vp.addEventListener?.(ev, stop, { passive: true, once: true });
win.addEventListener?.('keydown', stop, { passive: true, once: true });
scrollGlideCleanup = () => {
ra(btnEl, 'data-ag-scrolling');
for (const ev of ['wheel', 'pointerdown', 'touchstart']) vp.removeEventListener?.(ev, stop);
win.removeEventListener?.('keydown', stop);
};
stats.scrollGlideCount++;
const step = () => {
if (isDead()) return cancelScrollGlide();
const t = Math.min(1, (nowFn() - t0) / dur),
tgt = Math.max(0, (vp.scrollHeight || 0) - (vp.clientHeight || 0));
vp.scrollTop = t < 1 ? start + (tgt - start) * (1 - Math.pow(1 - t, 3.6)) : tgt;
if (t < 1) scrollGlideRaf = win.requestAnimationFrame(step);
else cancelScrollGlide();
};
      scrollGlideRaf = win.requestAnimationFrame(step);
      return true;
    }
/* @host-compat host-selectors.cjs#autoscrollViewport (heal runaway AutoScroll min-height void) */
function staleQ(vp, h = -1) {
if (isDead() || !vp || vp.isConnected === false || scrollGlideRaf) return null;
const q = vp.firstElementChild?.firstElementChild, n = q?.firstElementChild, r = q?.style?.minHeight;
if (!n || n.isConnected === false || !r || !r.endsWith('px')) return null;
const m = parseFloat(r), v = vp.clientHeight || 0, ih = h > 0 ? h : (n.offsetHeight || 0);
if (!(isFinite(m) && m > 0 && v > 0 && ih > 0 && m - ih >= Math.min(120, Math.round(v * 0.25)))) return null;
const st = vp.scrollTop || 0, sh = vp.scrollHeight || 0;
if (sh - v - st > 120 && ih < st + v) return null;
return q;
}
function healViewportScrollFloor(vp, h = -1) {
const q = staleQ(vp, h);
if (!q) return false;
mut(() => { q.style.minHeight = ''; });
stats.healedScrollFloors++;
return true;
}
function syncAutoScrollFloorGuard() {
if (isDead() || !doc) return;
pruneUnsubs(floorUnsubs, false, boundFloorEls);
const vps = qa(doc, S_VP);
if (!vps.length) return;
const bus = getDomBus(), clr = [];
const watch = (el, vp, isIn) => {
if (boundFloorEls.has(el)) return;
boundFloorEls.add(el);
let off = null;
if (bus?.observeSize) try { off = bus.observeSize(el, (sz) => healViewportScrollFloor(vp, isIn && sz?.height > 0 ? sz.height : -1)); } catch {}
else try { ensureSharedRo()?.observe?.(el); } catch {}
floorUnsubs.push({ el, unsub: () => { try { off ? off() : iframeRo?.unobserve?.(el); } catch {} } });
};
for (const vp of vps) {
const q = vp.firstElementChild?.firstElementChild, n = q?.firstElementChild;
if (!q || !n || n.isConnected === false) continue;
if (staleQ(vp)) clr.push(q);
watch(n, vp, 1); watch(q, vp, 0);
}
if (clr.length) { mut(() => { for (const q of clr) q.style.minHeight = ''; }); stats.healedScrollFloors += clr.length; }
}
    function syncSidebarOverflowTools() {
if (isDead() || !doc) return;
const nav = qs(doc, '[data-testid="sidebar-navigation-items"]');
if (!nav) return;
const items = Array.from(nav.children || []).filter((ch) => isElementLike(ch) && !ch.classList?.contains('ag-cs-sb-more-wrap'));
const cfg = getConfig() || {}, on = cfg.sidebarRestyle !== false && cfg.sidebarNavFold === 'on', ov = on ? items.slice(1) : [];
const AH = 'data-ag-sb-more-hidden', AI = 'data-ag-sb-more-item';
if (!on || !ov.length) {
const old = qs(nav, '.ag-cs-sb-more-wrap');
if (old || items.some((x) => ha(x, AH) || ha(x, AI))) mut(() => { for (const x of items) { if (ha(x, AH)) ra(x, AH); if (ha(x, AI)) ra(x, AI); } old?.remove(); });
sidebarMoreBtn = null; if (!on) sidebarMoreExpanded = false; return;
}
mut(() => {
for (let i = 0; i < items.length; i++) {
const x = items[i];
if (i === 0) { if (ha(x, AH)) ra(x, AH); if (ha(x, AI)) ra(x, AI); }
else if (sidebarMoreExpanded) { if (ha(x, AH)) ra(x, AH); setA(x, AI, '1'); }
else { setA(x, AH, '1'); if (ha(x, AI)) ra(x, AI); }
}
      let wrap = qs(nav, '.ag-cs-sb-more-wrap');
      if (!wrap) {
        const btn = mk('button', 'ag-cs-sb-more-btn', null, mk('span', 'ag-cs-sb-more-lead', null, mkSvgIcon('moreDots', 14), mk('span', 'ag-cs-sb-more-lbl')), mk('span', 'ag-cs-sb-more-chev', null, mkSvgIcon('chevDown', 13)));
        btn.type = 'button'; sa(btn, 'data-testid', 'ag-sidebar-more-toggle');
        btn.addEventListener('click', (e) => { stopEv(e); sidebarMoreExpanded = !sidebarMoreExpanded; syncSidebarOverflowTools(); });
        wrap = markOwn(mk('div', 'ag-cs-sb-more-wrap', null, btn)); nav.appendChild(wrap);
        sidebarMoreBtn = btn;
      } else sidebarMoreBtn = qs(wrap, '.ag-cs-sb-more-btn');
if (sidebarMoreBtn) {
setA(sidebarMoreBtn, 'aria-expanded', sidebarMoreExpanded ? 'true' : 'false');
const lbl = qs(sidebarMoreBtn, '.ag-cs-sb-more-lbl');
if (lbl) { const txt = sidebarMoreExpanded ? getUiText('sidebarLessLabel', 'Less') : `${getUiText('sidebarMoreLabel', 'More')} (${ov.length})`; if (lbl.textContent !== txt) lbl.textContent = txt; }
}
});
}
function shouldAnimateNonDiff() {
if (!win?.requestAnimationFrame || !doc?.getElementById) return false;
if (!doc.getElementById('ag-prism-css') && !doc.getElementById('prism-style')) return false;
return !isReducedMotionNow();
}
const Q_EXP = '[data-testid="queued-messages-expand-button"]', A_QA = 'data-ag-queued-act';
function findQueuedMessageRow(btn, card) {
let cur = btn?.parentElement;
for (let d = 0; d < 6 && cur && cur !== card; d++, cur = cur.parentElement) {
if (qs(cur, Q_EXP)) return null;
const tid = ga(cur, 'data-testid') || '';
if (tagU(cur) === 'LI' || (tid.includes('queued-message') && tid !== 'queued-messages-card')) return cur;
if (Array.from(cur.children || []).some((k) => isElementLike(k) && k !== btn && !k.contains?.(btn) && tagU(k) !== 'BUTTON')) {
return cur;
}
}
const fb = btn?.parentElement;
return fb && fb !== card && !qs(fb, Q_EXP) ? fb : null;
}
function triggerQueuedRowActionFeedback(btn, card) {
if (isDead() || !btn || !card || ga(btn, 'data-testid') === 'queued-messages-expand-button') return false;
const meta = `${ga(btn, 'data-testid') || ''} ${ga(btn, 'aria-label') || ''} ${ga(btn, 'title') || ''}`;
if (!/send|delete|remove|trash|发送|發送|删除|刪除|送信|削除|전송|삭제/i.test(meta) && /\bedit\b|编辑|編輯|編集|수정/i.test(meta)) return false;
if (isReducedMotionNow()) return false;
const row = findQueuedMessageRow(btn, card);
if (!row) return false;
clrT(row._agQueuedActTimer);
mut(() => setA(row, A_QA, '1'));
const tid = setTimeout(() => {
nonDiffAnimTimers.delete(tid);
row._agQueuedActTimer = 0;
if (!isDead() && row.isConnected !== false && ha(row, A_QA)) mut(() => ra(row, A_QA));
}, 220);
row._agQueuedActTimer = tid;
nonDiffAnimTimers.add(tid);
return true;
}
function clearOvSecTimers(secEl) {
  if (!secEl) return;
  for (const k of ['_agOvCloseTimer', '_agOvOpenTimer']) secEl[k] = clrT(secEl[k]);
  if (secEl._agOvOpenRaf) {
    ovSecAnimRafs.delete(secEl._agOvOpenRaf);
    secEl._agOvOpenRaf = cAF(secEl._agOvOpenRaf);
  }
}
function setOvSecSiblingsAnim(secEl, btn, mode) {
let applied = false;
mut(() => {
for (const ch of secEl?.children || []) {
if (!ch || ch === btn) continue;
if (mode) {
sa(ch, 'data-ag-ov-sec-anim', mode);
applied = true;
} else if (ha(ch, 'data-ag-ov-sec-anim')) {
ra(ch, 'data-ag-ov-sec-anim');
}
}
});
return applied;
}
function scheduleOvSecOpenCleanup(secEl, btn) {
clrT(secEl._agOvOpenTimer);
const tid = setTimeout(() => {
nonDiffAnimTimers.delete(tid);
secEl._agOvOpenTimer = 0;
if (isDead() || secEl.isConnected === false || ga(secEl, A_OVC) === '1') return;
mut(() => {
for (const ch of secEl.children || []) {
if (ch && ch !== btn && ga(ch, 'data-ag-ov-sec-anim') === 'open') ra(ch, 'data-ag-ov-sec-anim');
}
});
}, 165);
secEl._agOvOpenTimer = tid;
nonDiffAnimTimers.add(tid);
}
function handleOverviewSectionClick(ev) {
const btn = cl(ev.target, 'button');
if (!btn || ga(btn, 'data-testid') === 'overview-panel-customize-trigger' || ga(btn, 'aria-haspopup') === 'menu') return false;
const secEl = btn.parentElement;
if (!secEl?.classList?.contains?.('p-1') || secEl.firstElementChild !== btn || !cl(secEl, '[data-testid="overview-panel"]')) return false;
if (secEl._agOvBypassClick) {
secEl._agOvBypassClick = false;
return true;
}
if (!shouldAnimateNonDiff()) {
if (ga(secEl, A_OVC) === '1') {
clearOvSecTimers(secEl);
mut(() => ra(secEl, A_OVC));
setOvSecSiblingsAnim(secEl, btn, null);
}
return false;
}
if ((secEl.children?.length || 0) > 1) {
ev.preventDefault?.();
ev.stopImmediatePropagation?.();
clearOvSecTimers(secEl);
if (ga(secEl, A_OVC) === '1') {
mut(() => ra(secEl, A_OVC));
if (setOvSecSiblingsAnim(secEl, btn, 'open')) scheduleOvSecOpenCleanup(secEl, btn);
return true;
}
mut(() => sa(secEl, A_OVC, '1'));
setOvSecSiblingsAnim(secEl, btn, 'closing');
const closeTid = setTimeout(() => {
nonDiffAnimTimers.delete(closeTid);
secEl._agOvCloseTimer = 0;
if (isDead() || secEl.isConnected === false) return;
mut(() => {
if (ha(secEl, A_OVC)) ra(secEl, A_OVC);
});
setOvSecSiblingsAnim(secEl, btn, null); secEl._agOvBypassClick = true;
try { if (btn.isConnected !== false) btn.click?.(); } finally { secEl._agOvBypassClick = false; }
}, 130);
secEl._agOvCloseTimer = closeTid; nonDiffAnimTimers.add(closeTid); return true;
}
clearOvSecTimers(secEl);
const tryOpen = (allowRaf) => {
if (isDead() || secEl.isConnected === false || ga(secEl, A_OVC) === '1') return;
if ((secEl.children?.length || 0) > 1) { if (setOvSecSiblingsAnim(secEl, btn, 'open')) scheduleOvSecOpenCleanup(secEl, btn); return; }
if (allowRaf && typeof win?.requestAnimationFrame === 'function') {
const rid = win.requestAnimationFrame(() => { ovSecAnimRafs.delete(rid); if (secEl._agOvOpenRaf === rid) secEl._agOvOpenRaf = 0; tryOpen(false); });
secEl._agOvOpenRaf = rid; ovSecAnimRafs.add(rid);
}
};
Promise.resolve().then(() => tryOpen(true)).catch(() => {}); return true;
}
function schedNonDiffTimer(fn, ms) {
const tid = setTimeout(() => { nonDiffAnimTimers.delete(tid); if (!isDead()) fn(); }, ms);
nonDiffAnimTimers.add(tid); return tid;
}
function onDocClickCapture(ev) {
try {
const t = ev?.target;
if (isDead() || !t?.closest) return;
const clickedCv = cl(t, S_CV);
if (isFormalConv(clickedCv)) cachedConvView = clickedCv;
const pt = cl(t, '[data-testid="permissions-selector-trigger"]');
if (pt) {
const dd = ga(pt, 'data-disabled');
if (pt.disabled || ha(pt, 'disabled') || ga(pt, 'aria-disabled') === 'true' || (dd != null && dd !== 'false')) return;
win?.requestAnimationFrame?.(() => { if (!isDead()) syncPermissionsMenuState(); });
schedNonDiffTimer(syncPermissionsMenuState, 20); schedNonDiffTimer(syncPermissionsMenuState, 90); return;
}
const sb = cl(t, '.agy-scroll-bottom');
if (sb) { if (runFastScrollToBottom(sb)) stopEv(ev); return; }
if (handleOverviewSectionClick(ev)) return;
const qb = cl(t, 'button'), qc = cl(qb, '[data-testid="queued-messages-card"]');
if (qb && qc) return triggerQueuedRowActionFeedback(qb, qc);
const dh = cl(t, '[data-ag-cs-settings-dlg="1"] button, [role="dialog"] button, [role="dialog"] [role="tab"]');
if (dh && !cl(dh, '#ag-cs-settings-sec')) {
win?.requestAnimationFrame?.(() => { if (!isDead()) syncSettingsDialogChrome(doc, mut, setA); });
schedNonDiffTimer(() => syncSettingsDialogChrome(doc, mut, setA), 36);
}
} catch {}
}
function onWinKeyDown(ev) {
try {
if (isDead() || !ev) return;
if (ev.key === 'Escape') { if (win?.__agPrismInlineDiff?.closeMenuIfOpen?.()) return; if (outlineOpen) return closeNavOutline(); }
if (ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && !isEditableElement(ev.target)) {
if (jumpUserTurn(ev.key === 'ArrowUp' ? -1 : 1, ev.target)) ev.preventDefault?.();
}
} catch {}
}
if (win?.addEventListener) {
win.addEventListener('click', onDocClickCapture, true);
win.addEventListener('keydown', onWinKeyDown);
}
// ── Public Lifecycle API ───────────────────────────────────────────────
function sync(flags = null) {
if (isDead()) return;
try { hostStyleIndex?.sync?.(); } catch {}
const hasFlags = !!(flags && typeof flags === 'object');
const isFull = !hasFlags || !!flags.f || (!flags.g && !flags.o && !flags.s && !flags.c && !flags.t && !flags.l && !flags.b && !flags.r);
const curLang = String(getLang() || ''), langChanged = !!(lastSyncedLang && curLang !== lastSyncedLang);
lastSyncedLang = curLang;
const rawRoots = hasFlags && Array.isArray(flags.dirtyAddedRoots) ? flags.dirtyAddedRoots.filter((n) => n && n.isConnected !== false) : [];
const activeConv = hasFlags && flags.activeConv && flags.activeConv.isConnected !== false ? flags.activeConv : null;
const scanScopes = isFull || langChanged ? null : rawRoots.length ? rawRoots : activeConv ? [activeConv] : null;
if (isFull || flags.c || flags.l || flags.r || flags.s) syncCascadeChange(true);
if (isFull || flags.t || flags.r || flags.l) syncSidecarThemeBridge(false);
if (isFull || flags.c || flags.l || flags.b || flags.r || flags.t || langChanged) {
  syncCodeBlocks(scanScopes, activeConv); syncNavRails(); syncAutoScrollFloorGuard();
}
if (isFull || flags.o || flags.c || flags.l || flags.b || flags.r || flags.t || langChanged) syncSubagentRunningAmbient(!!(isFull || flags.o), flags?.o ? null : scanScopes);
if (isFull || flags.s || flags.r || flags.t || langChanged) syncSidebarOverflowTools();
if (isFull || flags.o || flags.c || flags.b || flags.r) syncPermissionsMenuState();
if (isFull || flags.g || flags.o || flags.r) syncSettingsDialogChrome(doc, mut, setA);
if (isFull || flags.c || flags.l || flags.b || flags.r || flags.t || langChanged) {
  try { win?.__agPrismInlineDiff?.sync?.(getConfig(), { t: tFn, getLang, runGuardedMut: mut, setAttrIfChanged: setA, ...(scanScopes ? { scope: scanScopes } : {}) }); } catch {}
}
if (langChanged) { refreshCodeFoldLabels(); refreshOutlineLocaleTexts(); }
}
function destroy() {
if (localDestroyed) return;
localDestroyed = true;
try { hostStyleIndex?.destroy?.(); } catch {}
try { sidebarMotion?.destroy?.(); } catch {}
try { middleAutoscroll?.destroy?.(); } catch {}
cancelFoldRaf(); cancelOpenOutlineRaf(); cancelHideOutlineTimer(); cancelScrollGlide();
foldFeedbackTimer = cTO(foldFeedbackTimer);
deferredThemeTimer = cTO(deferredThemeTimer);
ambientThrottleTimer = cTO(ambientThrottleTimer);
[sonarTimers, nonDiffAnimTimers].forEach((s) => { s.forEach(clearTimeout); s.clear(); });
if (win?.cancelAnimationFrame) for (const r of ovSecAnimRafs) try { win.cancelAnimationFrame(r); } catch {}
ovSecAnimRafs.clear();
try { win?.__agPrismInlineDiff?.unbindHooks?.(); } catch {}
if (win?.removeEventListener) try { win.removeEventListener('click', onDocClickCapture, true); win.removeEventListener('keydown', onWinKeyDown); } catch {}
pruneUnsubs(iframeUnsubscribers, true, boundIframes);
pruneUnsubs(floorUnsubs, true, boundFloorEls);
iframeSizeCache = new WeakMap();
try { iframeRo?.disconnect?.(); } catch {}
iframeRo = null;
pruneUnsubs(navRailUnsubscribers, true, boundNavRails);
lastOutlineStructSig = ''; lastOutlineActiveIdx = -1; activeOutlineBtn = null;
outlineItemBtnByIdx.clear(); activeOvRun.clear(); lastOutModRes = lastOutModRail = null;
if (doc?.querySelectorAll) {
mut(() => {
qa(doc, '.ag-cs-code-fold-btn,.ag-cs-nav-outline-popover,.ag-cs-nav-outline-trigger,.ag-cs-sb-more-wrap').forEach((n) => n.remove());
for (const k of 'cs-code-folded|cs-code-sticky|perm-selected|perm-sandbox-sep|sub-running|sub-sec-running|overview-running|sp-running|sb-more-hidden|sb-more-item|scrolling|ov-sec-anim|cs-settings-dlg|cs-settings-nav|cs-nav-active'.split('|')) {
const a = 'data-ag-' + k; qa(doc, `[${a}]`).forEach((el) => ra(el, a));
}
qa(doc, `[${A_QA}]`).forEach((el) => { ra(el, A_QA); delete el._agQueuedActTimer; });
qa(doc, `[${A_OVC}]`).forEach((el) => {
ra(el, A_OVC);
for (const k of '_agOvBypassClick,_agOvCloseTimer,_agOvOpenTimer,_agOvOpenRaf'.split(',')) delete el[k];
});
});
}
outlinePopover = outlineSearchInput = outlineListEl = outlineTitleEl = outlineFoldBtn = sidebarMoreBtn = activeNavRail = cachedConvView = cachedThemeSample = null;
sidebarMoreExpanded = outlineOpen = false;
lastCascadeId = cachedAttrKey = '';
}
return {
sync,
onThemeChange,
jumpUserTurn,
foldHistoricalSteps,
openNavOutline,
closeNavOutline,
toggleInlineDiffPreview: (...a) => win?.__agPrismInlineDiff?.toggleInlineDiffPreview?.(...a) ?? false,
runFastScrollToBottom,
syncSidebarOverflowTools,
getDebugState: () => ({
...stats,
inlineDiffToggleCount: win?.__agPrismInlineDiff?.getDebugState?.()?.inlineDiffToggleCount ?? 0,
outlineOpen,
lastCascadeId,
sidebarMoreExpanded,
cachedThemeSig: cachedThemeSample?.sig || null,
}),
      destroy,
    };
  }

  const api = {
    MIN_CODE_FOLD_LINES,
    SIDECAR_THEME_VARS,
    syncSettingsDialogChrome,
    createHostEnhancerController,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  G.__agPrismHostEnhancer = api;

  // === Better Antigravity (jiaxingxing) — Modified 2026-11-30 (GPL-3.0-only) ===
  // Added top-bar Git branch pill & VS Code-style QuickPick switcher.
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try { window.__agGitBranchDestroy?.(); } catch {}
    (() => {
      const PILL_ID = 'ag-git-branch-pill';
      const MODAL_ID = 'ag-git-branch-modal-backdrop';
      const BRANCH_SVG = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4.5" cy="3.5" r="1.75"/><circle cx="11.5" cy="5.5" r="1.75"/><circle cx="4.5" cy="12.5" r="1.75"/><path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-7 1.25-7 3.5"/></svg>';
      const PLUS_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>';
      const DETACH_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="11" r="2"/><circle cx="11" cy="5" r="2"/><path d="M6.5 9.5l3-3"/></svg>';

      let state = { repoRoot: '', branch: '', detached: false, ctxKey: '', busy: false };
      let pollTimer = null;
      let mo = null;
      let modalEl = null;

      function callGit(action, payload) {
        try {
          const b = window.__agPrismRepoBridge;
          const arg = Object.assign({}, payload || {}, { action });
          if (typeof b === 'function') return Promise.resolve(b(arg));
          if (b && typeof b.call === 'function') return Promise.resolve(b.call(arg));
        } catch (err) {
          return Promise.resolve({ ok: false, error: String(err?.message || err) });
        }
        return Promise.resolve({ ok: false, offline: true });
      }

      function findHeaderAnchor() {
        const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
        if (toolbar) return { container: toolbar, before: toolbar.firstChild };
        const toggle = document.querySelector('[data-testid="toggle-aux-sidebar"],[data-testid="toggle-maximize-pane"]');
        if (toggle && toggle.parentElement) return { container: toggle.parentElement, before: toggle };
        return null;
      }

      function readContext() {
        // 1. Primary: document.title -> "<title> - <projectName> - Antigravity"
        const docTitle = String(document.title || '').trim();
        if (docTitle && docTitle !== 'Antigravity') {
          const parts = docTitle.split(' - ').map((s) => s.trim()).filter(Boolean);
          if (parts.length && /^antigravity$/i.test(parts[parts.length - 1])) parts.pop();
          if (parts.length >= 2) {
            return {
              projectName: parts[parts.length - 1],
              title: parts.slice(0, -1).join(' - '),
            };
          }
          if (parts.length === 1) {
            return { projectName: parts[0], title: parts[0] };
          }
        }
        // 2. Fallback: selected conversation row in sidebar
        const selRow = document.querySelector('[data-testid="conversation-row-sidebar"][data-selected="true"]');
        if (selRow) {
          const rowText = (selRow.textContent || '').replace(/\s+/g, ' ').trim();
          const title = rowText.replace(/\s+\d+[smhdw]$/i, '').trim();
          if (title) return { projectName: '', title };
        }
        // 3. Fallback: scan top bar for "Project / Title"
        const toolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
        let cur = toolbar?.parentElement;
        for (let i = 0; i < 3 && cur; i++, cur = cur.parentElement) {
          const txt = (cur.textContent || '').replace(/\s+/g, ' ').trim();
          const m = /^([^/]{1,60})\/(.{1,120})/.exec(txt);
          if (m) return { projectName: m[1].trim(), title: m[2].trim() };
        }
        return { projectName: '', title: '' };
      }

      function ensurePill() {
        const anchor = findHeaderAnchor();
        if (!anchor) return null;
        let pill = document.getElementById(PILL_ID);
        if (!pill) {
          pill = document.createElement('button');
          pill.id = PILL_ID;
          pill.type = 'button';
          pill.className = 'ag-git-branch-pill';
          pill.title = 'Switch Git branch';
          pill.hidden = true;
          pill.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openQuickPick();
          });
        }
        if (pill.parentElement !== anchor.container) {
          anchor.container.insertBefore(pill, anchor.before || null);
        }
        return { pill, ...anchor };
      }

      function createSvgEl(svgMarkup) {
        const docSvg = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
        const node = docSvg.documentElement;
        return node && node.nodeName.toLowerCase() === 'svg' ? document.importNode(node, true) : null;
      }

      function createBranchIconSvg() {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', '14');
        svg.setAttribute('height', '14');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.style.flexShrink = '0';
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', '6'); line.setAttribute('y1', '3');
        line.setAttribute('x2', '6'); line.setAttribute('y2', '15');
        const c1 = document.createElementNS(NS, 'circle');
        c1.setAttribute('cx', '18'); c1.setAttribute('cy', '6'); c1.setAttribute('r', '3');
        const c2 = document.createElementNS(NS, 'circle');
        c2.setAttribute('cx', '6'); c2.setAttribute('cy', '18'); c2.setAttribute('r', '3');
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', 'M18 9a9 9 0 0 1-9 9');
        svg.append(line, c1, c2, path);
        return svg;
      }

      function isZhBranchUi() {
        const sbTxt = (
          document.querySelector('[data-testid="new-conversation-button"]')?.textContent ||
          document.querySelector('[data-testid="settings-button"]')?.textContent || ''
        ).trim();
        if (sbTxt) return /[\u4e00-\u9fff]/.test(sbTxt);
        return String(document.documentElement?.lang || navigator.language || '').toLowerCase().startsWith('zh');
      }

      function renderPill(pill) {
        if (!pill) return;
        if (!state.branch) {
          pill.hidden = true;
          return;
        }
        pill.hidden = false;
        const label = state.detached ? `detached: ${state.branch}` : state.branch;
        pill.textContent = '';
        pill.appendChild(createBranchIconSvg());
        const nameEl = document.createElement('span');
        nameEl.className = 'ag-git-branch-name';
        nameEl.textContent = label;
        const chevEl = document.createElement('span');
        chevEl.className = 'ag-git-branch-chev';
        chevEl.textContent = '\u25BE';
        pill.appendChild(nameEl);
        pill.appendChild(chevEl);
        const tip = isZhBranchUi() ? `切换 Git 分支 (${label})` : `Switch Git Branch (${label})`;
        pill.removeAttribute('title');
        pill.setAttribute('data-ag-tip', tip);
        pill.setAttribute('aria-label', tip);
      }

      function isGitBranchEnabled() {
        return document.documentElement?.getAttribute?.('data-ag-cs-git-branch') !== 'off';
      }

      async function refreshBranch(force) {
        if (!isGitBranchEnabled()) {
          closeQuickPick();
          const p = document.getElementById(PILL_ID);
          if (p) p.hidden = true;
          return;
        }
        const mounted = ensurePill();
        if (!mounted) return;
        const ctx = readContext();
        const key = `${ctx.projectName}::${ctx.title}`;
        if (!force && !ctx.projectName && !ctx.title) return;
        if (state.busy) return;
        state.busy = true;
        try {
          const res = await callGit('git-branch-current', {
            projectName: ctx.projectName,
            title: ctx.title,
            repoRoot: key === state.ctxKey ? state.repoRoot : '',
          });
          if (res && res.ok && res.branch) {
            state.ctxKey = key;
            state.repoRoot = res.repoRoot || '';
            state.branch = res.branch;
            state.detached = Boolean(res.detached);
          } else if (res && res.notGit) {
            state.ctxKey = key;
            state.repoRoot = '';
            state.branch = '';
            state.detached = false;
          }
          renderPill(mounted.pill);
        } finally {
          state.busy = false;
        }
      }

      function closeQuickPick() {
        if (modalEl) {
          modalEl.remove();
          modalEl = null;
        }
        document.removeEventListener('keydown', onGlobalKeydown, true);
      }

      function onGlobalKeydown(e) {
        if (e.key === 'Escape' && modalEl) {
          e.preventDefault();
          e.stopPropagation();
          closeQuickPick();
        }
      }

      async function openQuickPick() {
        closeQuickPick();
        const ctx = readContext();

        const backdrop = document.createElement('div');
        backdrop.id = MODAL_ID;
        backdrop.className = 'ag-git-qp-backdrop';
        backdrop.innerHTML = `
          <div class="ag-git-qp" role="dialog" aria-label="Git Branch Picker">
            <div class="ag-git-qp-head">
              <input class="ag-git-qp-input" type="text" autocomplete="off" spellcheck="false" placeholder="Select a branch or tag to checkout" />
            </div>
            <div class="ag-git-qp-error" hidden></div>
            <div class="ag-git-qp-list">
              <div class="ag-git-qp-empty">Loading branches...</div>
            </div>
          </div>
        `;
        backdrop.addEventListener('mousedown', (e) => {
          if (e.target === backdrop) closeQuickPick();
        });
        document.body.appendChild(backdrop);
        modalEl = backdrop;
        document.addEventListener('keydown', onGlobalKeydown, true);

        const input = backdrop.querySelector('.ag-git-qp-input');
        const listEl = backdrop.querySelector('.ag-git-qp-list');
        const errEl = backdrop.querySelector('.ag-git-qp-error');
        input.focus();

        let branches = [];
        let activeIdx = 0;
        let mode = 'select'; // 'select' | 'create' | 'create-from-pick' | 'create-from-name' | 'detach'
        let baseBranch = '';
        let items = [];

        function showError(msg) {
          if (!msg) {
            errEl.hidden = true;
            errEl.textContent = '';
            return;
          }
          errEl.hidden = false;
          errEl.textContent = msg;
        }

        function setLoading(msg) {
          listEl.innerHTML = '';
          const d = document.createElement('div');
          d.className = 'ag-git-qp-empty';
          d.textContent = msg;
          listEl.appendChild(d);
        }

        async function runActionAndClose(action, payload) {
          showError('');
          input.disabled = true;
          const res = await callGit(action, Object.assign({ repoRoot: state.repoRoot, projectName: ctx.projectName, title: ctx.title }, payload));
          input.disabled = false;
          if (res && res.ok) {
            state.repoRoot = res.repoRoot || state.repoRoot;
            state.branch = res.branch || state.branch;
            state.detached = Boolean(res.detached);
            renderPill(document.getElementById(PILL_ID));
            closeQuickPick();
          } else {
            showError(res?.error || 'Git command failed');
            input.focus();
          }
        }

        function buildItems() {
          const q = input.value.trim().toLowerCase();
          if (mode === 'create' || mode === 'create-from-name' || mode === 'detach') {
            items = [];
            return;
          }
          const filtered = q
            ? branches.filter((b) =>
                b.name.toLowerCase().includes(q) ||
                (b.subject || '').toLowerCase().includes(q) ||
                (b.author || '').toLowerCase().includes(q)
              )
            : branches;

          if (mode === 'create-from-pick') {
            items = filtered.map((b) => ({ kind: 'base', branch: b }));
            return;
          }

          const out = [];
          if (!q) {
            out.push({ kind: 'action', id: 'create', icon: PLUS_SVG, label: 'Create new branch...' });
            out.push({ kind: 'action', id: 'create-from', icon: PLUS_SVG, label: 'Create new branch from...' });
            out.push({ kind: 'action', id: 'detach', icon: DETACH_SVG, label: 'Checkout detached...' });
          } else {
            out.push({ kind: 'action', id: 'create-direct', icon: PLUS_SVG, label: `Create new branch "${input.value.trim()}"...` });
          }
          for (let i = 0; i < filtered.length; i++) {
            out.push({ kind: 'branch', branch: filtered[i], firstBranch: i === 0 });
          }
          items = out;
        }

        function renderList() {
          buildItems();
          listEl.innerHTML = '';

          if (mode === 'create' || mode === 'create-from-name') {
            const hint = document.createElement('div');
            hint.className = 'ag-git-qp-empty';
            hint.textContent = mode === 'create-from-name'
              ? `Type new branch name from "${baseBranch}" and press Enter (Esc to cancel)`
              : 'Type new branch name and press Enter (Esc to cancel)';
            listEl.appendChild(hint);
            return;
          }
          if (mode === 'detach') {
            const hint = document.createElement('div');
            hint.className = 'ag-git-qp-empty';
            hint.textContent = 'Type commit/tag/ref (or leave empty for HEAD) and press Enter';
            listEl.appendChild(hint);
            return;
          }

          if (!items.length) {
            const empty = document.createElement('div');
            empty.className = 'ag-git-qp-empty';
            empty.textContent = 'No matching branches';
            listEl.appendChild(empty);
            return;
          }
          if (activeIdx >= items.length) activeIdx = 0;
          if (activeIdx < 0) activeIdx = items.length - 1;

          items.forEach((it, idx) => {
            if (it.kind === 'branch' && it.firstBranch && mode === 'select') {
              const sep = document.createElement('div');
              sep.className = 'ag-git-qp-sep';
              listEl.appendChild(sep);
            }
            const row = document.createElement('div');
            row.className = 'ag-git-qp-row' + (idx === activeIdx ? ' is-active' : '');
            row.dataset.idx = String(idx);

            if (it.kind === 'action') {
              row.classList.add('is-action');
              row.innerHTML = `<span class="ag-git-qp-ico">${it.icon}</span><span class="ag-git-qp-title"></span>`;
              row.querySelector('.ag-git-qp-title').textContent = it.label;
            } else {
              const b = it.branch;
              const top = document.createElement('div');
              top.className = 'ag-git-qp-btop';

              const left = document.createElement('div');
              left.className = 'ag-git-qp-bleft';
              const nameSpan = document.createElement('span');
              nameSpan.className = 'ag-git-qp-bname' + (b.isCurrent ? ' is-current' : '');
              nameSpan.textContent = (b.isCurrent ? '\u2713 ' : '') + b.name;
              left.appendChild(nameSpan);

              if (b.track) {
                const tr = document.createElement('span');
                tr.className = 'ag-git-qp-bmeta';
                tr.textContent = b.track;
                left.appendChild(tr);
              }
              if (b.relTime) {
                const tm = document.createElement('span');
                tm.className = 'ag-git-qp-bmeta';
                tm.textContent = (b.track ? '\u2022 ' : '') + b.relTime;
                left.appendChild(tm);
              }
              top.appendChild(left);

              if (it.firstBranch && mode === 'select') {
                const tag = document.createElement('span');
                tag.className = 'ag-git-qp-tag';
                tag.textContent = 'branches';
                top.appendChild(tag);
              }

              const sub = document.createElement('div');
              sub.className = 'ag-git-qp-bsub';
              const parts = [];
              if (b.author) parts.push(b.author);
              if (b.shortHash) parts.push(b.shortHash);
              if (b.subject) parts.push(b.subject);
              sub.textContent = parts.join(' \u2022 ');

              row.appendChild(top);
              row.appendChild(sub);
            }

            row.addEventListener('mouseenter', () => {
              activeIdx = idx;
              listEl.querySelectorAll('.ag-git-qp-row.is-active').forEach((n) => n.classList.remove('is-active'));
              row.classList.add('is-active');
            });
            row.addEventListener('click', () => triggerItem(idx));
            listEl.appendChild(row);
          });

          const activeEl = listEl.querySelector('.ag-git-qp-row.is-active');
          if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
        }

        function triggerItem(idx) {
          const it = items[idx];
          if (!it) return;
          if (it.kind === 'action') {
            if (it.id === 'create') {
              mode = 'create';
              input.value = '';
              input.placeholder = 'New branch name (e.g. feat/my-feature)';
              showError('');
              renderList();
              input.focus();
            } else if (it.id === 'create-direct') {
              const name = input.value.trim();
              if (name) runActionAndClose('git-branch-create', { branch: name });
            } else if (it.id === 'create-from') {
              mode = 'create-from-pick';
              activeIdx = 0;
              input.value = '';
              input.placeholder = 'Select base branch to create from...';
              showError('');
              renderList();
              input.focus();
            } else if (it.id === 'detach') {
              mode = 'detach';
              input.value = '';
              input.placeholder = 'Commit hash or ref to checkout detached (default: HEAD)';
              showError('');
              renderList();
              input.focus();
            }
          } else if (it.kind === 'base') {
            baseBranch = it.branch.name;
            mode = 'create-from-name';
            input.value = '';
            input.placeholder = `New branch name from ${baseBranch}`;
            showError('');
            renderList();
            input.focus();
          } else if (it.kind === 'branch') {
            if (it.branch.isCurrent && !state.detached) {
              closeQuickPick();
              return;
            }
            runActionAndClose('git-branch-checkout', { branch: it.branch.name });
          }
        }

        input.addEventListener('input', () => {
          activeIdx = 0;
          showError('');
          renderList();
        });

        input.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (items.length) { activeIdx = (activeIdx + 1) % items.length; renderList(); }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (items.length) { activeIdx = (activeIdx - 1 + items.length) % items.length; renderList(); }
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (mode === 'create') {
              const name = input.value.trim();
              if (name) runActionAndClose('git-branch-create', { branch: name });
            } else if (mode === 'create-from-name') {
              const name = input.value.trim();
              if (name) runActionAndClose('git-branch-create', { branch: name, base: baseBranch });
            } else if (mode === 'detach') {
              runActionAndClose('git-branch-checkout-detached', { ref: input.value.trim() || 'HEAD' });
            } else {
              triggerItem(activeIdx);
            }
          }
        });

        const res = await callGit('git-branch-list', {
          repoRoot: state.repoRoot,
          projectName: ctx.projectName,
          title: ctx.title,
        });
        if (!modalEl) return;
        if (!res || !res.ok) {
          showError(res?.error || 'Failed to list branches');
          setLoading('Unable to load branches');
          return;
        }
        state.repoRoot = res.repoRoot || state.repoRoot;
        branches = Array.isArray(res.branches) ? res.branches : [];
        activeIdx = 0;
        renderList();
      }

      const onFocus = () => refreshBranch(true);
      window.addEventListener('focus', onFocus);
      pollTimer = setInterval(() => refreshBranch(!state.branch), 3000);
      mo = new MutationObserver(() => {
        const anchor = findHeaderAnchor();
        if (!anchor) return;
        if (!document.getElementById(PILL_ID)) {
          refreshBranch(true);
          return;
        }
        const ctx = readContext();
        const key = `${ctx.projectName}::${ctx.title}`;
        if (key && key !== state.ctxKey) refreshBranch(true);
      });
      if (document.body) {
        mo.observe(document.body, { childList: true, subtree: true });
      }
      setTimeout(() => refreshBranch(true), 300);
      setTimeout(() => refreshBranch(true), 1500);

      window.__agGitBranchDestroy = () => {
        closeQuickPick();
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (mo) { mo.disconnect(); mo = null; }
        window.removeEventListener('focus', onFocus);
        document.getElementById(PILL_ID)?.remove();
      };
    })();
  }

  // === Better Antigravity (jiaxingxing) — Sidebar Settings Entry & Standalone Window ===
  // Mounts a native-styled settings entry directly beneath "Customizations" in the top-left sidebar nav
  // and opens a dedicated two-column standalone settings window.
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try { window.__agSidebarSettingsDestroy?.(); } catch {}
    (() => {
      const ENTRY_ID = 'ag-sidebar-settings-entry';
      const MODAL_ID = 'ag-ba-settings-modal';
      const BODY_ID = 'ag-ba-settings-modal-body';
      const MODE_STORE_KEY = 'ag-ba:settingsMode';
      const WIDTH_STORE_KEY = 'ag-ba:settingsDockWidth';
      let navMo = null;
      let syncTimer = null;
      let modalEl = null;

      function readPref(k, fb) {
        try { return window.localStorage.getItem(k) || fb; } catch { return fb; }
      }
      function writePref(k, v) {
        try { window.localStorage.setItem(k, String(v)); } catch {}
      }

      function mkSvg(size, children, viewBox = '0 0 24 24') {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('viewBox', viewBox);
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.flexShrink = '0';
        for (const [tag, attrs] of children) {
          const el = document.createElementNS(ns, tag);
          for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
          svg.appendChild(el);
        }
        return svg;
      }

      const ICONS = {
        sliders: () => mkSvg(16, [
          ['line', { x1: '4', y1: '6', x2: '20', y2: '6' }],
          ['line', { x1: '4', y1: '12', x2: '20', y2: '12' }],
          ['line', { x1: '4', y1: '18', x2: '20', y2: '18' }],
          ['circle', { cx: '9', cy: '6', r: '2.2', fill: 'currentColor' }],
          ['circle', { cx: '15', cy: '12', r: '2.2', fill: 'currentColor' }],
          ['circle', { cx: '11', cy: '18', r: '2.2', fill: 'currentColor' }],
        ]),
        search: () => mkSvg(14, [
          ['circle', { cx: '11', cy: '11', r: '7' }],
          ['path', { d: 'M20 20l-3.5-3.5' }],
        ]),
        close: () => mkSvg(15, [
          ['path', { d: 'M18 6L6 18M6 6l12 12' }],
        ]),
        eye: () => mkSvg(15, [
          ['path', { d: 'M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z' }],
          ['circle', { cx: '12', cy: '12', r: '2.8' }],
        ]),
        layoutCenter: () => mkSvg(15, [
          ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }],
          ['path', { d: 'M9 4v16' }],
        ]),
        layoutDock: () => mkSvg(15, [
          ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }],
          ['path', { d: 'M14 4v16' }],
        ]),
        appearance: () => mkSvg(14, [
          ['circle', { cx: '12', cy: '12', r: '9' }],
          ['path', { d: 'M12 3a9 9 0 0 0 0 18V3z', fill: 'currentColor', stroke: 'none', opacity: '0.28' }],
          ['circle', { cx: '12', cy: '12', r: '3' }],
        ]),
        typography: () => mkSvg(14, [
          ['path', { d: 'M4 7V5h16v2' }],
          ['path', { d: 'M12 5v14' }],
          ['path', { d: 'M8 19h8' }],
        ]),
        interaction: () => mkSvg(14, [
          ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2.5' }],
          ['path', { d: 'M9 4v16' }],
        ]),
        thought: () => mkSvg(14, [
          ['path', { d: 'M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z' }],
        ]),
        modules: () => mkSvg(14, [
          ['rect', { x: '3', y: '3', width: '7.5', height: '7.5', rx: '1.8' }],
          ['rect', { x: '13.5', y: '3', width: '7.5', height: '7.5', rx: '1.8' }],
          ['rect', { x: '3', y: '13.5', width: '7.5', height: '7.5', rx: '1.8' }],
          ['rect', { x: '13.5', y: '13.5', width: '7.5', height: '7.5', rx: '1.8' }],
        ]),
        beta: () => mkSvg(14, [
          ['path', { d: 'M9 3h6M10 3v5.5L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.5V3' }],
        ]),
        about: () => mkSvg(14, [
          ['circle', { cx: '12', cy: '12', r: '9' }],
          ['line', { x1: '12', y1: '16', x2: '12', y2: '12' }],
          ['circle', { cx: '12', cy: '8.2', r: '0.8', fill: 'currentColor' }],
        ]),
        all: () => mkSvg(14, [
          ['line', { x1: '4', y1: '7', x2: '20', y2: '7' }],
          ['line', { x1: '4', y1: '12', x2: '20', y2: '12' }],
          ['line', { x1: '4', y1: '17', x2: '20', y2: '17' }],
        ]),
      };

      function isZhUi() {
        const pluginLang = String(
          document.documentElement?.getAttribute?.('data-ag-cs-lang') ||
          window.__agPrism?.getState?.()?.cfg?.language ||
          ''
        ).trim().toLowerCase();
        if (pluginLang && pluginLang !== 'auto') return pluginLang.startsWith('zh');
        const sbTxt = (
          document.querySelector('[data-testid="new-conversation-button"]')?.textContent ||
          document.querySelector('[data-testid="settings-button"]')?.textContent ||
          ''
        ).trim();
        if (sbTxt && /[\u4e00-\u9fff]/.test(sbTxt)) return true;
        const l = String(navigator.language || document.documentElement?.lang || '').toLowerCase();
        return l.startsWith('zh');
      }

      function closeStandaloneModal() {
        if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
        document.removeEventListener('keydown', onModalKeydown, true);
        if (modalEl) {
          modalEl.remove();
          modalEl = null;
        }
      }

      function onModalKeydown(e) {
        if (e.key === 'Escape') {
          const searchInput = modalEl?.querySelector?.('.ag-ba-modal-search');
          if (searchInput && searchInput.value) {
            e.preventDefault();
            e.stopPropagation();
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          closeStandaloneModal();
        }
      }

      function openStandaloneModal() {
        if (document.getElementById(MODAL_ID)) {
          closeStandaloneModal();
          return;
        }
        const zh = /^zh/i.test(document.documentElement?.getAttribute?.('data-ag-cs-lang') || '') || isZhUi();
        let mode = readPref(MODE_STORE_KEY, 'dock') === 'center' ? 'center' : 'dock';
        let dockWidth = Math.min(680, Math.max(360, Number(readPref(WIDTH_STORE_KEY, '460')) || 460));

        const backdrop = document.createElement('div');
        backdrop.id = MODAL_ID;
        backdrop.className = 'ag-ba-modal-backdrop';
        backdrop.setAttribute('data-ag-ba-mode', mode);
        backdrop.setAttribute('data-ag-owned', '1');
        backdrop.setAttribute('data-ag-no-i18n', '');
        backdrop.setAttribute('translate', 'no');

        const win = document.createElement('div');
        win.className = 'ag-ba-modal-window';
        win.setAttribute('role', 'dialog');
        win.setAttribute('aria-modal', mode === 'center' ? 'true' : 'false');
        win.setAttribute('aria-label', 'Better Antigravity Settings');
        if (mode === 'dock') win.style.width = `${dockWidth}px`;

        // Left resize handle (used in dock mode)
        const resizer = document.createElement('div');
        resizer.className = 'ag-ba-modal-resizer';
        resizer.title = zh ? '拖拽调整抽屉宽度' : 'Drag to resize drawer';
        resizer.addEventListener('pointerdown', (ev) => {
          if (mode !== 'dock') return;
          ev.preventDefault();
          const startX = ev.clientX;
          const startW = win.getBoundingClientRect().width || dockWidth;
          resizer.classList.add('is-dragging');
          const onMove = (me) => {
            const nextW = Math.min(680, Math.max(360, Math.round(startW + (startX - me.clientX))));
            dockWidth = nextW;
            win.style.width = `${nextW}px`;
          };
          const onUp = () => {
            resizer.classList.remove('is-dragging');
            writePref(WIDTH_STORE_KEY, dockWidth);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        });

        // Navigation sidebar (left column in center mode, compact top strip in dock mode)
        const sidebar = document.createElement('aside');
        sidebar.className = 'ag-ba-modal-sidebar';

        const brand = document.createElement('div');
        brand.className = 'ag-ba-modal-brand';
        const brandTitle = document.createElement('div');
        brandTitle.className = 'ag-ba-modal-brand-title';
        brandTitle.textContent = 'Better Antigravity';
        const brandVer = document.createElement('span');
        brandVer.className = 'ag-ba-modal-brand-ver';
        brandVer.textContent = '';
        brand.appendChild(brandTitle);
        brand.appendChild(brandVer);

        const searchWrap = document.createElement('div');
        searchWrap.className = 'ag-ba-modal-search-wrap';
        searchWrap.appendChild(ICONS.search());
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'ag-ba-modal-search';
        searchInput.autocomplete = 'off';
        searchInput.spellcheck = false;
        searchInput.placeholder = zh ? '搜索设置...' : 'Search settings...';
        searchWrap.appendChild(searchInput);

        const navList = document.createElement('nav');
        navList.className = 'ag-ba-modal-nav';
        navList.setAttribute('aria-label', 'Settings categories');

        const sideFoot = document.createElement('div');
        sideFoot.className = 'ag-ba-modal-sidebar-foot';
        const footHint = document.createElement('span');
        footHint.textContent = zh ? '实时生效 · Esc 关闭' : 'Live preview · Esc to close';
        sideFoot.appendChild(footHint);

        sidebar.appendChild(brand);
        sidebar.appendChild(searchWrap);
        sidebar.appendChild(navList);
        sidebar.appendChild(sideFoot);

        // Right main pane
        const main = document.createElement('section');
        main.className = 'ag-ba-modal-main';

        const header = document.createElement('header');
        header.className = 'ag-ba-modal-header';
        const headerLeft = document.createElement('div');
        headerLeft.className = 'ag-ba-modal-header-left';
        const headerTitle = document.createElement('h2');
        headerTitle.className = 'ag-ba-modal-title';
        headerTitle.textContent = zh ? '外观' : 'Appearance';
        const headerSub = document.createElement('span');
        headerSub.className = 'ag-ba-modal-sub';
        headerSub.textContent = '';
        headerLeft.appendChild(headerTitle);
        headerLeft.appendChild(headerSub);

        const headerActions = document.createElement('div');
        headerActions.className = 'ag-ba-modal-actions';

        // Hold-to-peek button
        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'ag-ba-modal-icon-btn';
        peekBtn.setAttribute('aria-label', zh ? '按住透视主界面' : 'Hold to peek workspace');
        peekBtn.title = zh ? '按住透视主界面' : 'Hold to peek workspace';
        peekBtn.appendChild(ICONS.eye());
        const startPeek = () => backdrop.classList.add('is-peeking');
        const endPeek = () => backdrop.classList.remove('is-peeking');
        peekBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); startPeek(); });
        window.addEventListener('pointerup', endPeek);
        peekBtn.addEventListener('pointerleave', endPeek);

        // Toggle dock / center layout button
        const modeBtn = document.createElement('button');
        modeBtn.type = 'button';
        modeBtn.className = 'ag-ba-modal-icon-btn';
        function syncModeBtn() {
          modeBtn.textContent = '';
          if (mode === 'dock') {
            modeBtn.appendChild(ICONS.layoutCenter());
            modeBtn.title = zh ? '切换为居中大窗口' : 'Switch to centered window';
            modeBtn.setAttribute('aria-label', modeBtn.title);
          } else {
            modeBtn.appendChild(ICONS.layoutDock());
            modeBtn.title = zh ? '停靠到右侧实时预览' : 'Dock to right for live preview';
            modeBtn.setAttribute('aria-label', modeBtn.title);
          }
        }
        syncModeBtn();
        modeBtn.addEventListener('click', () => {
          mode = mode === 'dock' ? 'center' : 'dock';
          writePref(MODE_STORE_KEY, mode);
          backdrop.setAttribute('data-ag-ba-mode', mode);
          win.setAttribute('aria-modal', mode === 'center' ? 'true' : 'false');
          win.style.width = mode === 'dock' ? `${dockWidth}px` : '';
          syncModeBtn();
        });

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'ag-ba-modal-icon-btn';
        closeBtn.setAttribute('aria-label', zh ? '关闭' : 'Close');
        closeBtn.title = zh ? '关闭 (Esc)' : 'Close (Esc)';
        closeBtn.appendChild(ICONS.close());
        closeBtn.addEventListener('click', () => {
          window.removeEventListener('pointerup', endPeek);
          closeStandaloneModal();
        });

        headerActions.appendChild(peekBtn);
        headerActions.appendChild(modeBtn);
        headerActions.appendChild(closeBtn);
        header.appendChild(headerLeft);
        header.appendChild(headerActions);

        const body = document.createElement('div');
        body.id = BODY_ID;
        body.className = 'ag-ba-modal-body';
        const loading = document.createElement('div');
        loading.className = 'ag-ba-modal-loading';
        loading.textContent = zh ? '正在加载设置...' : 'Loading settings...';
        body.appendChild(loading);

        const emptySearch = document.createElement('div');
        emptySearch.className = 'ag-ba-modal-empty';
        emptySearch.hidden = true;
        emptySearch.textContent = zh ? '未找到匹配的设置项' : 'No matching settings found';

        main.appendChild(header);
        main.appendChild(body);
        main.appendChild(emptySearch);

        win.appendChild(resizer);
        win.appendChild(sidebar);
        win.appendChild(main);
        backdrop.appendChild(win);

        backdrop.addEventListener('mousedown', (e) => {
          if (mode === 'center' && e.target === backdrop) {
            window.removeEventListener('pointerup', endPeek);
            closeStandaloneModal();
          }
        });

        document.body.appendChild(backdrop);
        modalEl = backdrop;
        document.addEventListener('keydown', onModalKeydown, true);

        let navWired = false;
        let lastSelectedTab = 'appearance';

        function syncHeaderAndNav(sec) {
          const verEl = sec.querySelector('.ag-cs-settings-ver');
          if (verEl && verEl.textContent) brandVer.textContent = verEl.textContent.trim();
          const sumEl = sec.querySelector('[data-ag-cs-fold-summary]');
          if (sumEl && sumEl.textContent && !searchInput.value.trim()) {
            headerSub.textContent = sumEl.textContent.trim();
          }
          const subBtns = Array.from(sec.querySelectorAll('.ag-cs-subtab-btn'));
          if (!subBtns.length) return;
          if (!navWired) {
            navWired = true;
            navList.textContent = '';
            for (const sb of subBtns) {
              const sid = sb.getAttribute('data-ag-cs-subtab') || 'all';
              const label = (sb.textContent || '').trim();
              const item = document.createElement('button');
              item.type = 'button';
              item.className = 'ag-ba-modal-nav-item';
              item.setAttribute('data-ba-tab', sid);
              const iconFn = ICONS[sid] || ICONS.all;
              item.appendChild(iconFn());
              const lbl = document.createElement('span');
              lbl.className = 'ag-ba-modal-nav-lbl';
              lbl.textContent = label;
              item.appendChild(lbl);
              item.addEventListener('click', () => {
                if (searchInput.value) {
                  searchInput.value = '';
                  applySearchFilter('');
                }
                lastSelectedTab = sid;
                sb.click();
                syncActiveState(sec);
                body.scrollTo({ top: 0, behavior: 'smooth' });
              });
              navList.appendChild(item);
            }
          } else {
            for (const sb of subBtns) {
              const sid = sb.getAttribute('data-ag-cs-subtab') || 'all';
              const lbl = navList.querySelector(`.ag-ba-modal-nav-item[data-ba-tab="${sid}"] .ag-ba-modal-nav-lbl`);
              const txt = (sb.textContent || '').trim();
              if (lbl && txt && lbl.textContent !== txt) lbl.textContent = txt;
            }
          }
          syncActiveState(sec);
        }

        function syncActiveState(sec) {
          const subBtns = Array.from(sec.querySelectorAll('.ag-cs-subtab-btn'));
          let activeSid = lastSelectedTab;
          let activeLbl = '';
          for (const sb of subBtns) {
            if (sb.getAttribute('aria-selected') === 'true') {
              activeSid = sb.getAttribute('data-ag-cs-subtab') || activeSid;
              activeLbl = (sb.textContent || '').trim();
              break;
            }
          }
          if (!searchInput.value.trim()) {
            lastSelectedTab = activeSid;
            if (activeLbl) headerTitle.textContent = activeLbl;
          }
          const navItems = Array.from(navList.querySelectorAll('.ag-ba-modal-nav-item'));
          for (const ni of navItems) {
            const isAct = !searchInput.value.trim() && ni.getAttribute('data-ba-tab') === activeSid;
            ni.classList.toggle('is-active', isAct);
            ni.setAttribute('aria-current', isAct ? 'page' : 'false');
          }
        }

        function applySearchFilter(raw) {
          const sec = body.querySelector('#ag-cs-settings-sec');
          if (!sec) return;
          const q = String(raw || '').trim().toLowerCase();
          const groups = Array.from(sec.querySelectorAll('.ag-cs-settings-group'));
          const rows = Array.from(sec.querySelectorAll('[data-ag-cs-row]'));
          if (!q) {
            sec.removeAttribute('data-ag-ba-searching');
            for (const r of rows) r.removeAttribute('data-ag-ba-hidden');
            for (const g of groups) g.removeAttribute('data-ag-ba-hidden');
            emptySearch.hidden = true;
            const prevBtn = sec.querySelector(`.ag-cs-subtab-btn[data-ag-cs-subtab="${lastSelectedTab}"]`);
            if (prevBtn) prevBtn.click();
            syncActiveState(sec);
            const sumEl = sec.querySelector('[data-ag-cs-fold-summary]');
            headerSub.textContent = sumEl ? (sumEl.textContent || '').trim() : '';
            return;
          }
          sec.setAttribute('data-ag-ba-searching', '1');
          let matchedRows = 0;
          for (const g of groups) {
            const gRows = Array.from(g.querySelectorAll('[data-ag-cs-row]'));
            if (!gRows.length) {
              const gMatch = (g.textContent || '').toLowerCase().includes(q);
              if (gMatch) { g.hidden = false; g.removeAttribute('hidden'); g.removeAttribute('data-ag-ba-hidden'); matchedRows += 1; }
              else g.setAttribute('data-ag-ba-hidden', '1');
              continue;
            }
            let groupHits = 0;
            for (const r of gRows) {
              const txt = `${r.getAttribute('data-ag-cs-row') || ''} ${r.textContent || ''}`.toLowerCase();
              if (txt.includes(q)) {
                r.removeAttribute('data-ag-ba-hidden');
                groupHits += 1;
                matchedRows += 1;
              } else {
                r.setAttribute('data-ag-ba-hidden', '1');
              }
            }
            if (groupHits > 0) { g.hidden = false; g.removeAttribute('hidden'); g.removeAttribute('data-ag-ba-hidden'); }
            else g.setAttribute('data-ag-ba-hidden', '1');
          }
          headerTitle.textContent = zh ? '搜索结果' : 'Search Results';
          headerSub.textContent = zh ? `找到 ${matchedRows} 项` : `${matchedRows} found`;
          emptySearch.hidden = matchedRows > 0;
          for (const ni of navList.querySelectorAll('.ag-ba-modal-nav-item')) {
            ni.classList.remove('is-active');
          }
        }

        searchInput.addEventListener('input', () => applySearchFilter(searchInput.value));

        try { window.__agSyncStandaloneSettings?.(); } catch {}
        let tries = 0;
        syncTimer = setInterval(() => {
          tries += 1;
          const sec = body.querySelector('#ag-cs-settings-sec');
          if (sec) {
            if (loading.parentElement) loading.remove();
            syncHeaderAndNav(sec);
            if (tries >= 6) {
              clearInterval(syncTimer);
              syncTimer = null;
            }
            return;
          }
          try { window.__agSyncStandaloneSettings?.(); } catch {}
          if (tries >= 35) {
            clearInterval(syncTimer);
            syncTimer = null;
          }
        }, 100);
      }

      function ensureSidebarEntry() {
        document.getElementById(ENTRY_ID)?.remove();
      }

      ensureSidebarEntry();
      setTimeout(ensureSidebarEntry, 400);
      navMo = new MutationObserver(() => {
        if (document.getElementById(ENTRY_ID)) ensureSidebarEntry();
      });
      if (document.body) {
        navMo.observe(document.body, { childList: true, subtree: true });
      }

      window.__agOpenStandaloneSettingsModal = () => {
        const dk = window.__agPrismDock;
        if (dk && typeof dk.open === 'function') {
          dk.open({ mode: 'page' });
          return;
        }
        openStandaloneModal();
      };
      window.__agSidebarSettingsDestroy = () => {
        closeStandaloneModal();
        if (navMo) { navMo.disconnect(); navMo = null; }
        document.getElementById(ENTRY_ID)?.remove();
      };
    })();
  }

  // === Better Antigravity (jiaxingxing) — Instant File Path Hover Tooltip ===
  // Shows decoded file path and line range immediately when hovering file pills/links in conversations.
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try { window.__agFilePathTipDestroy?.(); } catch {}
    (() => {
      const TIP_ID = 'ag-ba-file-path-tip';
      const FILE_SEL = '[data-uri^="file://"],a[href^="file://"]';
      let tipEl = null;
      let activeTarget = null;
      let showTimer = null;

      function parseFileUri(raw) {
        if (!raw) return null;
        let uri = String(raw).trim();
        let lineTag = '';
        const hashIdx = uri.indexOf('#');
        if (hashIdx >= 0) {
          const frag = uri.slice(hashIdx + 1);
          uri = uri.slice(0, hashIdx);
          const m = /^L(\d+)(?:-L?(\d+))?$/i.exec(frag);
          if (m) lineTag = m[2] ? `(lines ${m[1]}-${m[2]})` : `(line ${m[1]})`;
        }
        let filePath = uri.replace(/^file:\/\//i, '');
        try { filePath = decodeURIComponent(filePath); } catch {}
        if (!filePath) return null;
        const display = lineTag ? `${filePath} ${lineTag}` : filePath;
        return { fullPath: filePath, display, lineTag };
      }

      function ensureTip() {
        if (tipEl && tipEl.isConnected) return tipEl;
        tipEl = document.getElementById(TIP_ID);
        if (!tipEl) {
          tipEl = document.createElement('div');
          tipEl.id = TIP_ID;
          tipEl.className = 'ag-ba-file-path-tip';
          tipEl.setAttribute('role', 'tooltip');
          tipEl.setAttribute('data-ag-owned', '1');
          tipEl.setAttribute('data-ag-no-i18n', '');
          tipEl.setAttribute('translate', 'no');
          tipEl.hidden = true;
          document.body.appendChild(tipEl);
        }
        return tipEl;
      }

      function restoreTitle(el) {
        if (!el || !el.hasAttribute) return;
        if (el.hasAttribute('data-ag-orig-title')) {
          el.setAttribute('title', el.getAttribute('data-ag-orig-title') || '');
          el.removeAttribute('data-ag-orig-title');
        }
      }

      function hideTip() {
        if (showTimer) { clearTimeout(showTimer); showTimer = null; }
        if (activeTarget) {
          restoreTitle(activeTarget);
          activeTarget = null;
        }
        if (tipEl) tipEl.hidden = true;
      }

      function showTipFor(target) {
        const rawUri = target.getAttribute('data-uri') || target.getAttribute('href') || '';
        const info = parseFileUri(rawUri);
        if (!info) return;
        const tip = ensureTip();
        tip.textContent = info.display;
        tip.hidden = false;
        const r = target.getBoundingClientRect();
        const tr = tip.getBoundingClientRect();
        const margin = 8;
        let left = r.left + r.width / 2 - tr.width / 2;
        left = Math.max(margin, Math.min(window.innerWidth - tr.width - margin, left));
        let top = r.top - tr.height - 7;
        if (top < 44) top = r.bottom + 7;
        tip.style.left = `${Math.round(left)}px`;
        tip.style.top = `${Math.round(top)}px`;
      }

      const onOver = (e) => {
        if (document.documentElement?.getAttribute?.('data-ag-cs-file-tip') === 'off') {
          hideTip();
          return;
        }
        const target = e.target?.closest?.(FILE_SEL);
        if (!target) return;
        if (target === activeTarget) return;
        hideTip();
        activeTarget = target;
        if (target.hasAttribute('title')) {
          target.setAttribute('data-ag-orig-title', target.getAttribute('title') || '');
          target.removeAttribute('title');
        }
        showTimer = setTimeout(() => {
          showTimer = null;
          if (activeTarget === target && target.isConnected) showTipFor(target);
        }, 120);
      };

      const onOut = (e) => {
        if (!activeTarget) return;
        const next = e.relatedTarget?.closest?.(FILE_SEL);
        if (next === activeTarget) return;
        hideTip();
      };

      document.addEventListener('mouseover', onOver, true);
      document.addEventListener('mouseout', onOut, true);
      window.addEventListener('scroll', hideTip, true);
      window.addEventListener('blur', hideTip);

      window.__agFilePathTipDestroy = () => {
        hideTip();
        document.removeEventListener('mouseover', onOver, true);
        document.removeEventListener('mouseout', onOut, true);
        window.removeEventListener('scroll', hideTip, true);
        window.removeEventListener('blur', hideTip);
        document.getElementById(TIP_ID)?.remove();
        tipEl = null;
      };
    })();
  }

  // === Better Antigravity (jiaxingxing) — Mini VS Code Workspace Explorer & Syntax Highlighter ===
  // Left-tree + right-code multi-tab viewer with VS Code Dark+ syntax highlighting (.vue/.ts/.js/.css/.json/.md/etc.)
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try { window.__agMiniIdeDestroy?.(); } catch {}
    (() => {
      const BTN_ID = 'ag-mini-ide-btn';
      const DRAWER_ID = 'ag-mini-ide-drawer';
      const WIDTH_KEY = 'ag-ba:miniIdeWidth';
      let drawerEl = null;
      let btnMo = null;
      let state = {
        root: '',
        name: '',
        expanded: new Set(),
        dirCache: new Map(),
        tabs: [], // { relPath, absPath, name, ext, content, lineCount, size, binary, tooLarge, targetLine }
        activeRel: '',
        wide: false,
        treeCollapsed: false,
        searchQuery: '',
        searchResults: null,
        searchTimer: null,
      };

      function callWs(action, payload) {
        try {
          const b = window.__agPrismRepoBridge;
          const arg = Object.assign({}, payload || {}, { action });
          if (typeof b === 'function') return Promise.resolve(b(arg));
          if (b && typeof b.call === 'function') return Promise.resolve(b.call(arg));
        } catch (err) {
          return Promise.resolve({ ok: false, error: String(err?.message || err) });
        }
        return Promise.resolve({ ok: false, offline: true });
      }

      function readProjectContext() {
        const docTitle = String(document.title || '').trim();
        if (docTitle && docTitle !== 'Antigravity') {
          const parts = docTitle.split(' - ').map((s) => s.trim()).filter(Boolean);
          if (parts.length && /^antigravity$/i.test(parts[parts.length - 1])) parts.pop();
          if (parts.length >= 2) {
            return { projectName: parts[parts.length - 1], title: parts.slice(0, -1).join(' - ') };
          }
          if (parts.length === 1) return { projectName: parts[0], title: parts[0] };
        }
        return { projectName: '', title: '' };
      }

      function mkSvg(size, children) {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.8');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.flexShrink = '0';
        for (const [tag, attrs] of children) {
          const el = document.createElementNS(ns, tag);
          for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
          svg.appendChild(el);
        }
        return svg;
      }

      const IDE_ICONS = {
        files: () => mkSvg(14, [
          ['path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z' }],
        ]),
        folder: () => mkSvg(14, [
          ['path', { d: 'M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l1.8 1.8h9A1.5 1.5 0 0 1 21 8.3v9.2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11z' }],
        ]),
        chevRight: () => mkSvg(12, [['path', { d: 'M9 6l6 6-6 6' }]]),
        chevDown: () => mkSvg(12, [['path', { d: 'M6 9l6 6 6-6' }]]),
        refresh: () => mkSvg(13, [
          ['path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }],
          ['path', { d: 'M21 3v6h-6' }],
        ]),
        collapse: () => mkSvg(13, [
          ['path', { d: 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7' }],
        ]),
        sidebar: () => mkSvg(14, [
          ['rect', { x: '3', y: '4', width: '18', height: '16', rx: '2' }],
          ['path', { d: 'M9 4v16' }],
        ]),
        expand: () => mkSvg(14, [
          ['path', { d: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7' }],
        ]),
        close: () => mkSvg(14, [['path', { d: 'M18 6L6 18M6 6l12 12' }]]),
        copy: () => mkSvg(13, [
          ['rect', { x: '9', y: '9', width: '11', height: '11', rx: '2' }],
          ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
        ]),
        terminal: () => mkSvg(14, [
          ['path', { d: 'M4 17l6-6-6-6' }],
          ['path', { d: 'M12 19h8' }],
        ]),
      };

      function getFileBadge(name) {
        const ext = (String(name || '').split('.').pop() || '').toLowerCase();
        const map = {
          vue: ['V', 'vue'],
          ts: ['TS', 'ts'],
          tsx: ['TX', 'ts'],
          js: ['JS', 'js'],
          jsx: ['JX', 'js'],
          mjs: ['MJ', 'js'],
          cjs: ['CJ', 'js'],
          css: ['#', 'css'],
          scss: ['S', 'css'],
          less: ['L', 'css'],
          html: ['<>', 'html'],
          json: ['{}', 'json'],
          md: ['M', 'md'],
          py: ['PY', 'py'],
          go: ['GO', 'go'],
          rs: ['RS', 'rs'],
          sh: ['$', 'sh'],
          yml: ['Y', 'yml'],
          yaml: ['Y', 'yml'],
          swift: ['SW', 'swift'],
          cs: ['C#', 'cs'],
        };
        return map[ext] || ['\u00B7', 'plain'];
      }

      // Lightweight zero-innerHTML VS Code Dark+ tokenizer (handles .vue SFC sections + JS/TS/CSS/HTML/JSON/MD/etc.)
      const JS_KW = new Set([
        'import', 'export', 'from', 'default', 'const', 'let', 'var', 'function', 'return',
        'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'try', 'catch', 'finally',
        'throw', 'new', 'class', 'extends', 'implements', 'interface', 'type', 'enum', 'namespace',
        'async', 'await', 'yield', 'typeof', 'instanceof', 'in', 'of', 'as', 'is', 'void', 'delete',
        'true', 'false', 'null', 'undefined', 'this', 'super', 'static', 'readonly', 'private', 'public', 'protected',
      ]);
      const PY_KW = new Set([
        'import', 'from', 'as', 'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
        'try', 'except', 'finally', 'raise', 'with', 'pass', 'break', 'continue', 'yield', 'lambda', 'async', 'await',
        'True', 'False', 'None', 'self',
      ]);

      function pushTok(frag, cls, text) {
        if (!text) return;
        if (!cls) {
          frag.appendChild(document.createTextNode(text));
          return;
        }
        const s = document.createElement('span');
        s.className = `ag-syn-${cls}`;
        s.textContent = text;
        frag.appendChild(s);
      }

      function tokenizeJsLine(line, kwSet) {
        const frag = document.createDocumentFragment();
        const re = /(\/\/.*$|\/\*[\s\S]*?\*\/|`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b(?=\s*\()|\b[A-Z][A-Za-z0-9_]*\b|\b[A-Za-z_$][\w$]*\b)/g;
        let last = 0;
        let m;
        while ((m = re.exec(line))) {
          if (m.index > last) pushTok(frag, '', line.slice(last, m.index));
          const tok = m[0];
          if (tok.startsWith('//') || tok.startsWith('/*')) pushTok(frag, 'comment', tok);
          else if (tok[0] === "'" || tok[0] === '"' || tok[0] === '`') pushTok(frag, 'string', tok);
          else if (/^\d/.test(tok)) pushTok(frag, 'number', tok);
          else if (kwSet.has(tok)) pushTok(frag, 'keyword', tok);
          else if (line[re.lastIndex] === '(') pushTok(frag, 'fn', tok);
          else if (/^[A-Z]/.test(tok)) pushTok(frag, 'type', tok);
          else pushTok(frag, 'ident', tok);
          last = re.lastIndex;
        }
        if (last < line.length) pushTok(frag, '', line.slice(last));
        return frag;
      }

      function tokenizeHtmlLine(line) {
        const frag = document.createDocumentFragment();
        const re = /(<!--[\s\S]*?-->|\{\{[\s\S]*?\}\}|<\/?[A-Za-z][\w:-]*|\/?>|(?:[@:#]|v-)[A-Za-z0-9_.:-]+|[A-Za-z_:][\w:.-]*(?==)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
        let last = 0;
        let m;
        while ((m = re.exec(line))) {
          if (m.index > last) pushTok(frag, '', line.slice(last, m.index));
          const tok = m[0];
          if (tok.startsWith('<!--')) pushTok(frag, 'comment', tok);
          else if (tok.startsWith('{{')) pushTok(frag, 'interp', tok);
          else if (tok.startsWith('<') || tok === '>' || tok === '/>') pushTok(frag, 'tag', tok);
          else if (tok[0] === '"' || tok[0] === "'") pushTok(frag, 'string', tok);
          else if (/^(?:[@:#]|v-)/.test(tok)) pushTok(frag, 'directive', tok);
          else pushTok(frag, 'attr', tok);
          last = re.lastIndex;
        }
        if (last < line.length) pushTok(frag, '', line.slice(last));
        return frag;
      }

      function tokenizeCssLine(line) {
        const frag = document.createDocumentFragment();
        const re = /(\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-fA-F]{3,8}\b|@[a-zA-Z-]+|--[a-zA-Z0-9-]+|[a-zA-Z-]+(?=\s*:)|\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|ms|s|deg)?\b|!important)/g;
        let last = 0;
        let m;
        while ((m = re.exec(line))) {
          if (m.index > last) pushTok(frag, '', line.slice(last, m.index));
          const tok = m[0];
          if (tok.startsWith('/*')) pushTok(frag, 'comment', tok);
          else if (tok[0] === '"' || tok[0] === "'") pushTok(frag, 'string', tok);
          else if (tok.startsWith('@') || tok === '!important') pushTok(frag, 'keyword', tok);
          else if (tok.startsWith('--') || line.slice(re.lastIndex).trimStart().startsWith(':')) pushTok(frag, 'attr', tok);
          else if (tok.startsWith('#') || /^\d/.test(tok)) pushTok(frag, 'number', tok);
          else pushTok(frag, '', tok);
          last = re.lastIndex;
        }
        if (last < line.length) pushTok(frag, '', line.slice(last));
        return frag;
      }

      function tokenizeJsonLine(line) {
        const frag = document.createDocumentFragment();
        const re = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b)/g;
        let last = 0;
        let m;
        while ((m = re.exec(line))) {
          if (m.index > last) pushTok(frag, '', line.slice(last, m.index));
          const tok = m[0];
          if (tok[0] === '"' && line.slice(re.lastIndex).trimStart().startsWith(':')) pushTok(frag, 'attr', tok);
          else if (tok[0] === '"') pushTok(frag, 'string', tok);
          else if (/^(true|false|null)$/.test(tok)) pushTok(frag, 'keyword', tok);
          else pushTok(frag, 'number', tok);
          last = re.lastIndex;
        }
        if (last < line.length) pushTok(frag, '', line.slice(last));
        return frag;
      }

      function tokenizeMdLine(line) {
        const frag = document.createDocumentFragment();
        if (/^\s*#{1,6}\s/.test(line)) {
          pushTok(frag, 'tag', line);
          return frag;
        }
        if (/^\s*```/.test(line)) {
          pushTok(frag, 'comment', line);
          return frag;
        }
        const re = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
        let last = 0;
        let m;
        while ((m = re.exec(line))) {
          if (m.index > last) pushTok(frag, '', line.slice(last, m.index));
          const tok = m[0];
          if (tok[0] === '`') pushTok(frag, 'string', tok);
          else if (tok.startsWith('**')) pushTok(frag, 'keyword', tok);
          else pushTok(frag, 'attr', tok);
          last = re.lastIndex;
        }
        if (last < line.length) pushTok(frag, '', line.slice(last));
        return frag;
      }

      function renderCodeLines(container, content, ext, targetLine) {
        container.textContent = '';
        const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
        const frag = document.createDocumentFragment();
        const isVue = ext === 'vue';
        const isHtml = ext === 'html' || ext === 'htm' || ext === 'xml' || ext === 'svg';
        const isCss = ext === 'css' || ext === 'scss' || ext === 'less';
        const isJson = ext === 'json' || ext === 'jsonc';
        const isMd = ext === 'md' || ext === 'mdx';
        const isPy = ext === 'py';
        const isJs = ['js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'go', 'rs', 'swift', 'cs', 'java'].includes(ext);

        let vueSection = 'html';
        let targetEl = null;

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();
          const row = document.createElement('div');
          row.className = 'ag-ide-code-line';
          if (targetLine && i + 1 === targetLine) {
            row.classList.add('is-target');
            targetEl = row;
          }
          const gutter = document.createElement('span');
          gutter.className = 'ag-ide-gutter';
          gutter.textContent = String(i + 1);
          const code = document.createElement('span');
          code.className = 'ag-ide-line-text';

          let mode = 'plain';
          if (isVue) {
            if (/^<script\b/i.test(trimmed)) {
              mode = 'html';
              vueSection = 'js';
            } else if (/^<\/script>/i.test(trimmed)) {
              mode = 'html';
              vueSection = 'html';
            } else if (/^<style\b/i.test(trimmed)) {
              mode = 'html';
              vueSection = 'css';
            } else if (/^<\/style>/i.test(trimmed)) {
              mode = 'html';
              vueSection = 'html';
            } else if (/^<\/?template\b/i.test(trimmed)) {
              mode = 'html';
              vueSection = 'html';
            } else {
              mode = vueSection;
            }
          } else if (isJs) mode = 'js';
          else if (isHtml) mode = 'html';
          else if (isCss) mode = 'css';
          else if (isJson) mode = 'json';
          else if (isMd) mode = 'md';
          else if (isPy) mode = 'py';

          if (!line) {
            code.textContent = ' ';
          } else if (mode === 'js') {
            code.appendChild(tokenizeJsLine(line, JS_KW));
          } else if (mode === 'py') {
            code.appendChild(tokenizeJsLine(line, PY_KW));
          } else if (mode === 'html') {
            code.appendChild(tokenizeHtmlLine(line));
          } else if (mode === 'css') {
            code.appendChild(tokenizeCssLine(line));
          } else if (mode === 'json') {
            code.appendChild(tokenizeJsonLine(line));
          } else if (mode === 'md') {
            code.appendChild(tokenizeMdLine(line));
          } else {
            code.textContent = line;
          }

          row.appendChild(gutter);
          row.appendChild(code);
          frag.appendChild(row);
        }
        container.appendChild(frag);
        if (targetEl) {
          setTimeout(() => {
            try { targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
          }, 40);
        }
      }

      function formatBytes(n) {
        if (n < 1024) return `${n} B`;
        if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
        return `${(n / (1024 * 1024)).toFixed(2)} MB`;
      }

      async function loadDir(relDir, force = false) {
        if (!force && state.dirCache.has(relDir)) return state.dirCache.get(relDir);
        const ctx = readProjectContext();
        const res = await callWs('workspace-tree', {
          repoRoot: state.root,
          projectName: ctx.projectName,
          title: ctx.title,
          relDir,
          includeGit: relDir === '' || force,
        });
        if (res && res.ok) {
          if (res.root) state.root = res.root;
          if (res.name) state.name = res.name;
          state.dirCache.set(relDir, res.entries || []);
          return res.entries || [];
        }
        return [];
      }

      async function revealRelPathInTree(relPath) {
        if (!relPath || !relPath.includes('/')) {
          renderTree();
          return;
        }
        const parts = relPath.split('/');
        let acc = '';
        for (let i = 0; i < parts.length - 1; i++) {
          acc = acc ? `${acc}/${parts[i]}` : parts[i];
          state.expanded.add(acc);
          await loadDir(acc);
        }
        renderTree();
        if (drawerEl) {
          const activeRow = drawerEl.querySelector('.ag-ide-tree-row.is-active');
          if (activeRow) {
            try { activeRow.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch {}
          }
        }
      }

      async function openFile(relPath, opts = {}) {
        const existing = state.tabs.find((t) => (relPath && t.relPath === relPath) || (opts.absPath && t.absPath === opts.absPath));
        if (existing) {
          state.activeRel = existing.relPath;
          existing.targetLine = opts.line || 0;
          renderWorkbench();
          if (opts.reveal) await revealRelPathInTree(existing.relPath);
          return;
        }
        const ctx = readProjectContext();
        const res = await callWs('workspace-read-file', {
          repoRoot: state.root,
          projectName: ctx.projectName,
          title: ctx.title,
          relPath: relPath || '',
          absPath: opts.absPath || '',
        });
        if (!res || !res.ok) return;
        const tab = {
          relPath: res.relPath || relPath || res.name,
          absPath: res.absPath || '',
          name: res.name || (res.relPath || '').split('/').pop() || 'file',
          ext: res.ext || '',
          content: res.content || '',
          lineCount: res.lineCount || 0,
          size: res.size || 0,
          binary: Boolean(res.binary),
          tooLarge: Boolean(res.tooLarge),
          targetLine: opts.line || 0,
        };
        state.tabs.push(tab);
        state.activeRel = tab.relPath;
        renderWorkbench();
        if (opts.reveal) await revealRelPathInTree(tab.relPath);
      }

      function renderTreeNodes(container, entries, depth) {
        for (const ent of entries) {
          const row = document.createElement('button');
          row.type = 'button';
          row.className = 'ag-ide-tree-row';
          if (ent.dim) row.classList.add('is-dim');
          if (!ent.isDir && ent.relPath === state.activeRel) row.classList.add('is-active');
          if (ent.gitStatus && ent.gitStatus !== 'dirty') row.setAttribute('data-git', ent.gitStatus);
          row.style.paddingLeft = `${10 + depth * 14}px`;
          row.title = ent.relPath;

          if (ent.isDir) {
            const isOpen = state.expanded.has(ent.relPath);
            const chev = document.createElement('span');
            chev.className = 'ag-ide-tree-chev';
            chev.appendChild(isOpen ? IDE_ICONS.chevDown() : IDE_ICONS.chevRight());
            const fIcon = document.createElement('span');
            fIcon.className = 'ag-ide-tree-folder';
            fIcon.appendChild(IDE_ICONS.folder());
            const lbl = document.createElement('span');
            lbl.className = 'ag-ide-tree-lbl';
            lbl.textContent = ent.name;
            row.appendChild(chev);
            row.appendChild(fIcon);
            row.appendChild(lbl);
            if (ent.gitStatus === 'dirty') {
              const dot = document.createElement('span');
              dot.className = 'ag-ide-git-dot';
              row.appendChild(dot);
            }
            row.addEventListener('click', async () => {
              if (state.expanded.has(ent.relPath)) {
                state.expanded.delete(ent.relPath);
                renderTree();
              } else {
                state.expanded.add(ent.relPath);
                await loadDir(ent.relPath);
                renderTree();
              }
            });
            row.addEventListener('contextmenu', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              openTreeContextMenu(ev.clientX, ev.clientY, ent);
            });
            container.appendChild(row);
            if (isOpen) {
              const kids = state.dirCache.get(ent.relPath) || [];
              renderTreeNodes(container, kids, depth + 1);
            }
          } else {
            const [badgeTxt, badgeKind] = getFileBadge(ent.name);
            const badge = document.createElement('span');
            badge.className = `ag-ide-badge ag-ide-badge-${badgeKind}`;
            badge.textContent = badgeTxt;
            const lbl = document.createElement('span');
            lbl.className = 'ag-ide-tree-lbl';
            lbl.textContent = ent.name;
            row.appendChild(badge);
            row.appendChild(lbl);
            if (ent.gitStatus) {
              const gst = document.createElement('span');
              gst.className = `ag-ide-git-tag ag-ide-git-${ent.gitStatus}`;
              gst.textContent = ent.gitStatus;
              row.appendChild(gst);
            }
            row.addEventListener('click', () => openFile(ent.relPath));
            row.addEventListener('contextmenu', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              openTreeContextMenu(ev.clientX, ev.clientY, ent);
            });
            container.appendChild(row);
          }
        }
      }

      function renderTree() {
        if (!drawerEl) return;
        const treeBox = drawerEl.querySelector('.ag-ide-tree');
        const projNameEl = drawerEl.querySelector('.ag-ide-proj-name');
        if (projNameEl) projNameEl.textContent = state.name || 'Workspace';
        if (!treeBox) return;
        treeBox.textContent = '';

        if (state.searchQuery.trim()) {
          const matches = state.searchResults || [];
          if (!matches.length) {
            const empty = document.createElement('div');
            empty.className = 'ag-ide-tree-empty';
            empty.textContent = 'No matching files';
            treeBox.appendChild(empty);
            return;
          }
          for (const m of matches) {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'ag-ide-tree-row ag-ide-search-row';
            if (m.relPath === state.activeRel) row.classList.add('is-active');
            if (m.gitStatus) row.setAttribute('data-git', m.gitStatus);
            const [badgeTxt, badgeKind] = getFileBadge(m.name);
            const badge = document.createElement('span');
            badge.className = `ag-ide-badge ag-ide-badge-${badgeKind}`;
            badge.textContent = badgeTxt;
            const info = document.createElement('span');
            info.className = 'ag-ide-search-info';
            const nm = document.createElement('span');
            nm.className = 'ag-ide-tree-lbl';
            nm.textContent = m.name;
            const dir = document.createElement('span');
            dir.className = 'ag-ide-search-dir';
            const slash = m.relPath.lastIndexOf('/');
            dir.textContent = slash > 0 ? m.relPath.slice(0, slash) : '.';
            info.appendChild(nm);
            info.appendChild(dir);
            row.appendChild(badge);
            row.appendChild(info);
            if (m.gitStatus) {
              const gst = document.createElement('span');
              gst.className = `ag-ide-git-tag ag-ide-git-${m.gitStatus}`;
              gst.textContent = m.gitStatus;
              row.appendChild(gst);
            }
            row.addEventListener('click', () => openFile(m.relPath));
            row.addEventListener('contextmenu', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              openTreeContextMenu(ev.clientX, ev.clientY, { name: m.name, relPath: m.relPath, isDir: false });
            });
            treeBox.appendChild(row);
          }
          return;
        }

        const rootEntries = state.dirCache.get('') || [];
        if (!rootEntries.length) {
          const empty = document.createElement('div');
          empty.className = 'ag-ide-tree-empty';
          empty.textContent = 'Loading workspace...';
          treeBox.appendChild(empty);
          return;
        }
        renderTreeNodes(treeBox, rootEntries, 0);
      }

      let codeCtxMenu = null;
      let saveStatusTimer = null;

      function isZhIde() {
        const sbTxt = (
          document.querySelector('[data-testid="new-conversation-button"]')?.textContent ||
          document.querySelector('[data-testid="settings-button"]')?.textContent ||
          ''
        ).trim();
        if (sbTxt) return /[\u4e00-\u9fff]/.test(sbTxt);
        const l = String(document.documentElement?.lang || document.documentElement?.getAttribute?.('data-ag-cs-lang') || navigator.language || '').toLowerCase();
        return l.startsWith('zh');
      }

      function insertTextIntoComposer(text) {
        const ce =
          document.querySelector('[data-testid="agent-input-box"] [contenteditable="true"]') ||
          document.querySelector('#antigravity\\.agentSidePanelInputBox [contenteditable="true"]');
        if (!ce || !text) return false;
        const existing = String(ce.textContent || '');
        const needsLead = existing.length > 0 && !/\s$/.test(existing);
        const payload = `${needsLead ? '\n' : ''}${text}`;
        try {
          ce.focus();
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(ce);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } catch {}

        // 1. Preferred for Lexical/React editors: synthetic paste preserves newlines without double-insert
        try {
          if (typeof DataTransfer === 'function' && typeof ClipboardEvent === 'function') {
            const dt = new DataTransfer();
            dt.setData('text/plain', payload);
            const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
            ce.dispatchEvent(ev);
            if (ev.defaultPrevented) return true;
          }
        } catch {}

        // 2. Fallback: execCommand (check content change without re-writing if already handled)
        try {
          const before = ce.textContent;
          if (typeof document.execCommand === 'function') {
            document.execCommand('insertText', false, payload);
            if (ce.textContent !== before) return true;
          }
        } catch {}

        return false;
      }

      function getCodeSelectionInfo(cur) {
        if (!cur || !drawerEl) return { text: '', startLine: 0, endLine: 0 };
        const ta = drawerEl.querySelector('.ag-ide-textarea');
        if (ta && cur.editing) {
          const s = ta.selectionStart || 0;
          const e = ta.selectionEnd || 0;
          if (e > s) {
            const val = ta.value || '';
            const startLine = val.slice(0, s).split('\n').length;
            const endLine = val.slice(0, e).split('\n').length;
            return { text: val.slice(s, e), startLine, endLine };
          }
          return { text: '', startLine: 0, endLine: 0 };
        }
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) return { text: '', startLine: 0, endLine: 0 };
        const text = sel.toString();
        if (!text.trim()) return { text: '', startLine: 0, endLine: 0 };
        const codeHost = drawerEl.querySelector('.ag-ide-code-scroll');
        if (!codeHost || !codeHost.contains(sel.anchorNode)) return { text: '', startLine: 0, endLine: 0 };
        const findLineNum = (node) => {
          const el = node?.nodeType === 1 ? node : node?.parentElement;
          const row = el?.closest?.('.ag-ide-code-line');
          const g = row?.querySelector?.('.ag-ide-gutter');
          return g ? Number(g.textContent) || 0 : 0;
        };
        const a = findLineNum(sel.anchorNode);
        const f = findLineNum(sel.focusNode);
        const startLine = a && f ? Math.min(a, f) : (a || f || 0);
        const endLine = a && f ? Math.max(a, f) : startLine;
        return { text, startLine, endLine };
      }

      function closeCodeCtxMenu() {
        if (codeCtxMenu) {
          codeCtxMenu.remove();
          codeCtxMenu = null;
        }
        document.removeEventListener('mousedown', onCodeCtxOutside, true);
      }

      function onCodeCtxOutside(e) {
        if (codeCtxMenu && !codeCtxMenu.contains(e.target)) closeCodeCtxMenu();
      }

      function showSaveToast(msg) {
        if (!drawerEl) return;
        const badge = drawerEl.querySelector('.ag-ide-save-status');
        if (!badge) return;
        badge.textContent = msg;
        badge.hidden = !msg;
        if (saveStatusTimer) clearTimeout(saveStatusTimer);
        if (msg) {
          saveStatusTimer = setTimeout(() => {
            if (badge) badge.hidden = true;
          }, 2200);
        }
      }

      async function saveActiveTab() {
        const cur = state.tabs.find((t) => t.relPath === state.activeRel);
        if (!cur || !cur.editing || cur.binary || cur.tooLarge) return;
        const zh = isZhIde();
        const nextContent = typeof cur.draft === 'string' ? cur.draft : cur.content;
        const ctx = readProjectContext();
        const res = await callWs('workspace-write-file', {
          repoRoot: state.root,
          projectName: ctx.projectName,
          title: ctx.title,
          relPath: cur.relPath,
          absPath: cur.absPath,
          content: nextContent,
        });
        if (res && res.ok) {
          cur.content = nextContent;
          cur.draft = nextContent;
          cur.dirty = false;
          cur.size = res.size ?? cur.size;
          cur.lineCount = res.lineCount ?? cur.lineCount;
          showSaveToast(zh ? '已保存' : 'Saved');
          // Refresh git status in tree
          state.dirCache.clear();
          await loadDir('', true);
          for (const d of Array.from(state.expanded)) await loadDir(d, true);
          renderWorkbench();
        } else {
          showSaveToast(zh ? `保存失败: ${res?.error || ''}` : `Save failed: ${res?.error || ''}`);
        }
      }

      function openCodeCtxMenu(x, y, cur) {
        closeCodeCtxMenu();
        if (!cur) return;
        const zh = isZhIde();
        const sel = getCodeSelectionInfo(cur);
        const rangeSuffix = sel.startLine
          ? (sel.endLine && sel.endLine !== sel.startLine ? `#L${sel.startLine}-L${sel.endLine}` : `#L${sel.startLine}`)
          : '';
        const mention = `@${cur.relPath}${rangeSuffix}`;

        const menu = document.createElement('div');
        menu.id = 'ag-ide-code-ctx-menu';
        menu.className = 'ag-ide-code-ctx-menu';
        menu.setAttribute('role', 'menu');
        menu.setAttribute('data-ag-owned', '1');
        menu.setAttribute('data-ag-no-i18n', '');
        menu.setAttribute('translate', 'no');

        const items = [];
        items.push({
          label: sel.text
            ? (zh ? `插入选中代码到对话 (${mention})` : `Insert selection to chat (${mention})`)
            : (zh ? `插入到对话输入框 (${mention})` : `Insert ${mention} to chat`),
          primary: true,
          onClick: () => {
            if (sel.text) {
              const lang = cur.ext || '';
              insertTextIntoComposer(`${mention}\n\`\`\`${lang}\n${sel.text}\n\`\`\`\n`);
            } else {
              insertTextIntoComposer(`${mention} `);
            }
          },
        });
        if (sel.text) {
          items.push({
            label: zh ? '复制选中内容' : 'Copy Selection',
            onClick: () => navigator.clipboard?.writeText?.(sel.text).catch(() => {}),
          });
        }
        items.push({
          label: zh ? `复制 ${mention}` : `Copy ${mention}`,
          onClick: () => navigator.clipboard?.writeText?.(mention).catch(() => {}),
        });
        if (!cur.binary && !cur.tooLarge) {
          items.push({
            label: cur.editing ? (zh ? '切回高亮预览' : 'Switch to Preview') : (zh ? '编辑此文件' : 'Edit File'),
            onClick: () => {
              cur.editing = !cur.editing;
              if (cur.editing && typeof cur.draft !== 'string') cur.draft = cur.content;
              renderWorkbench();
            },
          });
        }

        for (const it of items) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ag-ide-code-ctx-item';
          if (it.primary) b.classList.add('is-primary');
          b.textContent = it.label;
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            closeCodeCtxMenu();
            it.onClick();
          });
          menu.appendChild(b);
        }

        document.body.appendChild(menu);
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, x))}px`;
        menu.style.top = `${Math.max(8, Math.min(window.innerHeight - r.height - 8, y))}px`;
        codeCtxMenu = menu;
        document.addEventListener('mousedown', onCodeCtxOutside, true);
      }

      function openTreePromptModal({ title, subtitle, initialValue, withInput = true, confirmLabel, danger = false, onConfirm }) {
        const zh = isZhIde();
        const bd = document.createElement('div');
        bd.className = 'ag-ide-prompt-backdrop';
        bd.setAttribute('data-ag-owned', '1');
        bd.setAttribute('data-ag-no-i18n', '');
        const box = document.createElement('div');
        box.className = 'ag-ide-prompt-box';
        const ttl = document.createElement('div');
        ttl.className = 'ag-ide-prompt-title';
        ttl.textContent = title;
        box.appendChild(ttl);
        if (subtitle) {
          const sub = document.createElement('div');
          sub.className = 'ag-ide-prompt-sub';
          sub.textContent = subtitle;
          box.appendChild(sub);
        }
        let inp = null;
        if (withInput) {
          inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'ag-ide-prompt-input';
          inp.value = initialValue || '';
          box.appendChild(inp);
        }
        const actions = document.createElement('div');
        actions.className = 'ag-ide-prompt-actions';
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'ag-ide-prompt-btn';
        cancelBtn.textContent = zh ? '取消' : 'Cancel';
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = `ag-ide-prompt-btn ${danger ? 'is-danger' : 'is-primary'}`;
        okBtn.textContent = confirmLabel || (zh ? '确定' : 'Confirm');
        actions.append(cancelBtn, okBtn);
        box.appendChild(actions);
        bd.appendChild(box);
        const close = () => bd.remove();
        const submit = async () => {
          const val = inp ? inp.value.trim() : '';
          if (withInput && !val) return;
          close();
          await onConfirm(val);
        };
        cancelBtn.addEventListener('click', close);
        okBtn.addEventListener('click', submit);
        bd.addEventListener('mousedown', (ev) => { if (ev.target === bd) close(); });
        bd.addEventListener('keydown', (ev) => {
          if (ev.key === 'Escape') { ev.preventDefault(); close(); }
          if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
        });
        document.body.appendChild(bd);
        if (inp) {
          inp.focus();
          const dot = inp.value.lastIndexOf('.');
          if (dot > 0) inp.setSelectionRange(0, dot);
          else inp.select();
        } else {
          okBtn.focus();
        }
      }

      let treeClipboard = null;

      async function reloadTreeDir(relDir) {
        const dir = String(relDir || '').replace(/^\/+|\/+$/g, '');
        await loadDir(dir);
        if (dir) state.expanded.add(dir);
        renderTree();
      }

      function openTreeContextMenu(x, y, ent) {
        closeCodeCtxMenu();
        if (!ent || !ent.relPath) return;
        const zh = isZhIde();
        const relPath = String(ent.relPath).replace(/^\/+|\/+$/g, '');
        const absPath = state.root ? `${state.root.replace(/\/+$/, '')}/${relPath}` : relPath;
        const parentDir = ent.isDir ? relPath : (relPath.includes('/') ? relPath.slice(0, relPath.lastIndexOf('/')) : '');
        const menu = document.createElement('div');
        menu.id = 'ag-ide-code-ctx-menu';
        menu.className = 'ag-ide-code-ctx-menu';
        menu.setAttribute('data-ag-owned', '1');
        menu.setAttribute('data-ag-no-i18n', '');
        const mention = `@${relPath}`;
        const items = [
          {
            label: zh ? `引入到对话 (${mention})` : `Add to Chat (${mention})`,
            primary: true,
            onClick: () => insertTextIntoComposer(`${mention} `),
          },
          { sep: true },
        ];
        if (ent.isDir) {
          items.push(
            {
              label: zh ? '新建文件…' : 'New File…',
              onClick: () => openTreePromptModal({
                title: zh ? '新建文件' : 'New File',
                subtitle: `${parentDir}/`,
                initialValue: '',
                confirmLabel: zh ? '创建' : 'Create',
                onConfirm: async (name) => {
                  const targetRel = parentDir ? `${parentDir}/${name}` : name;
                  const r = await callWs('workspace-create-entry', { repoRoot: state.root, relPath: targetRel, isDir: false });
                  if (r?.ok) {
                    await reloadTreeDir(parentDir);
                    await openFile(r.relPath);
                  }
                },
              }),
            },
            {
              label: zh ? '新建文件夹…' : 'New Folder…',
              onClick: () => openTreePromptModal({
                title: zh ? '新建文件夹' : 'New Folder',
                subtitle: `${parentDir}/`,
                initialValue: '',
                confirmLabel: zh ? '创建' : 'Create',
                onConfirm: async (name) => {
                  const targetRel = parentDir ? `${parentDir}/${name}` : name;
                  const r = await callWs('workspace-create-entry', { repoRoot: state.root, relPath: targetRel, isDir: true });
                  if (r?.ok) await reloadTreeDir(parentDir);
                },
              }),
            },
            {
              label: revealLabel(zh),
              onClick: () => callWs('workspace-reveal-path', { repoRoot: state.root, relPath }),
            },
            {
              label: zh ? '在外部终端中打开' : 'Open in External Terminal',
              onClick: () => callWs('workspace-open-external-terminal', { repoRoot: state.root, relDir: relPath }),
            }
          );
        } else {
          items.push(
            {
              label: revealLabel(zh),
              onClick: () => callWs('workspace-reveal-path', { repoRoot: state.root, relPath }),
            },
            {
              label: zh ? '使用系统默认程序打开' : 'Open with Default App',
              onClick: () => callWs('workspace-open-default-app', { repoRoot: state.root, relPath }),
            }
          );
        }
        items.push(
          { sep: true },
          {
            label: zh ? '剪切' : 'Cut',
            onClick: () => {
              treeClipboard = { mode: 'cut', relPath, name: ent.name || relPath.split('/').pop() || '', isDir: !!ent.isDir };
            },
          },
          {
            label: zh ? '复制' : 'Copy',
            onClick: () => {
              treeClipboard = { mode: 'copy', relPath, name: ent.name || relPath.split('/').pop() || '', isDir: !!ent.isDir };
            },
          }
        );
        if (treeClipboard && treeClipboard.relPath) {
          const clip = treeClipboard;
          const destDir = parentDir;
          items.push({
            label: zh ? `粘贴 (${clip.name})` : `Paste (${clip.name})`,
            onClick: async () => {
              if (clip.mode === 'cut') {
                const newRel = destDir ? `${destDir}/${clip.name}` : clip.name;
                if (newRel === clip.relPath) return;
                const oldDir = clip.relPath.includes('/') ? clip.relPath.slice(0, clip.relPath.lastIndexOf('/')) : '';
                const r = await callWs('workspace-rename-entry', { repoRoot: state.root, oldRelPath: clip.relPath, newRelPath: newRel });
                if (r?.ok) {
                  treeClipboard = null;
                  const tab = state.tabs.find((t) => t.relPath === clip.relPath);
                  if (tab) {
                    tab.relPath = r.relPath;
                    tab.name = r.relPath.split('/').pop() || clip.name;
                    if (state.activeRel === clip.relPath) state.activeRel = r.relPath;
                  }
                  await reloadTreeDir(oldDir);
                  if (destDir !== oldDir) await reloadTreeDir(destDir);
                  renderWorkbench();
                }
              } else {
                const r = await callWs('workspace-copy-entry', { repoRoot: state.root, srcRelPath: clip.relPath, destDirRelPath: destDir });
                if (r?.ok) await reloadTreeDir(destDir);
              }
            },
          });
        }
        items.push(
          { sep: true },
          {
            label: zh ? '复制绝对路径' : 'Copy Path',
            onClick: () => navigator.clipboard?.writeText?.(absPath).catch(() => {}),
          },
          {
            label: zh ? '复制相对路径' : 'Copy Relative Path',
            onClick: () => navigator.clipboard?.writeText?.(relPath).catch(() => {}),
          },
          { sep: true },
          {
            label: zh ? '重命名…' : 'Rename…',
            onClick: () => openTreePromptModal({
              title: zh ? '重命名' : 'Rename',
              subtitle: relPath,
              initialValue: ent.name || relPath.split('/').pop() || '',
              confirmLabel: zh ? '重命名' : 'Rename',
              onConfirm: async (newName) => {
                const baseDir = relPath.includes('/') ? relPath.slice(0, relPath.lastIndexOf('/')) : '';
                const newRel = baseDir ? `${baseDir}/${newName}` : newName;
                if (newRel === relPath) return;
                const r = await callWs('workspace-rename-entry', { repoRoot: state.root, oldRelPath: relPath, newRelPath: newRel });
                if (r?.ok) {
                  const tab = state.tabs.find((t) => t.relPath === relPath);
                  if (tab) {
                    tab.relPath = r.relPath;
                    tab.name = r.relPath.split('/').pop() || newName;
                    if (state.activeRel === relPath) state.activeRel = r.relPath;
                  }
                  await reloadTreeDir(baseDir);
                  renderWorkbench();
                }
              },
            }),
          },
          {
            label: zh ? '删除' : 'Delete',
            danger: true,
            onClick: () => openTreePromptModal({
              title: zh ? `确认删除${ent.isDir ? '文件夹' : '文件'}？` : `Delete ${ent.isDir ? 'folder' : 'file'}?`,
              subtitle: relPath,
              withInput: false,
              danger: true,
              confirmLabel: zh ? '删除' : 'Delete',
              onConfirm: async () => {
                const baseDir = relPath.includes('/') ? relPath.slice(0, relPath.lastIndexOf('/')) : '';
                const r = await callWs('workspace-delete-entry', { repoRoot: state.root, relPath });
                if (r?.ok) {
                  state.tabs = state.tabs.filter((t) => t.relPath !== relPath && !t.relPath.startsWith(`${relPath}/`));
                  if (state.activeRel === relPath || state.activeRel.startsWith(`${relPath}/`)) {
                    state.activeRel = state.tabs[0]?.relPath || '';
                  }
                  await reloadTreeDir(baseDir);
                  renderWorkbench();
                }
              },
            }),
          }
        );

        for (const it of items) {
          if (it.sep) {
            const sep = document.createElement('div');
            sep.className = 'ag-ide-ctx-sep';
            menu.appendChild(sep);
            continue;
          }
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ag-ide-code-ctx-item';
          if (it.primary) b.classList.add('is-primary');
          if (it.danger) b.classList.add('is-danger');
          b.textContent = it.label;
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            closeCodeCtxMenu();
            it.onClick();
          });
          menu.appendChild(b);
        }

        document.body.appendChild(menu);
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, x))}px`;
        menu.style.top = `${Math.max(8, Math.min(window.innerHeight - r.height - 8, y))}px`;
        codeCtxMenu = menu;
        document.addEventListener('mousedown', onCodeCtxOutside, true);
      }

      function renderEditableCode(container, cur) {
        container.textContent = '';
        const wrap = document.createElement('div');
        wrap.className = 'ag-ide-edit-wrap';
        const gutter = document.createElement('div');
        gutter.className = 'ag-ide-edit-gutter';
        const ta = document.createElement('textarea');
        ta.className = 'ag-ide-textarea';
        ta.spellcheck = false;
        ta.autocomplete = 'off';
        ta.value = typeof cur.draft === 'string' ? cur.draft : cur.content;

        const syncGutter = () => {
          const count = (ta.value || '').split('\n').length;
          let nums = '';
          for (let i = 1; i <= count; i++) nums += (i === 1 ? '' : '\n') + i;
          if (gutter.textContent !== nums) gutter.textContent = nums;
        };
        syncGutter();

        ta.addEventListener('scroll', () => {
          gutter.scrollTop = ta.scrollTop;
        });
        ta.addEventListener('input', () => {
          cur.draft = ta.value;
          const wasDirty = cur.dirty;
          cur.dirty = cur.draft !== cur.content;
          syncGutter();
          if (wasDirty !== cur.dirty) {
            const activeTab = drawerEl?.querySelector('.ag-ide-tab.is-active');
            if (activeTab) activeTab.classList.toggle('is-dirty', cur.dirty);
            const saveBtn = drawerEl?.querySelector('.ag-ide-save-btn');
            if (saveBtn) saveBtn.disabled = !cur.dirty;
          }
        });
        ta.addEventListener('keydown', (e) => {
          if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            e.stopPropagation();
            saveActiveTab();
            return;
          }
          if (e.key === 'Tab') {
            e.preventDefault();
            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            ta.value = `${ta.value.slice(0, start)}  ${ta.value.slice(end)}`;
            ta.selectionStart = ta.selectionEnd = start + 2;
            ta.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });

        wrap.appendChild(gutter);
        wrap.appendChild(ta);
        container.appendChild(wrap);
        setTimeout(() => { try { ta.focus(); } catch {} }, 20);
      }

      function renderWorkbench() {
        if (!drawerEl) return;
        renderTree();
        const tabsBar = drawerEl.querySelector('.ag-ide-tabs');
        const breadEl = drawerEl.querySelector('.ag-ide-breadcrumb');
        const metaEl = drawerEl.querySelector('.ag-ide-meta');
        const editBtn = drawerEl.querySelector('.ag-ide-edit-btn');
        const saveBtn = drawerEl.querySelector('.ag-ide-save-btn');
        const codeHost = drawerEl.querySelector('.ag-ide-code-scroll');
        if (!tabsBar || !codeHost) return;
        const zh = isZhIde();

        tabsBar.textContent = '';
        for (const t of state.tabs) {
          const tb = document.createElement('div');
          tb.className = 'ag-ide-tab';
          if (t.relPath === state.activeRel) tb.classList.add('is-active');
          if (t.dirty) tb.classList.add('is-dirty');
          tb.title = t.relPath;
          const [badgeTxt, badgeKind] = getFileBadge(t.name);
          const badge = document.createElement('span');
          badge.className = `ag-ide-badge ag-ide-badge-${badgeKind}`;
          badge.textContent = badgeTxt;
          const lbl = document.createElement('span');
          lbl.className = 'ag-ide-tab-lbl';
          lbl.textContent = t.name;
          const dot = document.createElement('span');
          dot.className = 'ag-ide-dirty-dot';
          const xBtn = document.createElement('button');
          xBtn.type = 'button';
          xBtn.className = 'ag-ide-tab-x';
          xBtn.appendChild(IDE_ICONS.close());
          xBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = state.tabs.indexOf(t);
            if (idx >= 0) state.tabs.splice(idx, 1);
            if (state.activeRel === t.relPath) {
              state.activeRel = state.tabs[Math.max(0, idx - 1)]?.relPath || '';
            }
            renderWorkbench();
          });
          tb.addEventListener('click', () => {
            state.activeRel = t.relPath;
            renderWorkbench();
          });
          tb.appendChild(badge);
          tb.appendChild(lbl);
          tb.appendChild(dot);
          tb.appendChild(xBtn);
          tabsBar.appendChild(tb);
        }

        const cur = state.tabs.find((t) => t.relPath === state.activeRel);
        if (!cur) {
          if (breadEl) breadEl.textContent = state.name || 'Workspace';
          if (metaEl) metaEl.textContent = '';
          if (editBtn) editBtn.hidden = true;
          if (saveBtn) saveBtn.hidden = true;
          codeHost.textContent = '';
          const empty = document.createElement('div');
          empty.className = 'ag-ide-empty-editor';
          empty.textContent = zh ? '从左侧项目树选择文件，支持语法高亮预览与编辑' : 'Select a file from the explorer to preview or edit';
          codeHost.appendChild(empty);
          return;
        }

        if (breadEl) breadEl.textContent = cur.relPath.split('/').join(' \u203A ');
        if (metaEl) metaEl.textContent = `${(cur.ext || 'text').toUpperCase()}  \u00B7  ${cur.lineCount} lines  \u00B7  ${formatBytes(cur.size)}`;
        const canEdit = !cur.binary && !cur.tooLarge;
        if (editBtn) {
          editBtn.hidden = !canEdit;
          editBtn.textContent = cur.editing ? (zh ? '预览' : 'Preview') : (zh ? '编辑' : 'Edit');
          editBtn.classList.toggle('is-active', Boolean(cur.editing));
        }
        if (saveBtn) {
          saveBtn.hidden = !canEdit || !cur.editing;
          saveBtn.textContent = zh ? '保存' : 'Save';
          saveBtn.disabled = !cur.dirty;
        }

        if (cur.binary) {
          codeHost.textContent = '';
          const msg = document.createElement('div');
          msg.className = 'ag-ide-empty-editor';
          msg.textContent = `Binary file (${formatBytes(cur.size)}) — preview not available`;
          codeHost.appendChild(msg);
          return;
        }
        if (cur.tooLarge) {
          codeHost.textContent = '';
          const msg = document.createElement('div');
          msg.className = 'ag-ide-empty-editor';
          msg.textContent = `File too large to preview (${formatBytes(cur.size)})`;
          codeHost.appendChild(msg);
          return;
        }
        if (cur.editing) {
          renderEditableCode(codeHost, cur);
        } else {
          renderCodeLines(codeHost, cur.content, cur.ext, cur.targetLine);
        }
      }

      function syncLayoutPush(widthPx) {
        const root = document.documentElement;
        if (!root) return;
        if (widthPx > 0) {
          root.setAttribute('data-ag-mini-ide-open', '1');
          root.style.setProperty('--ag-mini-ide-w', `${Math.round(widthPx)}px`);
        } else {
          root.removeAttribute('data-ag-mini-ide-open');
          root.style.removeProperty('--ag-mini-ide-w');
        }
      }

      function closeDrawer() {
        closeCodeCtxMenu();
        document.removeEventListener('keydown', onIdeKeydown, true);
        if (state.searchTimer) { clearTimeout(state.searchTimer); state.searchTimer = null; }
        state.searchQuery = '';
        state.searchResults = null;
        state.wide = false;
        syncLayoutPush(0);
        if (drawerEl) {
          drawerEl.remove();
          drawerEl = null;
        }
      }

      function onIdeKeydown(e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && drawerEl) {
          const cur = state.tabs.find((t) => t.relPath === state.activeRel);
          if (cur && cur.editing) {
            e.preventDefault();
            e.stopPropagation();
            saveActiveTab();
            return;
          }
        }
        if (e.key === 'Escape' && drawerEl) {
          if (codeCtxMenu) {
            e.preventDefault();
            e.stopPropagation();
            closeCodeCtxMenu();
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          closeDrawer();
        }
      }

      async function openDrawer(initialFile) {
        if (!drawerEl) {
          const savedW = Math.min(window.innerWidth - 60, Math.max(460, Number(localStorage.getItem(WIDTH_KEY)) || Math.round(window.innerWidth * 0.54)));
          const rootEl = document.createElement('div');
          rootEl.id = DRAWER_ID;
          rootEl.className = 'ag-ide-drawer';
          rootEl.setAttribute('data-ag-owned', '1');
          rootEl.setAttribute('data-ag-no-i18n', '');
          rootEl.setAttribute('translate', 'no');
          rootEl.style.width = `${savedW}px`;
          syncLayoutPush(savedW);

          const resizer = document.createElement('div');
          resizer.className = 'ag-ide-resizer';
          resizer.addEventListener('pointerdown', (ev) => {
            ev.preventDefault();
            const startX = ev.clientX;
            const startW = rootEl.getBoundingClientRect().width;
            resizer.classList.add('is-dragging');
            const onMove = (me) => {
              const maxW = Math.max(440, window.innerWidth - 520);
              const nw = Math.min(maxW, Math.max(440, Math.round(startW + (startX - me.clientX))));
              rootEl.style.width = `${nw}px`;
              if (!state.wide) syncLayoutPush(nw);
            };
            const onUp = () => {
              resizer.classList.remove('is-dragging');
              const finalW = Math.round(rootEl.getBoundingClientRect().width);
              try { localStorage.setItem(WIDTH_KEY, String(finalW)); } catch {}
              if (!state.wide) syncLayoutPush(finalW);
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
          });

          // Left Explorer pane
          const explorer = document.createElement('aside');
          explorer.className = 'ag-ide-explorer';

          const expHdr = document.createElement('div');
          expHdr.className = 'ag-ide-exp-hdr';
          const projName = document.createElement('span');
          projName.className = 'ag-ide-proj-name';
          projName.textContent = 'Workspace';
          const expActs = document.createElement('div');
          expActs.className = 'ag-ide-exp-acts';

          const refBtn = document.createElement('button');
          refBtn.type = 'button';
          refBtn.className = 'ag-ide-icon-btn';
          refBtn.title = 'Refresh Explorer';
          refBtn.appendChild(IDE_ICONS.refresh());
          refBtn.addEventListener('click', async () => {
            state.dirCache.clear();
            await loadDir('', true);
            for (const d of Array.from(state.expanded)) await loadDir(d, true);
            renderTree();
          });

          const colBtn = document.createElement('button');
          colBtn.type = 'button';
          colBtn.className = 'ag-ide-icon-btn';
          colBtn.title = 'Collapse All Folders';
          colBtn.appendChild(IDE_ICONS.collapse());
          colBtn.addEventListener('click', () => {
            state.expanded.clear();
            renderTree();
          });

          expActs.appendChild(refBtn);
          expActs.appendChild(colBtn);
          expHdr.appendChild(projName);
          expHdr.appendChild(expActs);

          const searchBox = document.createElement('div');
          searchBox.className = 'ag-ide-search-wrap';
          const searchInput = document.createElement('input');
          searchInput.type = 'text';
          searchInput.className = 'ag-ide-search-input';
          searchInput.placeholder = 'Filter files...';
          searchInput.autocomplete = 'off';
          searchInput.spellcheck = false;
          searchInput.addEventListener('input', () => {
            state.searchQuery = searchInput.value;
            if (state.searchTimer) clearTimeout(state.searchTimer);
            if (!state.searchQuery.trim()) {
              state.searchResults = null;
              renderTree();
              return;
            }
            state.searchTimer = setTimeout(async () => {
              const ctx = readProjectContext();
              const res = await callWs('workspace-search', {
                repoRoot: state.root,
                projectName: ctx.projectName,
                title: ctx.title,
                query: state.searchQuery,
              });
              state.searchResults = res && res.ok ? res.matches : [];
              renderTree();
            }, 120);
          });
          searchBox.appendChild(searchInput);

          const tree = document.createElement('div');
          tree.className = 'ag-ide-tree';

          explorer.appendChild(expHdr);
          explorer.appendChild(searchBox);
          explorer.appendChild(tree);

          // Right Editor pane
          const editor = document.createElement('section');
          editor.className = 'ag-ide-editor';

          const topBar = document.createElement('div');
          topBar.className = 'ag-ide-topbar';
          const toggleTreeBtn = document.createElement('button');
          toggleTreeBtn.type = 'button';
          toggleTreeBtn.className = 'ag-ide-icon-btn ag-ide-tree-toggle';
          toggleTreeBtn.title = 'Toggle Explorer Sidebar';
          toggleTreeBtn.appendChild(IDE_ICONS.sidebar());
          toggleTreeBtn.addEventListener('click', () => {
            state.treeCollapsed = !state.treeCollapsed;
            explorer.hidden = state.treeCollapsed;
          });

          const tabs = document.createElement('div');
          tabs.className = 'ag-ide-tabs';

          const winActs = document.createElement('div');
          winActs.className = 'ag-ide-win-acts';
          const wideBtn = document.createElement('button');
          wideBtn.type = 'button';
          wideBtn.className = 'ag-ide-icon-btn';
          wideBtn.title = 'Toggle Full Width';
          wideBtn.appendChild(IDE_ICONS.expand());
          wideBtn.addEventListener('click', () => {
            state.wide = !state.wide;
            rootEl.classList.toggle('is-wide', state.wide);
            if (state.wide) syncLayoutPush(0);
            else syncLayoutPush(Math.round(rootEl.getBoundingClientRect().width));
          });
          const closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'ag-ide-icon-btn';
          closeBtn.title = 'Close (Esc)';
          closeBtn.appendChild(IDE_ICONS.close());
          closeBtn.addEventListener('click', closeDrawer);
          winActs.appendChild(wideBtn);
          winActs.appendChild(closeBtn);

          topBar.appendChild(toggleTreeBtn);
          topBar.appendChild(tabs);
          topBar.appendChild(winActs);

          const subBar = document.createElement('div');
          subBar.className = 'ag-ide-subbar';
          const bread = document.createElement('span');
          bread.className = 'ag-ide-breadcrumb';
          const subRight = document.createElement('div');
          subRight.className = 'ag-ide-subright';
          const saveStatus = document.createElement('span');
          saveStatus.className = 'ag-ide-save-status';
          saveStatus.hidden = true;
          const editBtn = document.createElement('button');
          editBtn.type = 'button';
          editBtn.className = 'ag-ide-pill-btn ag-ide-edit-btn';
          editBtn.hidden = true;
          editBtn.addEventListener('click', () => {
            const cur = state.tabs.find((t) => t.relPath === state.activeRel);
            if (!cur || cur.binary || cur.tooLarge) return;
            cur.editing = !cur.editing;
            if (cur.editing && typeof cur.draft !== 'string') cur.draft = cur.content;
            renderWorkbench();
          });
          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'ag-ide-pill-btn ag-ide-save-btn';
          saveBtn.title = 'Save (Cmd+S)';
          saveBtn.hidden = true;
          saveBtn.addEventListener('click', saveActiveTab);
          const meta = document.createElement('span');
          meta.className = 'ag-ide-meta';
          const copyCodeBtn = document.createElement('button');
          copyCodeBtn.type = 'button';
          copyCodeBtn.className = 'ag-ide-pill-btn ag-ide-copy-code-btn';
          copyCodeBtn.textContent = isZhIde() ? '复制代码' : 'Copy Code';
          copyCodeBtn.title = isZhIde() ? '一键复制当前文件完整代码（无行号）' : 'Copy full file code (no line numbers)';
          let copyCodeTimer = null;
          copyCodeBtn.addEventListener('click', () => {
            const cur = state.tabs.find((t) => t.relPath === state.activeRel);
            if (!cur || cur.binary) return;
            const text = cur.editing && typeof cur.draft === 'string' ? cur.draft : (cur.content || '');
            navigator.clipboard?.writeText?.(text).then(() => {
              copyCodeBtn.textContent = isZhIde() ? '已复制 ✓' : 'Copied ✓';
              clearTimeout(copyCodeTimer);
              copyCodeTimer = setTimeout(() => {
                copyCodeBtn.textContent = isZhIde() ? '复制代码' : 'Copy Code';
              }, 1400);
            }).catch(() => {});
          });
          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'ag-ide-icon-btn';
          copyBtn.title = isZhIde() ? '复制相对路径' : 'Copy Relative Path';
          copyBtn.appendChild(IDE_ICONS.copy());
          copyBtn.addEventListener('click', () => {
            const cur = state.tabs.find((t) => t.relPath === state.activeRel);
            if (cur?.relPath) navigator.clipboard?.writeText?.(cur.relPath).catch(() => {});
          });
          subRight.appendChild(saveStatus);
          subRight.appendChild(editBtn);
          subRight.appendChild(saveBtn);
          subRight.appendChild(copyCodeBtn);
          subRight.appendChild(meta);
          subRight.appendChild(copyBtn);
          subBar.appendChild(bread);
          subBar.appendChild(subRight);

          const codeScroll = document.createElement('div');
          codeScroll.className = 'ag-ide-code-scroll';
          codeScroll.addEventListener('contextmenu', (ev) => {
            const cur = state.tabs.find((t) => t.relPath === state.activeRel);
            if (!cur) return;
            ev.preventDefault();
            ev.stopPropagation();
            openCodeCtxMenu(ev.clientX, ev.clientY, cur);
          });

          editor.appendChild(topBar);
          editor.appendChild(subBar);
          editor.appendChild(codeScroll);

          rootEl.appendChild(resizer);
          rootEl.appendChild(explorer);
          rootEl.appendChild(editor);
          document.body.appendChild(rootEl);
          drawerEl = rootEl;
          document.addEventListener('keydown', onIdeKeydown, true);
        }

        // Refresh workspace root if project switched
        const ctx = initialFile?.projectName
          ? { projectName: initialFile.projectName, title: '' }
          : readProjectContext();
        const probe = await callWs('workspace-tree', {
          repoRoot: '',
          projectName: ctx.projectName,
          title: ctx.title,
          relDir: '',
          includeGit: true,
        });
        if (probe && probe.ok) {
          if (probe.root !== state.root) {
            state.root = probe.root;
            state.name = probe.name;
            state.expanded.clear();
            state.dirCache.clear();
          }
          state.dirCache.set('', probe.entries || []);
        }
        renderWorkbench();
        if (initialFile && (initialFile.relPath || initialFile.absPath)) {
          await openFile(initialFile.relPath || '', initialFile);
        }
      }

      const TERM_BTN_ID = 'ag-quick-terminal-btn';
      const SHELL_TITLE_RE = /^(zsh|bash|sh|fish|pwsh|powershell|cmd|terminal|终端)$/i;

      function getAuxRightPane() {
        const split = document.querySelector('[data-testid="aux-pane-split"]');
        return split ? split.lastElementChild : null;
      }

      function findExistingTerminalTab(pane) {
        if (!pane) return null;
        const btns = Array.from(pane.querySelectorAll('button'));
        return btns.find((b) => {
          const t = (b.title || b.textContent || '').trim();
          return SHELL_TITLE_RE.test(t) && !b.getAttribute('aria-label')?.startsWith('Close ');
        }) || null;
      }

      function isTerminalCurrentlyVisible(pane) {
        if (!pane) return false;
        const ctrl = pane.querySelector('[data-testid^="aux-terminal-"]');
        if (ctrl && ctrl.getBoundingClientRect().width > 0) return true;
        return false;
      }

      function findNewTabTerminalOption(pane) {
        const scope = pane || document;
        const btns = Array.from(scope.querySelectorAll('button, [role="menuitem"], [role="option"]'));
        return btns.find((b) => {
          const txt = (b.textContent || '').trim();
          return (txt === 'Terminal' || txt === '终端') && b.getBoundingClientRect().height > 0;
        }) || null;
      }

      async function toggleQuickTerminal() {
        const auxBtn = document.querySelector('[data-testid="toggle-aux-sidebar"]');
        if (!auxBtn) return;
        const isOpen = auxBtn.getAttribute('aria-expanded') === 'true';
        let pane = getAuxRightPane();

        // Case 1: Aux pane is already open and showing terminal -> collapse it
        if (isOpen && isTerminalCurrentlyVisible(pane)) {
          auxBtn.click();
          return;
        }

        // Case 2: Aux pane is closed -> expand it first
        if (!isOpen) {
          auxBtn.click();
          await new Promise((r) => setTimeout(r, 150));
          pane = getAuxRightPane();
          if (isTerminalCurrentlyVisible(pane)) return;
        }

        // Case 3: Existing terminal tab exists -> switch to it
        const existingTab = findExistingTerminalTab(pane);
        if (existingTab) {
          existingTab.click();
          return;
        }

        // Case 4: Check if "Terminal" launcher option is already visible (new tab page open)
        let termOpt = findNewTabTerminalOption(pane);
        if (!termOpt) {
          const newTabBtn = pane?.querySelector('[data-testid="side-panel-new-tab-button"]') || document.querySelector('[data-testid="side-panel-new-tab-button"]');
          if (newTabBtn) {
            newTabBtn.click();
            await new Promise((r) => setTimeout(r, 140));
            pane = getAuxRightPane();
            termOpt = findNewTabTerminalOption(pane);
          }
        }
        if (termOpt) {
          termOpt.click();
        }
      }

      const IS_MAC_IDE = /mac|darwin/i.test(String(navigator?.userAgentData?.platform || navigator?.platform || navigator?.userAgent || '')) && !/win/i.test(String(navigator?.userAgentData?.platform || navigator?.platform || navigator?.userAgent || ''));
      const MOD_KEY_LABEL = IS_MAC_IDE ? 'Cmd' : 'Ctrl';
      const revealLabel = (zh) => (IS_MAC_IDE ? (zh ? '在访达中显示' : 'Reveal in Finder') : (zh ? '在资源管理器中显示' : 'Reveal in Explorer'));

      function ensureTopBarButton() {
        const directToolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
        const fallbackToggle = directToolbar ? null : document.querySelector('[data-testid="toggle-aux-sidebar"],[data-testid="toggle-maximize-pane"]');
        const toolbar = directToolbar || fallbackToggle?.parentElement || document.querySelector('[data-testid="title-menu-bar"]');
        if (!toolbar) return;
        let btn = document.getElementById(BTN_ID);
        if (!btn) {
          btn = document.createElement('button');
          btn.id = BTN_ID;
          btn.type = 'button';
          btn.className = 'ag-mini-ide-btn';
          const ideTip = isZhIde() ? `内置 IDE 工作台 (${MOD_KEY_LABEL}+Shift+E)` : `Built-in IDE (${MOD_KEY_LABEL}+Shift+E)`;
          btn.setAttribute('data-ag-tip', ideTip);
          btn.setAttribute('aria-label', ideTip);
          btn.setAttribute('data-ag-owned', '1');
          btn.setAttribute('data-ag-no-i18n', '');
          btn.appendChild(IDE_ICONS.files());
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (drawerEl) closeDrawer();
            else openDrawer();
          });
        }
        let termBtn = document.getElementById(TERM_BTN_ID);
        if (!termBtn) {
          termBtn = document.createElement('button');
          termBtn.id = TERM_BTN_ID;
          termBtn.type = 'button';
          termBtn.className = 'ag-mini-ide-btn ag-quick-term-btn';
          const termTip = isZhIde()
            ? '终端 (Ctrl+` / 右键外部终端)'
            : 'Terminal (Ctrl+` / Right-click external)';
          termBtn.setAttribute('data-ag-tip', termTip);
          termBtn.setAttribute('aria-label', termTip);
          termBtn.setAttribute('data-ag-owned', '1');
          termBtn.setAttribute('data-ag-no-i18n', '');
          termBtn.appendChild(IDE_ICONS.terminal());
          termBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleQuickTerminal();
          });
          termBtn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const ctx = readProjectContext();
            callWs('workspace-open-external-terminal', {
              repoRoot: state.root,
              projectName: ctx.projectName,
              title: ctx.title,
            });
          });
        }
        const branchPill = document.getElementById('ag-git-branch-pill');
        const refNode = branchPill && branchPill.parentElement === toolbar ? branchPill : toolbar.firstChild;
        if (btn.parentElement !== toolbar) {
          toolbar.insertBefore(btn, refNode);
        }
        if (termBtn.parentElement !== toolbar) {
          toolbar.insertBefore(termBtn, btn.nextSibling);
        }
      }

      function isMiniIdeEnabled() {
        return document.documentElement?.getAttribute?.('data-ag-cs-mini-ide') !== 'off';
      }

      function isQuickTermEnabled() {
        return document.documentElement?.getAttribute?.('data-ag-cs-quick-term') !== 'off';
      }

      // Keyboard shortcuts: Cmd+Shift+E (Mini IDE), Ctrl+` or Cmd+J (Toggle Terminal), Cmd+A (Select only code in Mini IDE or right preview pane)
      const onGlobalShortcut = (e) => {
        if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'a') {
          const ae = document.activeElement;
          const inEditable = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable);
          if (!inEditable) {
            const sel = window.getSelection();
            // 1) Inside Mini IDE drawer -> select only .ag-ide-code-scroll
            if (drawerEl && drawerEl.isConnected) {
              const inDrawer =
                drawerEl.contains(ae) ||
                drawerEl.matches(':hover') ||
                (sel?.anchorNode && drawerEl.contains(sel.anchorNode));
              if (inDrawer) {
                const codeScroll = drawerEl.querySelector('.ag-ide-code-scroll');
                if (codeScroll && sel) {
                  e.preventDefault();
                  e.stopPropagation();
                  const range = document.createRange();
                  range.selectNodeContents(codeScroll);
                  sel.removeAllRanges();
                  sel.addRange(range);
                  return;
                }
              }
            }
            // 2) Inside Antigravity right auxiliary file preview pane -> select only preview content, never chat
            const auxPane = getAuxRightPane();
            if (auxPane && auxPane.isConnected && auxPane.getBoundingClientRect().width > 40) {
              const inAux =
                auxPane.contains(ae) ||
                auxPane.matches(':hover') ||
                (sel?.anchorNode && auxPane.contains(sel.anchorNode));
              if (inAux && sel) {
                const targetEl =
                  auxPane.querySelector('[data-testid="artifact-view"] pre, [data-testid="artifact-view"], .cm-content, pre, code') ||
                  auxPane;
                e.preventDefault();
                e.stopPropagation();
                const range = document.createRange();
                range.selectNodeContents(targetEl);
                sel.removeAllRanges();
                sel.addRange(range);
                return;
              }
            }
          }
        }
        if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
          if (!isMiniIdeEnabled()) return;
          e.preventDefault();
          e.stopPropagation();
          if (drawerEl) closeDrawer();
          else openDrawer();
          return;
        }
        if (
          (e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'Backquote' || e.key === '`')) ||
          ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'j')
        ) {
          if (!isQuickTermEnabled()) return;
          e.preventDefault();
          e.stopPropagation();
          toggleQuickTerminal();
        }
      };

      const attrMo = new MutationObserver(() => {
        if (!isMiniIdeEnabled() && drawerEl) closeDrawer();
      });
      if (document.documentElement) {
        attrMo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ag-cs-mini-ide'] });
      }

      // Inject "Show in Built-in IDE" into sidebar Project Options dropdown menu
      let lastMenuProjectName = '';
      const onProjectOptsClick = (e) => {
        const btn = e.target?.closest?.('button[aria-label]');
        if (!btn) return;
        const lbl = btn.getAttribute('aria-label') || '';
        if (!/项目选项|Project options/i.test(lbl)) return;
        const wrap = btn.closest('.group\\/headerbtn') || btn.parentElement?.parentElement;
        const hdr = wrap?.querySelector?.('[data-testid="project-header"]');
        if (hdr) lastMenuProjectName = (hdr.textContent || '').trim();
      };

      function injectProjectMenuItem() {
        if (!isMiniIdeEnabled()) return;
        const menus = document.querySelectorAll('[role="menu"].agy-overlay');
        for (const menu of menus) {
          if (menu.querySelector('[data-ag-ide-proj-item="1"]')) continue;
          const items = Array.from(menu.querySelectorAll('[role="menuitem"]'));
          const hasDeleteProj = items.some((el) => /Delete Project|删除项目|刪除專案/i.test((el.textContent || '').trim()));
          if (!hasDeleteProj) continue;
          const revealItem = items.find((el) =>
            /Reveal in Finder|Reveal in Explorer|Reveal in File Manager|在访达中显示|在訪達中顯示|在资源管理器中显示/i.test((el.textContent || '').trim())
          );
          if (!revealItem) continue;
          const item = document.createElement('div');
          item.className = revealItem.className;
          item.setAttribute('role', 'menuitem');
          item.setAttribute('tabindex', '-1');
          item.setAttribute('data-ag-ide-proj-item', '1');
          item.setAttribute('data-ag-owned', '1');
          item.setAttribute('data-ag-no-i18n', '');
          const icon = mkSvg(16, [
            ['path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z' }],
          ]);
          icon.style.color = '#6C8EC9';
          item.appendChild(icon);
          const menuIsZh = /[\u4e00-\u9fff]/.test((revealItem.textContent || '').trim());
          item.appendChild(document.createTextNode(menuIsZh ? '在内置 IDE 中显示' : 'Show in Built-in IDE'));
          item.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            openDrawer(lastMenuProjectName ? { projectName: lastMenuProjectName } : undefined);
          });
          revealItem.parentElement?.insertBefore(item, revealItem.nextSibling);
        }
      }

      ensureTopBarButton();
      setTimeout(ensureTopBarButton, 500);
      setTimeout(ensureTopBarButton, 1800);
      btnMo = new MutationObserver(() => {
        if (!document.getElementById(BTN_ID) || !document.getElementById(TERM_BTN_ID)) ensureTopBarButton();
        injectProjectMenuItem();
      });
      if (document.body) btnMo.observe(document.body, { childList: true, subtree: true });
      document.addEventListener('keydown', onGlobalShortcut, true);
      // Right-click menu on "Files Edited" summary card rows ([data-testid="changed-files-card-file"])
      const onChangedFileContextMenu = (e) => {
        const row = e.target?.closest?.('[data-testid="changed-files-card-file"]');
        if (!row) return;
        const nameEl = row.querySelector('span.truncate') || row.children?.[1];
        const dirEl = row.children?.[2];
        const fileName = (nameEl?.textContent || '').trim();
        const dirText = (dirEl?.textContent || '').trim();
        if (!fileName) return;
        e.preventDefault();
        e.stopPropagation();
        closeCodeCtxMenu();
        const zh = isZhIde();
        const normDir = dirText.replace(/\\/g, '/').replace(/\/+$/, '');
        const absPath = normDir.startsWith('/') || /^[A-Za-z]:\//.test(normDir)
          ? `${normDir}/${fileName}`
          : (state.root ? `${state.root.replace(/\/+$/, '')}/${normDir ? `${normDir}/` : ''}${fileName}` : `${normDir ? `${normDir}/` : ''}${fileName}`);
        const normRoot = state.root ? state.root.replace(/\\/g, '/').replace(/\/+$/, '') : '';
        const relPath = normRoot && absPath.startsWith(`${normRoot}/`)
          ? absPath.slice(normRoot.length + 1)
          : (normDir && !normDir.startsWith('/') ? `${normDir}/${fileName}` : fileName);
        const menu = document.createElement('div');
        menu.id = 'ag-ide-code-ctx-menu';
        menu.className = 'ag-ide-code-ctx-menu';
        menu.setAttribute('data-ag-owned', '1');
        menu.setAttribute('data-ag-no-i18n', '');
        const items = [
          {
            label: zh ? '在内置 IDE 中显示' : 'Show in Built-in IDE',
            primary: true,
            onClick: () => openDrawer({ absPath, relPath, reveal: true }),
          },
          {
            label: zh ? '在访达中显示' : 'Reveal in Finder',
            onClick: () => callWs('workspace-reveal-path', { repoRoot: state.root || normDir, relPath }),
          },
          { sep: true },
          {
            label: zh ? `引入到对话 (@${relPath})` : `Add to Chat (@${relPath})`,
            onClick: () => insertTextIntoComposer(`@${relPath} `),
          },
          {
            label: zh ? '复制绝对路径' : 'Copy Path',
            onClick: () => navigator.clipboard?.writeText?.(absPath).catch(() => {}),
          },
          {
            label: zh ? '复制相对路径' : 'Copy Relative Path',
            onClick: () => navigator.clipboard?.writeText?.(relPath).catch(() => {}),
          },
        ];
        for (const it of items) {
          if (it.sep) {
            const sep = document.createElement('div');
            sep.className = 'ag-ide-ctx-sep';
            menu.appendChild(sep);
            continue;
          }
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ag-ide-code-ctx-item';
          if (it.primary) b.classList.add('is-primary');
          b.textContent = it.label;
          b.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            closeCodeCtxMenu();
            it.onClick();
          });
          menu.appendChild(b);
        }
        document.body.appendChild(menu);
        const r = menu.getBoundingClientRect();
        menu.style.left = `${Math.max(8, Math.min(window.innerWidth - r.width - 8, e.clientX))}px`;
        menu.style.top = `${Math.max(8, Math.min(window.innerHeight - r.height - 8, e.clientY))}px`;
        codeCtxMenu = menu;
        document.addEventListener('mousedown', onCodeCtxOutside, true);
      };

      const onMiniIdeCopy = (e) => {
        if (!drawerEl || !drawerEl.isConnected) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;
        const codeScroll = drawerEl.querySelector('.ag-ide-code-scroll');
        if (!codeScroll) return;
        const range = sel.getRangeAt(0);
        if (!codeScroll.contains(range.commonAncestorContainer)) return;
        const frag = range.cloneContents();
        frag.querySelectorAll('.ag-ide-gutter').forEach((g) => g.remove());
        const lines = frag.querySelectorAll('.ag-ide-code-line');
        const text = lines.length
          ? Array.from(lines).map((l) => l.textContent || '').join('\n')
          : (frag.textContent || '');
        if (e.clipboardData) {
          e.preventDefault();
          e.clipboardData.setData('text/plain', text);
        }
      };

      // Extract file path from clickable chat file pills or "Files Edited" card rows
      function extractChatFileTarget(target) {
        if (!target || typeof target.closest !== 'function') return null;
        if (drawerEl && drawerEl.contains(target)) return null;
        const cfRow = target.closest('[data-testid="changed-files-card-file"]');
        if (cfRow) {
          const nameEl = cfRow.querySelector('span.truncate') || cfRow.children?.[1];
          const dirEl = cfRow.children?.[2];
          const fileName = (nameEl?.textContent || '').trim();
          const dirText = (dirEl?.textContent || '').trim().replace(/\\/g, '/').replace(/\/+$/, '');
          if (!fileName) return null;
          const absPath = dirText.startsWith('/') || /^[A-Za-z]:\//.test(dirText)
            ? `${dirText}/${fileName}`
            : (state.root ? `${state.root.replace(/\/+$/, '')}/${dirText ? `${dirText}/` : ''}${fileName}` : `${dirText ? `${dirText}/` : ''}${fileName}`);
          const normRoot = state.root ? state.root.replace(/\\/g, '/').replace(/\/+$/, '') : '';
          const relPath = normRoot && absPath.startsWith(`${normRoot}/`)
            ? absPath.slice(normRoot.length + 1)
            : (dirText && !dirText.startsWith('/') ? `${dirText}/${fileName}` : fileName);
          return { absPath, relPath };
        }
        const pill = target.closest('[data-uri^="file://"], a[href^="file://"], .ag-omni-autolink[data-omni-path]');
        if (!pill) return null;
        const raw = pill.getAttribute('data-uri') || pill.getAttribute('href') || pill.getAttribute('data-omni-path') || '';
        if (!raw) return null;
        let clean = raw.replace(/#.*$/, '').replace(/\?.*$/, '');
        if (/^file:\/\//i.test(clean)) {
          try { clean = decodeURIComponent(clean.replace(/^file:\/\//i, '')); } catch { clean = clean.replace(/^file:\/\//i, ''); }
        }
        if (/^\/[A-Za-z]:\//.test(clean)) clean = clean.slice(1);
        const normRoot = state.root ? state.root.replace(/\\/g, '/').replace(/\/+$/, '') : '';
        const relPath = normRoot && clean.startsWith(`${normRoot}/`) ? clean.slice(normRoot.length + 1) : '';
        return { absPath: clean, relPath };
      }

      const syntheticFileClicks = new WeakSet();
      let pendingFileClickTimer = null;
      let lastFileClickTarget = null;
      let lastFileClickAt = 0;

      const onChatFileClick = (e) => {
        if (syntheticFileClicks.has(e)) return;
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (!isMiniIdeEnabled()) return;
        const clickIde = document.documentElement?.getAttribute?.('data-ag-cs-file-click-ide') === 'on';
        const dblIde = document.documentElement?.getAttribute?.('data-ag-cs-file-dblclick-ide') !== 'off';
        if (!clickIde && !dblIde) return;
        const info = extractChatFileTarget(e.target);
        if (!info || !info.absPath) return;

        // Single-click directly opens Built-in IDE (zero delay)
        if (clickIde) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          clearTimeout(pendingFileClickTimer);
          pendingFileClickTimer = null;
          openDrawer({ absPath: info.absPath, relPath: info.relPath, reveal: true });
          return;
        }

        // Double-click mode: intercept click #1 briefly so double-click NEVER triggers host single-click preview
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const now = Date.now();
        const hostEl = e.target?.closest?.('[data-testid="changed-files-card-file"], [data-uri^="file://"], a[href^="file://"], .ag-omni-autolink[data-omni-path]') || e.target;
        const isSecondClick = (e.detail >= 2) || (lastFileClickTarget === hostEl && now - lastFileClickAt < 300);
        if (isSecondClick) {
          clearTimeout(pendingFileClickTimer);
          pendingFileClickTimer = null;
          lastFileClickTarget = null;
          lastFileClickAt = 0;
          openDrawer({ absPath: info.absPath, relPath: info.relPath, reveal: true });
          return;
        }

        lastFileClickTarget = hostEl;
        lastFileClickAt = now;
        clearTimeout(pendingFileClickTimer);
        const clickX = e.clientX;
        const clickY = e.clientY;
        pendingFileClickTimer = setTimeout(() => {
          pendingFileClickTimer = null;
          lastFileClickTarget = null;
          if (!hostEl || !hostEl.isConnected) return;
          const syn = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
            detail: 1,
            clientX: clickX,
            clientY: clickY,
            button: 0,
          });
          syntheticFileClicks.add(syn);
          hostEl.dispatchEvent(syn);
        }, 230);
      };

      const onChatFileDblClick = (e) => {
        if (e.button !== 0) return;
        if (!isMiniIdeEnabled()) return;
        const dblIde = document.documentElement?.getAttribute?.('data-ag-cs-file-dblclick-ide') !== 'off';
        if (!dblIde) return;
        const info = extractChatFileTarget(e.target);
        if (!info || !info.absPath) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        clearTimeout(pendingFileClickTimer);
        pendingFileClickTimer = null;
      };

      document.addEventListener('pointerdown', onProjectOptsClick, true);
      document.addEventListener('click', onProjectOptsClick, true);
      window.addEventListener('click', onChatFileClick, true);
      window.addEventListener('dblclick', onChatFileDblClick, true);
      document.addEventListener('contextmenu', onChangedFileContextMenu, true);
      document.addEventListener('copy', onMiniIdeCopy, true);

      window.__agOpenMiniIde = openDrawer;
      window.__agToggleQuickTerminal = toggleQuickTerminal;
      window.__agMiniIdeDestroy = () => {
        clearTimeout(pendingFileClickTimer);
        closeDrawer();
        if (btnMo) { btnMo.disconnect(); btnMo = null; }
        attrMo.disconnect();
        document.removeEventListener('keydown', onGlobalShortcut, true);
        document.removeEventListener('pointerdown', onProjectOptsClick, true);
        document.removeEventListener('click', onProjectOptsClick, true);
        window.removeEventListener('click', onChatFileClick, true);
        window.removeEventListener('dblclick', onChatFileDblClick, true);
        document.removeEventListener('contextmenu', onChangedFileContextMenu, true);
        document.removeEventListener('copy', onMiniIdeCopy, true);
        document.getElementById(BTN_ID)?.remove();
        document.getElementById(TERM_BTN_ID)?.remove();
      };
    })();
  }

  // === Better Antigravity (jiaxingxing) — Multi-Image Paste & Drag-Drop Folder to Add Project ===
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    try { window.__agInputEnhancementsDestroy?.(); } catch {}
    (() => {
      const syntheticPasteEvents = new WeakSet();
      const DROP_OVERLAY_ID = 'ag-ba-folder-drop-overlay';
      let dropOverlayEl = null;
      let dragDepth = 0;

      function isZhHost() {
        const sbTxt = (
          document.querySelector('[data-testid="new-conversation-button"]')?.textContent ||
          document.querySelector('[data-testid="settings-button"]')?.textContent ||
          ''
        ).trim();
        if (sbTxt) return /[\u4e00-\u9fff]/.test(sbTxt);
        return String(document.documentElement?.lang || navigator.language || '').toLowerCase().startsWith('zh');
      }

      // 1) Multi-image paste support in composer (avoid duplicate read across files & items)
      const onComposerPaste = (e) => {
        if (syntheticPasteEvents.has(e)) return;
        const box = e.target?.closest?.('[data-testid="agent-input-box"]');
        if (!box || !e.clipboardData) return;
        const imgFiles = [];
        const seen = new Set();
        const addFile = (f) => {
          if (!f || !String(f.type || '').startsWith('image/')) return;
          const sig = `${f.name || ''}:${f.size || 0}:${f.type || ''}`;
          if (seen.has(sig)) return;
          seen.add(sig);
          imgFiles.push(f);
        };
        const rawFiles = e.clipboardData.files ? Array.from(e.clipboardData.files) : [];
        if (rawFiles.length > 0) {
          for (const f of rawFiles) addFile(f);
        } else if (e.clipboardData.items && e.clipboardData.items.length) {
          for (const it of Array.from(e.clipboardData.items)) {
            if (it.kind === 'file' && String(it.type || '').startsWith('image/')) {
              try { addFile(it.getAsFile()); } catch {}
            }
          }
        }
        if (imgFiles.length < 2) return;
        e.preventDefault();
        e.stopPropagation();
        const target = e.target;
        imgFiles.forEach((file, idx) => {
          setTimeout(() => {
            try {
              const dt = new DataTransfer();
              dt.items.add(file);
              const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
              syntheticPasteEvents.add(ev);
              target.dispatchEvent(ev);
            } catch {}
          }, idx * 95);
        });
      };

      // 1b) Instant host-i18n scan when opening "New Project" popover
      const onAddProjectBtnClick = (e) => {
        const btn = e.target?.closest?.('[data-testid="sidebar-add-project-button"]');
        if (!btn) return;
        const scan = () => { try { window.__agPrismHostI18n?.scan?.(); } catch {} };
        requestAnimationFrame(scan);
        setTimeout(scan, 35);
        setTimeout(scan, 120);
      };

      let toastTimer = null;
      function showBriefToast(msg) {
        if (!msg) return;
        let el = document.getElementById('ag-ba-brief-toast');
        if (!el) {
          el = document.createElement('div');
          el.id = 'ag-ba-brief-toast';
          el.className = 'ag-ba-brief-toast';
          el.setAttribute('data-ag-owned', '1');
          el.setAttribute('data-ag-no-i18n', '');
          document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          if (el) el.style.opacity = '0';
          setTimeout(() => el?.remove(), 220);
        }, 2600);
      }

      function normalizeFsPath(p) {
        let s = String(p || '').trim();
        if (!s) return '';
        if (s.startsWith('file://')) {
          try { s = decodeURIComponent(s.replace(/^file:\/\//i, '')); } catch { s = s.replace(/^file:\/\//i, ''); }
        }
        s = s.replace(/\\/g, '/').replace(/\/+$/, '');
        if (/^\/[A-Za-z]:\//.test(s)) s = s.slice(1);
        return s.toLowerCase();
      }

      function findExistingProjectByPath(rawPath) {
        const target = normalizeFsPath(rawPath);
        if (!target) return null;
        const base = target.split('/').filter(Boolean).pop() || '';
        const snap = window.__agPrismMetricsBridge?.getLatestSnapshot?.() || window.__agPrismMetricsLast;
        const convs = Array.isArray(snap?.conversations) ? snap.conversations : [];
        const knownPaths = new Set();
        for (const c of convs) {
          const ws = Array.isArray(c?.workspaces) ? c.workspaces : [];
          for (const w of ws) {
            const u = typeof w === 'string' ? w : (w?.workspaceFolderAbsoluteUri || w?.gitRootAbsoluteUri || w?.uri || w?.path || '');
            const np = normalizeFsPath(u);
            if (np) knownPaths.add(np);
          }
        }
        if (knownPaths.has(target)) return base || target;
        const headers = Array.from(document.querySelectorAll('[data-testid="project-header"]'));
        for (const h of headers) {
          const lbl = String(h.getAttribute('data-project-label') || h.textContent || '').trim();
          if (!lbl) continue;
          const low = lbl.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
          if (low.includes('/') && target.endsWith('/' + low)) return lbl;
          if (low === base) {
            const hasDifferentKnown = Array.from(knownPaths).some((kp) => kp.endsWith('/' + base) && kp !== target);
            if (!hasDifferentKnown) return lbl;
          }
        }
        return null;
      }

      // 2) Drag-and-drop folder onto left sidebar OR inside "Create Project" dialog
      function getSidebarPane() {
        return document.querySelector('[data-testid="sidebar-split"] > div:first-child');
      }

      function findCreateProjectDialog() {
        const dlgs = Array.from(document.querySelectorAll('[role="dialog"]'));
        for (let i = dlgs.length - 1; i >= 0; i--) {
          const dlg = dlgs[i];
          const addBtn = Array.from(dlg.querySelectorAll('button')).find((b) =>
            /添加文件夹|Add Folder/i.test((b.textContent || '').trim())
          );
          if (addBtn) return { dlg, addBtn };
        }
        return null;
      }

      function findOnAddFolderFn(addBtn) {
        if (!addBtn) return null;
        const fk = Object.keys(addBtn).find((k) => k.startsWith('__reactFiber'));
        let cur = fk ? addBtn[fk] : null;
        for (let i = 0; i < 14 && cur; i++, cur = cur.return) {
          if (typeof cur.memoizedProps?.onAddFolder === 'function') {
            return cur.memoizedProps.onAddFolder;
          }
        }
        return null;
      }

      function extractDroppedPaths(dataTransfer) {
        const files = Array.from(dataTransfer?.files || []);
        const items = Array.from(dataTransfer?.items || []);
        const getPath = window.electronNative?.getPathForFile;
        const paths = [];
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          let p = '';
          try {
            if (typeof getPath === 'function') p = getPath(f) || '';
          } catch {}
          if (!p && typeof f.path === 'string') p = f.path;
          if (!p) continue;
          try {
            const entry = items[i]?.webkitGetAsEntry?.();
            if (entry && entry.isFile) {
              const parent = p.replace(/[\\/][^\\/]+$/, '');
              if (parent) p = parent;
            }
          } catch {}
          if (p && !paths.includes(p)) paths.push(p);
        }
        return paths;
      }

      function pathToFileUri(rawPath) {
        const norm = String(rawPath || '').replace(/\\/g, '/').replace(/\/+$/, '');
        if (!norm) return '';
        if (norm.startsWith('file://')) return norm;
        const prefixed = norm.startsWith('/') ? norm : '/' + norm;
        return 'file://' + prefixed
          .split('/')
          .map((seg, idx) => (idx === 1 && /^[A-Za-z]:$/.test(seg) ? seg : encodeURIComponent(seg)))
          .join('/');
      }

      async function ensureCreateProjectDialogAndAdd(paths, opts = {}) {
        const autoSubmit = opts && opts.autoSubmit === true;
        if (!paths.length) return false;
        let found = findCreateProjectDialog();
        if (!found) {
          const addProjBtn = document.querySelector('[data-testid="sidebar-add-project-button"]');
          if (!addProjBtn) return false;
          addProjBtn.click();
          await new Promise((r) => setTimeout(r, 200));
          const newProjBtn = Array.from(
            document.querySelectorAll('[role="dialog"] button, [role="menu"] [role="menuitem"], button')
          ).find((b) => /^(New Project|新建项目|创建项目|新增项目|新建專案|建立專案)$/i.test((b.textContent || '').trim()));
          if (newProjBtn) newProjBtn.click();
          for (let tries = 0; tries < 18; tries++) {
            await new Promise((r) => setTimeout(r, 100));
            found = findCreateProjectDialog();
            if (found) break;
          }
        }
        if (!found) return false;
        const onAddFolder = findOnAddFolderFn(found.addBtn);
        if (!onAddFolder) return false;
        let added = 0;
        for (const rawPath of paths) {
          const uri = pathToFileUri(rawPath);
          if (!uri) continue;
          try {
            onAddFolder(uri);
            added += 1;
          } catch {}
        }
        if (added > 0 && autoSubmit) {
          await new Promise((r) => setTimeout(r, 160));
          const curDlg = findCreateProjectDialog()?.dlg || found.dlg;
          const nextBtn = curDlg && Array.from(curDlg.querySelectorAll('button')).find((b) =>
            /^(Next|下一步|创建|Create)$/i.test((b.textContent || '').trim())
          );
          if (nextBtn && !nextBtn.disabled) nextBtn.click();
        }
        return added > 0;
      }

      function ensureCreateDialogDropHint() {
        const found = findCreateProjectDialog();
        if (!found) return;
        if (found.dlg.querySelector('.ag-ba-create-drop-hint')) return;
        const box = found.addBtn.parentElement;
        if (!box || !box.parentElement) return;
        const hint = document.createElement('div');
        hint.className = 'ag-ba-create-drop-hint';
        hint.setAttribute('data-ag-owned', '1');
        hint.setAttribute('data-ag-no-i18n', '');
        const dlgIsZh = /[\u4e00-\u9fff]/.test((found.addBtn.textContent || '').trim()) || isZhHost();
        hint.textContent = dlgIsZh
          ? '提示：支持直接从访达拖入文件夹到此弹窗'
          : 'Tip: You can also drag & drop folder(s) here';
        box.parentElement.insertBefore(hint, box.nextSibling);
      }

      function showDropOverlay(hostEl, msg) {
        if (!hostEl) return;
        if (!dropOverlayEl || !dropOverlayEl.isConnected || dropOverlayEl.parentElement !== hostEl) {
          dropOverlayEl?.remove();
          dropOverlayEl = document.createElement('div');
          dropOverlayEl.id = DROP_OVERLAY_ID;
          dropOverlayEl.className = 'ag-ba-folder-drop-overlay';
          dropOverlayEl.setAttribute('data-ag-owned', '1');
          dropOverlayEl.setAttribute('data-ag-no-i18n', '');
          if (getComputedStyle(hostEl).position === 'static') hostEl.style.position = 'relative';
          hostEl.appendChild(dropOverlayEl);
        }
        dropOverlayEl.textContent = msg;
        dropOverlayEl.hidden = false;
      }

      function hideDropOverlay() {
        dragDepth = 0;
        if (dropOverlayEl) dropOverlayEl.hidden = true;
      }

      function hasFilesInDrag(e) {
        const types = Array.from(e.dataTransfer?.types || []);
        return types.includes('Files');
      }

      function resolveDropZone(target) {
        const projDlg = findCreateProjectDialog();
        if (projDlg && projDlg.dlg.contains(target)) {
          return {
            host: projDlg.dlg,
            kind: 'dialog',
            msg: isZhHost() ? '松开以添加项目文件夹' : 'Drop folder(s) to add to project',
          };
        }
        const sb = getSidebarPane();
        if (sb && sb.contains(target)) {
          return {
            host: sb,
            kind: 'sidebar',
            msg: isZhHost() ? '松开以创建新项目' : 'Drop folder(s) to create project',
          };
        }
        return null;
      }

      const onDragEnter = (e) => {
        if (!hasFilesInDrag(e)) return;
        const zone = resolveDropZone(e.target);
        if (!zone) {
          hideDropOverlay();
          return;
        }
        dragDepth += 1;
        e.preventDefault();
        showDropOverlay(zone.host, zone.msg);
      };

      const onDragOver = (e) => {
        if (!hasFilesInDrag(e)) return;
        const zone = resolveDropZone(e.target);
        if (!zone) {
          hideDropOverlay();
          return;
        }
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        showDropOverlay(zone.host, zone.msg);
      };

      const onDragLeave = (e) => {
        const zone = resolveDropZone(e.target);
        if (!zone) return;
        if (e.relatedTarget && zone.host.contains(e.relatedTarget)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0 || !e.relatedTarget) hideDropOverlay();
      };

      const onDrop = async (e) => {
        if (!hasFilesInDrag(e)) return;
        const zone = resolveDropZone(e.target);
        if (!zone) return;
        e.preventDefault();
        e.stopPropagation();
        hideDropOverlay();
        const paths = extractDroppedPaths(e.dataTransfer);
        if (!paths.length) return;
        if (zone.kind === 'sidebar') {
          const existing = [];
          const fresh = [];
          for (const p of paths) {
            const hit = findExistingProjectByPath(p);
            if (hit) existing.push(hit);
            else fresh.push(p);
          }
          if (!fresh.length) {
            const name = existing[0] || '';
            showBriefToast(isZhHost() ? `项目已存在：${name}` : `Project already exists: ${name}`);
            return;
          }
          await ensureCreateProjectDialogAndAdd(fresh, { autoSubmit: true });
          return;
        }
        await ensureCreateProjectDialogAndAdd(paths, { autoSubmit: false });
      };

      // 3) Bottom-left sidebar footer: Codex-style user name + plan badge
      let cachedUserProfile = null;
      let cachedUserProfileAt = 0;
      let userFooterTimer = null;
      let userFooterPollTimer = null;
      let userFooterInFlight = false;
      function applySidebarUserFooter(profile) {
        const customName = String(document.documentElement?.getAttribute?.('data-ag-cs-footer-name') || '').trim();
        const customPlan = String(document.documentElement?.getAttribute?.('data-ag-cs-footer-plan') || '').trim();
        const btn = document.querySelector('[data-testid="settings-button"]');
        if (!btn) return;
        const hasProfile = Boolean(profile && typeof profile === 'object');
        const autoName = hasProfile
          ? (profile.name || String(profile.email || '').split('@')[0] || '')
          : (btn.dataset.agUserFooterAutoName || '');
        const displayName = customName || autoName;
        if (!displayName) return;
        const tierRaw = hasProfile ? String(profile.tier || '').trim() : '';
        const autoPlan = hasProfile
          ? (tierRaw ? tierRaw.replace(/^Google\s+AI\s+/i, '').replace(/^Antigravity\s+/i, '').trim() : '')
          : (btn.dataset.agUserFooterAutoPlan || '');
        const planText = customPlan || autoPlan;
        const avatarUrl = hasProfile
          ? (typeof profile.avatar === 'string' ? profile.avatar.trim() : '')
          : (btn.querySelector('.ag-ba-user-avatar-img')?.getAttribute('src') || '');
        const emailText = hasProfile
          ? (typeof profile.email === 'string' ? profile.email.trim() : '')
          : (btn.dataset.agUserFooterEmail || '');
        if (hasProfile) {
          btn.dataset.agUserFooterAutoName = autoName;
          btn.dataset.agUserFooterAutoPlan = autoPlan;
        }
        if (
          btn.dataset.agUserFooterName === displayName &&
          btn.dataset.agUserFooterPlan === planText &&
          btn.dataset.agUserFooterAvatar === avatarUrl &&
          btn.dataset.agUserFooterEmail === emailText &&
          btn.querySelector('.ag-ba-user-name') &&
          (!emailText || btn.querySelector('.ag-ba-user-email'))
        ) {
          return;
        }
        btn.classList.add('ag-ba-user-footer-btn');
        btn.dataset.agUserFooterName = displayName;
        btn.dataset.agUserFooterPlan = planText;
        btn.dataset.agUserFooterAvatar = avatarUrl;
        btn.dataset.agUserFooterEmail = emailText;
        btn.dataset.agUserFooterHasAvatar = avatarUrl ? '1' : '0';
        btn.setAttribute('data-ag-no-i18n', '');
        btn.title = emailText ? `${displayName} (${emailText})` : displayName;
        while (btn.firstChild) btn.removeChild(btn.firstChild);
        if (avatarUrl) {
          const img = document.createElement('img');
          img.className = 'ag-ba-user-avatar-img';
          img.src = avatarUrl;
          img.alt = displayName;
          img.referrerPolicy = 'no-referrer';
          img.onerror = () => {
            const fb = document.createElement('span');
            fb.className = 'ag-ba-user-avatar';
            fb.textContent = displayName.trim().charAt(0).toUpperCase() || 'U';
            img.replaceWith(fb);
          };
          btn.appendChild(img);
        } else {
          const av = document.createElement('span');
          av.className = 'ag-ba-user-avatar';
          av.textContent = displayName.trim().charAt(0).toUpperCase() || 'U';
          btn.appendChild(av);
        }
        const meta = document.createElement('span');
        meta.className = 'ag-ba-user-meta';
        const nm = document.createElement('span');
        nm.className = 'ag-ba-user-name';
        nm.textContent = displayName;
        meta.appendChild(nm);
        if (emailText) {
          const em = document.createElement('span');
          em.className = 'ag-ba-user-email';
          em.textContent = emailText;
          meta.appendChild(em);
        }
        btn.appendChild(meta);
        if (planText) {
          const pl = document.createElement('span');
          pl.className = 'ag-ba-user-plan';
          pl.textContent = planText;
          btn.appendChild(pl);
        }
      }

      async function fetchAndApplyUserFooter(retries = 2, opts = null) {
        const force = Boolean(opts && opts.force);
        if (!force && cachedUserProfile && Date.now() - cachedUserProfileAt < 15000) {
          applySidebarUserFooter(cachedUserProfile);
          return;
        }
        if (userFooterInFlight) return;
        userFooterInFlight = true;
        try {
          const bridge = window.__agPrismRepoBridge;
          if (bridge && typeof bridge.call === 'function') {
            let res = await bridge.call('workspace-user-profile', force ? { force: true } : {});
            if ((!res?.profile || (!res.profile.name && !res.profile.email)) && window.__agPrismMetricsBridge?.getMetrics) {
              try { await window.__agPrismMetricsBridge.getMetrics({ force: true }); } catch {}
              res = await bridge.call('workspace-user-profile', { force: true });
            }
            if (res && res.ok && res.profile && (res.profile.name || res.profile.email)) {
              cachedUserProfile = res.profile;
              cachedUserProfileAt = Date.now();
              applySidebarUserFooter(cachedUserProfile);
              return;
            }
          }
        } catch {} finally {
          userFooterInFlight = false;
        }
        if (retries > 0) {
          clearTimeout(userFooterTimer);
          userFooterTimer = setTimeout(() => fetchAndApplyUserFooter(retries - 1, opts), 2500);
        }
      }
      function refreshUserFooterIfStale() {
        if (document.hidden) return;
        if (Date.now() - cachedUserProfileAt < 10000) return;
        fetchAndApplyUserFooter(0, { force: true });
      }

      // 4) 5h <-> Weekly quota vertical ticker in #ag-prism-pulse-bar (every 2.8s, pauses on hover/open card)
      let quotaTickerTimer = null;
      let quotaTickerPhase = 'five';
      const QUOTA_TICKER_CSS = [
        '@keyframes ag-ba-qt-in{0%{opacity:0;transform:translateY(7px)}100%{opacity:1;transform:translateY(0)}}',
        '.bar[data-ba-qt="week"] .chip[data-card="five"]{display:none!important}',
        '.bar[data-ba-qt="week"] .chip[data-card="week"]{display:inline-flex!important;animation:ag-ba-qt-in .26s cubic-bezier(.22,1,.36,1) both}',
        '.bar[data-ba-qt="five"] .chip[data-card="week"]{display:none!important}',
        '.bar[data-ba-qt="five"] .chip[data-card="five"]{display:inline-flex!important;animation:ag-ba-qt-in .26s cubic-bezier(.22,1,.36,1) both}',
      ].join('');
      function ensureQuotaTickerStyle(sr) {
        if (!sr) return;
        let st = sr.getElementById('ag-ba-quota-ticker-css');
        if (!st) {
          st = document.createElement('style');
          st.id = 'ag-ba-quota-ticker-css';
          st.textContent = QUOTA_TICKER_CSS;
          sr.appendChild(st);
        } else if (st.textContent !== QUOTA_TICKER_CSS) {
          st.textContent = QUOTA_TICKER_CSS;
        }
      }
      function tickQuotaBar() {
        const host = document.getElementById('ag-prism-pulse-bar');
        const sr = host?.shadowRoot;
        if (!sr) return;
        ensureQuotaTickerStyle(sr);
        const bar = sr.querySelector('.bar');
        if (!bar) return;
        if (host.matches(':hover') || sr.querySelector('.chip[aria-expanded="true"]')) return;
        const mStr = String(window.__agPrism?.getState?.()?.cfg?.telemetryMetrics || '').trim();
        if (mStr && !/(?:^|,)\s*week\s*(?:,|$)/i.test(mStr)) {
          bar.removeAttribute('data-ba-qt');
          return;
        }
        const fiveVal = (sr.getElementById('five-balance')?.textContent || '').trim();
        const weekVal = (sr.getElementById('week-balance')?.textContent || '').trim();
        const weekChip = sr.querySelector('.chip[data-card="week"]');
        const fiveChip = sr.querySelector('.chip[data-card="five"]');
        if (!/\d/.test(weekVal) || !/\d/.test(fiveVal) || !weekChip || !fiveChip) {
          bar.removeAttribute('data-ba-qt');
          return;
        }
        quotaTickerPhase = quotaTickerPhase === 'five' ? 'week' : 'five';
        bar.setAttribute('data-ba-qt', quotaTickerPhase);
      }
      setTimeout(tickQuotaBar, 400);
      quotaTickerTimer = setInterval(tickQuotaBar, 2800);

      // 5) Left sidebar resizable sash + native collapse/expand delegation ([data-testid="sidebar-toggle"])
      const SB_W_KEY = 'ag-ba:leftSidebarWidth';
      let sbSashEl = null;
      let sbToggleBtn = null;

      function isHostSidebarCollapsed() {
        const sb = document.querySelector('[data-testid="sidebar-split"] > div:first-child');
        if (!sb) return false;
        const st = sb.getAttribute('style') || '';
        if (/width:\s*0px\b/.test(st)) return true;
        return sb.getBoundingClientRect().width < 20;
      }

      function toggleNativeSidebar() {
        const nativeBtn = document.querySelector('[data-testid="sidebar-toggle"]');
        if (nativeBtn) nativeBtn.click();
      }

      function applySavedSidebarState() {
        try {
          localStorage.removeItem('ag-ba:leftSidebarCollapsed');
          const w = Number(localStorage.getItem(SB_W_KEY));
          if (Number.isFinite(w) && w >= 180 && w <= 520) {
            document.documentElement.style.setProperty('--ag-ba-sb-w', `${Math.round(w)}px`);
            document.documentElement.setAttribute('data-ag-ba-sb-w', '1');
          }
        } catch {}
        syncSidebarToggleGlyph();
      }

      function syncSidebarToggleGlyph() {
        const collapsed = isHostSidebarCollapsed();
        const hasAttr = document.documentElement.hasAttribute('data-ag-ba-sb-collapsed');
        if (collapsed && !hasAttr) document.documentElement.setAttribute('data-ag-ba-sb-collapsed', '1');
        else if (!collapsed && hasAttr) document.documentElement.removeAttribute('data-ag-ba-sb-collapsed');
        if (!sbToggleBtn) return;
        const nextGlyph = collapsed ? '\u203A' : '\u2039';
        if (sbToggleBtn.textContent !== nextGlyph) sbToggleBtn.textContent = nextGlyph;
        const tip = collapsed
          ? (isZhHost() ? '展开侧边栏' : 'Expand Sidebar')
          : (isZhHost() ? '收起侧边栏（也可向左拖到底）' : 'Collapse Sidebar (or drag left)');
        if (sbToggleBtn.getAttribute('data-ag-tip') !== tip) {
          sbToggleBtn.setAttribute('data-ag-tip', tip);
          sbToggleBtn.setAttribute('aria-label', tip);
        }
      }

      function ensureSidebarSash() {
        const sp = document.querySelector('[data-testid="sidebar-split"]');
        if (!sp || sp.children.length < 3) return;
        const divider = sp.children[1];
        if (!divider) return;
        if (sbSashEl && sbSashEl.isConnected && sbSashEl.parentElement === divider) {
          syncSidebarToggleGlyph();
          return;
        }
        sbSashEl?.remove();
        const sash = document.createElement('div');
        sash.id = 'ag-ba-sidebar-sash';
        sash.className = 'ag-ba-sidebar-sash';
        sash.setAttribute('data-ag-owned', '1');
        sash.setAttribute('data-ag-no-i18n', '');
        const btn = document.createElement('button');
        btn.id = 'ag-ba-sidebar-toggle-pill';
        btn.type = 'button';
        btn.className = 'ag-ba-sidebar-toggle-pill';
        btn.setAttribute('data-ag-owned', '1');
        btn.setAttribute('data-ag-no-i18n', '');
        btn.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          hideTopbarTip();
          toggleNativeSidebar();
          setTimeout(syncSidebarToggleGlyph, 80);
          setTimeout(syncSidebarToggleGlyph, 320);
        });
        sash.appendChild(btn);

        sash.addEventListener('dblclick', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (isHostSidebarCollapsed()) toggleNativeSidebar();
          document.documentElement.style.setProperty('--ag-ba-sb-w', '256px');
          document.documentElement.setAttribute('data-ag-ba-sb-w', '1');
          try { localStorage.setItem(SB_W_KEY, '256'); } catch {}
          setTimeout(syncSidebarToggleGlyph, 120);
        });

        sash.addEventListener('pointerdown', (ev) => {
          if (ev.button !== 0) return;
          if (ev.target === btn || btn.contains(ev.target)) return;
          ev.preventDefault();
          ev.stopPropagation();
          hideTopbarTip();
          try { sash.setPointerCapture(ev.pointerId); } catch {}
          const startCollapsed = isHostSidebarCollapsed();
          const sbPane = sp.children[0];
          const startW = startCollapsed ? 0 : Math.round(sbPane.getBoundingClientRect().width || 256);
          const startX = ev.clientX;
          let moved = false;
          let latestW = startW;
          let toggledDuringDrag = false;
          document.documentElement.setAttribute('data-ag-ba-sb-dragging', '1');

          const onMove = (mv) => {
            const dx = mv.clientX - startX;
            if (Math.abs(dx) > 3) moved = true;
            const nextW = startW + dx;
            if (startCollapsed) {
              if (!toggledDuringDrag && nextW >= 48) {
                toggledDuringDrag = true;
                toggleNativeSidebar();
                document.documentElement.removeAttribute('data-ag-ba-sb-collapsed');
              }
              if (toggledDuringDrag) {
                const clamped = Math.max(180, Math.min(Math.min(500, window.innerWidth - 520), Math.round(nextW)));
                latestW = clamped;
                document.documentElement.style.setProperty('--ag-ba-sb-w', `${clamped}px`);
                document.documentElement.setAttribute('data-ag-ba-sb-w', '1');
                syncSidebarToggleGlyph();
              }
              return;
            }
            if (nextW < 140) {
              latestW = 0;
              if (!toggledDuringDrag) {
                toggledDuringDrag = true;
                toggleNativeSidebar();
              }
              syncSidebarToggleGlyph();
              return;
            }
            if (toggledDuringDrag && nextW >= 160) {
              toggledDuringDrag = false;
              toggleNativeSidebar();
            }
            const clamped = Math.max(180, Math.min(Math.min(500, window.innerWidth - 520), Math.round(nextW)));
            latestW = clamped;
            document.documentElement.style.setProperty('--ag-ba-sb-w', `${clamped}px`);
            document.documentElement.setAttribute('data-ag-ba-sb-w', '1');
            syncSidebarToggleGlyph();
          };

          const onUp = () => {
            window.removeEventListener('pointermove', onMove, true);
            window.removeEventListener('pointerup', onUp, true);
            window.removeEventListener('pointercancel', onUp, true);
            document.documentElement.removeAttribute('data-ag-ba-sb-dragging');
            if (!moved && startCollapsed) {
              toggleNativeSidebar();
            } else if (latestW >= 180 && moved) {
              try { localStorage.setItem(SB_W_KEY, String(latestW)); } catch {}
            }
            setTimeout(syncSidebarToggleGlyph, 80);
            setTimeout(syncSidebarToggleGlyph, 320);
          };

          window.addEventListener('pointermove', onMove, true);
          window.addEventListener('pointerup', onUp, true);
          window.addEventListener('pointercancel', onUp, true);
        });

        divider.appendChild(sash);
        sbSashEl = sash;
        sbToggleBtn = btn;
        syncSidebarToggleGlyph();
      }

      applySavedSidebarState();
      // 5b) DeepSeek-style Sidebar Brand Header ([Logo] Antigravity [HARNESS], auto-hides badge when narrow)
      function createBrandLogoSvg() {
        const NS = 'http://www.w3.org/2000/svg';
        const PATH_D =
          'M12 2.6C15.1 2.6 16.4 8.8 18.2 13.8C19.3 16.8 20.6 18.2 21.1 19.3C21.6 20.4 20.5 21.3 19.3 20.7C17.5 19.8 15.6 13.6 12 13.6C8.4 13.6 6.5 19.8 4.7 20.7C3.5 21.3 2.4 20.4 2.9 19.3C3.4 18.2 4.7 16.8 5.8 13.8C7.6 8.8 8.9 2.6 12 2.6Z';
        const mk = (tag, attrs) => {
          const el = document.createElementNS(NS, tag);
          for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, String(v));
          return el;
        };
        const svg = mk('svg', { viewBox: '0 0 24 24', fill: 'none', class: 'ag-ba-brand-logo', 'data-ag-ba-color-logo': '2' });
        const defs = mk('defs');
        const clip = mk('clipPath', { id: 'ag-ba-ag-logo-clip' });
        clip.appendChild(mk('path', { d: PATH_D }));
        defs.appendChild(clip);

        const grads = [
          ['ag-ba-lg-g', '24%', '46%', '46%', '#44C767'],
          ['ag-ba-lg-y', '42%', '14%', '38%', '#FCCB24'],
          ['ag-ba-lg-r', '66%', '28%', '46%', '#F35E45'],
          ['ag-ba-lg-b', '50%', '88%', '56%', '#5AA0FF'],
        ];
        for (const [id, cx, cy, r, hex] of grads) {
          const g = mk('radialGradient', { id, cx, cy, r });
          g.appendChild(mk('stop', { offset: '0%', 'stop-color': hex, 'stop-opacity': '1' }));
          g.appendChild(mk('stop', { offset: '52%', 'stop-color': hex, 'stop-opacity': '0.92' }));
          g.appendChild(mk('stop', { offset: '100%', 'stop-color': hex, 'stop-opacity': '0' }));
          defs.appendChild(g);
        }
        svg.appendChild(defs);

        const grp = mk('g', { 'clip-path': 'url(#ag-ba-ag-logo-clip)' });
        grp.appendChild(mk('rect', { x: '0', y: '0', width: '24', height: '24', fill: '#4B8EFF' }));
        for (const [id] of grads) {
          grp.appendChild(mk('rect', { x: '0', y: '0', width: '24', height: '24', fill: `url(#${id})` }));
        }
        grp.appendChild(mk('path', { d: PATH_D, fill: 'none', stroke: 'rgba(255,255,255,0.34)', 'stroke-width': '0.7' }));
        svg.appendChild(grp);
        return svg;
      }

      function ensureSidebarBrandHeader() {
        const newBtn = document.querySelector('[data-testid="new-conversation-button"]');
        if (!newBtn || !newBtn.parentElement) return;
        const parent = newBtn.parentElement;
        const existing = document.getElementById('ag-ba-sidebar-brand');
        if (existing && existing.isConnected && existing.parentElement === parent && existing.querySelector('[data-ag-ba-color-logo="2"]')) return;
        existing?.remove();
        const row = document.createElement('div');
        row.id = 'ag-ba-sidebar-brand';
        row.className = 'ag-ba-sidebar-brand';
        row.setAttribute('data-ag-owned', '1');
        row.setAttribute('data-ag-no-i18n', '');
        row.setAttribute('translate', 'no');
        const name = document.createElement('span');
        name.className = 'ag-ba-brand-name';
        name.textContent = 'Antigravity';
        const badge = document.createElement('span');
        badge.className = 'ag-ba-brand-badge';
        badge.textContent = 'HARNESS';
        row.append(createBrandLogoSvg(), name, badge);
        parent.insertBefore(row, newBtn);
      }

      ensureSidebarSash();
      ensureSidebarBrandHeader();

      // 5c) Projects section Fiber helper (reads all virtualized native project headers so none are misclassified)
      function getProjectsSectionFiber(projSec) {
        if (!projSec) return null;
        const fk = Object.keys(projSec).find((k) => k.startsWith('__reactFiber'));
        let cur = fk ? projSec[fk] : null;
        for (let i = 0; i < 14 && cur; i++, cur = cur.return) {
          const p = cur.memoizedProps;
          if (p && Array.isArray(p.items) && typeof p.onToggleCollapseSection === 'function') {
            return { items: p.items, onToggle: p.onToggleCollapseSection };
          }
        }
        return null;
      }

      let footerAttrMo = null;
      if (document.documentElement) {
        footerAttrMo = new MutationObserver(() => applySidebarUserFooter(cachedUserProfile));
        footerAttrMo.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ['data-ag-cs-footer-name', 'data-ag-cs-footer-plan'],
        });
      }

      let dlgHintMo = null;
      let dlgHintRaf = 0;
      if (document.body) {
        dlgHintMo = new MutationObserver(() => {
          if (dlgHintRaf) return;
          dlgHintRaf = requestAnimationFrame(() => {
            dlgHintRaf = 0;
            ensureCreateDialogDropHint();
            ensureSidebarSash();
            ensureSidebarBrandHeader();
            if (cachedUserProfile) applySidebarUserFooter(cachedUserProfile);
          });
        });
        dlgHintMo.observe(document.body, { childList: true, subtree: true });
      }
      ensureCreateDialogDropHint();
      fetchAndApplyUserFooter(8, { force: true });
      const onUserFooterFocus = () => refreshUserFooterIfStale();
      const onUserFooterVisibility = () => { if (!document.hidden) refreshUserFooterIfStale(); };
      window.addEventListener('focus', onUserFooterFocus);
      document.addEventListener('visibilitychange', onUserFooterVisibility);
      userFooterPollTimer = setInterval(refreshUserFooterIfStale, 60000);

      // 4b) Portal tooltip on document.body for [data-ag-tip] top-bar buttons (never clipped by overflow)
      let topbarTipEl = null;
      let activeTipHost = null;
      function showTopbarTip(btn) {
        const text = btn?.getAttribute?.('data-ag-tip');
        if (!text) return;
        activeTipHost = btn;
        if (!topbarTipEl || !topbarTipEl.isConnected) {
          topbarTipEl = document.getElementById('ag-ba-topbar-tip') || document.createElement('div');
          topbarTipEl.id = 'ag-ba-topbar-tip';
          topbarTipEl.className = 'ag-ba-topbar-tip';
          topbarTipEl.setAttribute('data-ag-owned', '1');
          topbarTipEl.setAttribute('data-ag-no-i18n', '');
          document.body.appendChild(topbarTipEl);
        }
        topbarTipEl.textContent = text;
        const r = btn.getBoundingClientRect();
        topbarTipEl.style.left = '0px';
        topbarTipEl.style.top = '0px';
        topbarTipEl.classList.add('is-open');
        const tw = topbarTipEl.offsetWidth || 120;
        const left = Math.max(8, Math.min(window.innerWidth - tw - 8, Math.round(r.left + r.width / 2 - tw / 2)));
        const top = Math.round(r.bottom + 8);
        topbarTipEl.style.left = `${left}px`;
        topbarTipEl.style.top = `${top}px`;
      }
      function hideTopbarTip() {
        activeTipHost = null;
        if (topbarTipEl) topbarTipEl.classList.remove('is-open');
      }
      const onTipOver = (e) => {
        const btn = e.target?.closest?.('[data-ag-tip]');
        if (!btn) return;
        if (btn !== activeTipHost) showTopbarTip(btn);
      };
      const onTipOut = (e) => {
        if (!activeTipHost) return;
        const next = e.relatedTarget;
        if (next && activeTipHost.contains(next)) return;
        hideTopbarTip();
      };

      // ── Sidebar Missing/Legacy Projects Restorer ─────────────────────────
      // Antigravity's native sidebar may only render a subset of recent projects
      // even though projectManagementService.projectsStateProvider holds all of them.
      // Append any unrendered projects at the bottom of the sidebar so users can
      // always access older projects directly.
      const MISSING_PROJ_HOST_ID = 'ag-ba-missing-projects';
      const MISSING_PROJ_SPACER_ID = 'ag-ba-missing-projects-spacer';
      const MISSING_PROJ_TOGGLE_ID = 'ag-ba-missing-projects-toggle';
      const MISSING_PROJ_PREF_KEY = 'ag-ba:show-all-projects.v1';
      let cachedHostCtx = null;
      let lastMissingProjSig = '';
      let missingProjExpanded = (() => {
        try { return localStorage.getItem(MISSING_PROJ_PREF_KEY) !== '0'; } catch { return true; }
      })();
      let missingProjTimer = null;
      let missingProjMo = null;
      let missingProjObservedEl = null;
      let missingProjScrollEl = null;
      let missingProjRaf = 0;
      let lastSplitDataIndex = null;
      let lastInsertTop = null;
      let lastStandaloneTop = null;
      let knownNativeListEl = null;
      const knownNativeIds = new Set();
      const knownNativeNames = new Set();
      const knownLocationLabels = new Map();

      function probeProjectHostCtx() {
        if (cachedHostCtx?.provider && cachedHostCtx?.router) return cachedHostCtx;
        const root = document.getElementById('root') || document.body?.firstElementChild;
        if (!root) return null;
        let start = null;
        for (const k of Object.keys(root)) {
          if (k.startsWith('__reactFiber$') || k.startsWith('__reactContainer$')) {
            start = root[k];
            break;
          }
        }
        if (!start) return null;
        let provider = cachedHostCtx?.provider || null;
        let router = cachedHostCtx?.router || null;
        const q = [start];
        const seen = new Set();
        for (let i = 0; i < q.length && q.length < 4000; i++) {
          const f = q[i];
          if (!f || typeof f !== 'object' || seen.has(f)) continue;
          seen.add(f);
          const mp = f.memoizedProps;
          if (!provider && mp?.value?.core?.projectManagementService?.projectsStateProvider?.getState) {
            provider = mp.value.core.projectManagementService.projectsStateProvider;
          }
          if (!router && mp?.value?.navigate && mp?.value?.state?.location) router = mp.value;
          if (!router && mp?.router?.navigate) router = mp.router;
          if (provider && router) break;
          if (f.child) q.push(f.child);
          if (f.sibling) q.push(f.sibling);
        }
        if (provider || router) cachedHostCtx = { provider, router };
        return cachedHostCtx;
      }

      function openProjectViaHost(projectId) {
        if (!projectId) return;
        const ctx = probeProjectHostCtx();
        const router = ctx?.router;
        const href = `/?project=${encodeURIComponent(projectId)}`;
        if (router && typeof router.navigate === 'function') {
          try {
            router.navigate({ to: '/', search: { project: projectId } });
            return;
          } catch {}
        }
        try {
          window.history.pushState(null, '', href);
          window.dispatchEvent(new PopStateEvent('popstate'));
        } catch {}
      }

      function makeProjectIconSvg(isRemote) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('viewBox', '0 -960 960 960');
        svg.setAttribute('fill', 'currentColor');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('class', 'shrink-0 text-muted-foreground group-hover/headerbtn:text-secondary-foreground');
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', isRemote
          ? 'M85.39-150.77q-12.77,0-21.38-8.62t-8.62-21.38T64-202.15t21.38-8.62H874.61q12.77,0 21.38,8.62t8.62,21.38T896-159.39t-21.38,8.62H85.39Zm86.92-100q-30.31,0-51.31-21t-21-51.31V-738.46q0-30.31 21-51.31t51.31-21H787.69q30.31,0 51.31,21t21,51.31v415.38q0,30.31-21,51.31t-51.31,21H172.31Zm0-60H787.69q4.62,0 8.46-3.85t3.85-8.46V-738.46q0-4.62-3.85-8.46t-8.46-3.85H172.31q-4.62,0-8.46,3.85T160-738.46v415.38q0,4.62 3.85,8.46t8.46,3.85Zm-12.31,0q0,0 0-3.85t0-8.46V-738.46q0-4.62 0-8.46t0-3.85t0,3.85t0,8.46v415.38q0,4.62 0,8.46t0,3.85Z'
          : 'M172.31-180Q142-180 121-201t-21-51.31V-707.69Q100-738 121-759t51.31-21H362q14.46,0 27.81,5.62T413-758.92L471.92-700H787.69Q818-700 839-679t21,51.31v375.38Q860-222 839-201t-51.31,21H172.31Zm0-60H787.69q5.39,0 8.85-3.46t3.46-8.85V-627.69q0-5.39-3.46-8.85T787.69-640H447.38l-76.54-76.54q-1.92-1.92-4.04-2.69T362.38-720H172.31q-5.39,0-8.85,3.46T160-707.69v455.38q0,5.39 3.46,8.85t8.85,3.46ZM160-240q0,0 0-3.46t0-8.85V-707.69q0-5.39 0-8.85t0-3.46t0,0.77t0,2.69V-640q0,0 0,3.46t0,8.85v375.38q0,5.39 0,8.85t0,3.46Z');
        svg.appendChild(p);
        return svg;
      }

      function makePlusIconSvg() {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('viewBox', '0 -960 960 960');
        svg.setAttribute('fill', 'currentColor');
        svg.setAttribute('aria-hidden', 'true');
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M450-450H250q-12.75,0-21.37-8.63T220-480.01t8.62-21.37T250-510H450V-710q0-12.75 8.63-21.37T480.01-740t21.37,8.62T510-710v200H710q12.75,0 21.37,8.63T740-479.99t-8.62,21.37T710-450H510v200q0,12.75-8.63,21.37T479.99-220t-21.37-8.62T450-250V-450Z');
        svg.appendChild(p);
        return svg;
      }

      function makeMoreProjectsIconSvg(expanded) {
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('width', '13');
        svg.setAttribute('height', '13');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '1.5');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        const paths = expanded
          ? [
              'M2.2 4.5a1.2 1.2 0 0 1 1.2-1.2h2.8l1.2 1.4h5.2a1.2 1.2 0 0 1 1.2 1.2v5.8a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2V4.5Z',
              'M6 8.8h4',
            ]
          : [
              'M2.2 4.5a1.2 1.2 0 0 1 1.2-1.2h2.8l1.2 1.4h5.2a1.2 1.2 0 0 1 1.2 1.2v5.8a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2V4.5Z',
              'M8 6.8v4',
              'M6 8.8h4',
            ];
        for (const d of paths) {
          const p = document.createElementNS(NS, 'path');
          p.setAttribute('d', d);
          svg.appendChild(p);
        }
        return svg;
      }

      function syncMissingProjectsHeaderToggle(projSec, missingCount) {
        const existingBtn = document.getElementById(MISSING_PROJ_TOGGLE_ID);
        if (!projSec || missingCount <= 0) {
          if (existingBtn) existingBtn.remove();
          return;
        }
        const row = projSec.firstElementChild;
        if (!row) return;
        let btn = existingBtn;
        if (!btn) {
          btn = document.createElement('button');
          btn.id = MISSING_PROJ_TOGGLE_ID;
          btn.type = 'button';
          btn.className = 'ag-ba-projects-fold-btn';
          btn.setAttribute('data-ag-owned', '1');
          btn.setAttribute('data-ag-no-i18n', '');
          btn.setAttribute('data-ag-missing-projects-toggle', '1');
          btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const curSec = document.querySelector('[data-testid="section-header"][data-title="Projects"]')
              || document.querySelector('[data-testid="section-header"][data-section-id="main-section-header"]');
            missingProjExpanded = !missingProjExpanded;
            try { localStorage.setItem(MISSING_PROJ_PREF_KEY, missingProjExpanded ? '1' : '0'); } catch {}
            if (missingProjExpanded && curSec?.getAttribute('data-collapsed') === 'true') {
              curSec.querySelector('h2 button')?.click();
            }
            syncMissingSidebarProjects();
          });
        }
        const reveal = row.querySelector('[data-testid="section-hover-reveal"]');
        const targetParent = reveal?.parentElement || row;
        if (btn.parentElement !== targetParent || (reveal && btn.nextElementSibling !== reveal)) {
          if (reveal && reveal.parentElement === targetParent) targetParent.insertBefore(btn, reveal);
          else targetParent.appendChild(btn);
        }
        const modeStr = missingProjExpanded ? 'expanded' : 'collapsed';
        const zh = /^zh/i.test(document.documentElement?.getAttribute?.('data-ag-cs-lang') || '') || isZhUi();
        const tip = missingProjExpanded
          ? (zh ? `已显示全部项目 (+${missingCount}) · 点击收起` : `Showing all projects (+${missingCount}) · Click to hide`)
          : (zh ? `显示全部项目 (+${missingCount})` : `Show all projects (+${missingCount})`);
        if (btn.getAttribute('data-mode') !== modeStr) {
          btn.setAttribute('data-mode', modeStr);
          btn.setAttribute('data-active', missingProjExpanded ? '1' : '0');
          btn.setAttribute('aria-pressed', missingProjExpanded ? 'true' : 'false');
          btn.replaceChildren(makeMoreProjectsIconSvg(missingProjExpanded));
        }
        if (btn.getAttribute('data-ag-tip') !== tip) {
          btn.setAttribute('data-ag-tip', tip);
          btn.setAttribute('aria-label', tip);
        }
      }

      function parseTranslateY(el) {
        const tf = el?.style?.transform || '';
        const m = /translateY\(([-\d.]+)px\)/.exec(tf);
        return m ? parseFloat(m[1]) : null;
      }

      function clearVirtualOffsets(container) {
        if (container) {
          container.style.paddingBottom = '';
          container.querySelectorAll('[data-ag-mp-shifted="1"]').forEach((row) => {
            row.style.marginTop = '';
            row.style.top = '0px';
            if (row.getAttribute('data-ag-mp-unstick') === '1') {
              row.style.position = 'sticky';
              row.style.transform = '';
              row.removeAttribute('data-ag-mp-unstick');
            }
            row.removeAttribute('data-ag-mp-shifted');
          });
        }
        document.getElementById(MISSING_PROJ_SPACER_ID)?.remove();
      }

      function scheduleMissingProjReposition() {
        if (missingProjRaf) return;
        missingProjRaf = requestAnimationFrame(() => {
          missingProjRaf = 0;
          const l = document.querySelector('[data-testid="conversation-list-sidebar"]');
          if (!l) return;
          const ph = l.querySelector('[data-section-id="main-section-header"]');
          if (ph?.getAttribute('data-collapsed') === 'true') {
            lastMissingProjSig = '';
            document.getElementById(MISSING_PROJ_HOST_ID)?.remove();
            clearVirtualOffsets(missingProjObservedEl);
            return;
          }
          const h = document.getElementById(MISSING_PROJ_HOST_ID);
          if (h) positionMissingProjectsInVirtualList(l, h);
          else syncMissingSidebarProjects();
        });
      }

      function positionMissingProjectsInVirtualList(listEl, host) {
        const vContainer = Array.from(listEl.children).find(
          (c) => c.id !== MISSING_PROJ_HOST_ID && c.id !== MISSING_PROJ_SPACER_ID && c.querySelector('[data-index]')
        );
        if (!vContainer) {
          clearVirtualOffsets(missingProjObservedEl);
          host.style.position = 'static';
          host.style.top = '';
          host.style.left = '';
          host.style.right = '';
          host.style.zIndex = '';
          if (host.parentElement !== listEl) listEl.appendChild(host);
          return;
        }

        if (missingProjObservedEl !== vContainer) {
          if (missingProjMo) { missingProjMo.disconnect(); missingProjMo = null; }
          missingProjObservedEl = vContainer;
          missingProjMo = new MutationObserver(scheduleMissingProjReposition);
          missingProjMo.observe(vContainer, { childList: true, attributes: true, attributeFilter: ['style', 'data-collapsed'], subtree: true });
        }
        if (missingProjScrollEl !== listEl) {
          if (missingProjScrollEl) missingProjScrollEl.removeEventListener('scroll', scheduleMissingProjReposition);
          missingProjScrollEl = listEl;
          listEl.addEventListener('scroll', scheduleMissingProjReposition, { passive: true });
        }

        const rows = Array.from(vContainer.children)
          .filter((el) => el.id !== MISSING_PROJ_HOST_ID && el.hasAttribute('data-index'))
          .sort((a, b) => Number(a.getAttribute('data-index')) - Number(b.getAttribute('data-index')));

        if (rows.length === 0) return;

        // Find the standalone ("会话列表") section header row
        const standaloneIdxPos = rows.findIndex(
          (r) => r.getAttribute('data-sidebar-section-drop-id') === 'standalone'
            || r.querySelector('[data-section-id="standalone"]')
        );

        let splitRow = null;
        if (standaloneIdxPos >= 0) {
          const standaloneRow = rows[standaloneIdxPos];
          const stY = parseTranslateY(standaloneRow);
          if (stY !== null && standaloneRow.getAttribute('data-ag-mp-unstick') !== '1') {
            lastStandaloneTop = stY;
          }
          if (standaloneIdxPos > 0) {
            const prev = rows[standaloneIdxPos - 1];
            const isSpacer = !prev.hasAttribute('data-sidebar-section-drop-id')
              && !prev.hasAttribute('data-sidebar-section-id')
              && !prev.hasAttribute('data-sidebar-row-id')
              && !(prev.textContent || '').trim();
            splitRow = isSpacer ? prev : standaloneRow;
          } else {
            splitRow = standaloneRow;
          }
          lastSplitDataIndex = Number(splitRow.getAttribute('data-index'));
          const spY = parseTranslateY(splitRow);
          if (spY !== null && splitRow.getAttribute('data-ag-mp-unstick') !== '1') {
            lastInsertTop = spY;
          } else if (lastInsertTop === null && lastStandaloneTop !== null) {
            lastInsertTop = lastStandaloneTop;
          }
        }

        if (lastSplitDataIndex === null || lastInsertTop === null) {
          // No standalone section exists; place right below the virtual list in normal flow
          clearVirtualOffsets(vContainer);
          host.style.position = 'static';
          host.style.top = '';
          host.style.left = '';
          host.style.right = '';
          host.style.zIndex = '';
          if (host.parentElement !== listEl) listEl.appendChild(host);
          return;
        }

        if (host.parentElement !== vContainer) vContainer.appendChild(host);
        host.style.position = 'absolute';
        host.style.left = '0';
        host.style.right = '0';
        host.style.top = `${lastInsertTop}px`;
        host.style.zIndex = '2';

        const extraH = Math.ceil(host.getBoundingClientRect().height || host.offsetHeight || 28) + 2;
        const standaloneNaturalY = lastStandaloneTop !== null ? lastStandaloneTop : lastInsertTop;
        const standaloneTargetY = standaloneNaturalY + extraH;

        for (const row of rows) {
          const idx = Number(row.getAttribute('data-index'));
          if (idx >= lastSplitDataIndex) {
            if (row.style.marginTop) row.style.marginTop = '';
            const isStandaloneHdr = row.getAttribute('data-sidebar-section-drop-id') === 'standalone'
              || !!row.querySelector('[data-section-id="standalone"]');
            const isSticky = row.style.position === 'sticky' || row.getAttribute('data-ag-mp-unstick') === '1';

            if (isStandaloneHdr && isSticky) {
              // Never set marginTop on a sticky row (causes margin-collapsing gap at top of vContainer).
              // Keep it absolutely positioned at standaloneTargetY until scrolled past standaloneTargetY.
              if (listEl.scrollTop < standaloneTargetY) {
                if (row.style.position !== 'absolute') row.style.position = 'absolute';
                if (row.style.top !== `${extraH}px`) row.style.top = `${extraH}px`;
                const tf = `translateY(${standaloneNaturalY}px)`;
                if (row.style.transform !== tf) row.style.transform = tf;
                row.setAttribute('data-ag-mp-unstick', '1');
              } else {
                if (row.style.position !== 'sticky') row.style.position = 'sticky';
                if (row.style.top !== '0px') row.style.top = '0px';
                if (row.style.transform) row.style.transform = '';
                row.removeAttribute('data-ag-mp-unstick');
              }
            } else {
              // Shift absolute rows via `top` (never `marginTop`) so flow & sticky headers never collapse
              if (row.style.top !== `${extraH}px`) row.style.top = `${extraH}px`;
            }
            row.setAttribute('data-ag-mp-shifted', '1');
          } else if (row.getAttribute('data-ag-mp-shifted') === '1') {
            row.style.marginTop = '';
            row.style.top = '0px';
            row.removeAttribute('data-ag-mp-unstick');
            row.removeAttribute('data-ag-mp-shifted');
          }
        }

        // Extend scrollable height via an empty flow spacer after vContainer instead of vContainer.paddingBottom
        vContainer.style.paddingBottom = '';
        let spacerEl = document.getElementById(MISSING_PROJ_SPACER_ID);
        if (!spacerEl) {
          spacerEl = document.createElement('div');
          spacerEl.id = MISSING_PROJ_SPACER_ID;
          spacerEl.setAttribute('data-ag-owned', '1');
          spacerEl.style.cssText = 'width:100%;flex-shrink:0;pointer-events:none;';
        }
        if (spacerEl.style.height !== `${extraH}px`) spacerEl.style.height = `${extraH}px`;
        if (spacerEl.parentElement !== listEl) listEl.appendChild(spacerEl);
      }

      function syncMissingSidebarProjects() {
        const listEl = document.querySelector('[data-testid="conversation-list-sidebar"]');
        if (!listEl) {
          lastMissingProjSig = '';
          lastSplitDataIndex = null;
          lastInsertTop = null;
          lastStandaloneTop = null;
          knownNativeListEl = null;
          knownNativeIds.clear();
          knownNativeNames.clear();
          return;
        }
        if (knownNativeListEl !== listEl) {
          knownNativeListEl = listEl;
          lastSplitDataIndex = null;
          lastInsertTop = null;
          lastStandaloneTop = null;
          knownNativeIds.clear();
          knownNativeNames.clear();
        }
        const projectsSectionHeader = listEl.querySelector('[data-section-id="main-section-header"]');
        if (projectsSectionHeader?.getAttribute('data-collapsed') === 'true') {
          lastMissingProjSig = '';
          document.getElementById(MISSING_PROJ_HOST_ID)?.remove();
          clearVirtualOffsets(missingProjObservedEl);
          return;
        }
        const ctx = probeProjectHostCtx();
        if (!ctx?.provider) return;
        let rawList = [];
        try { rawList = ctx.provider.getState() || []; } catch { return; }
        if (!Array.isArray(rawList) || rawList.length === 0) return;

        // Collect all natively rendered project IDs/names from React Fiber (covers off-screen virtualized rows too)
        const secFiber = getProjectsSectionFiber(projectsSectionHeader);
        if (secFiber?.items) {
          for (const it of secFiber.items) {
            if (!it || it.type !== 'header') continue;
            const rawId = String(it.id || '').replace(/^header-/, '').trim();
            if (rawId) knownNativeIds.add(rawId);
            const lbl = typeof it.label === 'string' ? it.label.trim() : '';
            if (lbl) knownNativeNames.add(lbl);
          }
        }
        listEl.querySelectorAll('[data-sidebar-section-drop-id], [data-sidebar-section-id]').forEach((el) => {
          if (el.closest(`#${MISSING_PROJ_HOST_ID}`)) return;
          const id1 = el.getAttribute('data-sidebar-section-drop-id');
          const id2 = el.getAttribute('data-sidebar-section-id');
          if (id1) knownNativeIds.add(id1);
          if (id2) knownNativeIds.add(id2);
        });
        listEl.querySelectorAll('[data-testid="project-header"]').forEach((el) => {
          if (el.closest(`#${MISSING_PROJ_HOST_ID}`)) return;
          const txt = (el.textContent || '').trim();
          if (txt) knownNativeNames.add(txt);
          const locId = el.getAttribute('data-location-id');
          if (locId) {
            const machTxt = (el.querySelector('[data-testid="project-header-machine"]')?.textContent || '').replace(/^\s*·\s*/, '').trim();
            if (machTxt) knownLocationLabels.set(locId, machTxt);
          }
        });

        // Also skip projects already shown in Project Partitions if active
        listEl.querySelectorAll('.ag-prism-part-project[data-project-id]').forEach((el) => {
          const pid = el.getAttribute('data-project-id');
          if (pid) knownNativeIds.add(pid);
        });

        const zhUi = /^zh/i.test(document.documentElement?.getAttribute?.('data-ag-cs-lang') || '') || isZhUi();
        const localFallbackLabel = knownLocationLabels.get('local') || 'This computer';
        const missing = [];
        const seen = new Set();
        for (const entry of rawList) {
          if (!entry || typeof entry !== 'object') continue;
          const proj = entry.project && typeof entry.project === 'object' ? entry.project : entry;
          const id = typeof proj.id === 'string' ? proj.id.trim() : '';
          if (!id || seen.has(id)) continue;
          seen.add(id);
          const rawName = String(proj.name || proj.label || id).trim();
          let name = rawName;
          if (/%[0-9A-Fa-f]{2}/.test(rawName)) {
            try { name = decodeURIComponent(rawName); } catch {}
          }
          if (knownNativeIds.has(id) || (rawName && knownNativeNames.has(rawName)) || (name && knownNativeNames.has(name))) continue;
          const rcMatch = /^rc~([^~]+)~/.exec(id);
          const isRemote = Boolean(rcMatch) || proj.backendType === 4;
          const locationId = rcMatch ? `rc~${rcMatch[1]}` : (isRemote ? 'remote' : 'local');
          const locLabel = isRemote
            ? (knownLocationLabels.get(locationId) || (zhUi ? '远程设备' : 'Remote'))
            : localFallbackLabel;
          missing.push({ id, name, isRemote, locationId, locLabel });
        }

        const sig = `${missingProjExpanded ? '1' : '0'}|${missing.map((m) => `${m.id}:${m.name}:${m.locLabel}`).join('|')}`;
        const existing = document.getElementById(MISSING_PROJ_HOST_ID);
        syncMissingProjectsHeaderToggle(projectsSectionHeader, missing.length);
        if (missing.length === 0 || !missingProjExpanded) {
          lastMissingProjSig = '';
          if (existing) existing.remove();
          clearVirtualOffsets(missingProjObservedEl);
          return;
        }

        const host = existing || document.createElement('div');
        if (!existing || sig !== lastMissingProjSig) {
          lastMissingProjSig = sig;
          host.id = MISSING_PROJ_HOST_ID;
          host.setAttribute('data-ag-owned', '1');
          host.setAttribute('data-ag-no-i18n', '');
          host.style.display = 'flex';
          host.style.flexDirection = 'column';
          host.style.flexShrink = '0';
          host.style.width = '100%';
          host.style.gap = '2px';
          host.style.padding = '0';
          while (host.firstChild) host.removeChild(host.firstChild);

          const newConvLabel = zhUi ? '在项目中新建会话' : 'New Conversation in Project';
          for (const proj of missing) {
            const container = document.createElement('div');
            container.setAttribute('data-testid', 'project-header-container');
            container.className = 'relative w-full group/header';

            const btnWrap = document.createElement('div');
            btnWrap.className = 'relative w-full group/headerbtn';

            const h3 = document.createElement('h3');
            h3.className = 'm-0 flex w-full font-normal text-base';
            h3.style.cssText = 'letter-spacing: inherit; font-variation-settings: inherit;';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-project-card', 'true');
            btn.setAttribute('data-testid', 'project-header');
            btn.setAttribute('data-project-label', proj.name);
            btn.setAttribute('data-project-icon', proj.isRemote ? 'remote_control' : 'folder');
            btn.setAttribute('data-location-id', proj.locationId);
            btn.setAttribute('data-ag-missing-project-id', proj.id);
            btn.setAttribute('aria-label', `${proj.name}, ${proj.locLabel}`);
            btn.className = 'flex items-center select-none [-webkit-touch-callout:none] cursor-pointer w-full border-none outline-none text-left font-inherit py-1.5 text-muted-foreground group-hover/headerbtn:text-secondary-foreground pl-2 rounded-[7px] group-hover/headerbtn:bg-sidebar-muted pr-2 group-hover/header:pr-10 group-focus-within/header:pr-10 bg-sidebar';
            btn.title = `${proj.name} · ${proj.locLabel}`;

            const outerSpan = document.createElement('span');
            outerSpan.className = 'flex-1 min-w-0 flex justify-start items-center';
            const innerSpan = document.createElement('span');
            innerSpan.className = 'flex items-center min-w-0 flex-1 gap-1.5';

            const iconWrap = document.createElement('span');
            iconWrap.className = 'shrink-0 flex items-center justify-center w-4 h-4';
            iconWrap.setAttribute('data-testid', 'project-header-icon');
            const iconInner = document.createElement('span');
            iconInner.className = 'relative inline-flex items-center justify-center';
            iconInner.appendChild(makeProjectIconSvg(proj.isRemote));
            iconWrap.appendChild(iconInner);

            const labelWrap = document.createElement('span');
            labelWrap.setAttribute('data-testid', 'project-header-label');
            labelWrap.className = 'flex min-w-0 items-center flex-1';

            const nameSpan = document.createElement('span');
            nameSpan.setAttribute('data-testid', 'project-header-name');
            nameSpan.className = 'shrink-0 min-w-0 truncate max-w-[50%]';
            nameSpan.textContent = proj.name;

            const machSpan = document.createElement('span');
            machSpan.setAttribute('data-testid', 'project-header-machine');
            machSpan.className = 'min-w-0 truncate text-muted-foreground';
            const sepSpan = document.createElement('span');
            sepSpan.className = 'whitespace-pre';
            sepSpan.textContent = ' · ';
            machSpan.appendChild(sepSpan);
            machSpan.appendChild(document.createTextNode(proj.locLabel));

            labelWrap.appendChild(nameSpan);
            labelWrap.appendChild(machSpan);
            innerSpan.appendChild(iconWrap);
            innerSpan.appendChild(labelWrap);
            outerSpan.appendChild(innerSpan);
            btn.appendChild(outerSpan);

            btn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              openProjectViaHost(proj.id);
            });

            h3.appendChild(btn);
            btnWrap.appendChild(h3);
            container.appendChild(btnWrap);

            const actions = document.createElement('div');
            actions.setAttribute('data-testid', 'project-header-actions');
            actions.className = 'absolute right-1 top-0 flex h-full items-center gap-1 opacity-0 group-hover/header:opacity-100 group-focus-within/header:opacity-100';

            const addLink = document.createElement('a');
            addLink.href = `/?project=${encodeURIComponent(proj.id)}`;
            addLink.className = 'agy-button agy-button-icon inline-flex items-center font-medium transition-colors select-none outline-none cursor-pointer justify-center disabled:opacity-50 bg-transparent text-muted-foreground hover:text-foreground hover:bg-secondary focus-visible:text-foreground focus-visible:bg-secondary h-6 w-6 shrink-0 flex items-center justify-center rounded-md hover:bg-sidebar-secondary';
            addLink.setAttribute('aria-label', newConvLabel);
            addLink.setAttribute('data-ag-tip', newConvLabel);
            addLink.appendChild(makePlusIconSvg());
            addLink.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              openProjectViaHost(proj.id);
            });

            actions.appendChild(addLink);
            container.appendChild(actions);
            host.appendChild(container);
          }
        }

        positionMissingProjectsInVirtualList(listEl, host);
      }

      missingProjTimer = setInterval(syncMissingSidebarProjects, 2000);
      setTimeout(syncMissingSidebarProjects, 400);

      document.addEventListener('pointerover', onTipOver, true);
      document.addEventListener('pointerout', onTipOut, true);
      document.addEventListener('pointerdown', hideTopbarTip, true);

      document.addEventListener('paste', onComposerPaste, true);
      document.addEventListener('click', onAddProjectBtnClick, true);
      document.addEventListener('dragenter', onDragEnter, true);
      document.addEventListener('dragover', onDragOver, true);
      document.addEventListener('dragleave', onDragLeave, true);
      document.addEventListener('drop', onDrop, true);
      window.addEventListener('blur', hideDropOverlay);
      window.__agDropProjectFolders = ensureCreateProjectDialogAndAdd;
      window.__agFindExistingProjectByPath = findExistingProjectByPath;

      window.__agInputEnhancementsDestroy = () => {
        hideDropOverlay();
        clearTimeout(toastTimer);
        clearTimeout(userFooterTimer);
        clearInterval(userFooterPollTimer);
        clearInterval(quotaTickerTimer);
        clearInterval(missingProjTimer);
        if (missingProjRaf) { cancelAnimationFrame(missingProjRaf); missingProjRaf = 0; }
        if (missingProjMo) { missingProjMo.disconnect(); missingProjMo = null; }
        if (missingProjScrollEl) {
          missingProjScrollEl.removeEventListener('scroll', scheduleMissingProjReposition);
          missingProjScrollEl = null;
        }
        clearVirtualOffsets(missingProjObservedEl);
        missingProjObservedEl = null;
        lastSplitDataIndex = null;
        lastInsertTop = null;
        lastStandaloneTop = null;
        knownNativeListEl = null;
        knownNativeIds.clear();
        knownNativeNames.clear();
        document.getElementById(MISSING_PROJ_HOST_ID)?.remove();
        document.getElementById(MISSING_PROJ_TOGGLE_ID)?.remove();
        window.removeEventListener('focus', onUserFooterFocus);
        document.removeEventListener('visibilitychange', onUserFooterVisibility);
        if (dlgHintRaf) { cancelAnimationFrame(dlgHintRaf); dlgHintRaf = 0; }
        if (footerAttrMo) { footerAttrMo.disconnect(); footerAttrMo = null; }
        if (dlgHintMo) { dlgHintMo.disconnect(); dlgHintMo = null; }
        document.removeEventListener('pointerover', onTipOver, true);
        document.removeEventListener('pointerout', onTipOut, true);
        document.removeEventListener('pointerdown', hideTopbarTip, true);
        document.getElementById('ag-ba-topbar-tip')?.remove();
        document.getElementById('ag-ba-sidebar-sash')?.remove();
        document.getElementById('ag-ba-sidebar-brand')?.remove();
        document.removeEventListener('paste', onComposerPaste, true);
        document.removeEventListener('click', onAddProjectBtnClick, true);
        document.removeEventListener('dragenter', onDragEnter, true);
        document.removeEventListener('dragover', onDragOver, true);
        document.removeEventListener('dragleave', onDragLeave, true);
        document.removeEventListener('drop', onDrop, true);
        window.removeEventListener('blur', hideDropOverlay);
        document.getElementById(DROP_OVERLAY_ID)?.remove();
        document.getElementById('ag-ba-brief-toast')?.remove();
        document.querySelectorAll('.ag-ba-create-drop-hint').forEach((el) => el.remove());
        const sr = document.getElementById('ag-prism-pulse-bar')?.shadowRoot;
        sr?.getElementById('ag-ba-quota-ticker-css')?.remove();
        sr?.querySelector('.bar')?.removeAttribute('data-ba-qt');
        dropOverlayEl = null;
      };
    })();
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
