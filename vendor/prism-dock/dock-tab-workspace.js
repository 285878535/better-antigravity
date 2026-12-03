// Obsidian Prism Dock tab: 'workspace' (3 scenario subtabs + smooth subparam collapse + DLC wake).
(function(root,factory){
'use strict';
const mod=factory();
root.__agPrismDockModules=root.__agPrismDockModules||{};
root.__agPrismDockModules.workspace=mod;
if(typeof window!=='undefined'&&window&&window!==root){window.__agPrismDockModules=window.__agPrismDockModules||{};window.__agPrismDockModules.workspace=mod;}
if(typeof module==='object'&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:this),function(){
'use strict';
const DLC_ID='periodic-keyboard-3d',SUBTABS=['telemetry','models','sidebar'],A=Array.isArray,S=String,B=Boolean,Fn=(v)=>typeof v==='function';
const WS_META=[
  ['telemetryModule','wsTelModule','telemetry','telemetry',0,'telemetry status bottom context'],
  ['telemetryQuotaMode','wsTelQuota','telemetry','telemetry',0,'quota 5h weekly compact both'],
  ['periodicModelPicker','wsPickerMode','models','models',0,'periodic model picker standard keyboard3d pack dlc'],
  ['effortSliderModule','wsEffortModule','models','models',0,'effort reasoning slider'],
  ['effortMemory','wsEffortMemory','models','models',0,'effort memory remember per model'],
  ['composerRestyle','wsComposerRestyle','models','models',0,'composer input box restyle'],
  ['placeholderStyle','wsPlaceholderStyle','models','models',0,'placeholder prompt studio host'],
  ['smoothCaret','wsSmoothCaret','models','models',0,'caret cursor smooth'],
  ['sidebarRestyle','wsSidebarRestyle','sidebar','sidebar',0,'sidebar restyle compact'],
  ['sidebarCompact','wsSidebarCompact','sidebar','sidebar',0,'sidebar compact 24px'],
  ['sidebarNavFold','wsSidebarNavFold','sidebar','sidebar',0,'nav fold more'],
  ['projectPartitions','wsProjectPartitions','sidebar','sidebar',0,'project partitions groups'],
  ['omniModule','wsOmniModule','sidebar','sidebar',0,'file viewer context menu preview'],
  ['linkTarget','wsLinkTarget','sidebar','sidebar',0,'link target builtin external'],
  ['sidebarStudio','wsSidebarStudio','sidebar','sidebar',0,'chat mode sidebar beta'],
  ['scrollBottomMotion','wsScrollMotion','sidebar','advanced',1,'scroll bottom smooth instant advanced'],
  ['contextMenu','wsContextMenu','sidebar','advanced',1,'context menu btw compact advanced'],
];
const KEY_SUB=Object.fromEntries(WS_META.map(([k,,st])=>[k,st]));
const SUB_TK={telemetry:'wsSubTelemetry',models:'wsSubModels',sidebar:'wsSubSidebar'};
const gCfg=(c)=>c?.state?.config||c?.state?.cfg||{};
const tr=(c,k,v)=>{if(Fn(c?.t))try{const r=c.t(k,v);if(typeof r==='string'&&r.trim()&&r!==k)return r;}catch{}return k;};
const sErr=(c,e)=>{if(Fn(c?.showHumanError))return c.showHumanError(e);const b=c?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null);if(Fn(b?.showHumanError))return b.showHumanError(e,{ctx:c});c?.toast?.(tr(c,'er.gen.w'),'error');};
const mk=(c,t,cl,tx,at)=>{const n=c.el(t);if(cl)n.className=cl;if(tx!=null&&tx!==''&&tx!==0&&tx!==false)n.textContent=S(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,v===true?'':S(v));return n;};
const clr=(n)=>{if(!n)return;if(Fn(n.replaceChildren))n.replaceChildren();else while(n.firstChild)n.removeChild(n.firstChild);};
const setCol=(el,h)=>{if(!el)return;h=B(h);el.setAttribute('data-collapsed',h?'1':'0');if(h){el.setAttribute('aria-hidden','true');el.setAttribute('inert','');}else{el.removeAttribute('aria-hidden');el.removeAttribute('inert');}};
const rAOO=(c,k,d)=>(c[k]===true||c[k]==='on')?'on':(c[k]===false||c[k]==='off')?'off':c[k]==='auto'?'auto':d;
const rOO=(c,k,d)=>(c[k]===true||c[k]==='on'||c[k]==='true')?'on':(c[k]===false||c[k]==='off'||c[k]==='false')?'off':d;
const rBool=(c,k,d)=>(c[k]===true||c[k]==='on'||c[k]==='true')?true:(c[k]===false||c[k]==='off'||c[k]==='false')?false:d;
const nPick=(v)=>{const s=typeof v==='string'?v.trim().toLowerCase():'';return(v===false||s==='false'||s==='off')?'off':(s==='keyboard3d'||s==='3d')?'keyboard3d':'standard';};
const patch=(c,p)=>{try{const r=c?.patchConfig?.(p);if(r?.catch)r.catch((e)=>sErr(c,e));}catch(e){sErr(c,e);}};
const kitOf=(c)=>c?.uiKit||(typeof globalThis!=='undefined'?globalThis.__agPrismDockUiKit:null)||(typeof window!=='undefined'?window.__agPrismDockUiKit:null)||null;

function rShell(c,k,title,stk){
  const row=mk(c,'div',stk?'prism-row is-stacked':'prism-row',0,{'data-prism-key':k,'data-prism-control':k});
  const meta=mk(c,'div','prism-row-meta'),tl=mk(c,'div','prism-row-title-line'),kit=kitOf(c);
  tl.appendChild(mk(c,'span','prism-row-title',title));
  try{const b=Fn(kit?.resetButton)?kit.resetButton(c,{key:k}):c?.renderResetDot?.(k);if(b?.nodeType===1)tl.appendChild(b);}catch{}
  meta.appendChild(tl);const ctrl=mk(c,'div','prism-row-ctrl');row.appendChild(meta);row.appendChild(ctrl);return{row,ctrl};
}
function segRow(c,k,tk,opts,cur,fn,lkVal,onInt){
  const title=tr(c,tk),{row,ctrl}=rShell(c,k,title,1),grp=mk(c,'div','prism-seg',0,{role:'group','aria-label':title,'data-seg-count':S(opts.length)}),bs=[];
  const sy=(v)=>{for(const b of bs){const a=b.getAttribute('data-value')===v;b.setAttribute('aria-pressed',a?'true':'false');b.classList?.toggle?.('is-active',a);a?b.setAttribute('data-active','1'):b.removeAttribute('data-active');}};
  for(const[val,lk]of opts){
    const lkd=lkVal===val,b=mk(c,'button','prism-seg-btn'+(lkd?' is-locked':''),lkd?`\ud83d\udd12 ${tr(c,lk)}`:tr(c,lk),{type:'button','data-value':val,...(lkd?{'data-locked':'1','aria-disabled':'true'}:null)});
    b.addEventListener('click',(e)=>{e?.stopPropagation?.();if(onInt?.(val,b)===true)return;sy(val);patch(c,{[k]:val});fn?.(val);});
    bs.push(b);grp.appendChild(b);
  }
  sy(cur);ctrl.appendChild(grp);return row;
}
function swRow(c,k,tk,isOn,asOO,fn){
  const title=tr(c,tk),{row,ctrl}=rShell(c,k,title,0);let ck=B(isOn);
  const b=mk(c,'button','prism-switch',0,{type:'button',role:'switch','aria-label':title}),lb=mk(c,'span','prism-switch-label');
  b.appendChild(mk(c,'span','prism-switch-thumb',0,{'aria-hidden':'true'}));b.appendChild(lb);
  const sy=(v)=>{ck=B(v);b.setAttribute('aria-checked',ck?'true':'false');b.setAttribute('data-on',ck?'1':'0');lb.textContent=tr(c,ck?'wsOn':'wsOff');};
  sy(ck);b.addEventListener('click',(e)=>{e?.stopPropagation?.();const n=!ck;sy(n);patch(c,{[k]:asOO?(n?'on':'off'):n});fn?.(n);});
  ctrl.appendChild(b);return row;
}
const subP=(c,id,col,ks)=>{const w=mk(c,'div','ws-subparams',0,{'data-ws-subparams':id}),inn=mk(c,'div','ws-subparams-inner');for(const x of ks)if(x)inn.appendChild(x);w.appendChild(inn);w._inner=inn;setCol(w,col);return w;};
const resSlot=(c,sec)=>mk(c,'div','ws-reserved-slot',0,{'data-dock-section':sec});
const dlcInfo=(st)=>{
  if(!st||typeof st!=='object')return{installed:false,corrupted:false,usable:false,enabled:false,sleeping:false,sizeBytes:0};
  const hit=(p)=>{const id=typeof p==='string'?p:p?.id;return id===DLC_ID||id==='keyboard3d';};
  const ins=A(st.installed)?st.installed:[],pks=A(st.packs)?st.packs:[],pksH=pks.find(hit),insH=ins.find(hit);
  const pk=(pksH||insH)?{...(pksH||{}),...(insH||{})}:(!A(st.packs)&&st.packs?st.packs[DLC_ID]:null);
  const installed=B(ins.some(hit)||pk?.installed);
  const corrupted=B(installed&&(pk?.corrupted===true||pk?.verified===false));
  const usable=B(installed&&pk?.verified!==false&&pk?.corrupted!==true);
  return{installed,corrupted,usable,enabled:B(usable&&pk?.enabled===true),sleeping:B(installed&&pk?.sleeping===true),sizeBytes:Number(pk?.sizeBytes||0)};
};
const brOf=(c)=>c?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null)||null;

let cachedDlc=null,pendingDlc=null,lastSub='telemetry';
const initSub=(c)=>{const r=S(c?.state?.activeSubtab||'').trim().toLowerCase();if(r==='composer')return'models';if(SUBTABS.includes(r))return r;const h=S(c?.state?.highlightSection||'').trim();if(h&&KEY_SUB[h])return KEY_SUB[h];return h==='advanced'?'sidebar':(SUBTABS.includes(lastSub)?lastSub:'telemetry');};

function renderWorkspace(ct,c){
  if(!ct)return;clr(ct);
  const cfg=gCfg(c),kit=kitOf(c),rt=mk(c,'div','prism-tab-body',0,{'data-prism-tab':'workspace'}),gen=(ct.__prismWsGen=(ct.__prismWsGen||0)+1);
  let curSub=initSub(c);lastSub=curSub;const panels={};
  const applySub=(sub)=>{
    curSub=SUBTABS.includes(sub)?sub:'telemetry';lastSub=curSub;c?.onSubtabChange?.(curSub);
    for(const id of SUBTABS){const p=panels[id];if(!p)continue;const on=id===curSub;p.hidden=!on;if(on){p.removeAttribute('hidden');p.removeAttribute('aria-hidden');if(p.style)p.style.display='';}else{p.setAttribute('hidden','');p.setAttribute('aria-hidden','true');if(p.style)p.style.display='none';}}
  };
  if(Fn(kit?.createSubTabs))rt.appendChild(kit.createSubTabs(c,SUBTABS.map((id)=>({id,label:tr(c,SUB_TK[id]),testId:`prism-ws-subtab-${id}`})),curSub,applySub));

  // Subtab 1: telemetry (#169/#171/#141 reserved slot)
  const pTel=panels.telemetry=mk(c,'div','ws-subtab-panel',0,{'data-ws-subtab':'telemetry'});
  const gTel=mk(c,'section','prism-card prism-card-featured',0,{'data-prism-group':'telemetry','data-dock-section':'telemetry'});
  gTel.appendChild(mk(c,'h3','prism-card-title',tr(c,'wsGrpTelemetry')));
  const telV=rAOO(cfg,'telemetryModule','auto'),telSub=subP(c,'telemetry',telV==='off',[segRow(c,'telemetryQuotaMode','wsTelQuota',[['compact','wsCompact'],['both','wsBoth']],cfg.telemetryQuotaMode==='both'?'both':'compact'),resSlot(c,'telemetry-ext')]);
  gTel.appendChild(segRow(c,'telemetryModule','wsTelModule',[['auto','wsAuto'],['on','wsOn'],['off','wsOff']],telV,(n)=>setCol(telSub,n==='off')));
  gTel.appendChild(telSub);pTel.appendChild(gTel);rt.appendChild(pTel);

  // Subtab 2: models (2D/3D picker + DLC + effort + composer + #186 reserved slot)
  const pMod=panels.models=mk(c,'div','ws-subtab-panel',0,{'data-ws-subtab':'models'});
  const gComp=mk(c,'section','prism-card',0,{'data-prism-group':'composer','data-dock-section':'models'});
  gComp.appendChild(mk(c,'h3','prism-card-title',tr(c,'wsGrpModelInput')));
  const pHost=mk(c,'div','prism-picker-block'),showDlc=rBool(cfg,'showDownloadableContent',true);
  const openZip=()=>{if(!brOf(c)?.runHumanErrorAction?.('import-zip',{ctx:c}))c?.switchTab?.('system','modules',{highlightSection:'dlc-offline-import'});};
  const drawPicker=(dSt)=>{
    clr(pHost);const inf=dlcInfo(dSt),rawP=nPick(gCfg(c).periodicModelPicker),curP=(!inf.usable&&rawP==='keyboard3d')?'standard':rawP;
    const dWrap=subP(c,'periodicModelPicker',curP==='off',[]),errH=mk(c,'div','dock-slot',0,{'data-testid':'prism-ws-dlc-error'});
    let barEl=null,wakeFn=null;
    const putErr=(eObj,rty)=>{
      clr(errH);const k=kitOf(c);
      if(Fn(k?.createHumanErrorCard))errH.appendChild(k.createHumanErrorCard(c,eObj,(id)=>(id==='retry'||id==='retry-uninstall')&&Fn(rty)?rty():id==='import-zip'?openZip():brOf(c)?.runHumanErrorAction?.(id,{ctx:c,onRetry:rty}),{onDismiss:()=>clr(errH)}));
    };
    const syncDlc=async(op)=>{
      let nx=null;try{const f=await c.callDock('dlc-state',{showDownloadableContent:showDlc});if(f&&f.ok!==false&&(A(f.packs)||A(f.installed)))nx=f;}catch{}
      if(!nx){const u=op==='uninstalled',p0={id:DLC_ID,installed:!u,verified:!u,corrupted:false,enabled:!u,sleeping:false,sizeBytes:u?0:(inf.sizeBytes||0)};nx={ok:true,showDownloadableContent:showDlc,packs:[p0],installed:u?[]:[p0]};}
      cachedDlc=nx;if(c?.state)c.state.dlcState=nx;
      if(Fn(c.refresh))await c.refresh();else if(ct.__prismWsGen===gen)drawPicker(cachedDlc);
    };
    pHost.appendChild(segRow(c,'periodicModelPicker','wsPickerMode',[['standard','wsPicker2d'],['keyboard3d','wsPicker3d'],['off','wsOff']],curP,(v)=>setCol(dWrap,v==='off'),inf.usable?'':'keyboard3d',(val)=>{
      if(val!=='keyboard3d')return false;
      if(!inf.usable){
        c.toast?.(tr(c,inf.installed?'wsDlcCorruptedHint':'wsPicker3dLockedHint'),inf.installed?'error':'info');
        setCol(dWrap,false);
        if(inf.installed)putErr({code:'dlc_integrity_failed'});
        if(barEl){try{barEl.scrollIntoView?.({behavior:'smooth',block:'nearest'});}catch{}barEl.classList?.add?.('prism-shuttle-pulse');setTimeout(()=>barEl?.classList?.remove?.('prism-shuttle-pulse'),1800);}
        return true;
      }
      if((inf.sleeping||!inf.enabled)&&Fn(c?.callDock)){void wakeFn?.();return true;}
      return false;
    }));
    if(inf.installed||showDlc){
      const bar=barEl=mk(c,'div','prism-dlc-bar'+(inf.corrupted?' is-corrupted':(inf.sleeping?' is-sleeping':'')),0,{'data-prism-dlc':DLC_ID,'data-dlc-sleeping':inf.sleeping?'1':'0','data-dlc-corrupted':inf.corrupted?'1':'0'}),acts=mk(c,'div','dock-btn-row');
      bar.appendChild(mk(c,'span','prism-dlc-status',tr(c,inf.corrupted?'wsDlcCorrupted':(inf.installed?(inf.sleeping?'wsDlcSleeping':'wsDlcYes'):'wsDlcNo'))));
      wakeFn=async(wb)=>{
        if(!Fn(c?.callDock))return;if(wb)wb.disabled=true;clr(errH);
        const f=(er)=>{if(wb)wb.disabled=false;putErr(er,()=>wakeFn(wb));sErr(c,er);};
        try{const r=await c.callDock('dlc-set-enabled',{id:DLC_ID,packId:DLC_ID,enabled:true});if(r&&r.ok!==false){patch(c,{periodicModelPicker:'keyboard3d'});await syncDlc('woken');}else f(r||{code:'unknown_error'});}
        catch(er){f(er||{code:'bridge_offline'});}
      };
      if(inf.usable&&inf.sleeping){const wb=mk(c,'button','prism-btn-accent',tr(c,'wsDlcWake'),{type:'button','data-prism-action':'dlc-wake'});wb.addEventListener('click',(e)=>{e?.stopPropagation?.();void wakeFn(wb);});acts.appendChild(wb);}
      const iL=tr(c,inf.installed?'wsDlcUninstall':'wsDlcInstall'),btn=mk(c,'button',inf.installed?'prism-btn-ghost':'prism-btn-accent',iL,{type:'button','data-prism-action':inf.installed?'dlc-uninstall':'dlc-install'});
      const runDlc=async()=>{
        btn.disabled=true;btn.textContent=tr(c,inf.installed?'wsDlcUning':'dlcInstalling');clr(errH);
        const f=(er)=>{btn.disabled=false;btn.textContent=iL;putErr(er,runDlc);sErr(c,er);return false;};
        try{
          const r=await c.callDock(inf.installed?'dlc-uninstall':'dlc-install',{id:DLC_ID,packId:DLC_ID});
          if(r&&r.ok!==false){if(inf.installed)patch(c,{periodicModelPicker:'standard'});c.toast?.(tr(c,inf.installed?'wsDlcUnOk':'wsDlcInOk'),'ok');await syncDlc(inf.installed?'uninstalled':'installed');return true;}
          return f(r||{code:'dlc_download_failed'});
        }catch(er){return f(er||{code:'dlc_download_failed'});}
      };
      btn.addEventListener('click',(e)=>{
        e?.stopPropagation?.();if(!Fn(c?.callDock)||btn.disabled)return;
        if(inf.installed&&Fn(c?.openModal)){const sz=brOf(c)?.formatBytes?.(inf.sizeBytes)||'';c.openModal({title:`${tr(c,'dlcUninstallTitle')}: ${tr(c,'dlcPeriodic3dName')}`,body:tr(c,'dlcUninstallDesc'),confirmText:sz?tr(c,'dlcUninstallBtn',{size:sz}):tr(c,'dock.sys.uninstall'),cancelText:tr(c,'confirmCancel'),danger:true,onConfirm:runDlc});return;}
        void runDlc();
      });
      acts.appendChild(btn);bar.appendChild(acts);(dWrap._inner||dWrap).appendChild(bar);(dWrap._inner||dWrap).appendChild(errH);
    }
    pHost.appendChild(dWrap);
  };
  if(c?.state?.dlcState)cachedDlc=c.state.dlcState;
  drawPicker(c?.state?.dlcState||cachedDlc);
  if(!c?.state?.dlcState&&Fn(c?.callDock)){
    if(!pendingDlc)pendingDlc=Promise.resolve(c.callDock('dlc-state',{showDownloadableContent:showDlc})).then((r)=>(r&&r.ok!==false?(cachedDlc=r):cachedDlc)).catch(()=>null).finally(()=>{pendingDlc=null;});
    pendingDlc.then((r)=>{if(r&&ct.__prismWsGen===gen)drawPicker(r);});
  }
  gComp.appendChild(pHost);
  const effV=rAOO(cfg,'effortSliderModule','auto'),effSub=subP(c,'effortSliderModule',effV==='off',[swRow(c,'effortMemory','wsEffortMemory',rOO(cfg,'effortMemory','on')==='on',1)]);
  for(const r of[segRow(c,'effortSliderModule','wsEffortModule',[['auto','wsAuto'],['on','wsOn'],['off','wsOff']],effV,(n)=>setCol(effSub,n==='off')),effSub,swRow(c,'composerRestyle','wsComposerRestyle',rBool(cfg,'composerRestyle',true),0),segRow(c,'placeholderStyle','wsPlaceholderStyle',[['studio','wsStudio'],['host','wsHost']],cfg.placeholderStyle==='host'?'host':'studio'),swRow(c,'smoothCaret','wsSmoothCaret',rBool(cfg,'smoothCaret',true),0),resSlot(c,'models-ext')])gComp.appendChild(r);
  pMod.appendChild(gComp);rt.appendChild(pMod);

  // Subtab 3: sidebar (#104 reserved slot)
  const pSide=panels.sidebar=mk(c,'div','ws-subtab-panel',0,{'data-ws-subtab':'sidebar'});
  const gSide=mk(c,'section','prism-card',0,{'data-prism-group':'sidebar','data-dock-section':'sidebar'});
  gSide.appendChild(mk(c,'h3','prism-card-title',tr(c,'wsGrpSidebar')));
  const sbOn=rBool(cfg,'sidebarRestyle',true),prtOn=rOO(cfg,'projectPartitions','off')==='on',omOn=rOO(cfg,'omniModule','on')==='on',stOn=rOO(cfg,'sidebarStudio','off')==='on';
  const sbSub=subP(c,'sidebarRestyle',!sbOn,[swRow(c,'sidebarCompact','wsSidebarCompact',rBool(cfg,'sidebarCompact',false),0)]);
  const prtSub=subP(c,'projectPartitions',!prtOn,[resSlot(c,'partitions-ext')]);
  const omSub=subP(c,'omniModule',!omOn,[segRow(c,'linkTarget','wsLinkTarget',[['builtin','wsSidePane'],['external','wsExternal']],cfg.linkTarget==='external'?'external':'builtin')]);
  const stSub=subP(c,'sidebarStudio',!stOn,[resSlot(c,'sidebar-studio-ext')]);
  for(const r of[swRow(c,'sidebarRestyle','wsSidebarRestyle',sbOn,0,(n)=>setCol(sbSub,!n)),sbSub,swRow(c,'sidebarNavFold','wsSidebarNavFold',rOO(cfg,'sidebarNavFold','off')==='on',1),swRow(c,'projectPartitions','wsProjectPartitions',prtOn,1,(n)=>setCol(prtSub,!n)),prtSub,swRow(c,'omniModule','wsOmniModule',omOn,1,(n)=>setCol(omSub,!n)),omSub,swRow(c,'sidebarStudio','wsSidebarStudio',stOn,1,(n)=>setCol(stSub,!n)),stSub,resSlot(c,'sidebar-ext')])gSide.appendChild(r);
  pSide.appendChild(gSide);
  const fold=mk(c,'details','prism-fold',0,{'data-prism-group':'advanced','data-dock-section':'advanced'}),hl=S(c?.state?.highlightSection||'');
  if(/^(?:advanced|scrollBottomMotion|contextMenu)$/.test(hl)){fold.open=true;fold.setAttribute('open','');}
  fold.appendChild(mk(c,'summary','prism-fold-summary',tr(c,'wsAdvTitle')));
  const fB=mk(c,'div','prism-fold-body');
  fB.appendChild(segRow(c,'scrollBottomMotion','wsScrollMotion',[['smooth','wsSmooth'],['instant','wsInstant']],cfg.scrollBottomMotion==='instant'?'instant':'smooth'));
  fB.appendChild(swRow(c,'contextMenu','wsContextMenu',rBool(cfg,'contextMenu',true),0));
  fold.appendChild(fB);pSide.appendChild(fold);rt.appendChild(pSide);

  applySub(curSub);c?.renderSlots?.(rt,'workspace');ct.appendChild(rt);
}

function getWorkspaceSearchItems(c){
  const cfg=gCfg(c),off={telemetryQuotaMode:rAOO(cfg,'telemetryModule','auto')==='off',effortMemory:rAOO(cfg,'effortSliderModule','auto')==='off',sidebarCompact:!rBool(cfg,'sidebarRestyle',true),linkTarget:rOO(cfg,'omniModule','on')==='off'};
  return WS_META.map(([key,tk,subTab,group,folded,kw])=>({id:`workspace:${key}`,tab:'workspace',subTab,subtab:subTab,fieldId:key,key,group,section:group,title:tr(c,tk),label:tr(c,tk),description:'',folded:B(folded),disabled:B(off[key]),selector:`[data-prism-key="${key}"]`,keywords:[...kw.split(' '),key,subTab,tr(c,SUB_TK[subTab])]}));
}
return{render:renderWorkspace,getSearchItems:getWorkspaceSearchItems};
});
