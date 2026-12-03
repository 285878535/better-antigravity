// Obsidian Prism Dock -- Consumer UI Primitives Kit (Pure DOM, zero HTML-sink writes, stacked segments, reset glyph)
(function(r,f){'use strict';const a=f(r);if(r)r.__agPrismDockUiKit=a;if(typeof globalThis!=='undefined'&&globalThis&&globalThis!==r)globalThis.__agPrismDockUiKit=a;if(typeof window!=='undefined'&&window&&window!==r)window.__agPrismDockUiKit=a;if(typeof module==='object'&&module.exports)module.exports=a;})(typeof globalThis!=='undefined'?globalThis:(typeof window!=='undefined'?window:this),function(G){'use strict';
const isO=(v)=>!!(v&&typeof v==='object'&&!Array.isArray(v)),isF=(v)=>typeof v==='function';
const gD=(x)=>x?.doc||x?.win?.document||(typeof document!=='undefined'?document:null);
const gS=(x)=>x?.store||G?.__agPrismDockStore||(typeof window!=='undefined'?window.__agPrismDockStore:null)||null;
const tx=(x,k,fb)=>{if(isF(x?.t)){try{const r=x.t(k,fb);if(typeof r==='string'&&r.trim()&&r!==k)return r;}catch{}}return fb;};
const mk=(x,tg,o={},ch=[])=>{
  const p=isO(o)?o:{},d=gD(x),n=isF(x?.el)?x.el(tg):d?.createElement?.(tg);if(!n)return null;
  const c=p.class||p.className||'';if(c)n.className=c;
  if(p.text!=null&&p.text!=='')n.textContent=String(p.text);
  if(typeof p.hidden==='boolean'){n.hidden=p.hidden;p.hidden?n.setAttribute?.('hidden',''):n.removeAttribute?.('hidden');}
  if(p.disabled!==undefined){n.disabled=!!p.disabled;if(p.disabled)n.setAttribute?.('disabled','');}
  if(p.title!=null){n.title=String(p.title);n.setAttribute?.('title',String(p.title));}
  if(p.type!==undefined){n.type=String(p.type);n.setAttribute?.('type',String(p.type));}
  if(isO(p.attrs))for(const[k,v]of Object.entries(p.attrs))if(v!=null&&v!==false)n.setAttribute?.(k,v===true?'':String(v));
  if(isO(p.props))for(const[k,v]of Object.entries(p.props))if(v!==undefined)n[k]=v;
  if(isO(p.on))for(const[ev,fn]of Object.entries(p.on))if(isF(fn))n.addEventListener?.(ev,fn);
  if(Array.isArray(ch))for(const k of ch)if(k&&typeof k==='object')n.appendChild(k);
  return n;
};
const normO=(os)=>Array.isArray(os)?os.map((i)=>Array.isArray(i)?{value:String(i[0]??''),label:String(i[1]??i[0]??'')}:(isO(i)?{value:String(i.value??''),label:String(i.label??i.value??'')}:null)).filter(Boolean):[];
function shouldStackSegment(os){
  const ls=normO(os);if(!ls.length)return false;if(ls.length>=3)return true;
  let mw=0,tw=0,tl=0,hw=0;
  for(const o of ls){let w=0,s=o.label;for(let i=0;i<s.length;i++){if(s.charCodeAt(i)>0x7f){w+=2;hw=1;}else w++;}if(w>mw)mw=w;tw+=w;tl+=s.length;}
  return mw>=8||tw>=12||(!!hw&&tl>=6);
}
const eqV=(a,b)=>a===b||(typeof a==='number'&&typeof b==='number'?Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-6:typeof a==='boolean'||typeof b==='boolean'?Boolean(a)===Boolean(b):a!==''&&b!==''&&a!=null&&b!=null&&(typeof a==='number'||typeof b==='number')?Number.isFinite(+a)&&Number.isFinite(+b)&&Math.abs(+a-+b)<=1e-6:String(a)===String(b));
const rSt=(x,o)=>{
  const k=o.key||'',st=gS(x),dv=o.defaultValue!==undefined?o.defaultValue:(o.defVal!==undefined?o.defVal:(st&&k?st.getDefaultValue(k,o.slotKey):undefined));
  if(typeof o.modified==='boolean')return{dv,md:o.modified};
  if(o.value!==undefined&&dv!==undefined)return{dv,md:!eqV(o.value,dv)};
  const cfg=x?.state?.config||x?.state?.cfg||null;
  if(k&&!k.startsWith('wp.')&&isO(cfg)&&cfg[k]!==undefined&&dv!==undefined)return{dv,md:!eqV(cfg[k],dv)};
  return st&&k?{dv,md:!!st.isModified(k,o.slotKey)}:{dv,md:false};
};
function resetButton(x,ko,da,oa){
  const o=isO(ko)?ko:{key:String(ko||''),defaultValue:da,onReset:oa},k=String(o.key||''),{dv,md}=rSt(x,o),lb=o.label||tx(x,'btnResetDefault','恢复默认'),onR=isF(o.onReset)?o.onReset:null;
  return mk(x,'button',{type:'button',class:'dock-reset-btn dock-reset-dot reset-dot-btn'+(md?' is-modified':''),text:'\u21ba',hidden:!md,title:o.title||lb,attrs:{'aria-label':k?`${lb} ${k}`:lb,'data-reset-key':k||null,'data-testid':k?`prism-dock-reset-${k}`:null},on:{click(ev){ev?.stopPropagation?.();if(onR){onR(dv,k);return;}const st=gS(x);if(k==='themeOverride'){if(isF(x?.setThemeMode))return x.setThemeMode(dv);if(isF(st?.setThemeMode))return st.setThemeMode(dv,x);}if(isF(x?.patchConfig)&&k&&!k.startsWith('wp.'))return x.patchConfig({[k]:dv});if(st&&k)st.setConfigKey(k,dv,x);}}});
}
const lblBlk=(x,o)=>{
  const lk=[mk(x,'span',{class:o.labelClass||'ctrl-label',text:o.title||o.label||''})];
  if(o.reset!==false&&(o.key||o.resetKey||o.resetOpts)){const b=resetButton(x,isO(o.resetOpts)?o.resetOpts:{key:o.resetKey||o.key,defaultValue:o.defaultValue,value:o.value,modified:o.modified,slotKey:o.slotKey,onReset:o.onReset});if(b)lk.push(b);}
  const wk=[mk(x,'div',{class:o.labelLineClass||'ctrl-label-line'},lk)];if(o.desc)wk.push(mk(x,'div',{class:o.descClass||'ctrl-desc',text:o.desc}));
  return mk(x,'div',{class:o.labelWrapClass||'ctrl-label-wrap'},wk);
};
const wrapRow=(x,p,cls,ch)=>mk(x,'div',{class:cls,attrs:{'data-prism-control':p.controlAttr||p.key||null,'data-prism-key':p.prismKey||null,...(isO(p.attrs)?p.attrs:null)}},ch);
function section(x,o={}){
  const p=isO(o)?o:{},ks=[];
  if(p.title){const hk=[mk(x,'h3',{class:p.titleClass||'group-title',text:p.title})];if(p.meta)hk.push(mk(x,'span',{class:'group-meta',text:p.meta}));ks.push(mk(x,'div',{class:'group-head'},hk));}
  if(p.notice)ks.push(mk(x,'div',{class:'group-notice',text:p.notice}));
  if(Array.isArray(p.children))for(const c of p.children)if(c&&typeof c==='object')ks.push(c);
  return mk(x,'section',{class:p.className||(p.featured?'dock-group prism-card-featured':'dock-group'),attrs:{'data-dock-section':p.id||null,...(isO(p.attrs)?p.attrs:null)}},ks);
}
function toggleRow(x,o={}){
  const p=isO(o)?o:{};let ck=!!p.checked;const sc=p.switchClass||'prism-switch';
  const sw=mk(x,'button',{type:'button',class:ck?`${sc} is-on`:sc,attrs:{role:'switch','aria-checked':ck?'true':'false','aria-label':p.title||p.label||p.key||'','data-testid':p.testId||(p.key?`prism-dock-${p.key}-switch`:null)}});
  sw.addEventListener?.('click',(ev)=>{ev?.stopPropagation?.();const c=sw.getAttribute?.('aria-checked');ck=!(c==='true'||(c!=='false'&&ck));sw.setAttribute?.('aria-checked',ck?'true':'false');sw.classList?.toggle?.('is-on',ck);p.onChange?.(ck,sw);});
  return wrapRow(x,p,p.rowClass||'ctrl-row',[lblBlk(x,{...p,value:ck}),mk(x,'div',{class:p.ctrlClass||'ctrl-action'},[sw])]);
}
function segmentRow(x,o={}){
  const p=isO(o)?o:{},ls=normO(p.options);let cur=String(p.value??'');
  const stk=p.stacked!==undefined?!!p.stacked:(p.autoStack?shouldStackSegment(ls):true),bc=p.rowClass||'ctrl-row',rc=stk&&!bc.split(/\s+/).includes('is-stacked')?`${bc} is-stacked`:bc,bb=p.btnClass||'seg-btn',ir=p.itemRole||'',bs=[];
  const sy=(v)=>{cur=String(v);for(const b of bs){const a=b.getAttribute?.('data-value')===cur;b.classList?.toggle?.('is-active',a);b.setAttribute?.(ir==='radio'?'aria-checked':'aria-pressed',a?'true':'false');a?b.setAttribute?.('data-active','1'):b.removeAttribute?.('data-active');}};
  const seg=mk(x,'div',{class:p.segClass||'seg-group',attrs:{role:p.role||'group','aria-label':p.title||p.label||p.key||'','data-dock-setting':p.settingAttr||null,'data-seg-count':String(ls.length)}});
  for(const it of ls){
    const a=it.value===cur,at={'data-value':it.value,'data-testid':p.testIdPrefix?`${p.testIdPrefix}-${it.value}`:(p.key?`prism-dock-${p.key}-${it.value}`:null)};
    if(ir==='radio'){at.role='radio';at['aria-checked']=a?'true':'false';}else at['aria-pressed']=a?'true':'false';if(a)at['data-active']='1';
    const b=mk(x,'button',{type:'button',class:a?`${bb} is-active`:bb,text:it.label,attrs:at,on:{click(ev){ev?.stopPropagation?.();if(p.skipSame&&it.value===cur)return;sy(it.value);p.onChange?.(it.value,b);}}});
    bs.push(b);seg.appendChild(b);
  }
  return wrapRow(x,p,rc,[lblBlk(x,{...p,value:cur}),p.ctrlClass?mk(x,'div',{class:p.ctrlClass},[seg]):seg]);
}
function sliderRow(x,o={}){
  const p=isO(o)?o:{},fmt=isF(p.format)?p.format:(v)=>String(v),ve=mk(x,'span',{class:'prism-slider-val',text:fmt(p.value)});
  const re=mk(x,'input',{class:'prism-range',props:{type:'range',min:String(p.min??0),max:String(p.max??100),step:String(p.step??1),value:String(p.value??0)},attrs:{'aria-label':p.title||p.label||p.key||'','data-testid':p.testId||(p.key?`prism-slider-${p.key}`:null)}});
  re.addEventListener?.('input',()=>{const n=+re.value;ve.textContent=fmt(n);p.onInput?.(n,re);});
  re.addEventListener?.('change',()=>{const n=+re.value;ve.textContent=fmt(n);p.onCommit?.(n,re);});
  const row=wrapRow(x,p,p.rowClass||'prism-row prism-slider-row',[mk(x,'div',{class:'prism-slider-head'},[lblBlk(x,{...p,labelWrapClass:'prism-row-title-wrap',labelLineClass:'prism-row-title-line',labelClass:'prism-row-label'}),ve]),re]);
  if(p.bindGhost&&isF(x?.bindGhostSlider))x.bindGhostSlider(row,re,(v)=>p.onCommit?.(+v,re));
  return row;
}
function selectRow(x,o={}){
  const p=isO(o)?o:{},ls=normO(p.options),cur=String(p.value??'');
  const sel=mk(x,'select',{class:p.selectClass||'prism-select',attrs:{'aria-label':p.title||p.label||p.key||'','data-testid':p.testId||(p.key?`prism-dock-${p.key}-select`:null)}},ls.map((i)=>mk(x,'option',{text:i.label,props:{value:i.value,selected:i.value===cur},attrs:{value:i.value}})));
  sel.value=cur;sel.addEventListener?.('change',(ev)=>p.onChange?.(ev?.target?String(ev.target.value):String(sel.value),sel));
  return wrapRow(x,p,p.stacked?`${p.rowClass||'ctrl-row'} is-stacked`:(p.rowClass||'ctrl-row'),[lblBlk(x,{...p,value:cur}),p.stacked?sel:mk(x,'div',{class:p.ctrlClass||'ctrl-action'},[sel])]);
}
function actionRow(x,o={}){
  const p=isO(o)?o:{},b=mk(x,'button',{type:'button',class:p.buttonClass||'btn-subtle',text:p.buttonLabel||'',attrs:{'data-dock-action':p.action||null,'data-testid':p.testId||null},on:{click:(ev)=>p.onClick?.(ev,b)}});
  return wrapRow(x,p,p.rowClass||'ctrl-row',[lblBlk(x,{...p,reset:false}),mk(x,'div',{class:p.ctrlClass||'ctrl-action'},[b])]);
}
function createSubTabs(a,b,c,d){
  const lc=!Array.isArray(a),x=lc?a:(d||null),its=Array.isArray(lc?b:a)?(lc?b:a):[];let cur=String((lc?c:b)??(its[0]?.id||''));
  const onC=isF(lc?d:c)?(lc?d:c):null,bs=new Map(),bar=mk(x,'div',{class:'dock-subtabs',attrs:{role:'tablist'}});
  const setActive=(id)=>{cur=String(id||'');for(const[k,bt]of bs){const on=k===cur;bt.classList?.toggle?.('is-active',on);bt.setAttribute?.('aria-selected',on?'true':'false');}};
  for(const i of its){if(!isO(i)||!i.id)continue;const id=String(i.id),on=id===cur,bt=mk(x,'button',{type:'button',class:on?'dock-subtab-btn is-active':'dock-subtab-btn',text:String(i.label||id),attrs:{role:'tab','data-subtab':id,'aria-selected':on?'true':'false','data-testid':i.testId||`prism-subtab-${id}`},on:{click(ev){ev?.stopPropagation?.();if(id===cur)return;setActive(id);onC?.(id,bt);}}});bs.set(id,bt);bar.appendChild(bt);}
  bar.setActive=setActive;return bar;
}
function createHumanErrorCard(a,b,c,d){
  const ef=isO(a)&&('what'in a||'message'in a||'code'in a||'humanError'in a),x=ef?(c||null):a,raw=ef?a:b,onA=isF(ef?b:c)?(ef?b:c):null;
  const opt=isO(d)?d:(ef?(isO(c)?c:null):(!isF(c)&&isO(c)?c:null)),onD=isF(opt?.onDismiss)?opt.onDismiss:(isF(x?.onDismiss)?x.onDismiss:null);
  const br=x?.bridges||G?.__agPrismDockBridges||(typeof window!=='undefined'?window.__agPrismDockBridges:null);
  const he=br?.formatClientHumanError?br.formatClientHumanError(raw,x?.state||'en',gD(x),x?.win):{what:String(raw?.what||tx(x,'er.gen.w','')),why:String(raw?.why||''),action:String(raw?.action||''),actionId:raw?.actionId||'retry'};
  const clLbl=tx(x,'actClose','Close');
  let card=null;
  const clB=mk(x,'button',{type:'button',class:'dock-human-error-close',text:'\u00d7',title:clLbl,attrs:{'aria-label':clLbl,'data-error-dismiss':'1'},on:{click(ev){ev?.stopPropagation?.();try{card?.remove?.();}catch{}try{onD?.();}catch{}}}});
  const ks=[mk(x,'div',{class:'dock-human-error-head'},[mk(x,'div',{class:'err-what',text:he.what}),clB]),he.why?mk(x,'div',{class:'err-why',text:he.why}):null,he.action?mk(x,'div',{class:'err-action',text:he.action}):null].filter(Boolean);
  if(he.actionId&&(onA||/^(?:review-key|open-proxy|import-zip|open-native-settings|choose-profile|review-url)$/.test(he.actionId))){
    ks.push(mk(x,'div',{class:'dock-human-error-foot'},[mk(x,'button',{type:'button',class:'btn-subtle dock-btn-sm',text:br?.getErrorActionLabel?br.getErrorActionLabel(he.actionId,x||'en',gD(x),x?.win):tx(x,'errAct.retry',''),attrs:{'data-error-action':he.actionId},on:{click(ev){ev?.stopPropagation?.();if(onA)onA(he.actionId,he);else br?.runHumanErrorAction?.(he.actionId,{ctx:x});}}})]));
  }
  card=mk(x,'div',{class:'dock-human-error',attrs:{role:'alert','data-error-code':he.code||''}},ks);
  return card;
}
return Object.freeze({section,toggleRow,segmentRow,sliderRow,selectRow,actionRow,resetButton,shouldStackSegment,createSubTabs,createHumanErrorCard});
});
