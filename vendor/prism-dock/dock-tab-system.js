// Obsidian Prism Dock -- System Tab (Subtabs: Modules & Extensions | General & About)
(function(r,f){'use strict';
const a=f(),g=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{});
g.__agPrismDockModules=g.__agPrismDockModules||{};g.__agPrismDockModules.system=a;
if(typeof window!=='undefined'&&window&&window!==g)window.__agPrismDockModules=g.__agPrismDockModules;
if(typeof module==='object'&&module.exports)module.exports=a;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this,function(){'use strict';
const LANGS='auto|Auto;zh-CN|简体中文 (zh-CN);zh-TW|繁體中文 (zh-TW);en|English (en);ja|日本語 (ja);ko|한국어 (ko);es|Español (es);fr|Français (fr);de|Deutsch (de);tr|Türkçe (tr)'.split(';').map((x)=>x.split('|'));
const gD=(c,x)=>x?.doc||c?.ownerDocument||(typeof document!=='undefined'?document:null);
const gB=(x)=>x?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null)||(typeof window!=='undefined'?window.__agPrismDockBridges:null);
const gK=(x)=>x?.uiKit||(typeof globalThis!=='undefined'?globalThis.__agPrismDockUiKit:null)||(typeof window!=='undefined'?window.__agPrismDockUiKit:null);
const gC=(x)=>x?.state?.config||x?.state?.cfg||x?.cfg||x?.config||{};
const t=(x,k,v)=>{if(typeof x?.t==='function'){try{const r=x.t(k,v);if(typeof r==='string'&&r&&r!==k)return r;}catch{}}return typeof v==='string'?v:k;};
const clr=(n)=>{if(n)n.replaceChildren?n.replaceChildren():(n.textContent='');};
const mk=(d,tag,cls,txt,at,ks)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(txt!=null&&txt!=='')n.textContent=String(txt);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,v===true?'':String(v));if(ks)for(const c of ks)if(c)n.appendChild(c);return n;};
const setC=(x,k,v)=>{try{gC(x)[k]=v;}catch{}if(typeof x?.patchConfig==='function')return Promise.resolve(x.patchConfig({[k]:v}));const fn=x?.setSetting||x?.updateSetting||x?.saveSetting;return typeof fn==='function'?Promise.resolve(fn.call(x,k,v)):Promise.resolve({ok:true});};
const cd=(x,a,p)=>Promise.resolve(x?.callDock?x.callDock(a,p||{}):gB(x)?.callDock?.(a,p||{},x?.win)||{ok:false,offline:true});
const cr=(x,a,p)=>Promise.resolve(x?.callRepo?x.callRepo(a,p||{}):gB(x)?.callRepo?.(a,p||{},x?.win,x?.state)||{ok:false,offline:true});
const er=(x,e,cb)=>x?.showHumanError?x.showHumanError(e,cb?{onRetry:cb}:{}):gB(x)?.showHumanError?.(e,{ctx:x,onRetry:cb});
const subMod=(gk,rp,fk)=>{const g=typeof globalThis!=='undefined'?globalThis:null,w=typeof window!=='undefined'?window:null,f=g?.[gk]||w?.[gk];if(typeof f?.[fk]==='function')return f;if(typeof module==='object'&&typeof require==='function'){try{const m=require(rp);if(typeof m?.[fk]==='function')return m;}catch{}}return null;};
const mkSw=(d,on,al,cb,at,th)=>{const b=mk(d,'button','dock-switch'+(on?' is-on':''),'',{type:'button',role:'switch','aria-checked':on?'true':'false','aria-label':al||'',...at},th?[mk(d,'span','dock-switch-thumb')]:0);b.addEventListener('click',(ev)=>{ev?.stopPropagation?.();const nx=b.getAttribute('aria-checked')!=='true';if(th){b.setAttribute('aria-checked',nx?'true':'false');b.classList?.toggle?.('is-on',nx);}cb?.(nx,b);});return b;};
const mkSeg=(d,os,val,cb,ak)=>mk(d,'div','dock-segment','',{role:'radiogroup','data-dock-setting':ak||'','data-seg-count':String(os.length)},os.map((o)=>{const on=o.value===val,b=mk(d,'button','dock-seg-btn'+(on?' is-active':''),o.label,{type:'button',role:'radio','aria-checked':on?'true':'false','data-value':o.value});b.addEventListener('click',()=>{if(o.value===val)return;val=o.value;for(const c of b.parentNode.children){const s=c.getAttribute('data-value')===val;c.setAttribute('aria-checked',s?'true':'false');c.classList?.toggle?.('is-active',s);}cb?.(val);});return b;}));
const mkBt=(d,l,a,c,at)=>mk(d,'button','dock-btn dock-btn-sm'+(c?' '+c:''),l,{type:'button','data-dock-action':a,...at});
const mkRow=(d,l,ctrl,st,k)=>mk(d,'div',st?'dock-row is-stacked':'dock-row','',k?{'data-prism-control':k}:0,[mk(d,'span','dock-row-label',l),ctrl]);
const fTs=(iso,ts)=>typeof iso==='string'&&iso?iso.replace('T',' ').slice(0,19):(ts?(()=>{try{return new Date(ts).toISOString().replace('T',' ').slice(0,19);}catch{return'';}})():'');
const dlJson=(d,tx,fn)=>{try{navigator?.clipboard?.writeText?.(tx)?.catch?.(()=>{});}catch{}try{if(typeof Blob==='function'&&typeof URL?.createObjectURL==='function'){const u=URL.createObjectURL(new Blob([tx],{type:'application/json'})),a=d.createElement('a');a.href=u;a.download=fn;d.body?.appendChild?.(a);a.click?.();a.remove?.();setTimeout(()=>{try{URL.revokeObjectURL(u);}catch{}},1500);}}catch{}};
const H=Object.freeze({gD,gB,gK,t,clr,mk,cd,cr,er,mkSw,mkBt});

