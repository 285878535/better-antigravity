// Obsidian Prism Prism Dock 桥接层（i18n、DOM 构造、RPC 桥接、弹窗/提示、幽灵滑块与主题解析）
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismDockBridges = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismDockBridges = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const isObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const isFn = (v) => typeof v === 'function';
  const ct = (id) => { if (id) try { clearTimeout(id); } catch {} };
  const defWin = (w) => w || (typeof window !== 'undefined' && window ? window : G);
  const defDoc = (d, w) => d || defWin(w)?.document || (typeof document !== 'undefined' ? document : null);

  // 26 键最小英文兜底（主词典由 dock-i18n-cjk.js / dock-i18n-latin.js 覆盖全 9 语种，0 汉字）
  const SHELL_KEYS = [
    'dockTitle', 'dockTriggerTooltip', 'tabAppearance', 'tabWallpaper', 'tabWorkspace', 'tabMascot',
    'tabAi', 'tabSystem', 'railAddTooltip', 'actToggleTheme', 'actPin', 'actUnpin', 'actPeek', 'actClose',
    'searchPlaceholder', 'searchClear', 'modifiedPill', 'modifiedFilterEmpty', 'searchNoMatch',
    'searchDisabledModule', 'btnReenableModule', 'btnResetDefault', 'confirmCancel', 'confirmOk',
    'statusOffline', 'statusSaved',
  ];
  const EN_FALLBACK = 'Prism Dock|Toggle Prism Dock|Appearance|Wallpaper|Workspace|Mascot|AI|System|Enable optional modules|Toggle light / dark theme|Pin dock|Unpin dock|Hold to peek|Close dock|Search all settings...|Clear search|{n} mod|No modified settings yet|No matching settings found|Matches live in a disabled module|Re-enable module|Reset default|Cancel|Confirm|Daemon offline; unavailable|Saved and applied live'.split('|');
  const SHELL_IDX = Object.freeze(Object.fromEntries(SHELL_KEYS.map((k, i) => [k, i])));

  // 子模块历史命名空间键名 -> dock-i18n 权威键名映射（零重复存盘，9 语实时生效）
  const KEY_ALIASES = Object.freeze({
    'wallpaper.worldCaustics': 'wpWorldCaustics', 'wallpaper.worldBlinds': 'wpWorldBlinds',
    'wallpaper.worldMica': 'wpWorldMica', 'wallpaper.worldFacets': 'wpWorldFacets',
    'wallpaper.worldMeridian': 'wpWorldMeridian', 'wallpaper.subtabGallery': 'wpSubGallery',
    'wallpaper.subtabOptics': 'wpSubOptics', 'wallpaper.directorMood': 'wpOpticsMood',
    'wallpaper.moodAuto': 'wpMoodAuto', 'wallpaper.moodEditorial': 'wpMoodEditorial',
    'wallpaper.moodFocus': 'wpMoodFocus', 'wallpaper.moodImmersive': 'wpMoodImmersive',
    'wallpaper.stage': 'wpOpticsStage', 'wallpaper.stageMelt': 'wpStageMelt',
    'wallpaper.stageIsland': 'wpStageIsland', 'wallpaper.stageAperture': 'wpStageAperture',
    'wallpaper.opacity': 'wpOpacity', 'wallpaper.blurPx': 'wpBlur',
    'wallpaper.dimOverlay': 'wpDim', 'wallpaper.convOverlay': 'wpConvOverlay',
    'wallpaper.scale': 'wpScale', 'wallpaper.sat': 'wpSaturation',
    'wallpaper.fit': 'wpFit', 'wallpaper.fitCover': 'wpFitCover',
    'wallpaper.fitContain': 'wpFitContain', 'wallpaper.pauseOnBlur': 'wpPauseBlur',
    'dock.common.cancel': 'confirmCancel', 'dock.common.off': 'aiThoughtOff',
    'dock.ai.hostBridgeTitle': 'aiHostBridgeTitle', 'dock.ai.showThinking': 'aiShowThinking',
    'dock.ai.bridgeFallbackHint': 'aiBridgeFallback', 'dock.ai.openNativeSettings': 'aiOpenNativeSettings',
    'dock.ai.profilesTitle': 'aiProfilesTitle', 'dock.ai.addProfile': 'aiProfileAdd',
    'dock.ai.addProfileModal': 'aiProfileAdd', 'dock.ai.noProfiles': 'aiProfileEmpty',
    'dock.ai.profileName': 'aiProfileName', 'dock.ai.protocol': 'aiProfileProtocol',
    'dock.ai.baseUrl': 'aiProfileBaseUrl', 'dock.ai.apiKey': 'aiProfileApiKey',
    'dock.ai.leaveBlankKeep': 'aiProfileApiKeyKeep', 'dock.ai.keepKeyPh': 'aiProfileApiKeyKeep',
    'dock.ai.defaultModel': 'aiProfileDefaultModel', 'dock.ai.timeoutMs': 'aiProfileTimeout',
    'dock.ai.useProxy': 'aiProfileUseProxy', 'dock.ai.test': 'aiProfileTest',
    'dock.ai.testing': 'aiProfileTesting', 'dock.ai.testOk': 'aiProfileTestOk',
    'dock.ai.testFailed': 'aiProfileTestFail', 'dock.ai.deleteBoundWarn': 'aiProfileInUseWarn',
    'dock.ai.thoughtTranslator': 'aiThoughtTitle', 'dock.ai.machine': 'aiThoughtMachine',
    'dock.ai.aiMode': 'aiThoughtLlm', 'dock.ai.thoughtTrigger': 'aiThoughtTrigger',
    'dock.ai.thoughtView': 'aiThoughtView', 'dock.ai.promptSuggester': 'aiSuggesterTitle',
    'dock.ai.boundProfile': 'aiBindProfile', 'dock.ai.selectProfile': 'aiSelectProfile',
    'dock.ai.createFirstProfile': 'aiQuickAddProfile', 'dock.ai.modelOverrideFold': 'aiModelOverride',
    'dock.ai.modelOverridePh': 'aiModelOverrideHint', 'dock.ai.disableTitle': 'aiDisableTitle',
    'dock.ai.disableDesc': 'aiDisableDesc', 'dock.ai.disableTab': 'aiDisableBtn',
    'dock.ai.disableConfirm': 'aiDisableBtn', 'dock.ai.clearCacheOpt': 'aiDisableClearCache',
    'dock.ai.clearKeysOpt': 'aiDisableClearKeys',
    'dock.sys.subManage': 'sysSubManage', 'dock.sys.subAbout': 'sysSubAbout',
    'dock.sys.langTitle': 'sysGrpLang', 'dock.sys.language': 'sysLanguage',
    'dock.sys.hostLoc': 'sysHostLoc', 'dock.sys.proxyTitle': 'sysGrpProxy',
    'dock.sys.storageTitle': 'sysGrpStorage', 'dock.sys.autoArchive': 'sysAutoArchive',
    'dock.sys.archiveNow': 'sysArchiveNow', 'dock.sys.openDir': 'sysOpenArchiveDir',
    'dock.sys.snapshotsTitle': 'sysSnapshotsTitle', 'dock.sys.createSnapshot': 'sysSnapshotCreate',
    'dock.sys.previewRestore': 'sysSnapshotRestore', 'dock.sys.previewRestoreTitle': 'sysSnapshotDiffTitle',
    'dock.sys.noSnapshots': 'sysSnapshotEmpty', 'dock.sys.exportCfg': 'sysExportConfig',
    'dock.sys.importCfg': 'sysImportConfig', 'dock.sys.resetDefaults': 'sysResetAll',
    'dock.sys.advTitle': 'sysAdvTitle', 'dock.sys.pollInterval': 'sysPollInterval',
    'dock.sys.modulesTitle': 'sysModulesTitle', 'dock.sys.coreLocked': 'sysModuleCoreBadge',
    'dock.sys.deps': 'sysModuleDepsLabel', 'dock.sys.dlcTitle': 'sysDlcTitle',
    'dock.sys.showDlc': 'sysShowDlc', 'dock.sys.importZip': 'sysDlcImportZip',
    'dock.sys.dlcOfflineQuiet': 'sysDlcOfflineEmpty', 'dock.sys.aboutTitle': 'sysAboutTitle',
    'dock.sys.checkUpdate': 'sysCheckUpdate', 'dock.sys.hostSettings': 'sysOpenNativeSettings',
    'dock.sys.ackTitle': 'sysAckTitle', 'dock.sys.uninstallPlugin': 'sysUninstallBtn',
    'dock.sys.uninstallWarn': 'sysUninstallConfirm', 'dock.sys.uninstallConfirm': 'sysUninstallBtn',
    'dock.mod.appearance': 'tabAppearance', 'dock.mod.wallpaper': 'tabWallpaper',
    'dock.mod.workspace': 'tabWorkspace', 'dock.mod.mascot': 'tabMascot',
    'dock.mod.ai': 'tabAi', 'dock.mod.system': 'tabSystem',
    'dock.mascot.disableTitle': 'masDisableTitle', 'dock.mascot.disableBody': 'masDisableDesc',
    'dock.mascot.clearCache': 'masDisableClearCache', 'dock.mascot.disableConfirm': 'masDisableBtn',
    'dock.mascot.disableSuccess': 'masDisableOk', 'dock.wallpaper.disablePrompt': 'wpDisableDesc',
    'dock.wallpaper.disableFail': 'statusOffline', 'dock.ai.enablePrompt': 'aiEnablePrompt',
    'dock.ai.disabledHint': 'aiDisabledHint', 'dock.system.firstRunHint': 'sysFirstRunHint',
    'dock.system.about.firstRunHint': 'sysFirstRunHint',
  });

  const COMMON_9LOC = Object.freeze({
    'dock.common.auto': ['自动', '自動', 'Auto', '自動', '자동', 'Auto', 'Auto', 'Auto', 'Oto'],
    'dock.common.on': ['开启', '開啟', 'On', 'オン', '켜짐', 'Activado', 'Actif', 'Ein', 'Acik'],
    'dock.common.save': ['保存', '儲存', 'Save', '保存', '저장', 'Guardar', 'Enregistrer', 'Speichern', 'Kaydet'],
    'dock.common.edit': ['编辑', '編輯', 'Edit', '編集', '편집', 'Editar', 'Modifier', 'Bearbeiten', 'Duzenle'],
    'dock.common.delete': ['删除', '刪除', 'Delete', '削除', '삭제', 'Eliminar', 'Supprimer', 'Loschen', 'Sil'],
    'dock.common.enabled': ['已启用', '已啟用', 'Enabled', '有効', '활성화됨', 'Activado', 'Active', 'Aktiviert', 'Etkin'],
    'dock.common.disabled': ['已停用', '已停用', 'Disabled', '無効', '비활성화됨', 'Desactivado', 'Desactive', 'Deaktiviert', 'Devre disi'],
    'dock.sys.install': ['安装', '安裝', 'Install', '導入', '설치', 'Instalar', 'Installer', 'Installieren', 'Yukle'],
    'dock.sys.uninstall': ['卸载', '卸載', 'Uninstall', '削除', '제거', 'Desinstalar', 'Desinstaller', 'Deinstallieren', 'Kaldir'],
    'dock.sys.channelStable': ['稳定版', '穩定版', 'Stable', '安定版', '안정판', 'Estable', 'Stable', 'Stabil', 'Kararli'],
    'dock.sys.channelBeta': ['测试版', '測試版', 'Beta', 'ベータ', '베타', 'Beta', 'Beta', 'Beta', 'Beta'],
  });
  const LOC_COL = { 'zh-CN': 0, 'zh-TW': 1, en: 2, ja: 3, ko: 4, es: 5, fr: 6, de: 7, tr: 8 };

  function normalizeLang(raw, doc, win) {
    const w = defWin(win), d = defDoc(doc, w);
    const norm = G.__agCsI18nCore?.normalizeLanguage || w?.__agCsI18nCore?.normalizeLanguage;
    const cand = raw && raw !== 'auto' ? raw : (d?.documentElement?.getAttribute?.('lang') || w?.navigator?.language || 'zh-CN');
    if (isFn(norm)) return norm(cand, 'zh-CN');
    const s = String(cand || '').trim().toLowerCase().replace(/_/g, '-');
    for (const c of ['en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']) if (s === c || s.startsWith(c + '-')) return c;
    return /^zh-(?:tw|hk|hant)/.test(s) ? 'zh-TW' : 'zh-CN';
  }

  function resolveLang(cfgOrState, doc, win) {
    const raw = isObj(cfgOrState) ? (cfgOrState.language || cfgOrState.lang || cfgOrState.config?.language || cfgOrState.config?.lang || '') : cfgOrState;
    return normalizeLang(raw, doc, win);
  }

  function createTranslator(state, opts = {}) {
    return function t(key, varsOrFb) {
      const w = defWin(opts.win), d = defDoc(opts.doc, w);
      const lang = (typeof state === 'string' ? normalizeLang(state, d, w) : (state?.lang || resolveLang(state?.config || state, d, w))) || 'zh-CN';
      const vars = isObj(varsOrFb) ? varsOrFb : null;
      const fb = typeof varsOrFb === 'string' ? varsOrFb : null;
      const ext = G.__agPrismDockI18n || w?.__agPrismDockI18n;
      const resolvedKey = KEY_ALIASES[key] || key;
      let raw = null;
      if (COMMON_9LOC[key]) raw = COMMON_9LOC[key][LOC_COL[lang] ?? 2];
      if (!raw && ext) {
        if (typeof ext.packs?.[lang]?.[resolvedKey] === 'string' && ext.packs[lang][resolvedKey]) raw = ext.packs[lang][resolvedKey];
        else if (isFn(ext.t)) raw = ext.t(lang, resolvedKey, vars);
        else if (isFn(ext)) raw = ext(lang, resolvedKey, vars);
        else if (typeof ext.dict?.[lang]?.[resolvedKey] === 'string') raw = ext.dict[lang][resolvedKey];
        else if (typeof ext[lang]?.[resolvedKey] === 'string') raw = ext[lang][resolvedKey];
      }
      if (typeof raw !== 'string' || !raw || raw === resolvedKey) {
        const idx = SHELL_IDX[resolvedKey];
        raw = idx !== undefined ? EN_FALLBACK[idx] : (ext?.packs?.en?.[resolvedKey] || ext?.dict?.en?.[resolvedKey] || null);
      }
      if (typeof raw !== 'string' || !raw) {
        const loc = G.__agCsLocales || w?.__agCsLocales;
        const ui = isFn(loc?.getUiStrings) ? loc.getUiStrings(lang) : loc?.[lang];
        if (typeof ui?.[key] === 'string') raw = ui[key];
      }
      let out = typeof raw === 'string' && raw ? raw : (fb !== null ? fb : String(key || ''));
      if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v ?? ''));
      return out;
    };
  }

  const DIRECT_PROPS = new Set(['value', 'checked', 'disabled', 'selected', 'hidden', 'type', 'placeholder', 'title']);
  const BOOL_ATTRS = new Set(['disabled', 'hidden', 'checked']);

  function createEl(doc) {
    const appendSafe = (parent, child, d) => {
      if (child == null || typeof child === 'boolean') return;
      if (Array.isArray(child)) { for (const c of child) appendSafe(parent, c, d); }
      else if (typeof child === 'string' || typeof child === 'number') parent.appendChild(d.createTextNode(String(child)));
      else if (child.nodeType) parent.appendChild(child);
    };
    return function el(tag, attrs, ...children) {
      const d = defDoc(doc), node = d.createElement(tag);
      if (isObj(attrs)) {
        for (const [k, v] of Object.entries(attrs)) {
          if (v === undefined || v === null || v === false) continue;
          if (k === 'class' || k === 'className') node.className = String(v);
          else if (k === 'text' || k === 'textContent') node.textContent = String(v);
          else if (k === 'style' && node.style) {
            if (typeof v === 'string') node.style.cssText = v;
            else if (isObj(v)) for (const [sk, sv] of Object.entries(v)) if (sv != null) node.style[sk] = String(sv);
          } else if (k === 'dataset' && isObj(v)) {
            for (const [dk, dv] of Object.entries(v)) if (dv != null) node.setAttribute('data-' + dk.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), String(dv));
          } else if (k.startsWith('on') && isFn(v)) {
            node.addEventListener(k.slice(2).toLowerCase(), v);
          } else if (DIRECT_PROPS.has(k)) {
            node[k] = v;
            if (v === true && BOOL_ATTRS.has(k)) node.setAttribute(k, '');
          } else node.setAttribute(k, v === true ? '' : String(v));
        }
      }
      for (const ch of children) appendSafe(node, ch, d);
      return node;
    };
  }

  function createPendingRpc(getRawFn, resolveKey, bridgeKey, win, timeoutMs = 15000) {
    let seq = 1;
    const pending = new Map();
    const prev = isFn(win?.[resolveKey]) ? win[resolveKey] : null;
    function resolve(id, resp) {
      const e = pending.get(Number(id));
      if (!e) return prev ? Boolean(prev(id, resp)) : false;
      pending.delete(Number(id)); ct(e.timer);
      e.resolve(isObj(resp) ? resp : { ok: false, error: 'invalid_response' });
      return true;
    }
    function call(action, payload) {
      const fn = getRawFn();
      if (!isFn(fn)) return Promise.resolve({ ok: false, offline: true, action, error: 'bridge_offline' });
      const id = seq++;
      const ms = Number.isFinite(Number(payload?.timeoutMs)) ? Math.max(1000, Number(payload.timeoutMs)) : timeoutMs;
      return new Promise((res) => {
        const timer = setTimeout(() => { if (pending.delete(id)) res({ ok: false, timeout: true, action, error: 'rpc_timeout' }); }, ms);
        pending.set(id, { resolve: res, timer });
        try {
          const r = fn(JSON.stringify({ id, action, payload: isObj(payload) ? payload : {} }));
          if (r && isFn(r.then)) r.then((v) => resolve(id, v), (err) => resolve(id, { ok: false, action, error: String(err?.message || err) }));
        } catch (err) { resolve(id, { ok: false, action, error: String(err?.message || err) }); }
      });
    }
    function dispose() {
      for (const [id, e] of pending.entries()) { pending.delete(id); ct(e.timer); try { e.resolve({ ok: false, offline: true, error: 'bridge_disposed' }); } catch {} }
    }
    const bridge = { call, resolve, isOnline: () => isFn(getRawFn()), dispose };
    if (win) { try { if (resolveKey) win[resolveKey] = resolve; if (bridgeKey && !win[bridgeKey]) win[bridgeKey] = bridge; } catch {} }
    return bridge;
  }

  const rpcBuckets = new WeakMap();
  function getBucket(win) {
    const target = defWin(win);
    let b = rpcBuckets.get(target);
    if (!b) { b = { dock: null, wp: null, repo: null }; rpcBuckets.set(target, b); }
    return { target, b };
  }

  function ensureDockBridge(win) {
    const { target, b } = getBucket(win);
    if (!b.dock) b.dock = createPendingRpc(() => target?.__agPrismDockCall, '__agPrismDockResolve', '__agPrismDockBridge', target, 15000);
    if (target) { try { if (!isFn(target.__agPrismDockResolve)) target.__agPrismDockResolve = b.dock.resolve; if (!target.__agPrismDockBridge) target.__agPrismDockBridge = b.dock; } catch {} }
    return b.dock;
  }

  function callDock(action, payload = {}, win) {
    const { target } = getBucket(win), rpc = ensureDockBridge(target), ext = target?.__agPrismDockBridge;
    return ext && ext !== rpc && isFn(ext.call) ? Promise.resolve(ext.call(action, payload)) : rpc.call(action, payload);
  }

  function callWallpaper(action, payload = {}, win) {
    const { target, b } = getBucket(win), ext = target?.__agPrismWallpaperBridge || G.__agPrismWallpaperBridge;
    if (ext && isFn(ext.call)) return Promise.resolve(ext.call(action, payload));
    if (!b.wp) b.wp = createPendingRpc(() => target?.__agPrismWallpaperCall, '__agPrismWallpaperResolve', null, target, 20000);
    return b.wp.call(action, payload);
  }

  const AGY_MANAGED_BLOCKED_REPO_ACTIONS = new Set([
    'update', 'uninstall', 'update-status', 'check-update', 'apply-update', 'pull', 'sync', 'status',
  ]);

  function isAgyDockManaged(win, stateOrOpts) {
    const target = defWin(win);
    const doc = target?.document || (typeof document !== 'undefined' ? document : null);
    return Boolean(
      stateOrOpts?.agyDockManaged ||
      target?.__agPrismAgyDockManaged ||
      G.__agPrismAgyDockManaged ||
      doc?.documentElement?.getAttribute?.('data-agy-dock') === '1' ||
      target?.__agPrismDock?.getState?.()?.agyDockManaged
    );
  }

  function callRepo(action, payload = {}, win, stateOrOpts = null) {
    const act = String(action || '');
    if (AGY_MANAGED_BLOCKED_REPO_ACTIONS.has(act) && isAgyDockManaged(win, stateOrOpts)) {
      return Promise.resolve({ ok: false, managedByAgyDock: true, error: 'Managed by Antigravity Dock' });
    }
    const { target, b } = getBucket(win), ext = target?.__agPrismRepoBridge || G.__agPrismRepoBridge;
    const arg = isObj(payload) ? { ...payload, action: act } : { action: act };
    if (isFn(ext)) return Promise.resolve(ext(arg));
    if (ext && isFn(ext.call)) return Promise.resolve(ext.call(arg));
    if (!b.repo) b.repo = createPendingRpc(() => target?.__agPrismRepoCall, '__agPrismRepoResolve', null, target, 15000);
    return b.repo.call(act, payload);
  }

  function disposeWindowRpcs(win) {
    const b = rpcBuckets.get(defWin(win));
    if (b) { b.dock?.dispose?.(); b.wp?.dispose?.(); b.repo?.dispose?.(); }
  }

  const activeModals = new WeakMap();
  const hasOpenModal = (layer) => Boolean(layer && activeModals.has(layer));
  function closeModal(layer) {
    if (!layer) return;
    const fn = activeModals.get(layer);
    if (fn) { activeModals.delete(layer); try { fn(); } catch {} }
    layer.replaceChildren?.(); layer.hidden = true;
  }

  function openModal(a, b, c = {}) {
    const isLayer = Boolean(a && (a.nodeType || isFn(a.appendChild)));
    const layer = isLayer ? a : a?.modalLayer;
    const rawOpts = isLayer ? b : a;
    const cfg = isLayer ? (c || {}) : (b || {});
    if (!layer || cfg.isDestroyed?.()) return Promise.resolve(false);
    const el = isFn(cfg.el) ? cfg.el : createEl(cfg.doc || layer.ownerDocument);
    const t = isFn(cfg.t) ? cfg.t : createTranslator(cfg.state || {});
    const isCustomRender = isFn(rawOpts);
    const opts = isCustomRender ? {} : (rawOpts || {});
    closeModal(layer);
    let cancelFn = () => {};
    const promise = new Promise((resolve) => {
      let done = false;
      let busy = false;
      const finish = (ok, invokeCancel) => {
        if (done) return;
        done = true;
        if (activeModals.get(layer) === cancel) activeModals.delete(layer);
        layer.replaceChildren?.();
        layer.hidden = true;
        if (invokeCancel && isFn(opts.onCancel)) { try { opts.onCancel(); } catch {} }
        if (isFn(opts.onClose) && (!invokeCancel || opts.onClose !== opts.onCancel)) { try { opts.onClose(); } catch {} }
        resolve(Boolean(ok));
      };
      const cancel = () => finish(false, true);
      const closeFromCaller = (ok = true) => finish(Boolean(ok), false);
      cancelFn = cancel;
      activeModals.set(layer, cancel);

      const errBox = el('div', { class: 'dock-modal-error dock-inline-status is-err', role: 'alert', hidden: true });
      const showErr = (msg) => { errBox.textContent = String(msg || 'Action failed'); errBox.hidden = false; };
      const clearErr = () => { errBox.textContent = ''; errBox.hidden = true; };

      let card;
      if (isCustomRender) {
        card = el('div', { class: 'dock-modal-card', role: 'dialog', 'aria-modal': 'true' });
        try { rawOpts(card, closeFromCaller); } catch (err) { showErr(err?.message || err); card.appendChild(errBox); }
      } else {
        const body = opts.content?.nodeType ? opts.content : el('div', { class: 'dock-modal-body' }, String(opts.body || ''));
        let actionsRow;
        if (Array.isArray(opts.actions) && opts.actions.length > 0) {
          actionsRow = el('div', { class: 'dock-modal-actions' });
          const actionBtns = [];
          const setBtnsDisabled = (flag) => { for (const b of actionBtns) b.disabled = flag; };
          for (const act of opts.actions) {
            if (!isObj(act)) continue;
            const v = act.variant || act.tone || (act.danger ? 'danger' : act.primary ? 'primary' : '');
            const cls = v === 'danger' ? 'dock-btn is-danger' : v === 'primary' ? 'dock-btn is-primary' : 'dock-btn';
            const btn = el('button', {
              type: 'button',
              class: cls,
              onClick: async () => {
                if (done || busy) return;
                if (!isFn(act.onClick)) {
                  const isPos = v === 'primary' || v === 'danger';
                  finish(isPos, !isPos);
                  return;
                }
                busy = true;
                setBtnsDisabled(true);
                clearErr();
                try {
                  const r = await act.onClick(closeFromCaller);
                  if (r === false) return;
                } catch (err) {
                  showErr(err?.message || err);
                } finally {
                  busy = false;
                  if (!done) setBtnsDisabled(false);
                }
              },
            }, String(act.label || ''));
            actionBtns.push(btn);
            actionsRow.appendChild(btn);
          }
        } else {
          let okBtn = null;
          const runConfirm = async () => {
            if (done || busy) return;
            if (!isFn(opts.onConfirm)) { finish(true, false); return; }
            busy = true;
            clearErr();
            if (okBtn) okBtn.disabled = true;
            try {
              const r = await opts.onConfirm(closeFromCaller);
              if (done) return;
              if (r === false) {
                busy = false;
                if (okBtn) okBtn.disabled = false;
                return;
              }
              finish(true, false);
            } catch (err) {
              busy = false;
              if (okBtn) okBtn.disabled = false;
              showErr(err?.message || err);
            }
          };
          okBtn = el('button', {
            type: 'button',
            class: opts.danger ? 'dock-btn is-danger' : 'dock-btn is-primary',
            onClick: runConfirm,
          }, opts.confirmText || t('confirmOk'));
          actionsRow = el('div', { class: 'dock-modal-actions' },
            opts.hideCancel ? null : el('button', { type: 'button', class: 'dock-btn', onClick: cancel }, opts.cancelText || t('confirmCancel')),
            okBtn
          );
        }
        card = el('div', { class: 'dock-modal-card', role: 'dialog', 'aria-modal': 'true' },
          opts.title ? el('h3', { class: 'dock-modal-title' }, String(opts.title)) : null,
          body,
          errBox,
          actionsRow
        );
      }
      const bd = el('div', { class: 'dock-modal-backdrop', onClick: (e) => { if (e.target === bd) cancel(); } }, card);
      layer.replaceChildren?.(bd);
      if (!layer.children?.length) layer.appendChild(bd);
      layer.hidden = false;
    });
    promise.close = cancelFn;
    return promise;
  }

  function showToast(a, msg, tone = 'info', helpers = {}) {
    const isLayer = Boolean(a && (a.nodeType || isFn(a.appendChild)));
    const layer = isLayer ? a : a?.toastLayer, text = isLayer ? msg : a?.msg;
    const level = isLayer ? tone : (a?.tone || 'info'), cfg = isLayer ? (helpers || {}) : (a || {});
    if (!layer || cfg.isDestroyed?.()) return null;
    const el = isFn(cfg.el) ? cfg.el : createEl(cfg.doc || layer.ownerDocument);
    const item = el('div', { class: 'dock-toast', 'data-tone': String(level || 'info'), role: 'status' }, String(text || ''));
    layer.appendChild(item);
    const tid = setTimeout(() => { cfg.toastTimers?.delete?.(tid); try { item.remove(); } catch {} }, 2400);
    cfg.toastTimers?.add?.(tid);
    return item;
  }

  // 4px 死区 -> 120ms 激活幽灵透视 -> 松手 180ms 恢复
  function bindGhostSlider(a, b, c, d, e) {
    let dockEl, rowEl, rangeEl, onCommit, h;
    if (isFn(c) || (c === undefined && isObj(d))) { rowEl = a; rangeEl = b; onCommit = c; h = d || {}; dockEl = h.dockEl || null; }
    else { dockEl = a; rowEl = b; rangeEl = c; onCommit = d; h = e || {}; }
    if (!rangeEl || !isFn(rangeEl.addEventListener)) return () => {};
    let active = false, moved = false, ghostOn = false, committed = false, sx = 0, sy = 0, st = 0, rt = 0;
    const timers = h.ghostTimers || new Set();
    const grp = () => (isFn(rowEl?.closest) ? rowEl.closest('.dock-group') : null);
    const clr = () => { ghostOn = false; dockEl?.classList?.remove?.('is-ghosting', 'has-ghost-anchor'); rowEl?.classList?.remove?.('is-ghost-anchor'); grp()?.classList?.remove?.('has-ghost-anchor'); };
    const stop = (id) => { if (id) { ct(id); timers.delete(id); } return 0; };
    const onDown = (ev) => { active = true; moved = false; committed = false; sx = Number(ev?.clientX) || 0; sy = Number(ev?.clientY) || 0; rt = stop(rt); };
    const onMove = (ev) => {
      if (!active || moved) return;
      const dx = (Number(ev?.clientX) || 0) - sx, dy = (Number(ev?.clientY) || 0) - sy;
      if (dx * dx + dy * dy < 16) return;
      moved = true;
      st = setTimeout(() => {
        timers.delete(st); st = 0;
        if (!active || h.isDestroyed?.() || (isFn(h.isOpen) && !h.isOpen())) return;
        ghostOn = true; dockEl?.classList?.add?.('is-ghosting', 'has-ghost-anchor'); rowEl?.classList?.add?.('is-ghost-anchor'); grp()?.classList?.add?.('has-ghost-anchor');
      }, 120);
      timers.add(st);
    };
    const onUp = () => {
      if (!active) return;
      active = false; st = stop(st); committed = true;
      if (isFn(onCommit)) { try { onCommit(rangeEl.value, rangeEl); } catch {} }
      if (ghostOn) { rt = setTimeout(() => { timers.delete(rt); rt = 0; clr(); }, 180); timers.add(rt); }
    };
    const onChange = () => { if (committed) { committed = false; return; } if (isFn(onCommit)) { try { onCommit(rangeEl.value, rangeEl); } catch {} } };
    const evs = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['change', onChange]];
    for (const [ev, fn] of evs) rangeEl.addEventListener(ev, fn);
    const cleanup = () => { active = false; st = stop(st); rt = stop(rt); clr(); for (const [ev, fn] of evs) rangeEl.removeEventListener(ev, fn); };
    h.tabCleanups?.push?.(cleanup);
    return cleanup;
  }

  function renderResetDot(ctx, key, defVal, onReset) {
    const state = ctx?.state || {}, targetDef = defVal !== undefined ? defVal : ctx?.defaultConfig?.[key];
    const cur = state.config?.[key], mod = cur !== undefined && cur !== targetDef;
    const el = isFn(ctx?.el) ? ctx.el : createEl(ctx?.doc), t = isFn(ctx?.t) ? ctx.t : createTranslator(state), lbl = t('btnResetDefault');
    return el('button', {
      type: 'button', class: mod ? 'dock-reset-dot reset-dot-btn is-modified' : 'dock-reset-dot reset-dot-btn', hidden: !mod,
      title: `${lbl}: ${String(targetDef ?? '')}`, 'aria-label': `${lbl} ${key}`, 'data-reset-key': key,
      onClick: (ev) => { ev?.stopPropagation?.(); if (isFn(onReset)) onReset(targetDef, key); else ctx?.patchConfig?.({ [key]: targetDef }); },
    },
      el('span', { class: 'dot-core', 'aria-hidden': 'true' }),
      el('span', { class: 'dot-icon', 'aria-hidden': 'true' }, '\u21ba')
    );
  }

  function resolveHostTheme(doc) {
    const html = doc?.documentElement;
    for (const k of ['data-ag-cs-theme', 'data-theme', 'data-ag-theme-override']) {
      const v = html?.getAttribute?.(k);
      if (v === 'light' || v === 'dark') return v;
    }
    for (const n of [doc?.body, html]) {
      const c = n?.classList; if (!c || !isFn(c.contains)) continue;
      if (c.contains('theme-light') || c.contains('light-theme') || c.contains('light')) return 'light';
      if (c.contains('theme-dark') || c.contains('dark-theme') || c.contains('dark')) return 'dark';
    }
    return 'dark';
  }

  function resolveTheme(cfg, doc) {
    if (cfg?.themeOverride === 'dark' || cfg?.themeOverride === 'light') return cfg.themeOverride;
    return resolveHostTheme(doc);
  }

  function resolveThemeAttrs(cfg = {}, doc, win, initOpts = {}) {
    const w = defWin(win), d = defDoc(doc, w);
    return {
      theme: resolveTheme(cfg, d), lang: resolveLang(cfg, d, w), accent: cfg.accentTone || 'follow',
      darkTone: cfg.palette === 'claude' ? 'warm' : (cfg.palette || 'obsidian'),
      lightPaper: cfg.lightPreset || 'crystal', glass: cfg.performanceMode === 'performance' ? 'solid' : '',
      skin: cfg.themeId === 'lithos-demo' ? 'lithos-demo' : '',
      agyDockManaged: Boolean(initOpts?.agyDockManaged || w?.__agPrismAgyDockManaged || d?.documentElement?.getAttribute?.('data-agy-dock') === '1'),
    };
  }

  const defBridge = ensureDockBridge(defWin());
  if (typeof window !== 'undefined' && window && window !== G) {
    try { if (!isFn(window.__agPrismDockResolve)) window.__agPrismDockResolve = defBridge.resolve; if (!window.__agPrismDockBridge) window.__agPrismDockBridge = defBridge; } catch {}
  }

  return {
    normalizeLang, resolveLang, createTranslator, createEl, callDock, callWallpaper, callRepo,
    openModal, closeModal, hasOpenModal, showToast, bindGhostSlider, renderResetDot, resolveHostTheme,
    resolveTheme, resolveThemeAttrs, ensureDockBridge, disposeWindowRpcs,
  };
});
