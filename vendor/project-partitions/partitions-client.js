// Obsidian Prism - Project Partitions Channel (vendor/project-partitions/partitions-client.js)
// Opt-in 3-level project partitioning in Antigravity sidebar (Partition -> Project -> Conversations).
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;

  const UI =
    G.__agPrismProjectPartitionsUi ||
    (typeof window !== 'undefined' && window.__agPrismProjectPartitionsUi) ||
    (typeof require === 'function' ? require('./partitions-ui.js') : null);
  const HOST =
    G.__agPrismProjectPartitionsHost ||
    (typeof window !== 'undefined' && window.__agPrismProjectPartitionsHost) ||
    (typeof require === 'function' ? require('./partitions-host.js') : null);
  if (!UI || !HOST) return;

  const {
    STORAGE_KEY, STYLE_ID, HIDE_STYLE_ID, ROOT_ATTR, MAX_VISIBLE_CONVS,
    PARTITIONS_CSS, I18N, safe, fmt, cssEsc, resolveLang, markOwned, el,
    makeIcon, makeIconBtn, formatRelativeTime, positionPopup, buildPopupMenu, openNameDialog, openConfirmDialog, buildProjectBranch,
  } = UI;
  const { normalizeUriKey, parseTsMs, normalizePartitionsState, buildPartitionsRenderSig, createHostBridge } = HOST;
  const makeId = () => 'part-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  const hasOwn = Object.prototype.hasOwnProperty;
  const FORBIDDEN_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const normKey = (k) => {
    const s = typeof k === 'string' ? k.trim().slice(0, 128) : '';
    return s && !FORBIDDEN_MAP_KEYS.has(s) ? s : '';
  };

  function createProjectPartitionsController(opts = {}) {
    const win = opts.root || opts.win || G.window || G;
    const doc = opts.doc || win?.document || G.document || null;
    const ls = opts.storage || safe(() => win?.localStorage || G.localStorage) || null;
    let cfgLang = opts.config?.language && opts.config.language !== 'auto' ? opts.config.language : '';
    const getLangFn = typeof opts.getLang === 'function'
      ? opts.getLang
      : () => cfgLang || doc?.documentElement?.getAttribute?.('data-ag-cs-lang') || safe(() => win?.__agPrism?.getState?.()?.cfg?.language) || doc?.documentElement?.lang || 'en';

    let enabled = opts.enabled !== false && opts.mode !== 'off' && opts.config?.projectPartitions !== 'off';
    let destroyed = false;
    let state = { version: 1, partitions: [], projectToPartition: Object.create(null), expandedProjects: Object.create(null) };
    const getPartId = (pid) => {
      const k = normKey(pid);
      return k && hasOwn.call(state.projectToPartition, k) ? state.projectToPartition[k] : '';
    };
    const isProjExpanded = (pid) => {
      const k = normKey(pid);
      return Boolean(k && hasOwn.call(state.expandedProjects, k) && state.expandedProjects[k]);
    };
    const showAllConvsFor = new Set();
    const knownProjectIds = new Set();
    const host = createHostBridge({ win, doc, hostStore: opts.hostStore || null, hostServices: opts.hostServices || null, hostRouter: opts.hostRouter || null, hostClient: opts.hostClient || null, onHostChange: () => scheduleRender() });

    let bodyMo = null, domBusUnsub = null, obsList = null, renderRaf = 0, pollTm = 0, toastEl = null, toastTm = 0, toastOutTm = 0;
    let trig = null, natEl = null, subEl = null, menuEl = null, wrapEl = null, dlgEl = null, subTm = 0, editingCid = '';
    let diskTm = 0, diskTries = 0, diskDone = false, lastSig = '', lastHideSig = '';
    const cleanups = [], PB = opts.persistBinding || '__agPrismPartitionsCall';
    const curLang = () => resolveLang(getLangFn()), L = () => I18N[curLang()] || I18N.en;

    function ensureStyleSheet() {
      const head = !destroyed && enabled && doc && (doc.head || doc.documentElement);
      if (!head) return;
      if (!doc.getElementById?.(STYLE_ID)) { const s = markOwned(el(doc, 'style', null, PARTITIONS_CSS)); s.id = STYLE_ID; head.appendChild(s); }
      if (doc.documentElement?.getAttribute?.(ROOT_ATTR) !== '1') doc.documentElement?.setAttribute?.(ROOT_ATTR, '1');
    }

    function syncHideStyleSheet() {
      const head = doc && (doc.head || doc.documentElement);
      if (!head) return;
      const p2p = state.projectToPartition;
      const ids = enabled ? Object.keys(p2p).filter((k) => Boolean(normKey(k) && hasOwn.call(p2p, k) && p2p[k])).sort() : [];
      const sig = ids.join('\x1f');
      let st = doc.getElementById?.(HIDE_STYLE_ID);
      if (sig === lastHideSig && ((ids.length === 0 && !st) || (ids.length > 0 && st?.isConnected))) return;
      lastHideSig = sig;
      if (ids.length === 0) { if (st) safe(() => st.remove()); return; }
      const sels = [];
      for (const id of ids) { const esc = cssEsc(id); sels.push(`[data-testid="conversation-list-sidebar"] [data-sidebar-section-drop-id="${esc}"]`, `[data-testid="conversation-list-sidebar"] [data-sidebar-section-id="${esc}"]`); }
      const cssText = sels.join(',') + '{height:0!important;min-height:0!important;max-height:0!important;padding:0!important;margin:0!important;border:0!important;overflow:hidden!important;opacity:0!important;pointer-events:none!important;visibility:hidden!important;}';
      if (!st) { st = markOwned(el(doc, 'style')); st.id = HIDE_STYLE_ID; head.appendChild(st); }
      if (st.textContent !== cssText) st.textContent = cssText;
    }

    const loadState = () => normalizePartitionsState(ls ? safe(() => JSON.parse(ls.getItem(STORAGE_KEY) || '')) : null);
    function callPersist(obj) {
      const fn = win?.[PB] || G?.[PB];
      if (typeof fn !== 'function') return false;
      safe(() => fn(JSON.stringify(obj)));
      return true;
    }
    const persistDisk = () => callPersist({ action: 'save', data: state });

    function requestDiskLoad() {
      if (destroyed) return;
      if (callPersist({ action: 'load' })) { if (diskTm) { clearTimeout(diskTm); diskTm = 0; } return; }
      if (!diskDone && diskTries < 8) {
        diskTries += 1;
        if (diskTm) clearTimeout(diskTm);
        diskTm = setTimeout(() => { diskTm = 0; if (!destroyed && !diskDone) requestDiskLoad(); }, 450);
        diskTm?.unref?.();
      }
    }

    function applyPersistedState(rawData, exists = true) {
      if (destroyed) return;
      diskDone = true;
      if (diskTm) { clearTimeout(diskTm); diskTm = 0; }
      if (exists) {
        const next = normalizePartitionsState(rawData), same = JSON.stringify(next) === JSON.stringify(state);
        state = next;
        if (ls) safe(() => ls.setItem(STORAGE_KEY, JSON.stringify(state)));
        if (!same || !doc?.querySelector?.('.ag-prism-partitions-root')) scheduleRender(true);
      } else if (state.partitions.length > 0) { persistDisk(); }
    }

    const saveState = () => { if (ls) safe(() => ls.setItem(STORAGE_KEY, JSON.stringify(state))); persistDisk(); };

    const clrToastTms = () => {
      if (toastTm) { clearTimeout(toastTm); toastTm = 0; }
      if (toastOutTm) { clearTimeout(toastOutTm); toastOutTm = 0; }
    };

    function showToast(msg, o = null) {
      if (destroyed || !doc?.body || !msg) return;
      clrToastTms(); safe(() => toastEl?.remove());
      const node = markOwned(el(doc, 'div', 'ag-prism-part-toast', null, { role: 'status', 'aria-live': 'polite' }));
      node.appendChild(el(doc, 'span', 'ag-prism-part-toast-msg', msg));
      const dismiss = (imm = false) => {
        clrToastTms();
        if (toastEl !== node) { safe(() => node.remove()); return; }
        if (imm) { safe(() => node.remove()); toastEl = null; return; }
        node.classList?.add('is-leaving');
        toastOutTm = setTimeout(() => { toastOutTm = 0; if (toastEl === node) { safe(() => node.remove()); toastEl = null; } }, 220);
        toastOutTm?.unref?.();
      };
      if (o?.actionLabel && typeof o.onAction === 'function') {
        const b = el(doc, 'button', 'ag-prism-part-toast-act', o.actionLabel);
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); b.disabled = true; dismiss(true); o.onAction(); });
        node.appendChild(b);
      }
      doc.body.appendChild(node); toastEl = node;
      toastTm = setTimeout(() => { toastTm = 0; dismiss(false); }, o?.durationMs || (o?.actionLabel ? 4800 : 2200));
      toastTm?.unref?.();
    }

    function copyProjectName(project) {
      const name = String(project?.name || '').trim();
      if (!name) return;
      const cbs = host.getNativeProjectCallbacks(project.id);
      if (cbs?.onCopyClick) { safe(() => cbs.onCopyClick()); return; }
      win?.navigator?.clipboard?.writeText?.(name).catch?.(() => {});
      showToast(L().copied);
    }

    const commitState = (imm = true, toast = '') => { saveState(); scheduleRender(imm); if (toast) showToast(toast); };
    function validPartName(raw, skipId) {
      const name = String(raw || '').trim().slice(0, 60);
      if (!name) return { err: L().emptyName };
      if (state.partitions.some((p) => p.id !== skipId && p.name.toLowerCase() === name.toLowerCase())) return { err: L().duplicateName };
      return { name };
    }

    function createPartition(rawName, assignPid = null) {
      const v = validPartName(rawName, '');
      if (v.err) return { ok: false, error: v.err };
      const part = { id: makeId(), name: v.name, collapsed: false };
      state.partitions.push(part);
      const ak = normKey(assignPid);
      if (ak) state.projectToPartition[ak] = part.id;
      commitState(true, ak ? fmt(L().movedTo, v.name) : fmt(L().createdToast, v.name));
      return { ok: true, partition: part };
    }

    function renamePartition(partId, rawName) {
      const v = validPartName(rawName, partId);
      if (v.err) return { ok: false, error: v.err };
      const part = state.partitions.find((p) => p.id === partId);
      if (!part) return { ok: false, error: 'not-found' };
      part.name = v.name;
      commitState(true, fmt(L().renamedToast, v.name));
      return { ok: true };
    }

    function deletePartition(partId) {
      const idx = state.partitions.findIndex((p) => p.id === partId);
      if (idx < 0) return;
      state.partitions.splice(idx, 1);
      const p2p = state.projectToPartition;
      for (const pid of Object.keys(p2p)) { if (hasOwn.call(p2p, pid) && p2p[pid] === partId) delete p2p[pid]; }
      commitState(true, L().deletedToast);
    }

    function movePartition(partId, delta) {
      const idx = state.partitions.findIndex((p) => p.id === partId), next = idx + delta;
      if (idx < 0 || next < 0 || next >= state.partitions.length) return;
      const [item] = state.partitions.splice(idx, 1);
      state.partitions.splice(next, 0, item);
      commitState(true);
    }

    function assignProjectToPartition(projectId, partId) {
      const pid = normKey(projectId), p2p = state.projectToPartition;
      if (!pid) return;
      if (!partId) {
        if (hasOwn.call(p2p, pid) && p2p[pid]) { delete p2p[pid]; commitState(true, L().removedToast); }
        return;
      }
      const part = state.partitions.find((p) => p.id === partId);
      if (!part) return;
      const nh = doc?.querySelector?.(`[data-sidebar-section-drop-id="${cssEsc(pid)}"] [data-testid="project-header"]`);
      if (nh?.getAttribute?.('aria-expanded') === 'true') state.expandedProjects[pid] = true;
      p2p[pid] = partId; part.collapsed = false;
      commitState(true, fmt(L().movedTo, part.name));
    }

    function togglePartitionCollapsed(partId) {
      const part = state.partitions.find((p) => p.id === partId);
      if (part) { part.collapsed = !part.collapsed; commitState(false); }
    }

    function toggleProjectExpanded(projectId, force) {
      const pid = normKey(projectId);
      if (!pid) return;
      const next = typeof force === 'boolean' ? force : !isProjExpanded(pid);
      if (next) state.expandedProjects[pid] = true; else delete state.expandedProjects[pid];
      commitState(false);
    }

    const cancelCloseSub = () => { if (subTm) { clearTimeout(subTm); subTm = 0; } };
    function closeSubmenu() {
      cancelCloseSub();
      if (subEl) { safe(() => subEl.remove()); subEl = null; }
      natEl?.querySelector?.('.ag-prism-part-menu-item[data-highlighted="1"]')?.removeAttribute?.('data-highlighted');
    }
    const schedCloseSub = () => { cancelCloseSub(); subTm = setTimeout(() => { subTm = 0; closeSubmenu(); }, 170); };
    const closeFloatingMenu = () => {
      closeSubmenu();
      if (wrapEl) { wrapEl.removeAttribute?.('data-menu-open'); wrapEl = null; }
      if (menuEl) { safe(() => menuEl.remove()); menuEl = null; }
    };
    const closeDialog = () => { if (dlgEl) { safe(() => dlgEl.remove()); dlgEl = null; } };
    function dismissNativeMenu() {
      closeSubmenu();
      if (!natEl) return;
      const ref = natEl; natEl = null;
      safe(() => {
        const Ev = win?.KeyboardEvent || G.KeyboardEvent;
        if (!Ev) return;
        const ev = new Ev('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true });
        ref.dispatchEvent?.(ev); doc.dispatchEvent?.(ev);
      });
    }
    const closeAllPopups = () => { closeFloatingMenu(); dismissNativeMenu(); };
    const closeAnd = (fn) => () => { closeAllPopups(); fn(); };
    const mi = (icon, label, fn, extra) => Object.assign({ icon, label, stopPointerDown: true, onClick: closeAnd(fn) }, extra);

    function openPartNameDlg({ title, initialValue = '', onSubmit }) {
      closeDialog(); closeAllPopups();
      if (doc?.body) dlgEl = openNameDialog(doc, { title, initialValue, labels: L(), onSubmit, onClose: closeDialog });
    }

    function openPartitionSubmenu(projectId, anchorEl) {
      if (!doc?.body || !anchorEl || !projectId) return;
      cancelCloseSub(); closeSubmenu();
      const ar = anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : { left: 100, right: 260, top: 100, bottom: 130 };
      const cur = getPartId(projectId);
      const items = state.partitions.length === 0
        ? [{ empty: L().noPartitions }]
        : state.partitions.map((p) => mi('partition', p.name, () => assignProjectToPartition(projectId, p.id === cur ? null : p.id), { checked: p.id === cur }));
      if (cur) items.push({ sep: true }, mi('undo', L().removeFromPartition, () => assignProjectToPartition(projectId, null)));
      items.push({ sep: true }, mi('plus', L().newPartition, () => openPartNameDlg({ title: L().newPartition, onSubmit: (val) => createPartition(val, projectId) })));
      const sub = buildPopupMenu(doc, { className: 'ag-prism-part-submenu ag-prism-part-popup', attrs: { 'data-ag-part-submenu': '1' }, items, onPointerEnter: cancelCloseSub, onPointerLeave: schedCloseSub });
      doc.body.appendChild(sub); subEl = sub;
      anchorEl.setAttribute('data-highlighted', '1');
      positionPopup(win, sub, ar, 'beside');
    }

    function createPartitionMenuTriggerRow(projectId, nativeStyle) {
      const cur = getPartId(projectId), cp = cur ? state.partitions.find((p) => p.id === cur) : null;
      const item = markOwned(el(doc, 'button', nativeStyle ? 'ag-prism-part-menu-item agy-overlay-item' : 'ag-prism-part-popup-item ag-prism-part-menu-item', null, { role: 'menuitem', 'aria-haspopup': 'menu' }));
      const ic = el(doc, 'span', 'ag-prism-part-popup-icon'); ic.appendChild(makeIcon(doc, 'partition', 15)); item.appendChild(ic);
      item.appendChild(el(doc, 'span', 'ag-prism-part-popup-label', L().partition));
      if (cp) item.appendChild(el(doc, 'span', 'ag-prism-part-menu-badge', cp.name));
      const chev = el(doc, 'span', 'ag-prism-part-menu-chev'); chev.appendChild(makeIcon(doc, 'chevronRight', 13)); item.appendChild(chev);
      const openSub = () => openPartitionSubmenu(projectId, item);
      item.addEventListener('pointerenter', openSub);
      item.addEventListener('pointerleave', schedCloseSub);
      item.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      item.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openSub(); });
      return item;
    }

    function isProjMenuEl(m) {
      if (!m || m.getAttribute?.('data-ag-part-submenu') === '1' || m.getAttribute?.('data-ag-owned') === '1') return false;
      if (trig && Date.now() - trig.ts < 1200 && trig.triggerId) {
        const lid = m.getAttribute?.('aria-labelledby') || m.querySelector?.('[role="menu"]')?.getAttribute?.('aria-labelledby') || '';
        if (lid && lid === trig.triggerId) return true;
      }
      return /(?:Copy Project Name|Project Settings|Delete Project|Show in File Explorer|Reveal in Finder|复制项目名称|项目配置|删除项目|在文件资源管理器中显示)/i.test(String(m.textContent || '')) && Boolean(trig && Date.now() - trig.ts < 2000);
    }

    function tryInjectIntoNativeMenu(rootNode) {
      if (!enabled || destroyed || !trig) return false;
      const cands = [];
      if (rootNode?.matches?.('[role="menu"], .agy-overlay')) cands.push(rootNode);
      if (rootNode?.querySelectorAll) cands.push(...rootNode.querySelectorAll('[role="menu"], .agy-overlay'));
      for (const cand of cands) {
        if (!isProjMenuEl(cand)) continue;
        const box = cand.matches?.('[role="menu"]') ? cand : cand.querySelector?.('[role="menu"]') || cand;
        const pid = trig.projectId;
        if (!box || !pid || box.querySelector?.('.ag-prism-part-menu-item')) continue;
        const sep = markOwned(el(doc, 'div', 'ag-prism-part-menu-sep', null, { role: 'separator' }));
        const row = createPartitionMenuTriggerRow(pid, true);
        const items = Array.from(box.children || []).filter((ch) => ch.getAttribute?.('role') === 'menuitem' || ch.matches?.('.agy-overlay-item, button'));
        const del = items.find((n) => /(?:Delete Project|Remove Project|删除项目|刪除專案)/i.test(n.textContent || ''));
        if (del && del.parentElement === box) { box.insertBefore(row, del); box.insertBefore(sep, del); }
        else { box.appendChild(sep); box.appendChild(row); }
        for (const sib of items) { if (!sib._agPartHoverBound) { sib._agPartHoverBound = true; sib.addEventListener?.('pointerenter', closeSubmenu); } }
        natEl = cand;
        return true;
      }
      return false;
    }

    function openFloatingPopup(anchorBtn, className, items) {
      if (!doc?.body || !anchorBtn) return;
      closeAllPopups();
      const ar = anchorBtn.getBoundingClientRect ? anchorBtn.getBoundingClientRect() : { left: 100, right: 120, top: 100, bottom: 120 };
      const menu = buildPopupMenu(doc, { className, items });
      doc.body.appendChild(menu); menuEl = menu;
      positionPopup(win, menu, ar, 'below');
    }

    function openProjectOptionsMenu(project, anchorBtn) {
      if (!project) return;
      const cbs = host.getNativeProjectCallbacks(project.id);
      const items = [mi('copy', L().copyProjectName, () => copyProjectName(project), { iconSize: 15, onPointerEnter: closeSubmenu })];
      if (cbs?.onSettingsClick) items.push(mi('settings', L().projectSettings, () => safe(() => cbs.onSettingsClick()), { iconSize: 15, onPointerEnter: closeSubmenu }));
      if (cbs?.onRevealClick) items.push(mi('external', L().revealInExplorer, () => safe(() => cbs.onRevealClick()), { iconSize: 15, onPointerEnter: closeSubmenu }));
      items.push({ sep: true }, { node: createPartitionMenuTriggerRow(project.id, false) });
      if (cbs?.onDeleteClick) items.push({ sep: true }, mi('trash', L().deleteProject, () => safe(() => cbs.onDeleteClick()), { iconSize: 15, danger: true, onPointerEnter: closeSubmenu }));
      openFloatingPopup(anchorBtn, 'ag-prism-part-popup ag-prism-part-project-menu', items);
    }

    function openPartitionOptionsMenu(partition, partIndex, anchorBtn) {
      if (!partition) return;
      openFloatingPopup(anchorBtn, 'ag-prism-part-popup', [
        mi('edit', L().renamePartition, () => openPartNameDlg({ title: L().renamePartition, initialValue: partition.name, onSubmit: (val) => renamePartition(partition.id, val) })),
        mi('arrowUp', L().moveUp, () => movePartition(partition.id, -1), { disabled: partIndex <= 0 }),
        mi('arrowDown', L().moveDown, () => movePartition(partition.id, 1), { disabled: partIndex >= state.partitions.length - 1 }),
        { sep: true },
        mi('plus', L().newPartition, () => openPartNameDlg({ title: L().newPartition, onSubmit: (val) => createPartition(val) })),
        { sep: true },
        mi('trash', L().deletePartition, () => deletePartition(partition.id), { danger: true }),
      ]);
    }

    function ensureProjectsHeaderAddBtn(listEl) {
      const sh = listEl?.querySelector?.('[data-testid="section-header"][data-title="Projects"]');
      const addBtn = sh?.querySelector?.('[data-testid="sidebar-add-project-button"]'), bar = addBtn?.parentElement;
      if (!bar) return;
      let btn = bar.querySelector?.('.ag-prism-part-add-btn');
      if (!enabled) { safe(() => btn?.remove()); return; }
      const lbl = L().newPartition;
      if (!btn) {
        btn = markOwned(makeIconBtn(doc, 'partitionAdd', 15, lbl, () => openPartNameDlg({ title: L().newPartition, onSubmit: (val) => createPartition(val) }), 'ag-prism-part-add-btn agy-button agy-button-icon-sm'));
        bar.insertBefore(btn, addBtn);
      } else if (btn.title !== lbl) { btn.setAttribute('aria-label', lbl); btn.title = lbl; }
    }

    const runConvAction = (promise, onOk) => Promise.resolve(promise).then((r) => {
      if (destroyed) return;
      if (r?.ok) { onOk?.(r); scheduleRender(false); }
      else showToast(L().actionFailed);
    });

    function startInlineRename(conv, wrap) {
      if (!doc || !wrap || wrap.getAttribute('data-editing') === '1') return;
      const titleEl = wrap.querySelector('.ag-prism-part-conv-title');
      if (!titleEl) return;
      wrap.setAttribute('data-editing', '1'); editingCid = conv.cascadeId;
      const box = el(doc, 'div', 'ag-pp-ce'), inp = el(doc, 'input', 'ag-pp-ci');
      inp.type = 'text'; inp.maxLength = 200; inp.value = conv.title || '';
      box.appendChild(inp); wrap.appendChild(box);
      let done = false;
      const onBlur = () => finish(true);
      const finish = (commit) => {
        if (done) return;
        done = true; inp.removeEventListener('blur', onBlur);
        const next = String(inp.value || '').trim().slice(0, 200);
        safe(() => box.remove()); wrap.removeAttribute('data-editing'); editingCid = '';
        if (commit && next && next !== conv.title) {
          titleEl.textContent = next; titleEl.setAttribute('title', next);
          runConvAction(host.renameConversation(conv.cascadeId, next));
        } else scheduleRender(false);
      };
      const stop = (e) => e.stopPropagation();
      for (const ev of ['click', 'dblclick', 'pointerdown']) inp.addEventListener(ev, stop);
      inp.addEventListener('keydown', (e) => {
        stop(e);
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
      });
      inp.addEventListener('blur', onBlur);
      setTimeout(() => { if (!done) safe(() => { inp.focus?.(); inp.select?.(); }); }, 0);
    }

    function handleConvArchive(conv) {
      const l = L(), title = conv.title || l.untitled;
      return runConvAction(host.archiveConversation(conv.cascadeId), (r) => {
        if (!r.silent) showToast(fmt(l.archivedToast, title), { actionLabel: l.undo, onAction: () => runConvAction(host.unarchiveConversation(conv.cascadeId)) });
      });
    }

    function openConvDeleteConfirm(conv) {
      closeDialog(); closeAllPopups();
      if (!doc?.body) return;
      const l = L();
      dlgEl = openConfirmDialog(doc, {
        title: l.delConvTitle, message: fmt(l.delConvMsg, conv.title || l.untitled),
        confirmLabel: l.deleteConv, cancelLabel: l.cancel, danger: true,
        onConfirm: () => runConvAction(host.deleteConversation(conv.cascadeId)), onClose: closeDialog,
      });
    }

    function openConvContextMenu(conv, proj, wrap, ev) {
      if (!doc?.body || !conv) return;
      closeAllPopups();
      const l = L();
      const cp = (t, msg) => () => { if (host.copyText(t)) showToast(msg); };
      const sp = (m) => () => { const r = host.splitConversation(conv.cascadeId, m, proj?.id); if (!r?.ok && r?.unsupported) showToast(l.splitErr); };
      const items = [
        mi(conv.pinned ? 'unpin' : 'pin', conv.pinned ? l.unpinConv : l.pinConv, () => runConvAction(host.togglePinConversation(conv.cascadeId, !conv.pinned, conv.conversationGroupId))),
        mi('unread', conv.unread ? l.markRead : l.markUnread, () => runConvAction(host.setConversationUnread(conv.cascadeId, !conv.unread))),
        mi('edit', l.renameConv, () => startInlineRename(conv, wrap)),
        mi('archive', l.archiveConv, () => handleConvArchive(conv)),
        { sep: true },
        mi('copy', l.copyTitle, cp(conv.title || '', l.copiedTitle)),
        mi('copy', l.copyId, cp(conv.cascadeId, l.copiedId)),
        mi('split', l.splitRight, sp('right')),
        mi('splitDown', l.splitDown, sp('down')),
      ];
      if (conv.running) items.push(mi('stop', l.stopConv, () => runConvAction(host.stopConversation(conv.cascadeId))));
      items.push({ sep: true }, mi('trash', l.deleteConv, () => openConvDeleteConfirm(conv), { danger: true }));
      const menu = buildPopupMenu(doc, { className: 'ag-prism-part-popup ag-pp-cm', items });
      doc.body.appendChild(menu);
      menuEl = menu; wrapEl = wrap;
      wrap?.setAttribute?.('data-menu-open', '1');
      const rect = (ev?.clientX || ev?.clientY) ? { left: ev.clientX, right: ev.clientX, top: ev.clientY, bottom: ev.clientY } : (wrap?.getBoundingClientRect?.() || { left: 120, right: 260, top: 120, bottom: 148 });
      positionPopup(win, menu, rect, 'below');
    }

    function renderPartitions() {
      if (destroyed || !doc || editingCid) return;
      ensureStyleSheet();
      const listEl = doc.querySelector?.('[data-testid="conversation-list-sidebar"]');
      if (!listEl) { lastSig = ''; syncHideStyleSheet(); return; }
      const listChanged = obsList !== listEl; obsList = listEl;
      ensureProjectsHeaderAddBtn(listEl);

      const existingRoot = listEl.querySelector?.('.ag-prism-partitions-root');
      if (!enabled || state.partitions.length === 0) {
        lastSig = ''; if (existingRoot) safe(() => existingRoot.remove()); syncHideStyleSheet(); return;
      }

      const { projects } = host.readProjects();
      let hasNewProj = false;
      for (const p of projects) { if (!knownProjectIds.has(p.id)) { knownProjectIds.add(p.id); hasNewProj = true; } }
      if (listChanged || hasNewProj) host.captureAllNativeProjectCallbacks();

      const lang = curLang(), labels = L(), convsByProject = host.readConversationsByProject(projects, labels.untitled), activeCid = host.getActiveCascadeId();
      const projectsByPart = new Map(state.partitions.map((p) => [p.id, []]));
      for (const p of projects) { const partId = getPartId(p.id); if (partId && projectsByPart.has(partId)) projectsByPart.get(partId).push(p); }

      const renderSig = buildPartitionsRenderSig({ enabled, lang, nowLabel: labels.now, state, activeCid, projects, projectsByPart, convsByProject, showAllConvsFor, maxVisibleConvs: MAX_VISIBLE_CONVS, formatRelativeTime });
      if (existingRoot && existingRoot.isConnected && renderSig === lastSig) { syncHideStyleSheet(); return; }

      const openConv = (cid) => { host.navigateToConversation(cid); setTimeout(() => scheduleRender(false), 60); };
      const toggleAll = (pid, cur) => { if (cur) showAllConvsFor.delete(pid); else showAllConvsFor.add(pid); scheduleRender(false); };
      const rootEl = existingRoot || markOwned(el(doc, 'div', 'ag-prism-partitions-root', null, { 'data-ag-prism-partitions': '1' }));
      const items = state.partitions.map((part, pi) => {
        const partProjects = projectsByPart.get(part.id) || [], collapsed = Boolean(part.collapsed);
        const sec = el(doc, 'div', 'ag-prism-part-section', null, { 'data-part-id': part.id, 'data-collapsed': collapsed ? 'true' : 'false' });
        const headRow = el(doc, 'div', 'ag-prism-part-sec-head', null, { 'data-ag-part-header': '1' });
        const toggleBtn = el(doc, 'button', 'ag-prism-part-sec-toggle', null, { 'aria-expanded': collapsed ? 'false' : 'true' });
        toggleBtn.appendChild(el(doc, 'span', 'ag-prism-part-sec-title', part.name));
        const chev = el(doc, 'span', 'ag-prism-part-sec-chev'); chev.appendChild(makeIcon(doc, 'chevronRight', 13)); toggleBtn.appendChild(chev);
        toggleBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); togglePartitionCollapsed(part.id); });
        const secActs = el(doc, 'div', 'ag-prism-part-sec-actions');
        secActs.appendChild(makeIconBtn(doc, 'moreVert', 14, labels.partitionOptions, (b) => openPartitionOptionsMenu(part, pi, b)));
        headRow.appendChild(toggleBtn); headRow.appendChild(secActs); sec.appendChild(headRow);

        const bodyGrid = el(doc, 'div', 'ag-prism-part-grid', null, { 'data-collapsed': collapsed ? '1' : '0' });
        const bodyInner = el(doc, 'div', 'ag-prism-part-grid-inner');
        if (partProjects.length === 0) bodyInner.appendChild(el(doc, 'div', 'ag-prism-part-empty', labels.emptyProjects));
        else {
          for (const proj of partProjects) {
            bodyInner.appendChild(buildProjectBranch(doc, {
              proj, convs: convsByProject.get(proj.id) || [], expanded: isProjExpanded(proj.id), activeCid,
              showAll: showAllConvsFor.has(proj.id), labels, onToggleExpand: toggleProjectExpanded,
              onProjectOptions: openProjectOptionsMenu, onNewConv: host.navigateToNewConversation,
              onOpenConv: openConv, onToggleShowAll: toggleAll,
              onConvContextMenu: openConvContextMenu, onConvDblClick: startInlineRename,
            }));
          }
        }
        bodyGrid.appendChild(bodyInner); sec.appendChild(bodyGrid);
        return sec;
      });

      if (typeof rootEl.replaceChildren === 'function') rootEl.replaceChildren(...items);
      else { while (rootEl.firstChild) rootEl.removeChild(rootEl.firstChild); for (const it of items) rootEl.appendChild(it); }
      if (!existingRoot) {
        if (listEl.firstChild && typeof listEl.insertBefore === 'function') listEl.insertBefore(rootEl, listEl.firstChild);
        else listEl.appendChild(rootEl);
      }
      lastSig = renderSig; syncHideStyleSheet();
    }

    function cancelPendingRaf() {
      if (!renderRaf) return;
      const id = renderRaf; renderRaf = 0;
      safe(() => { if (typeof win?.cancelAnimationFrame === 'function') win.cancelAnimationFrame(id); else if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); });
    }

    function scheduleRender(immediate = false) {
      if (destroyed) return;
      if (immediate) { cancelPendingRaf(); safe(renderPartitions); return; }
      if (renderRaf) return;
      let ran = 0;
      const raf = win?.requestAnimationFrame || ((fn) => setTimeout(fn, 16));
      renderRaf = raf(() => { ran = 1; renderRaf = 0; if (!destroyed) safe(renderPartitions); });
      if (ran) renderRaf = 0;
    }

    function recordProjectTriggerFromEvent(target) {
      const btn = target?.closest?.('button[aria-haspopup="menu"]'), dropRow = btn?.closest?.('[data-sidebar-section-drop-id]');
      const projectId = dropRow?.getAttribute?.('data-sidebar-section-drop-id') || '';
      if (!projectId || projectId === 'main-section-header' || projectId === 'standalone') return;
      const ph = dropRow.querySelector?.('[data-testid="project-header"]');
      if (!ph) return;
      host.captureCallbacksFromRow(projectId, dropRow);
      trig = { projectId, projectName: ph.getAttribute('data-project-label') || ph.textContent?.trim() || '', triggerId: btn.id || '', ts: Date.now() };
    }

    const isWantMenu = () => Boolean(trig && Date.now() - trig.ts < 2000);
    function scanAddedNodes(added, wantMenu, inject) {
      let needSidebar = false;
      for (let i = 0; i < (added?.length || 0); i++) {
        const n = added[i];
        if (!n || n.nodeType !== 1 || n.getAttribute?.('data-ag-owned') === '1') continue;
        if (wantMenu && (n.matches?.('[role="menu"], .agy-overlay') || n.querySelector?.('[role="menu"], .agy-overlay'))) {
          if (!inject) return true;
          tryInjectIntoNativeMenu(n);
        }
        if (n.matches?.('[data-testid="conversation-list-sidebar"]') || n.querySelector?.('[data-testid="conversation-list-sidebar"]')) {
          if (!inject) return true;
          needSidebar = true;
        }
      }
      return needSidebar;
    }

    function handleDomMutations(mutations) {
      if (destroyed || !enabled) return;
      if (natEl && natEl.isConnected === false) { natEl = null; closeSubmenu(); }
      let needSidebarCheck = false;
      const wantMenu = isWantMenu();
      for (const m of mutations || []) { if (m?.type === 'childList' && scanAddedNodes(m.addedNodes, wantMenu, true)) needSidebarCheck = true; }
      if (needSidebarCheck) scheduleRender(false);
    }

    function init() {
      if (!doc || !win) return;
      if (opts.hasPersistedState && opts.initialState && typeof opts.initialState === 'object') {
        state = normalizePartitionsState(opts.initialState);
        if (ls) safe(() => ls.setItem(STORAGE_KEY, JSON.stringify(state)));
      } else { state = loadState(); }
      if (!enabled) return;

      const onPointerDown = (e) => {
        if (destroyed || !enabled) return;
        const target = e.target;
        recordProjectTriggerFromEvent(target);
        if (menuEl && !menuEl.contains?.(target) && (!subEl || !subEl.contains?.(target))) closeFloatingMenu();
        if (subEl && !subEl.contains?.(target) && !target?.closest?.('.ag-prism-part-menu-item')) closeSubmenu();
      };
      const onKeyDown = (e) => {
        if (destroyed || e.key !== 'Escape') return;
        if (dlgEl) closeDialog(); else if (subEl) closeSubmenu(); else if (menuEl) closeFloatingMenu();
      };
      const onStorage = (e) => { if (!destroyed && e && e.key === STORAGE_KEY) { state = loadState(); scheduleRender(true); } };
      const onPopState = () => { if (!destroyed && enabled) scheduleRender(false); };

      doc.addEventListener?.('pointerdown', onPointerDown, true);
      doc.addEventListener?.('keydown', onKeyDown, true);
      win.addEventListener?.('storage', onStorage);
      win.addEventListener?.('popstate', onPopState);
      cleanups.push(
        () => doc.removeEventListener?.('pointerdown', onPointerDown, true),
        () => doc.removeEventListener?.('keydown', onKeyDown, true),
        () => win.removeEventListener?.('storage', onStorage),
        () => win.removeEventListener?.('popstate', onPopState)
      );

      const domBus = win?.__agPrismDomBus || G.__agPrismDomBus || win?.__agDomBus || G.__agDomBus;
      if (domBus && typeof domBus.subscribe === 'function') {
        domBusUnsub = domBus.subscribe('project-partitions', handleDomMutations, {
          doc, win, priority: 'normal', observeOptions: { childList: true, subtree: true },
          filter: (m) => !destroyed && enabled && m?.type === 'childList' && ((natEl && natEl.isConnected === false) || scanAddedNodes(m.addedNodes, isWantMenu(), false)),
        });
      } else {
        const MO = win.MutationObserver || G.MutationObserver;
        if (typeof MO === 'function' && doc.body) { bodyMo = new MO(handleDomMutations); bodyMo.observe(doc.body, { childList: true, subtree: true }); }
      }

      pollTm = setInterval(() => {
        if (destroyed || !enabled) return;
        if (obsList?.isConnected && (state.partitions.length === 0 || obsList.querySelector?.('.ag-prism-partitions-root'))) return;
        const listEl = doc.querySelector?.('[data-testid="conversation-list-sidebar"]');
        if (listEl && (obsList !== listEl || (state.partitions.length > 0 && !listEl.querySelector?.('.ag-prism-partitions-root')))) scheduleRender(false);
      }, 1500);
      pollTm?.unref?.();

      scheduleRender(true);
      requestDiskLoad();
    }

    function sync(nextCfg) {
      if (destroyed) return;
      const cfgObj = nextCfg && typeof nextCfg === 'object' ? nextCfg : {};
      if (typeof cfgObj.language === 'string') cfgLang = cfgObj.language !== 'auto' ? cfgObj.language : '';
      enabled = cfgObj.projectPartitions === 'on' || cfgObj.projectPartitions === true;
      if (!enabled) { destroy(); return; }
      scheduleRender(true);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true; enabled = false; editingCid = ''; lastSig = ''; lastHideSig = '';
      knownProjectIds.clear(); cancelPendingRaf();
      if (pollTm) { clearInterval(pollTm); pollTm = 0; }
      if (toastTm) { clearTimeout(toastTm); toastTm = 0; }
      if (toastOutTm) { clearTimeout(toastOutTm); toastOutTm = 0; }
      if (diskTm) { clearTimeout(diskTm); diskTm = 0; }
      cancelCloseSub(); closeAllPopups(); closeDialog();
      safe(() => toastEl?.remove());
      if (domBusUnsub) { safe(domBusUnsub); domBusUnsub = null; }
      if (bodyMo) { safe(() => bodyMo.disconnect()); bodyMo = null; }
      host.dispose();
      while (cleanups.length) safe(cleanups.pop());
      safe(() => doc?.documentElement?.removeAttribute?.(ROOT_ATTR));
      safe(() => doc?.getElementById?.(STYLE_ID)?.remove());
      safe(() => doc?.getElementById?.(HIDE_STYLE_ID)?.remove());
      doc?.querySelectorAll?.('.ag-prism-partitions-root, .ag-prism-part-add-btn, .ag-prism-part-menu-item, .ag-prism-part-menu-sep, .ag-prism-part-popup, .ag-prism-part-dialog-backdrop, .ag-prism-part-toast').forEach((n) => safe(() => n.remove()));
    }

    init();

    return {
      sync, destroy, createPartition, renamePartition, deletePartition, movePartition, assignProjectToPartition,
      togglePartitionCollapsed, toggleProjectExpanded, tryInjectIntoNativeMenu, recordProjectTriggerFromEvent,
      renderPartitions, applyPersistedState, requestDiskLoad,
      getState: () => JSON.parse(JSON.stringify(state)),
      getStatus: () => ({ status: destroyed ? 'destroyed' : enabled ? 'active' : 'off', mode: enabled ? 'on' : 'off', partitionCount: state.partitions.length, assignedCount: Object.keys(state.projectToPartition).length }),
    };
  }

  function mountProjectPartitions(opts = {}) {
    const win = opts.root || G.window || G;
    if (win.__agPrismProjectPartitions && typeof win.__agPrismProjectPartitions.destroy === 'function') safe(() => win.__agPrismProjectPartitions.destroy());
    const inst = createProjectPartitionsController(opts);
    win.__agPrismProjectPartitions = inst;
    return inst;
  }

  const factoryApi = {
    PARTITIONS_CSS, I18N, resolveLang, STORAGE_KEY, STYLE_ID, HIDE_STYLE_ID, ROOT_ATTR,
    normalizeUriKey, parseTsMs, createProjectPartitionsController, mountProjectPartitions,
  };
  G.__agPrismProjectPartitionsFactory = factoryApi;
  if (typeof window !== 'undefined') window.__agPrismProjectPartitionsFactory = factoryApi;
  if (typeof module === 'object' && module.exports) module.exports = factoryApi;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