function renderGen(ph,d,ctx,st,stale){
  clr(ph);const cfg=gC(ctx),s=(k)=>t(ctx,'dock.sys.'+k),cm=(k)=>t(ctx,'dock.common.'+k);
  const dk=(a,p)=>cd(ctx,a,p),rp=(a,p)=>cr(ctx,a,p),say=(m,tn)=>ctx?.toast?.(m,tn||'info'),sync=(r)=>ctx?.refresh?.(r?.config?{config:r.config}:void 0);

  const curL=cfg.language||cfg.lang||'auto',lS=mk(d,'select','prism-select dock-input','',{'data-dock-setting':'language'},LANGS.map(([v,l])=>{const o=mk(d,'option','',l,{value:v});if(curL===v)o.selected=true;return o;}));
  lS.addEventListener('change',()=>{void setC(ctx,'language',lS.value);say(s('langUpdated'),'ok');});
  const hl=mkSeg(d,[{value:'auto',label:cm('auto')},{value:'on',label:cm('on')},{value:'off',label:cm('off')}],cfg.hostLocalization||'auto',(v)=>void setC(ctx,'hostLocalization',v),'hostLocalization');
  ph.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'language'},[mk(d,'h3','dock-card-title',s('langTitle')),mkRow(d,s('language'),lS,0,'language'),mkRow(d,s('hostLoc'),hl,1,'hostLocalization')]));

  const fl=s('proxyFollowSystem'),dl=s('proxyDirect'),pb=mk(d,'span','dock-badge',fl);
  const pm=mk(d,'select','prism-select dock-input','',{'data-dock-field':'proxyMode'},[['auto',fl],['direct',dl],['custom',s('proxyCustom')]].map(([v,l])=>mk(d,'option','',l,{value:v})));
  const pu=mk(d,'input','dock-input','',{type:'text','data-dock-field':'proxyUrl',placeholder:'http://127.0.0.1:7890'});
  const callTh=(a,p)=>{
    const w=ctx?.win||(typeof window!=='undefined'?window:null),tb=w?.__agPrismThoughtBridge||(typeof globalThis!=='undefined'?globalThis.__agPrismThoughtBridge:null);
    if(tb&&typeof tb.call==='function')return Promise.resolve(tb.call(a,p||{}));
    if(typeof w?.__agPrismThoughtCall==='function')return new Promise((res)=>{try{const rv=w.__agPrismThoughtCall(JSON.stringify({id:Date.now(),action:a,payload:p||{}}));if(rv&&typeof rv.then==='function')rv.then(res,()=>res({ok:false,code:'bridge_offline'}));else res(rv&&typeof rv==='object'?rv:{ok:true});}catch{res({ok:false,code:'bridge_offline'});}});
    return Promise.resolve({ok:false,code:'bridge_offline'});
  };
  const ps=mkBt(d,cm('save'),'proxy-save');
  ps.addEventListener('click',()=>{
    const m=pm.value||'auto',u=String(pu.value||'').trim();
    pb.textContent=m==='custom'&&u?u:m==='direct'?dl:fl;
    void callTh('save-config',{proxyMode:m,customProxyUrl:u}).then((r)=>{if(r?.ok!==false)say(s('proxySaved'),'ok');else er(ctx,r||{code:'bridge_offline'});});
  });
  ph.appendChild(mk(d,'section','dock-card','',{id:'sys-proxy-section','data-field-id':'sys-proxy-section','data-dock-section':'network-proxy'},[mk(d,'details','dock-fold','',0,[mk(d,'summary','dock-fold-summary','',0,[mk(d,'span','dock-card-title',s('proxyTitle')),pb]),mk(d,'div','dock-fold-body','',0,[mk(d,'div','dock-inline-group','',0,[pm,pu,ps])])])]));
  void callTh('get-config',{}).then((r)=>{if(stale()||st.activeSubtab!=='general'||!r||r.ok===false)return;const tc=r.config||r;const m=tc.proxyMode==='direct'||tc.proxyMode==='custom'?tc.proxyMode:'auto';const u=String(tc.customProxyUrl||'').trim();pm.value=m;pu.value=u;pb.textContent=m==='custom'&&u?u:m==='direct'?dl:fl;}).catch(()=>{});

  const aa=mkSw(d,cfg.autoArchiveOnExit===true,s('autoArchive'),(nx)=>{void setC(ctx,'autoArchiveOnExit',nx);void rp('storage-auto-exit',{autoArchiveOnExit:nx});},{'data-dock-setting':'autoArchiveOnExit'},1);
  const an=mkBt(d,s('archiveNow'),'prepare-archive'),od=mkBt(d,s('openDir'),'storage-health');
  an.addEventListener('click',()=>{an.disabled=true;void rp('prepare-archive',{}).then((r)=>{an.disabled=false;r?.ok?say(s('archiveDone'),'ok'):er(ctx,r||{code:'unknown_error'});}).catch((e)=>{an.disabled=false;er(ctx,e);});});
  od.addEventListener('click',()=>void rp('storage-health',{}).then((r)=>{
    const dir=String(r?.archiveDir||r?.health?.archiveDir||'').trim();
    if(r?.ok&&dir){try{navigator?.clipboard?.writeText?.(dir)?.catch?.(()=>{});}catch{}say(dir,'info');}
    else er(ctx,r||{code:'bridge_offline'});
  }).catch((e)=>er(ctx,e)));
  const cs=mkBt(d,s('createSnapshot'),'snapshot-create','dock-btn-primary'),sl=mk(d,'div','dock-snapshot-list');
  const openDiff=(sn)=>void dk('snapshot-diff',{id:sn.id}).then((r)=>{
    if(stale())return;if(!r?.ok||!r.diff)return er(ctx,r||{code:'unknown_error'});
    const df=r.diff,ls=[...(df.changed||[]).map((c)=>`~ ${c.key}: ${JSON.stringify(c.after)} -> ${JSON.stringify(c.before)}`),...(df.removed||[]).map((i)=>`+ ${i.key}: ${JSON.stringify(i.value)}`),...(df.added||[]).map((i)=>`- ${i.key}: ${JSON.stringify(i.value)}`)];
    const pre=mk(d,'div','dock-diff-box','',0,ls.length?ls.map((ln)=>mk(d,'div','dock-diff-line dock-mono',ln)):[mk(d,'p','dock-muted',s('diffNoChanges'))]);
    ctx?.openModal?.({title:s('previewRestoreTitle'),content:mk(d,'div','dock-modal-stack','',0,[mk(d,'div','dock-muted',`${sn.reason||'manual'} · ${fTs(sn.createdAt,sn.timestampMs)}`),pre]),confirmText:s('restoreConfirm'),cancelText:cm('cancel'),onConfirm:async()=>{const x=await dk('snapshot-restore',{id:sn.id});if(x?.ok){say(s('restoredToast'),'ok');sync(x);return true;}er(ctx,x||{code:'config_write_failed'});return false;}});
  });
  const rfSnap=()=>void dk('snapshot-list',{}).then((r)=>{
    if(stale()||st.activeSubtab!=='general')return;clr(sl);const ls=Array.isArray(r?.snapshots)?r.snapshots.slice(0,5):[];
    if(!ls.length)return sl.appendChild(mk(d,'p','dock-muted',s('noSnapshots')));
    for(const sn of ls){const b=mkBt(d,s('previewRestore'),'snapshot-diff','',{'data-snapshot-id':sn.id});b.addEventListener('click',()=>openDiff(sn));sl.appendChild(mk(d,'div','dock-row dock-snapshot-row','',{'data-snapshot-id':sn.id},[mk(d,'div','dock-row-info','',0,[mk(d,'span','dock-row-label',sn.reason||'manual'),mk(d,'span','dock-muted',fTs(sn.createdAt,sn.timestampMs))]),b]));}
  }).catch(()=>{});
  cs.addEventListener('click',()=>{cs.disabled=true;void dk('snapshot-create',{reason:'manual'}).then((r)=>{cs.disabled=false;if(r?.ok){say(s('snapCreated'),'ok');rfSnap();}else er(ctx,r||{code:'config_write_failed'});}).catch((e)=>{cs.disabled=false;er(ctx,e);});});
  rfSnap();

  const ex=mkBt(d,s('exportCfg'),'config-export'),im=mkBt(d,s('importCfg'),'config-import'),rs=mkBt(d,s('resetDefaults'),'config-reset','dock-btn-danger');
  ex.addEventListener('click',()=>void dk('config-export',{}).then((r)=>{if(!r?.ok)return er(ctx,r||{code:'unknown_error'});dlJson(d,JSON.stringify({version:r.version||1,exportedAt:r.exportedAt||new Date().toISOString(),config:r.config||{}},null,2),'obsidian-prism-config.json');say(s('exportedToast'),'ok');}));
  im.addEventListener('click',()=>{
    const ta=mk(d,'textarea','dock-textarea dock-mono','',{rows:'8','data-dock-field':'importJson',placeholder:'{"config":{...}}'});
    ctx?.openModal?.({title:s('importCfg'),content:mk(d,'div','dock-modal-stack','',0,[mk(d,'p','dock-muted',s('importHint')),ta]),confirmText:s('importApply'),cancelText:cm('cancel'),onConfirm:async()=>{const raw=String(ta.value||'').trim();if(!raw){say(s('importEmpty'),'warn');return false;}const r=await dk('config-import',{json:raw});if(r?.ok){say(s('importedToast'),'ok');sync(r);return true;}er(ctx,r||{code:'config_write_failed'});return false;}});
  });
  rs.addEventListener('click',()=>{
    const body=mk(d,'div','dock-modal-stack','',0,[mk(d,'p','',t(ctx,'sysResetProtectLead')),mk(d,'ul','dock-reset-keep-list','',0,['sysResetKeepAi','sysResetKeepWp','sysResetKeepDlc','sysResetKeepMascot'].map((k)=>mk(d,'li','',t(ctx,k))))]);
    ctx?.openModal?.({title:t(ctx,'sysResetTitle'),content:body,confirmText:s('resetConfirm'),cancelText:cm('cancel'),danger:true,onConfirm:async()=>{await dk('snapshot-create',{reason:'before-reset'}).catch(()=>{});const r=await dk('config-reset',{});if(r?.ok){say(s('resetDone'),'ok');sync(r);return true;}er(ctx,r||{code:'config_write_failed'});return false;}});
  });
  ph.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'storage-snapshots'},[mk(d,'h3','dock-card-title',s('storageTitle')),mkRow(d,s('autoArchive'),aa,0,'autoArchiveOnExit'),mk(d,'div','dock-btn-row','',0,[an,od]),mk(d,'div','dock-row dock-snap-head','',0,[mk(d,'span','dock-row-title',s('snapshotsTitle')),cs]),sl,mk(d,'div','dock-btn-row dock-cfg-ops','',0,[ex,im,rs])]));

  const pi=mk(d,'input','dock-input dock-input-sm','',{type:'number',min:'500',max:'60000',step:'100','data-dock-setting':'pollIntervalMs'});
  pi.value=String(Number(cfg.pollIntervalMs)||2500);
  pi.addEventListener('change',()=>{const n=Math.round(Number(pi.value)),cl=Number.isFinite(n)?Math.max(500,Math.min(60000,n)):2500;pi.value=String(cl);void setC(ctx,'pollIntervalMs',cl);});
  const au=mkSw(d,cfg.autoUpdate==='on'||cfg.autoUpdate===true,s('autoUpdate'),(nx)=>void setC(ctx,'autoUpdate',nx?'on':'off'),{'data-dock-setting':'autoUpdate'},1);
  const ch=mkSeg(d,[{value:'stable',label:s('channelStable')},{value:'beta',label:s('channelBeta')}],cfg.updateChannel==='beta'?'beta':'stable',(v)=>void setC(ctx,'updateChannel',v),'updateChannel');
  ph.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'engine-advanced'},[mk(d,'details','dock-fold','',0,[mk(d,'summary','dock-fold-summary',s('advTitle')),mk(d,'div','dock-fold-body','',0,[mkRow(d,s('pollInterval'),pi,0,'pollIntervalMs'),mk(d,'div','dock-managed-update','',{'data-ag-prism-managed-hide':'update'},[mkRow(d,s('autoUpdate'),au,0,'autoUpdate'),mkRow(d,s('updateChannel'),ch,1,'updateChannel')])])])]));

  const ah=mk(d,'div','dock-slot'),am=subMod('__agPrismDockSystemAbout','./dock-tab-system-about.js','renderAbout');
  if(am)am.renderAbout(ah,ctx,H);ph.appendChild(ah);
}

