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
const fill=(v,ks)=>Object.fromEntries(ks.split(' ').map((k)=>[k,v]));
const DEFAULT_CONFIG=F({
  ...fill('auto','language themeOverride telemetryModule effortSliderModule hostLocalization'),
  ...fill('off','thoughtTranslate convRipple sidebarNavFold projectPartitions sidebarStudio autoUpdate'),
  ...fill(true,'homeRipple homeGlow composerRestyle sidebarRestyle smoothCaret contextMenu showDownloadableContent'),
  ...fill(false,'ignoreReducedMotion sidebarCompact codeLigatures autoArchiveOnExit prismDockPinned'),
  ...fill('','chatFontCustom codeFontCustom hiddenDockTabs'),...fill('default','chatFont codeFont'),
  ...fill('studio','homeLayout placeholderStyle'),...fill('balanced','performanceMode cornerStyle darkAura'),
  ...fill('on','effortMemory omniModule'),
  palette:'obsidian',lightPreset:'crystal',darkAuraStyle:'prism',motionLevel:'ultra',targetFps:'180',
  telemetryQuotaMode:'compact',periodicModelPicker:'standard',thoughtTrigger:'preload',mascot:'crab',
  logoInk:'accent',scrollBottomMotion:'smooth',accentTone:'follow',ambientIntensity:'100',
  thoughtView:'immersive',linkTarget:'builtin',updateChannel:'stable',themeId:'classic',
});
const keyToTab=(k)=>(k==='mascot'?'mascot':k.startsWith('thought')?'ai'
  :/^(?:palette|theme|light|dark|motion|accent|corner|chatFont|codeFont|codeLig|ambient|logoInk|home|convRipple)/.test(k)?'appearance'
  :/^(?:telemetry|effort|periodic|composer|placeholder|sidebar|project|smoothCaret|scrollBottom|contextMenu|omni|linkTarget)/.test(k)?'workspace':'system');
