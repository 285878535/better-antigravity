// Obsidian Prism -- Prism Dock v2 9-Locale Extension Dictionary (CJK Pack: zh-CN, zh-TW, ja, ko)
(function(r){'use strict';
var G=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
var P=function(p,s){return s.split('|').map(function(k){return p+k;});};
var K=[].concat(
  'masSquadDesc|masCrabSub|masMinisSub|masQuadSub|masQuadMinisSub|masOffSub|masRosterHint|masRoleCrab|masRoleCat|masRoleDragon|masRoleWhale|masRoleMinis|masTavernHint|masTavernOn|masTavernOff|masTavern2dNote|masFooterNote'.split('|'),
  'dockResizeLabel|inputUnsaved|dirtyLeaveTitle|dirtyLeaveDesc|dirtyLeaveStay|dirtyLeaveDiscard|toastUndo|toastCleanCache'.split('|'),
  'modDisabledUndo|modRestored|modUndoExpired|modCleanCacheDesc|modCleanCacheConfirm|modCacheCleared|modAutoEnabledParent'.split('|'),
  'sysSubModules|sysSubGeneral|sysShowDlcToggle|sysShowDlcToggleHint|sysModGrpStandalone|sysModGrpEmbedded'.split('|'),
  'modDescWallpaper|modDescMascot|modDescAi|modDescTelemetry|modDescPeriodic|modDescEffort|modDescPartitions|modDescOmni|modDescSidebar'.split('|'),
  'modTagZero|modTagCss|modTagGpu|modTagHostDom|dlcStateNotInstalled|dlcStateSleeping|dlcBtnDisable|dlcInstalling|dlcUninstallTitle|dlcUninstallDesc|dlcUninstallBtn|dlcOfflineTitle|dlcSceneName|dlcPeriodic3dName'.split('|'),
  'sysResetTitle|sysResetProtectLead|sysResetKeepAi|sysResetKeepWp|sysResetKeepDlc|sysResetKeepMascot'.split('|'),
  P('er.','auth.w|auth.y|auth.a|net.w|net.y|net.a|dlc.w|dlc.y|dlc.a|host.w|host.y|host.a|cfg.w|cfg.y|cfg.a|gen.w|gen.y|gen.a'),
  P('errAct.','review-key|retry|review-url|choose-profile')
);
var R={
  'zh-CN':[
    '像素宠物|火蟹+猫|双宠+迷你|四宠|全员+迷你|隐藏留栏|预设或酒馆|火蟹|暗影猫|星尘龙|深海鲸|迷你蟹 ×3|点角色切灯|出战|休息|2D 舞台|随时可停',
    '拖拽调宽|未保存|未保存更改|离开将丢草稿。|继续|放弃|撤销|清缓存…',
    '已停用「{name}」（保留数据）|已恢复「{name}」|已过期，请到模块中心重开|仅清临时缓存，不删壁纸与账号。|清理（释放 {size}）|缓存已清|已同时启用「{name}」',
    '模块与扩展|通用与关于|显示可下载内容|仅隐藏未装扩展，已装始终可见|独立栏目|嵌入式模块',
    '光影、本地与 Steam|像素宠与酒馆|翻译与渠道|底栏额度|2D 周期表|推理滑块|项目分组|文件预览|侧栏切换',
    '0 B 停用|纯 CSS|Canvas/GPU|宿主 DOM|未安装|已休眠（需启父模块）|停用|安装中…|卸载扩展|移除运行文件，可重装。|卸载（释放 {size}）|离线导入 (.zip)|Steam 场景引擎|3D 周期表键盘',
    '恢复出厂默认|先建无 Key 快照；仅重置偏好，保留：|AI 账号与密钥|本地与收藏壁纸|已装扩展包|桌宠图鉴存档',
    '认证失败。|密钥无效。|检查密钥。|连接失败。|网络、超时或代理异常。|查代理重试。|扩展失败。|下载失败或被占。|导入 ZIP。|打不开设置。|桥接不可用。|在宿主打开。|保存失败。|写入失败或离线。|检查权限。|操作失败。|响应异常。|请重试。',
    '检查密钥|重试|检查地址|选渠道',
  ].join('|').split('|'),
  'zh-TW':[
    '像素寵物|火蟹+貓|雙寵+迷你|四寵|全員+迷你|隱藏留欄|預設或酒館|火蟹|暗影貓|星塵龍|深海鯨|迷你蟹 ×3|點角色切燈|出戰|休息|2D 舞台|隨時可停',
    '拖曳調寬|未儲存|未儲存變更|離開將捨草稿。|繼續|捨棄|復原|清快取…',
    '已停用「{name}」（保留資料）|已恢復「{name}」|已過期，請至模組中心重開|僅清暫存，不刪桌布與帳號。|清理（釋放 {size}）|快取已清|已同時啟用「{name}」',
    '模組與擴充|一般與關於|顯示可下載內容|僅隱藏未裝擴充，已裝始終可見|獨立欄位|嵌入式模組',
    '光影、本機與 Steam|像素寵與酒館|翻譯與渠道|底欄額度|2D 週期表|推理滑桿|專案分組|檔案預覽|側欄切換',
    '0 B 停用|純 CSS|Canvas/GPU|主程式 DOM|未安裝|已休眠（需啟父模組）|停用|安裝中…|卸載擴充|移除執行檔，可重裝。|卸載（釋放 {size}）|離線匯入 (.zip)|Steam 場景引擎|3D 週期表鍵盤',
    '恢復出廠預設|先建無金鑰快照；僅重設偏好，保留：|AI 帳號與金鑰|本機與收藏桌布|已裝擴充包|桌寵圖鑑存檔',
    '驗證失敗。|金鑰無效。|檢查金鑰。|連線失敗。|網路、逾時或代理異常。|查代理重試。|擴充失敗。|下載失敗或被占。|匯入 ZIP。|打不開設定。|橋接不可用。|在主程式開啟。|儲存失敗。|寫入失敗或離線。|檢查權限。|操作失敗。|回應異常。|請重試。',
    '檢查金鑰|重試|檢查網址|選渠道',
  ].join('|').split('|'),
  ja:[
    'マスコット|炎ガニ+猫|定番+ミニ|全員|全員+ミニ|非表示|プリセット|炎ガニ|シャドウ猫|星屑ドラゴン|深海クジラ|ミニ蟹 ×3|クリック切替|出演|休み|2D 舞台|随時無効可',
    '幅調整|未保存|未保存変更|下書きが消えます。|続ける|破棄|戻す|キャッシュ削除…',
    '「{name}」無効化（データ保持）|「{name}」復元|期限切れ。モジュール中心へ|一時キャッシュのみ削除。|削除（{size}）|削除完了|「{name}」も有効化',
    'モジュールと拡張|一般と情報|ダウンロード可能なコンテンツ|未導入のみ非表示、導入済は表示|独立タブ|組込モジュール',
    '内蔵・ローカル・Steam|ペットと酒場|翻訳・チャネル|利用枠|2D 周期表|推論スライダー|プロジェクト別|文書表示|サイドバー',
    '0 B 無効|純 CSS|Canvas/GPU|ホスト DOM|未導入|休止中（親を有効化）|無効化|導入中…|拡張を削除|実行ファイル削除、再導入可。|削除（{size}）|ZIP 導入|Steam シーン|3D 周期表キーボード',
    '初期設定に戻す|キーなし保存後に設定のみ初期化、保持：|AI アカウントとキー|ローカル・お気に入り壁紙|導入済み拡張|マスコット記録',
    '認証失敗。|キー無効。|キー確認。|接続失敗。|通信・代理異常。|代理確認。|拡張エラー。|取得失敗・使用中。|ZIP 導入。|設定不可。|ブリッジ無効。|ホストで開く。|保存失敗。|書込不可・切断。|権限確認。|操作失敗。|異常応答。|再試行。',
    'キー確認|再試行|URL 確認|チャネル',
  ].join('|').split('|'),
  ko:[
    '마스코트|크랩+캣|듀얼+미니|전원|전원+미니|숨김|프리셋|화염 크랩|그림자 캣|별빛 드래곤|심해 고래|미니 크랩 ×3|클릭 전환|출전|휴식|2D 무대|언제든 끄기',
    '너비 조절|미저장|미저장 변경|초안이 사라집니다.|계속|취소|되돌리기|캐시 정리…',
    '「{name}」 끔 (데이터 유지)|「{name}」 복원됨|만료됨. 모듈 센터에서 켜기|임시 캐시만 삭제, 설정 유지.|정리 ({size})|정리 완료|「{name}」도 켜짐',
    '모듈 및 확장|일반 및 정보|다운로드 콘텐츠 표시|미설치만 숨김, 설치됨 항상 표시|독립 탭|내장 모듈',
    '내장·로컬·Steam|펫과 무대|번역·채널|사용량|2D 주기율표|추론 슬라이더|프로젝트 정리|파일 보기|사이드바',
    '0 B 끔|순수 CSS|Canvas/GPU|호스트 DOM|미설치|절전됨 (상위 켜기)|끄기|설치 중…|확장 제거|파일 삭제, 재설치 가능.|제거 ({size})|ZIP 가져오기|Steam 씬 엔진|3D 주기율표 키보드',
    '초기 설정 복원|키 없는 스냅샷 후 설정만 초기화, 보존:|AI 계정·API 키|로컬·즐겨찾기 배경|설치된 확장|마스코트 기록',
    '인증 실패.|키 오류.|키 확인.|연결 오류.|네트워크·프록시 문제.|프록시 확인.|확장 오류.|다운로드·잠금 오류.|ZIP 가져오기.|설정 불가.|연결 불가.|호스트 열기.|저장 실패.|쓰기 오류·오프라인.|권한 확인.|작업 실패.|응답 오류.|재시도.',
    '키 확인|재시도|URL 확인|프로필',
  ].join('|').split('|'),
};
var reg=G?(G.__agPrismDockI18n=G.__agPrismDockI18n||{packs:{}}):{packs:{}};
if(!reg.packs||typeof reg.packs!=='object')reg.packs={};
for(var l in R){var v=R[l],t=reg.packs[l]||(reg.packs[l]={});for(var j=0;j<K.length;j++)t[K[j]]=v[j]||'';}
if(typeof window!=='undefined'&&window!==G)window.__agPrismDockI18n=reg;
if(typeof module==='object'&&module.exports)module.exports=reg;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
