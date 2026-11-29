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
    gTel: '遥测与状态栏|遙測與狀態列|Telemetry & Status Bar|テレメトリとステータスバー|텔레메트리 및 상태 표시줄|Telemetría y barra de estado|Télémétrie et barre d\'état|Telemetrie & Statusleiste|Telemetri ve Durum Çubuğu',
    gComp: '模型选择器与输入框|模型選擇器與輸入框|Model Picker & Input Box|モデル選択と入力欄|모델 선택기 및 입력창|Selector de modelo y entrada|Sélecteur de modèle et saisie|Modellauswahl & Eingabefeld|Model Seçici ve Giriş Kutusu',
    gSide: '侧栏与阅读体验|側欄與閱讀體驗|Sidebar & Reading|サイドバーと閲覧体験|사이드바 및 읽기 환경|Barra lateral y lectura|Barre latérale et lecture|Seitenleiste & Lesen|Kenar Çubuğu ve Okuma',
    gAdv: '高级交互选项|進階互動選項|Advanced Options|詳細操作オプション|고급 상호작용 옵션|Opciones avanzadas|Options avancées|Erweiterte Optionen|Gelişmiş Seçenekler',
    telT: '底部遥测 HUD|底部遙測 HUD|Telemetry & Context HUD|下部テレメトリ HUD|하단 텔레메트리 HUD|HUD de telemetría|HUD de télémétrie|Telemetrie-HUD|Alt Telemetri HUD',
    telD: '显示生成速率、缓存与上下文占用|顯示生成速率、快取與上下文佔用|Show speed, cache & context usage|生成速度・キャッシュ・コンテキスト使用量を表示|생성 속도, 캐시 및 컨텍스트 사용량 표시|Muestra velocidad, caché y uso de contexto|Affiche vitesse, cache et contexte|Zeigt Tempo, Cache & Kontextverbrauch|Hız, önbellek ve bağlam kullanımını gösterir',
    qT: '底栏配额显示|底欄配額顯示|Footer Quota Display|フッター配額表示|하단 할당량 표시|Visualización de cuota|Affichage du quota|Kontingentanzeige|Alt Çubuk Kota Gösterimi',
    qD: '单槽紧凑或 5h+周双槽显示|精簡單槽或 5h+週雙槽顯示|Tightest window or 5h + Weekly side by side|単一コンパクトまたは 5時間+週間を並列表示|단일 컴팩트 또는 5시간+주간 병렬 표시|Ventana compacta o 5h + semanal juntas|Compact ou fenêtres 5h + hebdo côte à côte|Kompakt oder 5h + Woche nebeneinander|Kompakt veya 5s + Haftalık yan yana',
    oAuto: '自动|自動|Auto|自動|자동|Auto|Auto|Auto|Oto',
    oOn: '开启|開啟|On|オン|켜짐|Activado|Activé|Ein|Açık',
    oOff: '关闭|關閉|Disabled|オフ|꺼짐|Desactivado|Désactivé|Aus|Kapalı',
    oComp: '紧凑|精簡|Compact|コンパクト|간략|Compacto|Compact|Kompakt|Kompakt',
    oBoth: '双槽|雙槽|Both|両方|모두|Ambas|Les deux|Beide|İkisi',
    pickT: '元素周期表选择器|元素週期表選擇器|Periodic Model Picker|周期表モデルピッカー|주기율표 모델 선택기|Selector periódico de modelos|Sélecteur périodique|Periodischer Modellwähler|Periyodik Model Seçici',
    pickD: '2D 标准周期表或 3D 机械键盘 DLC|2D 標準週期表或 3D 機械鍵盤 DLC|2D Standard table or 3D Mechanical Keyboard DLC|2D 標準周期表または 3D メカニカルキーボード DLC|2D 표준 주기율표 또는 3D 기계식 키보드 DLC|Tabla 2D estándar o DLC de teclado mecánico 3D|Tableau 2D standard ou DLC clavier mécanique 3D|2D-Standardtabelle oder 3D-Tastatur-DLC|2D Standart tablo veya 3D Mekanik Klavye DLC',
    o2d: '2D 标准|2D 標準|2D Standard|2D 標準|2D 표준|2D Estándar|2D Standard|2D-Standard|2D Standart',
    o3d: '3D 机械键盘 [DLC]|3D 機械鍵盤 [DLC]|3D Mechanical Keyboard [DLC]|3D キーボード [DLC]|3D 기계식 키보드 [DLC]|Teclado 3D [DLC]|Clavier 3D [DLC]|3D-Tastatur [DLC]|3D Klavye [DLC]',
    dlcNo: '3D 扩展包未安装|3D 擴充包未安裝|3D Keyboard DLC not installed|3D キーボード DLC 未導入|3D 키보드 DLC 미설치|DLC de teclado 3D no instalado|DLC clavier 3D non installé|3D-Tastatur-DLC nicht installiert|3D Klavye DLC kurulu değil',
    dlcYes: '3D 扩展包已安装|3D 擴充包已安裝|3D Keyboard DLC installed|3D キーボード DLC 導入済み|3D 키보드 DLC 설치됨|DLC de teclado 3D instalado|DLC clavier 3D installé|3D-Tastatur-DLC installiert|3D Klavye DLC kurulu',
    dlcIn: '安装 3D DLC|安裝 3D DLC|Install 3D DLC|3D DLC を導入|3D DLC 설치|Instalar DLC 3D|Installer DLC 3D|3D-DLC installieren|3D DLC Yükle',
    dlcIning: '安装中…|安裝中…|Installing…|導入中…|설치 중…|Instalando…|Installation…|Wird installiert…|Yükleniyor…',
    dlcUn: '卸载 DLC|卸載 DLC|Uninstall DLC|DLC を削除|DLC 제거|Desinstalar DLC|Désinstaller DLC|DLC entfernen|DLC Kaldır',
    dlcUning: '卸载中…|卸載中…|Uninstalling…|削除中…|제거 중…|Desinstalando…|Désinstallation…|Wird entfernt…|Kaldırılıyor…',
    dlcInOk: '3D 扩展包已安装|3D 擴充包已安裝|3D Keyboard DLC installed|3D DLC を導入しました|3D DLC가 설치되었습니다|DLC de teclado 3D instalado|DLC clavier 3D installé|3D-Tastatur-DLC installiert|3D Klavye DLC yüklendi',
    dlcUnOk: '3D 扩展包已卸载|3D 擴充包已卸載|3D Keyboard DLC uninstalled|3D DLC を削除しました|3D DLC가 제거되었습니다|DLC de teclado 3D desinstalado|DLC clavier 3D désinstallé|3D-Tastatur-DLC entfernt|3D Klavye DLC kaldırıldı',
    dlcErr: '扩展包操作失败|擴充包操作失敗|DLC action failed|DLC 操作に失敗しました|DLC 작업에 실패했습니다|Error en la acción del DLC|Échec de l\'opération DLC|DLC-Aktion fehlgeschlagen|DLC işlemi başarısız',
    effT: '推理等级滑块|推理等級滑桿|Effort Slider|推論深度スライダー|추론 강도 슬라이더|Control de esfuerzo|Curseur d\'effort|Denktiefe-Regler|Akıl Yürütme Kaydırıcısı',
    effD: '在模型菜单中调节推理等级|在模型選單中調節推理等級|Reasoning effort slider inside model menu|モデルメニュー内で推論深度を調整|모델 메뉴에서 추론 강도 조절|Ajusta el esfuerzo de razonamiento en el menú|Règle l\'effort de raisonnement dans le menu|Regelt die Denktiefe im Modellmenü|Model menüsünde akıl yürütme düzeyini ayarlar',
    effMT: '记住推理档位|記住推理檔位|Effort Memory|推論深度を記憶|추론 강도 기억|Recordar esfuerzo|Mémoriser l\'effort|Denktiefe merken|Düzeyi Hatırla',
    effMD: '按模型恢复上次选过的推理档位|依模型恢復上次選過的推理檔位|Restore last reasoning effort per model|モデル毎に前回の推論深度を復元|모델별 마지막 추론 강도 복원|Restaura el último nivel por modelo|Restaure le dernier niveau par modèle|Stellt letzte Stufe je Modell wieder her|Her model için son düzeyi geri yükler',
    cmpT: '输入框紧凑排版|輸入框緊湊排版|Composer Restyle|入力欄リスタイル|입력창 리스타일|Estilo compacto del editor|Style épuré de la saisie|Kompaktes Eingabefeld|Kompakt Giriş Kutusu',
    cmpD: '精简输入区与底部工具栏间距|精簡輸入區與底部工具列間距|Minimalist input box & clean footer spacing|入力欄と下部バーの余白を最適化|입력창과 하단 도구 모음 간격 정돈|Espaciado limpio en entrada y pie|Espacement épuré de la zone de saisie|Schlankes Eingabefeld & Fußleiste|Sade giriş kutusu ve alt araç çubuğu aralığı',
    phT: '输入框提示语风格|輸入框提示語風格|Placeholder Style|プレースホルダー様式|플레이스홀더 스타일|Estilo del marcador|Style d\'invite|Platzhalter-Stil|Yer Tutucu Stili',
    phD: '切换 Studio 极简或宿主原生提示|切換 Studio 極簡或宿主原生提示|Switch between Studio copy and host default|Studio 簡潔表記とホスト既定を切替|Studio 미니멀 문구와 호스트 기본 전환|Alterna entre Studio y el texto nativo|Alterne entre Studio et le texte hôte|Wechselt zwischen Studio und Standard|Studio ve yerel metin arasında geçiş',
    oStu: 'Studio|Studio|Studio|Studio|Studio|Studio|Studio|Studio|Studio',
    oHst: '原生|原生|Host|標準|호스트|Nativo|Natif|Standard|Yerleşik',
    crtT: '平滑打字光标|平滑打字游標|Smooth Caret|滑らかカーソル|부드러운 커서|Cursor fluido|Curseur fluide|Sanfter Cursor|Akıcı İmleç',
    crtD: '启用输入框光标平滑位移过渡|啟用輸入框游標平滑位移過渡|Enable smooth gliding typing caret in composer|入力欄カーソルの滑らかな移動を有効化|입력창 커서의 부드러운 이동 전환 활성화|Activa el desplazamiento suave del cursor|Active la transition fluide du curseur|Aktiviert sanftes Gleiten des Cursors|Giriş kutusunda akıcı imleç geçişini açar',
    sbT: '侧栏紧凑排版|側邊欄緊湊排版|Sidebar Restyle|サイドバー刷新|사이드바 스타일|Rediseño de barra lateral|Style de barre latérale|Seitenleisten-Stil|Kenar Çubuğu Stili',
    sbD: '应用紧凑行距与悬停高亮板|套用緊湊行距與懸停高亮板|Apply refined sidebar row height & hover plates|洗練された行高とホバー装飾を適用|세련된 행 높이와 호버 강조 적용|Aplica altura refinada y resalte al pasar|Applique hauteur affinée et survol|Verfeinerte Zeilenhöhe & Hover-Platten|İnce satır yüksekliği ve vurgu uygular',
    sbcT: '紧凑侧栏间距|緊湊側邊欄間距|Compact Sidebar|コンパクトサイドバー|컴팩트 사이드바|Barra lateral compacta|Barre latérale compacte|Kompakte Seitenleiste|Kompakt Kenar Çubuğu',
    sbcD: '收紧行高至 24px 展示更多|收緊行高至 24px 顯示更多|Tighten sidebar row height from 28px to 24px|行高を 28px から 24px に詰めて多く表示|행 높이를 28px에서 24px로 줄여 더 표시|Reduce filas de 28px a 24px para ver más|Réduit la hauteur des lignes de 28px à 24px|Reduziert Zeilenhöhe von 28px auf 24px|Daha fazla öğe için satır yüksekliğini 24px yapar',
    snfT: '紧凑侧栏收纳|緊湊側欄收納|Compact Sidebar Nav|ナビゲーション折り畳み|사이드바 탐색 접기|Contraer navegación|Replier la navigation|Navigation einklappen|Kenar Çubuğunu Katla',
    snfD: '常驻新建会话并折叠次要导航|常駐新增對話並折疊次要導覽|Pin New Conversation and fold secondary nav|新規会話を固定し補助ナビを折り畳み|새 대화를 고정하고 보조 메뉴 접기|Fija Nueva conversación y oculta extras|Épingle Nouvelle conversation et replie le reste|Fixiert Neuen Chat und klappt Extras ein|Yeni sohbeti sabitler ve ikincil menüyü katlar',
    prtT: '项目分区|專案分區|Project Partitions|プロジェクト分割|프로젝트 파티션|Particiones de proyecto|Partitions de projet|Projekt-Partitionen|Proje Bölümleri',
    prtD: '在侧栏按自定义分区归类项目|在側欄依自訂分區歸類專案|Group projects into custom sidebar partitions|サイドバーでプロジェクトを任意グループ分け|사이드바에서 프로젝트를 사용자 그룹으로 분류|Agrupa proyectos en particiones personalizadas|Regroupe les projets par partitions|Gruppiert Projekte in eigene Bereiche|Projeleri özel kenar çubuğu gruplarına ayırır',
    omnT: '文件检视与右键菜单|檔案檢視與右鍵選單|File Viewer & Context Menu|ファイル表示と右クリック|파일 뷰어 및 컨텍스트 메뉴|Visor y menú contextual|Visionneuse et menu contextuel|Dateiansicht & Kontextmenü|Dosya Görüntüleyici ve Menü',
    omnD: '链接处理、右键文件操作与预览|連結處理、右鍵檔案操作與預覽|Link handling, file actions & side-pane preview|リンク制御・右クリック操作・横パネル表示|링크 처리, 파일 작업 및 측면 미리보기|Gestión de enlaces, archivos y vista lateral|Gestion des liens, fichiers et aperçu latéral|Link-Steuerung, Dateiaktionen & Vorschau|Bağlantı, dosya işlemleri ve yan önizleme',
    lnkT: '网页链接打开方式|網頁連結開啟方式|Web Link Target|リンクを開く場所|웹 링크 열기 대상|Destino de enlaces web|Cible des liens web|Weblink-Ziel|Web Bağlantı Hedefi',
    lnkD: '设置左键点击网页链接默认位置|設定左鍵點擊網頁連結預設位置|Default target when clicking web links|ウェブリンク左クリック時の既定動作|웹 링크 클릭 시 기본 열기 위치|Destino predeterminado al abrir enlaces|Cible par défaut des liens web|Standardziel beim Klicken auf Weblinks|Web bağlantılarına tıklayınca varsayılan hedef',
    oIn: '内置面板|內建面板|Side Pane|右パネル|사이드 패널|Panel lateral|Panneau latéral|Seitenpanel|Yan Panel',
    oEx: '浏览器|瀏覽器|External|外部|외부|Externo|Externe|Extern|Harici',
    stdT: 'Chat 对话模式 (Beta)|Chat 對話模式 (Beta)|Chat Mode (Beta)|Chat モード (Beta)|Chat 모드 (Beta)|Modo Chat (Beta)|Mode Chat (Bêta)|Chat-Modus (Beta)|Sohbet Modu (Beta)',
    stdD: '在侧栏顶部显示 Code / Chat 切换|在側欄頂部顯示 Code / Chat 切換|Experimental Code / Chat sidebar switcher|サイドバー上部に Code / Chat 切替を表示|사이드바 상단에 Code / Chat 전환 표시|Selector experimental Code / Chat arriba|Sélecteur expérimental Code / Chat en haut|Experimenteller Code-/Chat-Umschalter|Üst kenar çubuğunda deneysel Code / Chat seçici',
    scrT: '回到底部滚落动效|回到底部滾落動效|Scroll-to-Bottom Motion|最下部スクロール挙動|하단 스크롤 모션|Movimiento al final|Défilement vers le bas|Scroll-zum-Ende-Bewegung|Alta Kaydırma Hareketi',
    scrD: '点击回到底部时惯性滑落或瞬移|點擊回到底部時慣性滑落或瞬移|Inertial glide on Scroll-to-Bottom or instant jump|最下部ボタン押下時の慣性移動または即時移動|하단 이동 버튼 클릭 시 관성 스크롤 또는 즉시 이동|Deslizamiento inercial o salto instantáneo|Glissement inertiel ou saut instantané|Sanftes Gleiten oder sofortiger Sprung|Eylemsiz kayma veya anlık atlama',
    oSm: '高速惯性|高速慣性|Fast Glide|高速慣性|고속 관성|Inercial|Glisse|Gleiten|Kayma',
    oInst: '原生瞬移|原生瞬移|Instant|瞬間移動|즉시 이동|Instantáneo|Instantané|Sofort|Anlık',
    ctxT: '会话右键菜单 (/btw)|會話右鍵選單 (/btw)|Quick Context Menu (/btw)|クイック右クリック (/btw)|빠른 우클릭 메뉴 (/btw)|Menú rápido (/btw)|Menu rapide (/btw)|Schnellmenü (/btw)|Hızlı Bağlam Menüsü (/btw)',
    ctxD: '会话内右键直触 /btw 或 /compact|會話內右鍵直觸 /btw 或 /compact|Right-click in chat to launch /btw or /compact|チャット内右クリックで /btw・/compact 実行|채팅 우클릭으로 /btw 또는 /compact 실행|Clic derecho en el chat para /btw o /compact|Clic droit pour lancer /btw ou /compact|Rechtsklick im Chat für /btw oder /compact|Sohbette sağ tıkla /btw veya /compact başlat',
    err: '操作失败|操作失敗|Action failed|操作に失敗しました|작업 실패|Error de operación|Échec de l\'action|Aktion fehlgeschlagen|İşlem başarısız',
  };

  const WS_META = [
    ['telemetryModule', 'telT', 'telD', 'telemetry', false, ['telemetry', 'hud', 'speed', 'context']],
    ['telemetryQuotaMode', 'qT', 'qD', 'telemetry', false, ['quota', '5h', 'weekly', 'compact', 'both']],
    ['periodicModelPicker', 'pickT', 'pickD', 'composer', false, ['periodic', 'model picker', 'standard', 'keyboard3d', 'dlc']],
    ['effortSliderModule', 'effT', 'effD', 'composer', false, ['effort', 'reasoning', 'slider']],
    ['effortMemory', 'effMT', 'effMD', 'composer', false, ['effort memory', 'remember', 'per model']],
    ['composerRestyle', 'cmpT', 'cmpD', 'composer', false, ['composer', 'input box', 'restyle']],
    ['placeholderStyle', 'phT', 'phD', 'composer', false, ['placeholder', 'prompt', 'studio', 'host']],
    ['smoothCaret', 'crtT', 'crtD', 'composer', false, ['caret', 'cursor', 'smooth']],
    ['sidebarRestyle', 'sbT', 'sbD', 'sidebar', false, ['sidebar', 'restyle', 'compact']],
    ['sidebarCompact', 'sbcT', 'sbcD', 'sidebar', false, ['sidebar', 'compact', '24px']],
    ['sidebarNavFold', 'snfT', 'snfD', 'sidebar', false, ['nav', 'fold', 'more']],
    ['projectPartitions', 'prtT', 'prtD', 'sidebar', false, ['project', 'partitions', 'groups']],
    ['omniModule', 'omnT', 'omnD', 'sidebar', false, ['omni', 'viewer', 'context menu', 'preview']],
    ['linkTarget', 'lnkT', 'lnkD', 'sidebar', false, ['link', 'target', 'builtin', 'external']],
    ['sidebarStudio', 'stdT', 'stdD', 'sidebar', false, ['sidebar studio', 'chat mode', 'beta']],
    ['scrollBottomMotion', 'scrT', 'scrD', 'advanced', true, ['scroll', 'bottom', 'smooth', 'instant', 'advanced']],
    ['contextMenu', 'ctxT', 'ctxD', 'advanced', true, ['context menu', 'btw', 'compact', 'advanced']],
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
    const row = mk(ctx, 'div', stacked ? 'prism-row is-stacked' : 'prism-row', null, { 'data-prism-key': key });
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
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, tr(ctx, dk), true);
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
    const title = tr(ctx, tk), { row, ctrl } = rowShell(ctx, key, title, tr(ctx, dk));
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
    const qRow = segRow(ctx, 'telemetryQuotaMode', 'qT', 'qD', [['compact', 'oComp'], ['both', 'oBoth']], cfg.telemetryQuotaMode === 'both' ? 'both' : 'compact');
    setHide(qRow, telVal === 'off');
    gTel.appendChild(segRow(ctx, 'telemetryModule', 'telT', 'telD', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], telVal, (n) => setHide(qRow, n === 'off')));
    gTel.appendChild(qRow); root.appendChild(gTel);

    const gComp = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'composer', 'data-dock-section': 'composer' });
    gComp.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gComp')));
    const pickerHost = mk(ctx, 'div', 'prism-picker-block'), showDlc = rBool(cfg, 'showDownloadableContent', true);
    const drawPicker = (dlcSt) => {
      clear(pickerHost);
      const installed = resolveDlc(dlcSt), opts = [['standard', 'o2d'], ['off', 'oOff']];
      if (installed || showDlc) opts.push(['keyboard3d', 'o3d']);
      pickerHost.appendChild(segRow(ctx, 'periodicModelPicker', 'pickT', 'pickD', opts, normPick(getCfg(ctx).periodicModelPicker)));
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
    const effMemRow = swRow(ctx, 'effortMemory', 'effMT', 'effMD', rOO(cfg, 'effortMemory', 'on') === 'on', true);
    setHide(effMemRow, effVal === 'off');
    for (const r of [
      segRow(ctx, 'effortSliderModule', 'effT', 'effD', [['auto', 'oAuto'], ['on', 'oOn'], ['off', 'oOff']], effVal, (n) => setHide(effMemRow, n === 'off')),
      effMemRow,
      swRow(ctx, 'composerRestyle', 'cmpT', 'cmpD', rBool(cfg, 'composerRestyle', true), false),
      segRow(ctx, 'placeholderStyle', 'phT', 'phD', [['studio', 'oStu'], ['host', 'oHst']], cfg.placeholderStyle === 'host' ? 'host' : 'studio'),
      swRow(ctx, 'smoothCaret', 'crtT', 'crtD', rBool(cfg, 'smoothCaret', true), false),
    ]) gComp.appendChild(r);
    root.appendChild(gComp);

    const gSide = mk(ctx, 'section', 'prism-card', null, { 'data-prism-group': 'sidebar', 'data-dock-section': 'sidebar' });
    gSide.appendChild(mk(ctx, 'h3', 'prism-card-title', tr(ctx, 'gSide')));
    const sbOn = rBool(cfg, 'sidebarRestyle', true), omniOn = rOO(cfg, 'omniModule', 'on') === 'on';
    const sbCompRow = swRow(ctx, 'sidebarCompact', 'sbcT', 'sbcD', rBool(cfg, 'sidebarCompact', false), false);
    const lnkRow = segRow(ctx, 'linkTarget', 'lnkT', 'lnkD', [['builtin', 'oIn'], ['external', 'oEx']], cfg.linkTarget === 'external' ? 'external' : 'builtin');
    setHide(sbCompRow, !sbOn); setHide(lnkRow, !omniOn);
    for (const r of [
      swRow(ctx, 'sidebarRestyle', 'sbT', 'sbD', sbOn, false, (n) => setHide(sbCompRow, !n)),
      sbCompRow,
      swRow(ctx, 'sidebarNavFold', 'snfT', 'snfD', rOO(cfg, 'sidebarNavFold', 'off') === 'on', true),
      swRow(ctx, 'projectPartitions', 'prtT', 'prtD', rOO(cfg, 'projectPartitions', 'off') === 'on', true),
      swRow(ctx, 'omniModule', 'omnT', 'omnD', omniOn, true, (n) => setHide(lnkRow, !n)),
      lnkRow,
      swRow(ctx, 'sidebarStudio', 'stdT', 'stdD', rOO(cfg, 'sidebarStudio', 'off') === 'on', true),
    ]) gSide.appendChild(r);
    root.appendChild(gSide);

    const fold = mk(ctx, 'details', 'prism-fold', null, { 'data-prism-group': 'advanced', 'data-dock-section': 'advanced' });
    const hl = String(ctx?.state?.highlightSection || '');
    if (hl === 'advanced' || hl === 'scrollBottomMotion' || hl === 'contextMenu') { fold.open = true; fold.setAttribute('open', ''); }
    fold.appendChild(mk(ctx, 'summary', 'prism-fold-summary', tr(ctx, 'gAdv')));
    const fBody = mk(ctx, 'div', 'prism-fold-body');
    fBody.appendChild(segRow(ctx, 'scrollBottomMotion', 'scrT', 'scrD', [['smooth', 'oSm'], ['instant', 'oInst']], cfg.scrollBottomMotion === 'instant' ? 'instant' : 'smooth'));
    fBody.appendChild(swRow(ctx, 'contextMenu', 'ctxT', 'ctxD', rBool(cfg, 'contextMenu', true), false));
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
      title: tr(ctx, tk), label: tr(ctx, tk), description: tr(ctx, dk),
      folded, disabled: Boolean(offMap[key]), selector: `[data-prism-key="${key}"]`, keywords: [...kw, key],
    }));
  }

  return { render: renderWorkspace, getSearchItems: getWorkspaceSearchItems };
});