const cap=(s)=>s[0].toUpperCase()+s.slice(1),pmap=(p,ks)=>Object.fromEntries(ks.split(' ').map((x)=>{const[k,v]=x.split(':');return[k,p+(v||cap(k))];}));
const KEY_I18N=F({
  ...pmap('app','themeId palette darkAuraStyle darkAura lightPreset accentTone cornerStyle logoInk chatFont chatFontCustom codeFont codeFontCustom homeLayout homeGlow homeRipple convRipple motionLevel codeLigatures ignoreReducedMotion themeOverride:ThemeMode ambientIntensity:Ambient performanceMode:PerfMode targetFps:TargetFps'),
  ...pmap('ws','effortMemory composerRestyle placeholderStyle smoothCaret sidebarRestyle sidebarCompact sidebarNavFold projectPartitions omniModule linkTarget sidebarStudio contextMenu telemetryModule:TelModule telemetryQuotaMode:TelQuota periodicModelPicker:PickerMode effortSliderModule:EffortModule scrollBottomMotion:ScrollMotion'),
  language:'sysLanguage',mascot:'masGrpRoster',thoughtTranslate:'aiThoughtMode',thoughtTrigger:'aiThoughtTrigger',
  thoughtView:'aiThoughtView',hostLocalization:'sysHostLoc',autoArchiveOnExit:'sysAutoArchive',
  autoUpdate:'dock.sys.autoUpdate',updateChannel:'dock.sys.updateChannel',showDownloadableContent:'sysShowDlc',
  prismDockPinned:'actPin',hiddenDockTabs:'sysModulesTitle',
});
const VAL_I18N=F({
  ...Object.fromEntries('warm host prism neon subtle vivid follow cobalt iris amber mono sharp soft accent custom studio full ultra native obsidian:obs balanced:bal crystal:crys alabaster:alab foreground:fg default:def system-sans:sysSans medium:med performance:perf quality:qual'.split(' ').map((x)=>{const[k,v]=x.split(':');return[k,'ao.'+(v||k)];})),
  dark:'appThemeDark',light:'appThemeLight',melt:'wpStageMelt',island:'wpStageIsland',aperture:'wpStageAperture',
  editorial:'wpMoodEditorial',focus:'wpMoodFocus',cover:'wpFitCover',contain:'wpFitContain',
  keyboard3d:'wsPicker3d',crab:'masCrab',minis:'masMinis',quad:'masQuad','quad-minis':'masQuadMinis',
  machine:'aiThoughtMachine',ai:'aiThoughtLlm',llm:'aiThoughtLlm',preload:'dock.ai.preload',expand:'dock.ai.expand',
  bilingual:'dock.ai.bilingual',stable:'dock.sys.channelStable',beta:'dock.sys.channelBeta',
});
const VAL_9LOC=F({
  compact:['紧凑','精簡','Compact','コンパクト','간략','Compacto','Compact','Kompakt','Kompakt'],
  both:['双槽','雙槽','Both','両方','모두','Ambas','Les deux','Beide','İkisi'],
  builtin:['内置面板','內建面板','Side Pane','右パネル','사이드 패널','Panel lateral','Panneau latéral','Seitenpanel','Yan Panel'],
  external:['浏览器','瀏覽器','External','外部','외부','Externo','Externe','Extern','Harici'],
  smooth:['顺滑','順滑','Smooth','スムーズ','부드럽게','Suave','Fluide','Sanft','Akıcı'],
  instant:['瞬移','瞬移','Instant','即時','즉시','Instantáneo','Instantané','Sofort','Anlık'],
});
const LOC_IDX=F({'zh-CN':0,'zh-TW':1,en:2,ja:3,ko:4,es:5,fr:6,de:7,tr:8});
const LANG_NAMES=F({'zh-CN':'简体中文','zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어',es:'Español',fr:'Français',de:'Deutsch',tr:'Türkçe'});
const FALLBACK_CSS=':host([data-dock-open="0"]),.prism-dock.is-closed,.dock-backdrop-scrim.is-closed,.dock-modal-layer[hidden]{display:none!important}.dock-backdrop-scrim,.prism-dock{position:fixed;pointer-events:auto}.dock-backdrop-scrim{inset:0}.prism-dock{top:0;right:0;bottom:0;display:flex}.rail-tooltip[hidden]{display:none}';
const ICONS=F({
  prism:'M12 4.2L3.2 19.8h17.6L12 4.2z|M12 4.2v15.6|M7.6 12h8.8',theme:'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 3v3m0 12v3M3 12h3m12 0h3M6 6l1.5 1.5m9 9L18 18m0-12-1.5 1.5M7.5 16.5 6 18',
  pin:'M12 17v5|M9 11V4h6v7l2 2v2H7v-2l2-2z',close:'M18 6L6 18|M6 6l12 12',plus:'M12 5v14|M5 12h14',
  peek:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z|M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.35-4.35',
  appearance:'M12 3a9 9 0 1 0 0 18 2.5 2.5 0 0 0 2.5-2.5c0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5a2 2 0 0 1 2-2H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5z',
  wallpaper:'M3 5h18v14H3z|M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z|M21 15l-5-5L5 19',
  workspace:'M3 4h18v16H3z|M9 4v16|M9 12h12',system:'M4 7h16|M4 17h16|M9 4v6|M15 14v6',
  mascot:'M12 19c4.5 0 7-2.6 7-6s-2.5-6-7-6-7 2.6-7 6 2.5 6 7 6z|M9.5 12h.01|M14.5 12h.01|M5 10L3 7|M19 10l2-3',
  ai:'M12 3l1.8 4.8L19 9.5l-4.2 2.9L16 18l-4-2.8L8 18l1.2-5.6L5 9.5l5.2-1.7L12 3z',
});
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
  let b=G.__agPrismDockBridges||w?.__agPrismDockBridges;
  if(!b&&typeof require==='function')ok(()=>{b=require('./dock-bridges.js');});
  if(!b)throw new Error('__agPrismDockBridges_unavailable');
  return b;
};
const reg=(w)=>{
  if(!isObj(G.__agPrismDockModules))G.__agPrismDockModules={};
  if(!Array.isArray(G.__agPrismDockSlots))G.__agPrismDockSlots=[];
  if(w&&w!==G)ok(()=>{if(!isObj(w.__agPrismDockModules))w.__agPrismDockModules=G.__agPrismDockModules;if(!Array.isArray(w.__agPrismDockSlots))w.__agPrismDockSlots=G.__agPrismDockSlots;});
  return{modules:G.__agPrismDockModules,slots:G.__agPrismDockSlots};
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
const mkIcon=(D,name,sz=16)=>{
  const mk=(tag)=>(isFn(D.createElementNS)?D.createElementNS(SVG_NS,tag):D.createElement(tag));
  const svg=mk('svg');
  sas(svg,{viewBox:'0 0 24 24',width:sz,height:sz,fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
  for(const d of(ICONS[name]||ICONS.prism).split('|')){const p=mk('path');p.setAttribute('d',d);svg.appendChild(p);}
  return svg;
};
const getPortal=(D)=>{
  if(!D?.body)return null;
  let p=D.getElementById?.('ag-prism-overlay-portal')||qs(D,'#ag-prism-overlay-portal');
  if(!p){
    p=D.createElement('div');p.id='ag-prism-overlay-portal';
    sas(p,{'data-ag-owned':'1','data-ag-no-i18n':'1',translate:'no','data-no-translate':'true'});
    if(p.style)p.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9990;contain:layout style';
    D.body.appendChild(p);
  }
  return p;
};

function createDockShell(io={}){
  let W=io.window||WIN||G,D=io.document||W?.document||DOC;
  const B=getBridges(W);
  reg(W);B.ensureDockBridge?.(W);
  let dead=false,mnt=false,bound=false,epoch=0;
  let host=null,sr=null,sty=null,scrim=null,dock=null;
  let tit=null,thB=null,pnB=null,pkB=null,clB=null;
  let qEl=null,cBtn=null,mPill=null,addB=null;
  let main=null,rail=null,tip=null,modL=null,tstL=null;
  let trB=null,thC=null,obs=null,thObs=null,unTrig=null,unTh=null,raf=0,rzRaf=0,tWait=false,tipT=0,closeT=0,inStoreSync=false;
  const getTh=()=>(!thC&&!dead&&D&&(thC=ok(()=>(G.__agPrismThemeToggle||W?.__agPrismThemeToggle)?.mountForDock?.({W,D,S,sa,patchConfig,ok,isDead:()=>dead,callWp:callWallpaper}))||null),thC);
  const iCss=isStr(io.cssText)?io.cssText:'';
  const clns=[],gT=new Set(),tT=new Set(),rBtns=new Map();
  const cfg0={...DEFAULT_CONFIG,...(isObj(io.config)?normPatch(io.config):null)};
  const S={
    open:false,pinned:!!cfg0.prismDockPinned,
    activeTab:ALL_TABS.includes(io.tab)?io.tab:'appearance',
    activeSubtab:'',highlightSection:'',searchQuery:'',modifiedOnly:false,
    layout:'overlay',theme:'dark',lang:B.normalizeLang(cfg0.language,D,W),
    agyDockManaged:!!(io.agyDockManaged||W?.__agPrismAgyDockManaged),
    hiddenTabs:[...hidSet(cfg0.hiddenDockTabs)],modifiedCount:0,dlcEpoch:0,config:cfg0,
  };
  let el=D?B.createEl(D):null;
  const dv=(c,...ch)=>el('div',{class:c},...ch);
  const bt=(c,a,...ch)=>el('button',{type:'button',class:c,...a},...ch);
  const ic=(n,sz)=>mkIcon(D,n,sz);
  const t=B.createTranslator(S,{doc:D,win:W});
  const tabLbl=(id)=>t(id?'tab'+id[0].toUpperCase()+id.slice(1):'dockTitle');
  const lbl=(b,s)=>sas(b,{title:s,[AL]:s});
  const empty=(txt,ex='')=>main.appendChild(dv('dock-empty-state'+ex,txt));
  const callDock=async(a,p={})=>{
    const r=await B.callDock(a,p,W);
    if(r&&r.ok!==false&&isObj(r.config)&&(a==='module-disable'||a==='module-enable'||a==='snapshot-restore'||a==='config-import'))applyCfg(r.config);
    if(r&&r.ok!==false&&(a==='dlc-install'||a==='dlc-uninstall'||a==='dlc-import-zip')){S.dlcState=null;S.dlcEpoch=(S.dlcEpoch||0)+1;}
    return r;
  };
  const callWallpaper=(a,p={})=>B.callWallpaper(a,p,W);
  const callRepo=(a,p={})=>B.callRepo(a,p,W,S);
  const bindGhostSlider=(r,g,cb)=>B.bindGhostSlider(dock,r,g,cb,{ghostTimers:gT,tabCleanups:clns,isOpen:()=>S.open,isDestroyed:()=>dead});
  const renderResetDot=(k,def,cb)=>B.renderResetDot({state:S,el,t,doc:D,defaultConfig:DEFAULT_CONFIG,patchConfig},k,def,cb);
  const toast=(m,tone='info')=>B.showToast(tstL,m,tone,{el,doc:D,toastTimers:tT,isDestroyed:()=>dead});
  const closeModal=()=>B.closeModal?.(modL);
  const openModal=(o={})=>B.openModal(modL,o,{el,t,doc:D,state:S,isDestroyed:()=>dead});
  const clrQ=()=>{S.searchQuery='';if(qEl)qEl.value='';if(cBtn)cBtn.hidden=true;};

  const gRef=(k)=>G[k]||W?.[k]||null;
  const getStore=()=>gRef('__agPrismDockStore'),getUiKit=()=>gRef('__agPrismDockUiKit'),getBus=()=>gRef('__agPrismDomBus')||gRef('__agDomBus');
  const syncStore=()=>{
    if(inStoreSync||dead)return;
    const st=getStore();
    if(!isFn(st?.syncFromShell))return;
    inStoreSync=true;
    try{ok(()=>st.syncFromShell({config:S.config,themeOverride:S.config.themeOverride,resolvedTheme:S.theme,lang:S.lang}));}
    finally{inStoreSync=false;}
  };
  const applyCfg=(raw)=>{
    if(!isObj(raw))return null;
    const n=normPatch(raw);S.config={...S.config,...n};
    if(n.prismDockPinned!==void 0)S.pinned=!!n.prismDockPinned;
    syncStore();
    return n;
  };
  const getMod=()=>{
    const out=[];
    for(const[k,defVal]of Object.entries(DEFAULT_CONFIG)){
      if(SKIP_MOD.has(k))continue;
      const cur=S.config[k];
      if(cur!==void 0&&cur!==defVal)out.push({key:k,current:cur,defVal,tab:keyToTab(k)});
    }
    return out;
  };
  const clrTab=()=>{main?.querySelectorAll?.('[data-testid="prism-wp-we-slot"]')?.forEach?.((n)=>{const d=n.__agWePropsDispose;if(d){n.__agWePropsDispose=null;ok(d);}});while(clns.length)ok(()=>clns.pop()());clrT(gT);dock?.classList?.remove?.('is-ghosting','has-ghost-anchor');};
  const clrCloseT=()=>{if(closeT){ok(()=>clearTimeout(closeT));closeT=0;}};
  const syncActiveTab=()=>{
    const hid=hidSet(S.config.hiddenDockTabs);S.hiddenTabs=[...hid];
    if(!ALL_TABS.includes(S.activeTab)||(hid.has(S.activeTab)&&!CORE_TABS.has(S.activeTab))){S.activeTab='appearance';S.activeSubtab='';}
    return hid;
  };
  const hideTip=()=>{if(tipT){ok(()=>clearTimeout(tipT));tipT=0;}if(tip){tip.hidden=true;tog(tip,'is-visible',0);}};
  const showTip=(btn,text)=>{
    hideTip();
    if(!S.open||!tip)return;
    tipT=setTimeout(()=>{
      tipT=0;if(dead||!S.open||!tip)return;
      tip.textContent=text;
      if(tip.style){
        const r=isFn(btn.getBoundingClientRect)?btn.getBoundingClientRect():null;
        tip.style.top=`${r?.height?Math.round(r.top+r.height/2):(btn.offsetTop||0)+Math.round((btn.offsetHeight||32)/2)}px`;
        tip.style.right=`${r?.width&&W?.innerWidth?Math.max(54,Math.round(W.innerWidth-r.left+8)):56}px`;
      }
      tip.hidden=false;tog(tip,'is-visible',1);
    },120);
  };
  const tipEv=(gB,gL)=>({onPointerenter:()=>showTip(gB(),gL()),onPointerleave:hideTip,onFocus:()=>showTip(gB(),gL()),onBlur:hideTip});
  const isMac=()=>{
    const nav=W?.navigator,p=String(nav?.userAgentData?.platform||nav?.platform||nav?.userAgent||'');
    return /mac|darwin/i.test(p)&&!/win/i.test(p);
  };
  const measureTitlebarInset=()=>{
    if(isMac())return 0;
    if(D){
      for(const sel of['[data-testid="pane-titlebar-toolbar"]','.agy-inset-shell > div.absolute.right-0','[data-testid="title-menu-bar"]']){
        const n=qs(D,sel);
        if(!n||!isFn(n.getBoundingClientRect))continue;
        const r=ok(()=>n.getBoundingClientRect());
        const b=r&&r.height>0?Math.round(Number(r.bottom)||((Number(r.top)||0)+(Number(r.height)||0))):0;
        if(b>=24&&b<=64)return b;
      }
    }
    return 36;
  };
  const syncInset=()=>{
    if(!host?.style||!isFn(host.style.setProperty))return 0;
    const px=measureTitlebarInset();
    host.style.setProperty('--dock-titlebar-inset',`${px}px`);
    return px;
  };
  const lay=()=>{
    if(!host||!D)return;
    const anc=S.pinned?(qs(D,'[data-testid="aux-pane-split"]')||qs(D,'[data-testid="overview-panel-host"]')?.parentNode):null;
    const par=anc||getPortal(D)||D.body,layout=anc?'pinned':'overlay';
    S.layout=layout;sa(host,'data-dock-layout',layout);
    syncInset();
    if(par&&host.parentNode!==par)par.appendChild(host);
    tog(scrim,CL,!S.open||layout==='pinned');tog(scrim,'is-open',S.open&&layout!=='pinned');
    if(pnB){tog(pnB,ACT,S.pinned);sa(pnB,'aria-pressed',yn(S.pinned));lbl(pnB,t(S.pinned?'actUnpin':'actPin'));}
  };
  const thm=()=>{
    if(!host)return;
    const a=B.resolveThemeAttrs(S.config,D,W,io),eff=isWpOn(D)?'dark':a.theme;
    S.theme=eff;S.lang=a.lang;S.agyDockManaged=a.agyDockManaged;
    sas(host,{'data-theme':eff,'data-accent':a.accent,'data-dark-tone':a.darkTone,'data-light-paper':a.lightPaper,'data-skin':a.skin,[OPEN]:S.open?'1':'0'});
    optA(host,'data-glass',a.glass);optA(host,'data-agy-dock',a.agyDockManaged?'1':'');
    syncStore();
  };
  const css=()=>{
    if(!sty)return;
    const ext=isStr(G.__agPrismDockCssText)?G.__agPrismDockCssText:(isStr(W?.__agPrismDockCssText)?W.__agPrismDockCssText:'');
    const next=ext||iCss||FALLBACK_CSS;
    if(sty.textContent!==next)sty.textContent=next;
  };
  const updHead=()=>{
    const hid=syncActiveTab();
    sa(dock,'data-active-tab',S.activeTab);
    if(tit)tit.textContent=tabLbl(S.activeTab)||t('dockTitle');
    for(const[b,k]of[[thB,'actToggleTheme'],[pkB,'actPeek'],[clB,'actClose'],[trB,'dockTriggerTooltip']])if(b)lbl(b,t(k));
    if(thB){const p=qs(thB,'path');if(p)sa(p,'d',ICONS[S.theme==='light'?'sun':'theme']);}
    if(qEl){const ph=t('searchPlaceholder');qEl.placeholder=ph;sa(qEl,AL,ph);}
    if(cBtn){cBtn.hidden=!S.searchQuery;sa(cBtn,AL,t('searchClear'));}
    const n=getMod().length;S.modifiedCount=n;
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
    const{slots}=reg(W);
    if(!ct||!slots.length)return 0;
    const list=slots.filter((s)=>s&&s.tab===tabId&&isFn(s.render)&&(section===void 0||s.section===section))
      .sort((a,b)=>(Number(a.order)||100)-(Number(b.order)||100));
    let c=0;
    for(const s of list){
      const sid=String(s.id||`slot-${c}`);
      if(qs(ct,`[data-dock-slot-id="${sid}"]`))continue;
      const w=el('div',{class:'dock-slot','data-dock-slot-id':sid,'data-dock-slot-section':s.section||''});
      ok(()=>{s.render(w,ctx);if(w.childNodes?.length||w.children?.length){ct.appendChild(w);c+=1;}});
    }
    return c;
  }
  async function reenable(tabId){
    const res=await callDock('module-enable',{moduleId:tabId});
    if(res&&res.ok!==false){
      if(isObj(res.config))applyCfg(res.config);
      else{const n=hidSet(S.config.hiddenDockTabs);n.delete(tabId);S.config.hiddenDockTabs=OPT_TABS.filter((id)=>n.has(id)).join(',');}
      toast(t('statusSaved'),'ok');clrQ();switchTab(tabId);
    }else toast(res?.error||t('statusOffline'),'err');
  }
  const drawSearch=(query)=>{
    const{modules}=reg(W),hid=hidSet(S.config.hiddenDockTabs),pool=[],q=query.trim().toLowerCase(),sc='dock-search-card';
    for(const id of ALL_TABS){
      const xs=isFn(modules[id]?.getSearchItems)?(modules[id].getSearchItems(ctx)||[]):[];
      if(Array.isArray(xs)&&xs.length){for(const it of xs)if(isObj(it))pool.push({...it,tab:it.tab||id,hiddenModule:hid.has(it.tab||id)});}
      else if(hid.has(id))pool.push({id:`module-${id}`,tab:id,title:tabLbl(id),desc:t('searchDisabledModule'),keywords:[id,tabLbl(id)],hiddenModule:true});
    }
    const hits=pool.filter((it)=>{
      if(S.agyDockManaged&&it.managedHide)return false;
      const kw=Array.isArray(it.keywords)?it.keywords:isStr(it.keywords)?[it.keywords]:[];
      return[it.title,it.label,it.desc,it.description,it.key,it.section,it.tab,tabLbl(it.tab),...kw].filter(Boolean).join(' ').toLowerCase().includes(q);
    });
    if(!hits.length){empty(t('searchNoMatch'));return;}
    const list=dv('dock-search-results');
    for(const it of hits){
      const dsc=it.desc||it.description;
      list.appendChild(el('div',{
        class:it.hiddenModule||it.disabled||it.collapsed?`${sc} is-muted`:sc,
        'data-search-tab':it.tab,'data-search-key':it.key||it.id||'',role:'button',tabindex:'0',
        onClick:()=>{if(!it.hiddenModule){clrQ();switchTab(it.tab,it.subtab||'',{highlightSection:it.section||it.key||''});}},
      },
        dv(`${sc}-main`,dv(`${sc}-title`,String(it.title||it.label||it.key||'')),
          dv(`${sc}-meta`,[tabLbl(it.tab),it.section].filter(Boolean).join(' / ')),
          dsc?dv(`${sc}-desc`,String(dsc)):null),
        it.hiddenModule
          ?bt('dock-reenable-btn',{'data-reenable-module':it.tab,onClick:(e)=>{e?.stopPropagation?.();void reenable(it.tab);}},t('btnReenableModule'))
          :(it.disabled||it.collapsed?el('span',{class:'dock-badge is-muted'},t('searchDisabledModule')):null)));
    }
    main.appendChild(list);
  };
  const fmtVal=(key,val)=>{
    if(val===true||val==='on')return t('dock.common.on');
    if(val===false||val==='off')return t('ao.off');
    if(val==='auto')return t(key==='themeOverride'?'appThemeAuto':'dock.common.auto');
    if(val===''||val===null||val===void 0)return t('ao.def');
    const s=String(val);
    if(key==='language'&&LANG_NAMES[s])return LANG_NAMES[s];
    if(key==='hiddenDockTabs')return s.split(',').map((id)=>id.trim()).filter(Boolean).map((id)=>tabLbl(id)).join(', ')||t('ao.def');
    if(key==='ambientIntensity'&&/^\d+$/.test(s))return `${s}%`;
    if(key==='targetFps'&&/^\d+$/.test(s))return `${s} FPS`;
    if(s==='immersive')return t(key==='thoughtView'?'dock.ai.immersive':'wpMoodImmersive');
    if(s==='standard')return t(key==='periodicModelPicker'?'wsPicker2d':'ao.std');
    if(s==='classic')return t(key==='themeId'?'appThemeClassic':'ao.classic');
    if(VAL_I18N[s])return t(VAL_I18N[s]);
    if(VAL_9LOC[s])return VAL_9LOC[s][LOC_IDX[S.lang]??2]||VAL_9LOC[s][2];
    return s;
  };
  const modTitle=(it)=>{
    const{modules}=reg(W);
    const xs=isFn(modules[it.tab]?.getSearchItems)?ok(()=>modules[it.tab].getSearchItems(ctx)):null;
    if(Array.isArray(xs)){
      const hit=xs.find((x)=>x&&(x.key===it.key||x.id===`${it.tab}:${it.key}`));
      const lblTxt=hit&&(hit.title||hit.label);
      if(isStr(lblTxt)&&lblTxt.trim())return lblTxt.trim();
    }
    return KEY_I18N[it.key]?t(KEY_I18N[it.key]):it.key;
  };
  const drawMod=()=>{
    const xs=getMod(),dm='dock-modified-';
    if(!xs.length){empty(t('modifiedFilterEmpty'));return;}
    const list=dv(`${dm}list`);
    for(const it of xs){
      const title=modTitle(it),defTxt=fmtVal(it.key,it.defVal),curTxt=fmtVal(it.key,it.current);
      const resetLbl=`${t('btnResetDefault')}: ${defTxt}`;
      const rBtn=bt('dock-reset-btn',{title:resetLbl,[AL]:`${t('btnResetDefault')} ${title}`,onClick:()=>patchConfig({[it.key]:it.defVal})},
        el('span',{class:'dot-icon','aria-hidden':'true'},'\u21ba'));
      sa(rBtn,'title',resetLbl);
      list.appendChild(el('div',{class:`${dm}row`,'data-modified-key':it.key},
        el('div',{class:`${dm}info`,onClick:()=>{S.modifiedOnly=false;switchTab(it.tab,'',{highlightSection:it.key});}},
          dv(`${dm}key`,title),dv(`${dm}diff`,`${tabLbl(it.tab)} · ${defTxt} \u2192 ${curTxt}`)),rBtn));
    }
    main.appendChild(list);
  };
  const locateHighlight=()=>{
    const raw=String(S.highlightSection||'').trim();
    if(!raw||!main)return;
    S.highlightSection='';
    const safe=raw.replace(/[^a-zA-Z0-9_-]/g,'');
    if(!safe)return;
    let target=null;
    for(const attr of['data-prism-control','data-prism-key','data-dock-section','data-dock-control','data-dock-setting','data-dock-group']){
      target=qs(main,`[${attr}="${safe}"]`);
      if(target)break;
    }
    if(!target)return;
    const fold=isFn(target.closest)?target.closest('details'):null;
    if(fold&&!fold.open){fold.open=true;sa(fold,'open','');}
    ok(()=>target.scrollIntoView?.({behavior:'smooth',block:'center'}));
    tog(target,'is-highlighted',1);
    const tid=setTimeout(()=>{tT.delete(tid);if(!dead)tog(target,'is-highlighted',0);},1800);
    tT.add(tid);
  };
  const draw=(opts={})=>{
    if(!main||dead||!S.open)return;
    syncActiveTab();
    const top=opts.preserveScroll!==false?main.scrollTop||0:0;
    clrTab();
    main.replaceChildren?.();
    if(main.children?.length)while(main.firstChild)main.removeChild(main.firstChild);
    const q=S.searchQuery.trim();
    if(q)drawSearch(q);
    else if(S.modifiedOnly)drawMod();
    else{
      const{modules,slots}=reg(W),mod=modules[S.activeTab];
      if(mod&&isFn(mod.render))try{mod.render(main,ctx);}catch(err){empty(String(err?.message||err),' is-error');}
      else empty(t('searchNoMatch'));
      for(const s of slots)if(s&&s.tab===S.activeTab&&isFn(s.render))renderSlots(s.section?(qs(main,`[data-dock-section="${s.section}"]`)||main):main,S.activeTab,s.section);
      if(S.highlightSection)locateHighlight();
    }
    if(opts.preserveScroll!==false&&top>0)main.scrollTop=top;
  };
  const chr=()=>{thm();lay();updHead();};
  function patchConfig(patch,opts={}){
    if(!isObj(patch))return;
    const applied=applyCfg(patch);
    const ks=Object.keys(patch),send=W?.__agPrismSetting||W?.__agClaudeStyleSetting;
    if(isFn(send)&&ks.length&&opts.persist!==false){
      ok(()=>send(JSON.stringify(ks.length===1?{key:ks[0],value:patch[ks[0]],clientEpoch:++epoch}:{action:'patch-batch',entries:patch,clientEpoch:++epoch})));
    }
    if(opts.syncHost!==false&&ks.length)ok(()=>W?.__agPrism?.sync?.(applied||patch));
    chr();
    if(S.open&&opts.silent!==true&&opts.rerender!==false)draw({preserveScroll:true});
  }
  function switchTab(tabId,subtabId='',opts={}){
    const target=ALL_TABS.includes(tabId)?tabId:'appearance';
    if(hidSet(S.config.hiddenDockTabs).has(target)&&!CORE_TABS.has(target)&&!opts.force)return false;
    S.activeTab=target;S.activeSubtab=isStr(subtabId)?subtabId:'';
    S.highlightSection=isStr(opts.highlightSection)?opts.highlightSection:'';
    if(!opts.keepSearch){clrQ();S.modifiedOnly=false;}
    updHead();if(S.open)draw({preserveScroll:false});
    return true;
  }
  function refresh(opts={}){
    if(isObj(opts.config))applyCfg(opts.config);
    syncActiveTab();css();chr();if(S.open)draw({preserveScroll:opts.preserveScroll!==false});
  }
  const ctx={
    get doc(){return D;},get shadow(){return sr;},get win(){return W;},
    get hostEl(){return host;},get lang(){return S.lang;},get slots(){return reg(W).slots;},
    get store(){return getStore();},get uiKit(){return getUiKit();},
    state:S,get el(){return el;},t,patchConfig,setThemeMode,callDock,callWallpaper,callRepo,openModal,closeModal,toast,
    bindGhostSlider,renderResetDot,switchTab,refresh,rerender:refresh,renderSlots,
  };
  const setPeek=(on)=>{tog(dock,'is-peeking',on);tog(scrim,'is-peeking',on);};
  const stopPeek=()=>setPeek(false);
  const onFilter=()=>{updHead();draw({preserveScroll:false});};
  const aO=(v)=>v==='dark'||v==='light'||v==='auto',aT=(v)=>v==='dark'||v==='light';
  const syncHostTheme=(ov,eff)=>{
    if(dead)return;
    const prevTh=S.theme,prevOv=S.config.themeOverride,rEff=isWpOn(D)?'dark':eff;
    if(aO(ov))S.config.themeOverride=ov;
    else if(S.config.themeOverride!=='auto'&&aT(eff))S.config.themeOverride=eff;
    thm();
    if(aT(rEff)&&S.config.themeOverride==='auto'&&S.theme!==rEff){S.theme=rEff;sa(host,'data-theme',rEff);}
    syncStore();
    if(S.theme!==prevTh||S.config.themeOverride!==prevOv){
      updHead();
      if(S.open&&(S.activeTab==='appearance'||S.activeTab==='wallpaper'||S.modifiedOnly))draw({preserveScroll:true});
    }
  };
  function setThemeMode(mode){
    if(dead)return null;
    const req=aO(mode)?mode:'toggle';
    if(isFn(W?.__agPrismToggleTheme)){
      const prevTh=S.theme,r=ok(()=>W.__agPrismToggleTheme(req));
      const ov=r?.mode||r?.themeOverride,eff=r?.resolvedTheme||r?.effectiveTheme;
      if(aO(ov))syncHostTheme(ov,eff);
      else if(req!=='toggle')syncHostTheme(req,eff||(req==='auto'?B.resolveHostTheme?.(D):req));
      else{
        const hostTh=aT(eff)?eff:(B.resolveHostTheme?.(D)||'');
        const nextTh=aT(hostTh)&&hostTh!==prevTh?hostTh:(prevTh==='dark'?'light':'dark');
        syncHostTheme(nextTh,nextTh);
      }
      return{mode:S.config.themeOverride,resolvedTheme:S.theme};
    }
    const nextOv=req==='toggle'?(S.theme==='dark'?'light':'dark'):req;
    if(isWpOn(D)&&nextOv==='light'){
      const h=D?.documentElement;ra(h,'data-ag-prism-wallpaper');ra(h,'data-ag-wp-live');
      void callWallpaper('save-config',{enabled:false});
    }
    patchConfig({themeOverride:nextOv});
    return{mode:S.config.themeOverride,resolvedTheme:S.theme};
  }
  const onHostThemeAttr=()=>{
    if(dead||!D?.documentElement)return;
    const h=D.documentElement,ov=ga(h,'data-ag-cs-theme-override'),th=ga(h,'data-ag-cs-theme');
    if(aO(ov))syncHostTheme(ov,th);
    else if(aT(th))syncHostTheme(S.config.themeOverride==='auto'?'auto':th,th);
    else return thm();
    getTh()?.sync();
  };
  const onThemeSwitch=(ev)=>{
    if(dead)return;
    const d=isObj(ev?.detail)?ev.detail:{},ov=d.mode||d.themeOverride,eff=d.resolvedTheme||d.effectiveTheme;
    if(aO(ov)||aT(eff))syncHostTheme(ov,eff);
    else onHostThemeAttr();
  };
  const buildUi=()=>{
    if(mnt||!D)return;
    if(!el)el=B.createEl(D);
    host=el('div',{'data-ag-owned':'1','data-ag-no-i18n':'1','data-ag-prism-ui':'1','data-testid':'ag-prism-dock-host','data-dock-layout':'overlay',[OPEN]:'0'});
    sr=isFn(host.attachShadow)?host.attachShadow({mode:'open'}):host;
    sty=el('style',{'data-ag-prism-dock-style':'1'});css();sr.appendChild(sty);
    scrim=el('div',{class:`dock-backdrop-scrim ${CL}`,onClick:()=>{if(S.open&&S.layout!=='pinned')close();}});
    tit=el('h2',{class:'dock-title'},t('dockTitle'));
    const mkH=(act,i,ex,c='head-btn')=>bt(c,{'data-dock-action':act,...ex},ic(i,15));
    thB=mkH('theme',S.theme==='light'?'sun':'theme',{onClick:()=>{setThemeMode('toggle');}});
    pnB=mkH('pin','pin',{'aria-pressed':'false',onClick:()=>setPinned(!S.pinned)});
    pkB=mkH('peek','peek',{onPointerdown:()=>setPeek(true),onPointerup:stopPeek,onPointercancel:stopPeek,onPointerleave:stopPeek},'head-btn is-peek-btn');
    clB=mkH('close','close',{onClick:()=>close()});
    qEl=el('input',{type:'search',class:'dock-search-input',onInput:(e)=>{S.searchQuery=String(e?.target?.value||'');if(cBtn)cBtn.hidden=!S.searchQuery;onFilter();}});
    cBtn=bt('dock-search-clear',{hidden:true,onClick:()=>{clrQ();onFilter();ok(()=>qEl.focus());}},ic('close',12));
    mPill=bt('modified-pill is-hidden',{'aria-pressed':'false',onClick:()=>{S.modifiedOnly=!S.modifiedOnly;onFilter();}},'0');
    const head=dv('dock-head',dv('dock-head-top',tit,dv('dock-head-actions',thB,pnB,pkB,clB)),dv('dock-search-wrap',ic('search',14),qEl,cBtn,mPill));
    main=el('div',{class:'dock-main',role:'tabpanel'});
    tip=el('div',{class:'rail-tooltip',role:'tooltip',hidden:true});
    const topG=dv('rail-top-group'),botG=dv('rail-bottom-group');
    rail=el('nav',{class:'dock-rail',role:'tablist'},topG,botG,tip);
    rBtns.clear();
    for(const id of ALL_TABS){
      const b=bt('rail-btn',{role:'tab','data-tab':id,onClick:()=>{hideTip();switchTab(id);},...tipEv(()=>b,()=>tabLbl(id))},ic(id,17));
      rBtns.set(id,b);topG.appendChild(b);
    }
    addB=bt('rail-btn is-add-btn',{'data-dock-action':'add-modules',onClick:()=>{hideTip();switchTab('system','about',{highlightSection:'modules'});},...tipEv(()=>addB,()=>t('railAddTooltip'))},ic('plus',16));
    botG.appendChild(addB);
    dock=el('aside',{class:`prism-dock ${CL}`,'data-active-tab':S.activeTab,role:'complementary'},head,main,rail);
    modL=el('div',{class:'dock-modal-layer',hidden:true});
    tstL=el('div',{class:'dock-toast-layer','aria-live':'polite'});
    for(const n of[scrim,dock,modL,tstL])sr.appendChild(n);
    mnt=true;chr();
  };
  const isPrev=(par,a,b)=>{
    if(!par||!a||!b||a.parentNode!==par||b.parentNode!==par)return false;
    if(a.nextElementSibling!==void 0)return a.nextElementSibling===b;
    const ch=par.children;
    if(Array.isArray(ch)){const ai=ch.indexOf(a),bi=ch.indexOf(b);return ai>=0&&bi>=0&&ai===bi-1;}
    return false;
  };
  const TRIG_CSS_ID='ag-prism-dock-trigger-css';
  const TRIG_CSS='[data-testid="pane-titlebar-toolbar"]{display:inline-flex;align-items:center;gap:4px!important}html[data-ag-cs-style] .ag-prism-dock-trigger[data-testid="ag-prism-dock-trigger"],.ag-prism-dock-trigger[data-testid="ag-prism-dock-trigger"]{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;margin:0;border:0;border-radius:6px!important;background:0 0!important;color:var(--secondary-foreground,var(--muted-foreground));cursor:pointer;flex:none;outline:0;transition:background-color .12s ease,color .12s ease,transform .12s ease;&:hover{background:rgba(255,255,255,.1)!important;color:var(--foreground)}html[data-ag-cs-theme="light"] &:hover{background:rgba(15,23,42,.08)!important}&:active{transform:scale(.94)}&:focus-visible{outline:2px solid var(--primary,#669DF6);outline-offset:1px}& svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}}';
  const ensureTrigCss=()=>{
    if(dead||!D)return;
    let s=D.getElementById?.(TRIG_CSS_ID);
    if(!s){
      if(!el)el=B.createEl(D);
      s=el('style',{id:TRIG_CSS_ID,'data-ag-owned':'1'});
      s.textContent=TRIG_CSS;
      (D.head||D.documentElement)?.appendChild?.(s);
    }else if(s.textContent!==TRIG_CSS)s.textContent=TRIG_CSS;
  };
  const trig=()=>{
    if(dead||!D)return false;
    ensureTrigCss();
    const bar=qs(D,'[data-testid="pane-titlebar-toolbar"]');
    if(!bar)return false;
    const dup=qs(bar,'[data-testid="ag-prism-dock-trigger"]');
    if(dup&&dup!==trB)ok(()=>dup.remove());
    if(!trB){
      if(!el)el=B.createEl(D);
      const tt=t('dockTriggerTooltip');
      trB=bt('ag-prism-dock-trigger',{'data-testid':'ag-prism-dock-trigger','data-ag-no-i18n':'1','data-ag-owned':'1',[AL]:tt,title:tt,'aria-expanded':yn(S.open),[OPEN]:S.open?'1':'0',onClick:(e)=>{e?.preventDefault?.();e?.stopPropagation?.();toggle();}},ic('prism',18));
    }else sas(trB,{'aria-expanded':yn(S.open),[OPEN]:S.open?'1':'0'});
    const ov=qs(bar,'[data-testid="toggle-overview-panel"]');
    if(ov&&ov.parentNode===bar){if(!isPrev(bar,trB,ov))bar.insertBefore(trB,ov);}
    else if(trB.parentNode!==bar)bar.appendChild(trB);
    getTh()?.sync();
    const thT=qs(bar,'#ag-prism-theme-toggle');
    if(thT&&thT.parentNode===bar&&!isPrev(bar,thT,trB))bar.insertBefore(thT,trB);
    return true;
  };
  const onKey=(e)=>{
    if(dead||!e)return;
    if(e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(e.code==='KeyP'||String(e.key||'').toLowerCase()==='p')){e.preventDefault?.();toggle();return;}
    if(!S.open)return;
    if(e.key==='Escape'||e.code==='Escape'){e.preventDefault?.();if(B.hasOpenModal?.(modL))closeModal();else close();return;}
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!inEdit(e,sr)){e.preventDefault?.();ok(()=>{qEl?.focus?.();qEl?.select?.();});}
  };
  const onOpenEv=(ev)=>{if(!dead)open(isObj(ev?.detail)?ev.detail:{});};
  const qAF=(f)=>(isFn(W?.requestAnimationFrame)?W.requestAnimationFrame(f):setTimeout(f,16));
  const onResize=()=>{
    if(dead||!S.open||rzRaf)return;
    rzRaf=qAF(()=>{rzRaf=0;if(!dead)syncInset();});
  };
  const winEvs=[['keydown',onKey],['ag-prism-open-dock',onOpenEv],['ag-prism-theme-switch',onThemeSwitch],['resize',onResize],['blur',stopPeek]];
  const setEv=(add)=>{const m=add?'addEventListener':'removeEventListener';if(W&&isFn(W[m])){for(const[e,f]of winEvs)W[m](e,f);bound=add;}};
  const schedTrig=()=>{
    if(dead||tWait||(trB?.isConnected&&(!thC||thC.hasBtn())))return;
    tWait=true;
    raf=qAF(()=>{tWait=false;raf=0;if(!dead)trig();});
  };
  const init=()=>{
    if(!D){W=io.window||WIN||G;D=io.document||W?.document||DOC;if(D&&!el)el=B.createEl(D);}
    if(!D||dead)return false;
    reg(W);B.ensureDockBridge?.(W);
    if(!mnt)buildUi();
    if(!bound)setEv(true);
    const bus=getBus();
    if(!thObs&&!unTh&&D.documentElement){
      const af=['data-ag-cs-theme','data-ag-cs-theme-override','data-ag-prism-wallpaper','data-ag-wp-live'];
      if(isFn(bus?.subscribe))unTh=ok(()=>bus.subscribe('prism-dock-theme',onHostThemeAttr,{doc:D,win:W,priority:'high',observeOptions:{childList:false,subtree:false,attributes:true,attributeFilter:af}}))||null;
      else if(isFn(W?.MutationObserver))ok(()=>{thObs=new W.MutationObserver(onHostThemeAttr);thObs.observe(D.documentElement,{attributes:true,attributeFilter:af});});
    }
    trig();
    if(!obs&&!unTrig&&D.body){
      if(isFn(bus?.subscribe))unTrig=ok(()=>bus.subscribe('prism-dock-trig',schedTrig,{doc:D,win:W,priority:'low',throttleMs:160}))||null;
      else if(isFn(W?.MutationObserver))ok(()=>{const tg=qs(D,'[data-testid="pane-titlebar-toolbar"]')?.parentNode||qs(D,'.agy-shell,.agy-inset-shell')||D.body;obs=new W.MutationObserver(schedTrig);obs.observe(tg,{childList:true,subtree:true});});
    }
    return true;
  };
  function open(opts={}){
    if(dead||!init())return false;
    clrCloseT();
    if(isBool(opts?.pinned))S.pinned=opts.pinned;
    S.open=true;css();thm();lay();syncInset();tog(dock,'is-closing',0);tog(dock,CL,0);tog(dock,'is-open',1);
    if(isStr(opts?.tab)&&ALL_TABS.includes(opts.tab))switchTab(opts.tab,opts.subtab||'',{highlightSection:opts.highlightSection||''});
    else{updHead();draw({preserveScroll:false});}
    trig();return true;
  }
  function close(opts={}){
    if(dead)return false;
    clrCloseT();
    const wasOpen=S.open;
    S.open=false;stopPeek();hideTip();closeModal();clrTab();
    tog(scrim,'is-open',0);tog(scrim,CL,1);
    sa(host,OPEN,'0');sas(trB,{'aria-expanded':'false',[OPEN]:'0'});
    const hasMM=isFn(W?.matchMedia);
    const reduced=!S.config.ignoreReducedMotion&&hasMM&&!!ok(()=>W.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
    if(opts?.immediate||!wasOpen||!hasMM||reduced){
      tog(dock,'is-open',0);tog(dock,'is-closing',0);tog(dock,CL,1);
    }else{
      tog(dock,'is-open',0);tog(dock,CL,0);tog(dock,'is-closing',1);
      closeT=setTimeout(()=>{closeT=0;if(S.open)return;tog(dock,'is-closing',0);tog(dock,CL,1);},220);
    }
    return true;
  }
  const toggle=(opts)=>(S.open?close():open(opts));
  function setPinned(pinned,opts={}){
    S.pinned=!!pinned;S.config.prismDockPinned=S.pinned;
    if(mnt)lay();
    if(opts.persist!==false)patchConfig({prismDockPinned:S.pinned},{rerender:false});
    return S.layout;
  }
  function sync(cfg){
    if(dead)return false;
    if(isObj(cfg))applyCfg(cfg);
    if(!init())return false;
    css();chr();trig();if(S.open)draw({preserveScroll:true});
    return true;
  }
  const getState=()=>({...S,hiddenTabs:[...S.hiddenTabs],destroyed:dead,config:{...S.config}});
  function destroy(){
    if(dead)return;
    close({immediate:true});
    dead=true;clrCloseT();
    const cAF=(id)=>{if(id)ok(()=>(isFn(W?.cancelAnimationFrame)?W.cancelAnimationFrame:clearTimeout)(id));return 0;};
    raf=cAF(raf);rzRaf=cAF(rzRaf);
    tWait=false;clrT(tT);
    for(const f of[unTrig,unTh])if(isFn(f))ok(f);
    unTrig=unTh=null;
    for(const o of[obs,thObs])if(o)ok(()=>o.disconnect());
    obs=thObs=null;
    if(bound)setEv(false);
    B.disposeWindowRpcs?.(W);
    ok(()=>{thC?.dispose?.();thC=null;trB?.remove?.();host?.remove?.();D?.getElementById?.(TRIG_CSS_ID)?.remove?.();});
    trB=host=sr=null;mnt=false;
  }
  if(D)init();
  return{open,close,toggle,setPinned,switchTab,sync,destroy,getState,__prismCodeHash:String(G.__agPrismDockCodeHash||''),createDockShell};
}
ok(()=>{const prev=G.__agPrismDock||(WIN?WIN.__agPrismDock:null);if(prev&&isFn(prev.destroy))prev.destroy();});
reg(WIN||G);
return createDockShell();
});
