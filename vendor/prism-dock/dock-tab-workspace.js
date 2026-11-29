// Obsidian Prism Dock tab: 'workspace' (core permanent).
// Zero HTML-sink writes, zero external deps, 9-locale parity, LF / no-BOM.
(function (root, factory) {
  const mod = factory();
  root.__agPrismDockModules = root.__agPrismDockModules || {};
  root.__agPrismDockModules.workspace = mod;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismDockModules = window.__agPrismDockModules || {};
    window.__agPrismDockModules.workspace = mod;
  }
  if (typeof module === 'object' && module.exports) module.exports = mod;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const LOC_IDX = { 'zh-CN': 0, 'zh-TW': 1, en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8 };
  const DLC_ID = 'periodic-keyboard-3d';

  const DICT_KEYS = {
    gTel: 'wsGrpTelemetry',
    gComp: 'wsGrpModelInput',
    gSide: 'wsGrpSidebar',
    gAdv: 'wsAdvTitle',
    telT: 'wsTelModule',
    qT: 'wsTelQuota',
    pickT: 'wsPickerMode',
    o2d: 'wsPicker2d',
    o3d: 'wsPicker3d',
    dlcIn: 'wsDlcInstall',
    dlcUn: 'wsDlcUninstall',
    effT: 'wsEffortModule',
    effMT: 'wsEffortMemory',
    cmpT: 'wsComposerRestyle',
    phT: 'wsPlaceholderStyle',
    crtT: 'wsSmoothCaret',
    sbT: 'wsSidebarRestyle',
    sbcT: 'wsSidebarCompact',
    snfT: 'wsSidebarNavFold',
    prtT: 'wsProjectPartitions',
    omnT: 'wsOmniModule',
    lnkT: 'wsLinkTarget',
    stdT: 'wsSidebarStudio',
    scrT: 'wsScrollMotion',
    ctxT: 'wsContextMenu',
  };

  // Full 9-locale inline table (zh-CN|zh-TW|en|ja|ko|es|fr|de|tr); zero Hanzi in non-CJK columns.
  const I18N = {
    gTel: '底栏与用量|底欄與用量|Status & Quota|ステータスと使用量|하단 상태 및 사용량|Estado y cuota|État et quota|Status & Kontingent|Durum ve Kota',
    gComp: '模型与输入|模型與輸入|Model & Input|モデルと入力|모델 및 입력|Modelo y entrada|Modèle et saisie|Modell & Eingabe|Model ve Giriş',
    gSide: '侧栏与工作台|側欄與工作台|Sidebar & Reading|サイドバー|사이드바|Barra lateral|Barre latérale|Seitenleiste|Kenar Çubuğu',
    gAdv: '高级交互|進階互動|Advanced|詳細操作|고급 옵션|Avanzado|Avancé|Erweitert|Gelişmiş',
    telT: '底栏状态信息|底欄狀態資訊|Bottom Bar Status|下部バー状態|하단 상태 정보|Estado en barra inferior|État barre inférieure|Statusleiste unten|Alt Çubuk Durumu',
    qT: '配额展示|配額顯示|Quota Display|クォータ表示|할당량 표시|Vista cuota|Quota|Kontingent|Kota Görünümü',
    oAuto: '自动|自動|Auto|自動|자동|Auto|Auto|Auto|Oto',
    oOn: '开启|開啟|On|オン|켜짐|Activado|Activé|Ein|Açık',
    oOff: '关闭|關閉|Off|オフ|꺼짐|Desactivado|Désactivé|Aus|Kapalı',
    oComp: '紧凑|精簡|Compact|コンパクト|간략|Compacto|Compact|Kompakt|Kompakt',
    oBoth: '双槽|雙槽|Both|両方|모두|Ambas|Les deux|Beide|İkisi',
    pickT: '选择器形态|選擇器形態|Picker Mode|ピッカー形式|선택기 모드|Selector|Sélecteur|Auswahl|Seçici',
    o2d: '2D 周期表|2D 週期表|2D Table|2D 周期表|2D 주기율표|Tabla 2D|Tableau 2D|2D-Tabelle|2B Tablo',
    o3d: '3D 键盘|3D 鍵盤|3D Keyboard|3D キーボード|3D 키보드|Teclado 3D|Clavier 3D|3D-Tastatur|3B Klavye',
    dlcNo: '3D 扩展未安装|3D 擴充未安裝|3D Pack not installed|3D 拡張未導入|3D 확장 미설치|Paquete 3D no instalado|Pack 3D non installé|3D-Paket nicht installiert|3B Paketi kurulu değil',
    dlcYes: '3D 扩展已安装|3D 擴充已安裝|3D Pack installed|3D 拡張導入済|3D 확장 설치됨|Paquete 3D instalado|Pack 3D installé|3D-Paket installiert|3B Paketi kurulu',
    dlcIn: '安装 3D 扩展|安裝 3D 擴充|Install 3D Pack|3D 拡張を導入|3D 확장 설치|Instalar 3D|Installer 3D|3D-Paket laden|3B Paketi Kur',
    dlcIning: '安装中…|安裝中…|Installing…|導入中…|설치 중…|Instalando…|Installation…|Installiere…|Kuruluyor…',
    dlcUn: '卸载 3D 扩展|卸載 3D 擴充|Uninstall 3D Pack|3D 拡張を削除|3D 확장 제거|Quitar 3D|Retirer 3D|3D entfernen|3B Kaldır',
    dlcUning: '卸载中…|卸載中…|Uninstalling…|削除中…|제거 중…|Quitando…|Retrait…|Entferne…|Kaldırılıyor…',
    dlcInOk: '3D 扩展已安装|3D 擴充已安裝|3D Pack installed|3D 拡張を導入しました|3D 확장 설치됨|Paquete 3D instalado|Pack 3D installé|3D-Paket installiert|3B Paketi kuruldu',
    dlcUnOk: '3D 扩展已卸载|3D 擴充已卸載|3D Pack removed|3D 拡張を削除しました|3D 확장 제거됨|Paquete 3D quitado|Pack 3D retiré|3D-Paket entfernt|3B Paketi kaldırıldı',
    dlcErr: '扩展操作失败|擴充操作失敗|Pack action failed|拡張操作に失敗|확장 작업 실패|Error en paquete|Échec opération|Paket-Fehler|Paket işlemi başarısız',
    effT: '推理深度滑块|推理深度滑桿|Reasoning Slider|推論スライダー|추론 슬라이더|Razonamiento|Effort|Denktiefe|Düşünme Düzeyi',
    effMT: '记住推理深度|記住推理深度|Remember Effort|モデル毎記憶|모델별 기억|Recordar nivel|Mémoriser effort|Je Modell merken|Düzeyi Hatırla',
    cmpT: '输入框重塑|輸入框重塑|Input Restyle|入力欄刷新|입력창 개편|Estilo editor|Style saisie|Eingabefeld|Giriş Kutusu',
    phT: '占位词风格|佔位風格|Placeholder Style|プレースホルダー|플레이스홀더|Estilo guía|Style guide|Platzhalter|Yer Tutucu',
    oStu: 'Studio|Studio|Studio|Studio|Studio|Studio|Studio|Studio|Studio',
    oHst: '原生|原生|Host|標準|호스트|Nativo|Natif|Standard|Yerleşik',
    crtT: '顺滑光标|順滑游標|Smooth Caret|滑らかカーソル|부드러운 커서|Cursor suave|Curseur fluide|Weicher Cursor|Akıcı İmleç',
    sbT: '侧栏重塑|側欄重塑|Sidebar Restyle|サイドバー刷新|사이드바 개편|Estilo barra|Style barre|Leisten-Stil|Çubuk Stili',
    sbcT: '紧凑行高|緊湊行高|Compact Rows|コンパクト行|컴팩트 행|Filas compactas|Lignes compactes|Kompakte Zeilen|Sıkı Satırlar',
    snfT: '折叠导航|摺疊導覽|Fold Navigation|ナビ折畳|탐색 접기|Plegar nav.|Replier nav.|Nav einklappen|Menüyü Katla',
    prtT: '项目分栏|專案分欄|Project Partitions|プロジェクト分割|프로젝트 분할|Particiones|Partitions|Partitionen|Proje Grupları',
    omnT: '文件预览与右键|檔案預覽與右鍵|File Preview & Menu|ファイル表示と右クリック|파일 미리보기 및 메뉴|Vista y menú|Aperçu et menu|Vorschau & Menü|Önizleme ve Menü',
    lnkT: '链接打开方式|連結開啟方式|Link Target|リンク先|링크 열기|Abrir enlaces|Liens|Links|Bağlantı Hedefi',
    oIn: '内置面板|內建面板|Side Pane|右パネル|사이드 패널|Panel lateral|Panneau latéral|Seitenpanel|Yan Panel',
    oEx: '浏览器|瀏覽器|External|外部|외부|Externo|Externe|Extern|Harici',
    stdT: '对话模式切换|對話模式切換|Chat Mode Switch|チャット切替|채팅 모드 전환|Modo Chat|Mode Chat|Chat-Modus|Sohbet Modu',
    scrT: '回底节奏|捲動回底|Scroll Motion|最下部スクロール|하단 스크롤|Desplazamiento|Défilement|Scroll-Tempo|Alta Kaydırma',
    oSm: '顺滑|順滑|Smooth|スムーズ|부드럽게|Suave|Fluide|Sanft|Akıcı',
    oInst: '瞬移|瞬移|Instant|即時|즉시|Instantáneo|Instantané|Sofort|Anlık',
    ctxT: '右键增强 (/btw)|右鍵增強 (/btw)|Context Menu (/btw)|右クリック拡張 (/btw)|우클릭 메뉴 (/btw)|Menú contextual (/btw)|Menu contextuel (/btw)|Kontextmenü (/btw)|Sağ Tık Menüsü (/btw)',
    err: '操作失败|操作失敗|Action failed|操作に失敗しました|작업 실패|Error|Échec|Fehlgeschlagen|İşlem başarısız',
  };

  const WS_META = [
    ['telemetryModule', 'telT', '', 'telemetry', false, ['telemetry', 'status', 'bottom', 'context']],
    ['telemetryQuotaMode', 'qT', '', 'telemetry', false, ['quota', '5h', 'weekly', 'compact', 'both']],
    ['periodicModelPicker', 'pickT', '', 'composer', false, ['periodic', 'model picker', 'standard', 'keyboard3d', 'pack']],
    ['effortSliderModule', 'effT', '', 'composer', false, ['effort', 'reasoning', 'slider']],
    ['effortMemory', 'effMT', '', 'composer', false, ['effort memory', 'remember', 'per model']],
    ['composerRestyle', 'cmpT', '', 'composer', false, ['composer', 'input box', 'restyle']],
    ['placeholderStyle', 'phT', '', 'composer', false, ['placeholder', 'prompt', 'studio', 'host']],
    ['smoothCaret', 'crtT', '', 'composer', false, ['caret', 'cursor', 'smooth']],
    ['sidebarRestyle', 'sbT', '', 'sidebar', false, ['sidebar', 'restyle', 'compact']],
    ['sidebarCompact', 'sbcT', '', 'sidebar', false, ['sidebar', 'compact', '24px']],
    ['sidebarNavFold', 'snfT', '', 'sidebar', false, ['nav', 'fold', 'more']],
    ['projectPartitions', 'prtT', '', 'sidebar', false, ['project', 'partitions', 'groups']],
    ['omniModule', 'omnT', '', 'sidebar', false, ['file', 'viewer', 'context menu', 'preview']],
    ['linkTarget', 'lnkT', '', 'sidebar', false, ['link', 'target', 'builtin', 'external']],
    ['sidebarStudio', 'stdT', '', 'sidebar', false, ['chat mode', 'sidebar', 'beta']],
    ['scrollBottomMotion', 'scrT', '', 'advanced', true, ['scroll', 'bottom', 'smooth', 'instant', 'advanced']],
    ['contextMenu', 'ctxT', '', 'advanced', true, ['context menu', 'btw', 'compact', 'advanced']],
  ];

  const normLang = (raw) => {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/_/g, '-') : '';
    if (!s || s === 'auto') return 'en';
    if (/^zh-(tw|hk|mo|hant)/.test(s)) return 'zh-TW';
    if (s === 'zh' || s.startsWith('zh-') || s === 'yue' || s.startsWith('yue-')) return 'zh-CN';
    for (const loc of ['ja', 'ko', 'es', 'fr', 'de', 'tr']) if (s === loc || s.startsWith(loc + '-')) return loc;
    return 'en';
  };
  const getCfg = (ctx) => ctx?.state?.config || ctx?.state?.cfg || {};

  function tr(ctx, key) {
    if (typeof ctx?.t === 'function') {
      const dictKey = DICT_KEYS[key];
      if (dictKey) {
        try { const d = ctx.t(dictKey); if (typeof d === 'string' && d.trim() && d !== dictKey) return d; } catch {}
      }
      try { const r = ctx.t(key); if (typeof r === 'string' && r.trim() && r !== key) return r; } catch {}
    }
    const cfg = getCfg(ctx), st = ctx?.state || {}, raw = I18N[key];
    if (!raw) return key;
    const p = raw.split('|'), i = LOC_IDX[normLang(ctx?.lang || st.lang || st.locale || cfg.language || cfg.lang)] ?? 2;
    return p[i] !== undefined ? p[i] : (p[2] ?? p[0]);
  }

  function mk(ctx, tag, cls, text, attrs) {
    const n = ctx.el(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
    return n;
  }

  const clear = (n) => { if (n) { if (typeof n.replaceChildren === 'function') n.replaceChildren(); else while (n.firstChild) n.removeChild(n.firstChild); } };
  const setHide = (el, h) => {
    if (!el) return;
    el.hidden = Boolean(h);
    if (h) { el.setAttribute('hidden', ''); el.setAttribute('data-collapsed', '1'); el.setAttribute('aria-hidden', 'true'); if (el.style) el.style.display = 'none'; }
    else { el.removeAttribute('hidden'); el.removeAttribute('data-collapsed'); el.removeAttribute('aria-hidden'); if (el.style) el.style.display = ''; }
  };

  const rAOO = (c, k, d) => (c[k] === true || c[k] === 'on') ? 'on' : (c[k] === false || c[k] === 'off') ? 'off' : c[k] === 'auto' ? 'auto' : d;
  const rOO = (c, k, d) => (c[k] === true || c[k] === 'on' || c[k] === 'true') ? 'on' : (c[k] === false || c[k] === 'off' || c[k] === 'false') ? 'off' : d;
  const rBool = (c, k, d) => (c[k] === true || c[k] === 'on' || c[k] === 'true') ? true : (c[k] === false || c[k] === 'off' || c[k] === 'false') ? false : d;
  const normPick = (v) => { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; return (v === false || s === 'false' || s === 'off') ? 'off' : (s === 'keyboard3d' || s === '3d') ? 'keyboard3d' : 'standard'; };

  function doPatch(ctx, patch) {
    try { const r = ctx?.patchConfig?.(patch); if (r?.catch) r.catch((e) => ctx.toast?.(e?.message || tr(ctx, 'err'), 'error')); }
    catch (e) { ctx?.toast?.(e?.message || tr(ctx, 'err'), 'error'); }
  }

  function getUiKit(ctx) {
    return ctx?.uiKit || (typeof globalThis !== 'undefined' ? globalThis.__agPrismDockUiKit : null)
      || (typeof window !== 'undefined' ? window.__agPrismDockUiKit : null) || null;
  }

  function rowShell(ctx, key, title, desc, stacked) {
    const row = mk(ctx, 'div', stacked ? 'prism-row is-stacked' : 'prism-row', null, { 'data-prism-key': key, 'data-prism-control': key });
    const meta = mk(ctx, 'div', 'prism-row-meta'), tl = mk(ctx, 'div', 'prism-row-title-line');
    tl.appendChild(mk(ctx, 'span', 'prism-row-title', title));
    const kit = getUiKit(ctx);
    if (kit && typeof kit.resetButton === 'function') {
      try { const b = kit.resetButton(ctx, { key }); if (b?.nodeType === 1) tl.appendChild(b); } catch {}
    } else {
      try { const d = ctx?.renderResetDot?.(key); if (d?.nodeType === 1) tl.appendChild(d); } catch {}
    }
    meta.appendChild(tl);
    if (desc) meta.appendChild(mk(ctx, 'div', 'prism-row-desc', desc));
    const ctrl = mk(ctx, 'div', 'prism-row-ctrl');
    row.appendChild(meta); row.appendChild(ctrl);
    return { row, ctrl };
  }

  function segRow(ctx, key, tk, dk, opts, cur, onPick) {
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, dk ? tr(ctx, dk) : '', true);
    const grp = mk(ctx, 'div', 'prism-seg', null, { role: 'group', 'aria-label': title }), btns = [];
    const sync = (val) => {
      for (const b of btns) {
        const a = b.getAttribute('data-value') === val;
        b.setAttribute('aria-pressed', a ? 'true' : 'false');
        b.classList?.toggle?.('is-active', a);
        if (a) b.setAttribute('data-active', '1'); else b.removeAttribute('data-active');
      }
    };
    for (const [val, lk] of opts) {
      const btn = mk(ctx, 'button', 'prism-seg-btn', tr(ctx, lk), { type: 'button', 'data-value': val });
      btn.addEventListener('click', (ev) => { ev?.stopPropagation?.(); sync(val); doPatch(ctx, { [key]: val }); onPick?.(val); });
      btns.push(btn); grp.appendChild(btn);
    }
    sync(cur); ctrl.appendChild(grp);
    return row;
  }

  function swRow(ctx, key, tk, dk, isOn, asOnOff, onToggle) {
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, dk ? tr(ctx, dk) : '');
    let checked = Boolean(isOn);
    const btn = mk(ctx, 'button', 'prism-switch', null, { type: 'button', role: 'switch', 'aria-label': title });
    btn.appendChild(mk(ctx, 'span', 'prism-switch-thumb', null, { 'aria-hidden': 'true' }));
    const lbl = mk(ctx, 'span', 'prism-switch-label');
    btn.appendChild(lbl);
    const sync = (v) => {
      checked = Boolean(v);
      btn.setAttribute('aria-checked', checked ? 'true' : 'false');
      btn.setAttribute('data-on', checked ? '1' : '0');
      lbl.textContent = tr(ctx, checked ? 'oOn' : 'oOff');
    };
    sync(checked);
    btn.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      const n = !checked; sync(n); doPatch(ctx, { [key]: asOnOff ? (n ? 'on' : 'off') : n }); onToggle?.(n);
    });
    ctrl.appendChild(btn);
    return row;
  }

  const resolveDlc = (st) => {
    if (!st || typeof st !== 'object') return false;
    const hit = (p) => { const id = typeof p === 'string' ? p : p?.id; return id === DLC_ID || id === 'keyboard3d'; };
    const inst = Array.isArray(st.installed) ? st.installed : [], packs = Array.isArray(st.packs) ? st.packs : [];
    const pack = packs.find(hit) || inst.find(hit) || (!Array.isArray(st.packs) && st.packs ? st.packs[DLC_ID] : null);
    return Boolean(inst.some(hit) || pack?.installed);
  };

  function renderSlots(root, ctx, tabId) {
    const slots = ctx?.slots; if (!slots) return;
    const raw = typeof slots.get === 'function' ? ([].concat(slots.get(tabId) || []))
      : Array.isArray(slots) ? slots.filter((s) => s && (s.tab === tabId || s.tabId === tabId))
      : typeof slots === 'object' ? ([].concat(slots[tabId] || [])) : [];
    const list = raw.slice().sort((a, b) => (Number(a?.order) || 100) - (Number(b?.order) || 100));
    for (let i = 0; i < list.length; i++) {
      const ent = list[i]; if (!ent) continue;
      const sid = String(ent.id || `${tabId}-${i}`);
      const host = (ent.section && root.querySelector?.(`[data-dock-section="${ent.section}"]`)) || root;
      if (host.querySelector?.(`[data-dock-slot-id="${sid}"]`)) continue;
      const wrap = mk(ctx, 'div', 'dock-slot prism-slot', null, { 'data-dock-slot-id': sid, 'data-dock-slot-section': ent.section || '' });
      let out = null;
      try { out = typeof ent === 'function' ? ent(wrap, ctx) : typeof ent.render === 'function' ? ent.render(wrap, ctx) : (ent.nodeType === 1 ? ent : ent.element); } catch {}
      if (out?.nodeType === 1 && out !== wrap) wrap.appendChild(out);
      if (wrap.children?.length || wrap.textContent?.trim()) host.appendChild(wrap);
    }
  }

  let cachedDlc = null, pendingDlc = null;

  function renderWorkspace(container, ctx) {
    if (!container) return;
    clear(container);
    const cfg = getCfg(ctx), root = mk(ctx, 'div', 'prism-tab-body', null, { 'data-prism-tab': 'workspace' });
    const gen = (container.__prismWsGen = (container.__prismWsGen || 0) + 1);

    const gTel = mk(ctx, 'section', 'prism-card prism-card-featured', null, { 'data-prism-group': 'telemetry', 'data-dock-section': 'telemetry' });
    gTel.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gTel')));
    const telVal = rAOO(cfg, 'telemetryModule', 'auto');
    const qRow = segRow(ctx, 'telemetryQuotaMode', 'qT', '', [['compact', 'oComp'], ['both', 'oBoth']], cfg.telemetryQuotaMode === 'both' ? 'both' : 'compact');
    setHide(qRow, telVal === 'off');
    gTel.appendChild(segRow(ctx, 'telemetryModule', 'telT', '', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], telVal, (n) => setHide(qRow, n === 'off')));
    gTel.appendChild(qRow); root.appendChild(gTel);

    const gComp = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'composer', 'data-dock-section': 'composer' });
    gComp.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gComp')));
    const pickerHost = mk(ctx, 'div', 'prism-picker-block'), showDlc = rBool(cfg, 'showDownloadableContent', true);
    const drawPicker = (dlcSt) => {
      clear(pickerHost);
      const installed = resolveDlc(dlcSt), opts = [['standard', 'o2d'], ['off', 'oOff']];
      if (installed || showDlc) opts.push(['keyboard3d', 'o3d']);
      pickerHost.appendChild(segRow(ctx, 'periodicModelPicker', 'pickT', '', opts, normPick(getCfg(ctx).periodicModelPicker)));
      if (installed || showDlc) {
        const bar = mk(ctx, 'div', 'prism-dlc-bar', null, { 'data-prism-dlc': DLC_ID });
        bar.appendChild(mk(ctx, 'span', 'prism-dlc-status', tr(ctx, installed ? 'dlcYes' : 'dlcNo')));
        const btn = mk(ctx, 'button', installed ? 'prism-btn-ghost' : 'prism-btn-accent', tr(ctx, installed ? 'dlcUn' : 'dlcIn'), {
          type: 'button', 'data-prism-action': installed ? 'dlc-uninstall' : 'dlc-install',
        });
        btn.addEventListener('click', async (ev) => {
          ev?.stopPropagation?.();
          if (typeof ctx?.callDock !== 'function') return;
          btn.disabled = true; btn.textContent = tr(ctx, installed ? 'dlcUning' : 'dlcIning');
          try {
            const res = await ctx.callDock(installed ? 'dlc-uninstall' : 'dlc-install', { packId: DLC_ID });
            if (res?.ok) {
              if (installed && normPick(getCfg(ctx).periodicModelPicker) === 'keyboard3d') doPatch(ctx, { periodicModelPicker: 'standard' });
              try { const f = await ctx.callDock('dlc-state', { showDownloadableContent: showDlc }); if (f && f.ok !== false) cachedDlc = f; } catch {}
              ctx.toast?.(tr(ctx, installed ? 'dlcUnOk' : 'dlcInOk'), 'info');
              if (typeof ctx.refresh === 'function') await ctx.refresh();
              else if (container.__prismWsGen === gen) drawPicker(cachedDlc);
            } else { btn.disabled = false; btn.textContent = tr(ctx, installed ? 'dlcUn' : 'dlcIn'); ctx.toast?.(res?.error || tr(ctx, 'dlcErr'), 'error'); }
          } catch (e) { btn.disabled = false; btn.textContent = tr(ctx, installed ? 'dlcUn' : 'dlcIn'); ctx.toast?.(e?.message || tr(ctx, 'dlcErr'), 'error'); }
        });
        bar.appendChild(btn); pickerHost.appendChild(bar);
      }
    };
    if (ctx?.state?.dlcState) cachedDlc = ctx.state.dlcState;
    drawPicker(ctx?.state?.dlcState || cachedDlc);
    if (!ctx?.state?.dlcState && typeof ctx?.callDock === 'function') {
      if (!pendingDlc) pendingDlc = Promise.resolve(ctx.callDock('dlc-state', { showDownloadableContent: showDlc })).then((r) => (r && r.ok !== false ? (cachedDlc = r) : cachedDlc)).catch(() => null).finally(() => { pendingDlc = null; });
      pendingDlc.then((r) => { if (r && container.__prismWsGen === gen) drawPicker(r); });
    }
    gComp.appendChild(pickerHost);

    const effVal = rAOO(cfg, 'effortSliderModule', 'auto');
    const effMemRow = swRow(ctx, 'effortMemory', 'effMT', '', rOO(cfg, 'effortMemory', 'on') === 'on', true);
    setHide(effMemRow, effVal === 'off');
    for (const r of [
      segRow(ctx, 'effortSliderModule', 'effT', '', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], effVal, (n) => setHide(effMemRow, n === 'off')),
      effMemRow,
      swRow(ctx, 'composerRestyle', 'cmpT', '', rBool(cfg, 'composerRestyle', true), false),
      segRow(ctx, 'placeholderStyle', 'phT', '', [['studio', 'oStu'], ['host', 'oHst']], cfg.placeholderStyle === 'host' ? 'host' : 'studio'),
      swRow(ctx, 'smoothCaret', 'crtT', '', rBool(cfg, 'smoothCaret', true), false),
    ]) gComp.appendChild(r);
    root.appendChild(gComp);

    const gSide = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'sidebar', 'data-dock-section': 'sidebar' });
    gSide.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gSide')));
    const sbOn = rBool(cfg, 'sidebarRestyle', true), omniOn = rOO(cfg, 'omniModule', 'on') === 'on';
    const sbCompRow = swRow(ctx, 'sidebarCompact', 'sbcT', '', rBool(cfg, 'sidebarCompact', false), false);
    const lnkRow = segRow(ctx, 'linkTarget', 'lnkT', '', [['builtin', 'oIn'], ['external', 'oEx']], cfg.linkTarget === 'external' ? 'external' : 'builtin');
    setHide(sbCompRow, !sbOn); setHide(lnkRow, !omniOn);
    for (const r of [
      swRow(ctx, 'sidebarRestyle', 'sbT', '', sbOn, false, (n) => setHide(sbCompRow, !n)),
      sbCompRow,
      swRow(ctx, 'sidebarNavFold', 'snfT', '', rOO(cfg, 'sidebarNavFold', 'off') === 'on', true),
      swRow(ctx, 'projectPartitions', 'prtT', '', rOO(cfg, 'projectPartitions', 'off') === 'on', true),
      swRow(ctx, 'omniModule', 'omnT', '', omniOn, true, (n) => setHide(lnkRow, !n)),
      lnkRow,
      swRow(ctx, 'sidebarStudio', 'stdT', '', rOO(cfg, 'sidebarStudio', 'off') === 'on', true),
    ]) gSide.appendChild(r);
    root.appendChild(gSide);

    const fold = mk(ctx, 'details', 'prism-fold', null, { 'data-prism-group': 'advanced', 'data-dock-section': 'advanced' });
    const hl = String(ctx?.state?.highlightSection || '');
    if (hl === 'advanced' || hl === 'scrollBottomMotion' || hl === 'contextMenu') { fold.open = true; fold.setAttribute('open', ''); }
    fold.appendChild(mk(ctx, 'summary', 'prism-fold-summary', tr(ctx, 'gAdv')));
    const fBody = mk(ctx, 'div', 'prism-fold-body');
    fBody.appendChild(segRow(ctx, 'scrollBottomMotion', 'scrT', '', [['smooth', 'oSm'], ['instant', 'oInst']], cfg.scrollBottomMotion === 'instant' ? 'instant' : 'smooth'));
    fBody.appendChild(swRow(ctx, 'contextMenu', 'ctxT', '', rBool(cfg, 'contextMenu', true), false));
    fold.appendChild(fBody); root.appendChild(fold);

    renderSlots(root, ctx, 'workspace');
    container.appendChild(root);
  }

  function getWorkspaceSearchItems(ctx) {
    const cfg = getCfg(ctx);
    const offMap = {
      telemetryQuotaMode: rAOO(cfg, 'telemetryModule', 'auto') === 'off',
      effortMemory: rAOO(cfg, 'effortSliderModule', 'auto') === 'off',
      sidebarCompact: !rBool(cfg, 'sidebarRestyle', true),
      linkTarget: rOO(cfg, 'omniModule', 'on') === 'off',
    };
    return WS_META.map(([key, tk, dk, group, folded, kw]) => ({
      id: `workspace:${key}`, tab: 'workspace', key, group, section: group,
      title: tr(ctx, tk), label: tr(ctx, tk), description: dk ? tr(ctx, dk) : '',
      folded, disabled: Boolean(offMap[key]), selector: `[data-prism-key="${key}"]`, keywords: [...kw, key],
    }));
  }

  return { render: renderWorkspace, getSearchItems: getWorkspaceSearchItems };
});
