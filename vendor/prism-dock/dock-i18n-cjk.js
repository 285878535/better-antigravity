// Obsidian Prism — Prism Dock 9-Locale Dictionary (CJK Pack: zh-CN, zh-TW, ja, ko)
(function (root) {
  'use strict';
  var G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);

  var KEYS = [
    // Shell & Nav (26)
    'dockTitle', 'dockTriggerTooltip', 'tabAppearance', 'tabWallpaper', 'tabWorkspace', 'tabMascot',
    'tabAi', 'tabSystem', 'railAddTooltip', 'actToggleTheme', 'actPin', 'actUnpin', 'actPeek', 'actClose',
    'searchPlaceholder', 'searchClear', 'modifiedPill', 'modifiedFilterEmpty', 'searchNoMatch',
    'searchDisabledModule', 'btnReenableModule', 'btnResetDefault', 'confirmCancel', 'confirmOk',
    'statusOffline', 'statusSaved',
    // Tab 1: Appearance (33)
    'appGrpTheme', 'appThemeMode', 'appThemeAuto', 'appThemeDark', 'appThemeLight', 'appThemeId',
    'appThemeClassic', 'appThemeHiddenNote', 'appGrpAtmosphere', 'appPalette', 'appDarkAuraStyle',
    'appDarkAura', 'appLightPreset', 'appAccentTone', 'appAmbient', 'appCornerStyle', 'appLogoInk',
    'appGrpTypo', 'appChatFont', 'appChatFontCustom', 'appCodeFont', 'appCodeFontCustom', 'appGrpMotion',
    'appHomeLayout', 'appHomeGlow', 'appHomeRipple', 'appConvRipple', 'appMotionLevel', 'appPerfMode',
    'appTargetFps', 'appAdvTitle', 'appCodeLigatures', 'appIgnoreReducedMotion',
    // Tab 2: Wallpaper (45)
    'wpMasterEnable', 'wpSlotDark', 'wpSlotLight', 'wpSlotSync', 'wpSubGallery', 'wpSubOptics',
    'wpCuratedWorlds', 'wpWorldCaustics', 'wpWorldBlinds', 'wpWorldMica', 'wpWorldFacets',
    'wpWorldMeridian', 'wpLocalImport', 'wpPickFile', 'wpPathPlaceholder', 'wpApplyPath',
    'wpSteamTitle', 'wpSteamDetect', 'wpSteamAuth', 'wpSteamScan', 'wpSteamEmpty', 'wpRecentTitle',
    'wpOpticsMood', 'wpMoodAuto', 'wpMoodEditorial', 'wpMoodFocus', 'wpMoodImmersive', 'wpOpticsStage',
    'wpStageMelt', 'wpStageIsland', 'wpStageAperture', 'wpOpacity', 'wpBlur', 'wpDim', 'wpConvOverlay',
    'wpScale', 'wpSaturation', 'wpFit', 'wpFitCover', 'wpFitContain', 'wpPauseBlur', 'wpDisableTitle',
    'wpDisableDesc', 'wpDisableBtn', 'wpDisableClearCache',
    // Tab 3: Workspace (27)
    'wsGrpTelemetry', 'wsTelModule', 'wsTelQuota', 'wsGrpModelInput', 'wsPickerMode', 'wsPicker2d',
    'wsPickerOff', 'wsPicker3d', 'wsDlcInstall', 'wsDlcUninstall', 'wsDlcDisabledHint', 'wsEffortModule',
    'wsEffortMemory', 'wsComposerRestyle', 'wsPlaceholderStyle', 'wsSmoothCaret', 'wsGrpSidebar',
    'wsSidebarRestyle', 'wsSidebarCompact', 'wsSidebarNavFold', 'wsProjectPartitions', 'wsOmniModule',
    'wsLinkTarget', 'wsSidebarStudio', 'wsAdvTitle', 'wsScrollMotion', 'wsContextMenu',
    // Tab 4: Mascot (11)
    'masGrpRoster', 'masCrab', 'masMinis', 'masQuad', 'masQuadMinis', 'masOff', 'masCustomHint',
    'masDisableTitle', 'masDisableDesc', 'masDisableBtn', 'masDisableClearCache',
    // Tab 5: AI (42)
    'aiHostBridgeTitle', 'aiShowThinking', 'aiBridgeFallback', 'aiOpenNativeSettings', 'aiProfilesTitle',
    'aiProfileAdd', 'aiProfileEmpty', 'aiProfileName', 'aiProfileProtocol', 'aiProfileBaseUrl',
    'aiProfileApiKey', 'aiProfileApiKeyKeep', 'aiProfileDefaultModel', 'aiProfileTimeout',
    'aiProfileUseProxy', 'aiProfileTest', 'aiProfileTesting', 'aiProfileTestOk', 'aiProfileTestFail',
    'aiProfileEdit', 'aiProfileDelete', 'aiProfileInUseWarn', 'aiProfileUsedBy', 'aiThoughtTitle',
    'aiThoughtMode', 'aiThoughtOff', 'aiThoughtMachine', 'aiThoughtLlm', 'aiThoughtTrigger',
    'aiThoughtView', 'aiSuggesterTitle', 'aiSuggesterEnable', 'aiBindProfile', 'aiSelectProfile',
    'aiQuickAddProfile', 'aiModelOverride', 'aiModelOverrideHint', 'aiDisableTitle', 'aiDisableDesc',
    'aiDisableBtn', 'aiDisableClearCache', 'aiDisableClearKeys',
    // Tab 6: System (39)
    'sysSubManage', 'sysSubAbout', 'sysGrpLang', 'sysLanguage', 'sysHostLoc', 'sysGrpProxy',
    'sysProxySummary', 'sysGrpStorage', 'sysAutoArchive', 'sysArchiveNow', 'sysOpenArchiveDir',
    'sysSnapshotsTitle', 'sysSnapshotCreate', 'sysSnapshotRestore', 'sysSnapshotDiffTitle',
    'sysSnapshotEmpty', 'sysConfigIoTitle', 'sysExportConfig', 'sysImportConfig', 'sysResetAll',
    'sysAdvTitle', 'sysPollInterval', 'sysAutoRelaunch', 'sysModulesTitle', 'sysModuleCoreBadge',
    'sysModuleDepsLabel', 'sysDlcTitle', 'sysShowDlc', 'sysDlcImportZip', 'sysDlcOfflineEmpty',
    'sysAboutTitle', 'sysVersionLabel', 'sysCheckUpdate', 'sysUpdateReady', 'sysOpenNativeSettings',
    'sysAckTitle', 'sysAckPeriodic', 'sysUninstallBtn', 'sysUninstallConfirm',
  ];

  var ROWS = {
    'zh-CN': [
      // Shell & Nav
      '棱镜控制坞', '打开 / 收起 Prism 控制坞', '外观', '壁纸', '工作区', '桌宠',
      'AI', '系统', '启用更多可选模块', '切换深浅色主题', '固定控制坞', '取消固定', '按住透视原图', '关闭控制坞',
      '搜索全部设置项…', '清空搜索', '已改 {n}', '当前没有偏离默认值的设置项', '未找到匹配的设置项',
      '匹配项位于已停用模块中', '重新启用模块', '恢复默认', '取消', '确认',
      '守护进程离线，暂不可操作', '已保存并实时生效',
      // Tab 1: Appearance
      '主题与模式', '明暗模式', '跟随系统', '深色模式', '浅色模式', '主题套件',
      '经典黑曜 (Classic)', '当前仅内置 Classic 主题可用，扩展主题包安装后将在此显示', '氛围与材质', '主色调色板', '暗色光晕风格',
      '光晕强度', '浅色纸面质感', '强调色倾向', '环境微光强度', '圆角风格', '标志着色',
      '字体与排版', '对话正文字体', '自定义正文字体名', '代码块字体', '自定义代码字体名', '动效与性能',
      '首页布局', '首页边缘流光', '首页水波纹', '对话区微光波纹', '动效等级', '性能档位',
      '目标帧率', '高级外观选项', '代码连字 (Ligatures)', '忽略系统减弱动画',
      // Tab 2: Wallpaper
      '启用背景壁纸', '暗色壁纸槽', '浅色壁纸槽', '深浅共用同一壁纸', '画廊与素材', '光学与调光',
      '内置光学世界', '黑曜焦散', '晴昼百叶', '液态云母', '黑曜晶面',
      '子午光晷', '本地图片 / 视频导入', '选择本地媒体', '输入本地图片或 MP4/WebM 路径…', '应用路径',
      'Steam 创意工坊壁纸', '检测 Steam 库', '授权工坊目录', '扫描可用壁纸', '暂未发现兼容的 Steam 壁纸', '最近使用',
      '导演光学气质', '自动策展', '画报杂志', '静谧专注', '全景沉浸', '舞台融图方式',
      '融溶', '纸岛', '取景', '画面显露', '背景柔化', '护眼遮蔽', '对话区蒙版',
      '画面缩放', '色彩饱和度', '填充方式', '裁切填满', '完整居中', '失焦自动省电', '停用壁纸模块',
      '关闭后立即释放壁纸注入样式与媒体资源，恢复纯净背景。', '停用壁纸模块', '同时清理壁纸缓存',
      // Tab 3: Workspace
      '遥测与配额', '状态栏遥测模块', '配额展示模式', '模型选单与输入体验', '模型选择器形态', '2D 元素周期表',
      '原生列表 (关闭)', '3D 键盘阵列', '安装 3D 键盘扩展包', '卸载 3D 扩展包', '扩展包入口已隐藏，可在系统设置重新开启', '推理深度滑块',
      '记住各模型推理深度', '输入框重塑', '提示词占位风格', '顺滑光标插值', '侧栏与工作台',
      '侧栏视觉重塑', '紧凑侧栏行高', '折叠分组导航', '项目分栏隔离', 'Omni 快速工作台',
      '外部链接打开方式', '侧栏 Studio 入口', '高级交互选项', '回到底部滚动节奏', '右键增强菜单',
      // Tab 4: Mascot
      '桌宠出场阵容', '双宠经典 (Crab)', '双宠 + 迷你蟹', '四宠同台 (Quad)', '四宠 + 迷你蟹', '全部休息 (关闭)', '在底部舞台或配置中可微调个体站位',
      '停用桌宠模块', '停用后立即卸载舞台画布与动画计时器，零后台占用。', '停用桌宠模块', '同时清理桌宠缓存',
      // Tab 5: AI
      '宿主原生桥接', '显示思考过程', '未定位到宿主开关时请打开原生设置调整', '打开宿主原生设置', 'LLM 接口配置档',
      '新建配置档', '暂无接口配置档，点击上方新建', '配置名称', '接口协议', '接口地址 (Base URL)',
      'API 密钥', '留空则保留现有密钥', '默认模型', '请求超时 (ms)',
      '走本地/系统代理', '测试连通性', '正在测试连接…', '连接成功', '连接失败',
      '编辑', '删除', '该配置档正在被功能模块引用', '当前引用方', '思考过程翻译',
      '翻译模式', '关闭', '本地免费机翻', 'LLM 大模型润色', '触发时机',
      '译文排版模式', '智能提示词建议', '启用提示词建议', '绑定接口配置档', '选择配置档',
      '快速新建配置档', '模型覆盖 (可选)', '留空则使用所选配置档的默认模型', '停用 AI 模块', '停用后将同时关闭思考翻译与提示词建议，并停止相关后台服务。',
      '停用 AI 模块', '同时清理翻译与建议缓存', '同时清除已保存的 API 密钥',
      // Tab 6: System
      '常规与管理', '模块与关于', '语言与本地化', '界面显示语言', '宿主界面汉化/本地化', '网络与代理',
      '当前代理状态摘要', '存储与归档', '退出时自动归档对话', '立即归档', '打开归档目录',
      '配置快照', '创建快照', '还原此快照', '快照差异预览', '暂无配置快照',
      '配置导入与导出', '导出安全配置', '导入配置', '全部恢复默认',
      '守护进程与高级选项', '配置轮询间隔 (ms)', '裸启动时自动重启带参', '功能模块总览', '核心',
      '宿主依赖', '扩展资源包 (DLC)', '显示可扩展内容入口', '从 ZIP 导入扩展包', '离线环境暂无可用在线资源列表',
      '关于 Obsidian Prism', '当前版本', '检查更新', '新版本已就绪', '打开原生设置',
      '开源协议与致谢', '周期表交互与设计灵感致谢开源社区贡献者', '卸载 Obsidian Prism', '确认卸载并清理全部注入文件？配置与壁纸将按保护策略保留。',
    ],
    'zh-TW': [
      // Shell & Nav
      '稜鏡控制塢', '開啟 / 收合 Prism 控制塢', '外觀', '桌布', '工作區', '桌寵',
      'AI', '系統', '啟用更多可選模組', '切換深淺色主題', '釘選控制塢', '取消釘選', '按住透視原圖', '關閉控制塢',
      '搜尋全部設定項目…', '清除搜尋', '已改 {n}', '目前沒有偏離預設值的設定項目', '找不到符合的設定項目',
      '符合項目位於已停用模組中', '重新啟用模組', '恢復預設', '取消', '確認',
      '守護行程離線，暫無法操作', '已儲存並即時生效',
      // Tab 1: Appearance
      '主題與模式', '明暗模式', '跟隨系統', '深色模式', '淺色模式', '主題套件',
      '經典黑曜 (Classic)', '目前僅內建 Classic 主題可用，擴充主題包安裝後將在此顯示', '氛圍與材質', '主調色盤', '暗色光暈風格',
      '光暈強度', '淺色紙面質感', '強調色傾向', '環境微光強度', '圓角風格', '標誌著色',
      '字體與排版', '對話內文字體', '自訂內文字體名', '程式碼字體', '自訂程式碼字體名', '動效與效能',
      '首頁版面', '首頁邊緣流光', '首頁水波紋', '對話區微光波紋', '動效等級', '效能檔位',
      '目標幀率', '進階外觀選項', '程式碼連字 (Ligatures)', '忽略系統減少動態效果',
      // Tab 2: Wallpaper
      '啟用背景桌布', '暗色桌布槽', '淺色桌布槽', '深淺共用同一桌布', '畫廊與素材', '光學與調光',
      '內建光學世界', '黑曜焦散', '晴晝百葉', '液態雲母', '黑曜晶面',
      '子午光晷', '本機圖片 / 影片匯入', '選擇本機媒體', '輸入本機圖片或 MP4/WebM 路徑…', '套用路徑',
      'Steam 工作坊桌布', '偵測 Steam 庫', '授權工作坊目錄', '掃描可用桌布', '暫未發現相容的 Steam 桌布', '最近使用',
      '導演光學氣質', '自動策展', '畫報雜誌', '靜謐專注', '全景沉浸', '舞台融圖方式',
      '融溶', '紙島', '取景', '畫面顯露', '背景柔化', '護眼遮蔽', '對話區蒙版',
      '畫面縮放', '色彩飽和度', '填充方式', '裁切填滿', '完整置中', '失焦自動省電', '停用桌布模組',
      '關閉後立即釋放桌布注入樣式與媒體資源，恢復純淨背景。', '停用桌布模組', '同時清理桌布快取',
      // Tab 3: Workspace
      '遙測與配額', '狀態列遙測模組', '配額顯示模式', '模型選單與輸入體驗', '模型選擇器形態', '2D 元素週期表',
      '原生清單 (關閉)', '3D 鍵盤陣列', '安裝 3D 鍵盤擴充包', '移除 3D 擴充包', '擴充包入口已隱藏，可在系統設定重新開啟', '推理深度滑桿',
      '記住各模型推理深度', '輸入框重塑', '提示詞佔位風格', '順滑游標插值', '側欄與工作台',
      '側欄視覺重塑', '緊湊側欄行高', '摺疊分組導覽', '專案分欄隔離', 'Omni 快速工作台',
      '外部連結開啟方式', '側欄 Studio 入口', '進階互動選項', '捲動回底節奏', '右鍵增強選單',
      // Tab 4: Mascot
      '桌寵出場陣容', '雙寵經典 (Crab)', '雙寵 + 迷你蟹', '四寵同台 (Quad)', '四寵 + 迷你蟹', '全員休息 (關閉)', '在底部舞台或設定中可微調個別站位',
      '停用桌寵模組', '停用後立即卸載舞台畫布與動畫計時器，零背景佔用。', '停用桌寵模組', '同時清理桌寵快取',
      // Tab 5: AI
      '宿主原生橋接', '顯示思考過程', '未定位到宿主開關時請開啟原生設定調整', '開啟宿主原生設定', 'LLM 介面設定檔',
      '新增設定檔', '尚無介面設定檔，點擊上方新增', '設定名稱', '介面協定', '介面位址 (Base URL)',
      'API 金鑰', '留空則保留現有金鑰', '預設模型', '請求逾時 (ms)',
      '經由本機/系統代理', '測試連通性', '正在測試連線…', '連線成功', '連線失敗',
      '編輯', '刪除', '此設定檔正被功能模組使用中', '目前引用方', '思考過程翻譯',
      '翻譯模式', '關閉', '本機免費機翻', 'LLM 大模型潤飾', '觸發時機',
      '譯文排版模式', '智慧提示詞建議', '啟用提示詞建議', '綁定介面設定檔', '選擇設定檔',
      '快速新增設定檔', '模型覆寫 (可選)', '留空則使用所選設定檔的預設模型', '停用 AI 模組', '停用後將同時關閉思考翻譯與提示詞建議，並停止相關背景服務。',
      '停用 AI 模組', '同時清理翻譯與建議快取', '同時清除已儲存的 API 金鑰',
      // Tab 6: System
      '常規與管理', '模組與關於', '語言與在地化', '介面顯示語言', '宿主介面在地化', '網路與代理',
      '目前代理狀態摘要', '儲存與封存', '結束時自動封存對話', '立即封存', '開啟封存目錄',
      '設定快照', '建立快照', '還原此快照', '快照差異預覽', '尚無設定快照',
      '設定匯入與匯出', '匯出安全設定', '匯入設定', '全部恢復預設',
      '守護行程與進階選項', '設定輪詢間隔 (ms)', '裸啟動時自動帶參重啟', '功能模組總覽', '核心',
      '宿主相依', '擴充資源包 (DLC)', '顯示可擴充內容入口', '從 ZIP 匯入擴充包', '離線環境暫無可用線上資源清單',
      '關於 Obsidian Prism', '目前版本', '檢查更新', '新版本已就緒', '開啟原生設定',
      '開源授權與致謝', '週期表互動與設計靈感致謝開源社群貢獻者', '解除安裝 Obsidian Prism', '確認解除安裝並清理全部注入檔案？設定與桌布將依保護原則保留。',
    ],
    ja: [
      // Shell & Nav
      'Prism ドック', 'Prism ドックを開く / 閉じる', '外観', '壁紙', 'ワークスペース', 'マスコット',
      'AI', 'システム', '追加モジュールを有効化', '明暗テーマ切替', 'ドックを固定', '固定を解除', '長押しで原画プレビュー', 'ドックを閉じる',
      '設定項目を検索…', '検索をクリア', '変更 {n}', '既定値から変更された項目はありません', '一致する設定が見つかりません',
      '一致項目は無効なモジュール内にあります', 'モジュールを再有効化', '既定値に戻す', 'キャンセル', '確認',
      'デーモン未接続のため操作不可', '保存して即時反映しました',
      // Tab 1: Appearance
      'テーマとモード', '外観モード', 'システム連動', 'ダーク', 'ライト', 'テーマパック',
      'クラシック黒曜 (Classic)', '現在は内蔵 Classic のみ利用可能です。追加テーマは導入後に表示されます', '質感と雰囲気', 'カラーパレット', 'ダークオーラ様式',
      'オーラ強度', 'ライト紙面質感', 'アクセント色調', '環境光の強さ', '角丸スタイル', 'ロゴ配色',
      'タイポグラフィ', 'チャット本文フォント', 'カスタム本文フォント', 'コードフォント', 'カスタムコードフォント', 'モーションと性能',
      'ホームレイアウト', 'ホーム外周グロウ', 'ホーム波紋', 'チャット波紋', 'モーション強度', 'パフォーマンスモード',
      '目標フレームレート', '詳細外観オプション', 'コードリガチャ', 'OS の視覚効果軽減を無視',
      // Tab 2: Wallpaper
      '壁紙を有効化', 'ダーク用スロット', 'ライト用スロット', '明暗で同じ壁紙を共有', 'ギャラリーと素材', '光学と調光',
      '内蔵光学ワールド', '黒曜コースティクス', '晴昼ブラインド', 'リキッドマイカ', '黒曜ファセット',
      '子午プリズム', 'ローカル画像 / 動画', 'ファイルを選択', 'ローカル画像または MP4/WebM パスを入力…', 'パスを適用',
      'Steam ワークショップ壁紙', 'Steam ライブラリ検出', 'フォルダを許可', '壁紙をスキャン', '対応する Steam 壁紙が見つかりません', '最近使用した項目',
      '光学演出ムード', '自動演出', '画報', '集中', '没入', 'ステージ合成方式',
      '融溶', 'ペーパー島', '額縁窓', '画面の露出', 'やわらかさ', '保護遮蔽', 'チャット背景マスク',
      '表示倍率', '彩度', '表示フィット', '画面に合わせる', '全体を表示', '非アクティブ時省電力', '壁紙モジュールを無効化',
      '無効化すると注入スタイルとメディア資源を即座に解放します。', '壁紙を無効化', '壁紙キャッシュも削除',
      // Tab 3: Workspace
      'テレメトリとクォータ', 'ステータスバー計測', 'クォータ表示形式', 'モデル選択と入力体験', 'モデルピッカー形式', '2D 周期表',
      'ネイティブ一覧 (オフ)', '3D キーボード配列', '3D キーボード拡張を導入', '3D 拡張を削除', '拡張機能入口はシステム設定で非表示中です', '推論深度スライダー',
      'モデル毎の推論深度を記憶', '入力欄リスタイル', 'プレースホルダー様式', '滑らかカーソル補間', 'サイドバーと作業台',
      'サイドバー視覚刷新', 'コンパクト行高', 'ナビゲーション折り畳み', 'プロジェクト分割隔離', 'Omni クイック作業台',
      'リンクを開く場所', 'サイドバー Studio 入口', '詳細操作オプション', '最下部スクロール挙動', '拡張右クリックメニュー',
      // Tab 4: Mascot
      'マスコット編成', '定番ペア (Crab)', 'ペア + ミニ蟹', '4体共演 (Quad)', '4体 + ミニ蟹', '全員お休み (オフ)', '下部ステージまたは設定で個別配置を調整できます',
      'マスコットモジュールを無効化', '無効化するとステージ描画とタイマーを即座に停止します。', 'マスコットを無効化', 'マスコットキャッシュも削除',
      // Tab 5: AI
      'ホストネイティブ連携', '思考プロセスを表示', 'スイッチが見つからない場合はネイティブ設定を開いてください', 'ネイティブ設定を開く', 'LLM 接続プロファイル',
      'プロファイル追加', 'プロファイルがありません。上から追加してください', 'プロファイル名', 'プロトコル', 'ベース URL',
      'API キー', '空欄のままなら既存キーを保持', '既定モデル', 'タイムアウト (ms)',
      'プロキシ経由で接続', '接続テスト', 'テスト中…', '接続成功', '接続失敗',
      '編集', '削除', 'このプロファイルは機能モジュールで使用中です', '使用中の機能', '思考プロセス翻訳',
      '翻訳モード', 'オフ', 'ローカル機械翻訳', 'LLM 高品質翻訳', '翻訳タイミング',
      '表示レイアウト', 'スマートプロンプト提案', 'プロンプト提案を有効化', '利用プロファイル', 'プロファイルを選択',
      'クイック追加', 'モデル上書き (任意)', '空欄時は選択プロファイルの既定モデルを使用', 'AI モジュールを無効化', '無効化すると思考翻訳・プロンプト提案および関連サービスを停止します。',
      'AI モジュールを無効化', '翻訳・提案キャッシュも削除', '保存済み API キーも削除',
      // Tab 6: System
      '管理と一般', 'モジュールと情報', '言語とローカライズ', 'UI 表示言語', 'ホスト UI ローカライズ', 'ネットワークとプロキシ',
      '現在のプロキシ状態', 'ストレージとアーカイブ', '終了時に会話を自動アーカイブ', '今すぐアーカイブ', 'アーカイブフォルダを開く',
      '設定スナップショット', 'スナップショット作成', 'この状態に復元', '差分プレビュー', 'スナップショットはまだありません',
      '設定のエクスポート / インポート', '安全設定をエクスポート', '設定をインポート', 'すべて既定値に戻す',
      'デーモンと詳細設定', '設定ポーリング間隔 (ms)', '直接起動時に自動再起動', 'モジュール一覧と負荷', 'コア',
      'ホスト依存関係', '拡張パック (DLC)', '拡張コンテンツ入口を表示', 'ZIP から拡張を導入', 'オフライン環境ではオンライン一覧を利用できません',
      'Obsidian Prism について', 'バージョン', 'アップデート確認', '新バージョン利用可能', 'ネイティブ設定を開く',
      '謝辞とライセンス', '周期表デザインとインタラクションの OSS 貢献者に感謝します', 'Obsidian Prism をアンインストール', 'アンインストールして注入ファイルを削除しますか？設定と壁紙は保護されます。',
    ],
    ko: [
      // Shell & Nav (0 Hanzi!)
      '프리즘 도크', 'Prism 도크 열기 / 접기', '화면 테마', '배경화면', '작업 공간', '마스코트',
      'AI', '시스템', '선택 모듈 추가', '라이트/다크 전환', '도크 고정', '고정 해제', '길게 눌러 원본 보기', '도크 닫기',
      '전체 설정 검색…', '검색 지우기', '변경 {n}', '기본값에서 변경된 항목이 없습니다', '일치하는 설정이 없습니다',
      '일치 항목이 꺼진 모듈에 있습니다', '모듈 다시 켜기', '기본값 복원', '취소', '확인',
      '데몬이 오프라인입니다', '저장되었으며 즉시 적용됩니다',
      // Tab 1: Appearance
      '테마 및 모드', '명암 모드', '시스템 설정 따름', '다크 모드', '라이트 모드', '테마 프리셋',
      '클래식 옵시디언 (Classic)', '현재 내장 Classic 테마만 제공되며 확장 테마는 설치 후 표시됩니다', '분위기 및 질감', '색상 팔레트', '다크 오라 스타일',
      '오라 강도', '라이트 종이 질감', '포인트 색조', '주변광 강도', '모서리 스타일', '로고 색상',
      '글꼴 및 타이포', '대화 본문 글꼴', '사용자 지정 본문 글꼴', '코드 글꼴', '사용자 지정 코드 글꼴', '모션 및 성능',
      '홈 화면 레이아웃', '홈 테두리 발광', '홈 물결 효과', '대화창 미세 물결', '모션 수준', '성능 모드',
      '목표 주사율', '고급 화면 옵션', '코드 합자 (Ligatures)', 'OS 모션 감소 무시',
      // Tab 2: Wallpaper
      '배경화면 사용', '다크 슬롯', '라이트 슬롯', '명암 슬롯 동기화', '갤러리 및 미디어', '광학 및 조광',
      '내장 광학 월드', '옵시디언 커스틱', '햇살 블라인드', '리퀴드 마이카', '흑요석 결정',
      '자오선 프리즘', '로컬 이미지 / 동영상', '파일 선택', '로컬 이미지 또는 MP4/WebM 경로 입력…', '경로 적용',
      'Steam 창작마당 배경', 'Steam 라이브러리 감지', '폴더 권한 허용', '배경 스캔', '호환되는 Steam 배경화면이 없습니다', '최근 항목',
      '광학 연출 무드', '자동 큐레이션', '화보', '집중', '몰입', '스테이지 합성',
      '용융', '종이섬', '뷰파인더', '화면 드러냄', '부드러움', '보호 가림', '대화 영역 마스크',
      '화면 배율', '채도', '화면 맞춤', '채우기', '전체 맞춤', '포커스 해제 시 절전', '배경화면 모듈 끄기',
      '끄면 주입된 배경 스타일과 미디어 리소스를 즉시 해제합니다.', '배경화면 끄기', '배경 캐시도 함께 삭제',
      // Tab 3: Workspace
      '텔레메트리 및 할당량', '상태 표시줄 텔레메트리', '할당량 표시 방식', '모델 선택 및 입력', '모델 선택기 모드', '2D 주기율표',
      '기본 목록 (꺼짐)', '3D 키보드 배열', '3D 키보드 확장 설치', '3D 확장 제거', '시스템 설정에서 확장 메뉴가 숨겨져 있습니다', '추론 강도 슬라이더',
      '모델별 추론 강도 기억', '입력창 리스타일', '플레이스홀더 스타일', '부드러운 커서 이동', '사이드바 및 작업대',
      '사이드바 스타일 적용', '컴팩트 사이드바 행간', '내비게이션 접기', '프로젝트 분할 격리', 'Omni 빠른 작업대',
      '링크 열기 방식', '사이드바 Studio 진입', '고급 상호작용', '하단 스크롤 모션', '우클릭 확장 메뉴',
      // Tab 4: Mascot
      '마스코트 편성', '클래식 듀오 (Crab)', '듀오 + 미니 크랩', '4마리 합동 (Quad)', '4마리 + 미니 크랩', '전원 휴식 (꺼짐)', '하단 무대 또는 설정에서 개별 배치를 조정할 수 있습니다',
      '마스코트 모듈 끄기', '끄면 무대 캔버스와 애니메이션 타이머를 즉시 정리합니다.', '마스코트 끄기', '마스코트 캐시도 삭제',
      // Tab 5: AI
      '호스트 네이티브 브리지', '사고 과정 표시', '호스트 스위치를 찾지 못하면 기본 설정에서 변경하세요', '호스트 기본 설정 열기', 'LLM API 프로필',
      '프로필 추가', '등록된 프로필이 없습니다', '프로필 이름', '프로토콜', '기본 URL',
      'API 키', '비워 두면 기존 키를 유지합니다', '기본 모델', '요청 제한 시간 (ms)',
      '로컬/시스템 프록시 사용', '연결 테스트', '연결 확인 중…', '연결 성공', '연결 실패',
      '편집', '삭제', '이 프로필은 다른 기능에서 사용 중입니다', '사용 중인 모듈', '사고 과정 번역',
      '번역 모드', '꺼짐', '로컬 기계 번역', 'LLM AI 다듬기', '번역 시점',
      '표시 레이아웃', '스마트 프롬프트 제안', '프롬프트 제안 사용', '프로필 연결', '프로필 선택',
      '빠른 프로필 추가', '모델 재정의 (선택)', '비워 두면 프로필의 기본 모델을 사용합니다', 'AI 모듈 끄기', '끄면 사고 번역과 프롬프트 제안 및 관련 백그라운드 서비스가 중지됩니다.',
      'AI 모듈 끄기', '번역 및 제안 캐시도 삭제', '저장된 API 키도 함께 삭제',
      // Tab 6: System
      '일반 및 관리', '모듈 및 정보', '언어 및 현지화', '표시 언어', '호스트 UI 현지화', '네트워크 및 프록시',
      '현재 프록시 상태 요약', '저장소 및 보관', '종료 시 대화 자동 보관', '지금 보관', '보관 폴더 열기',
      '설정 스냅샷', '스냅샷 만들기', '이 스냅샷 복원', '변경 비교 미리보기', '저장된 스냅샷이 없습니다',
      '설정 내보내기 / 가져오기', '안전 설정 내보내기', '설정 가져오기', '전체 기본값 초기화',
      '데몬 및 고급 옵션', '설정 폴링 간격 (ms)', '단독 실행 시 자동 재시작', '모듈 현황', '코어',
      '호스트 의존성', '확장 팩 (DLC)', '확장 콘텐츠 표시', 'ZIP에서 확장 가져오기', '오프라인 환경에서는 온라인 목록을 불러올 수 없습니다',
      'Obsidian Prism 정보', '버전', '업데이트 확인', '새 버전 준비됨', '기본 설정 열기',
      '라이선스 및 감사의 글', '주기율표 디자인과 상호작용에 기여한 오픈소스 커뮤니티에 감사드립니다', 'Obsidian Prism 제거', '제거하고 모든 주입 파일을 삭제할까요? 사용자 설정과 배경화면은 보호됩니다.',
    ],
  };

  var PACKS = {};
  var langs = Object.keys(ROWS);
  for (var i = 0; i < langs.length; i++) {
    var lang = langs[i];
    var vals = ROWS[lang];
    var pack = {};
    for (var j = 0; j < KEYS.length; j++) pack[KEYS[j]] = vals[j] || '';
    PACKS[lang] = pack;
  }

  var reg = G ? (G.__agPrismDockI18n = G.__agPrismDockI18n || { packs: {} }) : { packs: {} };
  if (!reg.packs || typeof reg.packs !== 'object') reg.packs = {};
  for (var k = 0; k < langs.length; k++) reg.packs[langs[k]] = PACKS[langs[k]];

  if (typeof window !== 'undefined' && window !== G) {
    window.__agPrismDockI18n = reg;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = reg;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
