// Obsidian Prism Dock -- Appearance Tab (Theme & Skin, Color & Atmosphere, Typography, Home & Motion)
(function(G){'use strict';
if(!G)return;
const CC=Object.freeze({palette:true,lightPreset:true,darkAura:true,accentTone:true,cornerStyle:true,logoInk:true});
const DF=G.__agPrismDockStore?.DEFAULT_CONFIG||Object.freeze({themeOverride:'auto',themeId:'classic',palette:'obsidian',darkAuraStyle:'prism',darkAura:'balanced',lightPreset:'crystal',accentTone:'follow',ambientIntensity:'100',cornerStyle:'balanced',logoInk:'accent',userBubbleStyle:'classic',permissionIconTone:'off',chatFont:'default',chatFontCustom:'',codeFont:'default',codeFontCustom:'',homeLayout:'studio',homeGlow:true,homeRipple:true,convRipple:'off',motionLevel:'ultra',performanceMode:'balanced',targetFps:'180',codeLigatures:false,ignoreReducedMotion:false});
const LG=Object.freeze({palette:{claude:'warm'},performanceMode:{auto:'balanced',eco:'performance'}});
const C={mt:'',m:null,mp:'',dl:0,dp:0,ep:-1,packs:[]};
const tx=(x,k,fb)=>{if(typeof x?.t==='function'){try{const r=x.t(k);if(typeof r==='string'&&r.trim()&&r!==k)return r;}catch{}}return fb||k;};
const clr=(e)=>{if(e)while(e.firstChild)e.removeChild(e.firstChild);};
const mk=(x,tg,at,ch)=>{const a=at&&typeof at==='object'?at:{},n=typeof x?.el==='function'?x.el(tg,a):null;if(!n)return null;if(a.class&&n.className!==a.class)n.className=a.class;if(Array.isArray(ch))for(const c of ch)if(c&&typeof c==='object')n.appendChild(c);return n;};
const gC=(x)=>(x?.state?.config&&typeof x.state.config==='object'?x.state.config:(x?.state||{}));
const vO=(c,k)=>{const r=c[k];if(r===undefined||r===null)return DF[k];if(typeof DF[k]==='boolean')return typeof r==='boolean'?r:r==='on'||r==='true'||r==='1';const s=String(r),m=LG[k];return m&&Object.prototype.hasOwnProperty.call(m,s)?m[s]:s;};
const rTh=(x,c)=>{const o=vO(c,'themeOverride');if(o==='dark'||o==='light')return o;const s=x?.state||{},cd=s.resolvedTheme||s.effectiveTheme||s.hostTheme||s.activeTheme||s.theme;if(cd==='light'||cd==='dark')return cd;try{const a=typeof document!=='undefined'?document.documentElement?.getAttribute?.('data-ag-cs-theme'):'';if(a==='light'||a==='dark')return a;}catch{}return'dark';};
const gMf=(x,id)=>id==='classic'?{id:'classic',name:'Classic Obsidian',capabilities:{...CC}}:(x?.state?.themeManifest&&(!x.state.themeManifest.id||x.state.themeManifest.id===id)?x.state.themeManifest:(C.m&&C.mt===id?C.m:{id,name:id,capabilities:{...CC}}));
const hCap=(id,m,k)=>id==='classic'||!m?.capabilities||typeof m.capabilities!=='object'||!Object.prototype.hasOwnProperty.call(m.capabilities,k)||m.capabilities[k]!==false;
const listTh=(x)=>{
  const ls=[{id:'classic',value:'classic',label:tx(x,'appThemeClassic')}],seen=new Set(['classic','lithos-demo']),dl=x?.state?.dlcState||x?.state?.dlc,ep=Number(x?.state?.dlcEpoch||0);
  const src=dl?[...(dl.installed||[]),...(dl.packs||[])]:(C.ep===ep?C.packs:[]);
  for(const p of src){const id=typeof p?.id==='string'?p.id.trim():'';if(!id||seen.has(id)||p.kind!=='theme'||p.installed===false)continue;seen.add(id);ls.push({id,value:id,label:(typeof p.name==='string'&&p.name.trim())?p.name.trim():id});}
  return ls;
};
const showTh=(ls)=>Array.isArray(ls)&&ls.filter((x)=>x&&x.id&&x.id!=='lithos-demo').length>1;
const patch=(x,o)=>typeof x?.patchConfig==='function'?Promise.resolve(x.patchConfig(o)).catch((e)=>{if(typeof x.showHumanError==='function')x.showHumanError(e||{code:'config_write_failed'});else x.toast?.(tx(x,'statusOffline'),'err');return null;}):Promise.resolve(null);
const gK=(x)=>x?.uiKit||G.__agPrismDockUiKit||(typeof window!=='undefined'?window.__agPrismDockUiKit:null)||null;
const setTM=(x,v)=>{
  const m=(v==='dark'||v==='light'||v==='auto')?v:'auto';
  if(typeof x?.setThemeMode==='function')return Promise.resolve(x.setThemeMode(m));
  const w=x?.win||(typeof window!=='undefined'?window:G);
  if(typeof w?.__agPrismToggleTheme==='function'){try{const r=w.__agPrismToggleTheme(m);(G.__agPrismDockStore||w?.__agPrismDockStore)?.syncFromShell?.({config:{...gC(x),themeOverride:r?.themeOverride||m},themeOverride:r?.themeOverride||m,resolvedTheme:r?.effectiveTheme});return Promise.resolve(r);}catch{}}
  return patch(x,{themeOverride:m});
};
const syncA=(x,tid)=>{
  if(typeof x?.callDock!=='function')return;const st=x.state&&typeof x.state==='object'?x.state:null,ep=Number(st?.dlcEpoch||0);
  if(C.ep!==ep){C.ep=ep;C.dl=0;C.packs=[];}
  if(tid==='classic'){C.mt='classic';C.m={id:'classic',name:'Classic Obsidian',capabilities:{...CC}};}
  else if(st?.themeManifest?.id===tid){C.mt=tid;C.m=st.themeManifest;}
  else if(C.mt!==tid&&C.mp!==tid){C.mp=tid;void Promise.resolve(x.callDock('dlc-theme-manifest',{themeId:tid})).then((r)=>{if(C.mp===tid)C.mp='';if(r?.ok&&r.manifest){C.mt=tid;C.m=r.manifest;if(st)st.themeManifest=r.manifest;x.refresh?.();}}).catch(()=>{if(C.mp===tid)C.mp='';});}
  if(!st?.dlcState&&!st?.dlc&&!C.dl&&!C.dp){
    const prevHad=C.packs.some((p)=>p?.kind==='theme'&&p.installed!==false);
    C.dp=1;
    void Promise.resolve(x.callDock('dlc-state',{})).then((r)=>{
      C.dp=0;C.dl=1;C.ep=Number(st?.dlcEpoch||0);
      if(r?.ok){
        const ps=Array.isArray(r.installed)?r.installed:(Array.isArray(r.packs)?r.packs:[]);
        C.packs=ps;if(st&&!st.dlcState)st.dlcState=r;
        const nowHas=ps.some((p)=>p?.kind==='theme'&&p.installed!==false);
        if(nowHas||prevHad)x.refresh?.();
      }
    }).catch(()=>{C.dp=0;});
  }
};
const mRow=(x,k,lbl,ctrl,stk,onR,desc)=>{
  const ll=mk(x,'div',{class:'ctrl-label-line'},[mk(x,'span',{class:'ctrl-label',text:lbl})]),kit=gK(x),rc=typeof onR==='function'?onR:(k==='themeOverride'?()=>void setTM(x,DF.themeOverride):void 0);
  try{const b=kit?.resetButton?kit.resetButton(x,{key:k,defaultValue:DF[k],value:vO(gC(x),k),onReset:rc}):x.renderResetDot?.(k,DF[k],rc);if(b)ll.appendChild(b);}catch{}
  const lw=[ll];if(desc)lw.push(mk(x,'div',{class:'ctrl-desc',text:desc}));
  return mk(x,'div',{class:stk?'ctrl-row is-stacked':'ctrl-row','data-prism-control':k,'data-testid':`prism-dock-ctrl-${k}`},[mk(x,'div',{class:'ctrl-label-wrap'},lw),stk?ctrl:mk(x,'div',{class:'ctrl-action'},ctrl?[ctrl]:[])]);
};
const mSeg=(x,k,cur,os,onP)=>mk(x,'div',{class:'seg-group',role:'group','aria-label':k,'data-seg-count':String(os.length)},os.map(([v,l])=>{
  const a=String(cur)===String(v),b=mk(x,'button',{type:'button',class:a?'seg-btn is-active':'seg-btn',text:l,'aria-pressed':a?'true':'false','data-value':String(v),'data-testid':`prism-dock-${k}-${v}`});
  b.addEventListener('click',()=>{onP?onP(v):void patch(x,{[k]:v});});return b;
}));
const mSw=(x,k,ck)=>{const on=!!ck,b=mk(x,'button',{type:'button',class:'prism-switch',role:'switch','aria-checked':on?'true':'false','data-testid':`prism-dock-${k}-switch`});b.addEventListener('click',()=>void patch(x,{[k]:!on}));return b;};
const mSel=(x,k,cur,its,onP)=>{
  const s=mk(x,'select',{class:'prism-select','aria-label':k,'data-testid':`prism-dock-${k}-select`},its.map((it)=>{const v=String(Array.isArray(it)?it[0]:it.value);return mk(x,'option',{value:v,selected:v===String(cur),text:Array.isArray(it)?it[1]:it.label});}));
  s.value=String(cur);s.addEventListener('change',(ev)=>{const nx=String(ev?.target?ev.target.value:s.value);onP?onP(nx):void patch(x,{[k]:nx});});return s;
};
const mFont=(x,k,cur,lbl,ph)=>{
  let last=String(cur||'');const sv=tx(x,'dock.common.save');
  const inp=mk(x,'input',{type:'text',class:'prism-input is-full',value:last,placeholder:ph,maxlength:'160',autocomplete:'off',spellcheck:'false','data-testid':`prism-dock-${k}-input`});
  const ub=mk(x,'span',{class:'micro-badge is-warn',text:tx(x,'inputUnsaved'),hidden:true,'data-testid':`prism-dock-${k}-unsaved`});
  const bt=mk(x,'button',{type:'button',class:'btn-subtle',text:sv,title:`${sv} (Ctrl+S)`,'data-testid':`prism-dock-${k}-apply`});
  const isDirty=()=>String(inp.value||'').trim().slice(0,160)!==last;
  const syncD=()=>{const d=isDirty();ub.hidden=!d;bt.className=d?'btn-primary':'btn-subtle';};
  const go=()=>{const nx=String(inp.value||'').trim().slice(0,160);if(nx!==last){last=nx;syncD();void patch(x,{[k]:nx});}};
  if(typeof x?.registerDirtyGuard==='function'){const unreg=x.registerDirtyGuard('appearance',isDirty);if(typeof x?.onTabCleanup==='function')x.onTabCleanup(unreg);}
  inp.addEventListener('input',syncD);inp.addEventListener('blur',go);
  inp.addEventListener('keydown',(ev)=>{if(ev?.isComposing||ev?.keyCode===229)return;if(((ev?.ctrlKey||ev?.metaKey)&&String(ev?.key||'').toLowerCase()==='s')||ev?.key==='Enter'){ev.preventDefault?.();go();}});
  bt.addEventListener('click',go);
  return mRow(x,k,lbl,mk(x,'div',{style:'display:flex;flex-direction:column;gap:5px;width:100%'},[mk(x,'div',{style:'display:flex;gap:6px;width:100%'},[inp,bt]),mk(x,'div',{class:'dock-unsaved-bar'},[ub,mk(x,'span',{class:'dock-muted',text:'Ctrl+S'})])]),true);
};
const mGrp=(x,id,t,rs)=>{const ks=rs.filter(Boolean);return ks.length?mk(x,'section',{class:'dock-group','data-dock-section':id},[mk(x,'div',{class:'group-head'},[mk(x,'h3',{class:'group-title',text:t})]),...ks]):null;};

function render(ct,x){
  if(!ct||!x)return;clr(ct);
  const cfg=gC(x),rT=rTh(x,cfg),rawTid=vO(cfg,'themeId')||'classic',ths=listTh(x);
  const tid=ths.some((t)=>t.id===rawTid)?rawTid:'classic',mf=gMf(x,tid);
  const o=(id)=>tx(x,`ao.${id}`),sR=(k,lk,spec,dk)=>mRow(x,k,tx(x,lk),mSeg(x,k,vO(cfg,k),spec.split(' ').map((p)=>{const[v,t0]=p.split(':');return[v,t0?t0[0]==='@'?t0.slice(1):o(t0):o(v)];})),true,void 0,dk?tx(x,dk):'');
  const wR=(k,lk)=>mRow(x,k,tx(x,lk),mSw(x,k,vO(cfg,k)));
  syncA(x,tid);
  const onTC=(nx)=>void patch(x,{themeId:nx}).then(()=>{
    if(nx==='classic'){C.mt='classic';C.m={id:'classic',name:'Classic Obsidian',capabilities:{...CC}};if(x.state)x.state.themeManifest=C.m;x.refresh?.();return;}
    if(typeof x.callDock==='function')void Promise.resolve(x.callDock('dlc-theme-manifest',{themeId:nx})).then((r)=>{if(r?.ok&&r.manifest){C.mt=nx;C.m=r.manifest;if(x.state)x.state.themeManifest=r.manifest;}x.refresh?.();}).catch(()=>x.refresh?.());
  });
  const g1=mGrp(x,'appearance-theme',tx(x,'appGrpTheme'),[
    mRow(x,'themeOverride',tx(x,'appThemeMode'),mSeg(x,'themeOverride',vO(cfg,'themeOverride'),[['auto',tx(x,'appThemeAuto')],['dark',tx(x,'appThemeDark')],['light',tx(x,'appThemeLight')]],(v)=>void setTM(x,v)),true,()=>void setTM(x,DF.themeOverride)),
    showTh(ths)?mRow(x,'themeId',tx(x,'appThemeId'),mSel(x,'themeId',tid,ths,onTC)):null,
  ]);
  const cs=[];let hid=0;
  if(rT==='dark'){
    if(hCap(tid,mf,'palette'))cs.push(sR('palette','appPalette','host obsidian:obs warm'));else hid++;
    if(hCap(tid,mf,'darkAura')){cs.push(sR('darkAuraStyle','appDarkAuraStyle','prism neon'));cs.push(sR('darkAura','appDarkAura','subtle balanced:bal vivid'));}else hid+=2;
  }else if(hCap(tid,mf,'lightPreset'))cs.push(sR('lightPreset','appLightPreset','crystal:crys alabaster:alab'));else hid++;
  if(hCap(tid,mf,'accentTone'))cs.push(sR('accentTone','appAccentTone','follow cobalt iris amber mono'));else hid++;
  cs.push(sR('ambientIntensity','appAmbient','0:@0% 35:@35% 70:@70% 100:@100%'));
  if(hCap(tid,mf,'cornerStyle'))cs.push(sR('cornerStyle','appCornerStyle','sharp balanced:bal soft'));else hid++;
  if(hCap(tid,mf,'logoInk'))cs.push(sR('logoInk','appLogoInk','accent foreground:fg'));else hid++;
  cs.push(sR('userBubbleStyle','appUserBubbleStyle','classic prism aura','appUserBubbleStyleDesc'));
  cs.push(sR('permissionIconTone','appPermissionIconTone','off duotone','appPermissionIconToneDesc'));
  if(tid!=='classic'&&hid>0)cs.unshift(mk(x,'div',{class:'group-notice',text:tx(x,'appThemeHiddenNote'),'data-testid':'prism-dock-theme-cap-notice'}));
  const g2=mGrp(x,'appearance-atmosphere',tx(x,'appGrpAtmosphere'),cs);
  const cf=vO(cfg,'chatFont'),kf=vO(cfg,'codeFont');
  const g3=mGrp(x,'appearance-typo',tx(x,'appGrpTypo'),[
    mRow(x,'chatFont',tx(x,'appChatFont'),mSel(x,'chatFont',cf,[['default',o('def')],['system-sans',o('sysSans')],['noto-sans','Noto Sans'],['inter','Inter'],['harmony','HarmonyOS Sans'],['custom',o('custom')]])),
    cf==='custom'?mFont(x,'chatFontCustom',vO(cfg,'chatFontCustom'),tx(x,'appChatFontCustom'),'"Inter", "Noto Sans"'):null,
    mRow(x,'codeFont',tx(x,'appCodeFont'),mSel(x,'codeFont',kf,[['default',o('def')],['jetbrains','JetBrains Mono'],['cascadia','Cascadia Code'],['sfmono','SF Mono'],['custom',o('custom')]])),
    kf==='custom'?mFont(x,'codeFontCustom',vO(cfg,'codeFontCustom'),tx(x,'appCodeFontCustom'),'"JetBrains Mono", "Fira Code"'):null,
  ]);
  const g4=mGrp(x,'appearance-motion',tx(x,'appGrpMotion'),[
    sR('homeLayout','appHomeLayout','studio classic off'),
    wR('homeGlow','appHomeGlow'),wR('homeRipple','appHomeRipple'),
    sR('convRipple','appConvRipple','off subtle medium:med full'),
    sR('motionLevel','appMotionLevel','off subtle standard:std ultra'),
    sR('performanceMode','appPerfMode','balanced:bal performance:perf quality:qual'),
    sR('targetFps','appTargetFps','60:@60 120:@120 180:@180 native'),
  ]);
  const adv=mk(x,'details',{class:'prism-fold','data-dock-section':'appearance-advanced','data-testid':'prism-dock-appearance-advanced'},[
    mk(x,'summary',{class:'prism-fold-summary'},[mk(x,'span',{text:tx(x,'appAdvTitle')}),mk(x,'span',{class:'prism-fold-chevron',text:'▸','aria-hidden':'true'})]),
    mk(x,'div',{class:'prism-fold-body'},[wR('codeLigatures','appCodeLigatures'),wR('ignoreReducedMotion','appIgnoreReducedMotion')]),
  ]);
  for(const n of[g1,g2,g3,g4,adv])if(n)ct.appendChild(n);
}

const SRCH='themeOverride|0|appThemeMode|dark light auto;themeId|0|appThemeId|pack classic;palette|1|appPalette|obsidian warm host;darkAuraStyle|1|appDarkAuraStyle|glow prism neon;darkAura|1|appDarkAura|glow subtle vivid;lightPreset|1|appLightPreset|crystal alabaster;accentTone|1|appAccentTone|cobalt iris amber mono;ambientIntensity|1|appAmbient|glow;cornerStyle|1|appCornerStyle|radius sharp soft;logoInk|1|appLogoInk|color accent;userBubbleStyle|1|appUserBubbleStyle|bubble message classic prism aura glass;permissionIconTone|1|appPermissionIconTone|permission icon duotone tone shield;chatFont|2|appChatFont|font;chatFontCustom|2|appChatFontCustom|font custom;codeFont|2|appCodeFont|font mono;codeFontCustom|2|appCodeFontCustom|font custom;homeLayout|3|appHomeLayout|studio classic;homeGlow|3|appHomeGlow|glow;homeRipple|3|appHomeRipple|ripple;convRipple|3|appConvRipple|ripple;motionLevel|3|appMotionLevel|animation ultra;performanceMode|3|appPerfMode|balanced quality;targetFps|3|appTargetFps|fps 60 120 180 native;codeLigatures|4|appCodeLigatures|font;ignoreReducedMotion|4|appIgnoreReducedMotion|motion'.split(';');
function getSearchItems(x){
  const secs=['appGrpTheme','appGrpAtmosphere','appGrpTypo','appGrpMotion','appAdvTitle'].map((k)=>tx(x,k));
  const show=showTh(listTh(x));
  return SRCH.map((r)=>r.split('|')).filter(([k])=>k!=='themeId'||show).map(([key,si,tk,kw])=>{const t0=tx(x,tk);return{id:`appearance:${key}`,key,tab:'appearance',section:secs[+si],title:t0,label:t0,keywords:kw.split(' ')};});
}
const mod={render,getSearchItems};G.__agPrismDockModules=G.__agPrismDockModules||{};G.__agPrismDockModules.appearance=mod;
if(typeof module==='object'&&module&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
