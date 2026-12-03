// Obsidian Prism Dock tab: 'workspace'
(function(r,f){'use strict';const m=f();r.__agPrismDockModules=r.__agPrismDockModules||{};r.__agPrismDockModules.workspace=m;if(typeof window!=='undefined'&&window&&window!==r){window.__agPrismDockModules=window.__agPrismDockModules||{};window.__agPrismDockModules.workspace=m;}if(typeof module==='object'&&module.exports)module.exports=m;})(typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:this),function(){'use strict';
const DLC='periodic-keyboard-3d',SUBS=['telemetry','models','sidebar'],A=Array.isArray,S=String,B=Boolean,Fn=(v)=>typeof v==='function';
const METS=['auto','five','week','speed','ttft','cache','tokens','context'];
const CT_OPTS=['75','80','85','90','off'];
const META='telemetryModule|wsTelModule|telemetry|telemetry|telemetry status bottom;telemetryQuotaMode|wsTelQuota|telemetry|telemetry|quota 5h weekly compact;telemetrySpeedCard|wsTelSpeedCard|telemetry|telemetry|telemetry speed card ttft cache;telemetryMetrics|wsTelMetrics|telemetry|telemetry|telemetry metrics chips bar;contextGuard|wsContextGuard|telemetry|context-guard|context guard auto compact;compactThreshold|wsCompactThreshold|telemetry|context-guard|compact threshold 75 80 85 90;periodicModelPicker|wsPickerMode|models|models|periodic model picker keyboard3d dlc;effortSliderModule|wsEffortModule|models|models|effort reasoning slider;effortMemory|wsEffortMemory|models|models|effort memory;composerRestyle|wsComposerRestyle|models|models|composer input;placeholderStyle|wsPlaceholderStyle|models|models|placeholder prompt;smoothCaret|wsSmoothCaret|models|models|caret cursor;sidebarRestyle|wsSidebarRestyle|sidebar|sidebar|sidebar restyle;sidebarCompact|wsSidebarCompact|sidebar|sidebar|sidebar compact;sidebarNavFold|wsSidebarNavFold|sidebar|sidebar|nav fold;projectPartitions|wsProjectPartitions|sidebar|sidebar|project partitions;omniModule|wsOmniModule|sidebar|sidebar|file viewer preview;linkTarget|wsLinkTarget|sidebar|sidebar|link target;sidebarStudio|wsSidebarStudio|sidebar|sidebar|chat mode sidebar;sidePanelVerticalTabs|wsSidePanelVtabs|sidebar|sidebar|side panel vertical tabs rail;scrollBottomMotion|wsScrollMotion|models|interact|scroll bottom smooth instant;contextMenu|wsContextMenu|models|interact|context menu right click'.split(';').map((s)=>s.split('|'));
const KSUB=Object.fromEntries(META.map(([k,,st])=>[k,st])),STK={telemetry:'wsSubTelemetry',models:'wsSubModels',sidebar:'wsSubSidebar'};
const WSR={rowClass:'prism-row',labelWrapClass:'prism-row-meta',labelLineClass:'prism-row-title-line',labelClass:'prism-row-title',ctrlClass:'prism-row-ctrl'};
const gC=(c)=>brO(c)?.gCfg?brO(c).gCfg(c):/* CH20_ELIDE_START */(c?.state?.config||c?.state?.cfg||{})/* CH20_ELIDE_END */;
const brO=(c)=>c?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null)||null,kO=(c)=>c?.uiKit||(typeof globalThis!=='undefined'?globalThis.__agPrismDockUiKit:null)||/* CH20_ELIDE_START */(typeof window!=='undefined'?window.__agPrismDockUiKit:null)/* CH20_ELIDE_END */||null;
const tr=(c,k,v)=>brO(c)?.tx?brO(c).tx(c,k,v):/* CH20_ELIDE_START */(Fn(c?.t)?c.t(k,v):k)/* CH20_ELIDE_END */;
const sE=(c,e)=>Fn(c?.showHumanError)?c.showHumanError(e):(brO(c)?.showHumanError?brO(c).showHumanError(e,{ctx:c}):/* CH20_ELIDE_START */c?.toast?.(tr(c,'er.gen.w'),'error')/* CH20_ELIDE_END */);
const sCol=(el,h)=>{if(!el)return;h=B(h);el.setAttribute('data-collapsed',h?'1':'0');if(h){el.setAttribute('aria-hidden','true');el.setAttribute('inert','');}else{el.removeAttribute('aria-hidden');el.removeAttribute('inert');}};
const sDis=(r,off)=>{if(!r)return;const d=B(off);r.classList?.toggle?.('is-disabled',d);const sg=r.querySelector?.('.prism-seg');if(sg){sg.classList?.toggle?.('is-disabled',d);d?sg.setAttribute('aria-disabled','true'):sg.removeAttribute('aria-disabled');}for(const q of['.prism-seg-btn','[role="switch"]'])for(const n of r.querySelectorAll?.(q)||[]){n.disabled=d;d?(n.setAttribute('disabled',''),n.setAttribute('aria-disabled','true')):(n.removeAttribute('disabled'),n.removeAttribute('aria-disabled'));}};
const rAOO=(c,k,d)=>(c[k]===true||c[k]==='on')?'on':(c[k]===false||c[k]==='off')?'off':c[k]==='auto'?'auto':d;
const rOO=(c,k,d)=>(c[k]===true||c[k]==='on'||c[k]==='true')?'on':(c[k]===false||c[k]==='off'||c[k]==='false')?'off':d;
const rB=(c,k,d)=>(c[k]===true||c[k]==='on'||c[k]==='true')?true:(c[k]===false||c[k]==='off'||c[k]==='false')?false:d;
const nPk=(v)=>{const s=typeof v==='string'?v.trim().toLowerCase():'';return(v===false||s==='false'||s==='off')?'off':(s==='keyboard3d'||s==='3d')?'keyboard3d':'standard';};
const dMets=(q)=>q==='both'?['five','week','speed','cache','context']:['auto','speed','cache','context'];
const pMets=(raw)=>{const arr=A(raw)?raw:(typeof raw==='string'?raw.split(','):[]),sn=new Set();for(const x of arr){const k=S(x||'').trim().toLowerCase();if(METS.includes(k))sn.add(k);}return METS.filter((k)=>sn.has(k));};
const syTel=(c)=>{try{c?.win?.__agPrismTelemetry?.sync?.(gC(c));}catch{}try{c?.win?.__agCsPulseBridgeInst?.sync?.();}catch{}};
const pt=(c,p)=>{try{const r=c?.patchConfig?.(p);if(r?.catch)r.catch((e)=>sE(c,e));}catch(e){sE(c,e);}};
const segR=(c,k,tk,os,cur,fn,lkV,onI,ov)=>{
  const tl=tr(c,tk),kt=kO(c),ops=os.map(([v,lk])=>[v,tr(c,lk)]);
  if(!lkV&&!onI)return kt.segmentRow(c,{...WSR,key:k,prismKey:k,title:tl,value:cur,overrideHint:ov,segClass:'prism-seg',btnClass:'prism-seg-btn',options:ops,onChange:(v)=>{pt(c,{[k]:v});if(Fn(fn))fn(v);}});
  const M=kt.mk,bs=[],sy=(v)=>{for(const b of bs){const a=b.getAttribute('data-value')===v;b.setAttribute('aria-pressed',a?'true':'false');b.classList?.toggle?.('is-active',a);a?b.setAttribute('data-active','1'):b.removeAttribute('data-active');}};
  const g=M(c,'div',{class:'prism-seg',role:'group','aria-label':tl,'data-seg-count':S(os.length)},ops.map(([v,lb])=>{const ld=lkV===v,b=M(c,'button',{type:'button',class:'prism-seg-btn'+(ld?' is-locked':''),text:ld?`\ud83d\udd12 ${lb}`:lb,'data-value':v,...(ld?{'data-locked':'1','aria-disabled':'true'}:null),on:{click:(e)=>{e?.stopPropagation?.();if(Fn(onI)&&onI(v,b)===true)return;sy(v);pt(c,{[k]:v});if(Fn(fn))fn(v);}}});bs.push(b);return b;}));
  sy(cur);
  return M(c,'div',{class:'prism-row is-stacked','data-prism-key':k,'data-prism-control':k},[M(c,'div',{class:'prism-row-meta'},[M(c,'div',{class:'prism-row-title-line'},[M(c,'span',{class:'prism-row-title',text:tl}),kt.resetButton?kt.resetButton(c,{key:k}):/* CH20_ELIDE_START */c?.renderResetDot?.(k)/* CH20_ELIDE_END */]),ov?M(c,'div',{class:'ctrl-override-hint',text:ov,'data-override-hint':'1'}):0]),M(c,'div',{class:'prism-row-ctrl'},[g])]);
};
const swR=(c,k,tk,on,oo,fn,ov,desc)=>kO(c).toggleRow(c,{...WSR,key:k,prismKey:k,title:tr(c,tk),desc:desc||'',checked:B(on),overrideHint:ov||'',onChange:(n)=>{pt(c,{[k]:oo?(n?'on':'off'):n});if(Fn(fn))fn(n);}});
const subP=(c,id,col,ks)=>{const M=kO(c).mk,inn=M(c,'div',{class:'ws-subparams-inner'},ks.filter(Boolean)),w=M(c,'div',{class:'ws-subparams','data-ws-subparams':id},[inn]);w._inner=inn;sCol(w,col);return w;};
const rSl=(c,sec)=>kO(c).mk(c,'div',{class:'ws-reserved-slot','data-dock-section':sec});
const dInf=(st)=>{if(!st||typeof st!=='object')return{installed:false,corrupted:false,usable:false,enabled:false,sleeping:false,sizeBytes:0};const hit=(p)=>{const id=typeof p==='string'?p:p?.id;return id===DLC||id==='keyboard3d';},ins=A(st.installed)?st.installed:[],pks=A(st.packs)?st.packs:[],pH=pks.find(hit),iH=ins.find(hit),pk=(pH||iH)?{...(pH||{}),...(iH||{})}:(!A(st.packs)&&st.packs?st.packs[DLC]:null),installed=B(ins.some(hit)||pk?.installed),corrupted=B(installed&&(pk?.corrupted===true||pk?.verified===false)),usable=B(installed&&pk?.verified!==false&&pk?.corrupted!==true);return{installed,corrupted,usable,enabled:B(usable&&pk?.enabled===true),sleeping:B(installed&&pk?.sleeping===true),sizeBytes:+(pk?.sizeBytes||0)};};
let cDlc=null,cEp=-1,pDlc=null,lSub='telemetry';
const iSub=(c)=>{const r=S(c?.state?.activeSubtab||'').trim().toLowerCase();if(r==='composer')return'models';if(SUBS.includes(r))return r;const h=S(c?.state?.highlightSection||'').trim();return h&&KSUB[h]?KSUB[h]:h==='context-guard'?'telemetry':(h==='interact'?'models':(h==='advanced'?'sidebar':(SUBS.includes(lSub)?lSub:'telemetry')));};

