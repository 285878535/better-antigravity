// Obsidian Prism - Low-Power 2D Standard Periodic Table View & 9-Locale I18N
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module && typeof module.exports === 'object') module.exports = api;
  if (root && typeof root === 'object') root.__agPeriodic2dView = api;
  if (typeof globalThis === 'object' && globalThis) globalThis.__agPeriodic2dView = api;
  if (typeof window === 'object' && window) window.__agPeriodic2dView = api;
})(
  typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this,
  function () {
    'use strict';

    var I18N_PACKS = {
      'zh-CN': {
        pickerAria: '标准 2D 元素周期表模型选择器', modePill: '低功耗 2D', closeAria: '关闭模型选择器 (Esc)', ctx512k: '512K 上下文', thinkAria: '思考深度',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 激活', orchTitle: '双核编排模式（主规划核 + 1H 高速执行核）',
        orchLockedNote: '编排态锁定 · 点 #0 ORCH 解锁后可单独调用', orch1hNote: '编排态下 1H 自动承担后台高速执行 · 不可设为主规划核',
        blindNote: '待机元素位 · 原子量 ', grpPre: '第 ', grpSuf: ' 族', noModels: '当前宿主未返回可用元素模型',
        effLabels: { off: '关闭', minimal: '极低', low: '低', medium: '中', high: '高', xhigh: '超高', max: '极高' },
        groups: { nonmetal: '活泼非金属', noble: '稀有气体', alkali: '碱金属', alkaline: '碱土金属', metalloid: '类金属', halogen: '卤素', 'post-transition': '后过渡金属', transition: '过渡金属', lanthanoid: '镧系元素', actinoid: '锕系元素' },
        elSub: { 1: '轻量疾速高吞吐推理核', 6: '旗舰深度推理与工程主力', 10: '低延迟流式多模态与创意核', 18: '高精度视觉质检与均衡分析核' },
      },
      'zh-TW': {
        pickerAria: '標準 2D 元素週期表模型選擇器', modePill: '低功耗 2D', closeAria: '關閉模型選擇器 (Esc)', ctx512k: '512K 上下文', thinkAria: '思考深度',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 啟用', orchTitle: '雙核編排模式（主規劃核 + 1H 高速執行核）',
        orchLockedNote: '編排態鎖定 · 點 #0 ORCH 解鎖後可單獨呼叫', orch1hNote: '編排態下 1H 自動承擔背景高速執行 · 不可設為主規劃核',
        blindNote: '待機元素位 · 原子量 ', grpPre: '第 ', grpSuf: ' 族', noModels: '目前宿主未回傳可用元素模型',
        effLabels: { off: '關閉', minimal: '極低', low: '低', medium: '中', high: '高', xhigh: '超高', max: '極高' },
        groups: { nonmetal: '活潑非金屬', noble: '稀有氣體', alkali: '鹼金屬', alkaline: '鹼土金屬', metalloid: '類金屬', halogen: '鹵素', 'post-transition': '後過渡金屬', transition: '過渡金屬', lanthanoid: '鑭系元素', actinoid: '錒系元素' },
        elSub: { 1: '輕量疾速高吞吐推理核', 6: '旗艦深度推理與工程主力', 10: '低延遲串流多模態與創意核', 18: '高精度視覺質檢與均衡分析核' },
      },
      en: {
        pickerAria: 'Low-Power 2D Periodic Table Model Picker', modePill: 'Low-Power 2D', closeAria: 'Close model picker (Esc)', ctx512k: '512K context', thinkAria: 'Thinking Level',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIVE', orchTitle: 'Dual-core planning & 1H background execution',
        orchLockedNote: 'Locked in Orch mode · Unlatch #0 ORCH to use standalone', orch1hNote: '1H runs as fast background executor in Orch mode',
        blindNote: 'Standby element · Atomic mass ', grpPre: 'Group ', grpSuf: '', noModels: 'No live element models detected',
        effLabels: { off: 'Off', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: 'Reactive Nonmetal', noble: 'Noble Gas', alkali: 'Alkali Metal', alkaline: 'Alkaline Earth', metalloid: 'Metalloid', halogen: 'Halogen', 'post-transition': 'Post-Transition', transition: 'Transition Metal', lanthanoid: 'Lanthanoid', actinoid: 'Actinoid' },
        elSub: { 1: 'Agile high-throughput reasoning', 6: 'Deep reasoning & flagship coding', 10: 'Low-latency multimodal & UI craft', 18: 'Visual QA & balanced precision' },
      },
      ja: {
        pickerAria: '省電力 2D 周期表モデルピッカー', modePill: '省電力 2D', closeAria: 'モデル選択を閉じる (Esc)', ctx512k: '512K コンテキスト', thinkAria: '推論レベル',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 有効', orchTitle: 'デュアルコア計画と 1H 高速実行モード',
        orchLockedNote: 'ORCH 固定中 · #0 ORCH 解除で単独利用可能', orch1hNote: 'ORCH 時は 1H が高速実行コアとして動作します',
        blindNote: '待機元素スロット · 原子量 ', grpPre: '第 ', grpSuf: ' 族', noModels: '利用可能な元素モデルが見つかりません',
        effLabels: { off: 'オフ', minimal: '極低', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: '非金属元素', noble: '希ガス', alkali: 'アルカリ金属', alkaline: 'アルカリ土類', metalloid: '半金属', halogen: 'ハロゲン', 'post-transition': '貧金属', transition: '遷移金属', lanthanoid: 'ランタノイド', actinoid: 'アクチノイド' },
        elSub: { 1: '軽量・高スループット推論コア', 6: 'フラッグシップ深層推論・開発主力', 10: '低遅延マルチモーダル・高速応答', 18: '視覚検証・バランス精密分析コア' },
      },
      ko: {
        pickerAria: '저전력 2D 주기율표 모델 선택기', modePill: '저전력 2D', closeAria: '모델 선택기 닫기 (Esc)', ctx512k: '512K 컨텍스트', thinkAria: '사고 수준',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 활성', orchTitle: '듀얼 코어 계획 및 1H 고속 실행 모드',
        orchLockedNote: 'ORCH 잠금 상태 · #0 ORCH 해제 후 단독 사용', orch1hNote: 'ORCH 모드에서 1H는 고속 백그라운드 실행기로 동작',
        blindNote: '대기 원소 슬롯 · 원자량 ', grpPre: '', grpSuf: '족', noModels: '사용 가능한 원소 모델이 없습니다',
        effLabels: { off: '끔', minimal: '최소', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: '비금속', noble: '비활성 기체', alkali: '알칼리 금속', alkaline: '알칼리 토금속', metalloid: '준금속', halogen: '할로젠', 'post-transition': '전이후 금속', transition: '전이 금속', lanthanoid: '란타넘족', actinoid: '악티늄족' },
        elSub: { 1: '경량 고속 처리 추론 코어', 6: '플래그십 심층 추론 및 코딩 주력', 10: '저지연 멀티모달 및 UI 제작 코어', 18: '시각 검증 및 균형 정밀 분석 코어' },
      },
      es: {
        pickerAria: 'Selector de modelos Tabla Periodica 2D', modePill: 'Bajo consumo 2D', closeAria: 'Cerrar selector de modelos (Esc)', ctx512k: 'contexto 512K', thinkAria: 'Nivel de pensamiento',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIVO', orchTitle: 'Planificacion dual y ejecucion rapida en 1H',
        orchLockedNote: 'Bloqueado en modo Orch · Suelta #0 ORCH para usar solo', orch1hNote: 'En modo Orch, 1H actua como ejecutor rapido en segundo plano',
        blindNote: 'Elemento en espera · Masa atomica ', grpPre: 'Grupo ', grpSuf: '', noModels: 'No se detectaron modelos activos',
        effLabels: { off: 'Off', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: 'No metal', noble: 'Gas noble', alkali: 'Metal alcalino', alkaline: 'Alcalinoterreo', metalloid: 'Metaloide', halogen: 'Halogeno', 'post-transition': 'Post-transicion', transition: 'Metal de transicion', lanthanoid: 'Lantanido', actinoid: 'Actinido' },
        elSub: { 1: 'Razonamiento agil de alto rendimiento', 6: 'Razonamiento profundo y codigo insignia', 10: 'Multimodal de baja latencia', 18: 'Control visual y analisis equilibrado' },
      },
      fr: {
        pickerAria: 'Selecteur de modeles Tableau Periodique 2D', modePill: 'Basse conso 2D', closeAria: 'Fermer le selecteur (Esc)', ctx512k: 'contexte 512K', thinkAria: 'Niveau de reflexion',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIF', orchTitle: 'Planification double coeur et execution 1H',
        orchLockedNote: 'Verrouille en mode Orch · Deverrouillez #0 ORCH', orch1hNote: 'En mode Orch, 1H sert d executeur rapide en arriere-plan',
        blindNote: 'Element en veille · Masse atomique ', grpPre: 'Groupe ', grpSuf: '', noModels: 'Aucun modele element actif detecte',
        effLabels: { off: 'Off', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: 'Non-metal', noble: 'Gaz noble', alkali: 'Metal alcalin', alkaline: 'Alcalino-terreux', metalloid: 'Metalloide', halogen: 'Halogene', 'post-transition': 'Post-transition', transition: 'Metal de transition', lanthanoid: 'Lanthanide', actinoid: 'Actinide' },
        elSub: { 1: 'Raisonnement agile a haut debit', 6: 'Raisonnement profond et code phare', 10: 'Multimodal fluide faible latence', 18: 'Verification visuelle et precision' },
      },
      de: {
        pickerAria: 'Energiesparende 2D-Periodensystem-Modellauswahl', modePill: 'Energiespar-2D', closeAria: 'Modellauswahl schliessen (Esc)', ctx512k: '512K Kontext', thinkAria: 'Denktiefe',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · AKTIV', orchTitle: 'Dual-Core-Planung und schnelle 1H-Ausfuehrung',
        orchLockedNote: 'Im Orch-Modus gesperrt · #0 ORCH zum Loessen klicken', orch1hNote: 'Im Orch-Modus arbeitet 1H als schneller Hintergrund-Runner',
        blindNote: 'Standby-Element · Atommasse ', grpPre: 'Gruppe ', grpSuf: '', noModels: 'Keine aktiven Elementmodelle erkannt',
        effLabels: { off: 'Aus', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: 'Nichtmetall', noble: 'Edelgas', alkali: 'Alkalimetall', alkaline: 'Erdalkalimetall', metalloid: 'Halbmetall', halogen: 'Halogen', 'post-transition': 'Nachuebergangsmetall', transition: 'Uebergangsmetall', lanthanoid: 'Lanthanoid', actinoid: 'Actinoid' },
        elSub: { 1: 'Schneller Durchsatz fuer flinke Aufgaben', 6: 'Tiefes Schlussfolgern und Flaggschiff-Code', 10: 'Geringe Latenz und Multimodales', 18: 'Visuelle Pruefung und ausgewogene Praezision' },
      },
      tr: {
        pickerAria: 'Dusuk Guclu 2D Periyodik Tablo Model Secici', modePill: 'Dusuk Guc 2D', closeAria: 'Model seciciyi kapat (Esc)', ctx512k: '512K baglam', thinkAria: 'Dusunme Duzeyi',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · AKTIF', orchTitle: 'Cift cekirdek planlama ve 1H hizli yurutme',
        orchLockedNote: 'Orch modunda kilitli · Tekil kullanim icin #0 ORCH acin', orch1hNote: 'Orch modunda 1H hizli arka plan yurutucusu olarak calisir',
        blindNote: 'Bekleme elementi · Atom kutlesi ', grpPre: 'Grup ', grpSuf: '', noModels: 'Etkin element modeli algilanmadi',
        effLabels: { off: 'Kapali', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' },
        groups: { nonmetal: 'Ametal', noble: 'Soygaz', alkali: 'Alkali Metal', alkaline: 'Toprak Alkali', metalloid: 'Yari Metal', halogen: 'Halojen', 'post-transition': 'Gecis Sonrasi', transition: 'Gecis Metali', lanthanoid: 'Lantanit', actinoid: 'Aktinit' },
        elSub: { 1: 'Cevik yuksek verimli akil yurutme', 6: 'Derin akil yurutme ve amiral gemisi kod', 10: 'Dusuk gecikmeli cok modlu tasarim', 18: 'Gorsel dogrulama ve dengeli hassasiyet' },
      },
    };

    function normalizePeriodicLang(raw) {
      var s = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
      if (!s || s === 'auto') return '';
      if (s === 'yue' || s.indexOf('yue-') === 0 || s === 'zh-yue' || s.indexOf('cantonese') !== -1) return 'zh-CN';
      if (/^zh-(tw|hant|hk|mo)/.test(s) || s === 'tw' || s === 'hant') return 'zh-TW';
      if (/^zh(?:$|-)/.test(s)) return 'zh-CN';
      if (/^(ja|jp)(?:$|-)/.test(s) || s === 'japanese') return 'ja';
      if (/^(ko|kr)(?:$|-)/.test(s) || s === 'korean') return 'ko';
      if (/^es(?:$|-)/.test(s) || s === 'spanish') return 'es';
      if (/^fr(?:$|-)/.test(s) || s === 'french') return 'fr';
      if (/^de(?:$|-)/.test(s) || s === 'german') return 'de';
      if (/^tr(?:$|-)/.test(s) || s === 'turkish') return 'tr';
      if (/^en(?:$|-)/.test(s) || s === 'english') return 'en';
      return '';
    }

    function resolveLocale(doc, rt) {
      try {
        var de = doc && doc.documentElement;
        var attr = (de && de.getAttribute && (de.getAttribute('data-ag-cs-lang') || de.getAttribute('lang'))) || '';
        var nAttr = normalizePeriodicLang(attr);
        if (nAttr) return nAttr;
        var navObj = rt && 'navigator' in rt ? rt.navigator : typeof navigator !== 'undefined' ? navigator : null;
        var nNav = normalizePeriodicLang((navObj && navObj.language) || '');
        if (nNav) return nNav;
      } catch (e) {}
      return 'en';
    }

    function getI18nPack(lang) {
      return I18N_PACKS[normalizePeriodicLang(lang) || 'en'] || I18N_PACKS.en;
    }

    function clearChildren(node) {
      if (!node) return;
      while (node.firstChild) node.removeChild(node.firstChild);
    }

    function buildCloseIconSvg(doc, mkSvg) {
      var svg = mkSvg(doc, 'svg', { width: '12', height: '12', viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true' });
      svg.appendChild(mkSvg(doc, 'path', { d: 'M3 3L9 9M9 3L3 9', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' }));
      return svg;
    }

    function formatAuxPillText(slot, orchLatched, pk, resolveAuxCode) {
      if (slot.id === 'orchestrator') return orchLatched ? pk.orchActive : pk.orchShort;
      var code = typeof resolveAuxCode === 'function' ? resolveAuxCode(slot.id, slot.title || slot.shortLabel) : String(slot.badgeCode || 'AX').slice(0, 2).toUpperCase();
      return code + ' · ' + (slot.shortLabel || slot.title || 'Aux');
    }

    function formatTelemetrySuffix(telemetry, pk) {
      return telemetry && telemetry.available && telemetry.usedLabel && telemetry.maxLabel
        ? telemetry.usedLabel + ' / ' + telemetry.maxLabel
        : pk.ctx512k;
    }

    function createPeriodic2dView(opts) {
      var doc = opts.doc, catalog = opts.catalog, styleApi = opts.styleApi, cb = opts.callbacks || {};
      var mkEl = styleApi.mkEl, mkSvg = styleApi.mkSvg;

      var rootEl = styleApi.markPeriodicOwnedRoot(mkEl(doc, 'div', 'ag-pp2d-root'));
      rootEl.id = styleApi.ROOT_ID;
      rootEl.setAttribute('id', styleApi.ROOT_ID);
      rootEl.setAttribute('role', 'region');
      rootEl.setAttribute('aria-modal', 'false');
      rootEl.setAttribute('data-picker-variant', 'standard');
      rootEl.setAttribute('data-open', '0');

      var shellEl = mkEl(doc, 'div', 'ag-pp2d-shell');
      var gridEl = mkEl(doc, 'div', 'ag-pp2d-grid');
      gridEl.setAttribute('role', 'grid');

      /* 10x3 Golden Well (Groups 3-12, Periods 1-3) */
      var wellEl = mkEl(doc, 'div', 'ag-pp2d-well');
      wellEl.setAttribute('data-testid', 'ag-pp-well');
      var wellTitleEl = mkEl(doc, 'div', 'ag-pp2d-well-title');
      wellTitleEl.setAttribute('data-testid', 'ag-pp-well-title');
      var wellSubEl = mkEl(doc, 'div', 'ag-pp2d-well-sub');
      wellSubEl.setAttribute('data-testid', 'ag-pp-well-sub');
      var effortRowEl = mkEl(doc, 'div', 'ag-pp2d-effort-row');
      var effortBarEl = mkEl(doc, 'div', 'ag-pp2d-effort-bar');
      effortBarEl.setAttribute('role', 'radiogroup');
      effortBarEl.setAttribute('data-testid', 'ag-pp-effort-bar');
      var effortNoteEl = mkEl(doc, 'div', 'ag-pp2d-effort-note');
      effortNoteEl.setAttribute('data-testid', 'ag-pp-effort-note');
      effortNoteEl.hidden = true;
      effortRowEl.appendChild(effortBarEl);
      effortRowEl.appendChild(effortNoteEl);
      wellEl.appendChild(wellTitleEl);
      wellEl.appendChild(wellSubEl);
      wellEl.appendChild(effortRowEl);
      gridEl.appendChild(wellEl);

      /* 90 Periodic Slots covering all 118 IUPAC elements */
      var elements90 = catalog && Array.isArray(catalog.ELEMENTS_90) ? catalog.ELEMENTS_90 : [];
      var cellByZ = new Map();
      for (var i = 0; i < elements90.length; i += 1) {
        (function (slot) {
          var cell = mkEl(doc, 'button', 'ag-pp2d-cell is-blind');
          cell.type = 'button';
          cell.setAttribute('data-z', String(slot.z));
          cell.setAttribute('data-symbol', slot.symbol);
          cell.setAttribute('data-group', slot.group);
          cell.setAttribute('data-available', '0');
          cell.setAttribute('data-orch-locked', '0');
          cell.setAttribute('aria-label', slot.z + ' ' + slot.symbol + ' ' + slot.name);
          styleApi.setStyleVar(cell, 'grid-column', String(slot.col));
          styleApi.setStyleVar(cell, 'grid-row', String(slot.row));
          cell.appendChild(mkEl(doc, 'span', 'ag-pp2d-num', slot.numLabel || String(slot.z)));
          cell.appendChild(mkEl(doc, 'span', 'ag-pp2d-sym', slot.symbol));
          cell.addEventListener('pointerenter', function () { if (cb.onElementHover) cb.onElementHover(slot.z); });
          cell.addEventListener('focus', function () { if (cb.onElementHover) cb.onElementHover(slot.z); });
          cell.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onElementClick) cb.onElementClick(slot.z); });
          cellByZ.set(slot.z, cell);
          gridEl.appendChild(cell);
        })(elements90[i]);
      }
      gridEl.addEventListener('pointerleave', function () { if (cb.onHoverClear) cb.onHoverClear(); });

      /* Bottom 1px hairline + AUX rail */
      var auxRailEl = mkEl(doc, 'div', 'ag-pp2d-aux-rail');
      auxRailEl.setAttribute('data-testid', 'ag-pp-aux-rail');
      var auxListEl = mkEl(doc, 'div', 'ag-pp2d-aux-list');
      var auxMetaEl = mkEl(doc, 'div', 'ag-pp2d-aux-meta');
      var modePillEl = mkEl(doc, 'span', 'ag-pp2d-mode-pill');
      var closeBtnEl = mkEl(doc, 'button', 'ag-pp2d-close-btn');
      closeBtnEl.type = 'button';
      closeBtnEl.setAttribute('data-testid', 'ag-pp-close-btn');
      closeBtnEl.appendChild(buildCloseIconSvg(doc, mkSvg));
      closeBtnEl.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onClose) cb.onClose(); });
      auxMetaEl.appendChild(modePillEl);
      auxMetaEl.appendChild(closeBtnEl);
      auxRailEl.appendChild(auxListEl);
      auxRailEl.appendChild(auxMetaEl);
      auxListEl.addEventListener('pointerleave', function () { if (cb.onHoverClear) cb.onHoverClear(); });

      shellEl.appendChild(gridEl);
      shellEl.appendChild(auxRailEl);
      rootEl.appendChild(shellEl);

      var lastAuxSig = '', lastEffortSig = '';

      function syncCells(state) {
        var availByZ = state.availableByZ, fullByZ = state.fullAvailableByZ, orch = Boolean(state.orchLatched), selZ = state.selectedZ;
        cellByZ.forEach(function (cell, z) {
          var isAvail = Boolean(availByZ && availByZ.has(z));
          var isLocked = Boolean(orch && fullByZ && fullByZ.has(z) && !isAvail);
          var isSel = isAvail && selZ === z;
          var cls = 'ag-pp2d-cell ' + (isAvail ? 'is-avail' : isLocked ? 'is-orch-locked' : 'is-blind') + (isSel ? ' is-selected' : '');
          if (cell.className !== cls) cell.className = cls;
          cell.setAttribute('data-available', isAvail ? '1' : '0');
          cell.setAttribute('data-orch-locked', isLocked ? '1' : '0');
          if (isAvail) { cell.removeAttribute('aria-disabled'); cell.setAttribute('aria-pressed', isSel ? 'true' : 'false'); }
          else { cell.setAttribute('aria-disabled', 'true'); cell.removeAttribute('aria-pressed'); }
        });
      }

      function syncAuxRail(state, pk) {
        var auxAll = Array.isArray(state.effectiveAuxAll) ? state.effectiveAuxAll : [];
        var orch = Boolean(state.orchLatched), selAux = state.selectedAuxIndex;
        var sigParts = [state.lang, orch ? '1' : '0', String(selAux)];
        for (var i = 0; i < auxAll.length; i += 1) {
          var s = auxAll[i];
          if (s && (!s.id || String(s.id).indexOf('blind-') !== 0)) sigParts.push(s.id + ':' + (s.available ? 1 : 0) + ':' + (s.orchLocked ? 1 : 0));
        }
        var nextSig = sigParts.join('|');
        if (nextSig === lastAuxSig) return;
        lastAuxSig = nextSig;
        clearChildren(auxListEl);
        for (var k = 0; k < auxAll.length; k += 1) {
          (function (slot, idx) {
            if (!slot || (slot.id && String(slot.id).indexOf('blind-') === 0)) return;
            var isOrch = slot.id === 'orchestrator', isLocked = Boolean(!isOrch && slot.orchLocked), isSel = Boolean(!isOrch && slot.available && selAux === idx);
            var btn = mkEl(doc, 'button', 'ag-pp2d-aux-btn', formatAuxPillText(slot, orch, pk, state.resolveAuxCode));
            btn.type = 'button';
            btn.setAttribute('data-aux-id', slot.id);
            btn.setAttribute('data-aux-index', String(idx));
            btn.setAttribute('data-available', slot.available ? '1' : '0');
            btn.setAttribute('data-orch-locked', isLocked ? '1' : '0');
            if (isOrch) {
              btn.setAttribute('data-latched', orch ? '1' : '0');
              btn.setAttribute('aria-pressed', orch ? 'true' : 'false');
              if (orch) btn.classList.add('is-orch-latched');
            } else if (isLocked) {
              btn.classList.add('is-orch-locked');
              btn.setAttribute('aria-disabled', 'true');
            } else {
              if (isSel) btn.classList.add('is-selected');
              if (slot.available) btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
              else btn.setAttribute('aria-disabled', 'true');
            }
            btn.addEventListener('pointerenter', function () { if (cb.onAuxHover) cb.onAuxHover(idx); });
            btn.addEventListener('focus', function () { if (cb.onAuxHover) cb.onAuxHover(idx); });
            btn.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onAuxClick) cb.onAuxClick(idx); });
            auxListEl.appendChild(btn);
          })(auxAll[k], k);
        }
      }

      function syncEffortControls(levels, activeEffort, noteText, pk, targetKey) {
        if (noteText) {
          effortBarEl.hidden = true;
          effortNoteEl.hidden = false;
          effortNoteEl.textContent = noteText;
          lastEffortSig = 'note:' + noteText;
          return;
        }
        effortNoteEl.hidden = true;
        if (!Array.isArray(levels) || !levels.length) { effortBarEl.hidden = true; lastEffortSig = 'empty'; return; }
        effortBarEl.hidden = false;
        effortBarEl.setAttribute('aria-label', pk.thinkAria);
        var sig = targetKey + ':' + activeEffort + ':' + levels.map(function (lv) { return lv.effort; }).join(',');
        if (sig === lastEffortSig) return;
        lastEffortSig = sig;
        clearChildren(effortBarEl);
        for (var i = 0; i < levels.length; i += 1) {
          (function (lv) {
            var isAct = lv.effort === activeEffort;
            var btn = mkEl(doc, 'button', 'ag-pp2d-effort-btn' + (isAct ? ' is-active' : ''), (pk.effLabels && pk.effLabels[lv.effort]) || lv.label || lv.effort);
            btn.type = 'button';
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', isAct ? 'true' : 'false');
            btn.setAttribute('data-ag-pp-effort', lv.effort);
            btn.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onEffortClick) cb.onEffortClick(lv.effort); });
            effortBarEl.appendChild(btn);
          })(levels[i]);
        }
      }

      function syncWell(state, pk) {
        var ctxSuf = formatTelemetrySuffix(state.telemetry, pk), isZh = state.lang === 'zh-CN' || state.lang === 'zh-TW', orch = Boolean(state.orchLatched);
        var slotByZ = catalog && catalog.SLOT_BY_Z;
        if (state.hoveredZ !== null && (!state.availableByZ || !state.availableByZ.has(state.hoveredZ))) {
          var hSlot = slotByZ && slotByZ.get(state.hoveredZ);
          if (hSlot) {
            var isHostLocked = Boolean(orch && state.fullAvailableByZ && state.fullAvailableByZ.has(state.hoveredZ));
            wellTitleEl.textContent = hSlot.z + hSlot.symbol + ' · ' + (isZh && hSlot.zh ? hSlot.name + ' (' + hSlot.zh + ')' : hSlot.name) + ' · ' + hSlot.mass + ' u';
            if (isHostLocked) {
              wellSubEl.textContent = hSlot.z === 1 ? pk.orch1hNote : pk.orchLockedNote;
              syncEffortControls([], '', pk.orchLockedNote, pk, 'lock-' + hSlot.z);
            } else {
              wellSubEl.textContent = pk.grpPre + hSlot.col + pk.grpSuf + ' · ' + ((pk.groups && pk.groups[hSlot.group]) || hSlot.group);
              syncEffortControls([], '', pk.blindNote + hSlot.mass + ' u', pk, 'blind-' + hSlot.z);
            }
            return;
          }
        }
        if (state.hoveredAuxIndex !== null && state.effectiveAuxAll && state.effectiveAuxAll[state.hoveredAuxIndex]) {
          var hAux = state.effectiveAuxAll[state.hoveredAuxIndex];
          if (hAux.id === 'orchestrator') {
            wellTitleEl.textContent = (orch ? pk.orchActive : pk.orchShort) + ' · Orchestrator';
            wellSubEl.textContent = pk.orchTitle + ' · ' + ctxSuf;
            syncEffortControls([], '', pk.orchTitle, pk, 'aux-orch');
            return;
          }
          wellTitleEl.textContent = formatAuxPillText(hAux, orch, pk, state.resolveAuxCode) + ' · ' + hAux.title;
          if (hAux.orchLocked) {
            wellSubEl.textContent = pk.orchLockedNote;
            syncEffortControls([], '', pk.orchLockedNote, pk, 'aux-lock-' + hAux.id);
          } else {
            wellSubEl.textContent = ((isZh ? hAux.taglineZh || hAux.taglineEn : hAux.taglineEn) || hAux.title) + ' · ' + ctxSuf;
            syncEffortControls(hAux.levels, state.getEffortForAux(state.hoveredAuxIndex, hAux), '', pk, 'aux-' + hAux.id);
          }
          return;
        }
        var focusZ = state.hoveredZ !== null && state.availableByZ && state.availableByZ.has(state.hoveredZ) ? state.hoveredZ : state.selectedZ;
        if (focusZ !== null && state.availableByZ && state.availableByZ.has(focusZ)) {
          var entry = state.availableByZ.get(focusZ);
          var pre = orch ? (state.formatOrchElBadge ? state.formatOrchElBadge(focusZ) : '0·' + focusZ + entry.symbol) : focusZ + entry.symbol;
          wellTitleEl.textContent = orch ? pre + ' · Orchestrator (' + entry.name + ' + 1H)' : pre + ' · ' + entry.baseName;
          wellSubEl.textContent = (orch ? pk.orchTitle : (pk.elSub && pk.elSub[focusZ]) || entry.name) + ' · ' + ctxSuf;
          syncEffortControls(entry.levels, state.getEffortForZ(focusZ, entry), '', pk, 'el-' + focusZ);
          return;
        }
        if (state.selectedAuxIndex !== null && state.effectiveAuxAll && state.effectiveAuxAll[state.selectedAuxIndex]) {
          var sAux = state.effectiveAuxAll[state.selectedAuxIndex];
          var aPre = orch ? (state.formatOrchAuxBadge ? state.formatOrchAuxBadge(sAux.id, sAux.shortLabel || sAux.title) : '0·' + sAux.shortLabel) : formatAuxPillText(sAux, orch, pk, state.resolveAuxCode);
          wellTitleEl.textContent = orch ? aPre + ' · Orchestrator (' + sAux.title + ' + 1H)' : aPre + ' · ' + sAux.title;
          wellSubEl.textContent = (orch ? pk.orchTitle : (isZh ? sAux.taglineZh || sAux.taglineEn : sAux.taglineEn) || sAux.title) + ' · ' + ctxSuf;
          syncEffortControls(sAux.levels, state.getEffortForAux(state.selectedAuxIndex, sAux), '', pk, 'sel-aux-' + sAux.id);
          return;
        }
        wellTitleEl.textContent = pk.modePill;
        wellSubEl.textContent = pk.noModels;
        syncEffortControls([], '', '', pk, 'none');
      }

      function sync(state) {
        var pk = getI18nPack(state.lang), prof = state.profile || { id: 'obsidian-dark', theme: 'dark', accent: 'follow', corners: 'balanced', isMono: false };
        rootEl.setAttribute('aria-label', pk.pickerAria);
        rootEl.setAttribute('data-kit', prof.id);
        rootEl.setAttribute('data-theme', prof.theme);
        rootEl.setAttribute('data-accent', prof.accent || 'follow');
        rootEl.setAttribute('data-corners', prof.corners || 'balanced');
        rootEl.setAttribute('data-mono', prof.isMono ? '1' : '0');
        rootEl.setAttribute('data-orch-latched', state.orchLatched ? '1' : '0');
        rootEl.setAttribute('data-compact', state.compactTier || 'wide');
        rootEl.setAttribute('data-short-viewport', state.shortViewport ? '1' : '0');
        modePillEl.textContent = pk.modePill;
        closeBtnEl.setAttribute('aria-label', pk.closeAria);
        closeBtnEl.title = pk.closeAria;
        syncCells(state);
        syncAuxRail(state, pk);
        syncWell(state, pk);
      }

      return {
        rootEl: rootEl, shellEl: shellEl, gridEl: gridEl, wellEl: wellEl, cellByZ: cellByZ, sync: sync,
        destroy: function () { styleApi.safeRemove(rootEl); cellByZ.clear(); lastAuxSig = ''; lastEffortSig = ''; },
      };
    }

    function buildOrchestratorRegistry(hostCtx, catalog) {
      var allowedZSet = new Set(), allowedAuxIdSet = new Set(), plannerByZ = new Map(), plannerByAuxId = new Map();
      var effLabels = (catalog && catalog.EFFORT_LABELS) || {};
      var record = function (rawOpt, forcedEff) {
        if (!rawOpt) return;
        var obj = typeof rawOpt === 'string' ? { label: rawOpt, value: rawOpt } : rawOpt;
        if (!obj || typeof obj.label !== 'string' || !obj.label.trim()) return;
        var pEl = catalog.parseElementModelLabel(obj);
        if (pEl) {
          allowedZSet.add(pEl.slotZ);
          var eCode = forcedEff ? catalog.normalizeEnEffortWord(forcedEff) : pEl.effort || 'high';
          if (!effLabels[eCode]) eCode = 'high';
          var zm = plannerByZ.get(pEl.slotZ) || new Map();
          plannerByZ.set(pEl.slotZ, zm);
          if (!zm.has(eCode)) zm.set(eCode, obj);
          return;
        }
        var cls = catalog.classifyNonElementOption(obj, forcedEff);
        if (cls && cls.groupKey && cls.groupKey !== 'orchestrator') {
          allowedAuxIdSet.add(cls.groupKey);
          var am = plannerByAuxId.get(cls.groupKey) || new Map();
          plannerByAuxId.set(cls.groupKey, am);
          if (!am.has(cls.variantEffort || 'high')) am.set(cls.variantEffort || 'high', obj);
        }
      };
      if (hostCtx && Array.isArray(hostCtx.orchestratorPlanners)) {
        for (var i = 0; i < hostCtx.orchestratorPlanners.length; i += 1) record(hostCtx.orchestratorPlanners[i], '');
      }
      if (hostCtx && hostCtx.orchestratorPlannerIndex instanceof Map) {
        hostCtx.orchestratorPlannerIndex.forEach(function (inner) {
          if (inner instanceof Map) inner.forEach(function (o, ek) { record(o, String(ek || '')); });
        });
      }
      if (allowedZSet.size === 0 && allowedAuxIdSet.size === 0) {
        allowedZSet.add(6); allowedZSet.add(10); allowedZSet.add(18); allowedAuxIdSet.add('claude-opus');
      }
      return { allowedZSet: allowedZSet, allowedAuxIdSet: allowedAuxIdSet, plannerByZ: plannerByZ, plannerByAuxId: plannerByAuxId };
    }

    function mergeOrderedLevels(baseLevels, plannerMap, catalog) {
      var order = (catalog && catalog.EFFORT_ORDER) || ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
      var labels = (catalog && catalog.EFFORT_LABELS) || {};
      var byEff = new Map(), out = [];
      for (var i = 0; Array.isArray(baseLevels) && i < baseLevels.length; i += 1) {
        if (baseLevels[i] && baseLevels[i].effort) byEff.set(baseLevels[i].effort, Object.assign({}, baseLevels[i]));
      }
      if (plannerMap instanceof Map) {
        plannerMap.forEach(function (opt, eff) {
          if (!byEff.has(eff)) byEff.set(eff, { effort: eff, label: labels[eff] || eff, option: opt, modelOption: opt });
        });
      }
      for (var k = 0; k < order.length; k += 1) if (byEff.has(order[k])) out.push(byEff.get(order[k]));
      byEff.forEach(function (lv, key) { if (order.indexOf(key) === -1) out.push(lv); });
      return out;
    }

    function classifyDirectAuxBadge(rawLabel, modelId, orchLabelFn) {
      var hay = (String(rawLabel || '') + ' ' + String(modelId || '')).toLowerCase();
      if (!hay.trim()) return null;
      if (/orchestrator|编排|调度器/.test(hay)) return { kind: 'aux', auxId: 'orchestrator', shortLabel: orchLabelFn ? orchLabelFn() : '0·6C', miniKey: 'orchestrator' };
      if (/\bopus\b/.test(hay)) return { kind: 'aux', auxId: 'claude-opus', shortLabel: 'OP', miniKey: 'claude' };
      if (/\bsonnet\b/.test(hay)) return { kind: 'aux', auxId: 'claude-sonnet', shortLabel: 'SN', miniKey: 'claude' };
      if (/\bhaiku\b/.test(hay)) return { kind: 'aux', auxId: 'claude-haiku', shortLabel: 'HK', miniKey: 'claude' };
      if (/\b(?:claude|anthropic)\b/.test(hay)) return { kind: 'aux', auxId: 'claude-sonnet', shortLabel: 'CL', miniKey: 'claude' };
      if (/\bflash\b/.test(hay)) return { kind: 'aux', auxId: 'flash', shortLabel: 'FL', miniKey: 'flash' };
      if (/\bcodex\b/.test(hay)) return { kind: 'aux', auxId: 'codex', shortLabel: 'CX', miniKey: 'gpt' };
      if (/\b(?:gpt|openai)\b|\bo[134](?:-[a-z0-9]+)?\b/.test(hay)) return { kind: 'aux', auxId: 'gpt-oss', shortLabel: 'GP', miniKey: 'gpt' };
      return null;
    }

    function placeMiniBadge(btn, badge) {
      var glyph = typeof btn.querySelector === 'function' ? btn.querySelector('.ag-cs-model-glyph') : null;
      if (glyph && glyph.parentNode === btn && typeof btn.insertBefore === 'function') {
        if (badge.parentNode !== btn || glyph.nextSibling !== badge) {
          if (glyph.nextSibling) btn.insertBefore(badge, glyph.nextSibling); else btn.appendChild(badge);
        }
        return;
      }
      if (typeof btn.insertBefore === 'function' && btn.firstChild) { if (btn.firstChild !== badge) btn.insertBefore(badge, btn.firstChild); return; }
      if (badge.parentNode !== btn && typeof btn.appendChild === 'function') btn.appendChild(badge);
    }

    return {
      I18N_PACKS: I18N_PACKS, normalizePeriodicLang: normalizePeriodicLang,
      resolveLocale: resolveLocale, getI18nPack: getI18nPack, createPeriodic2dView: createPeriodic2dView,
      buildOrchestratorRegistry: buildOrchestratorRegistry, mergeOrderedLevels: mergeOrderedLevels,
      classifyDirectAuxBadge: classifyDirectAuxBadge, placeMiniBadge: placeMiniBadge,
    };
  }
);
