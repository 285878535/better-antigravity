// Obsidian Prism Dock — Wallpaper Tab Slim Shell
(function(root){
'use strict';
const G=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:null);
if(!G)return;
const GOLDEN_WORLDS='obsidian-caustics|Caustics|#0f1628,#23498f 55%,#5b8ff9;daylight-blinds|Blinds|#e5ecf6,#c7d6ec 52%,#f4e6d2;liquid-mica|Mica|#171c2b,#3c4d73 50%,#8fa8d8;obsidian-facets|Facets|#12131c,#2b2f45 55%,#626c94;monolith-meridian|Meridian|#161b26,#36425c 50%,#c49a6c'
  .split(';').map((r)=>{const[id,fb,g]=r.split('|');return{id,tKey:'wpWorld'+fb,fb,grad:`linear-gradient(135deg,${g})`};});
const LRE=/^(http:\/\/127\.0\.0\.1:\d{1,5})(?:\/|$)/i,VRE=/\.(?:mp4|webm|mov|mkv|m4v)(?:[?#]|$)/i;
const A=Array.isArray,S=String,O=(v)=>!!(v&&typeof v==='object'&&!A(v)),Fn=(v)=>typeof v==='function',St=(v)=>typeof v==='string';
const gw=(k)=>G[k]||(typeof window!=='undefined'?window[k]:null)||null;
const ui={subtab:'gallery',activeSlotKey:'',lastHostTheme:'',localFilter:'all',steamCandidates:[],steamItems:[],studioToken:'',footerEl:null,dlcOk:false,dlcChk:false,ep:-1,renderGen:0};
const lm=(k,rel,m)=>{const x=gw(k);if(x&&Fn(x[m]))return x;try{const r=typeof require==='function'&&require(rel);if(r&&Fn(r[m]))return r;}catch{}return null;};
const gal=()=>lm('__agPrismDockWpGallery','./dock-wp-gallery.js','renderGallery');
const opt=()=>lm('__agPrismDockWallpaperOptics','./dock-tab-wallpaper-optics.js','renderOptics');
const tx=(c,k,fb)=>{try{const r=c?.t?.(k);if(St(r)&&r.trim()&&r!==k)return r;}catch{}return fb||k;};
const clr=(e)=>{while(e?.firstChild)e.removeChild(e.firstChild);};
const td=(s)=>({'data-testid':'prism-wp-'+s});
const mk=(c,t,a,ch)=>{const o=O(a)?a:{},n=c?.el?.(t,o);if(!n)return null;if(o.class&&n.className!==o.class)n.className=o.class;if(A(ch))for(const x of ch)if(x&&typeof x==='object')n.appendChild(x);return n;};
const dv=(c,cl,ch,ex)=>mk(c,'div',St(ex)?{class:cl,...td(ex)}:{class:cl,...ex},ch);
const bt=(c,cl,t,fn,id)=>{const b=mk(c,'button',{type:'button',class:cl,text:t,...(id?td(id):null)});if(fn)b.addEventListener('click',fn);return b;};
const bn=(p)=>S(p||'').trim().split(/[/\\]/).pop()||'';
const nP=(p)=>S(p||'').trim().replace(/\\/g,'/').toLowerCase();
const pS=(...a)=>a.find((v)=>St(v)&&v.trim())?.trim()||'';
const gWp=(c)=>{const wp=O(c?.state?.wallpaper)?c.state.wallpaper:O(c?.state?.wallpaperState)?c.state.wallpaperState:{};return{wp,cfg:O(wp.config)?wp.config:wp};};
const gSc=(cfg,k)=>{const sl=cfg?.slots,r=sl?.[cfg.syncLightDarkSlot&&sl.dark?'dark':k]||sl?.[k]||cfg.activeSlot;return O(r)?r:{};};
const rSlot=(c,wp,cfg)=>{
  const cur=(c?.state?.resolvedTheme||c?.state?.theme||wp.effectiveSlotKey||wp.activeSlotKey||cfg.activeSlotKey)==='light'?'light':'dark';
  if(ui.lastHostTheme&&ui.lastHostTheme!==cur){ui.activeSlotKey='';gal()?.onSlotOrContextChange?.('theme-switch');}
  ui.lastHostTheme=cur;return cfg.syncLightDarkSlot?'dark':(/^(?:dark|light)$/.test(ui.activeSlotKey)?ui.activeSlotKey:cur);
};
const rBase=(w,g)=>{const h=pS(w.studioBaseUrl,g.studioBaseUrl,w.mediaUrl,g.mediaUrl,g.slotMediaUrls?.dark,g.slotMediaUrls?.light),p=+w.studioPort||+g.studioPort||+w.diagnostics?.serverPort||0;return LRE.test(h)?LRE.exec(h)[1]:(p>0&&p<=65535&&Number.isInteger(p)?'http://127.0.0.1:'+p:'');};
const rTok=(c,w,g)=>pS(w.studioToken,g.studioToken,c?.state?.studioToken,ui.studioToken,G.__SIDECAR_UI_TOKEN__);
const thU=(c,w,g,rt)=>{const b=rBase(w,g);if(!b)return'';const r=rt[0]==='/'?rt:'/'+rt,t=rTok(c,w,g);return!t||/[?&]token=/.test(r)?b+r:b+r+(r.includes('?')?'&':'?')+'token='+encodeURIComponent(t);};
const mU=(w,g,id)=>{const b=pS(w.masterAssets?.[id]?.beauty,g.masterAssets?.[id]?.beauty);return LRE.test(b)?b:(id==='daylight-blinds'?thU(null,w,g,'/masters/daylight-blinds.avif'):'');};
const syncSt=(c,o)=>{try{(c?.store||gw('__agPrismDockStore'))?.setWallpaperState?.(o);}catch{}};
function syncR(c,r){
  if(!O(r))return;const g=gal();if(g?.syncResp)return g.syncResp(c,r,ui,syncSt);
  const t=pS(r.studioToken,r.config?.studioToken,r.uiToken);if(t)ui.studioToken=t;
  if(!O(c?.state))return;
  const nx={...(O(c.state.wallpaper)?c.state.wallpaper:null),...(O(r.config)?{...r.config,config:r.config}:null),...(O(r.steam)?{steam:r.steam}:null)};
  for(const k of['diagnostics','masterAssets','studioBaseUrl','studioPort','serverRunning'])if(r[k]!==undefined)nx[k]=r[k];
  if(t)nx.studioToken=c.state.studioToken=t;c.state.wallpaper=nx;syncSt(c,nx);
}
async function callWp(c,act,p,o){
  if(!Fn(c?.callWallpaper))return{ok:false,error:'wallpaper_rpc_unavailable'};
  try{const r=await c.callWallpaper(act,p||{});if(r&&r.ok!==false)syncR(c,r);else if(r?.error&&!o?.silentError)c.toast?.(S(r.error),'err');if(!o?.skipRefresh)c.refresh?.();return r;}
  catch(e){if(!o?.silentError)c.toast?.(tx(c,'statusOffline'),'err');return{ok:false,error:S(e?.message||e)};}
}
const mkSeg=(c,pfx,cur,opts,fn,cmp,ex)=>dv(c,(cmp?'seg-group is-compact':'seg-group')+(ex?' '+ex:''),opts.map(([v,l])=>{
  const a=S(cur)===S(v),b=bt(c,a?'seg-btn is-active':'seg-btn',l,()=>fn(v),pfx+'-'+v);
  b.setAttribute('aria-pressed',S(a));b.setAttribute('data-value',S(v));return b;
}),{role:'group'});
const bridge=Object.freeze({GOLDEN_WORLDS,state:ui,tx,mk,clearNode:clr,baseName:bn,normPath:nP,getWp:gWp,resolveSlotKey:rSlot,getSlotCfg:gSc,resolveLoopbackBase:rBase,resolveStudioToken:rTok,buildThumbUrl:thU,buildMasterUrl:mU,syncStoreWp:syncSt,syncResp:syncR,callWp,makeSeg:mkSeg,onDlcStateChanged:(c,on)=>{ui.dlcOk=!!on;ui.dlcChk=true;gal()?.syncFooter?.(c,bridge);}});

function mountGal(slot,c,gen){
  const m=gal();if(m)return m.renderGallery(slot,c,bridge);
  clr(slot);slot.appendChild(dv(c,'empty-state-muted',null,{...td('gallery-loading'),text:tx(c,'dock.sys.loadingModules')}));
  const ok=()=>ui.renderGen===gen&&ui.subtab==='gallery'&&c?.state?.open!==false&&c?.hostEl?.getAttribute?.('data-dock-open')!=='0'&&slot.parentNode&&slot.isConnected!==false&&(!c?.state?.activeTab||c.state.activeTab==='wallpaper');
  const rty=()=>ok()&&(clr(slot),slot.appendChild(dv(c,'empty-state-muted dock-empty-inline',[mk(c,'span',{text:tx(c,'statusOffline')}),bt(c,'btn-subtle','\u21bb '+tx(c,'wpSubGallery'),()=>mountGal(slot,c,gen),'gallery-retry')])));
  if(!Fn(c?.callDock))return rty();
  ui.galP=ui.galP||Promise.resolve(c.callDock('wp-gallery-open',{})).finally(()=>{ui.galP=null;});
  void ui.galP.then((r)=>ok()&&(r&&r.ok!==false&&gal()?gal().renderGallery(slot,c,bridge):rty()),rty);
}

function render(box,c){
  const kit=c?.uiKit||gw('__agPrismDockUiKit');if(!box||!c||!kit)return;
  const gen=++ui.renderGen;gal()?.disposeActive?.('rerender');gw('__agPrismDockWeProps')?.disposeActive?.();clr(box);
  const{wp,cfg}=gWp(c);
  if(!ui.hydrated&&!ui.hydrating&&Fn(c?.callWallpaper)){
    if(wp.slots||wp.config)ui.hydrated=true;
    else{ui.hydrating=true;const d=()=>{ui.hydrating=false;ui.hydrated=true;gal()?.onHydrated?.(c,bridge);};void callWp(c,'get-state',{},{silentError:true}).then(d,d);}
  }
  if(/^(?:gallery|optics)$/.test(c.state?.activeSubtab||''))ui.subtab=c.state.activeSubtab;
  const sk=rSlot(c,wp,cfg),sc=gSc(cfg,sk),syn=!!cfg.syncLightDarkSlot,eff=syn?'dark':sk;
  syncSt(c,{activeSlotKey:sk,syncLightDarkSlot:syn,config:cfg,slots:cfg.slots});
  const items=A(wp.steam?.items)&&wp.steam.items.length?wp.steam.items:ui.steamItems,s=O(sc.source)?sc.source:{},w=GOLDEN_WORLDS.find((x)=>x.id===s.builtinId)||GOLDEN_WORLDS[0];
  let tu=mU(wp,cfg,w.id),nm=s.kind==='builtin'||!cfg.mediaPath?tx(c,w.tKey,w.fb):bn(cfg.mediaPath)||tx(c,w.tKey,w.fb);
  if(s.kind==='steam'&&s.steamId){tu=thU(c,wp,cfg,'/api/wallpaper/media/steam-thumb/'+encodeURIComponent(S(s.steamId)));nm=items.find((x)=>S(x.id)===S(s.steamId))?.title||'Steam #'+s.steamId;}
  else if(s.kind==='local'&&s.path){nm=bn(s.path);const u=pS(cfg.slotMediaUrls?.[eff],wp.slotMediaUrls?.[eff],wp.mediaUrl,cfg.mediaUrl);tu=!VRE.test(s.path+u)&&cfg.mediaType!=='video'&&LRE.test(u)?u:'';}
  const tm=dv(c,'wp-thumb-mini',null,{style:{backgroundImage:w.grad},'aria-hidden':'true'});
  if(tu&&LRE.test(tu)){const im=mk(c,'img',{class:'wp-card-canvas',alt:'',decoding:'async',loading:'lazy',src:tu,style:{objectFit:'cover'}});im.addEventListener('error',()=>im.parentNode?.removeChild?.(im));tm.appendChild(im);}
  const seg=mkSeg(c,'slot',sk,[['dark',tx(c,'wpSlotDark')],['light',tx(c,'wpSlotLight')]],(v)=>{ui.activeSlotKey=v;gal()?.onSlotOrContextChange?.('slot-switch');if(O(c.state?.wallpaper))c.state.wallpaper.activeSlotKey=v;syncSt(c,{activeSlotKey:v});c.refresh?.();},true,'wp-slot-seg');
  if(syn){seg.hidden=true;seg.setAttribute?.('hidden','');}
  const tog=(k,tk,chk,id,rc)=>kit.toggleRow(c,{key:'wp.'+k,title:tx(c,tk),checked:chk,defaultValue:false,slotKey:eff,testId:'prism-wp-'+id,...(rc?{rowClass:rc}:null),onChange:(v)=>{if(k==='syncLightDarkSlot')gal()?.onSlotOrContextChange?.('sync-toggle');void callWp(c,'save-config',{[k]:v});},onReset:(d)=>{if(k==='syncLightDarkSlot')gal()?.onSlotOrContextChange?.('sync-toggle');void callWp(c,'save-config',{[k]:!!d});}});
  const stickySec=kit.section(c,{
    id:'wp-sticky',className:'dock-group is-subdominant wp-sticky-card',attrs:td('sticky'),
    children:[
      tog('enabled','wpMasterEnable',!!cfg.enabled,'master-enabled'),
      dv(c,'wp-current-strip',[tm,dv(c,'wp-strip-meta',[dv(c,'wp-strip-top',[dv(c,'wp-strip-titles wp-strip-info',[mk(c,'span',{class:'wp-strip-name',text:nm,title:nm}),mk(c,'span',{class:'wp-strip-editing',text:tx(c,eff==='light'?'wpEditingLight':'wpEditingDark'),...td('editing-label')})]),seg])])],{...td('current-strip'),'data-slot':eff}),
      tog('syncLightDarkSlot','wpSlotSync',syn,'sync-slots','ctrl-row wp-sync-row'),
      dv(c,'dock-subtabs',[mkSeg(c,'subtab',ui.subtab,[['gallery',tx(c,'wpSubGallery')],['optics',tx(c,'wpSubOptics')]],(v)=>{if(ui.subtab!==v){if(v==='optics')gal()?.disposeActive?.('subtab-optics');ui.subtab=v;c.refresh?.();}})],'subtabs'),
    ],
  });
  if (stickySec?.style) { stickySec.style.position = 'sticky'; stickySec.style.top = '0'; stickySec.style.zIndex = '6'; }
  box.appendChild(stickySec);
  if(ui.subtab==='optics')opt()?.renderOptics(box,c,{cfg,slotKey:sk,slotCfg:sc},(p,o)=>callWp(c,'save-config',p,o));
  else{const slot=dv(c,'wp-gallery-host',null,'gallery-host');box.appendChild(slot);mountGal(slot,c,gen);}
  const dis=()=>gal()?.openDisableModal?gal().openDisableModal(c,bridge):c.callDock?.('wp-gallery-open',{}).then(()=>gal()?.openDisableModal?.(c,bridge));
  ui.footerEl=mk(c,'footer',{class:'dock-footer-note','data-prism-control':'wp.disableModule',...td('quiet-footer')},[mk(c,'span',{class:'dock-footer-text',text:tx(c,'wpDisableDesc')}),dv(c,'dock-footer-actions',[bt(c,'btn-danger-quiet',tx(c,'wpDisableBtn'),dis,'disable-btn')])]);
  gal()?.syncFooter?.(c,bridge);box.appendChild(ui.footerEl);
}

function getSearchItems(c){
  const gG=tx(c,'wpSubGallery'),gO=tx(c,'wpSubOptics'),rawO=opt()?.getOpticsSearchItems?.(c);
  const m=(r)=>{const[k,tk,kw]=r.split('|'),t=tx(c,tk);return{id:'wallpaper:'+k,key:k,tab:'wallpaper',subtab:'gallery',section:gG,title:t,label:t,keywords:kw.split(' ')};};
  return[...'wp.enabled|wpMasterEnable|wallpaper;wp.syncLightDarkSlot|wpSlotSync|slot;wp.gallery|wpCuratedWorlds|world light zone 轻量;wp.local|wpLocalImport|local video;wp.steam|wpSteamTitle|steam scene engine dlc addon 引擎 拓展 扩展;wp.recent|wpRecentTitle|recent;wp.disableModule|wpDisableBtn|disable uninstall 卸载'.split(';').map(m),...(A(rawO)?rawO.map((o)=>({...o,key:o.key||o.controlKey,tab:'wallpaper',subtab:'optics',section:o.section||gO,title:o.title||o.label})):[])];
}
G.__agPrismDockModules=G.__agPrismDockModules||{};
const mod=G.__agPrismDockModules.wallpaper={render,getSearchItems};
if(typeof module==='object'&&module&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
