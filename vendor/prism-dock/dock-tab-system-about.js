// Obsidian Prism Dock -- System About Card (Version, Updates, Native Settings, Credits, Uninstall)
(function(r,f){'use strict';
const a=f(),g=r||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{});
g.__agPrismDockSystemAbout=a;if(typeof window!=='undefined'&&window&&window!==g)window.__agPrismDockSystemAbout=a;
if(typeof module==='object'&&module.exports)module.exports=a;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this,function(){'use strict';
const t0=(x,k)=>x?.t?.(k)||k;
function renderAbout(ct,ctx,H0){
  if(!ct)return;const d=H0?H0.gD(ct,ctx):(ctx?.doc||ct.ownerDocument||(typeof document!=='undefined'?document:null));if(!d)return;
  const t=H0?H0.t:t0,clr=H0?H0.clr:(n)=>{n.replaceChildren?n.replaceChildren():(n.textContent='');};
  const mk=H0?H0.mk:(d0,tg,cl,tx,at,ks)=>{const n=d0.createElement(tg);if(cl)n.className=cl;if(tx!=null&&tx!=='')n.textContent=String(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,String(v));if(ks)for(const c of ks)if(c)n.appendChild(c);return n;};
  const cd=H0?H0.cd:(x,a,p)=>Promise.resolve(x?.callDock?.(a,p||{})||{ok:false});
  const cr=H0?H0.cr:(x,a,p)=>Promise.resolve(x?.callRepo?.(a,p||{})||{ok:false});
  const er=H0?H0.er:(x,e)=>x?.showHumanError?.(e);
  clr(ct);
  const st=(ctx&&ctx.state)||{},ver=(ctx&&ctx.version)||st.version||(typeof globalThis!=='undefined'&&globalThis.__agPrism?.version)||'1.0.9';
  const uS=mk(d,'span','dock-muted',t(ctx,'dock.sys.updateIdle'));
  const ck=mk(d,'button','dock-btn dock-btn-sm',t(ctx,'dock.sys.checkUpdate'),{type:'button','data-dock-action':'check-update'});
  const ap=mk(d,'button','dock-btn dock-btn-sm dock-btn-primary',t(ctx,'dock.sys.applyUpdate'),{type:'button','data-dock-action':'apply-update'});
  ck.addEventListener('click',()=>{ck.disabled=true;uS.textContent=t(ctx,'dock.sys.checkingUpdate');void cr(ctx,'check-update',{force:true,manual:true}).then((r)=>{ck.disabled=false;if(r?.ok)uS.textContent=(r.hasUpdate||r.updateAvailable)?t(ctx,'dock.sys.updateAvailable')+(r.latestVersion?`: v${r.latestVersion}`:''):t(ctx,'dock.sys.upToDate');else{const h=er(ctx,r||{code:'network_unreachable'});uS.textContent=h?.what||t(ctx,'dock.sys.updateCheckFail');}}).catch((e)=>{ck.disabled=false;er(ctx,e);});});
  ap.addEventListener('click',()=>{ap.disabled=true;void cr(ctx,'apply-update',{confirm:true}).then((r)=>{ap.disabled=false;r?.ok?ctx?.toast?.(t(ctx,'dock.sys.updateApplied'),'ok'):er(ctx,r||{code:'unknown_error'});}).catch((e)=>{ap.disabled=false;er(ctx,e);});});
  const nb=mk(d,'button','dock-btn dock-btn-sm',t(ctx,'dock.ai.openNativeSettings'),{type:'button','data-dock-action':'host-bridge-open-settings'});
  nb.addEventListener('click',()=>void cd(ctx,'host-bridge-open-settings',{}).then((r)=>{if(!r?.ok)er(ctx,r||{code:'host_bridge_unavailable'});}).catch((e)=>er(ctx,e)));
  const ub=mk(d,'button','dock-btn dock-btn-quiet dock-btn-danger',t(ctx,'dock.sys.uninstallPlugin'),{type:'button','data-dock-action':'uninstall-plugin'});
  ub.addEventListener('click',()=>{
    const go=async()=>{const r=await cr(ctx,'uninstall',{confirm:true});if(r?.ok){ctx?.toast?.(t(ctx,'dock.sys.uninstallDone'),'ok');return true;}er(ctx,r||{code:'unknown_error'});return false;};
    ctx?.openModal?ctx.openModal({title:t(ctx,'dock.sys.uninstallPlugin'),body:t(ctx,'dock.sys.uninstallWarn'),confirmText:t(ctx,'dock.sys.uninstallConfirm'),cancelText:t(ctx,'dock.common.cancel'),danger:true,onConfirm:go}):void go();
  });
  ct.appendChild(mk(d,'section','dock-card','',{'data-dock-section':'about-version'},[
    mk(d,'div','dock-row','',0,[mk(d,'h3','dock-card-title',t(ctx,'dock.sys.aboutTitle')),mk(d,'span','dock-badge','v'+String(ver).replace(/^v/i,''))]),
    mk(d,'div','dock-row','',{'data-ag-prism-managed-hide':'update'},[uS,mk(d,'div','dock-btn-row','',0,[ck,ap])]),
    mk(d,'div','dock-row','',0,[mk(d,'span','dock-row-label',t(ctx,'dock.sys.hostSettings')),nb]),
    mk(d,'div','dock-ack-box','',{'data-dock-section':'acknowledgements'},[mk(d,'div','dock-section-sub',t(ctx,'dock.sys.ackTitle')),mk(d,'p','dock-muted','Obsidian Prism (GPL-3.0-only) · RMvdesi/prism-periodic-console (GPL-3.0)')]),
    mk(d,'div','dock-footer-quiet','',{'data-ag-prism-managed-hide':'uninstall'},[ub]),
  ]));
}
function getAboutSearchItems(ctx){
  return'sys-about|aboutTitle|version credits gpl|;sys-check-update|checkUpdate|update upgrade|update;sys-uninstall|uninstallPlugin|uninstall remove|uninstall'.split(';').map((r)=>{const[id,k,kw,mh]=r.split('|'),o={id,tab:'system',subtab:'general',section:'about-version',label:t0(ctx,'dock.sys.'+k),keywords:kw};if(mh)o.managedHide=mh;return o;});
}
return Object.freeze({renderAbout,getAboutSearchItems});
});
