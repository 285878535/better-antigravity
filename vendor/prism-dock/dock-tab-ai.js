// Obsidian Prism 右侧棱镜侧边栏 — AI 能力页签（原生思考桥接 / LLM 配置中心委派 / 思考翻译 / 提示词建议 / 模块停用）
(function (root, factory) {
  'use strict';
  var api = factory();
  var g = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {});
  g.__agPrismDockModules = g.__agPrismDockModules || {};
  g.__agPrismDockModules.ai = api;
  if (typeof window !== 'undefined' && window && window !== g) window.__agPrismDockModules = g.__agPrismDockModules;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function isFn(x) { return typeof x === 'function'; }
  function getDoc(c, ctx) { return (ctx && ctx.doc) || (c && c.ownerDocument) || (typeof document !== 'undefined' ? document : null); }
  function tr(ctx, key, fb) {
    if (ctx && isFn(ctx.t)) { try { var v = ctx.t(key, fb); if (typeof v === 'string' && v && v !== key) return v; } catch (_e) {} }
    return fb;
  }
  function mkEl(doc, tag, cls, text, attrs) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null && text !== '') n.textContent = String(text);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, String(attrs[k])); });
    return n;
  }
  function clearNode(n) {
    if (!n) return;
    if (isFn(n.replaceChildren)) n.replaceChildren();
    else while (n.firstChild) n.removeChild(n.firstChild);
  }
  function addAll(p, list) {
    for (var i = 0; i < list.length; i += 1) if (list[i]) p.appendChild(list[i]);
    return p;
  }
  function getCfg(ctx) {
    if (!ctx) return {};
    if (isFn(ctx.getConfig)) { try { var c = ctx.getConfig(); if (c && typeof c === 'object') return c; } catch (_e) {} }
    return (ctx.state && (ctx.state.cfg || ctx.state.config)) || ctx.cfg || ctx.config || {};
  }
  function setCfg(ctx, key, val) {
    try { getCfg(ctx)[key] = val; } catch (_e) {}
    var fn = ctx && (ctx.setSetting || ctx.updateSetting || ctx.saveSetting);
    if (isFn(fn)) return Promise.resolve(fn.call(ctx, key, val));
    if (ctx && isFn(ctx.patchConfig)) { var p = {}; p[key] = val; return Promise.resolve(ctx.patchConfig(p)); }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && isFn(g.__agPrismSetting)) g.__agPrismSetting(JSON.stringify({ key: key, value: val }));
    } catch (_e2) {}
    return Promise.resolve({ ok: true });
  }
  function invokeDock(ctx, action, payload) {
    if (ctx && isFn(ctx.callDock)) return Promise.resolve().then(function () { return ctx.callDock(action, payload || {}); });
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && g.__agPrismDockBridge && isFn(g.__agPrismDockBridge.call)) return Promise.resolve(g.__agPrismDockBridge.call(action, payload || {}));
    } catch (_e) {}
    return Promise.resolve({ ok: false, error: 'dock_bridge_unavailable' });
  }
  function notify(ctx, msg, tone) {
    if (!msg) return;
    var fn = ctx && (ctx.toast || ctx.showToast);
    if (isFn(fn)) fn.call(ctx, msg, tone || 'info');
  }
  function getProfilesMod() {
    var g = typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {};
    if (g && g.__agPrismDockAiProfiles) return g.__agPrismDockAiProfiles;
    if (typeof window !== 'undefined' && window && window.__agPrismDockAiProfiles) return window.__agPrismDockAiProfiles;
    if (isFn(typeof require === 'function' ? require : null)) { try { return require('./dock-tab-ai-profiles.js'); } catch (_e) {} }
    return null;
  }

  function openDockModal(doc, container, ctx, opts) {
    var actions = opts.actions || [];
    if (ctx && isFn(ctx.openModal)) {
      var handle = null, doneByAct = false;
      var pAct = actions.find(function (a) { return a.primary || a.danger; }) || null;
      var cAct = actions.find(function (a) { return !a.primary && !a.danger; }) || null;
      var closeProxy = function () {
        if (isFn(handle)) handle();
        else if (handle && isFn(handle.close)) handle.close();
        else if (isFn(ctx.closeModal)) ctx.closeModal();
      };
      handle = ctx.openModal({
        title: opts.title || '', body: opts.body, content: opts.body,
        confirmText: pAct ? pAct.label : undefined, cancelText: cAct ? cAct.label : undefined,
        danger: Boolean(pAct && pAct.danger), onCancel: opts.onClose, onClose: opts.onClose,
        onConfirm: function () {
          if (!doneByAct && pAct && pAct.onClick) return pAct.onClick(closeProxy);
          return true;
        },
        actions: actions.map(function (a) {
          return {
            label: a.label, tone: a.tone || (a.danger ? 'danger' : a.primary ? 'primary' : 'secondary'),
            primary: Boolean(a.primary), danger: Boolean(a.danger),
            onClick: function (sc) {
              if (a === pAct) doneByAct = true;
              var reset = function () { doneByAct = false; };
              var res;
              try {
                res = a.onClick ? a.onClick(sc || closeProxy) : (sc || closeProxy)();
              } catch (err) {
                if (a === pAct) reset();
                throw err;
              }
              if (a === pAct) Promise.resolve(res).then(reset, reset);
              return res;
            },
          };
        }),
      });
      return handle;
    }
    var bd = mkEl(doc, 'div', 'dock-modal-backdrop', '', { role: 'dialog', 'aria-modal': 'true' });
    var closeBtn = mkEl(doc, 'button', 'dock-btn dock-btn-ghost', 'x', { type: 'button', 'aria-label': 'Close' });
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      if (bd.parentNode) bd.parentNode.removeChild(bd);
      if (isFn(opts.onClose)) opts.onClose();
    }
    closeBtn.addEventListener('click', close);
    var foot = mkEl(doc, 'div', 'dock-modal-actions');
    actions.forEach(function (a) {
      var btn = mkEl(doc, 'button', 'dock-btn' + (a.danger ? ' dock-btn-danger' : a.primary ? ' dock-btn-primary' : ''), a.label, { type: 'button' });
      btn.addEventListener('click', function () { if (a.onClick) a.onClick(close); else close(); });
      foot.appendChild(btn);
    });
    bd.appendChild(addAll(mkEl(doc, 'div', 'dock-modal'), [
      addAll(mkEl(doc, 'div', 'dock-modal-head'), [mkEl(doc, 'h4', 'dock-modal-title', opts.title || ''), closeBtn]),
      addAll(mkEl(doc, 'div', 'dock-modal-body'), [opts.body]),
      foot,
    ]));
    var host = container || doc.body || doc.documentElement;
    if (host) host.appendChild(bd);
    return { close: close };
  }

  function makeSwitch(doc, checked, label, onToggle, attrs) {
    var btn = mkEl(doc, 'button', 'dock-switch' + (checked ? ' is-on' : ''), '', Object.assign({
      type: 'button', role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': label || '',
    }, attrs || {}));
    btn.appendChild(mkEl(doc, 'span', 'dock-switch-thumb'));
    btn.addEventListener('click', function () { if (isFn(onToggle)) onToggle(btn.getAttribute('aria-checked') !== 'true', btn); });
    return btn;
  }
  function setSwitchState(btn, checked) {
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    if (checked) btn.classList.add('is-on'); else btn.classList.remove('is-on');
  }
  function makeSegment(doc, options, value, onChange, attrKey) {
    var wrap = mkEl(doc, 'div', 'dock-segment', '', { role: 'radiogroup', 'data-dock-setting': attrKey || '' });
    options.forEach(function (opt) {
      var active = opt.value === value;
      var btn = mkEl(doc, 'button', 'dock-seg-btn' + (active ? ' is-active' : ''), opt.label, {
        type: 'button', role: 'radio', 'aria-checked': active ? 'true' : 'false', 'data-value': opt.value,
      });
      btn.addEventListener('click', function () {
        if (opt.value === value) return;
        value = opt.value;
        for (var i = 0; i < wrap.children.length; i += 1) {
          var sel = wrap.children[i].getAttribute('data-value') === value;
          wrap.children[i].setAttribute('aria-checked', sel ? 'true' : 'false');
          if (sel) wrap.children[i].classList.add('is-active'); else wrap.children[i].classList.remove('is-active');
        }
        if (isFn(onChange)) onChange(value);
      });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function render(container, ctx) {
    if (!container) return;
    var doc = getDoc(container, ctx);
    if (!doc) return;
    var seq = (Number(container.__agDockAiSeq) || 0) + 1;
    container.__agDockAiSeq = seq;
    var isStale = function () { return container.__agDockAiSeq !== seq; };
    var t = function (k, fb) { return tr(ctx, k, fb); };
    var h = function (tag, cls, txt, attrs) { return mkEl(doc, tag, cls, txt, attrs); };

    clearNode(container);
    var root = h('div', 'dock-tab-panel dock-tab-ai', '', { 'data-dock-tab': 'ai' });
    container.appendChild(root);

    // Group 1: 宿主原生思考显示桥接
    var bridgeCard = h('section', 'dock-card', '', { 'data-dock-group': 'host-thinking-bridge' });
    var bridgeBody = addAll(h('div', 'dock-card-body'), [h('p', 'dock-muted', t('dock.ai.probing', 'Probing Antigravity host settings...'))]);
    addAll(bridgeCard, [h('h3', 'dock-card-title', t('dock.ai.hostBridgeTitle', 'Host Native Thinking Bridge')), bridgeBody]);

    // Group 2: 统一 LLM 配置中心（委派至 __agPrismDockAiProfiles）
    var profileCard = h('section', 'dock-card', '', { 'data-dock-group': 'llm-profiles' });

    // Group 3: 思考翻译与提示词建议
    var featuresCard = h('section', 'dock-card', '', { 'data-dock-group': 'ai-features' });
    var featuresBody = h('div', 'dock-card-body');
    addAll(featuresCard, [h('h3', 'dock-card-title', t('dock.ai.featuresTitle', 'Thought Translator & Prompt Suggester')), featuresBody]);

    // Footer 静默停用区
    var footer = h('div', 'dock-footer-quiet', '', { 'data-dock-group': 'ai-footer' });
    var disableBtn = h('button', 'dock-btn dock-btn-quiet', t('dock.ai.disableTab', 'Disable AI & Hide Tab'), {
      type: 'button', 'data-dock-action': 'disable-ai-module',
    });
    addAll(footer, [h('span', 'dock-muted', t('dock.ai.footerHint', 'Not using AI helpers? You can pause and hide this tab anytime.')), disableBtn]);
    addAll(root, [bridgeCard, profileCard, featuresCard, footer]);

    var llmState = {
      profiles: [],
      bindings: {
        thought: { mode: 'off', profileId: '', modelOverride: '' },
        suggester: { enabled: false, profileId: '', modelOverride: '' },
        promptEnhancer: { enabled: false, profileId: '', modelOverride: '' },
      },
    };
    var testStatusById = {};

    function applyLlmState(st) {
      if (!st || typeof st !== 'object') return;
      if (Array.isArray(st.profiles)) llmState.profiles = st.profiles;
      if (st.bindings && typeof st.bindings === 'object') {
        llmState.bindings = {
          thought: Object.assign({ mode: 'off', profileId: '', modelOverride: '' }, st.bindings.thought || {}),
          suggester: Object.assign({ enabled: false, profileId: '', modelOverride: '' }, st.bindings.suggester || {}),
          promptEnhancer: Object.assign({ enabled: false, profileId: '', modelOverride: '' }, st.bindings.promptEnhancer || {}),
        };
      }
    }

    function renderBridgeFallback() {
      clearNode(bridgeBody);
      var info = addAll(h('div', 'dock-row-info'), [
        h('div', 'dock-row-title', t('dock.ai.showThinking', 'Show Native Thinking')),
        h('div', 'dock-muted', t('dock.ai.bridgeFallbackHint', 'Managed inside Antigravity native settings for this view.')),
      ]);
      var openBtn = h('button', 'dock-btn', t('dock.ai.openNativeSettings', 'Open Antigravity Native Settings'), {
        type: 'button', 'data-dock-action': 'host-bridge-open-settings',
      });
      openBtn.addEventListener('click', function () {
        openBtn.disabled = true;
        invokeDock(ctx, 'host-bridge-open-settings', {}).then(function (r) {
          openBtn.disabled = false;
          if (!r || !r.ok) notify(ctx, t('dock.ai.openSettingsUnavailable', 'Could not locate native settings trigger'), 'warn');
        }).catch(function () { openBtn.disabled = false; });
      });
      bridgeBody.appendChild(addAll(h('div', 'dock-row dock-bridge-fallback'), [info, openBtn]));
    }

    function renderBridgeProbe(res) {
      if (isStale()) return;
      var entries = res && res.probe && Array.isArray(res.probe.entries) ? res.probe.entries : [];
      var st = entries.find(function (e) { return e && e.id === 'showThinking'; }) || null;
      if (!res || res.ok === false || res.fallbackToNative || !st || !st.found || st.status !== 'READY' || st.fallbackToNative) {
        renderBridgeFallback(); return;
      }
      clearNode(bridgeBody);
      var info = addAll(h('div', 'dock-row-info'), [
        h('div', 'dock-row-title', t('dock.ai.showThinking', 'Show Native Thinking')),
        h('div', 'dock-muted', t('dock.ai.bridgeReadyHint', 'Synced bidirectionally with Antigravity host setting.')),
      ]);
      var sw = makeSwitch(doc, Boolean(st.checked), t('dock.ai.showThinking', 'Show Native Thinking'), function (nextVal, btn) {
        btn.disabled = true;
        invokeDock(ctx, 'host-bridge-toggle-thinking', { nextVal: nextVal }).then(function (tRes) {
          if (isStale()) return;
          btn.disabled = false;
          if (tRes && tRes.ok && !tRes.fallbackToNative) setSwitchState(btn, Boolean(tRes.checked));
          else { notify(ctx, t('dock.ai.bridgeFallbackToast', 'Native toggle unavailable; falling back to native settings.'), 'warn'); renderBridgeFallback(); }
        }).catch(function () { if (!isStale()) { btn.disabled = false; renderBridgeFallback(); } });
      }, { 'data-dock-action': 'host-bridge-toggle-thinking' });
      bridgeBody.appendChild(addAll(h('div', 'dock-row dock-bridge-ready'), [info, sw]));
    }

    function openCreateAndBindModal(featureKey) {
      var mod = getProfilesMod();
      if (!mod || typeof mod.openProfileModal !== 'function') return;
      mod.openProfileModal(ctx, null, function (res) {
        if (res && res.state) applyLlmState(res.state);
        var savedId = res && res.profile && res.profile.id;
        if (featureKey && savedId) {
          var bPatch = {};
          if (featureKey === 'thought') { bPatch.thought = { mode: 'llm', profileId: savedId }; setCfg(ctx, 'thoughtTranslate', 'ai'); }
          else if (featureKey === 'suggester') bPatch.suggester = { enabled: true, profileId: savedId };
          return invokeDock(ctx, 'llm-save-bindings', { bindings: bPatch }).then(function (bRes) {
            if (bRes && bRes.ok && bRes.state) applyLlmState(bRes.state);
            renderAllLlmSections();
            notify(ctx, t('dock.ai.profileSavedBound', 'Profile saved and bound'), 'ok');
            return { toastHandled: true };
          });
        }
        renderAllLlmSections();
        return null;
      }, { container: container });
    }

    function renderProfileCenter() {
      var mod = getProfilesMod();
      if (mod && typeof mod.renderProfilesGroup === 'function') {
        mod.renderProfilesGroup(profileCard, ctx, llmState, {
          isStale: isStale, testStatusById: testStatusById, modalContainer: container,
          onStateChange: function (nextState) { if (nextState) applyLlmState(nextState); renderAllLlmSections(); },
        });
      } else {
        clearNode(profileCard);
        addAll(profileCard, [
          h('h3', 'dock-card-title', t('dock.ai.profilesTitle', 'Unified LLM Profile Center')),
          h('p', 'dock-muted', t('dock.ai.profilesUnavailable', 'LLM Profile Center module unavailable.')),
        ]);
      }
    }

    function buildBindingControls(featureKey, binding, onBindingChange) {
      var wrap = h('div', 'dock-binding-box', '', { 'data-dock-binding-box': featureKey });
      if (!llmState.profiles.length) {
        var createBtn = h('button', 'dock-btn dock-btn-primary dock-btn-sm', t('dock.ai.createFirstProfile', '+ Create First Profile'), {
          type: 'button', 'data-dock-action': 'llm-create-first-profile', 'data-feature': featureKey,
        });
        createBtn.addEventListener('click', function () { openCreateAndBindModal(featureKey); });
        wrap.appendChild(addAll(h('div', 'dock-empty-inline'), [
          h('span', 'dock-muted', t('dock.ai.zeroProfileHint', 'Create a profile first to use this feature.')),
          createBtn,
        ]));
        return wrap;
      }
      var sel = h('select', 'dock-input', '', { 'data-binding-feature': featureKey });
      sel.appendChild(h('option', '', t('dock.ai.selectProfile', '-- Select Profile --'), { value: '' }));
      llmState.profiles.forEach(function (p) {
        var o = h('option', '', p.name + (p.defaultModel ? ' (' + p.defaultModel + ')' : ''), { value: p.id });
        if (binding.profileId === p.id) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () { onBindingChange({ profileId: sel.value }); });
      var ovInp = h('input', 'dock-input', '', {
        type: 'text', 'data-model-override': featureKey, placeholder: t('dock.ai.modelOverridePh', 'Leave blank to use profile default'),
      });
      ovInp.value = binding.modelOverride || '';
      ovInp.addEventListener('change', function () { onBindingChange({ modelOverride: String(ovInp.value || '').trim() }); });
      var fold = addAll(h('details', 'dock-fold'), [
        h('summary', 'dock-fold-summary', t('dock.ai.modelOverrideFold', 'Model Override (Optional)')),
        addAll(h('div', 'dock-fold-body'), [ovInp]),
      ]);
      return addAll(wrap, [addAll(h('div', 'dock-row'), [h('span', 'dock-row-label', t('dock.ai.boundProfile', 'LLM Profile')), sel]), fold]);
    }

    function saveBindingPatch(patch) {
      return invokeDock(ctx, 'llm-save-bindings', { bindings: patch }).then(function (r) {
        if (isStale()) return r;
        if (r && r.ok && r.state) { applyLlmState(r.state); renderAllLlmSections(); }
        else if (r && !r.ok) notify(ctx, r.error || t('dock.ai.bindingFailed', 'Failed to update binding'), 'error');
        return r;
      });
    }

    function renderFeaturesSection() {
      clearNode(featuresBody);
      var cfg = getCfg(ctx);
      var ttMode = cfg.thoughtTranslate || (llmState.bindings.thought.mode === 'llm' ? 'ai' : llmState.bindings.thought.mode) || 'off';

      // Thought Translator 区块
      var ttBlock = h('div', 'dock-subblock', '', { 'data-dock-feature': 'thought' });
      var ttSeg = makeSegment(doc, [
        { value: 'off', label: t('dock.common.off', 'Off') },
        { value: 'machine', label: t('dock.ai.machine', 'Machine') },
        { value: 'ai', label: t('dock.ai.aiMode', 'AI') },
      ], ttMode, function (next) {
        setCfg(ctx, 'thoughtTranslate', next);
        var pid = llmState.bindings.thought.profileId || (llmState.profiles[0] ? llmState.profiles[0].id : '');
        if (next === 'ai' && pid) saveBindingPatch({ thought: { mode: 'llm', profileId: pid } });
        else if (next !== 'ai') saveBindingPatch({ thought: { mode: next } });
        else renderFeaturesSection();
      }, 'thoughtTranslate');
      ttBlock.appendChild(addAll(h('div', 'dock-row is-stacked', '', { 'data-prism-control': 'thoughtTranslate' }), [h('span', 'dock-row-title', t('dock.ai.thoughtTranslator', 'Thought Translator')), ttSeg]));

      if (ttMode === 'ai') {
        var trigRow = addAll(h('div', 'dock-row is-stacked', '', { 'data-prism-control': 'thoughtTrigger' }), [
          h('span', 'dock-row-label', t('dock.ai.thoughtTrigger', 'Trigger Timing')),
          makeSegment(doc, [
            { value: 'preload', label: t('dock.ai.preload', 'Preload') },
            { value: 'expand', label: t('dock.ai.expand', 'On Expand') },
          ], cfg.thoughtTrigger || 'preload', function (v) { setCfg(ctx, 'thoughtTrigger', v); }, 'thoughtTrigger'),
        ]);
        var viewRow = addAll(h('div', 'dock-row is-stacked', '', { 'data-prism-control': 'thoughtView' }), [
          h('span', 'dock-row-label', t('dock.ai.thoughtView', 'Display Mode')),
          makeSegment(doc, [
            { value: 'immersive', label: t('dock.ai.immersive', 'Immersive') },
            { value: 'bilingual', label: t('dock.ai.bilingual', 'Bilingual') },
          ], cfg.thoughtView || 'immersive', function (v) { setCfg(ctx, 'thoughtView', v); }, 'thoughtView'),
        ]);
        addAll(ttBlock, [trigRow, viewRow, buildBindingControls('thought', llmState.bindings.thought, function (d) {
          var pid = d.profileId !== undefined ? d.profileId : llmState.bindings.thought.profileId;
          var ov = d.modelOverride !== undefined ? d.modelOverride : llmState.bindings.thought.modelOverride;
          saveBindingPatch({ thought: { mode: pid ? 'llm' : 'off', profileId: pid, modelOverride: ov } });
        })]);
      }

      // Prompt Suggester 区块
      var sugBlock = h('div', 'dock-subblock', '', { 'data-dock-feature': 'suggester' });
      var sugSw = makeSwitch(doc, Boolean(llmState.bindings.suggester.enabled), t('dock.ai.promptSuggester', 'Prompt Suggester'), function (nextOn, btn) {
        if (nextOn && !llmState.profiles.length) { setSwitchState(btn, false); openCreateAndBindModal('suggester'); return; }
        var pid = llmState.bindings.suggester.profileId || (llmState.profiles[0] ? llmState.profiles[0].id : '');
        saveBindingPatch({ suggester: { enabled: nextOn && Boolean(pid), profileId: pid } });
      }, { 'data-dock-action': 'toggle-suggester' });
      addAll(sugBlock, [
        addAll(h('div', 'dock-row'), [h('span', 'dock-row-title', t('dock.ai.promptSuggester', 'Prompt Suggester')), sugSw]),
        buildBindingControls('suggester', llmState.bindings.suggester, function (d) {
          var pid = d.profileId !== undefined ? d.profileId : llmState.bindings.suggester.profileId;
          var ov = d.modelOverride !== undefined ? d.modelOverride : llmState.bindings.suggester.modelOverride;
          saveBindingPatch({ suggester: { enabled: pid ? Boolean(llmState.bindings.suggester.enabled) : false, profileId: pid, modelOverride: ov } });
        }),
      ]);
      addAll(featuresBody, [ttBlock, sugBlock]);
    }

    function renderAllLlmSections() { if (!isStale()) { renderProfileCenter(); renderFeaturesSection(); } }

    disableBtn.addEventListener('click', function () {
      var cacheCb = h('input', '', '', { type: 'checkbox', 'data-dock-field': 'clearCache' });
      var keyCb = h('input', '', '', { type: 'checkbox', 'data-dock-field': 'clearApiKeys' });
      cacheCb.checked = false;
      keyCb.checked = false;
      var errEl = h('div', 'dock-form-error');
      var body = addAll(h('div', 'dock-modal-stack'), [
        h('p', '', t('dock.ai.disableDesc', 'Disable AI features and hide the AI tab from the Prism Dock. You can re-enable it anytime in System > About & Extensions.')),
        addAll(h('label', 'dock-check-row'), [cacheCb, h('span', '', t('dock.ai.clearCacheOpt', 'Also clear translation & suggestion cache'))]),
        addAll(h('label', 'dock-check-row dock-check-danger'), [keyCb, h('span', '', t('dock.ai.clearKeysOpt', 'Also erase saved API keys'))]),
        errEl,
      ]);
      openDockModal(doc, container, ctx, {
        title: t('dock.ai.disableTitle', 'Disable AI & Hide Tab'),
        body: body,
        actions: [
          { label: t('dock.common.cancel', 'Cancel'), onClick: function (close) { close(); } },
          {
            label: t('dock.ai.disableConfirm', 'Disable & Hide'),
            danger: true,
            onClick: function (close) {
              errEl.textContent = '';
              return invokeDock(ctx, 'module-disable', {
                moduleId: 'ai', clearCache: Boolean(cacheCb.checked), clearApiKeys: Boolean(keyCb.checked),
              }).then(function (r) {
                if (r && r.ok) {
                  close();
                  notify(ctx, t('dock.ai.disabledToast', 'AI module disabled and hidden'), 'ok');
                  if (ctx && typeof ctx.refresh === 'function') {
                    ctx.refresh(r.config && typeof r.config === 'object' ? { config: r.config, activeTab: 'appearance' } : { activeTab: 'appearance' });
                  } else if (ctx && typeof ctx.rerender === 'function') {
                    ctx.rerender();
                  }
                  if (ctx && (!ctx.state || ctx.state.activeTab !== 'appearance') && typeof ctx.switchTab === 'function') {
                    ctx.switchTab('appearance');
                  }
                  return true;
                }
                var msg = (r && r.error) || t('dock.ai.disableFailed', 'Failed to disable AI module');
                errEl.textContent = msg;
                notify(ctx, msg, 'error');
                return false;
              }).catch(function (err) {
                var msg = (err && err.message) || t('dock.ai.disableFailed', 'Failed to disable AI module');
                errEl.textContent = msg;
                notify(ctx, msg, 'error');
                return false;
              });
            },
          },
        ],
      });
    });

    // 初始渲染 + 并行拉取宿主探针与 LLM 状态
    renderAllLlmSections();
    invokeDock(ctx, 'host-bridge-probe', {}).then(renderBridgeProbe).catch(function () { if (!isStale()) renderBridgeFallback(); });
    invokeDock(ctx, 'llm-state', {}).then(function (st) {
      if (!isStale() && st && st.ok !== false) { applyLlmState(st); renderAllLlmSections(); }
    }).catch(function () {});
  }

  function getSearchItems(ctx) {
    return [
      { id: 'ai-host-thinking', tab: 'ai', section: 'host-thinking-bridge', label: tr(ctx, 'dock.ai.hostBridgeTitle', 'Host Native Thinking Bridge'), keywords: 'thinking show native bridge host' },
      { id: 'ai-llm-profiles', tab: 'ai', section: 'llm-profiles', label: tr(ctx, 'dock.ai.profilesTitle', 'Unified LLM Profile Center'), keywords: 'llm api key profile openai gemini anthropic model' },
      { id: 'ai-thought-translate', tab: 'ai', section: 'ai-features', label: tr(ctx, 'dock.ai.thoughtTranslator', 'Thought Translator'), keywords: 'thought translate machine ai preload expand bilingual immersive' },
      { id: 'ai-prompt-suggester', tab: 'ai', section: 'ai-features', label: tr(ctx, 'dock.ai.promptSuggester', 'Prompt Suggester'), keywords: 'prompt suggester autocomplete binding model override' },
      { id: 'ai-disable-module', tab: 'ai', section: 'ai-footer', label: tr(ctx, 'dock.ai.disableTab', 'Disable AI & Hide Tab'), keywords: 'disable hide ai clear cache api keys' },
    ];
  }

  return Object.freeze({ id: 'ai', render: render, getSearchItems: getSearchItems });
});
