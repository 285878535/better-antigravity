// Obsidian Prism Dock tab: 'mascot' (optional hideable pixel mascot squad + on-demand Star Tavern stage).
(function(r,f){const m=f();r.__agPrismDockModules=r.__agPrismDockModules||{};r.__agPrismDockModules.mascot=m;if(typeof window!=='undefined'&&window&&window!==r){window.__agPrismDockModules=window.__agPrismDockModules||{};window.__agPrismDockModules.mascot=m;}if(typeof module==='object'&&module.exports)module.exports=m;})(typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:this),function(){'use strict';
const BD='var(--hairline-strong,rgba(148,163,184,.26))';
const PS={off:{c:0,k:0,d:0,w:0,minis:false},crab:{c:1,k:1,d:0,w:0,minis:false},dual:{c:1,k:1,d:0,w:0,minis:false},minis:{c:1,k:1,d:0,w:0,minis:true},quad:{c:1,k:1,d:1,w:1,minis:false},'quad-minis':{c:1,k:1,d:1,w:1,minis:true}};
const SL='c|masRoleCrab|#d97757|249,115,22;k|masRoleCat|#947fd6|139,92,246;d|masRoleDragon|#d7dfef|226,232,240;w|masRoleWhale|#4e6fff|59,130,246;m|masRoleMinis|#fb923c|251,146,60'.split(';').map((s)=>{const[key,lk,hex,rayA]=s.split('|');return{key,lk,hex,rayA};});
const ZH={masRoleCrab:'火蟹',masRoleCat:'暗影猫',masRoleDragon:'星尘龙',masRoleWhale:'深海鲸',masRoleMinis:'迷你蟹 ×3'};
let actCln=null;
const gC=(c)=>c?.state?.config||c?.state?.cfg||{},gW=(c)=>c?.win||(typeof window!=='undefined'?window:null),gD=(c)=>c?.doc||gW(c)?.document||(typeof document!=='undefined'?document:null);
const gR=(c,k,pk)=>c?.[pk]||(typeof globalThis!=='undefined'?globalThis[k]:null)||gW(c)?.[k]||null;
const PK=['__agStar','Tavern','Panel'].join('');
const css=(e,o)=>{if(e?.style)Object.assign(e.style,o);return e;},clr=(n)=>{if(n)n.replaceChildren?n.replaceChildren():(n.textContent='');};
const norm=(v)=>v===false?'off':v==='dual'?'crab':(typeof v==='string'&&v?v:'crab'),isStd=(v)=>/^(?:crab|minis|quad|quad-minis|off)$/.test(norm(v));
const tr=(x,k)=>{if(typeof x?.t==='function'){try{const r=x.t(k);if(typeof r==='string'&&r.trim()&&r!==k)return r;}catch{}}return ZH[k]&&String(x?.lang||x?.state?.lang||gC(x).language||'').toLowerCase().startsWith('zh')?ZH[k]:k;};
const err=(x,e)=>x?.showHumanError?x.showHumanError(e):gR(x,'__agPrismDockBridges','bridges')?.showHumanError?.(e,{ctx:x});
const mk=(x,tg,cl,tx,at)=>{const n=typeof x?.el==='function'?x.el(tg):gD(x).createElement(tg);if(cl)n.className=cl;if(tx!=null)n.textContent=String(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null)n.setAttribute(k,String(v));return n;};
const parse=(r)=>{const k=norm(r);if(PS[k])return{...PS[k]};const m=/^r:(?:([ckdw][0-4](?:,[ckdw][0-4])*)?(\+m)?)$/.exec(k);if(!m)return{c:1,k:1,d:0,w:0,minis:false};const o={c:0,k:0,d:0,w:0,minis:!!m[2]};if(m[1])for(const t of m[1].split(','))if('ckdw'.includes(t[0])&&+t.slice(1)>0)o[t[0]]=1;return o;};
const enc=(s={})=>{const c=s.c>0?1:0,k=s.k>0?1:0,d=s.d>0?1:0,w=s.w>0?1:0,m=!!s.minis;if(!c&&!k&&!d&&!w&&!m)return'off';if(c&&k&&!d&&!w)return m?'minis':'crab';if(c&&k&&d&&w)return m?'quad-minis':'quad';return'r:'+[['c1',c],['k1',k],['d1',d],['w1',w]].filter((p)=>p[1]).map((p)=>p[0]).join(',')+(m?'+m':'');};
const apply=(x,v,o={})=>{try{if(typeof x?.patchConfig==='function'){const r=x.patchConfig({mascot:v},o);if(r?.catch)r.catch((e)=>err(x,e));return;}gR(x,'__agPrismDockStore','store')?.setConfigKey?.('mascot',v,x);}catch(e){err(x,e);}};
const disp=(cm=false)=>{const f=actCln;actCln=null;if(typeof f==='function')try{f(cm);}catch{}};
const isHid=(rt,x)=>{
  if(!rt||rt.isConnected===false||x?.state?.open===false)return true;
  const dk=rt.closest?.('.prism-dock');
  if(dk){if(dk.hidden||dk.classList?.contains?.('is-closed')||dk.classList?.contains?.('is-closing'))return true;const sh=dk.getRootNode?.()?.host;if(sh&&(sh.isConnected===false||sh.getAttribute?.('data-dock-open')==='0'))return true;}
  const he=x?.hostEl||rt.closest?.('[data-dock-open]');
  return(he&&(he.isConnected===false||he.hidden||he.getAttribute?.('data-dock-open')==='0'))||(!!(x?.hostEl||x?.shadow)&&!dk);
};
const geo=(x,id)=>{
  const b=css(mk(x,'div',`prism-mascot-badge prism-mascot-badge-${id}`,null,{'aria-hidden':'true'}),{display:'inline-flex',alignItems:'center',gap:'4px',padding:'5px 8px',borderRadius:'8px'});
  for(const hx of(id==='off'?['#64748b']:id.startsWith('quad')?['#d97757','#947fd6','#d7dfef','#4e6fff']:['#d97757','#947fd6']))b.appendChild(css(mk(x,'span','prism-geo-pip'),{display:'inline-block',width:id==='off'?'12px':'9px',height:id==='off'?'4px':'9px',borderRadius:id==='off'?'999px':'2px',background:hx}));
  if(id.includes('minis'))for(let i=0;i<3;i++)b.appendChild(css(mk(x,'span','prism-geo-mini'),{display:'inline-block',width:'5px',height:'5px',borderRadius:'999px',background:'#fb923c'}));
  return b;
};
const liteStage=(x,ih,syncR,onCl)=>{
  const wr=css(mk(x,'div','prism-tavern-stage',null,{'data-testid':'prism-star-tavern-stage'}),{display:'flex',flexDirection:'column',gap:'8px'});
  wr.appendChild(mk(x,'div','prism-row-desc',tr(x,'masTavern2dNote')));
  const gr=css(mk(x,'div','prism-tavern-slots',null,{'data-testid':'prism-star-tavern-slots'}),{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(84px,1fr))',gap:'6px'}),bs=[];
  const sy=()=>{const r=parse(gC(x).mascot);SL.forEach((sl,i)=>{const on=sl.key==='m'?r.minis:r[sl.key]>0;bs[i].setAttribute('aria-pressed',on?'true':'false');bs[i].setAttribute('data-active',on?'1':'0');css(bs[i],{borderColor:on?`rgba(${sl.rayA},.72)`:BD,background:on?`rgba(${sl.rayA},.16)`:'var(--recessed,rgba(148,163,184,.08))'});});};
  SL.forEach((sl)=>{const b=css(mk(x,'button','dock-btn',tr(x,sl.lk),{type:'button','data-testid':`prism-tavern-slot-${sl.key}`,'data-tavern-slot':sl.key}),{border:`1px solid ${BD}`,borderRadius:'9px',fontSize:'11px'});b.addEventListener('click',(e)=>{e?.stopPropagation?.();const nx=parse(gC(x).mascot);if(sl.key==='m')nx.minis=!nx.minis;else nx[sl.key]=nx[sl.key]>0?0:1;const en=enc(nx);apply(x,en,{rerender:false});sy();syncR(en);});bs.push(b);gr.appendChild(b);});
  sy();wr.appendChild(gr);let mh=null;
  const dp=(cm=false)=>{if(cm&&mh?.close){const m=mh;mh=null;try{m.close();}catch{}}if(wr.parentNode===ih)try{wr.remove?.();}catch{}if(actCln===dp)actCln=null;try{onCl?.();}catch{}};
  actCln=dp;
  if(typeof x?.openModal==='function')mh=x.openModal({title:tr(x,'masTavernTitle'),content:wr,actions:[{label:tr(x,'masTavernClose'),variant:'primary',onClick:(c)=>c(true)}],onClose:()=>dp(false),onCancel:()=>dp(false)});
  else if(ih){clr(ih);ih.appendChild(wr);ih.hidden=false;}
};
const mkSec=(x,k,o)=>{if(k?.section)return k.section(x,o);const s=mk(x,'section','dock-group prism-card',null,o.attrs),h=mk(x,'div','group-head');h.appendChild(mk(x,'h3','group-title',o.title));s.appendChild(h);for(const c of o.children||[])if(c)s.appendChild(c);return s;};

function renderMascot(ct,x){
  if(!ct)return;disp(true);clr(ct);
  const kit=gR(x,'__agPrismDockUiKit','uiKit'),rt=mk(x,'div','prism-tab-body',null,{'data-prism-tab':'mascot'}),cur=()=>norm(gC(x).mascot);
  const rb=mk(x,'div','prism-roster-badge',null,{'data-testid':'prism-mascot-lineup'}),rc=mk(x,'div','prism-roster-chips'),rh=mk(x,'div','prism-row-desc',tr(x,'masRosterHint'));
  rb.appendChild(mk(x,'span','prism-row-label',tr(x,'masTavernLineup')));rb.appendChild(rc);rb.appendChild(rh);
  const ps='crab|masCrab|masCrabSub;minis|masMinis|masMinisSub;quad|masQuad|masQuadSub;quad-minis|masQuadMinis|masQuadMinisSub;off|masOff|masOffSub'.split(';').map((s)=>s.split('|'));
  const gr=mk(x,'div','mascot-grid',null,{role:'radiogroup','aria-label':tr(x,'masGrpRoster')}),cs=[];
  const rst=kit?.resetButton?kit.resetButton(x,{key:'mascot',defaultValue:'crab',value:cur()}):x?.renderResetDot?.('mascot','crab');
  const syR=(raw)=>{
    const v=norm(raw),std=isStd(v),sp=parse(v);
    for(const c of cs){const a=std&&c.getAttribute('data-mascot-preset')===v;c.setAttribute('aria-checked',a?'true':'false');a?c.setAttribute('data-active','1'):c.removeAttribute('data-active');}
    clr(rc);let n=0;
    for(const sl of SL){if(!(sl.key==='m'?sp.minis:sp[sl.key]>0))continue;n++;const ch=mk(x,'span','prism-roster-chip',tr(x,sl.lk),{'data-mascot-role':sl.key});if(ch.style)ch.style.borderColor=sl.hex;rc.appendChild(ch);}
    if(!n)rc.appendChild(mk(x,'span','prism-roster-chip',tr(x,'masOff'),{'data-mascot-role':'off'}));
    rh.hidden=std;if(rst){const md=v!=='crab';rst.hidden=!md;rst.classList?.toggle?.('is-modified',md);}
  };
  for(const[id,tk,sk]of ps){const c=mk(x,'button','prism-mascot-card',null,{type:'button',role:'radio','data-mascot-preset':id});c.appendChild(geo(x,id));c.appendChild(mk(x,'span','prism-mascot-title',tr(x,tk)));c.appendChild(mk(x,'span','prism-mascot-sub',tr(x,sk)));c.addEventListener('click',(e)=>{e?.stopPropagation?.();syR(id);apply(x,id);});cs.push(c);gr.appendChild(c);}
  syR(cur());
  const gS=mkSec(x,kit,{id:'mascot-squad',title:tr(x,'masGrpRoster'),children:[rb,gr],attrs:{'data-prism-group':'mascot-squad'}});
  if(rst)gS.querySelector?.('.group-head')?.appendChild(rst);rt.appendChild(gS);

  let ld=false,oB=null;const ih=mk(x,'div','prism-tavern-inline',null,{'data-testid':'prism-mascot-tavern-inline'});ih.hidden=true;
  const syBtn=()=>{if(!oB)return;const on=actCln!==null;oB.textContent=tr(x,on?'masTavernClose':'masTavernOpen');oB.classList?.toggle?.('is-active',on);oB.setAttribute('aria-pressed',on?'true':'false');};
  const closeSt=()=>{disp(true);clr(ih);ih.hidden=true;syBtn();};
  const openSt=async(e,b)=>{
    e?.stopPropagation?.();if(ld)return;
    if(actCln!==null){closeSt();return;}
    const bt=b||oB;
    const gp=()=>gR(x,PK),ge=()=>gR(x,'__agStarTavernStage');
    if((!gp()?.openStage||!ge()?.createStage)&&typeof x?.callDock==='function'){ld=true;if(bt){bt.disabled=true;bt.textContent=tr(x,'masTavernOpening');}try{await x.callDock('mascot-stage-open',{});}catch{}ld=false;if(bt)bt.disabled=false;}
    if(isHid(rt,x)){syBtn();return;}
    const p=gp();
    if(p?.openStage){
      const w=gW(x),sw=w&&!w.requestAnimationFrame&&typeof setTimeout==='function'?new Proxy(w,{get(t0,p0,r0){if(p0==='requestAnimationFrame')return(fn)=>{const id=setTimeout(()=>fn(Date.now()),33);id?.unref?.();return id;};if(p0==='cancelAnimationFrame')return(id)=>clearTimeout(id);const v=Reflect.get(t0,p0,r0);return typeof v==='function'?v.bind(t0):v;}}):w;
      const h=p.openStage(sw===w?x:{...x,win:sw},{tr:(k)=>tr(x,k),parseRosterSpec:parse,encodeRosterSpec:enc,applyMascotConfig:apply,onRosterUpdated:syR,inlineFallbackHost:ih,onDispose:(fn)=>{if(actCln===fn)actCln=null;clr(ih);ih.hidden=true;syBtn();}});
      if(h?.dispose)actCln=h.dispose;
    }else liteStage(x,ih,syR,()=>{clr(ih);ih.hidden=true;syBtn();});
    syBtn();
  };
  oB=mk(x,'button','btn-primary prism-tavern-btn',tr(x,'masTavernOpen'),{type:'button','data-dock-action':'open-star-tavern','data-testid':'prism-mascot-tavern-open','aria-pressed':'false'});
  oB.addEventListener('click',(e)=>void openSt(e,oB));
  const aR=mk(x,'div','ctrl-row prism-tavern-row',null,{'data-prism-control':'starTavernStage'});
  aR.appendChild(mk(x,'div','ctrl-label-wrap',null,null));
  aR.firstChild.appendChild(mk(x,'p','ctrl-desc',tr(x,'masTavernHint')));
  const aC=mk(x,'div','ctrl-action');aC.appendChild(oB);aR.appendChild(aC);
  rt.appendChild(mkSec(x,kit,{id:'mascot-tavern',title:tr(x,'masTavernTitle'),children:[aR,ih],attrs:{'data-prism-group':'mascot-tavern','data-testid':'prism-mascot-tavern-card'}}));

  const ft=mk(x,'footer','prism-quiet-strip',null,{'data-prism-group':'mascot-footer'});
  ft.appendChild(mk(x,'p','prism-quiet-note',tr(x,'masFooterNote')));
  const db=mk(x,'button','prism-btn-danger-ghost',tr(x,'masDisableBtn'),{type:'button','data-prism-action':'disable-mascot','data-mascot-disable':'1'});
  db.addEventListener('click',(e)=>{e?.stopPropagation?.();closeSt();const fn=x?.disableModuleWithUndo?(o)=>x.disableModuleWithUndo(o):(o)=>gR(x,'__agPrismDockBridges','bridges')?.disableModuleWithUndo?.({ctx:x,...o});void fn({moduleId:'mascot',moduleLabel:tr(x,'tabMascot'),fallbackTab:x?.state?.lastCoreTab||'appearance',onAfterDisable:closeSt});});
  ft.appendChild(db);rt.appendChild(ft);x?.renderSlots?.(rt,'mascot');ct.appendChild(rt);
}

function getMascotSearchItems(x){
  return'crab|masCrab|masCrabSub|crab cat dual;minis|masMinis|masMinisSub|minis mini;quad|masQuad|masQuadSub|quad dragon whale;quad-minis|masQuadMinis|masQuadMinisSub|quad-minis full;off|masOff|masOffSub|off resting'.split(';').map((r)=>{const[id,tk,sk,kw]=r.split('|');return{id:`mascot:${id}`,tab:'mascot',key:'mascot',value:id,group:'mascot-squad',title:tr(x,tk),description:tr(x,sk),selector:`[data-mascot-preset="${id}"]`,keywords:[...kw.split(' '),'mascot',id]};}).concat([
    {id:'mascot:star-tavern',tab:'mascot',key:'mascot',group:'mascot-tavern',title:tr(x,'masTavernTitle'),description:tr(x,'masTavernDesc'),selector:'[data-testid="prism-mascot-tavern-open"]',keywords:'tavern stage star pixel mascot 酒馆 舞台'.split(' ')},
    {id:'mascot:disable-tab',tab:'mascot',key:'hiddenDockTabs',group:'mascot-footer',title:tr(x,'masDisableBtn'),description:tr(x,'masFooterNote'),selector:'[data-prism-action="disable-mascot"]',keywords:'disable hide cache mascot'.split(' ')},
  ]);
}
return{render:renderMascot,getSearchItems:getMascotSearchItems};
});
