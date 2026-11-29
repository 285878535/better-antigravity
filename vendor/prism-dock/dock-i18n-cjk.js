// Obsidian Prism — Prism Dock 9-Locale Dictionary (CJK Pack: zh-CN, zh-TW, ja, ko)
(function (root) {
  'use strict';
  var G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  var P = function (pre, s) { return s.split('|').map(function (k) { return pre + k; }); };

  var KEYS = [].concat(
    'dockTitle|dockTriggerTooltip|tabAppearance|tabWallpaper|tabWorkspace|tabMascot|tabAi|tabSystem|railAddTooltip|actToggleTheme|actPin|actUnpin|actPeek|actClose|searchPlaceholder|searchClear|modifiedPill|modifiedFilterEmpty|searchNoMatch|searchDisabledModule|btnReenableModule|btnResetDefault|confirmCancel|confirmOk|statusOffline|statusSaved'.split('|'),
    'appGrpTheme|appThemeMode|appThemeAuto|appThemeDark|appThemeLight|appThemeId|appThemeClassic|appThemeHiddenNote|appGrpAtmosphere|appPalette|appDarkAuraStyle|appDarkAura|appLightPreset|appAccentTone|appAmbient|appCornerStyle|appLogoInk|appGrpTypo|appChatFont|appChatFontCustom|appCodeFont|appCodeFontCustom|appGrpMotion|appHomeLayout|appHomeGlow|appHomeRipple|appConvRipple|appMotionLevel|appPerfMode|appTargetFps|appAdvTitle|appCodeLigatures|appIgnoreReducedMotion'.split('|'),
    'wpMasterEnable|wpSlotDark|wpSlotLight|wpSlotSync|wpSubGallery|wpSubOptics|wpCuratedWorlds|wpWorldCaustics|wpWorldBlinds|wpWorldMica|wpWorldFacets|wpWorldMeridian|wpLocalImport|wpPickFile|wpPathPlaceholder|wpApplyPath|wpSteamTitle|wpSteamDetect|wpSteamAuth|wpSteamScan|wpSteamEmpty|wpRecentTitle|wpOpticsMood|wpMoodAuto|wpMoodEditorial|wpMoodFocus|wpMoodImmersive|wpOpticsStage|wpStageMelt|wpStageIsland|wpStageAperture|wpOpacity|wpBlur|wpDim|wpConvOverlay|wpScale|wpSaturation|wpFit|wpFitCover|wpFitContain|wpPauseBlur|wpDisableTitle|wpDisableDesc|wpDisableBtn|wpDisableClearCache'.split('|'),
    'wsGrpTelemetry|wsTelModule|wsTelQuota|wsGrpModelInput|wsPickerMode|wsPicker2d|wsPickerOff|wsPicker3d|wsDlcInstall|wsDlcUninstall|wsDlcDisabledHint|wsEffortModule|wsEffortMemory|wsComposerRestyle|wsPlaceholderStyle|wsSmoothCaret|wsGrpSidebar|wsSidebarRestyle|wsSidebarCompact|wsSidebarNavFold|wsProjectPartitions|wsOmniModule|wsLinkTarget|wsSidebarStudio|wsAdvTitle|wsScrollMotion|wsContextMenu'.split('|'),
    'masGrpRoster|masCrab|masMinis|masQuad|masQuadMinis|masOff|masCustomHint|masDisableTitle|masDisableDesc|masDisableBtn|masDisableClearCache'.split('|'),
    'aiHostBridgeTitle|aiShowThinking|aiBridgeFallback|aiOpenNativeSettings|aiProfilesTitle|aiProfileAdd|aiProfileEmpty|aiProfileName|aiProfileProtocol|aiProfileBaseUrl|aiProfileApiKey|aiProfileApiKeyKeep|aiProfileDefaultModel|aiProfileTimeout|aiProfileUseProxy|aiProfileTest|aiProfileTesting|aiProfileTestOk|aiProfileTestFail|aiProfileEdit|aiProfileDelete|aiProfileInUseWarn|aiProfileUsedBy|aiThoughtTitle|aiThoughtMode|aiThoughtOff|aiThoughtMachine|aiThoughtLlm|aiThoughtTrigger|aiThoughtView|aiSuggesterTitle|aiSuggesterEnable|aiBindProfile|aiSelectProfile|aiQuickAddProfile|aiModelOverride|aiModelOverrideHint|aiDisableTitle|aiDisableDesc|aiDisableBtn|aiDisableClearCache|aiDisableClearKeys'.split('|'),
    'sysSubManage|sysSubAbout|sysGrpLang|sysLanguage|sysHostLoc|sysGrpProxy|sysProxySummary|sysGrpStorage|sysAutoArchive|sysArchiveNow|sysOpenArchiveDir|sysSnapshotsTitle|sysSnapshotCreate|sysSnapshotRestore|sysSnapshotDiffTitle|sysSnapshotEmpty|sysConfigIoTitle|sysExportConfig|sysImportConfig|sysResetAll|sysAdvTitle|sysPollInterval|sysAutoRelaunch|sysModulesTitle|sysModuleCoreBadge|sysModuleDepsLabel|sysDlcTitle|sysShowDlc|sysDlcImportZip|sysDlcOfflineEmpty|sysAboutTitle|sysVersionLabel|sysCheckUpdate|sysUpdateReady|sysOpenNativeSettings|sysAckTitle|sysAckPeriodic|sysUninstallBtn|sysUninstallConfirm'.split('|'),
    P('dock.ai.', 'bilingual|bindingFailed|bridgeFallbackToast|bridgeReadyHint|deleteConfirm|deleteFailed|deleteProfileTitle|disableFailed|disabledToast|editProfile|errNameRequired|errUrlRequired|expand|featuresTitle|footerHint|immersive|modelPh|noKey|openSettingsUnavailable|pauseAndDelete|preload|probing|profileDeleted|profileNamePh|profileSaved|profileSavedBound|profilesUnavailable|promptEnhancer|saveFailed|zeroProfileHint'),
    P('dock.sys.', 'aboutUnavailable|applyUpdate|archiveDone|archiveFail|autoUpdate|checkingUpdate|diffFailed|diffNoChanges|dlcAvailable|dlcHiddenQuiet|dlcImportFail|dlcImported|dlcInstallFail|dlcInstalled|dlcInstalledToast|dlcNoneQuiet|dlcRemoveFail|dlcRemoved|dlcZipEmpty|dlcZipPh|exportFail|exportedToast|importApply|importEmpty|importFail|importHint|importedToast|langUpdated|loadingModules|moduleToggleFail|noModules|openDirFail|proxyCustom|proxyDirect|proxyFollowSystem|proxyLocalHint|proxySaved|resetConfirm|resetDone|resetFail|resetWarn|restoreConfirm|restoreFail|restoredToast|showDlcHint|snapCreated|snapFail|uninstallDone|uninstallFail|upToDate|updateApplied|updateApplyFail|updateAvailable|updateChannel|updateCheckFail|updateIdle'),
    P('wallpaper.', 'opticsDirectorTitle|opticsPlaybackTitle|opticsSlidersTitle'),
    'masDisableOk|aiEnablePrompt|aiDisabledHint|sysFirstRunHint'.split('|'),
    P('ao.', 'host|obs|warm|prism|neon|subtle|bal|vivid|crys|alab|follow|cobalt|iris|amber|mono|sharp|soft|accent|fg|def|sysSans|custom|studio|classic|off|med|full|std|ultra|perf|qual|native')
  );

  var ROWS = {
    'zh-CN': [
      '棱镜控制坞|打开 / 收起 Prism 控制坞|外观|壁纸|工作区|桌宠|AI|系统|启用更多可选模块|切换深浅色主题|固定控制坞|取消固定|按住透视原图|关闭控制坞|搜索全部设置项…|清空搜索|已改 {n}|当前无已修改设置|未找到匹配设置项|匹配项位于已停用模块|重新启用模块|恢复默认|取消|确认|守护进程离线|已保存并生效',
      '主题与模式|明暗模式|跟随系统|深色模式|浅色模式|主题套件|经典黑曜 (Classic)|当前仅内置 Classic，扩展主题安装后显示|氛围与材质|主色调色板|暗色光晕风格|光晕强度|浅色纸面质感|强调色倾向|环境微光强度|圆角风格|标志着色|字体与排版|对话正文字体|自定义正文字体|代码块字体|自定义代码字体|动效与性能|首页布局|首页边缘流光|首页水波纹|对话区波纹|动效等级|性能档位|目标帧率|高级外观|代码连字|忽略减弱动画',
      '启用壁纸|暗色槽|浅色槽|深浅共用壁纸|画廊与素材|光学与调光|内置光学世界|黑曜焦散|晴昼百叶|液态云母|黑曜晶面|子午光晷|本地图片 / 视频|选择媒体|图片或 MP4/WebM 路径…|应用路径|Steam 创意工坊|检测 Steam|授权目录|扫描壁纸|未发现兼容 Steam 壁纸|最近使用|导演光学气质|自动策展|画报杂志|静谧专注|全景沉浸|舞台融图|融溶|纸岛|取景|画面显露|背景柔化|护眼遮蔽|对话区蒙版|缩放|饱和度|填充方式|裁切填满|完整居中|失焦省电|停用壁纸模块|立即释放壁纸样式与媒体资源。|停用壁纸|清理壁纸缓存',
      '遥测与配额|状态栏遥测|配额展示|模型与输入|选择器形态|2D 周期表|原生列表 (关)|3D 键盘阵列|安装 3D 扩展|卸载 3D 扩展|扩展入口已在系统设置隐藏|推理深度滑块|记住推理深度|输入框重塑|占位词风格|顺滑光标|侧栏与工作台|侧栏重塑|紧凑行高|折叠导航|项目分栏|Omni 工作台|链接打开方式|侧栏 Studio|高级交互|回底节奏|右键增强',
      '桌宠阵容|双宠经典 (Crab)|双宠 + 迷你蟹|四宠同台 (Quad)|四宠 + 迷你蟹|全部休息 (关)|在底部舞台微调站位|停用桌宠模块|立即卸载舞台画布与计时器。|停用桌宠|清理桌宠缓存',
      '宿主原生桥接|显示思考过程|未定位开关时请打开原生设置|打开原生设置|LLM 接口配置档|新建配置档|暂无配置档，点击上方新建|配置名称|接口协议|Base URL|API 密钥|留空保留现有密钥|默认模型|超时 (ms)|走系统代理|测试连通性|测试中…|连接成功|连接失败|编辑|删除|配置档正在被引用|当前引用方|思考过程翻译|翻译模式|关闭|本地机翻|LLM 润色|触发时机|译文排版|提示词建议|启用建议|绑定配置档|选择配置档|快速新建|模型覆盖 (可选)|留空用配置默认模型|停用 AI 模块|停用思考翻译、建议及相关后台服务。|停用 AI|清理翻译与建议缓存|清除已存 API 密钥',
      '常规与管理|模块与关于|语言与本地化|界面语言|宿主汉化|网络与代理|代理状态|存储与归档|退出自动归档|立即归档|打开归档目录|配置快照|创建快照|还原快照|差异预览|暂无快照|导入与导出|导出安全配置|导入配置|全部恢复默认|守护与高级|轮询间隔 (ms)|裸启自动带参重启|模块总览|核心|宿主依赖|扩展包 (DLC)|显示扩展入口|从 ZIP 导入|离线无在线列表|关于 Obsidian Prism|当前版本|检查更新|新版本就绪|打开原生设置|协议与致谢|周期表设计致谢开源社区贡献者|卸载 Obsidian Prism|确认卸载并清理注入文件？配置与壁纸保留。',
      '双语对照|更新绑定失败|未定位开关，已开原生设置|与宿主设置双向同步|确定删除此配置档？不可撤销。|删除失败|删除 LLM 配置档|停用 AI 失败|AI 已停用并隐藏|编辑 LLM 配置档|请填配置名称|请填 Base URL|展开时|思考翻译与建议|不用 AI？可随时停用并隐藏此页。|沉浸替换|例：gpt-4o-mini|未设密钥|未找到原生设置入口|暂停并删除|预加载|正在探测宿主设置…|已删除配置档|例：DeepSeek / Gemini Flash|已保存配置档|已保存并绑定|LLM 配置模块不可用|提示词增强|保存配置失败|请先创建配置档',
      '关于页暂不可用|立即更新|归档完成|归档失败|自动更新|检查中…|差异计算失败|与当前配置无差异|可安装|远程目录已隐藏，支持离线导入|离线导入失败|扩展包已导入|安装失败|已安装|扩展包已安装|暂无远程扩展包|卸载失败|扩展包已卸载|请先输入 ZIP 路径|.prism-dlc.zip 路径|导出失败|已导出安全配置 (0 密钥)|导入|请先粘贴 JSON|配置 JSON 无效|粘贴导出配置 JSON（忽略密钥）|配置已导入|语言已保存|加载模块开销…|操作失败|无模块元数据|无法打开目录|自定义代理|直连|跟随系统|已记录代理（默认跟随系统）|代理已更新|恢复默认|已恢复默认|恢复默认失败|确认全部恢复默认？先自动创建快照。|还原快照|还原失败|已还原快照|按需加载可选主题与功能包；关闭后纯本地零远端请求。|快照已创建|创建快照失败|已安排卸载|卸载失败|已是最新|更新已应用|更新失败|发现新版本|更新通道|检查更新不可用|检查插件更新',
      '导演与舞台|构图与播放|光学精调|已停用桌宠并隐藏|重新启用 AI 恢复翻译与建议|AI 已停用，可在系统设置开启|点击棱镜图标或 Alt+Shift+P 打开控制坞',
      '宿主|黑曜|暖炭|棱镜|霓虹|轻柔|均衡|鲜明|晶莹|暖玉|跟随|钴蓝|鸢尾|琥珀|素灰|利落|圆润|强调色|前景色|默认|系统无衬线|自定义|工作室|经典|关闭|适中|完整|标准|极致|性能|画质|原生',
    ].join('|').split('|'),
    'zh-TW': [
      '稜鏡控制塢|開啟 / 收合 Prism 控制塢|外觀|桌布|工作區|桌寵|AI|系統|啟用可選模組|切換深淺主題|釘選控制塢|取消釘選|按住透視原圖|關閉控制塢|搜尋全部設定…|清除搜尋|已改 {n}|目前無已修改設定|找不到符合項目|符合項位於停用模組|重新啟用模組|恢復預設|取消|確認|守護行程離線|已儲存並生效',
      '主題與模式|明暗模式|跟隨系統|深色模式|淺色模式|主題套件|經典黑曜 (Classic)|僅內建 Classic，擴充主題安裝後顯示|氛圍與材質|主調色盤|暗色光暈風格|光暈強度|淺色紙面質感|強調色傾向|環境微光強度|圓角風格|標誌著色|字體與排版|對話內文字體|自訂內文字體|程式碼字體|自訂程式碼字體|動效與效能|首頁版面|首頁邊緣流光|首頁水波紋|對話區波紋|動效等級|效能檔位|目標幀率|進階外觀|程式碼連字|忽略減少動態',
      '啟用桌布|暗色槽|淺色槽|深淺共用桌布|畫廊與素材|光學與調光|內建光學世界|黑曜焦散|晴晝百葉|液態雲母|黑曜晶面|子午光晷|本機圖片 / 影片|選擇媒體|圖片或 MP4/WebM 路徑…|套用路徑|Steam 工作坊|偵測 Steam|授權目錄|掃描桌布|未發現相容 Steam 桌布|最近使用|導演光學氣質|自動策展|畫報雜誌|靜謐專注|全景沉浸|舞台融圖|融溶|紙島|取景|畫面顯露|背景柔化|護眼遮蔽|對話區蒙版|縮放|飽和度|填充方式|裁切填滿|完整置中|失焦省電|停用桌布模組|立即釋放桌布樣式與媒體資源。|停用桌布|清理桌布快取',
      '遙測與配額|狀態列遙測|配額顯示|模型與輸入|選擇器形態|2D 週期表|原生清單 (關)|3D 鍵盤陣列|安裝 3D 擴充|移除 3D 擴充|擴充入口已在系統設定隱藏|推理深度滑桿|記住推理深度|輸入框重塑|佔位風格|順滑游標|側欄與工作台|側欄重塑|緊湊行高|摺疊導覽|專案分欄|Omni 工作台|連結開啟方式|側欄 Studio|進階互動|捲動回底|右鍵增強',
      '桌寵陣容|雙寵經典 (Crab)|雙寵 + 迷你蟹|四寵同台 (Quad)|四寵 + 迷你蟹|全員休息 (關)|在底部舞台微調站位|停用桌寵模組|立即卸載舞台畫布與計時器。|停用桌寵|清理桌寵快取',
      '宿主原生橋接|顯示思考過程|未定位開關時請開啟原生設定|開啟原生設定|LLM 介面設定檔|新增設定檔|尚無設定檔，點擊上方新增|設定名稱|介面協定|Base URL|API 金鑰|留空保留現有金鑰|預設模型|逾時 (ms)|經系統代理|測試連通性|測試中…|連線成功|連線失敗|編輯|刪除|設定檔正被使用|目前引用方|思考過程翻譯|翻譯模式|關閉|本機機翻|LLM 潤飾|觸發時機|譯文排版|提示詞建議|啟用建議|綁定設定檔|選擇設定檔|快速新增|模型覆寫 (可選)|留空用設定預設模型|停用 AI 模組|停用思考翻譯、建議及相關背景服務。|停用 AI|清理翻譯與建議快取|清除已存 API 金鑰',
      '常規與管理|模組與關於|語言與在地化|介面語言|宿主在地化|網路與代理|代理狀態|儲存與封存|結束自動封存|立即封存|開啟封存目錄|設定快照|建立快照|還原快照|差異預覽|尚無快照|匯入與匯出|匯出安全設定|匯入設定|全部恢復預設|守護與進階|輪詢間隔 (ms)|裸啟自動帶參重啟|模組總覽|核心|宿主相依|擴充包 (DLC)|顯示擴充入口|從 ZIP 匯入|離線無線上清單|關於 Obsidian Prism|目前版本|檢查更新|新版本就緒|開啟原生設定|授權與致謝|週期表設計致謝開源社群貢獻者|解除安裝 Obsidian Prism|確認解除安裝並清理注入檔？設定與桌布保留。',
      '雙語對照|更新綁定失敗|未定位開關，已開原生設定|與宿主設定雙向同步|確定刪除此設定檔？不可復原。|刪除失敗|刪除 LLM 設定檔|停用 AI 失敗|AI 已停用並隱藏|編輯 LLM 設定檔|請填設定名稱|請填 Base URL|展開時|思考翻譯與建議|不用 AI？可隨時停用並隱藏此分頁。|沉浸替換|例：gpt-4o-mini|未設金鑰|找不到原生設定入口|暫停並刪除|預先載入|正在偵測宿主設定…|已刪除設定檔|例：DeepSeek / Gemini Flash|已儲存設定檔|已儲存並綁定|LLM 設定模組不可用|提示詞增強|儲存設定失敗|請先建立設定檔',
      '關於頁暫不可用|立即更新|封存完成|封存失敗|自動更新|檢查中…|差異計算失敗|與目前設定無差異|可安裝|遠端目錄已隱藏，支援離線匯入|離線匯入失敗|擴充包已匯入|安裝失敗|已安裝|擴充包已安裝|尚無遠端擴充包|移除失敗|擴充包已移除|請先輸入 ZIP 路徑|.prism-dlc.zip 路徑|匯出失敗|已匯出安全設定 (0 金鑰)|匯入|請先貼上 JSON|設定 JSON 無效|貼上匯出設定 JSON（忽略金鑰）|設定已匯入|語言已儲存|載入模組開銷…|操作失敗|無模組中繼資料|無法開啟目錄|自訂代理|直連|跟隨系統|已記錄代理（預設跟隨系統）|代理已更新|恢復預設|已恢復預設|恢復預設失敗|確認全部恢復預設？先自動建立快照。|還原快照|還原失敗|已還原快照|按需載入可選主題與功能包；關閉後純本機零遠端請求。|快照已建立|建立快照失敗|已排程解除安裝|解除安裝失敗|已是最新|更新已套用|更新失敗|發現新版本|更新頻道|檢查更新不可用|檢查外掛更新',
      '導演與舞台|構圖與播放|光學精調|已停用桌寵並隱藏|重新啟用 AI 恢復翻譯與建議|AI 已停用，可在系統設定開啟|點擊稜鏡圖示或 Alt+Shift+P 開啟控制塢',
      '宿主|黑曜|暖炭|稜鏡|霓虹|輕柔|均衡|鮮明|晶瑩|暖玉|跟隨|鈷藍|鳶尾|琥珀|素灰|俐落|圓潤|強調色|前景色|預設|系統無襯線|自訂|工作室|經典|關閉|適中|完整|標準|極致|效能|畫質|原生',
    ].join('|').split('|'),
    ja: [
      'Prism ドック|Prism ドックを開閉|外観|壁紙|ワークスペース|マスコット|AI|システム|モジュールを追加|明暗切替|固定|固定解除|長押しプレビュー|閉じる|設定を検索…|クリア|変更 {n}|変更項目なし|一致なし|無効モジュール内に一致|再有効化|既定に戻す|キャンセル|確認|デーモン未接続|保存して反映',
      'テーマとモード|外観モード|システム連動|ダーク|ライト|テーマパック|Classic 黒曜|追加テーマは導入後に表示|質感と雰囲気|パレット|オーラ様式|オーラ強度|ライト紙面|アクセント色|環境光|角丸|ロゴ配色|文字|本文フォント|カスタム本文|コードフォント|カスタムコード|動作と性能|ホーム配置|外周グロウ|ホーム波紋|チャット波紋|動作強度|性能モード|目標 FPS|詳細外観|リガチャ|視覚軽減を無視',
      '壁紙を有効化|ダーク槽|ライト槽|明暗で共有|ギャラリー|光学調整|光学ワールド|黒曜コースティクス|晴昼ブラインド|リキッドマイカ|黒曜ファセット|子午プリズム|ローカル素材|ファイル選択|画像・MP4/WebM パス…|適用|Steam ワークショップ|Steam 検出|フォルダ許可|スキャン|対応 Steam 壁紙なし|最近使用|演出ムード|自動|画報|集中|没入|ステージ合成|融溶|紙島|額縁窓|露出|柔化|遮蔽|チャットマスク|倍率|彩度|フィット|画面に合わせる|全体表示|非アクティブ省電力|壁紙を無効化|壁紙スタイルと素材を解放します。|壁紙を無効化|キャッシュも削除',
      '計測とクォータ|ステータス計測|クォータ表示|モデルと入力|ピッカー形式|2D 周期表|ネイティブ (切)|3D キーボード|3D 拡張を導入|3D 拡張を削除|拡張入口はシステム設定で非表示|推論スライダー|モデル毎記憶|入力欄刷新|プレースホルダー|滑らかカーソル|サイドバー|サイドバー刷新|コンパクト行|ナビ折畳|プロジェクト分割|Omni 作業台|リンク先|Studio 入口|詳細操作|最下部スクロール|右クリック拡張',
      'マスコット編成|定番ペア|ペア+ミニ蟹|4体共演|4体+ミニ蟹|お休み (切)|下部ステージで個別配置可|マスコット無効化|描画とタイマーを停止します。|マスコット無効化|キャッシュも削除',
      'ホスト連携|思考を表示|スイッチ不在時はネイティブ設定へ|ネイティブ設定|LLM プロファイル|追加|プロファイル未登録|名前|プロトコル|Base URL|API キー|空欄で既存キー保持|既定モデル|タイムアウト|プロキシ経由|接続テスト|テスト中…|接続成功|接続失敗|編集|削除|機能で使用中|使用中|思考翻訳|翻訳モード|オフ|ローカル翻訳|LLM 翻訳|タイミング|レイアウト|プロンプト提案|提案を有効|プロファイル|選択|クイック追加|モデル上書き|空欄で既定モデル使用|AI を無効化|翻訳・提案と関連サービスを停止します。|AI を無効化|キャッシュも削除|API キーも削除',
      '管理と一般|モジュールと情報|言語|表示言語|ホスト翻訳|ネットワーク|プロキシ状態|保存とアーカイブ|終了時アーカイブ|今すぐ保存|フォルダを開く|スナップショット|作成|復元|差分プレビュー|スナップショットなし|入出力|安全出力|インポート|すべて初期化|詳細設定|ポーリング (ms)|直接起動時再起動|モジュール一覧|コア|ホスト依存|拡張 (DLC)|拡張を表示|ZIP 導入|オフライン一覧不可|Prism について|バージョン|更新確認|更新あり|ネイティブ設定|謝辞とライセンス|周期表デザインの OSS 貢献者に感謝|アンインストール|注入ファイルを削除しますか？設定と壁紙は保護。',
      '二言語|バインド更新失敗|切替不可のため設定画面を開きます|ホスト設定と双方向同期中|このプロファイルを削除しますか？復元不可。|削除失敗|プロファイル削除|AI 無効化失敗|AI を無効化し非表示にしました|プロファイル編集|名前を入力|Base URL を入力|展開時|思考翻訳と提案|不要時はタブを非表示にできます。|没入|例: gpt-4o-mini|キー未設定|ネイティブ設定ボタン未検出|一時停止して削除|先読み|ホスト設定を確認中…|削除しました|例: DeepSeek / Gemini Flash|保存しました|保存して適用しました|プロファイル機能不可|プロンプト強化|保存失敗|先にプロファイル作成',
      '情報画面は利用不可|今すぐ更新|アーカイブ完了|アーカイブ失敗|自動更新|確認中…|差分計算失敗|現在設定と差分なし|導入可能|リモート DLC 非表示（ZIP 導入可）|ZIP 導入失敗|DLC を導入しました|導入失敗|導入済|DLC 導入完了|追加リモート DLC なし|削除失敗|DLC 削除完了|ZIP パスを入力|.prism-dlc.zip パス|出力失敗|安全設定を出力 (キー除外)|インポート|JSON を貼付|設定 JSON 無効|設定 JSON を貼付（キー除外）|設定をインポート|言語を保存|負荷を読込中…|操作失敗|モジュール情報なし|フォルダを開けません|カスタム|直接接続|システム|プロキシ記録 (既定システム)|プロキシ更新|初期化|既定値に戻しました|初期化失敗|すべて初期化しますか？先にスナップショット作成。|復元|復元失敗|スナップショットから復元|追加パックをオンデマンド読込。切時は完全ローカル動作。|作成しました|作成失敗|削除を予定しました|削除失敗|最新です|更新を適用|更新失敗|新バージョンあり|更新チャンネル|更新確認不可|更新を確認',
      '演出とステージ|構図と再生|光学微調整|マスコットを無効化し非表示|AI 再有効化で翻訳と提案が復帰|AI 無効中。システム設定で有効化可|右上プリズムか Alt+Shift+P で開閉',
      'ホスト|黒曜|ウォーム|プリズム|ネオン|控えめ|バランス|鮮明|クリスタル|アラバスター|連動|コバルト|アイリス|アンバー|モノ|シャープ|ソフト|アクセント|前景色|既定|システム|カスタム|Studio|クラシック|オフ|中|フル|標準|ウルトラ|性能|高品質|ネイティブ',
    ].join('|').split('|'),
    ko: [
      '프리즘 도크|Prism 도크 열기/닫기|화면 테마|배경화면|작업 공간|마스코트|AI|시스템|선택 모듈 추가|명암 전환|도크 고정|고정 해제|길게 눌러 원본 보기|닫기|전체 설정 검색…|지우기|변경 {n}|변경 항목 없음|일치 항목 없음|꺼진 모듈에 일치 항목|모듈 다시 켜기|기본값 복원|취소|확인|데몬 오프라인|저장 후 즉시 적용',
      '테마 및 모드|명암 모드|시스템 따름|다크|라이트|테마 팩|클래식 옵시디언|추가 테마는 설치 후 표시|분위기 및 질감|팔레트|다크 오라|오라 강도|라이트 질감|포인트 색|주변광|모서리|로고 색|글꼴|대화 글꼴|맞춤 대화 글꼴|코드 글꼴|맞춤 코드 글꼴|모션 및 성능|홈 레이아웃|테두리 발광|홈 물결|대화 물결|모션 수준|성능 모드|목표 FPS|고급 화면|코드 합자|모션 감소 무시',
      '배경화면 사용|다크 슬롯|라이트 슬롯|슬롯 동기화|갤러리|광학 조정|내장 광학 월드|옵시디언 커스틱|햇살 블라인드|리퀴드 마이카|흑요석 결정|자오선 프리즘|로컬 미디어|파일 선택|이미지·MP4/WebM 경로…|적용|Steam 창작마당|Steam 감지|폴더 허용|스캔|호환 Steam 배경 없음|최근 항목|연출 무드|자동|화보|집중|몰입|스테이지|용융|종이섬|뷰파인더|드러냄|부드러움|가림막|대화 마스크|배율|채도|맞춤|채우기|전체 맞춤|비활성 절전|배경화면 끄기|배경 스타일과 미디어를 해제합니다.|배경 끄기|캐시도 삭제',
      '텔레메트리|상태바 계측|할당량 표시|모델 및 입력|선택기 모드|2D 주기율표|기본 목록 (끔)|3D 키보드|3D 확장 설치|3D 확장 제거|확장 메뉴가 시스템 설정에서 숨겨짐|추론 슬라이더|모델별 기억|입력창 개편|플레이스홀더|부드러운 커서|사이드바|사이드바 개편|컴팩트 행|탐색 접기|프로젝트 분할|Omni 작업대|링크 열기|Studio 진입|고급 옵션|하단 스크롤|우클릭 메뉴',
      '마스코트 편성|듀오 (Crab)|듀오+미니|4종 (Quad)|4종+미니|휴식 (끔)|하단 무대에서 개별 조정|마스코트 끄기|무대 캔버스와 타이머를 중지합니다.|마스코트 끄기|캐시도 삭제',
      '호스트 브리지|사고 표시|스위치 없으면 기본 설정 열기|기본 설정 열기|LLM 프로필|추가|등록된 프로필 없음|이름|프로토콜|Base URL|API 키|비우면 기존 키 유지|기본 모델|제한 시간 (ms)|시스템 프록시|연결 테스트|확인 중…|연결 성공|연결 실패|편집|삭제|다른 기능에서 사용 중|사용 모듈|사고 번역|번역 모드|꺼짐|로컬 번역|LLM 번역|시점|레이아웃|프롬프트 제안|제안 사용|프로필 연결|프로필 선택|빠른 추가|모델 재정의|비우면 기본 모델 사용|AI 모듈 끄기|번역, 제안 및 백그라운드 서비스를 중지합니다.|AI 끄기|캐시도 삭제|API 키도 삭제',
      '일반 및 관리|모듈 및 정보|언어|표시 언어|호스트 현지화|네트워크|프록시 요약|저장 및 보관|종료 시 보관|지금 보관|보관 폴더|스냅샷|만들기|복원|차이 보기|스냅샷 없음|내보내기/가져오기|안전 내보내기|가져오기|전체 초기화|고급 옵션|폴링 간격 (ms)|단독 실행 재시작|모듈 현황|코어|호스트 의존성|확장팩 (DLC)|확장 표시|ZIP 가져오기|오프라인 목록 불가|Obsidian Prism 정보|버전|업데이트 확인|업데이트 준비|기본 설정|라이선스 및 감사|주기율표 디자인 오픈소스 기여자께 감사|Prism 제거|주입 파일을 삭제할까요? 설정과 배경은 보호됩니다.',
      '이중 언어|연결 업데이트 실패|스위치 없음, 기본 설정 열기|호스트 설정과 양방향 동기화|이 프로필을 삭제할까요? 되돌릴 수 없음.|삭제 실패|LLM 프로필 삭제|AI 끄기 실패|AI 비활성화 및 탭 숨김|LLM 프로필 편집|이름 입력 필요|Base URL 입력 필요|펼칠 때|사고 번역 및 제안|AI 미사용 시 탭을 숨길 수 있습니다.|몰입형|예: gpt-4o-mini|키 없음|기본 설정 버튼 없음|일시중지 및 삭제|미리 불러오기|호스트 설정 확인 중…|프로필 삭제됨|예: DeepSeek / Gemini Flash|프로필 저장됨|저장 및 연결됨|LLM 프로필 모듈 불가|프롬프트 향상|저장 실패|먼저 프로필을 만드세요',
      '정보 탭 사용 불가|업데이트 적용|보관 완료|보관 실패|자동 업데이트|확인 중…|차이 계산 실패|현재 설정과 차이 없음|설치 가능|원격 DLC 숨김 (오프라인 가져오기 가능)|가져오기 실패|DLC 가져옴|설치 실패|설치됨|DLC 설치 완료|추가 원격 DLC 없음|제거 실패|DLC 제거 완료|ZIP 경로 입력 필요|.prism-dlc.zip 경로|내보내기 실패|안전 설정 내보냄 (키 제외)|가져오기|JSON을 먼저 붙여넣으세요|잘못된 JSON|내보낸 설정 JSON 붙여넣기 (키 제외)|설정 가져옴|언어 저장됨|모듈 부하 확인 중…|작업 실패|모듈 정보 없음|폴더 열기 실패|맞춤 프록시|직접 연결|시스템 따름|프록시 기록됨 (기본 시스템)|프록시 업데이트됨|초기화|기본값으로 초기화됨|초기화 실패|모두 초기화할까요? 안전 스냅샷을 먼저 생성합니다.|복원|복원 실패|스냅샷에서 복원됨|선택 테마/기능 팩을 필요 시 불러옵니다. 끄면 로컬 전용으로 동작합니다.|스냅샷 생성됨|생성 실패|제거 예약됨|제거 실패|최신 버전|업데이트 적용됨|업데이트 실패|업데이트 있음|업데이트 채널|업데이트 확인 불가|업데이트 확인',
      '연출 및 스테이지|화면 및 재생|광학 세부 조정|마스코트 비활성화 및 탭 숨김|AI를 다시 켜면 번역과 제안이 복원됩니다|AI 꺼짐. 시스템 설정에서 다시 켤 수 있음|오른쪽 위 프리즘이나 Alt+Shift+P로 도크 열기',
      '호스트|옵시디언|웜톤|프리즘|네온|은은함|균형|선명함|크리스탈|앨러배스터|따름|코발트|아이리스|앰버|모노|각짐|부드러움|강조색|전경색|기본값|시스템 산스|맞춤|스튜디오|클래식|끔|보통|전체|표준|울트라|성능|고품질|네이티브',
    ].join('|').split('|'),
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
