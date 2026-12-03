// Obsidian Prism Dock — AI Tab (Host Thinking Bridge / Isolated Profiles / Active-Item Invalidation & Undo / Clear All Keys)
(function(root,factory){
'use strict';
const api=factory(),g=root||(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{});
g.__agPrismDockModules=g.__agPrismDockModules||{};
g.__agPrismDockModules.ai=api;
if(typeof window!=='undefined'&&window&&window!==g)window.__agPrismDockModules=g.__agPrismDockModules;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this,function(){
'use strict';
const Fn=(x)=>typeof x==='function',S=String;
const gDoc=(c,x)=>x?.doc||c?.ownerDocument||(typeof document!=='undefined'?document:null);
const tr=(x,k,v)=>{if(Fn(x?.t))try{const r=x.t(k,v);if(typeof r==='string'&&r&&r!==k)return r;}catch{}return k;};
const h=(d,t,cl,tx,at)=>{const n=d.createElement(t);if(cl)n.className=cl;if(tx!=null&&tx!=='')n.textContent=S(tx);if(at)for(const[k,v]of Object.entries(at))if(v!=null&&v!==false)n.setAttribute(k,v===true?'':S(v));return n;};
const clr=(n)=>{if(!n)return;if(Fn(n.replaceChildren))n.replaceChildren();else while(n.firstChild)n.removeChild(n.firstChild);};
const add=(p,ls)=>{for(const x of ls)if(x)p.appendChild(x);return p;};
const gCfg=(x)=>{if(!x)return{};if(Fn(x.getConfig))try{const c=x.getConfig();if(c&&typeof c==='object')return c;}catch{}return x.state?.cfg||x.state?.config||x.cfg||x.config||{};};
const setCfg=(x,k,v,o)=>{try{gCfg(x)[k]=v;}catch{}const f=x?.setSetting||x?.updateSetting||x?.saveSetting;if(Fn(f))return Promise.resolve(f.call(x,k,v));if(Fn(x?.patchConfig))return Promise.resolve(x.patchConfig({[k]:v},o||{rerender:false}));try{const g=typeof window!=='undefined'?window:globalThis;if(Fn(g?.__agPrismSetting))g.__agPrismSetting(JSON.stringify({key:k,value:v}));}catch{}return Promise.resolve({ok:true});};
const callD=(x,a,p)=>Fn(x?.callDock)?Promise.resolve().then(()=>x.callDock(a,p||{})):Promise.resolve({ok:false,code:'bridge_offline'});
const sErr=(x,e,o)=>Fn(x?.showHumanError)?x.showHumanError(e,o):(Fn((x?.bridges||globalThis.__agPrismDockBridges)?.showHumanError)?(x?.bridges||globalThis.__agPrismDockBridges).showHumanError(e,{ctx:x,...o}):x?.toast?.(tr(x,'er.gen.w'),'error'));
const pMod=()=>{const g=typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:{};if(g?.__agPrismDockAiProfiles)return g.__agPrismDockAiProfiles;if(typeof window!=='undefined'&&window?.__agPrismDockAiProfiles)return window.__agPrismDockAiProfiles;try{if(typeof require==='function')return require('./dock-tab-ai-profiles.js');}catch{}return null;};
const mkSw=(d,ck,lb,fn,at)=>{const b=h(d,'button','dock-switch'+(ck?' is-on':''),'',{type:'button',role:'switch','aria-checked':ck?'true':'false','aria-label':lb||'',...at});b.appendChild(h(d,'span','dock-switch-thumb'));b.addEventListener('click',()=>{if(Fn(fn))fn(b.getAttribute('aria-checked')!=='true',b);});return b;};
const setSw=(b,ck)=>{b.setAttribute('aria-checked',ck?'true':'false');b.classList?.toggle?.('is-on',ck);};
const mkSeg=(d,os,val,fn,ak)=>{
  const w=h(d,'div','dock-segment','',{role:'radiogroup','data-dock-setting':ak||'','data-seg-count':S(os.length)});
  for(const o of os){
    const a=o.value===val,b=h(d,'button','dock-seg-btn'+(a?' is-active':''),o.label,{type:'button',role:'radio','aria-checked':a?'true':'false','data-value':o.value});
    b.addEventListener('click',()=>{if(o.value===val)return;val=o.value;for(let i=0;i<w.children.length;i++){const s=w.children[i].getAttribute('data-value')===val;w.children[i].setAttribute('aria-checked',s?'true':'false');w.children[i].classList?.toggle?.('is-active',s);}fn?.(val);});
    w.appendChild(b);
  }
  return w;
};

function render(ct,x){
  if(!ct)return;const d=gDoc(ct,x);if(!d)return;
  const seq=(Number(ct.__agDockAiSeq)||0)+1;ct.__agDockAiSeq=seq;
  const stale=()=>ct.__agDockAiSeq!==seq,t=(k,v)=>tr(x,k,v),E=(tg,cl,tx,at)=>h(d,tg,cl,tx,at);
  clr(ct);
  const root=E('div','dock-tab-panel dock-tab-ai','',{'data-dock-tab':'ai'});ct.appendChild(root);

  const bCard=E('section','dock-card','',{'data-dock-group':'host-thinking-bridge','data-dock-section':'host-thinking-bridge'});
  const bBody=add(E('div','dock-card-body'),[E('p','dock-muted',t('dock.ai.probing'))]);
  add(bCard,[E('h3','dock-card-title',t('dock.ai.hostBridgeTitle')),bBody]);

  const pCard=E('section','dock-card','',{'data-dock-group':'llm-profiles','data-dock-section':'ai-profiles-section',id:'ai-profiles-section'});
  const fCard=E('section','dock-card','',{'data-dock-group':'ai-features','data-dock-section':'ai-bindings-section',id:'ai-bindings-section'});
  const fBody=E('div','dock-card-body');
  add(fCard,[E('h3','dock-card-title',t('dock.ai.featuresTitle')),fBody]);

  const clrKeysB=E('button','dock-btn dock-btn-sm dock-btn-danger',t('aiClearKeysBtn'),{type:'button','data-dock-action':'clear-all-api-keys'});
  const disB=E('button','dock-btn dock-btn-quiet',t('dock.ai.disableTab'),{type:'button','data-dock-action':'disable-ai-module'});
  const foot=add(E('div','dock-footer-quiet','',{'data-dock-group':'ai-footer','data-dock-section':'ai-footer'}),[E('span','dock-muted',t('dock.ai.footerHint')),add(E('div','dock-footer-actions'),[clrKeysB,disB])]);
  add(root,[bCard,pCard,fCard,foot]);

  const st={profiles:[],bindings:{thought:{mode:'off',profileId:'',modelOverride:''},suggester:{enabled:false,profileId:'',modelOverride:''},promptEnhancer:{enabled:false,profileId:'',modelOverride:''}}};
  let deg={thought:0,suggester:0};
  const applySt=(s)=>{
    if(!s||typeof s!=='object')return;
    if(Array.isArray(s.profiles))st.profiles=s.profiles;
    if(s.bindings&&typeof s.bindings==='object')st.bindings={thought:{mode:'off',profileId:'',modelOverride:'',...s.bindings.thought},suggester:{enabled:false,profileId:'',modelOverride:'',...s.bindings.suggester},promptEnhancer:{enabled:false,profileId:'',modelOverride:'',...s.bindings.promptEnhancer}};
    clrKeysB.hidden=!st.profiles.some((p)=>p.hasApiKey||p.apiKey);
  };
  const avail=()=>st.profiles.filter((p)=>p&&p.enabled!==false);

  const rBFb=()=>{
    clr(bBody);
    const ob=E('button','dock-btn',t('dock.ai.openNativeSettings'),{type:'button','data-dock-action':'host-bridge-open-settings'});
    ob.addEventListener('click',()=>{ob.disabled=true;callD(x,'host-bridge-open-settings',{}).then((r)=>{ob.disabled=false;if(!r||!r.ok)sErr(x,r||{code:'host_bridge_unavailable'});}).catch((e)=>{ob.disabled=false;sErr(x,e||{code:'host_bridge_unavailable'});});});
    bBody.appendChild(add(E('div','dock-row dock-bridge-fallback'),[add(E('div','dock-row-info'),[E('div','dock-row-title',t('dock.ai.showThinking')),E('div','dock-muted',t('dock.ai.bridgeFallbackHint'))]),ob]));
  };
  const rBProbe=(r)=>{
    if(stale())return;
    const s=(r?.probe?.entries||[]).find((e)=>e?.id==='showThinking');
    if(!r||r.ok===false||r.fallbackToNative||!s||!s.found||s.status!=='READY'||s.fallbackToNative)return rBFb();
    clr(bBody);
    const sw=mkSw(d,Boolean(s.checked),t('dock.ai.showThinking'),(nv,b)=>{
      b.disabled=true;
      callD(x,'host-bridge-toggle-thinking',{nextVal:nv}).then((tr0)=>{if(stale())return;b.disabled=false;if(tr0?.ok&&!tr0.fallbackToNative)setSw(b,Boolean(tr0.checked));else{x?.toast?.(t('dock.ai.bridgeFallbackToast'),'warn');rBFb();}}).catch(()=>{if(!stale()){b.disabled=false;rBFb();}});
    },{'data-dock-action':'host-bridge-toggle-thinking'});
    bBody.appendChild(add(E('div','dock-row dock-bridge-ready'),[add(E('div','dock-row-info'),[E('div','dock-row-title',t('dock.ai.showThinking'))]),sw]));
  };

  const openBind=(fk)=>{
    const onS=(r)=>{
      if(r?.state)applySt(r.state);const sid=r?.profile?.id;
      if(fk&&sid){
        const bp={},prevTh=st.bindings.thought.mode==='llm'?'ai':(st.bindings.thought.mode||'off');
        if(fk==='thought'){bp.thought={mode:'llm',profileId:sid};setCfg(x,'thoughtTranslate','ai');}
        else bp[fk]={enabled:true,profileId:sid};
        deg[fk]=0;
        const onFail=(e)=>{if(fk==='thought')setCfg(x,'thoughtTranslate',prevTh);rAll(true);sErr(x,e||{code:'config_write_failed'});return{toastHandled:true};};
        return callD(x,'llm-save-bindings',{bindings:bp}).then((br)=>{if(!br||br.ok===false)return onFail(br);if(br.state)applySt(br.state);rAll(true);x?.toast?.(t('dock.ai.profileSavedBound'),'ok');return{toastHandled:true};}).catch((e)=>onFail(e||{code:'bridge_offline'}));
      }
      rAll(true);return null;
    };
    if(Fn(pCard.__agOpenInlineEditor))return pCard.__agOpenInlineEditor(null,onS);
    pMod()?.openProfileModal?.(x,null,onS,{container:ct});
  };
  const focusPick=(fk)=>{
    if(!avail().length)return openBind(fk);
    try{pCard.scrollIntoView?.({behavior:'smooth',block:'nearest'});}catch{}
    pCard.classList?.add?.('prism-shuttle-pulse');setTimeout(()=>pCard.classList?.remove?.('prism-shuttle-pulse'),1800);
  };
  const onMut=(op,p,r)=>{
    applySt(r?.state||r);const fb=r?.fallbackSummary||{},rb=fb.rebound||{},dg=fb.degraded||{};
    const rIds=Object.values(rb).filter(Boolean),dKs=Object.keys(dg);
    if(dg.thought==='machine'){setCfg(x,'thoughtTranslate','machine');deg.thought=1;}
    if(dg.suggester)deg.suggester=1;
    rAll(true);
    if(op==='enable')return void x?.toast?.(t('statusSaved'),'ok');
    const nm=p?.name||p?.id||'';
    const msg=rIds.length?t(op==='disable'?'aiDisabledRebound':'aiDeletedRebound',{name:nm,next:st.profiles.find((z)=>z.id===rIds[0])?.name||rIds[0]}):dKs.length?t(op==='disable'?'aiDisabledDegraded':'aiDeletedDegraded',{name:nm}):t('aiDeletedPlain',{name:nm});
    const acts=r?.undoToken?[{label:t('toastUndo'),primary:true,onClick:async()=>{
      const u=await callD(x,'llm-undo-delete',{undoToken:r.undoToken});if(stale())return;
      if(u&&u.ok!==false){deg={thought:0,suggester:0};applySt(u.state||u);if(st.bindings.thought.mode==='llm')setCfg(x,'thoughtTranslate','ai');rAll(true);x?.toast?.(t('aiRestoredProfile'),'ok');}
      else if(u?.code==='undo_expired')x?.toast?.(t('aiUndoExpired'),'warn');
      else sErr(x,u||{code:'unknown_error'});
    }}]:[];
    x?.toast?.(msg,{durationMs:6000,tone:dKs.length?'warn':'info',actions:acts});
  };

  const svBind=(bp)=>callD(x,'llm-save-bindings',{bindings:bp}).then((r)=>{if(stale())return r;if(r?.ok&&r.state){for(const k of Object.keys(bp||{}))deg[k]=0;applySt(r.state);rFeat();}else if(r&&!r.ok)sErr(x,r);return r;}).catch((e)=>{if(!stale())sErr(x,e||{code:'bridge_offline'});});

  const bBind=(fk,bd,onC)=>{
    const w=E('div','dock-binding-box','',{'data-dock-binding-box':fk}),av=avail();
    if(bd?.status==='PAUSED_NEEDS_PROFILE'||(deg[fk]&&!bd?.profileId)){
      const cta=E('button','dock-btn dock-btn-primary dock-btn-sm',t('aiChooseProfileCta'),{type:'button','data-dock-action':'choose-profile-cta','data-feature':fk});
      cta.addEventListener('click',()=>focusPick(fk));
      w.appendChild(add(E('div','dock-empty-inline dock-paused-banner','',{'data-paused-feature':fk}),[E('span','micro-badge is-warn',t('aiPausedNeedProfile')),cta]));
    }
    if(!av.length){
      if(!w.firstChild){const cb=E('button','dock-btn dock-btn-primary dock-btn-sm',t('dock.ai.createFirstProfile'),{type:'button','data-dock-action':'llm-create-first-profile','data-feature':fk});cb.addEventListener('click',()=>openBind(fk));w.appendChild(add(E('div','dock-empty-inline'),[E('span','dock-muted',t('dock.ai.zeroProfileHint')),cb]));}
      return w;
    }
    const sel=E('select','prism-select dock-input','',{'data-binding-feature':fk});
    sel.appendChild(E('option','',t('dock.ai.selectProfile'),{value:''}));
    for(const p of av){const o=E('option','',p.name+(p.defaultModel?` (${p.defaultModel})`:''),{value:p.id});if(bd.profileId===p.id)o.selected=true;sel.appendChild(o);}
    sel.addEventListener('change',()=>onC({profileId:sel.value}));
    const ov=E('input','dock-input','',{type:'text','data-model-override':fk,placeholder:t('dock.ai.modelOverridePh')});ov.value=bd.modelOverride||'';
    ov.addEventListener('change',()=>onC({modelOverride:S(ov.value||'').trim()}));
    return add(w,[add(E('div','dock-row'),[E('span','dock-row-label',t('dock.ai.boundProfile')),sel]),add(E('details','dock-fold'),[E('summary','dock-fold-summary',t('dock.ai.modelOverrideFold')),add(E('div','dock-fold-body'),[ov])])]);
  };
  const togBlk=(fk,tk,act)=>{
    const bd=st.bindings[fk]||{enabled:false,profileId:'',modelOverride:''},blk=E('div','dock-subblock','',{'data-dock-feature':fk});
    const sw=mkSw(d,Boolean(bd.enabled)&&bd.status!=='PAUSED_NEEDS_PROFILE',t(tk),(on,b)=>{const av=avail();if(on&&!av.length){setSw(b,false);return openBind(fk);}const pid=bd.profileId||av[0]?.id||'';svBind({[fk]:{enabled:on&&Boolean(pid),profileId:pid}});},{'data-dock-action':act});
    return add(blk,[add(E('div','dock-row'),[E('span','dock-row-title',t(tk)),sw]),bBind(fk,bd,(dd)=>{const pid=dd.profileId!==undefined?dd.profileId:bd.profileId,ov=dd.modelOverride!==undefined?dd.modelOverride:bd.modelOverride;svBind({[fk]:{enabled:pid?Boolean(bd.enabled||bd.status==='PAUSED_NEEDS_PROFILE'):false,profileId:pid,modelOverride:ov}});})]);
  };

  const rFeat=()=>{
    clr(fBody);const cfg=gCfg(x),av=avail(),bTh=st.bindings.thought||{},bAi=bTh.mode==='llm'&&Boolean(bTh.profileId);
    const m=(bAi&&(!cfg.thoughtTranslate||cfg.thoughtTranslate==='off'))?'ai':(cfg.thoughtTranslate||(bTh.mode==='llm'?'ai':bTh.mode)||'off');
    const ttB=E('div','dock-subblock','',{'data-dock-feature':'thought'});
    const ttS=mkSeg(d,[{value:'off',label:t('dock.common.off')},{value:'machine',label:t('dock.ai.machine')},{value:'ai',label:t('dock.ai.aiMode')}],m,(nx)=>{deg.thought=0;setCfg(x,'thoughtTranslate',nx);const pid=st.bindings.thought.profileId||av[0]?.id||'';if(nx==='ai'&&pid){st.bindings.thought={...st.bindings.thought,mode:'llm',profileId:pid};svBind({thought:{mode:'llm',profileId:pid}});}else if(nx!=='ai'){st.bindings.thought={...st.bindings.thought,mode:nx};svBind({thought:{mode:nx}});}else rFeat();},'thoughtTranslate');
    ttB.appendChild(add(E('div','dock-row is-stacked','',{'data-prism-control':'thoughtTranslate'}),[E('span','dock-row-title',t('dock.ai.thoughtTranslator')),ttS]));
    if(deg.thought&&m==='machine')ttB.appendChild(E('div','micro-badge is-ok',t('aiThoughtFallbackNote'),{'data-testid':'prism-ai-thought-fallback'}));
    if(m==='ai'){
      add(ttB,[
        add(E('div','dock-row is-stacked','',{'data-prism-control':'thoughtTrigger'}),[E('span','dock-row-label',t('dock.ai.thoughtTrigger')),mkSeg(d,[{value:'preload',label:t('dock.ai.preload')},{value:'expand',label:t('dock.ai.expand')}],cfg.thoughtTrigger||'preload',(v)=>setCfg(x,'thoughtTrigger',v),'thoughtTrigger')]),
        add(E('div','dock-row is-stacked','',{'data-prism-control':'thoughtView'}),[E('span','dock-row-label',t('dock.ai.thoughtView')),mkSeg(d,[{value:'immersive',label:t('dock.ai.immersive')},{value:'bilingual',label:t('dock.ai.bilingual')}],cfg.thoughtView||'immersive',(v)=>setCfg(x,'thoughtView',v),'thoughtView')]),
        bBind('thought',st.bindings.thought,(dd)=>{const pid=dd.profileId!==undefined?dd.profileId:st.bindings.thought.profileId,ov=dd.modelOverride!==undefined?dd.modelOverride:st.bindings.thought.modelOverride;svBind({thought:{mode:pid?'llm':'off',profileId:pid,modelOverride:ov}});}),
      ]);
    }
    add(fBody,[ttB,togBlk('suggester','dock.ai.promptSuggester','toggle-suggester')]);
  };
  const rProf=(force)=>{
    if(!force&&pCard.querySelector?.('[data-testid="prism-ai-profile-editor"]'))return;
    const m=pMod();
    if(Fn(m?.renderProfilesGroup))m.renderProfilesGroup(pCard,x,st,{isStale:stale,modalContainer:ct,onStateChange:(n)=>{if(n)applySt(n);rAll(true);},onProfileMutated:onMut});
    else{clr(pCard);add(pCard,[E('h3','dock-card-title',t('dock.ai.profilesTitle')),E('p','dock-muted',t('dock.ai.profilesUnavailable'))]);}
  };
  const rAll=(force)=>{if(!stale()){rProf(force);rFeat();}};

  disB.addEventListener('click',()=>{const fn=x?.disableModuleWithUndo||x?.bridges?.disableModuleWithUndo||globalThis.__agPrismDockBridges?.disableModuleWithUndo;if(Fn(fn))void fn({ctx:x,moduleId:'ai',moduleLabel:t('tabAi'),fallbackTab:'appearance'});});
  clrKeysB.addEventListener('click',()=>{
    const cnt=st.profiles.filter((p)=>p.hasApiKey||p.apiKey).length||st.profiles.length;
    const go=async()=>{try{const r=await callD(x,'module-disable',{moduleId:'ai',clearApiKeys:true});if(!r||r.ok===false){sErr(x,r||{code:'config_write_failed'});return false;}st.profiles=st.profiles.map((p)=>({...p,apiKey:'',hasApiKey:false}));clrKeysB.hidden=true;x?.toast?.(t('aiKeysCleared'),'ok');x?.refresh?.(r.config?{config:r.config}:{});return true;}catch(e){sErr(x,e||{code:'bridge_offline'});return false;}};
    if(Fn(x?.openModal))x.openModal({title:t('aiClearKeysTitle'),body:t('aiClearKeysDesc'),confirmText:t('aiClearKeysConfirm',{count:cnt}),cancelText:t('dock.common.cancel'),danger:true,onConfirm:go});else void go();
  });

  rAll();
  callD(x,'host-bridge-probe',{}).then(rBProbe).catch(()=>{if(!stale())rBFb();});
  callD(x,'llm-state',{}).then((s)=>{if(!stale()&&s&&s.ok!==false){applySt(s);rAll();}}).catch(()=>{});
}

function getSearchItems(x){
  return[
    ['ai-host-thinking','host-thinking-bridge','dock.ai.hostBridgeTitle','thinking show antigravity settings sync'],
    ['ai-llm-profiles','ai-profiles-section','dock.ai.profilesTitle','ai api key account openai gemini anthropic model fetch'],
    ['ai-thought-translate','ai-bindings-section','dock.ai.thoughtTranslator','thought translate local ai preload expand bilingual immersive','thoughtTranslate'],
    ['ai-thought-trigger','ai-bindings-section','dock.ai.thoughtTrigger','thought trigger preload expand','thoughtTrigger'],
    ['ai-thought-view','ai-bindings-section','dock.ai.thoughtView','thought layout bilingual immersive','thoughtView'],
    ['ai-prompt-suggester','ai-bindings-section','dock.ai.promptSuggester','prompt suggester autocomplete account custom model'],
    ['ai-disable-module','ai-footer','dock.ai.disableTab','disable hide ai clear cache api keys'],
  ].map(([id,section,tk,keywords,key])=>({id,tab:'ai',section,fieldId:key||section,...(key?{key}:null),label:tr(x,tk),keywords}));
}
return Object.freeze({id:'ai',render,getSearchItems});
});
