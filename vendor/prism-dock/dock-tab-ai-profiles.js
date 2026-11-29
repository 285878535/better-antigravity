// Obsidian Prism 右侧棱镜侧边栏 — AI 统一 LLM 配置中心与配置弹窗子模块
(function (root, factory) {
  'use strict';
  var api = factory();
  var g = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {});
  g.__agPrismDockAiProfiles = api;
  if (typeof window !== 'undefined' && window && window !== g) window.__agPrismDockAiProfiles = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var PROTOCOLS = ['openai-compat', 'gemini', 'anthropic'];
  var PROTOCOL_LABELS = { 'openai-compat': 'OpenAI-Compat', gemini: 'Gemini', anthropic: 'Anthropic' };
  var FEATURE_LABELS = {
    thought: ['dock.ai.thoughtTranslator', 'Thought Translator'],
    suggester: ['dock.ai.promptSuggester', 'Prompt Suggester'],
    promptEnhancer: ['dock.ai.promptEnhancer', 'Prompt Enhancer'],
  };

  function getDoc(container, ctx) {
    return (ctx && ctx.doc) || (container && container.ownerDocument) || (typeof document !== 'undefined' ? document : null);
  }

  function tr(ctx, key, fallback) {
    if (ctx && typeof ctx.t === 'function') {
      try {
        var v = ctx.t(key, fallback);
        if (typeof v === 'string' && v && v !== key) return v;
      } catch (_e) {}
    }
    return fallback;
  }

  function el(doc, tag, cls, text, attrs) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        var v = attrs[keys[i]];
        if (v !== undefined && v !== null) node.setAttribute(keys[i], String(v));
      }
    }
    return node;
  }

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') node.replaceChildren();
    else while (node.firstChild) node.removeChild(node.firstChild);
  }

  function appendAll(parent, children) {
    for (var i = 0; i < children.length; i += 1) {
      if (children[i]) parent.appendChild(children[i]);
    }
    return parent;
  }

  function getCfg(ctx) {
    if (!ctx) return {};
    if (typeof ctx.getConfig === 'function') {
      try { var c = ctx.getConfig(); if (c && typeof c === 'object') return c; } catch (_e) {}
    }
    return (ctx.state && (ctx.state.cfg || ctx.state.config)) || ctx.cfg || ctx.config || {};
  }

  function setCfg(ctx, key, value) {
    try { getCfg(ctx)[key] = value; } catch (_e) {}
    if (ctx && typeof ctx.setSetting === 'function') return Promise.resolve(ctx.setSetting(key, value));
    if (ctx && typeof ctx.updateSetting === 'function') return Promise.resolve(ctx.updateSetting(key, value));
    if (ctx && typeof ctx.saveSetting === 'function') return Promise.resolve(ctx.saveSetting(key, value));
    if (ctx && typeof ctx.patchConfig === 'function') {
      var p = {}; p[key] = value;
      return Promise.resolve(ctx.patchConfig(p));
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && typeof g.__agPrismSetting === 'function') g.__agPrismSetting(JSON.stringify({ key: key, value: value }));
    } catch (_e2) {}
    return Promise.resolve({ ok: true });
  }

  function invokeDock(ctx, action, payload) {
    if (ctx && typeof ctx.callDock === 'function') {
      return Promise.resolve().then(function () { return ctx.callDock(action, payload || {}); });
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && g.__agPrismDockBridge && typeof g.__agPrismDockBridge.call === 'function') {
        return Promise.resolve(g.__agPrismDockBridge.call(action, payload || {}));
      }
    } catch (_e) {}
    return Promise.resolve({ ok: false, error: 'dock_bridge_unavailable' });
  }

  function notify(ctx, msg, tone) {
    if (!msg) return;
    if (ctx && typeof ctx.toast === 'function') ctx.toast(msg, tone || 'info');
    else if (ctx && typeof ctx.showToast === 'function') ctx.showToast(msg, tone || 'info');
  }

  function makeFormField(doc, labelText, controlEl, hintText) {
    var row = el(doc, 'label', 'dock-form-field');
    row.appendChild(el(doc, 'span', 'dock-form-label', labelText));
    row.appendChild(controlEl);
    if (hintText) row.appendChild(el(doc, 'span', 'dock-form-hint', hintText));
    return row;
  }

  function featureDisplayName(ctx, key) {
    var pair = FEATURE_LABELS[key];
    return pair ? tr(ctx, pair[0], pair[1]) : key;
  }

  function getBoundFeatures(profile, bindings) {
    var list = [], seen = {};
    if (profile && Array.isArray(profile.usedBy)) {
      profile.usedBy.forEach(function (k) { if (k && !seen[k]) { seen[k] = true; list.push(k); } });
    }
    if (bindings && typeof bindings === 'object' && profile && profile.id) {
      ['thought', 'suggester', 'promptEnhancer'].forEach(function (k) {
        if (bindings[k] && bindings[k].profileId === profile.id && !seen[k]) { seen[k] = true; list.push(k); }
      });
    }
    return list;
  }

  function openDockModal(doc, container, ctx, opts) {
    var actions = opts.actions || [];
    if (ctx && typeof ctx.openModal === 'function') {
      var handle = null, confirmedByAction = false, primaryAct = null, cancelAct = null;
      for (var i = 0; i < actions.length; i += 1) {
        if (actions[i].primary || actions[i].danger) primaryAct = actions[i];
        else if (!cancelAct) cancelAct = actions[i];
      }
      var closeProxy = function () {
        if (typeof handle === 'function') handle();
        else if (handle && typeof handle.close === 'function') handle.close();
        else if (typeof ctx.closeModal === 'function') ctx.closeModal();
      };
      var wrapped = actions.map(function (a) {
        return {
          label: a.label,
          tone: a.tone || (a.danger ? 'danger' : a.primary ? 'primary' : 'secondary'),
          primary: Boolean(a.primary),
          danger: Boolean(a.danger),
          onClick: function (sc) {
            if (a === primaryAct) confirmedByAction = true;
            var reset = function () { confirmedByAction = false; };
            var res;
            try {
              res = typeof a.onClick === 'function' ? a.onClick(sc || closeProxy) : (sc || closeProxy)();
            } catch (err) {
              if (a === primaryAct) reset();
              throw err;
            }
            if (a === primaryAct) Promise.resolve(res).then(reset, reset);
            return res;
          },
        };
      });
      handle = ctx.openModal({
        title: opts.title || '', body: opts.body, content: opts.body, actions: wrapped,
        confirmText: primaryAct ? primaryAct.label : undefined,
        cancelText: cancelAct ? cancelAct.label : undefined,
        danger: Boolean(primaryAct && primaryAct.danger),
        onConfirm: function () {
          if (!confirmedByAction && primaryAct && typeof primaryAct.onClick === 'function') {
            return primaryAct.onClick(closeProxy);
          }
          return true;
        },
        onCancel: opts.onClose, onClose: opts.onClose,
      });
      return handle;
    }
    // 兜底轻量 Modal（无宿主 openModal 时自渲染，便于隔离测试与独立挂载）
    var backdrop = el(doc, 'div', 'dock-modal-backdrop', '', { role: 'dialog', 'aria-modal': 'true' });
    var dialog = el(doc, 'div', 'dock-modal');
    var head = el(doc, 'div', 'dock-modal-head');
    head.appendChild(el(doc, 'h4', 'dock-modal-title', opts.title || ''));
    var closeBtn = el(doc, 'button', 'dock-btn dock-btn-ghost', 'x', { type: 'button', 'aria-label': 'Close' });
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      if (typeof opts.onClose === 'function') opts.onClose();
    }
    closeBtn.addEventListener('click', close);
    head.appendChild(closeBtn);
    var bodyWrap = el(doc, 'div', 'dock-modal-body');
    if (opts.body) bodyWrap.appendChild(opts.body);
    var foot = el(doc, 'div', 'dock-modal-actions');
    actions.forEach(function (a) {
      var btn = el(doc, 'button', 'dock-btn' + (a.danger ? ' dock-btn-danger' : a.primary ? ' dock-btn-primary' : ''), a.label, { type: 'button' });
      btn.addEventListener('click', function () { if (typeof a.onClick === 'function') a.onClick(close); else close(); });
      foot.appendChild(btn);
    });
    appendAll(dialog, [head, bodyWrap, foot]);
    backdrop.appendChild(dialog);
    var host = container || doc.body || doc.documentElement;
    if (host) host.appendChild(backdrop);
    return { close: close };
  }

  function openProfileModal(ctx, existingProfile, onSaved, extraOpts) {
    var modalContainer = extraOpts && extraOpts.container ? extraOpts.container : null;
    var doc = getDoc(modalContainer, ctx);
    if (!doc) return null;

    var existing = existingProfile && typeof existingProfile === 'object' ? existingProfile : null;
    var isEdit = Boolean(existing && existing.id);
    var form = el(doc, 'div', 'dock-form');

    var protoSel = el(doc, 'select', 'dock-input', '', { 'data-dock-field': 'protocol' });
    PROTOCOLS.forEach(function (p) {
      var o = el(doc, 'option', '', PROTOCOL_LABELS[p] || p, { value: p });
      if ((existing && existing.protocol ? existing.protocol : 'openai-compat') === p) o.selected = true;
      protoSel.appendChild(o);
    });

    var nameInp = el(doc, 'input', 'dock-input', '', {
      type: 'text', 'data-dock-field': 'name', placeholder: tr(ctx, 'dock.ai.profileNamePh', 'e.g. DeepSeek / Gemini Flash'),
    });
    nameInp.value = existing && existing.name ? existing.name : '';

    var urlInp = el(doc, 'input', 'dock-input', '', {
      type: 'url', 'data-dock-field': 'baseUrl', placeholder: 'https://api.openai.com/v1',
    });
    urlInp.value = existing && existing.baseUrl ? existing.baseUrl : '';

    var keepKeyHint = tr(ctx, 'dock.ai.keepKeyPh', 'Leave blank to keep existing key');
    var keyInp = el(doc, 'input', 'dock-input', '', {
      type: 'password', autocomplete: 'off', 'data-dock-field': 'apiKey',
      placeholder: isEdit ? (existing.hasApiKey && existing.apiKey ? existing.apiKey + ' - ' + keepKeyHint : keepKeyHint) : 'sk-...',
    });

    var modelInp = el(doc, 'input', 'dock-input', '', {
      type: 'text', 'data-dock-field': 'defaultModel', placeholder: tr(ctx, 'dock.ai.modelPh', 'e.g. gpt-4o-mini'),
    });
    modelInp.value = existing && existing.defaultModel ? existing.defaultModel : '';

    var timeoutInp = el(doc, 'input', 'dock-input', '', {
      type: 'number', min: '1000', max: '120000', step: '500', 'data-dock-field': 'timeoutMs',
    });
    timeoutInp.value = String((existing && existing.timeoutMs) || 15000);

    var proxyWrap = el(doc, 'label', 'dock-check-row');
    var proxyCb = el(doc, 'input', '', '', { type: 'checkbox', 'data-dock-field': 'useProxy' });
    proxyCb.checked = existing ? existing.useProxy !== false : true;
    appendAll(proxyWrap, [proxyCb, el(doc, 'span', '', tr(ctx, 'dock.ai.useProxy', 'Use system/configured proxy'))]);

    var errMsg = el(doc, 'div', 'dock-form-error');
    appendAll(form, [
      makeFormField(doc, tr(ctx, 'dock.ai.protocol', 'Protocol'), protoSel),
      makeFormField(doc, tr(ctx, 'dock.ai.profileName', 'Profile Name'), nameInp),
      makeFormField(doc, tr(ctx, 'dock.ai.baseUrl', 'Base URL'), urlInp),
      makeFormField(doc, tr(ctx, 'dock.ai.apiKey', 'API Key'), keyInp, isEdit ? tr(ctx, 'dock.ai.leaveBlankKeep', 'Leave blank to keep current API key') : ''),
      makeFormField(doc, tr(ctx, 'dock.ai.defaultModel', 'Default Model'), modelInp),
      makeFormField(doc, tr(ctx, 'dock.ai.timeoutMs', 'Timeout (ms)'), timeoutInp),
      proxyWrap,
      errMsg,
    ]);

    return openDockModal(doc, modalContainer, ctx, {
      title: isEdit ? tr(ctx, 'dock.ai.editProfile', 'Edit LLM Profile') : tr(ctx, 'dock.ai.addProfileModal', 'Add LLM Profile'),
      body: form,
      actions: [
        { label: tr(ctx, 'dock.common.cancel', 'Cancel'), onClick: function (close) { close(); } },
        {
          label: tr(ctx, 'dock.common.save', 'Save'),
          primary: true,
          onClick: function (close) {
            var nameVal = String(nameInp.value || '').trim();
            var urlVal = String(urlInp.value || '').trim();
            if (!nameVal) { errMsg.textContent = tr(ctx, 'dock.ai.errNameRequired', 'Profile name is required'); return false; }
            if (!urlVal) { errMsg.textContent = tr(ctx, 'dock.ai.errUrlRequired', 'Base URL is required'); return false; }
            var draft = {
              protocol: protoSel.value || 'openai-compat',
              name: nameVal,
              baseUrl: urlVal,
              defaultModel: String(modelInp.value || '').trim(),
              timeoutMs: Number(timeoutInp.value) || 15000,
              useProxy: Boolean(proxyCb.checked),
            };
            if (isEdit) draft.id = existing.id;
            // 编辑态下留空密钥不覆盖已有密钥，仅新增或输入新密钥时下发
            var rawKey = String(keyInp.value || '').trim();
            if (rawKey || !isEdit) draft.apiKey = rawKey;
            errMsg.textContent = '';
            return invokeDock(ctx, 'llm-save-profile', { profile: draft }).then(function (res) {
              if (!res || !res.ok) {
                errMsg.textContent = (res && res.error) || tr(ctx, 'dock.ai.saveFailed', 'Failed to save profile');
                return false;
              }
              var finish = function (cbRes) {
                close();
                if (!cbRes || !cbRes.toastHandled) notify(ctx, tr(ctx, 'dock.ai.profileSaved', 'Profile saved'), 'ok');
                return true;
              };
              if (typeof onSaved === 'function') return Promise.resolve(onSaved(res, res.profile)).then(finish, function () { return finish(); });
              return finish();
            }).catch(function (err) {
              errMsg.textContent = (err && err.message) || tr(ctx, 'dock.ai.saveFailed', 'Failed to save profile');
              return false;
            });
          },
        },
      ],
    });
  }

  function openDeleteProfileModal(doc, modalContainer, ctx, profile, llmState, opts) {
    var bound = getBoundFeatures(profile, llmState && llmState.bindings);
    var body = el(doc, 'div', 'dock-modal-stack');
    if (bound.length > 0) {
      body.appendChild(el(doc, 'p', '', tr(ctx, 'dock.ai.deleteBoundWarn', 'This profile is currently used by the following features. Deleting it will safely pause them:')));
      var ul = el(doc, 'ul', 'dock-affected-list');
      bound.forEach(function (k) { ul.appendChild(el(doc, 'li', '', featureDisplayName(ctx, k))); });
      body.appendChild(ul);
    } else {
      body.appendChild(el(doc, 'p', '', tr(ctx, 'dock.ai.deleteConfirm', 'Delete this LLM profile? This action cannot be undone.')));
    }
    body.appendChild(el(doc, 'div', 'dock-muted', (profile.name || profile.id || '') + (profile.baseUrl ? ' (' + profile.baseUrl + ')' : '')));
    var errMsg = el(doc, 'div', 'dock-form-error');
    body.appendChild(errMsg);

    return openDockModal(doc, modalContainer, ctx, {
      title: tr(ctx, 'dock.ai.deleteProfileTitle', 'Delete LLM Profile'),
      body: body,
      actions: [
        { label: tr(ctx, 'dock.common.cancel', 'Cancel'), onClick: function (close) { close(); } },
        {
          label: bound.length > 0 ? tr(ctx, 'dock.ai.pauseAndDelete', 'Pause Features & Delete') : tr(ctx, 'dock.common.delete', 'Delete'),
          danger: true,
          onClick: function (close) {
            errMsg.textContent = '';
            return invokeDock(ctx, 'llm-delete-profile', { id: profile.id }).then(function (res) {
              if (res && res.ok) {
                if (Array.isArray(res.pausedBindings) && res.pausedBindings.indexOf('thought') >= 0) setCfg(ctx, 'thoughtTranslate', 'off');
                close();
                if (opts && typeof opts.onStateChange === 'function') opts.onStateChange(res.state, { action: 'delete', res: res });
                notify(ctx, tr(ctx, 'dock.ai.profileDeleted', 'Profile deleted'), 'ok');
                return true;
              }
              var msg = (res && res.error) || tr(ctx, 'dock.ai.deleteFailed', 'Delete failed');
              errMsg.textContent = msg;
              notify(ctx, msg, 'error');
              return false;
            }).catch(function (err) {
              var msg = (err && err.message) || tr(ctx, 'dock.ai.deleteFailed', 'Delete failed');
              errMsg.textContent = msg;
              notify(ctx, msg, 'error');
              return false;
            });
          },
        },
      ],
    });
  }

  function renderProfilesGroup(container, ctx, llmState, opts) {
    if (!container) return;
    var doc = getDoc(container, ctx);
    if (!doc) return;

    var cfgOpts = opts && typeof opts === 'object' ? opts : {};
    var state = llmState && typeof llmState === 'object' ? llmState : { profiles: [], bindings: {} };
    var profiles = Array.isArray(state.profiles) ? state.profiles : [];
    var bindings = state.bindings && typeof state.bindings === 'object' ? state.bindings : {};
    var isStale = typeof cfgOpts.isStale === 'function' ? cfgOpts.isStale : function () { return false; };
    var testStatusById = cfgOpts.testStatusById || container.__agDockTestStatus || (container.__agDockTestStatus = {});
    var modalContainer = cfgOpts.modalContainer || container;

    function handleSaved(res) {
      if (typeof cfgOpts.onStateChange === 'function') return cfgOpts.onStateChange(res && res.state, { action: 'save', res: res });
      if (res && res.state) renderProfilesGroup(container, ctx, res.state, cfgOpts);
      return null;
    }

    clearNode(container);
    var head = el(doc, 'div', 'dock-card-head');
    head.appendChild(el(doc, 'h3', 'dock-card-title', tr(ctx, 'dock.ai.profilesTitle', 'Unified LLM Profile Center')));
    var addBtn = el(doc, 'button', 'dock-btn dock-btn-primary', tr(ctx, 'dock.ai.addProfile', '+ Add Profile'), {
      type: 'button', 'data-dock-action': 'llm-add-profile',
    });
    addBtn.addEventListener('click', function () { openProfileModal(ctx, null, handleSaved, { container: modalContainer }); });
    head.appendChild(addBtn);
    container.appendChild(head);

    var body = el(doc, 'div', 'dock-card-body');
    var listEl = el(doc, 'div', 'profile-list');
    if (!profiles.length) {
      listEl.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.ai.noProfiles', 'No LLM profiles configured yet. Add one to enable AI translation or prompt suggestions.')));
      body.appendChild(listEl);
      container.appendChild(body);
      return;
    }

    profiles.forEach(function (p) {
      var card = el(doc, 'div', 'dock-profile-item', '', { 'data-profile-id': p.id });
      var top = el(doc, 'div', 'dock-profile-head');
      var titleBox = el(doc, 'div', 'dock-profile-title');
      titleBox.appendChild(el(doc, 'strong', '', p.name || p.id));
      titleBox.appendChild(el(doc, 'span', 'dock-badge', PROTOCOL_LABELS[p.protocol] || p.protocol || 'openai-compat'));

      var acts = el(doc, 'div', 'dock-profile-actions');
      var testBtn = el(doc, 'button', 'dock-btn dock-btn-sm', tr(ctx, 'dock.ai.test', 'Test'), { type: 'button', 'data-dock-action': 'llm-test-profile', 'data-profile-id': p.id });
      var editBtn = el(doc, 'button', 'dock-btn dock-btn-sm', tr(ctx, 'dock.common.edit', 'Edit'), { type: 'button', 'data-dock-action': 'llm-edit-profile', 'data-profile-id': p.id });
      var delBtn = el(doc, 'button', 'dock-btn dock-btn-sm dock-btn-danger', tr(ctx, 'dock.common.delete', 'Delete'), { type: 'button', 'data-dock-action': 'llm-delete-profile', 'data-profile-id': p.id });
      appendAll(acts, [testBtn, editBtn, delBtn]);
      appendAll(top, [titleBox, acts]);

      var meta = el(doc, 'div', 'dock-profile-meta');
      meta.appendChild(el(doc, 'span', 'dock-mono', p.baseUrl || '-'));
      if (p.defaultModel) meta.appendChild(el(doc, 'span', 'dock-badge-subtle', p.defaultModel));
      meta.appendChild(el(doc, 'span', 'dock-badge-key', p.hasApiKey ? (p.apiKey || '****') : tr(ctx, 'dock.ai.noKey', 'No Key')));

      var usageRow = el(doc, 'div', 'dock-profile-badges');
      getBoundFeatures(p, bindings).forEach(function (fk) {
        usageRow.appendChild(el(doc, 'span', 'dock-badge dock-badge-active', featureDisplayName(ctx, fk)));
      });

      var testInline = el(doc, 'div', 'dock-inline-status', '', { 'data-profile-test-status': p.id });
      if (testStatusById[p.id]) {
        testInline.textContent = testStatusById[p.id].text;
        testInline.className = 'dock-inline-status ' + (testStatusById[p.id].ok ? 'is-ok' : 'is-err');
      }

      testBtn.addEventListener('click', function () {
        testBtn.disabled = true;
        testInline.className = 'dock-inline-status';
        testInline.textContent = tr(ctx, 'dock.ai.testing', 'Testing...');
        invokeDock(ctx, 'llm-test-profile', { id: p.id }).then(function (r) {
          if (isStale()) return;
          testBtn.disabled = false;
          var ms = r && typeof r.latencyMs === 'number' ? r.latencyMs + 'ms' : '';
          if (r && r.ok) {
            var okTxt = tr(ctx, 'dock.ai.testOk', 'Connected') + (ms ? ' (' + ms + ')' : '');
            testStatusById[p.id] = { ok: true, text: okTxt };
            testInline.className = 'dock-inline-status is-ok';
            testInline.textContent = okTxt;
            notify(ctx, (p.name || p.id) + ': ' + okTxt, 'ok');
          } else {
            var errTxt = (r && r.error) || tr(ctx, 'dock.ai.testFailed', 'Connection failed');
            testStatusById[p.id] = { ok: false, text: errTxt + (ms ? ' (' + ms + ')' : '') };
            testInline.className = 'dock-inline-status is-err';
            testInline.textContent = testStatusById[p.id].text;
            notify(ctx, (p.name || p.id) + ': ' + errTxt, 'error');
          }
        }).catch(function () { if (!isStale()) testBtn.disabled = false; });
      });

      editBtn.addEventListener('click', function () { openProfileModal(ctx, p, handleSaved, { container: modalContainer }); });
      delBtn.addEventListener('click', function () { openDeleteProfileModal(doc, modalContainer, ctx, p, state, cfgOpts); });

      appendAll(card, [top, meta, usageRow.childNodes.length ? usageRow : null, testInline]);
      listEl.appendChild(card);
    });

    body.appendChild(listEl);
    container.appendChild(body);
  }

  return Object.freeze({ renderProfilesGroup: renderProfilesGroup, openProfileModal: openProfileModal });
});
