// Obsidian Prism Dock Shell
(function(root,factory){
const api=factory(root);
if(root)root.__agPrismDock=api;
if(typeof window!=='undefined'&&window&&window!==root)window.__agPrismDock=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window,function(G){
'use strict';
const F=Object.freeze,SVG_NS='http://www.w3.org/2000/svg';
const WIN=typeof window!=='undefined'?window:null,DOC=typeof document!=='undefined'?document:null;
const ALL_TABS=F(['appearance','wallpaper','workspace','mascot','ai','system']);
const OPT_TABS=F(['wallpaper','mascot','ai']),CORE_TABS=new Set(['appearance','workspace','system']);
const SKIP_MOD=new Set('lang homeMode ripple composer promptStyle sidebar pollIntervalMs autoPromptCdpRelaunch autoRelaunchOnBareLaunch binding'.split(' '));
const OPEN='data-dock-open',AL='aria-label',CL='is-closed',ACT='is-active';
const unp=(s,fn)=>{const o={};for(const p of s.split(';')){const[g,vs]=p.split('=');fn(o,g,vs);}return o;};
const DEFAULT_CONFIG=F(unp('auto=language themeOverride telemetryModule effortSliderModule hostLocalization;off=thoughtTranslate convRipple sidebarNavFold projectPartitions sidebarStudio autoUpdate;1=homeRipple homeGlow composerRestyle sidebarRestyle smoothCaret contextMenu showDownloadableContent;0=ignoreReducedMotion sidebarCompact codeLigatures autoArchiveOnExit prismDockPinned;=chatFontCustom codeFontCustom hiddenDockTabs;default=chatFont codeFont;studio=homeLayout placeholderStyle;balanced=performanceMode cornerStyle darkAura;on=effortMemory omniModule;@=palette:obsidian lightPreset:crystal darkAuraStyle:prism motionLevel:ultra targetFps:180 telemetryQuotaMode:compact periodicModelPicker:standard thoughtTrigger:preload mascot:crab logoInk:accent scrollBottomMotion:smooth accentTone:follow ambientIntensity:100 thoughtView:immersive linkTarget:builtin updateChannel:stable themeId:classic',(o,g,vs)=>{for(const x of vs.split(' '))if(g==='@'){const[k,v]=x.split(':');o[k]=v;}else o[x]=g==='1'?true:g==='0'?false:g;}));
const keyToTab=(k)=>getHT()?.keyToTab?getHT().keyToTab(k):'system';
const FALLBACK_CSS=':host([data-dock-open="0"]),.prism-dock.is-closed,.dock-backdrop-scrim.is-closed,.dock-modal-layer[hidden]{display:none!important}';
const TRIG_CSS_ID='ag-prism-dock-trigger-css';
const TRIG_CSS='[data-testid="pane-titlebar-toolbar"]{display:inline-flex;align-items:center;gap:4px!important}html[data-ag-cs-style] .ag-prism-dock-trigger[data-testid="ag-prism-dock-trigger"],.ag-prism-dock-trigger[data-testid="ag-prism-dock-trigger"]{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;margin:0;border:0;border-radius:6px!important;background:0 0!important;color:var(--secondary-foreground,var(--muted-foreground));cursor:pointer;flex:none;outline:0;transition:background-color .12s ease,color .12s ease,transform .12s ease;&:hover{background:rgba(255,255,255,.1)!important;color:var(--foreground)}html[data-ag-cs-theme="light"] &:hover{background:rgba(15,23,42,.08)!important}&:active{transform:scale(.94)}&:focus-visible{outline:2px solid var(--primary,#669DF6);outline-offset:1px}& svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}}';
const gf=(k,w)=>G[k]||(w||WIN)?.[k]||null;
const rq=(k,r,w)=>gf(k,w)||(typeof require==='function'?ok(()=>require(r)):null);
const getHT=(w)=>rq('__agPrismDockHostTrigger','./dock-host-trigger.js',w);
const isObj=(v)=>!!(v&&typeof v==='object'&&!Array.isArray(v));
const isFn=(v)=>typeof v==='function',isStr=(v)=>typeof v==='string',isBool=(v)=>typeof v==='boolean';
const yn=(v)=>(v?'true':'false'),qs=(n,s)=>n?.querySelector?.(s),ok=(f)=>{try{return f();}catch{}};
const ga=(n,k)=>n?.getAttribute?.(k),ra=(n,k)=>n?.removeAttribute?.(k);
const sa=(n,k,v)=>{if(n&&isFn(n.getAttribute)&&ga(n,k)!==String(v))n.setAttribute(k,String(v));};
const sas=(n,m)=>{if(n)for(const[k,v]of Object.entries(m))sa(n,k,v);};
const optA=(n,k,v)=>(v?sa(n,k,v):ra(n,k));
const tog=(n,c,on)=>n?.classList?.toggle?.(c,!!on);
const clrT=(s)=>{for(const id of s)ok(()=>clearTimeout(id));s.clear();};
const isWpOn=(d)=>{const h=d?.documentElement,l=ga(h,'data-ag-wp-live');return ga(h,'data-ag-prism-wallpaper')==='on'||l==='1'||l==='dark';};
const getBridges=(w)=>{
  const b=rq('__agPrismDockBridges','./dock-bridges.js',w);
  if(!b)throw new Error('__agPrismDockBridges_unavailable');
  return b;
};
const reg=(w)=>{
  const m='__agPrismDockModules',s='__agPrismDockSlots',A=Array.isArray;
  if(!isObj(G[m]))G[m]={};if(!A(G[s]))G[s]=[];
  if(w&&w!==G)ok(()=>{if(!isObj(w[m]))w[m]=G[m];if(!A(w[s]))w[s]=G[s];});
  return{modules:G[m],slots:G[s]};
};
const hidSet=(raw)=>{
  const out=new Set();
  for(const p of(Array.isArray(raw)?raw:String(raw||'').split(','))){const id=String(p||'').trim();if(OPT_TABS.includes(id))out.add(id);}
  return out;
};
const normPatch=(p)=>{
  const o={...p};
  if(o.palette==='claude')o.palette='warm';
  if(o.language!==void 0&&o.lang===void 0)o.lang=o.language;
  else if(o.lang!==void 0&&o.language===void 0)o.language=o.lang;
  for(const[k,a]of[['homeLayout','homeMode'],['placeholderStyle','promptStyle']])if(o[k]!==void 0&&o[a]===void 0)o[a]=o[k];
  for(const[k,a]of[['homeRipple','ripple'],['composerRestyle','composer'],['sidebarRestyle','sidebar']])if(isBool(o[k])&&o[a]===void 0)o[a]=o[k]?'on':'off';
  return o;
};
const inEdit=(ev,sr)=>{
  for(const n of[isFn(ev?.composedPath)?ev.composedPath()[0]:null,ev?.target,sr?.activeElement]){
    if(!n)continue;
    if(/^(INPUT|TEXTAREA|SELECT)$/.test(String(n.tagName||'').toUpperCase())||n.isContentEditable||ga(n,'contenteditable')==='true')return true;
  }
  return false;
};
function createDockShell(io={}){
  let W=io.window||WIN||G,D=io.document||W?.document||DOC;
  const B=getBridges(W),hm=getHT(W),IC=hm?.ICONS;
  reg(W);B.ensureDockBridge?.(W);
  let dead=0,mnt=0,bound=0,ep=0,host=0,sr=0,sty=0,scrim=0,dock=0,tit=0,thB=0,pnB=0,pkB=0,clB=0,qEl=0,cBtn=0,mPill=0,addB=0,main=0,rail=0,tip=0,modL=0,tstL=0,thC=0,rzR=0,tipT=0,clsT=0,qDebT=0,qComp=0,inSS=0,stUnsub=0,retAnchor=0;
  const getTh=()=>(!thC&&!dead&&D&&(thC=R.tC=ok(()=>gf('__agPrismThemeToggle',W)?.mountForDock?.({W,D,S,sa,patchConfig,ok,isDead:()=>dead,callWp:callWallpaper}))||null),thC);
  const iCss=isStr(io.cssText)?io.cssText:'';
  const clns=[],gT=new Set(),tT=new Set(),rBtns=new Map(),dG=new Map();
  const cfg0={...DEFAULT_CONFIG,...(isObj(io.config)?normPatch(io.config):null)};
  const S={
    open:false,pinned:!!cfg0.prismDockPinned,activeTab:ALL_TABS.includes(io.tab)?io.tab:'appearance',
    lastCoreTab:'appearance',activeSubtab:'',highlightSection:'',searchQuery:'',modifiedOnly:false,layout:'overlay',theme:'dark',
    lang:B.normalizeLang(cfg0.language,D,W),agyDockManaged:!!(io.agyDockManaged||W?.__agPrismAgyDockManaged),
    hiddenTabs:[...hidSet(cfg0.hiddenDockTabs)],modifiedCount:0,dlcEpoch:0,config:cfg0,
  };
  const mem={lastTab:S.activeTab,lastSubTabByTab:{},lastSearchQuery:'',scrollTopByTab:{}};
  const saveMem=()=>{mem.lastTab=S.activeTab;mem.lastSubTabByTab[S.activeTab]=S.activeSubtab;mem.lastSearchQuery=S.searchQuery;if(main)mem.scrollTopByTab[S.activeTab]=main.scrollTop||0;};
  let el=D?B.createEl(D):0;
  const dv=(c,...h)=>el('div',{class:c},...h),bt=(c,a,...h)=>el('button',{type:'button',class:c,...a},...h);
  const ic=(n,z)=>hm?.mkIcon?hm.mkIcon(D,n,z):(isFn(D.createElementNS)?D.createElementNS(SVG_NS,'svg'):D.createElement('svg'));
  const t=B.createTranslator(S,{doc:D,win:W}),tabLbl=(i)=>t(i?'tab'+i[0].toUpperCase()+i.slice(1):'dockTitle'),lbl=(b,s)=>sas(b,{title:s,[AL]:s});
  const empty=(x,e='')=>main.appendChild(dv('dock-empty-state'+e,x));
  const callDock=async(a,p={})=>{
    const r=await B.callDock(a,p,W);
    if(r&&r.ok!==false&&isObj(r.config)&&/^(?:module-disable|module-enable|module-undo|dlc-set-enabled|snapshot-restore|config-import|config-reset|config-reset-preferences|dock-set-width)$/.test(a)){aCfg(r.config);ht.syncWidth?.();}
    if(r&&r.ok!==false&&/^(?:dlc-install|dlc-uninstall|dlc-import-zip|dlc-set-enabled)$/.test(a)){S.dlcState=null;S.dlcEpoch=(S.dlcEpoch||0)+1;}
    return r;
  };
  const callWallpaper=(a,p={})=>B.callWallpaper(a,p,W),callRepo=(a,p={})=>B.callRepo(a,p,W,S);
  const bindGhostSlider=(r,g,c)=>B.bindGhostSlider(dock,r,g,c,{ghostTimers:gT,tabCleanups:clns,isOpen:()=>S.open,isDestroyed:()=>dead});
  const renderResetDot=(k,d,c)=>B.renderResetDot({state:S,el,t,doc:D,defaultConfig:DEFAULT_CONFIG,patchConfig},k,d,c);
  const toast=(m,o='info')=>B.showToast(tstL,m,o,{el,doc:D,toastTimers:tT,isDestroyed:()=>dead});
  const showHumanError=(e,o={})=>B.showHumanError(e,{ctx,...o});
  const disableModuleWithUndo=(o={})=>B.disableModuleWithUndo({ctx,...o});
  const closeModal=()=>B.closeModal?.(modL),openModal=(o={})=>B.openModal(modL,o,{el,t,doc:D,state:S,isDestroyed:()=>dead});
  const onTabCleanup=(fn)=>{if(!isFn(fn))return()=>{};clns.push(fn);return()=>{const i=clns.indexOf(fn);if(i>=0)clns.splice(i,1);};};
  const registerDirtyGuard=(tabId,fn)=>{if(!isFn(fn))return()=>{};let s=dG.get(tabId);if(!s){s=new Set();dG.set(tabId,s);}s.add(fn);return()=>s.delete(fn);};
  const isDirtyNow=()=>{const s=dG.get(S.activeTab);if(!s)return false;for(const fn of s)if(ok(fn))return true;return false;};
  const checkDirtyLeave=(go)=>{if(!isDirtyNow()){go?.();return true;}openModal({title:t('dirtyLeaveTitle'),body:t('dirtyLeaveDesc'),confirmText:t('dirtyLeaveDiscard'),cancelText:t('dirtyLeaveStay'),danger:true,onConfirm:()=>{dG.delete(S.activeTab);go?.();return true;}});return false;};
  const cQT=()=>{if(qDebT){ok(()=>clearTimeout(qDebT));qDebT=0;}};
  const clrQ=()=>{cQT();S.searchQuery='';mem.lastSearchQuery='';if(qEl)qEl.value='';if(cBtn)cBtn.hidden=true;};
  const gRef=(k)=>G[k]||W?.[k]||null,gSt=()=>gRef('__agPrismDockStore'),gUk=()=>gRef('__agPrismDockUiKit'),gB=()=>gRef('__agPrismDomBus')||gRef('__agDomBus');
  const syncStore=()=>{
    if(inSS||dead)return;const s=gSt();if(!isFn(s?.syncFromShell))return;inSS=1;
    try{ok(()=>s.syncFromShell({config:S.config,themeOverride:S.config.themeOverride,resolvedTheme:S.theme,lang:S.lang}));}finally{inSS=0;}
  };
  const aCfg=(r)=>{if(!isObj(r))return null;const n=normPatch(r);S.config={...S.config,...n};if(n.prismDockPinned!==void 0)S.pinned=!!n.prismDockPinned;syncStore();return n;};
  const gMod=()=>hm?.collectMods?hm.collectMods(S,DEFAULT_CONFIG,SKIP_MOD,gSt()):[];
  const cTb=()=>{main?.querySelectorAll?.('[data-testid="prism-wp-we-slot"]')?.forEach?.((n)=>{const d=n.__agWePropsDispose;if(d){n.__agWePropsDispose=0;ok(d);}});while(clns.length)ok(()=>clns.pop()());clrT(gT);dock?.classList?.remove?.('is-ghosting','has-ghost-anchor');};
  const cCT=()=>{if(clsT){ok(()=>clearTimeout(clsT));clsT=0;}};
  const sAT=()=>{const h=hidSet(S.config.hiddenDockTabs);S.hiddenTabs=[...h];if(!ALL_TABS.includes(S.activeTab)||(h.has(S.activeTab)&&!CORE_TABS.has(S.activeTab))){S.activeTab=S.lastCoreTab||'appearance';S.activeSubtab='';}if(CORE_TABS.has(S.activeTab))S.lastCoreTab=S.activeTab;return h;};
  const hTip=()=>{if(tipT){ok(()=>clearTimeout(tipT));tipT=0;}if(tip){tip.hidden=true;tog(tip,'is-visible',0);}};
  const sTip=(b,x)=>{hTip();if(!S.open||!tip)return;tipT=setTimeout(()=>{tipT=0;if(dead||!S.open||!tip)return;tip.textContent=x;if(tip.style){const r=isFn(b.getBoundingClientRect)?b.getBoundingClientRect():0;tip.style.top=`${r?.height?Math.round(r.top+r.height/2):(b.offsetTop||0)+Math.round((b.offsetHeight||32)/2)}px`;tip.style.right=`${r?.width&&W?.innerWidth?Math.max(54,Math.round(W.innerWidth-r.left+8)):56}px`;}tip.hidden=false;tog(tip,'is-visible',1);},120);};
  const tipEv=(gB0,gL)=>({onPointerenter:()=>sTip(gB0(),gL()),onPointerleave:hTip,onFocus:()=>sTip(gB0(),gL()),onBlur:hTip});
  const qA=(f,c)=>c?ok(()=>(isFn(W?.cancelAnimationFrame)?W.cancelAnimationFrame:clearTimeout)(f)):(isFn(W?.requestAnimationFrame)?W.requestAnimationFrame(f):setTimeout(f,16));
  const eTC=()=>{if(dead||!D)return;let s=D.getElementById?.(TRIG_CSS_ID);if(!s){s=el('style',{id:TRIG_CSS_ID,'data-ag-owned':'1'});(D.head||D.documentElement)?.appendChild?.(s);}if(s.textContent!==TRIG_CSS)s.textContent=TRIG_CSS;};
  const R={W,D,B,S,io,h:0,sc:0,pB:0,tC:0,d:0,el:0,bt,ic,t,qA,eTC,sS:syncStore,pC:patchConfig,cW:callWallpaper,cD:callDock,uH:()=>updHead(),dr:(o)=>draw(o),tg:(o)=>toggle(o),gB,gT:getTh,isO:isObj,yn,ok,ra,oA:optA,tC0:tog,wO:isWpOn};
  const ht=(hm?.createDockHostTrigger||hm?.createHostTrigger)?(hm.createDockHostTrigger||hm.createHostTrigger)(R):/* CH20_ELIDE_START */(()=>{let b=0;const p=()=>{let e=D.getElementById?.('ag-prism-overlay-portal')||qs(D,'#ag-prism-overlay-portal');if(!e&&D?.body){e=el('div',{id:'ag-prism-overlay-portal'});D.body.appendChild(e);}return e;},lay=()=>{if(!host||!D)return;const a=S.pinned&&(qs(D,'[data-testid="aux-pane-split"]')||qs(D,'[data-testid="overview-panel-host"]')?.parentNode),r=a||p()||D.body,y=a?'pinned':'overlay';S.layout=y;sa(host,'data-dock-layout',y);r&&host.parentNode!==r&&r.appendChild(host);},thm=()=>{S.theme=isWpOn(D)?'dark':(S.config.themeOverride==='light'?'light':'dark');if(host)sas(host,{'data-theme':S.theme,[OPEN]:S.open?'1':'0'});},trig=()=>{const w=qs(D,'[data-testid="pane-titlebar-toolbar"]');if(!dead&&w){if(!b)b=bt('ag-prism-dock-trigger',{'data-testid':'ag-prism-dock-trigger','data-ag-no-i18n':'1',onClick:()=>toggle()},ic('prism',18));const o=qs(w,'[data-testid="toggle-overview-panel"]');o&&o.parentNode===w?w.insertBefore(b,o):w.appendChild(b);return 1;}};return{syncInset:()=>36,lay,thm,setThemeMode:m=>{const nx=m==='toggle'?(S.theme==='dark'?'light':'dark'):m;if(isWpOn(D)&&nx==='light'){const h=D?.documentElement;ra(h,'data-ag-prism-wallpaper');ra(h,'data-ag-wp-live');void callWallpaper('save-config',{enabled:false});}patchConfig({themeOverride:nx});},onThemeSwitch:thm,trig,bindObservers:trig,getTriggerBtn:()=>b,destroy:()=>ok(()=>b?.remove?.())};})()/* CH20_ELIDE_END */;
  const css=()=>{if(!sty)return;const x=gRef('__agPrismDockCssText'),n=isStr(x)?x:iCss||FALLBACK_CSS;if(sty.textContent!==n)sty.textContent=n;};
  const updHead=()=>{
    const hid=sAT(),tB=ht.getTriggerBtn();
    sa(dock,'data-active-tab',S.activeTab);if(tit)tit.textContent=tabLbl(S.activeTab)||t('dockTitle');
    for(const[b,k]of[[thB,'actToggleTheme'],[pkB,'actPeek'],[clB,'actClose'],[tB,'dockTriggerTooltip']])if(b)lbl(b,t(k));
    if(thB&&IC){const p=qs(thB,'path');if(p)sa(p,'d',IC[S.theme==='light'?'sun':'theme']);}
    if(qEl){const ph=t('searchPlaceholder');qEl.placeholder=ph;sa(qEl,AL,ph);}
    if(cBtn){cBtn.hidden=!S.searchQuery;sa(cBtn,AL,t('searchClear'));}
    const n=gMod().length;S.modifiedCount=n;
    if(mPill){
      const l=t('modifiedPill',{n});mPill.textContent=l;
      sas(mPill,{'data-count':n,title:l,[AL]:l,'aria-pressed':yn(S.modifiedOnly)});
      tog(mPill,ACT,S.modifiedOnly);tog(mPill,'has-modified',n>0);tog(mPill,'is-hidden',n===0);
    }
    for(const[id,b]of rBtns.entries()){
      const isHid=!CORE_TABS.has(id)&&hid.has(id);b.hidden=isHid;tog(b,'is-hidden-module',isHid);
      const on=!S.searchQuery.trim()&&!S.modifiedOnly&&S.activeTab===id;
      tog(b,ACT,on);sas(b,{'aria-selected':yn(on),[AL]:tabLbl(id)});
    }
    sa(addB,AL,t('railAddTooltip'));
  };
  function renderSlots(ct,tabId,section){
    const{slots}=reg(W);if(!ct||!slots.length)return 0;
    let c=0;
    for(const s of slots.filter((x)=>x&&x.tab===tabId&&isFn(x.render)&&(section===void 0||x.section===section)).sort((a,b)=>(+a.order||100)-(+b.order||100))){
      const sid=String(s.id||`slot-${c}`);if(qs(ct,`[data-dock-slot-id="${sid}"]`))continue;
      const w=el('div',{class:'dock-slot','data-dock-slot-id':sid,'data-dock-slot-section':s.section||''});
      ok(()=>{s.render(w,ctx);if(w.childNodes?.length||w.children?.length){ct.appendChild(w);c++;}});
    }
    return c;
  }
  async function reenable(id){
    const r=await callDock('module-enable',{moduleId:id});
    if(r&&r.ok!==false){if(isObj(r.config))aCfg(r.config);else{const n=hidSet(S.config.hiddenDockTabs);n.delete(id);S.config.hiddenDockTabs=OPT_TABS.filter((i)=>n.has(i)).join(',');}toast(t('statusSaved'),'ok');clrQ();switchTab(id,'',{force:true});}else showHumanError(r||{error:'bridge_offline'});
  }
  const dS=(q0)=>{
    const{modules}=reg(W),h=hidSet(S.config.hiddenDockTabs),p=[],q=q0.trim().toLowerCase(),sc='dock-search-card';
    for(const i of ALL_TABS){
      const x=isFn(modules[i]?.getSearchItems)?(modules[i].getSearchItems(ctx)||[]):[];
      if(Array.isArray(x)&&x.length)for(const o of x)if(isObj(o))p.push({...o,tab:o.tab||i,hiddenModule:h.has(o.tab||i)});
      else if(h.has(i))p.push({id:`module-${i}`,tab:i,title:tabLbl(i),desc:t('searchDisabledModule'),keywords:[i,tabLbl(i)],hiddenModule:true});
    }
    const hs=p.filter((o)=>{if(S.agyDockManaged&&o.managedHide)return false;const w=Array.isArray(o.keywords)?o.keywords:isStr(o.keywords)?[o.keywords]:[];return[o.title,o.label,o.desc,o.description,o.key,o.section,o.tab,tabLbl(o.tab),...w].filter(Boolean).join(' ').toLowerCase().includes(q);});
    if(!hs.length)return empty(t('searchNoMatch'));
    const l=dv('dock-search-results');
    for(const o of hs){
      const d=o.desc||o.description;
      l.appendChild(el('div',{class:o.hiddenModule||o.disabled||o.collapsed?`${sc} is-muted`:sc,'data-search-tab':o.tab,'data-search-key':o.key||o.id||'',role:'button',tabindex:'0',onClick:()=>{if(!o.hiddenModule){clrQ();switchTab(o.tab,o.subtab||'',{highlightSection:o.section||o.key||''});}}},
        dv(`${sc}-main`,dv(`${sc}-title`,String(o.title||o.label||o.key||'')),dv(`${sc}-meta`,[tabLbl(o.tab),o.section].filter(Boolean).join(' / ')),d?dv(`${sc}-desc`,String(d)):null),
        o.hiddenModule?bt('dock-reenable-btn',{'data-reenable-module':o.tab,onClick:(e)=>{e?.stopPropagation?.();void reenable(o.tab);}},t('btnReenableModule')):(o.disabled||o.collapsed?el('span',{class:'dock-badge is-muted'},t('searchDisabledModule')):null)));
    }
    main.appendChild(l);
  };
  const fV=(k,v)=>hm?.formatModVal?hm.formatModVal(t,S.lang,tabLbl,k,v):String(v??'');
  const mT=(o)=>hm?.resolveModTitle?hm.resolveModTitle(o,reg(W).modules,ctx,t):o.key;
  const resetWpMod=async(o)=>{
    const fld=o.wpField==='bottomAura'?'advanced.bottomAura':o.key;
    const r=await callWallpaper('reset-optics-field',{field:fld,slotKey:o.slotKey}),st=gSt();
    if(r&&r.ok!==false&&st){
      if(isObj(r.config)||isObj(r.slots))S.wallpaper=st.setWallpaperState(r);
      else{await st.setConfigKey(o.key,o.defVal,ctx);S.wallpaper=st.getState().wallpaper;}
    }else if(r&&r.ok===false)showHumanError(r);
    updHead();if(S.open&&S.modifiedOnly)draw({preserveScroll:true});
  };
  const dM=()=>{
    const x=gMod(),dm='dock-modified-';if(!x.length){empty(t('modifiedFilterEmpty'));return;}
    const l=dv(`${dm}list`);
    for(const o of x){
      const w=mT(o),d=fV(o.key,o.defVal),c=fV(o.key,o.current),rl=`${t('btnResetDefault')}: ${d}`;
      const rb=bt('dock-reset-btn',{title:rl,[AL]:`${t('btnResetDefault')} ${w}`,onClick:()=>{if(o.wpField)void resetWpMod(o);else patchConfig({[o.key]:o.defVal});}},el('span',{class:'dot-icon','aria-hidden':'true'},'\u21ba'));
      sa(rb,'title',rl);l.appendChild(el('div',{class:`${dm}row`,'data-modified-key':o.key},el('div',{class:`${dm}info`,onClick:()=>{S.modifiedOnly=false;switchTab(o.tab,o.subtab||'',{highlightSection:o.key});}},dv(`${dm}key`,w),dv(`${dm}diff`,`${tabLbl(o.tab)} · ${d} \u2192 ${c}`)),rb));
    }
    main.appendChild(l);
  };
  const focusField=(raw,cls='is-highlighted')=>hm?.focusFieldIn?hm.focusFieldIn(main,raw,cls,tT,()=>dead):null;
  const lH=()=>{const r=S.highlightSection;if(!r)return;S.highlightSection='';focusField(r,'is-highlighted');};
  const draw=(o={})=>{
    if(!main||dead||!S.open)return;sAT();
    const top=o.preserveScroll!==false?main.scrollTop||0:0;cTb();
    main.replaceChildren?main.replaceChildren():(main.textContent='');
    const q=S.searchQuery.trim();
    if(q)dS(q);else if(S.modifiedOnly)dM();
    else{
      const{modules,slots}=reg(W),m=modules[S.activeTab];
      if(isFn(m?.render))try{m.render(main,ctx);}catch(e){const he=B.formatClientHumanError?.(ctx,e);empty(he?.what||t('er.gen.w'),' is-error');}else empty(t('searchNoMatch'));
      for(const s of slots)if(s?.tab===S.activeTab&&isFn(s.render))renderSlots(s.section?(qs(main,`[data-dock-section="${s.section}"]`)||main):main,S.activeTab,s.section);
      if(S.highlightSection)lH();
    }
    if(o.preserveScroll!==false&&top>0)main.scrollTop=top;
  };
  const chr=()=>{ht.thm();ht.lay();updHead();};
  function patchConfig(p,o={}){
    if(!isObj(p))return;const ap=aCfg(p),ks=Object.keys(p),sd=W?.__agPrismSetting||W?.__agClaudeStyleSetting;
    if(isFn(sd)&&ks.length&&o.persist!==false)ok(()=>sd(JSON.stringify(ks.length===1?{key:ks[0],value:p[ks[0]],clientEpoch:++ep}:{action:'patch-batch',entries:p,clientEpoch:++ep})));
    if(o.syncHost!==false&&ks.length)ok(()=>W?.__agPrism?.sync?.(ap||p));
    chr();if(S.open&&o.silent!==true&&o.rerender!==false)draw({preserveScroll:true});
  }
  const rSc=(tg)=>{const v=mem.scrollTopByTab[tg];if(!main||!(v>0))return;main.scrollTop=v;if(main.scrollTop<v){const fn=()=>{if(!dead&&S.open&&S.activeTab===tg&&main&&main.scrollTop===0)main.scrollTop=v;};qA(fn);const id=setTimeout(()=>{tT.delete(id);fn();},180);tT.add(id);}};
  function switchTab(id,sub='',o={}){
    const tg=ALL_TABS.includes(id)?id:'appearance';if(hidSet(S.config.hiddenDockTabs).has(tg)&&!CORE_TABS.has(tg)&&!o.force)return false;
    const go=()=>{
      saveMem();
      S.activeTab=tg;if(CORE_TABS.has(tg))S.lastCoreTab=tg;
      S.activeSubtab=isStr(sub)&&sub?sub:(mem.lastSubTabByTab[tg]||'');
      S.highlightSection=isStr(o.highlightSection)?o.highlightSection:'';
      if(!o.keepSearch){clrQ();S.modifiedOnly=false;}
      mem.lastTab=tg;mem.lastSubTabByTab[tg]=S.activeSubtab;
      const hadHighlight=Boolean(S.highlightSection);
      updHead();if(S.open){draw({preserveScroll:false});if(!hadHighlight)rSc(tg);}
    };
    if(!o.force&&tg!==S.activeTab&&isDirtyNow()){checkDirtyLeave(go);return false;}
    go();return true;
  }
  function refresh(o={}){if(isObj(o.config))aCfg(o.config);sAT();css();chr();ht.syncWidth?.();if(S.open)draw({preserveScroll:o.preserveScroll!==false});}
  const shuttle={
    open(o={}){
      if(dead)return false;
      const run=()=>{
        if(o.returnAnchor)retAnchor=o.returnAnchor;
        else if(D?.activeElement&&!host?.contains?.(D.activeElement)&&D.activeElement!==D.body)retAnchor=D.activeElement;
        const sub=isStr(o.subTab)?o.subTab:(isStr(o.subtab)?o.subtab:''),fid=isStr(o.fieldId)?o.fieldId:(isStr(o.highlightSection)?o.highlightSection:'');
        if(!S.open)open({tab:o.tab||S.activeTab,subtab:sub,highlightSection:fid});
        else if(o.tab||sub)switchTab(o.tab||S.activeTab,sub,{force:true,highlightSection:fid});
        if(fid)qA(()=>{if(!dead&&S.open)focusField(fid,'prism-shuttle-pulse');});
      };
      if(S.open&&!o.force&&isDirtyNow()){checkDirtyLeave(run);return false;}
      run();return true;
    },
  };
  const ctx={
    get doc(){return D;},get shadow(){return sr;},get win(){return W;},get hostEl(){return host;},get lang(){return S.lang;},get slots(){return reg(W).slots;},
    get store(){return gSt();},get uiKit(){return gUk();},get bridges(){return B;},state:S,get el(){return el;},t,patchConfig,setThemeMode:(m)=>ht.setThemeMode(m),
    callDock,callWallpaper,callRepo,openModal,closeModal,toast,showHumanError,disableModuleWithUndo,bindGhostSlider,renderResetDot,switchTab,refresh,rerender:refresh,renderSlots,
    onTabCleanup,registerDirtyGuard,checkDirtyLeave,shuttle,onSubtabChange:(sub)=>{S.activeSubtab=String(sub||'');mem.lastSubTabByTab[S.activeTab]=S.activeSubtab;},
  };
  const setPeek=(on)=>{tog(dock,'is-peeking',on);tog(scrim,'is-peeking',on);},stopPeek=()=>setPeek(false),onFilter=()=>{updHead();draw({preserveScroll:false});};
  const buildUi=()=>{
    if(mnt||!D)return;if(!el)el=B.createEl(D);R.el=el;
    host=R.h=el('div',{'data-ag-owned':'1','data-ag-no-i18n':'1','data-ag-prism-ui':'1','data-testid':'ag-prism-dock-host','data-dock-layout':'overlay',[OPEN]:'0'});
    sr=isFn(host.attachShadow)?host.attachShadow({mode:'open'}):host;
    sty=el('style',{'data-ag-prism-dock-style':'1'});css();sr.appendChild(sty);
    scrim=R.sc=el('div',{class:`dock-backdrop-scrim ${CL}`,onClick:()=>{if(S.open&&S.layout!=='pinned')checkDirtyLeave(()=>close({fromUser:true}));}});
    tit=el('h2',{class:'dock-title'},t('dockTitle'));
    const mkH=(a,i,x,c='head-btn')=>bt(c,{'data-dock-action':a,...x},ic(i,15));
    thB=mkH('theme',S.theme==='light'?'sun':'theme',{onClick:()=>{ht.setThemeMode('toggle');}});
    pnB=R.pB=mkH('pin','pin',{'aria-pressed':'false',onClick:()=>setPinned(!S.pinned)});
    pkB=mkH('peek','peek',{onPointerdown:()=>setPeek(true),onPointerup:stopPeek,onPointercancel:stopPeek,onPointerleave:stopPeek},'head-btn is-peek-btn');
    clB=mkH('close','close',{onClick:()=>checkDirtyLeave(()=>close({fromUser:true}))});
    const applyQ=(raw)=>{S.searchQuery=String(raw||'');mem.lastSearchQuery=S.searchQuery;if(cBtn)cBtn.hidden=!S.searchQuery;onFilter();};
    const schedQ=(raw)=>{
      const nv=String(raw||'');
      if(nv.trim()&&isDirtyNow()){if(qEl)qEl.value=S.searchQuery;checkDirtyLeave(()=>{if(qEl)qEl.value=nv;applyQ(nv);});return;}
      cQT();qDebT=setTimeout(()=>{qDebT=0;if(!dead)applyQ(nv);},60);
    };
    qEl=el('input',{type:'search',class:'dock-search-input',onFocus:()=>{if(!S.searchQuery&&isDirtyNow()){ok(()=>qEl.blur?.());checkDirtyLeave(()=>ok(()=>qEl?.focus?.()));}},onCompositionstart:()=>{qComp=1;},onCompositionend:(e)=>{qComp=0;schedQ(e?.target?.value);},onInput:(e)=>{if(!qComp)schedQ(e?.target?.value);}});
    cBtn=bt('dock-search-clear',{hidden:true,onClick:()=>{clrQ();onFilter();ok(()=>qEl.focus());}},ic('close',12));
    mPill=bt('modified-pill is-hidden',{'aria-pressed':'false',onClick:()=>{const go=()=>{S.modifiedOnly=!S.modifiedOnly;onFilter();};if(!S.modifiedOnly&&isDirtyNow())checkDirtyLeave(go);else go();}},'0');
    const hd=dv('dock-head',dv('dock-head-top',tit,dv('dock-head-actions',thB,pnB,pkB,clB)),dv('dock-search-wrap',ic('search',14),qEl,cBtn,mPill));
    main=el('div',{class:'dock-main',role:'tabpanel'});tip=el('div',{class:'rail-tooltip',role:'tooltip',hidden:true});
    const topG=dv('rail-top-group'),botG=dv('rail-bottom-group');
    rail=el('nav',{class:'dock-rail',role:'tablist'},topG,botG,tip);rBtns.clear();
    for(const id of ALL_TABS){const b=bt('rail-btn',{role:'tab','data-tab':id,onClick:()=>{hTip();switchTab(id);},...tipEv(()=>b,()=>tabLbl(id))},ic(id,17));rBtns.set(id,b);topG.appendChild(b);}
    addB=bt('rail-btn is-add-btn',{'data-dock-action':'add-modules',onClick:()=>{hTip();switchTab('system','modules');},...tipEv(()=>addB,()=>t('railAddTooltip'))},ic('plus',16));
    botG.appendChild(addB);
    dock=el('aside',{class:`prism-dock ${CL}`,'data-active-tab':S.activeTab,role:'complementary'},hd,main,rail);
    ht.bindResize?.(dock);
    modL=el('div',{class:'dock-modal-layer',hidden:true});tstL=el('div',{class:'dock-toast-layer','aria-live':'polite'});
    for(const n of[scrim,dock,modL,tstL])sr.appendChild(n);mnt=1;chr();
  };
  const onKey=(e)=>{
    if(dead||!e)return;
    if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyP'||String(e.key||'').toLowerCase()==='p')){e.preventDefault?.();toggle();return;}
    if(!S.open)return;
    if(e.key==='Escape'||e.code==='Escape'){e.preventDefault?.();if(B.hasOpenModal?.(modL))closeModal();else checkDirtyLeave(()=>close({fromUser:true}));return;}
    if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!inEdit(e,sr)&&!B.hasOpenModal?.(modL)){
      if(e.key==='/'){e.preventDefault?.();checkDirtyLeave(()=>ok(()=>{qEl?.focus?.();qEl?.select?.();}));return;}
      const inDockFocus=Boolean(sr?.activeElement||(host&&D?.activeElement&&(D.activeElement===host||host.contains?.(D.activeElement))));
      if(inDockFocus&&/^[1-6]$/.test(String(e.key||''))){const h=hidSet(S.config.hiddenDockTabs),vis=ALL_TABS.filter((i)=>CORE_TABS.has(i)||!h.has(i)),tg=vis[Number(e.key)-1];if(tg){e.preventDefault?.();switchTab(tg);}}
    }
  };
  const onOE=(ev)=>{if(!dead)open(isObj(ev?.detail)?ev.detail:{});},onTS=(ev)=>ht.onThemeSwitch(ev);
  const onRz=()=>{if(dead||!S.open||rzR)return;rzR=qA(()=>{rzR=0;if(!dead)ht.syncInset();});};
  const wE=[['keydown',onKey],['ag-prism-open-dock',onOE],['ag-prism-theme-switch',onTS],['resize',onRz],['blur',stopPeek]];
  const setEv=(a)=>{const m=a?'addEventListener':'removeEventListener';if(W&&isFn(W[m])){for(const[e,f]of wE)W[m](e,f);bound=a;}};
  const init=()=>{
    if(!D){W=io.window||WIN||G;D=io.document||W?.document||DOC;if(D&&!el)el=B.createEl(D);}
    if(!D||dead)return false;R.W=W;R.D=D;R.el=el;reg(W);B.ensureDockBridge?.(W);
    ok(()=>{G.__agPrismDockShuttle=shuttle;if(W)W.__agPrismDockShuttle=shuttle;});
    if(!stUnsub){const st=gSt();if(isFn(st?.subscribe))stUnsub=st.subscribe((_,m)=>{if(!dead&&m?.type==='wallpaper'){updHead();if(S.open&&S.modifiedOnly)draw({preserveScroll:true});}});}
    if(!mnt)buildUi();if(!bound)setEv(1);ht.bindObservers();return true;
  };
  function open(o={}){
    if(dead||!init())return false;cCT();if(isBool(o?.pinned))S.pinned=o.pinned;
    if(!S.open&&!retAnchor&&D?.activeElement&&!host?.contains?.(D.activeElement)&&D.activeElement!==D.body)retAnchor=D.activeElement;
    S.open=true;css();ht.thm();ht.lay();ht.syncInset();tog(dock,'is-closing',0);tog(dock,CL,0);tog(dock,'is-open',1);
    const hasT=isStr(o?.tab)&&ALL_TABS.includes(o.tab),sub=isStr(o?.subTab)?o.subTab:(isStr(o?.subtab)?o.subtab:'');
    if(hasT)switchTab(o.tab,sub||(mem.lastSubTabByTab[o.tab]||''),{highlightSection:o.highlightSection||o.fieldId||'',force:true});
    else{
      const h=hidSet(S.config.hiddenDockTabs);
      if(ALL_TABS.includes(mem.lastTab)&&(CORE_TABS.has(mem.lastTab)||!h.has(mem.lastTab)))S.activeTab=mem.lastTab;
      S.activeSubtab=mem.lastSubTabByTab[S.activeTab]||'';
      S.searchQuery=mem.lastSearchQuery||'';if(qEl)qEl.value=S.searchQuery;if(cBtn)cBtn.hidden=!S.searchQuery;
      updHead();draw({preserveScroll:false});
      rSc(S.activeTab);
    }
    ht.trig();return true;
  }
  function close(o={}){
    if(dead)return false;cCT();const w=S.open;if(w)saveMem();S.open=false;stopPeek();hTip();closeModal();cTb();
    tog(scrim,'is-open',0);tog(scrim,CL,1);sa(host,OPEN,'0');sas(ht.getTriggerBtn(),{'aria-expanded':'false',[OPEN]:'0'});
    const hm0=isFn(W?.matchMedia),rd=!S.config.ignoreReducedMotion&&hm0&&!!ok(()=>W.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
    if(o?.immediate||!w||!hm0||rd){tog(dock,'is-open',0);tog(dock,'is-closing',0);tog(dock,CL,1);}
    else{tog(dock,'is-open',0);tog(dock,CL,0);tog(dock,'is-closing',1);clsT=setTimeout(()=>{clsT=0;if(!S.open){tog(dock,'is-closing',0);tog(dock,CL,1);}},220);}
    const ra0=retAnchor;retAnchor=0;
    if(!o?.immediate&&o?.restoreFocus!==false&&(ra0||o?.fromUser))ok(()=>(ra0&&ra0.isConnected!==false&&isFn(ra0.focus)?ra0:qs(D,'.surface-composer-card [contenteditable], textarea'))?.focus?.());
    return true;
  }
  const toggle=(o)=>(S.open?checkDirtyLeave(()=>close({fromUser:true})):open(o));
  function setPinned(p,o={}){S.pinned=!!p;S.config.prismDockPinned=S.pinned;if(mnt)ht.lay();if(o.persist!==false)patchConfig({prismDockPinned:S.pinned},{rerender:false});return S.layout;}
  function sync(cfg){if(dead)return false;if(isObj(cfg))aCfg(cfg);if(!init())return false;css();chr();ht.syncWidth?.();ht.trig();if(S.open)draw({preserveScroll:true});return true;}
  const getState=()=>({...S,hiddenTabs:[...S.hiddenTabs],destroyed:dead,config:{...S.config}});
  function destroy(){
    if(dead)return;close({immediate:true,restoreFocus:false});dead=R.d=1;cCT();cQT();
    if(rzR)qA(rzR,1);rzR=0;if(stUnsub){ok(stUnsub);stUnsub=0;}dG.clear();
    clrT(tT);ht.destroy();if(bound)setEv(0);B.disposeWindowRpcs?.(W);
    ok(()=>{if(G.__agPrismDockShuttle===shuttle)delete G.__agPrismDockShuttle;if(W?.__agPrismDockShuttle===shuttle)delete W.__agPrismDockShuttle;});
    ok(()=>{thC?.dispose?.();thC=R.tC=0;host?.remove?.();});host=sr=R.h=R.sc=R.pB=0;mnt=0;
  }
  if(D)init();
  return{open,close,toggle,setPinned,switchTab,sync,destroy,getState,registerDirtyGuard,checkDirtyLeave,shuttle,__prismCodeHash:String(G.__agPrismDockCodeHash||''),createDockShell};
}
ok(()=>{const prev=G.__agPrismDock||(WIN?WIN.__agPrismDock:null);if(prev&&isFn(prev.destroy))prev.destroy();});
reg(WIN||G);
return createDockShell();
});