function render(ct,ctx){
  if(!ct)return;const d=gD(ct,ctx);if(!d)return;
  const seq=(Number(ct.__agDockSysSeq)||0)+1;ct.__agDockSysSeq=seq;const stale=()=>ct.__agDockSysSeq!==seq;
  if(ctx&&!ctx.state)ctx.state={};const st=(ctx&&ctx.state)||{},rs=String(st.activeSubtab||'').trim(),hl=String(st.highlightSection||'').trim();
  let sub=/^(?:modules|dlc|showDownloadableContent|hiddenDockTabs|dlc-offline-import)$/.test(hl)?'modules':(/^(?:general|manage|about)$/.test(rs)||/^(?:sys-proxy-section|network-proxy|language|hostLocalization|autoArchiveOnExit|pollIntervalMs|autoUpdate|updateChannel|storage-snapshots|engine-advanced|about-version|acknowledgements)$/.test(hl))?'general':'modules';
  st.activeSubtab=sub;clr(ct);
  const ph=mk(d,'div','dock-subtab-pane'),its=[{id:'modules',label:t(ctx,'sysSubModules')},{id:'general',label:t(ctx,'sysSubGeneral')}];
  const draw=()=>{if(sub==='modules'){const m=subMod('__agPrismDockSystemModules','./dock-tab-system-modules.js','renderModules');if(m)m.renderModules(ph,ctx,H);else{clr(ph);ph.appendChild(mk(d,'p','dock-muted',t(ctx,'dock.sys.noModules')));}}else renderGen(ph,d,ctx,st,stale);};
  const onC=(id)=>{sub=id==='general'?'general':'modules';st.activeSubtab=sub;ctx?.onSubtabChange?.(sub);draw();};
  const k=gK(ctx),bar=k?.createSubTabs?k.createSubTabs(its,sub,onC,ctx):mk(d,'div','dock-subtabs','',{role:'tablist'},its.map((x)=>{const b=mk(d,'button','dock-subtab-btn'+(sub===x.id?' is-active':''),x.label,{type:'button',role:'tab','data-subtab':x.id,'aria-selected':sub===x.id?'true':'false'});b.addEventListener('click',()=>onC(x.id));return b;}));
  ct.appendChild(mk(d,'div','dock-tab-panel dock-tab-system','',{'data-dock-tab':'system'},[bar,ph]));draw();
}

