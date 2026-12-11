// Obsidian Prism Dock -- Appearance Tab
(function(G){'use strict';if(!G)return;
const F=Object.freeze,CC=F({palette:1,lightPreset:1,darkAura:1,accentTone:1,cornerStyle:1,logoInk:1}),LG=F({palette:{claude:'warm'},performanceMode:{auto:'balanced',eco:'performance'}});
const SCENE_PRESETS=F({
  ultra:F({motionLevel:'ultra',targetFps:'180',homeRipple:!0,homeGlow:!0,sidebarCompact:!1,smoothCaret:!0,ambientIntensity:'100'}),
  focus:F({motionLevel:'subtle',targetFps:'120',homeRipple:!1,homeGlow:!1,convRipple:'off',mascot:'off',sidebarCompact:!0,smoothCaret:!0,ambientIntensity:'35'}),
  eco:F({motionLevel:'off',targetFps:'60',homeRipple:!1,homeGlow:!1,convRipple:'off',mascot:'off',sidebarCompact:!1,smoothCaret:!1,ambientIntensity:'0'}),
});
const gR=(x,ck,gk)=>x?.[ck]||G[gk]||(typeof window!=='undefined'?window[gk]:null)||null;
const gK=(x)=>gR(x,'uiKit','__agPrismDockUiKit'),gB=(x)=>gR(x,'bridges','__agPrismDockBridges'),gS=(x)=>gR(x,'store','__agPrismDockStore');
const gW=(x)=>x?.win||(typeof window!=='undefined'?window:G),dEl=(x)=>(x?.doc||(typeof document!=='undefined'?document:null))?.documentElement;
const DF=F({themeOverride:'auto',themeId:'classic',darkAura:'subtle',homeGlow:!0,homeRipple:!0,codeLigatures:!1,ignoreReducedMotion:!1,uiFont:'default',uiFontCustom:'',terminalFont:'default',terminalFontCustom:'',customCss:'off',...(G.__agPrismDockStore?.DEFAULT_CONFIG||null)});
const dF=(x)=>{const s=gS(x)?.DEFAULT_CONFIG;return s?{...DF,...s}:DF;};
const C={mt:'',m:null,mp:'',dl:0,dp:0,ep:-1,ps:[],va:null,ca:null};
const sCol=(el,h)=>{if(!el)return;h=!!h;el.setAttribute('data-collapsed',h?'1':'0');if(h){el.setAttribute('aria-hidden','true');el.setAttribute('inert','');}else{el.removeAttribute('aria-hidden');el.removeAttribute('inert');}};
const subBox=(x,M,id,col,ks)=>{const w=M(x,'div',{class:'ws-subparams','data-app-subparams':id},[M(x,'div',{class:'ws-subparams-inner'},ks.filter(Boolean))]);sCol(w,col);return w;};
const tx=(x,k,fb)=>gB(x)?.tx?gB(x).tx(x,k,fb):/* CH20_ELIDE_START */(typeof x?.t==='function'?x.t(k,fb):fb||k)/* CH20_ELIDE_END */;
const gC=(x)=>gB(x)?.gCfg?gB(x).gCfg(x):/* CH20_ELIDE_START */(x?.state?.config&&typeof x.state.config==='object'?x.state.config:(x?.state||{}))/* CH20_ELIDE_END */;
const vO=(c,k,df=DF)=>{const r=c[k];if(r==null)return df[k];if(typeof df[k]==='boolean')return typeof r==='boolean'?r:r==='on'||r==='true'||r==='1';const s=String(r),m=LG[k];return m&&Object.prototype.hasOwnProperty.call(m,s)?m[s]:s;};
const isW=(x)=>{const st=x?.state||{},sw=gS(x)?.getState?.()?.wallpaper;if(st.wallpaper?.config?.enabled||st.wallpaper?.enabled||sw?.config?.enabled||sw?.enabled)return true;try{const h=dEl(x),l=h?.getAttribute?.('data-ag-wp-live');return h?.getAttribute?.('data-ag-prism-wallpaper')==='on'||l==='1'||l==='dark';}catch{return false;}};
const rTh=(x,c)=>{if(isW(x))return'dark';const o=vO(c,'themeOverride');if(o==='dark'||o==='light')return o;const s=x?.state||{},cd=s.resolvedTheme||s.effectiveTheme||s.hostTheme||s.activeTheme||s.theme;if(cd==='light'||cd==='dark')return cd;try{const a=dEl(x)?.getAttribute?.('data-ag-cs-theme');if(a==='light'||a==='dark')return a;}catch{}return'dark';};
const gEN=(x)=>{const e=gW(x)?.electronNative;return e&&typeof e.getZoomLevel==='function'&&typeof e.zoomIn==='function'&&typeof e.zoomOut==='function'&&typeof e.resetZoom==='function'?e:null;};
const gMf=(x,id)=>id==='classic'?{id:'classic',name:'Classic Obsidian',capabilities:{...CC}}:(x?.state?.themeManifest&&(!x.state.themeManifest.id||x.state.themeManifest.id===id)?x.state.themeManifest:(C.m&&C.mt===id?C.m:{id,name:id,capabilities:{...CC}}));
const hC=(id,m,k)=>id==='classic'||!m?.capabilities||typeof m.capabilities!=='object'||!Object.prototype.hasOwnProperty.call(m.capabilities,k)||m.capabilities[k]!==false;
const okT=(p)=>p?.kind==='theme'&&p.installed!==false&&p.verified!==false&&p.corrupted!==true&&p.sleeping!==true&&p.enabled!==false;
const lTh=(x)=>{const ls=[{id:'classic',value:'classic',label:tx(x,'appThemeClassic')}],sn=new Set(['classic','lithos-demo']),dl=x?.state?.dlcState||x?.state?.dlc,ep=+(x?.state?.dlcEpoch||0),src=dl?[...(dl.installed||[]),...(dl.packs||[])]:(C.ep===ep?C.ps:[]);for(const p of src){const id=typeof p?.id==='string'?p.id.trim():'';if(!id||sn.has(id)||!okT(p))continue;sn.add(id);ls.push({id,value:id,label:typeof p.name==='string'&&p.name.trim()?p.name.trim():id});}return ls;};
const sTh=(ls)=>Array.isArray(ls)&&ls.filter((x)=>x?.id&&x.id!=='lithos-demo').length>1;
const pt=(x,o)=>typeof x?.patchConfig==='function'?Promise.resolve(x.patchConfig(o)).catch((e)=>{x.showHumanError?x.showHumanError(e||{code:'config_write_failed'}):/* CH20_ELIDE_START */x.toast?.(tx(x,'statusOffline'),'err')/* CH20_ELIDE_END */;return null;}):Promise.resolve(null);
const sTM=(x,v)=>{const m=(v==='dark'||v==='light'||v==='auto')?v:'auto';if(typeof x?.setThemeMode==='function')return Promise.resolve(x.setThemeMode(m));const w=gW(x);if(typeof w?.__agPrismToggleTheme==='function')try{const r=w.__agPrismToggleTheme(m);gS(x)?.syncFromShell?.({config:{...gC(x),themeOverride:r?.themeOverride||m},themeOverride:r?.themeOverride||m,resolvedTheme:r?.effectiveTheme});return Promise.resolve(r);}catch{}return pt(x,{themeOverride:m});};
const syA=(x,tid)=>{
  if(typeof x?.callDock!=='function')return;const st=x.state&&typeof x.state==='object'?x.state:null,ep=+(st?.dlcEpoch||0);
  if(C.ep!==ep){C.ep=ep;C.dl=0;C.ps=[];}
  if(tid==='classic'){C.mt='classic';C.m={id:'classic',name:'Classic Obsidian',capabilities:{...CC}};}
  else if(st?.themeManifest?.id===tid){C.mt=tid;C.m=st.themeManifest;}
  else if(C.mt!==tid&&C.mp!==tid){C.mp=tid;void Promise.resolve(x.callDock('dlc-theme-manifest',{themeId:tid})).then((r)=>{if(C.mp===tid)C.mp='';if(r?.ok&&r.manifest){C.mt=tid;C.m=r.manifest;if(st)st.themeManifest=r.manifest;x.refresh?.();}},()=>{if(C.mp===tid)C.mp='';});}
  if(!st?.dlcState&&!st?.dlc&&!C.dl&&!C.dp){
    const had=C.ps.some(okT);C.dp=1;
    void Promise.resolve(x.callDock('dlc-state',{})).then((r)=>{C.dp=0;C.dl=1;C.ep=+(st?.dlcEpoch||0);if(r?.ok){const ps=Array.isArray(r.installed)?r.installed:(Array.isArray(r.packs)?r.packs:[]);C.ps=ps;if(st&&!st.dlcState)st.dlcState=r;if(ps.some(okT)||had)x.refresh?.();}},()=>{C.dp=0;});
  }
};
const mFnt=(x,K,M,df,k,cur,l,ph)=>{
  let last=String(cur||'');const sv=tx(x,'dock.common.save');
  const ip=M(x,'input',{type:'text',class:'prism-input is-full',value:last,placeholder:ph,maxlength:'160',autocomplete:'off',spellcheck:'false','data-testid':`prism-dock-${k}-input`});
  const ub=M(x,'span',{class:'micro-badge is-warn',text:tx(x,'inputUnsaved'),hidden:true,'data-testid':`prism-dock-${k}-unsaved`});
  const bt=M(x,'button',{type:'button',class:'btn-subtle',text:sv,title:`${sv} (Ctrl+S)`,'data-testid':`prism-dock-${k}-apply`});
  const isD=()=>String(ip.value||'').trim().slice(0,160)!==last,syD=()=>{const d=isD();ub.hidden=!d;bt.className=d?'btn-primary':'btn-subtle';},go=()=>{const n=String(ip.value||'').trim().slice(0,160);if(n!==last){last=n;syD();void pt(x,{[k]:n});}};
  if(typeof x?.registerDirtyGuard==='function'){const u=x.registerDirtyGuard('appearance',isD);x.onTabCleanup?.(u);}
  ip.addEventListener('input',syD);ip.addEventListener('blur',go);ip.addEventListener('keydown',(e)=>{if(!e?.isComposing&&e?.keyCode!==229&&(((e?.ctrlKey||e?.metaKey)&&String(e?.key||'').toLowerCase()==='s')||e?.key==='Enter')){e.preventDefault?.();go();}});bt.addEventListener('click',go);
  const rb=K.resetButton?K.resetButton(x,{key:k,defaultValue:df[k],value:last}):/* CH20_ELIDE_START */x.renderResetDot?.(k,df[k])/* CH20_ELIDE_END */;
  return M(x,'div',{class:'ctrl-row is-stacked','data-prism-control':k,'data-testid':`prism-dock-ctrl-${k}`},[M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:l}),rb])]),M(x,'div',{style:'display:flex;flex-direction:column;gap:5px;width:100%'},[M(x,'div',{style:'display:flex;gap:6px;width:100%'},[ip,bt]),M(x,'div',{class:'dock-unsaved-bar'},[ub,M(x,'span',{class:'dock-muted',text:'Ctrl+S'})])])]);
};
const isZhD=(x)=>/^zh/i.test(String(x?.state?.lang||gC(x)?.language||dEl(x)?.getAttribute?.('data-ag-cs-lang')||''));
const baL=(x,zh,en)=>isZhD(x)?zh:en;
const mClr=(x,K,M,df,k,cur,l)=>{
  let last=String(cur||'');
  const fc=G.__agPrismFontCustomizer||(typeof window!=='undefined'?window.__agPrismFontCustomizer:null);
  const toHex=(v)=>fc?.colorToHexForPicker?fc.colorToHexForPicker(v,'#669df6'):(/^#[0-9a-f]{6}/i.test(v)?v.slice(0,7):'#669df6');
  const pk=M(x,'input',{type:'color',value:toHex(last),style:'width:26px;height:26px;padding:1px;border:1px solid var(--dock-border,rgba(255,255,255,.14));border-radius:6px;background:transparent;cursor:pointer;flex:none','data-testid':`prism-dock-${k}-picker`});
  const ip=M(x,'input',{type:'text',class:'prism-input',value:last,placeholder:'#HEX / rgba(...)',maxlength:'48',autocomplete:'off',spellcheck:'false',style:'flex:1;min-width:0','data-testid':`prism-dock-${k}-input`});
  const clr=M(x,'button',{type:'button',class:'btn-subtle dock-btn-sm',text:baL(x,'重置','Reset'),hidden:!last,'data-testid':`prism-dock-${k}-clear`});
  const commit=(v)=>{const n=String(v||'').trim().slice(0,48);const clean=n&&fc?.sanitizeColorInput?fc.sanitizeColorInput(n):n;if(n&&!clean)return;last=clean;ip.value=clean;if(clean)pk.value=toHex(clean);clr.hidden=!clean;void pt(x,{[k]:clean});};
  pk.addEventListener('input',()=>commit(pk.value));
  ip.addEventListener('change',()=>commit(ip.value));
  ip.addEventListener('keydown',(e)=>{if(e?.key==='Enter'){e.preventDefault?.();commit(ip.value);}});
  clr.addEventListener('click',()=>commit(''));
  return M(x,'div',{class:'ctrl-row','data-prism-control':k,'data-testid':`prism-dock-ctrl-${k}`},[M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:l})])]),M(x,'div',{style:'display:flex;align-items:center;gap:6px;flex:1;max-width:210px'},[pk,ip,clr])]);
};
function render(ct,x){
  const K=gK(x);if(!ct||!x||!K)return;K.clr(ct);
  const M=K.mk,cfg=gC(x),df=dF(x),t=(k)=>tx(x,k),o=(k)=>t('ao.'+k),wp=isW(x),rT=rTh(x,cfg),ths=lTh(x),rTid=vO(cfg,'themeId',df)||'classic',tid=ths.some((z)=>z.id===rTid)?rTid:'classic',mf=gMf(x,tid);
  const pf=vO(cfg,'performanceMode',df)==='performance',mo=vO(cfg,'motionLevel',df)==='off',ho=vO(cfg,'homeLayout',df)==='off',at=(k)=>({'data-testid':`prism-dock-ctrl-${k}`});
  const sR=(k,lk,sp,dk,oh)=>K.segmentRow(x,{key:k,title:t(lk),desc:dk?t(dk):'',overrideHint:oh||'',value:vO(cfg,k,df),defaultValue:df[k],attrs:at(k),options:sp.split(' ').map((p)=>{const[v,a]=p.split(':');return[v,a?a[0]==='@'?a.slice(1):o(a):o(v)];}),onChange:(v)=>void pt(x,{[k]:v})});
  const wR=(k,lk,oh)=>K.toggleRow(x,{key:k,title:t(lk),checked:!!vO(cfg,k,df),defaultValue:df[k],overrideHint:oh||'',attrs:at(k),onChange:(v)=>void pt(x,{[k]:v})});
  const sel=(k,lk,v,its,onP)=>K.selectRow(x,{key:k,title:t(lk),value:v,defaultValue:df[k],options:its,attrs:at(k),onChange:onP||((n)=>void pt(x,{[k]:n}))});
  const grp=(id,tk,ch)=>{const ks=ch.filter(Boolean);return ks.length?K.section(x,{id,title:t(tk),children:ks}):null;};
  const mOv=(h)=>h&&ho?t('ovHomeOff'):(mo?t('ovMotion'):(pf?t('ovPerf'):''));
  syA(x,tid);
  const onT=(nx)=>void pt(x,{themeId:nx}).then(()=>{if(nx==='classic'){C.mt='classic';C.m={id:'classic',name:'Classic Obsidian',capabilities:{...CC}};if(x.state)x.state.themeManifest=C.m;x.refresh?.();return;}if(typeof x.callDock==='function')void Promise.resolve(x.callDock('dlc-theme-manifest',{themeId:nx})).then((r)=>{if(r?.ok&&r.manifest){C.mt=nx;C.m=r.manifest;if(x.state)x.state.themeManifest=r.manifest;}x.refresh?.();},()=>x.refresh?.());});
  const runD=(b,act,onOk,er)=>{if(b.disabled)return;const fail=(e)=>x.showHumanError?x.showHumanError(e||{code:er}):/* CH20_ELIDE_START */x.toast?.(t('statusOffline'),'err')/* CH20_ELIDE_END */;if(typeof x.callDock!=='function'){fail();return;}b.disabled=true;let pr;try{pr=Promise.resolve(x.callDock(act,{}));}catch(e){pr=Promise.reject(e);}void pr.then((r)=>{b.disabled=false;onOk(r,fail);},(e)=>{b.disabled=false;fail(e);});};
  const en=gEN(x);let zR=null;
  if(en){
    const fZ=(v)=>`${Math.round(Math.pow(1.2,+v||0)*100)}%`,zB=(cl,s,al,id)=>M(x,'button',{type:'button',class:cl,text:s,...(al?{'aria-label':al}:null),'data-testid':id});
    const zO=zB('dock-zoom-btn','\u2212','Zoom Out','prism-host-zoom-out'),zV=zB('dock-zoom-btn dock-zoom-val','100%',0,'prism-host-zoom-reset'),zI=zB('dock-zoom-btn','+','Zoom In','prism-host-zoom-in');
    zV.title=t('btnResetDefault');
    const rd=()=>{try{const v=en.getZoomLevel();v?.then?void v.then((n)=>{zV.textContent=fZ(n);},()=>{}):(zV.textContent=fZ(v));}catch{}},ac=(fn)=>{try{const r=fn();r?.then?void r.then(rd,rd):rd();}catch{}};
    zO.addEventListener('click',()=>ac(()=>en.zoomOut()));zV.addEventListener('click',()=>ac(()=>en.resetZoom()));zI.addEventListener('click',()=>ac(()=>en.zoomIn()));rd();
    zR=M(x,'div',{class:'ctrl-row','data-prism-control':'hostZoom','data-testid':'prism-dock-ctrl-hostZoom'},[M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:t('appZoom')})])]),M(x,'div',{class:'ctrl-action'},[M(x,'div',{class:'dock-zoom-bar',role:'group','aria-label':t('appZoom')},[zO,zV,zI])])]);
  }
  const g1=grp('appearance-theme','appGrpTheme',[K.segmentRow(x,{key:'themeOverride',title:t('appThemeMode'),value:vO(cfg,'themeOverride',df),defaultValue:df.themeOverride,attrs:at('themeOverride'),options:[['auto',t('appThemeAuto')],['dark',t('appThemeDark')],['light',t('appThemeLight')]],onChange:(v)=>void sTM(x,v),onReset:()=>void sTM(x,df.themeOverride)}),zR,sTh(ths)?sel('themeId','appThemeId',tid,ths,onT):null]);
  const cs=[],wH=wp?t('ovWp'):'';let hid=0;
  if(rT==='dark'){
    if(hC(tid,mf,'palette')){cs.push(sR('palette','appPalette','host obsidian:obs warm harness:@Harness','',wH));if(vO(cfg,'palette',df)!=='host')cs.push(M(x,'div',{class:'dock-notice-soft',text:t('appPaletteHostHint'),'data-testid':'prism-palette-host-hint'}));}else hid++;
    if(hC(tid,mf,'darkAura'))cs.push(sR('darkAuraStyle','appDarkAuraStyle','prism neon','',wH),sR('darkAura','appDarkAura','subtle balanced:bal vivid','',wH));else hid+=2;
  }else if(hC(tid,mf,'lightPreset'))cs.push(sR('lightPreset','appLightPreset','crystal:crys alabaster:alab'));else hid++;
  if(hC(tid,mf,'accentTone'))cs.push(sR('accentTone','appAccentTone','follow cobalt iris amber mono'));else hid++;
  cs.push(sR('ambientIntensity','appAmbient','0:@0% 35:@35% 70:@70% 100:@100%'));
  if(hC(tid,mf,'cornerStyle'))cs.push(sR('cornerStyle','appCornerStyle','sharp balanced:bal soft'));else hid++;
  if(hC(tid,mf,'logoInk'))cs.push(sR('logoInk','appLogoInk','accent foreground:fg'));else hid++;
  const bubV=vO(cfg,'userBubbleStyle',df),permV=vO(cfg,'permissionIconTone',df),vaOn=bubV!=='classic'||permV!=='off';
  const vaSub=subBox(x,M,'visualAccents',!vaOn,[sR('userBubbleStyle','appUserBubbleStyle','classic prism aura','appUserBubbleStyleDesc'),sR('permissionIconTone','appPermissionIconTone','off duotone','appPermissionIconToneDesc')]);
  const vaRow=K.toggleRow(x,{key:'visualAccents',fieldId:'visualAccents',title:t('modTitleVisualAccents'),desc:t('modDescVisualAccents'),checked:vaOn,reset:false,attrs:at('visualAccents'),onChange:(nx)=>{if(!nx){if(bubV!=='classic'||permV!=='off')C.va={userBubbleStyle:bubV,permissionIconTone:permV};sCol(vaSub,1);void pt(x,{userBubbleStyle:'classic',permissionIconTone:'off'});return;}const m=C.va&&(C.va.userBubbleStyle!=='classic'||C.va.permissionIconTone!=='off')?C.va:{userBubbleStyle:'prism'};sCol(vaSub,0);void pt(x,m);}});
  cs.push(vaRow,vaSub);
  const baS=(k,zh,en,opts,dZh,dEn)=>K.segmentRow(x,{key:k,title:baL(x,zh,en),desc:dZh?baL(x,dZh,dEn):'',value:vO(cfg,k,df),defaultValue:df[k],attrs:at(k),options:opts,onChange:(v)=>void pt(x,{[k]:v})});
  cs.push(
    baS('surfaceHierarchy','Codex 暗色层级','Codex Dark Hierarchy',[['codex',baL(x,'Codex 分层','Codex Tiers')],['native',baL(x,'原版暗色','Native')]],'拉开侧边栏、对话画布、输入框与用户气泡的明度差','4-tier dark luminance steps for sidebar, canvas, composer, and user bubbles'),
    baS('borderContrast','Codex 边框与分割线强度','Codex Border Contrast',[['crisp',baL(x,'清晰 1px','Crisp 1px')],['subtle',baL(x,'原版极淡','Subtle')]],'强化侧边栏、卡片与代码块的结构边框辨识度','Crisp 1px structural borders vs subtle hairline dividers'),
    baS('inlineCodeStyle','行内代码配色','Inline Code Style',[['neutral',baL(x,'中性灰','Neutral')],['ice',baL(x,'淡冰蓝','Ice Blue')],['mint',baL(x,'柔和青','Soft Mint')],['native',baL(x,'原版','Native')]],'替换暗色模式下偏黄的行内代码颜色','Replace yellow inline code in dark mode with cleaner chip palettes')
  );
  if(tid!=='classic'&&hid>0)cs.unshift(M(x,'div',{class:'group-notice',text:t('appThemeHiddenNote'),'data-testid':'prism-dock-theme-cap-notice'}));
  const g2=grp('appearance-atmosphere','appGrpAtmosphere',cs),uf=vO(cfg,'uiFont',df),cf=vO(cfg,'chatFont',df),kf=vO(cfg,'codeFont',df),tf=vO(cfg,'terminalFont',df),fO=(ls)=>[['default',o('def')],...ls,['custom',o('custom')]],sfO=fO([['system-sans',o('sysSans')],['noto-sans','Noto Sans'],['inter','Inter'],['harmony','HarmonyOS Sans']]);
  const cF=(k,ph)=>mFnt(x,K,M,df,k,vO(cfg,k,df),t('app'+k[0].toUpperCase()+k.slice(1)),ph);
  const sbF=vO(cfg,'sidebarFont',df),sbFO=[['default',o('def')],['follow-chat',baL(x,'跟随正文','Follow Chat')],['system-sans',o('sysSans')],['noto-sans','Noto Sans'],['inter','Inter'],['harmony','HarmonyOS Sans']];
  const baColors=M(x,'details',{class:'prism-fold','data-dock-section':'appearance-custom-colors','data-testid':'prism-dock-appearance-colors'},[
    M(x,'summary',{class:'prism-fold-summary'},[M(x,'span',{text:baL(x,'自定义文字与代码配色 (6 项)','Custom Text & Code Colors (6)')}),M(x,'span',{class:'prism-fold-chevron',text:'\u25b8','aria-hidden':'true'})]),
    M(x,'div',{class:'prism-fold-body'},[
      mClr(x,K,M,df,'chatTextColor',vO(cfg,'chatTextColor',df),baL(x,'正文文字颜色','Chat Text')),
      mClr(x,K,M,df,'sidebarTextColor',vO(cfg,'sidebarTextColor',df),baL(x,'侧边栏文字颜色','Sidebar Text')),
      mClr(x,K,M,df,'inlineCodeColor',vO(cfg,'inlineCodeColor',df),baL(x,'行内代码字色','Inline Code Text')),
      mClr(x,K,M,df,'inlineCodeBg',vO(cfg,'inlineCodeBg',df),baL(x,'行内代码背景','Inline Code Bg')),
      mClr(x,K,M,df,'codeBlockColor',vO(cfg,'codeBlockColor',df),baL(x,'代码块字色','Code Block Text')),
      mClr(x,K,M,df,'codeBlockBg',vO(cfg,'codeBlockBg',df),baL(x,'代码块背景','Code Block Bg')),
    ]),
  ]);
  const g3=grp('appearance-typo','appGrpTypo',[
    sR('uiFontSize','appUiFontSize','default:def 12px:@12px 14px:@14px 16px:@16px'),
    sel('chatFont','appChatFont',cf,sfO),cf==='custom'?cF('chatFontCustom','"Inter", "Noto Sans"'):null,
    baS('chatFontSize','正文字号','Chat Font Size',[['default',o('def')],['sm','13px'],['md','14px'],['lg','15px'],['xl','16px']]),
    baS('chatLineHeight','正文行高','Chat Line Height',[['default',o('def')],['compact',baL(x,'紧凑','Compact')],['normal',baL(x,'标准','Normal')],['relaxed',baL(x,'宽松','Relaxed')]]),
    K.selectRow(x,{key:'sidebarFont',title:baL(x,'侧边栏字体','Sidebar Font'),value:sbF,defaultValue:df.sidebarFont,options:sbFO,attrs:at('sidebarFont'),onChange:(n)=>void pt(x,{sidebarFont:n})}),
    baS('sidebarFontSize','侧边栏字号','Sidebar Font Size',[['default',o('def')],['xs','12px'],['sm','12.5'],['md','13.5'],['lg','14.5']]),
    sel('codeFont','appCodeFont',kf,fO([['jetbrains','JetBrains Mono'],['cascadia','Cascadia Code'],['sfmono','SF Mono']])),kf==='custom'?cF('codeFontCustom','"JetBrains Mono", "Fira Code"'):null,
    baS('codeFontSize','代码字号','Code Font Size',[['default',o('def')],['xs','11.5'],['sm','12.5'],['md','13.5'],['lg','14.5']]),
    K.toggleRow(x,{key:'codeWrap',title:baL(x,'代码块自动换行','Code Block Word Wrap'),checked:vO(cfg,'codeWrap',df)==='on',defaultValue:'off',attrs:at('codeWrap'),onChange:(v)=>void pt(x,{codeWrap:v?'on':'off'}),onReset:()=>void pt(x,{codeWrap:'off'})}),
    baColors,
  ]);
  const cAct=(act,tid,lk,ok)=>{const b=M(x,'button',{type:'button',class:'btn-subtle dock-btn-sm',text:t(lk),'data-dock-action':act,'data-testid':tid});b.addEventListener('click',()=>runD(b,act,(r,fail)=>{if(r&&r.ok!==false)x.toast?.(t(ok),'ok');else fail(r);},'host_bridge_unavailable'));return b;};
  const cssOn=vO(cfg,'customCss',df)==='on',caOn=cssOn||uf!=='default'||tf!=='default';
  const cssRow=K.toggleRow(x,{key:'customCss',title:t('appCustomCss'),desc:t('appCustomCssDesc'),checked:cssOn,defaultValue:'off',attrs:at('customCss'),onChange:(v)=>void pt(x,{customCss:v?'on':'off'}),onReset:()=>void pt(x,{customCss:'off'})});
  const cssActs=M(x,'div',{class:'dock-btn-row','data-prism-control':'customCssActions','data-testid':'prism-dock-customCss-actions'},[cAct('custom-css-open','prism-custom-css-open','appCustomCssOpen','appCustomCssOpened'),cAct('custom-css-create-template','prism-custom-css-template','appCustomCssTemplate','appCustomCssTemplated'),cAct('custom-css-reload','prism-custom-css-reload','appCustomCssReload','appCustomCssReloaded')]);
  const caSub=subBox(x,M,'customAssets',!caOn,[sel('uiFont','appUiFont',uf,sfO),uf==='custom'?cF('uiFontCustom','"Inter", "MiSans", "PingFang SC"'):null,sel('terminalFont','appTerminalFont',tf,fO([['jetbrains','JetBrains Mono'],['cascadia','Cascadia Code'],['sfmono','SF Mono'],['nerd-mono',o('nerdMono')]])),tf==='custom'?cF('terminalFontCustom','"JetBrainsMono Nerd Font Mono", "Cascadia Code"'):null,cssRow,cssActs]);
  const caRow=K.toggleRow(x,{key:'customAssets',fieldId:'customAssets',title:t('modTitleCustomAssets'),desc:t('modDescCustomAssets'),checked:caOn,reset:false,attrs:at('customAssets'),onChange:(nx)=>{if(!nx){if(cssOn||uf!=='default'||tf!=='default')C.ca={customCss:cssOn?'on':'off',uiFont:uf,terminalFont:tf};sCol(caSub,1);void pt(x,{customCss:'off',uiFont:'default',terminalFont:'default'});return;}const m=C.ca&&(C.ca.customCss==='on'||C.ca.uiFont!=='default'||C.ca.terminalFont!=='default')?C.ca:{customCss:'on'};sCol(caSub,0);void pt(x,m);}});
  const gCa=grp('appearance-custom-assets','modTitleCustomAssets',[caRow,caSub]);
  const matchPreset=(spec)=>Object.entries(spec).every(([k,v])=>vO(cfg,k,df)===v);
  const actPreset=Object.keys(SCENE_PRESETS).find((id)=>matchPreset(SCENE_PRESETS[id]))||'';
  const presetRow=M(x,'div',{class:'ctrl-row is-stacked','data-prism-control':'scenePreset','data-field-id':'scenePreset','data-testid':'prism-dock-ctrl-scenePreset'},[
    M(x,'div',{class:'ctrl-label-wrap'},[M(x,'div',{class:'ctrl-label-line'},[M(x,'span',{class:'ctrl-label',text:t('appScenePreset')})])]),
    M(x,'div',{class:'dock-btn-row',role:'group','aria-label':t('appScenePreset')},[['ultra','appPresetUltra'],['focus','appPresetFocus'],['eco','appPresetEco']].map(([pid,lk])=>M(x,'button',{type:'button',class:'dock-btn dock-btn-sm'+(actPreset===pid?' dock-btn-primary is-active':''),text:t(lk),'aria-pressed':actPreset===pid?'true':'false','data-dock-action':'scene-preset','data-scene-preset':pid,'data-testid':`prism-dock-preset-${pid}`,on:{click:()=>void pt(x,{...SCENE_PRESETS[pid]})}}))),
  ]);
  const bsRow=K.toggleRow(x,{key:'batterySaver',title:t('appBatterySaver'),desc:t('appBatterySaverDesc'),checked:vO(cfg,'batterySaver',df)==='on',defaultValue:'off',attrs:at('batterySaver'),onChange:(v)=>void pt(x,{batterySaver:v?'on':'off'}),onReset:()=>void pt(x,{batterySaver:'off'})});
  const g4=grp('appearance-motion','appGrpMotion',[presetRow,sR('homeLayout','appHomeLayout','studio classic off'),wR('homeGlow','appHomeGlow',mOv(1)),wR('homeRipple','appHomeRipple',mOv(1)),sR('convRipple','appConvRipple','off subtle medium:med full','',mOv(0)),sR('motionLevel','appMotionLevel','off subtle standard:std ultra'),sR('performanceMode','appPerfMode','balanced:bal performance:perf quality:qual'),sR('targetFps','appTargetFps','60:@60 120:@120 180:@180 native','',pf&&vO(cfg,'targetFps',df)!=='60'?t('ovPerfFps'):''),bsRow]);
  const adv=M(x,'details',{class:'prism-fold','data-dock-section':'appearance-advanced','data-testid':'prism-dock-appearance-advanced'},[M(x,'summary',{class:'prism-fold-summary'},[M(x,'span',{text:t('appAdvTitle')}),M(x,'span',{class:'prism-fold-chevron',text:'\u25b8','aria-hidden':'true'})]),M(x,'div',{class:'prism-fold-body'},[wR('codeLigatures','appCodeLigatures'),wR('ignoreReducedMotion','appIgnoreReducedMotion',mo?t('ovMotion'):'')])]);
  for(const n of[g1,g2,g3,gCa,g4,adv])if(n)ct.appendChild(n);
}
const SIDS=['appearance-theme','appearance-atmosphere','appearance-typo','appearance-custom-assets','appearance-motion','appearance-advanced'];
const SRCH='themeOverride|0|appThemeMode|dark light auto;hostZoom|0|appZoom|zoom scale;themeId|0|appThemeId|pack;palette|1|appPalette|obsidian warm host harness;darkAuraStyle|1|appDarkAuraStyle|glow prism neon;darkAura|1|appDarkAura|glow;lightPreset|1|appLightPreset|crystal alabaster;accentTone|1|appAccentTone|cobalt iris amber mono;ambientIntensity|1|appAmbient|glow;cornerStyle|1|appCornerStyle|radius;logoInk|1|appLogoInk|accent;visualAccents|1|modTitleVisualAccents|visual accents bubble permission;userBubbleStyle|1|appUserBubbleStyle|bubble prism aura;permissionIconTone|1|appPermissionIconTone|permission icon duotone;uiFontSize|2|appUiFontSize|font size 12px 14px 16px;chatFont|2|appChatFont|font;chatFontCustom|2|appChatFontCustom|font custom;codeFont|2|appCodeFont|font mono;codeFontCustom|2|appCodeFontCustom|font custom;customAssets|3|modTitleCustomAssets|custom assets fonts css stylesheet;uiFont|3|appUiFont|ui font global sans;uiFontCustom|3|appUiFontCustom|ui font custom;terminalFont|3|appTerminalFont|terminal xterm font mono;terminalFontCustom|3|appTerminalFontCustom|terminal xterm font custom;customCss|3|appCustomCss|custom css stylesheet override;scenePreset|4|appScenePreset|scene preset ultra focus eco performance power;homeLayout|4|appHomeLayout|studio classic;homeGlow|4|appHomeGlow|glow;homeRipple|4|appHomeRipple|ripple;convRipple|4|appConvRipple|ripple;motionLevel|4|appMotionLevel|animation;performanceMode|4|appPerfMode|balanced quality;targetFps|4|appTargetFps|fps 60 120 180;batterySaver|4|appBatterySaver|battery power unplugged ac eco performance saver;codeLigatures|5|appCodeLigatures|font;ignoreReducedMotion|5|appIgnoreReducedMotion|motion'.split(';');
const BA_SRCH=[
  ['surfaceHierarchy',1,'Codex 暗色层级','Codex Dark Hierarchy','codex hierarchy tier 4 层 深色 暗色 层级 分层'],
  ['borderContrast',1,'Codex 边框与分割线强度','Codex Border Contrast','codex border contrast divider 边框 分割线 对比度 1px 清晰'],
  ['inlineCodeStyle',1,'行内代码配色','Inline Code Style','inline code style palette 行内代码 配色 冰蓝 薄荷'],
  ['chatFontSize',2,'正文字号','Chat Font Size','chat font size 正文 字号'],
  ['chatLineHeight',2,'正文行高','Chat Line Height','chat line height 正文 行高'],
  ['sidebarFont',2,'侧边栏字体','Sidebar Font','sidebar font 侧边栏 字体'],
  ['sidebarFontSize',2,'侧边栏字号','Sidebar Font Size','sidebar font size 侧边栏 字号'],
  ['codeFontSize',2,'代码字号','Code Font Size','code font size 代码 字号'],
  ['codeWrap',2,'代码块自动换行','Code Block Word Wrap','code wrap 代码块 自动换行'],
  ['chatTextColor',2,'正文文字颜色','Chat Text Color','chat text color 正文 颜色 配色'],
  ['sidebarTextColor',2,'侧边栏文字颜色','Sidebar Text Color','sidebar text color 侧边栏 颜色 配色'],
  ['inlineCodeColor',2,'行内代码字色','Inline Code Text Color','inline code color 行内代码 字色 颜色'],
  ['inlineCodeBg',2,'行内代码背景','Inline Code Bg','inline code bg background 行内代码 背景'],
  ['codeBlockColor',2,'代码块字色','Code Block Text Color','code block color 代码块 字色 颜色'],
  ['codeBlockBg',2,'代码块背景','Code Block Bg','code block bg background 代码块 背景'],
];
function getSearchItems(x){
  const secs=['appGrpTheme','appGrpAtmosphere','appGrpTypo','modTitleCustomAssets','appGrpMotion','appAdvTitle'].map((k)=>tx(x,k)),cfg=gC(x),df=dF(x),lt=rTh(x,cfg)==='light';
  const vaOff=vO(cfg,'userBubbleStyle',df)==='classic'&&vO(cfg,'permissionIconTone',df)==='off';
  const caOff=vO(cfg,'customCss',df)!=='on'&&vO(cfg,'uiFont',df)==='default'&&vO(cfg,'terminalFont',df)==='default';
  const col={userBubbleStyle:vaOff,permissionIconTone:vaOff,uiFont:caOff,uiFontCustom:caOff,terminalFont:caOff,terminalFontCustom:caOff,customCss:caOff};
  const hd={themeId:!sTh(lTh(x)),hostZoom:!gEN(x),lightPreset:!lt,palette:lt,darkAuraStyle:lt,darkAura:lt,uiFontCustom:vO(cfg,'uiFont',df)!=='custom',chatFontCustom:vO(cfg,'chatFont',df)!=='custom',codeFontCustom:vO(cfg,'codeFont',df)!=='custom',terminalFontCustom:vO(cfg,'terminalFont',df)!=='custom'};
  const base=SRCH.map((r)=>r.split('|')).filter(([k])=>!hd[k]).map(([k,i,tk,kw])=>{const l=tx(x,tk);return{id:`appearance:${k}`,key:k,fieldId:k,tab:'appearance',sectionId:SIDS[+i],section:SIDS[+i],sectionLabel:secs[+i],title:l,label:l,collapsed:!!col[k],keywords:kw.split(' ')};});
  const ba=BA_SRCH.map(([k,i,zh,en,kw])=>{const l=baL(x,zh,en);return{id:`appearance:${k}`,key:k,fieldId:k,tab:'appearance',sectionId:SIDS[i],section:SIDS[i],sectionLabel:secs[i],title:l,label:l,collapsed:false,keywords:kw.split(' ')};});
  return [...base,...ba];
}
const mod={render,getSearchItems};G.__agPrismDockModules=G.__agPrismDockModules||{};G.__agPrismDockModules.appearance=mod;
if(typeof module==='object'&&module&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
