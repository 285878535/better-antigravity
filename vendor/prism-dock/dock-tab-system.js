// Obsidian Prism 右侧棱镜侧边栏 — 系统页签（系统管理 / 委托关于与扩展子模块）
(function (root, factory) {
  'use strict';
  var api = factory();
  var g = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {});
  g.__agPrismDockModules = g.__agPrismDockModules || {};
  g.__agPrismDockModules.system = api;
  if (typeof window !== 'undefined' && window && window !== g) window.__agPrismDockModules = g.__agPrismDockModules;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var LANGUAGES = [
    ['auto', 'Auto'], ['zh-CN', '简体中文 (zh-CN)'], ['zh-TW', '繁體中文 (zh-TW)'],
    ['en', 'English (en)'], ['ja', '日本語 (ja)'], ['ko', '한국어 (ko)'],
    ['es', 'Español (es)'], ['fr', 'Français (fr)'], ['de', 'Deutsch (de)'], ['tr', 'Türkçe (tr)'],
  ];

  var SAFE_DEFAULT_RESET = {
    language: 'auto', palette: 'obsidian', themeOverride: 'auto', lightPreset: 'crystal',
    darkAuraStyle: 'prism', motionLevel: 'ultra', performanceMode: 'balanced', targetFps: '180',
    telemetryModule: 'auto', telemetryQuotaMode: 'compact', effortSliderModule: 'auto', effortMemory: 'on',
    periodicModelPicker: 'standard', thoughtTranslate: 'off', thoughtTrigger: 'preload', thoughtView: 'immersive',
    homeLayout: 'studio', homeRipple: true, homeGlow: true, convRipple: 'off', composerRestyle: true,
    placeholderStyle: 'studio', mascot: 'crab', logoInk: 'accent', sidebarRestyle: true, sidebarCompact: false,
    sidebarNavFold: 'off', projectPartitions: 'off', smoothCaret: true, scrollBottomMotion: 'smooth',
    contextMenu: true, accentTone: 'follow', cornerStyle: 'balanced', chatFont: 'default', codeFont: 'default',
    codeLigatures: false, ambientIntensity: '100', darkAura: 'balanced', omniModule: 'on', linkTarget: 'builtin',
    sidebarStudio: 'off', hostLocalization: 'auto', autoUpdate: 'off', updateChannel: 'stable',
    autoArchiveOnExit: false, pollIntervalMs: 2500, themeId: 'classic', showDownloadableContent: true,
    hiddenDockTabs: '', prismDockPinned: false,
  };

  function getDoc(container, ctx) {
    return (ctx && ctx.doc) || (container && container.ownerDocument) || (typeof document !== 'undefined' ? document : null);
  }
  function tr(ctx, key, fb) {
    if (ctx && typeof ctx.t === 'function') {
      try { var v = ctx.t(key, fb); if (typeof v === 'string' && v && v !== key) return v; } catch (_e) {}
    }
    return fb;
  }
  function el(doc, tag, cls, text, attrs) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, String(attrs[k]));
      });
    }
    return node;
  }
  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') node.replaceChildren();
    else while (node.firstChild) node.removeChild(node.firstChild);
  }
  function add(parent, items) {
    for (var i = 0; i < items.length; i += 1) if (items[i]) parent.appendChild(items[i]);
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
    if (ctx) {
      var fn = ctx.setSetting || ctx.updateSetting || ctx.saveSetting;
      if (typeof fn === 'function') return Promise.resolve(fn.call(ctx, key, value));
      if (typeof ctx.patchConfig === 'function') { var p = {}; p[key] = value; return Promise.resolve(ctx.patchConfig(p)); }
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && typeof g.__agPrismSetting === 'function') g.__agPrismSetting(JSON.stringify({ key: key, value: value }));
    } catch (_e2) {}
    return Promise.resolve({ ok: true });
  }
  function callBridge(ctx, ctxFn, winKey, errCode, action, payload) {
    if (ctx && typeof ctx[ctxFn] === 'function') {
      return Promise.resolve().then(function () { return ctx[ctxFn](action, payload || {}); });
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && g[winKey] && typeof g[winKey].call === 'function') return Promise.resolve(g[winKey].call(action, payload || {}));
    } catch (_e) {}
    return Promise.resolve({ ok: false, error: errCode });
  }
  function notify(ctx, msg, tone) {
    if (!msg || !ctx) return;
    var fn = ctx.toast || ctx.showToast;
    if (typeof fn === 'function') fn.call(ctx, msg, tone || 'info');
  }
  function resolveAboutModule() {
    if (typeof globalThis !== 'undefined' && globalThis && globalThis.__agPrismDockSystemAbout) return globalThis.__agPrismDockSystemAbout;
    if (typeof window !== 'undefined' && window && window.__agPrismDockSystemAbout) return window.__agPrismDockSystemAbout;
    if (typeof module === 'object' && typeof require === 'function') {
      try {
        var mod = require('./dock-tab-system-about.js');
        if (mod && typeof mod.renderAbout === 'function') return mod;
      } catch (_e) {}
    }
    return null;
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
        title: opts.title || '', body: opts.body, content: opts.body, actions: wrapped, onClose: opts.onClose,
        confirmText: primaryAct ? primaryAct.label : undefined,
        cancelText: cancelAct ? cancelAct.label : undefined,
        danger: Boolean(primaryAct && primaryAct.danger),
        onConfirm: function () {
          if (!confirmedByAction && primaryAct && typeof primaryAct.onClick === 'function') {
            return primaryAct.onClick(closeProxy);
          }
          return true;
        },
        onCancel: opts.onClose,
      });
      return handle;
    }
    var bd = el(doc, 'div', 'dock-modal-backdrop', '', { role: 'dialog', 'aria-modal': 'true' });
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      if (bd.parentNode) bd.parentNode.removeChild(bd);
      if (typeof opts.onClose === 'function') opts.onClose();
    }
    var xBtn = el(doc, 'button', 'dock-btn dock-btn-ghost', 'x', { type: 'button', 'aria-label': 'Close' });
    xBtn.addEventListener('click', close);
    var foot = el(doc, 'div', 'dock-modal-actions');
    (opts.actions || []).forEach(function (a) {
      var btn = el(doc, 'button', 'dock-btn' + (a.danger ? ' dock-btn-danger' : a.primary ? ' dock-btn-primary' : ''), a.label, { type: 'button' });
      btn.addEventListener('click', function () { if (typeof a.onClick === 'function') a.onClick(close); else close(); });
      foot.appendChild(btn);
    });
    var bw = el(doc, 'div', 'dock-modal-body');
    if (opts.body) bw.appendChild(opts.body);
    bd.appendChild(add(el(doc, 'div', 'dock-modal'), [
      add(el(doc, 'div', 'dock-modal-head'), [el(doc, 'h4', 'dock-modal-title', opts.title || ''), xBtn]),
      bw, foot,
    ]));
    (container || doc.body || doc.documentElement).appendChild(bd);
    return { close: close };
  }

  function makeSwitch(doc, checked, ariaLabel, onToggle, attrs) {
    var btn = el(doc, 'button', 'dock-switch' + (checked ? ' is-on' : ''), '', Object.assign({
      type: 'button', role: 'switch', 'aria-checked': checked ? 'true' : 'false', 'aria-label': ariaLabel || '',
    }, attrs || {}));
    btn.appendChild(el(doc, 'span', 'dock-switch-thumb'));
    btn.addEventListener('click', function () {
      var next = btn.getAttribute('aria-checked') !== 'true';
      btn.setAttribute('aria-checked', next ? 'true' : 'false');
      if (next) btn.classList.add('is-on');
      else btn.classList.remove('is-on');
      if (typeof onToggle === 'function') onToggle(next, btn);
    });
    return btn;
  }

  function makeSegment(doc, options, value, onChange, attrKey) {
    var wrap = el(doc, 'div', 'dock-segment', '', { role: 'radiogroup', 'data-dock-setting': attrKey || '' });
    options.forEach(function (opt) {
      var active = opt.value === value;
      var btn = el(doc, 'button', 'dock-seg-btn' + (active ? ' is-active' : ''), opt.label, {
        type: 'button', role: 'radio', 'aria-checked': active ? 'true' : 'false', 'data-value': opt.value,
      });
      btn.addEventListener('click', function () {
        if (opt.value === value) return;
        value = opt.value;
        for (var i = 0; i < wrap.children.length; i += 1) {
          var sel = wrap.children[i].getAttribute('data-value') === value;
          wrap.children[i].setAttribute('aria-checked', sel ? 'true' : 'false');
          if (sel) wrap.children[i].classList.add('is-active');
          else wrap.children[i].classList.remove('is-active');
        }
        if (typeof onChange === 'function') onChange(value);
      });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  function makeBtn(doc, label, action, extraCls, extraAttrs) {
    return el(doc, 'button', 'dock-btn dock-btn-sm' + (extraCls ? ' ' + extraCls : ''), label, Object.assign({
      type: 'button', 'data-dock-action': action,
    }, extraAttrs || {}));
  }
  function makeRow(doc, labelText, control, stacked, ctrlKey) {
    var attrs = ctrlKey ? { 'data-prism-control': ctrlKey } : null;
    return add(el(doc, 'div', stacked ? 'dock-row is-stacked' : 'dock-row', '', attrs), [el(doc, 'span', 'dock-row-label', labelText), control]);
  }
  function formatSnapTime(iso, ts) {
    if (iso && typeof iso === 'string') return iso.replace('T', ' ').slice(0, 19);
    if (ts) { try { return new Date(ts).toISOString().replace('T', ' ').slice(0, 19); } catch (_e) {} }
    return '';
  }
  function copyOrDownloadJson(doc, text, fileName) {
    var copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).catch(function () {});
        copied = true;
      }
    } catch (_e) {}
    try {
      if (typeof Blob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        var url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        var a = doc.createElement('a');
        a.href = url;
        a.download = fileName;
        if (doc.body && typeof a.click === 'function') { doc.body.appendChild(a); a.click(); doc.body.removeChild(a); }
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_e2) {} }, 1500);
        return true;
      }
    } catch (_e3) {}
    return copied;
  }

  // === 子页签 1：系统管理 ===
  function renderManagePane(paneHost, container, doc, ctx, stateObj, isStale) {
    clearNode(paneHost);
    var cfg = getCfg(ctx);
    var s = function (k, fb) { return tr(ctx, 'dock.sys.' + k, fb); };
    var cm = function (k, fb) { return tr(ctx, 'dock.common.' + k, fb); };
    var dock = function (a, p) { return callBridge(ctx, 'callDock', '__agPrismDockBridge', 'dock_bridge_unavailable', a, p); };
    var repo = function (a, p) { return callBridge(ctx, 'callRepo', '__agPrismRepoBridge', 'repo_bridge_unavailable', a, p); };
    var say = function (m, tn) { notify(ctx, m, tn); };
    var syncAfterConfig = function (r) {
      if (ctx && typeof ctx.refresh === 'function') {
        ctx.refresh(r && r.config && typeof r.config === 'object' ? { config: r.config } : undefined);
      } else if (ctx && typeof ctx.rerender === 'function') {
        ctx.rerender();
      }
    };
    var cancelAct = { label: cm('cancel', 'Cancel'), onClick: function (close) { close(); } };

    // 1) 语言与宿主本地化
    var langSel = el(doc, 'select', 'dock-input', '', { 'data-dock-setting': 'language' });
    var curLang = cfg.language || cfg.lang || 'auto';
    LANGUAGES.forEach(function (pair) {
      var o = el(doc, 'option', '', pair[1], { value: pair[0] });
      if (curLang === pair[0]) o.selected = true;
      langSel.appendChild(o);
    });
    langSel.addEventListener('change', function () {
      setCfg(ctx, 'language', langSel.value);
      say(s('langUpdated', 'Language preference saved'), 'ok');
    });
    var hostLocSeg = makeSegment(doc, [
      { value: 'auto', label: cm('auto', 'Auto') },
      { value: 'on', label: cm('on', 'On') },
      { value: 'off', label: cm('off', 'Off') },
    ], cfg.hostLocalization || 'auto', function (v) { setCfg(ctx, 'hostLocalization', v); }, 'hostLocalization');
    paneHost.appendChild(add(el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'language' }), [
      el(doc, 'h3', 'dock-card-title', s('langTitle', 'Language')),
      makeRow(doc, s('language', 'Display Language'), langSel, false, 'language'),
      makeRow(doc, s('hostLoc', 'App UI Language Sync'), hostLocSeg, true, 'hostLocalization'),
    ]));

    // 2) 网络与代理（紧凑折叠摘要）
    var followLbl = s('proxyFollowSystem', 'System');
    var directLbl = s('proxyDirect', 'Direct');
    var proxyBadge = el(doc, 'span', 'dock-badge', followLbl);
    var proxyModeSel = el(doc, 'select', 'dock-input', '', { 'data-dock-field': 'proxyMode' });
    [['system', followLbl], ['direct', directLbl], ['custom', s('proxyCustom', 'Custom Proxy')]].forEach(function (pair) {
      proxyModeSel.appendChild(el(doc, 'option', '', pair[1], { value: pair[0] }));
    });
    var proxyUrlInp = el(doc, 'input', 'dock-input', '', { type: 'text', 'data-dock-field': 'proxyUrl', placeholder: 'http://127.0.0.1:7890' });
    var proxySaveBtn = makeBtn(doc, cm('save', 'Save'), 'proxy-save');
    proxySaveBtn.addEventListener('click', function () {
      var mode = proxyModeSel.value || 'system';
      var url = String(proxyUrlInp.value || '').trim();
      proxyBadge.textContent = mode === 'custom' && url ? url : mode === 'direct' ? directLbl : followLbl;
      repo('proxy-set', { mode: mode, url: url }).then(function (r) {
        say(r && r.ok ? s('proxySaved', 'Proxy updated') : s('proxyLocalHint', 'Proxy noted'), 'info');
      });
    });
    paneHost.appendChild(add(el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'network-proxy' }), [
      add(el(doc, 'details', 'dock-fold'), [
        add(el(doc, 'summary', 'dock-fold-summary'), [el(doc, 'span', 'dock-card-title', s('proxyTitle', 'Network & Proxy')), proxyBadge]),
        add(el(doc, 'div', 'dock-fold-body'), [add(el(doc, 'div', 'dock-inline-group'), [proxyModeSel, proxyUrlInp, proxySaveBtn])]),
      ]),
    ]));
    repo('proxy-status', {}).then(function (r) {
      if (isStale() || stateObj.activeSubtab !== 'manage' || !r || !r.ok) return;
      if (r.mode) proxyModeSel.value = r.mode;
      if (r.url) proxyUrlInp.value = r.url;
      proxyBadge.textContent = r.summary || r.url || followLbl;
    }).catch(function () {});

    // 3) 存储、归档与 5-快照撤销（含 Diff 预览弹窗）
    var autoArchSw = makeSwitch(doc, cfg.autoArchiveOnExit === true, s('autoArchive', 'Auto-Archive on Exit'), function (next) {
      setCfg(ctx, 'autoArchiveOnExit', next);
    }, { 'data-dock-setting': 'autoArchiveOnExit' });
    var archNowBtn = makeBtn(doc, s('archiveNow', 'Archive Now'), 'storage-archive');
    var openDirBtn = makeBtn(doc, s('openDir', 'Open Dir'), 'storage-open-dir');
    archNowBtn.addEventListener('click', function () {
      archNowBtn.disabled = true;
      repo('storage-archive', {}).then(function (r) {
        archNowBtn.disabled = false;
        say(r && r.ok ? s('archiveDone', 'Archive completed') : ((r && r.error) || s('archiveFail', 'Archive failed')), r && r.ok ? 'ok' : 'warn');
      }).catch(function () { archNowBtn.disabled = false; });
    });
    openDirBtn.addEventListener('click', function () {
      repo('storage-open-dir', {}).then(function (r) {
        if (!r || !r.ok) say((r && r.error) || s('openDirFail', 'Could not open archive directory'), 'warn');
      });
    });

    var createSnapBtn = makeBtn(doc, s('createSnapshot', 'Create Snapshot'), 'snapshot-create', 'dock-btn-primary');
    var snapListEl = el(doc, 'div', 'dock-snapshot-list');

    function applyAndClose(promise, close, okMsg, failMsg, errEl) {
      if (errEl) errEl.textContent = '';
      return promise.then(function (r) {
        if (r && r.ok) { close(); say(okMsg, 'ok'); syncAfterConfig(r); return true; }
        var msg = (r && r.error) || failMsg;
        if (errEl) errEl.textContent = msg;
        say(msg, 'error');
        return false;
      }).catch(function (err) {
        var msg = (err && err.message) || failMsg;
        if (errEl) errEl.textContent = msg;
        say(msg, 'error');
        return false;
      });
    }

    function openSnapshotDiffModal(snap) {
      dock('snapshot-diff', { id: snap.id }).then(function (r) {
        if (isStale()) return;
        if (!r || !r.ok || !r.diff) { say((r && r.error) || s('diffFailed', 'Failed to compute diff'), 'error'); return; }
        var diff = r.diff;
        var pre = el(doc, 'div', 'dock-diff-box');
        var lines = [];
        (diff.changed || []).forEach(function (c) { lines.push('~ ' + c.key + ': ' + JSON.stringify(c.after) + ' -> ' + JSON.stringify(c.before)); });
        (diff.removed || []).forEach(function (item) { lines.push('+ ' + item.key + ': ' + JSON.stringify(item.value)); });
        (diff.added || []).forEach(function (item) { lines.push('- ' + item.key + ': ' + JSON.stringify(item.value)); });
        if (!lines.length) pre.appendChild(el(doc, 'p', 'dock-muted', s('diffNoChanges', 'No differences from current configuration.')));
        else lines.forEach(function (ln) { pre.appendChild(el(doc, 'div', 'dock-diff-line dock-mono', ln)); });
        var errEl = el(doc, 'div', 'dock-form-error');
        var body = add(el(doc, 'div', 'dock-modal-stack'), [
          el(doc, 'div', 'dock-muted', (snap.reason || 'manual') + ' · ' + formatSnapTime(snap.createdAt, snap.timestampMs)), pre, errEl,
        ]);
        openDockModal(doc, container, ctx, {
          title: s('previewRestoreTitle', 'Preview Diff & Restore'),
          body: body,
          actions: [cancelAct, {
            label: s('restoreConfirm', 'Restore Snapshot'),
            primary: true,
            onClick: function (close) {
              return applyAndClose(dock('snapshot-restore', { id: snap.id }), close, s('restoredToast', 'Configuration restored from snapshot'), s('restoreFail', 'Restore failed'), errEl);
            },
          }],
        });
      });
    }

    function refreshSnapshots() {
      dock('snapshot-list', {}).then(function (r) {
        if (isStale() || stateObj.activeSubtab !== 'manage') return;
        clearNode(snapListEl);
        var list = r && Array.isArray(r.snapshots) ? r.snapshots.slice(0, 5) : [];
        if (!list.length) { snapListEl.appendChild(el(doc, 'p', 'dock-muted', s('noSnapshots', 'No snapshots yet.'))); return; }
        list.forEach(function (snap) {
          var meta = add(el(doc, 'div', 'dock-row-info'), [
            el(doc, 'span', 'dock-row-label', snap.reason || 'manual'),
            el(doc, 'span', 'dock-muted', formatSnapTime(snap.createdAt, snap.timestampMs)),
          ]);
          var btn = makeBtn(doc, s('previewRestore', 'Preview Diff & Restore'), 'snapshot-diff', '', { 'data-snapshot-id': snap.id });
          btn.addEventListener('click', function () { openSnapshotDiffModal(snap); });
          snapListEl.appendChild(add(el(doc, 'div', 'dock-row dock-snapshot-row', '', { 'data-snapshot-id': snap.id }), [meta, btn]));
        });
      }).catch(function () {});
    }

    createSnapBtn.addEventListener('click', function () {
      createSnapBtn.disabled = true;
      dock('snapshot-create', { reason: 'manual' }).then(function (r) {
        createSnapBtn.disabled = false;
        if (r && r.ok) { say(s('snapCreated', 'Snapshot created'), 'ok'); refreshSnapshots(); }
        else say((r && r.error) || s('snapFail', 'Failed to create snapshot'), 'error');
      }).catch(function () { createSnapBtn.disabled = false; });
    });
    refreshSnapshots();

    // 配置 0-Key 导出 / 导入 / 恢复默认
    var exportBtn = makeBtn(doc, s('exportCfg', 'Export Config'), 'config-export');
    var importBtn = makeBtn(doc, s('importCfg', 'Import Config'), 'config-import');
    var resetBtn = makeBtn(doc, s('resetDefaults', 'Reset to Defaults'), 'config-reset', 'dock-btn-danger');

    exportBtn.addEventListener('click', function () {
      dock('config-export', {}).then(function (r) {
        if (!r || !r.ok) { say((r && r.error) || s('exportFail', 'Export failed'), 'error'); return; }
        var text = JSON.stringify({ version: r.version || 1, exportedAt: r.exportedAt || new Date().toISOString(), config: r.config || {} }, null, 2);
        copyOrDownloadJson(doc, text, 'obsidian-prism-config.json');
        say(s('exportedToast', 'Config exported (0 API keys included)'), 'ok');
      });
    });

    importBtn.addEventListener('click', function () {
      var ta = el(doc, 'textarea', 'dock-textarea dock-mono', '', { rows: '8', 'data-dock-field': 'importJson', placeholder: '{"config":{...}}' });
      var err = el(doc, 'div', 'dock-form-error');
      var body = add(el(doc, 'div', 'dock-modal-stack'), [
        el(doc, 'p', 'dock-muted', s('importHint', 'Paste exported Obsidian Prism config JSON below (API keys are ignored).')), ta, err,
      ]);
      openDockModal(doc, container, ctx, {
        title: s('importCfg', 'Import Config'),
        body: body,
        actions: [cancelAct, {
          label: s('importApply', 'Import'),
          primary: true,
          onClick: function (close) {
            var raw = String(ta.value || '').trim();
            if (!raw) { err.textContent = s('importEmpty', 'Please paste JSON first'); return false; }
            err.textContent = '';
            return dock('config-import', { json: raw }).then(function (r) {
              if (r && r.ok) { close(); say(s('importedToast', 'Configuration imported'), 'ok'); syncAfterConfig(r); return true; }
              err.textContent = (r && r.error) || s('importFail', 'Invalid configuration JSON');
              return false;
            }).catch(function (e) {
              err.textContent = (e && e.message) || s('importFail', 'Invalid configuration JSON');
              return false;
            });
          },
        }],
      });
    });

    resetBtn.addEventListener('click', function () {
      var errEl = el(doc, 'div', 'dock-form-error');
      var body = add(el(doc, 'div', 'dock-modal-stack'), [
        el(doc, 'p', '', s('resetWarn', 'Reset Obsidian Prism settings to defaults? A safety snapshot will be created automatically so you can undo.')),
        errEl,
      ]);
      openDockModal(doc, container, ctx, {
        title: s('resetDefaults', 'Reset to Defaults'),
        body: body,
        actions: [cancelAct, {
          label: s('resetConfirm', 'Reset'),
          danger: true,
          onClick: function (close) {
            var p = dock('snapshot-create', { reason: 'before-reset' }).catch(function () {}).then(function () {
              return dock('config-import', { json: JSON.stringify(SAFE_DEFAULT_RESET) });
            });
            return applyAndClose(p, close, s('resetDone', 'Settings reset to defaults'), s('resetFail', 'Reset failed'), errEl);
          },
        }],
      });
    });

    paneHost.appendChild(add(el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'storage-snapshots' }), [
      el(doc, 'h3', 'dock-card-title', s('storageTitle', 'Storage & Archive')),
      makeRow(doc, s('autoArchive', 'Auto-Archive on Exit'), autoArchSw, false, 'autoArchiveOnExit'),
      add(el(doc, 'div', 'dock-btn-row'), [archNowBtn, openDirBtn]),
      add(el(doc, 'div', 'dock-row dock-snap-head'), [el(doc, 'span', 'dock-row-title', s('snapshotsTitle', 'Snapshots')), createSnapBtn]),
      snapListEl,
      add(el(doc, 'div', 'dock-btn-row dock-cfg-ops'), [exportBtn, importBtn, resetBtn]),
    ]));

    // 4) 高级设置折叠区（含 data-ag-prism-managed-hide='update'）
    var pollInp = el(doc, 'input', 'dock-input dock-input-sm', '', {
      type: 'number', min: '500', max: '60000', step: '100', 'data-dock-setting': 'pollIntervalMs',
    });
    pollInp.value = String(Number(cfg.pollIntervalMs) || 2500);
    pollInp.addEventListener('change', function () {
      var n = Math.round(Number(pollInp.value));
      n = Number.isFinite(n) ? Math.max(500, Math.min(60000, n)) : 2500;
      pollInp.value = String(n);
      setCfg(ctx, 'pollIntervalMs', n);
    });
    var autoUpdSw = makeSwitch(doc, cfg.autoUpdate === 'on' || cfg.autoUpdate === true, s('autoUpdate', 'Auto Update'), function (next) {
      setCfg(ctx, 'autoUpdate', next ? 'on' : 'off');
    }, { 'data-dock-setting': 'autoUpdate' });
    var chanSeg = makeSegment(doc, [
      { value: 'stable', label: s('channelStable', 'Stable') },
      { value: 'beta', label: s('channelBeta', 'Beta') },
    ], cfg.updateChannel === 'beta' ? 'beta' : 'stable', function (v) { setCfg(ctx, 'updateChannel', v); }, 'updateChannel');
    var updGroup = add(el(doc, 'div', 'dock-managed-update', '', { 'data-ag-prism-managed-hide': 'update' }), [
      makeRow(doc, s('autoUpdate', 'Auto Update'), autoUpdSw, false, 'autoUpdate'),
      makeRow(doc, s('updateChannel', 'Channel'), chanSeg, true, 'updateChannel'),
    ]);
    paneHost.appendChild(add(el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'engine-advanced' }), [
      add(el(doc, 'details', 'dock-fold'), [
        el(doc, 'summary', 'dock-fold-summary', s('advTitle', 'Advanced')),
        add(el(doc, 'div', 'dock-fold-body'), [makeRow(doc, s('pollInterval', 'Refresh Rate'), pollInp, false, 'pollIntervalMs'), updGroup]),
      ]),
    ]));
  }

  function render(container, ctx) {
    if (!container) return;
    var doc = getDoc(container, ctx);
    if (!doc) return;

    var seq = (Number(container.__agDockSysSeq) || 0) + 1;
    container.__agDockSysSeq = seq;
    var isStale = function () { return container.__agDockSysSeq !== seq; };

    if (ctx && !ctx.state) ctx.state = {};
    var stateObj = (ctx && ctx.state) || {};
    var activeSubtab = stateObj.highlightSection === 'modules' || stateObj.highlightSection === 'showDownloadableContent' || stateObj.highlightSection === 'hiddenDockTabs' ? 'about' : (stateObj.activeSubtab === 'about' ? 'about' : 'manage');
    stateObj.activeSubtab = activeSubtab;

    clearNode(container);
    var subtabBar = el(doc, 'div', 'dock-subtabs', '', { role: 'tablist' });
    var paneHost = el(doc, 'div', 'dock-subtab-pane');
    container.appendChild(add(el(doc, 'div', 'dock-tab-panel dock-tab-system', '', { 'data-dock-tab': 'system' }), [subtabBar, paneHost]));

    var subtabs = [
      { id: 'manage', label: tr(ctx, 'dock.sys.subManage', 'General') },
      { id: 'about', label: tr(ctx, 'dock.sys.subAbout', 'Modules & About') },
    ];
    var subtabBtns = {};

    function renderActivePane() {
      if (activeSubtab === 'about') {
        var aboutMod = resolveAboutModule();
        if (aboutMod && typeof aboutMod.renderAbout === 'function') {
          aboutMod.renderAbout(paneHost, ctx);
        } else {
          clearNode(paneHost);
          paneHost.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.sys.aboutUnavailable', 'About unavailable')));
        }
      } else {
        renderManagePane(paneHost, container, doc, ctx, stateObj, isStale);
      }
    }

    function switchSubtab(id) {
      activeSubtab = id === 'about' ? 'about' : 'manage';
      stateObj.activeSubtab = activeSubtab;
      if (ctx && typeof ctx.onSubtabChange === 'function') ctx.onSubtabChange(activeSubtab);
      subtabs.forEach(function (st) {
        var b = subtabBtns[st.id];
        if (!b) return;
        var active = activeSubtab === st.id;
        b.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active) b.classList.add('is-active');
        else b.classList.remove('is-active');
      });
      renderActivePane();
    }

    subtabs.forEach(function (st) {
      var active = activeSubtab === st.id;
      var btn = el(doc, 'button', 'dock-subtab-btn' + (active ? ' is-active' : ''), st.label, {
        type: 'button', role: 'tab', 'data-subtab': st.id, 'aria-selected': active ? 'true' : 'false',
      });
      btn.addEventListener('click', function () { switchSubtab(st.id); });
      subtabBtns[st.id] = btn;
      subtabBar.appendChild(btn);
    });

    renderActivePane();
  }

  function getSearchItems(ctx) {
    function item(id, subtab, section, k, fb, kw, managedHide, key) {
      var out = { id: id, tab: 'system', subtab: subtab, section: section, label: tr(ctx, 'dock.sys.' + k, fb), keywords: kw };
      if (managedHide) out.managedHide = managedHide;
      if (key) out.key = key;
      return out;
    }
    var manageItems = [
      item('sys-language', 'manage', 'language', 'language', 'Display Language', 'language locale zh en ja ko es fr de tr', '', 'language'),
      item('sys-host-loc', 'manage', 'language', 'hostLoc', 'App UI Language Sync', 'language sync app ui localization', '', 'hostLocalization'),
      item('sys-proxy', 'manage', 'network-proxy', 'proxyTitle', 'Network & Proxy', 'network proxy http system direct'),
      item('sys-storage', 'manage', 'storage-snapshots', 'autoArchive', 'Auto-Archive on Exit', 'storage archive undo snapshot diff restore export import reset', '', 'autoArchiveOnExit'),
      item('sys-advanced', 'manage', 'engine-advanced', 'pollInterval', 'Refresh Rate', 'refresh rate poll interval advanced', '', 'pollIntervalMs'),
      item('sys-update-channel', 'manage', 'engine-advanced', 'autoUpdate', 'Auto Update', 'auto update channel stable beta', 'update', 'autoUpdate'),
      item('sys-channel', 'manage', 'engine-advanced', 'updateChannel', 'Channel', 'update channel stable beta', 'update', 'updateChannel'),
    ];
    var aboutMod = resolveAboutModule();
    var aboutItems = aboutMod && typeof aboutMod.getAboutSearchItems === 'function'
      ? aboutMod.getAboutSearchItems(ctx)
      : [
        item('sys-modules', 'about', 'modules', 'modulesTitle', 'Modules', 'module tab enable disable core', '', 'hiddenDockTabs'),
        item('sys-dlc', 'about', 'dlc', 'dlcTitle', 'Expansion Packs', 'expansion pack theme install uninstall offline zip showDownloadableContent', '', 'showDownloadableContent'),
        item('sys-about', 'about', 'about-version', 'aboutTitle', 'About Obsidian Prism', 'version settings credits periodic console gpl'),
        item('sys-check-update', 'about', 'about-version', 'checkUpdate', 'Check Updates', 'update check apply upgrade latest version', 'update'),
        item('sys-uninstall', 'about', 'about-version', 'uninstallPlugin', 'Uninstall', 'uninstall remove plugin', 'uninstall'),
      ];
    return manageItems.concat(aboutItems);
  }

  return Object.freeze({ id: 'system', render: render, getSearchItems: getSearchItems });
});
