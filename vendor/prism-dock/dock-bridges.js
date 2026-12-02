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
  const SHELL_KEYS = 'dockTitle dockTriggerTooltip tabAppearance tabWallpaper tabWorkspace tabMascot tabAi tabSystem railAddTooltip actToggleTheme actPin actUnpin actPeek actClose searchPlaceholder searchClear modifiedPill modifiedFilterEmpty searchNoMatch searchDisabledModule btnReenableModule btnResetDefault confirmCancel confirmOk statusOffline statusSaved'.split(' ');
  const EN_FALLBACK = 'Prism Dock|Prism Dock|Appearance|Wallpaper|Workspace|Mascot|AI|System|Modules|Toggle theme|Pin|Unpin|Peek|Close|Search...|Clear|{n} mod|No changes|No matches|Disabled module|Re-enable|Reset|Cancel|Confirm|Offline|Saved'.split('|');
  const SHELL_IDX = Object.freeze(Object.fromEntries(SHELL_KEYS.map((k, i) => [k, i])));

  // 子模块历史命名空间键名 -> dock-i18n 权威键名映射（零重复存盘，9 语实时生效）
  const ka = (p, s) => s.split(' ').map((x) => { const [k, v] = x.split(':'); return [p + k, v]; });
  const KEY_ALIASES = Object.freeze(Object.fromEntries([
    ...ka('wallpaper.', 'worldCaustics:wpWorldCaustics worldBlinds:wpWorldBlinds worldMica:wpWorldMica worldFacets:wpWorldFacets worldMeridian:wpWorldMeridian subtabGallery:wpSubGallery subtabOptics:wpSubOptics directorMood:wpOpticsMood moodAuto:wpMoodAuto moodEditorial:wpMoodEditorial moodFocus:wpMoodFocus moodImmersive:wpMoodImmersive stage:wpOpticsStage stageMelt:wpStageMelt stageIsland:wpStageIsland stageAperture:wpStageAperture opacity:wpOpacity blurPx:wpBlur dimOverlay:wpDim convOverlay:wpConvOverlay scale:wpScale sat:wpSaturation fit:wpFit fitCover:wpFitCover fitContain:wpFitContain pauseOnBlur:wpPauseBlur'),
    ...ka('dock.ai.', 'hostBridgeTitle:aiHostBridgeTitle showThinking:aiShowThinking bridgeFallbackHint:aiBridgeFallback openNativeSettings:aiOpenNativeSettings profilesTitle:aiProfilesTitle addProfile:aiProfileAdd addProfileModal:aiProfileAdd noProfiles:aiProfileEmpty profileName:aiProfileName protocol:aiProfileProtocol baseUrl:aiProfileBaseUrl apiKey:aiProfileApiKey leaveBlankKeep:aiProfileApiKeyKeep keepKeyPh:aiProfileApiKeyKeep defaultModel:aiProfileDefaultModel timeoutMs:aiProfileTimeout useProxy:aiProfileUseProxy test:aiProfileTest testing:aiProfileTesting testOk:aiProfileTestOk testFailed:aiProfileTestFail deleteBoundWarn:aiProfileInUseWarn thoughtTranslator:aiThoughtTitle machine:aiThoughtMachine aiMode:aiThoughtLlm thoughtTrigger:aiThoughtTrigger thoughtView:aiThoughtView promptSuggester:aiSuggesterTitle boundProfile:aiBindProfile selectProfile:aiSelectProfile createFirstProfile:aiQuickAddProfile modelOverrideFold:aiModelOverride modelOverridePh:aiModelOverrideHint disableTitle:aiDisableTitle disableDesc:aiDisableDesc disableTab:aiDisableBtn disableConfirm:aiDisableBtn clearCacheOpt:aiDisableClearCache clearKeysOpt:aiDisableClearKeys enablePrompt:aiEnablePrompt disabledHint:aiDisabledHint'),
    ...ka('dock.sys.', 'subManage:sysSubManage subAbout:sysSubAbout langTitle:sysGrpLang language:sysLanguage hostLoc:sysHostLoc proxyTitle:sysGrpProxy storageTitle:sysGrpStorage autoArchive:sysAutoArchive archiveNow:sysArchiveNow openDir:sysOpenArchiveDir snapshotsTitle:sysSnapshotsTitle createSnapshot:sysSnapshotCreate previewRestore:sysSnapshotRestore previewRestoreTitle:sysSnapshotDiffTitle noSnapshots:sysSnapshotEmpty exportCfg:sysExportConfig importCfg:sysImportConfig resetDefaults:sysResetAll advTitle:sysAdvTitle pollInterval:sysPollInterval modulesTitle:sysModulesTitle coreLocked:sysModuleCoreBadge deps:sysModuleDepsLabel dlcTitle:sysDlcTitle showDlc:sysShowDlc importZip:sysDlcImportZip dlcOfflineQuiet:sysDlcOfflineEmpty aboutTitle:sysAboutTitle checkUpdate:sysCheckUpdate hostSettings:sysOpenNativeSettings ackTitle:sysAckTitle uninstallPlugin:sysUninstallBtn uninstallWarn:sysUninstallConfirm uninstallConfirm:sysUninstallBtn'),
    ...ka('dock.mod.', 'appearance:tabAppearance wallpaper:tabWallpaper workspace:tabWorkspace mascot:tabMascot ai:tabAi system:tabSystem'),
    ...ka('dock.mascot.', 'disableTitle:masDisableTitle disableBody:masDisableDesc clearCache:masDisableClearCache disableConfirm:masDisableBtn disableSuccess:masDisableOk'),
    ['dock.common.cancel', 'confirmCancel'], ['dock.common.off', 'aiThoughtOff'],
    ['dock.wallpaper.disablePrompt', 'wpDisableDesc'], ['dock.wallpaper.disableFail', 'statusOffline'],
    ['dock.system.firstRunHint', 'sysFirstRunHint'], ['dock.system.about.firstRunHint', 'sysFirstRunHint'],
  ]));

  const COMMON_9LOC = Object.freeze(Object.fromEntries([
    ...('auto=自动|自動|Auto|自動|자동|Auto|Auto|Auto|Oto;on=开启|開啟|On|オン|켜짐|Activado|Actif|Ein|Acik;save=保存|儲存|Save|保存|저장|Guardar|Enregistrer|Speichern|Kaydet;edit=编辑|編輯|Edit|編集|편집|Editar|Modifier|Bearbeiten|Duzenle;delete=删除|刪除|Delete|削除|삭제|Eliminar|Supprimer|Loschen|Sil;enabled=已启用|已啟用|Enabled|有効|활성화됨|Activado|Active|Aktiviert|Etkin;disabled=已停用|已停用|Disabled|無効|비활성화됨|Desactivado|Desactive|Deaktiviert|Devre disi'.split(';').map((s) => { const [k, v] = s.split('='); return ['dock.common.' + k, v.split('|')]; })),
    ...('install=安装|安裝|Install|導入|설치|Instalar|Installer|Installieren|Yukle;uninstall=卸载|卸載|Uninstall|削除|제거|Desinstalar|Desinstaller|Deinstallieren|Kaldir;channelStable=稳定版|穩定版|Stable|安定版|안정판|Estable|Stable|Stabil|Kararli;channelBeta=测试版|測試版|Beta|ベータ|베타|Beta|Beta|Beta|Beta'.split(';').map((s) => { const [k, v] = s.split('='); return ['dock.sys.' + k, v.split('|')]; })),
  ]));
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
      const vars = isObj(varsOrFb) ? varsOrFb : null, fb = typeof varsOrFb === 'string' ? varsOrFb : null;
      const ext = G.__agPrismDockI18n || w?.__agPrismDockI18n, rk = KEY_ALIASES[key] || key;
      let raw = COMMON_9LOC[key] ? COMMON_9LOC[key][LOC_COL[lang] ?? 2] : null;
      if (!raw && ext) raw = ext.packs?.[lang]?.[rk] || (isFn(ext.t) ? ext.t(lang, rk, vars) : isFn(ext) ? ext(lang, rk, vars) : ext.dict?.[lang]?.[rk] || ext[lang]?.[rk]);
      if (typeof raw !== 'string' || !raw || raw === rk) { const i = SHELL_IDX[rk]; raw = i !== undefined ? EN_FALLBACK[i] : (ext?.packs?.en?.[rk] || ext?.dict?.en?.[rk] || null); }
      if (typeof raw !== 'string' || !raw) { const loc = G.__agCsLocales || w?.__agCsLocales, ui = isFn(loc?.getUiStrings) ? loc.getUiStrings(lang) : loc?.[lang]; if (typeof ui?.[key] === 'string') raw = ui[key]; }
      let out = typeof raw === 'string' && raw ? raw : (fb !== null ? fb : String(key || ''));
      if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v ?? ''));
      return out;
    };
  }

  const DIR_P = new Set('value checked disabled selected hidden type placeholder title'.split(' '));
  const BOOL_A = new Set('disabled hidden checked'.split(' '));

  function createEl(doc) {
    const app = (p, c, d) => { if (c == null || typeof c === 'boolean') return; if (Array.isArray(c)) for (const x of c) app(p, x, d); else if (c.nodeType) p.appendChild(c); else p.appendChild(d.createTextNode(String(c))); };
    return function el(tag, at, ...ch) {
      const d = defDoc(doc), n = d.createElement(tag);
      if (isObj(at)) for (const [k, v] of Object.entries(at)) {
        if (v == null || v === false) continue;
        if (k === 'class' || k === 'className') n.className = String(v);
        else if (k === 'text' || k === 'textContent') n.textContent = String(v);
        else if (k === 'style' && n.style) { if (typeof v === 'string') n.style.cssText = v; else if (isObj(v)) Object.assign(n.style, v); }
        else if (k === 'dataset' && isObj(v)) { for (const [dk, dv] of Object.entries(v)) if (dv != null) n.setAttribute('data-' + dk.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), String(dv)); }
        else if (k.startsWith('on') && isFn(v)) n.addEventListener(k.slice(2).toLowerCase(), v);
        else if (DIR_P.has(k)) { n[k] = v; if (v === true && BOOL_A.has(k)) n.setAttribute(k, ''); }
        else n.setAttribute(k, v === true ? '' : String(v));
      }
      for (const c of ch) app(n, c, d);
      return n;
    };
  }

  function createPendingRpc(getRaw, rKey, bKey, win, tMs = 15000) {
    let seq = 1; const pd = new Map(), pv = isFn(win?.[rKey]) ? win[rKey] : null;
    const resolve = (id, r) => { const e = pd.get(+id); if (!e) return pv ? !!pv(id, r) : false; pd.delete(+id); ct(e.t); e.r(isObj(r) ? r : { ok: false, error: 'invalid_response' }); return true; };
    const call = (a, p) => {
      const fn = getRaw(); if (!isFn(fn)) return Promise.resolve({ ok: false, offline: true, action: a, error: 'bridge_offline' });
      const id = seq++, ms = Number.isFinite(+p?.timeoutMs) ? Math.max(1000, +p.timeoutMs) : tMs;
      return new Promise((res) => {
        const t = setTimeout(() => { if (pd.delete(id)) res({ ok: false, timeout: true, action: a, error: 'rpc_timeout' }); }, ms);
        pd.set(id, { r: res, t });
        try { const r = fn(JSON.stringify({ id, action: a, payload: isObj(p) ? p : {} })); if (isFn(r?.then)) r.then((v) => resolve(id, v), (e) => resolve(id, { ok: false, action: a, error: String(e?.message || e) })); }
        catch (e) { resolve(id, { ok: false, action: a, error: String(e?.message || e) }); }
      });
    };
    const dispose = () => { for (const [id, e] of pd) { pd.delete(id); ct(e.t); try { e.r({ ok: false, offline: true, error: 'bridge_disposed' }); } catch {} } };
    const br = { call, resolve, isOnline: () => isFn(getRaw()), dispose };
    if (win) try { if (rKey) win[rKey] = resolve; if (bKey && !win[bKey]) win[bKey] = br; } catch {}
    return br;
  }

  const rpcBuckets = new WeakMap();
  const getBkt = (win) => { const t = defWin(win); let b = rpcBuckets.get(t); if (!b) { b = { dock: null, wp: null, repo: null }; rpcBuckets.set(t, b); } return { t, b }; };
  const ensureDockBridge = (win) => { const { t, b } = getBkt(win); if (!b.dock) b.dock = createPendingRpc(() => t?.__agPrismDockCall, '__agPrismDockResolve', '__agPrismDockBridge', t, 15000); if (t) try { if (!isFn(t.__agPrismDockResolve)) t.__agPrismDockResolve = b.dock.resolve; if (!t.__agPrismDockBridge) t.__agPrismDockBridge = b.dock; } catch {} return b.dock; };
  const callDock = (a, p = {}, win) => { const { t } = getBkt(win), r = ensureDockBridge(t), ex = t?.__agPrismDockBridge; return ex && ex !== r && isFn(ex.call) ? Promise.resolve(ex.call(a, p)) : r.call(a, p); };
  const callWallpaper = (a, p = {}, win) => { const { t, b } = getBkt(win), ex = t?.__agPrismWallpaperBridge || G.__agPrismWallpaperBridge; if (ex && isFn(ex.call)) return Promise.resolve(ex.call(a, p)); if (!b.wp) b.wp = createPendingRpc(() => t?.__agPrismWallpaperCall, '__agPrismWallpaperResolve', null, t, 20000); return b.wp.call(a, p); };
  const AGY_BLK = new Set('update uninstall update-status check-update apply-update pull sync status'.split(' '));
  const isAgyM = (w, s) => { const t = defWin(w), d = t?.document || (typeof document !== 'undefined' ? document : null); return Boolean(s?.agyDockManaged || t?.__agPrismAgyDockManaged || G.__agPrismAgyDockManaged || d?.documentElement?.getAttribute?.('data-agy-dock') === '1' || t?.__agPrismDock?.getState?.()?.agyDockManaged); };
  const callRepo = (a, p = {}, win, s = null) => { const act = String(a || ''); if (AGY_BLK.has(act) && isAgyM(win, s)) return Promise.resolve({ ok: false, managedByAgyDock: true, error: 'Managed by Antigravity Dock' }); const { t, b } = getBkt(win), ex = t?.__agPrismRepoBridge || G.__agPrismRepoBridge, arg = isObj(p) ? { ...p, action: act } : { action: act }; if (isFn(ex)) return Promise.resolve(ex(arg)); if (ex && isFn(ex.call)) return Promise.resolve(ex.call(arg)); if (!b.repo) b.repo = createPendingRpc(() => t?.__agPrismRepoCall, '__agPrismRepoResolve', null, t, 15000); return b.repo.call(act, p); };
  const disposeWindowRpcs = (win) => { const b = rpcBuckets.get(defWin(win)); if (b) { b.dock?.dispose?.(); b.wp?.dispose?.(); b.repo?.dispose?.(); } };

  const activeModals = new WeakMap();
  const hasOpenModal = (layer) => Boolean(layer && activeModals.has(layer));
  const clrEl = (n) => { if (n) n.replaceChildren ? n.replaceChildren() : (n.textContent = ''); };
  function closeModal(layer) {
    if (!layer) return;
    const fn = activeModals.get(layer);
    if (fn) { activeModals.delete(layer); try { fn(); } catch {} }
    clrEl(layer); layer.hidden = true;
  }

  function openModal(a, b, c = {}) {
    const isL = !!(a && (a.nodeType || isFn(a.appendChild))), ly = isL ? a : a?.modalLayer, raw = isL ? b : a, cfg = isL ? (c || {}) : (b || {});
    if (!ly || cfg.isDestroyed?.()) return Promise.resolve(false);
    const e = isFn(cfg.el) ? cfg.el : createEl(cfg.doc || ly.ownerDocument), t = isFn(cfg.t) ? cfg.t : createTranslator(cfg.state || {}), o = isFn(raw) ? {} : (raw || {});
    closeModal(ly);
    let cFn = () => {};
    const pr = new Promise((res) => {
      let dn = 0, bs = 0;
      const fin = (ok, ic) => { if (dn) return; dn = 1; if (activeModals.get(ly) === can) activeModals.delete(ly); clrEl(ly); ly.hidden = true; if (ic) try { o.onCancel?.(); } catch {} if (!ic || o.onClose !== o.onCancel) try { o.onClose?.(); } catch {} res(!!ok); };
      const can = () => fin(false, true), cls = (ok = true) => fin(!!ok, false);
      cFn = can; activeModals.set(ly, can);
      const eb = e('div', { class: 'dock-modal-error dock-inline-status is-err', role: 'alert', hidden: true });
      const sE = (m) => { eb.textContent = String(m || 'Action failed'); eb.hidden = false; }, cE = () => { eb.textContent = ''; eb.hidden = true; };
      let card;
      if (isFn(raw)) { card = e('div', { class: 'dock-modal-card', role: 'dialog', 'aria-modal': 'true' }); try { raw(card, cls); } catch (err) { sE(err?.message || err); card.appendChild(eb); } }
      else {
        const bd0 = o.content?.nodeType ? o.content : e('div', { class: 'dock-modal-body' }, String(o.body || '')), ar = e('div', { class: 'dock-modal-actions' });
        if (Array.isArray(o.actions) && o.actions.length) {
          const ab = [], sd = (f) => { for (const x of ab) x.disabled = f; };
          for (const ac of o.actions) if (isObj(ac)) {
            const v = ac.variant || ac.tone || (ac.danger ? 'danger' : ac.primary ? 'primary' : '');
            const bt = e('button', { type: 'button', class: v ? `dock-btn is-${v}` : 'dock-btn', onClick: async () => {
              if (dn || bs) return;
              if (!isFn(ac.onClick)) { const p = v === 'primary' || v === 'danger'; fin(p, !p); return; }
              bs = 1; sd(true); cE();
              try { if (await ac.onClick(cls) === false) return; } catch (err) { sE(err?.message || err); } finally { bs = 0; if (!dn) sd(false); }
            } }, String(ac.label || ''));
            ab.push(bt); ar.appendChild(bt);
          }
        } else {
          if (!o.hideCancel) ar.appendChild(e('button', { type: 'button', class: 'dock-btn', onClick: can }, o.cancelText || t('confirmCancel')));
          const okB = e('button', { type: 'button', class: o.danger ? 'dock-btn is-danger' : 'dock-btn is-primary', onClick: async () => {
            if (dn || bs) return;
            if (!isFn(o.onConfirm)) return fin(true, false);
            bs = 1; cE(); okB.disabled = true;
            try { const r = await o.onConfirm(cls); if (dn) return; if (r === false) { bs = 0; okB.disabled = false; return; } fin(true, false); }
            catch (err) { bs = 0; okB.disabled = false; sE(err?.message || err); }
          } }, o.confirmText || t('confirmOk'));
          ar.appendChild(okB);
        }
        card = e('div', { class: 'dock-modal-card', role: 'dialog', 'aria-modal': 'true' }, o.title ? e('h3', { class: 'dock-modal-title' }, String(o.title)) : null, bd0, eb, ar);
      }
      const bd = e('div', { class: 'dock-modal-backdrop', onClick: (ev) => { if (ev.target === bd) can(); } }, card);
      clrEl(ly); ly.appendChild(bd); ly.hidden = false;
    });
    pr.close = cFn; return pr;
  }

  function showToast(a, m, to = 'info', h = {}) {
    const L = Boolean(a && (a.nodeType || isFn(a.appendChild))), ly = L ? a : a?.toastLayer, tx = L ? m : a?.msg;
    const o = isObj(to) ? to : (L ? {} : (isObj(a) ? a : {})), lv = isObj(to) ? (o.tone || 'info') : (L ? to : (a?.tone || 'info')), c = L ? (h || {}) : (a || {});
    if (!ly || c.isDestroyed?.()) return null;
    const e = isFn(c.el) ? c.el : createEl(c.doc || ly.ownerDocument), ac = Array.isArray(o.actions) ? o.actions.filter(isObj) : [];
    const dur = Number.isFinite(Number(o.durationMs)) ? Math.max(800, Number(o.durationMs)) : (ac.length ? 6000 : 2800);
    let tid = 0, dead = 0, rem = dur, st = Date.now();
    const off = () => { if (dead) return; dead = 1; if (tid) { ct(tid); c.toastTimers?.delete?.(tid); tid = 0; } try { it.remove(); } catch {} };
    const arm = (ms) => { if (dead || c.isDestroyed?.()) return; if (tid) { ct(tid); c.toastTimers?.delete?.(tid); tid = 0; } st = Date.now(); rem = Math.max(600, ms); tid = setTimeout(() => { c.toastTimers?.delete?.(tid); tid = 0; off(); }, rem); c.toastTimers?.add?.(tid); };
    const ps = () => { if (dead || !tid) return; ct(tid); c.toastTimers?.delete?.(tid); tid = 0; rem = Math.max(800, rem - (Date.now() - st)); };
    const rs = () => { if (!dead && !tid) arm(rem); };
    const ks = [e('span', { class: 'dock-toast-msg' }, String(tx || ''))];
    if (ac.length) ks.push(e('span', { class: 'dock-toast-actions' }, ac.map((x) => e('button', { type: 'button', class: x.primary ? 'dock-toast-btn is-primary' : 'dock-toast-btn', onClick: async (ev) => { ev?.stopPropagation?.(); if (!isFn(x.onClick)) { off(); return; } ps(); try { if (await x.onClick(off) !== false) off(); else rs(); } catch { off(); } } }, String(x.label || '')))));
    const it = e('div', { class: 'dock-toast', 'data-tone': String(lv || 'info'), role: 'status', onPointerenter: ps, onPointerleave: rs, onMouseenter: ps, onMouseleave: rs }, ks);
    it.dismiss = off; ly.appendChild(it); arm(dur); return it;
  }

  const ERR_META = Object.freeze(Object.fromEntries('auth_invalid:review-key:auth rate_limited:retry:net network_unreachable:open-proxy:net proxy_error:open-proxy:net timeout:open-proxy:net invalid_url:review-url:net ssrf_blocked:review-url:net dlc_download_failed:import-zip:dlc dlc_files_locked:retry-uninstall:dlc host_bridge_unavailable:open-native-settings:host profile_not_found:choose-profile:gen config_write_failed:retry:cfg bridge_offline:retry:cfg unknown_error:retry:gen'.split(' ').map((s) => { const [c, a, b] = s.split(':'); return [c, [a, b]]; })));
  const NAV_ACT = new Set('review-key open-proxy import-zip open-native-settings choose-profile review-url'.split(' '));
  const ERR_RE = [[/timeout|timed_out|etimedout/, 'timeout'], [/offline|bridge_unavailable|bridge_disposed/, 'bridge_offline'], [/auth|unauth|forbidden|invalid_key/, 'auth_invalid'], [/rate|quota|429/, 'rate_limited'], [/proxy/, 'proxy_error'], [/ssrf|blocked_url|untrusted/, 'ssrf_blocked'], [/invalid_url|bad_url/, 'invalid_url'], [/econn|enotfound|network|fetch/, 'network_unreachable'], [/lock|ebusy|eperm_uninst/, 'dlc_files_locked'], [/dlc|pack|zip/, 'dlc_download_failed'], [/host_bridge|anchor_missing|trigger_missing/, 'host_bridge_unavailable'], [/profile_not_found|no_profile/, 'profile_not_found'], [/eacces|eperm|enospc|erofs|config_write/, 'config_write_failed']];

  function inferErrorCode(e) {
    if (isObj(e?.humanError) && ERR_META[e.humanError.code]) return e.humanError.code;
    if (e?.offline) return 'bridge_offline';
    if (e?.timeout) return 'timeout';
    const st = Number(e?.status);
    if (st === 401 || st === 403) return 'auth_invalid';
    if (st === 429) return 'rate_limited';
    const r = String(e?.code || e?.reason || e?.error || (typeof e === 'string' ? e : '') || '').trim().toLowerCase().replace(/-/g, '_');
    if (ERR_META[r]) return r;
    for (const [re, c] of ERR_RE) if (re.test(r)) return c;
    return 'unknown_error';
  }

  function formatClientHumanError(e, loc, doc, win) {
    const p = isObj(e?.humanError) ? e.humanError : null;
    if (p && typeof p.what === 'string' && p.what.trim()) {
      const code = ERR_META[p.code] ? p.code : inferErrorCode(e), actionId = p.actionId || ERR_META[code][0];
      const what = p.what.trim(), why = String(p.why || '').trim(), action = String(p.action || '').trim();
      return { code, what, why, action, actionId, message: p.message || [what, why, action].filter(Boolean).join(' ') };
    }
    const code = inferErrorCode(e), [actionId, bk] = ERR_META[code], t = createTranslator(loc || 'en', { doc, win });
    const what = t(`er.${bk}.w`, 'Action failed.'), why = t(`er.${bk}.y`, ''), action = t(`er.${bk}.a`, '');
    return { code, what, why, action, actionId, message: [what, why, action].filter(Boolean).join(' ') };
  }

  const ACT_SH = Object.freeze({ 'review-key': ['ai', '', 'ai-profiles-section'], 'review-url': ['ai', '', 'ai-profiles-section'], 'open-proxy': ['system', 'general', 'sys-proxy-section'], 'import-zip': ['system', 'modules', 'dlc-offline-import'], 'choose-profile': ['ai', '', 'ai-bindings-section'] });
  function runHumanErrorAction(id, o = {}) {
    const c = o?.ctx || o, w = defWin(c?.win || o?.win), sh = w?.__agPrismDockShuttle || G.__agPrismDockShuttle, t0 = ACT_SH[id];
    if (t0) { sh?.open?.({ tab: t0[0], subTab: t0[1], fieldId: t0[2] }); return true; }
    if (id === 'open-native-settings') { void (isFn(c?.callDock) ? c.callDock('host-bridge-open-settings', {}) : callDock('host-bridge-open-settings', {}, w)); return true; }
    if ((id === 'retry' || id === 'retry-uninstall') && isFn(o?.onRetry)) { o.onRetry(); return true; }
    return false;
  }

  const ACT_LBL = Object.freeze({ 'open-proxy': 'sysProxySummary', 'import-zip': 'sysDlcImportZip', 'open-native-settings': 'sysOpenNativeSettings', 'retry-uninstall': 'errAct.retry' });
  const getErrorActionLabel = (id, c, doc, win) => (isFn(c?.t) ? c.t : createTranslator(c || 'en', { doc, win }))(ACT_LBL[id] || `errAct.${id}`, 'Retry');

  function showHumanError(e, o = {}) {
    const c = o?.ctx || null, st = o?.state || c?.state || o?.locale || 'en', d = o?.doc || c?.doc, w = o?.win || c?.win, he = formatClientHumanError(e, st, d, w);
    const acts = (NAV_ACT.has(he.actionId) || isFn(o?.onRetry) || isFn(o?.onAction))
      ? [{ label: getErrorActionLabel(he.actionId, c || st, d, w), primary: true, onClick: () => (isFn(o?.onAction) ? o.onAction(he.actionId, he) : runHumanErrorAction(he.actionId, { ctx: c, win: w, onRetry: o?.onRetry })) }] : [];
    const to = { tone: o?.tone || 'error', durationMs: o?.durationMs || 6500, actions: acts };
    if (o?.toastLayer) showToast(o.toastLayer, he.message, to, o); else c?.toast?.(he.message, to);
    return he;
  }

  const formatBytes = (n) => { const v = Number(n); return !Number.isFinite(v) || v <= 0 ? '' : v < 1024 ? `${Math.round(v)} B` : v < 1048576 ? `${(v / 1024).toFixed(1)} KB` : v < 1073741824 ? `${(v / 1048576).toFixed(1)} MB` : `${(v / 1073741824).toFixed(2)} GB`; };

  async function disableModuleWithUndo(o = {}) {
    const c = o?.ctx || null, id = String(o?.moduleId || '').trim();
    if (!id) return { ok: false };
    const t = isFn(c?.t) ? c.t : createTranslator(c?.state || {}), lbl = o.moduleLabel || id, cd = isFn(c?.callDock) ? c.callDock : (a, p) => callDock(a, p, c?.win);
    const solo = id === 'wallpaper' || id === 'mascot' || id === 'ai';
    let r;
    try { r = await cd('module-disable', { moduleId: id }); } catch (e) { showHumanError(e, { ctx: c }); return { ok: false }; }
    if (!r || r.ok === false) { showHumanError(r || { error: 'unknown_error' }, { ctx: c }); return { ok: false, res: r }; }
    if (isFn(o.onAfterDisable)) try { o.onAfterDisable(r); } catch {}
    c?.refresh?.(isObj(r.config) ? { config: r.config } : {});
    if (solo && c?.state?.activeTab === id) c?.switchTab?.(o.fallbackTab || c?.state?.lastCoreTab || 'appearance', '', { force: true });
    const acts = [];
    if (r.undoToken) acts.push({ label: t('toastUndo'), primary: true, onClick: async () => {
      const u = await cd('module-undo', { undoToken: r.undoToken }).catch((e) => ({ ok: false, error: e?.message }));
      if (u && u.ok !== false) { c?.refresh?.(isObj(u.config) ? { config: u.config } : {}); if (solo) c?.switchTab?.(id, '', { force: true }); if (isFn(o.onAfterUndo)) try { o.onAfterUndo(u); } catch {} c?.toast?.(t('modRestored', { name: lbl }), 'ok'); }
      else if (u?.code === 'INVALID_UNDO_TOKEN') c?.toast?.(t('modUndoExpired'), 'warn');
      else showHumanError(u || { error: 'unknown_error' }, { ctx: c });
    } });
    if (solo || isFn(o.onCleanCache)) acts.push({ label: t('toastCleanCache'), onClick: () => {
      if (!isFn(c?.openModal)) return;
      const sz = formatBytes(o.cacheBytes || r?.memory?.cacheSizeBytes || 0), cnt = Number(o.cacheFiles || r?.memory?.cacheFiles || 0);
      const sl = sz && cnt > 0 ? `${sz} / ${cnt}` : (sz || (cnt > 0 ? String(cnt) : ''));
      c.openModal({ title: t('wpDisableClearCache'), body: t('modCleanCacheDesc'), confirmText: sl ? t('modCleanCacheConfirm', { size: sl }) : t('wpDisableClearCache'), cancelText: t('confirmCancel'), danger: true, onConfirm: async () => {
        const cr = isFn(o.onCleanCache) ? await o.onCleanCache() : await cd('module-disable', { moduleId: id, clearCache: true });
        if (cr && cr.ok !== false) { c?.toast?.(t('modCacheCleared'), 'ok'); return true; }
        showHumanError(cr || { error: 'unknown_error' }, { ctx: c }); return false;
      } });
    } });
    c?.toast?.(t('modDisabledUndo', { name: lbl }), { durationMs: 6000, tone: 'info', actions: acts });
    return { ok: true, res: r };
  }

  // 4px 死区 -> 120ms 激活幽灵透视 -> 松手 180ms 恢复
  function bindGhostSlider(a, b, c, d, e) {
    let dk, rw, rg, cb, h;
    if (isFn(c) || (c === undefined && isObj(d))) { rw = a; rg = b; cb = c; h = d || {}; dk = h.dockEl || null; }
    else { dk = a; rw = b; rg = c; cb = d; h = e || {}; }
    if (!isFn(rg?.addEventListener)) return () => {};
    let ac = 0, mv = 0, gh = 0, cm = 0, sx = 0, sy = 0, st = 0, rt = 0;
    const ts = h.ghostTimers || new Set(), grp = () => rw?.closest?.('.dock-group');
    const clr = () => { gh = 0; dk?.classList?.remove?.('is-ghosting', 'has-ghost-anchor'); rw?.classList?.remove?.('is-ghost-anchor'); grp()?.classList?.remove?.('has-ghost-anchor'); };
    const stop = (id) => { if (id) { ct(id); ts.delete(id); } return 0; };
    const onD = (ev) => { ac = 1; mv = cm = 0; sx = +ev?.clientX || 0; sy = +ev?.clientY || 0; rt = stop(rt); };
    const onM = (ev) => {
      if (!ac || mv) return;
      const dx = (+ev?.clientX || 0) - sx, dy = (+ev?.clientY || 0) - sy;
      if (dx * dx + dy * dy < 16) return;
      mv = 1; st = setTimeout(() => { ts.delete(st); st = 0; if (!ac || h.isDestroyed?.() || (isFn(h.isOpen) && !h.isOpen())) return; gh = 1; dk?.classList?.add?.('is-ghosting', 'has-ghost-anchor'); rw?.classList?.add?.('is-ghost-anchor'); grp()?.classList?.add?.('has-ghost-anchor'); }, 120); ts.add(st);
    };
    const onU = () => { if (!ac) return; ac = 0; st = stop(st); cm = 1; try { cb?.(rg.value, rg); } catch {} if (gh) { rt = setTimeout(() => { ts.delete(rt); rt = 0; clr(); }, 180); ts.add(rt); } };
    const onC = () => { if (cm) { cm = 0; return; } try { cb?.(rg.value, rg); } catch {} };
    const evs = [['pointerdown', onD], ['pointermove', onM], ['pointerup', onU], ['pointercancel', onU], ['change', onC]];
    for (const [ev, fn] of evs) rg.addEventListener(ev, fn);
    const cleanup = () => { ac = 0; st = stop(st); rt = stop(rt); clr(); for (const [ev, fn] of evs) rg.removeEventListener(ev, fn); };
    h.tabCleanups?.push?.(cleanup); return cleanup;
  }

  function renderResetDot(ctx, key, defVal, onReset) {
    const st = ctx?.state || {}, dv = defVal !== undefined ? defVal : ctx?.defaultConfig?.[key], cur = st.config?.[key], md = cur !== undefined && cur !== dv;
    const el = isFn(ctx?.el) ? ctx.el : createEl(ctx?.doc), lb = (isFn(ctx?.t) ? ctx.t : createTranslator(st))('btnResetDefault');
    return el('button', { type: 'button', class: 'dock-reset-dot reset-dot-btn dock-reset-btn' + (md ? ' is-modified' : ''), hidden: !md, title: `${lb}: ${String(dv ?? '')}`, 'aria-label': `${lb} ${key}`, 'data-reset-key': key, onClick: (ev) => { ev?.stopPropagation?.(); isFn(onReset) ? onReset(dv, key) : ctx?.patchConfig?.({ [key]: dv }); } }, el('span', { class: 'dot-icon', 'aria-hidden': 'true' }, '\u21ba'));
  }

  function resolveHostTheme(doc) {
    const h = doc?.documentElement;
    for (const k of ['data-ag-cs-theme', 'data-theme', 'data-ag-cs-theme-override']) { const v = h?.getAttribute?.(k); if (v === 'light' || v === 'dark') return v; }
    for (const n of [doc?.body, h]) { const c = n?.classList; if (!isFn(c?.contains)) continue; if (c.contains('theme-light') || c.contains('light-theme') || c.contains('light')) return 'light'; if (c.contains('theme-dark') || c.contains('dark-theme') || c.contains('dark')) return 'dark'; }
    return 'dark';
  }

  const resolveTheme = (cfg, doc) => (cfg?.themeOverride === 'dark' || cfg?.themeOverride === 'light') ? cfg.themeOverride : resolveHostTheme(doc);

  function resolveThemeAttrs(cfg = {}, doc, win, initOpts = {}) {
    const w = defWin(win), d = defDoc(doc, w);
    return {
      theme: resolveTheme(cfg, d), lang: resolveLang(cfg, d, w), accent: cfg.accentTone || 'follow',
      darkTone: cfg.palette === 'claude' ? 'warm' : (cfg.palette || 'obsidian'),
      lightPaper: cfg.lightPreset || 'crystal', glass: cfg.performanceMode === 'performance' ? 'solid' : '',
      skin: (cfg.themeId && cfg.themeId !== 'classic' && cfg.themeId !== 'lithos-demo') ? String(cfg.themeId) : '',
      agyDockManaged: !!(initOpts?.agyDockManaged || w?.__agPrismAgyDockManaged || d?.documentElement?.getAttribute?.('data-agy-dock') === '1'),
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
    formatClientHumanError, runHumanErrorAction, getErrorActionLabel, showHumanError, formatBytes, disableModuleWithUndo,
  };
});
