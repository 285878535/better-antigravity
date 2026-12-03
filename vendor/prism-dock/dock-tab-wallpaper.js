// Obsidian Prism Dock — Wallpaper Tab Slim Shell (3 Flat Subtabs + Dynamic Dark/Light Slot + Undo Disable)
(function(root){
'use strict';
const G=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
if(!G)return;
const GOLDEN_WORLDS='obsidian-caustics|Caustics|#0f1628,#23498f 55%,#5b8ff9;daylight-blinds|Blinds|#e5ecf6,#c7d6ec 52%,#f4e6d2;liquid-mica|Mica|#171c2b,#3c4d73 50%,#8fa8d8;obsidian-facets|Facets|#12131c,#2b2f45 55%,#626c94;monolith-meridian|Meridian|#161b26,#36425c 50%,#c49a6c'
  .split(';').map((r)=>{const[id,fb,g]=r.split('|');return{id,tKey:'wpWorld'+fb,fb,grad:`linear-gradient(135deg,${g})`};});
const LRE=/^(http:\/\/127\.0\.0\.1:\d{1,5})(?:\/|$)/i,VRE=/\.(?:mp4|webm|mov|mkv|m4v)(?:[?#]|$)/i;
const A=Array.isArray,S=String,O=(v)=>!!(v&&typeof v==='object'&&!A(v)),Fn=(v)=>typeof v==='function',St=(v)=>typeof v==='string';
const gw=(k)=>G[k]||(typeof window!=='undefined'?window[k]:null)||null;
const ui={subtab:'gallery',localFilter:'all',galleryQuery:'',gallerySource:'all',steamCandidates:[],steamItems:[],studioToken:'',footerEl:null,dlcOk:false,dlcChk:false,ep:-1,renderGen:0,box:null,stickyEl:null,subBarHost:null,lastSub:'',rSig:'',activeSceneId:''};
const lm=(k,rel,m)=>{const x=gw(k);if(x&&Fn(x[m]))return x;try{const r=typeof require==='function'&&require(rel);if(r&&Fn(r[m]))return r;}catch{}return null;};
const gal=()=>lm('__agPrismDockWpGallery','./dock-wp-gallery.js','renderGallery');
const opt=()=>lm('__agPrismDockWallpaperOptics','./dock-tab-wallpaper-optics.js','renderOptics');
const weP=()=>lm('__agPrismDockWeProps','./dock-we-props.js','mountSceneSlot');
const tx=(c,k,fb)=>{try{const r=c?.t?.(k);if(St(r)&&r.trim()&&r!==k)return r;}catch{}return fb||k;};
const clr=(e)=>{while(e?.firstChild)e.removeChild(e.firstChild);};
const td=(s)=>({'data-testid':'prism-wp-'+s});
const mk=(c,t,a,ch)=>{const o=O(a)?a:{},n=c?.el?.(t,o);if(!n)return null;if(o.class&&n.className!==o.class)n.className=o.class;if(A(ch))for(const x of ch)if(O(x))n.appendChild(x);return n;};
const dv=(c,cl,ch,ex)=>mk(c,'div',St(ex)?{class:cl,...td(ex)}:{class:cl,...ex},ch);
const bt=(c,cl,t,fn,id)=>{const b=mk(c,'button',{type:'button',class:cl,text:t,...(id?td(id):null)});if(fn)b.addEventListener('click',fn);return b;};
const bn=(p)=>S(p||'').trim().split(/[/\\]/).pop()||'';
const nP=(p)=>S(p||'').trim().replace(/\\/g,'/').toLowerCase();
const pS=(...a)=>a.find((v)=>St(v)&&v.trim())?.trim()||'';
const gWp=(c)=>{const wp=O(c?.state?.wallpaper)?c.state.wallpaper:O(c?.state?.wallpaperState)?c.state.wallpaperState:{};return{wp,cfg:O(wp.config)?wp.config:wp};};
const resolveSlotKey=()=>'dark';
const gSc=(cfg)=>{const sl=cfg?.slots,r=sl?.dark||cfg?.activeSlot||sl?.light;return O(r)?r:{};};
const pickPreTheme=(c,wp,cfg)=>{
  const ok=(x)=>(x==='auto'||x==='dark'||x==='light'?x:'');
  return ok(cfg?.preWallpaperTheme)||ok(wp?.preWallpaperTheme)||ok((c?.store||gw('__agPrismDockStore'))?.getState?.()?.wallpaper?.preWallpaperTheme)||ok(c?.state?.config?.themeOverride)||'auto';
};
const prePayload=(c)=>{const{cfg}=gWp(c);if(cfg.enabled)return{};const ov=c?.state?.config?.themeOverride;return{preWallpaperTheme:(ov==='auto'||ov==='dark'||ov==='light')?ov:'auto'};};
const gIt=(wp)=>A(wp.steam?.items)&&wp.steam.items.length?wp.steam.items:ui.steamItems;
const tdS=(s)=>'[data-testid="prism-wp-'+s+'"]',qs=(n,s)=>n?.querySelector?.(s),stSel=tdS('sticky');
const showErr=(c,e)=>Fn(c?.showHumanError)?c.showHumanError(e):Fn((c?.bridges||gw('__agPrismDockBridges'))?.showHumanError)?(c?.bridges||gw('__agPrismDockBridges')).showHumanError(e,{ctx:c}):(c?.toast?.(tx(c,'er.gen.w'),'err'),null);
const rBase=(w,g)=>{const h=pS(w.studioBaseUrl,g.studioBaseUrl,w.mediaUrl,g.mediaUrl,g.slotMediaUrls?.dark,g.slotMediaUrls?.light),p=+w.studioPort||+g.studioPort||+w.diagnostics?.serverPort||0;return LRE.test(h)?LRE.exec(h)[1]:(p>0&&p<=65535&&Number.isInteger(p)?'http://127.0.0.1:'+p:'');};
const rTok=(c,w,g)=>pS(w.studioToken,g.studioToken,c?.state?.studioToken,ui.studioToken,G.__SIDECAR_UI_TOKEN__);
const thU=(c,w,g,rt)=>{const b=rBase(w,g);if(!b)return'';const r=rt[0]==='/'?rt:'/'+rt,t=rTok(c,w,g);return!t||/[?&]token=/.test(r)?b+r:b+r+(r.includes('?')?'&':'?')+'token='+encodeURIComponent(t);};
const mU=(w,g,id)=>{const b=pS(w.masterAssets?.[id]?.beauty,g.masterAssets?.[id]?.beauty);return LRE.test(b)?b:(id==='daylight-blinds'?thU(null,w,g,'/masters/daylight-blinds.avif'):'');};
const syncSt=(c,o)=>{try{(c?.store||gw('__agPrismDockStore'))?.setWallpaperState?.(o);}catch{}};

function resolveActiveScene(wp,cfg){
  const skKey='dark';
  const hasSlots=O(cfg?.slots);
  const sc=hasSlots?(O(cfg.slots.dark)?cfg.slots.dark:{}):(O(cfg?.activeSlot)?cfg.activeSlot:{});
  const src=O(sc.source)?sc.source:{},sm=O(cfg?.slotMediaMeta?.[skKey])?cfg.slotMediaMeta[skKey]:{};
  const it=gIt(wp),srcSid=src.kind==='steam'&&src.steamId?S(src.steamId):'';
  const liveSlotOk=sm.liveScene?.workshopId||(!hasSlots&&cfg?.liveScene?.workshopId)||'';
  const sid=S(srcSid||liveSlotOk||(ui.activeSceneId&&srcSid===ui.activeSceneId?ui.activeSceneId:''));
  const found=sid?it.find((x)=>S(x?.id)===sid&&x?.type==='scene'):null;
  const mt=S(sm.mediaType||sc.mediaType||(!hasSlots?cfg?.mediaType:'')||''),sk=S(src.kind||'');
  const isScene=!!(found||sk==='scene'||sk==='live-scene'||mt==='scene'||mt==='live-scene'||sc.bakedScene===true||src.bakedScene===true||(!hasSlots&&cfg?.bakedScene===true));
  if(!isScene)return{isScene:false,item:null};
  return{isScene:true,item:found||(sid?{id:sid,title:sm.title||bn(src.path||(!hasSlots?cfg?.mediaPath:''))||'Steam #'+sid,type:'scene'}:null)};
}
function syncR(c,r){
  if(!O(r))return;const g=gal();if(g?.syncResp)return g.syncResp(c,r,ui,syncSt);
  const t=pS(r.studioToken,r.config?.studioToken,r.uiToken);if(t)ui.studioToken=t;
  if(!O(c?.state))return;
  const nx={...(O(c.state.wallpaper)?c.state.wallpaper:null),...(O(r.config)?{...r.config,config:r.config}:null),...(O(r.steam)?{steam:r.steam}:null)};
  for(const k of'diagnostics masterAssets studioBaseUrl studioPort serverRunning preWallpaperTheme'.split(' '))if(r[k]!==undefined)nx[k]=r[k];
  nx.activeSlotKey='dark';nx.effectiveSlotKey='dark';
  if(t)nx.studioToken=c.state.studioToken=t;c.state.wallpaper=nx;syncSt(c,nx);
}
async function callWp(c,act,p,o){
  if(!Fn(c?.callWallpaper))return{ok:false,error:'wallpaper_rpc_unavailable'};
  try{const r=await c.callWallpaper(act,p||{});if(r&&r.ok!==false)syncR(c,r);else if(r&&!o?.silentError)showErr(c,r);if(!o?.skipRefresh)c.refresh?.();return r;}
  catch(e){if(!o?.silentError)showErr(c,e||{offline:true});return{ok:false,error:S(e?.message||e)};}
}
const mkSeg=(c,pfx,cur,opts,fn,cmp,ex)=>dv(c,(cmp?'seg-group is-compact':'seg-group')+(ex?' '+ex:''),opts.map(([v,l])=>{
  const a=S(cur)===S(v),b=bt(c,a?'seg-btn is-active':'seg-btn',l,()=>fn(v),pfx+'-'+v);
  b.setAttribute('aria-pressed',S(a));b.setAttribute('data-value',S(v));return b;
}),{role:'group'});
function sD(c,wp,cfg,eff){
  const sc=gSc(cfg,eff),it=gIt(wp),s=O(sc.source)?sc.source:{},w=GOLDEN_WORLDS.find((x)=>x.id===s.builtinId)||GOLDEN_WORLDS[0],dn=tx(c,w.tKey,w.fb);
  let tu=mU(wp,cfg,w.id),nm=s.kind==='builtin'||!cfg.mediaPath?dn:bn(cfg.mediaPath)||dn;
  if(s.kind==='steam'&&s.steamId){tu=thU(c,wp,cfg,'/api/wallpaper/media/steam-thumb/'+encodeURIComponent(S(s.steamId)));nm=it.find((x)=>S(x.id)===S(s.steamId))?.title||'Steam #'+s.steamId;}
  else if(s.kind==='local'&&s.path){nm=bn(s.path);const u=pS(cfg.slotMediaUrls?.[eff],wp.slotMediaUrls?.[eff],wp.mediaUrl,cfg.mediaUrl);tu=!VRE.test(s.path+u)&&cfg.mediaType!=='video'&&LRE.test(u)?u:'';}
  return{sc,w,tu,nm,en:!!cfg.enabled,it};
}
const yn=(b)=>b?'true':'false';
function apStrip(c,st,d,eff){
  if(!st)return;const sw=qs(st,tdS('master-enabled')),rb=qs(st,'.dock-reset-btn'),cs=qs(st,tdS('current-strip'));
  if(cs)cs.setAttribute?.('data-slot',eff);
  if(sw){if('checked'in sw)sw.checked=d.en;sw.setAttribute?.('aria-checked',yn(d.en));sw.classList?.toggle?.('is-on',d.en);}
  if(rb){rb.hidden=!d.en;rb.classList?.toggle?.('is-modified',d.en);}
  const ne=qs(st,'.wp-strip-name');if(ne){ne.textContent=d.nm;ne.setAttribute?.('title',d.nm);}
  const tm=qs(st,'.wp-thumb-mini');if(!tm)return;
  if(tm.style)tm.style.backgroundImage=d.w.grad;
  const ex=tm.querySelector?.('img.wp-card-canvas');
  if(d.tu&&LRE.test(d.tu)){if(ex){if(ex.src!==d.tu)ex.src=d.tu;}else{const im=mk(c,'img',{class:'wp-card-canvas',alt:'',src:d.tu,style:{objectFit:'cover'}});im.addEventListener('error',()=>im.parentNode?.removeChild?.(im));tm.appendChild(im);}}
  else ex?.parentNode?.removeChild?.(ex);
}
function buildSubTabs(c,kit,sceneActive){
  const items=[
    {id:'gallery',label:tx(c,'wpSubGallery'),testId:'prism-wp-subtab-gallery'},
    {id:'optics',label:tx(c,'wpSubOptics'),testId:'prism-wp-subtab-optics'},
  ];
  if(sceneActive)items.push({id:'scene',label:tx(c,'wpSubScene','Scene Props'),testId:'prism-wp-subtab-scene'});
  const onPick=(v)=>{
    if(ui.subtab===v)return;
    if(v==='optics'||v==='scene')gal()?.disposeActive?.('subtab-'+v);
    if(v!=='scene')weP()?.disposeActive?.();
    ui.subtab=v;c.onSubtabChange?.(v);
    if(ui.box)render(ui.box,c);else c.refresh?.();
  };
  return Fn(kit?.createSubTabs)?kit.createSubTabs(c,items,ui.subtab,onPick):dv(c,'dock-subtabs',[mkSeg(c,'subtab',ui.subtab,items.map((x)=>[x.id,x.label]),onPick)],'subtabs');
}
function syncSubtabBar(c,sceneActive){
  if(!sceneActive&&ui.subtab==='scene'){ui.subtab='gallery';c.onSubtabChange?.('gallery');if(ui.box)return render(ui.box,c);}
  const kit=c?.uiKit||gw('__agPrismDockUiKit');
  if(!ui.subBarHost||!kit)return;
  clr(ui.subBarHost);
  ui.subBarHost.appendChild(buildSubTabs(c,kit,sceneActive));
}
function syncActiveSelection(c){
  if(!c)return;const{wp,cfg}=gWp(c),eff=resolveSlotKey(c),d=sD(c,wp,cfg,eff),sn=resolveActiveScene(wp,cfg,eff);
  syncSt(c,{activeSlotKey:eff,effectiveSlotKey:eff,config:cfg,slots:cfg.slots});
  apStrip(c,ui.stickyEl||ui.box?.querySelector?.(stSel)||c.shadow?.querySelector?.(stSel),d,eff);
  syncSubtabBar(c,sn.isScene);
  gal()?.syncActiveSelection?.(c,bridge);
}
function openSceneSubtab(c,sceneId){
  if(sceneId)ui.activeSceneId=S(sceneId);
  ui.subtab='scene';c?.onSubtabChange?.('scene');
  if(ui.box)render(ui.box,c);else c?.refresh?.();
}
const bridge=Object.freeze({GOLDEN_WORLDS,state:ui,tx,mk,clearNode:clr,baseName:bn,normPath:nP,getWp:gWp,resolveSlotKey,getSlotCfg:gSc,prePayload,resolveLoopbackBase:rBase,resolveStudioToken:rTok,buildThumbUrl:thU,buildMasterUrl:mU,syncStoreWp:syncSt,syncResp:syncR,callWp,makeSeg:mkSeg,syncActiveSelection,openSceneSubtab,onDlcStateChanged:(c,on)=>{ui.dlcOk=!!on;ui.dlcChk=true;gal()?.syncFooter?.(c,bridge);}});

function mountGal(slot,c,gen){
  const m=gal();if(m)return m.renderGallery(slot,c,bridge);
  clr(slot);slot.appendChild(dv(c,'empty-state-muted',null,{...td('gallery-loading'),text:tx(c,'dock.sys.loadingModules')}));
  const ok=()=>ui.renderGen===gen&&ui.subtab==='gallery'&&c?.state?.open!==false&&c?.hostEl?.getAttribute?.('data-dock-open')!=='0'&&slot.parentNode&&slot.isConnected!==false&&(!c?.state?.activeTab||c.state.activeTab==='wallpaper');
  const rty=()=>ok()&&(clr(slot),slot.appendChild(dv(c,'empty-state-muted dock-empty-inline',[mk(c,'span',{text:tx(c,'statusOffline')}),bt(c,'btn-subtle','\u21bb '+tx(c,'wpSubGallery'),()=>mountGal(slot,c,gen),'gallery-retry')])));
  if(!Fn(c?.callDock))return rty();
  ui.galP=ui.galP||Promise.resolve(c.callDock('wp-gallery-open',{})).finally(()=>{ui.galP=null;});
  void ui.galP.then((r)=>ok()&&(r&&r.ok!==false&&gal()?gal().renderGallery(slot,c,bridge):rty()),rty);
}
function mountSceneTab(slot,c,gen,eff,wp,cfg,sn){
  const showDlc=cfg?.showDownloadableContent!==false&&c?.state?.config?.showDownloadableContent!==false;
  const sm=O(cfg.slotMediaMeta?.[eff])?cfg.slotMediaMeta[eff]:{};
  const draw=(m)=>m.renderSceneTab(slot,c,{
    installed:ui.dlcOk,showDownloadableContent:showDlc,steamItem:sn.item,slotKey:eff,
    callWp:(act,p,o)=>callWp(c,act,p,o),
    activeSlotMediaType:sm.mediaType||cfg.slots?.[eff]?.mediaType||cfg.mediaType||'',
    activeLiveScene:sm.liveScene||cfg.liveScene||null,
    onInstalled:()=>{ui.dlcOk=ui.dlcChk=true;gal()?.syncFooter?.(c,bridge);if(ui.box)render(ui.box,c);},
  });
  const m=weP();if(m&&Fn(m.renderSceneTab))return draw(m);
  clr(slot);slot.appendChild(dv(c,'empty-state-muted',null,{...td('scene-loading'),text:tx(c,'dock.sys.loadingModules')}));
  const ok=()=>ui.renderGen===gen&&ui.subtab==='scene'&&slot.parentNode&&slot.isConnected!==false;
  const showFail=(err)=>{
    if(!ok())return;clr(slot);
    const kit=c?.uiKit||gw('__agPrismDockUiKit'),retry=()=>mountSceneTab(slot,c,gen,eff,wp,cfg,sn);
    if(Fn(kit?.createHumanErrorCard)){slot.appendChild(kit.createHumanErrorCard(c,err||{code:'dlc_download_failed'},(id)=>{if(id==='retry')retry();},{onDismiss:()=>clr(slot)}));return;}
    slot.appendChild(dv(c,'dock-human-error',[dv(c,'err-what',null,{text:tx(c,'er.dlc.w')}),dv(c,'dock-human-error-foot',[bt(c,'btn-subtle dock-btn-sm',tx(c,'errAct.retry'),retry,'scene-retry')])],{role:'alert',...td('scene-error')}));
  };
  if(!Fn(c?.callDock))return showFail({code:'bridge_offline'});
  ui.weP=ui.weP||Promise.resolve(c.callDock('we-scene-props-open',{})).finally(()=>{ui.weP=null;});
  void ui.weP.then((r)=>{const m2=weP();if(ok()){if(r&&r.ok!==false&&m2&&Fn(m2.renderSceneTab))draw(m2);else showFail(r||{code:'dlc_download_failed'});}},showFail);
}

function render(box,c){
  const kit=c?.uiKit||gw('__agPrismDockUiKit');if(!box||!c||!kit)return;
  const{wp,cfg}=gWp(c),eff=resolveSlotKey(c),sn=resolveActiveScene(wp,cfg,eff);
  if(/^(?:gallery|optics|scene)$/.test(c.state?.activeSubtab||''))ui.subtab=c.state.activeSubtab;
  if(ui.subtab==='scene'&&!sn.isScene){ui.subtab='gallery';c.onSubtabChange?.('gallery');}
  const d=sD(c,wp,cfg,eff),{sc,it}=d,lb=cfg.library,mp=(a,f)=>A(a)?a.map(f):'';
  const sig=[nP(c.lang||c.state?.lang||''),eff,ui.localFilter,+ui.dlcOk,+sn.isScene,ui.steamCandidates.length,cfg.steam?.authorizedRoot||wp.steam?.authorizedRoot||'',mp(lb?.recent,(x)=>x?.id),mp(lb?.favorites,(x)=>x),mp(it,(x)=>x?.id+':'+x?.type)].join('|');
  if(box===ui.box&&ui.lastSub===ui.subtab&&ui.subtab==='gallery'&&ui.rSig===sig&&qs(box,stSel)&&qs(box,tdS('gallery-host'))&&qs(box,tdS('zone-light'))){
    syncActiveSelection(c);gal()?.syncFooter?.(c,bridge);return;
  }
  const gen=++ui.renderGen;gal()?.disposeActive?.('rerender');weP()?.disposeActive?.();clr(box);
  ui.box=box;ui.lastSub=ui.subtab;ui.rSig=sig;
  if(!ui.hydrated&&!ui.hydrating&&Fn(c?.callWallpaper)){
    if(wp.slots||wp.config)ui.hydrated=true;
    else{ui.hydrating=true;const done=()=>{ui.hydrating=false;ui.hydrated=true;gal()?.onHydrated?.(c,bridge);};void callWp(c,'get-state',{},{silentError:true}).then(done,done);}
  }
  syncSt(c,{activeSlotKey:'dark',effectiveSlotKey:'dark',config:cfg,slots:cfg.slots});
  const sv=(v)=>{
    const on=!!v,st0=gWp(c),h=c?.doc?.documentElement,wc=c?.win?.__agPrismWallpaper||gw('__agPrismWallpaper');
    const ov=c?.state?.config?.themeOverride,curOv=(ov==='auto'||ov==='dark'||ov==='light')?ov:'auto';
    if(on){
      const pre=st0.cfg.enabled?pickPreTheme(c,st0.wp,st0.cfg):curOv;
      syncSt(c,{enabled:true,preWallpaperTheme:pre,config:{...st0.cfg,enabled:true,preWallpaperTheme:pre}});
      if(Fn(wc?.applyConfig))try{wc.applyConfig({...st0.cfg,enabled:true,preWallpaperTheme:pre});}catch{}
      else if(h)try{h.setAttribute?.('data-ag-prism-wallpaper','on');}catch{}
      void callWp(c,'save-config',{enabled:true,preWallpaperTheme:pre,slot:'dark',slotKey:'dark'},{skipRefresh:true}).then(()=>{syncActiveSelection(c);c.refresh?.({preserveScroll:true});});
    }else{
      const restore=pickPreTheme(c,st0.wp,st0.cfg);
      syncSt(c,{enabled:false,preWallpaperTheme:restore,config:{...st0.cfg,enabled:false,preWallpaperTheme:restore}});
      if(Fn(wc?.applyConfig))try{wc.applyConfig({...st0.cfg,enabled:false});}catch{}
      else if(h)try{h.removeAttribute?.('data-ag-prism-wallpaper');h.removeAttribute?.('data-ag-wp-live');}catch{}
      void callWp(c,'save-config',{enabled:false,preWallpaperTheme:restore,slot:'dark',slotKey:'dark'},{skipRefresh:true}).then(()=>{
        const tg=c?.win?.__agPrismToggleTheme||gw('__agPrismToggleTheme');
        if(Fn(tg))try{tg(restore,null,null,true);}catch{}
        else if(restore!==curOv&&Fn(c?.patchConfig))void c.patchConfig({themeOverride:restore},{rerender:false});
        syncActiveSelection(c);c.refresh?.({preserveScroll:true});
      });
    }
  };
  ui.subBarHost=dv(c,'wp-subtabs-host',[buildSubTabs(c,kit,sn.isScene)],'subtabs');
  const stEl=ui.stickyEl=kit.section(c,{
    id:'wp-sticky',className:'dock-group is-subdominant wp-sticky-card',attrs:td('sticky'),
    children:[
      kit.toggleRow(c,{key:'wp.enabled',title:tx(c,'wpMasterEnable'),checked:d.en,defaultValue:false,slotKey:eff,testId:'prism-wp-master-enabled',onChange:sv,onReset:sv}),
      dv(c,'wp-current-strip',[dv(c,'wp-thumb-mini',null,{'aria-hidden':'true'}),dv(c,'wp-strip-meta',[dv(c,'wp-strip-top',[dv(c,'wp-strip-titles wp-strip-info',[mk(c,'span',{class:'wp-strip-name'})])])])],{...td('current-strip'),'data-slot':eff}),
      ui.subBarHost,
    ],
  });
  apStrip(c,stEl,d,eff);
  if(stEl?.style)Object.assign(stEl.style,{position:'sticky',top:'0',zIndex:'6'});
  box.appendChild(stEl);
  if(ui.subtab==='optics')opt()?.renderOptics(box,c,{cfg,slotKey:eff,slotCfg:sc},(p,o)=>callWp(c,'save-config',p,o));
  else if(ui.subtab==='scene'){const s=dv(c,'wp-scene-host',null,'scene-host');box.appendChild(s);mountSceneTab(s,c,gen,eff,wp,cfg,sn);}
  else{const s=dv(c,'wp-gallery-host',null,'gallery-host');box.appendChild(s);mountGal(s,c,gen);}
  const dis=()=>{
    const fn=c.disableModuleWithUndo||c.bridges?.disableModuleWithUndo||gw('__agPrismDockBridges')?.disableModuleWithUndo;
    if(Fn(fn))return void fn({ctx:c,moduleId:'wallpaper',moduleLabel:tx(c,'tabWallpaper','Wallpaper'),fallbackTab:'appearance'});
  };
  ui.footerEl=mk(c,'footer',{class:'dock-footer-note','data-prism-control':'wp.disableModule',...td('quiet-footer')},[mk(c,'span',{class:'dock-footer-text',text:tx(c,'wpDisableDesc')}),dv(c,'dock-footer-actions',[bt(c,'btn-danger-quiet',tx(c,'wpDisableBtn'),dis,'disable-btn')])]);
  gal()?.syncFooter?.(c,bridge);box.appendChild(ui.footerEl);
}

function getSearchItems(c){
  const{wp,cfg}=gWp(c),eff=resolveSlotKey(c),hasScene=resolveActiveScene(wp,cfg,eff).isScene;
  const gG=tx(c,'wpSubGallery'),gO=tx(c,'wpSubOptics'),gS=tx(c,'wpSubScene'),rawO=opt()?.getOpticsSearchItems?.(c);
  const m=(r)=>{const[k,tk,kw,st]=r.split('|'),t=tx(c,tk),sub=st||'gallery';return{id:'wallpaper:'+k,key:k,fieldId:k,tab:'wallpaper',subtab:sub,subTab:sub,section:sub==='scene'?gS:gG,title:t,label:t,keywords:kw.split(' ')};};
  const base='wp.enabled|wpMasterEnable|wallpaper;wp.gallery|wpCuratedWorlds|world search filter;wp.local|wpLocalImport|local video;wp.steam|wpSteamTitle|steam scene dlc;wp.recent|wpRecentTitle|recent'.split(';');
  if(hasScene)base.push('wp.sceneProps|wpSubScene|scene properties we live wgc|scene');
  base.push('wp.disableModule|wpDisableBtn|disable uninstall');
  return[...base.map(m),...(A(rawO)?rawO.map((o)=>({...o,key:o.key||o.controlKey,fieldId:o.fieldId||o.key||o.controlKey,tab:'wallpaper',subtab:'optics',subTab:'optics',section:o.section||gO,title:o.title||o.label})):[])];
}
G.__agPrismDockModules=G.__agPrismDockModules||{};
const mod=G.__agPrismDockModules.wallpaper={render,getSearchItems,resolveSlotKey};
if(typeof module==='object'&&module&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
