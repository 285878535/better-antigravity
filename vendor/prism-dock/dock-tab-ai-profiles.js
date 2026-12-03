// Obsidian Prism Dock — AI LLM Profile Center (Isolated Draft, Sanitizer, Model Fetch, Key Mask, Validate & Save, Undo Delete/Disable)
(function(root,factory){
'use strict';
const api=factory(),g=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{});
g.__agPrismDockAiProfiles=api;
if(typeof window!=='undefined'&&window&&window!==g)window.__agPrismDockAiProfiles=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this,function(){
'use strict';
const PROTOS=['openai-compat','gemini','anthropic'],PLBL={'openai-compat':'OpenAI-Compat',gemini:'Gemini',anthropic:'Anthropic'};
const FLBL={thought:'dock.ai.thoughtTranslator',suggester:'dock.ai.promptSuggester'};
const ZW=/[\u200B-\u200D\uFEFF]/g,LH=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+|\/|$)/i,Fn=(v)=>typeof v==='function',S=String,E_NET='network_unreachable';
const sz=(r)=>S(r==null?'':r).replace(ZW,'').trim();
const nu=(r)=>{const s=sz(r);return!s?'':/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(s)?s:(LH.test(s)?'http://':'https://')+s;};
const mkK=(r)=>{const s=sz(r);return!s?'':(s.includes('...')||s.includes('****'))?s:s.length<=8?s.slice(0,2)+'...'+s.slice(-2):s.slice(0,3)+'...'+s.slice(-4);};
const bindSan=(ip,isU,fn)=>{
  const ap=(v)=>{const n=isU?nu(v):sz(v);if(ip.value!==n)ip.value=n;fn?.(n);};
  ip.addEventListener('blur',()=>ap(ip.value));
  ip.addEventListener('paste',(e)=>{const p=e?.clipboardData?.getData?.('text');if(typeof p==='string'){e.preventDefault?.();ap(p);}else setTimeout(()=>ap(ip.value),0);});
};
const gDoc=(ct,c)=>c?.doc||ct?.ownerDocument||(typeof document!=='undefined'?document:null);
const gBr=(c)=>c?.bridges||(typeof globalThis!=='undefined'?globalThis.__agPrismDockBridges:null)||null;
const gKit=(c)=>c?.uiKit||(typeof globalThis!=='undefined'?globalThis.__agPrismDockUiKit:null)||null;
const tr=(c,k,v)=>{if(Fn(c?.t))try{const r=c.t(k,v);if(typeof r==='string'&&r&&r!==k)return r;}catch{}return k;};
const el=(d,t,cl,tx,at)=>{const n=d.createElement(t);if(cl)n.className=cl;if(tx!=null&&tx!=='')n.textContent=S(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,v===true?'':S(v));return n;};
const clr=(n)=>{if(!n)return;if(Fn(n.replaceChildren))n.replaceChildren();else while(n.firstChild)n.removeChild(n.firstChild);};
const add=(p,ls)=>{for(const x of ls)if(x)p.appendChild(x);return p;};
const callD=(c,a,p)=>Fn(c?.callDock)?Promise.resolve().then(()=>c.callDock(a,p||{})):Promise.resolve({ok:false,code:'bridge_offline'});
const sErr=(c,e,o)=>Fn(c?.showHumanError)?c.showHumanError(e,o):(Fn(gBr(c)?.showHumanError)?gBr(c).showHumanError(e,{ctx:c,...o}):c?.toast?.(tr(c,'er.gen.w'),'error'));
const putErr=(d,h,c,e,rty)=>{clr(h);const kit=gKit(c),br=gBr(c);if(Fn(kit?.createHumanErrorCard))h.appendChild(kit.createHumanErrorCard(c,e,(id)=>id==='retry'&&Fn(rty)?rty():br?.runHumanErrorAction?.(id,{ctx:c,onRetry:rty}),{onDismiss:()=>clr(h)}));else h.appendChild(el(d,'div','dock-human-error',tr(c,'er.gen.w'),{role:'alert'}));};
const boundOf=(p,bs)=>{const o=[],s=new Set();if(Array.isArray(p?.usedBy))for(const k of p.usedBy)if(k&&k!=='promptEnhancer'&&!s.has(k)){s.add(k);o.push(k);}if(bs&&p?.id)for(const k of['thought','suggester'])if(bs[k]?.profileId===p.id&&!s.has(k)){s.add(k);o.push(k);}return o;};
const fld=(d,lb,ct,ht)=>add(el(d,'label','dock-form-field'),[el(d,'span','dock-form-label',lb),ct,ht?el(d,'span','dock-form-hint',ht):null]);

function buildDraftEditor(d,c,ex0,opts={}){
  const ex=ex0&&typeof ex0==='object'?ex0:null,isEd=Boolean(ex?.id);
  const base={protocol:ex?.protocol||'openai-compat',name:ex?.name||'',baseUrl:ex?.baseUrl||'',apiKey:'',defaultModel:ex?.defaultModel||'',timeoutMs:+ex?.timeoutMs||15000,useProxy:ex?ex.useProxy!==false:true};
  const dr={...base};let sav=0,fSeq=0,fBus=0,clsd=0,kVis=0,cpT=null;
  const isDirty=()=>!clsd&&(dr.protocol!==base.protocol||sz(dr.name)!==base.name||nu(dr.baseUrl)!==base.baseUrl||sz(dr.apiKey)!==''||sz(dr.defaultModel)!==base.defaultModel||Number(dr.timeoutMs)!==base.timeoutMs||Boolean(dr.useProxy)!==Boolean(base.useProxy));
  const uBadge=el(d,'span','micro-badge is-warn',tr(c,'inputUnsaved'),{'data-testid':'prism-ai-unsaved-badge',hidden:true});uBadge.hidden=true;
  const syD=()=>{const x=isDirty();uBadge.hidden=!x;x?uBadge.removeAttribute('hidden'):uBadge.setAttribute('hidden','');};

  const pSel=el(d,'select','prism-select dock-input','',{'data-dock-field':'protocol'});
  for(const p of PROTOS){const o=el(d,'option','',PLBL[p]||p,{value:p});if(dr.protocol===p)o.selected=true;pSel.appendChild(o);}
  pSel.value=dr.protocol;pSel.addEventListener('change',()=>{dr.protocol=pSel.value||'openai-compat';syD();});

  const nIp=el(d,'input','dock-input','',{type:'text','data-dock-field':'name',placeholder:tr(c,'dock.ai.profileNamePh')});nIp.value=dr.name;
  nIp.addEventListener('input',()=>{dr.name=nIp.value;syD();});bindSan(nIp,0,(v)=>{dr.name=v;syD();});

  const uIp=el(d,'input','dock-input','',{type:'url','data-dock-field':'baseUrl',placeholder:'https://api.openai.com/v1'});uIp.value=dr.baseUrl;
  uIp.addEventListener('input',()=>{dr.baseUrl=uIp.value;syD();});bindSan(uIp,1,(v)=>{dr.baseUrl=v;syD();});

  const exMask=ex?.hasApiKey?mkK(ex.apiKey||'****'):'',kHint=tr(c,'dock.ai.keepKeyPh');
  const kIp=el(d,'input','dock-input','',{type:'password',autocomplete:'off','data-dock-field':'apiKey',placeholder:isEd?(exMask?`${exMask} - ${kHint}`:kHint):'sk-...'});
  const kMask=el(d,'span','dock-badge-key dock-mono',exMask||tr(c,'dock.ai.noKey'),{'data-testid':'prism-ai-key-mask'});
  const eyeB=el(d,'button','dock-btn dock-btn-sm',tr(c,'aiShowKey'),{type:'button','data-dock-action':'toggle-key-visibility','aria-pressed':'false'});
  eyeB.addEventListener('click',()=>{kVis=!kVis;kIp.type=kVis?'text':'password';kIp.setAttribute('type',kIp.type);eyeB.setAttribute('aria-pressed',kVis?'true':'false');eyeB.textContent=tr(c,kVis?'aiHideKey':'aiShowKey');});
  const cpB=el(d,'button','dock-btn dock-btn-sm',tr(c,'aiCopyKey'),{type:'button','data-dock-action':'copy-api-key'});
  const syK=()=>{
    const v=sz(kIp.value),hasPlain=Boolean(v);
    kMask.textContent=hasPlain?mkK(v):(exMask||tr(c,'dock.ai.noKey'));
    cpB.disabled=!hasPlain;
    const tip=hasPlain?tr(c,'aiCopyKey'):tr(c,'aiCopyNewKeyOnly');
    cpB.setAttribute('title',tip);cpB.setAttribute('aria-label',tip);
  };
  syK();
  kIp.addEventListener('input',()=>{dr.apiKey=kIp.value;syK();syD();});bindSan(kIp,0,(v)=>{dr.apiKey=v;syK();syD();});
  cpB.addEventListener('click',async()=>{
    const v=sz(kIp.value);
    if(!v){c?.toast?.(tr(c,'aiCopyNewKeyOnly'),'warn');return;}
    try{const cl=c?.win?.navigator?.clipboard||(typeof navigator!=='undefined'?navigator.clipboard:null);if(Fn(cl?.writeText))await cl.writeText(v);}catch{}
    cpB.textContent='\u2713 '+tr(c,'aiCopied');cpB.classList?.add?.('is-copied');
    if(cpT)clearTimeout(cpT);cpT=setTimeout(()=>{cpT=null;cpB.textContent=tr(c,'aiCopyKey');cpB.classList?.remove?.('is-copied');},1500);
  });
  const kRow=add(el(d,'div','dock-key-ergo'),[kIp,add(el(d,'div','dock-btn-row'),[kMask,eyeB,cpB])]);

  const mIp=el(d,'input','dock-input','',{type:'text','data-dock-field':'defaultModel',placeholder:tr(c,'dock.ai.modelPh')});mIp.value=dr.defaultModel;
  mIp.addEventListener('input',()=>{dr.defaultModel=mIp.value;syD();});bindSan(mIp,0,(v)=>{dr.defaultModel=v;syD();});
  const fBtn=el(d,'button','dock-btn dock-btn-sm',tr(c,'aiFetchModels'),{type:'button','data-dock-action':'llm-fetch-models'});
  const mBox=el(d,'div','dock-model-picker','',{'data-testid':'prism-ai-model-picker',hidden:true});mBox.hidden=true;
  const errH=el(d,'div','dock-form-error','',{'data-testid':'prism-ai-editor-error'});
  const tIp=el(d,'input','dock-input','',{type:'number',min:'1000',max:'120000',step:'500','data-dock-field':'timeoutMs'});tIp.value=S(dr.timeoutMs);
  tIp.addEventListener('input',()=>{dr.timeoutMs=+tIp.value||15000;syD();});
  const prxCb=el(d,'input','','',{type:'checkbox','data-dock-field':'useProxy'});prxCb.checked=dr.useProxy;
  prxCb.addEventListener('change',()=>{dr.useProxy=Boolean(prxCb.checked);syD();});

  const snap=()=>{
    const nm=sz(nIp.value),ur=nu(uIp.value),md=sz(mIp.value),ky=sz(kIp.value);
    nIp.value=dr.name=nm;uIp.value=dr.baseUrl=ur;mIp.value=dr.defaultModel=md;dr.apiKey=ky;
    const o={protocol:pSel.value||'openai-compat',name:nm,baseUrl:ur,defaultModel:md,timeoutMs:+tIp.value||15000,useProxy:Boolean(prxCb.checked)};
    if(isEd)o.id=ex.id;if(ky||!isEd)o.apiKey=ky;return o;
  };
  const doFetch=async()=>{
    if(fBus)return;const d0=snap(),sq=++fSeq;fBus=1;fBtn.disabled=true;fBtn.textContent=tr(c,'aiFetchingModels');clr(errH);
    try{
      const r=await callD(c,'llm-fetch-models',{...(isEd?{id:ex.id}:null),profile:d0,draft:d0});
      if(clsd||sq!==fSeq)return;
      if(!r||r.ok===false){putErr(d,errH,c,r||{code:E_NET},doFetch);sErr(c,r||{code:E_NET},{onRetry:doFetch});return;}
      const ls=Array.isArray(r.models)?r.models.filter(Boolean):[];clr(mBox);mBox.hidden=false;mBox.removeAttribute('hidden');
      if(!ls.length){mBox.appendChild(el(d,'span','dock-muted',tr(c,'aiModelsEmpty')));return;}
      const fIp=el(d,'input','dock-input','',{type:'search','data-testid':'prism-ai-model-filter',placeholder:tr(c,'aiModelFilterPh')});
      const sel=el(d,'select','prism-select dock-input','',{'data-testid':'prism-ai-model-select'});
      const fill=(qs)=>{clr(sel);const q=S(qs||'').trim().toLowerCase(),hs=q?ls.filter((m)=>S(m).toLowerCase().includes(q)):ls;for(const m of hs){const o=el(d,'option','',S(m),{value:S(m),'data-model-option':S(m)});if(S(m)===dr.defaultModel)o.selected=true;sel.appendChild(o);}if(hs.length&&!dr.defaultModel){mIp.value=dr.defaultModel=hs[0];syD();}};
      fIp.addEventListener('input',()=>fill(fIp.value));
      sel.addEventListener('change',()=>{if(sel.value){mIp.value=dr.defaultModel=sel.value;syD();}});
      fill('');add(mBox,[el(d,'span','dock-muted',tr(c,'aiModelsLoaded',{count:ls.length})),fIp,sel]);
    }catch(e){if(!clsd&&sq===fSeq){putErr(d,errH,c,e||{code:E_NET},doFetch);sErr(c,e||{code:E_NET},{onRetry:doFetch});}}
    finally{if(sq===fSeq){fBus=0;fBtn.disabled=false;fBtn.textContent=tr(c,'aiFetchModels');}}
  };
  fBtn.addEventListener('click',()=>{void doFetch();});

  const savB=el(d,'button','dock-btn dock-btn-primary',tr(c,'aiValidateSave'),{type:'button','data-dock-action':'llm-validate-and-save'});
  const canB=el(d,'button','dock-btn',tr(c,'dock.common.cancel'),{type:'button','data-dock-action':'llm-cancel-editor'});
  const unreg=Fn(c?.registerDirtyGuard)?c.registerDirtyGuard('ai',()=>isDirty()):()=>{};
  let unTabCln=null;
  const dropG=()=>{try{unreg?.();}catch{}if(unTabCln){try{unTabCln();}catch{}unTabCln=null;}};
  const dispose=()=>{clsd=1;dropG();if(cpT){clearTimeout(cpT);cpT=null;}};
  if(!opts.inModal&&Fn(c?.onTabCleanup))unTabCln=c.onTabCleanup(dispose);

  const dBar=el(d,'div','dock-dirty-confirm-bar','',{role:'alert','data-testid':'prism-ai-modal-dirty-confirm',hidden:true});
  dBar.hidden=true;
  const hideDBar=()=>{dBar.hidden=true;dBar.setAttribute('hidden','');};
  const showDBar=()=>{dBar.hidden=false;dBar.removeAttribute('hidden');};

  const doSave=async()=>{
    if(sav)return false;const d0=snap();clr(errH);hideDBar();
    if(!d0.name){putErr(d,errH,c,{humanError:{code:'config_write_failed',what:tr(c,'dock.ai.errNameRequired'),why:'',action:''}});return false;}
    if(!d0.baseUrl){putErr(d,errH,c,{humanError:{code:'invalid_url',what:tr(c,'dock.ai.errUrlRequired'),why:'',action:'',actionId:'review-url'}});return false;}
    sav=1;savB.disabled=true;savB.textContent=tr(c,'aiValidating');
    try{
      const r=await callD(c,'llm-validate-and-save',{profile:d0});
      if(!r||r.ok===false){putErr(d,errH,c,r||{code:E_NET},doSave);return false;}
      dispose();
      const cr=Fn(opts.onSaved)?await Promise.resolve(opts.onSaved(r,r.profile)).catch(()=>null):null;
      opts.onClose?.();if(!cr?.toastHandled)c?.toast?.(tr(c,'dock.ai.profileSaved'),'ok');return true;
    }catch(e){putErr(d,errH,c,e||{code:E_NET},doSave);return false;}
    finally{sav=0;if(!clsd){savB.disabled=false;savB.textContent=tr(c,'aiValidateSave');}}
  };
  const dSaveB=el(d,'button','dock-btn dock-btn-sm dock-btn-primary',tr(c,'aiSaveAndLeave'),{type:'button','data-dock-action':'dirty-save-leave'});
  const dDiscB=el(d,'button','dock-btn dock-btn-sm dock-btn-danger',tr(c,'dirtyLeaveDiscard'),{type:'button','data-dock-action':'dirty-discard-leave'});
  const dStayB=el(d,'button','dock-btn dock-btn-sm',tr(c,'dirtyLeaveStay'),{type:'button','data-dock-action':'dirty-stay'});
  dSaveB.addEventListener('click',()=>{void doSave();});
  dDiscB.addEventListener('click',()=>{dispose();opts.onClose?.();});
  dStayB.addEventListener('click',hideDBar);
  add(dBar,[el(d,'span','dock-dirty-confirm-text',tr(c,'dirtyLeaveDesc')),add(el(d,'div','dock-btn-row'),[dSaveB,dDiscB,dStayB])]);

  const askClose=()=>{
    if(!isDirty()){dispose();opts.onClose?.();return;}
    if(opts.inModal){showDBar();return;}
    if(Fn(c?.openModal))c.openModal({title:tr(c,'dirtyLeaveTitle'),body:tr(c,'dirtyLeaveDesc'),actions:[{label:tr(c,'dirtyLeaveStay'),onClick:(cl)=>cl?.()},{label:tr(c,'dirtyLeaveDiscard'),danger:true,onClick:(cl)=>{dispose();cl?.();opts.onClose?.();}},{label:tr(c,'aiSaveAndLeave'),primary:true,onClick:async(cl)=>{const ok=await doSave();if(ok)cl?.();return ok;}}]});
    else{dispose();opts.onClose?.();}
  };
  savB.addEventListener('click',()=>{void doSave();});canB.addEventListener('click',askClose);

  const form=el(d,'div','dock-form dock-profile-editor','',{'data-testid':'prism-ai-profile-editor'});
  form.addEventListener('keydown',(e)=>{
    if(!e||e.isComposing||e.keyCode===229)return;
    if((e.ctrlKey||e.metaKey)&&S(e.key||'').toLowerCase()==='s'){e.preventDefault?.();e.stopPropagation?.();void doSave();}
    else if(e.key==='Escape'||e.code==='Escape'){e.preventDefault?.();e.stopPropagation?.();askClose();}
  });
  add(form,[
    dBar,
    add(el(d,'div','dock-unsaved-bar'),[el(d,'strong','',tr(c,isEd?'dock.ai.editProfile':'dock.ai.addProfileModal')),uBadge]),
    fld(d,tr(c,'dock.ai.protocol'),pSel),fld(d,tr(c,'dock.ai.profileName'),nIp),fld(d,tr(c,'dock.ai.baseUrl'),uIp),
    fld(d,tr(c,'dock.ai.apiKey'),kRow,isEd?tr(c,'dock.ai.leaveBlankKeep'):''),
    fld(d,tr(c,'dock.ai.defaultModel'),add(el(d,'div','dock-model-row'),[add(el(d,'div','dock-inline-group'),[mIp,fBtn]),mBox])),
    fld(d,tr(c,'dock.ai.timeoutMs'),tIp),
    add(el(d,'label','dock-check-row'),[prxCb,el(d,'span','',tr(c,'dock.ai.useProxy'))]),
    errH,opts.hideFooter?null:add(el(d,'div','dock-modal-actions'),[canB,savB]),
  ]);
  return{el:form,isDirty,save:doSave,requestClose:askClose,dispose};
}

function openProfileModal(c,ex,onSaved,extra){
  const d=gDoc(extra?.container,c);if(!d)return null;let h=null;
  const ed=buildDraftEditor(d,c,ex,{hideFooter:true,inModal:true,onSaved,onClose:()=>{try{h?.close?.();}catch{}}});
  if(Fn(c?.openModal)){
    h=c.openModal({title:tr(c,ex?.id?'dock.ai.editProfile':'dock.ai.addProfileModal'),content:ed.el,body:ed.el,actions:[{label:tr(c,'dock.common.cancel'),onClick:(cl)=>{if(ed.isDirty())ed.requestClose();else{ed.dispose();cl?.();}}},{label:tr(c,'aiValidateSave'),primary:true,onClick:async(cl)=>{const ok=await ed.save();if(ok)cl?.();return ok;}}],onClose:()=>ed.dispose()});
    return h;
  }
  (extra?.container||d.body)?.appendChild?.(ed.el);return{close:()=>{ed.dispose();ed.el.remove?.();}};
}

function renderProfilesGroup(ct,c,llmSt,opts){
  if(!ct)return;const d=gDoc(ct,c);if(!d)return;
  if(Fn(ct.__agAiEditorDispose)){try{ct.__agAiEditorDispose();}catch{}ct.__agAiEditorDispose=null;}
  ct.__agAiEditor=null;
  const o=opts&&typeof opts==='object'?opts:{},st=llmSt&&typeof llmSt==='object'?llmSt:{profiles:[],bindings:{}};
  const ps=Array.isArray(st.profiles)?st.profiles:[],bs=st.bindings||{},stale=Fn(o.isStale)?o.isStale:()=>false;
  const onSv=(r)=>Fn(o.onStateChange)?o.onStateChange(r?.state||r,{action:'save',res:r}):(r?.state&&renderProfilesGroup(ct,c,r.state,o));

  clr(ct);
  const edH=el(d,'div','dock-profile-editor-host','',{'data-testid':'prism-ai-editor-host'});
  const mountEd=(p,ov)=>{if(Fn(ct.__agAiEditorDispose))try{ct.__agAiEditorDispose();}catch{}ct.__agAiEditor=null;ct.__agAiEditorDispose=null;clr(edH);const ed=buildDraftEditor(d,c,p,{onSaved:ov||onSv,onClose:()=>{clr(edH);ct.__agAiEditor=null;ct.__agAiEditorDispose=null;}});ct.__agAiEditor=ed;ct.__agAiEditorDispose=ed.dispose;edH.appendChild(ed.el);try{ed.el.scrollIntoView?.({behavior:'smooth',block:'nearest'});}catch{}return ed;};
  const openEd=(p,ov)=>{
    const cur=ct.__agAiEditor;
    if(cur&&Fn(cur.isDirty)&&cur.isDirty()){
      const go=()=>mountEd(p,ov);
      if(Fn(c?.openModal)){c.openModal({title:tr(c,'dirtyLeaveTitle'),body:tr(c,'dirtyLeaveDesc'),actions:[{label:tr(c,'dirtyLeaveStay'),onClick:(cl)=>cl?.()},{label:tr(c,'dirtyLeaveDiscard'),danger:true,onClick:(cl)=>{cl?.();go();}},{label:tr(c,'aiSaveAndLeave'),primary:true,onClick:async(cl)=>{const ok=await cur.save();if(ok){cl?.();go();}return ok;}}]});return cur;}
      if(Fn(c?.checkDirtyLeave)){c.checkDirtyLeave(go);return cur;}
    }
    return mountEd(p,ov);
  };
  ct.__agOpenInlineEditor=openEd;

  const addB=el(d,'button','dock-btn dock-btn-primary',tr(c,'dock.ai.addProfile'),{type:'button','data-dock-action':'llm-add-profile'});
  addB.addEventListener('click',()=>openEd(null));
  ct.appendChild(add(el(d,'div','dock-card-head'),[el(d,'h3','dock-card-title',tr(c,'dock.ai.profilesTitle')),addB]));
  const body=el(d,'div','dock-card-body');body.appendChild(edH);
  const ls=el(d,'div','profile-list');
  if(!ps.length){ls.appendChild(el(d,'p','dock-muted',tr(c,'dock.ai.noProfiles')));body.appendChild(ls);ct.appendChild(body);return;}

  for(const p of ps){
    const dis=p.enabled===false,card=el(d,'div','dock-profile-item'+(dis?' is-disabled':''),'',{'data-profile-id':p.id,'data-profile-enabled':dis?'0':'1'});
    const edB=el(d,'button','dock-btn dock-btn-sm',tr(c,'dock.common.edit'),{type:'button','data-dock-action':'llm-edit-profile','data-profile-id':p.id});
    const tgB=el(d,'button','dock-btn dock-btn-sm',tr(c,dis?'aiEnableProfile':'aiDisableProfile'),{type:'button','data-dock-action':'llm-toggle-profile','data-profile-id':p.id});
    const dlB=el(d,'button','dock-btn dock-btn-sm dock-btn-danger',tr(c,'dock.common.delete'),{type:'button','data-dock-action':'llm-delete-profile','data-profile-id':p.id});
    edB.addEventListener('click',()=>openEd(p));
    const runMut=(btn,act,pay,op)=>async()=>{
      if(btn.disabled)return;btn.disabled=true;
      try{const r=await callD(c,act,pay);if(stale())return;if(!r||r.ok===false){btn.disabled=false;sErr(c,r||{code:'config_write_failed'});return;}if(Fn(o.onProfileMutated))o.onProfileMutated(op,p,r);else o.onStateChange?.(r.state||r,{action:op,res:r});}
      catch(e){if(!stale()){btn.disabled=false;sErr(c,e||{code:'bridge_offline'});}}
    };
    tgB.addEventListener('click',runMut(tgB,'llm-set-profile-enabled',{id:p.id,enabled:dis},dis?'enable':'disable'));
    dlB.addEventListener('click',runMut(dlB,'llm-delete-profile',{id:p.id},'delete'));
    const uRow=el(d,'div','dock-profile-badges');
    for(const fk of boundOf(p,bs))uRow.appendChild(el(d,'span','dock-badge dock-badge-active',tr(c,FLBL[fk]||fk)));
    add(card,[
      add(el(d,'div','dock-profile-head'),[add(el(d,'div','dock-profile-title'),[el(d,'strong','',p.name||p.id),el(d,'span','dock-badge',PLBL[p.protocol]||p.protocol||'openai-compat'),dis?el(d,'span','dock-badge is-muted',tr(c,'aiDisabledBadge')):null]),add(el(d,'div','dock-profile-actions'),[edB,tgB,dlB])]),
      add(el(d,'div','dock-profile-meta'),[el(d,'span','dock-mono',p.baseUrl||'-'),p.defaultModel?el(d,'span','dock-badge-subtle',p.defaultModel):null,el(d,'span','dock-badge-key',p.hasApiKey?mkK(p.apiKey||'****'):tr(c,'dock.ai.noKey'))]),
      uRow.children?.length?uRow:null,
    ]);
    ls.appendChild(card);
  }
  body.appendChild(ls);ct.appendChild(body);
}

return Object.freeze({renderProfilesGroup,openProfileModal,stripZeroWidth:sz,normalizeBaseUrl:nu,maskApiKey:mkK});
});