const GSRCH='sys-language|language|language|locale zh en ja ko es fr de tr||language;sys-host-loc|language|hostLoc|sync localization||hostLocalization;sys-proxy|sys-proxy-section|proxyTitle|proxy http||;sys-storage|storage-snapshots|autoArchive|archive snapshot restore export import reset||autoArchiveOnExit;sys-advanced|engine-advanced|pollInterval|refresh poll||pollIntervalMs;sys-update-channel|engine-advanced|autoUpdate|update|update|autoUpdate;sys-channel|engine-advanced|updateChannel|stable beta|update|updateChannel'.split(';');
function getSearchItems(ctx){
  const mc=subMod('__agPrismDockSystemModules','./dock-tab-system-modules.js','getModulesSearchItems'),am=subMod('__agPrismDockSystemAbout','./dock-tab-system-about.js','getAboutSearchItems');
  return[...(mc?mc.getModulesSearchItems(ctx):[]),...GSRCH.map((r)=>{const[id,sec,k,kw,mh,key]=r.split('|'),o={id,tab:'system',subtab:'general',section:sec,label:t(ctx,'dock.sys.'+k),keywords:kw};if(mh)o.managedHide=mh;if(key)o.key=key;return o;}),...(am?am.getAboutSearchItems(ctx):[])];
}
return Object.freeze({id:'system',render,getSearchItems});
});
