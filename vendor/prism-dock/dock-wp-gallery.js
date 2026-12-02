// Obsidian Prism Dock — On-Demand Wallpaper Gallery & DLC Flow
(function(root){
'use strict';
const G=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
if(!G)return;
const F=Object.freeze,DLC_ID='wallpaper-scene-engine',MAX_T=4,THUMB_MS=8000,POLL_MS=250,LRE=/^(http:\/\/127\.0\.0\.1:\d{1,5})(?:\/|$)/i;
const A=Array.isArray,S=String,O=(v)=>!!(v&&typeof v==='object'&&!A(v)),Fn=(v)=>typeof v==='function';
const gw=(k)=>G[k]||(typeof window!=='undefined'?window[k]:null)||null;
const _st=(f,ms)=>(G.setTimeout||setTimeout)(f,ms),_ct=(id)=>{try{(G.clearTimeout||clearTimeout)(id);}catch{}};
const K='z1Title|z1Sub|z1SteamLight|z2Title|z2Sub|engReady|engNeed|steamDirSummary|dlcStripDesc|dlcDownloadBtn|dlcDownloadFor|dlcZipApply|pendingBadge|phaseConnecting|phaseDownloading|phaseVerifying|phaseExtracting|errTitle|errNet|errHttp|errSha|errWin|errZip|errGeneric|errRetry|dlcAutoApplied|dlcManageBtn|dlcUninstTitle|dlcUninstDesc|dlcUninstPurge|dlcUninstConfirm|dlcOpenAbout|webSectionTitle|webBadge|webUnsupportedToast'.split('|');
const ROWS={
  'zh-CN':'开箱即用 · 轻量壁纸|即点即用 · 低占用 · 零额外进程|Steam 轻量媒体|Wallpaper 引擎专区|Steam 实时动态场景 · 完整参数定制 · 较高 GPU 占用|引擎已就绪|需引擎拓展模块|创意工坊目录|需轻量引擎拓展 (~25 MB)，随时可卸载，不改桌面与 Steam 文件。|下载并启用 (~25 MB)|下载并启用，随后应用《{title}》|导入启用|待自动应用|正在连接下载…|正在下载… {info}|正在校验完整性…|正在解压启用…|引擎模块安装未完成|网络连接超时，请检查网络或代理后重试。|下载节点异常，请重试或改用离线 ZIP。|完整性校验未通过，已中止，请重试。|仅支持 Windows 系统。|离线 ZIP 无效或格式不符，请核对官方包。|安装遇临时异常，现有配置未变，请重试。|一键重试|引擎就绪，正在应用《{title}》|管理 / 卸载引擎扩展|卸载场景引擎扩展|仅移除 ~25 MB 拓展与缓存并重置场景槽位，不改桌面与 Steam 文件。|同时清除个人场景调参偏好|确认卸载|系统 → 关于|网页壁纸（暂不支持）|网页 · 暂不支持|因安全沙箱策略，暂不支持 Steam 网页壁纸。',
  'zh-TW':'開箱即用 · 輕量桌布|即點即用 · 低佔用 · 零額外程序|Steam 輕量媒體|Wallpaper 引擎專區|Steam 即時動態場景 · 完整參數自訂 · 較高 GPU 佔用|引擎已就緒|需引擎擴充模組|工作坊目錄|需輕量引擎擴充 (~25 MB)，隨時可移除，不改桌面與 Steam 檔案。|下載並啟用 (~25 MB)|下載並啟用，隨後套用《{title}》|匯入啟用|待自動套用|正在連線下載…|正在下載… {info}|正在驗證完整性…|正在解壓啟用…|引擎模組安裝未完成|網路連線逾時，請檢查網路或代理後重試。|下載節點異常，請重試或改用離線 ZIP。|完整性驗證未通過，已中止，請重試。|僅支援 Windows 系統。|離線 ZIP 無效或格式不符，請核對官方包。|安裝遇暫時異常，現有設定未變，請重試。|一鍵重試|引擎就緒，正在套用《{title}》|管理 / 移除引擎擴充|移除場景引擎擴充|僅移除 ~25 MB 擴充與快取並重設場景槽位，不改桌面與 Steam 檔案。|同時清除個人場景調參偏好|確認移除|系統 → 關於|網頁桌布（暫不支援）|網頁 · 暫不支援|因安全沙箱原則，暫不支持 Steam 網頁桌布。',
  en:'Ready to Use · Lightweight|Instant · Low load · No extra process|Steam Lightweight Media|Wallpaper Engine Zone|Live Steam scenes · Full controls · Higher GPU|Engine Ready|Engine Add-on Needed|Workshop Folder|Needs ~25 MB add-on. Uninstall anytime; desktop & Steam stay untouched.|Download & Enable (~25 MB)|Enable & apply "{title}"|Import|Pending Apply|Connecting...|Downloading... {info}|Verifying...|Extracting...|Install Failed|Connection timed out. Check network & retry.|Server error. Retry or import a ZIP.|Integrity check failed; aborted safely. Retry.|Windows only.|Invalid or incompatible ZIP package.|Temporary error. Settings unchanged.|Retry Now|Engine ready, applying "{title}"|Manage / Uninstall Engine|Uninstall Scene Engine|Removes ~25 MB add-on & cache, resetting scene slots. Desktop & Steam untouched.|Also clear scene parameters & preferences|Uninstall|System -> About|Web Wallpapers (Unsupported)|Web · Unsupported|Steam Web wallpapers are unsupported under sandbox policy.',
  ja:'すぐ使える · 軽量壁紙|即時再生 · 低負荷 · 追加プロセス不要|Steam 軽量メディア|Wallpaper エンジン専用|ライブシーン · 詳細設定 · 高 GPU|エンジン準備完了|エンジン拡張が必要|ワークショップ設定|約 25 MB 拡張が必要。いつでも削除可、Steam 等は無変更。|ダウンロードして有効化 (~25 MB)|有効化して「{title}」を適用|導入|自動適用待ち|接続中…|ダウンロード中… {info}|検証中…|展開中…|導入失敗|接続タイムアウト。ネットワーク確認後に再試行。|サーバー異常。再試行か ZIP 導入をお試しください。|整合性検証に失敗し中止しました。再試行してください。|Windows 専用です。|無効な ZIP パッケージです。|一時エラー。既存設定は保持されます。|再試行|準備完了、「{title}」を適用中|エンジン拡張の管理 / 削除|シーンエンジン拡張を削除|約 25 MB 拡張とキャッシュのみ削除し既定へ戻します。Steam 等は無変更。|シーン壁紙のパラメーターと設定も削除|削除する|システム → 情報|Web 壁紙（未対応）|Web · 未対応|サンドボックス方針により Steam Web 壁紙は未対応です。',
  ko:'바로 사용 · 경량 배경|즉시 재생 · 저부하 · 추가 프로세스 없음|Steam 경량 미디어|Wallpaper 엔진 전용|실시간 장면 · 세부 설정 · 높은 GPU|엔진 준비 완료|엔진 확장 필요|창작마당 폴더|약 25 MB 확장 필요. 언제든 삭제 가능, 바탕화면/Steam 안전.|다운로드 및 활성화 (~25 MB)|활성화 후 "{title}" 적용|가져오기|자동 적용 대기|연결 중…|다운로드 중… {info}|검증 중…|압축 해제 중…|설치 실패|연결 시간 초과. 네트워크 확인 후 재시도하세요.|서버 오류. 재시도하거나 ZIP을 가져오세요.|무결성 검증 실패로 중단됨. 재시도하세요.|Windows 전용입니다.|유효하지 않은 ZIP입니다.|일시 오류. 기존 설정은 유지됩니다.|다시 시도|준비 완료, "{title}" 적용 중|엔진 확장 관리 / 제거|장면 엔진 확장 제거|약 25 MB 확장과 캐시만 삭제하고 슬롯을 초기화합니다. Steam 안전.|장면 매개변수와 설정도 함께 삭제|제거|시스템 -> 정보|웹 배경화면 (미지원)|웹 · 미지원|보안 샌드박스 정책상 Steam 웹 배경은 미지원입니다.',
  es:'Listo · Ligeros|Rápido · Bajo consumo · Sin procesos|Medios ligeros Steam|Zona Wallpaper Engine|Escenas en vivo · Ajustes · Mayor GPU|Motor listo|Requiere complemento|Carpeta Workshop|Requiere ~25 MB. Quítalo sin tocar escritorio ni Steam.|Descargar y activar (~25 MB)|Activar y aplicar "{title}"|Importar|Pendiente|Conectando...|Descargando... {info}|Verificando...|Extrayendo...|Instalación fallida|Tiempo agotado. Revisa red y reintenta.|Error de servidor. Reintenta o importa ZIP.|Verificación fallida; detenido.|Solo Windows.|ZIP inválido o no oficial.|Error temporal. Ajustes intactos.|Reintentar|Motor listo, aplicando "{title}"|Gestionar / Desinstalar|Desinstalar motor|Elimina ~25 MB y caché. Escritorio y Steam intactos.|Borrar también parámetros de escenas|Desinstalar|Sistema -> Acerca de|Fondos web (no compatibles)|Web · No compatible|Fondos web Steam no compatibles por sandbox.',
  fr:'Prêt · Légers|Instantané · Faible charge · Sans processus|Médias légers Steam|Espace Wallpaper Engine|Scènes live · Réglages · GPU élevé|Moteur prêt|Module requis|Dossier Workshop|Module ~25 Mo. Désinstallable sans toucher bureau ni Steam.|Télécharger et activer (~25 Mo)|Activer et appliquer « {title} »|Importer|En attente|Connexion...|Téléchargement... {info}|Vérification...|Extraction...|Échec d\'installation|Délai dépassé. Vérifiez le réseau.|Erreur serveur. Réessayez ou importez un ZIP.|Vérification échouée ; annulé.|Windows uniquement.|ZIP invalide ou non officiel.|Erreur temporaire. Réglages intacts.|Réessayer|Moteur prêt, application de « {title} »|Gérer / Désinstaller|Désinstaller le moteur|Supprime ~25 Mo et cache. Bureau et Steam intacts.|Supprimer aussi paramètres de scènes|Désinstaller|Système -> À propos|Fonds web (non supportés)|Web · Non supporté|Fonds web Steam non supportés (sandbox).',
  de:'Startklar · Leicht|Direkt · Geringe Last · Keine Prozesse|Leichte Steam-Medien|Wallpaper-Engine-Bereich|Live-Szenen · Parameter · Höhere GPU|Engine bereit|Modul nötig|Workshop-Ordner|Modul ~25 MB. Entfernbar; Desktop & Steam unberührt.|Laden & aktivieren (~25 MB)|Aktivieren & "{title}" anwenden|Importieren|Wird angewendet|Verbinde...|Lade... {info}|Prüfe...|Entpacke...|Installation fehlgeschlagen|Zeitüberschreitung. Netzwerk prüfen.|Serverfehler. Erneut versuchen oder ZIP laden.|Integritätsprüfung fehlgeschlagen.|Nur Windows.|Ungültiges ZIP-Paket.|Vorübergehender Fehler. Einstellungen unverändert.|Erneut versuchen|Engine bereit, "{title}" wird angewendet|Verwalten / Entfernen|Szenen-Engine entfernen|Entfernt ~25 MB & Cache. Desktop & Steam unberührt.|Auch Szenen-Parameter löschen|Entfernen|System -> Info|Web-Hintergründe (nicht unterstützt)|Web · Nicht unterstützt|Steam-Web-Hintergründe per Sandbox nicht unterstützt.',
  tr:'Hazır · Hafif|Anında · Düşük yük · Ek işlem yok|Steam Hafif Medya|Wallpaper Motor Alanı|Canlı sahneler · Ayarlar · Yüksek GPU|Motor Hazır|Eklenti Gerekli|Atölye Klasörü|~25 MB eklenti gerekir. Masaüstü ve Steam korunur.|İndir ve Etkinleştir (~25 MB)|Etkinleştir ve "{title}" uygula|İçe Aktar|Bekliyor|Bağlanılıyor...|İndiriliyor... {info}|Doğrulanıyor...|Çıkarılıyor...|Kurulum Başarısız|Bağlantı zaman aşımı. Ağı kontrol edin.|Sunucu hatası. Tekrar deneyin veya ZIP yükleyin.|Doğrulama başarısız; durduruldu.|Yalnızca Windows.|Geçersiz ZIP paketi.|Geçici hata. Ayarlarınız değişmedi.|Tekrar Dene|Motor hazır, "{title}" uygulanıyor|Yönet / Kaldır|Sahne Motorunu Kaldır|~25 MB eklenti ve önbelleği kaldırır. Steam korunur.|Sahne parametrelerini de sil|Kaldır|Sistem -> Hakkında|Web Duvar Kağıtları (Desteklenmiyor)|Web · Desteklenmiyor|Sandbox gereği Steam web duvar kağıtları desteklenmiyor.',
};
const I18N=F(Object.fromEntries(Object.entries(ROWS).map(([l,r])=>{const vs=r.split('|'),o={};for(let i=0;i<K.length;i+=1)o[K[i]]=vs[i]||'';return[l,F(o)];})));
const nLang=(r)=>{const s=S(r||'zh-CN').trim().toLowerCase();if(/^zh-(tw|hk)|hant/.test(s))return'zh-TW';if(s.startsWith('zh'))return'zh-CN';for(const k of['ja','ko','es','fr','de','tr'])if(s.startsWith(k))return k;return'en';};
const lt=(c,k)=>(I18N[nLang(c?.lang||c?.state?.lang||c?.state?.config?.language)]||I18N.en)[k]||I18N.en[k]||k;
const fmt=(t,v)=>S(t||'').replace(/\{(\w+)\}/g,(_,k)=>(v?.[k]!=null?S(v[k]):''));
const isWin=(c)=>{const p=S(c?.state?.platform||c?.platform||(typeof process!=='undefined'?process.platform:'')||c?.win?.navigator?.platform||(typeof navigator!=='undefined'?navigator.platform:'')||'');return!p||/^win/i.test(p);};
const fMb=(b)=>(Math.max(0,Number(b)||0)/1048576).toFixed(1)+' MB',weP=()=>gw('__agPrismDockWeProps');
const P={n:0,q:[],qs:new Set(),act:new Set(),obs:null,gen:0};
const g={sc:'',pi:'',pt:'',ps:'',wl:false,sr:false,in:false,er:'',eh:null,zp:false,pg:{phase:'idle',receivedBytes:0,totalBytes:0,percent:0},pT:null,pK:0,cg:0,h:null,c:null,b:null};
const td=(s)=>({'data-testid':'prism-wp-'+s}),q=(el,s)=>el?.querySelector?.('[data-testid="prism-wp-'+s+'"]');
const mk=(t,a,ch)=>g.b.mk(g.c,t,a,ch),tx=(k,fb)=>g.b.tx(g.c,k,fb),cw=(a,p,o)=>g.b.callWp(g.c,a,p,o);
const exA=(e)=>(typeof e==='string'?td(e):(e||null)),dv=(cl,ch,e)=>mk('div',{class:cl,...exA(e)},ch);
const sp=(cl,text,e)=>mk('span',{...(cl?{class:cl}:null),text,...exA(e)}),pD=(text)=>mk('p',{class:'ctrl-desc',text});
const BC={p:'btn-primary',s:'btn-subtle',g:'btn-ghost'},bt=(cl,text,fn,e)=>{const b=mk('button',{type:'button',class:BC[cl]||cl,text,...exA(e)});if(fn)b.addEventListener('click',fn);return b;};
const mkInp=(v,ph,id,fn)=>{const i=mk('input',{type:'text',class:'prism-input is-full',value:v,placeholder:ph,autocomplete:'off',spellcheck:'false',...td(id)});if(fn)i.addEventListener('keydown',(e)=>{if(!e?.isComposing&&e?.keyCode!==229&&e?.key==='Enter'){e.preventDefault?.();fn(i);}});return i;};
const sub=(title,body,ex,cnt)=>dv('wp-subblock',[dv('wp-subhead',[mk('h4',{class:'wp-subhead-title',text:title}),...(cnt!=null?[sp('micro-badge',S(cnt))]:[])]),...(A(body)?body:[body])],ex);
const unobs=(rt)=>{if(!rt)return;const kl=(el)=>{const t=el?._pt;if(t){t.x=true;P.qs.delete(t);const i=P.q.indexOf(t);if(i>=0)P.q.splice(i,1);try{P.obs?.unobserve?.(el);}catch{}}};kl(rt);const ls=rt.querySelectorAll?.('[data-wp-id]');if(ls)for(let i=0;i<ls.length;i+=1)kl(ls[i]);};
function rstPl(){P.gen+=1;try{P.obs?.disconnect?.();}catch{}for(const t of P.q)t.x=true;P.q.length=0;P.qs.clear();for(const t of P.act){t.x=t.d=true;if(t.tm!==null){_ct(t.tm);t.tm=null;}try{t.im?.removeAttribute?.('src');}catch{}}P.act.clear();P.n=0;}
const doneT=(t)=>{if(!t||t.d)return;t.d=true;if(t.tm!==null){_ct(t.tm);t.tm=null;}if(P.act.delete(t))P.n=Math.max(0,P.n-1);pump();};
function pump(){while(P.n<MAX_T&&P.q.length){const t=P.q.shift();P.qs.delete(t);if(!t||t.x||t.s||t.d||t.g!==P.gen||(t.cd&&!t.cd.parentNode))continue;t.s=true;P.n+=1;P.act.add(t);t.tm=_st(()=>{if(!t.d&&!t.x)t.f();},THUMB_MS);t.im.src=t.u;}}
function attT(host,u,cd,sr){
  if(!host||!u||!LRE.test(u))return;
  const im=mk('img',{class:'wp-card-canvas',alt:'',decoding:'async',loading:'lazy',style:{objectFit:'cover'}});
  const t={cd:cd||host,im,u,g:P.gen,s:false,d:false,x:false,tm:null,f:null};
  t.f=()=>{doneT(t);im.parentNode?.removeChild?.(im);};
  im.addEventListener('load',()=>doneT(t));im.addEventListener('error',t.f);host.appendChild(im);
  if(cd)cd._pt=t;
  if(typeof IntersectionObserver==='function'&&cd){
    if(!P.obs)P.obs=new IntersectionObserver((es)=>{for(const e of es){const k=e.target?._pt;if(!k||k.d||k.x||k.g!==P.gen)continue;if(e.isIntersecting){if(!k.s&&!P.qs.has(k)){P.q.push(k);P.qs.add(k);}}else if(!k.s&&P.qs.has(k)){P.qs.delete(k);const i=P.q.indexOf(k);if(i>=0)P.q.splice(i,1);}}pump();},{root:sr||null,rootMargin:'120px 0px',threshold:0.01});
    P.obs.observe(cd);
  }else{P.q.push(t);P.qs.add(t);_st(pump,0);}
}
const rstP=()=>{g.pi=g.pt=g.ps='';},stopPoll=()=>{g.pK+=1;if(g.pT!==null){_ct(g.pT);g.pT=null;}};
const clrPend=()=>{g.cg+=1;rstP();g.sc=g.er='';g.eh=null;g.zp=false;};
const onSlotOrContextChange=()=>{stopPoll();clrPend();weP()?.disposeActive?.();};
const disposeActive=(r)=>{rstPl();weP()?.disposeActive?.();if(r!=='rerender'){stopPoll();clrPend();g.h=null;}};
const isDlcInstalled=()=>!!g.b?.state?.dlcOk;
const alive=()=>!!(g.h&&g.c?.state?.open!==false&&g.c?.hostEl?.getAttribute?.('data-dock-open')!=='0'&&!(Fn(g.h.closest)&&g.h.closest('.prism-dock.is-closed')));
const cSl=()=>'dark';
const mErr=(raw)=>{const s=S(raw||'');return lt(g.c,/sha256|mismatch|corrupt|crc/i.test(s)?'errSha':/unsupported_platform|win32/i.test(s)?'errWin':/http_\d+|status|404|502|503|504/i.test(s)?'errHttp':/zip|archive|eocd|manifest|symlink|blocked_file|invalid_zip/i.test(s)?'errZip':/timeout|abort|network|fetch|enotfound|econn|offline|socket|dns|unreachable/i.test(s)?'errNet':'errGeneric');};
const pLbl=(p)=>{const ph=p?.phase||'connecting';if(ph==='downloading'){const r=+p.receivedBytes||0,t=+p.totalBytes||0,pc=+p.percent||0;return fmt(lt(g.c,'phaseDownloading'),{info:t>0?`${fMb(r)} / ${fMb(t)} (${pc}%)`:(r>0?fMb(r):pc+'%')});}return lt(g.c,ph==='verifying'?'phaseVerifying':ph==='extracting'?'phaseExtracting':'phaseConnecting');};
const pPct=(p)=>(p?.phase==='done'||p?.phase==='verifying'||p?.phase==='extracting'?100:p?.phase==='downloading'?Math.max(0,Math.min(100,+p.percent||0)):0);
function sDlc(redraw=true){
  const c=g.c,ui=g.b.state,ep=Number(c?.state?.dlcEpoch||0);if(ui.ep!==ep){ui.ep=ep;ui.dlcChk=false;}
  if(!Fn(c?.callDock))return Promise.resolve(ui.dlcOk);
  return Promise.resolve(c.callDock('dlc-state',{})).then((r)=>{
    ui.dlcPackMeta=(A(r?.packs)&&r.packs.find((p)=>p?.id===DLC_ID))||(A(r?.installed)&&r.installed.find((p)=>p?.id===DLC_ID))||null;
    const ok=!!(r&&((A(r.installed)&&r.installed.some((p)=>p?.id===DLC_ID))||(A(r.packs)&&r.packs.some((p)=>p?.id===DLC_ID&&p.installed))));
    const was=ui.dlcOk,ch=was!==ok||!ui.dlcChk;ui.dlcOk=ok;ui.dlcChk=true;
    if(ok&&!g.in){rstP();g.er='';g.eh=null;}else if(!ok&&was)g.sc='';
    g.b.onDlcStateChanged?.(c,ok);if(ch&&redraw&&alive())uSt();return ok;
  }).catch(()=>ui.dlcOk);
}
async function rBsy(b,lbl,fn){
  if(!b||b.disabled)return null;const o=b.textContent;b.disabled=true;b.setAttribute?.('disabled','');b.classList?.add?.('is-loading');if(lbl)b.textContent=lbl;
  try{return await fn((l)=>{if(l)b.textContent=l;});}finally{b.disabled=false;b.removeAttribute?.('disabled');b.classList?.remove?.('is-loading');b.textContent=o;}
}
function mkC(o,sr){
  const cls=['wp-card',o.sel&&'is-selected',o.pend&&'is-pending',o.unsup&&'is-unsupported'].filter(Boolean).join(' ');
  const btn=mk('button',{type:'button',class:cls,'aria-pressed':S(!!o.sel),'aria-label':o.title,'data-wp-kind':o.kind||'','data-wp-id':S(o.id||''),...(o.path?{'data-wp-path':o.path}:null),...(o.tid?td(o.tid):{'data-testid':''}),style:o.grad?{backgroundImage:o.grad}:null,...(o.unsup?{'data-wp-unsupported':o.unsup}:null)});
  btn.addEventListener('click',o.onSel);if(o.thumb)attT(btn,o.thumb,btn,sr);
  const tags=o.badge?[sp('wp-card-tag',o.badge)]:[];
  if(Fn(o.onFav)){const l=tx(o.fav?'wpFavRemove':'wpFavAdd');tags.push(bt('wp-card-tag',o.fav?'\u2605':'\u2606',(e)=>{e.stopPropagation?.();o.onFav();},{title:l,'aria-label':l,'aria-pressed':S(!!o.fav)}));}
  if(Fn(o.onRm)){const l=tx('wpFavRemove');tags.push(bt('wp-card-tag','\u00d7',(e)=>{e.stopPropagation?.();o.onRm();},{title:l,'aria-label':l}));}
  btn.appendChild(dv('wp-card-overlay',[sp('wp-card-title',o.title,{title:o.title}),dv('wp-card-tags',tags)]));return btn;
}
async function apSc(it,eff){
  const c=g.c,ui=g.b.state,id=S(it.id||''),sg=g.cg;ui.autoScanTried=false;
  const r=await cw('select-steam',{workshopId:id,id,slot:eff,autoEnable:true},{skipRefresh:true});
  if(g.cg!==sg||!alive()||cSl()!==eff)return r;
  if(r?.requiresSceneDlc){ui.dlcOk=false;ui.dlcChk=true;g.sc='';g.pi=id;g.pt=it.title||'Steam #'+id;g.ps=eff;g.sr=true;g.b.onDlcStateChanged?.(c,false);uSt();return r;}
  if(r&&r.ok!==false){
    g.sc=id;g.sr=true;
    if(r.liveScene||r.engineMode==='live-wgc')c.toast?.(tx('wpSceneLiveStarted'),'ok');
    else if(r.needsBake&&!r.bakedScene)c.toast?.(tx('wpSceneApplied'),'ok');
    g.b.syncActiveSelection?.(c);
  }else g.sc='';
  return r;
}
async function rIns(mode,zipArg){
  const c=g.c,ui=g.b.state;
  if(mode==='zip'){const z=S(zipArg||'').trim();if(!z)return void c.toast?.(tx('dock.sys.dlcZipEmpty'),'warn');zipArg=z;}
  if(g.in||!Fn(c?.callDock))return;
  const sn={id:g.pi,title:g.pt,slot:g.ps||cSl(),gen:g.cg};
  g.in=true;g.er='';g.eh=null;g.pg={phase:mode==='zip'?'extracting':'connecting',receivedBytes:0,totalBytes:0,percent:0};uSt();
  if(mode!=='zip'){
    const tk=++g.pK;
    const pl=async()=>{if(!g.in||g.pK!==tk)return;try{const st=await c.callDock('dlc-install-status',{id:DLC_ID});if(g.in&&g.pK===tk&&st&&st.ok!==false&&st.phase&&st.phase!=='idle'){g.pg={phase:st.phase,receivedBytes:+st.receivedBytes||0,totalBytes:+st.totalBytes||0,percent:+st.percent||0};const pb=q(g.h,'dlc-progress'),f=pb?.querySelector?.('.we-prog-fill'),t=q(g.h,'dlc-progress-text');pb?.setAttribute?.('data-phase',g.pg.phase);if(f?.style)f.style.width=pPct(g.pg)+'%';if(t)t.textContent=pLbl(g.pg);}}catch{}if(g.in&&g.pK===tk)g.pT=_st(pl,POLL_MS);};
    g.pT=_st(pl,POLL_MS);
  }
  const lc=!!(ui.dlcPackMeta&&!ui.dlcPackMeta.url&&ui.dlcPackMeta.localBridgeSupported);let r=null;
  try{r=mode==='zip'?await c.callDock('dlc-import-zip',{zipPath:zipArg}):await c.callDock('dlc-install',lc?{packId:DLC_ID,localBridge:true}:{packId:DLC_ID});}
  catch(e){r={ok:false,error:S(e?.message||(mode==='zip'?'zip_error':'network_error'))};}finally{stopPoll();g.in=false;}
  if(r&&r.ok!==false){
    ui.dlcOk=ui.dlcChk=true;g.er='';g.eh=null;g.zp=false;g.b.onDlcStateChanged?.(c,true);
    const ok=!!(sn.id&&g.cg===sn.gen&&g.pi===sn.id&&alive()&&cSl()===sn.slot);rstP();
    if(ok){uSt();const ar=await apSc({id:sn.id,title:sn.title,type:'scene'},sn.slot);if(ar&&ar.ok!==false&&!ar.requiresSceneDlc&&alive())c.toast?.(fmt(lt(c,'dlcAutoApplied'),{title:sn.title||sn.id}),'ok');}
    else if(alive()){uSt();if(!sn.id)c.toast?.(tx('dock.sys.dlcInstalledToast'),'ok');}
  }else{g.eh=O(r?.humanError)&&(r.humanError.what||r.humanError.why||r.humanError.action)?r.humanError:null;g.er=g.eh?S(g.eh.what||''):mErr(r?.error||r?.code||(mode==='zip'?'invalid_zip':''));if(alive())uSt();}
}
const mkEN=(he,fb)=>O(he)&&(he.what||he.why||he.action)?[['err-what',he.what],['err-why',he.why],['err-action',he.action]].filter((x)=>x[1]).map(([cl,v])=>mk('div',{class:cl,text:S(v)})):[pD(fb)];
function rUsl(host){
  const c=g.c,wOk=isWin(c),gd=!!(g.pi||g.in||g.er||g.eh||g.zp),dis=g.in?{disabled:true}:null;
  const mkI=()=>bt(g.in?'btn-primary is-loading':'p',g.pt?fmt(lt(c,'dlcDownloadFor'),{title:g.pt}):lt(c,'dlcDownloadBtn'),()=>void rIns('dlc'),{...dis,...td('scene-dlc-install')});
  const mkZ=()=>bt('s',tx('sysDlcImportZip'),()=>{g.zp=!g.zp;uSt();},{...dis,...td('dlc-import-toggle')});
  const desc=wOk?lt(c,'dlcStripDesc'):tx('wpSceneDlcWinOnly');
  if(!gd){const a=dv('dock-btn-row',wOk?[mkI(),mkZ()]:[]);host.appendChild(dv('wp-dlc-strip',[pD(desc),a.firstChild?a:null],'dlc-strip'));return;}
  const ks=[dv('we-dlc-banner-head',[sp('we-dlc-banner-title',g.pt?`${g.pt} \u00b7 ${tx('wpSceneDlcTitle')}`:tx('wpSceneDlcTitle')),sp('micro-badge is-warn',lt(c,'engNeed'))]),pD(desc)];
  if(g.in)ks.push(dv('wp-dlc-progress',[dv('telemetry-bar-track',[dv('telemetry-bar-fill we-prog-fill',null,{style:{width:pPct(g.pg)+'%'}})]),dv('we-prog-text ctrl-desc',null,{...td('dlc-progress-text'),text:pLbl(g.pg)})],{...td('dlc-progress'),'data-phase':g.pg.phase}));
  if(g.er||g.eh)ks.push(dv('wp-dlc-error',[dv('wp-dlc-error-title',null,{text:lt(c,'errTitle')}),...mkEN(g.eh,g.er),dv('dock-btn-row',[bt('p',lt(c,'errRetry'),()=>void rIns('dlc'),'dlc-retry'),mkZ(),bt('g',tx('actClose'),()=>{g.er='';g.eh=null;rstP();g.zp=false;uSt();})])],{role:'alert',...td('dlc-error')}));
  else{const a=wOk?[mkI(),mkZ()]:[];if(!g.in)a.push(bt('g',tx('actClose'),()=>{rstP();g.zp=false;uSt();}));if(a.length)ks.push(dv('dock-btn-row',a));}
  if(g.zp&&!g.in){const ip=mkInp('',tx('dock.sys.dlcZipPh'),'dlc-zip-input',(el)=>void rIns('zip',el.value));ks.push(dv('wp-dlc-zip-row',[ip,bt('s',lt(c,'dlcZipApply'),()=>void rIns('zip',ip.value),'dlc-zip-submit')]));}
  host.appendChild(dv('we-dlc-banner wp-dlc-guide',ks,'scene-dlc-banner'));
}
const plS=(sec,n)=>{const r=q(sec,'steam-grid')||q(sec,'steam-web-block');if(r&&r.parentNode===sec&&Fn(sec.insertBefore))sec.insertBefore(n,r);else sec.appendChild(n);};
function mntS(sec,eff,src,items){
  const c=g.c,ui=g.b.state,o=q(sec,'we-slot'),sid=g.sc||(src?.kind==='steam'?S(src.steamId||''):''),nd=!!(sid&&A(items)&&items.some((x)=>S(x?.id)===sid&&x?.type==='scene')),wp=weP();
  if(!ui.dlcOk&&o&&q(o,'dlc-strip')&&!g.pi&&!g.in&&!g.er&&!g.eh&&!g.zp)return;
  if(ui.dlcOk&&!nd&&o&&!o.firstChild&&!o.__agInnerWeDispose)return;
  if(o){const pf=o.__agInnerWeDispose;o.__agWePropsDispose=o.__agInnerWeDispose=null;if(pf)try{pf();}catch{}o.parentNode?.removeChild?.(o);}
  const w=(el,inn)=>{if(!el)return;el.__agInnerWeDispose=inn||null;el.__agWePropsDispose=()=>{const f=el.__agInnerWeDispose;el.__agInnerWeDispose=null;if(f)try{f();}catch{}const st=c?.state,kp=!!(st&&st.open&&st.activeTab==='wallpaper'&&!S(st.searchQuery||'').trim()&&!st.modifiedOnly&&ui.subtab==='gallery');disposeActive(kp?'rerender':'panel-close');};};
  if(!ui.dlcOk){const h=dv('we-slot-host',null,'we-slot');rUsl(h);w(h);plS(sec,h);if(g.sr&&Fn(h.scrollIntoView)){g.sr=false;try{h.scrollIntoView({behavior:'smooth',block:'nearest'});}catch{}}return;}
  if(nd&&!wp){if(!g.wl&&Fn(c?.callDock)){g.wl=true;void Promise.resolve(c.callDock('we-scene-props-open',{})).finally(()=>{g.wl=false;if(alive())uSt();});}const ph=dv('we-slot-host',null,'we-slot');w(ph);plS(sec,ph);return;}
  if(nd&&wp?.mountSceneSlot){const{cfg}=g.b.getWp(c),sm=cfg.slotMediaMeta?.[eff],m=wp.mountSceneSlot(c,sec,{installed:true,bannerItem:null,selectedSceneId:g.sc,src,items,slotKey:eff,scroll:g.sr,callWp:cw,activeSlotMediaType:sm?.mediaType||cfg.slots?.[eff]?.mediaType||cfg.mediaType||'',activeLiveScene:sm?.liveScene||cfg.liveScene||null,onInstalled:()=>{ui.dlcOk=ui.dlcChk=true;},onDismiss:()=>{}});if(m){if(m.parentNode===sec){const r=q(sec,'steam-grid')||q(sec,'steam-web-block');if(r&&r.parentNode===sec&&Fn(sec.insertBefore))sec.insertBefore(m,r);}g.sr=false;w(m,m.__agWePropsDispose);return;}}
  const e=dv('we-slot-host',null,'we-slot');w(e);plS(sec,e);
}
function syncActiveSelection(c,br){
  const box=g.h,uC=c||g.c,uB=br||g.b;if(!box||!uC||!uB)return;
  const{wp,cfg}=uB.getWp(uC),eff='dark',ui=uB.state,sc=uB.getSlotCfg(cfg,eff)||{},src=O(sc.source)?sc.source:{};
  const cds=box.querySelectorAll?.('.wp-card')||[];
  for(let i=0;i<cds.length;i+=1){
    const cd=cds[i],kd=cd.getAttribute?.('data-wp-kind'),id=cd.getAttribute?.('data-wp-id')||'';let on=false;
    if(kd==='builtin')on=src.kind==='builtin'&&src.builtinId===id;
    else if(kd==='recent')on=src.kind==='local'&&uB.normPath(cd.getAttribute?.('data-wp-path')||'')===uB.normPath(src.path||'');
    else if(kd==='steam')on=!cd.getAttribute?.('data-wp-unsupported')&&((src.kind==='steam'&&S(src.steamId||'')===id)||(ui.dlcOk&&g.sc===id));
    cd.classList?.toggle?.('is-selected',on);cd.setAttribute?.('aria-pressed',S(!!on));
  }
  const z2=q(box,'zone-engine'),its=A(wp.steam?.items)&&wp.steam.items.length?wp.steam.items:ui.steamItems;
  if(z2)mntS(z2,eff,src,its);
}
function mkSC(wp,cfg,eff,src,fav,sr,it,idTag){
  const c=g.c,ui=g.b.state,id=S(it.id||''),tt=it.title||'Steam #'+id,iS=it.type==='scene',iW=it.type==='web',pd=!!(iS&&!ui.dlcOk&&g.pi===id);
  const bg=iW?lt(c,'webBadge'):iS?(pd?lt(c,'pendingBadge'):tx(ui.dlcOk?'wpTypeScene':'wpSceneNeedDlc')):tx(it.type==='video'||it.playable?'wpTypeVideo':'wpTypeImage');
  return mkC({
    kind:'steam',id,title:tt,badge:bg,pend:pd,unsup:iW?'web':'',tid:idTag||'',fav:fav.has('steam:'+id),
    thumb:it.hasPreview!==false?g.b.buildThumbUrl(c,wp,cfg,'/api/wallpaper/media/steam-thumb/'+encodeURIComponent(id)):'',
    sel:!iW&&((src.kind==='steam'&&S(src.steamId)===id)||(iS&&ui.dlcOk&&g.sc===id)),
    onSel:async()=>{
      if(iW)return void c.toast?.(lt(c,'webUnsupportedToast'),'warn');
      if(iS){if(!ui.dlcChk&&Fn(c?.callDock))await sDlc(false);if(!ui.dlcOk&&Fn(c?.callDock)){if(g.in)return;g.pi=id;g.pt=tt;g.ps=eff;g.sc=g.er='';g.eh=null;g.sr=true;uSt();return;}await apSc(it,eff);return;}
      ui.autoScanTried=false;g.sc='';await cw('select-steam',{workshopId:id,id,slot:eff,autoEnable:true},{skipRefresh:true});g.b.syncActiveSelection?.(c);
    },
    onFav:iW?null:()=>void cw('toggle-favorite',{key:'steam:'+id}),
  },sr);
}
const sG=(wp,cfg,eff,src,fav,sr,list,bId,gId,tK)=>sub(lt(g.c,tK),dv('wp-gallery-grid',list.map((x)=>mkSC(wp,cfg,eff,src,fav,sr,x,'steam-item-'+x.id)),gId),bId,list.length);
function uSt(){
  const box=g.h,c=g.c,br=g.b;if(!box||!c||!br)return;
  const{wp,cfg}=br.getWp(c),eff='dark',src=O(br.getSlotCfg(cfg,eff)?.source)?br.getSlotCfg(cfg,eff).source:{},fav=new Set(A(cfg.library?.favorites)?cfg.library.favorites:[]);
  const its=A(wp.steam?.items)&&wp.steam.items.length?wp.steam.items:br.state.steamItems,sr=Fn(box.closest)?box.closest('.dock-main'):null;
  const lt0=its.filter((x)=>x&&x.type!=='scene'&&x.type!=='web'),scs=its.filter((x)=>x&&x.type==='scene'),wbs=its.filter((x)=>x&&x.type==='web');
  const z1=q(box,'zone-light');
  if(z1){const oL=q(z1,'steam-light-block');unobs(oL);oL?.remove?.();if(lt0.length){const b=sG(wp,cfg,eff,src,fav,sr,lt0,'steam-light-block','steam-light-grid','z1SteamLight'),rc=z1.querySelector?.('[data-dock-section="wp-recent"]');if(rc&&rc.parentNode===z1&&Fn(z1.insertBefore))z1.insertBefore(b,rc);else z1.appendChild(b);}}
  const z2=q(box,'zone-engine');if(!z2)return;
  const bg=q(z2,'engine-status-badge');if(bg){bg.className=br.state.dlcOk?'micro-badge is-ok':'micro-badge is-warn';bg.textContent=lt(c,br.state.dlcOk?'engReady':'engNeed');}
  const st=q(z2,'steam-status');if(st)st.textContent=br.state.steamBusy?tx('wpScanning'):its.length?S(its.length):wp?.steam?.authorized&&wp?.steam?.authorizedRoot?(wp.steam.scanned?'0':tx('wpSteamScan')):'';
  const oG=q(z2,'steam-grid'),oW=q(z2,'steam-web-block');unobs(oG);oG?.remove?.();unobs(oW);oW?.remove?.();
  mntS(z2,eff,src,its);
  if(scs.length)z2.appendChild(dv('wp-gallery-grid',scs.map((x)=>mkSC(wp,cfg,eff,src,fav,sr,x,'steam-item-'+x.id)),'steam-grid'));
  if(wbs.length)z2.appendChild(sG(wp,cfg,eff,src,fav,sr,wbs,'steam-web-block','steam-web-grid','webSectionTitle'));
}
function aSc(){
  const c=g.c,ui=g.b.state,{wp}=g.b.getWp(c),st=wp?.steam;if(!Fn(c?.callWallpaper)||ui.steamBusy)return;
  const rp=S(st?.authorizedRoot||'').trim();if(rp&&ui.autoScanRoot&&ui.autoScanRoot!==rp)ui.autoScanTried=false;
  if(ui.autoScanTried||!(O(st)&&st.authorized&&st.authorizedRoot&&!st.scanned&&!(A(st.items)&&st.items.length)&&!ui.steamItems.length))return;
  ui.autoScanTried=true;ui.autoScanRoot=rp;ui.steamBusy=true;uSt();
  void cw('scan-steam',{},{silentError:true,skipRefresh:true}).then(()=>{ui.steamBusy=false;uSt();c.refresh?.();},()=>{ui.steamBusy=false;uSt();});
}
const onHydrated=(c,br)=>{if(c&&br&&g.h){g.c=c;g.b=br;aSc();}};
function openDlcUninstallModal(c,br){
  if(!c||!br)return;g.c=c;g.b=br;
  const er=dv('dock-form-error'),desc=lt(c,'dlcUninstDesc'),cb=mk('input',{type:'checkbox',checked:false,...td('dlc-purge-prefs')});cb.checked=false;let h=null;
  const kids=[mk('p',{class:'modal-desc',text:desc}),mk('label',{class:'modal-check-row'},[cb,mk('span',{text:lt(c,'dlcUninstPurge')})]),...(Fn(c.switchTab)?[dv('dock-btn-row',[bt('g',lt(c,'dlcOpenAbout'),()=>{try{h?.close?.();}catch{}c.switchTab('system','about');})])]:[]),er];
  const onConfirm=async()=>{
    if(!Fn(c.callDock))return false;br.clearNode(er);
    const fail=(r)=>{const he=r?.humanError,ns=mkEN(he,tx('dock.sys.dlcRemoveFail'));for(const n of ns)er.appendChild(n);c.toast?.(O(he)&&he.what?S(he.what):tx('dock.sys.dlcRemoveFail'),'err');return false;};
    try{
      const r=await c.callDock('dlc-uninstall',{packId:DLC_ID,id:DLC_ID,purgePrefs:!!cb.checked});if(!r||r.ok===false)return fail(r);
      br.state.dlcOk=false;br.state.dlcChk=true;clrPend();weP()?.disposeActive?.();br.onDlcStateChanged?.(c,false);
      c.toast?.(tx('dock.sys.dlcRemoved'),'ok');if(g.h)uSt();c.refresh?.();return true;
    }catch{return fail(null);}
  };
  if(Fn(c.openModal))h=c.openModal({title:lt(c,'dlcUninstTitle'),content:dv('dock-modal-stack',kids),body:desc,confirmText:lt(c,'dlcUninstConfirm'),cancelText:tx('confirmCancel'),danger:true,onConfirm});else void onConfirm();
}
function renderGallery(ct,c,br){
  if(!ct||!c||!br)return;
  rstPl();br.clearNode(ct);g.h=ct;g.c=c;g.b=br;
  const ui=br.state,{wp,cfg}=br.getWp(c),eff='dark',src=O(br.getSlotCfg(cfg,eff)?.source)?br.getSlotCfg(cfg,eff).source:{},fav=new Set(A(cfg.library?.favorites)?cfg.library.favorites:[]);
  const rec=A(cfg.library?.recent)?cfg.library.recent:[],its=A(wp.steam?.items)&&wp.steam.items.length?wp.steam.items:ui.steamItems,sr=Fn(ct.closest)?ct.closest('.dock-main'):null;
  void sDlc(true);
  const saveSrc=async(source)=>{ui.autoScanTried=false;g.sc='';await cw('save-config',{enabled:true,slot:eff,source},{skipRefresh:true});br.syncActiveSelection?.(c);};
  const wC=(w,id)=>mkC({kind:'builtin',id:w.id,title:tx(w.tKey,w.fb),grad:w.grad,thumb:br.buildMasterUrl(wp,cfg,w.id),sel:src.kind==='builtin'&&src.builtinId===w.id,fav:fav.has('builtin:'+w.id),tid:id||'',onSel:()=>void saveSrc({kind:'builtin',builtinId:w.id}),onFav:()=>void cw('toggle-favorite',{key:'builtin:'+w.id})},sr);
  const rC=(x,rm)=>mkC({kind:'recent',id:x.id,path:x.path||'',title:x.name||br.baseName(x.path),thumb:x.kind==='video'?'':br.buildThumbUrl(c,wp,cfg,'/api/wallpaper/media/recent/'+encodeURIComponent(x.id)),badge:tx(x.kind==='video'?'wpTypeVideo':'wpTypeImage'),sel:src.kind==='local'&&br.normPath(src.path||'')===br.normPath(x.path||''),fav:fav.has('recent:'+x.id),tid:rm?'recent-'+x.id:'',onSel:async()=>{ui.autoScanTried=false;g.sc='';await cw('select-recent',{id:x.id,slot:eff,autoEnable:true},{skipRefresh:true});br.syncActiveSelection?.(c);},onFav:()=>void cw('toggle-favorite',{key:'recent:'+x.id}),...(rm?{onRm:()=>void cw('remove-recent',{id:x.id})}:null)},sr);
  const goP=(el)=>{const p=S(el.value||'').trim();if(!p)return void c.toast?.(tx('wpPathPlaceholder'),'warn');void saveSrc({kind:'local',path:p});};
  const pInp=mkInp(src.kind==='local'?S(src.path||''):'',tx('wpPathPlaceholder'),'local-path',goP);
  const rList=ui.localFilter==='favorites'?[...br.GOLDEN_WORLDS.filter((w)=>fav.has('builtin:'+w.id)).map((w)=>wC(w)),...rec.filter((x)=>fav.has('recent:'+x.id)).map((x)=>rC(x,false)),...its.filter((x)=>fav.has('steam:'+x.id)).map((x)=>mkSC(wp,cfg,eff,src,fav,sr,x))]:rec.map((x)=>rC(x,true));
  const z1=mk('section',{class:'dock-group wp-zone wp-zone-light',...td('zone-light')},[
    dv('wp-zone-head',[dv('wp-zone-title-wrap',[mk('h3',{class:'wp-zone-title',text:lt(c,'z1Title')}),mk('p',{class:'wp-zone-sub',text:lt(c,'z1Sub')})])]),
    sub(tx('wpCuratedWorlds'),dv('wp-gallery-grid',br.GOLDEN_WORLDS.map((w)=>wC(w,'world-'+w.id)),'worlds-grid'),{'data-dock-section':'wp-worlds','data-prism-control':'wp.gallery'}),
    sub(tx('wpLocalImport'),[bt('btn-primary wp-pick-primary',tx('wpPickFile'),()=>{g.sc='';void cw('pick-media',{autoEnable:true,slot:eff});},'pick-btn'),mk('details',{class:'wp-path-fold',...td('path-fold')},[mk('summary',{class:'wp-path-fold-summary'},[sp('',tx('wpManualPathToggle')),sp('wp-path-fold-chevron','\u25b8',{'aria-hidden':'true'})]),dv('wp-path-fold-body',[pInp,bt('s',tx('wpApplyPath'),()=>goP(pInp),'apply-path-btn')])])],{'data-dock-section':'wp-local','data-prism-control':'wp.local'}),
    dv('wp-subblock',[dv('group-head',[mk('h4',{class:'wp-subhead-title',text:tx('wpRecentTitle')}),br.makeSeg(c,'recent-filter',ui.localFilter,[['all',tx('wpRecentTitle')],['favorites','\u2605']],(v)=>{ui.localFilter=v;c.refresh?.();},true)]),rList.length?dv('wp-gallery-grid',rList,'recent-grid'):dv('empty-state-muted',null,{text:tx(ui.localFilter==='favorites'?'wpEmptyFav':'wpEmptyRecent')})],{'data-dock-section':'wp-recent','data-prism-control':'wp.recent'}),
  ]);
  const mkSB=(id,tk,lk,fn)=>{const b=bt('s',tx(tk),null,id);b.addEventListener('click',()=>void rBsy(b,tx(lk),fn));return b;};
  let sInp=null;
  const authB=mkSB('steam-authorize','wpSteamAuth','wpAuthorizing',async()=>{ui.autoScanTried=false;await cw('authorize-steam',{path:S(sInp.value||'').trim()});});
  sInp=mkInp(S(cfg.steam?.authorizedRoot||wp.steam?.authorizedRoot||''),'Steam workshop/content/431960...','steam-root',()=>authB.click());
  const dKs=[sInp,dv('dock-btn-row',[mkSB('steam-detect','wpSteamDetect','wpDetecting',async()=>{const r=await cw('detect-steam',{},{skipRefresh:true}),cs=r?.candidates||r?.roots||[];ui.steamCandidates=A(cs)?cs:[];if(!ui.steamCandidates.length)c.toast?.(tx('wpSteamEmpty'),'warn');c.refresh?.();}),authB,mkSB('steam-scan','wpSteamScan','wpScanning',async()=>{ui.autoScanTried=false;ui.steamBusy=true;try{await cw('scan-steam',{});}finally{ui.steamBusy=false;}})])];
  for(const cd of ui.steamCandidates){const rp=typeof cd==='string'?cd:S(cd?.root||cd?.path||'');if(!rp)continue;const u=bt('s',tx('wpSteamAuth'),()=>void rBsy(u,tx('wpAuthorizing'),async(sl)=>{sInp.value=rp;const r=await cw('authorize-steam',{path:rp},{skipRefresh:true});if(r&&r.ok!==false){sl(tx('wpScanning'));await cw('scan-steam',{});}}));dKs.push(dv('ctrl-row',[sp('ctrl-desc',rp,{title:rp}),u]));}
  const col=!!((cfg.steam?.authorized||wp.steam?.authorized||cfg.steam?.authorizedRoot||wp.steam?.authorizedRoot)&&its.length>0&&!ui.steamCandidates.length);
  const dirR=sp('dock-inline-group','');dirR.appendChild(sp('ctrl-desc','','steam-status'));dirR.appendChild(sp('wp-path-fold-chevron','\u25b8',{'aria-hidden':'true'}));
  const z2=mk('section',{class:'dock-group wp-zone wp-zone-engine','data-dock-section':'wp-steam','data-prism-control':'wp.steam',...td('zone-engine')},[
    dv('wp-zone-head',[dv('wp-zone-title-wrap',[mk('h3',{class:'wp-zone-title',text:lt(c,'z2Title')}),mk('p',{class:'wp-zone-sub',text:lt(c,'z2Sub')})]),sp(ui.dlcOk?'micro-badge is-ok':'micro-badge is-warn',lt(c,ui.dlcOk?'engReady':'engNeed'),'engine-status-badge')]),
    mk('details',{class:'wp-steam-dir-fold',...td('steam-dir-fold'),...(col?{}:{open:true})},[mk('summary',{class:'wp-path-fold-summary'},[sp('',lt(c,'steamDirSummary')),dirR]),dv('wp-steam-dir-body',dKs)]),
  ]);
  ct.appendChild(z1);ct.appendChild(z2);uSt();aSc();
}
function openDisableModal(c,br){
  if(!c||!br)return;g.c=c;g.b=br;
  const cb=mk('input',{type:'checkbox',checked:false,...td('disable-clear-cache')}),er=dv('dock-form-error'),desc=tx('wpDisableDesc');
  const onConfirm=async()=>{
    if(!Fn(c.callDock))return false;er.textContent='';
    const fail=(m)=>{const s=S(m||tx('statusOffline'));er.textContent=s;c.toast?.(s,'err');return false;};
    try{const r=await c.callDock('module-disable',{moduleId:'wallpaper',clearCache:!!cb.checked});if(!r||r.ok===false)return fail(r?.error);c.toast?.(tx('statusSaved'),'ok');await c.refresh?.(r.config?{config:r.config,activeTab:'appearance'}:{activeTab:'appearance'});if(c.state?.activeTab!=='appearance')c.switchTab?.('appearance');return true;}catch(e){return fail(e?.message);}
  };
  const ct=dv('dock-modal-stack',[mk('p',{class:'modal-desc',text:desc}),mk('label',{class:'modal-check-row'},[cb,mk('span',{text:tx('wpDisableClearCache')})]),er]);
  if(Fn(c.openModal))c.openModal({title:tx('wpDisableTitle'),content:ct,body:desc,confirmText:tx('wpDisableBtn'),cancelText:tx('confirmCancel'),danger:true,onConfirm});else void onConfirm();
}
function syncFooter(c,br){
  const a=br?.state?.footerEl?.querySelector?.('.dock-footer-actions');if(!a)return;
  const o=q(a,'dlc-manage-btn');if(!br.state.dlcOk)return o?.remove?.();
  const lbl=lt(c,'dlcManageBtn');if(o){o.textContent=lbl;return;}
  g.c=c;g.b=br;const b=bt('g',lbl,()=>openDlcUninstallModal(c,br),'dlc-manage-btn'),d=q(a,'disable-btn');
  if(d&&d.parentNode===a&&Fn(a.insertBefore))a.insertBefore(b,d);else a.appendChild(b);
}
function syncResp(c,r,ui,syncSt){
  if(!O(r))return;
  const t=[r.studioToken,r.config?.studioToken,r.uiToken].find((v)=>typeof v==='string'&&v.trim())?.trim()||'';if(t)ui.studioToken=t;
  if(A(r.items||r.steam?.items))ui.steamItems=r.items||r.steam.items;else if(r.authorizedRoot==='')ui.steamItems=[];
  if(A(r.candidates||r.roots))ui.steamCandidates=r.candidates||r.roots;if(!O(c?.state))return;
  const nx={...(O(c.state.wallpaper)?c.state.wallpaper:null),...(O(r.config)?{...r.config,config:r.config}:null)};
  const st={...(O(nx.steam)?nx.steam:null),...(O(r.steam)?r.steam:null)};
  if(typeof r.authorizedRoot==='string')Object.assign(st,{authorized:!!r.authorizedRoot,authorizedRoot:r.authorizedRoot});
  if(A(r.items))Object.assign(st,{authorized:true,authorizedRoot:r.root||st.authorizedRoot||nx.config?.steam?.authorizedRoot||'',scanned:true,items:r.items});
  if(Object.keys(st).length)nx.steam=st;
  for(const k of['diagnostics','masterAssets','studioBaseUrl','studioPort','serverRunning'])if(r[k]!==undefined)nx[k]=r[k];
  if(t)nx.studioToken=c.state.studioToken=t;c.state.wallpaper=nx;syncSt?.(c,nx);
}
const api=F({I18N,renderGallery,syncActiveSelection,onSlotOrContextChange,disposeActive,isDlcInstalled,openDlcUninstallModal,openDisableModal,onHydrated,syncFooter,syncResp,t:lt});
G.__agPrismDockWpGallery=api;
if(typeof window!=='undefined'&&window&&window!==G)window.__agPrismDockWpGallery=api;
if(typeof module==='object'&&module&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
