// Obsidian Prism Dock -- AI Tab
(function(G){'use strict';if(!G)return;
const Fn=(x)=>typeof x==='function',S=String;let lPs=[];
const gB=(x)=>x?.bridges||G.__agPrismDockBridges||null,gK=(x)=>x?.uiKit||G.__agPrismDockUiKit||null;
const tx=(x,k,v)=>gB(x)?.tx?.(x,k,v)??/* CH20_ELIDE_START */k/* CH20_ELIDE_END */,add=(p,ls)=>{for(const c of ls)if(c)p.appendChild(c);return p;};
const gCfg=(x)=>gB(x)?.gCfg?gB(x).gCfg(x):/* CH20_ELIDE_START */(x?.state?.cfg||x?.state?.config||x?.cfg||x?.config||{})/* CH20_ELIDE_END */;
const setCfg=(x,k,v,o)=>gB(x)?.setCfg?gB(x).setCfg(x,k,v,o):/* CH20_ELIDE_START */Promise.resolve(x?.patchConfig?x.patchConfig({[k]:v},o||{rerender:false}):{ok:true})/* CH20_ELIDE_END */;
const callD=(x,a,p)=>gB(x).callD(x,a,p),sErr=(x,e,o)=>Fn(x?.showHumanError)?x.showHumanError(e,o):gB(x)?.showHumanError?.(e,{ctx:x,...o});
const pMod=()=>G.__agPrismDockAiProfiles||/* CH20_ELIDE_START */(()=>{try{return typeof require==='function'?require('./dock-tab-ai-profiles.js'):null;}catch{return null;}})()/* CH20_ELIDE_END */;
const setSw=(b,ck)=>{b.setAttribute('aria-checked',ck?'true':'false');b.classList?.toggle?.('is-on',ck);};
const isMig=(...os)=>os.some((o)=>o?.status==='migrated_to_appearance'||o?.targetTab==='Appearance');
const defB=()=>({thought:{mode:'off',profileId:'',modelOverride:''},suggester:{enabled:false,profileId:'',modelOverride:''},promptEnhancer:{enabled:false,profileId:'',modelOverride:''}});
const nxOv=(bd0,dd,pid)=>dd.modelOverride!==void 0?dd.modelOverride:(dd.profileId!==void 0&&pid!==(bd0?.profileId||'')?'':(bd0?.modelOverride||''));

function render(ct,x){
  const K=gK(x),d=x?.doc||ct?.ownerDocument||(typeof document!=='undefined'?document:null);if(!ct||!d||!K)return;
  const seq=(Number(ct.__agDockAiSeq)||0)+1;ct.__agDockAiSeq=seq;
  const stale=()=>ct.__agDockAiSeq!==seq,B=gB(x),t=(k,v)=>B?.tx?.(x,k,v)??k,ux=x?.doc?x:{...x,doc:d};
  const E=K.el?K.el(d):/* CH20_ELIDE_START */((tg,cl,s,at,ks)=>{const aS=Array.isArray(s),aA=Array.isArray(at);return K.mk(d,tg,{...(cl?{class:cl}:0),...(!aS&&s!=null&&s!==''?{text:s}:0),...(aS||aA?0:at)},aS?s:(aA?at:ks));})/* CH20_ELIDE_END */,cln=(n)=>K.clr(n);
  const seg=(k,tk,lc,os,v,fn)=>K.seg?K.seg(ux,t,k,tk,lc,os,v,fn):/* CH20_ELIDE_START */K.segmentRow(ux,{key:k,reset:false,title:t(tk),value:v,options:os.split(' ').map((p)=>{const[a,b]=p.split(':');return[a,t(b)];}),rowClass:'dock-row',labelWrapClass:'dock-row-info',labelClass:lc,segClass:'dock-segment',btnClass:'dock-seg-btn',role:'radiogroup',itemRole:'radio',settingAttr:k,skipSame:1,onChange:fn})/* CH20_ELIDE_END */;
  const swR=(rc,tk,ck,act,fn)=>K.sw?K.sw(ux,t,rc,tk,ck,act,fn):/* CH20_ELIDE_START */(()=>{const r=K.toggleRow(ux,{reset:false,title:t(tk),checked:ck,rowClass:rc,labelWrapClass:'dock-row-info',labelClass:'dock-row-title',switchClass:'dock-switch',onChange:fn});r.querySelector?.('[role="switch"]')?.setAttribute?.('data-dock-action',act);return r;})()/* CH20_ELIDE_END */;
  cln(ct);
  const bBody=E('div','dock-card-body',[E('p','dock-muted',t('dock.ai.probing'))]);
  const bCard=E('section','dock-card','',{'data-dock-group':'host-thinking-bridge','data-dock-section':'host-thinking-bridge'},[E('h3','dock-card-title',t('dock.ai.hostBridgeTitle')),bBody]);
  const pCard=E('section','dock-card','',{'data-dock-group':'llm-profiles','data-dock-section':'ai-profiles-section',id:'ai-profiles-section'});
  const fBody=E('div','dock-card-body'),fCard=E('section','dock-card','',{'data-dock-group':'ai-features','data-dock-section':'ai-bindings-section',id:'ai-bindings-section'},[E('h3','dock-card-title',t('dock.ai.featuresTitle')),fBody]);
  const prxRow=E('div','dock-shortcut-row','',{'data-dock-section':'ai-proxy-shortcut','data-field-id':'open-network-proxy'},[E('span','dock-muted',t('dock.sys.proxyTitle')),E('button','dock-btn dock-btn-sm',t('aiOpenProxyBtn'),{type:'button','data-dock-action':'open-network-proxy','data-testid':'prism-ai-open-proxy',onClick:()=>{Fn(x?.shuttle?.open)?x.shuttle.open({tab:'system',subTab:'general',fieldId:'sys-proxy-section'}):x?.switchTab?.('system','general');}})]);
  const clrB=E('button','dock-btn dock-btn-sm dock-btn-danger',t('aiClearKeysBtn'),{type:'button','data-dock-action':'clear-all-api-keys','data-field-id':'clear-all-api-keys'});
  const disB=E('button','dock-btn dock-btn-quiet',t('dock.ai.disableTab'),{type:'button','data-dock-action':'disable-ai-module',onClick:()=>{const fn=x?.disableModuleWithUndo||B?.disableModuleWithUndo;if(Fn(fn))void fn({ctx:x,moduleId:'ai',moduleLabel:t('tabAi'),fallbackTab:'appearance'});}});
  ct.appendChild(E('div','dock-tab-panel dock-tab-ai','',{'data-dock-tab':'ai'},[bCard,pCard,fCard,prxRow,E('div','dock-footer-quiet','',{'data-dock-group':'ai-footer','data-dock-section':'ai-footer'},[E('span','dock-muted',t('dock.ai.footerHint')),E('div','dock-footer-actions',[clrB,disB])])]));

  const st={profiles:[],bindings:defB()};
  let deg={thought:0,suggester:0,promptEnhancer:0},llmErr=null,mutSeq=0,loadSeq=0;
  const applySt=(s)=>{if(!s||typeof s!=='object')return;if(Array.isArray(s.profiles)){st.profiles=s.profiles;lPs=s.profiles.slice();}if(s.bindings&&typeof s.bindings==='object'){const db=defB();for(const k of Object.keys(db))db[k]={...db[k],...s.bindings[k]};st.bindings=db;}clrB.hidden=!st.profiles.some((p)=>p.hasApiKey||p.apiKey);};
  const avail=()=>st.profiles.filter((p)=>p&&p.enabled!==false),hasEd=()=>pCard.querySelector?.('[data-testid="prism-ai-profile-editor"]');
  const rBF=(cls,tid,hk,bk,act,btid)=>{
    cln(bBody);const ob=E('button',btid?'dock-btn dock-btn-sm':'dock-btn',t(bk),{type:'button','data-dock-action':act,...(btid?{'data-testid':btid}:0),onClick:()=>{ob.disabled=true;const dn=(r)=>{ob.disabled=false;if(r&&r.navigated===false&&r.openedSettings===true)x?.toast?.(t('dock.ai.bridgeFallbackToast'),'info');else if(!r?.ok)sErr(x,r||{code:'host_bridge_unavailable'});};callD(x,act,{}).then(dn,dn);}});
    bBody.appendChild(E('div',cls,'',tid?{'data-testid':tid}:0,[E('div','dock-row-info',[E('div','dock-row-title',t('dock.ai.showThinking')),E('div','dock-muted',t(hk))]),ob]));
  };
  const rBMig=()=>rBF('dock-notice-soft dock-bridge-migrated','prism-ai-thinking-migrated','aiThinkingMigrated','aiOpenNativeAppear','host-bridge-open-appearance','prism-ai-open-native-appearance');
  const rBFb=()=>rBF('dock-row dock-bridge-fallback','','dock.ai.bridgeFallbackHint','dock.ai.openNativeSettings','host-bridge-open-settings','');
  const rBProbe=(r)=>{
    if(stale())return;const s=(r?.probe?.entries||[]).find((e)=>e?.id==='showThinking');
    if(isMig(r,s))return rBMig();
    if(!r||r.ok===false||r.fallbackToNative||!s||!s.found||s.status!=='READY'||s.fallbackToNative)return rBFb();
    cln(bBody);
    bBody.appendChild(swR('dock-row dock-bridge-ready','dock.ai.showThinking',Boolean(s.checked),'host-bridge-toggle-thinking',(nv,b)=>{b.disabled=true;callD(x,'host-bridge-toggle-thinking',{nextVal:nv}).then((r0)=>{if(stale())return;b.disabled=false;if(isMig(r0))return rBMig();if(r0?.ok&&!r0.fallbackToNative)setSw(b,Boolean(r0.checked));else{x?.toast?.(t('dock.ai.bridgeFallbackToast'),'warn');rBFb();}},()=>{if(!stale()){b.disabled=false;rBFb();}});}));
  };
  const openBind=(fk)=>{
    const onS=(r)=>{
      mutSeq++;if(r?.state)applySt(r.state);const sid=r?.profile?.id;
      if(!fk||!sid){rAll(true);return null;}
      const bp={},prevTh=st.bindings.thought.mode==='llm'?'ai':(st.bindings.thought.mode||'off'),prevPe=gCfg(x).promptEnhancer==='on'||gCfg(x).promptEnhancer===true?'on':'off';
      if(fk==='thought'){bp.thought={mode:'llm',profileId:sid};setCfg(x,'thoughtTranslate','ai');}else{bp[fk]={enabled:true,profileId:sid};if(fk==='promptEnhancer')setCfg(x,'promptEnhancer','on');}
      deg[fk]=0;const fail=(e)=>{if(fk==='thought')setCfg(x,'thoughtTranslate',prevTh);if(fk==='promptEnhancer')setCfg(x,'promptEnhancer',prevPe);rAll(true);sErr(x,e||{code:'config_write_failed'});return{toastHandled:true};};
      return callD(x,'llm-save-bindings',{bindings:bp}).then((br)=>{if(!br||br.ok===false)return fail(br);if(br.state)applySt(br.state);rAll(true);x?.toast?.(t('dock.ai.profileSavedBound'),'ok');return{toastHandled:true};},(e)=>fail(e||{code:'bridge_offline'}));
    };
    if(Fn(pCard.__agOpenInlineEditor))return pCard.__agOpenInlineEditor(null,onS);
    pMod()?.openProfileModal?.(x,null,onS,{container:ct});
  };
  const focusPick=(fk)=>{if(!avail().length)return openBind(fk);try{pCard.scrollIntoView?.({behavior:'smooth',block:'nearest'});}catch{}pCard.classList?.add?.('prism-shuttle-pulse');setTimeout(()=>pCard.classList?.remove?.('prism-shuttle-pulse'),1800);};
  const onMut=(op,p,r)=>{
    mutSeq++;applySt(r?.state||r);const fb=r?.fallbackSummary||{},rIds=Object.values(fb.rebound||{}).filter(Boolean),dg=fb.degraded||{},dKs=Object.keys(dg);
    if(dg.thought==='machine'){setCfg(x,'thoughtTranslate','machine');deg.thought=1;}if(dg.suggester)deg.suggester=1;if(dg.promptEnhancer)deg.promptEnhancer=1;
    rAll(true);if(op==='enable')return void x?.toast?.(t('statusSaved'),'ok');
    const nm=p?.name||p?.id||'',msg=rIds.length?t(op==='disable'?'aiDisabledRebound':'aiDeletedRebound',{name:nm,next:st.profiles.find((z)=>z.id===rIds[0])?.name||rIds[0]}):dKs.length?t(op==='disable'?'aiDisabledDegraded':'aiDeletedDegraded',{name:nm}):t('aiDeletedPlain',{name:nm});
    const acts=r?.undoToken?[{label:t('toastUndo'),primary:true,onClick:async()=>{mutSeq++;const u=await callD(x,'llm-undo-delete',{undoToken:r.undoToken});if(stale())return;if(u&&u.ok!==false){deg={thought:0,suggester:0,promptEnhancer:0};applySt(u.state||u);if(st.bindings.thought.mode==='llm')setCfg(x,'thoughtTranslate','ai');if(st.bindings.promptEnhancer?.enabled)setCfg(x,'promptEnhancer','on');rAll(true);x?.toast?.(t('aiRestoredProfile'),'ok');}else if(u?.code==='undo_expired')x?.toast?.(t('aiUndoExpired'),'warn');else sErr(x,u||{code:'unknown_error'});}}]:[];
    x?.toast?.(msg,{durationMs:6000,tone:dKs.length?'warn':'info',actions:acts});
  };
  const svBind=(bp)=>{mutSeq++;return callD(x,'llm-save-bindings',{bindings:bp}).then((r)=>{if(stale())return r;if(r?.ok&&r.state){for(const k of Object.keys(bp||{}))deg[k]=0;applySt(r.state);rFeat();}else if(r&&!r.ok)sErr(x,r);return r;},(e)=>{if(!stale())sErr(x,e||{code:'bridge_offline'});});};
  const opt=(v,l,s)=>K.mk(d,'option',{text:l,value:v,attrs:{value:v},...(s?{selected:true}:0)});
  const bBind=(fk,bd,onC)=>{
    const w=E('div','dock-binding-box','',{'data-dock-binding-box':fk}),av=avail();
    if(bd?.status==='PAUSED_NEEDS_PROFILE'||(deg[fk]&&!bd?.profileId))w.appendChild(E('div','dock-empty-inline dock-paused-banner','',{'data-paused-feature':fk},[E('span','micro-badge is-warn',t('aiPausedNeedProfile')),E('button','dock-btn dock-btn-primary dock-btn-sm',t('aiChooseProfileCta'),{type:'button','data-dock-action':'choose-profile-cta','data-feature':fk,onClick:()=>focusPick(fk)})]));
    if(!av.length){if(!w.firstChild)w.appendChild(E('div','dock-empty-inline',[E('span','dock-muted',t('dock.ai.zeroProfileHint')),E('button','dock-btn dock-btn-primary dock-btn-sm',t('dock.ai.createFirstProfile'),{type:'button','data-dock-action':'llm-create-first-profile','data-feature':fk,onClick:()=>openBind(fk)})]));return w;}
    const sel=E('select','prism-select dock-input','',{'data-binding-feature':fk,onChange:()=>onC({profileId:sel.value})},[opt('',t('dock.ai.selectProfile'),0),...av.map((p)=>opt(p.id,p.name+(p.defaultModel?` (${p.defaultModel})`:''),bd.profileId===p.id))]);
    sel.value=av.some((p)=>p.id===bd.profileId)?bd.profileId:'';
    const bp=av.find((p)=>p.id===bd.profileId),ovM=S(bd.modelOverride||'').trim(),efM=S(ovM||bp?.defaultModel||'').trim();
    const efR=bp&&efM?E('div','dock-row dock-effective-model','',{'data-testid':'prism-ai-effective-model-'+fk},[E('span','dock-muted',t('aiEffectiveModel')),E('span','dock-badge-subtle dock-mono',ovM?`${efM} (${t('dock.ai.modelOverrideFold')})`:efM)]):0;
    const ov=E('input','dock-input','',{type:'text','data-model-override':fk,placeholder:t('dock.ai.modelOverridePh'),value:bd.modelOverride||'',onChange:()=>onC({modelOverride:S(ov.value||'').trim()})});
    return add(w,[E('div','dock-row',[E('span','dock-row-label',t('dock.ai.boundProfile')),sel]),efR,E('details','dock-fold',[E('summary','dock-fold-summary',t('dock.ai.modelOverrideFold')),E('div','dock-fold-body',[ov])])]);
  };
  const togBlk=(fk,tk,act)=>{
    const bd=st.bindings[fk]||{enabled:false,profileId:'',modelOverride:''};
    return E('div','dock-subblock','',{'data-dock-feature':fk},[swR('dock-row',tk,Boolean(bd.enabled)&&bd.status!=='PAUSED_NEEDS_PROFILE',act,(on,b)=>{const av=avail();if(on&&!av.length){setSw(b,false);return openBind(fk);}const pid=bd.profileId||av[0]?.id||'';svBind({[fk]:{enabled:on&&!!pid,profileId:pid,...(pid!==(bd.profileId||'')?{modelOverride:''}:0)}});}),bBind(fk,bd,(dd)=>{const pid=dd.profileId!==void 0?dd.profileId:bd.profileId;svBind({[fk]:{enabled:pid?Boolean(bd.enabled||bd.status==='PAUSED_NEEDS_PROFILE'):false,profileId:pid,modelOverride:nxOv(bd,dd,pid)}});})]);
  };
  const rFeat=()=>{
    cln(fBody);const cfg=gCfg(x),av=avail(),bTh=st.bindings.thought||{},bAi=bTh.mode==='llm'&&!!bTh.profileId,m=(cfg.thoughtTranslate==='off'||cfg.thoughtTranslate==='machine'||cfg.thoughtTranslate==='ai')?cfg.thoughtTranslate:(bAi?'ai':(bTh.mode==='llm'?'ai':bTh.mode)||'off');
    const svT=(o)=>{st.bindings.thought={...st.bindings.thought,...o};svBind({thought:o});};
    const ttB=E('div','dock-subblock','',{'data-dock-feature':'thought'},[
      seg('thoughtTranslate','dock.ai.thoughtTranslator','dock-row-title','off:dock.common.off machine:dock.ai.machine ai:dock.ai.aiMode',m,(nx)=>{
        deg.thought=0;if(nx==='ai'&&!avail().length){openBind('thought');return rFeat();}
        setCfg(x,'thoughtTranslate',nx);const pid=st.bindings.thought.profileId||av[0]?.id||'';
        if(nx==='ai'&&pid)svT({mode:'llm',profileId:pid,...(pid!==(st.bindings.thought.profileId||'')?{modelOverride:''}:0)});else if(nx!=='ai')svT({mode:nx});else rFeat();
      }),
      deg.thought&&m==='machine'?E('div','micro-badge is-ok',t('aiThoughtFallbackNote'),{'data-testid':'prism-ai-thought-fallback'}):0,
      ...(m==='ai'?[
        seg('thoughtTrigger','dock.ai.thoughtTrigger','dock-row-label','preload:dock.ai.preload expand:dock.ai.expand',cfg.thoughtTrigger||'preload',(v)=>setCfg(x,'thoughtTrigger',v)),
        seg('thoughtView','dock.ai.thoughtView','dock-row-label','immersive:dock.ai.immersive bilingual:dock.ai.bilingual',cfg.thoughtView||'immersive',(v)=>{setCfg(x,'thoughtView',v);const w=x?.win||G,tb=w?.__agPrismThoughtBridge||G.__agPrismThoughtBridge,f=w?.__agPrismThoughtCall;if(Fn(tb?.call))void Promise.resolve(tb.call({action:'save-config',viewMode:v})).catch(()=>{});else if(Fn(f))try{void Promise.resolve(f(JSON.stringify({id:Date.now(),action:'save-config',input:{action:'save-config',viewMode:v}}))).catch(()=>{});}catch{}}),
        bBind('thought',bTh,(dd)=>{const pid=dd.profileId!==void 0?dd.profileId:bTh.profileId;svBind({thought:{mode:pid?'llm':'off',profileId:pid,modelOverride:nxOv(bTh,dd,pid)}});}),
      ]:[]),
    ]);
    const cfgPe=cfg.promptEnhancer,bdPe=st.bindings.promptEnhancer||{enabled:false,profileId:'',modelOverride:''};
    const peOn=(cfgPe==='on'||cfgPe===true||(cfgPe==null&&Boolean(bdPe.enabled)))&&bdPe.status!=='PAUSED_NEEDS_PROFILE';
    const peB=E('div','dock-subblock','',{'data-dock-feature':'promptEnhancer','data-field-id':'promptEnhancer'},[
      swR('dock-row','dock.ai.promptEnhancer',peOn,'toggle-prompt-enhancer',(on,b)=>{
        const av0=avail();if(on&&!av0.length){setSw(b,false);return openBind('promptEnhancer');}
        const pid=av0.some((p)=>p.id===bdPe.profileId)?bdPe.profileId:(av0[0]?.id||'');
        setCfg(x,'promptEnhancer',on?'on':'off');
        svBind({promptEnhancer:{enabled:on&&!!pid,profileId:pid,...(pid!==(bdPe.profileId||'')?{modelOverride:''}:0)}});
      }),
      bBind('promptEnhancer',bdPe,(dd)=>{
        const pid=dd.profileId!==void 0?dd.profileId:bdPe.profileId;
        const nextEn=pid?Boolean(peOn||bdPe.status==='PAUSED_NEEDS_PROFILE'):false;
        if(!pid)setCfg(x,'promptEnhancer','off');
        else if(nextEn)setCfg(x,'promptEnhancer','on');
        svBind({promptEnhancer:{enabled:nextEn,profileId:pid,modelOverride:nxOv(bdPe,dd,pid)}});
      }),
    ]);
    add(fBody,[ttB,togBlk('suggester','dock.ai.promptSuggester','toggle-suggester'),peB]);
  };
  let loadLlm=()=>{};
  const rProf=(force)=>{
    if(!force&&hasEd())return;
    if(llmErr&&!st.profiles.length&&!pCard.__agAiEditor?.isDirty?.()){cln(pCard);add(pCard,[E('h3','dock-card-title',t('dock.ai.profilesTitle')),Fn(K.loadErrCard)?K.loadErrCard(ux,llmErr,()=>void loadLlm(),'prism-ai-load-error','prism-ai-load-retry'):/* CH20_ELIDE_START */E('div','dock-human-error','',{role:'alert','data-testid':'prism-ai-load-error'},[E('div','err-what',t('loadFailed'))])/* CH20_ELIDE_END */]);return;}
    const m=pMod();
    if(Fn(m?.renderProfilesGroup))m.renderProfilesGroup(pCard,x,st,{isStale:stale,modalContainer:ct,onStateChange:(n)=>{mutSeq++;if(n)applySt(n);rAll(true);},onProfileMutated:onMut});
    else /* CH20_ELIDE_START */{cln(pCard);add(pCard,[E('h3','dock-card-title',t('dock.ai.profilesTitle')),E('p','dock-muted',t('dock.ai.profilesUnavailable'))]);}/* CH20_ELIDE_END */
  };
  const rAll=(force)=>{if(!stale()){rProf(force);rFeat();}};
  clrB.addEventListener('click',()=>{
    const cnt=st.profiles.filter((p)=>p.hasApiKey||p.apiKey).length||st.profiles.length;
    const go=async()=>{mutSeq++;try{const r=await callD(x,'ai-clear-keys',{});if(!r||r.ok===false){sErr(x,r||{code:'config_write_failed'});return false;}if(r.state)applySt(r.state);else{st.profiles=st.profiles.map((p)=>({...p,apiKey:'',hasApiKey:false}));if(st.bindings.thought?.mode==='llm')st.bindings.thought={...st.bindings.thought,mode:'machine',profileId:''};if(st.bindings.suggester?.enabled)st.bindings.suggester={...st.bindings.suggester,enabled:false,status:'PAUSED_NEEDS_PROFILE'};if(st.bindings.promptEnhancer?.enabled||gCfg(x).promptEnhancer==='on'||gCfg(x).promptEnhancer===true){st.bindings.promptEnhancer={...st.bindings.promptEnhancer,enabled:false,status:'PAUSED_NEEDS_PROFILE'};setCfg(x,'promptEnhancer','off');}lPs=st.profiles.slice();}clrB.hidden=true;if(r.config&&typeof r.config==='object')try{Object.assign(gCfg(x),r.config);}catch{}rAll(true);x?.toast?.(t('aiKeysCleared'),'ok');return true;}catch(e){sErr(x,e||{code:'bridge_offline'});return false;}};
    Fn(x?.openModal)?x.openModal({title:t('aiClearKeysTitle'),body:t('aiClearKeysDesc'),confirmText:t('aiClearKeysConfirm',{count:cnt}),cancelText:t('dock.common.cancel'),danger:true,onConfirm:go}):/* CH20_ELIDE_START */void go()/* CH20_ELIDE_END */;
  });
  rAll();
  callD(x,'host-bridge-probe',{}).then(rBProbe,()=>!stale()&&rBFb());
  loadLlm=()=>{
    llmErr=null;const reqMut=mutSeq,reqLoad=++loadSeq;
    const onFail=(e)=>{if(stale()||mutSeq!==reqMut||loadSeq!==reqLoad)return;llmErr=e||{code:'bridge_offline'};if(!hasEd())rProf(true);};
    return callD(x,'llm-state',{}).then((s)=>{if(stale()||mutSeq!==reqMut||loadSeq!==reqLoad)return;if(s&&s.ok!==false){llmErr=null;applySt(s);rAll();}else onFail(s);},onFail);
  };
  void loadLlm();
}
const ASRCH='ai-host-thinking|host-thinking-bridge|dock.ai.hostBridgeTitle|thinking appearance sync;ai-llm-profiles|ai-profiles-section|dock.ai.profilesTitle|ai api key account openai gemini anthropic;ai-thought-translate|ai-bindings-section|dock.ai.thoughtTranslator|thought translate local ai|thoughtTranslate;ai-thought-trigger|ai-bindings-section|dock.ai.thoughtTrigger|thought trigger preload expand|thoughtTrigger;ai-thought-view|ai-bindings-section|dock.ai.thoughtView|thought layout bilingual immersive|thoughtView;ai-prompt-suggester|ai-bindings-section|dock.ai.promptSuggester|prompt suggester autocomplete;ai-prompt-enhancer|ai-bindings-section|dock.ai.promptEnhancer|prompt enhancer rewrite polish|promptEnhancer;ai-open-proxy|ai-proxy-shortcut|aiOpenProxyBtn|network proxy http|open-network-proxy;ai-clear-keys|ai-footer|aiClearKeysBtn|clear api keys|clear-all-api-keys;ai-disable-module|ai-footer|dock.ai.disableTab|disable hide ai'.split(';');
function getSearchItems(x){
  const aiOn=gCfg(x).thoughtTranslate==='ai';
  const b=ASRCH.map((r)=>{const[id,sec,tk,kw,k]=r.split('|');return{id,tab:'ai',section:sec,sectionId:sec,sectionLabel:tx(x,'tabAi'),fieldId:k||sec,...(k&&!k.includes('-')?{key:k}:null),label:tx(x,tk),keywords:kw};}).filter((o)=>aiOn||(o.key!=='thoughtTrigger'&&o.key!=='thoughtView'));
  return[...b,...lPs.filter((p)=>p?.id).map((p)=>({id:`ai-profile:${p.id}`,tab:'ai',section:'ai-profiles-section',sectionId:'ai-profiles-section',sectionLabel:tx(x,'dock.ai.profilesTitle'),fieldId:p.id,label:p.name||p.id,keywords:[p.name,p.protocol,p.defaultModel,'ai'].filter(Boolean).join(' ')}))];
}
const mod=Object.freeze({id:'ai',render,getSearchItems});
G.__agPrismDockModules=G.__agPrismDockModules||{};G.__agPrismDockModules.ai=mod;
if(typeof window!=='undefined'&&window!==G){window.__agPrismDockModules=window.__agPrismDockModules||{};window.__agPrismDockModules.ai=mod;}
if(typeof module==='object'&&module.exports)module.exports=mod;
})(typeof globalThis!=='undefined'?globalThis:typeof window!=='undefined'?window:this);
