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
    P('ao.', 'host|obs|warm|prism|neon|subtle|bal|vivid|crys|alab|follow|cobalt|iris|amber|mono|sharp|soft|accent|fg|def|sysSans|custom|studio|classic|off|med|full|std|ultra|perf|qual|native'),
    'wpEditingDark|wpEditingLight|wpTypeScene|wpTypeVideo|wpTypeImage|wpAdaptiveTint|wpResetMediaPreset|wpPeekBtn|wpManualPathToggle|wpScanning|wpDetecting|wpAuthorizing|wpFavAdd|wpFavRemove|wpEmptyFav|wpEmptyRecent|masTavernTitle|masTavernEnable|masTavernDesc|masTavernOpen|masTavernOpening|masTavernClose|masTavernLineup'.split('|'),
    P('wpScene', 'NeedDlc|DlcTitle|DlcDesc|DlcInstall|DlcWinOnly|ModeLoop|ModeWgc|WgcHint|NoProps|RenderBtn|Rendering|RenderDone|RenderFail|DlcHighLoad|DlcPurge|EnvCheck|DlcActive|Applied|CachedBadge|PendingBadge|LiveRunning|LiveStarted|ModeNowLive|ModeNowBaked|SwitchToBaked|SwitchToLive')
  );

  var ROWS = {
    'zh-CN': [
      '棱镜控制坞|打开 / 收起 Prism 控制坞|外观|壁纸|工作区|桌宠|AI|系统|启用更多可选模块|切换深浅色主题|固定控制坞|取消固定|按住透视原图|关闭控制坞|搜索全部设置项…|清空搜索|已改 {n}|当前无已修改设置|未找到匹配设置项|匹配项位于已停用模块|重新启用模块|恢复默认|取消|确认|服务暂未连接|已保存并生效',
      '主题与模式|明暗模式|跟随系统|深色模式|浅色模式|主题套件|经典黑曜|部分配色由当前主题接管|配色与外观|主色调色板|暗色微光风格|暗色微光强度|浅色质感|强调色倾向|背景微光|圆角风格|图标颜色|字体与排版|对话正文字体|自定义正文字体|代码块字体|自定义代码字体|动效与性能|首页布局|首页边缘流光|首页水波纹|对话区波纹|动效等级|性能档位|目标帧率|高级外观|代码连字|忽略减弱动画',
      '启用壁纸|暗色槽|浅色槽|深浅共用壁纸|画廊与素材|画面调节|内置壁纸|深海微光|晴日百叶|柔雾云母|黑曜棱面|暮色余晖|本地图片 / 视频|选择媒体|图片或 MP4/WebM 路径…|应用路径|Steam 创意工坊|检测 Steam|授权目录|扫描壁纸|未发现兼容 Steam 壁纸|最近使用|显示风格|自动|柔和|专注|沉浸|画面模式|融合|浮岛|取景|透明度|模糊|背景压暗|对话区遮罩|缩放|饱和度|填充方式|裁切填满|完整居中|失焦省电|停用壁纸模块|释放壁纸样式与媒体资源|停用壁纸|清理壁纸缓存',
      '底栏与用量|底栏状态信息|配额展示|模型与输入|选择器形态|2D 周期表|原生列表 (关)|3D 键盘阵列|安装 3D 扩展|卸载 3D 扩展|扩展入口已在系统设置隐藏|推理深度滑块|记住推理深度|输入框重塑|占位词风格|顺滑光标|侧栏与工作台|侧栏重塑|紧凑行高|折叠导航|项目分栏|文件预览与右键|链接打开方式|对话模式切换|高级交互|回底节奏|右键增强',
      '桌宠阵容|经典双宠|双宠 + 迷你蟹|四宠全员|四宠 + 迷你蟹|全部休息 (关)|在底部舞台微调站位|停用桌宠模块|卸载舞台画布与计时器|停用桌宠|清理桌宠缓存',
      '同步 Antigravity 设置|显示思考过程|在 Antigravity 设置中调整|打开 Antigravity 设置|AI 服务账号|新建账号|暂无账号，点击上方新建|账号名称|接口协议|接口地址|API 密钥|留空保留现有密钥|默认模型|超时 (ms)|走系统代理|测试连接|测试中…|连接成功|连接失败|编辑|删除|账号正在使用中|当前使用方|思考过程翻译|翻译模式|关闭|本地机翻|AI 润色|触发时机|译文排版|提示词建议|启用建议|绑定账号|选择账号|快速新建|自定义模型 (可选)|留空用账号默认模型|停用 AI 模块|停用翻译、建议及相关后台服务|停用 AI|清理翻译与建议缓存|清除已存 API 密钥',
      '常规与管理|模块与关于|语言与本地化|界面语言|界面语言同步|网络与代理|代理状态|存储与归档|退出自动归档|立即归档|打开归档目录|配置快照|创建快照|还原快照|差异预览|暂无快照|导入与导出|导出安全配置|导入配置|全部恢复默认|高级设置|刷新频率|启动时自动修复连接|模块总览|核心|依赖|扩展包|显示扩展目录|从 ZIP 导入|离线无在线列表|关于 Obsidian Prism|当前版本|检查更新|新版本就绪|打开 Antigravity 设置|协议与致谢|周期表设计致谢开源社区贡献者|卸载 Obsidian Prism|确认卸载并清理文件？配置与壁纸保留。',
      '双语对照|更新绑定失败|已打开 Antigravity 设置|与 Antigravity 设置同步|确定删除此账号？不可撤销。|删除失败|删除 AI 账号|停用 AI 失败|AI 已停用并隐藏|编辑 AI 账号|请填账号名称|请填接口地址|展开时|思考翻译与建议|不用 AI 可随时停用并隐藏此页|沉浸替换|例：gpt-4o-mini|未设密钥|未找到设置入口|暂停并删除|预加载|正在检测设置…|已删除账号|例：DeepSeek / Gemini|已保存账号|已保存并绑定|AI 账号模块不可用|提示词增强|保存失败|请先添加账号',
      '关于页暂不可用|立即更新|归档完成|归档失败|自动更新|检查中…|差异计算失败|与当前配置无差异|可安装|在线列表已隐藏，仍可 ZIP 导入|导入失败|扩展包已导入|安装失败|已安装|扩展包已安装|暂无更多扩展包|卸载失败|扩展包已卸载|请先输入 ZIP 路径|ZIP 扩展包路径|导出失败|已导出安全配置 (不含密钥)|导入|请先粘贴 JSON|配置 JSON 无效|粘贴配置 JSON（不含密钥）|配置已导入|语言已保存|加载模块中…|操作失败|无模块信息|无法打开目录|自定义代理|直连|跟随系统|已记录代理|代理已更新|恢复默认|已恢复默认|恢复默认失败|确认全部恢复默认？将先创建快照。|还原快照|还原失败|已还原快照|仅控制目录展示；需点击下方扩展包「安装并启用」才生效|快照已创建|创建快照失败|已安排卸载|卸载失败|已是最新|更新已应用|更新失败|发现新版本|更新通道|检查更新不可用|检查更新',
      '画面风格|构图与播放|画质调节|已停用桌宠并隐藏|重新启用 AI 恢复翻译与建议|AI 已停用，可在系统设置开启|点击棱镜图标或 Alt+Shift+P 打开控制坞',
      '宿主|黑曜|暖炭|棱镜|霓虹|轻柔|均衡|鲜明|晶莹|暖玉|跟随|钴蓝|鸢尾|琥珀|素灰|利落|圆润|强调色|前景色|默认|系统无衬线|自定义|工作室|经典|关闭|适中|完整|标准|极致|性能|画质|原生',
      '暗色壁纸|浅色壁纸|场景|视频|图片|跟随壁纸取色|重置当前画面|按住预览|手动输入路径|扫描中…|检测中…|授权中…|收藏|取消收藏|暂无收藏壁纸|暂无最近使用|像素酒馆|启用酒馆|多宠物互动小舞台|打开酒馆|正在打开…|关闭酒馆|登场角色',
      '场景 · 需扩展模块|需安装原版场景引擎扩展|安装后可定制 Steam 场景参数并生成高清循环壁纸|一键安装并启用|Steam 场景引擎扩展仅支持 Windows|100% 原版定制高清循环|WGC 实时直通|Wave K2 将支持 WGC 实时直通|暂无可自定义属性|应用定制并生成高清原版循环壁纸|正在渲染生成循环壁纸…|高清循环壁纸已就绪并应用|场景渲染失败|高占用|彻底卸载并清理缓存|宿主机环境体检|已安装并启用|已选定场景，请在下方调整属性或一键生成壁纸|已录制 · 可直接播放|待生成高清循环|⚡ 实时真场景运行中（调参实时生效 · 支持鼠标视差）|实时真场景已启动|当前：实时真场景|当前：省电高清循环视频|固化为省电循环视频（录完自动关 WE 省电）|切回实时真场景（支持实时调参/时钟/鼠标）',
    ].join('|').split('|'),
    'zh-TW': [
      '稜鏡控制塢|開啟 / 收合 Prism 控制塢|外觀|桌布|工作區|桌寵|AI|系統|啟用可選模組|切換深淺主題|釘選控制塢|取消釘選|按住透視原圖|關閉控制塢|搜尋全部設定…|清除搜尋|已改 {n}|目前無已修改設定|找不到符合項目|符合項位於停用模組|重新啟用模組|恢復預設|取消|確認|服務暫未連線|已儲存並生效',
      '主題與模式|明暗模式|跟隨系統|深色模式|淺色模式|主題套件|經典黑曜|部分配色由目前主題接管|配色與外觀|主調色盤|暗色微光風格|暗色微光強度|淺色質感|強調色傾向|背景微光|圓角風格|圖示顏色|字體與排版|對話內文字體|自訂內文字體|程式碼字體|自訂程式碼字體|動效與效能|首頁版面|首頁邊緣流光|首頁水波紋|對話區波紋|動效等級|效能檔位|目標幀率|進階外觀|程式碼連字|忽略減少動態',
      '啟用桌布|暗色槽|淺色槽|深淺共用桌布|畫廊與素材|畫面調節|內建桌布|深海微光|晴日百葉|柔霧雲母|黑曜稜面|暮色餘暉|本機圖片 / 影片|選擇媒體|圖片或 MP4/WebM 路徑…|套用路徑|Steam 工作坊|偵測 Steam|授權目錄|掃描桌布|未發現相容 Steam 桌布|最近使用|顯示風格|自動|柔和|專注|沉浸|畫面模式|融合|浮島|取景|透明度|模糊|背景壓暗|對話區遮罩|縮放|飽和度|填充方式|裁切填滿|完整置中|失焦省電|停用桌布模組|釋放桌布樣式與媒體資源|停用桌布|清理桌布快取',
      '底欄與用量|底欄狀態資訊|配額顯示|模型與輸入|選擇器形態|2D 週期表|原生清單 (關)|3D 鍵盤陣列|安裝 3D 擴充|移除 3D 擴充|擴充入口已在系統設定隱藏|推理深度滑桿|記住推理深度|輸入框重塑|佔位風格|順滑游標|側欄與工作台|側欄重塑|緊湊行高|摺疊導覽|專案分欄|檔案預覽與右鍵|連結開啟方式|對話模式切換|進階互動|捲動回底|右鍵增強',
      '桌寵陣容|經典雙寵|雙寵 + 迷你蟹|四寵全員|四寵 + 迷你蟹|全員休息 (關)|在底部舞台微調站位|停用桌寵模組|卸載舞台畫布與計時器|停用桌寵|清理桌寵快取',
      '同步 Antigravity 設定|顯示思考過程|在 Antigravity 設定中調整|開啟 Antigravity 設定|AI 服務帳號|新增帳號|尚無帳號，點擊上方新增|帳號名稱|介面協定|介面位址|API 金鑰|留空保留現有金鑰|預設模型|逾時 (ms)|經系統代理|測試連線|測試中…|連線成功|連線失敗|編輯|刪除|帳號使用中|目前使用方|思考過程翻譯|翻譯模式|關閉|本機機翻|AI 潤飾|觸發時機|譯文排版|提示詞建議|啟用建議|綁定帳號|選擇帳號|快速新增|自訂模型 (可選)|留空用帳號預設模型|停用 AI 模組|停用翻譯、建議及相關背景服務|停用 AI|清理翻譯與建議快取|清除已存 API 金鑰',
      '常規與管理|模組與關於|語言與在地化|介面語言|介面語言同步|網路與代理|代理狀態|儲存與封存|結束自動封存|立即封存|開啟封存目錄|設定快照|建立快照|還原快照|差異預覽|尚無快照|匯入與匯出|匯出安全設定|匯入設定|全部恢復預設|進階設定|重新整理頻率|啟動時自動修復連線|模組總覽|核心|相依|擴充包|顯示擴充目錄|從 ZIP 匯入|離線無線上清單|關於 Obsidian Prism|目前版本|檢查更新|新版本就緒|開啟 Antigravity 設定|授權與致謝|週期表設計致謝開源社群貢獻者|解除安裝 Obsidian Prism|確認解除安裝並清理檔案？設定與桌布保留。',
      '雙語對照|更新綁定失敗|已開啟 Antigravity 設定|與 Antigravity 設定同步|確定刪除此帳號？不可復原。|刪除失敗|刪除 AI 帳號|停用 AI 失敗|AI 已停用並隱藏|編輯 AI 帳號|請填帳號名稱|請填介面位址|展開時|思考翻譯與建議|不用 AI 可隨時停用並隱藏此頁|沉浸替換|例：gpt-4o-mini|未設金鑰|找不到設定入口|暫停並刪除|預先載入|正在偵測設定…|已刪除帳號|例：DeepSeek / Gemini|已儲存帳號|已儲存並綁定|AI 帳號模組不可用|提示詞增強|儲存失敗|請先新增帳號',
      '關於頁暫不可用|立即更新|封存完成|封存失敗|自動更新|檢查中…|差異計算失敗|與目前設定無差異|可安裝|線上清單已隱藏，仍可 ZIP 匯入|匯入失敗|擴充包已匯入|安裝失敗|已安裝|擴充包已安裝|尚無更多擴充包|移除失敗|擴充包已移除|請先輸入 ZIP 路徑|ZIP 擴充包路徑|匯出失敗|已匯出安全設定 (不含金鑰)|匯入|請先貼上 JSON|設定 JSON 無效|貼上設定 JSON（不含金鑰）|設定已匯入|語言已儲存|載入模組中…|操作失敗|無模組資訊|無法開啟目錄|自訂代理|直連|跟隨系統|已記錄代理|代理已更新|恢復預設|已恢復預設|恢復預設失敗|確認全部恢復預設？將先建立快照。|還原快照|還原失敗|已還原快照|僅控制目錄顯示；需點擊下方擴充包「安裝並啟用」才生效|快照已建立|建立快照失敗|已排程解除安裝|解除安裝失敗|已是最新|更新已套用|更新失敗|發現新版本|更新頻道|檢查更新不可用|檢查更新',
      '畫面風格|構圖與播放|畫質調節|已停用桌寵並隱藏|重新啟用 AI 恢復翻譯與建議|AI 已停用，可在系統設定開啟|點擊稜鏡圖示或 Alt+Shift+P 開啟控制塢',
      '宿主|黑曜|暖炭|稜鏡|霓虹|輕柔|均衡|鮮明|晶瑩|暖玉|跟隨|鈷藍|鳶尾|琥珀|素灰|俐落|圓潤|強調色|前景色|預設|系統無襯線|自訂|工作室|經典|關閉|適中|完整|標準|極致|效能|畫質|原生',
      '暗色桌布|淺色桌布|場景|影片|圖片|跟隨桌布取色|重設目前畫面|按住預覽|手動輸入路徑|掃描中…|偵測中…|授權中…|收藏|取消收藏|尚無收藏桌布|尚無最近使用|像素酒館|啟用酒館|多寵物互動小舞台|開啟酒館|正在開啟…|關閉酒館|登場角色',
      '場景 · 需擴充模組|需安裝原版場景引擎擴充|安裝後可自訂 Steam 場景參數並產生高畫質循環桌布|一鍵安裝並啟用|Steam 場景引擎擴充僅支援 Windows|100% 原版自訂高畫質循環|WGC 即時直通|Wave K2 將支援 WGC 即時直通|暫無可自訂屬性|套用自訂並產生高畫質原版循環桌布|正在算繪循環桌布…|高畫質循環桌布已就緒並套用|場景算繪失敗|高佔用|徹底移除並清理快取|本機環境健檢|已安裝並啟用|已選定場景，請在下方調整屬性或一鍵產生桌布|已錄製 · 可直接播放|待產生高畫質循環|⚡ 即時真場景運行中（調參即時生效 · 支援滑鼠視差）|即時真場景已啟動|目前：即時真場景|目前：省電高畫質循環影片|固化為省電循環影片（錄完自動關 WE 省電）|切回即時真場景（支援即時調參/時鐘/滑鼠）',
    ].join('|').split('|'),
    ja: [
      'Prism ドック|Prism ドックを開閉|外観|壁紙|ワークスペース|マスコット|AI|システム|モジュールを追加|明暗切替|固定|固定解除|長押しプレビュー|閉じる|設定を検索…|クリア|変更 {n}|変更項目なし|一致なし|無効モジュール内に一致|再有効化|既定に戻す|キャンセル|確認|サービス未接続|保存して反映',
      'テーマとモード|外観モード|システム連動|ダーク|ライト|テーマパック|Classic 黒曜|一部配色はテーマ管理|配色と外観|パレット|ダーク微光様式|微光強度|ライト質感|アクセント色|背景微光|角丸|アイコン色|文字|本文フォント|カスタム本文|コードフォント|カスタムコード|動作と性能|ホーム配置|外周グロウ|ホーム波紋|チャット波紋|動作強度|性能モード|目標 FPS|詳細外観|リガチャ|視覚軽減を無視',
      '壁紙を有効化|ダーク槽|ライト槽|明暗で共有|ギャラリー|画面調整|内蔵壁紙|深海の微光|晴日のブラインド|霞マイカ|黒曜ファセット|暮色の残光|ローカル素材|ファイル選択|画像・MP4/WebM パス…|適用|Steam ワークショップ|Steam 検出|フォルダ許可|スキャン|対応 Steam 壁紙なし|最近使用|表示スタイル|自動|ソフト|集中|没入|表示モード|融合|カード|フレーム|透明度|ぼかし|背景の暗さ|チャット遮光|倍率|彩度|フィット|画面に合わせる|全体表示|非アクティブ省電力|壁紙を無効化|壁紙スタイルと素材を解放|壁紙を無効化|キャッシュも削除',
      'ステータスと使用量|下部バー状態|クォータ表示|モデルと入力|ピッカー形式|2D 周期表|ネイティブ (切)|3D キーボード|3D 拡張を導入|3D 拡張を削除|拡張入口はシステム設定で非表示|推論スライダー|モデル毎記憶|入力欄刷新|プレースホルダー|滑らかカーソル|サイドバー|サイドバー刷新|コンパクト行|ナビ折畳|プロジェクト分割|ファイル表示と右クリック|リンク先|チャット切替|詳細操作|最下部スクロール|右クリック拡張',
      'マスコット編成|定番ペア|ペア+ミニ蟹|4体共演|4体+ミニ蟹|お休み (切)|下部ステージで個別配置可|マスコット無効化|描画とタイマーを停止|マスコット無効化|キャッシュも削除',
      'Antigravity 設定と同期|思考を表示|Antigravity 設定で変更|Antigravity 設定を開く|AI アカウント|アカウント追加|アカウント未登録|アカウント名|プロトコル|URL|API キー|空欄で既存キー保持|既定モデル|タイムアウト|プロキシ経由|接続テスト|テスト中…|接続成功|接続失敗|編集|削除|機能で使用中|使用中|思考翻訳|翻訳モード|オフ|ローカル翻訳|AI 翻訳|タイミング|レイアウト|プロンプト提案|提案を有効|アカウント|選択|クイック追加|モデル上書き|空欄で既定モデル使用|AI を無効化|翻訳・提案と関連サービスを停止|AI を無効化|キャッシュも削除|API キーも削除',
      '管理と一般|モジュールと情報|言語|表示言語|アプリ言語同期|ネットワーク|プロキシ状態|保存とアーカイブ|終了時アーカイブ|今すぐ保存|フォルダを開く|スナップショット|作成|復元|差分プレビュー|スナップショットなし|入出力|安全出力|インポート|すべて初期化|詳細設定|更新頻度|起動時に接続を自動修復|モジュール一覧|コア|依存|拡張パック|拡張一覧を表示|ZIP 導入|オフライン一覧不可|Prism について|バージョン|更新確認|更新あり|Antigravity 設定|謝辞とライセンス|周期表デザインの OSS 貢献者に感謝|アンインストール|注入ファイルを削除しますか？設定と壁紙は保護。',
      '二言語|バインド更新失敗|Antigravity 設定を開きました|Antigravity 設定と同期中|このアカウントを削除しますか？|削除失敗|AI アカウント削除|AI 無効化失敗|AI を無効化し非表示にしました|AI アカウント編集|アカウント名を入力|URL を入力|展開時|思考翻訳と提案|不要時はタブを非表示にできます|没入|例: gpt-4o-mini|キー未設定|設定入口未検出|一時停止して削除|先読み|設定を確認中…|削除しました|例: DeepSeek / Gemini|保存しました|保存して適用しました|AI アカウント機能不可|プロンプト強化|保存失敗|先にアカウントを作成',
      '情報画面は利用不可|今すぐ更新|アーカイブ完了|アーカイブ失敗|自動更新|確認中…|差分計算失敗|現在設定と差分なし|導入可能|オンライン一覧非表示（ZIP 導入可）|導入失敗|拡張パックを導入しました|導入失敗|導入済|拡張パック導入完了|追加パックなし|削除失敗|拡張パック削除完了|ZIP パスを入力|ZIP パックのパス|出力失敗|安全設定を出力 (キー除外)|インポート|JSON を貼付|設定 JSON 無効|設定 JSON を貼付（キー除外）|設定をインポート|言語を保存|モジュール読込中…|操作失敗|モジュール情報なし|フォルダを開けません|カスタム|直接接続|システム|プロキシ記録|プロキシ更新|初期化|既定値に戻しました|初期化失敗|すべて初期化しますか？先にスナップショット作成。|復元|復元失敗|スナップショットから復元|一覧表示の切替のみです。下の拡張を導入すると有効化されます|作成しました|作成失敗|削除を予定しました|削除失敗|最新です|更新を適用|更新失敗|新バージョンあり|更新チャンネル|更新確認不可|更新を確認',
      '表示スタイル|構図と再生|画面微調整|マスコットを無効化し非表示|AI 再有効化で翻訳と提案が復帰|AI 無効中。システム設定で有効化可|右上プリズムか Alt+Shift+P で開閉',
      'ホスト|黒曜|ウォーム|プリズム|ネオン|控えめ|バランス|鮮明|クリスタル|アラバスター|連動|コバルト|アイリス|アンバー|モノ|シャープ|ソフト|アクセント|前景色|既定|システム|カスタム|Studio|クラシック|オフ|中|フル|標準|ウルトラ|性能|高品質|ネイティブ',
      'ダーク壁紙|ライト壁紙|シーン|動画|画像|壁紙色連動|調整をリセット|長押しプレビュー|パスを入力|スキャン中…|検出中…|許可中…|お気に入り|お気に入り解除|お気に入りなし|履歴なし|ピクセル酒場|酒場を有効化|マスコット交流ステージ|酒場を開く|起動中…|酒場を閉じる|登場キャラ',
      'シーン · 要拡張|シーンエンジン拡張が必要|導入すると Steam シーン設定を反映し HD ループ壁紙を生成|ワンクリック導入|Steam シーン拡張は Windows 専用です|100% 原版カスタム HD ループ|WGC リアルタイム|Wave K2 で WGC リアルタイム対応予定|調整可能な属性がありません|設定を反映して HD ループ壁紙を生成|HD ループ生成中…|HD ループ壁紙を適用しました|シーン生成に失敗しました|高負荷|完全削除とキャッシュ消去|環境チェック|導入済み・有効|シーンを選択しました。下で調整または生成できます|生成済み · 再生可|HD ループ未生成|⚡ ライブシーン稼働中（即時調整・マウス視差対応）|ライブシーンを起動しました|現在：ライブ真シーン|現在：省電力 HD ループ動画|省電力ループ動画に固定（録画後 WE 自動終了）|ライブ真シーンに戻す（即時調整・時計・マウス対応）',
    ].join('|').split('|'),
    ko: [
      '프리즘 도크|Prism 도크 열기/닫기|화면 테마|배경화면|작업 공간|마스코트|AI|시스템|선택 모듈 추가|명암 전환|도크 고정|고정 해제|길게 눌러 원본 보기|닫기|전체 설정 검색…|지우기|변경 {n}|변경 항목 없음|일치 항목 없음|꺼진 모듈에 일치 항목|모듈 다시 켜기|기본값 복원|취소|확인|서비스 연결 안 됨|저장 후 즉시 적용',
      '테마 및 모드|명암 모드|시스템 따름|다크|라이트|테마 팩|클래식 옵시디언|일부 색상은 테마에서 관리|색상 및 스타일|팔레트|다크 광채 스타일|광채 강도|라이트 질감|포인트 색|주변광|모서리|로고 색|글꼴|대화 글꼴|맞춤 대화 글꼴|코드 글꼴|맞춤 코드 글꼴|모션 및 성능|홈 레이아웃|테두리 발광|홈 물결|대화 물결|모션 수준|성능 모드|목표 FPS|고급 화면|코드 합자|모션 감소 무시',
      '배경화면 사용|다크 슬롯|라이트 슬롯|슬롯 동기화|갤러리|화면 조절|기본 배경화면|심해 미광|햇살 블라인드|안개 마이카|흑요석 다면|황혼 노을|로컬 미디어|파일 선택|이미지·MP4/WebM 경로…|적용|Steam 창작마당|Steam 감지|폴더 허용|스캔|호환 Steam 배경 없음|최근 항목|표시 스타일|자동|부드럽게|집중|몰입|화면 모드|블렌드|카드|프레임|투명도|흐림|배경 어둡게|대화 영역 어둡게|배율|채도|맞춤|채우기|전체 맞춤|비활성 절전|배경화면 끄기|배경 스타일과 미디어를 해제|배경 끄기|캐시도 삭제',
      '하단 상태 및 사용량|하단 상태 정보|할당량 표시|모델 및 입력|선택기 모드|2D 주기율표|기본 목록 (끔)|3D 키보드|3D 확장 설치|3D 확장 제거|확장 메뉴가 시스템 설정에서 숨겨짐|추론 슬라이더|모델별 기억|입력창 개편|플레이스홀더|부드러운 커서|사이드바|사이드바 개편|컴팩트 행|탐색 접기|프로젝트 분할|파일 미리보기 및 메뉴|링크 열기|채팅 모드 전환|고급 옵션|하단 스크롤|우클릭 메뉴',
      '마스코트 편성|클래식 듀오|듀오+미니|4종 편성|4종+미니|휴식 (끔)|하단 무대에서 개별 조정|마스코트 끄기|무대 캔버스와 타이머 중지|마스코트 끄기|캐시도 삭제',
      'Antigravity 설정 동기화|사고 표시|Antigravity 설정에서 조정|Antigravity 설정 열기|AI 서비스 계정|계정 추가|등록된 계정 없음|계정 이름|프로토콜|API 주소|API 키|비우면 기존 키 유지|기본 모델|제한 시간 (ms)|시스템 프록시|연결 테스트|확인 중…|연결 성공|연결 실패|편집|삭제|다른 기능에서 사용 중|사용 모듈|사고 번역|번역 모드|꺼짐|로컬 번역|AI 번역|시점|레이아웃|프롬프트 제안|제안 사용|계정 연결|계정 선택|빠른 추가|모델 지정 (선택)|비우면 기본 모델 사용|AI 모듈 끄기|번역, 제안 및 백그라운드 서비스 중지|AI 끄기|캐시도 삭제|API 키도 삭제',
      '일반 및 관리|모듈 및 정보|언어|표시 언어|앱 UI 언어 동기화|네트워크|프록시 요약|저장 및 보관|종료 시 보관|지금 보관|보관 폴더|스냅샷|만들기|복원|차이 보기|스냅샷 없음|내보내기/가져오기|안전 내보내기|가져오기|전체 초기화|고급 설정|새로고침 주기|실행 시 연결 자동 복구|모듈 현황|코어|의존|확장팩|확장 목록 표시|ZIP 가져오기|오프라인 목록 불가|Obsidian Prism 정보|버전|업데이트 확인|업데이트 준비|Antigravity 설정|라이선스 및 감사|주기율표 디자인 오픈소스 기여자께 감사|Prism 제거|주입 파일을 삭제할까요? 설정과 배경은 보호됩니다.',
      '이중 언어|연결 업데이트 실패|Antigravity 설정 열기|Antigravity 설정과 동기화|이 계정을 삭제할까요? 되돌릴 수 없음.|삭제 실패|AI 계정 삭제|AI 끄기 실패|AI 비활성화 및 탭 숨김|AI 계정 편집|계정 이름 입력 필요|API 주소 입력 필요|펼칠 때|사고 번역 및 제안|AI 미사용 시 탭을 숨길 수 있습니다|몰입형|예: gpt-4o-mini|키 없음|설정 버튼 없음|일시중지 및 삭제|미리 불러오기|설정 확인 중…|계정 삭제됨|예: DeepSeek / Gemini|계정 저장됨|저장 및 연결됨|AI 계정 모듈 불가|프롬프트 향상|저장 실패|먼저 계정을 만드세요',
      '정보 탭 사용 불가|업데이트 적용|보관 완료|보관 실패|자동 업데이트|확인 중…|차이 계산 실패|현재 설정과 차이 없음|설치 가능|온라인 목록 숨김 (ZIP 가져오기 가능)|가져오기 실패|확장팩 가져옴|설치 실패|설치됨|확장팩 설치 완료|추가 확장팩 없음|제거 실패|확장팩 제거 완료|ZIP 경로 입력 필요|ZIP 확장팩 경로|내보내기 실패|안전 설정 내보냄 (키 제외)|가져오기|JSON을 먼저 붙여넣으세요|잘못된 JSON|내보낸 설정 JSON 붙여넣기 (키 제외)|설정 가져옴|언어 저장됨|모듈 불러오는 중…|작업 실패|모듈 정보 없음|폴더 열기 실패|맞춤 프록시|직접 연결|시스템 따름|프록시 기록됨|프록시 업데이트됨|초기화|기본값으로 초기화됨|초기화 실패|모두 초기화할까요? 안전 스냅샷을 먼저 생성합니다.|복원|복원 실패|스냅샷에서 복원됨|목록 표시만 전환합니다. 아래 확장팩을 설치해야 활성화됩니다|스냅샷 생성됨|생성 실패|제거 예약됨|제거 실패|최신 버전|업데이트 적용됨|업데이트 실패|업데이트 있음|업데이트 채널|업데이트 확인 불가|업데이트 확인',
      '표시 스타일|화면 및 재생|화면 세부 조정|마스코트 비활성화 및 탭 숨김|AI를 다시 켜면 번역과 제안이 복원됩니다|AI 꺼짐. 시스템 설정에서 다시 켤 수 있음|오른쪽 위 프리즘이나 Alt+Shift+P로 도크 열기',
      '호스트|옵시디언|웜톤|프리즘|네온|은은함|균형|선명함|크리스탈|앨러배스터|따름|코발트|아이리스|앰버|모노|각짐|부드러움|강조색|전경색|기본값|시스템 산스|맞춤|스튜디오|클래식|끔|보통|전체|표준|울트라|성능|고품질|네이티브',
      '다크 배경|라이트 배경|장면|동영상|이미지|배경색 연동|조절 초기화|길게 눌러 미리보기|경로 직접 입력|스캔 중…|감지 중…|권한 요청 중…|즐겨찾기|즐겨찾기 해제|즐겨찾기 없음|최근 항목 없음|픽셀 선술집|선술집 사용|마스코트 인터랙티브 공간|선술집 열기|여는 중…|선술집 닫기|등장 캐릭터',
      '장면 · 확장 필요|장면 엔진 확장 모듈 필요|설치 후 Steam 장면 속성을 맞춤 설정하고 HD 루프를 생성|원클릭 설치 및 활성화|Steam 장면 확장은 Windows 전용입니다|100% 원본 맞춤 HD 루프|WGC 실시간 직통|Wave K2에서 WGC 실시간 지원 예정|사용자 지정 속성이 없습니다|맞춤 적용 및 HD 원본 루프 생성|HD 루프 렌더링 중…|HD 루프 배경 적용 완료|장면 렌더링 실패|고부하|완전 제거 및 캐시 정리|호스트 환경 점검|설치 및 활성화됨|장면 선택됨. 아래에서 조정하거나 생성하세요|생성됨 · 재생 가능|HD 루프 생성 대기|⚡ 실시간 장면 실행 중 (실시간 조절 · 마우스 시차)|실시간 장면이 시작되었습니다|현재: 실시간 장면|현재: 절전 HD 루프 동영상|절전 루프 동영상으로 고정 (녹화 후 WE 자동 종료)|실시간 장면으로 전환 (실시간 조절/시계/마우스)',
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
