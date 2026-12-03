// Obsidian Prism Dock Shell
(function(r,f){
const a=f(r);
if(r)r.__agPrismDock=a;
if(typeof window!=='undefined'&&window&&window!==r)window.__agPrismDock=a;
if(typeof module==='object'&&module.exports)module.exports=a;
})(typeof globalThis!=='undefined'?globalThis:window,function(G){
'use strict';
const F=Object.freeze,U=void 0;
const WIN=typeof window!=='undefined'?window:null,DOC=typeof document!=='undefined'?document:null;
const TABS=F(['appearance','wallpaper','workspace','mascot','ai','system']);
const OTB=F(['wallpaper','mascot','ai']),CTB=new Set(['appearance','workspace','system']);
const SKM=new Set('lang homeMode ripple composer promptStyle sidebar autoPromptCdpRelaunch autoRelaunchOnBareLaunch binding'.split(' '));
const OPEN='data-dock-open',AL='aria-label',CL='is-closed',ACT='is-active';
const FB_CSS=/* CH20_ELIDE_START */':host([data-dock-open="0"]),.prism-dock.is-closed,.dock-backdrop-scrim.is-closed,.dock-modal-layer[hidden]{display:none!important}'/* CH20_ELIDE_END */||'';
const TRIG_CSS_ID='ag-prism-dock-trigger-css';
const TRIG_CSS='[data-testid="pane-titlebar-toolbar"]{display:inline-flex;align-items:center;gap:4px!important}.ag-prism-dock-trigger.ag-prism-dock-trigger[data-testid="ag-prism-dock-trigger"]{appearance:none;display:inline-grid;place-items:center;width:28px;height:28px;padding:0;margin:0;border:0;border-radius:6px!important;background:0 0!important;color:var(--secondary-foreground,var(--muted-foreground));cursor:pointer;flex:none;outline:0;transition:background .12s,color .12s,transform .12s;&:hover{background:#FFFFFF1A!important;color:var(--foreground)}html[data-ag-cs-theme="light"] &:hover{background:#0F172A14!important}&:active{transform:scale(.94)}&:focus-visible{outline:2px solid var(--primary,#669DF6);outline-offset:1px}& svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}}';
const ok=(f)=>{try{return f();}catch{}},gf=(k,w)=>G[k]||(w||WIN)?.[k]||null;
const rq=(k,r,w)=>gf(k,w)||(typeof require==='function'?ok(()=>require(r)):null);
const getHT=(w)=>rq('__agPrismDockHostTrigger','./dock-host-trigger.js',w);
const DFC=rq('__agPrismDockStore','./dock-store.js')?.DEFAULT_CONFIG||/* CH20_ELIDE_START */(()=>{const o={};for(const p of'auto=language themeOverride telemetryModule effortSliderModule hostLocalization;off=thoughtTranslate convRipple sidebarNavFold projectPartitions sidebarStudio autoUpdate permissionIconTone;1=homeRipple homeGlow composerRestyle sidebarRestyle smoothCaret contextMenu showDownloadableContent;0=ignoreReducedMotion sidebarCompact codeLigatures autoArchiveOnExit prismDockPinned;=chatFontCustom codeFontCustom hiddenDockTabs;default=chatFont codeFont uiFontSize;studio=homeLayout placeholderStyle;balanced=performanceMode cornerStyle darkAura;on=effortMemory omniModule;@=palette:obsidian lightPreset:crystal darkAuraStyle:prism motionLevel:ultra targetFps:180 telemetryQuotaMode:compact periodicModelPicker:standard thoughtTrigger:preload mascot:crab logoInk:accent scrollBottomMotion:smooth accentTone:follow ambientIntensity:100 thoughtView:immersive linkTarget:builtin updateChannel:stable themeId:classic userBubbleStyle:classic'.split(';')){const[g,vs]=p.split('=');for(const x of vs.split(' '))if(g==='@'){const[k,v]=x.split(':');o[k]=v;}else o[x]=g==='1'?true:g==='0'?false:g;}return F(o);})()/* CH20_ELIDE_END */;
const isO=(v)=>!!(v&&typeof v==='object'&&!Array.isArray(v));
const isF=(v)=>typeof v==='function',isS=(v)=>typeof v==='string',isB=(v)=>typeof v==='boolean';
const yn=(v)=>(v?'true':'false'),qs=(n,s)=>n?.querySelector?.(s);
const ga=(n,k)=>n?.getAttribute?.(k),ra=(n,k)=>n?.removeAttribute?.(k);
const tog=(n,c,on)=>n?.classList?.toggle?.(c,!!on),cTm=(id)=>id?(ok(()=>clearTimeout(id)),0):0,clrT=(s)=>{for(const id of s)cTm(id);s.clear();};
const isWpOn=(d)=>{const h=d?.documentElement,l=ga(h,'data-ag-wp-live');return ga(h,'data-ag-prism-wallpaper')==='on'||l==='1'||l==='dark';};
const gBdg=(w)=>{const b=rq('__agPrismDockBridges','./dock-bridges.js',w);if(!b)throw new Error('__agPrismDockBridges_unavailable');return b;};
const reg=(w)=>{const m='__agPrismDockModules',s='__agPrismDockSlots',A=Array.isArray;if(!isO(G[m]))G[m]={};if(!A(G[s]))G[s]=[];if(w&&w!==G)ok(()=>{if(!isO(w[m]))w[m]=G[m];if(!A(w[s]))w[s]=G[s];});return{modules:G[m],slots:G[s]};};
const hSet=(raw)=>{const out=new Set();for(const p of(Array.isArray(raw)?raw:String(raw||'').split(','))){const id=String(p||'').trim();if(OTB.includes(id))out.add(id);}return out;};
const normPatch=(p)=>{const o={...p};if(o.palette==='claude')o.palette='warm';if(o.language!==U&&o.lang===U)o.lang=o.language;else if(o.lang!==U&&o.language===U)o.language=o.lang;for(const[k,a]of[['homeLayout','homeMode'],['placeholderStyle','promptStyle']])if(o[k]!==U&&o[a]===U)o[a]=o[k];for(const[k,a]of[['homeRipple','ripple'],['composerRestyle','composer'],['sidebarRestyle','sidebar']])if(isB(o[k])&&o[a]===U)o[a]=o[k]?'on':'off';return o;};
const inEdit=(ev,sr)=>{for(const n of[isF(ev?.composedPath)?ev.composedPath()[0]:null,ev?.target,sr?.activeElement])if(n&&(/^(INPUT|TEXTAREA|SELECT)$/.test(String(n.tagName||'').toUpperCase())||n.isContentEditable||ga(n,'contenteditable')==='true'))return true;return false;};
function createDockShell(io={}){
 let W=io.window||WIN||G,D=io.document||W?.document||DOC;
 const B=gBdg(W),hm=getHT(W),IC=hm?.ICONS,{sa,sas}=B;
 reg(W);B.ensureDockBridge?.(W);
 let dead=0,mnt=0,bound=0,ep=0,sReq=1,wpPre=0,kbIdx=-1,pSR=0,hadTr=0,host=0,sr=0,sty=0,scrim=0,dock=0,tit=0,thB=0,pnB=0,pkB=0,clB=0,qEl=0,cBtn=0,mPill=0,addB=0,main=0,rail=0,tip=0,modL=0,tstL=0,thC=0,rzR=0,tipT=0,clsT=0,qDebT=0,fRT=0,qComp=0,inSS=0,stUnsub=0,rAn=0;
 const getTh=()=>(!thC&&!dead&&D&&(thC=R.tC=ok(()=>gf('__agPrismThemeToggle',W)?.mountForDock?.({W,D,S,sa,patchConfig:pCf,ok,isDead:()=>dead,callWp:cW}))||null),thC);
 const iCss=isS(io.cssText)?io.cssText:'';
 const clns=[],gT=new Set(),tT=new Set(),rBtns=new Map(),dG=new Map(),pSet=new Map(),kEp=new Map(),kPd=new Map();
 const gSt=()=>gf('__agPrismDockStore',W),gUk=()=>gf('__agPrismDockUiKit',W),gB=()=>gf('__agPrismDomBus',W)||gf('__agDomBus',W);
 const dfc=gSt()?.DEFAULT_CONFIG||DFC,cfg0=normPatch({...dfc,...(isO(io.config)?normPatch(io.config):null)});
 let lCfg={...cfg0};
 const S={open:false,pinned:!!cfg0.prismDockPinned,activeTab:TABS.includes(io.tab)?io.tab:'appearance',lastCoreTab:'appearance',activeSubtab:'',highlightSection:'',searchQuery:'',modifiedOnly:false,layout:'overlay',theme:'dark',lang:B.normalizeLang(cfg0.language,D,W),agyDockManaged:!!(io.agyDockManaged||W?.__agPrismAgyDockManaged),hiddenTabs:[...hSet(cfg0.hiddenDockTabs)],modifiedCount:0,dlcEpoch:0,config:cfg0};
 const mem={lastTab:S.activeTab,lSub:{},lastSearchQuery:'',sTop:{}};
 const svM=()=>{mem.lastTab=S.activeTab;mem.lSub[S.activeTab]=S.activeSubtab;mem.lastSearchQuery=S.searchQuery;if(main)mem.sTop[S.activeTab]=main.scrollTop||0;};
 let el=D?B.createEl(D):0;
 const dv=(c,...h)=>el('div',{class:c},...h),bt=(c,a,...h)=>el('button',{type:'button',class:c,...a},...h);
 const ic=(n,z)=>hm?.mkIcon?hm.mkIcon(D,n,z):/* CH20_ELIDE_START */(isF(D.createElementNS)?D.createElementNS('http://www.w3.org/2000/svg','svg'):D.createElement('svg'))/* CH20_ELIDE_END */;
 const t=B.createTranslator(S,{doc:D,win:W}),tabLbl=(i)=>t(i?'tab'+i[0].toUpperCase()+i.slice(1):'dockTitle'),lbl=(b,s)=>sas(b,{title:s,[AL]:s}),empty=(x,e='')=>main.appendChild(dv('dock-empty-state'+e,x));
 const cHd=()=>hSet(S.config.hiddenDockTabs),gSub=(o)=>(isS(o?.subTab)?o.subTab:(isS(o?.subtab)?o.subtab:'')),gFid=(o)=>(isS(o?.fieldId)?o.fieldId:(isS(o?.highlightSection)?o.highlightSection:''));
 const pickRet=()=>{const a=D?.activeElement;if(a&&!host?.contains?.(a)&&a!==D.body)rAn=a;};
 const sH=(p)=>{if(!isO(p))return;ok(()=>W?.__agPrism?.sync?.(p));if(p.userBubbleStyle!==U||p.permissionIconTone!==U)ok(()=>W?.__agPrismVisualAccents?.sync?.(S.config));};
 const cD=async(a,p={})=>{const bEp=ep,r=await B.callDock(a,p,W),okR=r&&r.ok!==false,frc=/^(?:snapshot-restore|config-(?:import|reset(?:-preferences)?))$/.test(a);if(okR&&isO(r.config)&&(frc||/^(?:module-(?:disable|enable|undo)|ai-clear-keys|dlc-set-enabled|config-patch|dock-set-width)$/.test(a))){aCfg(r.config,true,bEp,frc);ht.syncWidth?.();}if(okR&&/^dlc-(?:install|uninstall|import-zip|set-enabled)$/.test(a)){S.dlcState=null;S.dlcEpoch=(S.dlcEpoch||0)+1;}return r;};
 const cW=(a,p={})=>B.callWallpaper(a,p,W);
 const bO={el,t,doc:D,win:W,state:S,defaultConfig:dfc,patchConfig:pCf,toastTimers:tT,isDestroyed:()=>dead};
 const toast=(m,o='info')=>B.showToast(tstL,m,o,bO);
 const shErr=(e,o={})=>B.showHumanError(e,{ctx,...o}),cM=(o)=>B.closeModal?.(modL,o),oM=(o={})=>B.openModal(modL,o,bO);
 const onCln=(fn)=>{if(!isF(fn))return()=>{};clns.push(fn);return()=>{const i=clns.indexOf(fn);if(i>=0)clns.splice(i,1);};};
 const regDG=(tabId,g)=>{if(!isF(g)&&!isF(g?.isDirty))return()=>{};let s=dG.get(tabId);if(!s){s=new Set();dG.set(tabId,s);}s.add(g);return()=>s.delete(g);};
 const aDG=(tab=S.activeTab)=>{const s=dG.get(tab),o=[];if(s)for(const g of s)if(ok(isF(g)?g:g?.isDirty))o.push(g);return o;};
 const isD=()=>aDG().length>0;
 const chkD=(go)=>{const tab=S.activeTab,ds=aDG(tab);if(!ds.length){go?.();return true;}const sv=ds.filter((g)=>isF(g?.save)),drop=(cl)=>{dG.delete(tab);cl?.();go?.();},b={title:t('dirtyLeaveTitle'),body:t('dirtyLeaveDesc')};oM(sv.length?{...b,actions:[{label:t('dirtyLeaveStay'),onClick:(cl)=>cl?.()},{label:t('dirtyLeaveDiscard'),danger:true,onClick:drop},{label:t('aiSaveAndLeave'),primary:true,onClick:async(cl)=>{for(const g of sv)if(!(await g.save()))return false;drop(cl);return true;}}]}:{...b,confirmText:t('dirtyLeaveDiscard'),cancelText:t('dirtyLeaveStay'),danger:true,onConfirm:()=>{drop();return true;}});return false;};
 const cQT=()=>{qDebT=cTm(qDebT);},clrQ=()=>{cQT();kbIdx=-1;S.searchQuery='';mem.lastSearchQuery='';if(qEl)qEl.value='';if(cBtn)cBtn.hidden=true;};
 const sS=()=>{if(inSS||dead)return;const s=gSt();if(!isF(s?.syncFromShell))return;inSS=1;try{ok(()=>s.syncFromShell({config:S.config,themeOverride:S.config.themeOverride,resolvedTheme:S.theme,lang:S.lang}));}finally{inSS=0;}};
 const aCfg=(r,auth=true,bEp=-1,frc=false)=>{if(!isO(r))return null;const n=normPatch(r),out={};for(const[k,v]of Object.entries(n)){if(auth&&((bEp>=0&&(kEp.get(k)||0)>bEp)||(!frc&&kPd.has(k))))continue;S.config[k]=v;out[k]=v;if(auth){lCfg[k]=v;if(frc&&kPd.has(k)){kPd.delete(k);kEp.set(k,++ep);}}}if('prismDockPinned'in out)S.pinned=!!out.prismDockPinned;if(Object.keys(out).length)sS();return out;};
 const gMod=()=>hm?.collectMods?hm.collectMods(S,dfc,SKM,gSt()):[];
 const clrFR=()=>{if(fRT){tT.delete(fRT);fRT=cTm(fRT);}};
 const cTb=()=>{clrFR();main?.querySelectorAll?.('[data-testid="prism-wp-we-slot"]')?.forEach?.((n)=>{const d=n.__agWePropsDispose;if(d){n.__agWePropsDispose=0;ok(d);}});while(clns.length)ok(()=>clns.pop()());clrT(gT);dock?.classList?.remove?.('is-ghosting','has-ghost-anchor');};
 const cCT=()=>{clsT=cTm(clsT);},sAT=()=>{const h=cHd();S.hiddenTabs=[...h];if(!TABS.includes(S.activeTab)||(h.has(S.activeTab)&&!CTB.has(S.activeTab))){S.activeTab=S.lastCoreTab||'appearance';S.activeSubtab='';}if(CTB.has(S.activeTab))S.lastCoreTab=S.activeTab;return h;};
 const hTip=()=>{tipT=cTm(tipT);if(tip){tip.hidden=true;tog(tip,'is-visible',0);}};
 const sTip=(b,x)=>{hTip();if(!S.open||!tip)return;tipT=setTimeout(()=>{tipT=0;if(dead||!S.open||!tip)return;tip.textContent=x;if(tip.style){const r=isF(b.getBoundingClientRect)?b.getBoundingClientRect():0;tip.style.top=`${r?.height?Math.round(r.top+r.height/2):(b.offsetTop||0)+Math.round((b.offsetHeight||32)/2)}px`;tip.style.right=`${r?.width&&W?.innerWidth?Math.max(54,Math.round(W.innerWidth-r.left+8)):56}px`;}tip.hidden=false;tog(tip,'is-visible',1);},120);};
 const tipEv=(gB0,gL)=>({onPointerenter:()=>sTip(gB0(),gL()),onPointerleave:hTip,onFocus:()=>sTip(gB0(),gL()),onBlur:hTip});
 const qA=(f,c)=>c?ok(()=>(isF(W?.cancelAnimationFrame)?W.cancelAnimationFrame:clearTimeout)(f)):(isF(W?.requestAnimationFrame)?W.requestAnimationFrame(f):setTimeout(f,16));
 const eTC=()=>{if(dead||!D)return;let s=D.getElementById?.(TRIG_CSS_ID);if(!s){s=el('style',{id:TRIG_CSS_ID,'data-ag-owned':'1'});(D.head||D.documentElement)?.appendChild?.(s);}if(s.textContent!==TRIG_CSS)s.textContent=TRIG_CSS;};
 const R={W,D,B,S,io,ALL_TABS:TABS,h:0,sc:0,pB:0,tC:0,d:0,el:0,dv,bt,ic,t,tabLbl,hidSet:hSet,gMod,clrQ,reenable,switchTab,setPinned,shErr,empty,reg,qA,eTC,sS,pC:pCf,cW,cD,ts:toast,gS:gSt,uH:()=>uH(),dr:(o)=>draw(o),tg:(o)=>toggle(o),isD,gB,gT:getTh,isO,yn,ok,ra,oA:(n,k,v)=>(v?sa(n,k,v):ra(n,k)),tC0:tog,wO:isWpOn};
 const ht=R.ht=hm?.createDockHostTrigger?hm.createDockHostTrigger(R):/* CH20_ELIDE_START */(()=>{let b=0;const P='ag-prism-overlay-portal',p=()=>D.getElementById?.(P)||qs(D,'#'+P)||(D?.body?D.body.appendChild(el('div',{id:P})):0),lay=()=>{if(!host||!D)return;const a=S.pinned&&(qs(D,'[data-testid="aux-pane-split"]')||qs(D,'[data-testid="overview-panel-host"]')?.parentNode),r=a||p()||D.body,y=a?'pinned':'overlay';S.layout=y;sa(host,'data-dock-layout',y);r&&host.parentNode!==r&&r.appendChild(host);},thm=()=>{S.theme=isWpOn(D)?'dark':(S.config.themeOverride==='light'?'light':'dark');if(host)sas(host,{'data-theme':S.theme,[OPEN]:S.open?'1':'0'});},trig=()=>{const w=qs(D,'[data-testid="pane-titlebar-toolbar"]');if(!dead&&w){if(!b)b=bt('ag-prism-dock-trigger',{'data-testid':'ag-prism-dock-trigger','data-ag-no-i18n':'1',onClick:()=>toggle()},ic('prism',18));const o=qs(w,'[data-testid="toggle-overview-panel"]');o&&o.parentNode===w?w.insertBefore(b,o):w.appendChild(b);return 1;}};return{syncInset:()=>36,lay,thm,setThemeMode:m=>{const nx=m==='toggle'?(S.theme==='dark'?'light':'dark'):m;if(isWpOn(D)&&nx==='light'){const h=D?.documentElement;ra(h,'data-ag-prism-wallpaper');ra(h,'data-ag-wp-live');void cW('save-config',{enabled:false});}pCf({themeOverride:nx});},onThemeSwitch:thm,trig,bindObservers:trig,getTriggerBtn:()=>b,destroy:()=>ok(()=>b?.remove?.())};})()/* CH20_ELIDE_END */;
 const css=()=>{if(!sty)return;const x=gf('__agPrismDockCssText',W),n=isS(x)?x:iCss||FB_CSS;if(sty.textContent!==n)sty.textContent=n;};
 const uH=()=>{const hid=sAT(),tB=ht.getTriggerBtn();sa(dock,'data-active-tab',S.activeTab);if(tit)tit.textContent=tabLbl(S.activeTab)||t('dockTitle');for(const[b,k]of[[thB,'actToggleTheme'],[pkB,'actPeek'],[clB,'actClose'],[tB,'dockTriggerTooltip']])if(b)lbl(b,t(k));if(thB&&IC){const p=qs(thB,'path');if(p)sa(p,'d',IC[S.theme==='light'?'sun':'theme']);}if(qEl){const ph=t('searchPlaceholder');qEl.placeholder=ph;sa(qEl,AL,ph);}if(cBtn){cBtn.hidden=!S.searchQuery;sa(cBtn,AL,t('searchClear'));}const n=gMod().length;S.modifiedCount=n;if(mPill){const l=t('modifiedPill',{n});mPill.textContent=l;sas(mPill,{'data-count':n,title:l,[AL]:l,'aria-pressed':yn(S.modifiedOnly)});tog(mPill,ACT,S.modifiedOnly);tog(mPill,'has-modified',n>0);tog(mPill,'is-hidden',n===0);}for(const[id,b]of rBtns.entries()){const isHid=!CTB.has(id)&&hid.has(id);b.hidden=isHid;tog(b,'is-hidden-module',isHid);const on=!S.searchQuery.trim()&&!S.modifiedOnly&&S.activeTab===id;tog(b,ACT,on);sas(b,{'aria-selected':yn(on),[AL]:tabLbl(id)});}sa(addB,AL,t('railAddTooltip'));};
 function rSl(ct,tabId,section){const{slots}=reg(W);if(!ct||!slots.length)return 0;let c=0;for(const s of slots.filter((x)=>x&&x.tab===tabId&&isF(x.render)&&(section===U||x.section===section)).sort((a,b)=>(+a.order||100)-(+b.order||100))){const sid=String(s.id||`slot-${c}`);if(qs(ct,`[data-dock-slot-id="${sid}"]`))continue;const w=el('div',{class:'dock-slot','data-dock-slot-id':sid,'data-dock-slot-section':s.section||''});ok(()=>{s.render(w,ctx);if(w.childNodes?.length||w.children?.length){ct.appendChild(w);c++;}});}return c;}
 async function reenable(id){const r=await cD('module-enable',{moduleId:id});if(r&&r.ok!==false){if(!isO(r.config)){const n=cHd();n.delete(id);S.config.hiddenDockTabs=OTB.filter((i)=>n.has(i)).join(',');}toast(t('statusSaved'),'ok');clrQ();switchTab(id,'',{force:true});}else shErr(r||{error:'bridge_offline'});}
 const syncKb=(cs)=>{for(let i=0;i<cs.length;i++)tog(cs[i],'is-kb-active',i===kbIdx);if(kbIdx>=0&&cs[kbIdx])ok(()=>cs[kbIdx].scrollIntoView?.({block:'nearest'}));};
 const dS=(q0)=>{kbIdx=-1;hm?.renderSearch?.(R,main,q0);},dM=()=>{hm?.renderModified?.(R,main);};
 const fFd=(raw,cls='is-highlighted')=>hm?.focusFieldIn?hm.focusFieldIn(main,raw,cls,tT,()=>dead,{onBlockedParent:()=>toast(t('searchNeedParent'),'info')}):null;
 const fRty=(raw,cls='is-highlighted')=>{clrFR();if(!raw||dead||!S.open)return null;const tg=fFd(raw,cls);if(tg)return tg;const tab=S.activeTab;fRT=setTimeout(()=>{tT.delete(fRT);fRT=0;if(!dead&&S.open&&S.activeTab===tab)fFd(raw,cls);},80);tT.add(fRT);return null;};
 const lH=()=>{const r=S.highlightSection;if(!r)return;S.highlightSection='';fRty(r,'is-highlighted');};
 const draw=(o={})=>{if(!main||dead||!S.open)return;sAT();const top=o.preserveScroll!==false?main.scrollTop||0:0;cTb();B.clearNode(main);const q=S.searchQuery.trim();if(q)dS(q);else if(S.modifiedOnly)dM();else{const{modules,slots}=reg(W),m=modules[S.activeTab];if(isF(m?.render))try{m.render(main,ctx);}catch(e){empty(B.formatClientHumanError(e,S,D,W).what||B.tx(ctx,'er.gen.w'),' is-error');}else empty(t('searchNoMatch'));for(const s of slots)if(s?.tab===S.activeTab&&isF(s.render))rSl(s.section?(qs(main,`[data-dock-section="${s.section}"]`)||main):main,S.activeTab,s.section);if(S.highlightSection)lH();}if(o.preserveScroll!==false&&top>0)main.scrollTop=top;};
 const chr=()=>{ht.thm();ht.lay();uH();};
 const stlP=(e,r)=>{const{ep:qEp,keys,prev,ap,o}=e,rc=isO(r?.config)?normPatch(r.config):null,okR=!!(r&&r.ok!==false),upd={};let any=0;for(const k of keys){if(kEp.get(k)!==qEp)continue;if(kPd.get(k)===qEp)kPd.delete(k);const has=rc&&(k in rc),v=has?rc[k]:(okR?ap[k]:(k in lCfg?lCfg[k]:prev[k]));if(okR||has)lCfg[k]=v;if(!okR||(has&&!B.eqVal(S.config[k],v))){upd[k]=v;any=1;}}if(okR&&rc)aCfg(rc,true,qEp,false);if(!any)return;aCfg(upd,false);if(okR||o?.syncHost!==false)sH(upd);chr();ht.syncWidth?.();if(S.open&&!isD())draw({preserveScroll:true});if(!okR)shErr((r?.humanError||r?.code||r?.error||r?.offline||r?.timeout)?r:{code:'config_write_failed'});};
 const errO=(e)=>({ok:false,error:String(e?.message||e||'config_write_failed')}),finId=(id,r)=>{const e=pSet.get(+id);if(!e)return 0;pSet.delete(+id);if(e.t)e.t=cTm(e.t);stlP(e,r);return 1;},onSettingRes=(id,res)=>finId(id,res)?true:(pSR?ok(()=>pSR(id,res)):false);
 function pCf(p,o={}){
  if(!isO(p))return;const ap=normPatch(p),ks=Object.keys(p),keys=Object.keys(ap);if(!keys.length)return;
  const prev={};for(const k of keys)prev[k]=S.config[k];
  const sd=W?.__agPrismSetting||W?.__agClaudeStyleSetting,canSd=isF(sd),br0=W?.__agPrismDockBridge,hasBr=isF(W?.__agPrismDockCall)||(isF(br0?.call)&&(!isF(br0.isOnline)||br0.isOnline()));
  if(canSd||hasBr)hadTr=1;const doP=o.persist!==false&&(canSd||hasBr||hadTr),reqEp=doP?++ep:0;
  if(doP)for(const k of keys){kEp.set(k,reqEp);kPd.set(k,reqEp);}
  aCfg(ap,false);if(!doP)for(const k of keys)if(!kPd.has(k))lCfg[k]=ap[k];
  if(o.syncHost!==false)sH(ap);chr();if(S.open&&o.silent!==true&&o.rerender!==false)draw({preserveScroll:true});
  if(!doP)return;const ent={ep:reqEp,keys,prev,ap,o,t:0};
  if(canSd){const id=sReq++;if(pSet.size>32){const k0=pSet.keys().next().value;cTm(pSet.get(k0)?.t);pSet.delete(k0);}ent.t=setTimeout(()=>finId(id,{ok:false,timeout:true,error:'rpc_timeout'}),15000);pSet.set(id,ent);const py=JSON.stringify({id,clientEpoch:reqEp,...(ks.length===1?{key:ks[0],value:p[ks[0]]}:{action:'patch-batch',entries:p})});try{const x=sd(py);if(isF(x?.then))x.then((r)=>isO(r)&&finId(id,r),(e)=>finId(id,errO(e)));}catch(e){finId(id,errO(e));}}
  else if(hasBr)void cD('config-patch',{entries:p}).then((r)=>stlP(ent,r),(e)=>stlP(ent,errO(e)));
  else stlP(ent,{ok:false,offline:true,error:'bridge_offline'});
 }
 const rSc=(tg)=>{const v=mem.sTop[tg];if(!main||!(v>0))return;main.scrollTop=v;if(main.scrollTop<v){const fn=()=>{if(!dead&&S.open&&S.activeTab===tg&&main&&main.scrollTop===0)main.scrollTop=v;};qA(fn);const id=setTimeout(()=>{tT.delete(id);fn();},180);tT.add(id);}};
 function switchTab(id,sub='',o={}){
  const tg=TABS.includes(id)?id:'appearance',rqSub=isS(sub)?sub:'';if(cHd().has(tg)&&!CTB.has(tg)&&!o.force)return false;
  const go=()=>{svM();S.activeTab=tg;if(CTB.has(tg))S.lastCoreTab=tg;S.activeSubtab=rqSub||(mem.lSub[tg]||'');S.highlightSection=isS(o.highlightSection)?o.highlightSection:'';if(!o.keepSearch){clrQ();S.modifiedOnly=false;}mem.lastTab=tg;mem.lSub[tg]=S.activeSubtab;const hadH=Boolean(S.highlightSection);uH();if(S.open){draw({preserveScroll:false});if(!hadH)rSc(tg);}};
  if(!o.force&&isD()){if(tg===S.activeTab&&!S.modifiedOnly&&!S.searchQuery.trim()&&(!rqSub||rqSub===S.activeSubtab)){if(o.highlightSection&&S.open)fRty(o.highlightSection,'is-highlighted');return true;}chkD(go);return false;}
  go();return true;
 }
 function refresh(o={}){if(isO(o.config))aCfg(o.config);sAT();css();chr();ht.syncWidth?.();if(S.open&&(o.force===true||!isD()))draw({preserveScroll:o.preserveScroll!==false});}
 const shuttle={open(o={}){if(dead)return false;const run=()=>{if(o.returnAnchor)rAn=o.returnAnchor;else pickRet();const tg=o.tab||S.activeTab,sub=gSub(o),fid=gFid(o);if(!S.open)open({tab:tg,subtab:sub,highlightSection:fid});else if(o.tab||sub)switchTab(tg,sub,{force:true,highlightSection:fid});if(fid)qA(()=>{if(!dead&&S.open&&S.activeTab===tg){S.highlightSection='';fRty(fid,'prism-shuttle-pulse');}});};if(S.open&&!o.force&&isD()){chkD(run);return false;}run();return true;}};
 const ctx=R.ctx={get doc(){return D;},get shadow(){return sr;},get win(){return W;},get hostEl(){return host;},get lang(){return S.lang;},get slots(){return reg(W).slots;},get store(){return gSt();},get uiKit(){return gUk();},get bridges(){return B;},state:S,get el(){return el;},t,patchConfig:pCf,setThemeMode:(m)=>ht.setThemeMode(m),callDock:cD,callWallpaper:cW,callRepo:(a,p={})=>B.callRepo(a,p,W,S),openModal:oM,closeModal:cM,toast,showHumanError:shErr,disableModuleWithUndo:(o={})=>B.disableModuleWithUndo({ctx,...o}),bindGhostSlider:(r,g,c)=>B.bindGhostSlider(dock,r,g,c,{ghostTimers:gT,tabCleanups:clns,isOpen:()=>S.open,isDestroyed:()=>dead}),renderResetDot:(k,d,c)=>B.renderResetDot(bO,k,d,c),switchTab,refresh,rerender:refresh,renderSlots:rSl,onTabCleanup:onCln,registerDirtyGuard:regDG,checkDirtyLeave:chkD,shuttle,onSubtabChange:(sub)=>{S.activeSubtab=String(sub||'');mem.lSub[S.activeTab]=S.activeSubtab;}};
 const sPk=(on)=>{tog(dock,'is-peeking',on);tog(scrim,'is-peeking',on);},stP=()=>sPk(false),oFl=()=>{uH();draw({preserveScroll:false});},rCl=()=>chkD(()=>close({fromUser:true}));
 const bUi=()=>{
  if(mnt||!D)return;if(!el)el=B.createEl(D);R.el=el;
  host=R.h=el('div',{'data-ag-owned':'1','data-ag-no-i18n':'1','data-ag-prism-ui':'1','data-testid':'ag-prism-dock-host','data-dock-layout':'overlay',[OPEN]:'0'});
  sr=isF(host.attachShadow)?host.attachShadow({mode:'open'}):host;sty=el('style',{'data-ag-prism-dock-style':'1'});css();sr.appendChild(sty);
  scrim=R.sc=el('div',{class:`dock-backdrop-scrim ${CL}`,onClick:()=>S.open&&S.layout!=='pinned'&&rCl()});tit=el('h2',{class:'dock-title'},t('dockTitle'));
  const mkH=(a,i,x,c='head-btn')=>bt(c,{'data-dock-action':a,...x},ic(i,15));
  thB=mkH('theme',S.theme==='light'?'sun':'theme',{onClick:()=>ht.setThemeMode('toggle')});
  pnB=R.pB=mkH('pin','pin',{'aria-pressed':'false',onClick:()=>setPinned(!S.pinned)});
  pkB=mkH('peek','peek',{onPointerdown:()=>sPk(true),onPointerup:stP,onPointercancel:stP,onPointerleave:stP},'head-btn is-peek-btn');
  clB=mkH('close','close',{onClick:rCl});
  const applyQ=(raw)=>{S.searchQuery=String(raw||'');mem.lastSearchQuery=S.searchQuery;if(cBtn)cBtn.hidden=!S.searchQuery;oFl();};
  const schedQ=(raw)=>{const nv=String(raw||'');if(nv.trim()&&isD()){if(qEl)qEl.value=S.searchQuery;chkD(()=>{if(qEl)qEl.value=nv;applyQ(nv);});return;}cQT();qDebT=setTimeout(()=>{qDebT=0;if(!dead)applyQ(nv);},60);};
  qEl=el('input',{type:'search',class:'dock-search-input',onFocus:()=>{if(!S.searchQuery&&isD()){ok(()=>qEl.blur?.());chkD(()=>ok(()=>qEl?.focus?.()));}},onCompositionstart:()=>{qComp=1;},onCompositionend:(e)=>{qComp=0;schedQ(e?.target?.value);},onInput:(e)=>{if(!qComp)schedQ(e?.target?.value);},onKeydown:(e)=>{if(!e||e.isComposing||e.keyCode===229||!S.searchQuery.trim()||!main)return;const cs=Array.from(main.querySelectorAll?.('.dock-search-card')||[]),k=e.key;if(!cs.length)return;if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault?.();kbIdx=k==='ArrowDown'?(kbIdx+1)%cs.length:(kbIdx<=0?cs.length-1:kbIdx-1);syncKb(cs);}else if(k==='Enter'){e.preventDefault?.();const tg=cs[kbIdx>=0?kbIdx:0];isF(tg?.__agRunSearch)?tg.__agRunSearch():tg?.click?.();}}});
  cBtn=bt('dock-search-clear',{hidden:true,onClick:()=>{clrQ();oFl();ok(()=>qEl.focus());}},ic('close',12));
  mPill=bt('modified-pill is-hidden',{'aria-pressed':'false',onClick:()=>{const go=()=>{S.modifiedOnly=!S.modifiedOnly;oFl();};if(!S.modifiedOnly&&isD())chkD(go);else go();}},'0');
  const hd=dv('dock-head',dv('dock-head-top',tit,dv('dock-head-actions',thB,pnB,pkB,clB)),dv('dock-search-wrap',ic('search',14),qEl,cBtn,mPill));
  main=el('div',{class:'dock-main',role:'tabpanel'});tip=el('div',{class:'rail-tooltip',role:'tooltip',hidden:true});
  const topG=dv('rail-top-group'),botG=dv('rail-bottom-group');
  rail=el('nav',{class:'dock-rail',role:'tablist'},topG,botG,tip);rBtns.clear();
  for(const id of TABS){const b=bt('rail-btn',{role:'tab','data-tab':id,onClick:()=>{hTip();switchTab(id);},...tipEv(()=>b,()=>tabLbl(id))},ic(id,17));rBtns.set(id,b);topG.appendChild(b);}
  addB=bt('rail-btn is-add-btn',{'data-dock-action':'add-modules',onClick:()=>{hTip();switchTab('system','modules');},...tipEv(()=>addB,()=>t('railAddTooltip'))},ic('plus',16));botG.appendChild(addB);
  dock=el('aside',{class:`prism-dock ${CL}`,'data-active-tab':S.activeTab,role:'complementary'},hd,main,rail);ht.bindResize?.(dock);
  modL=el('div',{class:'dock-modal-layer',hidden:true});tstL=el('div',{class:'dock-toast-layer','aria-live':'polite'});
  for(const n of[scrim,dock,modL,tstL])sr.appendChild(n);mnt=1;chr();
 };
 const onKey=(e)=>{
  if(dead||!e||e.isComposing||e.keyCode===229)return;
  if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyP'||String(e.key||'').toLowerCase()==='p')){e.preventDefault?.();toggle();return;}
  if(!S.open)return;
  if(e.key==='Escape'||e.code==='Escape'){e.preventDefault?.();if(B.hasOpenModal?.(modL))cM({fromUser:true});else rCl();return;}
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!inEdit(e,sr)&&!B.hasOpenModal?.(modL)){if(e.key==='/'){e.preventDefault?.();chkD(()=>ok(()=>{qEl?.focus?.();qEl?.select?.();}));return;}const inF=sr?.activeElement||(host&&D?.activeElement&&(D.activeElement===host||host.contains?.(D.activeElement)));if(inF&&/^[1-6]$/.test(String(e.key||''))){const h=cHd(),vis=TABS.filter((i)=>CTB.has(i)||!h.has(i)),tg=vis[Number(e.key)-1];if(tg){e.preventDefault?.();switchTab(tg);}}}
 };
 const onRz=()=>{if(dead||!S.open||rzR)return;rzR=qA(()=>{rzR=0;if(!dead)ht.syncInset();});};
 const wE=[['keydown',onKey],['ag-prism-open-dock',(ev)=>!dead&&open(isO(ev?.detail)?ev.detail:{})],['ag-prism-theme-switch',(ev)=>ht.onThemeSwitch(ev)],['resize',onRz],['blur',stP]];
 const setEv=(a)=>{const m=a?'addEventListener':'removeEventListener';if(W&&isF(W[m])){for(const[e,f]of wE)W[m](e,f);bound=a;}};
 const init=()=>{
  if(!D){W=io.window||WIN||G;D=io.document||W?.document||DOC;if(D&&!el)el=B.createEl(D);}
  if(!D||dead)return false;R.W=W;R.D=D;R.el=el;bO.win=W;bO.doc=D;bO.el=el;reg(W);B.ensureDockBridge?.(W);
  if(isF(W?.__agPrismSetting||W?.__agClaudeStyleSetting||W?.__agPrismDockCall))hadTr=1;
  if(W&&W.__agPrismSettingResolve!==onSettingRes){pSR=isF(W.__agPrismSettingResolve)?W.__agPrismSettingResolve:0;ok(()=>{W.__agPrismSettingResolve=onSettingRes;});}
  ok(()=>{G.__agPrismDockShuttle=shuttle;if(W)W.__agPrismDockShuttle=shuttle;});
  if(!stUnsub){const st=gSt();if(isF(st?.subscribe))stUnsub=st.subscribe((_,m)=>{if(!dead&&m?.type==='wallpaper'){uH();if(S.open&&S.modifiedOnly)draw({preserveScroll:true});}});}
  if(!mnt)bUi();if(!bound)setEv(1);ht.bindObservers();return true;
 };
 function open(o={}){
  if(dead||!init())return false;cCT();const hasT=isS(o?.tab)&&TABS.includes(o.tab),sub=gSub(o),fid=gFid(o),tg=hasT?o.tab:S.activeTab;
  if(S.open&&isD()&&!o?.force){if(isB(o?.pinned)){S.pinned=o.pinned;ht.lay();}if(!hasT&&!sub){if(fid)fRty(fid,'is-highlighted');uH();ht.trig();return true;}const okS=switchTab(tg,sub||(mem.lSub[tg]||''),{highlightSection:fid});if(okS)ht.trig();return okS;}
  if(isB(o?.pinned))S.pinned=o.pinned;if(!S.open&&!rAn)pickRet();
  S.open=true;css();ht.thm();ht.lay();ht.syncInset();tog(dock,'is-closing',0);tog(dock,CL,0);tog(dock,'is-open',1);
  const st0=gSt();
  if(!wpPre&&!cHd().has('wallpaper')&&st0&&!st0.getState?.()?.wallpaper?.config?.slots&&isF(W?.__agPrismWallpaperCall)){wpPre=1;void cW('get-state',{}).then((r)=>{if(!dead&&r&&r.ok!==false){st0.setWallpaperState?.(isO(r.config)?{...r.config,config:r.config,...(isO(r.steam)?{steam:r.steam}:null)}:r);uH();}}).catch(()=>{});}
  if(hasT||sub||fid)switchTab(tg,sub||(mem.lSub[tg]||''),{highlightSection:fid,force:true});
  else{const h=cHd();if(TABS.includes(mem.lastTab)&&(CTB.has(mem.lastTab)||!h.has(mem.lastTab)))S.activeTab=mem.lastTab;S.activeSubtab=mem.lSub[S.activeTab]||'';S.searchQuery=mem.lastSearchQuery||'';if(qEl)qEl.value=S.searchQuery;if(cBtn)cBtn.hidden=!S.searchQuery;uH();draw({preserveScroll:false});rSc(S.activeTab);}
  ht.trig();return true;
 }
 function close(o={}){
  if(dead)return false;cCT();const w=S.open;if(w)svM();S.open=false;stP();hTip();cM();cTb();
  tog(scrim,'is-open',0);tog(scrim,CL,1);sa(host,OPEN,'0');sas(ht.getTriggerBtn(),{'aria-expanded':'false',[OPEN]:'0'});
  const hm0=isF(W?.matchMedia),rd=!S.config.ignoreReducedMotion&&hm0&&!!ok(()=>W.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
  tog(dock,'is-open',0);
  if(o?.immediate||!w||!hm0||rd){tog(dock,'is-closing',0);tog(dock,CL,1);}
  else{tog(dock,CL,0);tog(dock,'is-closing',1);clsT=setTimeout(()=>{clsT=0;if(!S.open){tog(dock,'is-closing',0);tog(dock,CL,1);}},220);}
  const ra0=rAn;rAn=0;
  if(!o?.immediate&&o?.restoreFocus!==false&&(ra0||o?.fromUser))ok(()=>(ra0&&ra0.isConnected!==false&&isF(ra0.focus)?ra0:qs(D,'.surface-composer-card [contenteditable], textarea'))?.focus?.());
  return true;
 }
 const toggle=(o)=>(S.open?rCl():open(o));
 function setPinned(p,o={}){const nx=!!p;if(o.persist!==false)pCf({prismDockPinned:nx},{rerender:false});else{S.pinned=nx;S.config.prismDockPinned=nx;if(!kPd.has('prismDockPinned'))lCfg.prismDockPinned=nx;sS();if(mnt)ht.lay();}return S.layout;}
 function sync(cfg){if(dead)return false;if(isO(cfg))aCfg(cfg);if(!init())return false;css();chr();ht.syncWidth?.();ht.trig();if(S.open&&!isD())draw({preserveScroll:true});return true;}
 const getState=()=>({...S,hiddenTabs:[...S.hiddenTabs],destroyed:dead,config:{...S.config}});
 function destroy(){
  if(dead)return;close({immediate:true,restoreFocus:false});dead=R.d=1;cCT();cQT();clrFR();
  if(rzR)qA(rzR,1);rzR=0;if(stUnsub){ok(stUnsub);stUnsub=0;}dG.clear();
  for(const e of pSet.values())cTm(e?.t);pSet.clear();kPd.clear();
  if(W&&W.__agPrismSettingResolve===onSettingRes)ok(()=>{if(pSR)W.__agPrismSettingResolve=pSR;else delete W.__agPrismSettingResolve;});
  clrT(tT);ht.destroy();if(bound)setEv(0);B.disposeWindowRpcs?.(W);
  ok(()=>{if(G.__agPrismDockShuttle===shuttle)delete G.__agPrismDockShuttle;if(W?.__agPrismDockShuttle===shuttle)delete W.__agPrismDockShuttle;});
  ok(()=>{thC?.dispose?.();thC=R.tC=0;host?.remove?.();});host=sr=R.h=R.sc=R.pB=0;mnt=0;
 }
 if(D)init();
 return{open,close,toggle,setPinned,switchTab,sync,destroy,getState,registerDirtyGuard:regDG,checkDirtyLeave:chkD,shuttle,__prismCodeHash:String(G.__agPrismDockCodeHash||''),createDockShell};
}
ok(()=>{const prev=G.__agPrismDock||(WIN?WIN.__agPrismDock:null);if(prev&&isF(prev.destroy))prev.destroy();});
reg(WIN||G);
return createDockShell();
});
