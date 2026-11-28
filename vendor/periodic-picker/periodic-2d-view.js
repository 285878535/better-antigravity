// Obsidian Prism - Low-Power 2D Standard Periodic Table View & 9-Locale I18N (v2)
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

    var EFF_EN = { off: 'Off', minimal: 'Min', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' };
    var EFF_ZH = { off: '关闭', minimal: '极低', low: '低', medium: '中', high: '高', xhigh: '超高', max: '极高' };
    var EFF_TW = { off: '關閉', minimal: '極低', low: '低', medium: '中', high: '高', xhigh: '超高', max: '極高' };
    function mkEff(off, min) { return { off: off, minimal: min, low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra', max: 'Max' }; }

    var I18N_PACKS = {
      'zh-CN': {
        pickerAria: '标准 2D 元素周期表模型选择器', modePill: '低功耗 2D', closeAria: '关闭模型选择器 (Esc)', ctx512k: '512K 上下文', thinkAria: '思考深度',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 激活', orchTitle: '双核编排模式（主规划核 + 1H 执行核）',
        orchLockedNote: '当前已开启 #0 编排器，仅规划核可用（点 #0 关闭）', orch1hNote: '当前已开启 #0 编排器，1H 任后台执行核（点 #0 关闭）',
        noTiersNote: '自适应推理 · 无多档思考切换', grpPre: '第 ', grpSuf: ' 族', noModels: '当前宿主未返回可用模型', effLabels: EFF_ZH,
        groups: { nonmetal: '活泼非金属', noble: '稀有气体', alkali: '碱金属', alkaline: '碱土金属', metalloid: '类金属', halogen: '卤素', 'post-transition': '后过渡金属', transition: '过渡金属', lanthanoid: '镧系元素', actinoid: '锕系元素' },
        elSub: { 1: '轻量高速推理 · 高吞吐日常任务', 6: '深度推理与复杂工程主力', 10: '低延迟多模态与交互构建', 18: '均衡推理与视觉校验' },
        auxSub: { 'claude-opus': '深度代码审计、架构设计与写作', 'claude-sonnet': '日常编码与快速迭代', 'claude-haiku': '轻量低延迟日常响应', flash: '极速轻量响应', 'gpt-oss': '通用推理与开放任务', codex: '专注代码生成与重构' },
      },
      'zh-TW': {
        pickerAria: '標準 2D 元素週期表模型選擇器', modePill: '低功耗 2D', closeAria: '關閉模型選擇器 (Esc)', ctx512k: '512K 上下文', thinkAria: '思考深度',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 啟用', orchTitle: '雙核編排模式（主規劃核 + 1H 執行核）',
        orchLockedNote: '目前已開啟 #0 編排器，僅規劃核可用（點 #0 關閉）', orch1hNote: '目前已開啟 #0 編排器，1H 任背景執行核（點 #0 關閉）',
        noTiersNote: '自適應推理 · 無多檔思考切換', grpPre: '第 ', grpSuf: ' 族', noModels: '目前宿主未回傳可用模型', effLabels: EFF_TW,
        groups: { nonmetal: '活潑非金屬', noble: '稀有氣體', alkali: '鹼金屬', alkaline: '鹼土金屬', metalloid: '類金屬', halogen: '鹵素', 'post-transition': '後過渡金屬', transition: '過渡金屬', lanthanoid: '鑭系元素', actinoid: '錒系元素' },
        elSub: { 1: '輕量高速推理 · 高吞吐日常任務', 6: '深度推理與複雜工程主力', 10: '低延遲多模態與互動建置', 18: '均衡推理與視覺校驗' },
        auxSub: { 'claude-opus': '深度程式碼審計、架構設計與寫作', 'claude-sonnet': '日常編碼與快速迭代', 'claude-haiku': '輕量低延遲日常回應', flash: '極速輕量回應', 'gpt-oss': '通用推理與開放任務', codex: '專注程式碼生成與重構' },
      },
      en: {
        pickerAria: 'Low-Power 2D Periodic Table Model Picker', modePill: 'Low-Power 2D', closeAria: 'Close model picker (Esc)', ctx512k: '512K context', thinkAria: 'Thinking Level',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIVE', orchTitle: 'Dual-core planning & 1H background execution',
        orchLockedNote: '#0 Orchestrator active · Planners only (click #0 to turn off)', orch1hNote: '#0 Orchestrator active · 1H runs background steps (click #0 to turn off)',
        noTiersNote: 'Adaptive reasoning · No thinking tiers', grpPre: 'Group ', grpSuf: '', noModels: 'No live models detected', effLabels: EFF_EN,
        groups: { nonmetal: 'Reactive Nonmetal', noble: 'Noble Gas', alkali: 'Alkali Metal', alkaline: 'Alkaline Earth', metalloid: 'Metalloid', halogen: 'Halogen', 'post-transition': 'Post-Transition', transition: 'Transition Metal', lanthanoid: 'Lanthanoid', actinoid: 'Actinoid' },
        elSub: { 1: 'Fast lightweight reasoning & high throughput', 6: 'Deep reasoning & complex engineering', 10: 'Low-latency multimodal & UI building', 18: 'Balanced reasoning & visual verification' },
        auxSub: { 'claude-opus': 'Deep code audit, architecture & writing', 'claude-sonnet': 'Everyday coding & fast iteration', 'claude-haiku': 'Lightweight low-latency assistant', flash: 'Fast lightweight responses', 'gpt-oss': 'General reasoning & open tasks', codex: 'Focused code generation & refactoring' },
      },
      ja: {
        pickerAria: '省電力 2D 周期表モデルピッカー', modePill: '省電力 2D', closeAria: 'モデル選択を閉じる (Esc)', ctx512k: '512K コンテキスト', thinkAria: '推論レベル',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 有効', orchTitle: 'デュアルコア計画と 1H 実行モード',
        orchLockedNote: '#0 ORCH 有効中 · 計画コアのみ選択可（#0 で解除）', orch1hNote: '#0 ORCH 有効中 · 1H は高速実行コア担当（#0 で解除）',
        noTiersNote: 'アダプティブ推論 · 推論レベル切替なし', grpPre: '第 ', grpSuf: ' 族', noModels: '利用可能なモデルが見つかりません', effLabels: mkEff('オフ', '極低'),
        groups: { nonmetal: '非金属元素', noble: '希ガス', alkali: 'アルカリ金属', alkaline: 'アルカリ土類', metalloid: '半金属', halogen: 'ハロゲン', 'post-transition': '貧金属', transition: '遷移金属', lanthanoid: 'ランタノイド', actinoid: 'アクチノイド' },
        elSub: { 1: '軽量・高スループット推論', 6: '深層推論と複雑な開発タスク', 10: '低遅延マルチモーダルと UI 制作', 18: 'バランスの取れた推論と視覚検証' },
        auxSub: { 'claude-opus': '深いコード監査・設計・執筆', 'claude-sonnet': '日常的なコーディングと高速反復', 'claude-haiku': '軽量・低遅延アシスタント', flash: '高速・軽量レスポンス', 'gpt-oss': '汎用推論とオープンタスク', codex: 'コード生成とリファクタリング特化' },
      },
      ko: {
        pickerAria: '저전력 2D 주기율표 모델 선택기', modePill: '저전력 2D', closeAria: '모델 선택기 닫기 (Esc)', ctx512k: '512K 컨텍스트', thinkAria: '사고 수준',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · 활성', orchTitle: '듀얼 코어 계획 및 1H 실행 모드',
        orchLockedNote: '#0 오케스트레이터 활성 · 플래너만 선택 가능 (#0 클릭해 해제)', orch1hNote: '#0 오케스트레이터 활성 · 1H는 실행기 담당 (#0 클릭해 해제)',
        noTiersNote: '적응형 추론 · 사고 단계 조절 없음', grpPre: '', grpSuf: '족', noModels: '사용 가능한 모델이 없습니다', effLabels: mkEff('끔', '최소'),
        groups: { nonmetal: '비금속', noble: '비활성 기체', alkali: '알칼리 금속', alkaline: '알칼리 토금속', metalloid: '준금속', halogen: '할로젠', 'post-transition': '전이후 금속', transition: '전이 금속', lanthanoid: '란타넘족', actinoid: '악티늄족' },
        elSub: { 1: '경량 고속 추론 및 높은 처리량', 6: '심층 추론과 복잡한 엔지니어링', 10: '저지연 멀티모달 및 UI 구현', 18: '균형 잡힌 추론과 시각 검증' },
        auxSub: { 'claude-opus': '심층 코드 감사, 아키텍처 설계 및 작문', 'claude-sonnet': '일상 코딩과 빠른 반복 작업', 'claude-haiku': '경량 저지연 응답', flash: '빠른 경량 응답', 'gpt-oss': '범용 추론 및 개방형 작업', codex: '코드 생성 및 리팩터링 특화' },
      },
      es: {
        pickerAria: 'Selector de modelos Tabla Periodica 2D', modePill: 'Bajo consumo 2D', closeAria: 'Cerrar selector de modelos (Esc)', ctx512k: 'contexto 512K', thinkAria: 'Nivel de pensamiento',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIVO', orchTitle: 'Planificacion dual y ejecucion rapida en 1H',
        orchLockedNote: '#0 Orch activo · Solo planificadores (clic en #0 para desactivar)', orch1hNote: '#0 Orch activo · 1H ejecuta en segundo plano (clic en #0 para desactivar)',
        noTiersNote: 'Razonamiento adaptable · Sin niveles de pensamiento', grpPre: 'Grupo ', grpSuf: '', noModels: 'No se detectaron modelos activos', effLabels: EFF_EN,
        groups: { nonmetal: 'No metal', noble: 'Gas noble', alkali: 'Metal alcalino', alkaline: 'Alcalinoterreo', metalloid: 'Metaloide', halogen: 'Halogeno', 'post-transition': 'Post-transicion', transition: 'Metal de transicion', lanthanoid: 'Lantanido', actinoid: 'Actinido' },
        elSub: { 1: 'Razonamiento rapido de alto rendimiento', 6: 'Razonamiento profundo e ingenieria compleja', 10: 'Multimodal de baja latencia e interfaces', 18: 'Razonamiento equilibrado y control visual' },
        auxSub: { 'claude-opus': 'Auditoria de codigo, arquitectura y redaccion', 'claude-sonnet': 'Codigo diario e iteracion rapida', 'claude-haiku': 'Asistente ligero de baja latencia', flash: 'Respuestas rapidas y ligeras', 'gpt-oss': 'Razonamiento general y tareas abiertas', codex: 'Generacion y refactorizacion de codigo' },
      },
      fr: {
        pickerAria: 'Selecteur de modeles Tableau Periodique 2D', modePill: 'Basse conso 2D', closeAria: 'Fermer le selecteur (Esc)', ctx512k: 'contexte 512K', thinkAria: 'Niveau de reflexion',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · ACTIF', orchTitle: 'Planification double coeur et execution 1H',
        orchLockedNote: '#0 Orch actif · Planificateurs seuls (cliquer #0 pour desactiver)', orch1hNote: '#0 Orch actif · 1H execute en arriere-plan (cliquer #0 pour desactiver)',
        noTiersNote: 'Raisonnement adaptatif · Aucun palier de reflexion', grpPre: 'Groupe ', grpSuf: '', noModels: 'Aucun modele actif detecte', effLabels: EFF_EN,
        groups: { nonmetal: 'Non-metal', noble: 'Gaz noble', alkali: 'Metal alcalin', alkaline: 'Alcalino-terreux', metalloid: 'Metaloide', halogen: 'Halogene', 'post-transition': 'Post-transition', transition: 'Metal de transition', lanthanoid: 'Lanthanide', actinoid: 'Actinide' },
        elSub: { 1: 'Raisonnement rapide a haut debit', 6: 'Raisonnement profond et ingenierie complexe', 10: 'Multimodal faible latence et interfaces', 18: 'Raisonnement equilibre et verification visuelle' },
        auxSub: { 'claude-opus': 'Audit de code, architecture et redaction', 'claude-sonnet': 'Code quotidien et iteration rapide', 'claude-haiku': 'Assistant leger a faible latence', flash: 'Reponses rapides et legeres', 'gpt-oss': 'Raisonnement general et taches ouvertes', codex: 'Generation et refactorisation de code' },
      },
      de: {
        pickerAria: 'Energiesparende 2D-Periodensystem-Modellauswahl', modePill: 'Energiespar-2D', closeAria: 'Modellauswahl schliessen (Esc)', ctx512k: '512K Kontext', thinkAria: 'Denktiefe',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · AKTIV', orchTitle: 'Dual-Core-Planung und schnelle 1H-Ausfuehrung',
        orchLockedNote: '#0 Orch aktiv · Nur Planer verfuegbar (#0 zum Deaktivieren klicken)', orch1hNote: '#0 Orch aktiv · 1H laeuft als Hintergrund-Runner (#0 zum Deaktivieren)',
        noTiersNote: 'Adaptives Schlussfolgern · Keine Denkstufen', grpPre: 'Gruppe ', grpSuf: '', noModels: 'Keine aktiven Modelle erkannt', effLabels: mkEff('Aus', 'Min'),
        groups: { nonmetal: 'Nichtmetall', noble: 'Edelgas', alkali: 'Alkalimetall', alkaline: 'Erdalkalimetall', metalloid: 'Halbmetall', halogen: 'Halogen', 'post-transition': 'Nachuebergangsmetall', transition: 'Uebergangsmetall', lanthanoid: 'Lanthanoid', actinoid: 'Actinoid' },
        elSub: { 1: 'Schnelles Schlussfolgern mit hohem Durchsatz', 6: 'Tiefes Schlussfolgern und komplexe Entwicklung', 10: 'Geringe Latenz, Multimodal und UI', 18: 'Ausgewogenes Schlussfolgern und Sichtpruefung' },
        auxSub: { 'claude-opus': 'Tiefe Code-Pruefung, Architektur und Texte', 'claude-sonnet': 'Alltaegliches Coding und schnelle Iteration', 'claude-haiku': 'Leichter Assistent mit geringer Latenz', flash: 'Schnelle leichte Antworten', 'gpt-oss': 'Allgemeines Schlussfolgern und offene Aufgaben', codex: 'Code-Generierung und Refactoring' },
      },
      tr: {
        pickerAria: 'Dusuk Guclu 2D Periyodik Tablo Model Secici', modePill: 'Dusuk Guc 2D', closeAria: 'Model seciciyi kapat (Esc)', ctx512k: '512K baglam', thinkAria: 'Dusunme Duzeyi',
        orchShort: '#0 ORCH', orchActive: '#0 ORCH · AKTIF', orchTitle: 'Cift cekirdek planlama ve 1H hizli yurutme',
        orchLockedNote: '#0 Orch etkin · Yalnizca planlayicilar (kapatmak icin #0 tiklayin)', orch1hNote: '#0 Orch etkin · 1H arka plan yurutucusudur (kapatmak icin #0)',
        noTiersNote: 'Uyarlanabilir akil yurutme · Dusunme kademesi yok', grpPre: 'Grup ', grpSuf: '', noModels: 'Etkin model algilanmadi', effLabels: mkEff('Kapali', 'Min'),
        groups: { nonmetal: 'Ametal', noble: 'Soygaz', alkali: 'Alkali Metal', alkaline: 'Toprak Alkali', metalloid: 'Yari Metal', halogen: 'Halojen', 'post-transition': 'Gecis Sonrasi', transition: 'Gecis Metali', lanthanoid: 'Lantanit', actinoid: 'Aktinit' },
        elSub: { 1: 'Hizli hafif akil yurutme ve yuksek verim', 6: 'Derin akil yurutme ve karmasik muhendislik', 10: 'Dusuk gecikmeli cok modlu arayuz', 18: 'Dengeli akil yurutme ve gorsel kontrol' },
        auxSub: { 'claude-opus': 'Derin kod denetimi, mimari ve yazim', 'claude-sonnet': 'Gunluk kodlama ve hizli yineleme', 'claude-haiku': 'Hafif dusuk gecikmeli asistan', flash: 'Hizli ve hafif yanitlar', 'gpt-oss': 'Genel akil yurutme ve acik gorevler', codex: 'Kod uretimi ve yeniden duzenleme' },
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
        var nA = normalizePeriodicLang((de && de.getAttribute && (de.getAttribute('data-ag-cs-lang') || de.getAttribute('lang'))) || '');
        if (nA) return nA;
        var nav = rt && 'navigator' in rt ? rt.navigator : typeof navigator !== 'undefined' ? navigator : null;
        var nN = normalizePeriodicLang((nav && nav.language) || '');
        if (nN) return nN;
      } catch (e) {}
      return 'en';
    }

    function getI18nPack(lang) { return I18N_PACKS[normalizePeriodicLang(lang) || 'en'] || I18N_PACKS.en; }
    function clearChildren(n) { if (!n) return; while (n.firstChild) n.removeChild(n.firstChild); }

    function mkCloseSvg(doc, mkSvg) {
      var s = mkSvg(doc, 'svg', { width: '12', height: '12', viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true' });
      s.appendChild(mkSvg(doc, 'path', { d: 'M3 3L9 9M9 3L3 9', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' }));
      return s;
    }

    function auxCode(slot, fn) {
      return typeof fn === 'function' ? fn(slot.id, slot.title || slot.shortLabel) : String(slot.badgeCode || 'AX').slice(0, 2).toUpperCase();
    }
    function fmtAuxBtn(slot, orch, pk, fn) {
      return slot.id === 'orchestrator' ? (orch ? pk.orchActive : pk.orchShort) : auxCode(slot, fn) + ' · ' + (slot.shortLabel || slot.title || 'Aux');
    }
    function fmtAuxTitle(slot, orch, pk, fn) {
      return slot.id === 'orchestrator' ? (orch ? pk.orchActive : pk.orchShort) + ' · Orchestrator' : auxCode(slot, fn) + ' · ' + (slot.title || slot.shortLabel || 'Aux');
    }
    function auxSub(slot, pk) {
      return !slot ? '' : slot.nativeDescription || (pk.auxSub && pk.auxSub[slot.id]) || slot.title || slot.shortLabel || '';
    }
    function fmtCtx(tel, pk) {
      return tel && tel.available && tel.usedLabel && tel.maxLabel ? tel.usedLabel + ' / ' + tel.maxLabel : pk.ctx512k;
    }

    function createPeriodic2dView(opts) {
      var doc = opts.doc, cat = opts.catalog, sty = opts.styleApi, cb = opts.callbacks || {};
      var mkEl = sty.mkEl, mkSvg = sty.mkSvg;

      var rootEl = sty.markPeriodicOwnedRoot(mkEl(doc, 'div', 'ag-pp2d-root'));
      rootEl.id = sty.ROOT_ID;
      rootEl.setAttribute('id', sty.ROOT_ID);
      rootEl.setAttribute('role', 'region');
      rootEl.setAttribute('aria-modal', 'false');
      rootEl.setAttribute('data-picker-variant', 'standard');
      rootEl.setAttribute('data-open', '0');

      var shellEl = mkEl(doc, 'div', 'ag-pp2d-shell');
      var gridEl = mkEl(doc, 'div', 'ag-pp2d-grid');
      gridEl.setAttribute('role', 'grid');

      var wellEl = mkEl(doc, 'div', 'ag-pp2d-well');
      wellEl.setAttribute('data-testid', 'ag-pp-well');
      var wTitle = mkEl(doc, 'div', 'ag-pp2d-well-title');
      wTitle.setAttribute('data-testid', 'ag-pp-well-title');
      var wSub = mkEl(doc, 'div', 'ag-pp2d-well-sub muted');
      wSub.setAttribute('data-testid', 'ag-pp-well-sub');
      var effRow = mkEl(doc, 'div', 'ag-pp2d-effort-row');
      var effBar = mkEl(doc, 'div', 'ag-pp2d-effort-bar');
      effBar.setAttribute('role', 'radiogroup');
      effBar.setAttribute('data-testid', 'ag-pp-effort-bar');
      var effCur = mkEl(doc, 'span', 'ag-pp2d-effort-cursor');
      effCur.setAttribute('aria-hidden', 'true');
      var effNote = mkEl(doc, 'div', 'ag-pp2d-effort-note muted');
      effNote.setAttribute('data-testid', 'ag-pp-effort-note');
      effNote.hidden = true;
      effRow.appendChild(effBar); effRow.appendChild(effNote);
      wellEl.appendChild(wTitle); wellEl.appendChild(wSub); wellEl.appendChild(effRow);
      gridEl.appendChild(wellEl);

      var els90 = cat && Array.isArray(cat.ELEMENTS_90) ? cat.ELEMENTS_90 : [];
      var cellByZ = new Map();
      for (var i = 0; i < els90.length; i += 1) {
        (function (sl) {
          var c = mkEl(doc, 'button', 'ag-pp2d-cell is-blind');
          c.type = 'button';
          c.setAttribute('data-z', String(sl.z));
          c.setAttribute('data-symbol', sl.symbol);
          c.setAttribute('data-group', sl.group);
          c.setAttribute('data-available', '0');
          c.setAttribute('data-orch-locked', '0');
          c.setAttribute('aria-label', sl.z + ' ' + sl.symbol + ' ' + sl.name);
          sty.setStyleVar(c, 'grid-column', String(sl.col));
          sty.setStyleVar(c, 'grid-row', String(sl.row));
          c.appendChild(mkEl(doc, 'span', 'ag-pp2d-num', sl.numLabel || String(sl.z)));
          c.appendChild(mkEl(doc, 'span', 'ag-pp2d-sym', sl.symbol));
          c.addEventListener('pointerenter', function () { if (cb.onElementHover) cb.onElementHover(sl.z); });
          c.addEventListener('focus', function () { if (cb.onElementHover) cb.onElementHover(sl.z); });
          c.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onElementClick) cb.onElementClick(sl.z); });
          cellByZ.set(sl.z, c); gridEl.appendChild(c);
        })(els90[i]);
      }
      gridEl.addEventListener('pointerleave', function () { if (cb.onHoverClear) cb.onHoverClear(); });

      var auxRail = mkEl(doc, 'div', 'ag-pp2d-aux-rail');
      auxRail.setAttribute('data-testid', 'ag-pp-aux-rail');
      var auxList = mkEl(doc, 'div', 'ag-pp2d-aux-list');
      var auxMeta = mkEl(doc, 'div', 'ag-pp2d-aux-meta');
      var modePill = mkEl(doc, 'span', 'ag-pp2d-mode-pill quiet');
      var closeBtn = mkEl(doc, 'button', 'ag-pp2d-close-btn');
      closeBtn.type = 'button';
      closeBtn.setAttribute('data-testid', 'ag-pp-close-btn');
      closeBtn.appendChild(mkCloseSvg(doc, mkSvg));
      closeBtn.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onClose) cb.onClose(); });
      auxMeta.appendChild(modePill); auxMeta.appendChild(closeBtn);
      auxRail.appendChild(auxList); auxRail.appendChild(auxMeta);
      auxList.addEventListener('pointerleave', function () { if (cb.onHoverClear) cb.onHoverClear(); });

      shellEl.appendChild(gridEl); shellEl.appendChild(auxRail); rootEl.appendChild(shellEl);

      var lastAuxSig = '', lastEffSig = '', effBtns = new Map(), actEffBtn = null;

      function posCursor(btn) {
        if (!btn || effBar.hidden) { effBar.removeAttribute('data-cursor-ready'); return; }
        var w = Number(btn.offsetWidth) || 0, x = Number(btn.offsetLeft) || 0;
        if (w <= 0) { effBar.removeAttribute('data-cursor-ready'); return; }
        var ins = Math.min(6, Math.floor(w * 0.16));
        sty.setStyleVar(effCur, 'transform', 'translateX(' + (x + ins) + 'px)');
        sty.setStyleVar(effCur, 'width', Math.max(8, w - ins * 2) + 'px');
        effBar.setAttribute('data-cursor-ready', '1');
      }

      function syncCells(st) {
        var av = st.availableByZ, fu = st.fullAvailableByZ, orch = Boolean(st.orchLatched);
        var selZ = st.selectedAuxIndex === null ? st.selectedZ : null;
        cellByZ.forEach(function (c, z) {
          var isAv = Boolean(av && av.has(z)), isLk = Boolean(orch && fu && fu.has(z) && !isAv), isSel = isAv && selZ === z;
          var cls = 'ag-pp2d-cell ' + (isAv ? 'is-avail' : isLk ? 'is-orch-locked' : 'is-blind') + (isSel ? ' is-selected' : '');
          if (c.className !== cls) c.className = cls;
          c.setAttribute('data-available', isAv ? '1' : '0');
          c.setAttribute('data-orch-locked', isLk ? '1' : '0');
          if (isAv) { c.removeAttribute('aria-disabled'); c.setAttribute('aria-pressed', isSel ? 'true' : 'false'); }
          else { c.setAttribute('aria-disabled', 'true'); c.removeAttribute('aria-pressed'); }
        });
      }

      function syncAux(st, pk) {
        var list = Array.isArray(st.effectiveAuxAll) ? st.effectiveAuxAll : [];
        var orch = Boolean(st.orchLatched), selA = st.selectedAuxIndex;
        var vis = [], sig = [st.lang, orch ? '1' : '0', String(selA)];
        for (var i = 0; i < list.length; i += 1) {
          var s = list[i];
          if (!s || !s.id || String(s.id).indexOf('blind-') === 0 || (!s.available && !s.orchLocked)) continue;
          vis.push({ slot: s, idx: i });
          sig.push(s.id + ':' + (s.available ? 1 : 0) + ':' + (s.orchLocked ? 1 : 0));
        }
        var next = sig.join('|');
        if (next === lastAuxSig) return;
        lastAuxSig = next;
        clearChildren(auxList);
        for (var k = 0; k < vis.length; k += 1) {
          (function (sl, idx) {
            var isO = sl.id === 'orchestrator', isLk = Boolean(!isO && sl.orchLocked), isS = Boolean(!isO && sl.available && selA === idx);
            var b = mkEl(doc, 'button', 'ag-pp2d-aux-btn', fmtAuxBtn(sl, orch, pk, st.resolveAuxCode));
            b.type = 'button';
            b.setAttribute('data-aux-id', sl.id);
            b.setAttribute('data-aux-index', String(idx));
            b.setAttribute('data-available', sl.available ? '1' : '0');
            b.setAttribute('data-orch-locked', isLk ? '1' : '0');
            if (isO) { b.setAttribute('data-latched', orch ? '1' : '0'); b.setAttribute('aria-pressed', orch ? 'true' : 'false'); if (orch) b.classList.add('is-orch-latched'); }
            else if (isLk) { b.classList.add('is-orch-locked'); b.setAttribute('aria-disabled', 'true'); }
            else { if (isS) b.classList.add('is-selected'); b.setAttribute('aria-pressed', isS ? 'true' : 'false'); }
            b.addEventListener('pointerenter', function () { if (cb.onAuxHover) cb.onAuxHover(idx); });
            b.addEventListener('focus', function () { if (cb.onAuxHover) cb.onAuxHover(idx); });
            b.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onAuxClick) cb.onAuxClick(idx); });
            auxList.appendChild(b);
          })(vis[k].slot, vis[k].idx);
        }
      }

      function syncEffort(levels, actEff, note, pk, key) {
        if (note) { effRow.hidden = false; effBar.hidden = true; effNote.hidden = false; effNote.textContent = note; actEffBtn = null; return; }
        if (!Array.isArray(levels) || levels.length < 2) {
          effBar.hidden = true; actEffBtn = null;
          if (Array.isArray(levels) && levels.length === 1) { effRow.hidden = false; effNote.hidden = false; effNote.textContent = pk.noTiersNote; }
          else { effNote.hidden = true; effNote.textContent = ''; effRow.hidden = true; }
          return;
        }
        effRow.hidden = false; effNote.hidden = true; effBar.hidden = false;
        effBar.setAttribute('aria-label', pk.thinkAria);
        var sig = key + ':' + levels.map(function (lv) { return lv.effort; }).join(',');
        if (sig !== lastEffSig) {
          lastEffSig = sig; effBtns.clear(); clearChildren(effBar);
          for (var i = 0; i < levels.length; i += 1) {
            (function (lv) {
              var b = mkEl(doc, 'button', 'ag-pp2d-effort-btn', (pk.effLabels && pk.effLabels[lv.effort]) || lv.label || lv.effort);
              b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-ag-pp-effort', lv.effort);
              b.addEventListener('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (cb.onEffortClick) cb.onEffortClick(lv.effort); });
              effBtns.set(lv.effort, b); effBar.appendChild(b);
            })(levels[i]);
          }
          effBar.appendChild(effCur);
        }
        actEffBtn = null;
        effBtns.forEach(function (b, code) {
          var isA = code === actEff;
          b.className = isA ? 'ag-pp2d-effort-btn is-active' : 'ag-pp2d-effort-btn';
          b.setAttribute('aria-checked', isA ? 'true' : 'false');
          if (isA) actEffBtn = b;
        });
        posCursor(actEffBtn);
      }

      function syncWell(st, pk) {
        var ctxSuf = fmtCtx(st.telemetry, pk), isZh = st.lang === 'zh-CN' || st.lang === 'zh-TW', orch = Boolean(st.orchLatched);
        var byZ = cat && cat.SLOT_BY_Z;
        if (st.hoveredZ !== null && (!st.availableByZ || !st.availableByZ.has(st.hoveredZ))) {
          var hs = byZ && byZ.get(st.hoveredZ);
          if (hs) {
            if (orch && st.fullAvailableByZ && st.fullAvailableByZ.has(st.hoveredZ)) {
              var le = st.fullAvailableByZ.get(st.hoveredZ);
              wTitle.textContent = hs.z + hs.symbol + ' · ' + ((le && le.baseName) || hs.name);
              wSub.textContent = ((pk.elSub && pk.elSub[hs.z]) || hs.name) + ' · ' + ctxSuf;
              syncEffort([], '', hs.z === 1 ? pk.orch1hNote : pk.orchLockedNote, pk, 'lock-' + hs.z);
            } else {
              wTitle.textContent = hs.numLabel + ' · ' + hs.symbol + ' · ' + (isZh && hs.zh ? hs.zh + ' / ' + hs.name : hs.name);
              wSub.textContent = hs.mass + ' u · ' + pk.grpPre + hs.col + pk.grpSuf + ' · ' + ((pk.groups && pk.groups[hs.group]) || hs.group);
              syncEffort([], '', '', pk, 'blind-' + hs.z);
            }
            return;
          }
        }
        if (st.hoveredAuxIndex !== null && st.effectiveAuxAll && st.effectiveAuxAll[st.hoveredAuxIndex]) {
          var ha = st.effectiveAuxAll[st.hoveredAuxIndex];
          wTitle.textContent = fmtAuxTitle(ha, orch, pk, st.resolveAuxCode);
          if (ha.id === 'orchestrator') { wSub.textContent = pk.orchTitle + ' · ' + ctxSuf; syncEffort([], '', '', pk, 'aux-orch'); return; }
          wSub.textContent = auxSub(ha, pk) + ' · ' + ctxSuf;
          if (ha.orchLocked) syncEffort([], '', pk.orchLockedNote, pk, 'aux-lock-' + ha.id);
          else syncEffort(ha.levels, st.getEffortForAux(st.hoveredAuxIndex, ha), '', pk, 'aux-' + ha.id);
          return;
        }
        var fZ = st.hoveredZ !== null && st.availableByZ && st.availableByZ.has(st.hoveredZ) ? st.hoveredZ : (st.selectedAuxIndex === null ? st.selectedZ : null);
        if (fZ !== null && st.availableByZ && st.availableByZ.has(fZ)) {
          var en = st.availableByZ.get(fZ);
          var pre = orch ? (st.formatOrchElBadge ? st.formatOrchElBadge(fZ) : '0·' + fZ + en.symbol) : fZ + en.symbol;
          wTitle.textContent = orch ? pre + ' · Orchestrator (' + en.name + ' + 1H)' : pre + ' · ' + en.baseName;
          wSub.textContent = (orch ? pk.orchTitle : (pk.elSub && pk.elSub[fZ]) || en.name) + ' · ' + ctxSuf;
          syncEffort(en.levels, st.getEffortForZ(fZ, en), '', pk, 'el-' + fZ);
          return;
        }
        if (st.selectedAuxIndex !== null && st.effectiveAuxAll && st.effectiveAuxAll[st.selectedAuxIndex]) {
          var sa = st.effectiveAuxAll[st.selectedAuxIndex];
          var ap = orch ? (st.formatOrchAuxBadge ? st.formatOrchAuxBadge(sa.id, sa.shortLabel || sa.title) : '0·' + sa.shortLabel) : '';
          wTitle.textContent = orch ? ap + ' · Orchestrator (' + sa.title + ' + 1H)' : fmtAuxTitle(sa, orch, pk, st.resolveAuxCode);
          wSub.textContent = (orch ? pk.orchTitle : auxSub(sa, pk)) + ' · ' + ctxSuf;
          syncEffort(sa.levels, st.getEffortForAux(st.selectedAuxIndex, sa), '', pk, 'sel-aux-' + sa.id);
          return;
        }
        wTitle.textContent = pk.modePill; wSub.textContent = pk.noModels;
        syncEffort([], '', '', pk, 'none');
      }

      function sync(st) {
        var pk = getI18nPack(st.lang), pf = st.profile || { id: 'obsidian-dark', theme: 'dark', accent: 'follow', corners: 'balanced', isMono: false };
        rootEl.setAttribute('aria-label', pk.pickerAria);
        rootEl.setAttribute('data-kit', pf.id); rootEl.setAttribute('data-theme', pf.theme);
        rootEl.setAttribute('data-accent', pf.accent || 'follow'); rootEl.setAttribute('data-corners', pf.corners || 'balanced');
        rootEl.setAttribute('data-mono', pf.isMono ? '1' : '0'); rootEl.setAttribute('data-orch-latched', st.orchLatched ? '1' : '0');
        rootEl.setAttribute('data-compact', st.compactTier || 'wide'); rootEl.setAttribute('data-short-viewport', st.shortViewport ? '1' : '0');
        var actZ = st.hoveredZ !== null && st.availableByZ && st.availableByZ.has(st.hoveredZ) ? st.hoveredZ : (st.selectedAuxIndex === null && st.selectedZ !== null && st.availableByZ && st.availableByZ.has(st.selectedZ) ? st.selectedZ : null);
        var actAux = Boolean((st.hoveredAuxIndex !== null && st.effectiveAuxAll && st.effectiveAuxAll[st.hoveredAuxIndex] && st.effectiveAuxAll[st.hoveredAuxIndex].id !== 'orchestrator') || (st.hoveredZ === null && st.hoveredAuxIndex === null && st.selectedAuxIndex !== null));
        if (actZ !== null) rootEl.setAttribute('data-active-z', String(actZ)); else rootEl.removeAttribute('data-active-z');
        if (actAux) rootEl.setAttribute('data-active-kind', 'aux'); else rootEl.removeAttribute('data-active-kind');
        modePill.textContent = pk.modePill; closeBtn.setAttribute('aria-label', pk.closeAria); closeBtn.title = pk.closeAria;
        syncCells(st); syncAux(st, pk); syncWell(st, pk);
      }

      return {
        rootEl: rootEl, shellEl: shellEl, gridEl: gridEl, wellEl: wellEl, cellByZ: cellByZ, sync: sync,
        refreshCursor: function () { posCursor(actEffBtn); },
        destroy: function () { sty.safeRemove(rootEl); cellByZ.clear(); effBtns.clear(); actEffBtn = null; lastAuxSig = ''; lastEffSig = ''; },
      };
    }

    function buildOrchestratorRegistry(ctx, cat) {
      var az = new Set(), aa = new Set(), pz = new Map(), pa = new Map(), lbs = (cat && cat.EFFORT_LABELS) || {};
      var rec = function (raw, fe) {
        if (!raw) return;
        var o = typeof raw === 'string' ? { label: raw, value: raw } : raw;
        if (!o || typeof o.label !== 'string' || !o.label.trim()) return;
        var pe = cat.parseElementModelLabel(o);
        if (pe) {
          az.add(pe.slotZ);
          var ec = fe ? cat.normalizeEnEffortWord(fe) : pe.effort || 'high';
          if (!lbs[ec]) ec = 'high';
          var zm = pz.get(pe.slotZ) || new Map(); pz.set(pe.slotZ, zm);
          if (!zm.has(ec)) zm.set(ec, o);
          return;
        }
        var c = cat.classifyNonElementOption(o, fe);
        if (c && c.groupKey && c.groupKey !== 'orchestrator') {
          aa.add(c.groupKey);
          var am = pa.get(c.groupKey) || new Map(); pa.set(c.groupKey, am);
          if (!am.has(c.variantEffort || 'high')) am.set(c.variantEffort || 'high', o);
        }
      };
      if (ctx && Array.isArray(ctx.orchestratorPlanners)) for (var i = 0; i < ctx.orchestratorPlanners.length; i += 1) rec(ctx.orchestratorPlanners[i], '');
      if (ctx && ctx.orchestratorPlannerIndex instanceof Map) ctx.orchestratorPlannerIndex.forEach(function (m) { if (m instanceof Map) m.forEach(function (o, k) { rec(o, String(k || '')); }); });
      if (!az.size && !aa.size) { az.add(6); az.add(10); az.add(18); aa.add('claude-opus'); }
      return { allowedZSet: az, allowedAuxIdSet: aa, plannerByZ: pz, plannerByAuxId: pa };
    }

    function mergeOrderedLevels(base, pMap, cat) {
      var ord = (cat && cat.EFFORT_ORDER) || ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
      var lbs = (cat && cat.EFFORT_LABELS) || {}, byE = new Map(), out = [];
      for (var i = 0; Array.isArray(base) && i < base.length; i += 1) if (base[i] && base[i].effort) byE.set(base[i].effort, Object.assign({}, base[i]));
      if (pMap instanceof Map) pMap.forEach(function (o, e) { if (!byE.has(e)) byE.set(e, { effort: e, label: lbs[e] || e, option: o, modelOption: o }); });
      for (var k = 0; k < ord.length; k += 1) if (byE.has(ord[k])) out.push(byE.get(ord[k]));
      byE.forEach(function (lv, k) { if (ord.indexOf(k) === -1) out.push(lv); });
      return out;
    }

    function classifyDirectAuxBadge(rawLbl, mid, oFn) {
      var h = (String(rawLbl || '') + ' ' + String(mid || '')).toLowerCase();
      if (!h.trim()) return null;
      if (/orchestrator|编排|调度器/.test(h)) return { kind: 'aux', auxId: 'orchestrator', shortLabel: oFn ? oFn() : '0·6C', miniKey: 'orchestrator' };
      if (/\bopus\b/.test(h)) return { kind: 'aux', auxId: 'claude-opus', shortLabel: 'OP', miniKey: 'claude' };
      if (/\bsonnet\b/.test(h)) return { kind: 'aux', auxId: 'claude-sonnet', shortLabel: 'SN', miniKey: 'claude' };
      if (/\bhaiku\b/.test(h)) return { kind: 'aux', auxId: 'claude-haiku', shortLabel: 'HK', miniKey: 'claude' };
      if (/\b(?:claude|anthropic)\b/.test(h)) return { kind: 'aux', auxId: 'claude-sonnet', shortLabel: 'CL', miniKey: 'claude' };
      if (/\bflash\b/.test(h)) return { kind: 'aux', auxId: 'flash', shortLabel: 'FL', miniKey: 'flash' };
      if (/\bcodex\b/.test(h)) return { kind: 'aux', auxId: 'codex', shortLabel: 'CX', miniKey: 'gpt' };
      if (/\b(?:gpt|openai)\b|\bo[134](?:-[a-z0-9]+)?\b/.test(h)) return { kind: 'aux', auxId: 'gpt-oss', shortLabel: 'GP', miniKey: 'gpt' };
      return null;
    }

    function placeMiniBadge(btn, badge) {
      var g = typeof btn.querySelector === 'function' ? btn.querySelector('.ag-cs-model-glyph') : null;
      if (g && g.parentNode === btn && typeof btn.insertBefore === 'function') {
        if (badge.parentNode !== btn || g.nextSibling !== badge) { if (g.nextSibling) btn.insertBefore(badge, g.nextSibling); else btn.appendChild(badge); }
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
