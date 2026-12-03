(function(G){'use strict';if(!G)return;const F=Object.freeze,NS='http://www.w3.org/2000/svg',OPEN='data-dock-open',AL='aria-label',CL='is-closed',ACT='is-active';
const ICONS=F({prism:'M12 4.2L3.2 19.8h17.6L12 4.2z|M12 4.2v15.6|M7.6 12h8.8',theme:'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 3v3m0 12v3M3 12h3m12 0h3M6 6l1.5 1.5m9 9L18 18m0-12-1.5 1.5M7.5 16.5 6 18',pin:'M12 17v5|M9 11V4h6v7l2 2v2H7v-2l2-2z',close:'M18 6L6 18|M6 6l12 12',plus:'M12 5v14|M5 12h14',peek:'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z|M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.35-4.35',appearance:'M12 3a9 9 0 1 0 0 18 2.5 2.5 0 0 0 2.5-2.5c0-.6-.2-1.1-.6-1.5-.4-.4-.6-.9-.6-1.5a2 2 0 0 1 2-2H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5z',wallpaper:'M3 5h18v14H3z|M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z|M21 15l-5-5L5 19',workspace:'M3 4h18v16H3z|M9 4v16|M9 12h12',system:'M4 7h16|M4 17h16|M9 4v6|M15 14v6',mascot:'M12 19c4.5 0 7-2.6 7-6s-2.5-6-7-6-7 2.6-7 6 2.5 6 7 6z|M9.5 12h.01|M14.5 12h.01|M5 10L3 7|M19 10l2-3',ai:'M12 3l1.8 4.8L19 9.5l-4.2 2.9L16 18l-4-2.8L8 18l1.2-5.6L5 9.5l5.2-1.7L12 3z'});
const isF=(v)=>typeof v==='function',q=(n,s)=>n?.querySelector?.(s),ga=(n,k)=>n?.getAttribute?.(k),sa=(n,k,v)=>{if(n&&isF(n.getAttribute)&&ga(n,k)!==String(v))n.setAttribute(k,String(v));},sas=(n,m)=>{if(n)for(const[k,v]of Object.entries(m))sa(n,k,v);};
const mkIcon=(D,n,z=16)=>{const k=(t)=>(isF(D.createElementNS)?D.createElementNS(NS,t):D.createElement(t)),g=k('svg');sas(g,{viewBox:'0 0 24 24',width:z,height:z,fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});for(const d of(ICONS[n]||ICONS.prism).split('|')){const p=k('path');p.setAttribute('d',d);g.appendChild(p);}return g;};
const getPortal=(D)=>{if(!D?.body)return null;let p=D.getElementById?.('ag-prism-overlay-portal')||q(D,'#ag-prism-overlay-portal');if(!p){p=D.createElement('div');p.id='ag-prism-overlay-portal';sas(p,{'data-ag-owned':'1','data-ag-no-i18n':'1',translate:'no','data-no-translate':'true'});if(p.style)p.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:9990;contain:layout style';D.body.appendChild(p);}return p;};
const isMac=(W)=>{const n=W?.navigator,p=String(n?.userAgentData?.platform||n?.platform||n?.userAgent||'');return/mac|darwin/i.test(p)&&!/win/i.test(p);};
const mInset=(W,D)=>{if(isMac(W))return 0;if(D)for(const s of['[data-testid="pane-titlebar-toolbar"]','.agy-inset-shell > div.absolute.right-0','[data-testid="title-menu-bar"]']){const n=q(D,s);if(!n||!isF(n.getBoundingClientRect))continue;let r=null;try{r=n.getBoundingClientRect();}catch{}const b=r&&r.height>0?Math.round(Number(r.bottom)||((Number(r.top)||0)+(Number(r.height)||0))):0;if(b>=24&&b<=64)return b;}return 36;};
const isPrev=(p,a,b)=>{if(!p||!a||!b||a.parentNode!==p||b.parentNode!==p)return false;if(a.nextElementSibling!==void 0)return a.nextElementSibling===b;const c=p.children;return Array.isArray(c)?(()=>{const i=c.indexOf(a),j=c.indexOf(b);return i>=0&&j>=0&&i===j-1;})():false;};
const TRIG_CSS_ID='ag-prism-dock-trigger-css';
function createDockHostTrigger(R){
  const{isO,yn,ok,ra,oA,tC0:tC,wO,S,B,io,W,D,eTC:rETC,sS,pC,cW,cD,uH,dr,tg,t,qA,gB,gT}=R;
  let tB=null,ob=null,tO=null,uT=null,uH0=null,rf=0,rzRaf=0,tw=false,rzH=null,rzOff=null;
  const lb=(b,s)=>sas(b,{title:s,[AL]:s}),aT=(v)=>v==='dark'||v==='light',aO=(v)=>aT(v)||v==='auto';
  const clampW=(v)=>{const n=Math.round(Number(v));return Number.isFinite(n)?Math.max(380,Math.min(560,n)):420;};
  const readCfgW=()=>{const w=S.config?.features?.dockWidthPx;return Number.isFinite(Number(w))?clampW(w):null;};
  const sW=(px,skipAria)=>{
    const w=px!==undefined?clampW(px):readCfgW();
    if(w!==null){R.h?.style?.setProperty?.('--ag-dock-user-width',w+'px');if(!skipAria&&rzH)sa(rzH,'aria-valuenow',String(w));}
    else{R.h?.style?.removeProperty?.('--ag-dock-user-width');if(!skipAria&&rzH)sa(rzH,'aria-valuenow','420');}
    return w;
  };
  const bR=(dk)=>{
    if(!dk||!D||rzH)return rzH;
    const h=R.el?R.el('div',{class:'dock-resize-handle',role:'separator','aria-orientation':'vertical',tabindex:'0','aria-valuemin':'380','aria-valuemax':'560','aria-valuenow':String(readCfgW()||420),[AL]:t('dockResizeLabel'),'data-testid':'prism-dock-resize-handle'}):D.createElement('div');
    let dg=0,sx=0,sw=420,cw=420,lastW=-1;
    const svW=(w)=>{S.config.features={...(isO(S.config.features)?S.config.features:null),dockWidthPx:w};void cD?.('dock-set-width',{widthPx:w});};
    const end=(sv)=>{
      if(rzRaf){qA(rzRaf,1);rzRaf=0;}
      if(!dg&&!rzOff)return;
      const wasDg=dg;dg=0;
      ra(D.documentElement,'data-ag-cs-resizing');tC(dk,'is-resizing',0);tC(h,'is-dragging',0);
      if(rzOff){ok(rzOff);rzOff=null;}
      if(wasDg){if(cw!==lastW){lastW=cw;sW(cw);}else if(rzH)sa(rzH,'aria-valuenow',String(cw));if(sv)svW(cw);}
    };
    const mv=(ev)=>{
      if(!dg)return;
      const nx=clampW(sw+(sx-(+ev?.clientX||0)));
      if(nx===cw)return;
      cw=nx;
      if(!rzRaf)rzRaf=qA(()=>{rzRaf=0;if(!dg||cw===lastW)return;lastW=cw;sW(cw);});
    };
    const up=()=>end(1);
    h.addEventListener?.('pointerdown',(ev)=>{
      if(R.d||(ev?.button!==void 0&&ev.button!==0))return;
      ev?.preventDefault?.();ev?.stopPropagation?.();
      if(dg||rzOff)end(0);
      dg=1;sx=+ev?.clientX||0;sw=cw=lastW=clampW(ok(()=>dk.getBoundingClientRect?.())?.width||readCfgW()||420);
      sa(D.documentElement,'data-ag-cs-resizing','1');tC(dk,'is-resizing',1);tC(h,'is-dragging',1);
      ok(()=>h.setPointerCapture?.(ev.pointerId));
      const wEvs=[['pointermove',mv],['pointerup',up],['pointercancel',up],['blur',up]];
      for(const[e,f]of wEvs)W?.addEventListener?.(e,f);
      h.addEventListener?.('lostpointercapture',up);
      rzOff=()=>{for(const[e,f]of wEvs)W?.removeEventListener?.(e,f);h.removeEventListener?.('lostpointercapture',up);};
    });
    h.addEventListener?.('keydown',(ev)=>{const k=ev?.key;if(k!=='ArrowLeft'&&k!=='ArrowRight')return;ev?.preventDefault?.();const nx=clampW((readCfgW()||420)+(k==='ArrowLeft'?(ev.shiftKey?40:16):-(ev.shiftKey?40:16)));sW(nx);svW(nx);});
    dk.appendChild(h);rzH=h;sW();return h;
  };
  const sI=()=>{const px=mInset(W,D);R.h?.style?.setProperty?.('--dock-titlebar-inset',px+'px');return px;};
  const ly=()=>{const h=R.h;if(!h||!D)return;const a=S.pinned?(q(D,'[data-testid="aux-pane-split"]')||q(D,'[data-testid="overview-panel-host"]')?.parentNode):null,p=a||getPortal(D)||D.body,l=a?'pinned':'overlay';S.layout=l;sa(h,'data-dock-layout',l);sI();sW();if(p&&h.parentNode!==p)p.appendChild(h);tC(R.sc,CL,!S.open||l==='pinned');tC(R.sc,'is-open',S.open&&l!=='pinned');if(R.pB){tC(R.pB,ACT,S.pinned);sa(R.pB,'aria-pressed',yn(S.pinned));lb(R.pB,t(S.pinned?'actUnpin':'actPin'));}};
  const tm=()=>{if(!R.h)return;const a=B.resolveThemeAttrs(S.config,D,W,io),e=wO(D)?'dark':a.theme;S.theme=e;S.lang=a.lang;S.agyDockManaged=a.agyDockManaged;sas(R.h,{'data-theme':e,'data-accent':a.accent,'data-dark-tone':a.darkTone,'data-light-paper':a.lightPaper,'data-skin':a.skin,[OPEN]:S.open?'1':'0'});oA(R.h,'data-glass',a.glass);oA(R.h,'data-agy-dock',a.agyDockManaged?'1':'');if(rzH)sa(rzH,AL,t('dockResizeLabel'));sS();};
  const sHT=(ov,ef)=>{if(R.d)return;const pT=S.theme,pO=S.config.themeOverride,rE=wO(D)?'dark':ef;if(aO(ov))S.config.themeOverride=ov;else if(S.config.themeOverride!=='auto'&&aT(ef))S.config.themeOverride=ef;tm();if(aT(rE)&&S.config.themeOverride==='auto'&&S.theme!==rE){S.theme=rE;sa(R.h,'data-theme',rE);}sS();if(S.theme!==pT||S.config.themeOverride!==pO){uH();if(S.open&&(S.activeTab==='appearance'||S.activeTab==='wallpaper'||S.modifiedOnly))dr({preserveScroll:true});}};
  const sTM=(m)=>{
    if(R.d)return null;const rq=aO(m)?m:'toggle';
    if(isF(W?.__agPrismToggleTheme)){const pT=S.theme,r=ok(()=>W.__agPrismToggleTheme(rq)),ov=r?.mode||r?.themeOverride,ef=r?.resolvedTheme||r?.effectiveTheme;if(aO(ov))sHT(ov,ef);else if(rq!=='toggle')sHT(rq,ef||(rq==='auto'?B.resolveHostTheme?.(D):rq));else{const ht=aT(ef)?ef:(B.resolveHostTheme?.(D)||''),nx=aT(ht)&&ht!==pT?ht:(pT==='dark'?'light':'dark');sHT(nx,nx);}return{mode:S.config.themeOverride,resolvedTheme:S.theme};}
    const nx=rq==='toggle'?(S.theme==='dark'?'light':'dark'):rq,wasWp=wO(D)&&nx==='light';
    let prevOv=S.config.themeOverride||'auto';
    if(wasWp){
      const st=R.gS?.(),stPre=st?.getState?.()?.wallpaper?.preWallpaperTheme;
      if(aO(stPre))prevOv=stPre;
      const h=D?.documentElement;ra(h,'data-ag-prism-wallpaper');ra(h,'data-ag-wp-live');
      ok(()=>st?.setWallpaperState?.({enabled:false,preWallpaperTheme:prevOv}));
      void cW('save-config',{enabled:false,preWallpaperTheme:prevOv});
    }
    pC({themeOverride:nx});
    if(wasWp&&isF(R.ts)){
      R.ts(t('wpPausedLightToast'),{tone:'info',durationMs:6000,actions:[{label:t('wpBackToWpMode'),primary:true,onClick:()=>{
        const h=D?.documentElement;sa(h,'data-ag-prism-wallpaper','on');
        ok(()=>R.gS?.()?.setWallpaperState?.({enabled:true,preWallpaperTheme:prevOv}));
        if(aO(prevOv)&&S.config.themeOverride!==prevOv)pC({themeOverride:prevOv},{rerender:false});
        void cW('save-config',{enabled:true,preWallpaperTheme:prevOv});
        tm();uH();if(S.open)dr({preserveScroll:true});
      }}]});
    }
    return{mode:S.config.themeOverride,resolvedTheme:S.theme,...(wasWp?{pausedWallpaper:true,preWallpaperTheme:prevOv}:null)};
  };
  const onHA=()=>{const h=D?.documentElement;if(R.d||!h)return;const ov=ga(h,'data-ag-cs-theme-override'),th=ga(h,'data-ag-cs-theme');if(aO(ov))sHT(ov,th);else if(aT(th))sHT(S.config.themeOverride==='auto'?'auto':th,th);else return tm();gT()?.sync?.();};
  const onTS=(ev)=>{if(R.d)return;const d=isO(ev?.detail)?ev.detail:{},ov=d.mode||d.themeOverride,ef=d.resolvedTheme||d.effectiveTheme;if(aO(ov)||aT(ef))sHT(ov,ef);else onHA();};
  const eTC=()=>rETC?.(),TID='ag-prism-dock-trigger',TS=`[data-testid="${TID}"]`;
  const tr=()=>{if(R.d||!D)return false;eTC();const b=q(D,'[data-testid="pane-titlebar-toolbar"]');if(!b)return false;const dp=q(b,TS);if(dp&&dp!==tB)ok(()=>dp.remove());const op=S.open?'1':'0',ex=yn(S.open);if(!tB){const tt=t('dockTriggerTooltip');tB=R.bt(TID,{'data-testid':TID,'data-ag-no-i18n':'1','data-ag-owned':'1',[AL]:tt,title:tt,'aria-expanded':ex,[OPEN]:op,onClick:(e)=>{e?.preventDefault?.();e?.stopPropagation?.();tg();}},R.ic('prism',18));}else sas(tB,{'aria-expanded':ex,[OPEN]:op});const ov=q(b,'[data-testid="toggle-overview-panel"]');if(ov&&ov.parentNode===b){if(!isPrev(b,tB,ov))b.insertBefore(tB,ov);}else if(tB.parentNode!==b)b.appendChild(tB);gT()?.sync?.();const thT=q(b,'#ag-prism-theme-toggle');if(thT&&thT.parentNode===b&&!isPrev(b,thT,tB))b.insertBefore(thT,tB);return true;};
  const sTG=()=>{if(R.d||tw||(tB?.isConnected&&(!R.tC||R.tC.hasBtn?.())))return;tw=true;rf=qA(()=>{tw=false;rf=0;if(!R.d)tr();});};
  const bO=()=>{const bs=gB(),h=D?.documentElement;if(!tO&&!uH0&&h){const af=['data-ag-cs-theme','data-ag-cs-theme-override','data-ag-prism-wallpaper','data-ag-wp-live'];if(isF(bs?.subscribe))uH0=ok(()=>bs.subscribe('prism-dock-theme',onHA,{doc:D,win:W,priority:'high',observeOptions:{childList:false,subtree:false,attributes:true,attributeFilter:af}}))||null;else if(isF(W?.MutationObserver))ok(()=>{tO=new W.MutationObserver(onHA);tO.observe(h,{attributes:true,attributeFilter:af});});}tr();if(!ob&&!uT&&D?.body){if(isF(bs?.subscribe))uT=ok(()=>bs.subscribe('prism-dock-trig',sTG,{doc:D,win:W,priority:'low',throttleMs:160}))||null;else if(isF(W?.MutationObserver))ok(()=>{const g=q(D,'[data-testid="pane-titlebar-toolbar"]')?.parentNode||q(D,'.agy-shell,.agy-inset-shell')||D.body;ob=new W.MutationObserver(sTG);ob.observe(g,{childList:true,subtree:true});});}};
  const ds=()=>{if(rf)qA(rf,1);rf=0;if(rzRaf)qA(rzRaf,1);rzRaf=0;tw=false;ra(D?.documentElement,'data-ag-cs-resizing');if(rzOff){ok(rzOff);rzOff=null;}ok(()=>rzH?.remove?.());rzH=null;for(const f of[uT,uH0])if(isF(f))ok(f);uT=uH0=null;for(const o of[ob,tO])if(o)ok(()=>o.disconnect());ob=tO=null;ok(()=>{tB?.remove?.();D?.getElementById?.(TRIG_CSS_ID)?.remove?.();});tB=null;};
  return{syncInset:sI,syncWidth:sW,bindResize:bR,lay:ly,thm:tm,setThemeMode:sTM,onThemeSwitch:onTS,trig:tr,bindObservers:bO,getTriggerBtn:()=>tB,destroy:ds};
}
const unp=(s,fn)=>{const o={};for(const p of s.split(';')){const[g,vs]=p.split('=');fn(o,g,vs);}return o;};
const keyToTab=(k)=>(k==='mascot'?'mascot':k.startsWith('thought')?'ai':/^(?:palette|theme|light|dark|motion|accent|corner|chatFont|codeFont|codeLig|ambient|logoInk|home|convRipple|userBubbleStyle|permissionIconTone)/.test(k)?'appearance':/^(?:telemetry|effort|periodic|composer|placeholder|sidebar|project|smoothCaret|scrollBottom|contextMenu|omni|linkTarget)/.test(k)?'workspace':'system');
const WP_I18N=F({directorMood:'wpOpticsMood',stage:'wpOpticsStage',fit:'wpFit',opacity:'wpOpacity',blurPx:'wpBlur',pauseOnBlur:'wpPauseBlur',adaptiveTint:'wpAdaptiveTint',bottomAura:'wpBottomAura'});
const KEY_I18N=F({themeId:'appThemeId',prismDockPinned:'actPin',mascot:'masGrpRoster',hiddenDockTabs:'sysModulesTitle',userBubbleStyle:'appUserBubbleStyle',permissionIconTone:'appPermissionIconTone'});
const VAL_I18N=F(unp('ao.=warm host prism aura duotone neon subtle vivid follow cobalt iris amber mono sharp soft accent custom studio full ultra native obsidian:obs balanced:bal crystal:crys alabaster:alab foreground:fg default:def system-sans:sysSans medium:med performance:perf quality:qual;appTheme=dark:Dark light:Light;wpStage=melt:Melt island:Island aperture:Aperture;wpMood=editorial:Editorial focus:Focus;wpFit=cover:Cover contain:Contain;mas=crab:Crab minis:Minis quad:Quad quad-minis:QuadMinis;aiThought=machine:Machine ai:Llm llm:Llm;dock.ai.=preload expand bilingual;dock.sys.=stable:channelStable beta:channelBeta;=keyboard3d:wsPicker3d',(o,p,vs)=>{for(const x of vs.split(' ')){const[k,v]=x.split(':');o[k]=p+(v||k);}}));
const VAL_9LOC=F(unp('compact=紧凑|精簡|Compact|コンパクト|간략|Compacto|Compact|Kompakt|Kompakt;both=双槽|雙槽|Both|両方|모두|Ambas|Les deux|Beide|İkisi;builtin=内置面板|內建面板|Side Pane|右パネル|사이드 패널|Panel lateral|Panneau latéral|Seitenpanel|Yan Panel;external=浏览器|瀏覽器|External|外部|외부|Externo|Externe|Extern|Harici;smooth=顺滑|順滑|Smooth|スムーズ|부드럽게|Suave|Fluide|Sanft|Akıcı;instant=瞬移|瞬移|Instant|即時|즉시|Instantáneo|Instantané|Sofort|Anlık',(o,k,v)=>{o[k]=v.split('|');}));
const LOC_IDX=F({'zh-CN':0,'zh-TW':1,en:2,ja:3,ko:4,es:5,fr:6,de:7,tr:8});
const LANG_NAMES=F(unp('zh-CN=简体中文;zh-TW=繁體中文;en=English;ja=日本語;ko=한국어;es=Español;fr=Français;de=Deutsch;tr=Türkçe',(o,k,v)=>{o[k]=v;}));
function collectMods(S,DEF,SKIP,st){
  const o=[];
  for(const[k,d]of Object.entries(DEF)){if(SKIP.has(k))continue;const c=S.config[k];if(c!==void 0&&c!==d)o.push({key:k,current:c,defVal:d,tab:keyToTab(k)});}
  if(st&&isF(st.getState)&&isF(st.isModified)){
    const wp=st.getState()?.wallpaper;
    if(wp){
      const sk='dark',sl=wp.slots?.dark||{},wc=wp.config||{};
      for(const k of Object.keys(WP_I18N)){
        if(k==='adaptiveTint'){if(wc.adaptiveTint!==void 0&&Boolean(wc.adaptiveTint)!==true)o.push({key:'wp.adaptiveTint',wpField:k,slotKey:sk,current:false,defVal:true,tab:'wallpaper',subtab:'optics'});continue;}
        if(k==='fit'&&(!sl?.source?.kind||sl.source.kind==='builtin'))continue;
        if(st.isModified('wp.'+k,sk)){
          const cur=k==='opacity'?(sl.exposure??sl.opacity??wc.exposure??wc.opacity):(k==='bottomAura'?(sl.advanced?.bottomAura??wc.advanced?.bottomAura??sl.bottomAura??wc.bottomAura):(sl[k]!==void 0?sl[k]:wc[k]));
          o.push({key:'wp.'+k,wpField:k,slotKey:sk,current:cur,defVal:st.getDefaultValue('wp.'+k,sk),tab:'wallpaper',subtab:'optics'});
        }
      }
    }
  }
  return o;
}
function formatModVal(t,lang,tabLbl,k,v){
  if(v===true||v==='on')return t('dock.common.on');if(v===false||v==='off')return t('ao.off');
  if(v==='auto')return t(k==='themeOverride'?'appThemeAuto':'dock.common.auto');if(v===''||v===null||v===void 0)return t('ao.def');
  const s=String(v);
  if(k==='language'&&LANG_NAMES[s])return LANG_NAMES[s];
  if(k==='hiddenDockTabs')return s.split(',').map((i)=>i.trim()).filter(Boolean).map((i)=>tabLbl(i)).join(', ')||t('ao.def');
  if(k==='ambientIntensity'&&/^\d+$/.test(s))return `${s}%`;if(k==='targetFps'&&/^\d+$/.test(s))return `${s} FPS`;
  if(k==='wp.opacity'&&Number.isFinite(Number(v)))return `${Math.round(Number(v)*100)}%`;
  if(k==='wp.blurPx'&&Number.isFinite(Number(v)))return `${Math.round(Number(v))}px`;
  if(s==='immersive')return t(k==='thoughtView'?'dock.ai.immersive':'wpMoodImmersive');
  if(s==='standard')return t(k==='periodicModelPicker'?'wsPicker2d':'ao.std');if(s==='classic')return t(k==='themeId'?'appThemeClassic':'ao.classic');
  if(VAL_I18N[s])return t(VAL_I18N[s]);if(VAL_9LOC[s])return VAL_9LOC[s][LOC_IDX[lang]??2]||VAL_9LOC[s][2];return s;
}
function resolveModTitle(o,mods,ctx,t){
  if(o.wpField&&WP_I18N[o.wpField])return t(WP_I18N[o.wpField]);
  let x=null;try{x=isF(mods?.[o.tab]?.getSearchItems)?mods[o.tab].getSearchItems(ctx):null;}catch{}
  if(Array.isArray(x)){const h=x.find((u)=>u&&(u.key===o.key||u.id===`${o.tab}:${o.key}`)),l=h&&(h.title||h.label);if(typeof l==='string'&&l.trim())return l.trim();}
  return KEY_I18N[o.key]?t(KEY_I18N[o.key]):o.key;
}
function focusFieldIn(main,raw,pulseCls,tT,isDead){
  const s=String(raw||'').trim().replace(/[^a-zA-Z0-9_.-]/g,'');if(!s||!main)return null;
  let g=q(main,`[data-field-id="${s}"]`)||q(main,`#${s.replace(/\./g,'\\.')}`);
  if(!g)for(const a of'prism-control prism-key dock-section dock-control dock-setting dock-group'.split(' '))if((g=q(main,`[data-${a}="${s}"]`)))break;
  if(!g)return null;
  const op=(n)=>{if(n&&!n.open){n.open=true;sa(n,'open','');}};
  const uncol=(n)=>{if(!n)return;if(ga(n,'data-collapsed')==='1'||n.inert||n.hasAttribute?.('inert')||n.classList?.contains?.('ws-subparams')){sa(n,'data-collapsed','0');if('inert'in n)n.inert=false;n.removeAttribute?.('inert');n.removeAttribute?.('aria-hidden');}};
  for(let p=g;p&&p!==main;p=p.parentElement||p.parentNode){if(String(p.tagName||'').toUpperCase()==='DETAILS')op(p);uncol(p);}
  op(q(g,'details'));uncol(q(g,'.ws-subparams'));
  try{g.scrollIntoView?.({behavior:'smooth',block:'center'});}catch{}
  g.classList?.add?.(pulseCls);
  try{(/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(String(g.tagName||'').toUpperCase())?g:q(g,'input,select,textarea,button,[tabindex]'))?.focus?.();}catch{}
  const id=setTimeout(()=>{tT?.delete?.(id);if(!isDead?.())g.classList?.remove?.(pulseCls);},1800);tT?.add?.(id);
  return g;
}
const api={ICONS,TRIG_CSS_ID,mkIcon,getPortal,isMac,measureTitlebarInset:mInset,isPrev,keyToTab,collectMods,formatModVal,resolveModTitle,focusFieldIn,createDockHostTrigger,createHostTrigger:createDockHostTrigger};
G.__agPrismDockHostTrigger=api;if(typeof window!=='undefined'&&window!==G)window.__agPrismDockHostTrigger=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
