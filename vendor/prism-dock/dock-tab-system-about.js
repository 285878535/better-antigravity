// Obsidian Prism 右侧棱镜侧边栏 — 系统页签「关于与扩展」子模块（模块控管、DLC、版本更新、致谢与卸载）
(function (root, factory) {
  'use strict';
  var api = factory();
  var g = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : {});
  g.__agPrismDockSystemAbout = api;
  if (typeof window !== 'undefined' && window && window !== g) {
    window.__agPrismDockSystemAbout = api;
  }
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var MODULE_NAMES = {
    appearance: ['dock.mod.appearance', 'Appearance'],
    workspace: ['dock.mod.workspace', 'Workspace'],
    system: ['dock.mod.system', 'System'],
    wallpaper: ['dock.mod.wallpaper', 'Wallpaper'],
    mascot: ['dock.mod.mascot', 'Mascot'],
    ai: ['dock.mod.ai', 'AI'],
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
        var k = keys[i], v = attrs[k];
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    return node;
  }

  function clearNode(node) {
    if (!node) return;
    if (typeof node.replaceChildren === 'function') node.replaceChildren();
    else while (node.firstChild) node.removeChild(node.firstChild);
  }

  function appendAll(parent, items) {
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
    var cfg = getCfg(ctx);
    try { cfg[key] = value; } catch (_e) {}
    if (ctx && typeof ctx.setSetting === 'function') return Promise.resolve(ctx.setSetting(key, value));
    if (ctx && typeof ctx.updateSetting === 'function') return Promise.resolve(ctx.updateSetting(key, value));
    if (ctx && typeof ctx.saveSetting === 'function') return Promise.resolve(ctx.saveSetting(key, value));
    if (ctx && typeof ctx.patchConfig === 'function') {
      var p = {}; p[key] = value;
      return Promise.resolve(ctx.patchConfig(p));
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && typeof g.__agPrismSetting === 'function') {
        g.__agPrismSetting(JSON.stringify({ key: key, value: value }));
      }
    } catch (_e2) {}
    return Promise.resolve({ ok: true });
  }

  function invokeBridge(ctx, ctxFn, winKey, errCode, action, payload) {
    if (ctx && typeof ctx[ctxFn] === 'function') {
      return Promise.resolve().then(function () { return ctx[ctxFn](action, payload || {}); });
    }
    try {
      var g = typeof window !== 'undefined' ? window : globalThis;
      if (g && g[winKey] && typeof g[winKey].call === 'function') {
        return Promise.resolve(g[winKey].call(action, payload || {}));
      }
    } catch (_e) {}
    return Promise.resolve({ ok: false, error: errCode });
  }

  function invokeDock(ctx, action, payload) {
    return invokeBridge(ctx, 'callDock', '__agPrismDockBridge', 'dock_bridge_unavailable', action, payload);
  }

  function invokeRepo(ctx, action, payload) {
    return invokeBridge(ctx, 'callRepo', '__agPrismRepoBridge', 'repo_bridge_unavailable', action, payload);
  }

  function notify(ctx, msg, tone) {
    if (!msg) return;
    if (ctx && typeof ctx.toast === 'function') { ctx.toast(msg, tone || 'info'); return; }
    if (ctx && typeof ctx.showToast === 'function') { ctx.showToast(msg, tone || 'info'); return; }
  }

  function formatKb(bytes) {
    var n = Number(bytes) || 0;
    return n <= 0 ? '0 KB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function makeSwitch(doc, checked, ariaLabel, onToggle, attrs) {
    var btn = el(doc, 'button', 'dock-switch' + (checked ? ' is-on' : ''), '', Object.assign({
      type: 'button', role: 'switch',
      'aria-checked': checked ? 'true' : 'false',
      'aria-label': ariaLabel || '',
    }, attrs || {}));
    btn.appendChild(el(doc, 'span', 'dock-switch-thumb'));
    btn.addEventListener('click', function () {
      var cur = btn.getAttribute('aria-checked') === 'true';
      if (typeof onToggle === 'function') onToggle(!cur, btn);
    });
    return btn;
  }

  function setSwitchState(btn, checked) {
    btn.setAttribute('aria-checked', checked ? 'true' : 'false');
    if (checked) btn.classList.add('is-on');
    else btn.classList.remove('is-on');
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
          onClick: function (shellClose) {
            if (a === primaryAct) confirmedByAction = true;
            var reset = function () { confirmedByAction = false; };
            var res;
            try {
              res = typeof a.onClick === 'function' ? a.onClick(shellClose || closeProxy) : (shellClose || closeProxy)();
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
    (opts.actions || []).forEach(function (a) {
      var cls = 'dock-btn' + (a.danger ? ' dock-btn-danger' : a.primary ? ' dock-btn-primary' : '');
      var btn = el(doc, 'button', cls, a.label, { type: 'button' });
      btn.addEventListener('click', function () {
        if (typeof a.onClick === 'function') a.onClick(close);
        else close();
      });
      foot.appendChild(btn);
    });
    appendAll(dialog, [head, bodyWrap, foot]);
    backdrop.appendChild(dialog);
    (container || doc.body || doc.documentElement).appendChild(backdrop);
    return { close: close };
  }

  function renderAbout(container, ctx) {
    if (!container) return;
    var doc = getDoc(container, ctx);
    if (!doc) return;

    var seq = (Number(container.__agDockSysAboutSeq) || 0) + 1;
    container.__agDockSysAboutSeq = seq;
    var stateObj = (ctx && ctx.state) || {};
    var isStale = function () {
      return container.__agDockSysAboutSeq !== seq || (stateObj.activeSubtab && stateObj.activeSubtab !== 'about');
    };

    clearNode(container);
    var cfg = getCfg(ctx);

    // 1) 模块与页签控管 (#prism-dock-section-modules)
    var shouldFlash = stateObj.highlightSection === 'modules';
    var modCard = el(doc, 'section', 'dock-card' + (shouldFlash ? ' is-highlight-flash' : ''), '', {
      id: 'prism-dock-section-modules', 'data-dock-section': 'modules',
    });
    modCard.appendChild(el(doc, 'h3', 'dock-card-title', tr(ctx, 'dock.sys.modulesTitle', 'Module & Tab Control')));
    var modList = el(doc, 'div', 'dock-module-list');
    modList.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.sys.loadingModules', 'Loading module overhead...')));
    modCard.appendChild(modList);
    container.appendChild(modCard);
    if (shouldFlash && typeof modCard.scrollIntoView === 'function') {
      try { modCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_e) {}
    }

    invokeDock(ctx, 'module-overhead', {}).then(function (r) {
      if (isStale()) return;
      clearNode(modList);
      var mods = r && Array.isArray(r.modules) ? r.modules : [];
      if (!mods.length) {
        modList.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.sys.noModules', 'Module metadata unavailable.')));
        return;
      }
      mods.forEach(function (m) {
        var row = el(doc, 'div', 'module-row', '', { 'data-module-id': m.id });
        var left = el(doc, 'div', 'dock-row-info');
        var namePair = MODULE_NAMES[m.id];
        var displayName = namePair ? tr(ctx, namePair[0], namePair[1]) : m.id;
        var deps = Array.isArray(m.hostDependencies) ? m.hostDependencies : [];
        var metaLine = el(doc, 'div', 'dock-module-meta');
        appendAll(metaLine, [
          el(doc, 'strong', '', displayName),
          el(doc, 'span', 'dock-badge', formatKb(m.totalBudgetBytes)),
          el(doc, 'span', 'dock-badge-subtle', deps.length + ' ' + tr(ctx, 'dock.sys.deps', 'deps'), { title: deps.join(', ') }),
        ]);
        left.appendChild(metaLine);
        row.appendChild(left);

        if (!m.removable || m.tier === 'core') {
          row.appendChild(el(doc, 'span', 'dock-badge dock-badge-core', tr(ctx, 'dock.sys.coreLocked', 'Core · Locked')));
        } else {
          var sw = makeSwitch(doc, Boolean(m.enabled), displayName, function (next, btn) {
            btn.disabled = true;
            invokeDock(ctx, next ? 'module-enable' : 'module-disable', { moduleId: m.id }).then(function (res) {
              if (isStale()) return;
              btn.disabled = false;
              if (res && res.ok) {
                setSwitchState(btn, next);
                notify(ctx, displayName + ': ' + (next ? tr(ctx, 'dock.common.enabled', 'Enabled') : tr(ctx, 'dock.common.disabled', 'Disabled')), 'ok');
                if (ctx && typeof ctx.refresh === 'function') {
                  ctx.refresh(res.config && typeof res.config === 'object' ? { config: res.config } : undefined);
                } else if (ctx && typeof ctx.rerender === 'function') {
                  ctx.rerender();
                }
              } else {
                notify(ctx, (res && res.error) || tr(ctx, 'dock.sys.moduleToggleFail', 'Action failed'), 'error');
              }
            }).catch(function () { if (!isStale()) btn.disabled = false; });
          }, { 'data-dock-action': 'module-toggle', 'data-module-id': m.id });
          row.appendChild(sw);
        }
        modList.appendChild(row);
      });
    }).catch(function () {});

    // 2) 可下载扩展内容 (DLC)
    var dlcCard = el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'dlc' });
    var dlcHead = el(doc, 'div', 'dock-row');
    dlcHead.appendChild(el(doc, 'h3', 'dock-card-title', tr(ctx, 'dock.sys.dlcTitle', 'Downloadable Content (DLC)')));
    var showDlc = cfg.showDownloadableContent !== false;
    var dlcSw = makeSwitch(doc, showDlc, tr(ctx, 'dock.sys.showDlc', 'Show Downloadable Content'), function (next, btn) {
      showDlc = next;
      setSwitchState(btn, next);
      setCfg(ctx, 'showDownloadableContent', next);
      refreshDlc(next);
    }, { 'data-dock-setting': 'showDownloadableContent' });
    dlcHead.appendChild(dlcSw);
    var dlcHintText = tr(
      ctx,
      'dock.sys.showDlcHint',
      'Optional theme and feature packs load on demand. Turn off to stay strictly local with zero catalog checks.'
    );
    var dlcSoftHint = (ctx && typeof ctx.el === 'function')
      ? ctx.el('p', { class: 'dock-muted dock-dlc-soft-hint', 'data-dock-hint': 'showDownloadableContent' }, dlcHintText)
      : el(doc, 'p', 'dock-muted dock-dlc-soft-hint', dlcHintText, { 'data-dock-hint': 'showDownloadableContent' });
    var dlcBody = el(doc, 'div', 'dock-dlc-body');

    // 离线导入 .prism-dlc.zip
    var offRow = el(doc, 'div', 'dock-inline-group dock-dlc-offline');
    var zipInp = el(doc, 'input', 'dock-input', '', {
      type: 'text', 'data-dock-field': 'dlcZipPath', placeholder: tr(ctx, 'dock.sys.dlcZipPh', 'Path to .prism-dlc.zip'),
    });
    var zipBtn = el(doc, 'button', 'dock-btn dock-btn-sm', tr(ctx, 'dock.sys.importZip', 'Offline Import .prism-dlc.zip'), {
      type: 'button', 'data-dock-action': 'dlc-import-zip',
    });
    zipBtn.addEventListener('click', function () {
      var p = String(zipInp.value || '').trim();
      if (!p) { notify(ctx, tr(ctx, 'dock.sys.dlcZipEmpty', 'Enter a .prism-dlc.zip path first'), 'warn'); return; }
      zipBtn.disabled = true;
      invokeDock(ctx, 'dlc-import-zip', { zipPath: p }).then(function (r) {
        zipBtn.disabled = false;
        if (r && r.ok) {
          zipInp.value = '';
          notify(ctx, tr(ctx, 'dock.sys.dlcImported', 'DLC package imported'), 'ok');
          refreshDlc(showDlc);
        } else {
          notify(ctx, (r && r.error) || tr(ctx, 'dock.sys.dlcImportFail', 'Offline import failed'), 'warn');
        }
      }).catch(function () { zipBtn.disabled = false; });
    });
    appendAll(offRow, [zipInp, zipBtn]);
    appendAll(dlcCard, [dlcHead, dlcSoftHint, dlcBody, offRow]);
    container.appendChild(dlcCard);

    function renderDlcRow(pack, isInstalled) {
      var row = el(doc, 'div', 'dock-row dock-dlc-row', '', { 'data-dlc-id': pack.id });
      var info = el(doc, 'div', 'dock-row-info');
      info.appendChild(el(doc, 'strong', '', (pack.name || pack.id) + (pack.version ? ' v' + pack.version : '')));
      var subText = isInstalled
        ? [pack.license, formatKb(pack.sizeBytes)].filter(Boolean).join(' · ')
        : (pack.description || pack.license || '');
      info.appendChild(el(doc, 'span', 'dock-muted', subText));
      var btn = el(
        doc, 'button',
        'dock-btn dock-btn-sm ' + (isInstalled ? 'dock-btn-danger' : 'dock-btn-primary'),
        isInstalled ? tr(ctx, 'dock.sys.uninstall', 'Uninstall') : tr(ctx, 'dock.sys.install', 'Install'),
        { type: 'button', 'data-dock-action': isInstalled ? 'dlc-uninstall' : 'dlc-install', 'data-dlc-id': pack.id }
      );
      btn.addEventListener('click', function () {
        btn.disabled = true;
        var act = isInstalled ? 'dlc-uninstall' : 'dlc-install';
        var payload = isInstalled ? { packId: pack.id } : { packId: pack.id, packMeta: pack };
        invokeDock(ctx, act, payload).then(function (res) {
          btn.disabled = false;
          var okMsg = isInstalled ? tr(ctx, 'dock.sys.dlcRemoved', 'DLC uninstalled') : tr(ctx, 'dock.sys.dlcInstalledToast', 'DLC installed');
          var failMsg = isInstalled ? tr(ctx, 'dock.sys.dlcRemoveFail', 'Uninstall failed') : tr(ctx, 'dock.sys.dlcInstallFail', 'Install failed');
          notify(ctx, res && res.ok ? okMsg : ((res && res.error) || failMsg), res && res.ok ? 'ok' : 'warn');
          refreshDlc(showDlc);
        }).catch(function () { btn.disabled = false; });
      });
      appendAll(row, [info, btn]);
      return row;
    }

    function refreshDlc(showRemote) {
      invokeDock(ctx, 'dlc-state', { showDownloadableContent: showRemote }).then(function (r) {
        if (isStale()) return;
        clearNode(dlcBody);
        var installed = r && Array.isArray(r.installed) ? r.installed : [];
        var allPacks = r && Array.isArray(r.packs) ? r.packs : [];
        var available = showRemote ? allPacks.filter(function (p) { return !p.installed; }) : [];

        if (installed.length) {
          dlcBody.appendChild(el(doc, 'div', 'dock-section-sub', tr(ctx, 'dock.sys.dlcInstalled', 'Installed')));
          installed.forEach(function (pack) { dlcBody.appendChild(renderDlcRow(pack, true)); });
        }
        if (showRemote) {
          if (available.length) {
            dlcBody.appendChild(el(doc, 'div', 'dock-section-sub', tr(ctx, 'dock.sys.dlcAvailable', 'Available')));
            available.forEach(function (pack) { dlcBody.appendChild(renderDlcRow(pack, false)); });
          } else {
            var quietMsg = r && r.offline
              ? tr(ctx, 'dock.sys.dlcOfflineQuiet', 'Offline or catalog unreachable. You can still import .prism-dlc.zip below.')
              : tr(ctx, 'dock.sys.dlcNoneQuiet', 'No additional remote DLC packs available right now.');
            dlcBody.appendChild(el(doc, 'p', 'dock-muted', quietMsg));
          }
        } else if (!installed.length) {
          dlcBody.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.sys.dlcHiddenQuiet', 'Remote DLC catalog is hidden. Offline import remains available.')));
        }
      }).catch(function () {
        if (isStale()) return;
        clearNode(dlcBody);
        dlcBody.appendChild(el(doc, 'p', 'dock-muted', tr(ctx, 'dock.sys.dlcOfflineQuiet', 'Offline or catalog unreachable. You can still import .prism-dlc.zip below.')));
      });
    }
    refreshDlc(showDlc);

    // 3) 版本、更新与开源致谢
    var aboutCard = el(doc, 'section', 'dock-card', '', { 'data-dock-section': 'about-version' });
    var verRow = el(doc, 'div', 'dock-row');
    verRow.appendChild(el(doc, 'h3', 'dock-card-title', tr(ctx, 'dock.sys.aboutTitle', 'Version, Update & Acknowledgements')));
    var verText = (ctx && ctx.version) || stateObj.version || (typeof globalThis !== 'undefined' && globalThis.__agPrism && globalThis.__agPrism.version) || '1.0.9';
    verRow.appendChild(el(doc, 'span', 'dock-badge', 'v' + String(verText).replace(/^v/i, '')));
    aboutCard.appendChild(verRow);

    // 更新行（标记 data-ag-prism-managed-hide='update'）
    var updRow = el(doc, 'div', 'dock-row', '', { 'data-ag-prism-managed-hide': 'update' });
    var updStatus = el(doc, 'span', 'dock-muted', tr(ctx, 'dock.sys.updateIdle', 'Check for plugin updates'));
    var updBtns = el(doc, 'div', 'dock-btn-row');
    var checkUpdBtn = el(doc, 'button', 'dock-btn dock-btn-sm', tr(ctx, 'dock.sys.checkUpdate', 'Check Update'), {
      type: 'button', 'data-dock-action': 'check-update',
    });
    var applyUpdBtn = el(doc, 'button', 'dock-btn dock-btn-sm dock-btn-primary', tr(ctx, 'dock.sys.applyUpdate', 'Apply Update'), {
      type: 'button', 'data-dock-action': 'apply-update',
    });
    checkUpdBtn.addEventListener('click', function () {
      checkUpdBtn.disabled = true;
      updStatus.textContent = tr(ctx, 'dock.sys.checkingUpdate', 'Checking...');
      invokeRepo(ctx, 'check-update', { force: true, manual: true }).then(function (r) {
        checkUpdBtn.disabled = false;
        if (r && r.ok) {
          updStatus.textContent = r.hasUpdate || r.updateAvailable
            ? tr(ctx, 'dock.sys.updateAvailable', 'Update available') + (r.latestVersion ? ': v' + r.latestVersion : '')
            : tr(ctx, 'dock.sys.upToDate', 'Up to date');
        } else {
          updStatus.textContent = (r && r.error) || tr(ctx, 'dock.sys.updateCheckFail', 'Update check unavailable');
        }
      }).catch(function () { checkUpdBtn.disabled = false; });
    });
    applyUpdBtn.addEventListener('click', function () {
      applyUpdBtn.disabled = true;
      invokeRepo(ctx, 'apply-update', { confirm: true }).then(function (r) {
        applyUpdBtn.disabled = false;
        notify(ctx, r && r.ok ? tr(ctx, 'dock.sys.updateApplied', 'Update applied') : ((r && r.error) || tr(ctx, 'dock.sys.updateApplyFail', 'Update failed')), r && r.ok ? 'ok' : 'warn');
      }).catch(function () { applyUpdBtn.disabled = false; });
    });
    appendAll(updBtns, [checkUpdBtn, applyUpdBtn]);
    appendAll(updRow, [updStatus, updBtns]);
    aboutCard.appendChild(updRow);

    // 常驻原生设置入口
    var nativeRow = el(doc, 'div', 'dock-row');
    nativeRow.appendChild(el(doc, 'span', 'dock-row-label', tr(ctx, 'dock.sys.hostSettings', 'Antigravity Native Settings')));
    var nativeBtn = el(doc, 'button', 'dock-btn dock-btn-sm', tr(ctx, 'dock.ai.openNativeSettings', 'Open Antigravity Native Settings'), {
      type: 'button', 'data-dock-action': 'host-bridge-open-settings',
    });
    nativeBtn.addEventListener('click', function () {
      invokeDock(ctx, 'host-bridge-open-settings', {}).then(function (r) {
        if (!r || !r.ok) notify(ctx, tr(ctx, 'dock.ai.openSettingsUnavailable', 'Could not locate native settings trigger'), 'warn');
      });
    });
    nativeRow.appendChild(nativeBtn);
    aboutCard.appendChild(nativeRow);

    // 开源致谢（显式署名 RMvdesi/prism-periodic-console GPL-3.0）
    var ackBox = el(doc, 'div', 'dock-ack-box', '', { 'data-dock-section': 'acknowledgements' });
    ackBox.appendChild(el(doc, 'div', 'dock-section-sub', tr(ctx, 'dock.sys.ackTitle', 'Open Source Acknowledgements')));
    ackBox.appendChild(el(doc, 'p', 'dock-muted', 'Obsidian Prism (GPL-3.0-only) · Periodic Console upstream: RMvdesi/prism-periodic-console (GPL-3.0)'));
    aboutCard.appendChild(ackBox);

    // 低调卸载按钮（标记 data-ag-prism-managed-hide='uninstall'）
    var uninstWrap = el(doc, 'div', 'dock-footer-quiet', '', { 'data-ag-prism-managed-hide': 'uninstall' });
    var uninstBtn = el(doc, 'button', 'dock-btn dock-btn-quiet dock-btn-danger', tr(ctx, 'dock.sys.uninstallPlugin', 'Uninstall Plugin'), {
      type: 'button', 'data-dock-action': 'uninstall-plugin',
    });
    uninstBtn.addEventListener('click', function () {
      var errEl = el(doc, 'div', 'dock-form-error');
      var body = appendAll(el(doc, 'div', 'dock-modal-stack'), [
        el(doc, 'p', '', tr(ctx, 'dock.sys.uninstallWarn', 'Uninstall Obsidian Prism from Antigravity? Your local backups will not be touched unless purged manually.')),
        errEl,
      ]);
      openDockModal(doc, container, ctx, {
        title: tr(ctx, 'dock.sys.uninstallPlugin', 'Uninstall Plugin'),
        body: body,
        actions: [
          { label: tr(ctx, 'dock.common.cancel', 'Cancel'), onClick: function (close) { close(); } },
          {
            label: tr(ctx, 'dock.sys.uninstallConfirm', 'Confirm Uninstall'),
            danger: true,
            onClick: function (close) {
              errEl.textContent = '';
              return invokeRepo(ctx, 'uninstall', { confirm: true }).then(function (r) {
                if (r && r.ok) {
                  close();
                  notify(ctx, tr(ctx, 'dock.sys.uninstallDone', 'Uninstall scheduled'), 'ok');
                  return true;
                }
                var msg = (r && r.error) || tr(ctx, 'dock.sys.uninstallFail', 'Uninstall failed');
                errEl.textContent = msg;
                notify(ctx, msg, 'error');
                return false;
              }).catch(function (err) {
                var msg = (err && err.message) || tr(ctx, 'dock.sys.uninstallFail', 'Uninstall failed');
                errEl.textContent = msg;
                notify(ctx, msg, 'error');
                return false;
              });
            },
          },
        ],
      });
    });
    uninstWrap.appendChild(uninstBtn);
    aboutCard.appendChild(uninstWrap);

    container.appendChild(aboutCard);
  }

  function getAboutSearchItems(ctx) {
    return [
      { id: 'sys-modules', tab: 'system', subtab: 'about', section: 'modules', label: tr(ctx, 'dock.sys.modulesTitle', 'Module & Tab Control'), keywords: 'module tab enable disable overhead budget core locked' },
      { id: 'sys-dlc', tab: 'system', subtab: 'about', section: 'dlc', label: tr(ctx, 'dock.sys.dlcTitle', 'Downloadable Content (DLC)'), keywords: 'dlc theme pack install uninstall offline zip showDownloadableContent' },
      { id: 'sys-about', tab: 'system', subtab: 'about', section: 'about-version', label: tr(ctx, 'dock.sys.aboutTitle', 'Version & Acknowledgements'), keywords: 'version native settings acknowledgements periodic console gpl' },
      { id: 'sys-check-update', tab: 'system', subtab: 'about', section: 'about-version', label: tr(ctx, 'dock.sys.checkUpdate', 'Check Update'), keywords: 'update check apply upgrade latest version', managedHide: 'update' },
      { id: 'sys-uninstall', tab: 'system', subtab: 'about', section: 'about-version', label: tr(ctx, 'dock.sys.uninstallPlugin', 'Uninstall Plugin'), keywords: 'uninstall remove plugin', managedHide: 'uninstall' },
    ];
  }

  return Object.freeze({ renderAbout: renderAbout, getAboutSearchItems: getAboutSearchItems });
});
