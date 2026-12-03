// Obsidian Prism Dock -- System Subtab: Tree-Structured Modules & Extensions Center
(function(r,f){'use strict';
const a=f(),g=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{});
g.__agPrismDockSystemModules=a;if(typeof window!=='undefined'&&window&&window!==g)window.__agPrismDockSystemModules=a;
if(typeof module==='object'&&module.exports)module.exports=a;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this,function(){'use strict';
const M=Object.freeze(Object.fromEntries('wallpaper:tabWallpaper:modDescWallpaper mascot:tabMascot:modDescMascot ai:tabAi:modDescAi telemetry:wsTelModule:modDescTelemetry periodicModelPicker:wsPicker2d:modDescPeriodic effortSlider:wsEffortModule:modDescEffortSlider projectPartitions:wsProjectPartitions:modDescProjectPartitions omniViewer:wsOmniModule:modDescOmni sidebarStudio:wsSidebarStudio:modDescSidebar'.split(' ').map((s)=>{const[k,a,b]=s.split(':');return[k,[a,b]];})));
const DN=Object.freeze({'wallpaper-scene-engine':'dlcSceneName','periodic-keyboard-3d':'dlcPeriodic3dName'});
const IMP=Object.freeze({'high-gpu':['modTagGpu','dock-tag-gpu'],medium:['modTagMedium','dock-tag-medium'],light:['modTagLight','dock-tag-light']});
const impactOf=(m)=>{if(m?.impactLevel&&IMP[m.impactLevel])return IMP[m.impactLevel];const ts=Array.isArray(m?.tags)?m.tags:[];if(ts.includes('canvas-gpu')||ts.includes('gpu'))return IMP['high-gpu'];if(ts.includes('pure-css')||ts.includes('css'))return IMP.light;return IMP.medium;};
const fbH=()=>{
  const gB=(x)=>x?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null),gK=(x)=>x?.uiKit||(typeof globalThis!=='undefined'?globalThis.__agPrismDockUiKit:null);
  const mk=(d,tg,cl,tx,at,ks)=>{const n=d.createElement(tg);if(cl)n.className=cl;if(tx!=null&&tx!=='')n.textContent=String(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,v===true?'':String(v));if(ks)for(const c of ks)if(c)n.appendChild(c);return n;};
  return{gD:(c,x)=>x?.doc||c?.ownerDocument||(typeof document!=='undefined'?document:null),gB,gK,t:(x,k,v)=>x?.t?.(k,v)||k,clr:(n)=>n&&(n.replaceChildren?n.replaceChildren():(n.textContent='')),mk,cd:(x,a,p)=>Promise.resolve(x?.callDock?.(a,p||{})||gB(x)?.callDock?.(a,p||{},x?.win)||{ok:false}),er:(x,e,cb)=>x?.showHumanError?.(e,{onRetry:cb})||gB(x)?.showHumanError?.(e,{ctx:x,onRetry:cb}),mkSw:(d,on,al,cb,at)=>{const b=mk(d,'button','dock-switch'+(on?' is-on':''),'',{type:'button',role:'switch','aria-checked':on?'true':'false','aria-label':al||'',...at});b.addEventListener('click',(ev)=>{ev?.stopPropagation?.();cb?.(b.getAttribute('aria-checked')!=='true',b);});return b;}};
};
const setSw=(b,on)=>{b.setAttribute('aria-checked',on?'true':'false');b.classList?.toggle?.('is-on',!!on);};

function renderModules(ct,ctx,H0){
  if(!ct)return;const H=H0||fbH(),{gD,gB,gK,t,clr,mk,cd,er,mkSw}=H,d=gD(ct,ctx);if(!d)return;
  const seq=(Number(ct.__agDockSysModSeq)||0)+1;ct.__agDockSysModSeq=seq;
  const st=(ctx&&ctx.state)||{},stale=()=>ct.__agDockSysModSeq!==seq||(st.activeSubtab&&st.activeSubtab!=='modules');
  clr(ct);const cfg=st.config||st.cfg||{};let showDlc=cfg.showDownloadableContent!==false;
  const mLbl=(id)=>M[id]?t(ctx,M[id][0]):id,dLbl=(p)=>p.name||(DN[p.id]?t(ctx,DN[p.id]):p.id);
  const focusZip=()=>{const box=ct.querySelector?.('#dlc-offline-import');if(box){try{box.scrollIntoView?.({behavior:'smooth',block:'center'});}catch{}box.classList?.add?.('prism-shuttle-pulse');setTimeout(()=>box.classList?.remove?.('prism-shuttle-pulse'),1800);try{box.querySelector?.('input')?.focus?.();}catch{}}};
  const errNode=(e,cb,slot)=>{const k=gK(ctx);return k?.createHumanErrorCard?k.createHumanErrorCard(e,(id)=>{if((id==='retry'||id==='retry-uninstall')&&cb)cb();else if(id==='import-zip')focusZip();else gB(ctx)?.runHumanErrorAction?.(id,{ctx,onRetry:cb});},ctx,{onDismiss:()=>clr(slot)}):mk(d,'div','dock-human-error',t(ctx,'er.gen.w'),{role:'alert'});};

  const dlcSw=mkSw(d,showDlc,t(ctx,'sysShowDlcToggle'),(nx,b)=>{
    showDlc=nx;setSw(b,nx);if(typeof ctx?.patchConfig==='function')ctx.patchConfig({showDownloadableContent:nx},{rerender:false});else try{cfg.showDownloadableContent=nx;}catch{}void load();
  },{'data-dock-setting':'showDownloadableContent','data-testid':'prism-sys-show-dlc-switch'});
  ct.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'dlc','data-prism-control':'showDownloadableContent','data-testid':'prism-sys-show-dlc-card'},[mk(d,'div','dock-row','',0,[mk(d,'div','dock-row-info','',0,[mk(d,'span','dock-row-label',t(ctx,'sysShowDlcToggle')),mk(d,'p','ctrl-desc',t(ctx,'sysShowDlcToggleHint'))]),dlcSw])]));

  const tree=mk(d,'div','dock-slot','',{id:'prism-dock-section-modules','data-dock-section':'modules','data-prism-control':'hiddenDockTabs'},[mk(d,'p','dock-muted',t(ctx,'dock.sys.loadingModules'))]);
  ct.appendChild(tree);

  const zIn=mk(d,'input','dock-input','',{type:'text','data-dock-field':'dlcZipPath',placeholder:t(ctx,'dock.sys.dlcZipPh')});
  const zBt=mk(d,'button','dock-btn dock-btn-sm',t(ctx,'dock.sys.importZip'),{type:'button','data-dock-action':'dlc-import-zip'}),zEr=mk(d,'div','dock-slot');
  zBt.addEventListener('click',()=>{
    const p=String(zIn.value||'').trim();clr(zEr);
    if(!p)return ctx?.toast?.(t(ctx,'dock.sys.dlcZipEmpty'),'warn');
    zBt.disabled=true;
    void cd(ctx,'dlc-import-zip',{zipPath:p}).then((r)=>{if(stale())return;zBt.disabled=false;if(r?.ok){zIn.value='';ctx?.toast?.(t(ctx,'dock.sys.dlcImported'),'ok');void load();}else{zEr.appendChild(errNode(r||{code:'dlc_download_failed'},null,zEr));er(ctx,r||{code:'dlc_download_failed'});}}).catch((e)=>{if(!stale()){zBt.disabled=false;zEr.appendChild(errNode(e||{code:'dlc_download_failed'},null,zEr));er(ctx,e);}});
  });
  ct.appendChild(mk(d,'section','dock-card','',{id:'dlc-offline-import','data-field-id':'dlc-offline-import','data-dock-section':'dlc-offline'},[mk(d,'h3','dock-card-title',t(ctx,'dlcOfflineTitle')),mk(d,'div','dock-inline-group','',0,[zIn,zBt]),zEr]));

  const mkDlc=(p,pid)=>{
    const ins=!!p.installed,crp=ins&&(p.corrupted===true||p.verified===false),slp=ins&&!crp&&!!p.sleeping,en=ins&&!crp&&!!p.enabled&&!slp,nm=dLbl(p),sz=gB(ctx)?.formatBytes?.(p.sizeBytes)||'';
    const rdy=ins&&!crp&&!slp&&(en||(p.id==='periodic-keyboard-3d'&&p.disabled!==true));
    const stBg=crp?mk(d,'span','micro-badge is-danger',t(ctx,'dlcStateCorrupted')):slp?mk(d,'span','micro-badge is-sleeping',t(ctx,'dlcStateSleeping')):ins?mk(d,'span',rdy?'micro-badge is-ok':'micro-badge',t(ctx,rdy?'dock.sys.dlcInstalled':'dock.common.disabled')):mk(d,'span','micro-badge',t(ctx,'dlcStateNotInstalled'));
    const bgs=mk(d,'div','dock-mod-tags','',0,[stBg,sz?mk(d,'span','micro-badge',sz):0]);
    const inf=mk(d,'div','dock-row-info','',0,[mk(d,'span','ctrl-label',nm+(p.version?` v${p.version}`:'')),bgs,p.description?mk(d,'span','ctrl-desc',p.description):0]);
    const eS=mk(d,'div','dock-slot'),pr=mk(d,'div','dock-dlc-progress','',{hidden:true,'aria-busy':'true'},[mk(d,'span','dock-muted',t(ctx,'dlcInstalling')),mk(d,'div','telemetry-bar-track','',{role:'progressbar','aria-label':t(ctx,'dlcInstalling')},[mk(d,'div','telemetry-bar-fill is-indeterminate')])]),ac=mk(d,'div','dock-btn-row');
    const mkInst=(lblKey)=>{
      const ib=mk(d,'button','dock-btn dock-btn-sm dock-btn-primary',t(ctx,lblKey),{type:'button','data-dock-action':'dlc-install','data-dlc-id':p.id});
      const go=()=>{ib.disabled=true;pr.hidden=false;clr(eS);void cd(ctx,'dlc-install',p.id==='wallpaper-scene-engine'?{packId:p.id,localBridge:true}:{packId:p.id}).then((r)=>{if(stale())return;ib.disabled=false;pr.hidden=true;if(r?.ok){ctx?.toast?.(t(ctx,'dock.sys.dlcInstalledToast'),'ok');void load();}else{eS.appendChild(errNode(r||{code:'dlc_download_failed'},go,eS));er(ctx,r||{code:'dlc_download_failed'},go);}}).catch((e)=>{if(!stale()){ib.disabled=false;pr.hidden=true;eS.appendChild(errNode(e||{code:'dlc_download_failed'},go,eS));er(ctx,e,go);}});};
      ib.addEventListener('click',go);return ib;
    };
    if(!ins){
      ac.appendChild(mkInst('dock.sys.install'));
    }else{
      if(crp){
        ac.appendChild(mkInst('dlcBtnReinstall'));
      }else{
        const nx=slp||!en,tb=mk(d,'button','dock-btn dock-btn-sm'+(nx?' dock-btn-primary':''),t(ctx,nx?'aiSuggesterEnable':'dlcBtnDisable'),{type:'button','data-dock-action':nx?'dlc-enable':'dlc-disable','data-dlc-id':p.id});
        tb.addEventListener('click',()=>{tb.disabled=true;clr(eS);void cd(ctx,'dlc-set-enabled',{id:p.id,packId:p.id,enabled:nx}).then((r)=>{if(stale())return;tb.disabled=false;if(r?.ok){ctx?.toast?.(r.autoEnabledParent?t(ctx,'modAutoEnabledParent',{name:mLbl(r.autoEnabledParent)}):t(ctx,'statusSaved'),r.autoEnabledParent?'info':'ok');ctx?.refresh?.(r.config?{config:r.config}:{});void load();}else{eS.appendChild(errNode(r||{code:'unknown_error'},null,eS));er(ctx,r||{code:'unknown_error'});}}).catch((e)=>{if(!stale()){tb.disabled=false;eS.appendChild(errNode(e||{code:'unknown_error'},null,eS));er(ctx,e);}});});
        ac.appendChild(tb);
      }
      const ub=mk(d,'button','dock-btn dock-btn-sm dock-btn-danger',t(ctx,'dock.sys.uninstall'),{type:'button','data-dock-action':'dlc-uninstall','data-dlc-id':p.id});
      ub.addEventListener('click',()=>{
        const run=async()=>{const r=await cd(ctx,'dlc-uninstall',{packId:p.id,id:p.id});if(r?.ok){ctx?.toast?.(t(ctx,'dock.sys.dlcRemoved'),'ok');void load();return true;}er(ctx,r||{code:'dlc_files_locked'});return false;};
        ctx?.openModal?ctx.openModal({title:`${t(ctx,'dlcUninstallTitle')}: ${nm}`,body:t(ctx,'dlcUninstallDesc'),confirmText:sz?t(ctx,'dlcUninstallBtn',{size:sz}):t(ctx,'dock.sys.uninstall'),cancelText:t(ctx,'confirmCancel'),danger:true,onConfirm:run}):void run();
      });
      ac.appendChild(ub);
    }
    return mk(d,'div','dock-dlc-node'+(crp?' is-corrupted':(slp?' is-sleeping':'')),'',{'data-dlc-id':p.id,'data-parent-module':pid||'','data-dlc-sleeping':slp?'1':'0','data-dlc-corrupted':crp?'1':'0'},[mk(d,'div','dock-mod-head','',0,[inf,ac]),pr,eS]);
  };

  const mkMod=(m,dm)=>{
    const lbl=mLbl(m.id),dk=M[m.id]?.[1],[ik,ic]=impactOf(m);
    const tgs=mk(d,'div','dock-mod-tags','',0,[!m.enabled?mk(d,'span','micro-badge dock-tag-zero',t(ctx,'modTagZero')):mk(d,'span',`micro-badge ${ic}`,t(ctx,ik))]);
    const sw=mkSw(d,!!m.enabled,lbl,(nx,b)=>{
      b.disabled=true;
      if(!nx){
        const fn=ctx?.disableModuleWithUndo?(o)=>ctx.disableModuleWithUndo(o):(o)=>gB(ctx)?.disableModuleWithUndo?.({ctx,...o});
        void Promise.resolve(fn({moduleId:m.id,moduleLabel:lbl,fallbackTab:'system',onAfterDisable:()=>{if(!stale())void load();},onAfterUndo:()=>{if(!stale())void load();}})).finally(()=>{if(!stale())b.disabled=false;});
        return;
      }
      void cd(ctx,'module-enable',{moduleId:m.id}).then((r)=>{if(stale())return;b.disabled=false;if(r?.ok){setSw(b,true);ctx?.toast?.(`${lbl}: ${t(ctx,'dock.common.enabled')}`,'ok');ctx?.refresh?.(r.config?{config:r.config}:{});void load();}else er(ctx,r||{code:'unknown_error'});}).catch((e)=>{if(!stale())b.disabled=false;er(ctx,e);});
    },{'data-dock-action':'module-toggle','data-module-id':m.id});
    const vis=(m.attachedDlcs||[]).map((x)=>{const ex=dm.get(x.id);return ex?{...ex,...x,sizeBytes:x.sizeBytes||ex.sizeBytes||0}:x;}).filter((x)=>x.installed||showDlc);
    return mk(d,'div','dock-mod-card','',{'data-module-id':m.id,'data-module-group':m.group||'embedded'},[
      mk(d,'div','dock-mod-head','',0,[mk(d,'div','dock-row-info','',0,[mk(d,'strong','module-name',lbl),dk?mk(d,'span','ctrl-desc',t(ctx,dk)):0,tgs]),sw]),
      vis.length?mk(d,'div','dock-mod-dlc-tree','',{'data-parent-dlc-tree':m.id},vis.map((p)=>mkDlc(p,m.id))):0,
    ]);
  };

  async function load(){
    const[cr,dr]=await Promise.all([cd(ctx,'modules-catalog',{}).catch(()=>({})),cd(ctx,'dlc-state',{showDownloadableContent:showDlc}).catch(()=>({}))]);
    if(stale())return;clr(tree);
    const dm=new Map();for(const p of[...(dr?.installed||[]),...(dr?.packs||[])])if(p?.id&&!dm.has(p.id))dm.set(p.id,p);
    const ms=Array.isArray(cr?.modules)?cr.modules:[];
    if(!ms.length)return tree.appendChild(mk(d,'p','dock-muted',t(ctx,'dock.sys.noModules')));
    const aIds=new Set();for(const m of ms)for(const x of(m.attachedDlcs||[]))if(x?.id)aIds.add(x.id);
    for(const[cat,sk,tk]of[['visual','modules-standalone','sysModGrpStandalone'],['tools','modules-embedded','sysModGrpEmbedded']]){
      const list=ms.filter((m)=>{const c=m.category||(m.group==='standalone'?'visual':'tools');return c===cat;});if(!list.length)continue;
      tree.appendChild(mk(d,'section','dock-card','',{'data-dock-section':sk},[mk(d,'h3','dock-card-title',t(ctx,tk)),mk(d,'div','dock-module-list','',0,list.map((m)=>mkMod(m,dm)))]));
    }
    const ex=[...dm.values()].filter((p)=>!aIds.has(p.id)&&p.id!=='lithos-demo'&&(p.installed||showDlc));
    if(ex.length)tree.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'dlc-extras'},[mk(d,'h3','dock-card-title',t(ctx,'dock.sys.dlcTitle')),...ex.map((p)=>mkDlc(p,''))]));
  }
  void load();
}

function getModulesSearchItems(ctx){
  const t0=(k)=>ctx?.t?.(k)||k;
  return'sys-modules|hiddenDockTabs|modules|sysSubModules|module tab standalone embedded;sys-dlc|showDownloadableContent|dlc|sysShowDlcToggle|dlc pack install uninstall sleep;sys-dlc-zip||dlc-offline-import|dlcOfflineTitle|offline zip import dlc'.split(';').map((r)=>{const[id,key,section,k,keywords]=r.split('|'),o={id,tab:'system',subtab:'modules',section,label:t0(k),keywords};if(key)o.key=key;return o;});
}
return Object.freeze({renderModules,getModulesSearchItems});
});