function renderWorkspace(ct,c){
  const kit=kO(c);if(!ct||!kit)return;kit.clr(ct);
  const M=(t,o,ch)=>kit.mk(c,t,o,ch),cfg=gC(c),rt=M('div',{class:'prism-tab-body','data-prism-tab':'workspace'}),gen=(ct.__prismWsGen=(ct.__prismWsGen||0)+1);
  let curSub=iSub(c);lSub=curSub;const ps={};
  const apSub=(s)=>{curSub=SUBS.includes(s)?s:'telemetry';lSub=curSub;c?.onSubtabChange?.(curSub);for(const id of SUBS){const p=ps[id];if(!p)continue;const on=id===curSub;p.hidden=!on;on?(p.removeAttribute('hidden'),p.removeAttribute('aria-hidden'),p.style&&(p.style.display='')):(p.setAttribute('hidden',''),p.setAttribute('aria-hidden','true'),p.style&&(p.style.display='none'));}};
  if(Fn(kit.createSubTabs))rt.appendChild(kit.createSubTabs(c,SUBS.map((id)=>({id,label:tr(c,STK[id]),testId:`prism-ws-subtab-${id}`})),curSub,apSub));
  const card=(gp,sc,tk,rs,ft)=>M('section',{class:'prism-card'+(ft?' prism-card-featured':''),'data-prism-group':gp,'data-dock-section':sc},[M('h3',{class:'prism-card-title',text:tr(c,tk)}),...rs.filter(Boolean)]);
  const pnl=(id,ks)=>ps[id]=M('div',{class:'ws-subtab-panel','data-ws-subtab':id},ks);

  const tV=rAOO(cfg,'telemetryModule','auto');
  let curQ=cfg.telemetryQuotaMode==='both'?'both':'compact',rawM=A(cfg.telemetryMetrics)?cfg.telemetryMetrics.join(','):S(cfg.telemetryMetrics||''),curM=pMets(rawM);
  const mBtns=[];let mRb=null;
  const syPills=(list)=>{const st=new Set(list);for(const b of mBtns){const on=st.has(b.getAttribute('data-metric'));b.setAttribute('aria-pressed',on?'true':'false');b.classList?.toggle?.('is-active',on);}};
  const syMRb=(val)=>{if(!mRb)return;const mod=B(val&&S(val).trim());mRb.hidden=!mod;mod?mRb.removeAttribute?.('hidden'):mRb.setAttribute?.('hidden','');mRb.classList?.toggle?.('is-modified',mod);};
  const applyM=(nextVal,nextList)=>{rawM=nextVal;curM=nextVal?nextList:[];syPills(nextList);syMRb(nextVal);pt(c,{telemetryMetrics:nextVal});syTel(c);};
  mRb=kit.resetButton?kit.resetButton(c,{key:'telemetryMetrics',defaultValue:'',value:rawM,onReset:()=>applyM('',dMets(curQ))}):/* CH20_ELIDE_START */c?.renderResetDot?.('telemetryMetrics')/* CH20_ELIDE_END */;
  for(const k of METS){
    const b=M('button',{type:'button',class:'prism-metric-pill',text:tr(c,'wsMet'+k[0].toUpperCase()+k.slice(1)),'data-metric':k,'data-testid':`prism-dock-telemetryMetrics-${k}`,'aria-pressed':'false',on:{click:(e)=>{
      e?.stopPropagation?.();
      const act=new Set(curM.length?curM:dMets(curQ));
      if(act.has(k)){if(act.size<=1){c.toast?.(tr(c,'wsTelMetricsMinOne'),'warn');return;}act.delete(k);}else act.add(k);
      const nextList=METS.filter((x)=>act.has(x)),defList=dMets(curQ);
      const isDef=nextList.length===defList.length&&nextList.every((x,i)=>x===defList[i]);
      applyM(isDef?'':nextList.join(','),nextList);
    }}});
    mBtns.push(b);
  }
  syPills(curM.length?curM:dMets(curQ));
  const mRow=M('div',{class:'prism-row is-stacked','data-prism-key':'telemetryMetrics','data-prism-control':'telemetryMetrics','data-field-id':'telemetryMetrics'},[
    M('div',{class:'prism-row-meta'},[
      M('div',{class:'prism-row-title-line'},[M('span',{class:'prism-row-title',text:tr(c,'wsTelMetrics')}),mRb]),
      M('div',{class:'ctrl-desc',text:tr(c,'wsTelMetricsDesc')}),
    ]),
    M('div',{class:'prism-metric-pills',role:'group','aria-label':tr(c,'wsTelMetrics')},mBtns),
  ]);
  const tSub=subP(c,'telemetry',tV==='off',[
    segR(c,'telemetryQuotaMode','wsTelQuota',[['compact','wsCompact'],['both','wsBoth']],curQ,(v)=>{curQ=v==='both'?'both':'compact';if(!curM.length)syPills(dMets(curQ));syTel(c);}),
    swR(c,'telemetrySpeedCard','wsTelSpeedCard',rB(cfg,'telemetrySpeedCard',false),0,()=>{syTel(c);},0,tr(c,'wsTelSpeedCardDesc')),
    mRow,
    rSl(c,'telemetry-ext'),
  ]);
  const cgOn=rOO(cfg,'contextGuard','off')==='on';
  const ctRaw=cfg.compactThreshold===false?'off':S(cfg.compactThreshold??'').trim().toLowerCase(),ctVal=CT_OPTS.includes(ctRaw)?ctRaw:'80';
  const cgS=subP(c,'contextGuard',!cgOn,[
    kit.selectRow(c,{...WSR,key:'compactThreshold',prismKey:'compactThreshold',fieldId:'compactThreshold',title:tr(c,'wsCompactThreshold'),value:ctVal,defaultValue:'80',options:[['75','75%'],['80','80%'],['85','85%'],['90','90%'],['off',tr(c,'wsOff')]],onChange:(v)=>pt(c,{compactThreshold:v})}),
    M('div',{class:'dock-notice-soft',text:tr(c,'wsContextGuardSafeHint'),'data-testid':'prism-ws-contextGuard-hint'}),
  ]);
  rt.appendChild(pnl('telemetry',[
    card('telemetry','telemetry','wsGrpTelemetry',[segR(c,'telemetryModule','wsTelModule',[['auto','wsAuto'],['on','wsOn'],['off','wsOff']],tV,(n)=>{sCol(tSub,n==='off');syTel(c);}),tSub],1),
    card('context-guard','context-guard','wsGrpContextGuard',[swR(c,'contextGuard','wsContextGuard',cgOn,1,(n)=>sCol(cgS,!n)),cgS]),
  ]));

  const pH=M('div',{class:'prism-picker-block'}),shD=rB(cfg,'showDownloadableContent',true),oZip=()=>{if(!brO(c)?.runHumanErrorAction?.('import-zip',{ctx:c}))c?.switchTab?.('system','modules',{highlightSection:'dlc-offline-import'});};
  const drawPk=(dSt)=>{
    kit.clr(pH);const inf=dInf(dSt),rawP=nPk(gC(c).periodicModelPicker),curP=(!inf.usable&&rawP==='keyboard3d')?'standard':rawP;
    const dW=subP(c,'periodicModelPicker',curP==='off',[]),eH=M('div',{class:'dock-slot','data-testid':'prism-ws-dlc-error'});let barEl=null,wakeFn=null;
    const putE=(eo,rty)=>{kit.clr(eH);if(Fn(kit.createHumanErrorCard))eH.appendChild(kit.createHumanErrorCard(c,eo,(id)=>(id==='retry'||id==='retry-uninstall')&&Fn(rty)?rty():id==='import-zip'?oZip():brO(c)?.runHumanErrorAction?.(id,{ctx:c,onRetry:rty}),{onDismiss:()=>kit.clr(eH)}));};
    const syD=async(op)=>{let nx=null;try{const f=await c.callDock('dlc-state',{showDownloadableContent:shD});if(f&&f.ok!==false&&(A(f.packs)||A(f.installed)))nx=f;}catch{}if(!nx){const u=op==='uninstalled',p0={id:DLC,installed:!u,verified:!u,corrupted:false,enabled:!u,sleeping:false,sizeBytes:u?0:(inf.sizeBytes||0)};nx={ok:true,showDownloadableContent:shD,packs:[p0],installed:u?[]:[p0]};}cDlc=nx;cEp=+(c?.state?.dlcEpoch||0);if(c?.state)c.state.dlcState=nx;if(Fn(c.refresh))await c.refresh();else /* CH20_ELIDE_START */if(ct.__prismWsGen===gen)drawPk(cDlc)/* CH20_ELIDE_END */;};
    pH.appendChild(segR(c,'periodicModelPicker','wsPickerMode',[['standard','wsPicker2d'],['keyboard3d','wsPicker3d'],['off','wsOff']],curP,(v)=>sCol(dW,v==='off'),inf.usable?'':'keyboard3d',(val)=>{
      if(val!=='keyboard3d')return false;
      if(!inf.usable){c.toast?.(tr(c,inf.installed?'wsDlcCorruptedHint':'wsPicker3dLockedHint'),inf.installed?'error':'info');sCol(dW,false);if(inf.installed)putE({code:'dlc_integrity_failed'});if(barEl){try{barEl.scrollIntoView?.({behavior:'smooth',block:'nearest'});}catch{}barEl.classList?.add?.('prism-shuttle-pulse');setTimeout(()=>barEl?.classList?.remove?.('prism-shuttle-pulse'),1800);}return true;}
      if((inf.sleeping||!inf.enabled)&&Fn(c?.callDock)){void wakeFn?.();return true;}return false;
    }));
    const stby=inf.usable&&!inf.sleeping&&!inf.enabled&&curP!=='keyboard3d';
    if(inf.installed||shD||rawP==='keyboard3d'){
      const acts=M('div',{class:'dock-btn-row'}),bar=barEl=M('div',{class:'prism-dlc-bar'+(inf.corrupted?' is-corrupted':(inf.sleeping?' is-sleeping':'')),'data-prism-dlc':DLC,'data-dlc-sleeping':inf.sleeping?'1':'0','data-dlc-corrupted':inf.corrupted?'1':'0'},[M('span',{class:'prism-dlc-status',text:tr(c,inf.corrupted?'wsDlcCorrupted':(inf.installed?(inf.sleeping?'wsDlcSleeping':(stby?'dlcStateInactive':'wsDlcYes')):'wsDlcNo'))}),acts]);
      wakeFn=async(wb)=>{if(!Fn(c?.callDock))return;if(wb)wb.disabled=true;kit.clr(eH);const f=(er)=>{if(wb)wb.disabled=false;putE(er,()=>wakeFn(wb));sE(c,er);};try{const r=await c.callDock('dlc-set-enabled',{id:DLC,packId:DLC,enabled:true});if(r&&r.ok!==false){if(!r.config||r.config.periodicModelPicker!=='keyboard3d')pt(c,{periodicModelPicker:'keyboard3d'});await syD('woken');}else f(r||{code:'unknown_error'});}catch(er){f(er||{code:'bridge_offline'});}};
      const mkA=(cls,lbl,act,fn)=>{const b=M('button',{type:'button',class:cls,text:lbl,'data-prism-action':act,on:{click:(e)=>{e?.stopPropagation?.();fn(b);}}});acts.appendChild(b);return b;};
      if(inf.usable&&inf.sleeping)mkA('prism-btn-accent',tr(c,'wsDlcWake'),'dlc-wake',(b)=>void wakeFn(b));
      else if(stby)mkA('prism-btn-accent',tr(c,'dlcBtnSwitch3d'),'dlc-switch-3d',(b)=>void wakeFn(b));
      const runOp=(b,iL,rpc,pay,un)=>{const go=async()=>{b.disabled=true;b.textContent=tr(c,un?'wsDlcUning':'dlcInstalling');kit.clr(eH);const f=(er)=>{b.disabled=false;b.textContent=iL;putE(er,go);sE(c,er);return false;};try{const r=await c.callDock(rpc,pay);if(r&&r.ok!==false){if(un&&(!r.config||r.config.periodicModelPicker!=='standard'))pt(c,{periodicModelPicker:'standard'});c.toast?.(tr(c,un?'wsDlcUnOk':'wsDlcInOk'),'ok');await syD(un?'uninstalled':'installed');return true;}return f(r||{code:'dlc_download_failed'});}catch(er){return f(er||{code:'dlc_download_failed'});}};return go;};
      if(inf.corrupted){const l=tr(c,'dlcBtnRepair'),b=mkA('prism-btn-accent',l,'dlc-repair',()=>{if(Fn(c?.callDock)&&!b.disabled)void go();}),go=runOp(b,l,'dlc-install',{id:DLC,packId:DLC,repair:true,forceRemote:true},0);}
      if(inf.installed||shD){
        const l=tr(c,inf.corrupted?'dlcBtnForceUninst':(inf.installed?'wsDlcUninstall':'wsDlcInstall'));
        const b=mkA(inf.installed?'prism-btn-ghost':'prism-btn-accent',l,inf.installed?'dlc-uninstall':'dlc-install',()=>{if(!Fn(c?.callDock)||b.disabled)return;if(inf.installed&&Fn(c?.openModal)){const sz=brO(c)?.formatBytes?.(inf.sizeBytes)||'';c.openModal({title:`${tr(c,'dlcUninstallTitle')}: ${tr(c,'dlcPeriodic3dName')}`,body:tr(c,'dlcUninstallDesc'),confirmText:sz?tr(c,'dlcUninstallBtn',{size:sz}):tr(c,inf.corrupted?'dlcBtnForceUninst':'dock.sys.uninstall'),cancelText:tr(c,'confirmCancel'),danger:true,onConfirm:go});return;}void go();});
        const go=runOp(b,l,inf.installed?'dlc-uninstall':'dlc-install',{id:DLC,packId:DLC},inf.installed);
      }else mkA('prism-btn-ghost',tr(c,'sysDlcImportZip'),'dlc-open-import',oZip);
      (dW._inner||dW).appendChild(bar);(dW._inner||dW).appendChild(eH);
    }
    pH.appendChild(dW);
  };
  const ep=+(c?.state?.dlcEpoch||0);if(cEp!==ep){cDlc=null;pDlc=null;cEp=ep;}if(c?.state?.dlcState){cDlc=c.state.dlcState;cEp=ep;}
  drawPk(c?.state?.dlcState||cDlc);
  if(!c?.state?.dlcState&&Fn(c?.callDock)){const rE=ep;if(!pDlc)pDlc=Promise.resolve(c.callDock('dlc-state',{showDownloadableContent:shD})).then((r)=>cEp!==rE?null:(r&&r.ok!==false?(cDlc=r):null),()=>null).finally(()=>{if(cEp===rE)pDlc=null;});pDlc.then((r)=>{if(r&&cEp===rE&&ct.__prismWsGen===gen)drawPk(r);});}
  const eV=rAOO(cfg,'effortSliderModule','auto'),eSub=subP(c,'effortSliderModule',eV==='off',[swR(c,'effortMemory','wsEffortMemory',rOO(cfg,'effortMemory','on')==='on',1)]);
  const sbOv=cfg.motionLevel==='off'?tr(c,'ovMotion'):(cfg.performanceMode==='performance'||cfg.performanceMode==='eco'?tr(c,'ovPerf'):'');
  const cOn=rB(cfg,'composerRestyle',true),phR=segR(c,'placeholderStyle','wsPlaceholderStyle',[['studio','wsStudio'],['host','wsHost']],cfg.placeholderStyle==='host'?'host':'studio');sDis(phR,!cOn);
  rt.appendChild(pnl('models',[
    card('composer','models','wsGrpModelInput',[pH,segR(c,'effortSliderModule','wsEffortModule',[['auto','wsAuto'],['on','wsOn'],['off','wsOff']],eV,(n)=>sCol(eSub,n==='off')),eSub,swR(c,'composerRestyle','wsComposerRestyle',cOn,0,(n)=>sDis(phR,!n)),phR,swR(c,'smoothCaret','wsSmoothCaret',rB(cfg,'smoothCaret',true),0),rSl(c,'models-ext')]),
    card('interact','interact','wsGrpInteract',[segR(c,'scrollBottomMotion','wsScrollMotion',[['smooth','wsSmooth'],['instant','wsInstant']],cfg.scrollBottomMotion==='instant'?'instant':'smooth',0,'',0,sbOv),swR(c,'contextMenu','wsContextMenu',rB(cfg,'contextMenu',true),0)]),
  ]));

  const sbOn=rB(cfg,'sidebarRestyle',true),prOn=rOO(cfg,'projectPartitions','off')==='on',omOn=rOO(cfg,'omniModule','on')==='on',stOn=rOO(cfg,'sidebarStudio','off')==='on';
  const sbS=subP(c,'sidebarRestyle',!sbOn,[swR(c,'sidebarCompact','wsSidebarCompact',rB(cfg,'sidebarCompact',false),0)]),nfR=swR(c,'sidebarNavFold','wsSidebarNavFold',rOO(cfg,'sidebarNavFold','off')==='on',1),prS=subP(c,'projectPartitions',!prOn,[rSl(c,'partitions-ext')]),omS=subP(c,'omniModule',!omOn,[segR(c,'linkTarget','wsLinkTarget',[['builtin','wsSidePane'],['external','wsExternal']],cfg.linkTarget==='external'?'external':'builtin')]),stS=subP(c,'sidebarStudio',!stOn,[rSl(c,'sidebar-studio-ext')]);sDis(nfR,!sbOn);
  rt.appendChild(pnl('sidebar',[card('sidebar','sidebar','wsGrpSidebar',[swR(c,'sidebarRestyle','wsSidebarRestyle',sbOn,0,(n)=>{sCol(sbS,!n);sDis(nfR,!n);}),sbS,nfR,swR(c,'projectPartitions','wsProjectPartitions',prOn,1,(n)=>sCol(prS,!n)),prS,swR(c,'omniModule','wsOmniModule',omOn,1,(n)=>sCol(omS,!n)),omS,swR(c,'sidebarStudio','wsSidebarStudio',stOn,1,(n)=>sCol(stS,!n)),stS,swR(c,'sidePanelVerticalTabs','wsSidePanelVtabs',rOO(cfg,'sidePanelVerticalTabs','off')==='on',1,0,0,tr(c,'wsSidePanelVtabsDesc')),rSl(c,'sidebar-ext')])]));

  apSub(curSub);c?.renderSlots?.(rt,'workspace');ct.appendChild(rt);
}
function getWorkspaceSearchItems(c){
  const cfg=gC(c),tOff=rAOO(cfg,'telemetryModule','auto')==='off',off={telemetryQuotaMode:tOff,telemetrySpeedCard:tOff,telemetryMetrics:tOff,compactThreshold:rOO(cfg,'contextGuard','off')==='off',effortMemory:rAOO(cfg,'effortSliderModule','auto')==='off',placeholderStyle:!rB(cfg,'composerRestyle',true),sidebarCompact:!rB(cfg,'sidebarRestyle',true),sidebarNavFold:!rB(cfg,'sidebarRestyle',true),linkTarget:rOO(cfg,'omniModule','on')==='off'};
  return META.map(([k,tk,sub,grp,kw])=>({id:`workspace:${k}`,tab:'workspace',subTab:sub,subtab:sub,fieldId:k,key:k,group:grp,sectionId:grp,section:grp,sectionLabel:tr(c,STK[sub]),title:tr(c,tk),label:tr(c,tk),description:'',folded:false,disabled:B(off[k]),selector:`[data-prism-key="${k}"]`,keywords:[...kw.split(' '),k,sub,tr(c,STK[sub])]}));
}
return{render:renderWorkspace,getSearchItems:getWorkspaceSearchItems};
});
