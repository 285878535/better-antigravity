// Obsidian Prism -- Prism Dock v2 9-Locale Extension Dictionary (CJK Pack: zh-CN, zh-TW, ja, ko)
(function(r){'use strict';
var G=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
var K=[].concat(
  'masCrabSub|masMinisSub|masQuadSub|masQuadMinisSub|masOffSub|masRosterHint|masRoleCrab|masRoleCat|masRoleDragon|masRoleWhale|masRoleMinis|masTavernHint|masTavernOn|masTavernOff|masTavern2dNote|masFooterNote|dockResizeLabel|inputUnsaved|dirtyLeaveTitle|dirtyLeaveDesc|dirtyLeaveStay|dirtyLeaveDiscard|toastUndo|toastCleanCache'.split('|'),
  'modDisabledUndo|modRestored|modUndoExpired|modCleanCacheDesc|modCleanCacheConfirm|modCacheCleared|modAutoEnabledParent|sysSubModules|sysSubGeneral|sysShowDlcToggle|sysShowDlcToggleHint|sysModGrpStandalone|sysModGrpEmbedded|modDescWallpaper|modDescMascot|modDescAi|modDescTelemetry|modDescPeriodic|modDescOmni|modDescSidebar|modTagZero|modTagMedium|modTagGpu'.split('|'),
  'modTagLight|dlcStateNotInstalled|dlcStateSleeping|dlcBtnDisable|dlcInstalling|dlcUninstallTitle|dlcUninstallDesc|dlcUninstallBtn|dlcOfflineTitle|dlcSceneName|dlcPeriodic3dName|sysResetTitle|sysResetProtectLead|sysResetKeepAi|sysResetKeepWp|sysResetKeepDlc|sysResetKeepMascot|er.auth.w|er.auth.y|er.auth.a|er.net.w|er.net.y|er.net.a|er.dlc.w|er.dlc.y'.split('|'),
  'er.dlc.a|er.host.w|er.host.y|er.host.a|er.cfg.w|er.cfg.y|er.cfg.a|er.gen.w|er.gen.y|er.gen.a|errAct.review-key|errAct.retry|errAct.review-url|errAct.choose-profile|wpSubScene|wpBottomAura|wpSearchPh|wpFilterAll|wpFilterBuiltin|wpFilterLocal|wpFilterSteam|wpFilterScene|wpFilterFav|wpFilterEmpty|wpFilterClear'.split('|'),
  'wpRecentRemoved|wpRecentRestored|wpSceneDlcHiddenHint|wpSceneNoActive|wsSubTelemetry|wsSubModels|wsSubSidebar|wsAuto|wsOn|wsOff|wsCompact|wsBoth|wsDlcNo|wsDlcYes|wsDlcWake|wsDlcSleeping|wsDlcInOk|wsDlcUnOk|wsDlcUning|wsStudio|wsHost|wsSidePane|wsExternal|wsSmooth|wsInstant'.split('|'),
  'aiValidateSave|aiValidating|aiSaveAndLeave|aiFetchModels|aiFetchingModels|aiModelsLoaded|aiModelsEmpty|aiModelFilterPh|aiShowKey|aiHideKey|aiCopyKey|aiCopied|aiDisableProfile|aiEnableProfile|aiDisabledBadge|aiDeletedRebound|aiDisabledRebound|aiDeletedDegraded|aiDisabledDegraded|aiDeletedPlain|aiRestoredProfile|aiUndoExpired|aiThoughtFallbackNote|aiPausedNeedProfile|aiChooseProfileCta'.split('|'),
  'wsPicker3dLockedHint|aiClearKeysBtn|aiClearKeysTitle|aiClearKeysDesc|aiClearKeysConfirm|aiKeysCleared|modCleanCacheTitle|aiCopyNewKeyOnly|wsDlcCorrupted|wsDlcCorruptedHint|dlcStateCorrupted|dlcBtnReinstall'.split('|'),
  'appUserBubbleStyle|appUserBubbleStyleDesc|ao.aura|appPermissionIconTone|appPermissionIconToneDesc|ao.duotone|wpPausedLightToast|wpBackToWpMode|modDescEffortSlider|modDescProjectPartitions'.split('|')
);
var R={
  'zh-CN':[
    '火蟹+猫|双宠+迷你|四宠|全员+迷你|隐藏留栏|预设或酒馆|火蟹|暗影猫|星尘龙|深海鲸|迷你蟹 ×3|点角色切灯|出战|休息|2D 舞台|随时可停|拖拽调宽|未保存|未保存更改|离开将丢草稿。|继续|放弃|撤销|清缓存…',
    '已停用「{name}」（保留数据）|已恢复「{name}」|已过期，请到模块中心重开|仅清临时缓存，不删壁纸与账号。|清理（释放 {size}）|缓存已清|已同时启用「{name}」|精简与扩展|通用与关于|显示可下载内容|仅隐藏未装扩展，已装始终可见|视觉与互动|工作台组件|光影、本地与 Steam|像素宠与酒馆|翻译与渠道|底栏额度|2D 周期表|文件预览|侧栏切换|已停用 · 不加载|中占用|高显存',
    '轻量|未安装|已休眠（需启父模块）|停用|安装中…|卸载扩展|移除运行文件，可重装。|卸载（释放 {size}）|离线导入 (.zip)|Steam 场景引擎|3D 周期表键盘|恢复出厂默认|先建无 Key 快照；仅重置偏好，保留：|AI 账号与密钥|本地与收藏壁纸|已装扩展包|桌宠图鉴存档|认证失败。|密钥无效。|检查密钥。|连接失败。|网络、超时或代理异常。|查代理重试。|扩展失败。|下载失败或被占。',
    '导入 ZIP。|打不开设置。|桥接不可用。|在宿主打开。|保存失败。|写入失败或离线。|检查权限。|操作失败。|响应异常。|请重试。|检查密钥|重试|检查地址|选渠道|场景属性|底部环境氛围光|搜索壁纸标题或 ID…|全部|内置|本地|Steam 媒体|场景|★ 收藏|未找到匹配的壁纸|清空筛选',
    '已从最近移除|已恢复最近壁纸|已隐藏可下载扩展；可在「精简与扩展」开启或离线导入 ZIP。|当前未启用动态场景壁纸|状态与额度|模型与输入|侧栏与阅读|自动|开启|关闭|紧凑|双槽|3D 扩展未安装|3D 扩展已安装|唤醒 3D 扩展|3D 扩展已休眠|3D 扩展已安装|3D 扩展已卸载|卸载中…|Studio|原生|内置面板|浏览器|顺滑|瞬移',
    '验证并保存|验证中…|验证并保存并离开|拉取模型列表|拉取中…|已获取 {count} 个模型|未返回模型，请手动输入|筛选已拉取模型…|显示密钥|隐藏密钥|复制密钥|已复制|停用|启用|已停用|已删除「{name}」，已自动切换至「{next}」|已停用「{name}」，已自动切换至「{next}」|已删除「{name}」，依赖功能已安全降级|已停用「{name}」，依赖功能已安全降级|已删除「{name}」|已恢复渠道配置|撤销已过期|已平滑退回免费机翻|已暂停（需选择渠道）|去选渠道',
    '请先安装「3D 键盘扩展包」|清空全部 API Key|彻底清空全部保存的 API Key|将不可逆地清除已保存的渠道密钥，需要重新填入后才能继续使用 AI 功能。|清空 {count} 个渠道的 API Key|已清空全部 API Key|清理{name}缓存|仅可复制新输入的密钥|3D 扩展已损坏，请卸载后重装|3D 扩展文件已损坏，请先卸载并重新安装|已损坏 · 需重装|重装',
    '用户气泡材质|经典保留轻盈底纹，可选棱镜玻璃与柔雾光晕|柔雾|权限图标双色语义|4 档权限图标改用渐变填充与镂空双色语义|双色|已切换浅色模式，壁纸已暂停|切回壁纸模式|模型思考深度滑块|侧栏项目三级分组'
  ].join('|').split('|'),
  'zh-TW':[
    '火蟹+貓|雙寵+迷你|四寵|全員+迷你|隱藏留欄|預設或酒館|火蟹|暗影貓|星塵龍|深海鯨|迷你蟹 ×3|點角色切燈|出戰|休息|2D 舞台|隨時可停|拖曳調寬|未儲存|未儲存變更|離開將捨草稿。|繼續|捨棄|復原|清快取…',
    '已停用「{name}」（保留資料）|已恢復「{name}」|已過期，請至模組中心重開|僅清暫存，不刪桌布與帳號。|清理（釋放 {size}）|快取已清|已同時啟用「{name}」|精簡與擴充|一般與關於|顯示可下載內容|僅隱藏未裝擴充，已裝始終可見|視覺與互動|工作台元件|光影、本機與 Steam|像素寵與酒館|翻譯與渠道|底欄額度|2D 週期表|檔案預覽|側欄切換|已停用 · 不載入|中佔用|高顯存',
    '輕量|未安裝|已休眠（需啟父模組）|停用|安裝中…|卸載擴充|移除執行檔，可重裝。|卸載（釋放 {size}）|離線匯入 (.zip)|Steam 場景引擎|3D 週期表鍵盤|恢復出廠預設|先建無金鑰快照；僅重設偏好，保留：|AI 帳號與金鑰|本機與收藏桌布|已裝擴充包|桌寵圖鑑存檔|驗證失敗。|金鑰無效。|檢查金鑰。|連線失敗。|網路、逾時或代理異常。|查代理重試。|擴充失敗。|下載失敗或被占。',
    '匯入 ZIP。|打不開設定。|橋接不可用。|在主程式開啟。|儲存失敗。|寫入失敗或離線。|檢查權限。|操作失敗。|回應異常。|請重試。|檢查金鑰|重試|檢查網址|選渠道|場景屬性|底部環境氛圍光|搜尋桌布標題或 ID…|全部|內建|本機|Steam 媒體|場景|★ 收藏|找不到相符的桌布|清除篩選',
    '已從最近移除|已還原最近桌布|已隱藏可下載擴充；可在「精簡與擴充」開啟或離線匯入 ZIP。|目前未啟用動態場景桌布|狀態與額度|模型與輸入|側欄與閱讀|自動|開啟|關閉|精簡|雙槽|3D 擴充未安裝|3D 擴充已安裝|喚醒 3D 擴充|3D 擴充已休眠|3D 擴充已安裝|3D 擴充已卸載|卸載中…|Studio|原生|內建面板|瀏覽器|順滑|瞬移',
    '驗證並儲存|驗證中…|驗證並儲存並離開|取得模型清單|取得中…|已取得 {count} 個模型|未回傳模型，請手動輸入|篩選已取得模型…|顯示金鑰|隱藏金鑰|複製金鑰|已複製|停用|啟用|已停用|已刪除「{name}」，已自動切換至「{next}」|已停用「{name}」，已自動切換至「{next}」|已刪除「{name}」，相依功能已安全降級|已停用「{name}」，相依功能已安全降級|已刪除「{name}」|已還原渠道設定|復原已過期|已平滑退回免費機翻|已暫停（需選擇渠道）|去選渠道',
    '請先安裝「3D 鍵盤擴充包」|清空全部 API Key|徹底清空全部儲存的 API Key|將不可逆地清除已儲存的渠道金鑰，需要重新填入後才能繼續使用 AI 功能。|清空 {count} 個渠道的 API Key|已清空全部 API Key|清理{name}快取|僅可複製新輸入的金鑰|3D 擴充已損壞，請卸載後重裝|3D 擴充檔案已損壞，請先卸載並重新安裝|已損壞 · 需重裝|重裝',
    '使用者氣泡材質|經典保留輕盈底紋，可選稜鏡玻璃與柔霧光暈|柔霧|權限圖示雙色語意|4 檔權限圖示改用漸層填滿與鏤空雙色語意|雙色|已切換淺色模式，桌布已暫停|切回桌布模式|模型思考深度滑桿|側欄專案三層分組'
  ].join('|').split('|'),
  ja:[
    '炎ガニ+猫|定番+ミニ|全員|全員+ミニ|非表示|プリセット|炎ガニ|シャドウ猫|星屑ドラゴン|深海クジラ|ミニ蟹 ×3|クリック切替|出演|休み|2D 舞台|随時無効可|幅調整|未保存|未保存変更|下書きが消えます。|続ける|破棄|戻す|キャッシュ削除…',
    '「{name}」無効化（データ保持）|「{name}」復元|期限切れ。モジュール中心へ|一時キャッシュのみ削除。|削除（{size}）|削除完了|「{name}」も有効化|モジュールと拡張|一般と情報|ダウンロード可能なコンテンツ|未導入のみ非表示、導入済は表示|ビジュアルと演出|ワークスペース機能|内蔵・ローカル・Steam|ペットと酒場|翻訳・チャネル|利用枠|2D 周期表|文書表示|サイドバー|無効 · 未読込|中負荷|高GPU負荷',
    '軽量|未導入|休止中（親を有効化）|無効化|導入中…|拡張を削除|実行ファイル削除、再導入可。|削除（{size}）|ZIP 導入|Steam シーン|3D 周期表キーボード|初期設定に戻す|キーなし保存後に設定のみ初期化、保持：|AI アカウントとキー|ローカル・お気に入り壁紙|導入済み拡張|マスコット記録|認証失敗。|キー無効。|キー確認。|接続失敗。|通信・代理異常。|代理確認。|拡張エラー。|取得失敗・使用中。',
    'ZIP 導入。|設定不可。|ブリッジ無効。|ホストで開く。|保存失敗。|書込不可・切断。|権限確認。|操作失敗。|異常応答。|再試行。|キー確認|再試行|URL 確認|チャネル|シーン設定|下部アンビエント光|タイトルや ID で検索…|すべて|内蔵|ローカル|Steam メディア|シーン|★ お気に入り|一致する壁紙がありません|絞り込み解除',
    '最近から削除しました|最近の壁紙を復元しました|ダウンロード項目は非表示です。「モジュールと拡張」で有効化するか公式 ZIP を導入してください。|アクティブなシーン壁紙がありません|ステータスと枠|モデルと入力|サイドバー|自動|オン|オフ|コンパクト|両方|3D 拡張未導入|3D 拡張導入済|3D 拡張を再開|3D 拡張休止中|3D 拡張を導入しました|3D 拡張を削除しました|削除中…|Studio|標準|右パネル|外部|スムーズ|即時',
    '検証して保存|検証中…|検証して保存し離れる|モデル一覧を取得|取得中…|{count} 件のモデルを取得|モデルなし。手入力してください|モデルを絞り込み…|キーを表示|キーを隠す|キーをコピー|コピー済み|無効化|有効化|無効|「{name}」を削除し「{next}」へ切替|「{name}」を無効化し「{next}」へ切替|「{name}」を削除し関連機能を安全停止|「{name}」を無効化し関連機能を安全停止|「{name}」を削除しました|アカウントを復元しました|元に戻す期限切れ|無料のローカル翻訳へフォールバック済み|一時停止中（アカウントを選択）|アカウント選択',
    '先に「3D キーボード拡張」を導入してください|全 API キーを削除|保存済み API キーをすべて削除|保存済みアカウントの API キーを完全に削除します。再利用には再入力が必要です。|{count} 件のキーを削除|全 API キーを削除しました|{name}のキャッシュを削除|新しく入力したキーのみコピーできます|3D 拡張が破損しています。削除後に再導入してください|3D 拡張ファイルが破損しています。先に削除して再導入してください|破損 · 要再導入|再導入',
    'ユーザー気泡の質感|定番の軽快な質感を維持、プリズムとオーラも選択可|オーラ|権限アイコン二色化|4 段階の権限アイコンをグラデーション塗り＋抜き二色表現へ|二色|ライトモードに切替、壁紙を一時停止しました|壁紙モードへ戻す|推論深度スライダー|サイドバー項目グループ'
  ].join('|').split('|'),
  ko:[
    '크랩+캣|듀얼+미니|전원|전원+미니|숨김|프리셋|화염 크랩|그림자 캣|별빛 드래곤|심해 고래|미니 크랩 ×3|클릭 전환|출전|휴식|2D 무대|언제든 끄기|너비 조절|미저장|미저장 변경|초안이 사라집니다.|계속|취소|되돌리기|캐시 정리…',
    '「{name}」 끔 (데이터 유지)|「{name}」 복원됨|만료됨. 모듈 센터에서 켜기|임시 캐시만 삭제, 설정 유지.|정리 ({size})|정리 완료|「{name}」도 켜짐|모듈 및 확장|일반 및 정보|다운로드 콘텐츠 표시|미설치만 숨김, 설치됨 항상 표시|시각 및 인터랙션|작업 공간 도구|내장·로컬·Steam|펫과 무대|번역·채널|사용량|2D 주기율표|파일 보기|사이드바|비활성 · 미로드|보통|고성능 GPU',
    '가벼움|미설치|절전됨 (상위 켜기)|끄기|설치 중…|확장 제거|파일 삭제, 재설치 가능.|제거 ({size})|ZIP 가져오기|Steam 씬 엔진|3D 주기율표 키보드|초기 설정 복원|키 없는 스냅샷 후 설정만 초기화, 보존:|AI 계정·API 키|로컬·즐겨찾기 배경|설치된 확장|마스코트 기록|인증 실패.|키 오류.|키 확인.|연결 오류.|네트워크·프록시 문제.|프록시 확인.|확장 오류.|다운로드·잠금 오류.',
    'ZIP 가져오기.|설정 불가.|연결 불가.|호스트 열기.|저장 실패.|쓰기 오류·오프라인.|권한 확인.|작업 실패.|응답 오류.|재시도.|키 확인|재시도|URL 확인|프로필|장면 속성|하단 앰비언트 광채|제목 또는 ID 검색…|전체|기본|로컬|Steam 미디어|장면|★ 즐겨찾기|일치하는 배경화면이 없습니다|필터 초기화',
    '최근 항목에서 제거됨|최근 항목 복원됨|다운로드 콘텐츠가 숨겨져 있습니다. 시스템에서 켜거나 공식 ZIP을 가져오세요.|활성 장면 배경화면이 없습니다|상태 및 할당량|모델 및 입력|사이드바|자동|켜짐|꺼짐|간략|모두|3D 확장 미설치|3D 확장 설치됨|3D 확장 깨우기|3D 확장 절전됨|3D 확장 설치됨|3D 확장 제거됨|제거 중…|Studio|호스트|사이드 패널|외부|부드럽게|즉시',
    '검증 후 저장|검증 중…|저장 후 나가기|모델 목록 가져오기|가져오는 중…|{count}개 모델 로드됨|반환된 모델 없음. 직접 입력하세요|모델 필터…|키 표시|키 숨기기|키 복사|복사됨|비활성화|활성화|비활성|"{name}" 삭제됨, "{next}"(으)로 전환됨|"{name}" 비활성화, "{next}"(으)로 전환됨|"{name}" 삭제됨, 연결 기능 안전 일시중지|"{name}" 비활성화, 연결 기능 안전 일시중지|"{name}" 삭제됨|계정이 복원되었습니다|되돌리기 만료됨|무료 로컬 번역으로 안전 전환됨|일시중지됨 (계정 선택 필요)|계정 선택',
    '먼저 "3D 키보드 확장"을 설치하세요|모든 API 키 삭제|저장된 모든 API 키 삭제|저장된 계정의 API 키를 영구 삭제합니다. AI 기능 사용 시 다시 입력해야 합니다.|{count}개 계정 키 삭제|모든 API 키 삭제됨|{name} 캐시 정리|새로 입력한 키만 복사할 수 있습니다|3D 확장이 손상되었습니다. 제거 후 다시 설치하세요|3D 확장 파일이 손상되었습니다. 먼저 제거 후 다시 설치하세요|손상됨 · 재설치 필요|재설치',
    '사용자 말풍선 질감|클래식은 가벼운 기본 질감, 프리즘·오라 질감 선택 가능|오라|권한 아이콘 듀오톤|4단계 권한 아이콘을 그라데이션 채우기 및 컷아웃 듀오톤으로 표시|듀오톤|라이트 모드로 전환됨, 배경 일시 중지|배경 모드로 복귀|추론 강도 슬라이더|프로젝트 섹션 그룹'
  ].join('|').split('|'),
};
var reg=G?(G.__agPrismDockI18n=G.__agPrismDockI18n||{packs:{}}):{packs:{}};
if(!reg.packs||typeof reg.packs!=='object')reg.packs={};
for(var l in R){var v=R[l],t=reg.packs[l]||(reg.packs[l]={});for(var j=0;j<K.length;j++)t[K[j]]=v[j]||'';}
if(typeof window!=='undefined'&&window!==G)window.__agPrismDockI18n=reg;
if(typeof module==='object'&&module.exports)module.exports=reg;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
